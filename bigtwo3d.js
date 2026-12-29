// 大老二 3D 牌桌：暖色房間、圓木桌、四張椅子、坐在椅子上的絨毛角色。
// three.js（MIT）放在 vendor/，不用網路；第一次打開遊戲才載入。
import * as T from './vendor/three.module.min.js';

const SPN = ['貓', '狗', '熊', '兔', '貓熊', '狐狸', '倉鼠', '綿羊'];
const PAL = [0xf6e7d2, 0xeed2ae, 0xd9a877, 0xb88a66, 0xcfc8c0, 0xfffaf2, 0xf7cdb3, 0xe9c9a3, 0xf3d9e0, 0xd8e4f0];
const ACC = [0xff7a7a, 0xffc24a, 0x7fb6ff, 0x7fd1a6, 0xff9fc6, 0xb69cff];

function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const lighten = (c, k) => new T.Color(c).lerp(new T.Color(0xffffff), k);

// 絨毛材質：sheen 讓表面像短毛布
function plush(c) { return new T.MeshPhysicalMaterial({ color: c, roughness: .92, sheen: 1, sheenRoughness: .55, sheenColor: lighten(c, .55) }); }
function matte(c, r = .7) { return new T.MeshStandardMaterial({ color: c, roughness: r }); }

const G = {
  sph: new T.SphereGeometry(1, 32, 24),
  sphL: new T.SphereGeometry(1, 16, 12),
  cap: new T.CapsuleGeometry(1, 1, 8, 16),
  cone: new T.ConeGeometry(1, 1, 24, 1),
  cyl: new T.CylinderGeometry(1, 1, 1, 40),
  tor: new T.TorusGeometry(1, .18, 10, 24, Math.PI),
};
function mesh(g, m, p, s, r) { const o = new T.Mesh(g, m); if (p) o.position.set(...p); if (s) typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(...s); if (r) o.rotation.set(...r); o.castShadow = true; o.receiveShadow = true; return o; }

