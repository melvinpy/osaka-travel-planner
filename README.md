# JAPAN FREE Walking

給自由行的人用的日本旅遊規劃網站（大阪、東京、福岡、沖繩），手機打開就能用，不用安裝、不用註冊。

網站：https://melvinpy.github.io/osaka-travel-planner/

## 可以做什麼

- **選區域排行程：** 先選都市和區域，從推薦的景點、美食、購物裡挑，排成一天的路線，每一段都能直接開 Google 地圖的電車路線。行程存在你自己的手機。
- **地圖：** 看車站和景點位置，可以顯示自己在哪、離哪個車站最近。長按地圖可以放 📍 加自己的點。
- **旅費記帳：** 記每一筆花費，日圓、台幣等自動換算。
- **機場交通：** 各城市機場到市區的方法。
- **私人群組（跟朋友一起）：** 用邀請連結或加入碼加入，一起丟想去的點、投票（同意／沒想法／想休息）、打卡、群組聊天、私訊、語音訊息、群組費用、集合倒數提醒。
- **群組點餐：** 拍菜單轉成文字，勾選要點的，出一張日文點餐畫面給店員看，也可以用日文唸出來。

## 怎麼用

1. 用手機打開網站，上面選都市，再選區域。
2. 在推薦清單按 ＋ 加入行程；左上角 ☰ 選單可以切換我的行程、群組、旅費記帳、機場交通。
3. 想跟朋友一起規劃：☰ → 群組，輸入朋友給你的加入碼和暱稱就能加入。開新群組需要網站主人給的「開群組碼」。
4. 有意見或想要的功能：按頁尾的「意見回饋」。

## 想自己架一份

網站本身是純靜態網頁，放 GitHub Pages 就能跑。地圖、行程、記帳不需要任何後端。群組相關功能要你自己準備下面這些，**全部用你自己的帳號和金鑰**：

1. **GitHub：** fork 這個 repo，開 GitHub Pages（Settings → Pages，從 main 分支）。
2. **Supabase 專案（免費方案即可）：**
   - 在 SQL Editor 依序執行 `supabase/001_groups.sql` 到最新一個編號的 `.sql`。
   - `003`、`004`、`007` 裡呼叫推播的網址寫的是原作者的專案，執行前改成你自己的 `https://<你的專案>.supabase.co/functions/v1/jfw-push`。
   - 部署 `supabase/functions/` 裡的 Edge Functions：`jfw-push`、`jfw-ocr`、`jfw-tts`（這三個都自己驗證身分，部署時把 Verify JWT 關掉）。
   - `007` 的集合倒數需要開 `pg_cron`，`003` 的推播需要 `pg_net`。
   - 執行完 `010` 後，到 Table Editor → schema `jfw` → `create_code` 看或改你自己的開群組碼。
3. **Google Cloud（只有拍菜單轉文字和 Google 日文語音需要）：**
   - 開啟 Cloud Vision API 和 Cloud Text-to-Speech API，各建一把只限該 API 的金鑰。
   - 放進 Supabase 的 Edge Function secrets：`GOOGLE_VISION_API_KEY`（拍菜單）、`GOOGLE_TTS_API_KEY`（語音）。金鑰不要放進 repo。
4. **`config.js`：** 改成你自己的 Supabase 網址和 publishable 金鑰（只能放 publishable／anon，絕對不要放 secret 或 service_role 金鑰）。推播公鑰 `pushKey` 也要換成你自己的，產生方式見 `supabase/README.md`。

更細的設定和每一步的說明在 [supabase/README.md](supabase/README.md)。

## 更新提醒（給維護的人）

每次推新版，`index.html` 的 `VERSION` 和 `changelog.json` 最上面一筆要一起改（版本號一樣，寫 1 到 3 行這版改了什麼）。使用者打開網站時，`update.js` 發現有新版就會在上方提醒，點了就重新載入新版。

## 授權

本專案採用 [PolyForm Noncommercial License 1.0.0](LICENSE)。

- **非商業用途：** 個人、學習、興趣、非營利都可以自由使用、修改、分享，但要保留原作者署名（`LICENSE` 開頭的 Required Notice 那一行）。
- **商業用途：** 需要先取得作者同意。請透過網站頁尾的「意見回饋」或這個 repo 的 GitHub Issues 聯絡，談好之後再另外授權。
- **角色不在授權範圍內：** 招財貓機長、大老二和十三支的 11 隻醜萌怪（含 CHARACTER 06 豹紋金髮）和牌桌房間是作者的原創設計，保留所有權利。不論商業或非商業，未經作者同意都不能拿去用、複製或改作。fork 時請換成自己的角色。詳見 [NOTICE.md](NOTICE.md)。

地圖資料 © OpenStreetMap contributors，地圖元件 Leaflet，各自依其授權使用。

## 回饋

如果你用了這個網站，或 fork 去改成自己的版本，歡迎在網站的「意見回饋」或 GitHub Issues 留言跟我說，我很想知道。
