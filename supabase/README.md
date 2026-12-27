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

## 群組聊天、私訊、通知（2026-12-26 加上）

- 資料庫：`003_chat.sql`（新增 `jfw.messages`、`jfw.reads`、`jfw.push_subs` 三張表和 7 個 `jfw_chat_*`／`jfw_push_*` 函式），沒有改到 001 的表。跟 001 一樣：表放在不對外的 `jfw` schema、RLS 開但沒有 policy，網頁只能透過要帶成員憑證的函式存取。群組訊息只有該群組成員讀得到，私訊只有兩個人讀得到。
- 推播：Edge Function `jfw-push`（`functions/jfw-push/`，部署時 verify_jwt 關掉，因為它自己驗證：每則訊息只能推一次、2 分鐘內有效）。送訊息時資料庫用 pg_net 呼叫它。推播私鑰第一次使用時自動產生，存在 Supabase Vault（名稱 `jfw_vapid_jwk`），不在 repo。公鑰放在 `config.js` 的 `pushKey`。
- 網頁：`chat.js`（聊天畫面、輪詢、畫面上方的新訊息提醒）和 `sw.js`（只處理推播，不快取檔案）。`config.js` 的 `chat` 是開關。
- 新訊息：網站開著、聊天開著每 3 秒抓一次；聊天沒開每 8 秒；網站在背景就停（改靠推播）。
- 訊息保留 90 天，每則最多 1000 字，每人每分鐘最多 20 則。自己的訊息點一下可以收回（內容立刻清空）。離開群組的人：群組訊息留著顯示原暱稱，私訊刪掉。
- iPhone 收通知：iOS 16.4 以上，Safari「分享」→「加入主畫面」，從主畫面圖示打開，進聊天按「開啟通知」→ 允許。Android／電腦的 Chrome 直接按「開啟通知」就可以。

## 語音訊息、群組費用（2026-12-26 加上）

- 資料庫：`004_voice_expenses.sql`。在 `jfw.messages` 加兩個欄位（`kind`、`dur_ms`，舊訊息預設是文字），新增 `jfw.voice`、`jfw.expenses` 兩張表和 5 個函式（`jfw_chat_send_voice`、`jfw_chat_voice`、`jfw_exp_put`、`jfw_exp_del`、`jfw_exp_list`）。跟前面一樣只能透過要帶成員憑證的函式存取，沒有用 Storage bucket。
- 語音：存在資料庫（`jfw.voice`），每則最長 60 秒、最大 1.5 MB，跟文字訊息同一套規則：群組語音只有該群組成員播得到，私訊語音只有兩個人播得到。收回訊息會連聲音一起刪掉，90 天後跟訊息一起清掉。錄音格式優先 mp4/AAC（iPhone、新版 Android Chrome 都能播），舊 Android 只能錄 webm 時，iPhone 可能播不了。
- 群組費用：記帳時「7. 群組」選了群組的那筆，會另外上傳一份到 `jfw.expenses`，群組成員在聊天的「群組費用」看得到；沒選群組的只存在那支手機。每筆只有記的人能改或刪（在自己的旅費記帳改，群組那邊會跟著更新）。每個群組最多 3000 筆。均分是總額除以群組目前人數。
- 網路斷掉時，記帳先存在手機，連上網再自動補上傳。

## 投票（005_votes.sql）

- 群組裡每個想去的點（包含 📍 自訂點）都可以投「同意／沒想法／想休息」。
- 每人每個點一票，可以改；再按一次同一個選項就是收回。
- 自己投過那個點，才看得到大家的結果（各選項人數和誰投的）；伺服器對沒投的人不回傳結果。

## 006_checkins.sql：打卡和留言（v2026.12.26-11）

- `jfw.checkins`：每人每天每個點一筆打卡。打卡成功會在群組聊天貼「📍 打卡：點名」。
- `jfw.visit_notes`：某天某個點底下的留言，群組成員都能留，只能刪自己的。
- 函式：`jfw_checkin`、`jfw_uncheckin`、`jfw_visits`、`jfw_visit_note`、`jfw_visit_note_delete`，都要帶成員憑證。
- 網頁：「我的行程」每一站和群組清單裡打勾的點有「📍 打卡」；聊天裡「去過的點」依日期列出，每個點可以留言。

