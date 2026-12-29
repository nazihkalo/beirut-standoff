// The airport, its road, Ouzai and the southern suburbs. See index.js for what a site is.
// Shapes and positions follow the map. Heights are mapped nowhere, so they are assumed; the look of the roofs is a simplification.
import { LITE } from '../../device.js';
import { onRoad } from '../../world.js';
import { hash, inside, place, foot, own, sign, flat, roof, under, round, strip, patch, vault, turn } from './airport-kit.js';
import { field, office, NAME } from './airport-field.js';

const T = 240, PALE = '#e9e5da', SAND = '#d8d0be', STEEL = '#b9c8cf';

// ---------- terminal ----------
const TERMINAL = 5037594, F0 = [-1327, 7686], FA = [0.9685, 0.249], at = (u, d) => [F0[0] + FA[0] * u - FA[1] * d, F0[1] + FA[1] * u + FA[0] * d]; // u along the front, d into the building
function* terminal(A, ctx) {
  yield* own(ctx.mats); const b = ctx.buildings.get(TERMINAL); if (!b) return; b.custom = true; const y = foot(ctx, b.pts), R = turn(b.pts), H = 14;
  round(A, R, y, (_, L, i, p, q) => {
    const front = Math.max(p[1], q[1]) < 7776 && p[0] > -1330, porch = [p, q].every((c) => c[0] > -1236 && c[0] < -1108 && c[1] > 7699 && c[1] < 7744), deep = 7; strip(A, 'plain', 0, L, -4, 0.8, 0, '#a9a398');
    strip(A, front ? 'glass' : 'plain', 0, L, 0.8, 4.6, 0, front ? '#fff' : SAND); A.box('plain', 0, 4.6, -0.2, L, porch ? 5.5 : 6.2, 0.35, PALE);
    if (!porch) strip(A, 'glass', 0, L, 6.2, 11.6, 0); else if (L < 20) { const back = p[1] > q[1]; strip(A, 'glass', back ? 0 : deep, back ? L - deep : L, 5.5, 11.6, 0); } // the raised lane beside the doors runs in under the roof here, so the upper front stands back from it
    else { strip(A, 'glass', 0, L, 5.4, 11.6, -deep); A.quad('plain', [0, 5.45, 0], [L, 5.45, 0], [L, 5.45, -deep], [0, 5.45, -deep], '#c9c4b8'); A.quad('plain', [0, 11.6, -deep], [L, 11.6, -deep], [L, 11.6, 0], [0, 11.6, 0], '#e4e1d8'); for (let x = 3; x < L; x += 6) A.box('plain', x - 0.2, 5.5, -deep, x + 0.2, 11.6, 0.25 - deep, PALE, false); } A.box('plain', 0, 11.6, -0.2, L, H + 0.7, 0.5, '#f1efe8'); strip(A, 'plain_', 0, L, 12.2, 12.5, 0.52, '#2f6c4c');
    const n = Math.max(1, Math.round(L / (LITE ? 12 : 6))); for (let k = 0; k <= n; k++) { const x = Math.max(0.3, Math.min(L - 0.3, k * L / n)); if (k < n || L > 6) A.box('plain', x - 0.28, 0, -0.05, x + 0.28, porch ? 4.6 : 11.6, 0.3, PALE, false); } if (!porch) A.box('plain_', 0, 8.8, 0, L, 8.95, 0.12, '#c9cfd0', false);
  });
  yield; roof(A, 'plain', R, y + H, '#c6c3ba'); yield;
  vault(A, at(10, 27), at(205, 27), 23, y + H, 8, STEEL); yield; vault(A, at(45, 81), at(196, 81), 23, y + H, 6, STEEL); // departures hall and the hall behind it
  vault(A, [-1068, 7806], [-1008, 7764], 15, y + H, 4.5, STEEL); yield;
  // The kerb in front of departures lies on the raised road, which the map draws. A roof hangs over it, high enough for vans.
  A.at(-1109, y, 7732, Math.atan2(32, -124), () => { const L = 128; A.box('plain', 0, 13, 0, L, 13.5, 13, '#f1efe8'); A.box('plain', -0.4, 12.8, 13, L + 0.4, 13.7, 13.5, '#8f9a9e'); for (let x = 4; x < L; x += 12) { A.quad('plain_', [x - 0.12, 13.6, 12], [x + 0.12, 13.6, 12], [x + 0.12, 19, 0], [x - 0.12, 19, 0], '#e8eaea'); A.quad('plain_', [x + 0.12, 13.55, 12], [x - 0.12, 13.55, 12], [x - 0.12, 18.9, 0], [x + 0.12, 18.9, 0], '#e8eaea'); } A.box('plain', 45, 13.7, 11.6, 83, 18.5, 11.9, '#1d3f63'); sign(A, 0, L / 2, 13.75, 11.95, 37.6, 4.7); for (const x of [18, 106]) sign(A, 1, x, 11.2, 13.52, 12); });
  for (const s of [30, 88]) A.at(-1109, y, 7732, Math.atan2(32, -124), () => sign(A, 2, s, 3.1, 0.55, 9));
  // skylights on the flat parts
  for (const [u, d] of [[20, 118], [215, 118], [240, 62], [262, 70]]) { const p = at(u, d); if (inside(...p, R)) A.at(p[0], y + H, p[1], -Math.atan2(FA[1], FA[0]), () => { A.cbox('plain', 0, 0, 0, 9, 1.2, 6, '#d9d6cc'); A.cbox('plain', 0, 1.2, 0, 7, 1, 4, '#aab1b3'); }); }
  tower(A, y, H);
}
function pier(a, b) { return function* (A, ctx) { yield* own(ctx.mats); const t = ctx.buildings.get(TERMINAL), y = t ? foot(ctx, t.pts) : ctx.y; vault(A, a, b, 11, y + 14, 4.5, STEEL, { over: 1, ribs: 10 }); }; }
/** The control tower grows out of the terminal, where the map puts it. */
function tower(A, y, H) {
  A.at(-1137, y, 7816, 0, () => { A.lathe('plain', [[4.6, H], [3.7, H + 3], [3.4, 31], [5.6, 34.5], [6.4, 35], [6.4, 36.1]], 20, '#e6e1d5'); for (let k = 0; k < 4; k++) A.at(0, 0, 0, k * Math.PI / 2, () => strip(A, 'glass', -0.6, 0.6, H + 4, 30, 3.62)); A.lathe('glass', [[5.4, 36.1], [6.2, 39.6]], 12, '#fff', { smooth: false }); A.lathe('plain', [[6.2, 39.6], [6.9, 39.7], [6.9, 40.4], [4, 41], [0.1, 41.1]], 20, '#f1efe8'); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.2832; A.quad('plain_', [Math.cos(a) * 5.45 - 0.08, 36.1, Math.sin(a) * 5.45], [Math.cos(a) * 5.45 + 0.08, 36.1, Math.sin(a) * 5.45], [Math.cos(a) * 6.25 + 0.08, 39.6, Math.sin(a) * 6.25], [Math.cos(a) * 6.25 - 0.08, 39.6, Math.sin(a) * 6.25], '#d5d8d8'); } A.lathe('plain', [[2.4, 36.1], [6.45, 36.15], [6.45, 37.1]], 20, '#9aa3a6'); A.cbox('plain', 0, 41, 0, 0.3, 7, 0.3, '#c8202f'); A.cbox('plain', 1.6, 41, 1, 0.14, 4.5, 0.14, '#e9ecec'); A.cbox('plain', -1.6, 41, -1, 0.14, 4.5, 0.14, '#e9ecec'); A.at(0, 45, 0, 0.6, () => A.box('plain', -1.6, 0, -0.2, 1.6, 0.8, 0.2, '#e9ecec')); });
}
/** The three-level car park: the map gives its outline and the lanes on the ground; two open decks stand over them on columns that keep off the lanes. */
const PARK = [[-1285, 7619], [-1264, 7536], [-1310, 7524], [-1306, 7510], [-1290, 7507], [-1279, 7458], [-1269, 7450], [-1249, 7448], [-1160, 7439], [-1137, 7442], [-1116, 7450], [-1026, 7518], [-1022, 7527], [-1038, 7595], [-1073, 7585], [-1096, 7673]];
function* carpark(A, ctx) {
  yield* own(ctx.mats); const R = turn(PARK), y = Math.max(...R.map((p) => ctx.wide.terrain.at(...p)), ctx.y), low = foot(ctx, R) - 0.5, lane = onRoad([...new Set([...ctx.wide.tiles.values()].flatMap((t) => t.roads || []))].filter((r) => r.drivable && !r.tunnel)), cos = FA[0], sin = FA[1];
  for (const h of [3.4, 6.6]) { roof(A, 'concrete', R, y + h, '#bdb8ac'); round(A, R, y + h, (_, L) => { A.box('plain', 0, -0.5, -0.3, L, 1.05, 0.1, PALE); strip(A, 'plain_', 0, L, -0.5, -0.15, 0.13, '#8d9da3'); }); under(A, 'plain', R, y + h - 0.45, '#9d998e'); }
  yield;
  for (let u = -60; u < 300; u += 12) for (let v = -20; v < 300; v += 12) { const x = -1300 + cos * u - sin * v, z = 7430 + sin * u + cos * v; if (!inside(x, z, R) || lane(x, z)) continue; A.at(x, low, z, -Math.atan2(sin, cos), () => { A.box('plain', -0.3, 0, -0.3, 0.3, y - low + 6.2, 0.3, '#c9c4b7', false); }); ctx.wall([x - 0.3, z], [x + 0.3, z], 3); ctx.wall([x, z - 0.3], [x, z + 0.3], 3); if ((u / 12 + v / 12) % 3 === 0) { A.at(x + 3, y + 6.6, z + 3, -Math.atan2(sin, cos), () => { A.cbox('plain_', 0, 0, 0, 0.16, 5, 0.16, '#8f979a'); A.cbox('plain_', 0, 5, 0, 1.6, 0.14, 0.3, '#dfe3e4'); }); } }
  yield;
  const top = (u, v) => [-1300 + cos * u - sin * v, 7430 + sin * u + cos * v], whole = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].every((q) => inside(...top(...q), R)), slab = (u0, u1, v0, v1, c, h) => { if (!whole(u0, u1, v0, v1)) return; const P = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map((q) => { const [a, b] = top(...q); return [a, y + h, b]; }); flat(A, 'plain_', P[0], P[1], P[2], c); flat(A, 'plain_', P[0], P[2], P[3], c); };
  for (let v = -40; v < 300; v += 16) { yield; for (let u = -40.8; u < 320; u += 10.8) { slab(u, u + 10.8, v + 8.7, v + 13.7, '#8f8c85', 6.66); for (const k of [0, 2.7, 5.4, 8.1]) slab(u + k, u + k + 0.12, v + 3.6, v + 8.6, '#f0eee6', 6.66); } }
  for (let k = 0; k < (LITE ? 90 : 330); k++) { const u = Math.floor(hash(k) * 110) * 2.7 - 40.8 + 1.4, v = Math.floor(hash(k + 400) * 19) * 16 - 40 + 6.1, x = -1300 + cos * u - sin * v, z = 7430 + sin * u + cos * v; if (![[4, 4], [-4, 4], [4, -4], [-4, -4]].every(([a, b]) => inside(x + a, z + b, R))) continue; const c = ['#e9eaea', '#2b2e33', '#8d9499', '#b3262b', '#2d4f7c', '#d9d5c8'][k % 6]; A.at(x, y + 6.62, z, -Math.atan2(sin, cos), () => { A.box('plain_', -0.9, 0.3, -2.1, 0.9, 0.95, 2.1, c); A.box('glass', -0.78, 0.95, -1.2, 0.78, 1.45, 0.9, '#fff'); }); }
  const p = [-1220, 7638]; A.at(p[0], y, p[1], -Math.atan2(sin, cos), () => sign(A, 3, 0, 4, 1.2, 14));
}

