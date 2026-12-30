// Bab Al Bahrain with its square, the covered lane and the shops of the souq behind it, and the gold street. Looks and proportions from street photos of 2019 to 2025.
import { Arch } from '../../landmarks/arch.js';
import { flight } from '../../wide/landmarks/achrafieh-kit.js';
import { ll, world, solid, rect, painted, floor, flip, edges, lid, rand, shopSheet, shops, windows, flag, fewer } from './landmarks-a-kit.js';
import { avenue, avenueFar, pictures, REPLACED } from './landmarks-a-square.js';

const WHITE = '#fdfcf8', SHADE = '#e2ded3', WOOD = '#8a4a2c', DARK = '#5a4a3e';

// ---------- Bab Al Bahrain ----------
// Local frame: x along the building towards the east, z towards the souq (south). 58.6 x 16 m on the map. Two towers with an arch each, a small open court between them, two-storey wings.
const BAB = { x: 3.7, z: -1.65, a: Math.atan2(27.6, 51.7) }, HW = 29.3, HD = 8, T = 5.75, AW = 9.6, AH = 6.2, WING = 9.9;
const slit = (x, y, h, w = 1) => ({ kind: 'rect', x, y, w, h, fill: 'none', depth: 0.6 });
const niche = (x, y, w, h) => ({ kind: 'rect', x, y, w, h, depth: 0.09, fill: 'plain', fillTint: WHITE, bars: null });
/** Brown wooden rail before an opening. */
const rail = (A, x0, x1, y, z, h = 0.95) => { A.box('frame', x0, y + h - 0.09, z - 0.05, x1, y + h, z + 0.05, WOOD); A.box('frame', x0, y + 0.06, z - 0.03, x1, y + 0.14, z + 0.03, WOOD); const n = Math.max(2, Math.round((x1 - x0) / 0.24)); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; A.quad('frame', [x - 0.03, y + 0.1, z + 0.02], [x + 0.03, y + 0.1, z + 0.02], [x + 0.03, y + h - 0.05, z + 0.02], [x - 0.03, y + h - 0.05, z + 0.02], WOOD); } };
/** Sloping stair rail from (x0, y0) to (x1, y1). */
const slope = (A, x0, y0, x1, y1, z) => { const bar = (d, t) => { for (const s of [1, -1]) { const q = [[x0, y0 + d, z], [x1, y1 + d, z], [x1, y1 + d + t, z], [x0, y0 + d + t, z]]; A.quad('frame', ...(s > 0 === x1 > x0 ? q : q.reverse()), WOOD); } }; bar(0.15, 0.07); bar(0.9, 0.1); const n = 14; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; for (const s of [1, -1]) { const q = [[x - 0.025, y + 0.15, z], [x + 0.025, y + 0.15, z], [x + 0.025, y + 0.95, z], [x - 0.025, y + 0.95, z]]; A.quad('frame', ...(s > 0 ? q : q.reverse()), WOOD); } } };
/** A flat roof edge: moulding, low parapet, small posts. */
function crown(A, pts, y, h, out = 0.35, posts = 4.6) { A.sweep('plain', pts, [[0, y], [out * 0.5, y + 0.06], [out * 0.5, y + 0.2], [out, y + 0.3], [out, y + 0.46], [0, y + 0.5]], WHITE); A.sweep('plain', pts, [[0, y + 0.5], [0, y + h], [-0.28, y + h], [-0.28, y - 0.1]], WHITE); if (posts) for (const e of edges(flip(pts))) A.at(e.x, y, e.z, e.a, () => { const n = Math.max(1, Math.round(e.L / posts)); for (let i = 0; i <= n; i++) A.cbox('plain', -e.L / 2 + i * e.L / n, 0.5, -0.14, 0.5, h - 0.36, 0.42, WHITE); }); }

function clock(A, x, y, z, r) {
  const ring = (R, zz, t, mat = 'frame') => { for (let i = 0; i < 28; i++) { const a = i / 28 * 6.2832, b = (i + 1) / 28 * 6.2832; A.tri(mat, [x, y, zz], [x + Math.cos(a) * R, y + Math.sin(a) * R, zz], [x + Math.cos(b) * R, y + Math.sin(b) * R, zz], t); } };
  ring(r, z + 0.05, '#4c5a55'); ring(r * 0.93, z + 0.06, '#e3efe6'); const hand = (a, l, w, z1) => { const s = Math.sin(a), c = Math.cos(a), P = (u, v) => [x + s * u + c * v, y + c * u - s * v, z1]; A.quad('frame', P(-l * 0.18, -w), P(-l * 0.18, w), P(l, w * 0.5), P(l, -w * 0.5), '#20262b'); };
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, s = Math.sin(a), c = Math.cos(a), P = (u, v) => [x + s * u + c * v, y + c * u - s * v, z + 0.07]; A.quad('frame', P(r * 0.74, -0.03), P(r * 0.74, 0.03), P(r * 0.88, 0.03), P(r * 0.88, -0.03), '#2a3230'); }
  hand(5.33, r * 0.5, 0.045, z + 0.08); hand(0.9, r * 0.74, 0.035, z + 0.09); // ten to eleven or so
}

