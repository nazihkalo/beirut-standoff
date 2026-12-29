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
export function railing() {
  const r = new Heap().ink('#ffffff'), p = new Heap().ink('#ffffff'); // tinted by the material
  for (const [y, o, w] of [[0.24, 0, 0.035], [0.42, 0, 0.035], [0.60, 0.01, 0.035], [0.78, 0.04, 0.035], [0.98, 0.1, 0.07]]) r.bar([0, y, o], [1, y, o], w, -w / 2, w / 2, false);
  const k = [[0, 0], [0.45, 0], [0.75, 0.03], [0.96, 0.1]]; for (let i = 1; i < k.length; i++) { const [y0, a] = k[i - 1], [y1, b] = k[i], h = 0.022, d = 0.05; for (const s of [-1, 1]) p.quad([s * h, y0, a - d], [s * h, y0, a + d], [s * h, y1, b + d], [s * h, y1, b - d]); p.quad([-h, y0, a + d], [h, y0, a + d], [h, y1, b + d], [-h, y1, b + d]); p.quad([h, y0, a - d], [-h, y0, a - d], [-h, y1, b - d], [h, y1, b - d]); }
  return { rail: r.geometry(), post: p.geometry() };
}
export function boulder() { const g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const h = Math.sin(p.getX(i) * 12.9 + p.getY(i) * 78.2 + p.getZ(i) * 37.7) * 43758.5, k = 0.78 + 0.42 * (h - Math.floor(h)); p.setXYZ(i, p.getX(i) * k * 1.15, p.getY(i) * k * 0.8, p.getZ(i) * k); } g.computeVertexNormals(); return g; }
export function boats() {
  const motor = new Heap().ink('#e9ebea').hull(7, 2.4, -0.3, 0.9, 0.42).ink('#2b3f55').box(0, 0.9, 0.5, 1.7, 0.75, 1.9).ink('#d7d2c4').box(0, 0.92, -1.9, 1.8, 0.35, 1.1);
  const fishing = new Heap().ink('#3f7fa8').hull(6, 2.1, -0.25, 0.75, 0.36).ink('#e6e2d6').box(0, 0.75, -1.3, 1.2, 1.2, 1.3).ink('#c9b48c').box(0, 0.76, 0.6, 1.5, 0.12, 1.8);
  return { motor: motor.geometry(), fishing: fishing.geometry() };
}
/** Two freighters without anybody's name on them. */
export function ships() {
  const make = (hull, load) => { const h = new Heap().ink('#7a2f28').hull(178, 26, -1, 2.2, 0.14).ink(hull).hull(180, 27, 2.2, 11, 0.14).ink('#e6e4dc').box(0, 11, -72, 24, 17, 13).ink('#26323c').box(0, 23.6, -65.4, 23, 1.8, 0.3).ink('#d9d6cc').box(0, 28, -72, 30, 2.4, 6).ink('#8c3f30').box(0, 28, -80, 6, 8, 5); load(h); return h.geometry(); }, cols = ['#8c3f30', '#35597a', '#b9b5aa', '#9a7436', '#4d6f5a', '#6d7278'];
  return { box: make('#24394f', (h) => { for (let z = 0; z < 9; z++) for (let x = 0; x < 3; x++) { const q = Math.sin(z * 7.3 + x * 3.1) * 999, r = q - Math.floor(q); h.ink(cols[Math.floor(r * 6)]).box(-8 + x * 8, 11, -55 + z * 13.2, 7.6, 2.6 * (2 + Math.floor(r * 37) % 4), 12.4); } }),
    bulk: make('#3b3b3a', (h) => { for (let z = 0; z < 5; z++) h.ink('#7d5a43').box(0, 11, -48 + z * 25, 16, 1.8, 17); for (let z = 0; z < 4; z++) h.ink('#c8b27c').box(0, 11, -35.5 + z * 25, 1.4, 15, 1.4).box(5, 24, -35.5 + z * 25, 12, 1, 1); }) };
}
export const RAIL_STEP = LITE ? 4 : 2; // metres between posts
