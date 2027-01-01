// 大老二 3D 牌桌（醜萌版）：亂亂的房間、有桌腳的木桌、從自己座位看過去。
// 角色全是原創的醜萌怪：怪眼、大嘴、牙齒、花紋，隨機配。
// three.js（MIT）放在 vendor/，不用網路；第一次打開遊戲才載入。
// 角色版權：招財貓機長、10 隻醜萌怪（大老二和十三支，2026-12-30 起用 Melvin 親手設計的版本，見 makeMel）和牌桌房間的設計 © 2026 melvinpy，保留所有權利。不在 LICENSE 的非商業授權範圍內，未經作者書面同意，任何人不得使用、複製、修改或改作。詳見 NOTICE.md。
import * as T from './vendor/three.module.min.js';

export const SPECIES = ['獨眼怪', '大嘴怪', '三眼怪', '圓眼怪', '吐舌怪', '刺毛怪', '觸角怪', '香菇怪', '眼柱怪', '長牙怪'];
const BODY = [0xffb627, 0x7ed957, 0x2ec4b6, 0x9b5de5, 0xff6f91, 0x4ea8ff, 0xff8c42, 0xf15bb5, 0x00bbf9, 0xe9d85a]; // 亮一點、彩度高，花紋才對比得出來
const PAT = ['#3b2a20', '#f6efe0', '#2c4a7a', '#7a2f5c', '#e8d24a', '#2f6b3a'];

function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hex = c => '#' + new T.Color(c).getHexString();

function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
function fuzz(c, map) { return new T.MeshPhysicalMaterial({ color: map ? 0xffffff : c, map: map || null, roughness: .95, sheen: 1, sheenRoughness: .6, sheenColor: new T.Color(c).lerp(new T.Color(0xffffff), .5) }); }
function matte(c, r = .7, extra) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r }, extra || {})); }

const G = {
  sph: new T.SphereGeometry(1, 32, 24), sphL: new T.SphereGeometry(1, 16, 12),
  hemi: new T.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
  cap: new T.CapsuleGeometry(1, 1, 8, 16), cone: new T.ConeGeometry(1, 1, 16, 1),
  cyl: new T.CylinderGeometry(1, 1, 1, 32), box: new T.BoxGeometry(1, 1, 1),
};
// 兩點之間一根圓棍（手臂、腿用），兩頭圓的
function limb(g, a, b, r, m) { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), L = d.length();
  const o = mesh(G.cyl, m); o.scale.set(r, L, r); o.position.copy(A).add(B).multiplyScalar(.5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); g.add(o);
  g.add(mesh(G.sphL, m, a, r)); g.add(mesh(G.sphL, m, b, r)); return o; }
function mesh(g, m, p, s, r) { const o = new T.Mesh(g, m); if (p) o.position.set(...p); if (s != null) typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(...s); if (r) o.rotation.set(...r); o.castShadow = true; o.receiveShadow = true; return o; }

// 身上的花紋：對比清楚的圖案（黑色斑馬紋、白色大圓點、上下兩色），不做細碎斑點，免得看起來像皮膚病
const DOT = ['#fff6e6', '#1d1b22', '#ffe14d', '#ff4f6d', '#3a86ff'];
function patternTex(R, base) {
  const kind = [0, 0, 0, 1, 1, 1, 2, 2][Math.floor(R() * 8)];
  let c2 = DOT[Math.floor(R() * DOT.length)]; if (Math.abs(new T.Color(c2).getHSL({}).l - new T.Color(base).getHSL({}).l) < .25) c2 = '#1d1b22';
  return canvasTex(256, 128, (x, w, h) => {
    x.fillStyle = hex(base); x.fillRect(0, 0, w, h);
    if (kind == 0) { // 斑馬紋：黑色粗直條，彎彎的，大概 7 條
      x.fillStyle = '#1d1b22'; const n = 7;
      for (let j = 0; j < n; j++) { const x0 = (j + .5) * w / n + (R() - .5) * 6, amp = 4 + R() * 5, fq = .05 + R() * .03, ph = R() * 7, th = 6 + R() * 3;
        const t0 = h * .22, t1 = h * .9; for (let t = t0; t < t1; t += 2) { x.beginPath(); x.arc(x0 + Math.sin(t * fq + ph) * amp, t, th * (.35 + .65 * Math.sin(Math.PI * (t - t0) / (t1 - t0))), 0, 7); x.fill(); } } } // 頭頂不畫，免得條紋擠成西瓜
    if (kind == 1) { // 大圓點：排得整齊、顏色跟身體對比
      x.fillStyle = c2; const cols = 6;
      for (let r = 0; r < 3; r++) for (let c = 0; c < cols; c++) { x.beginPath(); x.arc((c + (r % 2) * .5 + .25) * w / cols, 42 + r * 30, 10 + R() * 3, 0, 7); x.fill(); } }
    if (kind == 2) { // 上下兩色：頭頂一塊不同顏色，邊緣是乾淨的波浪
      x.fillStyle = c2; x.fillRect(0, 0, w, h * .3);
      for (let i = 0; i <= w; i += 4) { x.beginPath(); x.arc(i, h * .3 + Math.sin(i / w * Math.PI * 8) * 5, 5, 0, 7); x.fill(); } }
  });
}

// ---------- 第三版（12/30）：身形多樣（方塊、扁包子、梯形、倒梯形、西洋梨、飯糰、柱子、蛋、墓碑、花生），花紋多樣（乳牛斑、豹紋、渲染、大小圓點、漸層＋肚皮、虎紋橫條、拼布、斜切兩色、三花、星空點點）----------
// 身形：從球體變形（越方的 sq 越小；top/bot 是上下寬度比例）
function blobGeo(S) {
  const g = new T.SphereGeometry(1, 56, 40), p = g.attributes.position, v = new T.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i);
    const sq = v.y > 0 ? (S.sqTop != null ? S.sqTop : S.sq) : S.sq, f = a => Math.sign(a) * Math.pow(Math.abs(a), sq);
    let x = f(v.x), y = f(v.y), z = f(v.z); const t = (y + 1) / 2;
    let s = S.bot + (S.top - S.bot) * t;
    if (S.pear) s *= 1 + S.pear * Math.exp(-((t - .28) ** 2) / .03);
    if (S.lobe) s *= 1 - S.lobe * Math.exp(-((t - .56) ** 2) / .008);
    if (S.roll) s *= 1 + S.roll * Math.exp(-((t - (S.rollT || .36)) ** 2) / (S.rollT ? .01 : .006));
    let X = x * s * S.w, Y = y * S.h, Z = z * s * S.d;
    if (S.bulge && X > 0) { X *= 1 + S.bulge; Z *= 1 + S.bulge * .5 * X / S.w; }
    if (S.slope) Y += S.slope * (X / S.w) * t * S.h;
    if (S.dip && Y > 0) Y -= S.dip * S.h * Math.exp(-((X / S.w - S.dipX) ** 2) / (S.dipW || .03)) * t ** 3;
    if (S.rot) { const c = Math.cos(S.rot), sn = Math.sin(S.rot), X2 = X * c - Y * sn; Y = X * sn + Y * c; X = X2; }
    if (S.flat) Y = Math.max(Y, -S.h * S.flat);
    if (S.rsmall && X > 0) { const k = 1 - S.rsmall * X / S.w; Y *= k; Z *= k; }
    if (S.lean) X += S.lean * Y;
    p.setXYZ(i, X, Y, Z); }
  // 重新算花紋貼圖座標：繞身體一圈的角度、和高度（不然方形身體的花紋會被拉長）
  const uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), u0 = uv.getX(i);
    let u = Math.atan2(Z, -X) / (Math.PI * 2); if (u < 0) u += 1; if (u0 > .99 && u < .5) u += 1; if (u0 < .01 && u > .5) u -= 1;
    uv.setXY(i, u, (Y / S.h + 1) / 2); }
  g.computeVertexNormals(); return g; }