function* bab(A, ctx) {
  const f = BAB, y = floor(ctx, [world(f, 0, 0), world(f, -20, 0), world(f, 20, 0)]) + 0.02, opt = { tint: WHITE, trim: WHITE };
  A.m.makeRotationY(f.a).setPosition(f.x, y, f.z);
  const arch = (d) => ({ kind: 'arch', x: 0, y: -0.6, w: AW, h: AH + 0.6, n: 26, fill: 'none', depth: d });
  // south tower, with the clock
  A.at(0, 0, HD + 0.3, 0, () => {
    A.wall('plain', -T, T, -0.6, 15, [arch(3.8), ...[-3.85, -2.35, 2.35, 3.85].flatMap((x) => [slit(x, 8.65, 2.4), niche(x, 11.3, 1, 0.75)])], opt);
    A.box('plain', -T + 0.75, 8.42, 0, T - 0.75, 8.56, 0.1, SHADE); for (const s of [-1, 1]) A.box('plain', s < 0 ? -T : T - 0.62, -0.6, 0, s < 0 ? -T + 0.62 : T, 12.7, 0.14, WHITE); clock(A, 0, 10.25, 0, 0.78);
  }); yield;
  A.at(0, 0, -HD - 0.3, Math.PI, () => { // north tower: a loggia of six openings over the arch
    const xs = [0, 1, 2, 3, 4, 5].map((i) => -3.9 + i * 1.56); A.wall('plain', -T, T, -0.6, 15, [arch(4.1), ...xs.flatMap((x) => [slit(x, 8.65, 2.5, 1.08), niche(x, 11.4, 1.08, 0.7)])], opt); A.box('plain', -T + 0.75, 8.42, 0, T - 0.75, 8.56, 0.1, SHADE); for (const s of [-1, 1]) A.box('plain', s < 0 ? -T : T - 0.62, -0.6, 0, s < 0 ? -T + 0.62 : T, 12.7, 0.14, WHITE);
  }); yield;
  for (const [z0, z1] of [[4.5, HD + 0.3], [-HD - 0.3, -4.2]]) { // the bodies of the two towers: sides, floor and ceiling of the loggia, roof
    const back = z0 > 0 ? z0 : z1; A.at(0, 0, back, z0 > 0 ? Math.PI : 0, () => A.wall('plain', -T, T, -0.6, 15, [arch(0.02), ...[0, 1, 2, 3, 4, 5].map((i) => slit(-3.9 + i * 1.56, 8.65, 2.5, 1.08))], opt));
    A.box('plain', -T, 8.35, z0 + 0.2, T, 8.6, z1 - 0.2, '#c9c3b6'); A.box('plain', -T, 11.6, z0 + 0.2, T, 11.75, z1 - 0.2, '#6b4636'); for (const s of [-1, 1]) A.at(s * T, 0, (z0 + z1) / 2, s * Math.PI / 2, () => A.wall('plain', -(z1 - z0) / 2, (z1 - z0) / 2, -0.6, 15, [], opt));
    const p = rect(-T, z0, T, z1); A.sweep('plain', p, [[0, 12.7], [0.3, 12.82], [0.3, 12.98], [0.5, 13.1], [0.5, 13.35], [0, 13.42]], WHITE); A.sweep('plain', p, [[0, 14.5], [0.28, 14.62], [0.28, 15.02], [-0.4, 15.02], [-0.4, 14.4]], WHITE); lid(A, 'plain', p, 14.45, '#cfc9bb'); if (z0 > 0) for (const x of [0, 4]) flag(A, x, 14.4, (z0 + z1) / 2, 6.2); yield;
  }
  // the two wings, mirrored
  for (const s of [-1, 1]) {
    const X = (a, b) => (s > 0 ? [a, b] : [-b, -a]), front = (d) => HD - d; // bays of the south front, metres from the middle
    const bays = [[T + 0.1, 10.2, 'arch'], [10.9, 16.2, 'stair'], [16.9, 19.6, 'low'], [20.3, 24.9, 'stair'], [25.2, HW - 0.2, 'end']], ops = [];
    for (const [a, b, k] of bays) { const m = s * (a + b) / 2, w = b - a; if (k === 'arch') ops.push({ kind: 'arch', x: m, y: -0.3, w: 2.15, h: 4.5, n: 12, fill: 'dark', depth: 1.4, bars: null, fillTint: '#fff' }, { kind: 'arch', x: m, y: 5.55, w: 1.5, h: 3.05, n: 10, fill: 'glass', depth: 0.3, bars: [2, 3], frameTint: WOOD, lite: true }); else if (k === 'end') ops.push({ kind: 'arch', x: m, y: 5.6, w: 1.5, h: 2.6, n: 10, depth: 0.25, bars: [2, 2], frameTint: WOOD, lite: true }, { kind: 'rect', x: m - 0.55, y: 1, w: 0.6, h: 2.1, depth: 0.2, bars: [1, 2], frameTint: DARK, lite: true }, { kind: 'rect', x: m + 0.55, y: 1, w: 0.6, h: 2.1, depth: 0.2, bars: [1, 2], frameTint: DARK, lite: true }); else if (k === 'stair') ops.push({ kind: 'rect', x: m, y: -0.3, w, h: 8.15, fill: 'none', depth: 0.65 }, niche(m, 8.25, w, 1)); else ops.push({ kind: 'rect', x: m, y: 5.3, w, h: 2.55, fill: 'none', depth: 0.65 }, { kind: 'rect', x: m, y: 0, w, h: 4.3, fill: 'none', depth: 0.65 }, niche(m, 8.25, w, 1)); }
    A.at(0, 0, HD, 0, () => A.wall('plain', ...X(T, HW), -0.6, WING, ops, opt)); { const m = s * (T + 10.3) / 2; for (const d of [-1, 1]) { A.box('frame', m + (d < 0 ? -0.74 : 0.03), 5.57, HD - 0.24, m + (d < 0 ? -0.03 : 0.74), 7.2, HD - 0.16, WOOD); for (let i = 0; i < 8; i++) A.box('frame_', m + d * 0.385 - 0.27, 5.72 + i * 0.18, HD - 0.16, m + d * 0.385 + 0.27, 5.8 + i * 0.18, HD - 0.12, '#a05c3a', false); } }
    yield; const [g0, g1] = X(10.4, 25.1); A.at(0, 0, HD - 3.7, 0, () => { A.wall('plain', g0, g1, -0.6, WING, [...[12.6, 23.5].map((x) => ({ kind: 'arch', x: s * x, y: 5.2, w: 1.1, h: 2.3, n: 8, fill: 'dark', depth: 0.2, bars: null })), { kind: 'rect', x: s * 18.2, y: 0, w: 1.4, h: 2.4, fill: 'frame', fillTint: WOOD, depth: 0.15, bars: null }], { ...opt, tint: '#978d7f' }); }); // the back wall of the open stair halls
    for (const [p, q] of [[10.15, 10.45], [25.05, 25.25]]) { const [a, b] = X(p, q); A.box('plain', a, -0.6, HD - 3.7, b, WING - 0.4, HD - 0.6, '#e6e1d6', false); } A.box('plain', g0, 8.6, HD - 3.7, g1, 8.75, HD - 0.5, '#7a5140'); // the wooden ceiling
    { const [a, b] = X(16.5, 20); A.box('plain', a, 4.95, HD - 3.7, b, 5.2, HD - 0.55, SHADE); } for (const [a0, b0] of [[10.9, 16.2], [20.3, 24.9]]) { // two flights each, brown rails
      const inner = a0 < 18 ? b0 : a0, outer = a0 < 18 ? a0 : b0, d = Math.sign(outer - inner), [l0, l1] = X(Math.min(inner, inner + d), Math.max(inner, inner + d)), [u0, u1] = X(Math.min(outer, outer - d), Math.max(outer, outer - d)); A.box('plain', u0, 2.45, HD - 3.7, u1, 2.6, HD - 0.7, SHADE); A.box('plain', l0, 5.05, HD - 3.7, l1, 5.2, HD - 2.1, SHADE);
      flight(A, 'plain', s * (inner + d * 0.9), 0, s * (outer - d), 2.6, HD - 2.05, HD - 0.75, '#e9e4d8', 0); flight(A, 'plain', s * (outer - d), 2.6, s * (inner + d), 5.2, HD - 3.65, HD - 2.15, '#e9e4d8', 2.3); slope(A, s * (inner + d * 0.9), 0, s * (outer - d), 2.6, HD - 0.75); slope(A, s * (outer - d), 2.6, s * (inner + d), 5.2, HD - 2.12); yield;
    }
    A.at(0, 0, 0, 0, () => { const [a, b] = X(16.9, 19.6); A.box('plain', a, 5.3, HD - 0.5, b, 6.2, HD - 0.35, WHITE); for (let i = 0; i < 3; i++) A.box('plain', a + 0.2 + i * 0.85, 5.45, HD - 0.35, a + 0.85 + i * 0.85, 6.05, HD - 0.32, SHADE, false); });
    A.at(0, 0, -HD, Math.PI, () => { // north front: pairs of windows in two rows, next to the tower a shoulder with a small gate
      const o = [{ kind: 'arch', x: -s * 8.3, y: -0.3, w: 2, h: 4.2, n: 12, fill: 'dark', depth: 1, bars: null }, slit(-s * 7.65, 5.9, 2.1, 0.62), slit(-s * 8.95, 5.9, 2.1, 0.62)].map((q) => (q.kind === 'rect' ? { ...q, fill: 'glass', depth: 0.25, bars: null } : q));
      for (let i = 0; i < 5; i++) for (const d of [-0.66, 0.66]) { const x = -s * (12.8 + i * 3.6 + d); o.push({ kind: 'rect', x, y: 5.7, w: 0.86, h: 1.95, depth: 0.2, bars: [2, 2], frameTint: WOOD, lite: true }, { kind: 'rect', x, y: 1, w: 0.86, h: 2.1, depth: 0.2, bars: [2, 2], frameTint: WOOD, lite: true }); }
      const [a, b] = X(T, HW); A.wall('plain', -b, -a, -0.6, WING, o, opt); A.box('plain', -b, 4.75, 0, -a, 4.9, 0.08, SHADE, false);
    }); yield;
    // the end wall, the shoulder, the roof
    A.at(s * HW, 0, 0, s * Math.PI / 2, () => A.wall('plain', -HD, HD, -0.6, WING, [-4.6, 0, 4.6].map((x) => ({ kind: 'rect', x, y: 5.7, w: 0.95, h: 1.95, depth: 0.2, bars: [2, 2], frameTint: WOOD, lite: true })), opt));
    const [sa, sb] = X(T, 10.9); A.box('plain', sa, WING, -HD - 0.12, sb, WING + 1.35, -HD + 2.6, WHITE, false); A.box('plain', sa, WING + 1.35, -HD - 0.4, sb, WING + 1.6, -HD + 2.7, WHITE); const [a, b] = X(T + 0.02, HW), p = rect(a, -HD, b, HD); lid(A, 'plain', rect(...X(T + 2.4, HW).slice(0, 1), -HD, X(T + 2.4, HW)[1], HD), WING + 0.02, '#b3ab9a'); crown(A, p, WING - 0.05, 0.95);
    { const [c, d] = X(T, T + 2.4); for (const [z0, z1] of [[-HD, -4.2], [4.5, HD]]) lid(A, 'plain', rect(c, z0, d, z1), WING + 0.02, '#b3ab9a'); lid(A, 'plain', rect(c, -4.2, d, 4.5), WING + 0.02, '#b3ab9a'); }
    // the side of the court: pillars below, a gallery with wooden rails above
    A.at(s * T, 0, 0.15, -s * Math.PI / 2, () => { const xs = [-3.3, -1.65, 0, 1.65, 3.3]; A.wall('plain', -4.35, 4.35, -0.6, WING, [...xs.map((x) => ({ kind: 'rect', x, y: -0.5, w: 1.15, h: 4.4, fill: 'none', depth: 0.5 })), ...xs.map((x) => ({ kind: 'rect', x, y: 5.5, w: 1.2, h: 2.1, fill: 'none', depth: 0.4 })), ...xs.map((x) => niche(x, 7.85, 1.2, 0.65))], opt); for (const x of xs) rail(A, x - 0.6, x + 0.6, 5.45, -0.12); A.at(0, 0, -2.4, 0, () => A.wall('plain', -4.35, 4.35, -0.6, WING, [], { ...opt, tint: '#b8b2a5' })); A.box('plain', -4.35, 5.2, -2.4, 4.35, 5.4, -0.4, SHADE); });
    yield; solid(ctx, f, [[s * (AW / 2 + 0.05), -HD - 0.3], [s * HW, -HD - 0.3], [s * HW, HD + 0.2], [s * (AW / 2 + 0.05), HD + 0.2]], 10);
  }
  A.m.identity();
}

