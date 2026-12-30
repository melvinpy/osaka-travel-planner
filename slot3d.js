// 醜萌拉霸 3D 機台：紫色外殼、兩顆綠眼睛、紅球拉桿、三個圓筒轉輪。
// 轉輪筒面貼 Melvin 的 11 隻醜萌怪正面原圖（slot/m0–m10.webp），不重畫。
// three.js（MIT）放在 vendor/；沒在動的時候不重畫，省手機電。
// 角色版權：招財貓機長、醜萌怪和這台醜萌拉霸機台的設計 © 2026 melvinpy，保留所有權利。不在 LICENSE 的非商業授權範圍內，未經作者書面同意，任何人不得使用、複製、修改或改作。詳見 NOTICE.md。
import * as T from './vendor/three.module.min.js';

const N = 12;                 // 每個轉輪一圈 12 格
const R = 1.18;               // 轉輪半徑
const STEP = Math.PI * 2 / N; // 一格的角度
const RW = 0.92, GAP = 0.09;  // 轉輪寬、間隔
const CELL = 200;             // 貼圖一格幾像素
const PURPLE = 0x7a4fb0, PURPLE_D = 0x5a3690, DARK = 0x2a1640, GREEN = 0x9be36a;
const now = () => performance.now();

export function createSlot3D(host, o) {
  const mkCanvas = o.canvas || ((w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; });
  const mkTex = o.tex || (cv => new T.CanvasTexture(cv));
  const W0 = () => host.clientWidth || 360, H0 = () => host.clientHeight || 420;

  const renderer = o.renderer || new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.NoToneMapping;
  renderer.setClearColor(0x000000, 0);
  if (renderer.domElement && host.appendChild) { renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:manipulation'; host.appendChild(renderer.domElement); }

  const S = new T.Scene();
  S.add(new T.HemisphereLight(0xffffff, 0x50406a, 1.05));
  const key = new T.DirectionalLight(0xffffff, 1.5); key.position.set(-3, 6, 7); S.add(key);
  const rim = new T.DirectionalLight(0xc9b6ff, 0.9); rim.position.set(4, 3, -4); S.add(rim);
  const cam = new T.PerspectiveCamera(28, 1, 0.1, 100);

  const M = new T.Group(); S.add(M);
  const std = (c, r = 0.55, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });

  // ---- 外殼 ----
  const BW = 3.6, BH = 3.75, BY = 0.42, WINY = -0.12, WINW = 3 * RW + 2 * GAP + 0.16, WINH = 1.84;
  function rr(s, x, y, w, h, r) { s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
  // 前面板點點花紋（跟 2D 版一樣：紫底、淡紫點點）
  const dotCv = mkCanvas(64, 64), dg = dotCv.getContext('2d');
  dg.fillStyle = '#7a4fb0'; dg.fillRect(0, 0, 64, 64); dg.fillStyle = '#9b74d6'; dg.beginPath(); dg.arc(32, 32, 7, 0, Math.PI * 2); dg.fill();
  const dotTex = mkTex(dotCv); dotTex.wrapS = dotTex.wrapT = T.RepeatWrapping; dotTex.repeat.set(4.3, 4.3); dotTex.colorSpace = T.SRGBColorSpace;
  const front = new T.Shape(); rr(front, -BW / 2, BY - BH / 2, BW, BH, 0.42);
  front.holes.push(rr(new T.Path(), -WINW / 2, WINY - WINH / 2, WINW, WINH, 0.16));
  const fg = new T.ExtrudeGeometry(front, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.07, bevelSegments: 3, curveSegments: 10 });
  const panel = new T.Mesh(fg, [new T.MeshStandardMaterial({ map: dotTex, roughness: 0.6 }), std(0xffffff, 0.45)]);
  panel.position.z = 0.62; M.add(panel);
  // 機身（比面板深一點的紫）
  const body = new T.Shape(); rr(body, -BW / 2 + 0.06, BY - BH / 2 + 0.06, BW - 0.12, BH - 0.12, 0.38);
  body.holes.push(rr(new T.Path(), -WINW / 2, WINY - WINH / 2, WINW, WINH, 0.16));
  const bg = new T.ExtrudeGeometry(body, { depth: 2.2, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, curveSegments: 10 });
  const bodyM = new T.Mesh(bg, std(PURPLE_D, 0.6)); bodyM.position.z = -1.62; M.add(bodyM);
  // 轉輪後面的深色框
  const well = new T.Mesh(new T.BoxGeometry(WINW + 0.1, WINH + 0.1, 0.05), std(DARK, 0.8)); well.position.set(0, WINY, -1.5); M.add(well);
  const rimG = new T.Shape(); rr(rimG, -WINW / 2 - 0.02, WINY - WINH / 2 - 0.02, WINW + 0.04, WINH + 0.04, 0.17);
  rimG.holes.push(rr(new T.Path(), -WINW / 2 + 0.07, WINY - WINH / 2 + 0.07, WINW - 0.14, WINH - 0.14, 0.12));
  const rimM = new T.Mesh(new T.ExtrudeGeometry(rimG, { depth: 1.0, bevelEnabled: false, curveSegments: 8 }), std(DARK, 0.7)); rimM.position.z = -0.3; M.add(rimM);

  // ---- 標題和兩顆綠眼睛 ----
  const TY = BY + BH / 2 - 0.62;
  const tcv = mkCanvas(512, 128), tg = tcv.getContext('2d');
  tg.clearRect(0, 0, 512, 128); tg.textAlign = 'center'; tg.textBaseline = 'middle'; tg.font = 'bold 88px ' + (o.font || 'system-ui, sans-serif');
  tg.fillStyle = '#3a1a5a'; tg.fillText('醜萌拉霸', 256, 70); tg.fillStyle = '#ffffff'; tg.fillText('醜萌拉霸', 256, 62);
  const ttex = mkTex(tcv); ttex.colorSpace = T.SRGBColorSpace;
  const title = new T.Mesh(new T.PlaneGeometry(2.0, 0.5), new T.MeshBasicMaterial({ map: ttex, transparent: true, toneMapped: false }));
  title.position.set(0, TY, 0.84); M.add(title);
  const eyes = [];
  for (const sx of [-1, 1]) {
    const e = new T.Group(); e.position.set(sx * 1.3, TY, 0.78);
    const g = new T.Mesh(new T.SphereGeometry(0.3, 28, 18), std(GREEN, 0.45)); g.scale.z = 0.55; e.add(g);
    const w = new T.Mesh(new T.SphereGeometry(0.155, 24, 16), std(0xffffff, 0.3)); w.position.z = 0.12; w.scale.z = 0.6; e.add(w);
    const p = new T.Mesh(new T.SphereGeometry(0.075, 18, 12), std(0x1b1b1b, 0.25)); p.position.set(0.02, -0.02, 0.2); e.add(p);
    e.userData.p = p; M.add(e); eyes.push(e);
  }

  // ---- 轉輪 ----
  const reels = [];
  for (let r = 0; r < 3; r++) {
    const cv = mkCanvas(CELL * N, CELL), tex = mkTex(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const g = new T.CylinderGeometry(R, R, RW, 48, 1, true);
    const mesh = new T.Mesh(g, new T.MeshStandardMaterial({ map: tex, roughness: 0.65 }));
    mesh.rotation.z = Math.PI / 2;            // 軸改成左右
    const piv = new T.Group(); piv.position.set((r - 1) * (RW + GAP), WINY, -0.4 - 0.02); piv.add(mesh); M.add(piv);
    // 兩側金屬環
    for (const s of [-1, 1]) { const ring = new T.Mesh(new T.TorusGeometry(R - 0.01, 0.025, 8, 48), std(0xb9b4c9, 0.3, 0.6)); ring.rotation.y = Math.PI / 2; ring.position.x = s * RW / 2; piv.add(ring); }
    reels.push({ piv, mesh, cv, tex, sym: Array.from({ length: N }, () => 0), pos: 0, ang: 0, from: 0, to: 0, t0: 0, dur: 0, done: true, onStop: null });
  }
  piv0Z(); function piv0Z() { for (const re of reels) re.piv.position.z = 0.62 - R + 0.05; }

  // 貼圖：一格畫一隻，旋轉 90 度讓圓筒轉起來時角色是正的
  function drawCell(re, k) {
    const g = re.cv.getContext('2d'), x = k * CELL;
    g.fillStyle = '#fffaf0'; g.fillRect(x, 0, CELL, CELL);
    g.fillStyle = 'rgba(122,79,176,.18)'; g.fillRect(x, 0, 2, CELL);
    const im = o.img(re.sym[k]); if (!im) return;
    const iw = im.width || im.naturalWidth || 1, ih = im.height || im.naturalHeight || 1, s = Math.min(CELL * 0.97 / iw, CELL * 0.97 / ih);
    g.save(); g.translate(x + CELL / 2, CELL / 2); g.rotate(o.rot == null ? Math.PI / 2 : o.rot); g.drawImage(im, -iw * s / 2, -ih * s / 2, iw * s, ih * s); g.restore();
  }
  // 圓筒上第 k 格中心在什麼角度：轉到正面時就是「中間那排」
  const slotAt = (re, row) => ((re.pos + (o.dir || 1) * (row - 1)) % N + N) % N; // row 0 上、1 中、2 下
  function setFace(re, rows) { for (let row = 0; row < 3; row++) { const k = slotAt(re, row); re.sym[k] = rows[row]; } }
  function paint(re) { for (let k = 0; k < N; k++) drawCell(re, k); re.tex.needsUpdate = true; }
  function place(re) { re.mesh.rotation.x = 0; re.piv.rotation.x = (o.sign || 1) * re.ang; }
  const base = o.base || 0;
  function angFor(pos) { return base + pos * STEP; }

  // ---- 拉桿 ----
  const lever = new T.Group(); lever.position.set(BW / 2 + 0.16, WINY - 0.25, 0.05); M.add(lever);
  const hub = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.22, 24), std(0x3a2a4a, 0.5, 0.3)); hub.rotation.z = Math.PI / 2; lever.add(hub);
  const arm = new T.Group(); arm.position.x = 0.16; lever.add(arm);
  const stick = new T.Mesh(new T.CylinderGeometry(0.05, 0.06, 1.55, 16), std(0xd8dde4, 0.25, 0.85)); stick.position.y = 0.78; arm.add(stick);
  const ball = new T.Mesh(new T.SphereGeometry(0.2, 28, 20), std(0xe6261f, 0.35)); ball.position.y = 1.6; arm.add(ball);
  let pull = { t0: -1 };

  // ---- 畫面大小、相機 ----
  function fit() {
    const w = W0(), h = H0(); renderer.setPixelRatio(Math.min(2, o.dpr || globalThis.devicePixelRatio || 1)); renderer.setSize(w, h, false);
    cam.aspect = w / h;
    const needW = BW + 1.35, needH = BH + 0.9;            // 機台加拉桿要放得下
    const vf = T.MathUtils.degToRad(cam.fov), dH = needH / 2 / Math.tan(vf / 2), dW = needW / 2 / Math.tan(vf / 2) / cam.aspect;
    const d = Math.max(dH, dW) * 1.02;
    cam.position.set(d * 0.22, BY + d * 0.24, d); cam.lookAt(0.18, BY - 0.12, 0); cam.updateProjectionMatrix(); kick();
  }

  // ---- 動畫（只有在動時才一直畫）----
  let raf = 0, alive = true, blink = 0;
  const ease = t => { const s = 1.25; t -= 1; return t * t * ((s + 1) * t + s) + 1; }; // 停的時候稍微回彈
  function frame() {
    raf = 0; if (!alive) return; const t = now(); let busy = false;
    for (const re of reels) if (!re.done) {
      const u = Math.min(1, (t - re.t0) / re.dur); re.ang = re.from + (re.to - re.from) * ease(u); place(re);
      if (u >= 1) { re.done = true; re.ang = re.to; place(re); const f = re.onStop; re.onStop = null; f && f(); } else busy = true;
    }
    if (pull.t0 >= 0) { const u = (t - pull.t0) / 650; arm.rotation.x = 1.75 * Math.max(0, Math.min(1, u < 0.3 ? u / 0.3 : 1 - (u - 0.3) / 0.7)); if (u >= 1) { pull.t0 = -1; arm.rotation.x = 0; } else busy = true; }
    // 眼睛跟著轉輪動一動
    const look = busy ? Math.sin(t / 120) * 0.035 : 0; for (const e of eyes) { e.userData.p.position.x = 0.02 + look; }
    renderer.render(S, cam); if (busy) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && alive) raf = requestAnimationFrame(frame); }

  // ---- 對外 ----
  // 初始畫面：grid[輪][排]
  function setGrid(grid) { reels.forEach((re, r) => { re.sym = re.sym.map(() => o.rand()); setFace(re, grid[r]); paint(re); re.ang = angFor(re.pos); place(re); }); kick(); }
  // 轉到新結果；durs[r] 毫秒；onStop(r) 每輪停下時叫
  function spin(grid, durs, onStop) {
    pull.t0 = now();
    reels.forEach((re, r) => {
      const keep = new Set([0, 1, 2].map(row => slotAt(re, row)));
      const steps = N * (2 + r) + N / 2;   // 至少轉兩三圈，終點在原本看不到的那半圈
      re.pos = (re.pos + steps) % N;
      for (let k = 0; k < N; k++) if (!keep.has(k)) re.sym[k] = o.rand();
      setFace(re, grid[r]); paint(re);
      re.from = re.ang; re.to = re.ang + steps * STEP; re.t0 = now(); re.dur = durs[r]; re.done = false; re.onStop = () => onStop && onStop(r);
    });
    kick();
  }
  // 第 r 輪第 row 排中心在畫面上的位置（給中獎線用），單位：host 的 CSS px
  const v = new T.Vector3();
  function screen(r, row) {
    const re = reels[r]; const a = (row - 1) * STEP; // 正面上下各一格
    v.set(re.piv.position.x, re.piv.position.y - Math.sin(a) * R, re.piv.position.z + Math.cos(a) * R);
    M.localToWorld(v); v.project(cam); return { x: (v.x + 1) / 2 * W0(), y: (1 - v.y) / 2 * H0() };
  }
  function hitLever(x, y) { // 點到拉桿附近
    const b = new T.Vector3(); ball.getWorldPosition(b); b.project(cam); const bx = (b.x + 1) / 2 * W0(), by = (1 - b.y) / 2 * H0();
    const h = new T.Vector3(); hub.getWorldPosition(h); h.project(cam); const hx = (h.x + 1) / 2 * W0(), hy = (1 - h.y) / 2 * H0();
    return Math.abs(x - bx) < 34 && y > by - 34 && y < hy + 20;
  }
  function dispose() { alive = false; if (raf) cancelAnimationFrame(raf); S.traverse(m => { if (m.geometry) m.geometry.dispose(); const ms = m.material ? [].concat(m.material) : []; ms.forEach(x => { x.map && x.map.dispose(); x.dispose(); }); }); renderer.dispose(); try { renderer.forceContextLoss(); } catch (e) { } renderer.domElement && renderer.domElement.remove && renderer.domElement.remove(); }
  fit();
  return { fit, setGrid, spin, screen, hitLever, dispose, render: () => renderer.render(S, cam), _reels: reels, _arm: arm, _frame: frame };
}
