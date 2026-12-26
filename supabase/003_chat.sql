-- JAPAN FREE Walking：群組聊天、一對一私訊、推播通知
-- 001、002 之後跑。只新增，不改 001 的表和函式。可重跑。
--
-- 安全設計（和 001 一樣）
-- * 表都在不對外的 jfw schema，RLS 開、沒有任何 policy、權限全收：網頁的公開金鑰直接讀不到。
-- * 網頁只能呼叫下面 public.jfw_chat_* / jfw_push_* 函式，每個都要帶成員憑證。
-- * 群組訊息：只有同一群組的成員讀得到。私訊：只有傳的人和收的人讀得到。
-- * 推播訂閱只給 jfw-push 這個 Edge Function（用資料庫直連）讀；網頁讀不到別人的訂閱。
-- * 訊息保留 90 天；收回的訊息內容立刻清空。

create table if not exists jfw.messages (
  id          uuid primary key default gen_random_uuid(),
  group_id    uuid not null references jfw.groups(id) on delete cascade,
  sender_id   uuid references jfw.members(id) on delete set null,   -- 離開群組後變 null，群組訊息留著顯示原暱稱
  nickname    text not null,
  to_id       uuid references jfw.members(id) on delete cascade,    -- null = 群組訊息；有值 = 私訊對象
  body        text not null,
  created_at  timestamptz not null default now(),
  deleted_at  timestamptz,                                           -- 收回
  pushed_at   timestamptz,                                           -- 推播送過了（每則只送一次）
  check (deleted_at is not null or char_length(body) between 1 and 1000)
);
create index if not exists messages_group_idx  on jfw.messages(group_id, created_at);
create index if not exists messages_to_idx     on jfw.messages(to_id, created_at);
create index if not exists messages_sender_idx on jfw.messages(sender_id, created_at);

-- 已讀到哪裡：thread = 群組 id（群組聊天）或對方成員 id（私訊）
create table if not exists jfw.reads (
  member_id   uuid not null references jfw.members(id) on delete cascade,
  thread      uuid not null,
  last_read   timestamptz not null default now(),
  primary key (member_id, thread)
);

-- 推播訂閱：只接受各大瀏覽器的官方推播伺服器網址（Apple、Google、Mozilla、Microsoft）
create table if not exists jfw.push_subs (
  id          uuid primary key default gen_random_uuid(),
  member_id   uuid not null references jfw.members(id) on delete cascade,
  endpoint    text not null check (char_length(endpoint) <= 1000 and
                endpoint ~ '^https://([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)/'),
  p256dh      text not null check (p256dh ~ '^[A-Za-z0-9_-]{80,100}$'),
  auth        text not null check (auth ~ '^[A-Za-z0-9_-]{16,30}$'),
  created_at  timestamptz not null default now(),
  unique (member_id, endpoint)
);
create index if not exists push_subs_member_idx on jfw.push_subs(member_id);

alter table jfw.messages  enable row level security;
alter table jfw.reads     enable row level security;
alter table jfw.push_subs enable row level security;
revoke all on jfw.messages, jfw.reads, jfw.push_subs from public, anon, authenticated;
comment on table jfw.messages  is 'Deny-all RLS on purpose: only the public.jfw_* SECURITY DEFINER functions read or write.';
comment on table jfw.reads     is 'Deny-all RLS on purpose: only the public.jfw_* SECURITY DEFINER functions read or write.';
comment on table jfw.push_subs is 'Deny-all RLS on purpose: read only by the jfw-push Edge Function over a direct DB connection.';

-- 推播：送訊息後由資料庫呼叫 Edge Function（pg_net，非同步，不會拖慢送訊息）
create extension if not exists pg_net;

-- ---------- 內部小工具 ----------

-- 訊息轉成網頁要的格式；收回的訊息不帶內容
create or replace function jfw.msg_json(x jfw.messages) returns json
language sql stable set search_path = '' as $$
  select json_build_object('id', x.id, 'from', x.sender_id, 'nickname', x.nickname, 'to', x.to_id,
    'body', case when x.deleted_at is null then x.body else '' end,
    'created_at', x.created_at, 'deleted', x.deleted_at is not null)
$$;

-- 這則訊息 m 看不看得到：群組訊息給同群組成員；私訊只給兩端
create or replace function jfw.can_see(x jfw.messages, me jfw.members) returns boolean
language sql stable set search_path = '' as $$
  select x.group_id = me.group_id and (x.to_id is null or x.to_id = me.id or (x.sender_id = me.id and x.to_id is not null))
$$;