/** The round basin on the square north of the gate: a shell-edged bowl on a foot, a pool, planters round it. */
function* fountain(A, ctx) {
  const [x, z] = [-12.6, -31.5], y = ctx.wide.y(x, z), S = '#bdac94', S2 = '#a0907a';
  A.m.makeTranslation(x, y, z); A.lathe('plain', [[0, 0.02], [9.3, 0.02]].reverse(), 24, '#6f7d49'); // lawn
  A.lathe('plain', [[6.7, 0], [6.7, 0.75], [6.2, 0.75], [6.2, 0.3]], 24, '#d3c8b5', { smooth: false }); A.lathe('glass', [[6.2, 0.48], [0, 0.48]], 24, '#7fa3a0');
  A.lathe('plain', [[2.3, 0.2], [2.3, 0.75], [1.9, 0.85], [1.9, 1.25], [1.5, 1.4], [1.9, 1.75], [2.9, 1.95]], 20, S2); for (let i = 0; i < 22; i++) A.at(0, 0, 0, i / 22 * 6.2832, () => A.box('plain', -0.4, 1.9, 2.55, 0.4, 2.35, 3.15, i % 2 ? S : '#c9b9a2')); A.lathe('glass', [[2.6, 2.2], [0, 2.2]], 20, '#8fb0aa'); yield;
  for (let i = 0; i < 5; i++) A.at(Math.cos(i * 1.257) * 1.3, 2.2, Math.sin(i * 1.257) * 1.3, 0, () => A.lathe('egg', [[0.05, 0], [0.09, 0.5], [0.02, 1.1]], 5, '#eef4f4'));
  for (const s of [-1, 1]) A.at(s * 7.7 * Math.cos(BAB.a), 0, -s * 7.7 * Math.sin(BAB.a), 0, () => { A.lathe('plain', [[0.7, 0], [0.7, 0.7], [0.5, 0.85], [1.35, 1.2], [1.35, 1.45], [1.15, 1.45], [1.1, 1.3]], 16, S); A.lathe('glass', [[1.12, 1.36], [0, 1.36]], 16, '#8fb0aa'); }); // two small basins beside the big one
  for (let i = 0; i < 44; i++) { if (Math.abs(Math.sin(i / 44 * 6.2832 + BAB.a)) < 0.22) continue; const a = i / 44 * 6.2832 + 0.1 * rand(i + 9), r = 7.6 + 1.1 * rand(i), s = 0.38 + 0.3 * rand(i + 40); A.at(Math.cos(a) * r, 0, Math.sin(a) * r, a, () => A.lathe('plain', [[s * 0.8, 0], [s, s * 0.6], [s * 0.6, s * 1.1], [0, s * 1.25]], 6, ['#4c5f2e', '#5d6f36', '#43552c'][i % 3])); } A.lathe('plain', [[9.5, -0.2], [9.5, 0.28], [9.2, 0.28], [9.2, 0]], 32, '#e6e2d8', { smooth: false }); A.m.identity();
  const n = 14; for (let i = 0; i < n; i++) { const p = i / n * 6.2832, q = (i + 1) / n * 6.2832; ctx.wall([x + Math.cos(p) * 9.4, z + Math.sin(p) * 9.4], [x + Math.cos(q) * 9.4, z + Math.sin(q) * 9.4], 0.8); }
}
const bigBox = (A, f, y, x0, z0, x1, z1, h) => A.at(f.x, y, f.z, f.a, () => { A.box('plain', x0, -1, z0, x1, h, z1, WHITE, false); });
const babFar = (A, ctx) => { const y = ctx.y; bigBox(A, BAB, y, -HW, -HD, -T, HD, WING + 0.9); bigBox(A, BAB, y, T, -HD, HW, HD, WING + 0.9); for (const [a, b] of [[-HD - 0.3, -4.2], [4.5, HD + 0.3]]) A.at(BAB.x, y, BAB.z, BAB.a, () => { A.box('plain', -T, 6.4, a, T, 15, b, WHITE); for (const s of [-1, 1]) A.box('plain', s < 0 ? -T : T - 1, -1, a, s < 0 ? -T + 1 : T, 6.4, b, WHITE, false); }); };

