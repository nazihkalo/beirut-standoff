// Raouche, the Corniche, Manara and AUB. See index.js for what a site is.
// Shapes after street photos (Mapillary, 2017 to 2020), outlines from OpenStreetMap. Heights written "about" are judged from those photos.
import * as THREE from 'three';
import { LITE } from '../../device.js';
import { Arch } from '../../landmarks/arch.js';
import { preloadRocks, rocks } from './raouche-rocks.js';
import { rnd, sides, flat, prism, beam, banded, parasol, lump, sign } from './raouche-kit.js';

const lo = (T, pts) => Math.min(...pts.map((p) => T.at(p[0], p[1]))), hi = (T, pts) => Math.max(...pts.map((p) => T.at(p[0], p[1])));
const inRing = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const LIMESTONE = ['#d6c9ae', '#c9b48c', '#bdb4a0', '#ddd2ba'];

// ---------- Raouche ----------
const pigeon = { id: 'pigeon-rocks', name: 'Pigeon Rocks', at: [33.889739, 35.470276], r: 60, preload: preloadRocks, build(A, ctx) { ctx.scene.add(rocks(ctx.mats.concrete)); } };

const BAY = [[-3174.5, 557.7], [-3170, 553.4], [-3174.9, 535.8], [-3176.1, 525.7], [-3176, 509.7], [-3181.2, 511.3], [-3180.5, 519.3], [-3179.1, 534.5], [-3179.3, 538.2], [-3177.4, 549.1]];
const PETIT = [[-3200.5, 428], [-3208.3, 431.9], [-3206, 441.3], [-3208, 447.5], [-3210, 456.5], [-3205.6, 459.6], [-3198, 462.3], [-3187.9, 456.3], [-3183.2, 452.8], [-3188.2, 452.1], [-3185.6, 443.3], [-3192.3, 429.7]];
/** A line moved sideways to its seaward side. The line runs south, the sea is on its right. */
const shift = (line, d) => line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / l * d, p[1] + (b[0] - a[0]) / l * d]; });
/** The storeys below the street: each is a terrace that reaches a little further out than the one above, on legs that stand on the cliff. */
function* terraces(A, ctx, line, y0, tint) {
  const T = ctx.wide.terrain, h = 3.5, out = 3.1, low = Math.min(...shift(line, 1).map((p) => T.at(p[0], p[1]))), n = Math.max(1, Math.min(3, Math.ceil((y0 - low) / h)));
  for (let k = 1; k <= n; k++) {
    const y = y0 - k * h, back = shift(line, (k - 1) * out - (k > 1 ? 1.2 : -0.4)), front = shift(line, k * out);
    for (let i = 1; i < line.length; i++) {
      const a = front[i - 1], b = front[i], c = back[i], d = back[i - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), B = Math.hypot(c[0] - d[0], c[1] - d[1]);
      flat(A, 'concrete', [a, b, c, d], y, '#d8ccb2'); A.at(d[0], y, d[1], -Math.atan2(c[1] - d[1], c[0] - d[0]), () => { A.quad('glass', [0, 0.1, 0], [B, 0.1, 0], [B, h - 0.5, 0], [0, h - 0.5, 0], '#fff'); const m = Math.max(1, Math.round(B / 3)); for (let j = 0; j <= m; j++) A.box('frame_', Math.max(0, j * B / m - 0.06), 0, 0, Math.min(B, j * B / m + 0.06), h - 0.4, 0.08, '#f1ede4', false); });
      A.at(a[0], y, a[1], -Math.atan2(b[1] - a[1], b[0] - a[0]), () => {
        A.box('trim', 0, -0.45, -0.3, L, 0.12, 0.12, '#f0eadc'); A.railing(0, L, 0.12, -0.05, 0.95, 0.7, '#e8e8e4'); // legs down to the rock, tied half way when they are long
        for (let x = 0.4; x < L; x += 4.6) { const u = x / L, g = T.at(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u) - y - 1; if (g < -0.6) { A.box('concrete', x - 0.2, g, -0.75, x + 0.2, -0.4, -0.35, '#c4b99f'); if (g < -7) A.box('concrete', x, g * 0.5 - 0.2, -0.7, Math.min(L, x + 4.6), g * 0.5 + 0.2, -0.4, '#c4b99f'); } }
        A.quad('concrete', [0, -0.45, -out - 1.2], [L, -0.45, -out - 1.2], [L, -0.45, 0], [0, -0.45, 0], '#8f8672');
      });
      for (let x = 2.2; x < L - 1; x += 4.4) { const u = x / L, q = 0.42; parasol(A, a[0] + (b[0] - a[0]) * u + (d[0] - a[0]) * q, y, a[1] + (b[1] - a[1]) * u + (d[1] - a[1]) * q, (k + i) % 2 ? tint : '#f2ead6', 1.15); }
    }
    for (const [i, s] of [[0, 1], [line.length - 1, -1]]) { const a = front[i], d = back[i]; for (const e of [0.12, 1.02]) beam(A, 'metal_', [a[0], y + e, a[1]], [d[0], y + e, d[1]], 0.04, '#e8e8e4'); void s; } // ends
    yield;
  }
}
/** A glazed cafe on the edge of the cliff: its floor is level with the Corniche, and its terraces step down the cliff. */
function* cafe(A, ctx, pts, back, key, at, line, tint) {
  const T = ctx.wide.terrain, foot = lo(T, pts) - 1.5, y = Math.max(hi(T, pts), T.at(...back)) + 0.1, H = 3.6;
  sides(A, pts, 0, (L) => {
    A.quad('concrete', [0, foot, 0], [L, foot, 0], [L, y, 0], [0, y, 0], '#cbbfa6'); A.quad('glass', [0, y + 0.7, 0], [L, y + 0.7, 0], [L, y + H, 0], [0, y + H, 0], '#fff'); A.quad('trim', [0, y, 0.02], [L, y, 0.02], [L, y + 0.7, 0.02], [0, y + 0.7, 0.02], '#ece4d2');
    const n = Math.max(1, Math.round(L / 2.4)); for (let i = 0; i <= n; i++) { const x = Math.min(L - 0.1, Math.max(0.1, i * L / n)); A.box('frame_', x - 0.07, y + 0.7, 0, x + 0.07, y + H, 0.1, '#f1ede4', false); }
    if (L > 3) for (let k = 1; k < 5 && y - k * 3.5 > foot + 2.5; k++) { const f = y - k * 3.5; A.box('glass', 0.7, f + 0.9, 0.02, L - 0.7, f + 2.7, 0.06, '#fff'); A.box('trim_', 0.4, f + 0.6, 0, L - 0.4, f + 0.9, 0.3, '#ece4d2'); } // windows of the storeys below the street
    A.box('trim', 0, y + H, -0.3, L, y + H + 0.45, 0.9, '#f0eadc'); A.railing(0, L, y + H + 0.45, 0.3, 0.95, 0.6, '#eee');
  });
  yield; flat(A, 'trim', pts, y + H + 0.3, '#cfc4ad'); const c = [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];
  for (let i = 0; i < 14; i++) { const p = pts[i % pts.length], f = 0.45 + 0.3 * rnd(i), x = c[0] + (p[0] - c[0]) * f, z = c[1] + (p[1] - c[1]) * f; if (inRing(pts, x, z)) parasol(A, x, y + H + 0.3, z, i % 3 ? '#f2ead6' : '#b9523a', 1.2); }
  sign(ctx, key, at[0], y + H + 0.95, at[1], at[2], 7); yield; yield* terraces(A, ctx, line, y, tint);
}
const cafes = {
  id: 'raouche-cafes', name: 'Raouche cliff cafes', at: [33.890494, 35.471621], r: 60, replaces: [995889053],
  *build(A, ctx) {
    const T = ctx.wide.terrain; yield* cafe(A, ctx, BAY, [-3165, 535], 'bay', [-3174.4, 530, Math.PI / 2], [[-3181.2, 511.3], [-3180.4, 523], [-3179.3, 536], [-3177.4, 549.1], [-3174.5, 557.7]], '#b9523a');
    // The lookout opposite the rocks: a paved strip with the Corniche's railing, on the brink.
    const brink = [[-3171.6, 562], [-3168, 574], [-3165, 585], [-3164.3, 600], [-3162.8, 615], [-3160.9, 628], [-3158.2, 640], [-3159.8, 645.5]]; // the path to Dalieh starts at its end
    for (let i = 1; i < brink.length; i++) {
      const a = brink[i - 1], b = brink[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5); for (let k = 0; k < n; k++) {
        const at = (t) => { const x = a[0] + (b[0] - a[0]) * t / n, z = a[1] + (b[1] - a[1]) * t / n; return [x, Math.max(T.at(x, z), T.at(x + 0.8, z)), z]; }, p = at(k), q = at(k + 1), low = Math.min(T.at(p[0], p[2]), T.at(q[0], q[2])) - 2;
        A.quad('stone', [p[0] - 0.3, low, p[2]], [q[0] - 0.3, low, q[2]], [q[0] - 0.3, q[1] + 0.35, q[2]], [p[0] - 0.3, p[1] + 0.35, p[2]], '#d9cdb4'); A.quad('stone', [q[0] + 0.1, low, q[2]], [p[0] + 0.1, low, p[2]], [p[0] + 0.1, p[1] + 0.35, p[2]], [q[0] + 0.1, q[1] + 0.35, q[2]], '#d9cdb4'); A.quad('stone', [p[0] + 0.1, p[1] + 0.35, p[2]], [p[0] - 0.3, p[1] + 0.35, p[2]], [q[0] - 0.3, q[1] + 0.35, q[2]], [q[0] + 0.1, q[1] + 0.35, q[2]], '#e4dac4');
        for (const h of [0.65, 0.95, 1.25]) beam(A, 'metal_', [p[0] - 0.1, p[1] + h, p[2]], [q[0] - 0.1, q[1] + h, q[2]], 0.035, '#e8e8e4'); A.cbox('metal_', p[0] - 0.1, p[1] + 0.3, p[2], 0.09, 1, 0.09, '#e8e8e4'); ctx.wall([p[0], p[2]], [q[0], q[2]], 1.2);
      }
    }
  },
};
const petit = { id: 'petit-cafe', name: 'Petit Café', at: [33.891285, 35.471393], r: 25, replaces: [478884530], *build(A, ctx) { yield* cafe(A, ctx, PETIT, [-3183, 440], 'petit', [-3188.6, 436.5, 1.1], [[-3208.3, 431.9], [-3208, 441], [-3209, 449], [-3209, 457]], '#5c7f86'); } };

