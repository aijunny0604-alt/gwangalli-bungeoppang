// 절차적 노이즈 + PBR 텍스처(색/노멀/거칠기) 생성
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const PERM = (() => { const r = rng(77), p = [...Array(256).keys()]; for (let i = 255; i; i--) { const j = r() * (i + 1) | 0;[p[i], p[j]] = [p[j], p[i]]; } return new Uint8Array([...p, ...p]); })();
const VAL = (() => { const r = rng(5), v = new Float32Array(256); for (let i = 0; i < 256; i++) v[i] = r(); return v; })();
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// 주기 px,py 를 갖는 값 노이즈
export function vn(x, y, px = 256, py = px, s = 0) {
  let xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const x0 = ((xi % px) + px) % px, x1 = (x0 + 1) % px, y0 = ((yi % py) + py) % py, y1 = (y0 + 1) % py;
  const h = (a, b) => VAL[PERM[(PERM[(a + s) & 255] + b) & 255]];
  return lerp(lerp(h(x0, y0), h(x1, y0), fx), lerp(h(x0, y1), h(x1, y1), fx), fy);
}
export function fbm(u, v, fx, fy = fx, o = 4, s = 0) {
  let a = .5, t = 0, n = 0;
  for (let i = 0; i < o; i++) { t += a * vn(u * fx, v * fy, fx, fy, s + i * 17); n += a; a *= .5; fx *= 2; fy *= 2; }
  return t / n;
}
export const hex = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
export const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

let ANISO = 8;
function dt(data, n, srgb) {
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = ANISO;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
// fn(u,v) -> [r,g,b,height,roughness]
export function bake(n, fn, bump = 2) {
  const c = new Uint8Array(n * n * 4), h = new Float32Array(n * n), r = new Uint8Array(n * n * 4), m = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, o = fn(x / n, y / n), k = i * 4;
    c[k] = clamp(o[0]) * 255; c[k + 1] = clamp(o[1]) * 255; c[k + 2] = clamp(o[2]) * 255; c[k + 3] = 255;
    h[i] = o[3]; r[k] = 255; r[k + 1] = clamp(o[4]) * 255; r[k + 2] = 0; r[k + 3] = 255;
  }
  const s = bump * n / 64;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const a = h[y * n + (x + n - 1) % n], b = h[y * n + (x + 1) % n], d = h[((y + n - 1) % n) * n + x], e = h[((y + 1) % n) * n + x];
    let nx = (a - b) * s, ny = (d - e) * s; const l = 1 / Math.hypot(nx, ny, 1), k = (y * n + x) * 4;
    m[k] = (nx * l * .5 + .5) * 255; m[k + 1] = (ny * l * .5 + .5) * 255; m[k + 2] = (l * .5 + .5) * 255; m[k + 3] = 255;
  }
  return { map: dt(c, n, true), normalMap: dt(m, n), roughnessMap: dt(r, n) };
}
const cache = {};
const lazy = (k, f) => cache[k] ||= f();

const wood = (a, b, planks, rough, seam = 1) => bake(512, (u, v) => {
  const p = v * planks, id = Math.floor(p), f = p - id, off = VAL[id * 37 & 255];
  const w = vn(u * 4 + off * 9, v * planks * 2, 256, 256, id) * .5;
  const g = fbm(u + off, v, 3, planks * 14, 4, id * 3), ring = Math.sin((f * 5 + w * 6 + off * 10 + fbm(u + off, v, 2, 6, 3) * 5) * 3.1) * .5 + .5;
  const e = seam ? Math.min(f, 1 - f) * 2 : 1, gap = ss(0, .045, e);
  const t = clamp(g * .7 + ring * .3 + (off - .5) * .45);
  const c = mix3(a, b, t), k = .3 + .7 * gap;
  return [c[0] * k, c[1] * k, c[2] * k, g * .35 + ring * .08 + gap * .8, rough + g * .2];
}, 1.1);

