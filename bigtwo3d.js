// 大老二 3D 牌桌（醜萌版）：亂亂的房間、有桌腳的木桌、從自己座位看過去。
// 角色全是原創的醜萌怪：怪眼、大嘴、牙齒、花紋，隨機配。
// three.js（MIT）放在 vendor/，不用網路；第一次打開遊戲才載入。
// 角色版權：招財貓機長、10 隻醜萌怪（大老二）和牌桌房間的設計 © 2026 melvinpy，保留所有權利。不在 LICENSE 的非商業授權範圍內，未經作者書面同意，任何人不得使用、複製、修改或改作。詳見 NOTICE.md。
import * as T from './vendor/three.module.min.js';

export const SPECIES = ['獨眼怪', '大嘴怪', '三眼怪', '大小眼怪', '大鼻怪', '刺毛怪', '觸角怪', '香菇怪', '眼柱怪', '長牙怪'];
const BODY = [0xe0a530, 0x9cc94a, 0x3fa7a0, 0x8b6bb8, 0xe88b7a, 0x7f93a8, 0x9a944a, 0xc0603e, 0xc79aa6, 0x5d8fd6, 0xd4c25a];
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
function mesh(g, m, p, s, r) { const o = new T.Mesh(g, m); if (p) o.position.set(...p); if (s != null) typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(...s); if (r) o.rotation.set(...r); o.castShadow = true; o.receiveShadow = true; return o; }

// 身體花紋：斑點、條紋、補丁或素色
function patternTex(R, base) {
  const kind = Math.floor(R() * 4), pc = PAT[Math.floor(R() * PAT.length)];
  return canvasTex(256, 128, (x, w, h) => {
    x.fillStyle = hex(base); x.fillRect(0, 0, w, h);
    x.fillStyle = pc;
    if (kind == 0) for (let i = 0; i < 26; i++) { x.beginPath(); x.arc(R() * w, R() * h, 4 + R() * 9, 0, 7); x.fill(); }
    if (kind == 1) for (let i = 0; i < 9; i++) x.fillRect(0, i * 15 + 4, w, 6);
    if (kind == 2) for (let i = 0; i < 6; i++) { x.fillStyle = PAT[Math.floor(R() * PAT.length)]; x.fillRect(R() * w, R() * h, 14 + R() * 30, 12 + R() * 22); }
  });
}

