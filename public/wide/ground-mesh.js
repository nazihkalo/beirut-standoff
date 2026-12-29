// Pavement, road and kerbs of one square as geometry on the slope. Both surfaces are cut from the same grid, so neither can poke through the other.
import * as THREE from 'three';
import { CELL, SPAN, M, N, DIP } from './ground-field.js';

class Part {
  constructor() { this.p = []; this.n = []; this.ix = []; this.seen = new Int32Array((SPAN + 1) * (SPAN + 1)).fill(-1); }
  add(x, y, z, n) { this.p.push(x, y, z); this.n.push(n[0], n[1], n[2]); return this.p.length / 3 - 1; }
  mesh(mat, name, order) {
    if (!this.ix.length) return null; const g = new THREE.BufferGeometry(), n = this.n.length / 3, q = new Int16Array(n * 4); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) q[i * 4 + c] = this.n[i * 3 + c] * 32767;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 4, true)); g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(this.ix, 1) : new THREE.Uint16BufferAttribute(this.ix, 1)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.name = name; m.receiveShadow = true; m.renderOrder = order; m.matrixAutoUpdate = false; return m;
  }
}
/** Keeps the part of a cell where value `c` (2 = kerb, 3 = water) has the sign `s`. `cut` collects where the outline leaves and re-enters. */
function clip(poly, c, s, cut) {
  const out = []; for (let q = 0; q < poly.length; q++) { const a = poly[q], b = poly[(q + 1) % poly.length], A = a[c] * s > 0, B = b[c] * s > 0; if (A) out.push(a); if (A !== B) { const [u, v] = a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]) ? [a, b] : [b, a], t = u[c] / (u[c] - v[c]), e = u.map((w, i) => w + (v[i] - w) * t); e[c] = 0; out.push(e); cut?.push([e, A]); } } return out;
}

