-- JAPAN FREE Walking：集合倒數（碼錶）
-- 006 之後跑。只新增一張表、幾個函式和一個排程，不改前面任何表或函式。可重跑。
--
-- 用法：大家進景點各走各的，約好 2 小時後碰面。有人在那個點按「⏱ 集合」設 2 小時，
-- 群組每個人都看得到倒數；剩 10 分鐘和時間到，伺服器會在群組聊天貼提醒並送推播（網站沒開也收得到）。
--
-- 安全設計跟前面一樣：表在不對外的 jfw schema、RLS 開沒有 policy、權限全收，網頁只能透過要帶成員憑證的函式存取。
-- * 倒數 5 分鐘到 10 小時；每個群組同時最多 5 個。群組成員都可以取消（大家提早到了就收掉）。
-- * 提醒由 pg_cron 每 30 秒檢查一次（Supabase 內建，免費），所以提醒最多晚約半分鐘。
-- * 提醒訊息用 sender_id = null 寫進群組聊天，原本的 jfw-push 會推給群組所有開了通知的人。

create extension if not exists pg_cron;

create table if not exists jfw.timers (
  id           uuid primary key default gen_random_uuid(),
  group_id     uuid not null references jfw.groups(id) on delete cascade,
  member_id    uuid references jfw.members(id) on delete set null,
  nickname     text not null,
  label        text not null check (char_length(label) between 1 and 60),
  minutes      int  not null check (minutes between 5 and 600),
  ends_at      timestamptz not null,
  warned_at    timestamptz,
  ended_at     timestamptz,
  cancelled_at timestamptz,
  created_at   timestamptz not null default now()
);
create index if not exists timers_group_idx on jfw.timers(group_id, ends_at);
create index if not exists timers_due_idx on jfw.timers(ends_at) where ended_at is null and cancelled_at is null;
alter table jfw.timers enable row level security;
revoke all on jfw.timers from public, anon, authenticated;
comment on table jfw.timers is 'Deny-all RLS on purpose: only the public.jfw_* SECURITY DEFINER functions and the jfw.timer_tick cron job read or write.';

create or replace function jfw.timer_json(t jfw.timers) returns json
language sql stable set search_path = '' as $$
  select json_build_object('id', t.id, 'member', t.member_id, 'nickname', t.nickname, 'label', t.label,
    'minutes', t.minutes, 'ends_at', t.ends_at, 'created_at', t.created_at)
$$;

-- 時間長度的中文：90 → 1 小時 30 分
create or replace function jfw.dur_txt(m int) returns text
language sql immutable set search_path = '' as $$
  select case when m >= 60 then (m / 60)::text || ' 小時' || case when m % 60 > 0 then ' ' || (m % 60)::text || ' 分' else '' end
              else m::text || ' 分鐘' end
$$;

-- 開始倒數
create or replace function public.jfw_timer_start(p_group_id uuid, p_member_token text, p_label text, p_minutes int) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members; l text := btrim(coalesce(p_label, '')); t jfw.timers;
begin
  m := jfw.member(p_group_id, p_member_token);
  if (select deleted_at from jfw.groups where id = p_group_id) is not null then raise exception 'group_deleted'; end if;
  if char_length(l) < 1 or char_length(l) > 60 then raise exception 'bad_name'; end if;
  if p_minutes is null or p_minutes < 5 or p_minutes > 600 then raise exception 'bad_minutes'; end if;
  if (select count(*) from jfw.timers where group_id = p_group_id and cancelled_at is null and ended_at is null) >= 5 then
    raise exception 'too_many_timers';
  end if;
  if (select count(*) from jfw.timers where member_id = m.id and created_at > now() - interval '1 minute') >= 5 then
    raise exception 'too_fast';
  end if;
  insert into jfw.timers(group_id, member_id, nickname, label, minutes, ends_at, warned_at)
    values (p_group_id, m.id, m.nickname, l, p_minutes, now() + make_interval(mins => p_minutes),
            case when p_minutes <= 10 then now() end)
    returning * into t;
  begin
    perform public.jfw_chat_send(p_group_id, p_member_token, null,
      '⏱ 集合倒數 ' || jfw.dur_txt(p_minutes) || '：' || l || '。剩 10 分鐘和時間到會提醒大家。');
  exception when others then null;
  end;
  return jfw.timer_json(t);
