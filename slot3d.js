// 醜萌拉霸 3D 機台：照 Melvin 的機台六面設計圖（2026-12-31）建。
// 上面招牌（奶油色框、深紫面板、一圈小燈、兩顆綠眼睛、醜萌拉霸）、紫色機身（奶油色邊、小燈圍著轉輪窗）、
// 分數和中獎兩塊深藍小牌、斜面台上黃／藍綠／珊瑚三顆押注按鈕、藍綠色台座、橘黃色底座和四隻腳、右側灰色拉桿紅球。
// 轉輪筒面貼 Melvin 的 11 隻醜萌怪正面原圖（slot/m0–m10.webp），不重畫。
// three.js（MIT）放在 vendor/；沒在動的時候不重畫，省手機電。
// 角色版權：招財貓機長、醜萌怪和這台醜萌拉霸機台的設計 © 2026 melvinpy，保留所有權利。不在 LICENSE 的非商業授權範圍內，未經作者書面同意，任何人不得使用、複製、修改或改作。詳見 NOTICE.md。
import * as T from './vendor/three.module.min.js';

const N = 12;                 // 每個轉輪一圈 12 格
const STEP = Math.PI * 2 / N; // 一格的角度
const CELL = 200;             // 貼圖一格幾像素
// 顏色（照設計圖）
const C = { body: 0x8580cc, bodyD: 0x6f6ab4, cream: 0xf1e5c2, teal: 0x6fb4b9, plinth: 0xf2b04f, plinthSide: 0xf0925c,
  navy: 0x2f3366, sep: 0x4b4685, bulb: 0xfff6e8, bulbOn: 0xffd75e, eye: 0x9fd07c, grey: 0xaaa59b, greyD: 0x8f8a81, red: 0xd8392f,
  btn: [[0xf6cf55, 0xdca73e], [0x82d2d6, 0x5fb3b8], [0xf7958d, 0xdc6f6a]] };
const now = () => performance.now();

