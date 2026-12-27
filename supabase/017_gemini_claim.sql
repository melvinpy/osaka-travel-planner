-- JAPAN FREE Walking：點餐翻譯改兩段式後，Gemini 每一批的次數紀錄
-- 016 之後跑。只新增一張表和一個內部函式，不改前面任何表或函式。可重跑。
--
-- 拍完菜單先出「暫譯」（對照表＋快取＋Google 翻譯），網頁再一批一批（每批最多 10 道）請 jfw-ocr 問 Gemini。
-- 每批問之前 jfw-ocr 用資料庫直連呼叫 jfw.gm_claim：
-- * 要是群組成員、群組要能用拍照轉文字（paid_features）。
-- * 每人每分鐘 25 批、每群組 24 小時 300 批、全站 24 小時 1000 批，保護 Gemini 免費額度。超過就留著暫譯。
-- 這個函式只給 Edge Function 用，網頁的公開金鑰呼叫不到。

create table if not exists jfw.gm_log (
  id          bigint generated always as identity primary key,
  group_id    uuid not null references jfw.groups(id) on delete cascade,
  member_id   uuid not null,
  created_at  timestamptz not null default now()
);
create index if not exists gm_log_group_idx on jfw.gm_log(group_id, created_at);
create index if not exists gm_log_member_idx on jfw.gm_log(member_id, created_at);
create index if not exists gm_log_time_idx on jfw.gm_log(created_at);
alter table jfw.gm_log enable row level security;
revoke all on jfw.gm_log from public, anon, authenticated;
comment on table jfw.gm_log is 'Deny-all RLS on purpose: written only by jfw.gm_claim, which only the jfw-ocr Edge Function calls over a direct DB connection.';

create or replace function jfw.gm_claim(p_group_id uuid, p_member_token text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members;
begin
  m := jfw.member(p_group_id, p_member_token);
  if not coalesce((select paid_features and deleted_at is null from jfw.groups where id = p_group_id), false) then raise exception 'group_not_allowed'; end if;
  if (select count(*) from jfw.gm_log where member_id = m.id and created_at > now() - interval '1 minute') >= 25 then raise exception 'too_fast'; end if;
  if (select count(*) from jfw.gm_log where group_id = p_group_id and created_at > now() - interval '24 hours') >= 300 then raise exception 'gm_group_limit'; end if;
  if (select count(*) from jfw.gm_log where created_at > now() - interval '24 hours') >= 1000 then raise exception 'gm_day_limit'; end if;
  insert into jfw.gm_log(group_id, member_id) values (p_group_id, m.id);
  delete from jfw.gm_log where created_at < now() - interval '3 days';
end $$;
revoke all on function jfw.gm_claim(uuid, text) from public, anon, authenticated;
