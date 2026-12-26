-- JAPAN FREE Walking：打卡（到過的點）和每個點的留言
-- 005 之後跑。只新增兩張表和幾個函式，不改前面任何表或函式。可重跑。
--
-- 安全設計跟 001、003、004、005 一樣：表在不對外的 jfw schema、RLS 開沒有 policy、權限全收，
-- 網頁只能透過要帶成員憑證的函式存取，只讀得到自己群組的資料。
-- * 打卡：每人每天每個點一筆，只能取消自己的。打卡成功會在群組聊天貼一則「📍 打卡：點名」。
-- * 留言：群組成員都可以在「某天某個點」底下留言（那天要有人打過卡），只能刪自己的。
-- * 成員離開群組：打卡和留言留著，顯示原暱稱。只保留 1 年。

create table if not exists jfw.checkins (
  id          uuid primary key default gen_random_uuid(),
  group_id    uuid not null references jfw.groups(id) on delete cascade,
  member_id   uuid references jfw.members(id) on delete set null,
  nickname    text not null,
  city        text not null check (city ~ '^[a-z]{2,20}$'),
  place_key   text not null check (char_length(place_key) between 1 and 90),
  place_id    text check (place_id ~ '^[a-z0-9-]{1,40}$'),
  name        text not null check (char_length(name) between 1 and 60),
  lat         double precision check (lat between 20 and 50),
  lng         double precision check (lng between 120 and 155),
  visit_date  date not null,
  created_at  timestamptz not null default now()
);
create unique index if not exists checkins_one_idx on jfw.checkins(group_id, member_id, place_key, visit_date);
create index if not exists checkins_group_idx on jfw.checkins(group_id, visit_date);

create table if not exists jfw.visit_notes (
  id          uuid primary key default gen_random_uuid(),
  group_id    uuid not null references jfw.groups(id) on delete cascade,
  place_key   text not null check (char_length(place_key) between 1 and 90),
  visit_date  date not null,
  member_id   uuid references jfw.members(id) on delete set null,
  nickname    text not null,
  body        text not null check (char_length(body) between 1 and 500),
  created_at  timestamptz not null default now()
);
create index if not exists visit_notes_group_idx on jfw.visit_notes(group_id, visit_date);
create index if not exists visit_notes_member_idx on jfw.visit_notes(member_id, created_at);

alter table jfw.checkins    enable row level security;
alter table jfw.visit_notes enable row level security;
revoke all on jfw.checkins, jfw.visit_notes from public, anon, authenticated;
comment on table jfw.checkins    is 'Deny-all RLS on purpose: only the public.jfw_* SECURITY DEFINER functions read or write.';
comment on table jfw.visit_notes is 'Deny-all RLS on purpose: only the public.jfw_* SECURITY DEFINER functions read or write.';

-- 打卡。p_date 是手機當地的日期（只收今天前後一天，防亂填）
create or replace function public.jfw_checkin(p_group_id uuid, p_member_token text, p_city text, p_place_id text,
  p_name text, p_lat double precision, p_lng double precision, p_date date) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members; n text := btrim(coalesce(p_name, '')); k text; x jfw.checkins;
begin
  m := jfw.member(p_group_id, p_member_token);
  if (select deleted_at from jfw.groups where id = p_group_id) is not null then raise exception 'group_deleted'; end if;
  if char_length(n) < 1 or char_length(n) > 60 then raise exception 'bad_name'; end if;
  if p_date is null or p_date < (now() at time zone 'utc')::date - 1 or p_date > (now() at time zone 'utc')::date + 1 then
    raise exception 'bad_date';
  end if;
  if p_place_id is null and (p_lat is null or p_lng is null) then raise exception 'bad_place'; end if;
  if (select count(*) from jfw.checkins where member_id = m.id and created_at > now() - interval '1 minute') >= 20 then
    raise exception 'too_fast';
  end if;
  k := coalesce(p_place_id, 'c:' || lower(n));
  insert into jfw.checkins(group_id, member_id, nickname, city, place_key, place_id, name, lat, lng, visit_date)
    values (p_group_id, m.id, m.nickname, p_city, k, p_place_id, n, p_lat, p_lng, p_date)
    on conflict (group_id, member_id, place_key, visit_date) do nothing
    returning * into x;
  if x.id is null then
    select * into x from jfw.checkins where group_id = p_group_id and member_id = m.id and place_key = k and visit_date = p_date;
    return json_build_object('id', x.id, 'new', false);
  end if;
  -- 貼到群組聊天；聊天有任何問題（例如傳太快）都不影響打卡
  begin
    perform public.jfw_chat_send(p_group_id, p_member_token, null, '📍 打卡：' || n);
  exception when others then null;
  end;
  if random() < 0.02 then
    delete from jfw.checkins where created_at < now() - interval '1 year';
    delete from jfw.visit_notes where created_at < now() - interval '1 year';
  end if;
  return json_build_object('id', x.id, 'new', true);