// ---------- on the way: Kuwaiti Embassy roundabout, the hospital, the golf club, Ouzai ----------
/** Ring paths, eight beds and the pale obelisk that stands in the middle. Seen in street photos; about 22 m by comparison with what is round it. */
function* roundabout(A, ctx) {
  yield* own(ctx.mats); const { x, z } = ctx, y = Math.max(...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => ctx.wide.terrain.at(x + Math.cos(k * 0.785) * 15, z + Math.sin(k * 0.785) * 15))) + 0.05;
  A.at(x, y, z, 0, () => {
    A.lathe('concrete', [[17.4, -2.5], [17.4, 0.25], [17, 0.25], [17, 0.12], [0.1, 0.12]], 48, '#cbc4b4', { smooth: false });
    for (let k = 0; k < 8; k++) for (const [r0, r1, h, c] of [[5.6, 9.4, 0.5, '#4f7a3a'], [11, 16, 0.42, '#5c8a43'], [12.6, 14.4, 0.62, ['#c8465a', '#e2b52c'][k % 2]]]) { const a0 = (k + 0.12) * Math.PI / 4, a1 = (k + 0.88) * Math.PI / 4, n = 5; for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, P = (r, t, v) => [Math.cos(t) * r, v, Math.sin(t) * r]; flat(A, 'plain_', P(r0, a, h), P(r1, a, h), P(r1, b, h), c); flat(A, 'plain_', P(r0, a, h), P(r1, b, h), P(r0, b, h), c); A.quad('plain_', P(r1, b, 0), P(r1, a, 0), P(r1, a, h), P(r1, b, h), c); A.quad('plain_', P(r0, a, 0), P(r0, b, 0), P(r0, b, h), P(r0, a, h), c); } }
    for (const [w, a, b] of [[6, 0.1, 0.5], [4.6, 0.5, 0.95], [3.3, 0.95, 2.4]]) A.cbox('stone', 0, a, 0, w, b - a, w, '#e4dccb');
    const q = (r, h) => [[-r, h, r], [r, h, r], [r, h, -r], [-r, h, -r]], s = q(1.15, 2.4), t = q(0.72, 20.4), top = [0, 22.2, 0]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; A.quad('stone', s[i], s[j], t[j], t[i], '#efe8d9'); A.tri('stone', t[i], t[j], top, '#efe8d9'); }
  });
  for (const [a, b] of [[[-1.7, -1.7], [1.7, -1.7]], [[1.7, -1.7], [1.7, 1.7]], [[1.7, 1.7], [-1.7, 1.7]], [[-1.7, 1.7], [-1.7, -1.7]]]) ctx.wall([x + a[0], z + a[1]], [x + b[0], z + b[1]], 20);
}
function* hospital(A, ctx) {
  yield* own(ctx.mats); const b = ctx.buildings.get(642515498); if (!b) return; yield* office(ctx, A, b, Math.max(b.h, 15), -1, { band: '#efece4', deep: '#cfc8b8' }); const y = ctx.wide.y(-1283, 3560), p = [-1284, 3512], q = [-1289, 3605];
  A.at(q[0], y, q[1], Math.atan2(q[1] - p[1], p[0] - q[0]), () => { const L = Math.hypot(p[0] - q[0], p[1] - q[1]); A.box('plain', L / 2 - 9, 4.4, 0, L / 2 + 9, 5, 7, '#f4f2ec'); for (const s of [-8, 8]) A.cbox('plain', L / 2 + s, 0, 6.2, 0.5, 4.4, 0.5, '#f4f2ec'); strip(A, 'glass', L / 2 - 5, L / 2 + 5, 0.2, 3.8, 0.3); sign(A, 4, L / 2, 9.6, 0.5, 26); });
}
/** A pale stone hall with a low dome and one minaret. Kept simple: no photo shows it well enough to copy. */
function* mosque(A, ctx) {
  yield* own(ctx.mats); const b = ctx.buildings.get(838016500); if (!b) return; const y = foot(ctx, b.pts), R = turn(b.pts), H = 7.5, c = [ctx.x, ctx.z];
  round(A, R, y, (_, L) => { strip(A, 'stone', 0, L, -2, 0, 0, '#d9cfb8'); const n = Math.max(1, Math.floor(L / 4)); A.wall('stone', 0, L, 0, H, Array.from({ length: n }, (_, k) => ({ kind: 'point', x: (k + 0.5) * L / n, y: 1.4, w: 1.4, h: 3.8, trim: 0.18, bars: [1, 3] })), { tint: '#f4eee0' }); A.box('trim', 0, H, -0.35, L, H + 0.8, 0.15, '#f1e9d8'); });
  yield; roof(A, 'plain', R, y + H, '#cfc6b2'); A.at(c[0], y + H, c[1], 0, () => { A.lathe('stone', [[4.2, 0], [4.2, 1.8], [4.4, 1.9]], 16, '#f4eee0'); A.lathe('plain', [[4.1, 1.9], [4.2, 2.8], [3.7, 4.4], [2.5, 5.7], [1, 6.4], [0.05, 6.6]], 20, '#efe9da'); A.cbox('plain', 0, 6.6, 0, 0.1, 1.3, 0.1, '#c9a646'); });
  yield; const m = R.reduce((a, p) => (p[0] - p[1] > a[0] - a[1] ? p : a)), k = [m[0] + (c[0] - m[0]) * 0.18, m[1] + (c[1] - m[1]) * 0.12]; A.at(k[0], y, k[1], 0, () => { A.cbox('stone', 0, 0, 0, 2.6, 11, 2.6, '#f4eee0'); A.lathe('stone', [[1.15, 11], [1.1, 18], [1.9, 18.8], [1.9, 19.8]], 12, '#f4eee0'); A.lathe('stone', [[0.85, 18.8], [0.85, 22.6], [1.05, 22.8]], 12, '#f4eee0'); A.lathe('plain', [[1.05, 22.8], [0.6, 24.6], [0.05, 26]], 12, '#efe9da'); A.cbox('plain', 0, 26, 0, 0.08, 1.1, 0.08, '#c9a646'); });
}
/** Greens, bunkers and flags on the mapped golf course. The map does not say where the holes are, so these are placed freely. */
function* golf(A, ctx) {
  yield* own(ctx.mats); const t = ctx.tile, g = t.areas.find((a) => /golf/i.test(a.name)); if (!g) return; const busy = onRoad(t.roads), ok = (x, z, r) => [0, 1, 2, 3, 4, 5, 6, 7].every((k) => { const a = x + Math.cos(k * 0.785) * r, b = z + Math.sin(k * 0.785) * r; return a > t.x && a < t.x + T && b > t.z && b < t.z + T && inside(a, b, g.pts) && !busy(a, b) && !t.buildings.some((q) => inside(a, b, q.pts)); });
  const made = []; for (let k = 0; k < 14 && made.length < 2; k++) {
    const s = hash(t.i * 31 + t.j * 17 + k), x = t.x + 25 + s * 190, z = t.z + 25 + hash(s * 99) * 190; if (!ok(x, z, 24) || made.some((m) => Math.hypot(x - m[0], z - m[1]) < 90)) continue; made.push([x, z]); const a = s * 6.28, d = [Math.cos(a), Math.sin(a)];
    if (ok(x - d[0] * 60, z - d[1] * 60, 20)) patch(ctx, A, x - d[0] * 48, z - d[1] * 48, 24, 24, s * 9, '#7fa653', 0.04); patch(ctx, A, x, z, 13, 11, s * 9, '#8fc06a', 0.06); for (const q of [1.1, -1.4, 2.6]) patch(ctx, A, x + Math.cos(a + q) * 18, z + Math.sin(a + q) * 18, 4.5, 3.2, q, '#e6d9b4', 0.08);
    A.at(x, ctx.wide.y(x, z), z, a, () => { A.cbox('plain_', 0, 0, 0, 0.05, 2.3, 0.05, '#fff'); A.quad('canvas_', [0, 1.8, 0], [0.6, 2.05, 0], [0.6, 2.05, 0.01], [0, 2.3, 0], '#d6303a'); });
  }
}
// ---------- Ouzai: low houses between the runways, many of them painted ----------
const PASTEL = ['#f1c9a5', '#a9d3c9', '#f3dc8c', '#e7a7a0', '#a7c3e0', '#efe6d2', '#c8b7dd', '#b9d79c'];
function* ouzai(A, ctx) {
  yield* own(ctx.mats); const t = ctx.tile, seen = onRoad(t.roads);
  for (const b of t.buildings) {
    if (b.hidden || b.landmark || b.area > 300 || b.h > 12 || b.holes.length || b.pts.length > 10 || /mosque|church|school/.test(b.kind) || b.pts[0][0] > -1850) continue; const r = hash(b.id % 9973); if (r > 0.7) { b.colour ||= PASTEL[b.id % 8]; continue; }
    b.custom = true; const y = foot(ctx, b.pts), R = turn(b.pts), H = Math.max(3.2, b.h), floors = Math.max(1, Math.round((H - 0.6) / 3.1)), f = (H - 0.6) / floors, tint = PASTEL[b.id % 8], pic = b.id % 8, trim = PASTEL[(b.id >> 3) % 8];
    round(A, R, y, (_, L, i, p, q) => {
      strip(A, 'plain', 0, L, -1.5, 0.35, 0, '#8f8a80'); const art = L > 4.5 && hash(b.id % 997 + i) < 0.5;
      if (art) { const w = Math.min(1, L / 11), h = Math.min(1, H / 11), u = (pic % 4) / 4, v = 0.5 - (pic >> 2) * 0.5; A.quad('apMural', [0, 0.35, 0], [L, 0.35, 0], [L, H, 0], [0, H, 0], '#fff', null, [[u + 0.004, v + 0.004], [u + w * 0.246, v + 0.004], [u + w * 0.246, v + h * 0.49], [u + 0.004, v + h * 0.49]]); } else strip(A, 'plain', 0, L, 0.35, H, 0, tint);
      A.box('plain_', 0, H, -0.18, L, H + 0.5, 0.04, trim, false); const n = Math.floor(L / 3.2), street = seen(p[0] / 2 + q[0] / 2 - (q[1] - p[1]) / L * 4, p[1] / 2 + q[1] / 2 + (q[0] - p[0]) / L * 4);
      for (let k = 0; k < floors; k++) for (let m = 0; m < n; m++) { const x = (m + 0.5) * L / n, h = k * f; if (!k && m === 0 && (street || i === 0)) { strip(A, 'plain_', x - 0.6, x + 0.6, 0, 2.3, 0.05, ['#2f6f86', '#8c4a2f', '#3f7a50'][b.id % 3]); continue; } if (hash(b.id % 991 + m * 7 + k * 13 + i) < 0.25) continue; strip(A, 'plain_', x - 0.65, x + 0.65, h + 1, h + 2.35, 0.04, '#f5f1e6'); strip(A, 'glass', x - 0.52, x + 0.52, h + 1.12, h + 2.23, 0.06); }
    });
    roof(A, 'plain', R, y + H + 0.05, '#bdb5a6'); const c = R.reduce((a, p) => [a[0] + p[0] / R.length, a[1] + p[1] / R.length], [0, 0]); if (inside(...c, R)) A.at(c[0], y + H, c[1], r * 6, () => { A.lathe('plain_', [[0.55, 0.5], [0.6, 0.6], [0.6, 1.6], [0.2, 1.9]], 8, r < 0.35 ? '#2f5f9a' : '#e9e9e4'); A.cbox('plain_', 0, 0, 0, 1.1, 0.5, 1.1, '#7a746a'); }); yield;
  }
}

