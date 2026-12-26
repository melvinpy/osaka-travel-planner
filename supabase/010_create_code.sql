-- 010 開群組碼（只加不改既有資料）
-- * 開新群組要輸入「開群組碼」，伺服器驗。碼存在 jfw.create_code（只有 1 列），
--   外人用公開金鑰讀不到；網站主人在 Supabase 後台 Table Editor → schema「jfw」→ create_code 看得到、改得了。
-- * 碼在套用時隨機產生，不寫進 repo。
-- * jfw.groups 加 paid_features：只有這種群組能用拍照轉文字和 Google 語音（jfw.ocr_claim / jfw.tts_claim 會驗）。
--   既有的群組一次標成可用；之後用開群組碼建的群組自動可用。
-- * 開群組碼錯 8 次／15 分鐘（同一個網路）就暫停。
-- * 換碼：update jfw.create_code set code = jfw.code(8), updated_at = now() where id = 1;

create table if not exists jfw.create_code (
  id int primary key default 1 check (id = 1),
  code text not null check (char_length(jfw.norm(code)) between 6 and 20),
  note text not null default '開新群組要輸入的碼。要換碼就改 code 這一格（英文和數字，6 到 20 個字，不分大小寫）。已經開好的群組不受影響。',
  updated_at timestamptz not null default now()
);
alter table jfw.create_code enable row level security;
revoke all on jfw.create_code from public, anon, authenticated;
insert into jfw.create_code(id, code) values (1, jfw.code(8)) on conflict (id) do nothing;

alter table jfw.groups add column if not exists paid_features boolean not null default false;
update jfw.groups set paid_features = true where paid_features = false and created_at < now();

-- 舊網頁（沒帶開群組碼）呼叫：回一個明確的錯誤，不再建群組
create or replace function public.jfw_create_group(p_name text, p_nickname text) returns json
language plpgsql volatile security definer set search_path = '' as $$
begin
  return json_build_object('error', 'need_create_code');
end $$;

create or replace function public.jfw_create_group(p_name text, p_nickname text, p_create_code text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare
  who text := jfw.ip();
  gname text := btrim(coalesce(p_name, ''));
  want text;
  jc text; ac text; tok text; gid uuid;
begin
  perform jfw.purge();
  if jfw.too_many('create_fail', who, 8, interval '15 minutes') then
    return json_build_object('error', 'too_many_create_code');
  end if;
  select jfw.norm(code) into want from jfw.create_code where id = 1;
  if want is null or want = '' or jfw.norm(p_create_code) <> want then
    perform jfw.note('create_fail', who);
    perform pg_sleep(1);
    return json_build_object('error', 'bad_create_code');
  end if;
  if jfw.too_many('create', who, 5, interval '1 hour') then raise exception 'too_many_groups'; end if;
  if char_length(gname) < 1 or char_length(gname) > 40 then raise exception 'bad_name'; end if;
  jc := jfw.code(8);
  ac := jfw.code(12);
  tok := encode(extensions.gen_random_bytes(24), 'hex');
  insert into jfw.groups(name, join_hash, admin_hash, paid_features)
    values (gname, jfw.h(jc), extensions.crypt(ac, extensions.gen_salt('bf', 10)), true)
    returning id into gid;
  insert into jfw.members(group_id, nickname, token_hash) values (gid, jfw.nick(p_nickname), jfw.h(tok));
  perform jfw.note('create', who);
  return json_build_object('group_id', gid, 'name', gname, 'join_code', jc, 'admin_code', ac, 'member_token', tok);
end $$;
revoke all on function public.jfw_create_group(text, text, text) from public;
grant execute on function public.jfw_create_group(text, text, text) to anon, authenticated;

create or replace function jfw.ocr_claim(p_group_id uuid, p_member_token text) returns json
language plpgsql security definer set search_path = '' as $$
declare m jfw.members; used_month int; used_group int;
begin
  m := jfw.member(p_group_id, p_member_token);
  if (select deleted_at from jfw.groups where id = p_group_id) is not null then raise exception 'group_deleted'; end if;
  if not coalesce((select paid_features from jfw.groups where id = p_group_id), false) then raise exception 'group_not_allowed'; end if;
  if (select count(*) from jfw.ocr_log where member_id = m.id and created_at > now() - interval '1 minute') >= 6 then
    raise exception 'too_fast';
  end if;
  select count(*) into used_group from jfw.ocr_log where group_id = p_group_id and created_at > now() - interval '24 hours';
  if used_group >= 30 then raise exception 'ocr_group_limit'; end if;
  select count(*) into used_month from jfw.ocr_log where created_at >= date_trunc('month', now() at time zone 'utc') at time zone 'utc';
  if used_month >= 900 then raise exception 'ocr_month_limit'; end if;
  insert into jfw.ocr_log(group_id, member_id) values (p_group_id, m.id);
  delete from jfw.ocr_log where created_at < now() - interval '70 days';
  return json_build_object('group_left', 29 - used_group, 'month_left', 899 - used_month);
end $$;

create or replace function jfw.tts_claim(p_group_id uuid, p_member_token text, p_chars int) returns json
language plpgsql security definer set search_path = '' as $$
declare m jfw.members; used_month bigint; used_group int;
begin
  m := jfw.member(p_group_id, p_member_token);
  if (select deleted_at from jfw.groups where id = p_group_id) is not null then raise exception 'group_deleted'; end if;
  if not coalesce((select paid_features from jfw.groups where id = p_group_id), false) then raise exception 'group_not_allowed'; end if;
  if p_chars is null or p_chars < 1 or p_chars > 500 then raise exception 'bad_text'; end if;
  if (select count(*) from jfw.tts_log where member_id = m.id and created_at > now() - interval '1 minute') >= 10 then
    raise exception 'too_fast';
  end if;
  select count(*) into used_group from jfw.tts_log where group_id = p_group_id and created_at > now() - interval '24 hours';
  if used_group >= 100 then raise exception 'tts_group_limit'; end if;
  select coalesce(sum(chars), 0) into used_month from jfw.tts_log where created_at >= date_trunc('month', now() at time zone 'utc') at time zone 'utc';
  if used_month + p_chars > 900000 then raise exception 'tts_month_limit'; end if;
  insert into jfw.tts_log(group_id, member_id, chars) values (p_group_id, m.id, p_chars);
  delete from jfw.tts_log where created_at < now() - interval '70 days';
  return json_build_object('group_left', 99 - used_group, 'month_chars_left', 900000 - used_month - p_chars);
end $$;
revoke all on function jfw.ocr_claim(uuid, text) from public, anon, authenticated;
revoke all on function jfw.tts_claim(uuid, text, int) from public, anon, authenticated;
