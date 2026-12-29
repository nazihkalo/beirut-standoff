// Pale concrete walls beside a motorway that lies in a cutting: they stand 2 m from the kerb, as high as the slope behind them.
import * as THREE from 'three';
const STEP = 6, OUT = 2.2, THICK = 0.4; let mat = null;

export function* walls(t, f, town, wide) {
  const p = [], ix = [], ht = (x, z) => town.height(x, z) + (f.extra ? f.read(f.extra, x, z) : 0), quad = (a, b, c, d) => { const n = p.length / 3; p.push(...a, ...b, ...c, ...d); ix.push(n, n + 1, n + 2, n, n + 2, n + 3); }; let work = 0;
  for (const s of f.segs) {
    if (!/^motorway/.test(s.owner.kind)) continue; const L = Math.hypot(s.bx - s.ax, s.bz - s.az); if (L < 1) continue; if (++work % 3 === 0) yield; const ux = (s.bx - s.ax) / L, uz = (s.bz - s.az) / L, n = Math.ceil(L / STEP);
    for (const e of [-1, 1]) {
      const at = (v, o) => [s.ax + ux * v - uz * e * (s.h + o), s.az + uz * v + ux * e * (s.h + o)], end = (v) => { // how high the wall is there; 0 where the ground does not rise, or something else is in the way
        const [x, z] = at(v, OUT); if (f.sd(x, z) < 1.4 || f.read(f.wall, x, z) < 2.5 || f.flag(f.median, x, z)) return 0; for (const o of [5, 9]) if (f.sd(...at(v, o)) < 1.5) return 0; return Math.min(6, ht(...at(v, 11)) - ht(x, z) + 0.3); };
      for (let k = 0; k < n; k++) {
        const v0 = L * k / n, v1 = L * (k + 1) / n, m = at((v0 + v1) / 2, OUT); if (m[0] < t.x || m[0] >= t.x + t.size || m[1] < t.z || m[1] >= t.z + t.size) continue; const h0 = end(v0), h1 = end(v1); if (h0 < 1.4 || h1 < 1.4) continue;
        const P = (v, o, up) => { const [x, z] = at(v, OUT + o), [bx, bz] = at(v, OUT); return [x, up ? ht(bx, bz) + up : Math.min(ht(x, z), ht(bx, bz)) - 0.4, z]; }, A = P(v0, 0, 0), B = P(v1, 0, 0), C = P(v1, 0, h1), D = P(v0, 0, h0), a = P(v0, THICK, 0), b = P(v1, THICK, 0), c = P(v1, THICK, h1), d = P(v0, THICK, h0);
        quad(A, B, C, D); quad(b, a, d, c); quad(D, C, c, d); quad(a, A, D, d); quad(B, b, c, C); wide.wall(t, at(v0, OUT), at(v1, OUT), Math.min(h0, h1), {});
      }
    }
  }
  if (!ix.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); g.computeBoundingSphere();
  mat ||= new THREE.MeshStandardMaterial({ color: 0xb5ab98, roughness: 0.95, side: THREE.DoubleSide }); const m = new THREE.Mesh(g, mat); m.name = 'cutting'; m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
}
