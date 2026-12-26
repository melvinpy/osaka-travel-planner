-- JAPAN FREE Walking：語音訊息、群組共用記帳
-- 003 之後跑。只新增表和函式，另外替 003 自己的 jfw.messages 加兩個欄位。不動 001 的群組資料。可重跑。
--
-- 安全設計跟 001、003 一樣：表在不對外的 jfw schema、RLS 開沒有 policy、權限全收，
-- 網頁只能透過要帶成員憑證的函式存取。
-- * 語音：跟訊息同一套規則，群組語音只有群組成員聽得到，私訊語音只有兩個人聽得到。
--   錄音檔直接存在資料庫（每則最多 60 秒、1.5 MB），不用 Storage，這樣存取規則跟文字訊息完全一樣。
-- * 群組記帳：只有同群組成員看得到；每個人只能改、刪自己記的。

-- ---------- 語音訊息 ----------
alter table jfw.messages add column if not exists kind text not null default 'text';
alter table jfw.messages add column if not exists dur_ms int;
do $$ begin
  alter table jfw.messages add constraint messages_kind_chk check (kind in ('text', 'voice'));
exception when duplicate_object then null; end $$;

create table if not exists jfw.voice (
  message_id  uuid primary key references jfw.messages(id) on delete cascade,
  mime        text not null check (mime ~ '^audio/(mp4|webm|ogg|mpeg|aac|x-m4a)(;[ a-z0-9=.,"-]*)?$' and char_length(mime) <= 60),
  data        bytea not null check (octet_length(data) between 100 and 1572864)
);
alter table jfw.voice enable row level security;
revoke all on jfw.voice from public, anon, authenticated;
comment on table jfw.voice is 'Deny-all RLS on purpose: only the public.jfw_* SECURITY DEFINER functions read or write.';

create or replace function jfw.msg_json(x jfw.messages) returns json
language sql stable set search_path = '' as $$
  select json_build_object('id', x.id, 'from', x.sender_id, 'nickname', x.nickname, 'to', x.to_id,
    'body', case when x.deleted_at is null then x.body else '' end,
    'kind', x.kind, 'dur', x.dur_ms,
    'created_at', x.created_at, 'deleted', x.deleted_at is not null)
$$;

-- 送訊息後叫 Edge Function 送推播（有人開通知才叫）
create or replace function jfw.push_kick(x jfw.messages) returns void
language plpgsql volatile set search_path = '' as $$
begin
  if exists (select 1 from jfw.push_subs s join jfw.members mm on mm.id = s.member_id
              where mm.group_id = x.group_id and mm.id <> x.sender_id and (x.to_id is null or mm.id = x.to_id)) then
    perform net.http_post(
      url := 'https://jbpfgsdnjowylfdorzux.supabase.co/functions/v1/jfw-push',
      body := jsonb_build_object('message_id', x.id),
      headers := '{"Content-Type":"application/json"}'::jsonb,
      timeout_milliseconds := 10000);
  end if;
exception when others then null;
end $$;

-- 送語音：p_data 是 base64。同樣每人每分鐘最多 20 則（文字、語音合計）。
create or replace function public.jfw_chat_send_voice(p_group_id uuid, p_member_token text, p_to uuid,
                                                      p_mime text, p_data text, p_dur_ms int) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members; x jfw.messages; raw bytea; secs int;
