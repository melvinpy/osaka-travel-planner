-- 十三支排牌限時從 60 秒改成 2 分鐘（Melvin 2026-12-30）。只換 jfw_ss_start 的期限，其他不變。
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
         deadline = now() + interval '120 seconds',
         hands = (select jsonb_agg((select jsonb_agg(x order by x) from unnest(d[i*13+1:i*13+13]) x) order by i) from generate_series(0, 3) i),
         ver = ver + 1, updated_at = now()
   where id = t.id returning * into t;
  return jfw.ss_view(t, me);
end $$;


revoke all on function public.jfw_ss_start(uuid, text, bigint) from public;
grant execute on function public.jfw_ss_start(uuid, text, bigint) to anon, authenticated;