export const T = {
  oak: () => lazy('oak', () => wood(hex(0x7d4c28), hex(0xc08a55), 6, .5)),
  dark: () => lazy('dark', () => wood(hex(0x2c1a11), hex(0x5d3a24), 5, .5)),
  chalet: () => lazy('chalet', () => wood(hex(0x5e3519), hex(0x9c6334), 7, .65)),
  hinoki: () => lazy('hinoki', () => wood(hex(0xc99b62), hex(0xe9c890), 1, .34, 0)),
  iron: () => lazy('iron', () => bake(256, (u, v) => { const n = fbm(u, v, 24, 24, 3), m = fbm(u, v, 4, 4, 4, 9); const k = .30 + n * .10 + m * .12; return [k * 1.05, k, k * .96, n, .30 + m * .28]; }, .35)),
  steel: () => lazy('steel', () => bake(512, (u, v) => { const n = fbm(u, v, 5, 5, 5, 3), m = fbm(u, v, 14, 14, 4, 23), sc = ss(.80, .84, vn(u * 40 + v * 6, v * 160, 256)) * .5; const k = .70 + m * .06 + sc * .06; return [k * .99, k, k * 1.02, m * .10, .30 + n * .20 + m * .06 - sc * .06]; }, .10)),
  tarp: () => lazy('tarp', () => bake(512, (u, v) => { const w = (Math.sin(u * 800) * Math.sin(v * 800)) * .1, m = fbm(u, v, 4, 4, 5), c = mix3(hex(0xb52a1a), hex(0xe8502f), m); return [...c, m * 2 + w, .55 + m * .2]; }, .5)),
  snow: () => lazy('snow', () => bake(512, (u, v) => { const n = fbm(u, v, 6, 6, 6), g = vn(u * 256, v * 256, 256), k = .86 + n * .12; return [k * .95, k * .98, k * 1.03, n * 2.2 + g * .1, .7 + g * .2]; }, .9)),
  paver: () => lazy('paver', () => bake(512, (u, v) => {
    const r = Math.floor(v * 8), x = u * 4 + (r & 1) * .5, i = Math.floor(x) % 4, fx = x - Math.floor(x), fy = v * 8 - r, e = Math.min(Math.min(fx, 1 - fx) * 2, Math.min(fy, 1 - fy));
    const gap = ss(.02, .09, e), n = fbm(u, v, 12, 12, 5), id = VAL[(i * 13 + r * 57) & 255], s = ss(.46, .62, fbm(u, v, 4, 4, 5, 40) + (1 - gap) * .12);
    const c = mix3(mix3(hex(0x5b4f4a), hex(0x857468), id * .6 + n * .4).map(q => q * (.35 + .65 * gap)), [.88, .91, .97], s); return [...c, gap * .5 * (1 - s) + s * (.6 + n * .3), .55 + s * .3 + n * .1];
  }, 1.4)),
  knit: () => lazy('knit', () => bake(256, (u, v) => {
    const N = 10, fx = (u * N - Math.floor(u * N)) * 2 - 1, y = v * N * 1.0 + Math.abs(fx) * .62, fy = (y - Math.floor(y)) * 2 - 1;
    const h = Math.sqrt(Math.max(0, 1 - fy * fy * .92)) * Math.max(0, 1 - Math.pow(Math.abs(Math.abs(fx) - .5) * 2, 2.4)), f = vn(u * 128, v * 128, 128);
    const k = .42 + h * .52 + f * .1; return [k, k, k, h * 1.3 + f * .15, .92];
  }, 1.1)),
  cloth: () => lazy('cloth', () => bake(256, (u, v) => { const a = Math.sin(u * 402) * .5 + .5, b = Math.sin(v * 402) * .5 + .5, m = fbm(u, v, 5, 5, 4), k = .86 + a * b * .1 + m * .06; return [k, k, k, a * b * .3 + m * .7, .75]; }, .5)),
  marble: () => lazy('marble', () => bake(512, (u, v) => { const w = fbm(u, v, 3, 3, 5) * 1.4, q = Math.abs(Math.sin((u * 2 + v + w * 1.5) * Math.PI * 2)), a = Math.pow(1 - q, 9), n = fbm(u, v, 5, 5, 5, 30), c = mix3([.93, .92, .90], [.52, .47, .43], clamp(a * .8 + ss(.55, .8, n) * .25)); return [...c, 0, .13 + a * .1]; }, 0)),
  terrazzo: () => lazy('terrazzo', () => bake(512, (u, v) => {
    const N = 22; let bd = 9, bi = 0; const X = u * N, Y = v * N, ix = Math.floor(X), iy = Math.floor(Y);
    for (let a = -1; a < 2; a++)for (let b = -1; b < 2; b++) { const cx = (ix + a + N) % N, cy = (iy + b + N) % N, k = PERM[(PERM[cx] + cy) & 255], dx = ix + a + VAL[k] - X, dy = iy + b + VAL[(k + 91) & 255] - Y, d = Math.abs(dx) + Math.abs(dy) * .8 + Math.hypot(dx, dy) * .4; if (d < bd) { bd = d; bi = k; } }
    const col = [hex(0xc98b6b), hex(0x8d8a80), hex(0xe0b27c), hex(0x5f6a6b)][bi & 3], c = mix3([.92, .89, .84], col, ss(.42, .36, bd) * (VAL[bi] > .35 ? 1 : 0)); return [...c, 0, .22];
  }, 0)),
  plaster: () => lazy('plaster', () => bake(256, (u, v) => { const n = fbm(u, v, 6, 6, 5), k = .84 + n * .14; return [k, k, k, n, .85]; }, .9)),
};
export function mat(t, o = {}) {
  const { nk = 1, rep, phys, ...r } = o, p = { ...(t || {}), ...r };
  if (rep && t) for (const k of ['map', 'normalMap', 'roughnessMap']) { p[k] = t[k].clone(); p[k].repeat.set(...[].concat(rep, rep).slice(0, 2)); p[k].needsUpdate = true; }
  const m = phys ? new THREE.MeshPhysicalMaterial(p) : new THREE.MeshStandardMaterial(p);
  if (t) m.normalScale.set(nk, nk); return m;
}
// 미터 단위 UV
export function wuv(g, k = 1) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)), c = Math.abs(n.getZ(i));
    const q = b >= a && b >= c ? [x, z] : a >= c ? [z, y] : [x, y]; uv[i * 2] = q[0] * k; uv[i * 2 + 1] = q[1] * k;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