// 花紋（畫在 256×128 的布上；橫向 x=64 是正面）
function px(x, cx, cy, r, c) { x.fillStyle = c; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); }
function blot(x, R, cx, cy, r, c, n = 7) { for (let i = 0; i < n; i++) { const a = R() * 7, d = r * (.2 + R() * .55); px(x, cx + Math.cos(a) * d, cy + Math.sin(a) * d * .8, r * (.45 + R() * .35), c); } }
function wrap(x, w, f) { f(0); f(-w); f(w); }
const PAT3 = {
  cow(x, w, h, R, P) { x.fillStyle = P.base; x.fillRect(0, 0, w, h); for (const [a, b, r] of [[.2, .2, 12], [.3, .5, 9], [.21, .62, 7], [.16, .14, 16], [.4, .4, 13], [.1, .58, 12], [.0, .3, 20], [.52, .55, 22], [.66, .16, 20], [.8, .6, 24], [.95, .26, 16], [.3, .85, 14]]) wrap(x, w, o => blot(x, R, a * w + o, b * h, r, P.c1, 10)); },
  leopard(x, w, h, R, P) { x.fillStyle = P.base; x.fillRect(0, 0, w, h);
    for (let j = 0; j < 6; j++) for (let i = 0; i < 11; i++) { const cx = (i + (j % 2) * .5) * w / 11 + (R() - .5) * 5, cy = 8 + j * 21 + (R() - .5) * 5, r = 5.5 + R() * 2;
      wrap(x, w, o => { px(x, cx + o, cy, r * 1.05, P.c2); for (let k = 0; k < 5; k++) { if (R() < .2) continue; const a = k / 5 * 6.28 + R() * .5; px(x, cx + o + Math.cos(a) * r, cy + Math.sin(a) * r * .85, 2.6 + R() * 1.4, P.c1); } }); } },
  tiedye(x, w, h, R, P) { x.fillStyle = P.base; x.fillRect(0, 0, w, h); const C = P.cols;
    for (const [a, b] of [[.12, .35], [.45, .7], [.78, .3], [.3, .05], [.62, 1], [.95, .8]]) wrap(x, w, o => { for (let r = 44; r > 2; r -= 5) { const c = C[Math.floor(r / 5) % C.length]; for (let t = 0; t < 6.3; t += .22) px(x, a * w + o + Math.cos(t + r * .09) * r, b * h + Math.sin(t + r * .09) * r * .8, 3.2, c); } }); },
  dots(x, w, h, R, P) { x.fillStyle = P.base; x.fillRect(0, 0, w, h); const D = [];
    for (let k = 0; k < 400 && D.length < 26; k++) { const r = [5, 8, 12, 16][Math.floor(R() * 4)], cx = R() * w, cy = 8 + R() * (h - 12);
      if (D.some(d => Math.hypot(d[0] - cx, d[1] - cy) < d[2] + r + 5)) continue; D.push([cx, cy, r]); wrap(x, w, o => px(x, cx + o, cy, r, D.length % 2 ? P.c1 : P.c2)); } },
  ombre(x, w, h, R, P) { const a = new T.Color(P.base), b = new T.Color(P.c1); for (let j = 0; j < h; j++) { x.fillStyle = '#' + a.clone().lerp(b, Math.min(1, Math.max(0, (j / h - .2) / .7))).getHexString(); x.fillRect(0, j, w, 1); }
    for (let k = 0; k < 12; k++) px(x, 64 + (R() - .5) * 46, 84 + (R() - .5) * 30, 12, P.c2); // 正面一大塊肚皮
    px(x, 64, 86, 28, P.c2); for (const [a, b] of [[40, 50], [88, 50]]) px(x, a, b, 6, '#ff9fb0'); }, // 兩個腮紅
  tiger(x, w, h, R, P) { x.fillStyle = P.base; x.fillRect(0, 0, w, h); // 橫的虎紋：一段一段、兩頭尖，繞著身體
    for (let j = 0; j < 7; j++) { const y0 = 8 + j * 16; for (let s = 0; s < 3; s++) { const x0 = (s + (j % 2) * .5) * w / 3 + (R() - .5) * 8, L = 56 + R() * 18, th = 4.2 + R() * 1.2;
      for (let t = 0; t <= L; t += 1.5) { const k = Math.sin(Math.PI * t / L); wrap(x, w, o => px(x, x0 + t + o, y0 + Math.sin(t * .15 + j) * 3, th * k + .5, P.c1)); } } } },
  quilt(x, w, h, R, P) { const C = P.cols, n = 8, m = 4; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { x.fillStyle = C[(i * 3 + j * 2 + (i * j) % 3) % C.length]; x.fillRect(i * w / n, j * h / m, w / n + 1, h / m + 1); }
    x.strokeStyle = P.c1; x.lineWidth = 2; for (let i = 0; i <= n; i++) for (let y = 0; y < h; y += 6) { x.beginPath(); x.moveTo(i * w / n, y); x.lineTo(i * w / n, y + 3); x.stroke(); }
    for (let j = 1; j < m; j++) for (let X = 0; X < w; X += 6) { x.beginPath(); x.moveTo(X, j * h / m); x.lineTo(X + 3, j * h / m); x.stroke(); } },
  split(x, w, h, R, P) { x.fillStyle = P.base; x.fillRect(0, 0, w, h); x.fillStyle = P.c1; for (let j = 0; j < h; j++) { const b = 64 + (j - h / 2) * .9 + Math.sin(j / 9) * 3; x.fillRect(b, j, w / 2, 1); x.fillRect(b - w, j, w / 2, 1); }
    for (const [a, c] of [[.12, .3], [.38, .5], [.9, .4], [.6, .2], [.75, .8], [.05, .8]]) wrap(x, w, o => { const X = a * w + o, Y = c * h * .6; px(x, X, Y, 5, P.c2); for (const [dx, dy] of [[7, 0], [-7, 0], [0, 7], [0, -7]]) { px(x, X + dx, Y + dy, 3, P.c2); px(x, X + dx * .6, Y + dy * .6, 3.5, P.c2); } }); },
  calico(x, w, h, R, P) { x.fillStyle = P.base; x.fillRect(0, 0, w, h); for (const [a, b, r, c] of [[.33, .3, 17, 0], [.15, .12, 16, 1], [.1, .55, 13, 0], [.0, .3, 20, 1], [.5, .5, 21, 0], [.64, .16, 22, 1], [.82, .55, 24, 0], [.96, .2, 16, 1], [.35, .8, 14, 1]]) wrap(x, w, o => blot(x, R, a * w + o, b * h, r, c ? P.c2 : P.c1, 11)); },
  galaxy(x, w, h, R, P) { x.fillStyle = P.base; x.fillRect(0, 0, w, h); for (let k = 0; k < 90; k++) { const cx = R() * w, cy = R() * h * .9, r = R() < .25 ? 4.5 : 2.4; wrap(x, w, o => px(x, cx + o, cy, r, R() < .5 ? P.c1 : P.c2)); }
    px(x, 64, 80, 21, P.c3); for (let k = 0; k < 8; k++) px(x, 64 + (R() - .5) * 28, 80 + (R() - .5) * 26, 10, P.c3); },
};
// 十隻的設計（固定，不隨機）。物種（臉）跟上一版一樣：0 獨眼怪 1 大嘴怪 2 三眼怪 3 圓眼怪 4 吐舌怪 5 刺毛怪 6 觸角怪 7 香菇怪 8 眼柱怪 9 長牙怪
const V3 = [
  { shape: { w: .66, h: .7, d: .56, sq: .3, top: 1, bot: 1 }, pat: 'cow', P: { base: '#f4efe6', c1: '#1d1b22' }, limb: 0xf4efe6, dark: 0x3a3438 },
  { shape: { w: .86, h: .56, d: .64, sq: .7, top: .9, bot: 1 }, pat: 'leopard', P: { base: '#ffc83d', c1: '#2a1a10', c2: '#d98a1e' }, limb: 0xffc83d, dark: 0xc98a1e },
  { shape: { w: .74, h: .74, d: .6, sq: .42, top: .58, bot: 1.08 }, pat: 'tiedye', P: { base: '#9b5de5', cols: ['#9b5de5', '#ff6fb5', '#3ec6ff', '#ffe14d'] }, limb: 0x9b5de5, dark: 0x6a3cb0 },
  { shape: { w: .72, h: .72, d: .58, sq: .4, top: 1.12, bot: .7 }, pat: 'dots', P: { base: '#2ec4b6', c1: '#fff6e6', c2: '#1d3557' }, limb: 0x2ec4b6, dark: 0x1d8a80 },
  { shape: { w: .64, h: .78, d: .6, sq: .85, top: .66, bot: 1.06, pear: .14 }, pat: 'ombre', P: { base: '#ff6f91', c1: '#ff9f43', c2: '#fff3e8' }, limb: 0xff7f80, dark: 0xd94f6a },
  { shape: { w: .78, h: .74, d: .56, sq: .55, top: .34, bot: 1.1 }, pat: 'tiger', P: { base: '#ff8c42', c1: '#1d1b22' }, limb: 0xff8c42, dark: 0x1d1b22 },
  { shape: { w: .5, h: .95, d: .48, sq: .34, top: 1, bot: 1 }, pat: 'quilt', P: { c1: '#fff6e6', cols: ['#7ed957', '#ffd23a', '#4ea8ff', '#ff7a5a'] }, limb: 0x7ed957, dark: 0x4f9a35 },
  { shape: { w: .6, h: .8, d: .56, sq: 1, top: .86, bot: 1 }, pat: 'calico', P: { base: '#fff3df', c1: '#ff7a1a', c2: '#2a2226' }, limb: 0xfff3df, dark: 0xd9a066 },
  { shape: { w: .6, h: .78, d: .5, sq: .3, sqTop: .95, top: 1, bot: 1 }, pat: 'split', P: { base: '#4ea8ff', c1: '#1d3a8a', c2: '#ffe14d' }, limb: 0x4ea8ff, dark: 0x1d3a8a },
  { shape: { w: .64, h: .86, d: .56, sq: .9, top: .92, bot: 1, lobe: .3 }, pat: 'galaxy', P: { base: '#2b2d6e', c1: '#ffffff', c2: '#ffe14d', c3: '#8fa3ff' }, limb: 0x2b2d6e, dark: 0x1a1b45 },
];
// 一顆眼睛：白眼球＋亂看的黑眼珠＋下垂的眼皮
let EYE = { a: 0, d: .3, lx: -.7, lz: 0 }; // 同一隻怪的眼睛看同一個方向、眼皮一樣高
function eye(par, x, y, z, r, R, lidM, opts = {}) {
  const g = new T.Group(); g.position.set(x, y, z); par.add(g);
  g.add(mesh(G.sph, matte(0xfbf7ee, .25), [0, 0, 0], r));
  const a = EYE.a, d = r * EYE.d;
  g.add(mesh(G.sphL, matte(0x15100c, .15), [Math.cos(a) * d, Math.sin(a) * d * .7, r * .82], [r * .42, r * .42, r * .25]));
  g.add(mesh(G.sphL, new T.MeshBasicMaterial({ color: 0xffffff }), [Math.cos(a) * d + r * .12, Math.sin(a) * d * .7 + r * .14, r * .98], r * .1));
  if (!opts.noLid) g.add(mesh(G.hemi, lidM, [0, 0, 0], r * 1.08, [EYE.lx, 0, Math.sign(x || 1) * EYE.lz]));
  return g;
}
// 嘴巴：深色嘴洞＋方方的牙，有時候吐舌頭
function mouth(par, y, z, w, R, opts = {}) {
  const g = new T.Group(); g.position.set(0, y, z); g.rotation.z = (R() - .5) * .25; par.add(g);
  g.add(mesh(G.sph, matte(0x4a1a1a, .6), [0, 0, 0], [w, w * (opts.open || .38), .08]));
  const tw = matte(0xfffbea, .3), n = opts.teeth != null ? opts.teeth : 1 + Math.floor(R() * 4);
  for (let i = 0; i < n; i++) { const tx = (i - (n - 1) / 2) * w * .42 + (R() - .5) * .03; g.add(mesh(G.box, tw, [tx, w * .2, .07], [w * .3, w * (.28 + R() * .18), .06], [0, 0, (R() - .5) * .3])); }
  if (opts.under) g.add(mesh(G.box, tw, [w * .35, -w * .12, .08], [w * .24, w * .5, .06]));
  if (opts.tongue || R() < .25) g.add(mesh(G.sph, matte(0xe8707e, .5), [w * .15, -w * .32, .06], [w * .32, w * .22, .08]));
  return g;
}

// 牌背：紫底＋小點點＋一隻獨眼醜萌怪（不用紅色）
let BACK = null;
function backMat() { if (BACK) return BACK; const t = canvasTex(64, 96, (x, w, h) => {
  x.fillStyle = '#7a4fb0'; x.fillRect(0, 0, w, h); x.fillStyle = '#9b74d6';
  for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { x.beginPath(); x.arc(8 + i * 16 + (j % 2) * 8, 8 + j * 16, 3, 0, 7); x.fill(); }
  x.fillStyle = '#9be36a'; x.beginPath(); x.arc(32, 48, 19, 0, 7); x.fill();
  x.fillStyle = '#ffffff'; x.beginPath(); x.arc(32, 43, 9, 0, 7); x.fill(); x.fillStyle = '#1b1b1b'; x.beginPath(); x.arc(34, 45, 4, 0, 7); x.fill();
  x.fillStyle = '#3a1a10'; x.fillRect(22, 55, 20, 6); x.fillStyle = '#ffffff'; x.fillRect(25, 55, 4, 3); x.fillRect(35, 55, 4, 3); });
  BACK = matte(0xffffff, .6, { map: t }); return BACK; }
// 每一種怪固定用 Melvin 核准的那一隻（12/29 設計圖）：顏色、花紋、眼睛、配件都一樣，不再隨機
export const DESIGN = [1004, 3029, 3060, 1097, 3122, 54997, 13154, 224, 11222, 25211];