const DALIEH = [[-3181.7, 677.6], [-3200.3, 699.4], [-3218.5, 705.8], [-3234.9, 683.8], [-3262.2, 679.8], [-3274.7, 700.6], [-3297.4, 714.5], [-3348.6, 722.7], [-3398.8, 722.8], [-3366.7, 750.1], [-3436.2, 755.4], [-3462, 777.8], [-3473.9, 800.7], [-3467.5, 828.6], [-3480.3, 855.6], [-3476.8, 885.8], [-3460.7, 906.4], [-3413.4, 919.9], [-3371.8, 931.7], [-3307.1, 922.2], [-3286.7, 949.3], [-3230.9, 932.8], [-3212.5, 948.7], [-3203.1, 936.4], [-3152.5, 903.3], [-3140, 860], [-3150, 780], [-3165, 720]];
const dalieh = {
  id: 'dalieh', name: 'Dalieh of Raouche', at: [33.887764, 35.471101], r: 160,
  *build(A, ctx) { // flat shelves of pale rock, one below the other, following the slope and leaving the paths free, slabs where the sea reaches
    const T = ctx.wide.terrain, W = ctx.wide; let s = 1; const at = (x, z, r, h) => lump(A, x, Math.max(-0.4, T.at(x, z)), z, r, h, s++, LIMESTONE[s % 4]);
    const lanes = [], busy = []; for (const q of W.tiles.values()) { for (const r of q.roads || []) for (let i = 1; i < r.pts.length; i++) if (r.pts[i][0] < -3120 && r.pts[i][1] > 640 && r.pts[i][1] < 960) lanes.push([r.pts[i - 1], r.pts[i], r.width / 2 + 1.6]); for (const b of q.buildings || []) if (b.pts[0][0] < -3140 && b.pts[0][1] > 640 && b.pts[0][1] < 960) busy.push(b.pts); }
    const free = (x, z) => inRing(DALIEH, x, z) && !W.terrain.sea(x, z) && !busy.some((r) => inRing(r, x, z)) && !lanes.some(([a, b, w]) => { const ex = b[0] - a[0], ez = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez))); return Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t) < w; }); yield;
    const G = 6, step = LITE ? 2.6 : 1.7, V = (x, z) => T.at(x, z) + 0.7 * Math.sin(x / 11 + z / 17) * Math.sin(z / 9), edge = (p, q, h) => { const t = (h - p[2]) / (q[2] - p[2]); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; }, up_ = (x, z) => Math.max(T.at(x, z), W.y(x, z, 1e3));
    for (let x = -3480; x < -3150; x += G) { yield; for (let z = 680; z < 950; z += G) {
      if (!free(x + 3, z + 3)) continue; const c = [[x, z], [x + G, z], [x + G, z + G], [x, z + G]].map(([u, v]) => [u, v, V(u, v)]), lo_ = Math.min(...c.map((p) => p[2])), up = Math.max(...c.map((p) => p[2])), gx = c[1][2] + c[2][2] - c[0][2] - c[3][2], gz = c[2][2] + c[3][2] - c[0][2] - c[1][2], gl = Math.hypot(gx, gz) || 1, dx = -gx / gl, dz = -gz / gl; // downhill
      for (let h = Math.ceil(lo_ / step) * step; h < up; h += step) { const e = []; for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4]; if (p[2] < h !== q[2] < h) e.push(edge(p, q, h)); } if (e.length !== 2) continue; let [a, b] = e; if ((b[0] - a[0]) * dz - (b[1] - a[1]) * dx > 0) [a, b] = [b, a];
        // Lip a hand above the ground at the back, a step high in front. The ends use the place, not the cell, so that neighbours meet.
        const o = (p) => 1.9 + 1.1 * Math.sin(p[0] / 3.1 + p[1] / 4.3), top = (p) => up_(p[0], p[1]) + 0.3, A1 = [a[0] + dx * o(a), 0, a[1] + dz * o(a)], B1 = [b[0] + dx * o(b), 0, b[1] + dz * o(b)], t = LIMESTONE[(Math.round(h / step) + 40) % 4], ya = top(a), yb = top(b), back = [[b[0] - dx * 3.6, up_(b[0] - dx * 3.6, b[1] - dz * 3.6) + 0.06, b[1] - dz * 3.6], [a[0] - dx * 3.6, up_(a[0] - dx * 3.6, a[1] - dz * 3.6) + 0.06, a[1] - dz * 3.6]];
        A.quad('concrete', [A1[0], ya, A1[2]], [B1[0], yb, B1[2]], [b[0], yb + 0.02, b[1]], [a[0], ya + 0.02, a[1]], t); A.quad('concrete', [a[0], ya + 0.02, a[1]], [b[0], yb + 0.02, b[1]], back[0], back[1], t); A.quad('concrete', [A1[0] + dx * 0.3, ya - 1.6, A1[2] + dz * 0.3], [B1[0] + dx * 0.3, yb - 1.6, B1[2] + dz * 0.3], [B1[0], yb, B1[2]], [A1[0], ya, A1[2]], '#b3a78e'); }
    } }
    // On the level ground above, the rock shows as wide bare plates.
    for (let i = 0; i < (LITE ? 110 : 220); i++) {
      if (i % 12 === 0) yield; const x = -3475 + rnd(i + 300) * 310, z = 690 + rnd(i + 900) * 240, r = 2.5 + rnd(i + 40) * 5; if (![[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(([u, v]) => free(x + u, z + v))) continue; const t = ['#b9ad95', '#ada28c', '#c2b69c'][i % 3], k = 9;
      const rim = Array.from({ length: k }, (_, j) => { const q = j / k * 6.2832, d = r * (0.62 + 0.5 * rnd(i * 13 + j)), u = x + Math.cos(q) * d, v = z + Math.sin(q) * d * 0.8; return [u, up_(u, v) + 0.16, v]; }), c = [x, up_(x, z) + 0.26, z];
      for (let j = 0; j < k; j++) { const p = rim[j], q = rim[(j + 1) % k]; A.tri('concrete', c, q, p, t); A.quad('concrete', q, [q[0], q[1] - 0.5, q[2]], [p[0], p[1] - 0.5, p[2]], p, '#a89c84'); }
    }
    for (let i = 0; i < DALIEH.length - 5; i++) { const a = DALIEH[i], b = DALIEH[i + 1], m = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9); for (let k = 0; k < m; k++) { const t = (k + rnd(s)) / m; at(a[0] + (b[0] - a[0]) * t + rnd(s + 3) * 5 - 2.5, a[1] + (b[1] - a[1]) * t + rnd(s + 5) * 5 - 2.5, 2.6 + rnd(s + 7) * 4, 0.4 + rnd(s + 9)); } yield; }
  },
};