-- 未讀數：{"群組id": n, "對方成員id": n}
create or replace function jfw.unread(me jfw.members) returns json
language sql stable set search_path = '' as $$
  select coalesce(json_object_agg(t, n), '{}'::json) from (
    select case when x.to_id is null then x.group_id else x.sender_id end as t,
           count(*) as n
      from jfw.messages x
      left join jfw.reads r on r.member_id = me.id
           and r.thread = case when x.to_id is null then x.group_id else x.sender_id end
     where x.group_id = me.group_id and x.deleted_at is null
       and x.sender_id is distinct from me.id
       and (x.to_id is null or (x.to_id = me.id and x.sender_id is not null))
       and x.created_at > coalesce(r.last_read, me.created_at)
     group by 1) q
$$;

-- 清掉 90 天前的訊息、離開群組的人留下的私訊、送不出去的推播訂閱（由 Edge Function 刪）
create or replace function jfw.chat_purge() returns void
language sql volatile set search_path = '' as $$
  delete from jfw.messages where created_at < now() - interval '90 days';
  delete from jfw.messages where to_id is not null and sender_id is null;
$$;

-- Edge Function 用：領取一則訊息的推播（只會成功一次，2 分鐘內），回傳要送的內容和訂閱
create or replace function jfw.push_claim(p_message_id uuid) returns json
language plpgsql volatile set search_path = '' as $$
declare x jfw.messages; g jfw.groups;
begin
  update jfw.messages set pushed_at = now()
   where id = p_message_id and pushed_at is null and deleted_at is null and created_at > now() - interval '2 minutes'
   returning * into x;
  if not found then return null; end if;
  select * into g from jfw.groups where id = x.group_id;
  if g.deleted_at is not null then return null; end if;
  return json_build_object(
    'group_id', g.id, 'group_name', g.name, 'nickname', x.nickname, 'from', x.sender_id, 'to', x.to_id,
    'body', x.body,
    'subs', coalesce((
      select json_agg(json_build_object('id', s.id, 'endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth,
                                        'badge', (select coalesce(sum(v::text::int), 0) from json_each(jfw.unread(mm)) e(k, v))))
        from jfw.push_subs s join jfw.members mm on mm.id = s.member_id
       where mm.group_id = x.group_id and mm.id is distinct from x.sender_id
         and (x.to_id is null or mm.id = x.to_id)), '[]'::json));
end $$;

-- ---------- 網頁可以呼叫的函式 ----------


