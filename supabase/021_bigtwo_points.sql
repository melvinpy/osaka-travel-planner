-- JAPAN FREE Walking：大老二加分數和炸彈（020 之後跑，只換函式，不動表）。可重跑。
-- 分數（純遊戲分數，沒有金錢）：坐進牌桌 1000 分；每局開始每家扣 100（電腦也扣）；贏的人拿回 300。
-- 分數存在座位上（seats[i].p）。離開時那個位子由電腦接手、分數留給電腦；再回來的人重新從 1000 分開始。
-- 規則改：鐵支和同花順是炸彈，可以壓任何牌（單張、對子、三條、五張都可以）；炸彈之間同花順 > 鐵支，同種比大小。
-- 其他還是同張數才能壓；五張之間 順子 < 同花 < 葫蘆。

create or replace function jfw.bd_beats(e int[], n int, le int[], ln int) returns boolean
language sql immutable set search_path = '' as $$
  select case
    when e is null then false
    when le is null then true
    when e[1] in (54, 55) and le[1] not in (54, 55) then true
    when le[1] in (54, 55) and e[1] not in (54, 55) then false
    when n <> ln and not (e[1] in (54, 55)) then false
    else e[1] > le[1] or (e[1] = le[1] and e[2] > le[2]) end
$$;
revoke all on function jfw.bd_beats(int[], int, int[], int) from public;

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
    update jfw.bd_tables set seats = jsonb_set(seats, array[k::text], jsonb_build_object('m', m.id::text, 'n', m.nickname, 'p', 1000)),
           ver = ver + 1, updated_at = now() where id = t.id returning * into t;
    return jfw.bd_view(t, k);
  end if;
  -- 正在玩、有電腦的位子：接手電腦
  select * into t from jfw.bd_tables
   where group_id = p_group_id and status = 'play' and seats @> '[{"bot":true}]'::jsonb order by id desc limit 1 for update;
  if found then
    for i in 0..3 loop if (t.seats -> i ->> 'bot') = 'true' then k := i; exit; end if; end loop;
    update jfw.bd_tables set seats = jsonb_set(seats, array[k::text], jsonb_build_object('m', m.id::text, 'n', m.nickname, 'p', 1000)),
           ver = ver + 1, updated_at = now() where id = t.id returning * into t;
    return jfw.bd_view(t, k);
  end if;
  if (select count(*) from jfw.bd_tables where group_id = p_group_id) >= 6 then raise exception 'too_many'; end if;
  insert into jfw.bd_tables(group_id, seats)
  values (p_group_id, jsonb_build_array(jsonb_build_object('m', m.id::text, 'n', m.nickname, 'p', 1000), null, null, null))
  returning * into t;
  return jfw.bd_view(t, 0);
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
      b := b + 1; s := jsonb_set(s, array[i::text], jsonb_build_object('bot', true, 'n', '電腦' || b,
        'p', coalesce((s -> i ->> 'p')::int, 1000)));
    end if;
  end loop;
  for i in 0..3 loop
    s := jsonb_set(s, array[i::text, 'p'], to_jsonb(coalesce((s -> i ->> 'p')::int, 1000) - 100));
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
      le := jfw.bd_eval(jfw.bd_cards(t.last -> 'c'));
      if not jfw.bd_beats(e, cardinality(c), le, jsonb_array_length(t.last -> 'c')) then raise exception 'not_bigger'; end if;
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
           seats = case when cardinality(h) = 0 then jsonb_set(seats, array[p_seat::text, 'p'], to_jsonb(coalesce((seats -> p_seat ->> 'p')::int, 1000) + 300)) else seats end,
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
    s := jsonb_set(t.seats, array[me::text], jsonb_build_object('bot', true, 'n', '電腦', 'p', coalesce((t.seats -> me ->> 'p')::int, 1000)));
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
