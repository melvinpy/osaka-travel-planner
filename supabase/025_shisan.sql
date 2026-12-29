-- JAPAN FREE Walking：飛行中「遊戲」— 台灣十三支牌桌（同群組的人才能加入）。024 之後跑。只新增表和函式。可重跑。
-- 規則（Melvin 2026-12-29 定，跟 shisan.js 同一套）：
--   頭墩 3 張、中墩 5 張、尾墩 5 張，頭 ≤ 中 ≤ 尾，不然算倒水。
--   牌型大到小：同花順 8、鐵支 7、葫蘆 6、同花 5、順子 4、三條 3、兩對 2、一對 1、烏龍 0；頭墩只算三條、一對、烏龍。
--   點數 A 最大、2 最小，不比花色；A-2-3-4-5 是最小的順子，10-J-Q-K-A 最大。
--   兩家兩兩比，每墩贏 1 墩；加墩：頭墩三條 +3、中墩葫蘆 +2、中墩鐵支 +8、中墩同花順 +10、尾墩鐵支 +4、尾墩同花順 +5。
--   三墩全贏同一家是打槍 ×2；打槍其他三家是全壘打再 ×2；倒水每墩都輸、當作被每家打槍。
--   特殊牌型（直接贏）：一條龍 13 墩、六對半 3 墩、三同花 3 墩、三順子 3 墩。每墩 10 分；進牌桌 1000 分（純遊戲分數，沒有錢）。
-- 牌：0..51，牌/4 是點數（0 是 3 … 11 是 A、12 是 2），牌%4 是花色。
-- 安全設計跟大老二一樣：表在 jfw schema、RLS 開沒有 policy、權限全收，只能透過要帶成員憑證的函式。
-- 手牌只回給本人；電腦的手牌、和時間到了還沒排好的人的手牌會回給同桌的人，讓他們的手機代排。別人排好的牌要全部排完才看得到。
-- 牌桌 1 天沒動就刪掉。