-- 送訊息：p_to 不填是群組訊息，填成員 id 是私訊。每人每分鐘最多 20 則。
create or replace function public.jfw_chat_send(p_group_id uuid, p_member_token text, p_to uuid, p_body text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members; x jfw.messages; b text := btrim(coalesce(p_body, ''), E' \t\r\n');
begin
  m := jfw.member(p_group_id, p_member_token);
  if (select deleted_at from jfw.groups where id = p_group_id) is not null then raise exception 'group_deleted'; end if;
  if char_length(b) < 1 or char_length(b) > 1000 then raise exception 'bad_body'; end if;
  if p_to is not null and (p_to = m.id or not exists (select 1 from jfw.members where id = p_to and group_id = p_group_id)) then
    raise exception 'no_peer';
  end if;
  if (select count(*) from jfw.messages where sender_id = m.id and created_at > now() - interval '1 minute') >= 20 then
    raise exception 'too_fast';
  end if;
  insert into jfw.messages(group_id, sender_id, nickname, to_id, body) values (p_group_id, m.id, m.nickname, p_to, b)
    returning * into x;
  insert into jfw.reads(member_id, thread, last_read) values (m.id, coalesce(p_to, p_group_id), now())
    on conflict (member_id, thread) do update set last_read = excluded.last_read;
  if random() < 0.02 then perform jfw.chat_purge(); end if;
  -- 叫 Edge Function 送推播；有任何問題都不影響訊息送出
  begin
    if exists (select 1 from jfw.push_subs s join jfw.members mm on mm.id = s.member_id
                where mm.group_id = p_group_id and mm.id <> m.id and (p_to is null or mm.id = p_to)) then
      perform net.http_post(
        url := 'https://jbpfgsdnjowylfdorzux.supabase.co/functions/v1/jfw-push',
        body := jsonb_build_object('message_id', x.id),
        headers := '{"Content-Type":"application/json"}'::jsonb,
        timeout_milliseconds := 10000);
    end if;
  exception when others then null;
  end;
  return jfw.msg_json(x);
end $$;

-- 輪詢：p_since 之後的新訊息（群組 + 跟我有關的私訊，含被收回的）、未讀數、成員名單
-- p_since 不填只回未讀數。回傳的 now 是伺服器時間，下次帶回來（網頁會往前多抓 5 秒再去重）。
create or replace function public.jfw_chat_poll(p_group_id uuid, p_member_token text, p_since timestamptz) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members; g jfw.groups;
begin
  m := jfw.member(p_group_id, p_member_token);
  select * into g from jfw.groups where id = p_group_id;
  return json_build_object(
    'now', now(), 'me', m.id, 'deleted', g.deleted_at is not null,
    'members', coalesce((select json_agg(json_build_object('id', y.id, 'nickname', y.nickname) order by y.created_at)
                           from jfw.members y where y.group_id = p_group_id), '[]'::json),
    'unread', jfw.unread(m),
    'messages', case when p_since is null then '[]'::json else coalesce((
      select json_agg(jfw.msg_json(q.x) order by (q.x).created_at) from (
        select x from jfw.messages x
         where x.group_id = p_group_id and jfw.can_see(x, m)
           and (x.created_at > p_since or x.deleted_at > p_since)
         order by x.created_at desc limit 200) q), '[]'::json) end);
end $$;

-- 讀一個對話的歷史：p_peer 不填是群組聊天；p_before 不填拿最新的。一次 50 則，由舊到新。
create or replace function public.jfw_chat_history(p_group_id uuid, p_member_token text, p_peer uuid, p_before timestamptz) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members; rows json; n int;
begin
  m := jfw.member(p_group_id, p_member_token);
  select json_agg(jfw.msg_json(q.x) order by (q.x).created_at), count(*) into rows, n from (
    select x from jfw.messages x
     where x.group_id = p_group_id
       and (case when p_peer is null then x.to_id is null
                 else (x.sender_id = m.id and x.to_id = p_peer) or (x.sender_id = p_peer and x.to_id = m.id) end)
       and (p_before is null or x.created_at < p_before)
     order by x.created_at desc limit 50) q;
  return json_build_object('messages', coalesce(rows, '[]'::json), 'more', n >= 50);
end $$;

-- 標成已讀
create or replace function public.jfw_chat_read(p_group_id uuid, p_member_token text, p_peer uuid) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members;
begin
  m := jfw.member(p_group_id, p_member_token);
  if p_peer is not null and not exists (select 1 from jfw.members where id = p_peer and group_id = p_group_id) then
    raise exception 'no_peer';
  end if;
  insert into jfw.reads(member_id, thread, last_read) values (m.id, coalesce(p_peer, p_group_id), now())
    on conflict (member_id, thread) do update set last_read = excluded.last_read;
  return jfw.unread(m);
end $$;

-- 收回自己的訊息（內容立刻清空，大家看到「訊息已收回」）
create or replace function public.jfw_chat_delete(p_group_id uuid, p_member_token text, p_message_id uuid) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members;
begin
  m := jfw.member(p_group_id, p_member_token);
  update jfw.messages set deleted_at = now(), body = ''
   where id = p_message_id and group_id = p_group_id and sender_id = m.id and deleted_at is null;
  if not found then raise exception 'no_message'; end if;
  return json_build_object('ok', true);
end $$;

-- 這支手機開通知（每個成員最多 5 個裝置，多的刪最舊的）
create or replace function public.jfw_push_sub(p_group_id uuid, p_member_token text, p_endpoint text, p_p256dh text, p_auth text)
returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members;
begin
  m := jfw.member(p_group_id, p_member_token);
  begin
    insert into jfw.push_subs(member_id, endpoint, p256dh, auth) values (m.id, p_endpoint, p_p256dh, p_auth)
      on conflict (member_id, endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, created_at = now();
  exception when check_violation then raise exception 'bad_push';
  end;
  delete from jfw.push_subs where member_id = m.id and id not in
    (select id from jfw.push_subs where member_id = m.id order by created_at desc limit 5);
  return json_build_object('ok', true);
end $$;

create or replace function public.jfw_push_unsub(p_group_id uuid, p_member_token text, p_endpoint text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members;
begin
  m := jfw.member(p_group_id, p_member_token);
  delete from jfw.push_subs where member_id = m.id and endpoint = p_endpoint;
  return json_build_object('ok', true);
end $$;

-- 權限：內部函式誰都不能直接呼叫；網頁只能呼叫這 7 個
revoke all on function jfw.msg_json(jfw.messages), jfw.can_see(jfw.messages, jfw.members), jfw.unread(jfw.members),
  jfw.chat_purge(), jfw.push_claim(uuid) from public, anon, authenticated;
revoke all on function
  public.jfw_chat_send(uuid, text, uuid, text),
  public.jfw_chat_poll(uuid, text, timestamptz),
  public.jfw_chat_history(uuid, text, uuid, timestamptz),
  public.jfw_chat_read(uuid, text, uuid),
  public.jfw_chat_delete(uuid, text, uuid),
  public.jfw_push_sub(uuid, text, text, text, text),
  public.jfw_push_unsub(uuid, text, text)
from public;
grant execute on function
  public.jfw_chat_send(uuid, text, uuid, text),
  public.jfw_chat_poll(uuid, text, timestamptz),
  public.jfw_chat_history(uuid, text, uuid, timestamptz),
  public.jfw_chat_read(uuid, text, uuid),
  public.jfw_chat_delete(uuid, text, uuid),
  public.jfw_push_sub(uuid, text, text, text, text),
  public.jfw_push_unsub(uuid, text, text)
to anon, authenticated;
