-- 大老二：這裡的規則不能出三條（三張一樣只能放在葫蘆、鐵支裡）。
-- 只改 jfw.bd_eval：三張一律不是合法牌型。其他牌型、炸彈規則不變。跟 bigtwo.js 的 ev() 一致。
create or replace function jfw.bd_eval(c int[]) returns int[]
language plpgsql immutable set search_path = '' as $$
declare n int := coalesce(cardinality(c), 0); rs int[]; ds int[]; cnt int[]; fl boolean; st boolean; mx int;
begin
  if n = 0 then return null; end if;
  select array_agg(x / 4 order by x / 4), max(x) into rs, mx from unnest(c) x;
  if n = 1 then return array[1, mx]; end if;
  if n = 2 then if rs[1] = rs[2] then return array[2, mx]; end if; return null; end if;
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
revoke all on function jfw.bd_eval(int[]) from public;