create table if not exists jfw.ss_tables (
  id         bigserial primary key,
  group_id   uuid not null references jfw.groups(id) on delete cascade,
  status     text not null default 'wait' check (status in ('wait','arrange','done')),
  ver        int  not null default 1,
  seats      jsonb not null default '[null,null,null,null]'::jsonb,
  hands      jsonb,
  arr        jsonb not null default '[null,null,null,null]'::jsonb,
  result     jsonb,
  deadline   timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ss_tables_group_idx on jfw.ss_tables(group_id, id);
alter table jfw.ss_tables enable row level security;
revoke all on jfw.ss_tables from public, anon, authenticated;
revoke all on sequence jfw.ss_tables_id_seq from public, anon, authenticated;
comment on table jfw.ss_tables is 'Deny-all RLS on purpose: only the public.jfw_ss_* SECURITY DEFINER functions read or write. Taiwan 13-card tables, purged after 1 day idle. Game points only, no money.';
drop trigger if exists jfw_ro_guard on jfw.ss_tables;
create trigger jfw_ro_guard before insert or update or delete on jfw.ss_tables for each row execute function jfw.ro_guard();

create or replace function jfw.ss_seat(t jfw.ss_tables, mid uuid) returns int
language plpgsql immutable set search_path = '' as $$
begin
  for i in 0..3 loop if (t.seats -> i ->> 'm') = mid::text then return i; end if; end loop;
  return -1;
end $$;

-- 牌型：[種類, 比大小用的點數…]
create or replace function jfw.ss_ev(c int[]) returns int[]
language plpgsql immutable set search_path = '' as $$
declare n int := cardinality(c); gr int[]; cn int[]; fl boolean; st int := 0;
begin
  select array_agg(v order by k desc, v desc), array_agg(k order by k desc, v desc) into gr, cn
    from (select ((x / 4) + 1) % 13 + 2 as v, count(*)::int as k from unnest(c) x group by 1) g;
  if n = 3 then
    if cn[1] = 3 then return array[3, gr[1]]; end if;
    if cn[1] = 2 then return array[1, gr[1], gr[2]]; end if;
    return array[0] || gr;
  end if;
  fl := (select count(distinct x % 4) from unnest(c) x) = 1;
  if cardinality(gr) = 5 then
    if gr[1] - gr[5] = 4 then st := gr[1]; elsif gr = array[14,5,4,3,2] then st := 5; end if;
  end if;
  if st > 0 and fl then return array[8, st]; end if;
  if cn[1] = 4 then return array[7, gr[1], gr[2]]; end if;
  if cn[1] = 3 and cn[2] = 2 then return array[6, gr[1], gr[2]]; end if;
  if fl then return array[5] || gr; end if;
  if st > 0 then return array[4, st]; end if;
  if cn[1] = 3 then return array[3] || gr; end if;
  if cn[1] = 2 and cn[2] = 2 then return array[2] || gr; end if;
  if cn[1] = 2 then return array[1] || gr; end if;
  return array[0] || gr;
end $$;

create or replace function jfw.ss_key(e int[]) returns bigint
language plpgsql immutable set search_path = '' as $$
declare k bigint := 0;
begin
  for i in 1..6 loop k := k * 15 + coalesce(e[i], 0); end loop;
  return k;
end $$;

create or replace function jfw.ss_bonus(r int, t int) returns int
language sql immutable set search_path = '' as $$
  select case r when 0 then (case when t = 3 then 3 else 0 end)
                when 1 then (case t when 8 then 10 when 7 then 8 when 6 then 2 else 0 end)
                else (case t when 8 then 5 when 7 then 4 else 0 end) end
$$;

-- 特殊牌型：回傳墩數（0 是沒有）和名稱
create or replace function jfw.ss_special(h int[], out d int, out nm text)
language plpgsql immutable set search_path = '' as $$
declare cnt int[] := array_fill(0, array[14]); su int[] := array[0,0,0,0]; x int; v int; t3 int := 0; ok boolean;
  c2 int[]; h1 int; h2 int; h3 int;
begin
  d := 0; nm := '';
  foreach x in array h loop v := ((x / 4) + 1) % 13 + 2; cnt[v] := cnt[v] + 1; su[x % 4 + 1] := su[x % 4 + 1] + 1; end loop;
  if (select count(*) from unnest(cnt) k where k > 0) = 13 then d := 13; nm := '一條龍'; return; end if;
  if (select sum(k / 2) from unnest(cnt) k) = 6 then d := 3; nm := '六對半'; return; end if;
  t3 := (select count(*) from unnest(su) s where s in (3, 8, 13));
  if t3 = 1 and (select bool_and(s in (0, 3, 5, 8, 10, 13)) from unnest(su) s) then d := 3; nm := '三同花'; return; end if;
  -- 三順子：兩個五張順子＋一個三張順子（A 可當 1）
  for h1 in 5..14 loop for h2 in h1..14 loop for h3 in 3..14 loop
    c2 := cnt; ok := true;
    for i in 0..4 loop v := h1 - i; if v = 1 then v := 14; end if; c2[v] := c2[v] - 1; if c2[v] < 0 then ok := false; end if; end loop;
    for i in 0..4 loop v := h2 - i; if v = 1 then v := 14; end if; c2[v] := c2[v] - 1; if c2[v] < 0 then ok := false; end if; end loop;
    for i in 0..2 loop v := h3 - i; if v = 1 then v := 14; end if; c2[v] := c2[v] - 1; if c2[v] < 0 then ok := false; end if; end loop;
    if ok then d := 3; nm := '三順子'; return; end if;
  end loop; end loop; end loop;
end $$;

-- 整桌算分。a = 4 家 {"f":[3張],"m":[5張],"b":[5張]}，h = 4 家手牌
create or replace function jfw.ss_score(a jsonb, h jsonb) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare k bigint[] := array_fill(0::bigint, array[4,3]); ty int[] := array_fill(0, array[4,3]);
  sd int[] := array[0,0,0,0]; sn text[] := array['','','','']; fo boolean[] := array[false,false,false,false];
  m int[] := array_fill(0, array[4,4]); sh boolean[] := array_fill(false, array[4,4]); hr boolean[] := array[false,false,false,false];
  e int[]; s int; wi int; wj int; c int; sp record; dl int[] := array[0,0,0,0]; rn text[] := array['f','m','b']; allshot boolean;
begin
  for i in 1..4 loop
    select * into sp from jfw.ss_special(array(select x::int from jsonb_array_elements_text(h -> (i-1)) x));
    sd[i] := sp.d; sn[i] := sp.nm;
    for r in 1..3 loop
      e := jfw.ss_ev(array(select x::int from jsonb_array_elements_text(a -> (i-1) -> rn[r]) x));
      k[i][r] := jfw.ss_key(e); ty[i][r] := e[1];
    end loop;
    fo[i] := sd[i] = 0 and (k[i][1] > k[i][2] or k[i][2] > k[i][3]);
  end loop;
  for i in 1..4 loop for j in 1..4 loop
    if i = j then continue; end if;
    if sd[i] > 0 or sd[j] > 0 then
      m[i][j] := case when sd[i] > sd[j] then sd[i] when sd[j] > sd[i] then -sd[j] else 0 end;
    elsif fo[i] and fo[j] then m[i][j] := 0;
    else
      s := 0; wi := 0; wj := 0;
      for r in 1..3 loop
        c := case when fo[i] then -1 when fo[j] then 1 else sign(k[i][r] - k[j][r])::int end;
        if c > 0 then s := s + 1 + jfw.ss_bonus(r-1, ty[i][r]); wi := wi + 1;
        elsif c < 0 then s := s - 1 - jfw.ss_bonus(r-1, ty[j][r]); wj := wj + 1; end if;
      end loop;
      if wi = 3 or wj = 3 then s := s * 2; end if;
      m[i][j] := s;
      sh[i][j] := not fo[i] and (fo[j] or wi = 3);
    end if;
  end loop; end loop;
  for i in 1..4 loop
    allshot := true;
    for j in 1..4 loop if j <> i and not sh[i][j] then allshot := false; end if; end loop;
    hr[i] := allshot;
    if allshot then for j in 1..4 loop if j <> i then m[i][j] := m[i][j] * 2; m[j][i] := m[j][i] * 2; end if; end loop; end if;
  end loop;
  for i in 1..4 loop for j in 1..4 loop dl[i] := dl[i] + m[i][j]; end loop; dl[i] := dl[i] * 10; end loop;
  return jsonb_build_object('delta', to_jsonb(dl), 'special', to_jsonb(sn), 'foul', to_jsonb(fo), 'homerun', to_jsonb(hr),
    'shot', (select jsonb_agg((select jsonb_agg(sh[i][j] order by j) from generate_series(1,4) j) order by i) from generate_series(1,4) i),
    'M', (select jsonb_agg((select jsonb_agg(m[i][j] order by j) from generate_series(1,4) j) order by i) from generate_series(1,4) i));
end $$;

create or replace function jfw.ss_view(t jfw.ss_tables, me int) returns json
language sql stable set search_path = '' as $$
  select json_build_object(
    'id', t.id, 'status', t.status, 'ver', t.ver, 'seats', t.seats, 'me', me,
    'age', extract(epoch from now() - t.updated_at)::int,
    'left', case when t.deadline is not null then greatest(0, extract(epoch from t.deadline - now()))::int end,
    'hand', case when me >= 0 and t.hands is not null then t.hands -> me end,
    'ready', (select json_agg(jsonb_typeof(t.arr -> i) = 'object' order by i) from generate_series(0, 3) i),
    'mine', case when me >= 0 then t.arr -> me end,
    'arr', case when t.status = 'done' then t.arr end,
    'hands', case when t.status = 'done' then t.hands end,
    'result', case when t.status = 'done' then t.result end,
    'bots', case when me >= 0 and t.status = 'arrange' and t.hands is not null then
      (select json_object_agg(i::text, t.hands -> i) from generate_series(0, 3) i
        where jsonb_typeof(t.arr -> i) <> 'object' and i <> me
          and ((t.seats -> i ->> 'bot') = 'true' or now() > t.deadline + interval '5 seconds')) end)
$$;

create or replace function public.jfw_ss_join(p_group_id uuid, p_member_token text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members; t jfw.ss_tables; i int; k int := -1;
begin
  m := jfw.member(p_group_id, p_member_token);
  if (select deleted_at from jfw.groups where id = p_group_id) is not null then raise exception 'group_deleted'; end if;
  perform set_config('jfw.sys', '1', true);
  delete from jfw.ss_tables where updated_at < now() - interval '1 day';
  perform set_config('jfw.sys', '', true);
  select * into t from jfw.ss_tables
   where group_id = p_group_id and seats @> jsonb_build_array(jsonb_build_object('m', m.id::text)) order by id desc limit 1;
  if found then return jfw.ss_view(t, jfw.ss_seat(t, m.id)); end if;
  select * into t from jfw.ss_tables
   where group_id = p_group_id and status = 'wait' and seats @> '[null]'::jsonb order by id limit 1 for update;
  if found then
    for i in 0..3 loop if jsonb_typeof(t.seats -> i) = 'null' then k := i; exit; end if; end loop;
    update jfw.ss_tables set seats = jsonb_set(seats, array[k::text], jsonb_build_object('m', m.id::text, 'n', m.nickname, 'p', 1000)),
           ver = ver + 1, updated_at = now() where id = t.id returning * into t;
    return jfw.ss_view(t, k);
  end if;
  select * into t from jfw.ss_tables
   where group_id = p_group_id and status <> 'wait' and seats @> '[{"bot":true}]'::jsonb order by id desc limit 1 for update;
  if found then
    for i in 0..3 loop if (t.seats -> i ->> 'bot') = 'true' then k := i; exit; end if; end loop;
    update jfw.ss_tables set seats = jsonb_set(seats, array[k::text], jsonb_build_object('m', m.id::text, 'n', m.nickname, 'p', 1000)),
           ver = ver + 1, updated_at = now() where id = t.id returning * into t;
    return jfw.ss_view(t, k);
  end if;
  if (select count(*) from jfw.ss_tables where group_id = p_group_id) >= 6 then raise exception 'too_many'; end if;
  insert into jfw.ss_tables(group_id, seats)
  values (p_group_id, jsonb_build_array(jsonb_build_object('m', m.id::text, 'n', m.nickname, 'p', 1000), null, null, null))
  returning * into t;
  return jfw.ss_view(t, 0);
end $$;

create or replace function public.jfw_ss_state(p_group_id uuid, p_member_token text, p_table bigint, p_ver int) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members; t jfw.ss_tables;
begin
  m := jfw.member(p_group_id, p_member_token);
  select * into t from jfw.ss_tables where id = p_table and group_id = p_group_id;
  if not found then return json_build_object('gone', true); end if;
  if p_ver is not null and p_ver = t.ver and not (t.status = 'arrange' and now() > t.deadline + interval '5 seconds') then
    return json_build_object('same', true, 'age', extract(epoch from now() - t.updated_at)::int);
  end if;
  return jfw.ss_view(t, jfw.ss_seat(t, m.id));
end $$;

create or replace function public.jfw_ss_start(p_group_id uuid, p_member_token text, p_table bigint) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members; t jfw.ss_tables; me int; d int[]; s jsonb; b int := 0;
begin
  m := jfw.member(p_group_id, p_member_token);
  select * into t from jfw.ss_tables where id = p_table and group_id = p_group_id for update;
  if not found then raise exception 'gone'; end if;
  me := jfw.ss_seat(t, m.id);
  if me < 0 then raise exception 'not_seated'; end if;
  if t.status = 'arrange' then return jfw.ss_view(t, me); end if;
  s := t.seats;
  for i in 0..3 loop
    if jsonb_typeof(s -> i) = 'null' or (s -> i ->> 'bot') = 'true' then
      b := b + 1; s := jsonb_set(s, array[i::text], jsonb_build_object('bot', true, 'n', '電腦' || b, 'p', coalesce((s -> i ->> 'p')::int, 1000)));
    end if;
  end loop;
  select array_agg(x order by random()) into d from generate_series(0, 51) x;
  update jfw.ss_tables set seats = s, status = 'arrange', arr = '[null,null,null,null]'::jsonb, result = null,
         deadline = now() + interval '60 seconds',
         hands = (select jsonb_agg((select jsonb_agg(x order by x) from unnest(d[i*13+1:i*13+13]) x) order by i) from generate_series(0, 3) i),
         ver = ver + 1, updated_at = now()
   where id = t.id returning * into t;
  return jfw.ss_view(t, me);
end $$;

-- 交排好的牌（自己的；電腦的或時間到還沒排的人，同桌的人可以代交）
create or replace function public.jfw_ss_set(p_group_id uuid, p_member_token text, p_table bigint, p_seat int,
  p_front int[], p_mid int[], p_back int[]) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members; t jfw.ss_tables; me int; r jsonb; s jsonb;
begin
  m := jfw.member(p_group_id, p_member_token);
  select * into t from jfw.ss_tables where id = p_table and group_id = p_group_id for update;
  if not found then raise exception 'gone'; end if;
  me := jfw.ss_seat(t, m.id);
  if me < 0 then raise exception 'not_seated'; end if;
  if t.status <> 'arrange' then raise exception 'not_arranging'; end if;
  if p_seat < 0 or p_seat > 3 then raise exception 'bad_seat'; end if;
  if jsonb_typeof(t.arr -> p_seat) = 'object' then return jfw.ss_view(t, me); end if;
  if p_seat <> me and not (coalesce((t.seats -> p_seat ->> 'bot') = 'true', false) or now() > t.deadline + interval '5 seconds') then raise exception 'not_your_seat'; end if;
  if cardinality(p_front) <> 3 or cardinality(p_mid) <> 5 or cardinality(p_back) <> 5 then raise exception 'bad_rows'; end if;
  if (select array_agg(x order by x) from unnest(p_front || p_mid || p_back) x)
     <> (select array_agg(x::int order by x::int) from jsonb_array_elements_text(t.hands -> p_seat) x) then raise exception 'bad_cards'; end if;
  t.arr := jsonb_set(t.arr, array[p_seat::text], jsonb_build_object('f', to_jsonb(p_front), 'm', to_jsonb(p_mid), 'b', to_jsonb(p_back)));
  if (select bool_and(jsonb_typeof(t.arr -> i) = 'object') from generate_series(0, 3) i) then
    r := jfw.ss_score(t.arr, t.hands); s := t.seats;
    for i in 0..3 loop
      s := jsonb_set(s, array[i::text, 'p'], to_jsonb(coalesce((s -> i ->> 'p')::int, 1000) + (r -> 'delta' ->> i)::int));
    end loop;
    update jfw.ss_tables set arr = t.arr, result = r, seats = s, status = 'done', deadline = null, ver = ver + 1, updated_at = now()
     where id = t.id returning * into t;
  else
    update jfw.ss_tables set arr = t.arr, ver = ver + 1, updated_at = now() where id = t.id returning * into t;
  end if;
  return jfw.ss_view(t, me);
end $$;

create or replace function public.jfw_ss_leave(p_group_id uuid, p_member_token text, p_table bigint) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members; t jfw.ss_tables; me int; s jsonb;
begin
  m := jfw.member(p_group_id, p_member_token);
  select * into t from jfw.ss_tables where id = p_table and group_id = p_group_id for update;
  if not found then return json_build_object('left', true); end if;
  me := jfw.ss_seat(t, m.id);
  if me < 0 then return json_build_object('left', true); end if;
  if t.status = 'wait' then
    s := jsonb_set(t.seats, array[me::text], 'null'::jsonb);
  else
    s := jsonb_set(t.seats, array[me::text], jsonb_build_object('bot', true, 'n', '電腦', 'p', coalesce((t.seats -> me ->> 'p')::int, 1000)));
  end if;
  if (select count(*) from jsonb_array_elements(s) x where x ? 'm') = 0 then
    delete from jfw.ss_tables where id = t.id;
  else
    update jfw.ss_tables set seats = s, ver = ver + 1, updated_at = now() where id = t.id;
  end if;
  return json_build_object('left', true);
end $$;

revoke all on function jfw.ss_seat(jfw.ss_tables, uuid) from public;
revoke all on function jfw.ss_ev(int[]) from public;
revoke all on function jfw.ss_key(int[]) from public;
revoke all on function jfw.ss_bonus(int, int) from public;
revoke all on function jfw.ss_special(int[]) from public;
revoke all on function jfw.ss_score(jsonb, jsonb) from public;
revoke all on function jfw.ss_view(jfw.ss_tables, int) from public;
revoke all on function public.jfw_ss_join(uuid, text) from public;
revoke all on function public.jfw_ss_state(uuid, text, bigint, int) from public;
revoke all on function public.jfw_ss_start(uuid, text, bigint) from public;
revoke all on function public.jfw_ss_set(uuid, text, bigint, int, int[], int[], int[]) from public;
revoke all on function public.jfw_ss_leave(uuid, text, bigint) from public;
grant execute on function public.jfw_ss_join(uuid, text) to anon, authenticated;
grant execute on function public.jfw_ss_state(uuid, text, bigint, int) to anon, authenticated;
grant execute on function public.jfw_ss_start(uuid, text, bigint) to anon, authenticated;
grant execute on function public.jfw_ss_set(uuid, text, bigint, int, int[], int[], int[]) to anon, authenticated;
grant execute on function public.jfw_ss_leave(uuid, text, bigint) to anon, authenticated;
