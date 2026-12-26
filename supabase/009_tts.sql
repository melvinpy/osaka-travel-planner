-- JAPAN FREE Walking：點餐朗讀（Google 日文語音）用的次數紀錄
-- 008 之後跑。只新增一張表和一個內部函式，不改前面任何表或函式。可重跑。
--
-- 朗讀由 Edge Function jfw-tts 呼叫 Google Cloud Text-to-Speech（Neural2 日文聲音）。金鑰是 Supabase 的
-- Edge Function secret：有 GOOGLE_TTS_API_KEY 就用它，沒有就用 GOOGLE_VISION_API_KEY（那把金鑰要另外允許
-- Cloud Text-to-Speech API）。每次朗讀前，jfw-tts 用資料庫直連呼叫 jfw.tts_claim：
-- * 驗成員憑證，群組已刪除就不行。
-- * 每人每分鐘 10 次、每個群組 24 小時 100 次、全站每月 90 萬字（Neural2 每月免費 100 萬字）。
-- 這個函式只給 Edge Function 用，網頁的公開金鑰呼叫不到。

create table if not exists jfw.tts_log (
  id          uuid primary key default gen_random_uuid(),
  group_id    uuid not null references jfw.groups(id) on delete cascade,
  member_id   uuid references jfw.members(id) on delete set null,
  chars       int not null check (chars between 1 and 500),
  created_at  timestamptz not null default now()
);
create index if not exists tts_log_group_idx  on jfw.tts_log(group_id, created_at);
create index if not exists tts_log_member_idx on jfw.tts_log(member_id, created_at);
create index if not exists tts_log_time_idx   on jfw.tts_log(created_at);
alter table jfw.tts_log enable row level security;
revoke all on jfw.tts_log from public, anon, authenticated;
comment on table jfw.tts_log is 'Deny-all RLS on purpose: written only by jfw.tts_claim, which only the jfw-tts Edge Function calls over a direct DB connection.';

create or replace function jfw.tts_claim(p_group_id uuid, p_member_token text, p_chars int) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members; used_month bigint; used_group int;
begin
  m := jfw.member(p_group_id, p_member_token);
  if (select deleted_at from jfw.groups where id = p_group_id) is not null then raise exception 'group_deleted'; end if;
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
revoke all on function jfw.tts_claim(uuid, text, int) from public, anon, authenticated;