// ---------- Melvin 親手設計的 10 隻醜萌怪（12/30 定案，遊戲預設用這組）。© 2026 melvinpy，保留所有權利，未經作者同意不得使用，見 NOTICE.md ----------
const MPAT = {
  blots(x, w, h, R, P) { x.fillStyle = P.base; x.fillRect(0, 0, w, h); for (const [a, b, r] of P.at) wrap(x, w, o => blot(x, R, a * w + o, b * h, r, P.c1, 10)); },
  squiggle(x, w, h, R, P) { x.fillStyle = P.base; x.fillRect(0, 0, w, h); for (const [y0, x0, L, f, am] of [[62, 24, 84, .09, 5], [88, 70, 56, .12, 4], [66, 150, 90, .08, 5], [94, 196, 64, .11, 4]]) for (let t = 0; t <= L; t += 1) wrap(x, w, o => px(x, x0 + t + o, y0 + Math.sin(t * f) * am + t * .08, 2.8, P.c1)); },
  veins(x, w, h, R, P) { x.fillStyle = P.base; x.fillRect(0, 0, w, h); for (const [y0, x0, L, f] of [[22, 10, 120, .05], [40, 40, 90, .08], [30, 140, 100, .06], [60, 160, 70, .07]]) { let y = y0; for (let t = 0; t <= L; t += 1) { y += Math.sin(t * f) * .8; wrap(x, w, o => px(x, x0 + t + o, y, 2.6 - t / L * 1.2, P.c1)); } } },
  cap(x, w, h, R, P) { x.fillStyle = P.base; x.fillRect(0, 0, w, h); x.fillStyle = P.c1; x.fillRect(0, 0, w, 24); for (let i = 0; i < w; i += 3) px(x, i, 24 + Math.abs(Math.sin(i * .13)) * 7, 4, P.c1);
    for (const [a, b] of [[40, 38], [74, 34]]) { for (let t = 0; t < 16; t++) px(x, a, b + t, 4.5 - t * .12, P.c1); }
    for (const [a, b, r] of [[104, 50, 5], [114, 64, 4], [100, 72, 3.5], [120, 44, 3], [110, 84, 4.5], [125, 76, 3]]) px(x, a, b, r, P.c1); },
  calico2(x, w, h, R, P) { x.fillStyle = P.base; x.fillRect(0, 0, w, h); for (const [a, b, r, c] of P.at) wrap(x, w, o => blot(x, R, a * w + o, b * h, r, c ? P.c2 : P.c1, 10)); },
  scar(x, w, h, R, P) { x.fillStyle = P.base; x.fillRect(0, 0, w, h); wrap(x, w, o => blot(x, R, 100 + o, 18, 22, P.c1, 12)); wrap(x, w, o => blot(x, R, 190 + o, 30, 16, P.c1, 9));
    for (let k = 0; k < 3; k++) for (let t = 0; t < 9; t++) px(x, 86 + k * 5 + t * .5, 50 + t, 1.4, P.c2); },
  spots(x, w, h, R, P) { x.fillStyle = P.base; x.fillRect(0, 0, w, h);
    for (const [a, b, r, c, n, sx] of P.list) { const pts = []; if (n) for (let i = 0; i < n; i++) { const an = R() * 7, d = r * (.2 + R() * .55); pts.push([Math.cos(an) * d * (sx || 1), Math.sin(an) * d * .8, r * (.45 + R() * .35)]); }
      wrap(x, w, o => { if (n) for (const [dx, dy, rr] of pts) { if ((sx || 1) > 1.05) for (let k = -1; k <= 1; k++) px(x, a + o + dx + k * rr * ((sx || 1) - 1) * .5, b + dy, rr, P[c]); else px(x, a + o + dx, b + dy, rr, P[c]); } else px(x, a + o, b, r, P[c]); }); }
    for (const [x0, y0, x1, y1] of P.lines || []) for (let t = 0; t <= 1; t += .05) px(x, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 1.6, P.c3); },
  cap2(x, w, h, R, P) { x.fillStyle = P.base; x.fillRect(0, 0, w, h); x.fillStyle = P.c1; x.fillRect(0, 0, w, 9);
    for (const [a, b, r] of [[60, 14, 16], [84, 18, 18], [104, 14, 14], [40, 10, 12], [140, 12, 14], [180, 14, 16], [220, 12, 14], [10, 10, 12], [250, 10, 12]]) blot(x, R, a, b, r, P.c1, 9);
    for (const [a, b, r] of [[104, 52, 5], [116, 66, 4], [100, 76, 3.5], [122, 46, 3], [112, 90, 4.5], [126, 80, 3], [96, 60, 2.5]]) px(x, a, b, r, P.c1); },
  speckle(x, w, h, R, P) { x.fillStyle = P.base; x.fillRect(0, 0, w, h); for (const [a, b, r] of P.at || []) wrap(x, w, o => blot(x, R, a * w + o, b * h, r, P.c1, 9));
    for (let k = 0; k < (P.n || 40); k++) { const cx = P.right ? 70 + R() * 60 : P.top ? 60 + R() * 70 : R() * w, cy = P.top ? 14 + R() * 40 : 10 + R() * (h - 20), r = (P.sr || 2.2) + R() * (P.sr || 2.2); wrap(x, w, o => px(x, cx + o, cy, r, P.c1)); } },
};
const MEL = [
  // 1 乳牛方塊：一顆大眼往左上看、黑腳
  { shape: { w: .62, h: .62, d: .56, sq: .3, top: 1, bot: 1 }, pat: 'blots', P: { base: '#ebe5dc', c1: '#2e2a28', at: [[.17, .16, 15], [.2, .62, 10], [.36, .46, 12], [.02, .3, 16], [.5, .5, 18], [.64, .2, 16], [.8, .62, 20], [.94, .26, 14]] }, limb: 0xebe5dc, foot: 0x34302d,
    eyes: [{ x: .0, y: .7, r: 0.26, a: 2.3, d: .5 }], mouth: { x: .02, y: .44, w: 0.16, open: .6 }, ears: [{ s: 1, y: .66, c: 0x2e2a28, r: .06 }] },
  // 2 橄欖膠囊：右邊一顆半閉眼往右看（棕褐色眼皮）、兩顆牙
  { shape: { w: .9, h: .44, d: .56, sq: .62, top: .95, bot: 1, bulge: .1 }, cy: .14, pat: 'blots', P: { base: '#8e9a5c', c1: '#5a6239', at: [[.04, .28, 15], [.16, .6, 12], [.42, .22, 14], [.58, .62, 16], [.74, .28, 13], [.9, .62, 12], [.3, .82, 9]] }, limb: 0x8e9a5c, foot: 0x4d5333,
    eyes: [{ x: .42, y: .72, r: 0.28, lid: -.08, lidC: 0xbba67e, a: 0, d: .5 }], mouth: { x: .12, y: .5, w: 0.18, open: .6 }, ears: [{ s: 1, y: .6, c: 0x5a6239, r: .07 }, { s: -1, y: .6, c: 0x5a6239, r: .07 }] },
  // 3 橘色高柱：頭頂圈圈、大眼往上看、緊張張嘴兩顆牙、米白波浪紋
  { shape: { w: .52, h: .9, d: .46, sq: .45, sqTop: .5, top: .76, bot: 1 }, pat: 'squiggle', P: { base: '#d8733b', c1: '#f0cf9f' }, limb: 0xf0d3aa, foot: 0x6b4530,
    eyes: [{ x: -.1, y: .78, r: 0.26, a: 1.35, d: .55 }], mouth: { x: .2, y: .62, w: 0.17, open: .8, tilt: .35 }, ears: [{ s: 1, y: .74, c: 0xd8733b, r: .065 }, { s: -1, y: .74, c: 0xd8733b, r: .065 }], ring: 0xd8733b },
  // 4 藍灰斜石：右上一顆凸眼往右上看、中間一條閉眼、難過的嘴兩顆牙、米白大理石紋
  { shape: { w: .86, h: .44, d: .6, sq: .78, top: .9, bot: 1, rot: .3, flat: .92 }, cy: .12, pat: 'veins', P: { base: '#7286aa', c1: '#e9dcc2' }, limb: 0x7286aa, foot: 0x3b4660,
    eyes: [{ top: 1, tdrop: .35, x: .52, y: 1.04, r: 0.30, a: .8, d: .5 }, { x: -.02, y: .62, closed: 1, w: .1 }], mouth: { x: .2, y: .46, w: 0.2, open: .5, tilt: -.16 } },
  // 5 淡紫鐘形：頭頂右邊一大塊深梅色、右邊梅色點點、左邊大眼看前面、兩顆牙
  { shape: { w: .8, h: .7, d: .6, sq: .32, sqTop: .26, top: .48, bot: 1.04 }, top: 1, pat: 'spots', P: { base: '#c6a3b5', c1: '#6c3c53', list: [[0, 6, 14, 'c1', 0], [64, 4, 30, 'c1', 12, 3.6], [96, 14, 16, 'c1', 10], [112, 22, 12, 'c1', 9], [122, 32, 8, 'c1', 7], [42, 26, 9, 'c1', 8], [104, 46, 4.5, 'c1'], [116, 56, 3.6, 'c1'], [100, 62, 3, 'c1'], [122, 44, 3, 'c1'], [110, 72, 4, 'c1'], [126, 66, 2.6, 'c1'], [40, 40, 3, 'c1'], [180, 12, 20, 'c1', 10, 2.5]] }, limb: 0xc6a3b5, foot: 0x6c3c53,
    eyes: [{ x: -.16, y: .56, r: 0.26, a: 3.1, d: .2 }], mouth: { x: .24, y: .5, w: 0.15, open: .6 }, ears: [{ s: 1, y: .72, c: 0x6c3c53, r: .065 }, { s: -1, y: .72, c: 0x6c3c53, r: .065 }] },
  // 6 土黃豆子：上寬下窄兩個鼓包、深棕和淺米斑、半閉眼往右瞄、圓圓 o 嘴
  { shape: { w: .8, h: .72, d: .56, sq: 1, top: 1, bot: 1, rot: -.32, flat: .9, rsmall: .24, dip: .34, dipX: .26, dipW: .02 }, pat: 'spots', P: { base: '#cfa56c', c1: '#6e4a30', c2: '#ecd7ad', list: [[26, 12, 18, 'c1', 11, 1.3], [120, 26, 16, 'c1', 10, 1.1], [124, 78, 16, 'c1', 10, 1.3], [170, 30, 22, 'c1', 11], [220, 70, 20, 'c1', 11], [80, 30, 6, 'c2', 6, 2.2], [100, 52, 5, 'c2', 6, 1.8], [58, 76, 5, 'c2', 5, 1.6], [150, 60, 7, 'c2', 6, 1.6]] }, limb: 0xe2c28e, foot: 0x6a4a33,
    eyes: [{ x: -.08, y: .74, r: 0.24, lid: -.12, lidC: 0xc9a06b, a: .1, d: .75 }], mouth: { x: .28, y: .6, w: .11, round: 1 } },
  // 7 鮭魚色方塊：下面一圈肚子、右上淺色一塊、右臉三條疤、大眼往右上看、咧嘴兩顆牙
  { shape: { w: .72, h: .66, d: .58, sq: .36, top: .98, bot: 1, band: .27 }, pat: 'spots', P: { base: '#de7864', c1: '#a8473c', c2: '#f3c2a2', c3: '#b23b33', list: [[104, 8, 11, 'c1', 9, 1.6], [88, 14, 8, 'c2', 7, 1.9], [118, 16, 7, 'c1', 6], [96, 22, 4, 'c2', 4]], lines: [[84, 50, 89, 42], [89, 51, 94, 43], [94, 52, 99, 44]] }, limb: 0xe4887a, foot: 0x7a2f2c,
    eyes: [{ x: -.12, y: .72, r: 0.28, a: 1.0, d: .5 }], mouth: { x: .12, y: .52, w: 0.21, open: .55, tilt: .12 }, ears: [{ s: 1, y: .62, c: 0xde7864, r: .07 }, { s: -1, y: .62, c: 0xde7864, r: .07 }] },
  // 8 鼠尾草綠歪方塊：深青綠大斑、半閉眼往左下看（淺綠眼皮）、小嘴兩顆牙
  { shape: { w: .72, h: .6, d: .56, sq: .36, top: .92, bot: 1, slope: .22, lean: -.08 }, cy: .22, pat: 'blots', P: { base: '#9fbf9f', c1: '#3c6a5f', at: [[.04, .44, 17], [.3, .12, 11], [.5, .46, 15], [.62, .1, 13], [.84, .56, 17], [.96, .18, 11], [.16, .84, 9]] }, limb: 0x9fbf9f, foot: 0x3c6a5f,
    eyes: [{ x: -.12, y: .66, r: 0.27, lid: -.02, lidC: 0xa6c4a6, a: 3.5, d: .45 }], mouth: { x: .3, y: .46, w: 0.15, open: .5 } },
  // 9 灰色高方塊：頭頂一個洞、黑點點和大黑斑、垂垂的眼皮往左下看、皺眉嘴兩顆牙
  { shape: { w: .56, h: .84, d: .5, sq: .4, top: .96, bot: 1 }, pat: 'spots', P: { base: '#b5b5b3', c1: '#484848', list: [[24, 64, 18, 'c1', 11, 1], [14, 46, 12, 'c1', 8], [118, 52, 20, 'c1', 12, 1], [124, 80, 14, 'c1', 9], [180, 60, 16, 'c1', 10], [96, 22, 3.2, 'c1'], [108, 14, 2.4, 'c1'], [104, 34, 2.8, 'c1'], [116, 26, 3.6, 'c1'], [92, 44, 2.2, 'c1'], [112, 40, 2, 'c1'], [100, 10, 2, 'c1'], [30, 30, 2.4, 'c1'], [40, 92, 2.6, 'c1']] }, limb: 0xb3b3b1, foot: 0x505050,
    eyes: [{ x: -.1, y: .74, r: 0.25, lid: .1, tilt: -.35, lidC: 0xa3a3a1, a: 4.1, d: .5 }], mouth: { x: .14, y: .52, w: 0.16, open: .45, tilt: -.12 }, dent: 1 },
  // 10 芥末半圓：左高右低、頭頂一顆大眼往上看、右邊小棕點、咧嘴兩顆牙、左邊一隻小耳朵
  { shape: { w: .84, h: .58, d: .6, sq: 1, top: .82, bot: 1, rot: -.36, flat: .92, rsmall: .12 }, pat: 'spots', P: { base: '#e2b968', c1: '#8f5f33', list: [[146, 57, 3.1, 'c1'],[52, 98, 3.5, 'c1'],[167, 28, 3.0, 'c1'],[83, 38, 3.6, 'c1'],[255, 16, 3.5, 'c1'],[72, 83, 2.9, 'c1'],[175, 82, 2.5, 'c1'],[196, 116, 3.8, 'c1'],[157, 16, 2.2, 'c1'],[34, 111, 2.8, 'c1'],[93, 107, 2.8, 'c1'],[16, 73, 3.5, 'c1'],[40, 35, 2.9, 'c1'],[9, 64, 3.5, 'c1'],[168, 68, 3.5, 'c1'],[38, 72, 2.8, 'c1'],[198, 22, 2.5, 'c1'],[110, 55, 2.6, 'c1'],[45, 24, 2.9, 'c1'],[210, 94, 3.0, 'c1'],[88, 58, 2.2, 'c1'],[182, 47, 2.8, 'c1'],[20, 59, 3.1, 'c1'],[134, 108, 3.0, 'c1'],[125, 60, 2.9, 'c1'],[107, 74, 3.0, 'c1'],[125, 29, 2.9, 'c1'],[247, 56, 2.2, 'c1'],[12, 21, 2.4, 'c1'],[116, 117, 3.0, 'c1'],[185, 107, 3.2, 'c1'],[232, 28, 2.6, 'c1'],[158, 84, 3.2, 'c1'],[150, 99, 3.0, 'c1'],[111, 103, 3.4, 'c1'],[227, 16, 3.6, 'c1'],[251, 42, 3.2, 'c1'],[89, 20, 2.5, 'c1'],[255, 106, 3.0, 'c1'],[190, 85, 3.0, 'c1'],[142, 40, 2.8, 'c1'],[53, 76, 3.5, 'c1'],[223, 81, 2.4, 'c1'],[108, 21, 2.4, 'c1'],[65, 60, 3.4, 'c1'],[160, 41, 3.2, 'c1'],[87, 89, 3.0, 'c1'],[122, 85, 3.4, 'c1'],[205, 54, 3.5, 'c1'],[246, 117, 3.4, 'c1'],[16, 101, 3.5, 'c1'],[4, 46, 2.8, 'c1'],[72, 31, 2.5, 'c1'],[12, 85, 2.4, 'c1'],[235, 66, 2.8, 'c1'],[252, 30, 3.5, 'c1'],[49, 57, 2.5, 'c1'],[249, 96, 2.8, 'c1'],[243, 17, 2.5, 'c1'],[47, 112, 2.4, 'c1'],[192, 61, 3.4, 'c1'],[227, 53, 2.4, 'c1'],[27, 88, 2.8, 'c1'],[155, 68, 2.2, 'c1'],[40, 83, 3.2, 'c1'],[121, 73, 2.9, 'c1'],[220, 68, 2.4, 'c1'],[207, 13, 3.5, 'c1'],[160, 116, 2.5, 'c1'],[52, 42, 3.5, 'c1']] }, limb: 0xe2b968, foot: 0x6b4428,
    eyes: [{ x: -.2, y: .8, r: 0.29, a: 1.5, d: .55 }], mouth: { x: .1, y: .52, w: 0.19, open: .55 }, ears: [{ s: -1, y: .66, c: 0xb98a46, r: .07 }] },
];
// Melvin 原圖的眼睛：大白眼球大半埋在身體裡，黑眼珠貼著眼球表面往指定方向看，有些有一片肉色眼皮從上面蓋下來
function melEye(g, e, z, R, lidC) {
  const r = e.r, eg = new T.Group(); eg.position.set(e.x, e.Y, z - r * .12); g.add(eg);
  eg.add(mesh(G.sph, matte(0xfbf7ee, .3), [0, 0, 0], r));
  const th = (e.d || 0) * 1.1, a = e.a || 0, dir = new T.Vector3(Math.sin(th) * Math.cos(a), Math.sin(th) * Math.sin(a), Math.cos(th)).normalize();
  const pg = new T.Group(); pg.position.copy(dir.clone().multiplyScalar(r * .97)); pg.lookAt(dir.clone().multiplyScalar(r * 2)); eg.add(pg);
  pg.add(mesh(G.sphL, matte(0x14100c, .15), [0, 0, 0], [r * .36, r * .36, r * .08]));
  pg.add(mesh(G.sphL, new T.MeshBasicMaterial({ color: 0xffffff }), [r * .1, r * .12, r * .06], r * .09));
  if (e.lid != null) { const lid = mesh(G.hemi, matte(lidC, .8), [0, 0, 0], r * 1.13); lid.rotation.set(e.lid, 0, e.tilt || 0, 'ZXY'); eg.add(lid); }
}
function melMouth(g, mo, z) {
  const m = new T.Group(); m.position.set(mo.x, mo.Y, z - .02); m.rotation.z = mo.tilt || 0; g.add(m);
  if (mo.round) { m.position.z += .035; const ring = new T.Mesh(new T.TorusGeometry(mo.w * .72, mo.w * .3, 10, 24), matte(0x7a3e2c, .6)); ring.scale.set(1, 1.2, .6); m.add(ring); m.add(mesh(G.sph, matte(0x1e0b08, .6), [0, 0, -.01], [mo.w * .62, mo.w * .8, .04])); return; }
  const w = mo.w, h = w * mo.open;
  if (mo.wavy) { for (let i = 0; i <= 10; i++) { const t = i / 10 - .5; m.add(mesh(G.sph, matte(0x3a1512, .6), [t * w * 1.8, Math.sin(t * 9) * h * .25, 0], [w * .16, h * (.75 - Math.abs(t) * .7), .05])); } } else
  m.add(mesh(G.sph, matte(0x3a1512, .6), [0, 0, 0], [w, h, .05]));
  const tw = matte(0xfffbea, .35);
  const tws = mo.wavy ? .26 : .42; for (const sx of [-1, 1]) m.add(mesh(G.box, tw, [sx * w * tws * .6 + (mo.wavy ? w * .2 : 0), h * .32, .035], [w * tws, Math.min(h * .95, w * .5), .05]));
}
function makeMel(type) {
  const M = MEL[type] || MEL[0], R = rng(7000 + type), S0 = M.shape, S = Object.assign({}, S0, { w: S0.w * 1.08, h: S0.h * 1.08, d: S0.d * 1.08 }), tall = S.h;
  const map = canvasTex(256, 128, (x, w, h) => { MPAT[M.pat](x, w, h, R, M.P); if (!M.top) { x.fillStyle = M.P.base; x.fillRect(0, 0, w, 6); } x.fillStyle = M.P.base; x.fillRect(0, h - 4, w, 4); });
  const skin = new T.MeshStandardMaterial({ map, roughness: .85 }), plain = matte(M.limb, .85), dark = matte(M.foot, .8);
  const g = new T.Group(), bodyM = mesh(blobGeo(S), skin, [0, tall, 0]); g.add(bodyM); bodyM.updateMatrixWorld(true);
  const parts = [bodyM]; for (const [lx, ly, lz, rx, ry, rz] of M.lobes || []) { const L = mesh(G.sph, skin, [lx, ly * tall, lz], [rx, ry, rz]); g.add(L); L.updateMatrixWorld(true); parts.push(L); }
  const rc = new T.Raycaster(), hit = (o, d) => { rc.set(new T.Vector3(...o), new T.Vector3(...d)); const h = rc.intersectObjects(parts); return h.length ? h[0].point : null; };
  const fZ = (x, y) => { const q = hit([x, y, 5], [0, 0, -1]); return q ? q.z : .25; }, sX = (y, s = 1) => { const q = hit([s * 5, y, 0], [-s, 0, 0]); return q ? Math.abs(q.x) : .3; };
  const topY = x => { const q = hit([x, 5, 0], [0, -1, 0]); return q ? q.y : tall * 2; };
  const H2 = tall * 2;
  // 腿：從身體下面兩側伸出，大腿往外，小腿垂到凳子兩旁的地上（照原圖）
  for (const s of [-1, 1]) { const th = .14, wv = sX(tall * .3, s), fz0 = fZ(s * wv * .5, .12);
    const kx = Math.max(.6, Math.min(wv * .85, .78)), hip = [s * Math.min(wv * .62, kx - .1), .14, fz0 - .2], knee = [s * kx, .08, fz0 - .02], ank = [s * (kx + .04), -.52, fz0 + .02];
    limb(g, hip, knee, th, plain); limb(g, knee, ank, th * .95, plain);
    g.add(mesh(G.sph, dark, [ank[0] + s * .03, ank[1] - .06, ank[2] + .07], [th * 1.4, th * .8, th * 1.8], [0, s * .3, 0])); }
  for (const e0 of M.eyes) { const e = Object.assign({ Y: e0.top ? topY(e0.x) - e0.r * (e0.tdrop || .55) : e0.y * H2 }, e0), z = fZ(e.x, e.Y);
    if (e.closed) { const c = new T.Mesh(new T.TorusGeometry(e.w, .014, 6, 16, Math.PI * .8), matte(0x2a2220, .5)); c.position.set(e.x, e.Y + e.w * .5, z + .005); c.rotation.z = Math.PI * 1.1; g.add(c); continue; }
    melEye(g, e, z, R, e.lidC || M.limb); }
  const mo = Object.assign({ Y: M.mouth.y * H2 }, M.mouth); melMouth(g, mo, fZ(mo.x, mo.Y));
  for (const e of M.ears || []) { const Y = e.y * H2, x = sX(Y, e.s); g.add(mesh(G.sph, matte(e.c, .8), [e.s * (x + e.r * .35), Y, -.02], [e.r, e.r * 1.1, e.r * .8])); }
  if (S0.band) { const by = tall * .52; g.add(mesh(G.sph, matte(M.P.base, .85), [0, by, 0], [sX(by) * 1.14, S0.band, fZ(0, by) * 1.16])); }
  if (M.ring) { const t = new T.Mesh(new T.TorusGeometry(.1, .038, 10, 24), matte(M.ring, .85)); t.rotation.x = Math.PI / 2 - .25; t.position.set(0, topY(0) + .025, 0); t.castShadow = true; g.add(t); }
  if (M.dent) { g.add(mesh(G.cyl, matte(0x5e5954, .95), [.0, topY(0) - .004, -.02], [.075, .02, .055])); }
  // 牌拿低一點，在肚子前面，不擋到嘴巴（照原圖）
  const hy = M.cy != null ? M.cy : Math.min(Math.max(tall * .4, .36), .46), hz = fZ(0, hy) + .18, cards = new T.Group(); cards.position.set(0, hy, hz); cards.rotation.x = -.35; g.add(cards);
  const cb = backMat(), cw = matte(0xffffff, .6);
  for (let i = -2; i <= 2; i++) { const k = new T.Group(); k.rotation.set(0, 0, -i * .26); k.position.set(0, 0, i * .004);
    k.add(mesh(new T.BoxGeometry(.2, .29, .01), cw, [0, .16, 0])); k.add(mesh(new T.BoxGeometry(.17, .26, .012), cb, [0, .16, .002])); cards.add(k); }
  for (const s of [-1, 1]) { const px2 = s * .19, py = hy + .1, pz = hz + .01;
    const sh = sX(tall * .75, s); limb(g, [s * sh * .92, tall * .75, .02], [s * (sh * .95 + .02), tall * .4, fZ(s * sh * .8, tall * .4) * .6], .11, plain); limb(g, [s * (sh * .95 + .02), tall * .4, fZ(s * sh * .8, tall * .4) * .6], [s * .22, py - .02, pz - .04], .1, plain);
    g.add(mesh(G.sph, plain, [px2, py, pz], [.075, .095, .07], [0, 0, s * .25]));
    g.add(mesh(G.sph, plain, [s * .13, py + .04, pz + .05], [.032, .052, .03], [0, 0, -s * .5])); }
  g.userData = { type, top: Math.max(topY(0), topY(.3), topY(-.3)) + .3 };
  return g;
}
export function makeChar(seed, type) {
  if (globalThis.__JFW_SET !== 'v3') return makeMel(type);
  if (DESIGN[type] != null) seed = DESIGN[type];
  const R = rng(seed), pk = a => a[Math.floor(R() * a.length)];
  EYE = { a: R() * Math.PI * 2, d: .25 + R() * .25, lx: -.55 - R() * .4, lz: R() * .2 };
  const D = V3[type] || V3[0], map = canvasTex(256, 128, (x, w, h) => { PAT3[D.pat](x, w, h, R, D.P); x.fillStyle = D.P.base || D.P.cols[0]; x.fillRect(0, 0, w, 7); x.fillRect(0, h - 4, w, 4); }); // 頭頂、屁股一圈素色，免得花紋在頂上擠成放射狀
  const fur = fuzz(D.limb, map), plain = fuzz(D.limb), dark = fuzz(D.dark);
  const g = new T.Group();
  // 身體（頭身一體）：每一種怪一個身形
  const S = D.shape, tall = S.h, bodyM = mesh(blobGeo(S), fur, [0, tall, 0]); g.add(bodyM); bodyM.updateMatrixWorld(true);
  const rc = new T.Raycaster(), hit = (o, d) => { rc.set(new T.Vector3(...o), new T.Vector3(...d)); const h = rc.intersectObject(bodyM); return h.length ? h[0].point : null; };
  const frontZ = y => { const q = hit([0, y, 5], [0, 0, -1]); return q ? q.z : .3; }, sideX = y => { const q = hit([5, y, 0], [-1, 0, 0]); return q ? q.x : .3; };
  const wide = sideX(tall * .5);
  // 短腿（一長一短）
  const LL = [.12 + R() * .06, .12 + R() * .06];
  // 腿：短胖、像青蛙一樣蹲在椅子上，兩個膝蓋往兩邊翹高，腳丫子踩在椅子前緣，從哪個角度（對面也是）都看得到
  for (const s of [-1, 1]) { const L = LL[(s + 1) / 2], th = .11 + L * .25;
    const hip = [s * wide * .42, .14, wide * .3], knee = [s * wide * 1.02, .58, wide * .72], ank = [s * wide * 1.08, .05, wide * 1.0];
    limb(g, hip, knee, th, plain); limb(g, knee, ank, th * .85, plain);
    g.add(mesh(G.sph, dark, [s * wide * 1.12, -.02, wide * 1.12], [th * 1.25, th * .7, th * 1.7], [0, s * .4, 0])); }
  const top = tall * 2, fz = frontZ(tall * 1.15), face = new T.Group(); face.position.set(0, tall * 1.15, 0); g.add(face);
  // 臉上一點的 z：貼著身體表面（用射線找身體表面）
  const fy = y => y * tall * .85, Z = y => frontZ(tall * 1.15 + fy(y));
  const lid = plain;
  if (type == 0) { eye(face, 0, fy(.3), Z(.3) * .85, .26, R, lid); mouth(face, fy(-.3), Z(-.3), .2, R, { teeth: 1 }); }
  if (type == 1) { eye(face, -.26, fy(.43), Z(.43) * .92, .09, R, lid); eye(face, .26, fy(.43), Z(.43) * .92, .09, R, lid); mouth(face, fy(-.08), Z(-.08), .42, R, { open: .5, teeth: 4 }); }
  if (type == 2) { eye(face, -.24, fy(.3), Z(.3) * .9, .1, R, lid); eye(face, 0, fy(.46), Z(.46) * .9, .1, R, lid); eye(face, .24, fy(.3), Z(.3) * .9, .1, R, lid); mouth(face, fy(-.22), Z(-.22), .22, R, {}); }
  if (type == 3) { eye(face, -.2, fy(.33), Z(.33) * .9, .14, R, lid, { noLid: true }); eye(face, .2, fy(.33), Z(.33) * .9, .14, R, lid, { noLid: true }); mouth(face, fy(-.24), Z(-.24), .22, R, { teeth: 2 }); }
  if (type == 4) { eye(face, -.18, fy(.4), Z(.4) * .9, .1, R, lid); eye(face, .18, fy(.4), Z(.4) * .9, .1, R, lid); mouth(face, fy(-.1), Z(-.1), .3, R, { tongue: true, open: .5, teeth: 2 }); } // 吐舌怪（不做鼻子）
  if (type == 5) { eye(face, -.2, fy(.32), Z(.32) * .9, .11, R, lid); eye(face, .2, fy(.32), Z(.32) * .9, .11, R, lid); mouth(face, fy(-.2), Z(-.2), .22, R, { teeth: 2, open: .3 });
    for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 2.2, h = .2 + R() * .15; g.add(mesh(G.cone, dark, [Math.sin(a) * sideX(top - .12) * .9, top - .04 - Math.abs(a) * .12, -.05], [.07, h, .07], [(R() - .5) * .4, 0, -a * .6])); } }
  if (type == 6) { eye(face, -.19, fy(.32), Z(.32) * .9, .11, R, lid); eye(face, .19, fy(.32), Z(.32) * .9, .11, R, lid); mouth(face, fy(-.22), Z(-.22), .26, R, { under: true, teeth: 1 });
    const bc = matte(pk([0xff5a5a, 0xffd23a, 0x6ad1ff, 0xb3ff6a]), .4);
    for (const s of [-1, 1]) { const tilt = s * (.3 + R() * .3); g.add(mesh(G.cyl, matte(0x2a2420), [s * .12, top + .12, 0], [.018, .4, .018], [0, 0, -tilt])); g.add(mesh(G.sph, bc, [s * .12 + Math.sin(tilt) * .2, top + .12 + Math.cos(tilt) * .2, 0], .07)); } }
  if (type == 7) { eye(face, -.19, fy(.23), Z(.23) * .9, .1, R, lid); eye(face, .19, fy(.23), Z(.23) * .9, .1, R, lid); mouth(face, fy(-.28), Z(-.28), .2, R, { teeth: 2 });
    const capM = matte(pk([0xd83a2a, 0x8b5a3a, 0x7a4fb0]), .7); g.add(mesh(G.hemi, capM, [0, top - .22, 0], [wide * 1.3, .45, wide * 1.2], [0, 0, (R() - .5) * .3]));
    for (let i = 0; i < 6; i++) { const a = R() * Math.PI * 2, rr = .3 + R() * .5; g.add(mesh(G.sphL, matte(0xfff6e0), [Math.cos(a) * wide * 1.3 * rr, top - .22 + .45 * Math.sqrt(1 - rr * rr), Math.sin(a) * wide * 1.2 * rr], [.08, .03, .08])); } }
  if (type == 8) { const h = .22 + R() * .15; for (const s of [-1, 1]) { g.add(mesh(G.cyl, plain, [s * .2, top + h / 2 - .08, .05], [.045, h, .045], [0, 0, -s * .25])); eye(g, s * (.2 + h * .25), top + h - .06, .08, .11, R, lid); }
    mouth(face, fy(.05), Z(.05), .3, R, { open: .45, teeth: 3 }); }
  if (type == 9) { eye(face, -.2, fy(.38), Z(.38) * .9, .11, R, lid); eye(face, .2, fy(.38), Z(.38) * .9, .11, R, lid);
    const m = mouth(face, fy(-.1), Z(-.1), .28, R, { teeth: 0, open: .22 }); const tw = matte(0xfffbea, .3);
    for (const s of [-1, 1]) m.add(mesh(G.cone, tw, [s * .16, -.13, .06], [.05, .2, .05], [Math.PI, 0, 0])); }
  // 歪歪的耳朵（隨機有沒有）
  if (type != 5 && type != 7 && type != 8 && R() < .55) { const ew = .08 + R() * .06, eh = .16 + R() * .1, et = .3 + R() * .8; const ex = sideX(tall * 1.45); for (const s of [-1, 1]) g.add(mesh(G.sph, dark, [s * ex * .95, tall * 1.45, -.05], [ew, eh, .06], [0, 0, s * et])); } // 兩邊耳朵一樣
  // 小配件：OK 繃、領結、一隻襪子
  const acc = Math.floor(R() * 4);
  if (acc == 1) g.add(mesh(G.box, matte(0xf0c79a, .8), [wide * .4, tall * 1.6, frontZ(tall * 1.6) * .95], [.18, .06, .02], [-.5, .3, .6]));
  if (acc == 2) { const bc = matte(pk([0xff4f6d, 0x34c0ff, 0xffd23a]), .6); for (const s of [-1, 1]) g.add(mesh(G.cone, bc, [s * .07, tall * .55, frontZ(tall * .55) * .97], [.06, .1, .04], [0, 0, s * Math.PI / 2])); g.add(mesh(G.sph, bc, [0, tall * .55, frontZ(tall * .55)], .035)); }
  if (acc == 3) limb(g, [-wide * 1.065, .22, wide * .92], [-wide * 1.08, .06, wide * 1.0], .165, matte(pk([0xffffff, 0xff7a5a, 0x7ad1a0]), .9)); // 一隻襪子，穿在左腳上
  // 手：粗短，在胸前拿牌（牌背朝外）
  // 雙手捧著一把扇形的牌，紫色牌背朝外（別人看得到）
  const hy = tall * .55, hz = frontZ(hy) + .2, cards = new T.Group(); cards.position.set(0, hy, hz); cards.rotation.x = -.28; g.add(cards);
  const cb = backMat(), cw = matte(0xffffff, .6);
  for (let i = -2; i <= 2; i++) { const k = new T.Group(); k.rotation.set(0, 0, -i * .26); k.position.set(0, 0, i * .004);
    k.add(mesh(new T.BoxGeometry(.2, .29, .01), cw, [0, .16, 0])); k.add(mesh(new T.BoxGeometry(.17, .26, .012), cb, [0, .16, .002])); cards.add(k); }
  // 手：從身體兩側伸出來，兩隻手掌一左一右夾住整把牌，大拇指壓在牌背上
  for (const s of [-1, 1]) { const px = s * .19, py = hy + .1, pz = hz + .01;
    limb(g, [s * sideX(tall * .85) * .85, tall * .85, .1], [s * .24, py - .02, pz - .05], .085, plain);
    g.add(mesh(G.sph, plain, [px, py, pz], [.07, .09, .065], [0, 0, s * .25]));
    g.add(mesh(G.sph, plain, [s * .13, py + .04, pz + .05], [.03, .05, .028], [0, 0, -s * .5])); }
  g.userData = { type, top: top + .3 };
  return g;
}

