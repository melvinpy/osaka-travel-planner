// jfw-gmap：把 Google 地圖的分享連結變成座標和名稱（地圖裡「貼 Google 地圖連結」用）。
// * POST {url}：只接受 Google 地圖的網址（maps.app.goo.gl、goo.gl/maps、google.*/maps、maps.google.*）。
// * 短網址一層一層跟轉址（最多 6 次，只跟 Google 的網域），從最後的網址找座標；網址裡沒有，再看頁面裡的座標（不用頁面的地圖中心，那是 Google 依伺服器位置猜的）。
// * iPhone 分享的短網址只帶「店名、地址」(q) 和店家編號 (ftid)，沒有座標：這時用 q 問 Google 地圖搜尋（tbm=map），取同一個 ftid 的座標和日文店名。
// * 不用登入、不碰資料庫、不存任何東西；回傳 {lat, lng, name, exact}，exact=true 表示是那個店家的位置，false 是地圖中心。
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, apikey, authorization", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

function okHost(h: string) {
  h = h.toLowerCase();
  if (h === "maps.app.goo.gl" || h === "goo.gl" || h === "g.co") return true;
  return /^(www\.|maps\.)?google\.(com|co\.jp|com\.tw|com\.hk|co\.kr|[a-z]{2,3})$/.test(h);
}
const num = (s: string) => { const n = Number(s); return Number.isFinite(n) ? n : NaN; };
const okLL = (a: number, b: number) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a) <= 90 && Math.abs(b) <= 180 && !(a === 0 && b === 0);
const clean = (s: string) => s.replace(/\+/g, " ").trim().slice(0, 80);
function dec(s: string) { try { return decodeURIComponent(s); } catch { return s; } }

type Hit = { lat?: number; lng?: number; name?: string; exact?: boolean };
function fromUrl(u: URL): Hit {
  const out: Hit = {};
  const href = dec(u.href);
  const m = u.pathname.match(/\/place\/([^/]+)/);
  if (m) out.name = clean(dec(m[1]));
  const p = href.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (p && okLL(num(p[1]), num(p[2]))) return { ...out, lat: num(p[1]), lng: num(p[2]), exact: true };
  for (const k of ["q", "query", "ll", "center", "destination", "daddr", "sll"]) {
    const v = u.searchParams.get(k);
    if (!v) continue;
    const c = v.match(/^\s*(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)\s*$/);
    if (c && okLL(num(c[1]), num(c[2]))) return { ...out, lat: num(c[1]), lng: num(c[2]), exact: true };
    if ((k === "q" || k === "query") && !out.name) out.name = clean(v.split(",")[0]);
  }
  const a = href.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (a && okLL(num(a[1]), num(a[2]))) return { ...out, lat: num(a[1]), lng: num(a[2]), exact: !!out.name };
  return out;
}
function fromHtml(h: string): Hit {
  const out: Hit = {};
  const t = h.match(/<meta[^>]+(?:property|itemprop)="(?:og:title|name)"[^>]+content="([^"]+)"/) || h.match(/<meta[^>]+content="([^"]+)"[^>]+(?:property|itemprop)="(?:og:title|name)"/);
  if (t) out.name = clean(t[1].replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').split(" · ")[0]);
  const p = h.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (p && okLL(num(p[1]), num(p[2]))) return { ...out, lat: num(p[1]), lng: num(p[2]), exact: true };
  return out;
}

const DESK = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
// 用店名＋地址問 Google 地圖搜尋；回應裡每個地點長這樣：[null,null,緯度,經度],"0x…:0x…","店名"
async function search(q: string, ftid: string | null): Promise<Hit> {
  const r = await fetch("https://www.google.com/search?tbm=map&authuser=0&hl=ja&gl=jp&q=" + encodeURIComponent(q), { signal: AbortSignal.timeout(8000), headers: { "User-Agent": DESK, "Accept-Language": "ja" } });
  if (!r.ok) { await r.body?.cancel(); return {}; }
  const t = (await r.text()).slice(0, 3_000_000);
  const re = /\[null,null,(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)\],"(0x[0-9a-f]+:0x[0-9a-f]+)","((?:[^"\\]|\\.){1,120})"/g;
  let m: RegExpExecArray | null, first: Hit | null = null;
  while ((m = re.exec(t))) {
    const lat = num(m[1]), lng = num(m[2]);
    if (!okLL(lat, lng)) continue;
    let nm = m[4]; try { nm = JSON.parse('"' + nm + '"'); } catch { /* keep */ }
    const h: Hit = { lat, lng, name: clean(nm), exact: true };
    if (ftid && m[3] === ftid) return h;
    if (!first) first = h;
  }
  if (first) return ftid ? { ...first, exact: false } : first;
  const a = t.match(/\[null,null,(-?\d{1,2}\.\d{4,}),(-?\d{1,3}\.\d{4,})\]/);
  if (a && okLL(num(a[1]), num(a[2]))) return { lat: num(a[1]), lng: num(a[2]), exact: false };
  return {};
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  try {
    const { url } = await req.json().catch(() => ({}));
    if (typeof url !== "string" || url.length > 2000) return json({ error: "bad_url" }, 400);
    let u: URL;
    try { u = new URL(url.trim()); } catch { return json({ error: "bad_url" }, 400); }
    if (u.protocol !== "https:" && u.protocol !== "http:") return json({ error: "bad_url" }, 400);
    if (!okHost(u.hostname)) return json({ error: "not_google" }, 400);
    u.protocol = "https:";
    let hit: Hit = fromUrl(u);
    let name = hit.name;
    for (let i = 0; i < 6 && hit.lat === undefined; i++) {
      const ctl = AbortSignal.timeout(8000);
      const r = await fetch(u.href, { redirect: "manual", signal: ctl, headers: { "User-Agent": UA, "Accept-Language": "ja,zh-TW;q=0.8,en;q=0.6" } });
      const loc = r.headers.get("location");
      if (r.status >= 300 && r.status < 400 && loc) {
        await r.body?.cancel();
        let n: URL;
        try { n = new URL(loc, u); } catch { break; }
        if (n.hostname === "consent.google.com" && n.searchParams.get("continue")) {
          try { n = new URL(n.searchParams.get("continue")!); } catch { break; }
        }
        if (!okHost(n.hostname)) return json({ error: "not_google" }, 400);
        u = n;
        hit = fromUrl(u);
        name = hit.name || name;
        continue;
      }
      if (r.ok && /\/maps|maps\.google/.test(u.href)) {
        const html = (await r.text()).slice(0, 2_000_000);
        const h = fromHtml(html);
        name = name || h.name;
        if (h.lat !== undefined) hit = h;
      } else {
        await r.body?.cancel();
      }
      break;
    }
    if (hit.lat === undefined) {
      const q = u.searchParams.get("q") || u.searchParams.get("query");
      if (q && q.trim()) {
        const ftid = u.searchParams.get("ftid");
        const s2 = await search(q.trim(), ftid && /^0x[0-9a-f]+:0x[0-9a-f]+$/.test(ftid) ? ftid : null);
        console.log("gmap search", s2.lat !== undefined, !!ftid);
        if (s2.lat !== undefined) { hit = s2; name = s2.name || name; }
      }
    }
    if (hit.lat === undefined || hit.lng === undefined) return json({ error: "no_location", name: name || null });
    return json({ lat: hit.lat, lng: hit.lng, name: name || null, exact: !!hit.exact });
  } catch (e) {
    console.log("gmap error", String((e as Error)?.message || e).slice(0, 200));
    return json({ error: "server" }, 500);
  }
});