// 一顆眼睛：白眼球＋亂看的黑眼珠＋下垂的眼皮
function eye(par, x, y, z, r, R, lidM, opts = {}) {
  const g = new T.Group(); g.position.set(x, y, z); par.add(g);
  g.add(mesh(G.sph, matte(0xfbf7ee, .25), [0, 0, 0], r));
  const a = R() * Math.PI * 2, d = r * (.25 + R() * .3);
  g.add(mesh(G.sphL, matte(0x15100c, .15), [Math.cos(a) * d, Math.sin(a) * d * .7, r * .82], [r * .42, r * .42, r * .25]));
  g.add(mesh(G.sphL, new T.MeshBasicMaterial({ color: 0xffffff }), [Math.cos(a) * d + r * .12, Math.sin(a) * d * .7 + r * .14, r * .98], r * .1));
  if (!opts.noLid) g.add(mesh(G.hemi, lidM, [0, 0, 0], r * 1.08, [-.55 - R() * .5, 0, (R() - .5) * .5]));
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
export function makeChar(seed, type, opt = {}) { // opt.run：站著、有會動的手腳（大廳跑步用）
  const run = !!opt.run;
  const R = rng(seed), pk = a => a[Math.floor(R() * a.length)];
  const base = pk(BODY), map = patternTex(R, base);
  const fur = fuzz(base, map), plain = fuzz(base), dark = fuzz(new T.Color(base).multiplyScalar(.7).getHex());
  const g = new T.Group();
  // 豆子形身體（頭身一體），有時候歪一邊
  const tall = .7 + R() * .25, wide = .55 + R() * .15;
  g.add(mesh(G.sph, fur, [0, tall, 0], [wide, tall, wide * .9], [0, 0, (R() - .5) * .15]));
  if (R() < .4) g.add(mesh(G.sph, fur, [(R() - .5) * .5, tall * 1.6, -.1], [.22, .18, .2])); // 頭上一個腫包
  // 短腿（一長一短）
  const LL = [.12 + R() * .06, .12 + R() * .06];
  if (!run) for (const s of [-1, 1]) { const L = LL[(s + 1) / 2]; g.add(mesh(G.cap, plain, [s * wide * .55, .14, .28], [L, .13, L], [Math.PI / 2, 0, 0])); g.add(mesh(G.sph, dark, [s * wide * .55, .12, .46], [L * 1.2, L, L * 1.1])); }
  const fz = wide * .9, top = tall * 2, face = new T.Group(); face.position.set(0, tall * 1.15, 0); g.add(face);
  // 臉上一點的 z：貼著身體表面
  const fy = y => y * tall * .85, Z = y => fz * Math.sqrt(Math.max(.05, 1 - ((y * .85 + .15) ** 2)));
  const lid = plain;
  if (type == 0) { eye(face, 0, fy(.3), Z(.3) * .85, .26, R, lid); mouth(face, fy(-.3), Z(-.3), .2, R, { teeth: 1 }); }
  if (type == 1) { eye(face, -.26, fy(.42), Z(.42) * .92, .09, R, lid); eye(face, .27, fy(.45), Z(.45) * .92, .08, R, lid); mouth(face, fy(-.08), Z(-.08), .42, R, { open: .5, teeth: 4 }); }
  if (type == 2) { eye(face, -.24, fy(.3), Z(.3) * .9, .1, R, lid); eye(face, 0, fy(.45), Z(.45) * .9, .14, R, lid); eye(face, .25, fy(.28), Z(.28) * .9, .08, R, lid); mouth(face, fy(-.22), Z(-.22), .22, R, {}); }
  if (type == 3) { eye(face, -.2, fy(.3), Z(.3) * .9, .17, R, lid, { noLid: true }); eye(face, .22, fy(.38), Z(.38) * .9, .08, R, lid); mouth(face, fy(-.22), Z(-.22), .24, R, { tongue: true, teeth: 2 }); }
  if (type == 4) { eye(face, -.18, fy(.42), Z(.42) * .9, .09, R, lid); eye(face, .18, fy(.42), Z(.42) * .9, .09, R, lid); face.add(mesh(G.sph, fuzz(0xe07a6a), [0, fy(.12), Z(.12) * 1.02], [.17, .14, .15])); mouth(face, fy(-.25), Z(-.25), .2, R, { teeth: 2 }); }
  if (type == 5) { eye(face, -.2, fy(.32), Z(.32) * .9, .11, R, lid); eye(face, .2, fy(.32), Z(.32) * .9, .11, R, lid); mouth(face, fy(-.2), Z(-.2), .22, R, { teeth: 2, open: .3 });
    for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 2.2, h = .2 + R() * .15; g.add(mesh(G.cone, dark, [Math.sin(a) * wide * .6, top - .04 - Math.abs(a) * .12, -.05], [.07, h, .07], [(R() - .5) * .4, 0, -a * .6])); } }
  if (type == 6) { eye(face, -.2, fy(.34), Z(.34) * .9, .12, R, lid); eye(face, .18, fy(.3), Z(.3) * .9, .1, R, lid); mouth(face, fy(-.22), Z(-.22), .26, R, { under: true, teeth: 1 });
    const bc = matte(pk([0xff5a5a, 0xffd23a, 0x6ad1ff, 0xb3ff6a]), .4);
    for (const s of [-1, 1]) { const tilt = s * (.3 + R() * .3); g.add(mesh(G.cyl, matte(0x2a2420), [s * .12, top + .12, 0], [.018, .4, .018], [0, 0, -tilt])); g.add(mesh(G.sph, bc, [s * .12 + Math.sin(tilt) * .2, top + .12 + Math.cos(tilt) * .2, 0], .07)); } }
  if (type == 7) { eye(face, -.18, fy(.22), Z(.22) * .9, .1, R, lid); eye(face, .2, fy(.24), Z(.24) * .9, .1, R, lid); mouth(face, fy(-.28), Z(-.28), .2, R, { teeth: 2 });
    const capM = matte(pk([0xd83a2a, 0x8b5a3a, 0x7a4fb0]), .7); g.add(mesh(G.hemi, capM, [0, top - .22, 0], [wide * 1.3, .45, wide * 1.2], [0, 0, (R() - .5) * .3]));
    for (let i = 0; i < 6; i++) { const a = R() * Math.PI * 2, rr = .3 + R() * .5; g.add(mesh(G.sphL, matte(0xfff6e0), [Math.cos(a) * wide * 1.3 * rr, top - .22 + .45 * Math.sqrt(1 - rr * rr), Math.sin(a) * wide * 1.2 * rr], [.08, .03, .08])); } }
  if (type == 8) { for (const s of [-1, 1]) { const h = .22 + R() * .15; g.add(mesh(G.cyl, plain, [s * .2, top + h / 2 - .08, .05], [.045, h, .045], [0, 0, -s * .25])); eye(g, s * (.2 + h * .25), top + h - .06, .08, .11, R, lid); }
    mouth(face, fy(.05), Z(.05), .3, R, { open: .45, teeth: 3 }); }
  if (type == 9) { eye(face, -.2, fy(.4), Z(.4) * .9, .1, R, lid); eye(face, .2, fy(.36), Z(.36) * .9, .12, R, lid);
    const m = mouth(face, fy(-.1), Z(-.1), .28, R, { teeth: 0, open: .22 }); const tw = matte(0xfffbea, .3);
    for (const s of [-1, 1]) m.add(mesh(G.cone, tw, [s * .16, -.13, .06], [.05, .2, .05], [Math.PI, 0, 0])); }
  // 歪歪的耳朵（隨機有沒有）
  if (type != 5 && type != 7 && type != 8 && R() < .55) for (const s of [-1, 1]) g.add(mesh(G.sph, dark, [s * wide * .95, tall * 1.45, -.05], [.08 + R() * .06, .16 + R() * .1, .06], [0, 0, s * (.3 + R() * .8)]));
  // 小配件：OK 繃、領結、一隻襪子
  const acc = Math.floor(R() * 4);
  if (acc == 1) g.add(mesh(G.box, matte(0xf0c79a, .8), [wide * .4, tall * 1.6, fz * .6], [.18, .06, .02], [-.5, .3, .6]));
  if (acc == 2) { const bc = matte(pk([0xff4f6d, 0x34c0ff, 0xffd23a]), .6); for (const s of [-1, 1]) g.add(mesh(G.cone, bc, [s * .07, tall * .55, fz * .97], [.06, .1, .04], [0, 0, s * Math.PI / 2])); g.add(mesh(G.sph, bc, [0, tall * .55, fz], .035)); }
  if (acc == 3 && !run) g.add(mesh(G.cyl, matte(pk([0xffffff, 0xff7a5a, 0x7ad1a0]), .9), [-wide * .55, .14, .38], [.15, .18, .15], [Math.PI / 2, 0, 0]));
  if (run) return runRig(g, { wide, tall, fz, top, plain, dark, LL, type });
  // 手：粗短，在胸前拿牌（牌背朝外）
  const cards = new T.Group(); cards.position.set(0, tall * .62, fz * .98); g.add(cards);
  const cb = backMat(), cw = matte(0xffffff, .6);
  for (let i = -1; i <= 1; i++) { const k = new T.Group(); k.rotation.set(-.3, 0, i * .32); k.position.set(i * .04, 0, i * .005);
    k.add(mesh(new T.BoxGeometry(.2, .28, .012), cw, [0, .12, 0])); k.add(mesh(new T.BoxGeometry(.17, .25, .014), cb, [0, .12, .002])); cards.add(k); }
  for (const s of [-1, 1]) { g.add(mesh(G.cap, plain, [s * wide * .8, tall * .75, fz * .5], [.09, .14, .09], [1.0, 0, s * .7])); g.add(mesh(G.sph, dark, [s * .13, tall * .64, fz * 1.02], .085)); }
  g.userData = { type, top: top + .3 };
  return g;
}

