// 最小的 Web Push（RFC 8291 aes128gcm 加密 + RFC 8292 VAPID），只用 WebCrypto，Deno 和 Node 都能跑。
const te = new TextEncoder();
export const b64u = (b: Uint8Array) => {
  let s = ""; for (const x of b) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
export const unb64u = (s: string) => {
  s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "=";
  const r = atob(s), o = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) o[i] = r.charCodeAt(i); return o;
};
const cat = (...a: Uint8Array[]) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let p = 0; for (const x of a) { o.set(x, p); p += x.length } return o; };
async function hmac(key: Uint8Array, data: Uint8Array) {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, data));
}

export type Vapid = { jwk: JsonWebKey; publicKey: string; subject: string };
export async function newVapidJwk(): Promise<JsonWebKey> {
  const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]) as CryptoKeyPair;
  return await crypto.subtle.exportKey("jwk", kp.privateKey);
}
export const vapidPublic = (jwk: JsonWebKey) => b64u(cat(new Uint8Array([4]), unb64u(jwk.x!), unb64u(jwk.y!)));

async function vapidJwt(aud: string, v: Vapid) {
  const key = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: v.jwk.x, y: v.jwk.y, d: v.jwk.d }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const h = b64u(te.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const p = b64u(te.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: v.subject })));
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, te.encode(h + "." + p)));
  return h + "." + p + "." + b64u(sig);
}

export async function encrypt(payload: Uint8Array, p256dh: string, auth: string, salt?: Uint8Array, eph?: CryptoKeyPair) {
  const ua = unb64u(p256dh), sec = unb64u(auth);
  if (ua.length !== 65 || sec.length !== 16) throw new Error("bad_keys");
  const kp = eph || await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]) as CryptoKeyPair;
  const as = new Uint8Array(await crypto.subtle.exportKey("raw", kp.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", ua, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, kp.privateKey, 256));
  const prkKey = await hmac(sec, ecdh);
  const ikm = await hmac(prkKey, cat(te.encode("WebPush: info\0"), ua, as, new Uint8Array([1])));
  salt = salt || crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, cat(te.encode("Content-Encoding: aes128gcm\0"), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, cat(te.encode("Content-Encoding: nonce\0"), new Uint8Array([1])))).slice(0, 12);
  const k = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, k, cat(payload, new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]); // 4096
  return cat(salt, rs, new Uint8Array([65]), as, ct);
}

export async function send(sub: { endpoint: string; p256dh: string; auth: string }, data: unknown, v: Vapid, ttl = 86400) {
  const u = new URL(sub.endpoint);
  const body = await encrypt(te.encode(JSON.stringify(data)), sub.p256dh, sub.auth);
  const jwt = await vapidJwt(u.origin, v);
  return await fetch(sub.endpoint, {
    method: "POST",
    headers: {
      "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: String(ttl), Urgency: "high",
      Authorization: "vapid t=" + jwt + ", k=" + v.publicKey,
    },
    body,
  });
}
export const _test = { vapidJwt };