// ---------- the souq ----------
// Three blocks between the lanes. The market is one empty area on the map, so the houses are built along its lanes: shops below, one plain floor above, tin roofs, as the photo from the roof next door shows.
const line = (p, q) => ({ p, d: [(q[0] - p[0]) / Math.hypot(q[0] - p[0], q[1] - p[1]), (q[1] - p[1]) / Math.hypot(q[0] - p[0], q[1] - p[1])] });
const side = (l, o) => ({ p: [l.p[0] - l.d[1] * o, l.p[1] + l.d[0] * o], d: l.d }); // o metres to the right, seen along the line (that is west for the lanes)
const cross = (a, b) => { const k = a.d[0] * b.d[1] - a.d[1] * b.d[0], t = ((b.p[0] - a.p[0]) * b.d[1] - (b.p[1] - a.p[1]) * b.d[0]) / k; return [a.p[0] + a.d[0] * t, a.p[1] + a.d[1] * t]; };
const LANE0 = line([-35.1, 44.2], [25.6, 165.6]), LANE1 = line([-13.3, 31.7], [45, 150]), LANE2 = line([14.2, 15.8], [79.2, 133.3]), LANE3 = line([40.8, 0], [107.5, 112]), STREET = line([-30, 40.8], [43.3, 4.2]), SOUTH = line([25.6, 164], [79, 135]);
const top = side(STREET, 7), low = side(SOUTH, -4.6), mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const PLASTER = ['#e8e1d0', '#ded3bb', '#efeadd', '#d5c8ae', '#e3d9c6', '#cfc3ab', '#ece4d2'];
/** Four corners: north-west, north-east, south-east, south-west. */
const block = (w, e, n = top, s = low) => [cross(w, n), cross(e, n), cross(e, s), cross(w, s)];
const BLOCKS = [block(side(LANE0, -5.6), side(LANE1, 3)), block(side(LANE1, -1.3), side(LANE2, 2.9)), block(side(LANE2, -2.9), side(LANE3, 4))];

