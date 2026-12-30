// JAPAN FREE Walking：大老二／十三支「2D 牌桌」試做版（Melvin 12/30）
// 角色直接用 Melvin 的 IP 六視圖原圖（不重畫），只讓眼珠、眨眼、嘴巴、手、身體小幅度動。
// 盆栽就是牠們的椅子。房間和桌子的背景圖是從 3D 房間拍下來的。
// 跟 bigtwo3d.js 一樣的介面（createTable → setChars / setRoom / setActive / screen / setMode），bigtwo.js 可以直接換用。
// 醜萌怪等角色 © JP Walking（melvinpy），未經同意請勿使用。
const DIR = new URL('./bigtwo2d/', import.meta.url).href;
export const ROOMS = ['亂亂遊戲間', '亂亂車庫', '夜市小攤'];
let RIG = null, GEO = null, TABLE = null;
const IMG = {};
function img(src) { if (IMG[src]) return IMG[src]; const p = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = DIR + src; }); p.then(i => { p.img = i; }); IMG[src] = p; return p; }
const boot = Promise.all([fetch(DIR + 'rig.json').then(r => r.json()), fetch(DIR + 'geo.json').then(r => r.json()), img('table.webp')])
  .then(([r, g, t]) => { RIG = r; GEO = g; TABLE = t; });

// 座位：0 自己（背影，在最前面）、1 右（3/4 側面朝左）、2 對面（正面，坐在桌子後面）、3 左（3/4 側面左右翻過來）
function seats() { const { cx, cy, rx, ry, H } = GEO; return [
  { x: cx, y: H * .84, s: 1.3, v: 'back', fl: false },
  { x: cx + rx * .8, y: cy + ry * .55, s: 1.05, v: 'q', fl: false },
  { x: cx, y: cy - ry * .62, s: .95, v: 'front', fl: false },
  { x: cx - rx * .8, y: cy + ry * .55, s: 1.05, v: 'q', fl: true }]; }

const rnd = (a, b) => a + Math.random() * (b - a), ss = x => x * x * (3 - 2 * x), cl = (x, a, b) => Math.max(a, Math.min(b, x));