export function createSlot3D(host, o) {
  const mkCanvas = o.canvas || ((w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; });
  const mkTex = o.tex || (cv => new T.CanvasTexture(cv));
  const font = o.font || 'system-ui, sans-serif';
  const W0 = () => host.clientWidth || 360, H0 = () => host.clientHeight || 420;

  const renderer = o.renderer || new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.NoToneMapping; renderer.setClearColor(0x000000, 0);
  if (renderer.domElement && host.appendChild) { renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:manipulation'; host.appendChild(renderer.domElement); }

  const S = new T.Scene();
  S.add(new T.HemisphereLight(0xffffff, 0x5a5078, 0.62));
  const key = new T.DirectionalLight(0xffffff, 0.85); key.position.set(-2.5, 5, 8); S.add(key);
  const fill = new T.DirectionalLight(0xfff0e0, 0.3); fill.position.set(4, 2, 3); S.add(fill);
  const cam = new T.PerspectiveCamera(26, 1, 0.1, 100);
  const M = new T.Group(); S.add(M);
  const std = (c, r = 0.6, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const mat = { body: std(C.body), bodyD: std(C.bodyD), cream: std(C.cream, 0.5), teal: std(C.teal), plinth: std(C.plinth), plinthSide: std(C.plinthSide), grey: std(C.grey, 0.35, 0.45), greyD: std(C.greyD, 0.4, 0.45), red: std(C.red, 0.35), dark: std(0x2a2448, 0.9) };

  // ---- 設計圖座標換算：正視圖 / 側視圖的像素 → 3D 單位 ----
  const K = 3.6 / 508;                         // 機身正面寬 508 px = 3.6
  const X = px => (px - 294) * K;              // 正視圖 x
  const Y = py => (430 - py) * K;              // 正視圖 / 側視圖 y
  const Z = xs => (385 - xs) * K;              // 側視圖 x（往左是前面）
  const BW = X(548) - X(40);
  function rr(s, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
  const rrect = (x0, y0, x1, y1, r) => rr(new T.Shape(), Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0), r);
  const ext = (shape, depth, bev = 0, seg = 3) => new T.ExtrudeGeometry(shape, { depth, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: seg, curveSegments: 12 });
  // 側面輪廓（側視圖像素點）往左右擠出成實體：caps = 兩側面，sides = 前上後下
  function profile(pts, x0, x1, capM, sideM, bev = 0.03) {
    const s = new T.Shape(); pts.forEach(([xs, py], i) => { const u = -Z(xs), v = Y(py); i ? s.lineTo(u, v) : s.moveTo(u, v); });
    const w = x1 - x0 - 2 * bev, m = new T.Mesh(ext(s, w, bev, 2), [capM, sideM]); m.rotation.y = Math.PI / 2; m.position.x = x0 + bev; M.add(m); return m;
  }
  const box = (w, h, d, m, x, y, z) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); M.add(b); return b; };

  // ---- 底座：橘黃色、四隻腳 ----
  profile([[25, 795], [510, 795], [510, 758], [25, 758]], X(25), X(565), mat.plinthSide, mat.plinth, 0.05);
  const footG = new T.CylinderGeometry(0.15, 0.17, 0.15, 20);
  for (const fx of [70, 518]) for (const fz of [85, 455]) { const f = new T.Mesh(footG, mat.plinthSide); f.position.set(X(fx), Y(803), Z(fz)); M.add(f); }
  // ---- 藍綠色台座（前段）＋後面紫色 ----
  profile([[30, 760], [190, 760], [190, 700], [30, 700]], X(32), X(556), mat.teal, mat.teal, 0.04);
  profile([[185, 760], [500, 760], [500, 640], [185, 640]], X(40), X(548), mat.body, mat.body, 0.04);
  // ---- 機身：兩側牆（側面輪廓）、背板 ----
  const wallPts = [[268, 232], [500, 232], [500, 760], [228, 760], [236, 640]];
  profile(wallPts, X(40), X(62), mat.body, mat.body, 0.03);
  profile(wallPts, X(526), X(548), mat.body, mat.body, 0.03);
  box(BW - 0.1, Y(232) - Y(760), 0.1, mat.body, 0, (Y(232) + Y(760)) / 2, Z(495));
  for (let i = 0; i < 5; i++) for (const sx of [-1, 1]) box(0.02, 0.025, Z(355) - Z(450), mat.bodyD, sx * (BW / 2 + 0.005), Y(676 + i * 12), (Z(355) + Z(450)) / 2); // 側面散熱孔

  // ---- 正面板：稍微往前傾，奶油色邊、紫色面、挖轉輪窗 ----
  const tilt = Math.atan2(268 - 236, 590 - 232);
  const FP = new T.Group(); FP.position.set(0, Y(232), Z(268) + 0.02); FP.rotation.x = -tilt; M.add(FP);
  const fy = py => (232 - py) * K / Math.cos(tilt);               // 面板上的 y（從上緣往下）
  const WX0 = X(112), WX1 = X(482), WY0 = fy(297), WY1 = fy(515);   // 轉輪窗內框
  const winPath = () => rr(new T.Path(), WX0, WY1, WX1 - WX0, WY0 - WY1, 0.06);
  const front = rrect(X(40), fy(228), X(548), fy(606), 0.2); front.holes.push(winPath());
  const panel = new T.Mesh(ext(front, 0.08, 0.06), [mat.body, mat.cream]); panel.position.z = -0.08; FP.add(panel);
  const rim = rrect(X(100), fy(285), X(492), fy(528), 0.11); rim.holes.push(winPath());
  const rimM = new T.Mesh(ext(rim, 0.05, 0.025), mat.cream); rimM.position.z = 0.04; FP.add(rimM);
  const tun = rrect(WX0 - 0.02, WY0 + 0.02, WX1 + 0.02, WY1 - 0.02, 0.07); tun.holes.push(rr(new T.Path(), WX0 + 0.005, WY1 + 0.005, WX1 - WX0 - 0.01, WY0 - WY1 - 0.01, 0.06));
  const tunM = new T.Mesh(ext(tun, 0.5), mat.dark); tunM.position.z = -0.55; FP.add(tunM);
  // 小燈
  const bulbG = new T.SphereGeometry(0.04, 12, 8), bulbS = new T.SphereGeometry(0.05, 14, 10), bulbs = { sign: [], body: [] };
  function bulb(group, list, x, y, z) { const b = new T.Mesh(list === bulbs.sign ? bulbS : bulbG, new T.MeshStandardMaterial({ color: C.bulb, emissive: C.bulb, emissiveIntensity: 0.35, roughness: 0.3 })); b.position.set(x, y, z); group.add(b); list.push(b); return b; }
  { const xs0 = 80, xs1 = 515, n = 13; for (let i = 0; i < n; i++) bulb(FP, bulbs.body, X(xs0 + (xs1 - xs0) * i / (n - 1)), fy(262), 0.085);
    for (let i = 1; i < 9; i++) { const py = 262 + (520 - 262) * i / 8; bulb(FP, bulbs.body, X(76), fy(py), 0.085); bulb(FP, bulbs.body, X(513), fy(py), 0.085); } }
  // 分數、中獎兩塊深藍小牌（字會變）
  function label(x0, x1, py0, py1) {
    const w = 512, h = Math.round(512 * (py1 - py0) / (x1 - x0)), cv = mkCanvas(w, h), tex = mkTex(cv); tex.colorSpace = T.SRGBColorSpace;
    const m = new T.Mesh(new T.PlaneGeometry(X(x1) - X(x0), (fy(py0) - fy(py1))), new T.MeshBasicMaterial({ map: tex, toneMapped: false }));
    m.position.set((X(x0) + X(x1)) / 2, (fy(py0) + fy(py1)) / 2, 0.082); FP.add(m);
    const plate = new T.Mesh(ext(rrect(X(x0) - 0.025, fy(py0) + 0.025, X(x1) + 0.025, fy(py1) - 0.025, 0.05), 0.008, 0.004), mat.cream); plate.position.z = 0.064; FP.add(plate);
    let last = null; return t => { if (t === last) return; last = t; const g = cv.getContext('2d'); g.fillStyle = '#2f3366'; g.fillRect(0, 0, w, h); g.fillStyle = '#f6ebc8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold ' + Math.round(h * 0.6) + 'px ' + font; g.fillText(t, w / 2, h * 0.54, w * 0.92); tex.needsUpdate = true; kick(); };
  }
  const setScore = label(105, 250, 545, 588), setMsg = label(390, 480, 545, 588);

  // ---- 斜面台：奶油色台、紫色台面、三顆押注按鈕 ----
  profile([[30, 702], [30, 680], [232, 600], [252, 600], [252, 702]], X(30), X(558), mat.body, mat.cream, 0.04);
  const slope = Math.atan2(680 - 600, 232 - 30);
  const onTop = xs => [Z(xs), Y(680 - (xs - 30) * (80 / 202))];
  const dA = onTop(48), dB = onTop(214), dLen = Math.hypot(dA[0] - dB[0], dA[1] - dB[1]);
  const DK = new T.Group(); DK.position.set(0, (dA[1] + dB[1]) / 2 + 0.04, (dA[0] + dB[0]) / 2); DK.rotation.x = slope; M.add(DK);
  const deckTop = new T.Mesh(ext(rrect(X(48), -dLen / 2, X(540), dLen / 2, 0.1), 0.02, 0.01), mat.body); deckTop.rotation.x = -Math.PI / 2; DK.add(deckTop);
  const btns = [];
  ['押 10', '押 20', '押 50'].forEach((t, i) => {
    const g = new T.Group(); g.position.set(X([143, 295, 447][i]), 0.02, 0); DK.add(g);
    const base = new T.Mesh(new T.CylinderGeometry(0.4, 0.42, 0.12, 36), std(C.btn[i][1], 0.5)); base.position.y = 0.06; g.add(base);
    const cv = mkCanvas(256, 256), cg = cv.getContext('2d'); cg.fillStyle = '#' + new T.Color(C.btn[i][0]).getHexString(); cg.fillRect(0, 0, 256, 256);
    cg.fillStyle = 'rgba(255,255,255,.95)'; cg.textAlign = 'center'; cg.textBaseline = 'middle'; cg.font = 'bold 74px ' + font; cg.fillText(t, 128, 132);
    const tex = mkTex(cv); tex.colorSpace = T.SRGBColorSpace; tex.center.set(0.5, 0.5); tex.rotation = Math.PI / 2;
    const top = new T.Mesh(new T.CylinderGeometry(0.36, 0.38, 0.1, 36), [std(C.btn[i][0], 0.45), new T.MeshStandardMaterial({ map: tex, roughness: 0.45, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0 }), std(C.btn[i][0], 0.45)]);
    top.position.y = 0.16; g.add(top); btns.push({ g, top });
  });

  // ---- 招牌：奶油色框、深紫面板（醜萌拉霸）、一圈小燈、兩顆綠眼睛 ----
  const SG = { x0: X(45), x1: X(555), y0: Y(215), y1: Y(30), z0: Z(500), z1: Z(255) };
  const signBox = new T.Mesh(ext(rrect(SG.x0 + 0.04, SG.y0 + 0.04, SG.x1 - 0.04, SG.y1 - 0.04, 0.28), SG.z1 - SG.z0 - 0.4, 0.08), mat.body); signBox.position.z = SG.z0 + 0.08; M.add(signBox);
  const frameM = new T.Mesh(ext(rrect(SG.x0, SG.y0, SG.x1, SG.y1, 0.3), 0.12, 0.06), mat.cream); frameM.position.z = SG.z1 - 0.2; M.add(frameM);
  const ins = 14 * K, pw = SG.x1 - SG.x0 - 2 * ins, ph = SG.y1 - SG.y0 - 2 * ins;
  const scv = mkCanvas(1024, Math.round(1024 * ph / pw)), sg = scv.getContext('2d');
  sg.fillStyle = '#6c5fa8'; sg.fillRect(0, 0, scv.width, scv.height);
  sg.textAlign = 'center'; sg.textBaseline = 'middle'; sg.font = 'bold ' + Math.round(scv.height * 0.34) + 'px ' + font;
  sg.fillStyle = 'rgba(40,24,80,.45)'; sg.fillText('醜萌拉霸', scv.width / 2 + 3, scv.height / 2 + 8); sg.fillStyle = '#ffffff'; sg.fillText('醜萌拉霸', scv.width / 2, scv.height / 2 + 2);
  const stex = mkTex(scv); stex.colorSpace = T.SRGBColorSpace;
  const sGeo = new T.ShapeGeometry(rrect(-pw / 2, -ph / 2, pw / 2, ph / 2, 0.22), 12);
  { const pos = sGeo.attributes.position, uv = sGeo.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / pw + 0.5, pos.getY(i) / ph + 0.5); uv.needsUpdate = true; }
  const SZ = SG.z1 - 0.2 + 0.12 + 0.065;
  const sPanel = new T.Mesh(sGeo, new T.MeshStandardMaterial({ map: stex, roughness: 0.55 })); sPanel.position.set((SG.x0 + SG.x1) / 2, (SG.y0 + SG.y1) / 2, SZ); M.add(sPanel);
  { const top = 50, bot = 194, l = 64, r = 536, nx = 13, ny = 3;
    for (let i = 0; i < nx; i++) bulb(M, bulbs.sign, X(l + (r - l) * i / (nx - 1)), Y(top), SZ + 0.02);
    for (let j = 1; j <= ny; j++) bulb(M, bulbs.sign, X(r), Y(top + (bot - top) * j / (ny + 1)), SZ + 0.02);
    for (let i = nx - 1; i >= 0; i--) bulb(M, bulbs.sign, X(l + (r - l) * i / (nx - 1)), Y(bot), SZ + 0.02);
    for (let j = ny; j >= 1; j--) bulb(M, bulbs.sign, X(l), Y(top + (bot - top) * j / (ny + 1)), SZ + 0.02); }
  const eyes = [];
  for (const ex of [112, 478]) {
    const e = new T.Group(); e.position.set(X(ex), Y(125), SZ + 0.02); M.add(e);
    const g = new T.Mesh(new T.SphereGeometry(38 * K, 28, 18), std(C.eye, 0.45)); g.scale.z = 0.5; e.add(g);
    const w = new T.Mesh(new T.SphereGeometry(23 * K, 24, 16), std(0xffffff, 0.3)); w.position.z = 0.1; w.scale.z = 0.45; e.add(w);
    const p = new T.Mesh(new T.SphereGeometry(10 * K, 16, 12), std(0x1b1b1b, 0.25)); p.position.set(0, 0, 0.17); p.scale.z = 0.5; e.add(p);
    e.userData.p = p; eyes.push(e);
  }

  // ---- 轉輪（在正面板裡，跟著面板傾斜）----
  const RWALL = 8 * K, RW = (WX1 - WX0 - 2 * RWALL) / 3, R = (WY0 - WY1) / (2 * Math.sin(1.5 * STEP)) * 1.02, RY = (WY0 + WY1) / 2;
  const reels = [];
  for (let r = 0; r < 3; r++) {
    const cv = mkCanvas(CELL * N, CELL), tex = mkTex(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const mesh = new T.Mesh(new T.CylinderGeometry(R, R, RW, 48, 1, true), new T.MeshStandardMaterial({ map: tex, roughness: 0.65 })); mesh.rotation.z = Math.PI / 2;
    const piv = new T.Group(); piv.position.set(WX0 + RW / 2 + r * (RW + RWALL), RY, -R - 0.02); piv.add(mesh); FP.add(piv);
    reels.push({ piv, mesh, cv, tex, sym: Array.from({ length: N }, () => 0), pos: 0, ang: 0, from: 0, to: 0, t0: 0, dur: 0, done: true, onStop: null });
  }
  for (let k = 0; k < 2; k++) { const s = new T.Mesh(new T.BoxGeometry(RWALL, WY0 - WY1, 0.6), std(C.sep, 0.6)); s.position.set(WX0 + RW + RWALL / 2 + k * (RW + RWALL), RY, -0.3); FP.add(s); }
  { const cv = mkCanvas(8, 256), g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(40,30,70,.62)'); gr.addColorStop(0.22, 'rgba(40,30,70,.18)'); gr.addColorStop(0.5, 'rgba(40,30,70,0)'); gr.addColorStop(0.78, 'rgba(40,30,70,.18)'); gr.addColorStop(1, 'rgba(40,30,70,.62)'); g.fillStyle = gr; g.fillRect(0, 0, 8, 256);
    const tx = mkTex(cv); const sh = new T.Mesh(new T.PlaneGeometry(WX1 - WX0, WY0 - WY1), new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false })); sh.position.set((WX0 + WX1) / 2, RY, 0.0); sh.renderOrder = 2; FP.add(sh); }
  const backP = new T.Mesh(new T.PlaneGeometry(WX1 - WX0, WY0 - WY1), mat.dark); backP.position.set((WX0 + WX1) / 2, RY, -R - 0.3); FP.add(backP);
  function drawCell(re, k) {
    const g = re.cv.getContext('2d'), x = k * CELL; g.fillStyle = '#fbf3e4'; g.fillRect(x, 0, CELL, CELL); g.fillStyle = 'rgba(75,70,133,.18)'; g.fillRect(x, 0, 2, CELL);
    const im = o.img(re.sym[k]); if (!im) return; const iw = im.width || im.naturalWidth || 1, ih = im.height || im.naturalHeight || 1, s = Math.min(CELL * 0.95 / iw, CELL * 0.95 / ih);
    g.save(); g.translate(x + CELL / 2, CELL / 2); g.rotate(o.rot == null ? Math.PI / 2 : o.rot); g.drawImage(im, -iw * s / 2, -ih * s / 2, iw * s, ih * s); g.restore();
  }
  const slotAt = (re, row) => ((re.pos + (o.dir || -1) * (row - 1)) % N + N) % N; // row 0 上、1 中、2 下
  function setFace(re, rows) { for (let row = 0; row < 3; row++) re.sym[slotAt(re, row)] = rows[row]; }
  function paint(re) { for (let k = 0; k < N; k++) drawCell(re, k); re.tex.needsUpdate = true; }
  const base = o.base == null ? STEP / 2 : o.base, angFor = pos => base + pos * STEP;
  const place = re => { re.piv.rotation.x = re.ang; };

  // ---- 拉桿：右側灰色圓盤、桿子、紅球 ----
  const LV = new T.Group(); LV.position.set(X(548) + 0.02, Y(470), Z(365)); M.add(LV);
  const hubO = new T.Mesh(new T.CylinderGeometry(60 * K, 60 * K, 0.1, 36), mat.greyD); hubO.rotation.z = Math.PI / 2; hubO.position.x = 0.05; LV.add(hubO);
  const hubI = new T.Mesh(new T.CylinderGeometry(36 * K, 38 * K, 0.14, 32), mat.grey); hubI.rotation.z = Math.PI / 2; hubI.position.x = 0.15; LV.add(hubI);
  const arm = new T.Group(); arm.position.x = 0.2; LV.add(arm);
  const armLen = Y(240) - Y(470);
  const stick = new T.Mesh(new T.CylinderGeometry(0.055, 0.075, armLen, 16), mat.grey); stick.position.y = armLen / 2; arm.add(stick);
  const ball = new T.Mesh(new T.SphereGeometry(33 * K, 28, 20), mat.red); ball.position.y = armLen; arm.add(ball);

  // ---- 相機：正面 ----
  const TOP = Y(25), BOT = Y(815), CY = (TOP + BOT) / 2, NEEDW = X(640) - X(-52), NEEDH = TOP - BOT + 0.3;
  function fit() {
    const w = W0(), h = H0(); renderer.setPixelRatio(Math.min(2, o.dpr || globalThis.devicePixelRatio || 1)); renderer.setSize(w, h, false); cam.aspect = w / h;
    const vf = T.MathUtils.degToRad(cam.fov), dH = NEEDH / 2 / Math.tan(vf / 2), dW = NEEDW / 2 / Math.tan(vf / 2) / cam.aspect, d = Math.max(dH, dW) * 1.03;
    const yaw = o.yaw || 0, el = o.el == null ? 0.07 : o.el; cam.position.set(Math.sin(yaw) * (d + 1), CY + d * el, 0.6 + Math.cos(yaw) * (d + 0.4)); cam.lookAt(0, CY - 0.02, 0.6); cam.updateProjectionMatrix(); kick();
  }

  // ---- 動畫（只有在動時才一直畫）----
  let raf = 0, alive = true, pullT = -1, flashT = -1, betI = 0, btnT = -1;
  const ease = t => { const s = 1.25; t -= 1; return t * t * ((s + 1) * t + s) + 1; };
  function lights(t, run) {
    const set = (b, on, k) => { const m = b.material, c = run && on ? C.bulbOn : C.bulb; m.color.setHex(c); m.emissive.setHex(c); m.emissiveIntensity = run ? (on ? k : 0.1) : 0.35; };
    bulbs.sign.forEach((b, i) => set(b, (i + Math.floor(t / 70)) % 4 === 0, 1.1));   // 招牌跑馬燈
    bulbs.body.forEach((b, i) => set(b, (i + Math.floor(t / 90)) % 3 === 0, 0.9));
  }
  function frame() {
    raf = 0; if (!alive) return; const t = now(); let busy = false, spinning = false;
    for (const re of reels) if (!re.done) {
      const u = Math.min(1, (t - re.t0) / re.dur); re.ang = re.from + (re.to - re.from) * ease(u); place(re);
      if (u >= 1) { re.done = true; re.ang = re.to; place(re); const f = re.onStop; re.onStop = null; f && f(); } else { busy = true; spinning = true; }
    }
    if (pullT >= 0) { const u = (t - pullT) / 650; arm.rotation.x = 1.6 * Math.max(0, Math.min(1, u < 0.3 ? u / 0.3 : 1 - (u - 0.3) / 0.7)); if (u >= 1) { pullT = -1; arm.rotation.x = 0; } else busy = true; }
    const fl = flashT >= 0 && t - flashT < 1600; if (fl) busy = true; else flashT = -1;
    lights(t, spinning || fl);
    for (let i = 0; i < eyes.length; i++) { const p = eyes[i].userData.p; if (spinning || fl) { const a = t / (spinning ? 160 : 90) + i * 0.6; p.position.x = Math.cos(a) * 0.07; p.position.y = Math.sin(a * 1.3) * 0.05; } else { p.position.x = 0; p.position.y = 0; } }
    for (let i = 0; i < btns.length; i++) { const b = btns[i], on = i === betI; let dy = on ? -0.05 : 0; if (on && btnT >= 0) { const u = (t - btnT) / 220; if (u < 1) { dy -= Math.sin(u * Math.PI) * 0.04; busy = true; } else btnT = -1; } b.top.position.y = 0.16 + dy; b.top.material[1].emissiveIntensity = on ? 0.18 : 0; }
    renderer.render(S, cam); if (busy) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && alive) raf = requestAnimationFrame(frame); }

  // ---- 對外 ----
  function setGrid(grid) { reels.forEach((re, r) => { re.sym = re.sym.map(() => o.rand()); setFace(re, grid[r]); paint(re); re.ang = angFor(re.pos); place(re); }); kick(); }
  function spin(grid, durs, onStop) {
    pullT = now();
    reels.forEach((re, r) => {
      const keep = new Set([0, 1, 2].map(row => slotAt(re, row))), steps = N * (2 + r) + N / 2;
      re.pos = (re.pos + steps) % N; for (let k = 0; k < N; k++) if (!keep.has(k)) re.sym[k] = o.rand();
      setFace(re, grid[r]); paint(re); re.from = re.ang; re.to = re.ang + steps * STEP; re.t0 = now(); re.dur = durs[r]; re.done = false; re.onStop = () => onStop && onStop(r);
    });
    kick();
  }
  const toScr = v => { v.project(cam); return { x: (v.x + 1) / 2 * W0(), y: (1 - v.y) / 2 * H0() }; };
  function screen(r, row) { const re = reels[r], a = (row - 1) * STEP; const v = new T.Vector3(re.piv.position.x, re.piv.position.y - Math.sin(a) * R, re.piv.position.z + Math.cos(a) * R); FP.localToWorld(v); return toScr(v); }
  function hit(x, y) {
    for (let i = 0; i < btns.length; i++) { const c = toScr(btns[i].g.localToWorld(new T.Vector3(0, 0.16, 0))), e = toScr(btns[i].g.localToWorld(new T.Vector3(0.4, 0.16, 0))); if (Math.hypot(x - c.x, (y - c.y) * 1.4) < Math.abs(e.x - c.x) * 1.15) return { bet: i }; }
    const b = toScr(ball.getWorldPosition(new T.Vector3())), h = toScr(hubI.getWorldPosition(new T.Vector3()));
    if (Math.abs(x - b.x) < 30 && y > b.y - 30 && y < h.y + 24) return { lever: true };
    return null;
  }
  function setBet(i) { if (i !== betI) btnT = now(); betI = i; kick(); }
  function win() { flashT = now(); kick(); }
  function dispose() { alive = false; if (raf) cancelAnimationFrame(raf); S.traverse(m => { if (m.geometry) m.geometry.dispose(); const ms = m.material ? [].concat(m.material) : []; ms.forEach(x => { x.map && x.map.dispose(); x.dispose(); }); }); renderer.dispose(); try { renderer.forceContextLoss(); } catch (e) { } renderer.domElement && renderer.domElement.remove && renderer.domElement.remove(); }
  fit();
  return { fit, setGrid, spin, screen, hit, hitLever: (x, y) => { const h = hit(x, y); return !!(h && h.lever); }, setBet, setScore, setMsg, win, dispose, render: () => renderer.render(S, cam), _reels: reels, _arm: arm, _frame: frame, _lights: lights };
}
