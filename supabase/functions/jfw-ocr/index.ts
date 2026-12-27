// jfw-ocr：點餐用的拍菜單轉文字。
// * POST {group_id, token, image}：image 是 JPEG 的 base64（網頁先縮到長邊 1600px）。
// * 先用資料庫直連呼叫 jfw.ocr_claim 驗成員憑證、群組要能用（用開群組碼建的，010）、扣次數（每群組 24 小時 30 張、全站每月 900 張），
//   通過才呼叫 Google Cloud Vision DOCUMENT_TEXT_DETECTION（日文優先），回傳一行一行的文字。
// * Vision 金鑰在 Supabase 的 Edge Function secret GOOGLE_VISION_API_KEY，不在 repo 裡，也不會回傳給網頁。
// * 照片不存檔，轉完就丟。
// * 轉完再把有日文的行翻成繁體中文（Google Cloud Translation v2，jfw.tr_claim 控字數，015），回傳 zh 陣列，
//   跟 lines 一一對應；沒日文的行是空字串。翻譯沒開好或超過額度就只回 lines 和 tr_error，轉文字照常成功。
// * 12/27：先查 glossary.ts 的菜名對照表（レバー→雞肝），查不到的整張菜單一起送 Google（有上下文比較準），
//   行數對不上才一行一行送。
// * 12/27 夜：改兩段式。拍完只做 對照表 → 菜名快取 → Google 翻譯（暫譯），回傳 ask＝還要問 Gemini 的行號；
//   網頁再用 POST {group_id, token, action:"dish", lines, ask}（ask 每批最多 10 個）一批一批來問，
//   每批先用 jfw.gm_claim 驗成員、扣次數（017），Gemini 回的答案換掉暫譯。
// * 12/27 晚（舊）：對照表 → 菜名快取（jfw.dish_cache，016）→ Gemini（免費金鑰 GEMINI_API_KEY，一張菜單只問一次，回中文菜名＋食材＋有沒有把握）
//   → Gemini 出錯或超過免費次數才退回 Google 翻譯。Gemini 答過的菜存進快取，下次任何群組拍到直接用。
import postgres from "npm:postgres@3.4.5";
import { translate, refine } from "./translate.ts";

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 1, prepare: false });
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, apikey, authorization", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const KNOWN = new Set(["not_member", "group_deleted", "group_expired", "group_not_allowed", "too_fast", "ocr_group_limit", "ocr_month_limit", "gm_group_limit", "gm_day_limit"]);
const GMERR = new Set(["gm_timeout", "gm_limit", "gm_failed", "gm_model", "gm_no_key"]);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  try {
    const { group_id, token, image, action, lines: inLines, ask } = await req.json().catch(() => ({}));
    if (typeof group_id !== "string" || !/^[0-9a-f-]{36}$/.test(group_id)) return json({ error: "bad_request" }, 400);
    if (typeof token !== "string" || token.length < 10 || token.length > 200) return json({ error: "not_member" }, 403);
    if (action === "dish") {
      // 第二段：問 Gemini 一批
      if (!Array.isArray(inLines) || !inLines.length || inLines.length > 200 || !inLines.every((t) => typeof t === "string" && t.length <= 80)) return json({ error: "bad_request" }, 400);
      if (!Array.isArray(ask) || !ask.length || ask.length > 10 || !ask.every((i) => Number.isInteger(i) && i >= 0 && i < 150)) return json({ error: "bad_request" }, 400);
      try {
        await sql`select jfw.gm_claim(${group_id}::uuid, ${token})`;
      } catch (e) {
        const m = String((e as { message?: string }).message || "");
        return json({ error: KNOWN.has(m) ? m : "server" }, KNOWN.has(m) ? 403 : 500);
      }
      try {
        return json({ ok: true, zh: await refine(sql, inLines, ask) });
      } catch (e) {
        const m = (e as Error).message;
        return json({ error: GMERR.has(m) ? m : "gm_failed" }, 502);
      }
    }
    if (typeof image !== "string" || image.length < 100 || image.length > 6_000_000 || !/^[A-Za-z0-9+/=]+$/.test(image)) return json({ error: "bad_image" }, 400);
    try {
      await sql`select jfw.ocr_claim(${group_id}::uuid, ${token})`;
    } catch (e) {
      const m = String((e as { message?: string }).message || "");
      return json({ error: KNOWN.has(m) ? m : "server" }, KNOWN.has(m) ? 403 : 500);
    }
    const key = Deno.env.get("GOOGLE_VISION_API_KEY");
    if (!key) return json({ error: "no_key" }, 500);
    const r = await fetch("https://vision.googleapis.com/v1/images:annotate?key=" + encodeURIComponent(key), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requests: [{ image: { content: image }, features: [{ type: "DOCUMENT_TEXT_DETECTION" }], imageContext: { languageHints: ["ja", "en"] } }] }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || d?.responses?.[0]?.error) {
      console.log("vision error", r.status, d?.error?.status || d?.responses?.[0]?.error?.code || "");
      return json({ error: "ocr_failed" }, 502);
    }
    const text: string = d?.responses?.[0]?.fullTextAnnotation?.text || "";
    const lines = text.split(/\r?\n/).map((s) => s.trim()).filter((s) => s.length > 0 && s.length <= 80).slice(0, 200);
    const tr = await translate(sql, group_id, lines);
    return json({ ok: true, lines, ...tr });
  } catch (e) {
    console.log("error", String(e));
    return json({ error: "server" }, 500);
  }
});
