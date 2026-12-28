-- JAPAN FREE Walking：飛行中「遊戲」— 大老二牌桌（同群組的人才能加入）
-- 019 之後跑。只新增一張表和幾個函式，不改前面任何表或函式。可重跑。
--
-- 用法：飛行中頁按「遊戲」→「大老二」。同群組的人按下同一個遊戲就進同一桌（最多 4 人），
-- 按「開始」後空位由電腦補上；遊戲中有人進來會接手一個電腦的位子。沒有金錢、籌碼或分數。
-- 牌：0..51，點數 = 牌/4（0 是 3 … 11 是 A、12 是 2），花色 = 牌%4（0 梅花、1 方塊、2 紅心、3 黑桃）。牌越大數字越大。
-- 規則（台灣常見玩法）：梅花 3 先出、第一手要含梅花 3；可出單張、對子、三條、五張牌型
-- （順子 < 同花 < 葫蘆 < 鐵支 < 同花順，順子含 A2345 和 23456、不含 JQKA2）；
-- 同張數才能壓；其他三家都過，最後出牌的人重新開始；先出完的人贏。
--
-- 安全設計跟前面一樣：表在不對外的 jfw schema、RLS 開沒有 policy、權限全收，網頁只能透過要帶成員憑證的函式存取。
-- 手牌只回給本人；電腦的手牌、和輪到某人卻 45 秒沒動時那個人的手牌，會回給同桌的人，讓他們的手機代打。
-- 牌桌 1 天沒動就刪掉。

