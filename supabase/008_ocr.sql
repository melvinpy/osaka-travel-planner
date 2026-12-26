-- JAPAN FREE Walking：點餐（拍菜單轉文字）用的次數紀錄
-- 007 之後跑。只新增一張表和一個內部函式，不改前面任何表或函式。可重跑。
--
-- 拍照轉文字由 Edge Function jfw-ocr 呼叫 Google Cloud Vision（金鑰放在 Supabase 的 Edge Function secret
-- GOOGLE_VISION_API_KEY，不在 repo 裡）。每次轉文字前，jfw-ocr 用資料庫直連呼叫 jfw.ocr_claim：
-- * 驗成員憑證（跟其他 jfw_ 函式一樣），群組已刪除就不行。
-- * 每個群組 24 小時內最多 30 張、每人每分鐘最多 6 張、全站每個月最多 900 張（Cloud Vision 每月免費 1000 張）。
-- 這個函式只給 Edge Function 用，網頁的公開金鑰呼叫不到。

create table if not exists jfw.ocr_log (
  id          uuid primary key default gen_random_uuid(),
  group_id    uuid not null references jfw.groups(id) on delete cascade,
  member_id   uuid references jfw.members(id) on delete set null,
  created_at  timestamptz not null default now()
);
create index if not exists ocr_log_group_idx  on jfw.ocr_log(group_id, created_at);
create index if not exists ocr_log_member_idx on jfw.ocr_log(member_id, created_at);
create index if not exists ocr_log_time_idx   on jfw.ocr_log(created_at);
alter table jfw.ocr_log enable row level security;
revoke all on jfw.ocr_log from public, anon, authenticated;
comment on table jfw.ocr_log is 'Deny-all RLS on purpose: written only by jfw.ocr_claim, which only the jfw-ocr Edge Function calls over a direct DB connection.';

create or replace function jfw.ocr_claim(p_group_id uuid, p_member_token text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members; used_month int; used_group int;
begin
  m := jfw.member(p_group_id, p_member_token);
  if (select deleted_at from jfw.groups where id = p_group_id) is not null then raise exception 'group_deleted'; end if;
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
revoke all on function jfw.ocr_claim(uuid, text) from public, anon, authenticated;
