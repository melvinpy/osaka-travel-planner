-- 014 群組起訖日、結束後唯讀、自動刪除；開群組碼每組最多開 2 團（只加不改既有資料）
-- * jfw.groups 加 trip_start / trip_end（出發日、回程日）。日期都用台灣時間（Asia/Taipei）算。
-- * 建群組：要填出發日和回程日；出發日前 5 天才能建；回程日不能早於今天；一趟最多 30 天。
-- * 回程日當天還能正常用。回程後 5 天（回程日 +1 到 +5）群組只能看、不能改，可以「下載這趟的資料」。
--   改東西的函式會收到 group_readonly（用觸發器統一擋，不用每個函式各改一次）。
-- * 回程日 +6 天起資料自動刪除：jfw.member() 先擋成 group_expired，每天 00:05（台灣）的排程 jfw-trip-purge 真的刪掉。
-- * 開群組碼：jfw.create_code 加 uses。每用一次 +1，用滿 2 次自動換一組新碼、uses 歸 0。
--   新碼在 Supabase 後台 Table Editor → schema「jfw」→ create_code 的 code 那一格。
-- * 沒有起訖日的舊群組（trip_end 是 null）不受影響。

alter table jfw.groups add column if not exists trip_start date;
alter table jfw.groups add column if not exists trip_end date;
alter table jfw.create_code add column if not exists uses int not null default 0;
update jfw.create_code
   set note = '開新群組要輸入的碼。每組碼最多開 2 團，開滿會自動換成新的碼，新碼就在 code 這一格；uses 是這組碼已經開了幾團。也可以自己改 code（英文和數字，6 到 20 個字）。'
 where id = 1;

create or replace function jfw.today() returns date
language sql stable set search_path = '' as
$$ select (now() at time zone 'Asia/Taipei')::date $$;

-- open：正常；readonly：回程後 5 天只能看；gone：該刪了
create or replace function jfw.trip_state(e date) returns text
language sql stable set search_path = '' as $$
  select case when e is null or jfw.today() <= e then 'open'
              when jfw.today() <= e + 5 then 'readonly'
              else 'gone' end
$$;

-- 成員驗證：多擋「已過期」的群組
create or replace function jfw.member(gid uuid, tok text) returns jfw.members
language plpgsql volatile set search_path = '' as $$
declare m jfw.members;
begin
  select * into m from jfw.members
   where group_id = gid and token_hash = jfw.h(coalesce(tok, ''));
  if not found then raise exception 'not_member'; end if;
  if jfw.trip_state((select trip_end from jfw.groups where id = gid)) = 'gone' then raise exception 'group_expired'; end if;
  update jfw.members set last_seen = now() where id = m.id and last_seen < now() - interval '1 hour';
  return m;
end $$;

-- 唯讀期間擋所有「從網頁來的」修改。排程（沒有 request.headers）和清除程式（jfw.sys=1）不擋。
create or replace function jfw.ro_guard() returns trigger
language plpgsql set search_path = '' as $$
declare r jsonb; gid uuid; e date;
begin
  if coalesce(current_setting('jfw.sys', true), '') = '1' then return coalesce(new, old); end if;
  if coalesce(current_setting('request.headers', true), '') = '' then return coalesce(new, old); end if;
  r := to_jsonb(coalesce(new, old));
  if r ? 'group_id' then gid := (r ->> 'group_id')::uuid;
  elsif r ? 'spot_id' then select s.group_id into gid from jfw.spots s where s.id = (r ->> 'spot_id')::uuid;
  elsif r ? 'message_id' then select x.group_id into gid from jfw.messages x where x.id = (r ->> 'message_id')::uuid;
  end if;
  if gid is null then return coalesce(new, old); end if;
  select trip_end into e from jfw.groups where id = gid;
  if jfw.trip_state(e) <> 'open' then raise exception 'group_readonly'; end if;
  return coalesce(new, old);
end $$;

do $$
declare t text;
begin
  foreach t in array array['spots','messages','voice','votes','checkins','visit_notes','expenses','timers','ocr_log','tts_log'] loop
    execute format('drop trigger if exists jfw_ro_guard on jfw.%I', t);
    execute format('create trigger jfw_ro_guard before insert or update or delete on jfw.%I for each row execute function jfw.ro_guard()', t);
  end loop;
end $$;

