// jfw-ocr：點餐用的拍菜單轉文字。
// * POST {group_id, token, image}：image 是 JPEG 的 base64（網頁先縮到長邊 1600px）。
// * 先用資料庫直連呼叫 jfw.ocr_claim 驗成員憑證、群組要能用（用開群組碼建的，010）、扣次數（每群組 24 小時 30 張、全站每月 900 張），
//   通過才呼叫 Google Cloud Vision DOCUMENT_TEXT_DETECTION（日文優先），回傳一行一行的文字。
// * Vision 金鑰在 Supabase 的 Edge Function secret GOOGLE_VISION_API_KEY，不在 repo 裡，也不會回傳給網頁。
// * 照片不存檔，轉完就丟。
import postgres from "npm:postgres@3.4.5";

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 1, prepare: false });
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, apikey, authorization", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const KNOWN = new Set(["not_member", "group_deleted", "group_not_allowed", "too_fast", "ocr_group_limit", "ocr_month_limit"]);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  try {
    const { group_id, token, image } = await req.json().catch(() => ({}));
    if (typeof group_id !== "string" || !/^[0-9a-f-]{36}$/.test(group_id)) return json({ error: "bad_request" }, 400);
    if (typeof token !== "string" || token.length < 10 || token.length > 200) return json({ error: "not_member" }, 403);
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
    return json({ ok: true, lines });
  } catch (e) {
    console.log("error", String(e));
    return json({ error: "server" }, 500);
  }
});