// ---------- 角色 ----------
// 頭大身體小（Q 版），坐姿，兩手在胸前拿三張牌
export function makeChar(seed, sp) {
  const R = rng(seed), pk = a => a[Math.floor(R() * a.length)];
  let c = pk(PAL);
  if (sp == 1 || sp == 2) c = pk([0xd9a877, 0xb88a66, 0xeed2ae, 0xe9c9a3]);
  if (sp == 4) c = 0xfffaf2;
  if (sp == 5) c = pk([0xf2a26b, 0xeb9460]);
  if (sp == 6) c = pk([0xf7cdb3, 0xf2c79a, 0xe9c9a3]);
  if (sp == 7) c = pk([0xf7cdb3, 0xf0dcc8]);
  const fur = plush(c), cream = plush(0xfff6ea), dark = plush(0x3a3430), pink = matte(0xffa3b5, .8);
  const ink = new T.MeshStandardMaterial({ color: 0x241a16, roughness: .25, metalness: 0 });
  const shine = new T.MeshBasicMaterial({ color: 0xffffff });
  const blush = new T.MeshBasicMaterial({ color: 0xff8fa3, transparent: true, opacity: .45, depthWrite: false });
  const acc = pk(ACC), accM = plush(acc), eyeK = Math.floor(R() * 3), accK = Math.floor(R() * 4);
  const limb = sp == 4 ? dark : fur;
  const g = new T.Group();

  // 身體（坐著，稍微圓胖）
  g.add(mesh(G.sph, fur, [0, .42, 0], [.42, .4, .38]));
  if (sp == 5 || sp == 6 || sp == 3) g.add(mesh(G.sph, cream, [0, .4, .2], [.27, .27, .2]));
  if (sp == 7) for (const [x, y, z] of [[-.25, .45, .05], [.25, .45, .05], [0, .55, .12], [-.15, .3, .2], [.15, .3, .2], [0, .62, -.1]]) g.add(mesh(G.sph, plush(0xfffbf2), [x, y, z], .2));
  // 腿往前伸、腳底
  for (const s of [-1, 1]) {
    g.add(mesh(G.cap, limb, [s * .2, .14, .24], [.12, .12, .12], [Math.PI / 2, 0, 0]));
    g.add(mesh(G.sph, sp == 4 ? dark : fur, [s * .21, .14, .4], [.14, .13, .1]));
    g.add(mesh(G.sph, sp == 4 ? plush(0x5a524c) : pink, [s * .21, .14, .49], [.07, .07, .02]));
  }
  // 頭
  const head = new T.Group(); head.position.set(0, 1.02, 0); g.add(head);
  head.add(mesh(G.sph, fur, [0, 0, 0], [.56, .5, .52]));
  // 耳朵
  if (sp == 0 || sp == 5) for (const s of [-1, 1]) {
    const e = mesh(G.cone, fur, [s * .3, .44, -.02], [.17, .3, .13], [0, 0, -s * .38]); head.add(e);
    head.add(mesh(G.cone, sp == 5 ? cream : pink, [s * .3, .42, .04], [.1, .2, .06], [0, 0, -s * .38]));
  }
  if (sp == 2 || sp == 4) for (const s of [-1, 1]) { head.add(mesh(G.sph, sp == 4 ? dark : fur, [s * .38, .36, -.05], [.17, .17, .1])); if (sp == 2) head.add(mesh(G.sph, cream, [s * .38, .36, .03], [.09, .09, .04])); }
  if (sp == 3) for (const s of [-1, 1]) { head.add(mesh(G.cap, fur, [s * .17, .72, -.05], [.1, .26, .08], [0, 0, -s * .14])); head.add(mesh(G.cap, pink, [s * .17, .72, .02], [.05, .2, .03], [0, 0, -s * .14])); }
  if (sp == 1) for (const s of [-1, 1]) head.add(mesh(G.sph, plush(new T.Color(c).multiplyScalar(.72)), [s * .5, .02, .02], [.13, .3, .16], [0, 0, s * .25]));
  if (sp == 6) for (const s of [-1, 1]) { head.add(mesh(G.sph, fur, [s * .33, .4, 0], [.12, .12, .07])); head.add(mesh(G.sph, pink, [s * .33, .4, .05], [.07, .07, .03])); }
  if (sp == 7) for (const [x, y] of [[-.38, .28], [-.2, .43], [0, .48], [.2, .43], [.38, .28], [-.48, .05], [.48, .05]]) head.add(mesh(G.sph, plush(0xfffbf2), [x, y, -.02], .17));
  // 臉部的淺色口鼻
  if (sp == 1 || sp == 2 || sp == 5) head.add(mesh(G.sph, cream, [0, -.14, .38], [.2, .14, .14]));
  if (sp == 6) for (const s of [-1, 1]) head.add(mesh(G.sph, cream, [s * .26, -.12, .34], [.17, .14, .14]));
  if (sp == 4) for (const s of [-1, 1]) head.add(mesh(G.sph, dark, [s * .2, .0, .45], [.12, .15, .06], [0, 0, s * .5]));
  // 眼睛：大圓眼（有亮點）、笑眼、瞇眼
  for (const s of [-1, 1]) {
    if (eyeK == 0) {
      head.add(mesh(G.sphL, ink, [s * .2, .0, .46], [.09, .11, .05]));
      head.add(mesh(G.sphL, shine, [s * .2 + .03, .04, .505], [.032, .036, .012]));
      head.add(mesh(G.sphL, shine, [s * .2 - .025, -.045, .505], [.014, .016, .01]));
    } else {
      const t = mesh(G.tor, ink, [s * .19, .02, .49], [.07, .07, .07], [0, 0, eyeK == 1 ? 0 : Math.PI]); head.add(t);
    }
    head.add(mesh(G.sphL, blush, [s * .32, -.12, .4], [.1, .06, .03], [0, s * .5, 0]));
  }
  head.add(mesh(G.sphL, sp == 0 || sp == 3 || sp == 6 || sp == 7 ? pink : ink, [0, -.1, .52], [.045, .035, .03]));
  head.add(mesh(G.tor, ink, [0, -.17, .5], [.04, .04, .04], [0, 0, Math.PI]));
  // 配件
  if (accK == 1) g.add(mesh(new T.TorusGeometry(.34, .08, 12, 32), accM, [0, .74, 0], [1, 1, .9], [Math.PI / 2, 0, 0]));
  if (accK == 2) { head.add(mesh(new T.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), accM, [0, .2, -.02], [.55, .42, .53], [-.18, 0, 0])); head.add(mesh(G.cyl, plush(0xffffff), [0, .2, -.02], [.56, .07, .54], [-.18, 0, 0])); head.add(mesh(G.sph, plush(0xffffff), [0, .63, -.1], .1)); }
  if (accK == 3) { for (const s of [-1, 1]) head.add(mesh(G.cone, accM, [.28 + s * .09, .42, .1], [.07, .13, .05], [0, 0, s * Math.PI / 2])); head.add(mesh(G.sph, accM, [.28, .42, .1], .045)); }
  // 手臂往前，拿牌
  const cards = new T.Group(); cards.position.set(0, .46, .5); g.add(cards);
  const cb = new T.MeshStandardMaterial({ color: 0xe6261f, roughness: .6 }), cw = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .6 });
  for (let i = -1; i <= 1; i++) { const k = new T.Group(); k.rotation.set(-.25, 0, i * .32); k.position.set(i * .04, 0, i * .005);
    k.add(mesh(new T.BoxGeometry(.2, .28, .012), cw, [0, .12, 0])); k.add(mesh(new T.BoxGeometry(.17, .25, .014), cb, [0, .12, .002])); cards.add(k); }
  for (const s of [-1, 1]) { g.add(mesh(G.cap, limb, [s * .24, .56, .3], [.1, .12, .1], [1.25, 0, s * .45])); g.add(mesh(G.sph, limb, [s * .14, .5, .5], [.1, .1, .1])); }
  g.userData = { head, sp };
  return g;
}