-- 清除：多刪「回程後超過 5 天」的群組
create or replace function jfw.purge() returns void
language plpgsql volatile set search_path = '' as $$
begin
  perform set_config('jfw.sys', '1', true);
  delete from jfw.groups   where deleted_at < now() - interval '7 days';
  delete from jfw.groups   where trip_end is not null and trip_end + 5 < jfw.today();
  delete from jfw.spots    where deleted_at < now() - interval '7 days';
  delete from jfw.attempts where at < now() - interval '1 day';
  perform set_config('jfw.sys', '', true);
end $$;

create or replace function jfw.chat_purge() returns void
language plpgsql volatile set search_path = '' as $$
begin
  perform set_config('jfw.sys', '1', true);
  delete from jfw.messages where created_at < now() - interval '90 days';
  delete from jfw.messages where to_id is not null and sender_id is null;
  perform set_config('jfw.sys', '', true);
end $$;

select cron.unschedule(jobid) from cron.job where jobname = 'jfw-trip-purge';
select cron.schedule('jfw-trip-purge', '5 16 * * *', 'select jfw.purge()');

-- 舊網頁（沒帶日期）
create or replace function public.jfw_create_group(p_name text, p_nickname text, p_create_code text) returns json
language plpgsql volatile security definer set search_path = '' as $$
begin
  return json_build_object('error', 'need_dates');
end $$;

create or replace function public.jfw_create_group(p_name text, p_nickname text, p_create_code text, p_start date, p_end date) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare
  who text := jfw.ip();
  gname text := btrim(coalesce(p_name, ''));
  cc jfw.create_code;
  jc text; ac text; tok text; gid uuid; t date := jfw.today();
begin
  perform jfw.purge();
  if jfw.too_many('create_fail', who, 8, interval '15 minutes') then
    return json_build_object('error', 'too_many_create_code');
  end if;
  if p_start is null or p_end is null or p_end < p_start then return json_build_object('error', 'bad_dates'); end if;
  if p_end - p_start > 30 then return json_build_object('error', 'trip_too_long'); end if;
  if p_end < t then return json_build_object('error', 'trip_over'); end if;
  if p_start - 5 > t then return json_build_object('error', 'too_early', 'open_on', p_start - 5); end if;
  select * into cc from jfw.create_code where id = 1 for update;
  if cc.code is null or jfw.norm(cc.code) = '' or jfw.norm(p_create_code) <> jfw.norm(cc.code) then
    perform jfw.note('create_fail', who);
    perform pg_sleep(1);
    return json_build_object('error', 'bad_create_code');
  end if;
  if jfw.too_many('create', who, 5, interval '1 hour') then raise exception 'too_many_groups'; end if;
  if char_length(gname) < 1 or char_length(gname) > 40 then raise exception 'bad_name'; end if;
  jc := jfw.code(8);
  ac := jfw.code(12);
  tok := encode(extensions.gen_random_bytes(24), 'hex');
  insert into jfw.groups(name, join_hash, admin_hash, paid_features, trip_start, trip_end)
    values (gname, jfw.h(jc), extensions.crypt(ac, extensions.gen_salt('bf', 10)), true, p_start, p_end)
    returning id into gid;
  insert into jfw.members(group_id, nickname, token_hash) values (gid, jfw.nick(p_nickname), jfw.h(tok));
  perform jfw.note('create', who);
  -- 這組開群組碼用滿 2 團就換新碼
  if cc.uses + 1 >= 2 then
    update jfw.create_code set code = jfw.code(8), uses = 0, updated_at = now() where id = 1;
  else
    update jfw.create_code set uses = cc.uses + 1, updated_at = now() where id = 1;
  end if;
  return json_build_object('group_id', gid, 'name', gname, 'join_code', jc, 'admin_code', ac, 'member_token', tok,
                           'trip_start', p_start, 'trip_end', p_end);
end $$;
revoke all on function public.jfw_create_group(text, text, text, date, date) from public;
grant execute on function public.jfw_create_group(text, text, text, date, date) to anon, authenticated;

-- 加入：回程後就不能再加入
create or replace function public.jfw_join_group(p_join_code text, p_nickname text) returns json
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
  if jfw.trip_state(g.trip_end) <> 'open' then return json_build_object('error', 'trip_over_join'); end if;
  if (select count(*) from jfw.members where group_id = g.id) >= 50 then raise exception 'group_full'; end if;
  tok := encode(extensions.gen_random_bytes(24), 'hex');
  insert into jfw.members(group_id, nickname, token_hash) values (g.id, nk, jfw.h(tok));
  return json_build_object('group_id', g.id, 'name', g.name, 'member_token', tok);