begin
  m := jfw.member(p_group_id, p_member_token);
  if (select deleted_at from jfw.groups where id = p_group_id) is not null then raise exception 'group_deleted'; end if;
  if p_to is not null and (p_to = m.id or not exists (select 1 from jfw.members where id = p_to and group_id = p_group_id)) then
    raise exception 'no_peer';
  end if;
  if (select count(*) from jfw.messages where sender_id = m.id and created_at > now() - interval '1 minute') >= 20 then
    raise exception 'too_fast';
  end if;
  if p_dur_ms is null or p_dur_ms < 300 or p_dur_ms > 61000 then raise exception 'bad_voice'; end if;
  begin
    raw := decode(coalesce(p_data, ''), 'base64');
  exception when others then raise exception 'bad_voice';
  end;
  secs := greatest(1, round(p_dur_ms / 1000.0));
  insert into jfw.messages(group_id, sender_id, nickname, to_id, body, kind, dur_ms)
    values (p_group_id, m.id, m.nickname, p_to, '[語音訊息 ' || (secs / 60) || ':' || lpad((secs % 60)::text, 2, '0') || ']', 'voice', p_dur_ms)
    returning * into x;
  begin
    insert into jfw.voice(message_id, mime, data) values (x.id, p_mime, raw);
  exception when check_violation then raise exception 'bad_voice';
  end;
  insert into jfw.reads(member_id, thread, last_read) values (m.id, coalesce(p_to, p_group_id), now())
    on conflict (member_id, thread) do update set last_read = excluded.last_read;
  perform jfw.push_kick(x);
  return jfw.msg_json(x);
end $$;

-- 聽語音：看得到那則訊息的人才拿得到
create or replace function public.jfw_chat_voice(p_group_id uuid, p_member_token text, p_message_id uuid) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members; x jfw.messages; v jfw.voice;
begin
  m := jfw.member(p_group_id, p_member_token);
  select * into x from jfw.messages where id = p_message_id and group_id = p_group_id and deleted_at is null;
  if not found or not jfw.can_see(x, m) then raise exception 'no_message'; end if;
  select * into v from jfw.voice where message_id = x.id;
  if not found then raise exception 'no_message'; end if;
  return json_build_object('mime', v.mime, 'data', encode(v.data, 'base64'));
end $$;

-- 收回：語音檔一起刪掉
create or replace function public.jfw_chat_delete(p_group_id uuid, p_member_token text, p_message_id uuid) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members;
begin
  m := jfw.member(p_group_id, p_member_token);
  update jfw.messages set deleted_at = now(), body = ''
   where id = p_message_id and group_id = p_group_id and sender_id = m.id and deleted_at is null;
  if not found then raise exception 'no_message'; end if;
  delete from jfw.voice where message_id = p_message_id;
  return json_build_object('ok', true);
end $$;

