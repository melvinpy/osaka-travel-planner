-- 012：群組費用記「誰付的」，群組結算照付款人算
-- 只加欄位和新函式，不改舊資料。舊的費用 payer_id 是空的，一律當作「記的人付的」。

alter table jfw.expenses add column if not exists payer_id uuid references jfw.members(id) on delete set null;
alter table jfw.expenses add column if not exists payer_name text check (payer_name is null or char_length(payer_name) <= 40);
create index if not exists expenses_payer_idx on jfw.expenses(payer_id);

-- 群組成員名單（記帳選付款人用）
create or replace function public.jfw_members(p_group_id uuid, p_member_token text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members;
begin
  m := jfw.member(p_group_id, p_member_token);
  return json_build_object('me', m.id,
    'members', coalesce((select json_agg(json_build_object('id', y.id, 'nickname', y.nickname) order by y.created_at)
                           from jfw.members y where y.group_id = p_group_id), '[]'::json));
end $$;

-- 新增或修改自己記的一筆，多一個付款人（要是這個群組的成員；不給就是自己）
create or replace function public.jfw_exp_put(p_group_id uuid, p_member_token text, p_client_id text, p_date date,
  p_cur text, p_amt numeric, p_rate numeric, p_pay text, p_cat text, p_note text, p_n int, p_payer uuid) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members; py jfw.members; eid uuid;
begin
  m := jfw.member(p_group_id, p_member_token);
  if (select deleted_at from jfw.groups where id = p_group_id) is not null then raise exception 'group_deleted'; end if;
  if p_payer is null or p_payer = m.id then py := m;
  else
    select * into py from jfw.members where id = p_payer and group_id = p_group_id;
    if not found then raise exception 'bad_payer'; end if;
  end if;
  if not exists (select 1 from jfw.expenses where group_id = p_group_id and member_id = m.id and client_id = p_client_id)
     and (select count(*) from jfw.expenses where group_id = p_group_id) >= 3000 then raise exception 'too_many_expenses'; end if;
  begin
    insert into jfw.expenses(group_id, member_id, nickname, client_id, date, cur, amt, rate, twd, pay, cat, note, n, payer_id, payer_name)
      values (p_group_id, m.id, m.nickname, p_client_id, p_date, p_cur, p_amt, p_rate, round(p_amt * p_rate),
              p_pay, p_cat, btrim(coalesce(p_note, '')), coalesce(p_n, 1), py.id, py.nickname)
      on conflict (group_id, member_id, client_id) do update set
        date = excluded.date, cur = excluded.cur, amt = excluded.amt, rate = excluded.rate, twd = excluded.twd,
        pay = excluded.pay, cat = excluded.cat, note = excluded.note, n = excluded.n, nickname = excluded.nickname,
        payer_id = excluded.payer_id, payer_name = excluded.payer_name, updated_at = now()
      returning id into eid;
  exception when check_violation or invalid_text_representation or numeric_value_out_of_range then
    raise exception 'bad_expense';
  end;
  return json_build_object('id', eid);
end $$;

-- 群組的全部費用，多回傳付款人。沒記付款人的舊資料 = 記的人付的。
-- 付款人離開群組後 payer 會是 null，payer_name 還留著。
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
                         'payer', case when e.payer_name is null then e.member_id else e.payer_id end,
                         'payer_name', coalesce(e.payer_name, e.nickname),
                         'date', e.date, 'cur', e.cur, 'amt', e.amt, 'rate', e.rate, 'twd', e.twd, 'pay', e.pay,
                         'cat', e.cat, 'note', e.note, 'n', e.n, 'created_at', e.created_at)
                         order by e.date desc, e.created_at desc)
                         from jfw.expenses e where e.group_id = p_group_id), '[]'::json));
end $$;

revoke all on function public.jfw_members(uuid, text),
  public.jfw_exp_put(uuid, text, text, date, text, numeric, numeric, text, text, text, int, uuid) from public;
grant execute on function public.jfw_members(uuid, text),
  public.jfw_exp_put(uuid, text, text, date, text, numeric, numeric, text, text, text, int, uuid) to anon, authenticated;
