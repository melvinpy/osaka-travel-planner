-- JAPAN FREE Walking：群組功能資料庫
-- 在 Supabase 後台 SQL Editor 貼上整份、按 Run。重跑也安全（會先清掉舊的函式再建）。
--
-- 安全設計
-- * 資料表放在 jfw 這個不對外開放的 schema，網頁的金鑰直接讀不到；另外也開了 RLS、收回所有權限。
-- * 網頁只能呼叫下面 public 裡的幾個函式，每個函式都要帶加入碼、成員憑證或管理碼才會動資料。
-- * 加入碼、管理碼、成員憑證都只存雜湊值，資料庫被看到也拿不到原碼。
-- * 加入碼猜錯、管理碼猜錯、建立群組都有次數限制；猜錯還會故意慢 1 秒。
-- * 刪除群組先放 7 天，管理者可以救回；過了 7 天才真的清掉。
-- * 只存成員自己打的暱稱，不存帳號、email；來源 IP 只存雜湊值做次數限制，1 天後清掉。

create schema if not exists jfw;
revoke all on schema jfw from public, anon, authenticated;

create table if not exists jfw.groups (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 40),
  join_hash   text not null unique,          -- sha256(加入碼)
  admin_hash  text not null,                 -- bcrypt(管理碼)
  created_at  timestamptz not null default now(),
  deleted_at  timestamptz
);

create table if not exists jfw.members (
  id          uuid primary key default gen_random_uuid(),
  group_id    uuid not null references jfw.groups(id) on delete cascade,
  nickname    text not null check (char_length(nickname) between 1 and 20),
  token_hash  text not null unique,          -- sha256(成員憑證)
  created_at  timestamptz not null default now(),
  last_seen   timestamptz not null default now()
);
create index if not exists members_group_idx on jfw.members(group_id);

create table if not exists jfw.spots (
  id          uuid primary key default gen_random_uuid(),
  group_id    uuid not null references jfw.groups(id) on delete cascade,
  city        text not null check (city ~ '^[a-z]{2,20}$'),
  place_id    text check (place_id ~ '^[a-z0-9-]{1,40}$'),   -- 網站資料裡的地點；自訂地點是 null
  name        text not null check (char_length(name) between 1 and 60),
  lat         double precision check (lat between 20 and 50),
  lng         double precision check (lng between 120 and 155),
  note        text check (char_length(note) <= 200),
  member_id   uuid references jfw.members(id) on delete set null,
  nickname    text not null,
  created_at  timestamptz not null default now(),
  deleted_at  timestamptz,
  check (place_id is not null or (lat is not null and lng is not null))
);
create index if not exists spots_group_idx on jfw.spots(group_id);

create table if not exists jfw.attempts (
  id          bigserial primary key,
  kind        text not null,                 -- join_fail / admin_fail / create
  who         text not null,                 -- sha256(IP) 或 群組 id
  at          timestamptz not null default now()
);
create index if not exists attempts_idx on jfw.attempts(kind, who, at);

alter table jfw.groups   enable row level security;
alter table jfw.members  enable row level security;
alter table jfw.spots    enable row level security;
alter table jfw.attempts enable row level security;
revoke all on all tables in schema jfw from public, anon, authenticated;
revoke all on all sequences in schema jfw from public, anon, authenticated;

-- ---------- 內部小工具（不對外） ----------

drop function if exists public.jfw_remove_spot(uuid, text, uuid, text);
drop function if exists public.jfw_delete_group(uuid, text);
drop function if exists public.jfw_restore_group(uuid, text);
drop function if exists public.jfw_new_join_code(uuid, text);
drop function if exists jfw.admin(uuid, text);

create or replace function jfw.h(t text) returns text
language sql immutable set search_path = '' as
$$ select encode(sha256(convert_to(t, 'UTF8')), 'hex') $$;

-- 32 個好認的字（沒有 0 O 1 I），每字 5 bit，不會偏
create or replace function jfw.code(n int) returns text
language plpgsql volatile set search_path = '' as $$
declare
  a constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  b bytea := extensions.gen_random_bytes(n);
  r text := '';
