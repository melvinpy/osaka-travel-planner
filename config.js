// JAPAN FREE Walking 設定
// groups：群組功能開關。
// budget：旅費記帳開關（資料只存在手機瀏覽器，不用 Supabase）。
// chat：群組聊天、私訊、通知開關（supabase/003_chat.sql + Edge Function jfw-push）。
// pushKey：推播「公鑰」，本來就是公開的；私鑰在 Supabase Vault，不在這裡。
// supabaseKey 只能放「publishable」或「anon」金鑰，絕對不要放 secret / service_role 金鑰。
// publishable 金鑰本來就設計成可以公開；資料只能透過 supabase/001_groups.sql 裡的函式存取。
window.JFW_CONFIG={
 groups:true,
 budget:true,
 chat:false,
 pushKey:'BD5bSVUV7STjB-mfhlJzJKvb4dcVuLKdfVQQdcQt2I-VysbXPR7H4bpB-jlrLUbkkAG4W4Eo2hcBMbEgn9QvLe8',
 supabaseUrl:'https://jbpfgsdnjowylfdorzux.supabase.co',
 supabaseKey:'sb_publishable_S0bDf-T3RoboC9L6zGq8rw_aYyqYWXY'
};