const ARJ = [[-3171.3, 359.2], [-3190.2, 343.4], [-3180.8, 332.2], [-3189.7, 324.8], [-3209.5, 348.6], [-3181.8, 371.7]];
const arjaan = {
  id: 'raouche-arjaan', name: 'Raouche Arjaan', at: [33.892183, 35.471509], r: 40, replaces: [548382346],
  build(A, ctx) { // a white slab: balconies towards the sea, blank end wall with the A
    const T = ctx.wide.terrain, foot = lo(T, ARJ) - 0.5, y = hi(T, ARJ), n = 15, fh = 3.15, g = 5; prism(A, 'trim', ARJ, foot, y + g, '#e9e5db'); const top = y + g + n * fh;
    banded(A, ARJ, y + g, n, fh, { band: '#f2f0ea', wall: '#dcd8ce', out: 1.1, fin: 4, blank: [2, 3, 5].filter((i) => i !== 2) });
    sides(A, ARJ, 0, (L, i) => { A.box('glass', 0.6, y + 0.6, 0.02, L - 0.6, y + 3.6, 0.06, '#fff'); A.box('trim', 0, y + g - 0.9, 0, L, y + g + 0.1, 1.6, '#f4f2ec'); if (L > 15 && L < 18) { const z = 0.4, m = L * 0.32, h = top - 5; for (const q of [[[m - 1.7, h, z], [m, h + 4, z]], [[m, h + 4, z], [m + 1.7, h, z]], [[m - 1, h + 1.2, z], [m + 1, h + 1.6, z]]]) beam(A, 'metal_', ...q, 0.22, '#8d9094'); } void i; });
    A.at(-3186.5, top, 350, 0.72, () => { A.cbox('trim', 0, 0, 0, 14, 3.4, 7, '#ebe8e0'); A.cbox('metal_', 4, 3.4, 1, 0.12, 4, 0.12, '#bbb'); });
    sign(ctx, 'arjaan', -3196.8, y + g + 0.9, 361.2, -0.695, 13);
  },
};