## 007_timers.sql：集合倒數（v2026.12.26-12）

- 在群組清單或「我的行程」的點按「⏱ 集合」，選時間（30 分到 3 小時，或自己填 5–600 分鐘）。
- `jfw.timers` 存倒數；`jfw_timer_start`、`jfw_timer_cancel`、`jfw_timers` 都要帶成員憑證，群組成員都能取消。
- 開了 `pg_cron`：排程 `jfw-timer-tick` 每 30 秒跑 `jfw.timer_tick()`，剩 10 分鐘和時間到各在群組聊天貼一則「集合提醒」並透過 jfw-push 推播（網站沒開也收得到，前提是那支手機開了通知）。
- 網頁開著時，頂端有倒數列，剩 10 分鐘和到點會跳提醒、震動、嗶一聲。
- 停用排程：`select cron.unschedule('jfw-timer-tick');`

## 008_ocr.sql＋Edge Function jfw-ocr：點餐（v2026.12.26-13）

- 群組聊天裡「點餐」：拍菜單（或從相簿選）→ 網頁把照片縮到長邊 1600px → `jfw-ocr` 用 Google Cloud Vision 轉成一行一行的文字 → 勾選、改字、設數量 → 「點餐」出一張大字的日文點餐畫面（すみません、注文をお願いします。…以上でお願いします。），也可以傳到群組聊天。
- Vision 金鑰是 Supabase Edge Function secret `GOOGLE_VISION_API_KEY`（Melvin 自己設定，限制只能用 Cloud Vision API），不在 repo 裡。
- `jfw.ocr_claim` 驗成員憑證並限制次數：每群組 24 小時 30 張、每人每分鐘 6 張、全站每月 900 張（Vision 每月免費 1000 張）。只有 Edge Function 呼叫得到。
- 照片不存檔；點餐清單只存在那支手機。

## nav.js：左上角 ☰ 選單（v2026.12.26-13）

- 地圖和推薦景點常駐；我的行程、群組、旅費記帳、機場交通收進選單，點哪個就只打開那一頁（手機全螢幕、電腦在右半邊）。群組有加入時，選單也能直接開群組聊天、去過的點、點餐、群組費用。

## 009_tts.sql＋Edge Function jfw-tts：點餐朗讀用 Google 日文語音（v2026.12.26-16）

- 點餐「給店員看」畫面的「🔊 唸出來」先找 `jfw-tts`，它用 Google Cloud Text-to-Speech 的 Neural2 日文聲音（女聲／男聲可選）唸整張點餐單，價格不唸。Google 還沒開好或失敗時，網頁改用手機內建語音。
- 金鑰：Edge Function secret `GOOGLE_TTS_API_KEY`，沒有就用 `GOOGLE_VISION_API_KEY`（那把金鑰要在 Google Cloud 另外允許 Cloud Text-to-Speech API，專案也要開這個 API）。
- `jfw.tts_claim` 驗成員憑證並限制次數：每人每分鐘 10 次、每群組 24 小時 100 次、全站每月 90 萬字（Neural2 每月免費 100 萬字）。同一張點餐單在同一支手機上重唸不會再算一次。

## 010_create_code.sql：開群組碼（v2026.12.26-17）

- 開新群組要輸入「開群組碼」，由 `jfw_create_group(p_name, p_nickname, p_create_code)` 在伺服器驗。舊的兩個參數版本只會回 `need_create_code`，不再建群組。錯 8 次／15 分鐘（同一個網路）就暫停。
- 碼在套用時隨機產生，不在 repo 裡。存在 `jfw.create_code`（只有一列），公開金鑰讀不到。網站主人在 Supabase 後台 Table Editor，上方 schema 選 `jfw`，打開 `create_code` 表就看得到，也可以直接改 `code` 那一格換碼（英文和數字 6 到 20 個字）。也可以用 SQL 換：`update jfw.create_code set code = jfw.code(8), updated_at = now() where id = 1;`
- `jfw.groups.paid_features`：只有這種群組能用拍照轉文字（jfw-ocr）和 Google 語音（jfw-tts），兩個 claim 函式都會驗，不符合回 `group_not_allowed`（網頁改手打或手機內建語音）。010 套用時既有群組都標成可用；之後用開群組碼建的群組自動可用。
- 沒有開群組碼的人照樣能用地圖、行程、記帳，也能用加入碼加入別人的群組。