export function box(par, w, h, d, m, x = 0, y = 0, z = 0, r = .01, k = 1) {
  const g = wuv(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), k), o = new THREE.Mesh(g, m);
  o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; par?.add(o); return o;
}
export function add(par, g, m, x = 0, y = 0, z = 0, sh = true) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = sh; par?.add(o); return o; }
export function lathe(pts, seg = 48) { let a = 0; for (let i = 1; i < pts.length; i++) a += (pts[i][0] + pts[i - 1][0]) * (pts[i][1] - pts[i - 1][1]); if (a < 0) pts = [...pts].reverse(); return new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg); }
export const glow = (c, i) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) });
export function label(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
let _soft; export const soft = () => _soft ||= label(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.4, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
export const near = o => { o.traverse(c => { if (!c.isLight) c.layers.set(1); }); return o; };
// 전나무 가지
const sprigMat = () => lazy('sprig', () => {
  const t = label(256, 256, (g) => {
    const r = rng(3); g.lineCap = 'round'; const br = (x, y, a, l, d) => {
      const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l; g.strokeStyle = '#4a3522'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke();
      for (let i = 0; i < l * 1.1; i++) { const t = i / (l * 1.1), px = lerp(x, ex, t), py = lerp(y, ey, t); for (const s of [-1, 1]) { const q = a + s * (.75 + r() * .35), n = (17 + r() * 9) * (1 - t * .5), sn = r() > .86; g.strokeStyle = sn ? '#dfe9ef' : `hsl(${138 + r() * 18},${30 + r() * 18}%,${15 + r() * 20}%)`; g.lineWidth = 1.7; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(q) * n, py + Math.sin(q) * n); g.stroke(); } }
      if (d) for (const [k, s] of [[.25, -1], [.35, 1], [.55, -1], [.62, 1]]) br(lerp(x, ex, k), lerp(y, ey, k), a + s * .7, l * .42 * (1.2 - k), 0);
    }; br(128, 250, -Math.PI / 2, 205, 1);
  });
  return new THREE.MeshStandardMaterial({ map: t, alphaTest: .35, side: THREE.DoubleSide, roughness: .8 });
});
export function sprigs(list) { // [{p,dir,s,roll}]
  const g = new THREE.PlaneGeometry(1, 1, 2, 2); g.translate(0, .5, 0); const a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, -.25 * a.getX(i) ** 2 * 2 - .12 * a.getY(i) ** 2);
  g.computeVertexNormals(); const m = new THREE.InstancedMesh(g, sprigMat(), list.length), o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), c = new THREE.Color(), r = rng(9);
  list.forEach((e, i) => { o.position.copy(e.p); o.quaternion.setFromUnitVectors(up, e.dir); q.setFromAxisAngle(up, e.roll || 0); o.quaternion.multiply(q); o.scale.setScalar(e.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setHSL(.36, .1, .72 + r() * .28)); });
  m.castShadow = true; m.receiveShadow = true; return m;
}
export function garland(pts, dens = 60, size = .16, bulbs = true) {
  const G = new THREE.Group(), cv = new THREE.CatmullRomCurve3(pts), n = Math.ceil(cv.getLength() * dens), r = rng(n), L = [], B = [];
  for (let i = 0; i < n; i++) { const t = i / n, p = cv.getPointAt(t), tg = cv.getTangentAt(t); const d = new THREE.Vector3(r() - .5, r() - .5, r() - .5).multiplyScalar(1.6).add(tg.multiplyScalar(r() > .5 ? 1 : -1)).normalize(); L.push({ p, dir: d, s: size * (.7 + r() * .6), roll: r() * 6 }); if (i % 5 == 0) B.push(p.clone().add(new THREE.Vector3((r() - .5), (r() - .5), (r() - .5)).multiplyScalar(size * .9))); }
  G.add(sprigs(L));
  if (bulbs) { G.add(balls(B.filter((_, i) => i % 3), .011, glow(0xffc36b, 5))); const b = balls(B.filter((_, i) => i % 3 == 0), size * .16, new THREE.MeshPhysicalMaterial({ color: 0xc0201c, metalness: .35, roughness: .15, clearcoat: 1 })); G.add(b); }
  return G;
}
export function balls(ps, r, m, cols) {
  const o = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 16, 12), m, ps.length), x = new THREE.Matrix4(); ps.forEach((p, i) => { o.setMatrixAt(i, x.makeTranslation(p.x, p.y, p.z)); if (cols) o.setColorAt(i, cols[i % cols.length]); }); return o;
}
export function stringLights(a, b, n, sag, r = .028, col = 0xffb45a, I = 6) {
  const G = new THREE.Group(), f = t => new THREE.Vector3().lerpVectors(a, b, t).add(new THREE.Vector3(0, -sag * 4 * t * (1 - t), 0)), c = new THREE.CatmullRomCurve3([...Array(20)].map((_, i) => f(i / 19)));
  G.add(new THREE.Mesh(new THREE.TubeGeometry(c, 40, r * .16, 5), new THREE.MeshStandardMaterial({ color: 0x14100e }))); const ps = [...Array(n)].map((_, i) => f((i + .5) / n).add(new THREE.Vector3(0, -r * 1.7, 0)));
  G.add(balls(ps, r, glow(col, I))); G.add(balls(ps.map(p => p.clone().add(new THREE.Vector3(0, r * 1.15, 0))), r * .5, new THREE.MeshStandardMaterial({ color: 0x1a1512 }))); return G;
}