// ---------- Manara ----------
const bands = (A, r0, r1, y0, y1, n, tints, seg) => { for (let i = 0; i < n; i++) { const f = (k) => [r0 + (r1 - r0) * k / n, y0 + (y1 - y0) * k / n]; A.lathe('plain', [f(i), f(i + 1)], seg, tints[i % tints.length], { smooth: seg > 8 }); } };
const oldLight = {
  id: 'old-lighthouse', name: 'Old Manara lighthouse', at: [33.897519, 35.472451], r: 12, replaces: [633016577],
  build(A, ctx) { // 1957, 25 m, black and white; dark since the tower blocks went up in front of it
    A.at(ctx.x, ctx.y - 0.5, ctx.z, 0, () => {
      bands(A, 3.1, 2.1, 0, 19.5, 8, ['#23231f', '#efece2'], 8); A.lathe('plain', [[2.1, 19.5], [3, 20.3], [3, 20.7], [0, 20.72]], 8, '#efece2', { smooth: false }); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832, b = (i + 1) / 8 * 6.2832, p = (t, h) => [Math.cos(t) * 2.85, h, Math.sin(t) * 2.85]; beam(A, 'metal_', p(a, 21.7), p(b, 21.7), 0.04, '#ddd'); beam(A, 'metal_', p(a, 20.7), p(a, 21.7), 0.04, '#ddd'); }
      A.lathe('plain', [[1.6, 20.7], [1.6, 21.7]], 8, '#efece2'); A.lathe('glass', [[1.5, 21.7], [1.5, 23.9]], 8, '#fff'); A.lathe('plain', [[1.85, 23.9], [1.7, 24.3], [0.9, 25.1], [0, 25.5]], 8, '#23231f'); A.cbox('metal_', 0, 25.4, 0, 0.07, 5, 0.07, '#999'); A.box('dark', -0.6, 0.5, 2.7, 0.6, 2.7, 3.05, '#fff');
    });
  },
};
const PINK = [[-3173.4, -274.7], [-3172.3, -254.8], [-3153.7, -255.8], [-3154.6, -275.7]];
const pink = {
  id: 'pink-house', name: 'Pink House', at: [33.89768, 35.471771], r: 20, replaces: [548157831],
  build(A, ctx) { // the old rose-coloured villa on the slope, with open arcades on two floors looking out to sea
    const T = ctx.wide.terrain, y = hi(T, PINK), foot = lo(T, PINK) - 1; sides(A, PINK, y, (L) => {
      const n = Math.round(L / 2.4), ops = [0, 1].flatMap((f) => Array.from({ length: n }, (_, i) => ({ kind: 'round', x: (i + 0.5) * L / n, y: 0.9 + f * 4.6, w: 1.7, h: 3.1, n: 6, bars: null, depth: 0.9, fill: 'dark' }))); A.wall('trim', 0, L, foot - y, 9.6, ops, { tint: '#d79a80', trim: '#e9c3a6' }); A.box('trim', 0, 4.6, 0, L, 4.9, 0.25, '#e9c3a6'); A.box('trim', 0, 9.4, 0, L, 9.9, 0.5, '#e9c3a6');
    }); flat(A, 'trim', PINK, y + 9.6, '#c9a48c');
  },
};
const newLight = {
  id: 'new-lighthouse', name: 'New Manara lighthouse', at: [33.899818, 35.470182], r: 12,
  build(A, ctx) { // on the shore since 2003: about 50 m (ibiblio), a red and white shaft between blue collars on a square base of two storeys
    const y = Math.max(ctx.y, 1.2), w = 7.2; A.at(ctx.x, y, ctx.z, 0.1, () => {
      A.cbox('trim', 0, -2, 0, 9, 2.4, 9, '#d8d2c4'); A.sides(w, w, (L, i) => A.wall('trim', -L / 2, L / 2, 0.4, 7, [...(i ? [] : [{ kind: 'rect', x: 0, y: 0.42, w: 1.1, h: 2.1, fill: 'dark', bars: null }]), ...[-2, 2].flatMap((x) => [1.5, 4.6].map((q) => ({ kind: 'rect', x, y: q, w: 0.9, h: 1.2, bars: null, depth: 0.2 })))], { tint: '#e9e5db' }));
      A.cbox('trim', 0, 3.6, 0, w + 0.3, 0.25, w + 0.3, '#f4f1ea'); A.cbox('trim', 0, 7, 0, w + 0.6, 0.45, w + 0.6, '#f4f1ea'); A.lathe('plain', [[2.7, 7.4], [2.7, 8.6], [2.35, 9.2]], 16, '#3f8fc4'); bands(A, 2.3, 1.75, 9.2, 34, 7, ['#c5302b', '#f1efe9'], 16);
      A.at(0, 9, 0, 0, () => { // the head
        A.lathe('plain', [[1.75, 25], [1.8, 26.2], [2.7, 27.2], [2.7, 27.6], [0, 27.62]], 16, '#4a9ccc'); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832, b = (i + 1) / 10 * 6.2832, p = (t, h) => [Math.cos(t) * 2.6, h, Math.sin(t) * 2.6]; for (const h of [28.2, 28.8]) beam(A, 'metal_', p(a, h), p(b, h), 0.04, '#e6e6e2'); beam(A, 'metal_', p(a, 27.6), p(a, 30.2), 0.05, '#e6e6e2'); }
        A.lathe('plain', [[1.5, 27.6], [1.5, 30.2], [2.5, 30.3], [2.5, 30.6], [1.3, 30.62], [1.3, 34.4], [1.7, 34.5], [1.7, 34.8], [0, 34.82]], 14, '#ece9e1'); A.lathe('glass', [[1.0, 34.8], [1.0, 36.6]], 10, '#fff'); A.lathe('plain', [[1.2, 36.6], [0, 37.2]], 10, '#ece9e1'); A.cbox('metal_', 0, 37, 0, 0.12, 4, 0.12, '#bbb'); A.cbox('metal_', 0, 39, 0, 3, 0.25, 0.3, '#ddd');
      });
    });
    const R = 4.6, c = [[-R, -R], [R, -R], [R, R], [-R, R]].map((p) => [ctx.x + p[0], ctx.z + p[1]]); c.forEach((p, i) => ctx.wall(p, c[(i + 1) % 4], 20));
  },
};
const HALL = [[-3320.3, 49.4], [-3367.5, 37.4], [-3370.7, 50], [-3323.6, 62.1]];
const luna = {
  id: 'luna-park', name: 'Luna Park', at: [33.895021, 35.469791], r: 40, replaces: [548388155],
  *build(A, ctx) { // the wheel, about 30 m across, over the long yellow hall on the Corniche
    const T = ctx.wide.terrain, y = ctx.y, R = 14, hub = 21.5, N = 32;
    // The wheel turns: rims and spokes are one group, the cabins copies of one shape that stay upright.
    const W = new Arch(), Q = (a, r, z) => [Math.cos(a) * r, Math.sin(a) * r, z];
    for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832; for (const s of [-1, 1]) { beam(W, 'metal_', Q(a, R, s), Q(b, R, s), 0.11, '#5b7f92'); beam(W, 'metal_', Q(a, R * 0.8, s), Q(b, R * 0.8, s), 0.07, '#5b7f92'); beam(W, 'metal_', Q(a, 0.8, s * 1.4), Q(a, R, s), 0.06, i % 2 ? '#c2483c' : '#dcdcd4'); beam(W, 'metal_', Q(a, R * 0.8, s), Q(b, R, s), 0.05, '#5b7f92'); } beam(W, 'metal_', Q(a, R, -1), Q(a, R, 1), 0.08, '#5b7f92'); }
    yield; const K = new Arch(); K.box('plain_', -0.65, -2.1, -0.75, 0.65, -1.35, 0.75); K.at(0, -2.1, 0, 0, () => K.lathe('plain_', [[1.0, 1.75], [0, 2.2]], 6, '#fff', { smooth: false })); for (const q of [-0.6, 0.6]) K.cbox('plain_', q, -1.35, 0, 0.06, 1.1, 0.06, '#ddd');
    const stand = new THREE.Group(), rotor = new THREE.Group(), one = new THREE.Group(); stand.position.set(ctx.x, y + hub, ctx.z); stand.rotation.y = 0.5; stand.add(rotor); W.build(rotor, ctx.mats); K.build(one, ctx.mats); ctx.scene.add(stand);
    const cabins = new THREE.InstancedMesh(one.children[0].geometry, ctx.mats.plain, N), m = new THREE.Matrix4(), tint = new THREE.Color(); for (let i = 0; i < N; i++) cabins.setColorAt(i, tint.set(['#c8443a', '#e6b32f', '#3d7fae', '#4f9560'][i % 4])); cabins.frustumCulled = false; stand.add(cabins);
    let turn = 0; const place = (dt) => { turn = (turn + dt * 0.06) % 6.28319; rotor.rotation.z = turn; for (let i = 0; i < N; i++) cabins.setMatrixAt(i, m.makeTranslation(Math.cos(turn + i / N * 6.28319) * R, Math.sin(turn + i / N * 6.28319) * R, 0)); cabins.instanceMatrix.needsUpdate = true; }; place(0); ctx.step(place); yield;
    A.at(ctx.x, y, ctx.z, 0.5, () => {
      for (const s of [-1, 1]) { for (const q of [-1, 1]) beam(A, 'metal', [q * 7, -0.5, s * 4.5], [0, hub, s * 1.5], 0.28, '#d9d6cc'); beam(A, 'metal', [-3.5, hub / 2 - 0.3, s * 3], [3.5, hub / 2 - 0.3, s * 3], 0.16, '#d9d6cc'); } A.cbox('metal', 0, hub - 0.7, 0, 1.4, 1.4, 3.4, '#c2483c'); A.cbox('concrete', 0, -1.5, 0, 17, 1.9, 11, '#b9b2a2');
    }); yield;
    const foot = lo(T, HALL) - 0.5, f = hi(T, HALL), h = 7.5; prism(A, 'plain', HALL, foot, f + h, '#e0b13a', '#6f5b4c'); sides(A, HALL, f, (L) => { A.box('dark', 0.8, 0.2, 0.02, L - 0.8, 2.9, 0.05, '#fff'); A.box('canvas', 0.5, 3, 0, L - 0.5, 3.3, 1.5, '#b63a2d'); A.box('plain', 0, 3.6, 0, L, h, 0.25, '#f0b91e'); for (let x = 3; x < L - 3; x += 5) A.box('glass', x, 4.4, 0.26, x + 1.4, 5.6, 0.3, '#fff'); });
    A.at(-3345.5, f + h, 49.7, -0.249 + Math.PI, () => { const a = 24, d = 6.5; A.quad('plain', [-a, 0, d], [a, 0, d], [a, 2.6, 0], [-a, 2.6, 0], '#7a5a4a'); A.quad('plain', [a, 0, -d], [-a, 0, -d], [-a, 2.6, 0], [a, 2.6, 0], '#7a5a4a'); A.tri('plain', [a, 0, d], [a, 0, -d], [a, 2.6, 0], '#e0b13a'); A.tri('plain', [-a, 0, -d], [-a, 0, d], [-a, 2.6, 0], '#e0b13a'); });
    sign(ctx, 'luna', -3321.6, f + 5.6, 55.8, Math.PI / 2 - 0.249, 9);
  },
};