end $$;

-- 群組資料：多回傳起訖日和狀態
create or replace function public.jfw_get_group(p_group_id uuid, p_member_token text) returns json
language plpgsql security definer set search_path = '' as $$
declare m jfw.members; g jfw.groups;
begin
  m := jfw.member(p_group_id, p_member_token);
  select * into g from jfw.groups where id = p_group_id;
  return json_build_object(
    'id', g.id, 'name', g.name, 'deleted_at', g.deleted_at,
    'trip_start', g.trip_start, 'trip_end', g.trip_end, 'state', jfw.trip_state(g.trip_end),
    'delete_on', g.trip_end + 6, 'today', jfw.today(),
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

-- 下載這趟的資料：一次給齊（看得到的聊天、想去的點和投票、打卡和留言、費用）。語音只給長度，不給聲音檔。
create or replace function public.jfw_export(p_group_id uuid, p_member_token text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members; g jfw.groups;
begin
  m := jfw.member(p_group_id, p_member_token);
  if jfw.too_many('export', m.id::text, 10, interval '10 minutes') then raise exception 'too_fast'; end if;
  perform jfw.note('export', m.id::text);
  select * into g from jfw.groups where id = p_group_id;
  return json_build_object(
    'name', g.name, 'trip_start', g.trip_start, 'trip_end', g.trip_end, 'state', jfw.trip_state(g.trip_end),
    'delete_on', g.trip_end + 6, 'exported_at', now(), 'me', m.id, 'my_name', m.nickname,
    'members', coalesce((select json_agg(json_build_object('id', x.id, 'nickname', x.nickname) order by x.created_at)
                           from jfw.members x where x.group_id = g.id), '[]'::json),
    'spots', coalesce((select json_agg(json_build_object('city', s.city, 'name', s.name, 'note', s.note,
                 'nickname', s.nickname, 'created_at', s.created_at,
                 'yes',  coalesce((select json_agg(x.nickname) from jfw.votes v join jfw.members x on x.id = v.member_id where v.spot_id = s.id and v.choice = 'yes'), '[]'::json),
                 'meh',  coalesce((select json_agg(x.nickname) from jfw.votes v join jfw.members x on x.id = v.member_id where v.spot_id = s.id and v.choice = 'meh'), '[]'::json),
                 'rest', coalesce((select json_agg(x.nickname) from jfw.votes v join jfw.members x on x.id = v.member_id where v.spot_id = s.id and v.choice = 'rest'), '[]'::json))
                 order by s.city, s.created_at)
               from jfw.spots s where s.group_id = g.id and s.deleted_at is null), '[]'::json),
    'checkins', coalesce((select json_agg(json_build_object('nickname', c.nickname, 'city', c.city, 'key', c.place_key,
                 'name', c.name, 'date', c.visit_date, 'at', c.created_at) order by c.visit_date, c.created_at)
               from jfw.checkins c where c.group_id = g.id), '[]'::json),
    'notes', coalesce((select json_agg(json_build_object('nickname', v.nickname, 'key', v.place_key, 'date', v.visit_date,
                 'body', v.body, 'at', v.created_at) order by v.created_at)
               from jfw.visit_notes v where v.group_id = g.id), '[]'::json),
    'messages', coalesce((select json_agg(json_build_object('nickname', x.nickname, 'from', x.sender_id, 'to', x.to_id,
                 'to_name', (select y.nickname from jfw.members y where y.id = x.to_id),
                 'body', x.body, 'kind', x.kind, 'dur', x.dur_ms, 'at', x.created_at) order by x.created_at)
               from jfw.messages x where jfw.can_see(x, m) and x.deleted_at is null), '[]'::json),
    'expenses', coalesce((select json_agg(json_build_object('nickname', e.nickname,
                 'payer_name', coalesce(e.payer_name, e.nickname), 'share_names', e.share_names,
                 'date', e.date, 'cur', e.cur, 'amt', e.amt, 'rate', e.rate, 'twd', e.twd, 'pay', e.pay,
                 'cat', e.cat, 'note', e.note, 'n', e.n) order by e.date, e.created_at)
               from jfw.expenses e where e.group_id = g.id), '[]'::json));
end $$;
revoke all on function public.jfw_export(uuid, text) from public;
grant execute on function public.jfw_export(uuid, text) to anon, authenticated;
