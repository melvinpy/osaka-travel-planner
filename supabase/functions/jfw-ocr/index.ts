// jfw-ocr：點餐用的拍菜單轉文字。
// * POST {group_id, token, image}：image 是 JPEG 的 base64（網頁先縮到長邊 1600px）。
// * 先用資料庫直連呼叫 jfw.ocr_claim 驗成員憑證、群組要能用（用開群組碼建的，010）、扣次數（每群組 24 小時 30 張、全站每月 900 張），
//   通過才呼叫 Google Cloud Vision DOCUMENT_TEXT_DETECTION（日文優先），回傳一行一行的文字。
// * Vision 金鑰在 Supabase 的 Edge Function secret GOOGLE_VISION_API_KEY，不在 repo 裡，也不會回傳給網頁。
// * 照片不存檔，轉完就丟。
// * 轉完再把有日文的行翻成繁體中文（Google Cloud Translation v2，jfw.tr_claim 控字數，015），回傳 zh 陣列，
//   跟 lines 一一對應；沒日文的行是空字串。翻譯沒開好或超過額度就只回 lines 和 tr_error，轉文字照常成功。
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
    const tr = await translate(group_id, lines);
    return json({ ok: true, lines, ...tr });
  } catch (e) {
    console.log("error", String(e));
    return json({ error: "server" }, 500);
  }
});

// 把有日文（假名或漢字）的行翻成繁體中文。價格、稅之類先拿掉，省字數也比較好翻。
const JA = /[\u3040-\u30ff\u3400-\u9fff\uff66-\uff9f]/;
const clean = (t: string) => t.replace(/[（(]\s*税[^）)]*[）)]/g, "").replace(/\s*[¥￥]?\s*\d[\d,，]*\s*(円|えん|yen)?\s*[~〜～]?\s*$/i, "").trim();
async function translate(groupId: string, lines: string[]): Promise<{ zh?: string[]; tr_error?: string }> {
  const src = lines.map((t) => (JA.test(t) ? clean(t) : ""));
  const uniq = [...new Set(src.filter((t) => t))];
  if (!uniq.length) return { zh: lines.map(() => "") };
  const key = Deno.env.get("GOOGLE_TRANSLATE_API_KEY") || Deno.env.get("GOOGLE_VISION_API_KEY");
  if (!key) return { tr_error: "no_key" };
  const chars = uniq.reduce((n, t) => n + t.length, 0);
  let claim: string;
  try {
    const r = await sql`select jfw.tr_claim(${groupId}::uuid, ${chars}) as id`;
    claim = r[0].id;
  } catch (e) {
    const m = String((e as { message?: string }).message || "");
    return { tr_error: ["tr_group_limit", "tr_month_limit", "group_not_allowed"].includes(m) ? m : "server" };
  }
  try {
    const map = new Map<string, string>();
    for (let i = 0; i < uniq.length; i += 100) {
      const part = uniq.slice(i, i + 100);
      const r = await fetch("https://translation.googleapis.com/language/translate/v2?key=" + encodeURIComponent(key), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q: part, source: "ja", target: "zh-TW", format: "text" }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        const why = JSON.stringify(d?.error || {});
        console.log("translate error", r.status, d?.error?.status || "", d?.error?.details?.[0]?.reason || "");
        throw new Error(r.status === 403 || /SERVICE_DISABLED|has not been used|is disabled|API_KEY_SERVICE_BLOCKED|blocked/i.test(why) ? "tr_not_enabled" : "tr_failed");
      }
      const out = d?.data?.translations || [];
      part.forEach((t, k) => map.set(t, String(out[k]?.translatedText || "")));
    }
    return { zh: src.map((t) => (t ? map.get(t) || "" : "")) };
  } catch (e) {
    await sql`select jfw.tr_unclaim(${claim}::uuid)`.catch(() => {});
    return { tr_error: (e as Error).message === "tr_not_enabled" ? "tr_not_enabled" : "tr_failed" };
  }
}
