-- JAPAN FREE Walking：點餐拍菜單時順便翻成中文，用的字數紀錄
-- 014 之後跑。只新增一張表和一個內部函式，不改前面任何表或函式。可重跑。
--
-- 翻譯由 Edge Function jfw-ocr 在轉完文字後呼叫 Google Cloud Translation（Basic v2，日文→繁體中文）。
-- 金鑰是 Supabase 的 Edge Function secret：有 GOOGLE_TRANSLATE_API_KEY 就用它，沒有就用 GOOGLE_VISION_API_KEY
-- （那把金鑰要另外允許 Cloud Translation API）。翻譯前 jfw-ocr 用資料庫直連呼叫 jfw.tr_claim：
-- * 群組要是能用拍照轉文字的群組（ocr_claim 已經驗過成員和次數）。
-- * 每個群組 24 小時 2 萬字、全站每月 45 萬字（Translation 每月免費 50 萬字）。超過就只給日文、不翻。
-- 這個函式只給 Edge Function 用，網頁的公開金鑰呼叫不到。

create table if not exists jfw.tr_log (
  id          uuid primary key default gen_random_uuid(),
  group_id    uuid not null references jfw.groups(id) on delete cascade,
  chars       int not null check (chars between 1 and 20000),
  created_at  timestamptz not null default now()
);
create index if not exists tr_log_group_idx on jfw.tr_log(group_id, created_at);
create index if not exists tr_log_time_idx  on jfw.tr_log(created_at);
alter table jfw.tr_log enable row level security;
revoke all on jfw.tr_log from public, anon, authenticated;
comment on table jfw.tr_log is 'Deny-all RLS on purpose: written only by jfw.tr_claim, which only the jfw-ocr Edge Function calls over a direct DB connection.';

create or replace function jfw.tr_claim(p_group_id uuid, p_chars int) returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare used_month bigint; used_group bigint; nid uuid;
begin
  if p_chars is null or p_chars < 1 or p_chars > 20000 then raise exception 'bad_text'; end if;
  if not coalesce((select paid_features and deleted_at is null from jfw.groups where id = p_group_id), false) then raise exception 'group_not_allowed'; end if;
  select coalesce(sum(chars), 0) into used_group from jfw.tr_log where group_id = p_group_id and created_at > now() - interval '24 hours';
  if used_group + p_chars > 20000 then raise exception 'tr_group_limit'; end if;
  select coalesce(sum(chars), 0) into used_month from jfw.tr_log where created_at >= date_trunc('month', now() at time zone 'utc') at time zone 'utc';
  if used_month + p_chars > 450000 then raise exception 'tr_month_limit'; end if;
  insert into jfw.tr_log(group_id, chars) values (p_group_id, p_chars) returning id into nid;
  delete from jfw.tr_log where created_at < now() - interval '70 days';
  return nid;
end $$;
revoke all on function jfw.tr_claim(uuid, int) from public, anon, authenticated;

-- 翻譯失敗（例如 API 還沒開）時把剛記的字數退回
create or replace function jfw.tr_unclaim(p_id uuid) returns void
language sql volatile security definer set search_path = '' as $$
  delete from jfw.tr_log where id = p_id;
$$;
revoke all on function jfw.tr_unclaim(uuid) from public, anon, authenticated;
