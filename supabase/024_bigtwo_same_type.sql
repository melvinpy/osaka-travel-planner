-- JAPAN FREE Walking：大老二五張牌只能同牌型互壓（Melvin 12/29：葫蘆不能壓順子）。只換函式，可重跑。
-- 鐵支、同花順是炸彈，什麼都能壓；炸彈之間同花順 > 鐵支，同種比大小。其他一定要同張數、同牌型才能壓。
create or replace function jfw.bd_beats(e int[], n int, le int[], ln int) returns boolean
language sql immutable set search_path = '' as $$
  select case
    when e is null then false
    when le is null then true
    when e[1] in (54, 55) and le[1] not in (54, 55) then true
    when le[1] in (54, 55) and e[1] not in (54, 55) then false
    when e[1] in (54, 55) and le[1] in (54, 55) then e[1] > le[1] or (e[1] = le[1] and e[2] > le[2])
    when n <> ln or e[1] <> le[1] then false
    else e[2] > le[2] end
$$;
revoke all on function jfw.bd_beats(int[], int, int[], int) from public;