export function* meshes(t, f, town, slot) {
  const top = new Part(), road = new Part(), D = f.d, W = f.water, E = f.extra, at = (i, j) => (j + M) * N + i + M, ht = E ? (x, z) => town.height(x, z) + f.read(E, x, z) : (x, z) => town.height(x, z);
  const up = (x, z) => { const a = (ht(x - 6, z) - ht(x + 6, z)) / 12, b = (ht(x, z - 6) - ht(x, z + 6)) / 12, l = Math.hypot(a, 1, b); return [a / l, 1 / l, b / l]; };
  const node = (P, i, j, dip) => { const k = j * (SPAN + 1) + i; if (P.seen[k] >= 0) return P.seen[k]; const x = t.x + i * CELL, z = t.z + j * CELL; return P.seen[k] = P.add(x, ht(x, z) - dip, z, up(x, z)); };
  const quad = (P, i0, j0, i1, j1, dip) => { const a = node(P, i0, j0, dip), b = node(P, i0, j1, dip), c = node(P, i1, j1, dip), d = node(P, i1, j0, dip); P.ix.push(a, b, c, a, c, d); };
  const cls = new Uint8Array(SPAN * SPAN), fan = (P, poly, dip) => { if (poly.length < 3) return; const v = poly.map((q) => P.add(q[0], ht(q[0], q[1]) - dip, q[1], up(q[0], q[1]))); for (let q = 2; q < v.length; q++) P.ix.push(v[0], v[q - 1], v[q]); };
  const face = (cut, a, hi, lo) => { // a vertical side below every stretch of edge, seen from the low side
    const g = (x, z) => { const X = f.read(a, x + 0.7, z) - f.read(a, x - 0.7, z), Z = f.read(a, x, z + 0.7) - f.read(a, x, z - 0.7), l = Math.hypot(X, Z) || 1; return [-X / l, -Z / l]; };
    for (let q = 0; q < cut.length; q++) if (cut[q][1]) { const A = cut[q][0], B = cut[(q + 1) % cut.length][0]; if (Math.hypot(A[0] - B[0], A[1] - B[1]) < 1e-4) continue; const v = []; for (const p of [A, B]) { const y = ht(p[0], p[1]), n = g(p[0], p[1]); v.push(top.add(p[0], y - hi, p[1], [n[0] * 0.968, 0.25, n[1] * 0.968]), top.add(p[0], y - lo, p[1], [n[0], 0, n[1]])); } top.ix.push(v[0], v[1], v[3], v[0], v[3], v[2]); }
  };
  for (let j = 0; j < SPAN; j++) {
    for (let i = 0; i < SPAN; i++) {
      const k = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)], u = (D[k[0]] > 0) + (D[k[1]] > 0) + (D[k[2]] > 0) + (D[k[3]] > 0), w = W ? (W[k[0]] > 0) + (W[k[1]] > 0) + (W[k[2]] > 0) + (W[k[3]] > 0) : 4;
      if (!w) continue; if (w === 4 && (u === 4 || !u)) { cls[j * SPAN + i] = u ? 1 : 2; continue; }
      let poly = k.map((q, c) => [t.x + (i + (c > 1)) * CELL, t.z + (j + (c === 1 || c === 2)) * CELL, D[q], W ? W[q] : 1]);
      if (w < 4) { const cut = []; poly = clip(poly, 3, 1, cut); face(cut, W, 0, 3.4); } // quay walls go down below the water
      if (u === 4) fan(top, poly, 0); else if (!u) fan(road, poly, DIP); else { const cut = []; fan(top, clip(poly, 2, 1, cut), 0); fan(road, clip(poly, 2, -1), DIP); face(cut, D, 0, DIP); }
    }
    if (j % 10 === 9) yield;
  }
  // Whole cells, joined into larger squares where the slope is even. Never across the 12 m height grid: along its lines the ground is straight, so no cracks open.
  for (let bj = 0; bj < SPAN; bj += 8) {
    for (let bi = 0; bi < SPAN; bi += 8) {
      const h = (i, j) => town.height(t.x + (bi + i) * CELL, t.z + (bj + j) * CELL), tw = Math.abs(h(0, 0) - h(8, 0) - h(0, 8) + h(8, 8)) / 4; let bend = !!E; if (E) { bend = false; for (let q = 0; q < 81 && !bend; q++) bend = E[at(bi + q % 9, bj + (q / 9 | 0))] !== 0; }
      for (const c of [1, 2]) { let s = 8; while (s > 1 && (bend || tw * s * s / 64 > (c === 1 ? 0.013 : 0.004))) s >>= 1;
        for (let a = 0; a < 8; a += s) for (let b = 0; b < 8; b += s) for (let j = b; j < b + s; j++) for (let i = a; i < a + s; i++) {
          const K = (bj + j) * SPAN + bi + i; if (cls[K] !== c) continue; let e = i + 1; while (e < a + s && cls[(bj + j) * SPAN + bi + e] === c) e++; let g = j + 1; for (; g < b + s; g++) { let ok = true; for (let q = i; q < e && ok; q++) ok = cls[(bj + g) * SPAN + bi + q] === c; if (!ok) break; }
          for (let y = j; y < g; y++) for (let q = i; q < e; q++) cls[(bj + y) * SPAN + bi + q] = c + 2; quad(c === 1 ? top : road, bi + i, bj + j, bi + e, bj + g, c === 1 ? 0 : DIP); i = e - 1;
        } }
      let land = !W; if (W) { land = true; for (let q = 0; q < 81 && land; q++) land = W[at(bi + q % 9, bj + (q / 9 | 0))] > 0; }
      if (land && !bend && tw < 0.4) { const x = t.x + bi * CELL, z = t.z + bj * CELL, v = [[0, 0], [0, 12], [12, 12], [12, 0]].map(([p, q]) => road.add(x + p, town.height(x + p, z + q) - 0.7, z + q, [0, 1, 0])); road.ix.push(v[0], v[1], v[2], v[0], v[2], v[3]); } // a floor under the seams: a pixel that slips between two triangles shows asphalt, not sky
    } if (bj % 32 === 24) yield;
  }
  const out = [top.mesh(slot.top, 'pavement', 0), road.mesh(slot.road, 'road', 1)]; return out.filter(Boolean);
}
