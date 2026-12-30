// Shapes that stand in or beside the water: railing, boulders, boats and ships.
import * as THREE from 'three';
import { LITE } from '../device.js';

/** Collects flat-shaded triangles with colours into one geometry. */
export class Heap {
  constructor() { this.p = []; this.c = []; this.col = [1, 1, 1]; }
  ink(hex) { const c = new THREE.Color(hex); this.col = [c.r, c.g, c.b]; return this; }
  tri(a, b, c) { this.p.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) this.c.push(...this.col); return this; }
  quad(a, b, c, d) { return this.tri(a, b, c).tri(a, c, d); }
  /** A box between two points on the ground: w wide, from y0 to y1 above each end. */
  bar(a, b, w, y0, y1, ends = true) {
    const L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = -(b[2] - a[2]) / L * w / 2, nz = (b[0] - a[0]) / L * w / 2, P = (p, s, y) => [p[0] + nx * s, p[1] + y, p[2] + nz * s];
    this.quad(P(a, -1, y1), P(a, 1, y1), P(b, 1, y1), P(b, -1, y1)); this.quad(P(a, 1, y0), P(b, 1, y0), P(b, 1, y1), P(a, 1, y1)); this.quad(P(b, -1, y0), P(a, -1, y0), P(a, -1, y1), P(b, -1, y1));
    if (ends) { this.quad(P(a, -1, y0), P(a, 1, y0), P(a, 1, y1), P(a, -1, y1)); this.quad(P(b, 1, y0), P(b, -1, y0), P(b, -1, y1), P(b, 1, y1)); } return this;
  }
  box(x, y, z, w, h, d) { return this.bar([x, y, z - d / 2], [x, y, z + d / 2], w, 0, h); }
  /** A hull along z: pointed at +z, `l` long, `w` wide, from y0 to y1. */
  hull(l, w, y0, y1, bow = 0.3) {
    const at = (k, y) => [[-w / 2 * k, y, -l / 2], [w / 2 * k, y, -l / 2], [w / 2 * k, y, l / 2 - l * bow], [0, y, l / 2 * (k < 1 ? 0.94 : 1)], [-w / 2 * k, y, l / 2 - l * bow]], A = at(0.8, y0), B = at(1, y1);
    for (let i = 0; i < 5; i++) { const j = (i + 1) % 5; this.quad(A[j], A[i], B[i], B[j]); } this.tri(B[0], B[4], B[1]).tri(B[1], B[4], B[2]).tri(B[2], B[4], B[3]); return this;
  }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.computeVertexNormals(); return g; }
}