// ---------- bathing ----------
/** Concrete bathing platform with a white edge. Lies a hand above the ground, so that one can walk on it. */
function deck(A, ctx, pts, tint = '#d5cfc2') { const T = ctx.wide.terrain, y = Math.max(1.2, hi(T, pts)) + 0.12; sides(A, pts, 0, (L) => { A.quad('concrete', [0, -3, 0], [L, -3, 0], [L, y, 0], [0, y, 0], '#b8b1a2'); A.quad('concrete', [0, y - 0.35, 0.06], [L, y - 0.35, 0.06], [L, y + 0.02, 0.06], [0, y + 0.02, 0.06], '#f1eee6'); }); flat(A, 'concrete', pts, y, tint); return y; }
function pool(A, y, pts, deep = '#2f93ad') { flat(A, 'glass', pts, y + 0.06, '#9ff'); flat(A, 'plain', pts, y + 0.05, deep); sides(A, pts, y, (L) => A.box('trim', 0, 0, -0.05, L, 0.14, 0.5, '#f4f2ec')); }
function beds(A, y, x0, z0, nx, nz, dx, dz, tint) { for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const x = x0 + i * dx, z = z0 + k * dz; parasol(A, x, y, z, (i + k) % 4 ? tint : '#f4f1e8'); for (const s of [-1.1, 1.1]) { A.box('plain_', x + s - 0.33, y + 0.28, z - 0.9, x + s + 0.33, y + 0.36, z + 1, '#f2f0ea'); } } }
const SPORT = [[-3594, 171.5], [-3498, 173], [-3496, 288], [-3504.8, 290.8], [-3533.8, 294.7], [-3539.2, 278.4], [-3588.1, 257.2], [-3588.3, 248.9], [-3534.7, 255.9], [-3534.2, 233], [-3602.7, 236.1], [-3614.8, 231.8], [-3608.9, 224.9], [-3590.1, 220.9], [-3591, 196.4]];
const sporting = {
  id: 'sporting-club', name: 'Sporting Club', at: [33.893324, 35.468003], r: 90, replaces: [543338329],
  build(A, ctx) {
    const y = deck(A, ctx, SPORT); for (const p of [[[-3566.4, 196.3], [-3536.2, 195.1], [-3536.8, 179.2], [-3567.1, 180.4]], [[-3528.3, 201.9], [-3513.6, 202.5], [-3512.5, 178.1], [-3527.2, 177.4]], [[-3537.5, 209], [-3536.8, 219.4], [-3546.9, 220.1], [-3547.6, 209.7]]]) pool(A, y, p);
    beds(A, y, -3584, 201, 8, 2, 4.6, 5, '#2f6fa3'); beds(A, y, -3528, 262, 6, 4, 4.8, 5.2, '#2f6fa3'); beds(A, y, -3580, 226, 6, 1, 5, 5, '#2f6fa3');
    const B = [[-3493.5, 215.4], [-3495.5, 250.8], [-3509.5, 250], [-3507.5, 214.6]]; prism(A, 'trim', B, y - 2, y + 4.2, '#f0ece2'); sides(A, B, y, (L) => { A.box('glass', 0.8, 0.9, 0.02, L - 0.8, 2.9, 0.05, '#fff'); A.box('trim', 0, 3.4, 0, L, 3.8, 2, '#2f6fa3'); }); sign(ctx, 'sporting', -3509, y + 5, 232, -Math.PI / 2 + 0.05, 9);
    for (const z of [180, 192, 228]) A.at(-3593 - (z > 200 ? 12 : 0), y - 2.2, z, 0, () => { for (const s of [-0.3, 0.3]) A.cbox('metal_', 0, 0, s, 0.06, 3.2, 0.06, '#e8e8e8'); for (let i = 0; i < 6; i++) A.cbox('metal_', 0, i * 0.4, 0, 0.05, 0.05, 0.6, '#e8e8e8'); });
  },
};
const BAIN = [[-3448.3, -113.6], [-3408.7, -122.2], [-3410, -205], [-3406, -262], [-3410, -300], [-3447.4, -308], [-3491.9, -129.5], [-3490.3, -109.7]];
const bain = {
  id: 'bain-militaire', name: 'Bain Militaire', at: [33.897, 35.46885], r: 100,
  build(A, ctx) {
    const y = deck(A, ctx, BAIN); pool(A, y, [[-3469.7, -184.2], [-3472.2, -140.2], [-3452.6, -138.8], [-3452.1, -153.2], [-3447, -160], [-3447, -172], [-3449.9, -188.6], [-3469.2, -189.6]]); pool(A, y, [[-3453.5, -221.7], [-3454.6, -208.9], [-3442.4, -207.8], [-3441.3, -220.7]]);
    beds(A, y, -3440, -292, 5, 6, 5, 9, '#c9a24a'); beds(A, y, -3436, -190, 4, 6, 5, 9, '#c9a24a');
  },
};