create table if not exists jfw.bd_tables (
  id         bigserial primary key,
  group_id   uuid not null references jfw.groups(id) on delete cascade,
  status     text not null default 'wait' check (status in ('wait','play','done')),
  ver        int  not null default 1,
  seats      jsonb not null default '[null,null,null,null]'::jsonb,
  hands      jsonb,
  turn       int,
  last       jsonb,
  passes     int not null default 0,
  first      boolean not null default false,
  winner     int,
  log        jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists bd_tables_group_idx on jfw.bd_tables(group_id, id);
alter table jfw.bd_tables enable row level security;
revoke all on jfw.bd_tables from public, anon, authenticated;
revoke all on sequence jfw.bd_tables_id_seq from public, anon, authenticated;
comment on table jfw.bd_tables is 'Deny-all RLS on purpose: only the public.jfw_bd_* SECURITY DEFINER functions read or write. Big Two tables, purged after 1 day idle. No money or points.';

drop trigger if exists jfw_ro_guard on jfw.bd_tables;
create trigger jfw_ro_guard before insert or update or delete on jfw.bd_tables for each row execute function jfw.ro_guard();

create or replace function jfw.bd_cards(j jsonb) returns int[]
language sql immutable set search_path = '' as $$
  select coalesce(array_agg(x::int order by x::int), '{}'::int[]) from jsonb_array_elements_text(coalesce(j, '[]'::jsonb)) x
$$;

create or replace function jfw.bd_seat(t jfw.bd_tables, mid uuid) returns int
language plpgsql immutable set search_path = '' as $$
begin
  for i in 0..3 loop
    if (t.seats -> i ->> 'm') = mid::text then return i; end if;
  end loop;
  return -1;
end $$;

-- 牌型：回傳 [種類, 大小]，不是合法牌型回 null。種類 1 單張、2 對子、3 三條、51 順子、52 同花、53 葫蘆、54 鐵支、55 同花順。
create or replace function jfw.bd_eval(c int[]) returns int[]
language plpgsql immutable set search_path = '' as $$
declare n int := coalesce(cardinality(c), 0); rs int[]; ds int[]; cnt int[]; fl boolean; st boolean; mx int;
begin
  if n = 0 then return null; end if;
  select array_agg(x / 4 order by x / 4), max(x) into rs, mx from unnest(c) x;
  if n = 1 then return array[1, mx]; end if;
  if n = 2 then if rs[1] = rs[2] then return array[2, mx]; end if; return null; end if;
  if n = 3 then if rs[1] = rs[3] then return array[3, rs[1]]; end if; return null; end if;
  if n <> 5 then return null; end if;
  select array_agg(distinct r order by r) into ds from unnest(rs) r;
  select array_agg(k order by k desc) into cnt from (select count(*)::int k from unnest(rs) r group by r) z;
  if cnt[1] = 4 then return array[54, (select r from unnest(rs) r group by r having count(*) = 4)]; end if;
  if cnt[1] = 3 and cnt[2] = 2 then return array[53, (select r from unnest(rs) r group by r having count(*) = 3)]; end if;
  fl := (select count(distinct x % 4) from unnest(c) x) = 1;
  st := cardinality(ds) = 5 and ((ds[5] - ds[1] = 4 and ds[5] <= 11) or ds = array[0,1,2,11,12] or ds = array[0,1,2,3,12]);
  if fl and st then return array[55, mx]; end if;
  if fl then return array[52, mx]; end if;
  if st then return array[51, mx]; end if;
  return null;
end $$;

create or replace function jfw.bd_view(t jfw.bd_tables, me int) returns json
language sql stable set search_path = '' as $$
  select json_build_object(
    'id', t.id, 'status', t.status, 'ver', t.ver, 'seats', t.seats,
    'counts', (select json_agg(coalesce(jsonb_array_length(t.hands -> i), 0) order by i) from generate_series(0, 3) i),
    'turn', t.turn, 'last', t.last, 'passes', t.passes, 'first', t.first, 'winner', t.winner, 'log', t.log,
    'age', extract(epoch from now() - t.updated_at)::int, 'me', me,
    'hand', case when me >= 0 and t.hands is not null then t.hands -> me end,
    'bots', case when me >= 0 and t.status = 'play' and t.hands is not null then
      (select json_object_agg(i::text, t.hands -> i) from generate_series(0, 3) i
        where (t.seats -> i ->> 'bot') = 'true'
           or (i = t.turn and i <> me and t.updated_at < now() - interval '45 seconds')) end)
$$;

create or replace function public.jfw_bd_join(p_group_id uuid, p_member_token text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members; t jfw.bd_tables; i int; k int := -1;
begin
  m := jfw.member(p_group_id, p_member_token);
  if (select deleted_at from jfw.groups where id = p_group_id) is not null then raise exception 'group_deleted'; end if;
  perform set_config('jfw.sys', '1', true);
  delete from jfw.bd_tables where updated_at < now() - interval '1 day';
  perform set_config('jfw.sys', '', true);
  -- 已經在某一桌：回那一桌
  select * into t from jfw.bd_tables
   where group_id = p_group_id and seats @> jsonb_build_array(jsonb_build_object('m', m.id::text))
   order by id desc limit 1;
  if found then return jfw.bd_view(t, jfw.bd_seat(t, m.id)); end if;
  -- 有人在等：坐進空位
  select * into t from jfw.bd_tables
   where group_id = p_group_id and status = 'wait' and seats @> '[null]'::jsonb order by id limit 1 for update;
  if found then
    for i in 0..3 loop if jsonb_typeof(t.seats -> i) = 'null' then k := i; exit; end if; end loop;
    update jfw.bd_tables set seats = jsonb_set(seats, array[k::text], jsonb_build_object('m', m.id::text, 'n', m.nickname)),
           ver = ver + 1, updated_at = now() where id = t.id returning * into t;
    return jfw.bd_view(t, k);
  end if;
  -- 正在玩、有電腦的位子：接手電腦
  select * into t from jfw.bd_tables
   where group_id = p_group_id and status = 'play' and seats @> '[{"bot":true}]'::jsonb order by id desc limit 1 for update;
  if found then
    for i in 0..3 loop if (t.seats -> i ->> 'bot') = 'true' then k := i; exit; end if; end loop;
    update jfw.bd_tables set seats = jsonb_set(seats, array[k::text], jsonb_build_object('m', m.id::text, 'n', m.nickname)),
           ver = ver + 1, updated_at = now() where id = t.id returning * into t;
    return jfw.bd_view(t, k);
  end if;
  if (select count(*) from jfw.bd_tables where group_id = p_group_id) >= 6 then raise exception 'too_many'; end if;
  insert into jfw.bd_tables(group_id, seats)
  values (p_group_id, jsonb_build_array(jsonb_build_object('m', m.id::text, 'n', m.nickname), null, null, null))
  returning * into t;
  return jfw.bd_view(t, 0);
end $$;

create or replace function public.jfw_bd_state(p_group_id uuid, p_member_token text, p_table bigint, p_ver int) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members; t jfw.bd_tables;
begin
  m := jfw.member(p_group_id, p_member_token);
  select * into t from jfw.bd_tables where id = p_table and group_id = p_group_id;
  if not found then return json_build_object('gone', true); end if;
  if p_ver is not null and p_ver = t.ver then
    return json_build_object('same', true, 'age', extract(epoch from now() - t.updated_at)::int);
  end if;
  return jfw.bd_view(t, jfw.bd_seat(t, m.id));
end $$;

create or replace function public.jfw_bd_start(p_group_id uuid, p_member_token text, p_table bigint) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members; t jfw.bd_tables; me int; d int[]; s jsonb; b int := 0; tu int;
begin
  m := jfw.member(p_group_id, p_member_token);
  select * into t from jfw.bd_tables where id = p_table and group_id = p_group_id for update;
  if not found then raise exception 'gone'; end if;
  me := jfw.bd_seat(t, m.id);
  if me < 0 then raise exception 'not_seated'; end if;
  if t.status = 'play' then return jfw.bd_view(t, me); end if;
  s := t.seats;
  for i in 0..3 loop
    if jsonb_typeof(s -> i) = 'null' or (s -> i ->> 'bot') = 'true' then
      b := b + 1; s := jsonb_set(s, array[i::text], jsonb_build_object('bot', true, 'n', '電腦' || b));
    end if;
  end loop;
  select array_agg(x order by random()) into d from generate_series(0, 51) x;
  for i in 0..3 loop if 0 = any(d[i*13+1:i*13+13]) then tu := i; end if; end loop;
  update jfw.bd_tables set seats = s, status = 'play', first = true, last = null, passes = 0, winner = null, log = '[]'::jsonb, turn = tu,
         hands = (select jsonb_agg((select jsonb_agg(x order by x) from unnest(d[i*13+1:i*13+13]) x) order by i) from generate_series(0, 3) i),
         ver = ver + 1, updated_at = now()
   where id = t.id returning * into t;
  return jfw.bd_view(t, me);
end $$;

create or replace function public.jfw_bd_play(p_group_id uuid, p_member_token text, p_table bigint, p_seat int, p_cards int[], p_ver int) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members; t jfw.bd_tables; me int; h int[]; c int[]; e int[]; le int[]; lg jsonb; np int;
begin
  m := jfw.member(p_group_id, p_member_token);
  select * into t from jfw.bd_tables where id = p_table and group_id = p_group_id for update;
  if not found then raise exception 'gone'; end if;
  if t.status <> 'play' then raise exception 'not_playing'; end if;
  if t.ver <> p_ver then raise exception 'stale'; end if;
  if t.turn is distinct from p_seat then raise exception 'not_turn'; end if;
  me := jfw.bd_seat(t, m.id);
  if me < 0 then raise exception 'not_seated'; end if;
  if p_seat <> me and coalesce(t.seats -> p_seat ->> 'bot', '') <> 'true' and t.updated_at > now() - interval '45 seconds' then
    raise exception 'not_turn';
  end if;
  h := jfw.bd_cards(t.hands -> p_seat);
  select coalesce(array_agg(distinct x order by x), '{}'::int[]) into c from unnest(coalesce(p_cards, '{}'::int[])) x;
  if cardinality(c) = 0 then
    if t.last is null then raise exception 'must_play'; end if;
    lg := t.log || jsonb_build_array(jsonb_build_object('s', p_seat, 'c', '[]'::jsonb));
    np := t.passes + 1;
  else
    if cardinality(c) <> cardinality(p_cards) or not (c <@ h) then raise exception 'bad_cards'; end if;
    e := jfw.bd_eval(c);
    if e is null then raise exception 'bad_combo'; end if;
    if t.first and not (0 = any(c)) then raise exception 'need_c3'; end if;
    if t.last is not null then
      if cardinality(c) <> jsonb_array_length(t.last -> 'c') then raise exception 'not_bigger'; end if;
      le := jfw.bd_eval(jfw.bd_cards(t.last -> 'c'));
      if not (e[1] > le[1] or (e[1] = le[1] and e[2] > le[2])) then raise exception 'not_bigger'; end if;
    end if;
    select coalesce(array_agg(x order by x), '{}'::int[]) into h from unnest(h) x where not (x = any(c));
    lg := t.log || jsonb_build_array(jsonb_build_object('s', p_seat, 'c', to_jsonb(c)));
  end if;
  if jsonb_array_length(lg) > 8 then
    select jsonb_agg(v order by o) into lg from jsonb_array_elements(lg) with ordinality a(v, o) where o > jsonb_array_length(lg) - 8;
  end if;
  if cardinality(c) = 0 then
    update jfw.bd_tables set passes = case when np >= 3 then 0 else np end,
           last = case when np >= 3 then null else last end,
           turn = (p_seat + 1) % 4, log = lg, ver = ver + 1, updated_at = now()
     where id = t.id returning * into t;
  else
    update jfw.bd_tables set hands = jsonb_set(hands, array[p_seat::text], to_jsonb(h)),
           last = jsonb_build_object('s', p_seat, 'c', to_jsonb(c)), passes = 0, first = false, log = lg,
           turn = case when cardinality(h) = 0 then null else (p_seat + 1) % 4 end,
           status = case when cardinality(h) = 0 then 'done' else 'play' end,
           winner = case when cardinality(h) = 0 then p_seat end,
           ver = ver + 1, updated_at = now()
     where id = t.id returning * into t;
  end if;
  return jfw.bd_view(t, me);
end $$;

create or replace function public.jfw_bd_leave(p_group_id uuid, p_member_token text, p_table bigint) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members; t jfw.bd_tables; me int; s jsonb;
begin
  m := jfw.member(p_group_id, p_member_token);
  select * into t from jfw.bd_tables where id = p_table and group_id = p_group_id for update;
  if not found then return json_build_object('left', true); end if;
  me := jfw.bd_seat(t, m.id);
  if me < 0 then return json_build_object('left', true); end if;
  if t.status = 'play' then
    s := jsonb_set(t.seats, array[me::text], jsonb_build_object('bot', true, 'n', '電腦'));
  else
    s := jsonb_set(t.seats, array[me::text], 'null'::jsonb);
  end if;
  if (select count(*) from jsonb_array_elements(s) x where x ? 'm') = 0 then
    delete from jfw.bd_tables where id = t.id;
  else
    update jfw.bd_tables set seats = s, ver = ver + 1, updated_at = now() where id = t.id;
  end if;
  return json_build_object('left', true);
end $$;

revoke all on function jfw.bd_cards(jsonb) from public;
revoke all on function jfw.bd_seat(jfw.bd_tables, uuid) from public;
revoke all on function jfw.bd_eval(int[]) from public;
revoke all on function jfw.bd_view(jfw.bd_tables, int) from public;
revoke all on function public.jfw_bd_join(uuid, text) from public;
revoke all on function public.jfw_bd_state(uuid, text, bigint, int) from public;
revoke all on function public.jfw_bd_start(uuid, text, bigint) from public;
revoke all on function public.jfw_bd_play(uuid, text, bigint, int, int[], int) from public;
revoke all on function public.jfw_bd_leave(uuid, text, bigint) from public;
grant execute on function public.jfw_bd_join(uuid, text) to anon, authenticated;
grant execute on function public.jfw_bd_state(uuid, text, bigint, int) to anon, authenticated;
grant execute on function public.jfw_bd_start(uuid, text, bigint) to anon, authenticated;
grant execute on function public.jfw_bd_play(uuid, text, bigint, int, int[], int) to anon, authenticated;
grant execute on function public.jfw_bd_leave(uuid, text, bigint) to anon, authenticated;