/** One metre of railing along +x, to be stretched: pale tubes on posts that bend back over the walk. `post` holds the posts. */
export function railing(style = 'tubes') {
  if (style !== 'tubes') { // glass: panes under a handrail; bars: upright bars; wall: a low solid parapet
    const r = new Heap().ink('#ffffff'), p = new Heap().ink('#ffffff'), bar = (y, w, h) => r.bar([0, y, 0], [1, y, 0], w, 0, h, false); if (style === 'wall') { bar(0, 0.3, 0.85); r.ink('#e8e2d6'); bar(0.85, 0.42, 0.12); p.box(0, 0, 0, 0.36, 1.05, 0.36); return { rail: r.geometry(), post: p.geometry() }; }
    bar(1.02, 0.06, 0.06); if (style === 'glass') bar(0.12, 0.015, 0.86); else { bar(0.12, 0.04, 0.04); const n = LITE ? 5 : 12; for (let i = 0; i < n; i++) r.box((i + 0.5) / n, 0.14, 0, 0.018 * 6 / n, 0.9, 0.02); } p.box(0, 0, 0, 0.06, 1.05, 0.06); return { rail: r.geometry(), post: p.geometry() };
  }
  const r = new Heap().ink('#ffffff'), p = new Heap().ink('#ffffff'); // tinted by the material
  for (const [y, o, w] of [[0.24, 0, 0.035], [0.42, 0, 0.035], [0.60, 0.01, 0.035], [0.78, 0.04, 0.035], [0.98, 0.1, 0.07]]) r.bar([0, y, o], [1, y, o], w, -w / 2, w / 2, false);
  const k = [[0, 0], [0.45, 0], [0.75, 0.03], [0.96, 0.1]]; for (let i = 1; i < k.length; i++) { const [y0, a] = k[i - 1], [y1, b] = k[i], h = 0.022, d = 0.05; for (const s of [-1, 1]) p.quad([s * h, y0, a - d], [s * h, y0, a + d], [s * h, y1, b + d], [s * h, y1, b - d]); p.quad([-h, y0, a + d], [h, y0, a + d], [h, y1, b + d], [-h, y1, b + d]); p.quad([h, y0, a - d], [-h, y0, a - d], [-h, y1, b - d], [h, y1, b - d]); }
  return { rail: r.geometry(), post: p.geometry() };
}
export function boulder() { const g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const h = Math.sin(p.getX(i) * 12.9 + p.getY(i) * 78.2 + p.getZ(i) * 37.7) * 43758.5, k = 0.78 + 0.42 * (h - Math.floor(h)); p.setXYZ(i, p.getX(i) * k * 1.15, p.getY(i) * k * 0.8, p.getZ(i) * k); } g.computeVertexNormals(); return g; }
export function boats() {
  const motor = new Heap().ink('#e9ebea').hull(7, 2.4, -0.3, 0.9, 0.42).ink('#2b3f55').box(0, 0.9, 0.5, 1.7, 0.75, 1.9).ink('#d7d2c4').box(0, 0.92, -1.9, 1.8, 0.35, 1.1);
  const fishing = new Heap().ink('#3f7fa8').hull(6, 2.1, -0.25, 0.75, 0.36).ink('#e6e2d6').box(0, 0.75, -1.3, 1.2, 1.2, 1.3).ink('#c9b48c').box(0, 0.76, 0.6, 1.5, 0.12, 1.8);
  // A dhow: high curved stem and stern, planks of teak, a wheelhouse aft under an awning, one mast.
  const dhow = new Heap(), rows = [[-11, 0.55, 3.6], [-8, 1, 2.7], [-3, 1.1, 2], [2, 1.05, 1.95], [6, 0.75, 2.5], [9, 0.32, 3.4], [11.5, 0.04, 4.8]].map(([z, w, y]) => [[-3 * w, y, z], [-2.5 * w, 0.7, z * 0.97], [-0.7 * w, -0.5, z * 0.88], [0.7 * w, -0.5, z * 0.88], [2.5 * w, 0.7, z * 0.97], [3 * w, y, z]]); rows.forEach((a, i) => { if (!i) { dhow.ink('#4f3a28').quad(a[0], a[1], a[4], a[5]).quad(a[1], a[2], a[3], a[4]); return; } const b = rows[i - 1]; for (let k = 0; k < 5; k++) dhow.ink(k === 0 || k === 4 ? '#7a5638' : '#4a3626').quad(b[k], b[k + 1], a[k + 1], a[k]); dhow.ink('#9c7b55').quad([b[0][0] * 0.96, b[0][1] - 0.7, b[0][2]], [a[0][0] * 0.96, a[0][1] - 0.7, a[0][2]], [a[5][0] * 0.96, a[5][1] - 0.7, a[5][2]], [b[5][0] * 0.96, b[5][1] - 0.7, b[5][2]]); dhow.ink('#e4ded0').bar([b[0][0], b[0][1], b[0][2]], [a[0][0], a[0][1], a[0][2]], 0.14, -0.02, 0.14, false).bar([b[5][0], b[5][1], b[5][2]], [a[5][0], a[5][1], a[5][2]], 0.14, -0.02, 0.14, false); });
  dhow.ink('#e6e1d3').box(0, 1.9, -6.6, 3.6, 2.3, 4.2).ink('#33434c').box(0, 3, -4.46, 3, 0.8, 0.1).ink('#3f7fa8').box(0, 4.2, -6.6, 4.4, 0.16, 5.4).ink('#5d432c').box(0, 1.2, 2.2, 0.3, 9.5, 0.3).bar([0, 9.2, -5], [0, 9.2, 7.5], 0.18, 0, 0.18);
  // An abra, the little ferry of the creeks: a bench down the middle under a flat roof.
  const abra = new Heap().ink('#6d4a2f').hull(9, 2.6, -0.3, 0.8, 0.3).ink('#a98356').box(0, 0.8, -0.6, 1, 0.45, 5).ink('#d9d3c4').box(0, 2.6, -0.6, 2.7, 0.1, 6); for (const x of [-1.2, 1.2]) for (const z of [-3.4, -0.6, 2.2]) abra.ink('#8a6a48').box(x, 0.8, z, 0.08, 1.8, 0.08);
  const yacht = new Heap().ink('#f1f2f0').hull(24, 5.8, -0.4, 2.2, 0.4).ink('#e8e9e6').box(0, 2.2, -1.5, 4.8, 1.7, 13).ink('#1d2a35').box(0, 2.6, -1.4, 4.9, 0.8, 12).ink('#f1f2f0').box(0, 3.9, -2.5, 4.2, 1.5, 7.5).ink('#1d2a35').box(0, 4.3, -2.3, 4.3, 0.7, 6.8).ink('#f1f2f0').box(0, 5.4, -3.2, 3.6, 0.18, 6).ink('#cfd3d4').box(0, 5.5, -4, 0.3, 2, 0.8).ink('#b88f5e').box(0, 2.22, -9.8, 4.6, 0.1, 3.6);
  return { motor: motor.geometry(), fishing: fishing.geometry(), dhow: dhow.geometry(), abra: abra.geometry(), yacht: yacht.geometry() };
}
/** Two freighters without anybody's name on them. */
export function ships() {
  const make = (hull, load) => { const h = new Heap().ink('#7a2f28').hull(178, 26, -1, 2.2, 0.14).ink(hull).hull(180, 27, 2.2, 11, 0.14).ink('#e6e4dc').box(0, 11, -72, 24, 17, 13).ink('#26323c').box(0, 23.6, -65.4, 23, 1.8, 0.3).ink('#d9d6cc').box(0, 28, -72, 30, 2.4, 6).ink('#8c3f30').box(0, 28, -80, 6, 8, 5); load(h); return h.geometry(); }, cols = ['#8c3f30', '#35597a', '#b9b5aa', '#9a7436', '#4d6f5a', '#6d7278'];
  return { box: make('#24394f', (h) => { for (let z = 0; z < 9; z++) for (let x = 0; x < 3; x++) { const q = Math.sin(z * 7.3 + x * 3.1) * 999, r = q - Math.floor(q); h.ink(cols[Math.floor(r * 6)]).box(-8 + x * 8, 11, -55 + z * 13.2, 7.6, 2.6 * (2 + Math.floor(r * 37) % 4), 12.4); } }),
    bulk: make('#3b3b3a', (h) => { for (let z = 0; z < 5; z++) h.ink('#7d5a43').box(0, 11, -48 + z * 25, 16, 1.8, 17); for (let z = 0; z < 4; z++) h.ink('#c8b27c').box(0, 11, -35.5 + z * 25, 1.4, 15, 1.4).box(5, 24, -35.5 + z * 25, 12, 1, 1); }) };
}
export const RAIL_STEP = LITE ? 4 : 2; // metres between posts