function* houses(A, S, ctx, [nw, ne, se, sw], o) {
  const L = Math.min(Math.hypot(sw[0] - nw[0], sw[1] - nw[1]), Math.hypot(se[0] - ne[0], se[1] - ne[1])), n = Math.round(L / 9.5), t0 = o.from || 0;
  for (let i = 0; i < n; i++) {
    const cut = (k) => t0 + (1 - t0) * (k <= 0 ? 0 : k >= n ? 1 : (k + 0.55 * (rand(o.seed * 5 + k) - 0.5)) / n), a = cut(i), b = cut(i + 1), r = (k) => rand(o.seed * 31 + i * 7.7 + k), pts = [mix(nw, sw, a), mix(ne, se, a), mix(ne, se, b), mix(nw, sw, b)], y = floor(ctx, pts) + 0.03, h = 6.9 + r(1) * 2.2, tint = PLASTER[Math.floor(r(2) * 7)], es = edges(flip(pts));
    for (const e of es) {
      const along = Math.abs(e.nx) > 0.75; // the long sides lie on the lanes
      A.at(e.x, y, e.z, e.a, () => {
        const H = e.L / 2; A.quad('plain', [-H, -1, 0], [H, -1, 0], [H, h, 0], [-H, h, 0], tint); A.box('plain', -H, h, -0.25, H, h + 0.7, 0, tint, false); if (r(3) < 0.5) A.box('plain', -H, h + 0.55, -0.32, H, h + 0.72, 0.12, '#f1ecdf', false);
        const outer = (i === 0 && e.nz < -0.7) || (i === n - 1 && e.nz > 0.7); if (!along && !outer) return;
        shops(A, S, -H, H, { seed: o.seed * 9 + i + (e.nx > 0 ? 50 : 0), kinds: o.kinds, awn: o.awn ?? 0.5, shut: 0.1, tint }); const k = Math.max(1, Math.round(e.L / 2.9)), xs = Array.from({ length: k }, (_, j) => -H + (j + 0.5) * e.L / k); windows(A, xs, 4.5, 0.95, 1.35, { seed: o.seed + i, ac: 0.35, shutter: r(5) < 0.5 ? ['#7a5a3c', '#5d7a6e', '#6b4a34'][i % 3] : null, frame: r(5) < 0.5 ? '#efe8d8' : '#6d4a30' });
      });
      ctx.wall(e.p, e.q, h); if (e.L > 7) yield;
    }
    lid(A, 'plain', pts, y + h, ['#a79c86', '#8f8a80', '#b5aa93', '#9b8f7c'][Math.floor(r(6) * 4)]); if (r(7) < 0.55) { const c = mix(pts[0], pts[2], 0.35 + 0.3 * r(8)); A.at(c[0], y + h, c[1], es[0].a, () => { if (r(9) < 0.5) A.lathe('plain', [[0.62, 0], [0.62, 1.3], [0.2, 1.5], [0, 1.5]], 9, '#d8d4c8'); else A.cbox('plain', 0, 0, 0, 2.6, 2.1, 2.2, tint); }); } yield;
  }
}