// ---------- 房間 ----------
function tilesTex() { return canvasTex(256, 256, (x, w) => { const n = 4, s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = (i + j) % 2 ? '#e9c46a' : '#f4ead2'; x.fillRect(i * s, j * s, s, s); } x.fillStyle = 'rgba(80,50,20,.12)'; for (let k = 0; k < 18; k++) { x.beginPath(); x.arc((k * 53) % w, (k * 97) % w, 6 + (k % 5) * 3, 0, 7); x.fill(); } }); }
function rugTex() { return canvasTex(256, 256, (x, w) => { x.fillStyle = '#e8743b'; x.beginPath(); x.arc(w / 2, w / 2, w / 2, 0, 7); x.fill(); x.fillStyle = '#7a4fb0'; for (const [a, b, r] of [[.3, .3, 30], [.7, .4, 22], [.45, .75, 36], [.2, .62, 16], [.75, .72, 18]]) { x.beginPath(); x.arc(w * a, w * b, r, 0, 7); x.fill(); } x.strokeStyle = '#ffd23a'; x.lineWidth = 6; x.beginPath(); x.moveTo(20, 128); x.lineTo(60, 100); x.lineTo(100, 150); x.lineTo(140, 100); x.lineTo(180, 150); x.lineTo(236, 110); x.stroke(); }); }
function feltTex() { return canvasTex(256, 256, (x, w) => { const g = x.createRadialGradient(w / 2, w / 2, 10, w / 2, w / 2, w / 2); g.addColorStop(0, '#3a9a62'); g.addColorStop(1, '#1d6b40'); x.fillStyle = g; x.fillRect(0, 0, w, w); x.strokeStyle = 'rgba(70,40,15,.35)'; x.lineWidth = 3; x.beginPath(); x.arc(w * .26, w * .3, 16, 0, 7); x.stroke(); x.beginPath(); x.arc(w * .3, w * .28, 15, 0, 7); x.stroke(); }); }
function posterTex(kind) { return canvasTex(128, 160, (x, w, h) => {
  x.fillStyle = ['#ff5a7a', '#34c0ff', '#ffd23a', '#9be36a'][kind % 4]; x.fillRect(0, 0, w, h);
  if (kind % 3 == 0) { x.fillStyle = '#ffffff'; x.beginPath(); x.arc(64, 70, 40, 0, 7); x.fill(); x.fillStyle = '#1b1b1b'; x.beginPath(); x.arc(74, 76, 16, 0, 7); x.fill(); }
  if (kind % 3 == 1) { x.strokeStyle = '#1b1b1b'; x.lineWidth = 8; x.beginPath(); x.moveTo(10, 40); x.lineTo(40, 80); x.lineTo(64, 30); x.lineTo(90, 90); x.lineTo(118, 50); x.stroke(); x.fillStyle = '#1b1b1b'; x.fillRect(20, 120, 88, 14); }
  if (kind % 3 == 2) { for (let i = 0; i < 5; i++) { x.fillStyle = ['#1b1b1b', '#ffffff', '#ff5a7a'][i % 3]; x.beginPath(); x.arc(20 + i * 22, 40 + (i % 2) * 50, 14, 0, 7); x.fill(); } x.fillStyle = '#1b1b1b'; x.fillRect(10, 130, 108, 8); }
}); }