// ---------- the American University ----------
const SAND = '#d3b98c', SAND2 = '#c7ab7c', TRIM = '#e0cba4';
const GATE = '#867d76', GATE2 = '#7c736c', GTRIM = '#978d84'; // greyer than it should look: the stone picture is yellow, the result in the sun is about #a3906f
const gate = {
  id: 'aub-main-gate', name: 'AUB Main Gate', at: [33.899531, 35.482332], r: 25, replaces: [332101455],
  *build(A, ctx) { // sandstone gatehouse on Bliss Street: one round arch, paired windows above, low lodges either side
    const T = ctx.wide.terrain, W = 24.3, D = 7.1, y = Math.max(T.at(-2188, -466), T.at(-2199, -469), T.at(-2176, -465)); A.at(-2187.3, y, -470.5, -0.165, () => {
      const arch = { kind: 'round', x: 0, y: -0.02, w: 4.4, h: 6.4, n: 12, fill: 'none', depth: D + 0.8, trim: 0.55, trimOut: 0.12, sill: false }, pair = (x) => [-0.55, 0.55].map((s) => ({ kind: 'round', x: x + s, y: 4.6, w: 0.75, h: 1.9, n: 6, bars: null, trim: 0.16 })), small = (x) => ({ kind: 'rect', x, y: 7.9, w: 0.8, h: 1.1, bars: null });
      for (const s of [0, 1]) A.at(0, 0, 0, s * Math.PI, () => { A.wall('stone', -7, 7, -2, 10, [arch, ...pair(-4.8), ...pair(4.8), small(-5.4), small(-4), small(4), small(5.4)], { tint: GATE, trim: GTRIM, z: D / 2 + 0.4 }); });
      // Rock-faced masonry: stones that stand out by a finger or two, none across an opening.
      for (let r = 0; r < 20; r++) for (let q = 0; q < 14; q++) { const i = r * 31 + q, w = 0.6 + rnd(i) * 0.4, x = -6.9 + q + (r % 2) * 0.4, v = 0.05 + r * 0.46; if (x + w > 6.95 || rnd(i + 500) < 0.35 || (x < 2.9 && x + w > -2.9 && v < 7.2) || (v > 7.4 && (v < 9.2 && Math.abs(x + w / 2) < 6.3)) || (v > 3.8 && v < 6.9 && Math.abs(Math.abs(x + w / 2) - 4.8) < 1.8)) continue; A.box('stone_', x, v, D / 2 + 0.4, x + w, v + 0.4, D / 2 + 0.44 + rnd(i + 90) * 0.07, ['#867d76', '#776e66', '#918880', '#6f6860'][i % 4]); }
      for (const s of [-1, 1]) A.at(0, 0, 0, s * Math.PI / 2, () => { A.wall('stone', -D / 2 - 0.4, D / 2 + 0.4, -2, 10, [{ kind: 'rect', x: 0, y: 7.9, w: 0.8, h: 1.1, bars: null }], { tint: GATE2, z: 7 }); });
      const h = D / 2 + 0.4; A.cornice('trim', [[-7, h], [7, h], [7, -h], [-7, -h]], 9.6, 0.7, 0.55, GTRIM, { dentils: 0.7 }); A.turned(() => A.face('concrete', [[-7, -h], [7, -h], [7, h], [-7, h]], [], 10.2, '#8f8268'));
      for (const s of [-1, 1]) { const a = s < 0 ? -W / 2 : 7, b = s < 0 ? -7 : W / 2; for (const f of [0, 1]) A.at(0, 0, 0, f * Math.PI, () => { const p = f ? -b : a, q = f ? -a : b; A.wall('stone', p, q, -2, 4.6, [1.3, 3.6].map((x) => ({ kind: 'rect', x: p + x, y: 2.3, w: 0.8, h: 1.1, bars: null })), { tint: GATE2, z: D / 2 }); }); A.at(0, 0, 0, s * Math.PI / 2, () => A.quad('stone', [-D / 2, -2, W / 2], [D / 2, -2, W / 2], [D / 2, 4.6, W / 2], [-D / 2, 4.6, W / 2], GATE2)); A.box('trim', a, 4.6, -D / 2 - 0.2, b, 4.95, D / 2 + 0.2, GTRIM); }
    });
    sign(ctx, 'aub', -2187.3 - Math.sin(0.165) * 4.02, y + 8.35, -470.5 + Math.cos(0.165) * 4.02, -0.165, 6.4);
    yield; // The campus wall along Bliss Street, either side of the gate.
    for (const run of [[[-2199.9, -469], [-2216, -469.4], [-2262, -462]], [[-2174.7, -466.5], [-2150, -462], [-2122, -456.5]]]) for (let i = 1; i < run.length; i++) { const a = run[i - 1], b = run[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6); for (let k = 0; k < n; k++) { const p = [0, 1].map((t) => [a[0] + (b[0] - a[0]) * (k + t) / n, a[1] + (b[1] - a[1]) * (k + t) / n]), g = lo(T, p) - 0.5, t = hi(T, p) + 2.9, q = [p[0], p[1], [p[1][0], p[1][1] - 0.5], [p[0][0], p[0][1] - 0.5]]; prism(A, 'stone', q, g, t, GATE2, GTRIM); ctx.wall(p[0], p[1], 2.9); } }
  },
};
const hip = (A, x0, z0, x1, z1, y, h, tint) => { const w = Math.min(x1 - x0, z1 - z0) / 2, a = [x0 + w, y + h, (z0 + z1) / 2], b = [x1 - w, y + h, (z0 + z1) / 2]; A.quad('roof', [x0, y, z1], [x1, y, z1], b, a, tint); A.quad('roof', [x1, y, z0], [x0, y, z0], a, b, tint); A.tri('roof', [x1, y, z1], [x1, y, z0], b, tint); A.tri('roof', [x0, y, z0], [x0, y, z1], a, tint); };
const college = {
  id: 'aub-college-hall', name: 'College Hall', at: [33.899975, 35.482353], r: 45, replaces: [25578942],
  *build(A, ctx) { // four storeys of yellow stone under a red roof, the clock tower in the middle of the front
    const T = ctx.wide.terrain, y = hi(T, [[-2213, -513], [-2160, -506], [-2157, -531], [-2208, -538]]), W = 53, D = 25, H = 15.5, here = (f) => A.at(-2184.8, y, -522.2, -0.133, f);
      const row = (w, n, skip = 0) => { const o = []; for (let f = 0; f < 4; f++) for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * w / n; if (Math.abs(x) > skip) o.push({ kind: f === 0 || f === 3 ? 'round' : 'rect', x, y: 1 + f * 3.75, w: 1.25, h: 2.3, n: 6, bars: null, depth: 0.3, trim: f === 0 ? 0.18 : 0 }); } return o; };
      here(() => A.wall('stone', -W / 2, W / 2, -3, H, row(W, 14, 4.6), { tint: SAND, trim: TRIM, z: D / 2 })); yield; here(() => A.at(0, 0, 0, Math.PI, () => A.wall('stone', -W / 2, W / 2, -5, H, row(W, 14), { tint: SAND, trim: TRIM, z: D / 2 }))); yield; here(() => { for (const s of [-1, 1]) A.at(0, 0, 0, s * Math.PI / 2, () => A.wall('stone', -D / 2, D / 2, -5, H, row(D, 6), { tint: SAND2, trim: TRIM, z: W / 2 })); }); yield;
      const rect = (w, d) => [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]]; here(() => { A.cornice('trim', rect(W, D), H - 0.2, 0.7, 0.6, TRIM); for (const f of [4.2, 8]) A.sweep('trim', rect(W, D), [[0, f], [0.12, f], [0.12, f + 0.25], [0, f + 0.25]], TRIM); hip(A, -W / 2 - 0.5, -D / 2 - 0.5, W / 2 + 0.5, D / 2 + 0.5, H + 0.5, 5.2, '#e8b8a2'); }); yield;
      here(() => A.at(0, 0, D / 2 - 2.2, 0, () => { const w = 7.6, top = 28;
        for (let s = 0; s < 4; s++) A.at(0, 0, 0, s * Math.PI / 2, () => { A.wall('stone', -w / 2, w / 2, -3, top, [...(s ? [] : [{ kind: 'round', x: 0, y: 0, w: 2.8, h: 4.4, fill: 'dark', n: 10, trim: 0.4, depth: 0.8, sill: false, bars: null }]), ...(s === 2 ? [] : [6.2, 10, 13.6].map((q) => ({ kind: 'round', x: 0, y: q, w: 1.4, h: 2.3, n: 8, bars: null, trim: 0.2 }))), ...[-1.35, 1.35].map((x) => ({ kind: 'round', x, y: 22.8, w: 1.5, h: 3.8, n: 8, fill: 'dark', bars: null, trim: 0.22 }))], { tint: SAND, trim: TRIM, z: w / 2 });
          A.at(0, 19.8, w / 2, 0, () => { const disc = (r, z, m, t) => A.face(m, Array.from({ length: 20 }, (_, i) => [Math.cos(i * 0.314159) * r, Math.sin(i * 0.314159) * r]), [], z, t); disc(1.55, 0.1, 'trim_', TRIM); disc(1.3, 0.14, 'plain_', '#f4f1e6'); beam(A, 'plain_', [0, 0, 0.2], [-0.5, 0.55, 0.2], 0.06, '#222'); beam(A, 'plain_', [0, 0, 0.2], [0.35, 0.95, 0.2], 0.05, '#222'); }); });
        for (const f of [17.4, 22]) A.cornice('trim', rect(w, w), f, 0.4, 0.25, TRIM); A.cornice('trim', rect(w, w), top - 0.3, 0.8, 0.55, TRIM, { dentils: 0.6 }); hip(A, -w / 2 - 0.4, -w / 2 - 0.4, w / 2 + 0.4, w / 2 + 0.4, top + 0.5, 3.2, '#e8b8a2'); }));
  },
};
const assembly = {
  id: 'aub-assembly-hall', name: 'Assembly Hall', at: [33.899585, 35.483176], r: 30, replaces: [25578952],
  build(A, ctx) { // the old chapel: a cross of steep red roofs with tall pointed windows and a round east end. A quiet place, left plain
    const T = ctx.wide.terrain, y = hi(T, [[-2102, -464], [-2133, -474], [-2131, -486], [-2100, -487]]);
    const wing = (w, d, e, r, front, back) => { // gabled block, ridge along z
      const f = (o) => { A.wall('stone', -w / 2, w / 2, -4, e, o, { tint: SAND, trim: TRIM, z: d / 2 }); A.tri('stone', [-w / 2, e, d / 2], [w / 2, e, d / 2], [0, r, d / 2], SAND); }; f(front); if (back) A.at(0, 0, 0, Math.PI, () => f(back));
      for (const s of [-1, 1]) A.at(0, 0, 0, s * Math.PI / 2, () => { const n = Math.max(1, Math.floor(d / 4)); A.wall('stone', -d / 2, d / 2, -4, e, Array.from({ length: n }, (_, i) => ({ kind: 'point', x: -d / 2 + (i + 0.5) * d / n, y: 2, w: 1.3, h: 4.6, n: 8, bars: null, trim: 0.18 })), { tint: SAND2, trim: TRIM, z: w / 2 }); const q = w / 2 + 0.5, k = d / 2 + 0.4, l = e - (r - e) / w; A.quad('roof', [-k, l, q], [k, l, q], [k, r, 0], [-k, r, 0], '#e8b8a2'); });
    };
    const tall = [-2.4, 0, 2.4].map((x) => ({ kind: 'point', x, y: 2, w: 1.4, h: x ? 5 : 6.2, n: 8, bars: null, trim: 0.2 })), door = [{ kind: 'point', x: 0, y: 0, w: 2.4, h: 4, n: 8, fill: 'dark', bars: null, trim: 0.35, sill: false }, { kind: 'round', x: 0, y: 5.4, w: 1.9, h: 1.9, n: 12, bars: null, trim: 0.2 }];
    A.at(-2115.3, y, -477.2, -0.133, () => { A.at(0, 0, 0, Math.PI / 2, () => wing(12, 32, 8.5, 15, tall, door)); A.at(8.6, 0, 0, 0, () => wing(12.4, 24, 8, 13.4, door, tall));
      A.at(16, 0, 0, 0, () => { A.lathe('stone', [[5, -4], [5, 7.5]], 14, SAND2); A.lathe('roof', [[5.4, 7.4], [0, 11]], 14, '#e8b8a2', { smooth: false }); }); });
  },
};