/** The white market building on the street opposite the gate: open upper floor with brown rails, small posts on the roof edge, a low gable in the middle. */
function* loggia(A, S, ctx, [nw, ne, se, sw], depth) {
  const L = Math.hypot(sw[0] - nw[0], sw[1] - nw[1]), pts = [nw, ne, mix(ne, se, depth / L), mix(nw, sw, depth / L)], y = floor(ctx, pts) + 0.03, H = 8.7, es = edges(flip(pts)), opt = { tint: WHITE, trim: WHITE };
  for (const e of es) {
    const front = e.nz < -0.7, back = e.nz > 0.7; A.at(e.x, y, e.z, e.a, () => {
      const h = e.L / 2, n = front ? 9 : 4, w = e.L / n, xs = Array.from({ length: n }, (_, i) => -h + (i + 0.5) * w); if (back) { A.quad('plain', [-h, -1, 0], [h, -1, 0], [h, H, 0], [-h, H, 0], WHITE); return; }
      A.wall('plain', -h, h, -1, H, [...xs.flatMap((x) => [{ kind: 'rect', x, y: 5, w: w - 0.75, h: 2.35, fill: 'none', depth: 0.45 }, niche(x, 7.6, w - 0.75, 0.6)]), ...(front ? [xs[1], xs[4], xs[7]].map((x) => ({ kind: 'rect', x, y: 0, w: w * 1.45, h: 3.6, fill: 'none', depth: 0.6 })) : [{ kind: 'rect', x: 0, y: 0, w: 4, h: 3.6, fill: 'none', depth: 0.6 }]), ...(front ? [xs[0], xs[3], xs[5], xs[8]] : [-h + 1.3, h - 1.3]).map((x) => ({ kind: 'rect', x: x + (front && x === xs[3] ? -0.5 : front && x === xs[5] ? 0.5 : 0), y: 0.9, w: 0.95, h: 2, depth: 0.2, bars: [2, 3], frameTint: '#6b3a26', lite: true }))], opt);
      for (const x of xs) rail(A, x - w / 2 + 0.38, x + w / 2 - 0.38, 5, -0.2); A.box('plain', -h, 4.3, 0, h, 4.5, 0.14, SHADE, false); // open rooms behind
      A.at(0, 0, -3, 0, () => A.quad('plain', [-h + 1, 0, 0], [h - 1, 0, 0], [h - 1, H, 0], [-h + 1, H, 0], '#cfc7b6')); if (front) for (const [k, x] of [xs[1], xs[4], xs[7]].entries()) A.at(x, 0, -2.9, 0, () => shops(A, S, -w * 0.7, w * 0.7, { seed: 77 + k, awn: 0, shut: 0, w: 3, out: false, kinds: [5, 13, 0] }));
      A.box('plain', -h + 0.3, 4.6, -3, h - 0.3, 4.95, -0.4, SHADE); A.box('plain', -h + 0.3, 7.6, -3, h - 0.3, 7.75, -0.4, '#6e4838');
      if (front) A.slab('plain', [[-w * 1.1, H + 0.4], [w * 1.1, H + 0.4], [0, H + 2.3]], -0.3, 0.02, WHITE);
    });
    ctx.wall(e.p, e.q, H); yield;
  }
  A.at(0, y, 0, 0, () => { crown(A, pts, H - 0.1, 1.15, 0.35, 2.8); lid(A, 'plain', pts, H, '#b3ab9a'); }); A.at(...[mix(nw, ne, 0.5)[0], y + H, mix(nw, ne, 0.5)[1]], 0, () => flag(A, 0.6, 0, 2, 5)); yield; return depth / L;
}
/** The white one-storey front east of the lane: pointed doorways, brown gates. */
function* gates(A, ctx, [nw, ne, se, sw], depth) {
  const L = Math.hypot(sw[0] - nw[0], sw[1] - nw[1]), pts = [nw, ne, mix(ne, se, depth / L), mix(nw, sw, depth / L)], y = floor(ctx, pts) + 0.03, H = 5.6;
  for (const e of edges(flip(pts))) { const front = e.nz < -0.7, h = e.L / 2; A.at(e.x, y, e.z, e.a, () => { const n = Math.max(2, Math.round(e.L / 4)), w = e.L / n, xs = Array.from({ length: n }, (_, i) => -h + (i + 0.5) * w); A.wall('plain', -h, h, -1, H, e.nz > 0.7 ? [] : xs.flatMap((x, i) => (i % 2 === (front ? 0 : 1) ? [{ kind: 'point', x, y: 0, w: 2, h: 3.4, n: 10, fill: 'frame', fillTint: WOOD, depth: 0.45 }] : [niche(x, 1, 2.2, 2.6)])), { tint: WHITE, trim: WHITE }); }); ctx.wall(e.p, e.q, H); yield; }
  A.at(0, y, 0, 0, () => { crown(A, pts, H - 0.1, 0.9, 0.3, 3); lid(A, 'plain', pts, H, '#b3ab9a'); }); return depth / L;
}

/** Slats of wood over the main lane, on posts, with white cloth between them: light and air come through. */
function* lattice(A, ctx, l, len, half) {
  const a = -Math.atan2(l.d[1], l.d[0]), y0 = ctx.wide.y(...l.p), WD = '#9a6b42', step = 4.2, n = Math.floor(len / step), H = 6.1, R = 1.5; // frame: x along the lane, z to its right (west)
  A.m.makeRotationY(a).setPosition(l.p[0], y0, l.p[1]);
  const at = (t) => [(1 - 2 * t) * half, H + R * Math.sin(Math.PI * t)]; // the vault from wall to wall
  for (let i = 0; i <= n; i++) {
    const x = i * step; for (const s of [-1, 1]) { A.box('frame', x - 0.09, -0.3, s * half - 0.09, x + 0.09, H + 0.1, s * half + 0.09, '#6f4a2c', false); }
    const m = 8; for (let k = 0; k < m; k++) { const [z0, h0] = at(k / m), [z1, h1] = at((k + 1) / m); for (const [u, v] of [[-0.09, 0], [0.09, 0]]) { const q = [[x + u, h0 - 0.2, z0], [x + u, h1 - 0.2, z1], [x + u, h1, z1], [x + u, h0, z0]]; A.quad('frame', ...(u > 0 ? q : q.reverse()), WD); } A.quad('frame', [x - 0.09, h0 - 0.2, z0], [x - 0.09, h1 - 0.2, z1], [x + 0.09, h1 - 0.2, z1], [x + 0.09, h0 - 0.2, z0], WD); }
    if (i === n) break; for (let k = 0; k < 15; k++) { const t = (k + 0.5) / 15, [z, h] = at(t), dz = 0.075; for (const s of [1, -1]) { const q = [[x, h, z - dz], [x + step, h, z - dz], [x + step, h, z + dz], [x, h, z + dz]]; A.quad('frame', ...(s > 0 ? q.reverse() : q), k % 2 ? WD : '#a9784c'); } }
    if (i % 2) for (let k = 2; k < 6; k++) { const [z0, h0] = at(k / 8), [z1, h1] = at((k + 1) / 8); A.quad('canvas', [x + 0.3, h0 + 0.06, z0], [x + step - 0.3, h0 + 0.06, z0], [x + step - 0.3, h1 + 0.06, z1], [x + 0.3, h1 + 0.06, z1], '#efe9da'); } if (i % 6 === 5) yield;
    if (i % 2 === 0) A.at(x + step / 2, 0, 0, 0, () => { A.box('iron_', -0.015, H - 0.1, -0.015, 0.015, H + R, 0.015, '#fff'); A.lathe('frame', [[0.05, H - 0.75], [0.2, H - 0.6], [0.22, H - 0.3], [0.05, H - 0.1]], 6, '#e6b560', { smooth: false }); });
  }
  A.m.identity();
}
/** Paving laid along a line, w metres to both sides. */
function* pave(A, ctx, l, from, to, w0, w1, tint) { const n = Math.ceil((to - from) / 3), P = (s, o) => { const x = l.p[0] + l.d[0] * s - l.d[1] * o, z = l.p[1] + l.d[1] * s + l.d[0] * o; return [x, ctx.wide.y(x, z) + 0.035, z]; }; for (let i = 0; i < n; i++) { const a = from + (to - from) * i / n, b = from + (to - from) * (i + 1) / n; A.quad('concrete_', P(a, w1), P(b, w1), P(b, w0), P(a, w0), tint[i % 2]); if (i % 10 === 9) yield; } }

