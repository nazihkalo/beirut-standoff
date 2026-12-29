// Pavement, road and kerbs of one square as geometry on the slope. Both surfaces are cut from the same net of triangles, so neither can poke through the other.
//
// The net is a tree of right-angled triangles over the 1.5 m grid: a triangle is halved until the ground under it is a plane and the kerb through it a straight line,
// within a tolerance. A long edge is halved for both triangles that share it or for neither, so no cracks open inside a square; between squares a skirt covers the hair's
// breadth by which their edges may differ. The same tree cut off earlier gives the light version that squares further away show.
import * as THREE from 'three';
import { LITE } from '../device.js';
import { CELL, SPAN, M, N, DIP } from './ground-field.js';

const S1 = SPAN + 1, B = 32, FLAT = LITE ? 0.015 : 0.012, KERB = LITE ? 0.08 : 0.05, SKIRT = 0.2; // metres the drawn ground may be off: up or down, and a kerb sideways
const OFF = LITE ? [1, 4, 12] : [1, 3, 9]; // how many times as much in the three versions of a square
export const FROM = LITE ? [0, 30, 100] : [0, 60, 200]; // metres from the camera at which each takes over: there it is off by less than a dot of the picture

/** All triangles of a 32 x 32 block by level, finest first: ends of the long side a and b, right angle c. */
const TREE = (() => { const L = []; const add = (n, ax, az, bx, bz, cx, cz) => { if (Math.abs(ax - bx) + Math.abs(az - bz) < 2 || (Math.abs(ax - bx) === 1)) return; (L[n] ||= []).push(ax, az, bx, bz, cx, cz); const mx = (ax + bx) / 2, mz = (az + bz) / 2; add(n + 1, cx, cz, ax, az, mx, mz); add(n + 1, bx, bz, cx, cz, mx, mz); }; add(0, 0, 0, B, B, B, 0); add(0, B, B, 0, 0, 0, B); return L.reverse().map((l) => Uint8Array.from(l)); })();

class Part {
  constructor() { this.p = []; this.n = []; this.ix = []; this.seen = new Int32Array(S1 * S1).fill(-1); this.on = new Map(); this.side = new Map(); }
  add(x, y, z, n) { this.p.push(x, y, z); this.n.push(n[0], n[1], n[2]); return this.p.length / 3 - 1; }
  mesh(mat, name, order) {
    if (!this.ix.length) return null; const g = new THREE.BufferGeometry(), n = this.n.length / 3, q = new Int16Array(n * 4); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) q[i * 4 + c] = this.n[i * 3 + c] * 32767;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 4, true)); g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(this.ix, 1) : new THREE.Uint16BufferAttribute(this.ix, 1)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.name = name; m.receiveShadow = true; m.renderOrder = order; m.matrixAutoUpdate = false; return m;
  }
}
/** Keeps the part of a triangle where value `c` (3 = kerb, 4 = water) has the sign `s`. `cut` collects where the outline leaves and re-enters. Corners are [x, y, z, kerb, water, name]: its grid node, a number below -1 for a spot on the line between two nodes, or -1. */
function clip(poly, c, s, cut) {
  const out = []; for (let q = 0; q < poly.length; q++) { const a = poly[q], b = poly[(q + 1) % poly.length], A = a[c] * s > 0, F = b[c] * s > 0; if (A) out.push(a); if (A !== F) { const [u, v] = a[0] < b[0] || (a[0] === b[0] && a[2] < b[2]) ? [a, b] : [b, a], t = u[c] / (u[c] - v[c]), e = u.map((w, i) => w + (v[i] - w) * t); e[c] = 0; e[5] = u[5] >= 0 && v[5] >= 0 ? -2 - (Math.min(u[5], v[5]) * S1 * S1 + Math.max(u[5], v[5])) * 2 - (c & 1) : -1; out.push(e); cut?.push([e, A]); } } return out;
}
/** Grid nodes well inside a house, where nobody sees the ground. */
function hidden(t, f) {
  const e = new Uint8Array(S1 * S1), xs = []; if (!f.wall) return e;
  for (const b of t.buildings || []) {
    if (b.hidden || b.custom || b.minH > 0.5 || b.kind === 'roof') continue; const rings = [b.pts, ...(b.holes || [])]; let z0 = 1e9, z1 = -1e9; for (const p of b.pts) { if (p[1] < z0) z0 = p[1]; if (p[1] > z1) z1 = p[1]; }
    for (let j = Math.max(0, Math.ceil((z0 - t.z) / CELL)); j <= Math.min(SPAN, Math.floor((z1 - t.z) / CELL)); j++) {
      const z = t.z + j * CELL + 1e-4; xs.length = 0; for (const r of rings) for (let q = 0, p = r.length - 1; q < r.length; p = q++) { const a = r[p], c = r[q]; if ((a[1] > z) !== (c[1] > z)) xs.push(a[0] + (c[0] - a[0]) * (z - a[1]) / (c[1] - a[1])); } xs.sort((a, c) => a - c);
      for (let q = 0; q + 1 < xs.length; q += 2) for (let i = Math.max(0, Math.ceil((xs[q] - t.x) / CELL)); i <= SPAN && i * CELL + t.x < xs[q + 1]; i++) if (f.wall[(j + M) * N + i + M] > 1.6) e[j * S1 + i] = 1;
    }
  }
  return e;
}

