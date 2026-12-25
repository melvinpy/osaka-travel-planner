-- 001 之後跑的小修正（Supabase 安全／效能檢查的建議）
-- * spots.member_id 加索引（成員離開時要更新他加的點）
-- * Supabase「自動開 RLS」功能建的 rls_auto_enable() 不需要讓網頁呼叫，收回權限
-- * jfw 的表故意開 RLS 但不設任何 policy：網頁讀不到，只有 public.jfw_* 函式能動資料
create index if not exists spots_member_idx on jfw.spots(member_id);
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
comment on table jfw.groups   is 'Deny-all RLS on purpose: only the public.jfw_* SECURITY DEFINER functions read or write.';
comment on table jfw.members  is 'Deny-all RLS on purpose: only the public.jfw_* SECURITY DEFINER functions read or write.';
comment on table jfw.spots    is 'Deny-all RLS on purpose: only the public.jfw_* SECURITY DEFINER functions read or write.';
comment on table jfw.attempts is 'Deny-all RLS on purpose: only the public.jfw_* SECURITY DEFINER functions read or write.';
