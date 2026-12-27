// 點餐翻譯（12/27 改兩段式）：
// 1. translate()：jfw-ocr 轉完文字馬上呼叫。對照表 → 菜名快取 → 其餘用 Google 翻譯當「暫譯」，
//    回傳 ask＝還要問 Gemini 的行號（第一次出現的那行）。
// 2. refine()：網頁拿 ask 一批一批（每批最多 10 道）回來問，Gemini 的答案換掉暫譯，並存進菜名快取。
//    Google 翻譯的結果不存快取。
import { lookup, twFix, kata } from "./glossary.ts";
import { askPart, dishText } from "./gemini.ts";
// deno-lint-ignore no-explicit-any
type Sql = any;
// 把有日文（假名或漢字）的行翻成繁體中文。價格、稅之類先拿掉，省字數也比較好翻。
const JA = /[\u3040-\u30ff\u3400-\u9fff\uff66-\uff9f]/;
// 菜名前的編號（①②③、1.、No.3）和價格先拿掉
const clean = (t: string) => t.replace(/^\s*([\u2460-\u2473\u2776-\u277f\u24ea]|No\.?\s*\d+|\d{1,2}[.．、)）])\s*/i, "").replace(/[（(]\s*税[^）)]*[）)]/g, "").replace(/\s*[¥￥]?\s*\d[\d,，]*\s*(円|えん|yen)?\s*[~〜～]?\s*$/i, "").trim();
const ckey = (t: string) => kata(t.replace(/[\s・･]/g, "")).slice(0, 80);
export async function translate(sql: Sql, groupId: string, lines: string[]): Promise<{ zh?: string[]; ask: number[]; tr_error?: string; via?: Record<string, number> }> {
  const src = lines.map((t) => (JA.test(t) ? clean(t) : ""));
  const known = new Map<string, string>();
  const via = { table: 0, cache: 0, gemini: 0, google: 0 };
  for (const t of src) if (t && !known.has(t)) { const g = lookup(t); if (g) { known.set(t, g); via.table++; } }
  const all = [...new Set(src.filter((t) => t))];
  let rest = all.filter((t) => !known.has(t));
  const out = (map: Map<string, string>) => src.map((t) => (t ? known.get(t) || map.get(t) || "" : ""));
  // 1. 菜名快取
  if (rest.length) {
    try {
      const rows = await sql`select * from jfw.dish_get(array(select jsonb_array_elements_text(${sql.json(rest.map(ckey))}::jsonb)))`;
      const byKey = new Map(rows.map((r) => [r.ja as string, r]));
      for (const t of rest) { const r = byKey.get(ckey(t)); if (r) { known.set(t, dishText({ zh: r.zh, food: r.food, sure: r.sure })); via.cache++; } }
    } catch (e) { console.log("dish_get error", String(e)); }
    rest = rest.filter((t) => !known.has(t));
  }
  // 2. 其餘要問 Gemini：記下每個菜名第一次出現的行號（最多 100 道，菜單前 150 行內）
  const askOf = (left: string[]) => {
    if (!Deno.env.get("GEMINI_API_KEY")) return [];
    const want = new Set(left);
    const ask: number[] = [];
    src.forEach((t, i) => { if (t && i < 150 && want.has(t)) { ask.push(i); want.delete(t); } });
    return ask.slice(0, 100);
  };
  const ask = askOf(rest);
  if (!rest.length) return { zh: out(new Map()), ask, via };
  // 3. 其餘先用 Google 翻譯當暫譯（整段一起翻，行數對不上才逐行）
  const key = Deno.env.get("GOOGLE_TRANSLATE_API_KEY") || Deno.env.get("GOOGLE_VISION_API_KEY");
  if (!key) return { zh: out(new Map()), ask, tr_error: "no_key", via };
  const uniq = rest;
  // 整段翻對不上時會再一行一行翻一次，所以先算兩倍
  const chars = Math.min(20000, 2 * uniq.reduce((n, t) => n + t.length + 1, 0));
  let claim: string;
  try {
    const r = await sql`select jfw.tr_claim(${groupId}::uuid, ${chars}) as id`;
    claim = r[0].id;
  } catch (e) {
    const m = String((e as { message?: string }).message || "");
    return { zh: out(new Map()), ask, tr_error: ["tr_group_limit", "tr_month_limit", "group_not_allowed"].includes(m) ? m : "server", via };
  }
  const call = async (q: string[]) => {
    const r = await fetch("https://translation.googleapis.com/language/translate/v2?key=" + encodeURIComponent(key), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ q, source: "ja", target: "zh-TW", format: "text" }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      const why = JSON.stringify(d?.error || {});
      console.log("translate error", r.status, d?.error?.status || "", d?.error?.details?.[0]?.reason || "");
      throw new Error(r.status === 403 || /SERVICE_DISABLED|has not been used|is disabled|API_KEY_SERVICE_BLOCKED|blocked/i.test(why) ? "tr_not_enabled" : "tr_failed");
    }
    return (d?.data?.translations || []).map((x: { translatedText?: string }) => String(x?.translatedText || ""));
  };
  try {
    const map = new Map<string, string>();
    for (let i = 0; i < uniq.length; i += 100) {
      const part = uniq.slice(i, i + 100);
      let got: string[] = [];
      if (part.length > 1) {
        const [joined] = await call([part.join("\n")]);
        got = (joined || "").split(/\r?\n/).map((x: string) => x.trim()).filter((x: string) => x);
      }
      if (got.length !== part.length) got = await call(part);
      part.forEach((t, k) => map.set(t, twFix(got[k] || "")));
    }
    via.google = uniq.length;
    return { zh: out(map), ask, via };
  } catch (e) {
    await sql`select jfw.tr_unclaim(${claim}::uuid)`.catch(() => {});
    return { zh: out(new Map()), ask, tr_error: (e as Error).message === "tr_not_enabled" ? "tr_not_enabled" : "tr_failed", via };
  }
}

// 第二段：問 Gemini 一批。lines 是整張菜單轉出來的行（當上下文），ask 是這批要翻的行號（最多 10 個）。
// 回傳 行號 → 給畫面看的中文；答案存進菜名快取，下次任何群組拍到直接用。
export async function refine(sql: Sql, lines: string[], ask: number[]): Promise<Record<number, string>> {
  const key = Deno.env.get("GEMINI_API_KEY");
  if (!key) throw new Error("gm_no_key");
  const menu = lines.slice(0, 150).map((t) => (JA.test(t) ? clean(t) : t));
  const want = ask.filter((i) => Number.isInteger(i) && i >= 0 && i < menu.length && JA.test(menu[i]));
  if (!want.length) return {};
  const got = await askPart(key, menu, want);
  const res: Record<number, string> = {};
  const put: { ja: string; zh: string; food: string; sure: boolean }[] = [];
  const seen = new Set<string>();
  for (const [i, d] of got) {
    res[i] = dishText(d);
    const k = ckey(menu[i]);
    if (k && !seen.has(k)) { seen.add(k); put.push({ ja: k, zh: d.zh.slice(0, 60), food: d.food.slice(0, 80), sure: d.sure }); }
  }
  if (put.length) await sql`select jfw.dish_put(${sql.json(put)}::jsonb)`.catch((e: unknown) => console.log("dish_put error", String(e)));
  return res;
}