export function* meshes(t, f, town, slot) {
  const H = new Float32Array(S1 * S1), D = new Float32Array(S1 * S1), W = f.water ? new Float32Array(S1 * S1) : null, err = new Float32Array(S1 * S1);
  for (let j = 0, k = 0; j < S1; j++) { for (let i = 0; i < S1; i++, k++) { const q = (j + M) * N + i + M; H[k] = town.height(t.x + i * CELL, t.z + j * CELL) + (f.extra ? f.extra[q] : 0); D[k] = f.d[q]; if (W) W[k] = f.water[q]; } if (j % 54 === 53) yield; }
  yield; const inside = hidden(t, f); yield;
  // How far off every triangle would be, from the finest to the coarsest; kept at the middle of its long side, never less than what its halves need.
  const h1 = 1 / FLAT, k1 = 1 / KERB; let work = 0;
  for (const L of TREE) for (let bz = 0; bz < SPAN; bz += B) for (let bx = 0; bx < SPAN; bx += B) {
    for (let q = 0; q < L.length; q += 6) {
      const ax = L[q] + bx, az = L[q + 1] + bz, cx = L[q + 2] + bx, cz = L[q + 3] + bz, rx = L[q + 4] + bx, rz = L[q + 5] + bz, m = ((az + cz) / 2) * S1 + (ax + cx) / 2; let e = err[m];
      const fine = Math.abs(ax - cx) + Math.abs(az - cz) === 2 && (ax === cx || az === cz); if (!fine) e = Math.max(e, err[((az + rz) / 2) * S1 + (ax + rx) / 2] || 0, err[((cz + rz) / 2) * S1 + (cx + rx) / 2] || 0);
      if (e <= OFF[2]) { // beyond that it is halved in any case
        const A = az * S1 + ax, C = cz * S1 + cx, R = rz * S1 + rx, x0 = Math.min(ax, cx, rx), x1 = Math.max(ax, cx, rx), z0 = Math.min(az, cz, rz), z1 = Math.max(az, cz, rz), det = (ax - rx) * (cz - rz) - (cx - rx) * (az - rz), ha = H[A] - H[R], hc = H[C] - H[R], da = D[A] - D[R], dc = D[C] - D[R], wa = W ? W[A] - W[R] : 0, wc = W ? W[C] - W[R] : 0; work += (x1 - x0 + 2) * (z1 - z0 + 2);
        const dx = (da * (cz - rz) - dc * (az - rz)) / det, dz = (dc * (ax - rx) - da * (cx - rx)) / det, gd = k1 * CELL / Math.max(0.3, Math.hypot(dx, dz)), inner = (x, z) => { const u = ((x - rx) * (cz - rz) - (cx - rx) * (z - rz)) / det, v = ((ax - rx) * (z - rz) - (x - rx) * (az - rz)) / det; return u > -1e-6 && v > -1e-6 && u + v < 1.000001; };
        for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
          const u = ((x - rx) * (cz - rz) - (cx - rx) * (z - rz)) / det, v = ((ax - rx) * (z - rz) - (x - rx) * (az - rz)) / det; if (u < -1e-6 || v < -1e-6 || u + v > 1.000001) continue; const k = z * S1 + x; let o = Math.abs(H[k] - H[R] - u * ha - v * hc) * h1;
          if (inside[k]) o *= 0.25; else {
            const d = D[k], g = D[R] + u * da + v * dc; if (d > 0 !== g > 0) { if (Math.abs(d) * k1 > o) o = Math.abs(d) * k1; if (Math.abs(g) * gd > o) o = Math.abs(g) * gd; }
            if (x < x1) { const b = D[k + 1]; if (b > 0 !== d > 0) { const s = d / (d - b), q = Math.abs(g + s * dx) * gd; if (s < 0.999 && q > o && inner(x + s, z)) o = q; } } if (z < z1) { const b = D[k + S1]; if (b > 0 !== d > 0) { const s = d / (d - b), q = Math.abs(g + s * dz) * gd; if (s < 0.999 && q > o && inner(x, z + s)) o = q; } } // where the real kerb crosses the grid
            if (W) { const d = W[k], g = W[R] + u * wa + v * wc; if (d < 1.6 && d > -1.6 || d > 0 !== g > 0) o = Math.max(o, Math.abs(d - g) * k1); }
          }
          if (o > e) e = o;
        }
      }
      err[m] = e; if (++work > 45000) { work = 0; yield; }
    }
  }
  yield; const out = []; for (let l = 0; l < 3; l++) {
    const top = new Part(), road = new Part(), most = OFF[l], low = l === 2 ? DIP : 0; // from 200 m a kerb is not seen: the pavement lies as deep as the road there
    const up = (x, z) => { const h = (x, z) => town.height(x, z) + (f.extra ? f.read(f.extra, x, z) : 0), a = (h(x - 6, z) - h(x + 6, z)) / 12, b = (h(x, z - 6) - h(x, z + 6)) / 12, l = Math.hypot(a, 1, b); return [a / l, 1 / l, b / l]; };
    const node = (P, k, dip) => { if (P.seen[k] >= 0) return P.seen[k]; const x = t.x + k % S1 * CELL, z = t.z + (k / S1 | 0) * CELL; return P.seen[k] = P.add(x, H[k] - dip, z, up(x, z)); };
    const spot = (map, q, make) => { let i = map.get(q[5]); if (i === undefined || q[5] === -1) map.set(q[5], i = make()); return i; };
    const fan = (P, poly, dip) => { if (poly.length < 3) return; const v = poly.map((q) => (q[5] >= 0 ? node(P, q[5], dip) : spot(P.on, q, () => P.add(q[0], q[1] - dip, q[2], up(q[0], q[2]))))); for (let q = 2; q < v.length; q++) P.ix.push(v[0], v[q - 1], v[q]); for (let q = 0; q < v.length; q++) edge(P, poly[q], poly[(q + 1) % v.length], v[q], v[(q + 1) % v.length]); };
    const edge = (P, a, b, i, j) => { const X = t.x + 240, Z = t.z + 240; if (!(a[0] === b[0] && (a[0] === t.x || a[0] === X) || a[2] === b[2] && (a[2] === t.z || a[2] === Z))) return; const p = P.p, n = P.n, c = P.add(a[0], p[i * 3 + 1] - SKIRT, a[2], [n[i * 3], n[i * 3 + 1], n[i * 3 + 2]]), d = P.add(b[0], p[j * 3 + 1] - SKIRT, b[2], [n[j * 3], n[j * 3 + 1], n[j * 3 + 2]]); P.ix.push(i, c, d, i, d, j); };
    const face = (cut, a, hi, lo) => { // a vertical side below every stretch of edge, seen from the low side
      const g = (x, z) => { const X = f.read(a, x + 0.7, z) - f.read(a, x - 0.7, z), Z = f.read(a, x, z + 0.7) - f.read(a, x, z - 0.7), l = Math.hypot(X, Z) || 1; return [-X / l, -Z / l]; };
      for (let q = 0; q < cut.length; q++) if (cut[q][1]) { const A = cut[q][0], F = cut[(q + 1) % cut.length][0]; if (Math.hypot(A[0] - F[0], A[2] - F[2]) < 1e-4) continue; const v = [A, F].map((p) => spot(top.side, p, () => { const n = g(p[0], p[2]), i = top.add(p[0], p[1] - hi, p[2], [n[0] * 0.968, 0.25, n[1] * 0.968]); top.add(p[0], p[1] - lo, p[2], [n[0], 0, n[1]]); return i; })); top.ix.push(v[0], v[0] + 1, v[1] + 1, v[0], v[1] + 1, v[1]); }
    };
    const corner = (x, z) => { const k = z * S1 + x; return [t.x + x * CELL, H[k], t.z + z * CELL, D[k], W ? W[k] : 1, k]; };
    const draw = (ax, az, bx, bz, cx, cz) => {
      const mx = (ax + bx) / 2, mz = (az + bz) / 2; if (mx % 1 === 0 && mz % 1 === 0 && err[mz * S1 + mx] > most) { draw(cx, cz, ax, az, mx, mz); draw(bx, bz, cx, cz, mx, mz); return; }
      let poly = [corner(ax, az), corner(bx, bz), corner(cx, cz)]; if (inside[poly[0][5]] && inside[poly[1][5]] && inside[poly[2][5]] && (!W || W[poly[0][5]] > 0 && W[poly[1][5]] > 0 && W[poly[2][5]] > 0)) { fan(top, poly, low); return; }
      if (W && !(poly[0][4] > 0 && poly[1][4] > 0 && poly[2][4] > 0)) { const cut = []; poly = clip(poly, 4, 1, cut); face(cut, f.water, low, 3.4); if (poly.length < 3) return; } // quay walls go down below the water
      let u = 0; for (const p of poly) if (p[3] > 0) u++; if (u === poly.length) fan(top, poly, low); else if (!u) fan(road, poly, DIP); else { const cut = []; fan(top, clip(poly, 3, 1, cut), low); fan(road, clip(poly, 3, -1), DIP); if (!low) face(cut, f.d, 0, DIP); }
    };
    for (let z = 0; z < SPAN; z += B) for (let x = 0; x < SPAN; x += B) { draw(x, z, x + B, z + B, x + B, z); yield; draw(x + B, z + B, x, z, x, z + B); yield; }
    for (const m of [top.mesh(slot.top, 'pavement', 0), road.mesh(slot.road, 'road', 1)]) if (m) { m.userData.level = l; m.visible = !l; out.push(m); } yield;
  }
  return out;
}
