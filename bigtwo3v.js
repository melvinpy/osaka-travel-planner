// JAPAN FREE Walking：大老二／十三支「試做版 3D 萌怪」（Melvin 12/30）
// 模型是照 Melvin 的六視圖輪廓切出來的（visual hull），顏色直接用他的原圖：
// 每一點從正面、3/4 前、側面、3/4 後、背面五張圖投影取色（圖集在 bigtwo3v/m*.webp），盆栽是單色。
// 共 11 隻：Melvin 的 10 隻＋CHARACTER 06（豹紋金髮，2026-12-30 加入，m10）。12/30 起 11 隻都用大張六視圖（864×1152）建，比較清楚。
// 醜萌怪等角色 © JP Walking（melvinpy），未經同意請勿使用。
const DIR = new URL('./bigtwo3v/', import.meta.url).href;
const VIEWS = [0, 22, -90, 202, 180].map(d => d * Math.PI / 180); // 正面、3/4 前、側面、3/4 後、背面
const CW = 116, CH = 154;
const VQ = '?v=5'; // 換了模型就加 1（12/30 v5：修臉上的橫向折痕），手機才不會拿到舊檔 // 原圖一格的大小（像素）
const VS = `attribute vec3 wa; attribute vec3 wb; varying vec3 vP; varying vec3 vA; varying vec3 vB; varying vec3 vC; varying float vL;
void main() { vP = position / 16.0; vA = wa; vB = wb; vC = color; vec3 n = normalize(normal); vL = .9 + .1 * max(dot(n, normalize(vec3(.3, .8, .5))), 0.);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FS = `uniform sampler2D map; uniform vec3 cal[5]; uniform vec2 dir[5]; varying vec3 vP; varying vec3 vA; varying vec3 vB; varying vec3 vC; varying float vL;
vec3 tk(int k) { vec3 c = cal[k]; float u = dot(vP.xz, dir[k]) * c.x + c.y, r = c.z - vP.y * c.x;
  vec2 q = vec2((float(k) * ${CW}. + (u + .5) / 4.) / ${CW * 5}., ((r + .5) / 4.) / ${CH}.); return texture2D(map, q).rgb; }
void main() { float s = vA.x + vA.y + vA.z + vB.x + vB.y + vB.z + 1e-4;
  vec3 c = tk(0) * vA.x + tk(1) * vA.y + tk(2) * vA.z + tk(3) * vB.x + tk(4) * vB.y + vC * vB.z;
  gl_FragColor = vec4(c / s * vL, 1.0); }`;
let META = null;
export function buildMon(T, buf, m, tex) {
  const u32 = new Uint32Array(buf, 0, 2), nv = u32[0], nf = u32[1]; let o = 8;
  const pos = new Int16Array(buf, o, nv * 3); o += nv * 6; o += (4 - o % 4) % 4;
  const w = new Uint8Array(buf, o, nv * 6); o += nv * 6; const col = new Uint8Array(buf, o, nv * 3); o += nv * 3; o += (4 - o % 4) % 4;
  const idx = new Uint16Array(buf, o, nf * 3);
  const wa = new Uint8Array(nv * 3), wb = new Uint8Array(nv * 3);
  for (let i = 0; i < nv; i++) { wa[i * 3] = w[i * 6]; wa[i * 3 + 1] = w[i * 6 + 1]; wa[i * 3 + 2] = w[i * 6 + 2]; wb[i * 3] = w[i * 6 + 3]; wb[i * 3 + 1] = w[i * 6 + 4]; wb[i * 3 + 2] = w[i * 6 + 5]; }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(Float32Array.from(pos), 3));
  g.setAttribute('wa', new T.BufferAttribute(wa, 3, true)); g.setAttribute('wb', new T.BufferAttribute(wb, 3, true)); g.setAttribute('color', new T.BufferAttribute(col, 3, true));
  g.setIndex(new T.BufferAttribute(idx, 1)); g.computeVertexNormals();
  tex.flipY = false; tex.colorSpace = T.NoColorSpace; tex.magFilter = T.LinearFilter; tex.minFilter = T.LinearMipmapLinearFilter; tex.needsUpdate = true;
  const C = ['front', 'q', 'side', 'bq', 'back'];
  const mat = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, vertexColors: true, toneMapped: false,
    uniforms: { map: { value: tex }, cal: { value: C.map(n => new T.Vector3(...m.cal[n])) }, dir: { value: VIEWS.map(p => new T.Vector2(Math.cos(p), -Math.sin(p))) } } });
  const me = new T.Mesh(g, mat); me.scale.setScalar(1 / 16); me.castShadow = true;
  return me;
}
// 載入第 t 隻（0–9），回傳高度 1 的模型（腳底在 y=0，臉朝 +z）
export async function loadMon(T, t, nocard) { // nocard：麻將用，手上沒拿撲克牌的版本（m*n.webp）
  if (!META) META = fetch(DIR + 'vh.json' + VQ).then(r => r.json());
  const [m, buf, tex] = await Promise.all([META, fetch(DIR + 'm' + t + '.bin' + VQ).then(r => r.arrayBuffer()), new T.TextureLoader().loadAsync(DIR + 'm' + t + (nocard ? 'n' : '') + '.webp' + VQ)]);
  const mm = m[t], me = buildMon(T, buf, mm, tex), g = new T.Group(), k = 1 / mm.top;
  me.scale.setScalar(k / 16); g.add(me); g.userData.meta = mm; return g;
}
