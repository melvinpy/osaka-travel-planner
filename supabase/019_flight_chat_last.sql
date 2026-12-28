-- JAPAN FREE Walking：飛行中聊天泡泡，打開頁面時拿「每個人最後一句」（1 天內）
-- 018 之後跑。只改 public.jfw_flight_feed 一個函式（同參數），不動表。可重跑。
-- 泡泡要一直顯示到那個人說下一句，所以第一次拉（p_after = 0）時回每人最後一則；之後照舊只回新的。

create or replace function public.jfw_flight_feed(p_group_id uuid, p_member_token text, p_after bigint) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare m jfw.members;
begin
  m := jfw.member(p_group_id, p_member_token);
  return json_build_object(
    'me', m.id, 'now', now(),
    'members', coalesce((select json_agg(json_build_object('id', x.id, 'nickname', x.nickname) order by x.created_at)
                           from jfw.members x where x.group_id = p_group_id), '[]'::json),
    'items', case when coalesce(p_after, 0) = 0 then
        coalesce((select json_agg(json_build_object('id', s.id, 'member', s.member_id, 'body', s.body, 'emo', s.emo, 'at', s.created_at) order by s.id)
                    from (select distinct on (member_id) * from jfw.flight_says
                           where group_id = p_group_id and created_at > now() - interval '1 day'
                           order by member_id, id desc) s), '[]'::json)
      else
        coalesce((select json_agg(json_build_object('id', s.id, 'member', s.member_id, 'body', s.body, 'emo', s.emo, 'at', s.created_at) order by s.id)
                    from (select * from jfw.flight_says
                           where group_id = p_group_id and id > p_after
                           order by id desc limit 50) s), '[]'::json)
      end);
end $$;

revoke all on function public.jfw_flight_feed(uuid, text, bigint) from public;
grant execute on function public.jfw_flight_feed(uuid, text, bigint) to anon, authenticated;
