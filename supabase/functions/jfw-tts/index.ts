// jfw-tts：點餐畫面「🔊 唸出來」用的 Google 日文語音。
// * POST {group_id, token, text}：text 是要唸的日文（最多 500 字）。
// * 先用資料庫直連呼叫 jfw.tts_claim 驗成員憑證、群組要能用（用開群組碼建的，010）、扣次數（每人每分 10 次、每群組 24 小時 100 次、全站每月 90 萬字），
//   通過才呼叫 Google Cloud Text-to-Speech（ja-JP Neural2），回傳 MP3 的 base64。
// * 金鑰：Edge Function secret GOOGLE_TTS_API_KEY，沒有就用 GOOGLE_VISION_API_KEY。不在 repo 裡，也不會回傳給網頁。
import postgres from "npm:postgres@3.4.5";

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 1, prepare: false });
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, apikey, authorization", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const KNOWN = new Set(["not_member", "group_deleted", "group_not_allowed", "too_fast", "bad_text", "tts_group_limit", "tts_month_limit"]);
const VOICES = new Set(["ja-JP-Neural2-B", "ja-JP-Neural2-C", "ja-JP-Neural2-D"]);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  try {
    const { group_id, token, text, voice } = await req.json().catch(() => ({}));
    if (typeof group_id !== "string" || !/^[0-9a-f-]{36}$/.test(group_id)) return json({ error: "bad_request" }, 400);
    if (typeof token !== "string" || token.length < 10 || token.length > 200) return json({ error: "not_member" }, 403);
    if (typeof text !== "string" || !text.trim() || [...text].length > 500) return json({ error: "bad_text" }, 400);
    const v = typeof voice === "string" && VOICES.has(voice) ? voice : "ja-JP-Neural2-B";
    try {
      await sql`select jfw.tts_claim(${group_id}::uuid, ${token}, ${[...text].length})`;
    } catch (e) {
      const m = String((e as { message?: string }).message || "");
      return json({ error: KNOWN.has(m) ? m : "server" }, KNOWN.has(m) ? 403 : 500);
    }
    const key = Deno.env.get("GOOGLE_TTS_API_KEY") || Deno.env.get("GOOGLE_VISION_API_KEY");
    if (!key) return json({ error: "no_key" }, 500);
    const r = await fetch("https://texttospeech.googleapis.com/v1/text:synthesize?key=" + encodeURIComponent(key), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ input: { text }, voice: { languageCode: "ja-JP", name: v }, audioConfig: { audioEncoding: "MP3", speakingRate: 0.95 } }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d?.audioContent) {
      const reason = d?.error?.status || "";
      const why = (d?.error?.details || []).map((x: { reason?: string }) => x?.reason).filter(Boolean).join(",");
      console.log("tts error", r.status, reason, why, String(d?.error?.message || "").slice(0, 300));
      // PERMISSION_DENIED / API 沒開：告訴網頁還沒設定好，網頁會改用手機內建語音
      return json({ error: r.status === 403 ? "tts_not_enabled" : "tts_failed", why }, 502);
    }
    return json({ ok: true, audio: d.audioContent });
  } catch (e) {
    console.log("error", String(e));
    return json({ error: "server" }, 500);
  }
});