function table() {
  const g = new T.Group(), wood = matte(0xa8703f, .55), woodD = matte(0x6e4527, .6);
  g.add(mesh(G.cyl, wood, [0, 1.02, 0], [1.3, .12, 1.3]));
  g.add(mesh(new T.TorusGeometry(1.28, .07, 12, 64), wood, [0, 1.08, 0], 1, [Math.PI / 2, 0, 0]));
  const felt = mesh(new T.CircleGeometry(1.17, 64), matte(0xffffff, 1, { map: feltTex() }), [0, 1.085, 0], 1, [-Math.PI / 2, 0, 0]); felt.castShadow = false; g.add(felt);
  // 四支桌腳，有一支短了墊一本書
  for (const [x, z, i] of [[-.8, -.8, 0], [.8, -.8, 1], [-.8, .8, 2], [.8, .8, 3]]) {
    const short = i == 1, L = short ? .82 : .96; g.add(mesh(G.cyl, woodD, [x, L / 2 + (short ? .14 : 0), z], [.08, L, .08]));
    if (short) { g.add(mesh(G.box, matte(0x3a6ad1, .7), [x, .07, z], [.42, .14, .32], [0, .3, 0])); g.add(mesh(G.box, matte(0xfff2d6, .9), [x + .01, .07, z], [.38, .1, .3], [0, .3, 0])); }
  }
  // 桌上的馬克杯和零食袋
  const mug = new T.Group(); mug.position.set(-.85, 1.08, -.45); g.add(mug);
  mug.add(mesh(G.cyl, matte(0xffd23a, .4), [0, .13, 0], [.11, .26, .11])); mug.add(mesh(new T.TorusGeometry(.07, .022, 8, 16), matte(0xffd23a, .4), [.13, .14, 0], 1, [0, 0, Math.PI / 2]));
  g.add(mesh(G.sph, matte(0x34c0ff, .35, { metalness: .3 }), [.8, 1.15, -.55], [.24, .08, .18], [0, .6, .2]));
  return g;
}
function chair(c) {
  const g = new T.Group(), m = matte(c, .55), leg = matte(0x3b2a20, .5);
  g.add(mesh(G.box, m, [0, .6, 0], [.85, .1, .8]));
  for (const [x, z] of [[-.36, -.33], [.36, -.33], [-.36, .33], [.36, .33]]) g.add(mesh(G.cyl, leg, [x, .3, z], [.04, .6, .04]));
  g.add(mesh(G.box, m, [0, 1.25, -.38], [.85, .5, .08]));
  for (const x of [-.36, .36]) g.add(mesh(G.cyl, leg, [x, .95, -.38], [.035, .7, .035]));
  return g;
}
function room(S) {
  const tt = tilesTex(); tt.wrapS = tt.wrapT = T.RepeatWrapping; tt.repeat.set(6, 6);
  const floor = mesh(new T.PlaneGeometry(24, 24), matte(0xffffff, .85, { map: tt }), [0, 0, 0], 1, [-Math.PI / 2, 0, 0]); floor.castShadow = false; S.add(floor);
  const rug = mesh(new T.CircleGeometry(3.4, 48), matte(0xffffff, 1, { map: rugTex() }), [.2, .01, -.3], [1.15, 1, 1], [-Math.PI / 2, 0, .3]); rug.castShadow = false; S.add(rug);
  const wall = (c, p, r) => { const w = mesh(new T.PlaneGeometry(24, 9), matte(c, 1), p, 1, r); w.castShadow = false; S.add(w); };
  wall(0x2f8f8a, [0, 4.5, -5]); wall(0xe06a8a, [-5, 4.5, 0], [0, Math.PI / 2, 0]); wall(0xf2b33d, [5, 4.5, 0], [0, -Math.PI / 2, 0]);
  // 歪歪的海報
  [[-2.4, 2.9, .12, 0], [-.6, 3.4, -.08, 1], [1.5, 2.8, .2, 2], [3.4, 3.3, -.15, 3]].forEach(([x, y, r, k]) => { const p = mesh(new T.PlaneGeometry(1.1, 1.4), matte(0xffffff, .9, { map: posterTex(k) }), [x, y, -4.97], 1, [0, 0, r]); p.castShadow = false; S.add(p); });
  // 一串彩色燈泡
  const cols = [0xff5a5a, 0xffd23a, 0x6ad1ff, 0x9be36a, 0xff8ad8];
  for (let i = 0; i < 14; i++) { const x = -4.4 + i * .68, y = 4.3 - Math.sin(i / 13 * Math.PI) * .6;
    S.add(mesh(G.sphL, new T.MeshStandardMaterial({ color: cols[i % 5], emissive: cols[i % 5], emissiveIntensity: 1.4 }), [x, y, -4.85], .09)); }
  // 角落：交通錐、紙箱、懶骨頭
  const cone = new T.Group(); cone.position.set(-3.9, 0, -3.6); S.add(cone);
  cone.add(mesh(G.cone, matte(0xff6a1a, .5), [0, .45, 0], [.32, .9, .32])); cone.add(mesh(G.cyl, matte(0xffffff, .5), [0, .5, 0], [.17, .12, .17])); cone.add(mesh(G.box, matte(0xff6a1a, .5), [0, .03, 0], [.75, .06, .75]));
  for (const [x, y, z, r] of [[3.7, .3, -3.9, .2], [3.85, .85, -3.85, -.15], [3.1, .3, -4.2, .5]]) S.add(mesh(G.box, matte(0xc99a5e, .9), [x, y, z], [.7, .55, .6], [0, r, 0]));
  S.add(mesh(G.sph, fuzz(0x7a4fb0), [-3.8, .45, -1.4], [.9, .5, .85], [0, 0, .1]));
  // 吊在桌子上方的燈泡
  S.add(mesh(G.cyl, matte(0x1b1b1b), [0, 5.2, 0], [.01, 2.4, .01]));
  S.add(mesh(G.sph, new T.MeshStandardMaterial({ color: 0xfff1c0, emissive: 0xffd27a, emissiveIntensity: 2 }), [0, 3.95, 0], .14));
  const bulb = new T.PointLight(0xffc982, 14, 10, 1.4); bulb.position.set(0, 3.2, 0); S.add(bulb);
}