-- ---------- 群組共用記帳 ----------
create table if not exists jfw.expenses (
  id          uuid primary key default gen_random_uuid(),
  group_id    uuid not null references jfw.groups(id) on delete cascade,
  member_id   uuid references jfw.members(id) on delete set null,   -- 離開群組後變 null，記錄留著顯示原暱稱
  nickname    text not null,
  client_id   text not null check (client_id ~ '^[a-z0-9]{6,24}$'),  -- 手機記帳那筆的 id
  date        date not null,
  cur         text not null check (cur ~ '^[A-Z]{3}$'),
  amt         numeric not null check (amt > 0 and amt <= 1e9),
  rate        numeric not null check (rate > 0 and rate <= 1e6),
  twd         bigint not null check (twd >= 0 and twd <= 1e10),
  pay         text not null check (pay in ('card', 'cash')),
  cat         text not null check (cat ~ '^[a-z]{2,12}$'),
  note        text not null default '' check (char_length(note) <= 80),
  n           int not null default 1 check (n between 1 and 99),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create unique index if not exists expenses_client_idx on jfw.expenses(group_id, member_id, client_id);
create index if not exists expenses_group_idx on jfw.expenses(group_id, date);
create index if not exists expenses_member_idx on jfw.expenses(member_id);
alter table jfw.expenses enable row level security;
revoke all on jfw.expenses from public, anon, authenticated;
comment on table jfw.expenses is 'Deny-all RLS on purpose: only the public.jfw_* SECURITY DEFINER functions read or write.';

-- 新增或修改自己記的一筆
create or replace function public.jfw_exp_put(p_group_id uuid, p_member_token text, p_client_id text, p_date date,
  p_cur text, p_amt numeric, p_rate numeric, p_pay text, p_cat text, p_note text, p_n int) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members; eid uuid;
begin
  m := jfw.member(p_group_id, p_member_token);
  if (select deleted_at from jfw.groups where id = p_group_id) is not null then raise exception 'group_deleted'; end if;
  if (select count(*) from jfw.expenses where group_id = p_group_id) >= 3000 then raise exception 'too_many_expenses'; end if;
  begin
    insert into jfw.expenses(group_id, member_id, nickname, client_id, date, cur, amt, rate, twd, pay, cat, note, n)
      values (p_group_id, m.id, m.nickname, p_client_id, p_date, p_cur, p_amt, p_rate, round(p_amt * p_rate),
              p_pay, p_cat, btrim(coalesce(p_note, '')), coalesce(p_n, 1))
      on conflict (group_id, member_id, client_id) do update set
        date = excluded.date, cur = excluded.cur, amt = excluded.amt, rate = excluded.rate, twd = excluded.twd,
        pay = excluded.pay, cat = excluded.cat, note = excluded.note, n = excluded.n, nickname = excluded.nickname,
        updated_at = now()
      returning id into eid;
  exception when check_violation or invalid_text_representation or numeric_value_out_of_range then
    raise exception 'bad_expense';
  end;
  return json_build_object('id', eid);
end $$;

-- 刪除自己記的一筆
create or replace function public.jfw_exp_del(p_group_id uuid, p_member_token text, p_client_id text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members;
begin
  m := jfw.member(p_group_id, p_member_token);
  delete from jfw.expenses where group_id = p_group_id and member_id = m.id and client_id = p_client_id;
  return json_build_object('ok', true);
end $$;

-- 群組的全部費用（成員才看得到）
create or replace function public.jfw_exp_list(p_group_id uuid, p_member_token text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members;
begin
  m := jfw.member(p_group_id, p_member_token);
  return json_build_object(
    'me', m.id,
    'members', coalesce((select json_agg(json_build_object('id', y.id, 'nickname', y.nickname) order by y.created_at)
                           from jfw.members y where y.group_id = p_group_id), '[]'::json),
    'items', coalesce((select json_agg(json_build_object('id', e.id, 'member', e.member_id, 'nickname', e.nickname,
                         'client_id', case when e.member_id = m.id then e.client_id end,
                         'date', e.date, 'cur', e.cur, 'amt', e.amt, 'rate', e.rate, 'twd', e.twd, 'pay', e.pay,
                         'cat', e.cat, 'note', e.note, 'n', e.n, 'created_at', e.created_at)
                         order by e.date desc, e.created_at desc)
                         from jfw.expenses e where e.group_id = p_group_id), '[]'::json));
end $$;

-- ---------- 權限 ----------
revoke all on function jfw.push_kick(jfw.messages), jfw.msg_json(jfw.messages) from public, anon, authenticated;
revoke all on function
  public.jfw_chat_send_voice(uuid, text, uuid, text, text, int),
  public.jfw_chat_voice(uuid, text, uuid),
  public.jfw_chat_delete(uuid, text, uuid),
  public.jfw_exp_put(uuid, text, text, date, text, numeric, numeric, text, text, text, int),
  public.jfw_exp_del(uuid, text, text),
  public.jfw_exp_list(uuid, text)
from public;
grant execute on function
  public.jfw_chat_send_voice(uuid, text, uuid, text, text, int),
  public.jfw_chat_voice(uuid, text, uuid),
  public.jfw_chat_delete(uuid, text, uuid),
  public.jfw_exp_put(uuid, text, text, date, text, numeric, numeric, text, text, text, int),
  public.jfw_exp_del(uuid, text, text),
  public.jfw_exp_list(uuid, text)
to anon, authenticated;