// 站著跑的醜萌怪：身體抬高，下面兩隻會跨步的腿、兩邊會甩的手（各自有關節，繞肩膀／屁股轉）
function runRig(g, o) {
  const { wide, tall, plain, dark, LL } = o, legH = .3, root = new T.Group(), body = new T.Group();
  while (g.children.length) body.add(g.children[0]);
  body.position.y = legH; root.add(body);
  const legs = [], arms = [];
  [-1, 1].forEach((s, i) => { const L = LL[i], hip = new T.Group(); hip.position.set(s * wide * .45, legH + .1, 0); root.add(hip);
    hip.add(mesh(G.cap, plain, [0, -.2, 0], [L, .2, L])); hip.add(mesh(G.sph, dark, [0, -.38, .07], [L * 1.25, L * .85, L * 1.5])); legs.push(hip);
    const sh = new T.Group(); sh.position.set(s * wide * .9, legH + tall * .95, 0); body.add(sh);
    const arm = new T.Group(); arm.rotation.z = s * .5; sh.add(arm);
    arm.add(mesh(G.cap, plain, [0, -.18, 0], [.11, .17, .11])); arm.add(mesh(G.sph, dark, [0, -.37, 0], .11)); arms.push(sh); });
  root.userData = { type: o.type, top: o.top + .3 + legH, legs, arms, body, legH };
  return root;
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
const SEAT = [[0, 2.0], [1.52, -.85], [0, -1.85], [-1.52, -.85]];
export function createTable(host, opts = {}) {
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
  // ---- 大廳：10 隻醜萌怪一起跑，隨機跌倒、滑倒、轉圈、跳 ----
  let mode = 'table', P = null, pRoom = -1, runners = [], pLast = 0;
  const LANES = [-.6, -1.8, -3.0];
  const halfW = z => Math.tan(camP.fov * Math.PI / 360) * (camP.position.z - z) * camP.aspect;
  function respawn(r, first) { const hw = halfW(r.z); r.x = first ? -hw - 1 + Math.random() * (2 * hw + 2) : -hw - .6 - Math.random() * 2;
    r.v = .55 + Math.random() * .5; r.next = 1 + Math.random() * 4; r.ev = null; }
  function buildParade(n) {
    P = new T.Scene(); P.background = new T.Color(0x2a2a2a); lights(P); ROOMF[n](P); pRoom = n; runners = [];
    for (let i = 0; i < 10; i++) { const w = new T.Group(), c = makeChar(i * 31 + 7 + Math.floor(Math.random() * 9999), i, { run: true });
      c.rotation.y = Math.PI / 2 - .9; w.add(c); const z = LANES[i % 3] + (Math.random() - .5) * .3, sc = .5;
      w.scale.setScalar(sc); P.add(w); const r = { w, c, z, ph: Math.random() * 7 }; w.position.z = z; respawn(r, true); runners.push(r); }
  }
  const EV = [['trip', 1.7], ['slip', 1.5], ['spin', 1.1], ['hop', .8], ['roll', 1]];
  function stepParade(t) {
    const dt = Math.min(.05, pLast ? (t - pLast) / 1000 : 0); pLast = t;
    for (const r of runners) { const { w, c } = r; let y = 0, rz = 0, sway = 0, spin = 0, vx = r.v;
      if (!r.ev) { r.next -= dt; if (r.next <= 0) { const e = EV[Math.floor(Math.random() * EV.length)]; r.ev = e[0]; r.d = e[1]; r.t = 0; } }
      if (r.ev) { r.t += dt; const k = r.t / r.d;
        if (r.ev === 'trip') { // 往前撲倒、趴一下、爬起來
          if (k < .15) { rz = -k / .15 * 1.5; vx = r.v * 1.6; } else if (k < .7) { rz = -1.5 + Math.sin(r.t * 18) * .04; vx = r.v * Math.max(0, 1 - (k - .15) * 5); } else { const u = (k - .7) / .3; rz = -1.5 * (1 - u); y = Math.sin(u * Math.PI) * .35; vx = 0; } }
        else if (r.ev === 'slip') { // 腳一滑往後摔
          if (k < .15) { rz = k / .15 * 1.35; y = Math.sin(k / .15 * Math.PI) * .3; vx = r.v * 1.8; } else if (k < .7) { rz = 1.35; vx = r.v * Math.max(0, 1.2 - (k - .15) * 4); } else { const u = (k - .7) / .3; rz = 1.35 * (1 - u); y = Math.sin(u * Math.PI) * .3; vx = 0; } }
        else if (r.ev === 'spin') { spin = k * Math.PI * 4; vx = r.v * .3; y = Math.abs(Math.sin(k * Math.PI * 4)) * .08; }
        else if (r.ev === 'hop') { y = Math.sin(k * Math.PI) * 1.1; vx = r.v * 1.5; }
        else if (r.ev === 'roll') { rz = -k * Math.PI * 2; y = Math.sin(k * Math.PI) * .45; vx = r.v * 1.7; }
        if (r.t >= r.d) { r.ev = null; r.next = 1.5 + Math.random() * 5; } }
      const U = c.userData, fall = r.ev === 'trip' || r.ev === 'slip' || r.ev === 'roll';
      if (!r.ev) { r.ph += dt * r.v * 9; y = Math.abs(Math.cos(r.ph)) * .1; U.body.rotation.x = .22; // 跑：身體前傾，腳輪流跨、手前後甩
        const a = Math.sin(r.ph);
        U.legs[0].rotation.x = a * .95; U.legs[1].rotation.x = -a * .95;
        U.arms[0].rotation.x = -a * 1.1; U.arms[1].rotation.x = a * 1.1;
        U.body.rotation.z = Math.sin(r.ph) * .08; }
      else if (fall) { const f = r.t * 26; // 跌倒：手腳亂揮
        U.legs[0].rotation.x = Math.sin(f) * 1.1; U.legs[1].rotation.x = Math.sin(f + 2) * 1.1;
        U.arms[0].rotation.x = -2.2 + Math.sin(f * 1.3) * .8; U.arms[1].rotation.x = -2.2 + Math.sin(f * 1.3 + 1.5) * .8; U.body.rotation.z = 0; U.body.rotation.x = 0; }
      else if (r.ev === 'spin') { U.arms[0].rotation.x = U.arms[1].rotation.x = -1.4; U.legs[0].rotation.x = Math.sin(r.t * 20) * .5; U.legs[1].rotation.x = -U.legs[0].rotation.x; }
      else if (r.ev === 'hop') { U.arms[0].rotation.x = U.arms[1].rotation.x = -2.6; U.legs[0].rotation.x = .6; U.legs[1].rotation.x = -.6; }
      r.x += vx * dt; if (r.x > halfW(r.z) + .8) respawn(r);
      w.position.set(r.x, y, r.z); w.rotation.z = rz; c.rotation.x = sway; c.rotation.y = Math.PI / 2 - .9 + spin; }
  }
  S.add(table());
  let roomG = null, roomN = -1;
  function setRoom(n) { // 換房間：牆、地板、擺設和椅子顏色一起換
    n = Math.max(0, Math.min(ROOMF.length - 1, n | 0)); if (n === roomN) return; roomN = n;
    if (roomG) S.remove(roomG); // 不釋放材質：有些材質和桌子共用
    roomG = new T.Group(); ROOMF[n](roomG);
    for (let k = 0; k < 4; k++) { const ch = chair(CHAIRS[n][k]); ch.position.set(SEAT[k][0] * 1.08, 0, SEAT[k][1] * 1.08); ch.lookAt(0, 0, 0); roomG.add(ch); }
    S.add(roomG); if (W > 1) draw(performance.now());
  }

  const chars = [null, null, null, null];
  let W = 1, H = 1, active = -1, raf = 0, last = 0, alive = true;
  const view = { y: 4.5, z: 3.5, ty: .9, tz: -.95 };
  function fit() {
    W = host.clientWidth || 1; H = host.clientHeight || 1; R.setSize(W, H, false); cam.aspect = W / H;
    // 鏡頭在自己座位後上方：近的是自己的椅背和背影，桌子和其他人在前面
    cam.fov = cam.aspect > .8 ? 52 : 66;
    cam.position.set(0, view.y, view.z); cam.lookAt(0, view.ty, view.tz); cam.updateProjectionMatrix();
    camP.aspect = cam.aspect; camP.fov = cam.aspect > .8 ? 44 : 60; camP.position.set(0, 1.9, 5.4); camP.lookAt(0, 1.15, -2.2); camP.updateProjectionMatrix();
    draw(performance.now());
  }
  function setChars(list) { // list[k] = {seed, type}；k=0 是自己
    for (let k = 0; k < 4; k++) {
      if (chars[k]) { S.remove(chars[k]); chars[k] = null; }
      const v = list[k]; if (!v) continue;
      const c = makeChar(v.seed, v.type); c.position.set(SEAT[k][0] * 1.08, .66, SEAT[k][1] * 1.08);
      c.lookAt(0, .66, 0); if (k == 1 || k == 3) c.rotateY(k == 1 ? .3 : -.3); // 兩邊的稍微轉向鏡頭
      c.scale.setScalar(k ? 1.12 : 1.0); c.userData.sc = k ? 1.12 : 1.0; chars[k] = c; S.add(c);
    }
    draw(performance.now());
  }
  function draw(t) {
    if (mode === 'parade' && P) { stepParade(t); R.render(P, camP); return; }
    for (let k = 0; k < 4; k++) { const c = chars[k]; if (!c) continue;
      const on = k === active, ph = t / 1000 * (on ? 5 : 1.6) + k * 1.3;
      c.position.y = .66 + (on ? Math.abs(Math.sin(ph)) * .12 : 0);
      c.scale.y = c.userData.sc * (1 + Math.sin(ph) * .02);
    }
    R.render(S, cam);
  }
  function loop(t) { if (!alive) return; raf = requestAnimationFrame(loop); if (t - last < 33) return; last = t; if (!document.hidden && host.isConnected && host.clientWidth > 0) draw(t); }
  raf = requestAnimationFrame(loop);
  setRoom(rv);
  const ro = new ResizeObserver(fit); ro.observe(host); fit();
  // 3D 位置換成畫面座標（給 HTML 名牌用）
  function screen(k, part) { const v = new T.Vector3(); const c = chars[k];
    if (part === 'head' && c) { c.getWorldPosition(v); v.y += c.userData.top * c.userData.sc + .15; } else if (part === 'center') v.set(0, 1.09, -.1); else v.set(SEAT[k][0] * 1.1, part === 'foot' ? 0 : .7, SEAT[k][1] * 1.1);
    v.project(cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H }; }
  return {
    // setMode('parade', 房間) 大廳跑步動畫；setMode('table') 回牌桌
    setMode(m, n) { if (m === 'parade') { const k = n == null ? Math.floor(Math.random() * ROOMF.length) : n; if (!P || k !== pRoom) buildParade(k); pLast = 0; } mode = m; draw(performance.now()); },
    setChars, setRoom, screen, setActive(k) { active = k; }, view, refit: fit,
    dispose() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); R.dispose(); R.domElement.remove(); },
  };
}
