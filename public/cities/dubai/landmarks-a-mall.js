// The Dubai Mall towards the lake. The house itself with its shops is drawn from the map; this is the skin in front of it: sand coloured panels, frames with posters (left blank), the glass corner and the round pavilion.
// After street photos (Mapillary, 2015 to 2024). Only the side at the lake: nothing here replaces the mall.
import { sign, own_, flat } from './landmarks-a-kit.js';
import { blade, plate } from './landmarks-a-burj.js';
import { promenade } from './landmarks-pave.js';
import { roof } from './landmarks-a-mall-roof.js';

const MALL = 18195959, SAND = '#dccdab', PALE = '#ebe4d3';
// Along the front from west to east: [from, to, kind], the points of the map nearest to these.
const PARTS = [[[-65.5, 887.4], [-1.7, 887], 'glass'], [[-1.7, 887], [75.5, 887.6], 'plain'], [[73.1, 898.4], [138.1, 966.5], 'frames'], [[138.1, 966.5], [205.5, 1001.2], 'round'], [[205.5, 1001.2], [286.2, 1052.9], 'frames']];
export const mall = {
  id: 'dubai-mall', name: 'The Dubai Mall', at: [25.19662, 55.27686], r: 5,
  *build(A, ctx) {
    const b = ctx.buildings.get(MALL), B = new A.constructor(); if (!b) return; const y = ctx.y, top = b.h + 0.9;
    let ring = b.pts, s = 0; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; s += p[0] * q[1] - q[0] * p[1]; }); if (s > 0) ring = ring.slice().reverse();
    const near = (p) => { let k = 0, d = 1e9; ring.forEach((q, i) => { const e = Math.hypot(q[0] - p[0], q[1] - p[1]); if (e < d) { d = e; k = i; } }); return k; }, n = ring.length;
    for (const [p, q, kind] of PARTS) {
      let i = near(p); const e = near(q), dir = (() => { let c = 0; for (let k = i; k !== e; k = (k + 1) % n) c++; return c <= n / 2 ? 1 : -1; })(), run = [ring[i]]; while (i !== e) { i = (i + dir + n) % n; run.push(ring[i]); } if (dir < 0) run.reverse();
      const line = run.filter((p, k) => !k || Math.hypot(p[0] - run[k - 1][0], p[1] - run[k - 1][1]) > 0.3); plate(A, line, y + 5.4, 0.5, 3.2, PALE, 'plain'); if (kind === 'glass') { plate(A, line, y + 12.4, 0.5, 2.2, '#f3f1ea', 'plain'); plate(A, line, y + top - 0.2, 0.9, 4.2, '#f3f1ea', 'plain'); }
      if (kind === 'round') for (const [a, c, t, o] of [[5.9, 9.4, SAND, 0.45], [11.6, 14.6, PALE, 0.9], [16.8, top, SAND, 0.45]]) plate(A, line, y + a, c - a, o, t, 'plain');
      let far = 0; for (let k = 1; k < run.length; k++) { const a = run[k - 1], c = run[k], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 0.3) continue; A.at(a[0], y, a[1], -Math.atan2(c[1] - a[1], c[0] - a[0]), () => { B.m = A.m; skin(A, B, kind, L, top, far); }); far += L; } yield;
      if (kind === 'frames' && p[0] < 100) { const k = run.length >> 1, a = run[k - 1], c = run[k]; A.at((a[0] + c[0]) / 2, y, (a[1] + c[1]) / 2, -Math.atan2(c[1] - a[1], c[0] - a[0]), () => { B.m = A.m; A.box('plain', -15.4, top - 4.2, 0.4, 15.4, top - 0.1, 1.15, '#c9b893'); sign(B, 1, 0, top - 2.15, 1.2, 30); }); }
    }
    // The pavilion's upper storey steps back under a shallow dome.
    A.at(171, y, 980.4, 0, () => { A.lathe('plain', [[27, b.h], [27, b.h + 3.2], [27.8, b.h + 3.2], [27.8, b.h + 4]], 40, PALE); A.lathe('glass', [[26.2, b.h + 1], [26.2, b.h + 3]], 40, '#fff'); A.lathe('metal_', [[27.8, b.h + 4], [22, b.h + 6.6], [13, b.h + 8.8], [0.01, b.h + 9.8]], 40, '#c9ced0'); });
    B.build(ctx.scene, own_()); yield; yield* roof(A, y + b.h + 1.3); yield* promenade(ctx);
  },
  far(A, ctx) { for (const _ of roof(A, ctx.y + 21.3, true)); }, // 20 m: the height the map gives the house. A little above it, or the coarse shadow of the house itself draws ripples on the sheets
};
const POSTER = [['#1b2026', '#c9a25c', '#efe9dc'], ['#e9e2d4', '#b5483a', '#3a3632'], ['#23313d', '#5fa3b5', '#e6eef0'], ['#efece6', '#2f5d6b', '#55504a'], ['#2a1f26', '#c77a86', '#f0e6e2'], ['#d9c7a4', '#5a4632', '#3c2f22'], ['#12161a', '#e8e6df', '#8d8a82']]; // ground, shape, line below
function skin(A, B, kind, L, H, far) {
  const z = 0.45, wall = (a, b, t, o = z) => A.quad('plain', [0, a, o], [L, a, o], [L, b, o], [0, b, o], t);
  for (let x = 5.6 - far % 5.6; x < L; x += 5.6) A.at(x, 0, 2.5, 0, () => A.lathe('metal_', [[0.28, -0.5], [0.28, 5.4]], 8, '#c3c7c8')); // round steel posts carry the canopy
  if (kind === 'glass') { A.quad('glass', [0, 5.9, z], [L, 5.9, z], [L, H, z], [0, H, z], '#cfe0e6'); for (let q = 7.6; q < H - 1; q += 1.9) A.box('metal_', 0, q, z, L, q + 0.09, z + 0.12, '#e6e9ea', false); for (let x = 2.4 - far % 2.4; x < L; x += 2.4) A.box('metal_', x - 0.04, 5.9, z, x + 0.04, H, z + 0.16, '#e6e9ea', false); return; }
  if (kind === 'round') { for (const [a, b] of [[9.4, 11.6], [14.6, 16.8]]) { A.quad('glass', [0, a, 0.1], [L, a, 0.1], [L, b, 0.1], [0, b, 0.1], '#fff'); for (let x = 1.6 - far % 1.6; x < L; x += 1.6) A.box('plain_', x - 0.12, a, 0.1, x + 0.12, b, 0.5, PALE, false); } return; }
  wall(5.9, H, SAND); blade(A, L, H - 0.5, 0.5, 0.95, PALE, 'plain'); A.quad('plain', [0, H, z], [L, H, z], [L, H, 0], [0, H, 0], PALE); A.quad('plain', [L, H - 0.5, 0], [0, H - 0.5, 0], [0, H, 0], [L, H, 0], SAND);
  for (let x = 1.9 - far % 1.9; x < L; x += 1.9) A.box('plain_', x - 0.05, 5.9, z, x + 0.05, H - 0.5, z + 0.07, '#cdb888', false); // joints between the panels
  if (kind === 'frames') for (let x = 3.8 - far % 4.6; x < L + 3; x += 4.6) { // tall posters, and low lit boards under them. Plain colours: no brand, no face, no word
    if (x - 1.75 < 0 || x + 1.75 > L) continue; const n = Math.round((far + x) / 4.6), [ground, a, b] = POSTER[n % POSTER.length], f = z + 0.3, q = (x0, y0, x1, y1, t) => A.quad('plain_', [x + x0, y0, f], [x + x1, y0, f], [x + x1, y1, f], [x + x0, y1, f], t);
    A.box('metal_', x - 1.75, 10.6, z, x + 1.75, 16, z + 0.28, '#4a4a4a'); q(-1.6, 10.75, 1.6, 15.85, ground); const g = f + 0.02, S = n % 3; // one large shape on each
    if (S === 0) A.quad('plain_', [x - 1.6, 11.4, g], [x + 1.6, 13.2, g], [x + 1.6, 14.6, g], [x - 1.6, 12.8, g], a); else if (S === 1) A.at(x, 13.5, g, 0, () => { for (let k = 0; k < 12; k++) { const u = k * 0.5236, v = u + 0.5236; A.tri('plain_', [0, 0, 0], [Math.cos(u) * 1.1, Math.sin(u) * 1.1, 0], [Math.cos(v) * 1.1, Math.sin(v) * 1.1, 0], a); } }); else A.quad('plain_', [x - 0.7, 11.6, g], [x + 0.7, 11.6, g], [x + 0.7, 15, g], [x - 0.7, 15, g], a);
    A.quad('plain_', [x - 1, 11, g], [x + 1, 11, g], [x + 1, 11.18, g], [x - 1, 11.18, g], b); A.box('plain_', x - 1.5, 7.3, z, x + 1.5, 8.7, z + 0.2, n % 4 === 1 ? '#22262b' : '#efece4'); A.box('plain_', x - 1.1, 7.85, z + 0.2, x + 1.1, 8.15, z + 0.22, n % 4 === 1 ? '#e9e4d6' : ['#2f5d4d', '#8c2f35', '#35506e', '#9c7434'][n % 4]);
  }
}
