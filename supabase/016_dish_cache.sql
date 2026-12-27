-- JAPAN FREE Walking：點餐翻譯的菜名快取（Gemini 翻過的菜存起來，下次任何群組拍到同一道菜直接用）
-- 015 之後跑。只新增一張表和兩個內部函式，不改前面任何表或函式。可重跑。
-- 只有 Edge Function jfw-ocr 用資料庫直連呼叫，網頁的公開金鑰呼叫不到。

create table if not exists jfw.dish_cache (
  ja          text primary key check (char_length(ja) between 1 and 80),
  zh          text not null check (char_length(zh) between 1 and 60),
  food        text not null default '' check (char_length(food) <= 80),
  sure        boolean not null default false,
  hits        int not null default 0,
  created_at  timestamptz not null default now(),
  used_at     timestamptz not null default now()
);
alter table jfw.dish_cache enable row level security;
revoke all on jfw.dish_cache from public, anon, authenticated;
comment on table jfw.dish_cache is 'Deny-all RLS on purpose: read and written only by jfw.dish_get / jfw.dish_put, which only the jfw-ocr Edge Function calls over a direct DB connection.';

create or replace function jfw.dish_get(p_keys text[]) returns table(ja text, zh text, food text, sure boolean)
language plpgsql volatile security definer set search_path = '' as $$
begin
  update jfw.dish_cache c set hits = c.hits + 1, used_at = now() where c.ja = any(p_keys[1:200]);
  return query select c.ja, c.zh, c.food, c.sure from jfw.dish_cache c where c.ja = any(p_keys[1:200]);
end $$;
revoke all on function jfw.dish_get(text[]) from public, anon, authenticated;

-- p_rows：[{ja, zh, food, sure}]；同一道菜已經有了就更新
create or replace function jfw.dish_put(p_rows jsonb) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  insert into jfw.dish_cache(ja, zh, food, sure)
  select left(r->>'ja', 80), left(r->>'zh', 60), left(coalesce(r->>'food', ''), 80), coalesce((r->>'sure')::boolean, false)
  from jsonb_array_elements(p_rows) r
  where coalesce(r->>'ja', '') <> '' and coalesce(r->>'zh', '') <> ''
  limit 200
  on conflict (ja) do update set zh = excluded.zh, food = excluded.food, sure = excluded.sure, used_at = now();
  -- 一年沒用到的菜刪掉，表不會無限長大
  delete from jfw.dish_cache where used_at < now() - interval '365 days';
end $$;
revoke all on function jfw.dish_put(jsonb) from public, anon, authenticated;
