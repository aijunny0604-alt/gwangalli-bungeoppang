// 붕어빵 조형(높이장) + 주철 빵틀
import * as THREE from 'three';
import { clamp, lerp, ss, vn, T, mat, add, box, lathe, rng } from './tex.js';
export const S = .155; // 붕어빵 길이(m)
const K = [[0, 0], [.03, .1], [.1, .172], [.25, .242], [.4, .258], [.55, .222], [.7, .135], [.78, .102], [.86, .14], [.95, .215], [1, .24]];
function half(s) {
  if (s <= 0) return 0; if (s < .03) return .1 * Math.sqrt(s / .03); if (s >= 1) return .24;
  let i = 1; while (s > K[i + 1][0]) i++; const [x0, y0] = K[i], [x1, y1] = K[i + 1], sl = j => { j = clamp(j, 1, K.length - 1); const a = K[Math.max(j - 1, 0)], b = K[Math.min(j + 1, K.length - 1)]; return (b[1] - a[1]) / (b[0] - a[0]); };
  const h = x1 - x0, t = (s - x0) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * sl(i) + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * sl(i + 1);
}
const bump = (a, b, x) => { const t = clamp((x - a) / (b - a)); return Math.sin(t * Math.PI) ** 1.3; };
const hw = (s, top) => half(s) + (top ? .038 * bump(.24, .64, s) : .022 * bump(.42, .66, s));
const xEnd = v => 1 - .1 * (1 - Math.abs(v) ** 1.6);
const gs = x => Math.exp(-x * x);
// 표면 높이와 결(색 입히기용)
function H(s, y) {
  const w = hw(s, y > 0); if (w <= 0) return [0, 0, 1]; const v = y / w, av = Math.abs(v), e = xEnd(clamp(av)), u = s / e; if (av >= 1 || u >= 1 || s <= 0) return [0, 0, 1];
  const edge = Math.pow(1 - av ** 3, .5) * Math.pow(1 - u ** 14, .5), th = lerp(.125, .06, ss(.6, .84, s)) * Math.pow(clamp(s / .16), .42);
  let r = 0; const d = Math.hypot(s - .145, y - .062) / .03;
  r += .022 * gs(d * 1.1) - .012 * gs((d - 1.55) * 3.2) + .009 * gs((d - 2.3) * 3);
  const g = s - (.275 - .5 * y * y); r += .016 * gs(g / .012) - .012 * gs((g + .022) / .011);
  r -= .016 * gs((y + .035 + s * .25) / .008) * ss(.085, .05, s);
  const pf = Math.hypot((s - .4) / .085, (y + .055 + (s - .4) * .35) / .045), pm = ss(1.05, .85, pf); r += pm * (.016 + .005 * Math.cos((y + (s - .4) * .35) * 330));
  const bm = ss(.29, .33, s) * ss(.76, .7, s) * ss(.9, .72, av) * (1 - pm); if (bm > 0) { const px = (s - .28) / .055, ro = Math.floor(px), cy = ((y / .066 + (ro & 1) * .5) % 1 + 1) % 1 - .5, q = px - ro - (.92 - 1.7 * cy * cy); r += bm * (.013 * gs(q * 5.2) - .007 * gs((q - .3) * 5)); }
  r += ss(.77, .83, s) * .010 * Math.cos(v * 20); r += ss(.76, .84, av) * bump(.24, .66, s) * .011 * Math.cos((s - y * .5) * 125);
  return [Math.max(0, th * edge + r * Math.min(1, edge * 1.5)), clamp(r / .016, -1, 1), Math.max(av, u ** 6)];
}
function mesh(P, N, A, R, I) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(A, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
let FG; export function fishGeo() {
  if (FG) return FG; const P = [], A = [], I = [], nu = 96, nv = 46;
  const sheet = (sd, sc, fl) => {
    const b = P.length / 3; for (let i = 0; i <= nu; i++)for (let j = 0; j <= nv; j++) {
      const v = Math.sin((j / nv * 2 - 1) * Math.PI / 2), s = (i / nu) ** 1.3 * xEnd(v), y = v * hw(s, v > 0); let [h, r, e] = H(s, y), x = s, yy = y;
      if (fl) { const k = 1 + sc * (.55 + .9 * vn(s * 14, y * 14 + 40)); x = .5 + (s - .5) * k; yy = y * (1 + sc * 2.2 * (.5 + .9 * vn(s * 14, y * 14 + 90))); h = .009 * (1 - Math.abs(v) ** 8); r = .5; e = 2; }
      P.push((x - .5) * S, h * S * sd, -yy * S); A.push(r, sd, e);
    }
    for (let i = 0; i < nu; i++)for (let j = 0; j < nv; j++) { const a = b + i * (nv + 1) + j, c = a + nv + 1; sd > 0 ? I.push(a, c, a + 1, a + 1, c, c + 1) : I.push(a, a + 1, c, a + 1, c + 1, c); }
  }; sheet(1, 0, 0); sheet(-1, 0, 0); sheet(1, .045, 1); sheet(-1, .045, 1); return FG = mesh(P, 0, A, 0, I);
}
const NOI = `float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float f3(vec3 p){return n3(p)*.5+n3(p*2.1)*.27+n3(p*4.3)*.15+n3(p*9.)*.08;}`;
export { NOI };
export function fishMat(a, b) {
  const m = new THREE.MeshPhysicalMaterial({ roughness: .5, clearcoat: .22, clearcoatRoughness: .4, side: THREE.DoubleSide, sheen: .08, sheenColor: 0xffb060, sheenRoughness: .5 });
  const U = m.userData.u = { uA: { value: a }, uB: { value: b }, uBite: { value: 9 }, uSeed: { value: Math.random() * 50 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aR;varying vec3 vR,vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=aR;vP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vR,vP;uniform float uA,uB,uBite,uSeed;float gT;' + NOI)
      .replace('#include <color_fragment>', `#include <color_fragment>
      {float bx=vP.x+.007*cos(vP.z*260.);if(bx>uBite)discard;
      float n=f3(vP*95.+uSeed),n2=f3(vP*330.+uSeed);float b=vR.y>0.?uA:uB;float ed=vR.z>1.5?-.12:smoothstep(.72,1.,vR.z);
      float t=b*(1.+(n-.5)*.75+(n2-.5)*.25)+vR.x*.13*b-ed*.36*b;gT=t;
      vec3 c=mix(vec3(.74,.54,.26),vec3(.60,.27,.058),smoothstep(.12,.52,t));c=mix(c,vec3(.36,.115,.022),smoothstep(.58,1.05,t));c=mix(c,vec3(.12,.042,.014),smoothstep(1.12,1.45,t));c=mix(c,vec3(.018,.012,.01),smoothstep(1.5,1.9,t));
      c*=(.80+.30*n2)*mix(.50,1.12,smoothstep(-.75,.45,vR.x))*.82;if(!gl_FrontFacing)c=vec3(.93,.80,.52)*(.7+.4*n2);diffuseColor.rgb=c;}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(.62-.2*gT+.25*f3(vP*420.),.28,.95);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {float q=f3(vP*520.);normal=normalize(normal-.0016*vec3(dFdx(q),dFdy(q),0.)*120.);}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.06,.03,.01);');
  }; m.customProgramCacheKey = () => 'fish'; return m;
}
export const FILL = {
  pat: { n: '팥', c: 0x4a1512, ui: '#7a2a24', cost: 0, st: 0, d: '국산 팥을 뭉근하게 졸인 기본' },
  cream: { n: '슈크림', c: 0xf4cf55, ui: '#eebf3c', cost: 8000, st: 0, d: '바닐라빈 콕콕 커스터드' },
  goguma: { n: '고구마', c: 0xd98a2b, ui: '#cc7a22', cost: 16000, st: 1, d: '군고구마를 으깬 꿀무스' },
  choco: { n: '초코', c: 0x2c130a, ui: '#432012', cost: 26000, st: 1, d: '진하게 녹는 다크 초콜릿' },
  pizza: { n: '피자치즈', c: 0xd4502a, ui: '#d8512c', cost: 48000, st: 2, d: '쭉 늘어나는 모차렐라' },
  sesame: { n: '흑임자', c: 0x3a3836, ui: '#56524f', cost: 75000, st: 2, d: '고소하게 갈아낸 검은깨' },
  yuja: { n: '유자', c: 0xf2c024, ui: '#e0ad10', cost: 120000, st: 3, d: '남해 유자를 절인 상큼함' },
  truffle: { n: '트러플', c: 0x6a5238, ui: '#7d6345', cost: 200000, st: 4, d: '트러플 크림과 버섯 뒥셀' }
};
export const TOP = { sugar: { n: '눈꽃 슈가', ui: '#cfe0ea', st: 3 }, gold: { n: '금박', ui: '#d9a521', st: 4 }, zest: { n: '유자 제스트', ui: '#d8c81c', st: 4 } };
let FB; export function fillBlob(type, k = 1) {
  if (!FB) { FB = new THREE.SphereGeometry(1, 40, 24); const p = FB.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + .28 * (vn(x * 3 + 20, z * 3 + y * 2 + 20) - .5) + .16 * (vn(x * 8 + 40, z * 8 + y * 6 + 40) - .5); p.setXYZ(i, x * n, y * n, z * n); } FB.computeVertexNormals(); }
  const m = add(null, FB, new THREE.MeshPhysicalMaterial({ color: FILL[type].c, roughness: .36, clearcoat: .6, clearcoatRoughness: .25 })); m.scale.set(.044 * k, .0105 * k, .019 * k); return m;
}
export function makeFish(f) { // {type,a,b,top}
  const g = new THREE.Group(), m = add(g, fishGeo(), fishMat(f.a, f.b)); g.userData.m = m; const b = fillBlob(f.type, .92); b.castShadow = false; b.scale.y *= .9; g.add(b); if (f.top) g.add(topping(f.top)); return g;
}
export function topping(t) {
  const n = t == 'sugar' ? 420 : t == 'gold' ? 16 : 46, r = rng(n), geo = t == 'sugar' ? new THREE.IcosahedronGeometry(.0009, 0) : t == 'gold' ? new THREE.PlaneGeometry(.011, .008, 3, 3) : new THREE.BoxGeometry(.006, .0007, .0009);
  if (t == 'gold') { const p = geo.attributes.position; for (let i = 0; i < p.count; i++)p.setXYZ(i, p.getX(i) + (r() - .5) * .003, p.getY(i) + (r() - .5) * .003, (r() - .5) * .003); geo.computeVertexNormals(); }
  const m = new THREE.InstancedMesh(geo, t == 'sugar' ? new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .5, emissive: 0x333333 }) : t == 'gold' ? new THREE.MeshStandardMaterial({ color: 0xffc233, metalness: 1, roughness: .22, side: 2 }) : new THREE.MeshStandardMaterial({ color: 0xf5d020, roughness: .6 }), n), o = new THREE.Object3D(); let i = 0;
  while (i < n) { const s = t == 'sugar' ? .06 + r() * .85 : .3 + r() * .4, y = (r() - .5) * (t == 'sugar' ? .5 : .26), h = H(s, y)[0]; if (h < .02) continue; o.position.set((s - .5) * S, h * S + .0008, -y * S); o.rotation.set(t == 'gold' ? -1.57 + (r() - .5) * .8 : 0, t == 'gold' ? 0 : r() * 6, r() * .6); o.scale.setScalar(.6 + r() * .8); o.updateMatrix(); m.setMatrixAt(i++, o.matrix); }
  m.castShadow = false; return m;
}
// ---------- 빵틀 ----------
export const PW = S * 1.2, PD = S * .84; let PG, BG;
function plateGeo() {
  if (PG) return PG; const P = [], A = [], I = [], nx = 104, ny = 72;
  for (let i = 0; i <= nx; i++)for (let j = 0; j <= ny; j++) { const x = (i / nx - .5) * 1.2, y = (j / ny - .5) * .84, h = H(x + .5, y)[0]; P.push(x * S, -h * S, -y * S); A.push(0, 0, 0); }
  for (let i = 0; i < nx; i++)for (let j = 0; j < ny; j++) { const a = i * (ny + 1) + j, c = a + ny + 1; I.push(a, c, a + 1, a + 1, c, c + 1); }
  PG = mesh(P, 0, A, 0, I); const uv = []; for (let i = 0; i < P.length; i += 3)uv.push(P[i] * 7, P[i + 2] * 7); PG.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return PG;
}
export function batterGeo() {
  if (BG) return BG; const P = [], A = [], I = [], nu = 48, nv = 20; for (let i = 0; i <= nu; i++)for (let j = 0; j <= nv; j++) { const v = j / nv * 2 - 1, s = i / nu * xEnd(v); P.push((s - .5) * S * 1.02, .0012 * (1 - v * v) + .0006 * Math.sin(s * 30) * (1 - v * v), -v * hw(s, v > 0) * S * 1.02); A.push(0, 0, 0); }
  for (let i = 0; i < nu; i++)for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, c = a + nv + 1; I.push(a, c, a + 1, a + 1, c, c + 1); } return BG = mesh(P, 0, A, 0, I);
}
// 빵틀 등급: 무쇠, 두툼한 무쇠, 구리, 황동, 순금
const PT = [[0xc9c2bb, .55, 1.9, 1], [0x9aa0aa, .75, 2.2, .85], [[2.6, 1.15, .62], .62, 2.4, .62], [[2.7, 1.75, .55], .62, 2.5, .55], [[4.2, 2.5, .42], .60, 3.2, .42]];
export function plateTier(l) { plateM(); const [c, m, e, r] = PT[l]; Array.isArray(c) ? ironM.color.setRGB(...c) : ironM.color.set(c); ironM.metalness = m; ironM.envMapIntensity = e; ironM.roughness = r; }
const plateM = () => { ironM ||= mat(T.iron(), { metalness: .55, color: 0xc9c2bb, envMapIntensity: 1.9, side: THREE.DoubleSide }); };
let ironM, gripM; export function plate(mirror, handle) {
  plateM(); gripM ||= mat(T.oak(), { rep: [3, 3] });
  const g = new THREE.Group(), p = add(g, plateGeo(), ironM); const t = .005, y = -.012; box(g, PW + .008, .008, PD + .008, ironM, 0, -.026, 0, .003, 7);
  for (const s of [-1, 1]) { box(g, PW + .01, .03, t, ironM, 0, y - .001, s * (PD / 2 + t / 2 - .001), .002, 7); box(g, t, .03, PD + .01, ironM, s * (PW / 2 + t / 2 - .001), y - .001, 0, .002, 7); }
  if (handle) { const h = add(g, new THREE.CylinderGeometry(.004, .004, .03, 12), ironM, 0, -.012, PD / 2 + .015); h.rotation.x = Math.PI / 2; const k = add(g, lathe([[0, -.028], [.007, -.027], [.0095, -.018], [.008, 0], [.0098, .018], [.007, .027], [0, .028]], 20), gripM, 0, -.012, PD / 2 + .05); k.rotation.x = Math.PI / 2; }
  if (mirror) g.scale.z = -1; return g;
}
