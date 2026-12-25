# 群組功能設定（Supabase）

群組資料存在 Supabase。網站本身還是放 GitHub Pages，網頁直接呼叫 Supabase 的資料庫函式。

## Melvin 要做的

1. 到 https://supabase.com 用自己的帳號註冊（可以用 GitHub 登入）。
2. 按 **New project**：
   - Name：`jfw-groups`（隨意）
   - Database Password：按產生，存進密碼管理器（之後幾乎用不到，**不要**貼給任何人）
   - Region：**Northeast Asia (Tokyo)**，台灣、日本連線都快
   - 方案選 Free
3. 專案建好後，二選一：
   - **接上 Supabase 連接器給 Claude**（建議）：Claude 可以直接幫你跑下一步的 SQL、拿網址和金鑰。
   - **自己來**：左邊 **SQL Editor** → New query → 貼上 `001_groups.sql` 全文 → Run。再把 **Project URL**（專案首頁的 Connect，或 Project Settings → Data API）和 **Publishable key**（Project Settings → API Keys）（`sb_publishable_` 開頭；舊版叫 anon key，`eyJ` 開頭）傳給 Claude。

**絕對不要**給 secret key / service_role key，也不要給資料庫密碼。網頁只需要 publishable（anon）金鑰，它本來就設計成可以公開；`groups.js` 偵測到 secret 金鑰會直接拒絕啟動。

## Claude 接著做的

1. 確認 `001_groups.sql` 跑成功：Table Editor 裡 `public` 看不到群組的表（表在不對外的 `jfw` schema，這是故意的）。
2. 把網址和 publishable key 填進 `config.js`，`groups` 改成 `true`，推上 GitHub。
3. 確認次數限制有分開算：`jfw.attempts` 的 `who` 欄位在不同網路下要是不同的值。
4. 實測：建立群組 → 用另一個瀏覽器開邀請連結加入 → 兩邊各加一個點 → 不用管理碼刪別人的點要被擋 → 刪除群組 → 救回。

## 要記得

- **免費專案閒置會暫停：** 大約 7 天幾乎沒人用就會暫停。資料不會不見，到 Supabase 後台按 **Resume** 就恢復。出發前記得先打開網站確認群組讀得到。
- **加入碼**：8 碼英數，給朋友。邀請連結長這樣：`…/?join=加入碼&openExternalBrowser=1`。後面那段讓 LINE 用手機的 Safari/Chrome 打開（LINE 內建瀏覽器按「允許」常常沒反應）。舊的 `#join=` 連結也還能用。
- **管理碼**：12 碼英數，只有建立的人有。刪除群組、刪別人加的點、換加入碼要用。自己加的點自己可以刪。
- **刪除群組**：先放 7 天，管理碼可以救回；7 天後才永久清除。
- **次數限制**：同一個來源 15 分鐘內加入碼錯 8 次就暫停；管理碼錯 5 次鎖 15 分鐘；1 小時最多建 5 個群組。
- **存了什麼**：群組名稱、成員自己打的暱稱、想去的點。加入碼、管理碼、成員憑證都只存雜湊值。來源 IP 只存雜湊值做次數限制，1 天後清掉。
- `001_groups.sql` 可以重跑，不會刪掉已有的群組資料。
