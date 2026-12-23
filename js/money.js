// 돈 쟁반: 동전이 쌓이고, 가득 차면 지폐 다발로 바뀐다
import * as THREE from 'three';
import { lathe, label, near, T } from './tex.js';
let cg, cm, bm;
const coinG = () => cg ||= lathe([[0, 0], [.0195, 0], [.021, .001], [.021, .0044], [.0195, .0054], [.0178, .0046], [0, .0046]], 32);
const coinM = () => cm ||= new THREE.MeshStandardMaterial({ color: 0xffc04a, metalness: 1, roughness: .26, envMapIntensity: 1.5 });
const billM = () => bm ||= (() => { const top = label(512, 256, g => { g.fillStyle = '#7fae7a'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#e9f2dc'; g.lineWidth = 8; g.strokeRect(20, 20, 472, 216); g.fillStyle = '#e9f2dc'; g.beginPath(); g.ellipse(120, 128, 62, 72, 0, 0, 7); g.fill(); g.font = '76px Jua,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('붕어', 385, 132); g.fillStyle = '#f7efe0'; g.fillRect(216, 0, 70, 256); g.fillStyle = '#c8391f'; g.fillRect(244, 0, 14, 256); }), side = label(256, 64, g => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#e8ecd6' : '#9dbb93'; g.fillRect(0, i * 4, 256, 4); } g.fillStyle = '#f7efe0'; g.fillRect(108, 0, 35, 64); }); const a = new THREE.MeshStandardMaterial({ map: top, roughness: .8 }), b = new THREE.MeshStandardMaterial({ map: side, roughness: .85 }); return [b, b, a, a, b, b]; })();
export const coin = () => { const m = near(new THREE.Mesh(coinG(), coinM())); m.castShadow = true; return m; };
const FULL = 24;
export function makeTray() {
  const g = new THREE.Group(), wd = new THREE.MeshStandardMaterial({ map: T.oak().map, color: 0xa8703f, roughness: .55 }), fl = new THREE.MeshStandardMaterial({ color: 0x8c2a1c, roughness: .95 }), bx = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); };
  bx(.27, .008, .17, wd, 0, .004, 0); bx(.25, .003, .15, fl, 0, .0095, 0); for (const s of [-1, 1]) { bx(.27, .026, .01, wd, 0, .013, s * .08); bx(.01, .026, .17, wd, s * .13, .013, 0); }
  const cs = [], bs = []; let nc = 0, nb = 0;
  const slot = i => new THREE.Vector3(-.09 + (i % 2) * .046 + Math.sin(i * 7.3) * .0025, .011 + (i / 4 | 0) * .0055, (i % 4 < 2 ? -.028 : .028) + Math.cos(i * 5.1) * .0025);
  for (let i = 0; i < FULL; i++) { const c = coin(); c.position.copy(slot(i)); c.rotation.y = i * 1.7; c.visible = false; g.add(c); cs.push(c); }
  for (let i = 0; i < 16; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.115, .02, .056), billM()); b.position.set(.055 + Math.sin(i * 3.1) * .003, .021 + (i >> 1) * .0203, (i & 1 ? 1 : -1) * .033); b.rotation.y = Math.sin(i * 9.7) * .06; b.castShadow = b.receiveShadow = true; b.visible = false; g.add(b); bs.push(b); }
  near(g); g.userData.own = 1;
  return { g, target: () => g.localToWorld(slot(Math.min(nc, FULL - 1))), bill: () => g.localToWorld(bs[Math.max(0, Math.min(nb, 16) - 1)].position.clone()), get coins() { return nc; }, get bills() { return nb; },
    add() { cs[nc].visible = true; if (++nc < FULL) return false; nc = 0; cs.forEach(c => c.visible = false); if (nb < 16) bs[nb].visible = true; nb++; return bs[Math.min(nb, 16) - 1]; } };
}