end $$;

-- 取消（群組成員都可以）
create or replace function public.jfw_timer_cancel(p_group_id uuid, p_member_token text, p_timer_id uuid) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members; t jfw.timers;
begin
  m := jfw.member(p_group_id, p_member_token);
  update jfw.timers set cancelled_at = now()
   where id = p_timer_id and group_id = p_group_id and cancelled_at is null and ended_at is null
   returning * into t;
  if t.id is null then raise exception 'no_timer'; end if;
  begin
    perform public.jfw_chat_send(p_group_id, p_member_token, null, '⏱ 取消了集合倒數：' || t.label);
  exception when others then null;
  end;
  return json_build_object('ok', true);
end $$;

-- 進行中（和剛結束 30 分鐘內）的倒數，附伺服器時間讓網頁校正手機時鐘
create or replace function public.jfw_timers(p_group_id uuid, p_member_token text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members;
begin
  m := jfw.member(p_group_id, p_member_token);
  return json_build_object('now', now(), 'timers', coalesce((
    select json_agg(jfw.timer_json(t) order by t.ends_at) from jfw.timers t
     where t.group_id = p_group_id and t.cancelled_at is null and t.ends_at > now() - interval '30 minutes'), '[]'::json));
end $$;

-- 排程：剩 10 分鐘、時間到，各在群組聊天貼一次提醒並推播
create or replace function jfw.timer_tick() returns void
language plpgsql volatile security definer set search_path = '' as $$
declare t jfw.timers; x jfw.messages; b text;
begin
  for t in
    select * from jfw.timers
     where cancelled_at is null and ended_at is null
       and (ends_at <= now() or (warned_at is null and ends_at <= now() + interval '10 minutes'))
     order by ends_at for update skip locked
  loop
    if t.ends_at <= now() then
      update jfw.timers set ended_at = now(), warned_at = coalesce(warned_at, now()) where id = t.id;
      if t.ends_at < now() - interval '15 minutes' then continue; end if;   -- 資料庫暫停太久才醒來，就不補發了
      b := '⏰ 集合時間到了：' || t.label || '（' || t.nickname || ' 設的 ' || jfw.dur_txt(t.minutes) || '倒數）';
    else
      update jfw.timers set warned_at = now() where id = t.id;
      b := '⏱ 再 10 分鐘集合：' || t.label || '（' || t.nickname || ' 設的倒數）';
    end if;
    if (select deleted_at from jfw.groups where id = t.group_id) is not null then continue; end if;
    insert into jfw.messages(group_id, sender_id, nickname, to_id, body)
      values (t.group_id, null, '集合提醒', null, b) returning * into x;
    begin
      if exists (select 1 from jfw.push_subs s join jfw.members mm on mm.id = s.member_id where mm.group_id = t.group_id) then
        perform net.http_post(
          url := 'https://jbpfgsdnjowylfdorzux.supabase.co/functions/v1/jfw-push',
          body := jsonb_build_object('message_id', x.id),
          headers := '{"Content-Type":"application/json"}'::jsonb,
          timeout_milliseconds := 10000);
      end if;
    exception when others then null;
    end;
  end loop;
  delete from jfw.timers where created_at < now() - interval '30 days';
  -- 排程每 30 秒跑一次，執行紀錄只留 1 天
  if random() < 0.01 then
    delete from cron.job_run_details where end_time < now() - interval '1 day'
      and jobid in (select jobid from cron.job where jobname = 'jfw-timer-tick');
  end if;
end $$;
revoke all on function jfw.timer_tick() from public, anon, authenticated;

select cron.schedule('jfw-timer-tick', '30 seconds', 'select jfw.timer_tick()');

revoke all on function
  public.jfw_timer_start(uuid, text, text, int),
  public.jfw_timer_cancel(uuid, text, uuid),
  public.jfw_timers(uuid, text) from public;
grant execute on function
  public.jfw_timer_start(uuid, text, text, int),
  public.jfw_timer_cancel(uuid, text, uuid),
  public.jfw_timers(uuid, text) to anon, authenticated;
