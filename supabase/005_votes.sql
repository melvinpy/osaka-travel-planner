-- JAPAN FREE Walking：群組想去的點投票（同意／沒想法／想休息）
-- 004 之後跑。只新增一張表和兩個函式，不改前面任何表或函式。可重跑。
--
-- 安全設計跟 001、003、004 一樣：表在不對外的 jfw schema、RLS 開沒有 policy、權限全收，
-- 網頁只能透過要帶成員憑證的函式存取。
-- * 每個成員對每個點一票，可以改；選同一個再按一次就是收回。
-- * 自己還沒投的點，伺服器不回傳別人的票（投完才看得到結果）。
-- * 成員離開群組，他的票跟著刪；點被移除，票就不再顯示。

create table if not exists jfw.votes (
  spot_id     uuid not null references jfw.spots(id) on delete cascade,
  member_id   uuid not null references jfw.members(id) on delete cascade,
  choice      text not null check (choice in ('yes', 'meh', 'rest')),
  updated_at  timestamptz not null default now(),
  primary key (spot_id, member_id)
);
create index if not exists votes_member_idx on jfw.votes(member_id);
alter table jfw.votes enable row level security;
revoke all on jfw.votes from public, anon, authenticated;
comment on table jfw.votes is 'Deny-all RLS on purpose: only the public.jfw_* SECURITY DEFINER functions read or write.';

-- 投票／改票／收回（p_choice 傳 null 就是收回）
create or replace function public.jfw_vote(p_group_id uuid, p_member_token text, p_spot_id uuid, p_choice text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members;
begin
  m := jfw.member(p_group_id, p_member_token);
  if (select deleted_at from jfw.groups where id = p_group_id) is not null then raise exception 'group_deleted'; end if;
  if not exists (select 1 from jfw.spots where id = p_spot_id and group_id = p_group_id and deleted_at is null) then
    raise exception 'no_spot';
  end if;
  if p_choice is null then
    delete from jfw.votes where spot_id = p_spot_id and member_id = m.id;
  elsif p_choice in ('yes', 'meh', 'rest') then
    insert into jfw.votes(spot_id, member_id, choice) values (p_spot_id, m.id, p_choice)
      on conflict (spot_id, member_id) do update set choice = excluded.choice, updated_at = now();
  else
    raise exception 'bad_choice';
  end if;
  return json_build_object('ok', true);
end $$;

-- 讀投票：每個點回傳我的票；我投過的點才附上結果（各選項人數和誰投的）
create or replace function public.jfw_votes(p_group_id uuid, p_member_token text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members;
begin
  m := jfw.member(p_group_id, p_member_token);
  return coalesce((
    select json_object_agg(s.id, json_build_object(
      'mine', mv.choice,
      'result', case when mv.choice is null then null else (
        select json_build_object(
          'yes',  coalesce(json_agg(x.nickname order by v.updated_at) filter (where v.choice = 'yes'),  '[]'::json),
          'meh',  coalesce(json_agg(x.nickname order by v.updated_at) filter (where v.choice = 'meh'),  '[]'::json),
          'rest', coalesce(json_agg(x.nickname order by v.updated_at) filter (where v.choice = 'rest'), '[]'::json))
        from jfw.votes v join jfw.members x on x.id = v.member_id
        where v.spot_id = s.id) end))
    from jfw.spots s
    left join jfw.votes mv on mv.spot_id = s.id and mv.member_id = m.id
    where s.group_id = p_group_id and s.deleted_at is null), '{}'::json);
end $$;

revoke all on function public.jfw_vote(uuid, text, uuid, text), public.jfw_votes(uuid, text) from public;
grant execute on function public.jfw_vote(uuid, text, uuid, text), public.jfw_votes(uuid, text) to anon, authenticated;