## 011_feedback.sql：意見回饋（v2026.12.26-18）

- 網站頁尾「意見回饋」按鈕（`feedback.js`）：填一段話（最多 1000 字）和選填暱稱，透過 `jfw_feedback` 存進 `jfw.feedback`，也記下當時的網站版本。不存 IP。
- 公開金鑰只能寫、不能讀。網站主人在 Supabase 後台 Table Editor，上方 schema 選 `jfw`，打開 `feedback` 表看。
- 防灌水：同一個網路 1 小時 5 則、24 小時 20 則；全站 24 小時 300 則。

## 群組費用記「誰付的」（2026-12-26，`012_expense_payer.sql`）

- `jfw.expenses` 加 `payer_id`、`payer_name`；新函式 `jfw_members`，`jfw_exp_put` 多一個 12 參數版本（`p_payer`，要是同群組成員，否則 `bad_payer`）。舊的 11 參數版本留著，舊網頁照常能記。
- 舊資料沒動：沒記付款人的一筆，一律當作記的人付的。
- 結算：每人應付 = 總額 ÷ 群組現在人數（離開的人應付 0），付款人付的減應付就是多付少付，網頁再配對出「誰給誰多少」。

## 群組費用記「誰分這筆」（2026-12-26，`013_expense_share.sql`）

- `jfw.expenses` 加 `share_ids`、`share_names`；`jfw_exp_put` 多一個 13 參數版本（`p_share`，成員 id 陣列，都要是同群組成員，否則 `bad_share`）。12、11 參數版本留著。
- `share_ids` 空的（舊資料或選「全員均分」）= 群組現在全部成員平分。勾到的人後來離開，那份還是算他的。
- 網頁：選了群組時，記帳表單的「均分人數」換成「誰分這筆」（全員均分／勾選成員）；沒選群組的個人記帳還是填人數。

## 群組起訖日、結束後唯讀、自動刪除、開群組碼限 2 團（2026-12-27，`014_trip_dates.sql`）

- `jfw.groups` 加 `trip_start`、`trip_end`。日期一律用台灣時間（Asia/Taipei）。
- 建群組 `jfw_create_group` 新的 5 參數版本（多 `p_start`、`p_end`）：出發日前 5 天才能建（`too_early`）、回程日不能早於今天（`trip_over`）、一趟最多 30 天（`trip_too_long`）。舊的 3 參數版本只回 `need_dates`。
- 回程日當天還能正常用；回程日 +1 到 +5 天唯讀：觸發器 `jfw.ro_guard` 擋地點、投票、訊息、語音、打卡、留言、費用、倒數、點餐和唸出來的紀錄，回 `group_readonly`；加入回 `trip_over_join`。讀資料和下載照常。
- 下載：`jfw_export` 一次回傳成員看得到的聊天（語音只給長度）、想去的點和投票、打卡和留言、群組費用。網頁把它做成一個 HTML 檔存到手機。
- 回程日 +6 天起 `jfw.member()` 回 `group_expired`，每天 00:05（台灣）排程 `jfw-trip-purge` 執行 `jfw.purge()` 真的刪掉。
- 開群組碼：`jfw.create_code` 加 `uses`。每開一團 +1，滿 2 團自動換一組新碼、`uses` 歸 0。新碼在後台 Table Editor → schema `jfw` → `create_code` 的 `code` 那一格。
- 沒有起訖日的舊群組（`trip_end` 是 null）不受影響。


## Edge Function jfw-gmap（貼 Google 地圖連結）

地圖裡「貼 Google 地圖連結」用。網頁送 Google 地圖分享連結過來，函式只接受 Google 的網域（maps.app.goo.gl、goo.gl、google.*），跟著轉址最多 6 次，從網址或頁面找出座標和名稱回傳。不需要登入、不碰資料庫、不存任何東西、不用金鑰。部署時 verify_jwt 關掉（跟其他 jfw 函式一樣，網頁用 publishable 金鑰呼叫）。