// ---------- the south end and Ain el Mreisseh ----------
const MOV = [[-2999.9, 1065.5], [-2948.6, 1072.4], [-2939.3, 1084.4], [-2944.9, 1157.7], [-2903.3, 1163.9], [-2898.1, 1096.4], [-2886.3, 1098.4], [-2885.4, 1082], [-2894.7, 1078.5], [-2904, 1070.6], [-2921.6, 1046.1], [-2951.5, 1020.9], [-2997.7, 1042.4]];
const movenpick = {
  id: 'movenpick', name: 'Mövenpick Hotel', at: [33.885571, 35.474302], r: 90, replaces: [47584549],
  build(A, ctx) { // long sand-coloured wings that step down the slope towards the beach, below the level of the Corniche
    const T = ctx.wide.terrain, foot = lo(T, MOV) - 1, mid = ctx.y, n = 4; prism(A, 'trim', MOV, foot, mid + 0.6, '#d9c7a4'); banded(A, MOV, mid + 0.6, n, 3.3, { band: '#e9dcc0', wall: '#d5c39f', out: 1, fin: 5 }); const y = mid + 0.6 + n * 3.3;
    sides(A, MOV, y, (L) => A.box('trim', 0, 0, -0.3, L, 0.9, 0, '#e9dcc0')); prism(A, 'trim', [[-2940, 1052], [-2910, 1078], [-2918, 1090], [-2950, 1068]], y, y + 3.6, '#e2d3b3');
    const p = [[-2990, 1086], [-2962, 1090], [-2960, 1104], [-2972, 1112], [-2990, 1106]], q = hi(T, p) + 0.15; prism(A, 'concrete', p.map(([x, z]) => [x + Math.sign(x + 2976) * 5, z + Math.sign(z - 1098) * 5]), lo(T, p) - 2, q, '#dccfb4'); pool(A, q, p); beds(A, q, -2992, 1112, 6, 1, 5, 5, '#e6d9b8'); sign(ctx, 'movenpick', -2935, y + 2, 1037.6, 2.27, 12);
  },
};
const MOSQUE = [[-1551.4, -634.7], [-1527.3, -634], [-1527.6, -623.5], [-1551.7, -624.2]];
const mosque = {
  id: 'ain-mreisseh-mosque', name: 'Ain el Mreisseh Mosque', at: [33.90093, 35.489315], r: 30, replaces: [532137791, 532137794, 532137796],
  build(A, ctx) { // yellow stone, a row of blind pointed arches to the sea, one round minaret with a white lantern
    const T = ctx.wide.terrain, y = lo(T, MOSQUE), W = 24.2, porch = [[-1566, -631.8], [-1564.8, -646.9], [-1527.8, -642.8], [-1528, -635.6], [-1551, -636]], D = 10.5, H = 9.5; A.at(-1539.5, y, -629.1, -0.027, () => {
      const row = (w, n) => Array.from({ length: n }, (_, i) => ({ kind: 'point', x: -w / 2 + (i + 0.5) * w / n, y: 2.6, w: 2.5, h: 5, n: 10, fill: 'stone', fillTint: '#b99a68', depth: 0.3, trim: 0.16 })), wins = (w, n) => row(w, n).map((o) => ({ ...o, w: 1.2, h: 3.4, fill: 'glass', fillTint: '#fff', bars: null }));
      for (const s of [0, 1]) A.at(0, 0, 0, s * Math.PI, () => A.wall('stone', -W / 2, W / 2, -2, H, s ? row(W, 6) : wins(W, 6), { tint: '#d2b581', trim: '#e2cb9e', z: D / 2 })); for (const s of [-1, 1]) A.at(0, 0, 0, s * Math.PI / 2, () => A.wall('stone', -D / 2, D / 2, -2, H, wins(D, 2), { tint: '#c9ab77', trim: '#e2cb9e', z: W / 2 }));
      const r = [[-W / 2, D / 2], [W / 2, D / 2], [W / 2, -D / 2], [-W / 2, -D / 2]]; A.cornice('trim', r, H - 0.2, 0.55, 0.35, '#e2cb9e'); A.turned(() => A.face('concrete', [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]], [], H, '#cdbfa2'));
      A.at(3, H, 0.4, 0, () => { A.lathe('trim', [[3.9, 0], [3.9, 0.9], [3.7, 1], [3.3, 2.2], [2.2, 3.3], [0, 3.9]], 20, '#efece4'); });
      A.at(-3.5, 0, -D / 2 - 0.3, 0, () => { A.lathe('stone', [[1.5, -2], [1.5, 10], [1.25, 10.3], [1.15, 18.5], [1.5, 19.3], [2.05, 20.1], [2.05, 20.5], [0, 20.52]], 14, '#d2b581'); A.lathe('trim', [[2, 20.5], [2, 21.4], [1.9, 21.4], [1.9, 20.5]], 14, '#f0ede5'); A.lathe('trim', [[0.95, 20.5], [0.95, 23.2], [1.35, 23.4], [1.35, 23.7], [0.95, 23.9], [0.6, 26], [0, 28.2]], 12, '#f0ede5'); A.lathe('metal_', [[0.05, 28], [0.18, 28.4], [0.03, 28.8], [0.03, 29.4], [0, 29.5]], 6, '#d8b75a'); });
    });
  },
};
const harbour = {
  id: 'ain-mreisseh-harbour', name: 'Ain el Mreisseh harbour', at: [33.90215, 35.490688], r: 40,
  build(A, ctx) { // a small basin behind the mapped mole, with open wooden boats
    const mole = [[-1430.5, -776.6], [-1394.1, -808.3], [-1379.4, -792.8], [-1387.6, -783.9], [-1398.7, -796.7], [-1426.7, -772.3]]; prism(A, 'concrete', mole, -3, 1.5, '#bcb4a4', '#cbc4b5'); for (let i = 0; i < 16; i++) { const t = i / 15; lump(A, -1432 + 37 * t, 0, -779.5 - 32 * t, 1.6 + rnd(i) , 0.8 + rnd(i + 4), i + 60, LIMESTONE[i % 4]); }
    [[-1417, -771, 0.6], [-1412, -768, 0.8], [-1408, -774, 0.7], [-1413, -778, 0.5], [-1404, -780, 0.9], [-1418, -764, 0.7], [-1407, -785, 0.75]].forEach(([x, z, a], i) => A.at(x, 0, z, a, () => { // hull: a pointed plan drawn at the waterline and the gunwale
      const plan = (l, w) => [[-l, -w * 0.7], [-l, w * 0.7], [l * 0.3, w], [l, 0], [l * 0.3, -w]], lo_ = plan(2.3, 0.7), up = plan(2.9, 1.1), t = ['#e9e6dc', '#3a78a8', '#c0483a', '#3e8a6a'][i % 4]; for (let k = 0; k < 5; k++) { const j = (k + 1) % 5; A.quad('plain', [lo_[k][0], -0.2, lo_[k][1]], [lo_[j][0], -0.2, lo_[j][1]], [up[j][0], 0.75, up[j][1]], [up[k][0], 0.75, up[k][1]], t); } flat(A, 'plain', plan(2.75, 1), 0.5, '#8a6d4a'); for (const q of [-1.2, 0.3]) A.box('plain_', q - 0.15, 0.5, -0.9, q + 0.15, 0.68, 0.9, '#a98558'); if (i % 3 === 0) A.cbox('plain', -1.4, 0.5, 0, 1.2, 1.4, 1.2, '#efece4'); }));
  },
};

export const sites = [pigeon, cafes, petit, dalieh, arjaan, oldLight, pink, newLight, luna, sporting, bain, gate, college, assembly, movenpick, mosque, harbour];