const strips = (is, js, id, name, build) => js.flatMap((j) => is.map((i) => ({ id: `${id} ${i}_${j}`, name, at: place((i + 0.5) * T, (j + 0.5) * T), r: 1, build }))); // the first square stands for all in the list of sights
export const sites = [
  { id: 'airport-terminal', name: NAME, at: place(-1211, 7760), r: 180, replaces: [TERMINAL], build: terminal },
  { id: 'airport-west-wing', name: NAME, at: place(-1330, 7950), r: 90, build: pier([-1304, 7848], [-1344, 7996]) },
  { id: 'airport-east-wing', name: NAME, at: place(-1130, 7950), r: 90, build: pier([-1106, 7872], [-1141, 8036]) },
  { id: 'airport-car-park', name: 'Airport car park', at: place(-1165, 7555), r: 130, build: carpark },
  ...field(),
  { id: 'kuwaiti-embassy-roundabout', name: 'Kuwaiti Embassy Roundabout', at: place(-1127, 3937), r: 30, build: roundabout },
  { id: 'rafic-hariri-hospital', name: 'Rafic Hariri University Hospital', at: place(-1354, 3560), r: 100, replaces: [642515498], build: hospital },
  { id: 'imam-ouzai-mosque', name: 'Imam al-Ouzai Mosque', at: place(-1978, 5021), r: 25, replaces: [838016500], build: mosque },
  ...strips([-7, -8, -6], [21, 19, 20, 22, 23], 'golf', 'Golf Club of Lebanon', golf),
  ...strips([-9, -8], [27, 25, 26, 28, 29, 30, 31], 'ouzai', 'Ouzai painted houses', ouzai),
];
