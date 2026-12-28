-- JAPAN FREE Walking：飛行中聊天泡泡（小遊戲解悶）
-- 017 之後跑。只新增一張表和兩個函式，不改前面任何表或函式。可重跑。
--
-- 用法：飛行中頁面上，群組每個人的機長頭像圍在飛機旁。按「聊天」打一句話或按表情（喜、怒、大笑、愛心、哭），
-- 泡泡會出現在自己頭像上；有網路（機上 Wi-Fi 或地面）時，同群組的人每幾秒拉一次就看得到。
-- 飛航模式沒網路時送不出去，只在自己手機顯示。
--
-- 安全設計跟前面一樣：表在不對外的 jfw schema、RLS 開沒有 policy、權限全收，網頁只能透過要帶成員憑證的函式存取。
-- * 一句最多 40 字；每人每分鐘最多 12 則。
-- * 只是短暫泡泡：拉的時候只回最近 10 分鐘；超過 1 天的在送出時順手刪掉，不留紀錄。
-- * 不存位置：頭像只是在每個人自己的手機上圍著自己的飛機畫，伺服器不知道誰在哪裡。

create table if not exists jfw.flight_says (
  id         bigserial primary key,
  group_id   uuid not null references jfw.groups(id) on delete cascade,
  member_id  uuid not null references jfw.members(id) on delete cascade,
  body       text check (body is null or char_length(body) between 1 and 40),
  emo        text check (emo is null or emo in ('joy','angry','laugh','love','cry')),
  created_at timestamptz not null default now(),
  check (body is not null or emo is not null)
);
create index if not exists flight_says_group_idx on jfw.flight_says(group_id, id);
alter table jfw.flight_says enable row level security;
revoke all on jfw.flight_says from public, anon, authenticated;
revoke all on sequence jfw.flight_says_id_seq from public, anon, authenticated;
comment on table jfw.flight_says is 'Deny-all RLS on purpose: only the public.jfw_flight_* SECURITY DEFINER functions read or write. Short-lived chat bubbles, purged after 1 day.';

drop trigger if exists jfw_ro_guard on jfw.flight_says;
create trigger jfw_ro_guard before insert or update or delete on jfw.flight_says for each row execute function jfw.ro_guard();

create or replace function public.jfw_flight_say(p_group_id uuid, p_member_token text, p_body text, p_emo text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members; b text := nullif(btrim(coalesce(p_body, '')), ''); e text := nullif(p_emo, ''); r jfw.flight_says;
begin
  m := jfw.member(p_group_id, p_member_token);
  if (select deleted_at from jfw.groups where id = p_group_id) is not null then raise exception 'group_deleted'; end if;
  if b is not null and char_length(b) > 40 then b := left(b, 40); end if;
  if b is null and e is null then raise exception 'bad_name'; end if;
  if e is not null and e not in ('joy','angry','laugh','love','cry') then raise exception 'bad_choice'; end if;
  if (select count(*) from jfw.flight_says where member_id = m.id and created_at > now() - interval '1 minute') >= 12 then
    raise exception 'too_fast';
  end if;
  perform set_config('jfw.sys', '1', true);
  delete from jfw.flight_says where created_at < now() - interval '1 day';
  perform set_config('jfw.sys', '', true);
  insert into jfw.flight_says(group_id, member_id, body, emo) values (p_group_id, m.id, b, e) returning * into r;
  return json_build_object('id', r.id, 'member', r.member_id, 'body', r.body, 'emo', r.emo, 'at', r.created_at);
end $$;

create or replace function public.jfw_flight_feed(p_group_id uuid, p_member_token text, p_after bigint) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members;
begin
  m := jfw.member(p_group_id, p_member_token);
  return json_build_object(
    'me', m.id, 'now', now(),
    'members', coalesce((select json_agg(json_build_object('id', x.id, 'nickname', x.nickname) order by x.created_at)
                           from jfw.members x where x.group_id = p_group_id), '[]'::json),
    'items', coalesce((select json_agg(json_build_object('id', s.id, 'member', s.member_id, 'body', s.body, 'emo', s.emo, 'at', s.created_at) order by s.id)
                         from (select * from jfw.flight_says
                                where group_id = p_group_id and id > coalesce(p_after, 0)
                                  and created_at > now() - interval '10 minutes'
                                order by id desc limit 50) s), '[]'::json));
end $$;

revoke all on function public.jfw_flight_say(uuid, text, text, text) from public;
revoke all on function public.jfw_flight_feed(uuid, text, bigint) from public;
grant execute on function public.jfw_flight_say(uuid, text, text, text) to anon, authenticated;
grant execute on function public.jfw_flight_feed(uuid, text, bigint) to anon, authenticated;
