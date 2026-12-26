// jfw-push：有新聊天訊息時送 Web Push 給收件人。
// * POST {message_id}：由資料庫（public.jfw_chat_send 用 pg_net）呼叫。每則訊息只能領一次、2 分鐘內有效，
//   所以就算有人亂打這個網址，也只會把已經存在的訊息推給本來就該收到的人一次。
// * GET ?vapid=1：回傳推播公鑰（第一次呼叫時產生金鑰對，私鑰存在 Supabase Vault，不在 repo 裡）。
import postgres from "npm:postgres@3.4.5";
import { newVapidJwk, send, vapidPublic, type Vapid } from "./webpush.ts";

const SITE = "https://melvinpy.github.io/osaka-travel-planner/";
const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 1, prepare: false });
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, apikey, authorization" };
const json = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

let vapid: Vapid | null = null;
async function getVapid(): Promise<Vapid> {
  if (vapid) return vapid;
  let r = await sql`select decrypted_secret as s from vault.decrypted_secrets where name = 'jfw_vapid_jwk'`;
  if (!r.length) {
    const jwk = await newVapidJwk();
    try { await sql`select vault.create_secret(${JSON.stringify(jwk)}, 'jfw_vapid_jwk', 'JAPAN FREE Walking web push VAPID key (private)')`; }
    catch (_) { /* 同時有人建好了 */ }
    r = await sql`select decrypted_secret as s from vault.decrypted_secrets where name = 'jfw_vapid_jwk'`;
  }
  const jwk = JSON.parse(r[0].s);
  vapid = { jwk, publicKey: vapidPublic(jwk), subject: SITE };
  return vapid;
}

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  try {
    const u = new URL(req.url);
    if (req.method === "GET" && u.searchParams.has("vapid")) return json({ publicKey: (await getVapid()).publicKey });
    if (req.method !== "POST") return json({ error: "method" }, 405);
    const { message_id } = await req.json().catch(() => ({}));
    if (typeof message_id !== "string" || !/^[0-9a-f-]{36}$/.test(message_id)) return json({ error: "bad_request" }, 400);
    const [{ c }] = await sql`select jfw.push_claim(${message_id}::uuid) as c`;
    if (!c) return json({ ok: true, sent: 0 });
    const v = await getVapid();
    const dm = !!c.to;
    const thread = dm ? c.from : c.group_id;
    const base = {
      title: dm ? c.nickname + "（私訊）" : c.group_name,
      body: clip(dm ? c.body : c.nickname + "：" + c.body, 140),
      tag: "jfw-" + c.group_id + "-" + thread,
      url: SITE + "?chat=" + c.group_id + (dm ? "&peer=" + c.from : ""),
      group: c.group_id, peer: dm ? c.from : null,
    };
    let sent = 0, gone = 0;
    await Promise.all((c.subs || []).map(async (s: { id: string; endpoint: string; p256dh: string; auth: string; badge: number }) => {
      try {
        const r = await send(s, { ...base, badge: s.badge || 0 }, v);
        await r.body?.cancel();
        if (r.status === 404 || r.status === 410) { gone++; await sql`delete from jfw.push_subs where id = ${s.id}::uuid`; }
        else if (r.ok) sent++;
        else console.log("push failed", r.status, new URL(s.endpoint).host);
      } catch (e) { console.log("push error", String(e)); }
    }));
    return json({ ok: true, sent, gone });
  } catch (e) {
    console.log("error", String(e));
    return json({ error: "server" }, 500);
  }
});