function* souq(A, ctx) {
  const S = new Arch(), N = new Arch(), [a, b, c] = BLOCKS, from1 = yield* loggia(A, S, ctx, b, 9.5), from2 = yield* gates(A, ctx, c, 8);
  yield* houses(A, S, ctx, b, { seed: 3, from: from1, kinds: [2, 3, 4, 5, 6, 10, 13, 15, 2, 10], awn: 0.45 }); yield* houses(A, S, ctx, c, { seed: 5, from: from2, kinds: [0, 1, 1, 9, 3, 5, 14, 4], awn: 0.3 }); yield* houses(A, S, ctx, a, { seed: 8, kinds: [4, 11, 12, 7, 4, 8, 10], awn: 0.75 });
  yield* lattice(A, ctx, { p: cross(LANE2, top), d: LANE2.d }, 72, 2.7);
  // the name over the way in
  const g = cross(LANE2, top); A.at(g[0], ctx.wide.y(...g), g[1], Math.PI - Math.atan2(top.d[1], top.d[0]), () => { A.box('frame', -2.7, 5.1, 0.1, 2.7, 6.1, 0.3, '#f3f0e8'); N.m = A.m; N.quad('name_', [-2.6, 5.15, 0.31], [2.6, 5.15, 0.31], [2.6, 6.05, 0.31], [-2.6, 6.05, 0.31], '#fff', null, [[0, 0], [1, 0], [1, 1], [0, 1]]); });
  yield* pave(A, ctx, LANE2, 5, 128, -3, 3, ['#8d887f', '#96918a']); yield* pave(A, ctx, LANE1, 5, 128, -1.5, 3.1, ['#a39b8c', '#9b9385']);
  // cloth stretched over the western lane, sagging a little
  const l1 = Math.atan2(LANE1.d[1], LANE1.d[0]); for (let i = 0; i < 11; i++) { const s = 14 + i * 9.8, p = [LANE1.p[0] + LANE1.d[0] * s, LANE1.p[1] + LANE1.d[1] * s]; A.at(p[0], ctx.wide.y(...p) + 5.4 + 0.4 * rand(i), p[1], -l1, () => { const t = ['#e9ddc2', '#c98b4a', '#e4e0d4', '#b45a3c', '#d9c79a'][i % 5]; for (let k = 0; k < 5; k++) { const q = (j) => [3 - 4.3 * j / 5, -0.5 * Math.sin(Math.PI * j / 5)]; const [z0, h0] = q(k), [z1, h1] = q(k + 1); A.quad('canvas', [-2.6, h0, z0], [2.6, h0, z0], [2.6, h1, z1], [-2.6, h1, z1], t); } }); }
  yield* gold(A, S, ctx); fewer(A); fewer(S); yield; S.build(ctx.scene, { sheet: shopSheet() }); N.build(ctx.scene, { name: nameBoard() });
}
const nameBoard = () => painted('souqName', [256, 48], null, (g, w, h) => { g.fillStyle = '#f3f0e8'; g.fillRect(0, 0, w, h); g.fillStyle = '#5d3a22'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.font = 'bold 25px "Geeza Pro", "Noto Sans Arabic", Tahoma, sans-serif'; g.fillText('سوق باب البحرين', w / 2, 15); g.direction = 'ltr'; g.font = 'bold 14px Georgia, serif'; g.fillText('SOUQ BAB AL BAHRAIN', w / 2, 38); });