begin
  for i in 0 .. n - 1 loop
    r := r || substr(a, (get_byte(b, i) & 31) + 1, 1);
  end loop;
  return r;
end $$;

create or replace function jfw.norm(c text) returns text
language sql immutable set search_path = '' as
$$ select upper(regexp_replace(coalesce(c, ''), '[^A-Za-z0-9]', '', 'g')) $$;

create or replace function jfw.ip() returns text
language plpgsql stable set search_path = '' as $$
declare hd json; v text;
begin
  begin
    hd := nullif(current_setting('request.headers', true), '')::json;
  exception when others then hd := null;
  end;
  v := coalesce(hd ->> 'cf-connecting-ip',
                split_part(coalesce(hd ->> 'x-forwarded-for', ''), ',', 1),
                '');
  v := btrim(v);
  return jfw.h('jfw-ip:' || coalesce(nullif(v, ''), 'unknown'));
end $$;

create or replace function jfw.too_many(k text, w text, lim int, win interval) returns boolean
language sql stable set search_path = '' as
$$ select count(*) >= lim from jfw.attempts where kind = k and who = w and at > now() - win $$;

create or replace function jfw.note(k text, w text) returns void
language sql volatile set search_path = '' as
$$ insert into jfw.attempts(kind, who) values (k, w) $$;

-- 清掉過期資料：刪除超過 7 天的群組和地點、1 天前的嘗試紀錄
create or replace function jfw.purge() returns void
language sql volatile set search_path = '' as $$
  delete from jfw.groups   where deleted_at < now() - interval '7 days';
  delete from jfw.spots    where deleted_at < now() - interval '7 days';
  delete from jfw.attempts where at < now() - interval '1 day';
$$;

-- 用成員憑證找成員；群組已刪除就擋
create or replace function jfw.member(gid uuid, tok text) returns jfw.members
language plpgsql volatile set search_path = '' as $$
declare m jfw.members;
begin
  select * into m from jfw.members
   where group_id = gid and token_hash = jfw.h(coalesce(tok, ''));
  if not found then raise exception 'not_member'; end if;
  update jfw.members set last_seen = now() where id = m.id and last_seen < now() - interval '1 hour';
  return m;
end $$;

-- 驗管理碼；猜錯 5 次就鎖 15 分鐘。
-- 猜錯時不能用 raise（會把「猜錯一次」的紀錄一起退回），所以回傳狀態字串。
create or replace function jfw.admin(gid uuid, code text) returns text
language plpgsql volatile set search_path = '' as $$
declare g jfw.groups;
begin
  if jfw.too_many('admin_fail', gid::text, 5, interval '15 minutes') then return 'admin_locked'; end if;
  select * into g from jfw.groups where id = gid;
  if not found then return 'no_group'; end if;
  if g.admin_hash <> extensions.crypt(jfw.norm(code), g.admin_hash) then
    perform jfw.note('admin_fail', gid::text);
    perform pg_sleep(1);
    return 'bad_admin';
  end if;
  return 'ok';
end $$;

create or replace function jfw.nick(n text) returns text
language plpgsql immutable set search_path = '' as $$
declare v text := btrim(regexp_replace(coalesce(n, ''), '\s+', ' ', 'g'));
begin
  if char_length(v) < 1 or char_length(v) > 20 then raise exception 'bad_nickname'; end if;
  return v;
end $$;

-- ---------- 網頁可以呼叫的函式 ----------

drop function if exists public.jfw_create_group(text, text);
drop function if exists public.jfw_join_group(text, text);
drop function if exists public.jfw_get_group(uuid, text);
drop function if exists public.jfw_add_spot(uuid, text, text, text, text, double precision, double precision, text);
drop function if exists public.jfw_remove_spot(uuid, text, uuid, text);
drop function if exists public.jfw_leave_group(uuid, text);
drop function if exists public.jfw_delete_group(uuid, text);
drop function if exists public.jfw_restore_group(uuid, text);
drop function if exists public.jfw_new_join_code(uuid, text);