// ---------- 家具 ----------
function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
function floorTex() { return canvasTex(512, 512, (x, w, h) => { const n = 8, pw = w / n; for (let i = 0; i < n; i++) { const l = 52 + ((i * 37) % 9); x.fillStyle = `hsl(28,42%,${l}%)`; x.fillRect(i * pw, 0, pw, h); x.fillStyle = 'rgba(60,35,15,.35)'; x.fillRect(i * pw, 0, 2, h); const cut = ((i * 173) % 400) + 40; x.fillRect(i * pw, cut, pw, 2); for (let k = 0; k < 14; k++) { x.strokeStyle = 'rgba(90,55,25,.08)'; x.beginPath(); const xx = i * pw + Math.random() * pw; x.moveTo(xx, 0); x.lineTo(xx + (Math.random() - .5) * 8, h); x.stroke(); } } }); }
function rugTex() { return canvasTex(512, 512, (x, w) => { const c = w / 2; const rings = [[250, '#e9d8bb'], [236, '#c9a57a'], [228, '#ecdcc2'], [160, '#e3cfae'], [154, '#ecdcc2']]; for (const [r, col] of rings) { x.fillStyle = col; x.beginPath(); x.arc(c, c, r, 0, 7); x.fill(); } }); }
function feltTex() { return canvasTex(512, 512, (x, w) => { const g = x.createRadialGradient(w / 2, w / 2, 20, w / 2, w / 2, w / 2); g.addColorStop(0, '#3fae76'); g.addColorStop(1, '#1f7a4c'); x.fillStyle = g; x.fillRect(0, 0, w, w); x.strokeStyle = 'rgba(255,240,200,.35)'; x.lineWidth = 6; x.beginPath(); x.arc(w / 2, w / 2, w / 2 - 34, 0, 7); x.stroke(); }); }

function table() {
  const g = new T.Group(), wood = matte(0xa86f43, .55), woodD = matte(0x7a4a2a, .6);
  g.add(mesh(G.cyl, wood, [0, .98, 0], [1.78, .14, 1.78]));
  const rim = mesh(new T.TorusGeometry(1.75, .1, 16, 80), wood, [0, 1.05, 0], 1, [Math.PI / 2, 0, 0]); g.add(rim);
  const felt = mesh(new T.CircleGeometry(1.6, 64), new T.MeshStandardMaterial({ map: feltTex(), roughness: 1 }), [0, 1.056, 0], 1, [-Math.PI / 2, 0, 0]); g.add(felt);
  g.add(mesh(G.cyl, woodD, [0, .5, 0], [.28, .9, .28]));
  g.add(mesh(G.cyl, woodD, [0, .05, 0], [.9, .1, .9]));
  return g;
}
function chair(cushion) {
  const g = new T.Group(), wood = matte(0xc08a5a, .55);
  g.add(mesh(G.cyl, wood, [0, .62, 0], [.62, .1, .58]));
  g.add(mesh(G.sph, plush(cushion), [0, .7, 0], [.56, .1, .52]));
  for (const [x, z] of [[-.4, -.38], [.4, -.38], [-.4, .38], [.4, .38]]) g.add(mesh(G.cyl, wood, [x, .3, z], [.05, .6, .05]));
  const back = mesh(G.cap, wood, [0, 1.25, -.5], [.12, .5, .12], [0, 0, Math.PI / 2]); back.scale.set(.18, .55, .1); g.add(back);
  for (const x of [-.42, .42]) g.add(mesh(G.cyl, wood, [x, 1, -.5], [.045, .8, .045]));
  return g;
}
function plant() {
  const g = new T.Group();
  g.add(mesh(G.cyl, matte(0xe6d6c0), [0, .35, 0], [.38, .7, .38]));
  g.add(mesh(G.cyl, matte(0x4a3424), [0, .71, 0], [.34, .02, .34]));
  const leaf = plush(0x5c9a52), leaf2 = plush(0x7bb86a), R = rng(7);
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, h = .9 + R() * 1.1, r = .2 + R() * .35;
    g.add(mesh(G.sph, i % 2 ? leaf : leaf2, [Math.cos(a) * r, h, Math.sin(a) * r], [.26, .1, .14], [R() * .6, a, .5])); }
  g.add(mesh(G.cyl, matte(0x4f7a3f), [0, 1, 0], [.03, .7, .03]));
  return g;
}
function lamp(scene) {
  const g = new T.Group();
  g.add(mesh(G.cyl, matte(0x5a4130), [0, .04, 0], [.35, .08, .35]));
  g.add(mesh(G.cyl, matte(0x5a4130), [0, 1.4, 0], [.035, 2.8, .035]));
  const shade = mesh(new T.CylinderGeometry(.32, .52, .55, 32, 1, true), new T.MeshStandardMaterial({ color: 0xfff1d0, emissive: 0xffd48a, emissiveIntensity: .9, side: T.DoubleSide, roughness: 1 }), [0, 2.85, 0]);
  shade.castShadow = false; g.add(shade);
  const pl = new T.PointLight(0xffc27a, 6, 9, 1.6); pl.position.set(0, 2.75, 0); g.add(pl);
  return g;
}