end $$;

-- 取消自己的打卡
create or replace function public.jfw_uncheckin(p_group_id uuid, p_member_token text, p_checkin_id uuid) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members;
begin
  m := jfw.member(p_group_id, p_member_token);
  delete from jfw.checkins where id = p_checkin_id and group_id = p_group_id and member_id = m.id;
  if not found then raise exception 'no_checkin'; end if;
  return json_build_object('ok', true);
end $$;

-- 讀打卡和留言（最近 1 年），網頁再依日期、地點分組
create or replace function public.jfw_visits(p_group_id uuid, p_member_token text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members;
begin
  m := jfw.member(p_group_id, p_member_token);
  return json_build_object('me', m.id,
    'checkins', coalesce((select json_agg(json_build_object('id', c.id, 'member', c.member_id, 'nickname', c.nickname,
        'city', c.city, 'key', c.place_key, 'place_id', c.place_id, 'name', c.name, 'lat', c.lat, 'lng', c.lng,
        'date', c.visit_date, 'at', c.created_at) order by c.visit_date desc, c.created_at)
      from jfw.checkins c where c.group_id = p_group_id and c.created_at > now() - interval '1 year'), '[]'::json),
    'notes', coalesce((select json_agg(json_build_object('id', v.id, 'member', v.member_id, 'nickname', v.nickname,
        'key', v.place_key, 'date', v.visit_date, 'body', v.body, 'at', v.created_at) order by v.created_at)
      from jfw.visit_notes v where v.group_id = p_group_id and v.created_at > now() - interval '1 year'), '[]'::json));
end $$;

-- 在某天某個點留言（那天這個點要有人打過卡）
create or replace function public.jfw_visit_note(p_group_id uuid, p_member_token text, p_place_key text, p_date date, p_body text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members; b text := btrim(coalesce(p_body, ''), E' \t\r\n'); x jfw.visit_notes;
begin
  m := jfw.member(p_group_id, p_member_token);
  if (select deleted_at from jfw.groups where id = p_group_id) is not null then raise exception 'group_deleted'; end if;
  if char_length(b) < 1 or char_length(b) > 500 then raise exception 'bad_body'; end if;
  if not exists (select 1 from jfw.checkins where group_id = p_group_id and place_key = p_place_key and visit_date = p_date) then
    raise exception 'no_checkin';
  end if;
  if (select count(*) from jfw.visit_notes where member_id = m.id and created_at > now() - interval '1 minute') >= 20 then
    raise exception 'too_fast';
  end if;
  insert into jfw.visit_notes(group_id, place_key, visit_date, member_id, nickname, body)
    values (p_group_id, p_place_key, p_date, m.id, m.nickname, b) returning * into x;
  return json_build_object('id', x.id);
end $$;

-- 刪自己的留言
create or replace function public.jfw_visit_note_delete(p_group_id uuid, p_member_token text, p_note_id uuid) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members;
begin
  m := jfw.member(p_group_id, p_member_token);
  delete from jfw.visit_notes where id = p_note_id and group_id = p_group_id and member_id = m.id;
  if not found then raise exception 'no_note'; end if;
  return json_build_object('ok', true);
end $$;

revoke all on function
  public.jfw_checkin(uuid, text, text, text, text, double precision, double precision, date),
  public.jfw_uncheckin(uuid, text, uuid),
  public.jfw_visits(uuid, text),
  public.jfw_visit_note(uuid, text, text, date, text),
  public.jfw_visit_note_delete(uuid, text, uuid) from public;
grant execute on function
  public.jfw_checkin(uuid, text, text, text, text, double precision, double precision, date),
  public.jfw_uncheckin(uuid, text, uuid),
  public.jfw_visits(uuid, text),
  public.jfw_visit_note(uuid, text, text, date, text),
  public.jfw_visit_note_delete(uuid, text, uuid) to anon, authenticated;