// ---------- the gold street ----------
// Low houses with jewellers below and upper floors painted in strong colours, tall fins and round-headed recesses between them, as they stand along this street in photos of 2022.
const PAINT = ['#d9a09a', '#86b3b0', '#bfb0cc', '#dfbda2', '#c3cba0', '#9a90b8', '#9dbccd', '#dcb4bd', '#e0d3ac'];
/** The other long side of a house in the row: shops there as well, plainer floors above, no two alike. */
function back(A, S, H, h, seed, colour) {
  const r = (m) => rand(seed * 5.3 + m), tint = r(1) < 0.45 ? colour : PLASTER[Math.floor(r(2) * 7)], n = Math.max(2, Math.round(H * 2 / 2.5)), xs = Array.from({ length: n }, (_, i) => -H + (i + 0.5) * H * 2 / n), rows = h > 9.3 ? [4.4, 7] : [4.9];
  A.quad('plain', [-H, 3.4, 0.05], [H, 3.4, 0.05], [H, h, 0.05], [-H, h, 0.05], tint); A.box('plain', -H, h - 0.35, 0, H, h + 0.45, 0.28, '#e6dfcf'); A.box('plain', -H, 3.5, 0, H, 3.75, 0.62, '#cfc5b2'); for (const s of [-1, 1]) A.box('plain', s < 0 ? -H : H - 0.3, 3.7, 0, s < 0 ? -H + 0.3 : H, h - 0.35, 0.22, '#e6dfcf', false);
  for (const y of rows) A.at(0, 0, 0.05, 0, () => windows(A, xs, y, 1, 1.35, { seed: seed + y, ac: 0.5, frame: r(3) < 0.5 ? '#e9e2d2' : '#6d4a30', shutter: r(4) < 0.35 ? '#7a5a3c' : null }));
  shops(A, S, -H, H, { seed: seed + 31, kinds: [0, 1, 3, 9, 14, 8, 4, 7, 11], awn: 0.45, shut: 0.16, w: 3.6, tint: '#cfc5b2' });
}
function* row(A, S, ctx, pts, seed, depth) {
  let k = 0; for (let j = 0; j + 1 < pts.length; j++) {
    const [p, q] = [pts[j], pts[j + 1]], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / 7.2)), a = -Math.atan2(q[1] - p[1], q[0] - p[0]), w = L / n;
    for (let i = 0; i < n; i++, k++) {
      const r = (m) => rand(seed * 13 + k * 3.9 + m), c = mix(p, q, (i + 0.5) / n), f = { x: c[0], z: c[1], a }, y = ctx.wide.y(...world(f, 0, 1)) + 0.03, h = 8.2 + r(1) * 2.4, H = w / 2, one = PAINT[Math.floor(r(2) * 9)], two = PAINT[(Math.floor(r(2) * 9) + 1 + Math.floor(r(3) * 7)) % 9];
      A.at(f.x, y, f.z, a, () => {
        A.box('plain', -H, -1, -depth, H, 4, 0, '#d9cfbc', false); const m = Math.max(2, Math.round(w / 2.4)), u = w / m; A.box('plain', -H, 4, -depth, H, h, -0.55, one, false); A.box('plain', -H - 0.02, h - 0.02, -depth - 0.02, H + 0.02, h + 0.06, -0.6, '#a59c8c'); A.at(0, 0, -depth, Math.PI, () => back(A, S, H, h, seed * 7 + k, two));
        for (let t = 0; t <= m; t++) A.box('plain', Math.max(-H, -H + t * u - 0.24), 3.9, -0.6, Math.min(H, -H + t * u + 0.24), h + 0.35 + (t % 2) * 0.4, 0.12, two, true); A.box('plain', -H, h - 0.75, -0.56, H, h + 0.3, -0.02, one);
        for (let t = 0; t < m; t++) { const x = -H + (t + 0.5) * u; A.wall('plain', x - u / 2 + 0.24, x + u / 2 - 0.24, 4, h - 0.7, [{ kind: 'arch', x, y: 4.2, w: u - 0.85, h: h - 5.4, n: 8, fill: 'none', depth: 0.35 }], { tint: two, z: -0.12 }); A.at(0, 0, -0.55, 0, () => windows(A, [x], 4.7, 0.95, 1.4, { seed: seed + k + t, ac: 0.4, frame: '#d8d2c4' })); }
        for (const s of [-1, 1]) A.at(s * (H + 0.01), 0, -depth / 2, s * Math.PI / 2, () => { windows(A, [-depth / 4, depth / 4], 5, 1, 1.4, { seed: k + s, ac: 0.6, frame: '#d8d2c4' }); windows(A, [0], 1.6, 1, 1.2, { seed: k, frame: '#d8d2c4' }); });
        shops(A, S, -H, H, { seed: seed * 5 + k, kinds: [0, 0, 1, 1, 14, 9, 14, 8], awn: 0.18, shut: 0.14, w: 3.6, out: false, tint: '#c9bda6' });
      }); solid(ctx, f, rect(-H, -depth, H, 0), h); yield;
    }
  }
}
/** Drawn together with the souq, which lies in the same square: that halves the number of meshes. */
function* gold(A, S, ctx) { yield* row(A, S, ctx, [[190.5, 187.4], [168, 192.6], [146, 197.2]].reverse(), 4, 8); yield* row(A, S, ctx, [[172, 204.4], [152, 208.6], [133, 213.6]], 9, 9); yield* pave(A, ctx, line([146, 197.2], [168, 192.6]), 0, 45.6, -11.2, -8, ['#a39b8c', '#9b9385']); yield* pave(A, ctx, line([172, 204.4], [133, 213.6]), 0, 40, -12.2, -9, ['#a39b8c', '#9b9385']); }

/** The gate, the basins on the square and the houses opposite in one go: the same few materials, so few meshes. */
function* gate(A, ctx) {
  const [S, P, Q, N] = [0, 0, 0, 0].map(() => new Arch()); yield* bab(A, ctx); yield* fountain(A, ctx); yield* avenue(A, S, P, Q, N, ctx); fewer(A); fewer(S); yield; const m = pictures(); for (const B of [P, Q, N]) B.build(ctx.scene, m); S.build(ctx.scene, { sheet: shopSheet() });
}

export const sites = [
  { id: 'bab-al-bahrain', name: 'Bab Al Bahrain', at: ll(BAB.x, BAB.z), r: 34, replaces: [21818628, ...REPLACED], build: gate, far(A, ctx) { babFar(A, ctx); avenueFar(A, ctx); } },
  { id: 'bab-square', name: 'Bab Al Bahrain Square', at: ll(-12.6, -31.5), r: 11, build() {} },
  { id: 'souq-bab-al-bahrain', name: 'Manama Souq', at: ll(47, 76), r: 30, replaces: [], build: souq },
  { id: 'gold-street', name: 'Gold Souq Street', at: ll(158, 200), r: 26, replaces: [], build() {} },
];