// ---------- 場景 ----------
// 座位：k=0 是自己（靠鏡頭，不畫），1 右、2 對面、3 左
const SEAT = [[0, 2.45], [2.45, 0], [0, -2.45], [-2.45, 0]];
export function createTable(host) {
  const R = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.outputColorSpace = T.SRGBColorSpace;
  R.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  host.appendChild(R.domElement);
  const S = new T.Scene(); S.background = new T.Color(0x3b2a1d); 
  const cam = new T.PerspectiveCamera(36, 1, .1, 60);

  S.add(new T.HemisphereLight(0xfff1dc, 0x6b4a30, 1.5));
  const sun = new T.DirectionalLight(0xffe2b8, 2.2); sun.position.set(3, 9, 5); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.camera.left = -6; sun.shadow.camera.right = 6; sun.shadow.camera.top = 6; sun.shadow.camera.bottom = -6; sun.shadow.radius = 6; sun.shadow.bias = -.0005;
  S.add(sun);
  const top = new T.SpotLight(0xffe0b0, 30, 14, .7, .6, 1.4); top.position.set(0, 7, 0); top.target.position.set(0, 1, 0); S.add(top, top.target);

  const ft = floorTex(); ft.wrapS = ft.wrapT = T.RepeatWrapping; ft.repeat.set(4, 4);
  const floor = mesh(new T.PlaneGeometry(30, 30), new T.MeshStandardMaterial({ map: ft, roughness: .8 }), [0, 0, 0], 1, [-Math.PI / 2, 0, 0]); floor.castShadow = false; S.add(floor);
  const rug = mesh(new T.CircleGeometry(4.2, 64), new T.MeshStandardMaterial({ map: rugTex(), roughness: 1 }), [0, .01, 0], 1, [-Math.PI / 2, 0, 0]); rug.castShadow = false; S.add(rug);
  const wall = mesh(new T.PlaneGeometry(30, 8), matte(0xc9a88a, 1), [0, 4, -6.5]); wall.castShadow = false; S.add(wall);
  S.add(mesh(new T.BoxGeometry(30, .4, .12), matte(0x8a6244), [0, .2, -6.44]));
  // 窗戶：夜空和星星
  const win = new T.Group(); win.position.set(0, 2.05, -6.45); S.add(win);
  win.add(mesh(new T.BoxGeometry(3.4, 2.2, .1), matte(0xb07d52, .6), [0, 0, 0]));
  const sky = canvasTex(256, 160, (x, w, h) => { const g = x.createRadialGradient(w * .7, h * .3, 4, w * .5, h * .5, w * .7); g.addColorStop(0, '#3a5a9a'); g.addColorStop(1, '#16223f'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff3c4'; x.beginPath(); x.arc(w * .75, h * .3, 16, 0, 7); x.fill(); x.fillStyle = '#2a3c6a'; x.beginPath(); x.arc(w * .79, h * .26, 14, 0, 7); x.fill(); x.fillStyle = '#ffffff'; for (const [a, b] of [[.1, .2], [.25, .5], [.4, .15], [.55, .6], [.15, .75], [.9, .7], [.62, .35], [.33, .85]]) { x.beginPath(); x.arc(w * a, h * b, 2, 0, 7); x.fill(); } });
  const pane = mesh(new T.PlaneGeometry(3.1, 1.9), new T.MeshBasicMaterial({ map: sky }), [0, 0, .06]); pane.castShadow = false; win.add(pane);
  win.add(mesh(new T.BoxGeometry(.08, 1.9, .06), matte(0xb07d52, .6), [0, 0, .08]));
  win.add(mesh(new T.BoxGeometry(3.1, .08, .06), matte(0xb07d52, .6), [0, 0, .08]));
  for (const sx of [-1, 1]) win.add(mesh(G.cap, plush(0xf2d9b8), [sx * 1.75, -.1, .2], [.28, .95, .12]));
  const p = plant(); p.position.set(-4.4, 0, -4.6); S.add(p);
  const l = lamp(S); l.position.set(4.5, 0, -4.8); S.add(l);
  S.add(table());

  const chairs = [], chars = [null, null, null, null];
  const cush = [0xff9fb0, 0x9fc8ff, 0xffd27a, 0xa9e0b8];
  for (let k = 1; k < 4; k++) { const ch = chair(cush[k]); ch.position.set(SEAT[k][0], 0, SEAT[k][1]); ch.lookAt(0, 0, 0); chairs[k] = ch; S.add(ch); }

  let W = 1, H = 1, active = -1, raf = 0, last = 0, alive = true;
  function fit() {
    W = host.clientWidth || 1; H = host.clientHeight || 1; R.setSize(W, H, false); cam.aspect = W / H;
    // 讓整張桌子和兩側角色剛好塞進寬度
    const need = 6.3, vf = 2 * Math.atan(Math.tan(T.MathUtils.degToRad(cam.fov) / 2) * 1); const hf = 2 * Math.atan(Math.tan(vf / 2) * cam.aspect);
    const d = Math.max(need / 2 / Math.tan(hf / 2), 7);
    const el = T.MathUtils.degToRad(45);
    cam.position.set(0, 1 + d * Math.sin(el), d * Math.cos(el) + .3); cam.lookAt(0, .8, .95); cam.updateProjectionMatrix();
    draw(performance.now());
  }
  function setChars(list) { // list[k] = {seed, sp} 或 null，k 跟 SEAT 一樣
    for (let k = 1; k < 4; k++) {
      if (chars[k]) { S.remove(chars[k]); chars[k] = null; }
      const v = list[k]; if (!v) continue;
      const c = makeChar(v.seed, v.sp); c.position.set(SEAT[k][0] * .97, .66, SEAT[k][1] * .97);
      c.lookAt(0, .66, 3.2); c.scale.setScalar(1.4); chars[k] = c; S.add(c);
    }
    draw(performance.now());
  }
  function draw(t) {
    for (let k = 1; k < 4; k++) { const c = chars[k]; if (!c) continue;
      const on = k === active, ph = t / 1000 * (on ? 5 : 1.6) + k * 1.3;
      c.position.y = .66 + (on ? Math.abs(Math.sin(ph)) * .14 : 0);
      c.userData.head.rotation.z = Math.sin(ph * .5) * (on ? .12 : .05);
      c.scale.y = 1.4 * (1 + Math.sin(ph) * .015);
    }
    R.render(S, cam);
  }
  function loop(t) { if (!alive) return; raf = requestAnimationFrame(loop); if (t - last < 33) return; last = t; if (!document.hidden && host.isConnected) draw(t); }
  raf = requestAnimationFrame(loop);
  const ro = new ResizeObserver(fit); ro.observe(host); fit();
  // 3D 位置換成畫面座標（給 HTML 名牌用）
  function screen(k, part) { const v = new T.Vector3(); const c = chars[k];
    if (part === 'head' && c) { c.userData.head.getWorldPosition(v); v.y += .75; } else if (part === 'center') v.set(0, 1.06, 0); else v.set(SEAT[k][0] * 1.02, part === 'foot' ? 0 : .7, SEAT[k][1] * 1.02);
    v.project(cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H }; }
  return {
    setChars, screen, setActive(k) { active = k; },
    dispose() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); R.dispose(); R.domElement.remove(); },
  };
}
export const SPECIES = SPN;