-- 建立群組：回傳加入碼、管理碼、建立者的成員憑證（只在這一次回傳）
create function public.jfw_create_group(p_name text, p_nickname text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare
  who text := jfw.ip();
  gname text := btrim(coalesce(p_name, ''));
  jc text; ac text; tok text; gid uuid;
begin
  perform jfw.purge();
  if jfw.too_many('create', who, 5, interval '1 hour') then raise exception 'too_many_groups'; end if;
  if char_length(gname) < 1 or char_length(gname) > 40 then raise exception 'bad_name'; end if;
  jc := jfw.code(8);
  ac := jfw.code(12);
  tok := encode(extensions.gen_random_bytes(24), 'hex');
  insert into jfw.groups(name, join_hash, admin_hash)
    values (gname, jfw.h(jc), extensions.crypt(ac, extensions.gen_salt('bf', 10)))
    returning id into gid;
  insert into jfw.members(group_id, nickname, token_hash) values (gid, jfw.nick(p_nickname), jfw.h(tok));
  perform jfw.note('create', who);
  return json_build_object('group_id', gid, 'name', gname, 'join_code', jc, 'admin_code', ac, 'member_token', tok);
end $$;

-- 加入群組：同一個來源 15 分鐘內猜錯 8 次就暫停
create function public.jfw_join_group(p_join_code text, p_nickname text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare
  who text := jfw.ip();
  g jfw.groups; tok text; nk text;
begin
  if jfw.too_many('join_fail', who, 8, interval '15 minutes') then
    return json_build_object('error', 'too_many_attempts');
  end if;
  nk := jfw.nick(p_nickname);
  select * into g from jfw.groups where join_hash = jfw.h(jfw.norm(p_join_code)) and deleted_at is null;
  if not found then
    perform jfw.note('join_fail', who);
    perform pg_sleep(1);
    return json_build_object('error', 'bad_code');
  end if;
  if (select count(*) from jfw.members where group_id = g.id) >= 50 then raise exception 'group_full'; end if;
  tok := encode(extensions.gen_random_bytes(24), 'hex');
  insert into jfw.members(group_id, nickname, token_hash) values (g.id, nk, jfw.h(tok));
  return json_build_object('group_id', g.id, 'name', g.name, 'member_token', tok);
end $$;

-- 讀群組：成員名單和想去的點
create function public.jfw_get_group(p_group_id uuid, p_member_token text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members; g jfw.groups;
begin
  m := jfw.member(p_group_id, p_member_token);
  select * into g from jfw.groups where id = p_group_id;
  return json_build_object(
    'id', g.id, 'name', g.name, 'deleted_at', g.deleted_at,
    'me', m.id,
    'members', coalesce((select json_agg(json_build_object('id', x.id, 'nickname', x.nickname) order by x.created_at)
                           from jfw.members x where x.group_id = g.id), '[]'::json),
    'spots', case when g.deleted_at is not null then '[]'::json else
             coalesce((select json_agg(json_build_object('id', s.id, 'city', s.city, 'place_id', s.place_id,
                        'name', s.name, 'lat', s.lat, 'lng', s.lng, 'note', s.note,
                        'member_id', s.member_id, 'nickname', s.nickname, 'created_at', s.created_at)
                        order by s.created_at)
                         from jfw.spots s where s.group_id = g.id and s.deleted_at is null), '[]'::json) end);
end $$;

create function public.jfw_add_spot(p_group_id uuid, p_member_token text, p_city text, p_place_id text,
                                    p_name text, p_lat double precision, p_lng double precision, p_note text)
returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members; sid uuid; nm text := btrim(coalesce(p_name, ''));
begin
  m := jfw.member(p_group_id, p_member_token);
  if (select deleted_at from jfw.groups where id = p_group_id) is not null then raise exception 'group_deleted'; end if;
  if (select count(*) from jfw.spots where group_id = p_group_id and deleted_at is null) >= 300 then
    raise exception 'too_many_spots';
  end if;
  if char_length(nm) < 1 or char_length(nm) > 60 then raise exception 'bad_name'; end if;
  if p_place_id is not null and exists (select 1 from jfw.spots where group_id = p_group_id and city = p_city
                                         and place_id = p_place_id and deleted_at is null) then
    raise exception 'already_added';
  end if;
  insert into jfw.spots(group_id, city, place_id, name, lat, lng, note, member_id, nickname)
    values (p_group_id, p_city, nullif(p_place_id, ''), nm, p_lat, p_lng, nullif(btrim(coalesce(p_note, '')), ''),
            m.id, m.nickname)
    returning id into sid;
  return sid;
end $$;

-- 移除地點：自己加的可以直接移除；別人加的要管理碼
create function public.jfw_remove_spot(p_group_id uuid, p_member_token text, p_spot_id uuid, p_admin_code text)
returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members; s jfw.spots; st text;
begin
  m := jfw.member(p_group_id, p_member_token);
  select * into s from jfw.spots where id = p_spot_id and group_id = p_group_id and deleted_at is null;
  if not found then raise exception 'no_spot'; end if;
  if s.member_id is distinct from m.id then
    st := jfw.admin(p_group_id, p_admin_code);
    if st <> 'ok' then return json_build_object('error', st); end if;
  end if;
  update jfw.spots set deleted_at = now() where id = s.id;
  return json_build_object('ok', true);
end $$;

-- 離開群組：刪掉自己的暱稱（自己加的地點保留，顯示原本暱稱）
create function public.jfw_leave_group(p_group_id uuid, p_member_token text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members;
begin
  m := jfw.member(p_group_id, p_member_token);
  delete from jfw.members where id = m.id;
end $$;

-- 刪除群組（7 天內可救回）
create function public.jfw_delete_group(p_group_id uuid, p_admin_code text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare st text := jfw.admin(p_group_id, p_admin_code);
begin
  if st <> 'ok' then return json_build_object('error', st); end if;
  update jfw.groups set deleted_at = now() where id = p_group_id and deleted_at is null;
  return json_build_object('ok', true, 'deleted_at', (select deleted_at from jfw.groups where id = p_group_id));
end $$;

create function public.jfw_restore_group(p_group_id uuid, p_admin_code text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare st text := jfw.admin(p_group_id, p_admin_code);
begin
  if st <> 'ok' then return json_build_object('error', st); end if;
  update jfw.groups set deleted_at = null where id = p_group_id;
  return json_build_object('ok', true);
end $$;

-- 換一組加入碼：舊的邀請連結、加入碼立刻失效，已經在群組裡的人不受影響
create function public.jfw_new_join_code(p_group_id uuid, p_admin_code text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare st text := jfw.admin(p_group_id, p_admin_code); jc text;
begin
  if st <> 'ok' then return json_build_object('error', st); end if;
  jc := jfw.code(8);
  update jfw.groups set join_hash = jfw.h(jc) where id = p_group_id;
  return json_build_object('ok', true, 'join_code', jc);
end $$;

-- 權限：內部函式誰都不能直接呼叫；網頁只能呼叫 jfw_ 開頭的這 9 個
revoke all on all functions in schema jfw from public, anon, authenticated;
revoke all on function
  public.jfw_create_group(text, text),
  public.jfw_join_group(text, text),
  public.jfw_get_group(uuid, text),
  public.jfw_add_spot(uuid, text, text, text, text, double precision, double precision, text),
  public.jfw_remove_spot(uuid, text, uuid, text),
  public.jfw_leave_group(uuid, text),
  public.jfw_delete_group(uuid, text),
  public.jfw_restore_group(uuid, text),
  public.jfw_new_join_code(uuid, text)
from public;
grant execute on function
  public.jfw_create_group(text, text),
  public.jfw_join_group(text, text),
  public.jfw_get_group(uuid, text),
  public.jfw_add_spot(uuid, text, text, text, text, double precision, double precision, text),
  public.jfw_remove_spot(uuid, text, uuid, text),
  public.jfw_leave_group(uuid, text),
  public.jfw_delete_group(uuid, text),
  public.jfw_restore_group(uuid, text),
  public.jfw_new_join_code(uuid, text)
to anon, authenticated;
