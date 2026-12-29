// Martyrs' Square: the bronze Martyrs' Monument (OSM node 2112089714) and the tall rusted steel mast south of it.
// Mast position and height (35 m) triangulated from photos 524120828590027 and 1271021516632888 and panoramas 300551924885196 and 297800135256645;
// moved 7 m east of that estimate, onto the traffic island, to keep the mapped service road clear. The flag flies in the 2020 panoramas. Statue: general shape from panoramas 375930333790108 and 1467063247019468, details from general knowledge.
import * as THREE from 'three';
import { unpack } from '../pack.js';
import { grab } from '../grab.js';

let parts = null;
const BRONZE = [0.115, 0.082, 0.05], PATINA = [0.17, 0.235, 0.185];

export const square = {
  async preload() {
    const b = await grab('assets/downtown/statue-s.bin', 'arrayBuffer'), dv = new DataView(b); let o = 0; parts = []; // packed by tools/downtown/statue-pack.mjs
    while (o < b.byteLength) {
      const nv = dv.getUint32(o, true), nt = dv.getUint32(o + 4, true), next = (n, wide, bytes) => { const a = unpack(new Uint8Array(b, o, n * wide * bytes), wide, bytes); o += n * wide * bytes; return a; }; o += 8;
      const P = new Int16Array(next(nv, 3, 2).buffer), N = new Int8Array(next(nv, 4, 1).buffer), I = next(nt, 3, 2); parts.push({ nv, P, N, I }); o += -o & 3;
    }
  },
  build(A, w, { scene, mats }) {
    const [sx, sz] = w.toLocal(33.896378, 35.507158);
    if (Math.hypot(sx, sz) < 700) A.at(sx, 0, sz, 0, () => {
      const S = '#c9bda6', S2 = '#b9ad97';
      A.lathe('trim', [[9, 0], [9, 0.14], [0, 0.15]], 48, '#b8ad98'); A.cbox('trim', 0, 0.14, 0, 10.4, 0.18, 5.4, S2); A.cbox('trim', 0, 0.32, 0, 9.4, 0.18, 4.6, S);
      A.cbox('trim', 0, 0.5, 0, 2.7, 2.2, 2.3, S); A.cbox('trim', 0, 0.5, 0, 3.0, 0.3, 2.6, S2); A.cbox('trim', 0, 2.55, 0, 2.95, 0.2, 2.5, S2);
      for (const s of [-1, 1]) { A.cbox('trim', s * 3.05, 0.5, 0.15, 3.3, 0.95, 1.9, S); A.cbox('trim', s * 3.05, 1.35, 0.15, 3.45, 0.14, 2.05, S2); }
      A.box('metal', -0.75, 1.2, 1.15, 0.75, 1.9, 1.18, '#5c4a30');
      const pos = [], nor = [], col = [], idx = []; let base = 0;
      const put = (p, x, y, z, a, k) => { const c = Math.cos(a), s = Math.sin(a);
        for (let i = 0; i < p.nv; i++) { const X = p.P[i * 3] / 5000 * k, Y = p.P[i * 3 + 1] / 5000 * k, Z = p.P[i * 3 + 2] / 5000 * k, a0 = p.N[i * 4] / 127, a1 = p.N[i * 4 + 1] / 127, a2 = p.N[i * 4 + 2] / 127;
          pos.push(sx + x + X * c + Z * s, y + Y, sz + z - X * s + Z * c); nor.push(a0 * c + a2 * s, a1, -a0 * s + a2 * c);
          const m = p.N[i * 4 + 3] / 127, t = Math.min(1, Math.max(0, 0.25 + 0.55 * a1 + 0.5 * Math.max(0, m) + 0.2 * Math.sin(X * 9 + Y * 4))), d = 1 + 0.55 * Math.max(-1, Math.min(1, -m * 1.4)); // m > 0 in folds
          for (let q = 0; q < 3; q++) col.push((BRONZE[q] + (PATINA[q] - BRONZE[q]) * t) * (m > 0 ? 1 - 0.5 * m : d)); }
        for (const i of p.I) idx.push(base + i); base += p.nv; };
      put(parts[0], 0, 2.77, 0, 0, 0.88); put(parts[1], -2.95, 1.5, 0.1, 0.12, 0.88); put(parts[2], 3.0, 1.5, 0.15, Math.PI - 0.1, 0.88);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.45 })); m.castShadow = m.receiveShadow = true; m.name = 'downtown'; scene.add(m);
      const c = [[-5, -2.6], [5, -2.6], [5, 2.6], [-5, 2.6]].map((p) => [sx + p[0], sz + p[1]]); w.walls.addRing(c, 3, { landmark: true });
    });
    const [px, pz] = w.toLocal(33.895587, 35.506936);
    if (Math.hypot(px, pz) < 700) A.at(px, 0, pz, 0, () => {
      const R = '#5a3524', R2 = '#4a2c20';
      A.cbox('concrete', 0, 0, 0, 3.2, 0.5, 3.2, '#a39c90'); A.cbox('metal', 0, 0.5, 0, 1.5, 0.08, 1.5, R2);
      const pr = [[0.44, 0.5]]; for (let k = 0; k < 5; k++) { const y = 0.5 + 6.6 * (k + 1), r = 0.44 - 0.055 * (k + 1); pr.push([r + 0.012, y - 0.02], [r + 0.045, y], [r + 0.045, y + 0.14], [r, y + 0.16]); }
      A.lathe('metal', [...pr, [0.16, 33.7], [0.24, 33.75], [0.24, 33.95], [0.13, 34.05], [0.17, 34.4], [0, 35.4]], 12, R);
      for (let k = 0; k < 8; k++) A.at(0, 0, 0, k * Math.PI / 4, () => A.quad('metal', [-0.02, 0.55, 0.75], [0.02, 0.55, 0.75], [0.02, 1.5, 0.42], [-0.02, 1.5, 0.42], R2));
      const fl = new THREE.PlaneGeometry(8.4, 5.6, 28, 8), p = fl.attributes.position; // flag, blown to the east
      for (let i = 0; i < p.count; i++) { const u = (p.getX(i) + 4.2) / 8.4, y = p.getY(i); p.setXYZ(i, 0.2 + u * 7.7, 30.2 + y - u * u * 1.5 - u * 0.4, Math.sin(u * 8.5 + y * 0.35) * 0.55 * u ** 0.7); }
      fl.computeVertexNormals(); const f = new THREE.Mesh(fl, new THREE.MeshStandardMaterial({ map: flagTexture(), side: THREE.DoubleSide, roughness: 0.85 })); f.position.set(px, 0, pz); f.castShadow = true; scene.add(f);
      w.walls.addRing([[-1.6, -1.6], [1.6, -1.6], [1.6, 1.6], [-1.6, 1.6]].map((q) => [px + q[0], pz + q[1]]), 4, { landmark: true });
    });
  },
};

export function flagTexture() { // Lebanon: red, white (double height), red, with the green cedar
  const c = document.createElement('canvas'); c.width = 768; c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#c8202c'; x.fillRect(0, 0, 768, 512); x.fillStyle = '#efece6'; x.fillRect(0, 128, 768, 256); x.fillStyle = '#1b7a3d';
  x.fillRect(374, 330, 20, 48);
  for (let k = 0; k < 6; k++) { const y = 142 + k * 36, h = 22 + k * 20; x.beginPath(); x.moveTo(384, y - 10); x.quadraticCurveTo(384 + h * 0.6, y + 12, 384 + h, y + 26); x.quadraticCurveTo(384 + h * 0.4, y + 22, 384, y + 34); x.quadraticCurveTo(384 - h * 0.4, y + 22, 384 - h, y + 26); x.quadraticCurveTo(384 - h * 0.6, y + 12, 384, y - 10); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
