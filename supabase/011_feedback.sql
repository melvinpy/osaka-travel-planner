-- 011 意見回饋（只加不改既有資料）
-- * 網站頁尾「意見回饋」：任何人都能留一段話（最多 1000 字）和選填暱稱，存進 jfw.feedback。
-- * 公開金鑰讀不到（RLS 開著、沒有授權）；網站主人在 Supabase 後台 Table Editor → schema「jfw」→ feedback 看。
-- * 防灌水：同一個網路 1 小時 5 則、24 小時 20 則；全站 24 小時 300 則。網路只存雜湊，不存 IP。

create table if not exists jfw.feedback (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  nickname text check (nickname is null or char_length(nickname) <= 20),
  message text not null check (char_length(message) between 1 and 1000),
  site_version text check (site_version is null or char_length(site_version) <= 40)
);
alter table jfw.feedback enable row level security;
revoke all on jfw.feedback from public, anon, authenticated;

create or replace function public.jfw_feedback(p_message text, p_nickname text default null, p_version text default null) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare
  who text := jfw.ip();
  msg text := btrim(coalesce(p_message, ''));
  nk text := nullif(btrim(coalesce(p_nickname, '')), '');
  ver text := nullif(left(btrim(coalesce(p_version, '')), 40), '');
begin
  if char_length(msg) < 2 then return json_build_object('error', 'fb_empty'); end if;
  if char_length(msg) > 1000 then return json_build_object('error', 'fb_long'); end if;
  if nk is not null and char_length(nk) > 20 then return json_build_object('error', 'bad_nickname'); end if;
  if jfw.too_many('feedback', who, 5, interval '1 hour') or jfw.too_many('feedback', who, 20, interval '24 hours') then
    return json_build_object('error', 'fb_too_many');
  end if;
  if (select count(*) from jfw.feedback where created_at > now() - interval '24 hours') >= 300 then
    return json_build_object('error', 'fb_busy');
  end if;
  insert into jfw.feedback(nickname, message, site_version) values (nk, msg, ver);
  perform jfw.note('feedback', who);
  return json_build_object('ok', true);
end $$;
revoke all on function public.jfw_feedback(text, text, text) from public;
grant execute on function public.jfw_feedback(text, text, text) to anon, authenticated;