// 房間二：亂亂車庫（水泥地、紅磚牆、鐵皮、霓虹燈、油桶、輪胎）
function concreteTex() { return canvasTex(256, 256, (x, w) => { x.fillStyle = '#9a9a94'; x.fillRect(0, 0, w, w); x.fillStyle = 'rgba(40,40,40,.18)'; for (let k = 0; k < 30; k++) { x.beginPath(); x.arc((k * 71) % w, (k * 37 + 11) % w, 3 + (k % 7) * 2, 0, 7); x.fill(); } x.fillStyle = 'rgba(20,20,20,.35)'; x.beginPath(); x.arc(70, 180, 26, 0, 7); x.fill(); x.beginPath(); x.arc(90, 170, 14, 0, 7); x.fill(); x.strokeStyle = 'rgba(30,30,30,.4)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 120); x.lineTo(60, 110); x.lineTo(110, 140); x.lineTo(180, 120); x.stroke(); x.fillStyle = '#e8c12a'; x.fillRect(0, 0, w, 6); }); }
function brickTex() { return canvasTex(256, 256, (x, w) => { x.fillStyle = '#d9cfc0'; x.fillRect(0, 0, w, w); const cols = ['#b5523b', '#a6472f', '#c25e44', '#9c4430']; for (let r = 0; r < 16; r++) for (let c = 0; c < 9; c++) { x.fillStyle = cols[(r * 3 + c) % 4]; x.fillRect(c * 32 - (r % 2) * 16 + 2, r * 16 + 2, 28, 12); } x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.arc(60, 90, 20, 0, 7); x.fill(); x.fillStyle = '#1b1b1b'; x.beginPath(); x.arc(64, 94, 8, 0, 7); x.fill(); x.strokeStyle = '#34c0ff'; x.lineWidth = 7; x.beginPath(); x.moveTo(130, 60); x.lineTo(160, 100); x.lineTo(190, 50); x.lineTo(230, 110); x.stroke(); }); }
function metalTex() { return canvasTex(128, 128, (x, w) => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#7e8c99' : '#93a1ad'; x.fillRect(i * 8, 0, 8, w); } x.fillStyle = 'rgba(150,80,30,.35)'; x.beginPath(); x.arc(30, 100, 14, 0, 7); x.fill(); }); }
function roomGarage(S) {
  const ct = concreteTex(); ct.wrapS = ct.wrapT = T.RepeatWrapping; ct.repeat.set(5, 5);
  const floor = mesh(new T.PlaneGeometry(24, 24), matte(0xffffff, .9, { map: ct }), [0, 0, 0], 1, [-Math.PI / 2, 0, 0]); floor.castShadow = false; S.add(floor);
  const bt = brickTex(); bt.wrapS = T.RepeatWrapping; bt.repeat.set(4, 1);
  const wall = (m, p, r) => { const w = mesh(new T.PlaneGeometry(24, 9), m, p, 1, r); w.castShadow = false; S.add(w); };
  wall(matte(0xffffff, 1, { map: bt }), [0, 4.5, -5]); const mt = metalTex(); mt.wrapS = T.RepeatWrapping; mt.repeat.set(10, 1);
  wall(matte(0xffffff, .6, { map: mt }), [-5, 4.5, 0], [0, Math.PI / 2, 0]); wall(matte(0xff8a3d, 1), [5, 4.5, 0], [0, -Math.PI / 2, 0]);
  // 霓虹燈：粉紅鋸齒＋綠色圈圈
  const neon = (c) => new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 2.2 });
  const pts = [[-2.8, 3.2], [-2.2, 3.8], [-1.6, 3.2], [-1.0, 3.8], [-.4, 3.2]];
  for (let i = 1; i < pts.length; i++) { const [x1, y1] = pts[i - 1], [x2, y2] = pts[i], L = Math.hypot(x2 - x1, y2 - y1); S.add(mesh(G.cyl, neon(0xff4fa3), [(x1 + x2) / 2, (y1 + y2) / 2, -4.9], [.05, L, .05], [0, 0, Math.atan2(x1 - x2, y2 - y1)])); }
  S.add(mesh(new T.TorusGeometry(.55, .05, 8, 40), neon(0x6dff6a), [2.4, 3.5, -4.9]));
  // 油桶、輪胎、黃黑路障、滑板
  const drum = new T.Group(); drum.position.set(-3.7, 0, -3.4); S.add(drum);
  drum.add(mesh(G.cyl, matte(0x2f6fd6, .5, { metalness: .4 }), [0, .6, 0], [.45, 1.2, .45])); for (const y of [.3, .9]) drum.add(mesh(new T.TorusGeometry(.46, .03, 8, 32), matte(0x1d4a96, .5), [0, y, 0], 1, [Math.PI / 2, 0, 0]));
  for (let i = 0; i < 3; i++) S.add(mesh(new T.TorusGeometry(.42, .17, 12, 32), matte(0x1e1e1e, .9), [3.6 + (i % 2) * .08, .17 + i * .34, -3.7], 1, [Math.PI / 2, 0, i * .3]));
  const bar = canvasTex(128, 32, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#1b1b1b' : '#ffd23a'; x.fillRect(i * 16, 0, 16, 32); } });
  S.add(mesh(G.box, matte(0xffffff, .6, { map: bar }), [-3.6, .55, -1.0], [.15, .3, 1.6], [0, 0, 0]));
  for (const z of [-1.7, -.3]) S.add(mesh(G.cyl, matte(0x3b3b3b), [-3.6, .27, z], [.05, .55, .05]));
  const sk = new T.Group(); sk.position.set(4.6, .6, -2.2); sk.rotation.set(0, -Math.PI / 2, -1.2); S.add(sk);
  sk.add(mesh(G.box, matte(0x9be36a, .6), [0, 0, 0], [1.1, .05, .3])); for (const [x, z] of [[-.4, -.1], [-.4, .1], [.4, -.1], [.4, .1]]) sk.add(mesh(G.cyl, matte(0xffffff, .4), [x, -.06, z], [.05, .05, .05], [Math.PI / 2, 0, 0]));
  // 吊著的工作燈
  S.add(mesh(G.cyl, matte(0x1b1b1b), [0, 5.2, 0], [.01, 2.4, .01]));
  S.add(mesh(G.cone, matte(0x2a2a2a, .5, { metalness: .5, side: T.DoubleSide }), [0, 4.0, 0], [.35, .3, .35]));
  S.add(mesh(G.sph, new T.MeshStandardMaterial({ color: 0xfff1c0, emissive: 0xffe0a0, emissiveIntensity: 2 }), [0, 3.85, 0], .1));
  const l = new T.PointLight(0xfff0d0, 12, 10, 1.4); l.position.set(0, 3.6, 0); S.add(l);
}
// 房間三：夜市小攤（紅燈籠、條紋遮雨棚、大鍋子、塑膠椅）
function awningTex() { return canvasTex(128, 64, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#e23b3b'; x.fillRect(i * 16, 0, 16, h); } }); }
function signTex(k) { return canvasTex(128, 96, (x, w, h) => { x.fillStyle = ['#ffd23a', '#ff6a3d', '#34c0ff'][k % 3]; x.fillRect(0, 0, w, h); x.fillStyle = '#1b1b1b'; if (k % 3 == 0) { x.beginPath(); x.arc(40, 48, 22, 0, 7); x.fill(); x.fillStyle = '#ffd23a'; x.beginPath(); x.arc(40, 48, 12, 0, 7); x.fill(); x.fillStyle = '#1b1b1b'; x.fillRect(74, 30, 40, 10); x.fillRect(74, 56, 30, 10); } if (k % 3 == 1) { for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(22 + i * 28, 48, 10, 0, 7); x.fill(); } x.fillRect(10, 72, 108, 6); } if (k % 3 == 2) { x.strokeStyle = '#1b1b1b'; x.lineWidth = 6; x.beginPath(); x.moveTo(10, 70); x.lineTo(40, 25); x.lineTo(70, 70); x.lineTo(100, 25); x.stroke(); } }); }
function roomMarket(S) {
  const tt = canvasTex(256, 256, (x, w) => { const n = 8, s2 = w / n; x.fillStyle = '#4a2a20'; x.fillRect(0, 0, w, w); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = ['#8a4b3a', '#9c5a46', '#7a4232'][(i * 5 + j * 3) % 3]; x.fillRect(i * s2 + 1, j * s2 + 1, s2 - 2, s2 - 2); } x.fillStyle = 'rgba(0,0,0,.15)'; x.beginPath(); x.arc(170, 90, 22, 0, 7); x.fill(); });
  tt.wrapS = tt.wrapT = T.RepeatWrapping; tt.repeat.set(5, 5);
  const floor = mesh(new T.PlaneGeometry(24, 24), matte(0xffffff, .85, { map: tt }), [0, 0, 0], 1, [-Math.PI / 2, 0, 0]); floor.castShadow = false; S.add(floor);
  const sky = canvasTex(256, 128, (x, w, h) => { x.fillStyle = '#1b2350'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff6c8'; for (let k = 0; k < 30; k++) { x.beginPath(); x.arc((k * 89) % w, (k * 41) % (h * .6), 1.5, 0, 7); x.fill(); } x.fillStyle = '#2b2b3a'; for (let i = 0; i < 9; i++) x.fillRect(i * 30, h * .55 - (i % 3) * 14, 26, h); x.fillStyle = '#ffd86a'; for (let i = 0; i < 20; i++) x.fillRect((i * 37) % w, h * .7 + (i % 4) * 8, 4, 5); });
  const wall = (m, p, r) => { const w = mesh(new T.PlaneGeometry(24, 9), m, p, 1, r); w.castShadow = false; S.add(w); };
  wall(new T.MeshBasicMaterial({ map: sky }), [0, 4.5, -5.5]); wall(matte(0x3a2a52, 1), [-5, 4.5, 0], [0, Math.PI / 2, 0]); wall(matte(0x3a2a52, 1), [5, 4.5, 0], [0, -Math.PI / 2, 0]);
  // 攤子：櫃台＋條紋遮雨棚＋招牌
  const st = new T.Group(); st.position.set(0, 0, -4.4); S.add(st);
  st.add(mesh(G.box, matte(0xc9894a, .7), [0, .55, 0], [5.4, 1.1, .8])); st.add(mesh(G.box, matte(0xe8c38a, .7), [0, 1.13, 0], [5.6, .08, .95]));
  for (const x of [-2.7, 2.7]) st.add(mesh(G.cyl, matte(0x6e4527), [x, 1.6, .3], [.06, 3.2, .06]));
  st.add(mesh(G.box, matte(0xffffff, .8, { map: awningTex() }), [0, 3.1, .5], [5.8, .06, 1.4], [.25, 0, 0]));
  [[-1.8, 2.2, 0], [0, 2.35, 1], [1.8, 2.2, 2]].forEach(([x, y, k]) => { const p = mesh(new T.PlaneGeometry(1.2, .9), matte(0xffffff, .9, { map: signTex(k) }), [x, y, .02], 1, [0, 0, (k - 1) * .08]); p.castShadow = false; st.add(p); });
  // 大鍋子冒煙、一疊碗
  st.add(mesh(G.cyl, matte(0x8d969e, .4, { metalness: .6 }), [-1.4, 1.45, 0], [.45, .5, .45]));
  for (let i = 0; i < 4; i++) st.add(mesh(G.sph, new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .45, roughness: 1 }), [-1.4 + (i % 2 - .5) * .2, 1.9 + i * .28, 0], .18 + i * .05));
  for (let i = 0; i < 4; i++) st.add(mesh(G.cyl, matte(0xffffff, .5), [1.3, 1.22 + i * .09, .1], [.25, .08, .25]));
  // 紅燈籠一串
  const lan = new T.MeshStandardMaterial({ color: 0xff3a2a, emissive: 0xff3a1a, emissiveIntensity: 1.2, roughness: .6 }), gold = matte(0xffc93a, .4);
  for (let i = 0; i < 9; i++) { const x = -4.4 + i * 1.1, y = 4.4 - Math.sin(i / 8 * Math.PI) * .7, z = -3.2;
    S.add(mesh(G.sph, lan, [x, y, z], [.26, .32, .26])); S.add(mesh(G.cyl, gold, [x, y + .33, z], [.12, .06, .12])); S.add(mesh(G.cyl, gold, [x, y - .33, z], [.12, .06, .12])); }
  // 角落的塑膠椅疊
  for (let i = 0; i < 4; i++) S.add(mesh(G.cyl, matte(i % 2 ? 0x2a7de1 : 0xe23b3b, .5), [-3.9, .25 + i * .12, -2.2], [.32, .1, .32]));
  for (let i = 0; i < 3; i++) S.add(mesh(G.box, matte(0x3a8f4a, .8), [3.9, .2 + i * .4, -2.6 + i * .05], [.7, .38, .5], [0, i * .2, 0]));
  const l = new T.PointLight(0xffb070, 14, 10, 1.4); l.position.set(0, 3.6, 0); S.add(l);
  S.add(mesh(G.cyl, matte(0x1b1b1b), [0, 5.2, 0], [.01, 2.4, .01]));
  S.add(mesh(G.sph, new T.MeshStandardMaterial({ color: 0xfff1c0, emissive: 0xffd27a, emissiveIntensity: 2 }), [0, 3.95, 0], .14));
}
export const ROOMS = ['亂亂遊戲間', '亂亂車庫', '夜市小攤'];
const ROOMF = [room, roomGarage, roomMarket];
const CHAIRS = [[0xff5a7a, 0x34c0ff, 0x9be36a, 0xffd23a], [0x8a8f98, 0x3b6fd1, 0xe8c12a, 0xd9553b], [0xe23b3b, 0x2a7de1, 0xe23b3b, 0x2a7de1]];

// ---------- 場景 ----------
// 座位：k=0 是自己（靠鏡頭，只看得到背影），1 右、2 對面、3 左
const SEAT0 = [[0, 2.0], [1.52, -.85], [0, -1.85], [-1.52, -.85]];
// 試做版 3D 萌怪（opts.vh）：Melvin 六視圖建的模型（bigtwo3v.js），四家平均圍著圓桌，盆栽就是椅子、桌子放低
const NV = 11; // 萌怪幾隻：Melvin 的 10 隻＋12/30 加的 CHARACTER 06（豹紋金髮）
const VR = 2.2, SEATV = [[0, VR], [VR, 0], [0, -VR], [-VR, 0]], VH = 2.0, VDROP = .3;
export function createTable(host, opts = {}) {
  const vh = !!opts.vh, SEAT = vh ? SEATV : SEAT0, TOP = vh ? 1.09 - VDROP : 1.09;
  const rv = Math.max(0, Math.min(ROOMF.length - 1, opts.room | 0));
  const R = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.outputColorSpace = T.SRGBColorSpace;
  R.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  host.appendChild(R.domElement);
  const S = new T.Scene(); S.background = new T.Color(0x2a2a2a);
  const cam = new T.PerspectiveCamera(56, 1, .1, 60), camP = new T.PerspectiveCamera(60, 1, .1, 60);
  const lights = (sc) => { sc.add(new T.HemisphereLight(0xfff4e0, 0x5a4636, 1.4));
    const sun = new T.DirectionalLight(0xffe2b8, 1.8); sun.position.set(2.5, 8, 4); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 }); sun.shadow.radius = 5; sun.shadow.bias = -.0005;
    sc.add(sun); };
  lights(S);
  // ---- 大廳背景：隨機一間醜萌怪的亂亂房間（不放角色、不跑動畫）----
  let mode = 'table', P = null, pRoom = -1, pDone = false;
  function buildParade(n) { P = new T.Scene(); P.background = new T.Color(0x2a2a2a); lights(P); ROOMF[n](P); pRoom = n; }

  const TB = table(); if (vh) { TB.position.y = -VDROP; TB.scale.set(1.15, 1, 1.15); } S.add(TB); // 放低：桌腳多出來的藏在地板下
  let roomG = null, roomN = -1;
  function setRoom(n) { // 換房間：牆、地板、擺設和椅子顏色一起換
    n = Math.max(0, Math.min(ROOMF.length - 1, n | 0)); if (n === roomN) return; roomN = n;
    if (roomG) S.remove(roomG); // 不釋放材質：有些材質和桌子共用
    roomG = new T.Group(); ROOMF[n](roomG);
    if (!vh) for (let k = 0; k < 4; k++) { const ch = chair(CHAIRS[n][k]); ch.position.set(SEAT[k][0] * 1.08, 0, SEAT[k][1] * 1.08); ch.lookAt(0, 0, 0); roomG.add(ch); }
    S.add(roomG); if (W > 1) draw(performance.now());
  }

  const chars = [null, null, null, null];
  let look = -1; // 十三支比牌時大家轉頭看的那家（-1 = 跟著 active）
  let W = 1, H = 1, active = -1, raf = 0, last = 0, alive = true;
  // 鏡頭：從自己座位右後方斜上看整桌，四隻都看得到（Melvin 12/30 選的斜角全景）
  const VIEWS = { mj: { x: 0, y: 5.2, z: 3.8, tx: 0, ty: 0, tz: .05 }, mjz: { x: 0, y: 3.5, z: .9, tx: 0, ty: 0, tz: .05 }, b2: { x: 0, y: 7.0, z: 5.6, tx: 0, ty: 0, tz: -.3 }, ss: { x: 0, y: 7.0, z: 5.6, tx: 0, ty: 0, tz: -.3 } }; // 十三支也往下移（Melvin 12/30）
  const view = vh ? Object.assign({}, VIEWS.ss) : { x: 3.6, y: 5.6, z: 4.6, tx: 0, ty: .15, tz: -.1 };
  function fit() {
    pDone = false; W = host.clientWidth || 1; H = host.clientHeight || 1; R.setSize(W, H, false); cam.aspect = W / H;
    cam.fov = cam.aspect > .8 ? 52 : 66;
    cam.position.set(view.x || 0, view.y, view.z); cam.lookAt(view.tx || 0, view.ty, view.tz); cam.updateProjectionMatrix();
    camP.aspect = cam.aspect; camP.fov = cam.aspect > .8 ? 44 : 60; camP.position.set(0, 1.9, 5.4); camP.lookAt(0, 1.15, -2.2); camP.updateProjectionMatrix();
    draw(performance.now());
  }
  let VM = null, vkey = '', mjOn = false, lastList = null;
  function setCharsV(list) {
    const key = JSON.stringify(list.map(v => v ? v.type % NV : -1)) + (mjOn ? 'n' : ''); if (key === vkey) return; vkey = key;
    if (!VM) VM = import('./bigtwo3v.js?v=6');
    for (let k = 0; k < 4; k++) {
      if (chars[k]) { S.remove(chars[k]); chars[k] = null; }
      const v = list[k]; if (!v) continue;
      const c = new T.Group(), sp = new T.Group(); c.add(sp); if (mjOn) c.position.set(SEAT[k][0] * 1.08, 0, SEAT[k][1] * 1.08 + (k === 1 || k === 3 ? -.55 : 0)); else c.position.set(SEAT[k][0], 0, SEAT[k][1]); c.lookAt(0, 0, mjOn && (k === 1 || k === 3) ? -.55 : 0); // 麻將：左右兩家往後坐一點，畫面看得到 if (k === 1 || k === 3) c.rotateY(k === 1 ? .42 : -.42); // 左右兩隻轉向鏡頭一點，看得到臉
      c.userData = { top: VH, sc: 1, sp, yaw: 0, base: c.rotation.y };
      const sh = new T.Mesh(new T.CircleGeometry(.62, 32), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .22, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = .012; c.add(sh);
      chars[k] = c; S.add(c); const my = vkey, t = ((v.type % NV) + NV) % NV;
      VM.then(m => m.loadMon(T, t, mjOn)).then(g => { if (vkey !== my || chars[k] !== c) return; g.scale.setScalar(VH); sp.add(g); draw(performance.now()); }).catch(() => {});
    }
    draw(performance.now());
  }
  function setChars(list) { // list[k] = {seed, type}；k=0 是自己
    lastList = list; if (mjOn && MG) buildArms(list); if (vh) return setCharsV(list);
    for (let k = 0; k < 4; k++) {
      if (chars[k]) { S.remove(chars[k]); chars[k] = null; }
      const v = list[k]; if (!v) continue;
      const c = makeChar(v.seed, ((v.type % 10) + 10) % 10); // 舊版只有 10 隻 c.position.set(SEAT[k][0] * 1.08, .66, SEAT[k][1] * 1.08);
      c.lookAt(0, .66, 0); if (k == 1 || k == 3) c.rotateY(k == 1 ? .3 : -.3); // 兩邊的稍微轉向鏡頭
      c.scale.setScalar(k ? 1.12 : 1.0); c.userData.sc = k ? 1.12 : 1.0; chars[k] = c; S.add(c);
    }
    draw(performance.now());
  }
  function draw(t) {
    if (mode === 'parade' && P) { R.render(P, camP); pDone = true; return; }
    if (vh) for (let k = 0; k < 4; k++) { const c = chars[k]; if (!c) continue; const u = c.userData, on = k === active, ph = t / 1000 * (on ? 5 : 1.6) + k * 1.3;
      // 輪到誰，其他三隻就轉頭看牠；輪到自己時在位子上跳
      const tg = look >= 0 ? look : active; let want = 0; if (tg >= 0 && tg !== k && chars[tg]) { const d = ((tg - k) % 4 + 4) % 4; want = d === 1 ? -.38 : d === 3 ? .38 : 0; }
      u.yaw += (want - u.yaw) * .12; u.sp.rotation.y = u.yaw;
      const bd = (t - (u.bt || -1e9)) / 1000, bump = bd > 0 && bd < .7 ? Math.sin(bd / .7 * Math.PI) * .22 : 0; // 十三支：排好牌跳一下
      u.sp.position.y = (on ? Math.abs(Math.sin(ph)) * .1 : 0) + bump; u.sp.scale.set(1, 1 + Math.sin(ph) * .015, 1);
    }
    else for (let k = 0; k < 4; k++) { const c = chars[k]; if (!c) continue;
      const on = k === active, ph = t / 1000 * (on ? 5 : 1.6) + k * 1.3;
      c.position.y = .66 + (on ? Math.abs(Math.sin(ph)) * .12 : 0);
      c.scale.y = c.userData.sc * (1 + Math.sin(ph) * .02);
    }
    if (mjOn && ARMS.length) poseArms(t);
    if (mjOn && mjMark && mjMark.visible) mjMark.position.y = MJT + .27 + Math.sin(t / 250) * .025;
    R.render(S, cam);
  }
  function loop(t) { if (!alive) return; raf = requestAnimationFrame(loop); if (mode === 'parade' && pDone) return; // 大廳背景是靜的，畫一次就好
    if (t - last < 33) return; last = t; if (!document.hidden && host.isConnected && host.clientWidth > 0) draw(t); }
  raf = requestAnimationFrame(loop);
  setRoom(rv);
  const ro = new ResizeObserver(fit); ro.observe(host); fit();
  // 3D 位置換成畫面座標（給 HTML 名牌用）
  function screen(k, part) { const v = new T.Vector3(); const c = chars[k];
    if (part === 'head' && c) { c.getWorldPosition(v); v.y += c.userData.top * c.userData.sc + .15; } else if (part === 'center') v.set(0, TOP, -.1); else if (part === 'felt') v.set(SEAT[k][0] * .45, TOP, SEAT[k][1] * .45); else if (part === 'fc') v.set(0, TOP, 0); else if (part === 'fe') { const r = 1.17 * (vh ? 1.15 : 1) / Math.hypot(SEAT[k][0], SEAT[k][1]); v.set(SEAT[k][0] * r, TOP, SEAT[k][1] * r); } // 綠色桌面中心、四個方向的桌面邊 else v.set(SEAT[k][0] * 1.1, part === 'foot' ? 0 : .7, SEAT[k][1] * 1.1);
    v.project(cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H }; }

  // ---------- 麻將（Melvin 2027-01-01）：方桌、萌怪不拿撲克牌、每家面前立著自己的手牌、中間四面牌墩、牌河 ----------
  // 牌的大小（公尺感覺的單位）：寬 TW、高 TH、厚 TD；一面牌墩 18 墩×2 層＝36 張，四面 144 張
  const TW = .12, TH = .16, TD = .086, MJT = vh ? TOP : 1.09;
  let SQ = null, MG = null, faceTex = null, mjKey = '', mjLast = null, mjMark = null, mjLastPos = [0, 0], ARMS = [], reach = [0, 0, 0, 0];
  function squareTable() {
    const g = new T.Group(), wood = matte(0xa8703f, .55), woodD = matte(0x6e4527, .6), Y = MJT;
    g.add(mesh(G.box, wood, [0, Y - .07, 0], [3.6, .12, 3.6]));
    for (const [x, z, sx, sz] of [[0, 1.77, 3.64, .1], [0, -1.77, 3.64, .1], [1.77, 0, .1, 3.64], [-1.77, 0, .1, 3.64]]) g.add(mesh(G.box, wood, [x, Y - .01, z], [sx, .1, sz]));
    const felt = mesh(new T.PlaneGeometry(3.44, 3.44), matte(0x2f8a57, 1), [0, Y + .001, 0], 1, [-Math.PI / 2, 0, 0]); felt.castShadow = false; felt.receiveShadow = true; g.add(felt);
    for (const [x, z] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) g.add(mesh(G.box, woodD, [x, (Y - .12) / 2, z], [.12, Y - .12, .12]));
    return g;
  }
  // 牌身（奶油色）＋牌背（紫色，跟撲克牌背同色）：用 InstancedMesh，整桌只要兩次繪製；牌面另外合成一塊
  const IB = new T.InstancedMesh(new T.BoxGeometry(TW * .96, TH, TD * .64).translate(0, 0, TD * .18), matte(0xf7f1df, .45), 320);
  const IK = new T.InstancedMesh(new T.BoxGeometry(TW * .96, TH, TD * .36).translate(0, 0, -TD * .32), matte(0x7a4fb0, .5), 320);
  for (const m of [IB, IK]) { m.castShadow = true; m.receiveShadow = true; m.count = 0; }
  const FM = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 })); // 牌面不吃燈光，顏色和原圖一樣清楚
  FM.renderOrder = 2;
  function mjFaces(src) { if (!src) return; faceTex = src.isTexture ? src : new T.CanvasTexture(src); faceTex.colorSpace = T.SRGBColorSpace; faceTex.anisotropy = 8; faceTex.generateMipmaps = true; faceTex.minFilter = T.LinearMipmapLinearFilter; FM.material.map = faceTex; FM.material.needsUpdate = true; mjKey = ''; if (mjLast) mjState(mjLast); }

  // 萌怪的手（Melvin 2027-01-01 要的）：顏色取自他六視圖正面圖上手的顏色；兩隻手從身體兩側伸到桌上，放在自己的牌後面，打牌時伸手到牌河
  const ARMC = ['#e9e0d6', '#b6b681', '#edd4b7', '#afbbcc', '#d6bbc9', '#e5c196', '#efaa98', '#a9c3b5', '#cac7c2', '#e6c681', '#e9c698'];
  const CAP = new T.CapsuleGeometry(1, 1, 6, 12), PAW = new T.SphereGeometry(1, 20, 14);
  function buildArms(list) {
    for (const a of ARMS) if (a) MG.remove(a.g); ARMS = [];
    for (let k = 0; k < 4; k++) { const v = list && list[k]; if (!v || k === 0) { ARMS.push(null); continue; } // 自己那隻在鏡頭前，手看不到
      const col = new T.Color(ARMC[((v.type % NV) + NV) % NV]), m = new T.MeshStandardMaterial({ color: col, roughness: .85, toneMapped: false, emissive: col.clone().multiplyScalar(.38) });
      const g = new T.Group(), parts = [];
      for (let sd = 0; sd < 2; sd++) { const up = new T.Mesh(CAP, m), lo = new T.Mesh(CAP, m), paw = new T.Mesh(PAW, m); for (const o of [up, lo, paw]) { o.castShadow = true; g.add(o); } parts.push({ up, lo, paw }); }
      MG.add(g); ARMS.push({ g, parts });
    }
    poseArms(performance.now());
  }
  const V = (k, along, dist, y) => { const [ox, oz] = O(k); return new T.Vector3(ox * dist + oz * along, y, oz * dist - ox * along); };
  function seg(o, A, B, r) { const d = B.clone().sub(A), L = Math.max(.001, d.length()); o.position.copy(A).add(B).multiplyScalar(.5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); o.scale.set(r, Math.max(.001, L - 2 * r) , r); }
  function poseArms(t) {
    for (let k = 1; k < 4; k++) { const a = ARMS[k]; if (!a) continue; const sd0 = chars[k] ? 2.42 : 2.42;
      const rt = reach[k] ? Math.max(0, 1 - (t - reach[k]) / 700) : 0, rr = rt > 0 ? Math.sin((1 - rt) * Math.PI) : 0;
      a.parts.forEach((p, sd) => { const s = sd ? 1 : -1, back = (k === 1 || k === 3) ? .55 : 0;
        // 左右兩家往後坐了一點（-z），手要從牠們真正的位置伸出來
        const base = (along, dist, y) => { const v = V(k, along, dist, y); if (back) v.z -= back * (1 - Math.min(1, (2.42 - dist) / .9)); return v; };
        const sh = base(s * .4, sd0 - .36, MJT + .3), pw0 = base(s * .6, HDA + .16, MJT + .11);
        let pw = pw0; if (sd && rr > 0) pw = pw0.clone().lerp(new T.Vector3(mjLastPos[0], MJT + .16, mjLastPos[1]), rr * .8).setY(MJT + .11 + rr * .12);
        const el = sh.clone().lerp(pw, .5).add(new T.Vector3(0, .07, 0));
        seg(p.up, sh, el, .13); seg(p.lo, el, pw, .12); p.paw.position.copy(pw); p.paw.scale.set(.15, .11, .16); p.paw.lookAt(sh.x, pw.y, sh.z); });
    }
  }
  const HDA = 9 * .12 + .16 / 2 + .012 + .16 + .03 + .16 / 2 + .086 / 2 + .04; // 手牌那排到桌子中心的距離（跟 mjState 的 HD 一樣）
  function mjReach(k) { reach[k] = performance.now(); }
  function setMahjong(on) {
    on = !!on; if (on === mjOn) return; mjOn = on;
    if (on) { if (!SQ) SQ = squareTable(); S.add(SQ); TB.visible = false; if (!MG) { MG = new T.Group(); MG.add(IB, IK, FM); mjMark = mesh(new T.ConeGeometry(.045, .09, 12), matte(0xff5a3c, .4), [0, 0, 0], 1, [Math.PI, 0, 0]); mjMark.visible = false; MG.add(mjMark); } S.add(MG); }
    else { if (SQ) S.remove(SQ); if (MG) S.remove(MG); TB.visible = true; mjKey = ''; }
    if (vh && lastList) { vkey = ''; setCharsV(lastList); }
    if (on && lastList) buildArms(lastList);
    draw(performance.now());
  }
  const O = k => { const s = SEATV[k]; return [s[0] / VR, s[1] / VR]; };
  function mjState(st) {
    mjLast = st; if (!mjOn || !MG) return; const key = JSON.stringify(st); if (key === mjKey) return; mjKey = key;
    const M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), SC = new T.Vector3(1, 1, 1);
    let n = 0; const pos = [], uv = [], idx = []; const FW = TW * .86, FH = TH * .86;
    // pose: 0 立著（牌面朝那家）、1 平放牌面朝上、2 平放牌面朝下
    const put = (k, along, dist, y, pose, id, sc) => { sc = sc || 1;
      const [ox, oz] = O(k), rx = oz, rz = -ox, yaw = Math.atan2(ox, oz);
      P.set(ox * dist + rx * along, y, oz * dist + rz * along);
      E.set(pose === 1 ? -Math.PI / 2 : pose === 2 ? Math.PI / 2 : 0, yaw, 0, 'YXZ'); Q.setFromEuler(E); M4.compose(P, Q, SC.set(sc, sc, sc));
      if (n < 320) { IB.setMatrixAt(n, M4); IK.setMatrixAt(n, M4); n++; }
      if (id != null && id >= 0 && pose !== 2) { const b = pos.length / 3, c = id % 7, r = Math.floor(id / 7), u0 = c / 7, u1 = (c + 1) / 7, v0 = 1 - (r + 1) / 6, v1 = 1 - r / 6;
        for (const [x, yy, u, v] of [[-FW / 2, -FH / 2, u0, v0], [FW / 2, -FH / 2, u1, v0], [FW / 2, FH / 2, u1, v1], [-FW / 2, FH / 2, u0, v1]]) { const q = new T.Vector3(x, yy, TD / 2 + .0015).applyMatrix4(M4); pos.push(q.x, q.y, q.z); uv.push(u, v); }
        idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    };
    const flatY = MJT + TD / 2, standY = MJT + TH / 2, WD = 9 * TW + TH / 2 + .012, RS = 1.5, PW = -.2, RV = WD - TH / 2 - TH * RS / 2 - .03, MD = WD + TH + .03, HD = MD + TH / 2 + TD / 2 + .04;
    // 牌墩：從斷牌的那一墩開始往下摸；補花、補槓從尾巴拿
    const order = [0, 3, 2, 1];
    for (let d = st.head; d < st.tail; d++) { const s = ((st.brk || 0) + (d >> 1)) % 72, side = order[Math.floor(s / 18)], j = s % 18, top = !(d & 1);
      put(side, (8.5 - j) * TW, WD, flatY + (top ? TD : 0), 2, -1); }
    for (let k = 0; k < 4; k++) {
      // 牌河：每排 6 張，從那家的左邊往右、一排一排往中間
      const rv = st.rivers[k] || [];
      rv.forEach((t, i) => { const r = Math.floor(i / 6), c = i % 6; put(k, (c - 2.5) * TW * RS + PW, RV - r * (TH + .006) * RS, MJT + TD * RS / 2, 1, t, RS); });
      // 手牌立在自己面前（牌背朝桌子中間）；自己的手牌在畫面下方放大，這裡不畫；一局結束時攤開
      const rev = st.reveal && st.reveal[k], hn = rev ? rev.length : (st.hands[k] || 0), dr = st.drawn === k;
      if (k !== 0) for (let i = 0; i < hn; i++) { const last = dr && i === hn - 1; if (rev) put(k, (i - (hn - 1) / 2) * TW, HD - .03, flatY, 1, rev[i]); else put(k, (i - (hn - 1) / 2) * TW + (last ? .05 : 0), HD, standY, 0, -1); }
      let a = 1.0; for (const m of (st.melds[k] || [])) { const L = m.k === 'chi' ? [m.t, m.t + 1, m.t + 2] : (m.k === 'kong' || m.k === 'ankong') ? [m.t, m.t, m.t, m.t] : [m.t, m.t, m.t];
        L.forEach((t, i) => { put(k, a - i * TW, MD, flatY, m.k === 'ankong' && (i === 0 || i === 3) ? 2 : 1, t); }); a -= L.length * TW + .03; }
      let b = -1.0; for (const f of (st.flowers[k] || [])) { put(k, b, MD, flatY, 1, f); b += TW; }
    }
    IB.count = IK.count = n; IB.instanceMatrix.needsUpdate = IK.instanceMatrix.needsUpdate = true; IB.computeBoundingSphere(); IK.computeBoundingSphere();
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    FM.geometry.dispose(); FM.geometry = g; FM.visible = !!faceTex;
    // 最後打出的那張上面放一個紅色小箭頭
    if (st.last && st.rivers[st.last.k] && st.rivers[st.last.k].length) { const k = st.last.k, i = st.rivers[k].length - 1, r = Math.floor(i / 6), c = i % 6, [ox, oz] = O(k), RS = 1.5, WD = 9 * TW + TH / 2 + .012, along = (c - 2.5) * TW * RS - .2, dist = WD - TH / 2 - TH * RS / 2 - .03 - r * (TH + .006) * RS;
      mjLastPos = [ox * dist + oz * along, oz * dist - ox * along];
      mjMark.position.set(mjLastPos[0], MJT + .28, mjLastPos[1]); mjMark.visible = true; } else mjMark.visible = false;
    draw(performance.now());
  }
  return {
    setMahjong, mjFaces, mjState, mjReach,
    // setMode('parade', 房間) 大廳背景；setMode('table') 回牌桌
    setMode(m, n) { if (m === 'parade') { const k = n == null ? Math.floor(Math.random() * ROOMF.length) : n; if (!P || k !== pRoom) buildParade(k); } pDone = false; mode = m; draw(performance.now()); },
    setChars, setRoom, screen, setActive(k) { active = k; }, view, refit: fit,
    // 大老二牌桌整個往下移，對家頭上留位置給名牌和出的牌（Melvin 12/30）；十三支照舊
    setLook(k) { look = k == null ? -1 : k; },
    bump(k) { const c = chars[k]; if (c && c.userData) c.userData.bt = performance.now(); },
    setLayout(g) { if (!vh) return; const v = VIEWS[g] || VIEWS.ss; if (v.tz === view.tz && v.y === view.y && v.z === view.z) return; Object.assign(view, v); fit(); },
    dispose() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); R.dispose(); R.domElement.remove(); },
  };
}