export function createTable(host, opts = {}) {
  const cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; host.appendChild(cv);
  const ctx = cv.getContext('2d'), off = document.createElement('canvas'), ox = off.getContext('2d');
  let W = 1, H = 1, dpr = 1, sc = 1, oX = 0, oY = 0, room = Math.max(0, Math.min(2, opts.room | 0)), mode = 'table', active = -1, alive = true, raf = 0, last = 0, ready = false;
  const chars = [null, null, null, null];
  function fit() { W = host.clientWidth || 1; H = host.clientHeight || 1; dpr = Math.min(devicePixelRatio || 1, 2.5); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    if (GEO) { sc = Math.max(W / GEO.W, H / GEO.H); oX = (W - GEO.W * sc) / 2; oY = 24; } draw(performance.now()); } // 整個往下移一點，對面那隻頭上留空間放名牌
  const toCss = (x, y) => ({ x: oX + x * sc, y: oY + y * sc });
  function setChars(list) {
    for (let k = 0; k < 4; k++) { const v = list[k]; if (!v) { chars[k] = null; continue; }
      const t = ((v.type % 10) + 10) % 10, c = { t, at: null, ph: rnd(0, 9), blinkAt: rnd(.5, 3), blink: -1, gaze: [0, 0], gT: [0, 0], gNext: 0, play: -9, mutter: -9, nextMutter: rnd(2, 6) };
      img('m' + t + '.webp').then(i => { c.at = i; draw(performance.now()); }); chars[k] = c; }
    draw(performance.now());
  }
  function setActive(k) { if (k === active) return; const now = performance.now() / 1000; if (active >= 0 && chars[active]) chars[active].play = now; active = k; if (k >= 0 && chars[k]) chars[k].mutter = now; }
  function setRoom(n) { room = Math.max(0, Math.min(2, n | 0)); img('bg' + room + '.jpg').then(() => draw(performance.now())); }
  function bg() { const p = img('bg' + room + '.jpg'); if (!p.img) return false; ctx.drawImage(p.img, 0, 0, GEO.W, GEO.H); return true; }
  // 眼睛要看的方向（畫面座標）
  function target(k, now) {
    const S = seats(), c = chars[k], me = S[k];
    if (active >= 0 && active !== k && chars[active]) { const a = S[active], h = pieceH(active); return [a.x, a.y - h * .6]; }
    if (active === k) return [me.x + (me.fl ? -1 : 1) * 4, me.y - pieceH(k) * .2]; // 輪到自己：低頭看手上的牌
    if (now > c.gNext) { c.gNext = now + rnd(1.4, 3.2); const opts2 = [[GEO.cx, GEO.cy], [GEO.cx + rnd(-80, 80), GEO.cy + rnd(-30, 30)]]; for (let j = 0; j < 4; j++) if (j !== k && chars[j]) opts2.push([S[j].x, S[j].y - pieceH(j) * .6]); c.gT = opts2[Math.floor(Math.random() * opts2.length)]; }
    return c.gT;
  }
  function pieceH(k) { const c = chars[k]; if (!c || !RIG) return 300; const S = seats()[k], r = RIG[c.t].r[S.v]; return r[3] * S.s; }
  function drawChar(k, now) {
    const c = chars[k]; if (!c || !c.at) return; const S = seats()[k], R = RIG[c.t], at = c.at, rc = R.r[S.v], m = R.m[S.v], w = rc[2], h = rc[3];
    const T = now + c.ph, pd = now - c.play, play = pd > 0 && pd < .9 ? Math.sin(pd / .9 * Math.PI) : 0, hop = pd > 0 && pd < .35 ? Math.sin(pd / .35 * Math.PI) : 0;
    ctx.save(); ctx.translate(S.x, S.y); ctx.scale(S.s * (S.fl ? -1 : 1), S.s); ctx.translate(-w / 2, -h);
    const blit = (key, dx, dy) => { const r = R.r[key]; ctx.drawImage(at, r[0], r[1], r[2], r[3], dx, dy, r[2], r[3]); };
    blit(S.v, 0, 0);
    // 身體輕輕呼吸，出牌時往上伸一下（只拉長盆栽以上，只會變大不會變小，原圖不會露出來）
    const pot = m.pot || h * .68, br = 1 + .012 * (.5 + .5 * Math.sin(T * 2.4)) + .045 * hop;
    ctx.save(); ctx.beginPath(); ctx.rect(-4, -40, w + 8, pot + 40); ctx.clip(); ctx.translate(0, pot); ctx.scale(1, br); ctx.translate(0, -pot); blit(S.v, 0, 0);
    if (S.v !== 'back') {
      // 眼珠：在眼白裡朝要看的地方飄；眼皮：每幾秒眨一次
      const e = m.eye, bb = e.bb, bw = bb[2] - bb[0], bh = bb[3] - bb[1];
      const tg = target(k, now), ex = S.x + (S.fl ? -1 : 1) * (e.px - w / 2) * S.s, ey = S.y + (e.py - h) * S.s;
      let dx = tg[0] - ex, dy = tg[1] - ey; const dl = Math.hypot(dx, dy) || 1; dx = dx / dl * (S.fl ? -1 : 1); dy /= dl;
      const md = Math.min(bw, bh) * .2; c.gaze[0] += (dx * md - c.gaze[0]) * .25; c.gaze[1] += (dy * md * .8 - c.gaze[1]) * .25;
      if (now > c.blinkAt) { c.blink = now; c.blinkAt = now + rnd(2.2, 5.5); if (Math.random() < .2) c.blinkAt = now + .32; }
      const bd = now - c.blink, bk = bd >= 0 && bd < .18 ? 1 - Math.abs(bd / .09 - 1) : 0;
      off.width = bw; off.height = bh; ox.clearRect(0, 0, bw, bh); const pr = R.r[S.v + '_pup'];
      ox.drawImage(at, pr[0], pr[1], pr[2], pr[3], e.px - e.P - bb[0] + c.gaze[0], e.py - e.P - bb[1] + c.gaze[1], pr[2], pr[3]);
      if (bk > .02) { const L = e.lid, y = bh * ss(bk) * 1.15; ox.fillStyle = `rgb(${L[0]},${L[1]},${L[2]})`; ox.beginPath(); ox.moveTo(0, 0); ox.lineTo(bw, 0); ox.lineTo(bw, y - bh * .12); ox.quadraticCurveTo(bw / 2, y + bh * .18, 0, y - bh * .12); ox.closePath(); ox.fill();
        ox.strokeStyle = `rgba(${L[0] * .45 | 0},${L[1] * .45 | 0},${L[2] * .45 | 0},.6)`; ox.lineWidth = 2; ox.beginPath(); ox.moveTo(bw, y - bh * .12); ox.quadraticCurveTo(bw / 2, y + bh * .18, 0, y - bh * .12); ox.stroke(); }
      const rr = R.r[S.v + '_reg']; ox.globalCompositeOperation = 'destination-in'; ox.drawImage(at, rr[0], rr[1], rr[2], rr[3], 0, 0, bw, bh); ox.globalCompositeOperation = 'source-over';
      ctx.drawImage(off, bb[0], bb[1]);
      // 嘴巴：輪到牠時碎念、出牌時張大（只往下拉開）
      if (now > c.nextMutter) { c.mutter = now; c.nextMutter = now + rnd(4, 9); }
      const md2 = now - c.mutter, mut = md2 > 0 && md2 < 1.4 ? .09 * (.5 - .5 * Math.cos(md2 * 2 * Math.PI * 2.2)) : 0, mo = mut + .3 * play;
      if (mo > .005) { const mb = m.mouth, mw = mb[2] - mb[0], mx = mb[0] + mw / 2, my = mb[1] + 3, mr = R.r[S.v + '_mouth'];
        ctx.save(); ctx.translate(mx, my); ctx.scale(1 + mo * .15, 1 + mo); ctx.translate(-mx, -my); ctx.drawImage(at, mr[0], mr[1], mr[2], mr[3], mb[0], mb[1], mr[2], mr[3]); ctx.restore(); }
      // 手和牌：上下晃，出牌時往前推（放大一點、往下一點）
      const hb = m.hands, hr = R.r[S.v + '_hands'], hx = (hb[0] + hb[2]) / 2, hy = (hb[1] + hb[3]) / 2, hs = 1.015 + .12 * play, hyo = -3 * Math.sin(T * 3.3) + 12 * play;
      ctx.save(); ctx.translate(hx, hy + hyo); ctx.scale(hs, hs); ctx.translate(-hx, -hy); ctx.drawImage(at, hr[0], hr[1], hr[2], hr[3], hb[0], hb[1], hr[2], hr[3]); ctx.restore();
    }
    ctx.restore(); ctx.restore();
  }
  function draw(t) {
    if (!ready || W < 2) return; const now = t / 1000;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#2a2a2a'; ctx.fillRect(0, 0, W, H);
    ctx.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * oX, dpr * oY);
    if (!bg()) return;
    if (mode === 'parade') return;
    drawChar(2, now); const tb = GEO.table; ctx.drawImage(TABLE, tb[0], tb[1], tb[2] - tb[0], tb[3] - tb[1]);
    drawChar(1, now); drawChar(3, now); drawChar(0, now);
  }
  function loop(t) { if (!alive) return; raf = requestAnimationFrame(loop); if (mode === 'parade') return; if (t - last < 33) return; last = t; if (!document.hidden && host.isConnected && host.clientWidth > 0) draw(t); }
  boot.then(() => { ready = true; setRoom(room); fit(); raf = requestAnimationFrame(loop); }).catch(() => {});
  const ro = new ResizeObserver(fit); ro.observe(host);
  function screen(k, part) {
    if (!GEO) return { x: W / 2, y: H / 2 };
    if (part === 'center') return toCss(GEO.cx, GEO.cy);
    const S = seats()[k]; if (part === 'head') return toCss(S.x, S.y - pieceH(k) - 8);
    return toCss(S.x, S.y);
  }
  return {
    setMode(m, n) { mode = m; if (m === 'parade' && n != null) setRoom(n); else if (m === 'parade') setRoom(Math.floor(Math.random() * 3)); draw(performance.now()); },
    setChars, setRoom, screen, setActive, view: {}, refit: fit,
    dispose() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); cv.remove(); },
  };
}
