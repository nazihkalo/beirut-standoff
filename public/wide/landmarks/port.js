// The port, Karantina, Zaitunay Bay and the hotel district. See index.js for what a site is.
// Shapes follow the map outlines and street photos. Where a height or a look could not be checked, the building is kept plain.
import { LITE } from '../../device.js';
import { geo, hash, outward, edges, low, high, roof, grow, centre, panel, block, beam, board, street, toLine, signs } from './port-kit.js';

const T = 240, square = (x, z) => Math.floor(x / T) + '_' + Math.floor(z / T);
/** One site per square for things that are strewn over several of them. */
const spread = (id, name, items, build) => { const m = new Map(); for (const q of items) { const k = square(q.x, q.z); if (!m.has(k)) m.set(k, []); m.get(k).push(q); } return [...m].map(([k, list]) => ({ id: `${id}-${k}`, name, at: geo(list[0].x, list[0].z), r: 60, build: (A, ctx) => build(A, ctx, list) })); };

// ---------- the grain silos ----------
// Three rows of cells 48 m high stood here. After the explosion of 4 August 2020 and the collapses of 2022, twelve at the southern end remain, and families asked that they stay as a memorial.
// They are shown standing and quiet: weathered concrete behind a plain fence, no debris.
/** Where the outer skin is gone: rough darker patches, on the side of the blast (+z) or the end where the next cells stood (+x). */
function scar(A, R, h, s, n) {
  const N = n * 2, r = R + 0.06, from = s % 5 === 2 ? 0.75 : -0.7, m = Math.round(N * 0.26); for (let k = 0; k < m; k++) { const a = from + k / N * 6.2832, b = from + (k + 1) / N * 6.2832, y = (u) => [h * (0.4 + 0.08 * hash(s * 9 + u) + 0.12 * Math.sin(u * 0.9 + s)), h * (0.86 + 0.05 * hash(s * 5 + u * 3) + 0.05 * Math.sin(u * 0.7 + s * 2))], [p0, p1] = y(k), [q0, q1] = y(k + 1), P = (t, v) => [Math.cos(t) * r, v, Math.sin(t) * r]; A.quad('concrete_', P(b, q0), P(a, p0), P(a, p1), P(b, q1), k % 3 ? '#857b6b' : '#776e60'); }
}
function* silos(A, { wide, wall }) {
  const a = Math.PI / 2 + 0.2, X = 1121, Z = -599, R = 4.3, y = wide.terrain.at(X, Z), n = LITE ? 10 : 16, c = Math.cos(a), s = Math.sin(a);
  yield; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { yield; A.at(X, y, Z, a, () => { // x runs north, z runs east: the eastern row faced the blast
      const east = j === 2, h = 48 - (east ? [0.8, 2.6, 5.5, 3.4][i] : i === 3 ? 1.5 : 0), t = east ? ['#a79e8d', '#9d9484', '#a59c8b', '#b0a796'][i] : j ? '#c4bba8' : '#d6cfbf', x = (i - 1.5) * R * 2, z = (j - 1) * R * 2;
      A.at(x, 0, z, 0, () => { A.lathe('concrete', [[R, -1], [R, h * 0.34], [R, h]], n, t); A.lathe('concrete', [[R, h], [R - 0.35, h], [R - 0.35, h - 1.6]], n, '#8d8576', { smooth: false }); A.lathe('dark', [[R - 0.35, h - 1.6], [0, h - 1.6]], n, '#fff'); if (east || i === 3) scar(A, R, h, i * 5 + j, n); for (const f of [12, 24, 36]) A.lathe('concrete_', [[R + 0.03, f], [R + 0.05, f + 0.12], [R + 0.03, f + 0.24]], n, '#8f8778'); });
  }); }
  A.at(X, y, Z, a, () => {
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) A.cbox('concrete', (i - 1) * R * 2, -1, (j - 0.5) * R * 2, 3.4, 47, 3.4, '#9b9282'); // the narrow cells between the round ones
  });
  // A plain fence keeps people at a distance.
  const W = 34, D = 28, r = [[-W, -D], [W, -D], [W, D], [-W, D]].map(([u, v]) => [X + c * u + s * v, Z - s * u + c * v]);
  yield* edges(A, r, (L, i, p, q) => { const m = Math.round(L / 3); for (let k = 0; k <= m; k++) { const g = wide.terrain.at(p[0] + (q[0] - p[0]) * k / m, p[1] + (q[1] - p[1]) * k / m), x = L * k / m; A.box('iron_', x - 0.04, g, -0.04, x + 0.04, g + 2.1, 0.04, '#fff', false); if (k < m) { const g2 = wide.terrain.at(p[0] + (q[0] - p[0]) * (k + 1) / m, p[1] + (q[1] - p[1]) * (k + 1) / m); for (const e of [0.25, 1.15, 2.0]) beam(A, 'iron_', [x, g + e, 0], [x + L / m, g2 + e, 0], 0.05, '#fff'); } } wall(p, q, 2.1); });
}

// ---------- the container terminal ----------
const Q0 = [1901, -1070], Q1 = [2304, -1274], QL = Math.hypot(403, 204), QA = Math.atan2(204, 403), qx = 403 / QL, qz = -204 / QL; // the quay edge from the map; land is on its +z side
const onQuay = (t, d) => ({ x: Q0[0] + qx * t - qz * d, z: Q0[1] + qz * t + qx * d });
const RED = '#a8392f', BLUE = '#33587d', CRANES = Array.from({ length: 8 }, (_, i) => ({ ...onQuay(28 + i * 56, 6), up: [0, 1, 0, 0, 1, 1, 0, 1][i], c: i < 5 ? RED : BLUE }));
function* cranes(A, { wide, wall }, list) {
  for (const q of list) { yield; A.at(q.x, Math.max(0.8, wide.terrain.at(q.x, q.z)), q.z, QA, () => {
    const c = q.c, W = 8.5, G = 28, H = 38, B = (p, r, w, h) => beam(A, 'plain', p, r, w, c, h);
    for (const x of [-W, W]) { B([x, 0, 0], [x, H, 0], 1.3); B([x, 0, G], [x, H, G], 1.3); B([x, 14, 0], [x, 14, G], 1.1); B([x, 14, G], [x, H, 0], 0.7); B([x, H, -1], [x, H, G + 1], 1.5); B([x, H, 0], [x * 0.35, 60, 4], 0.9); B([x, H, G], [x * 0.35, 60, 4], 0.6); for (const z of [0, G]) A.cbox('dark', x, 0, z, 5.5, 1.1, 1.2, '#fff'); }
    for (const z of [0, G]) { B([-W, H, z], [W, H, z], 1.3); B([-W, 14, z], [W, 14, z], 1); }
    B([-3, 60, 4], [3, 60, 4], 1);
    for (const x of [-2.6, 2.6]) { B([x, H + 1.5, -2], [x, H + 1.5, G + 16], 0.9, 1.7); const e = q.up ? [x, H + 47, -14] : [x, H + 1.5, -48]; B([x, H + 1.5, -2], e, 0.9, 1.6); B([x, 60, 4], q.up ? [x, H + 36, -11] : [x, H + 2, -30], 0.25); B([x, 60, 4], [x, H + 2, G + 12], 0.3); } // the arm over the ship, folded up when idle
    A.cbox('plain', 0, H + 2.4, G + 8, 7, 4.5, 11, '#d9d6cc'); if (!q.up) { A.cbox('plain', 0, H - 1.6, -20, 2.4, 2.4, 3, '#e8e6df'); beam(A, 'iron_', [0, H, -24], [0, 17, -24], 0.12, '#fff'); A.cbox('plain', 0, 16.4, -24, 12, 0.6, 2.4, '#d8a72c'); }
  });
    for (const u of [-8.5, 8.5]) for (const v of [0, 28]) { const f = (du, dv) => [q.x + qx * (u + du) - qz * (v + dv), q.z + qz * (u + du) + qx * (v + dv)], r = [f(-2.7, -0.7), f(2.7, -0.7), f(2.7, 0.7), f(-2.7, 0.7)]; r.forEach((s, i) => wall(s, r[(i + 1) % 4], 14)); } // the wheels: a car drives between the legs, not through them
  }
}
const PAINT = ['#8c3f30', '#35597a', '#b9b5aa', '#a8702f', '#3f6353', '#6b2d2d', '#2c3f58', '#c7c3b8', '#7d8a90'];
const YARD = []; for (let r = 0; r < 18; r++) for (let k = 0; k < 11; k++) { const q = onQuay(20 + k * 43, 58 + r * 19 + Math.floor(r / 2) * 7); if (q.x > 1690) YARD.push({ ...q, n: r * 31 + k }); }
let ways = null; function* portRoads(wide) { if (ways) return ways; const out = []; let n = 0; for (const r of wide.city.roads) { if (r.pts.some((p) => p[0] > 1550 && p[0] < 2700 && p[1] < -500)) out.push(r); if (++n % 2000 === 0) yield; } return (ways = out); }
/** Stacks as a height map: only the sides that can be seen are drawn. */
function* yard(A, ctx, list) {
  const { wide, wall, buildings } = ctx, roads = yield* portRoads(wide), LX = 12.5, LZ = 2.7, N = 3, M = 6, H = 2.6;
  for (const q of list) {
    yield; const corner = (u, v) => [q.x + qx * u - qz * v, q.z + qz * u + qx * v], w = N * LX / 2, d = M * LZ / 2, r = [corner(-w, -d), corner(w, -d), corner(w, d), corner(-w, d)];
    if ([...r, corner(0, 0), corner(0, -d), corner(0, d)].some(([x, z]) => wide.terrain.sea(x, z) || roads.some((o) => toLine(x, z, o.pts) < o.width / 2 + 2.5)) || roads.some((o) => o.pts.some((p) => Math.abs((p[0] - q.x) * qx + (p[1] - q.z) * qz) < w + 4 && Math.abs(-(p[0] - q.x) * qz + (p[1] - q.z) * qx) < d + 4))) continue;
    if ([...buildings.values()].some((b) => b.pts.some((p) => Math.abs((p[0] - q.x) * qx + (p[1] - q.z) * qz) < w + 3 && Math.abs(-(p[0] - q.x) * qz + (p[1] - q.z) * qx) < d + 3))) continue;
    const at = (i, j) => (i < 0 || j < 0 || i >= N || j >= M ? 0 : Math.floor(Math.min(5, 1 + 4.4 * hash(q.n * 7 + i * 3) * (0.55 + 0.6 * hash(q.n + i * 13 + j * 5))))), y = low(wide, r);
    A.at(q.x, y, q.z, QA, () => { for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const h = at(i, j), x0 = -w + i * LX, x1 = x0 + LX - 0.35, z0 = -d + j * LZ, z1 = z0 + LZ - 0.2; for (let k = 0; k < h; k++) { const a = k * H, b = a + H - 0.04, t = PAINT[Math.floor(hash(q.n * 3 + i * 17 + j * 7 + k * 29) * 9)]; if (at(i, j + 1) <= k) A.quad('plain', [x0, a, z1], [x1, a, z1], [x1, b, z1], [x0, b, z1], t); if (at(i, j - 1) <= k) A.quad('plain', [x1, a, z0], [x0, a, z0], [x0, b, z0], [x1, b, z0], t); if (at(i + 1, j) <= k) A.quad('plain', [x1, a, z1], [x1, a, z0], [x1, b, z0], [x1, b, z1], t); if (at(i - 1, j) <= k) A.quad('plain', [x0, a, z0], [x0, a, z1], [x0, b, z1], [x0, b, z0], t); if (k === h - 1) A.quad('plain', [x0, b, z1], [x1, b, z1], [x1, b, z0], [x0, b, z0], t); } } });
    r.forEach((p, i) => wall(p, r[(i + 1) % 4], 6));
  }
}
/** A feeder ship at the quay, without a shipping line's name. */
const SHIP = onQuay(225, -17);
function* ship(A) {
  A.at(SHIP.x, 0, SHIP.z, QA, () => {
    const L = 78, B = 13, D = 9, o = [[-L, -B], [L * 0.72, -B], [L * 0.9, -B * 0.6], [L, 0], [L * 0.9, B * 0.6], [L * 0.72, B], [-L, B]], f = (p, k) => [p[0] - (p[0] > L * 0.8 ? k * 5 : 0), p[1] * (1 - k * 0.06)], N = '#26384c';
    o.forEach((p, i) => { const q = o[(i + 1) % o.length], a = f(p, 1), b = f(q, 1); A.quad('plain', [q[0], D, q[1]], [p[0], D, p[1]], [a[0], 2.2, a[1]], [b[0], 2.2, b[1]], N); A.quad('plain', [b[0], 2.2, b[1]], [a[0], 2.2, a[1]], [a[0], -1, a[1]], [b[0], -1, b[1]], '#7c2f28'); });
    A.turned(() => A.face('plain', o.map((p) => [p[0], -p[1]]), [], D, '#7f8a88'));
    A.box('plain', -L + 8, D, -B + 1, -L + 20, D + 21, B - 1, '#e6e3da'); A.box('glass', -L + 19.9, D + 17, -B + 1.5, -L + 20.2, D + 19.4, B - 1.5); A.cbox('plain', -L + 4, D, 0, 5, 17, 5, '#8c3f30');
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const h = 1 + Math.floor(hash(i * 5 + j * 3 + 2) * 4); for (let k = 0; k < h; k++) A.box('plain', -L + 25 + i * 12.8, D + k * 2.6, -B + 1.2 + j * 5.95, -L + 37 + i * 12.8, D + k * 2.6 + 2.55, -B + 6.9 + j * 5.95, PAINT[Math.floor(hash(i * 11 + j * 7 + k * 3) * 9)], false); }
  });
}

function* forum(A, ctx) { // blue ribbed metal over a pale base, white porch with the name
  const b = ctx.buildings.get(26588989); if (!b) return; const y = high(ctx.wide, b.pts), g = low(ctx.wide, b.pts) - 1, BLUE2 = '#3f7199';
  yield* edges(A, b.pts, (L) => { panel(A, L, g, y + 3.2, { tint: '#cfc6b2', fh: 40, bay: 8, band: 40, pier: 0 }); panel(A, L, y + 3.2, y + 14, { mat: 'plain', tint: BLUE2, back: 'plain', backTint: '#345f82', fh: 40, bay: 1.2, band: 0, pier: 0.6, d: 0.14 }); A.box('plain', 0, y + 14, -0.3, L, y + 14.9, 0.25, '#e8e8e4'); });
  roof(A, 'plain', b.pts, y + 14.6, '#b9bdbf');
  street(A, ctx, b.pts, (L) => { const x = L / 2; A.box('plain', x - 13, y + 7, 0, x + 13, y + 14.5, 3.4, '#efeeea'); for (const u of [-12, -4, 4, 12]) A.cbox('plain', x + u, g, 2.8, 0.7, y + 7 - g, 0.7, '#efeeea'); A.quad('glass', [x - 11, g, 0.1], [x + 11, g, 0.1], [x + 11, y + 6.4, 0.1], [x - 11, y + 6.4, 0.1]); board(A, ctx, 'forum', x, y + 9.6, 2.2, 3.7); });
}

// ---------- the hotel district ----------
function* holiday(A, { wide, buildings }) { // the shell of the Holiday Inn, empty since the war: a fine grid of openings on the long sides, blank scarred ends
  const b = buildings.get(31306327); if (!b) return; const y = low(wide, b.pts), top = y + 104, C = '#cfc4a8'; // 26 floors, and 118 m with the round restaurant on the roof
  yield* edges(A, b.pts, (L, e) => {
    if (L > 40) { panel(A, L, y - 1, y + 9, { tint: '#a39a86', fh: 5, bay: 7.4, band: 0.8, pier: 1.1, d: 2.5, back: 'dark' }); panel(A, L, y + 9, top - 5, { tint: C, fh: (top - y - 14) / 23, bay: 2.45, band: 0.95, pier: 0.36, d: 0.75, back: 'dark', proud: 0.12 }); panel(A, L, top - 5, top, { tint: '#b9ae95', fh: 5, bay: 7.4, band: 1.2, pier: 0.9, d: 1.2, back: 'dark' }); }
    else { panel(A, L, y - 1, top, { tint: '#c3b89d', fh: 500, bay: 500, band: 500, pier: 0 }); if (L > 6) for (let k = 0; k < 26; k++) { const x = 0.8 + hash(e * 41 + k) * (L - 1.8), v = y + 14 + hash(e * 17 + k * 3) * (top - y - 24), s = 0.22 + hash(k * 7 + e) ** 3 * 0.9, P = Array.from({ length: 6 }, (_, i) => { const t = i / 6 * 6.283, r = s * (0.6 + 0.5 * hash(k * 11 + i + e)); return [x + Math.cos(t) * r, v + Math.sin(t) * r]; }); A.face('concrete_', P, [], 0.02, '#6f6656'); } }
  });
  roof(A, 'concrete', b.pts, top - 0.1, '#958c7a'); const [cx, cz] = centre(b.pts); yield; A.at(cx, top, cz, -0.35, () => { // the restaurant that once turned
    const n = LITE ? 20 : 36, K = '#b9ae95'; A.cbox('concrete', 0, -0.1, 0, 26, 3.4, 10, '#b0a58c'); A.lathe('concrete', [[7, 3.2], [7, 4.6], [11.6, 5.6], [11.6, 6.8]], n, K, { smooth: false }); A.lathe('dark', [[11, 6.7], [11, 9.6]], n, '#fff', { smooth: false }); A.lathe('concrete', [[11, 9.5], [12, 9.6], [12, 10.6], [7, 11], [6.5, 11], [6.5, 14], [0, 14]], n, K, { smooth: false });
    for (let i = 0; i < n; i += 2) A.at(0, 0, 0, i / n * 6.2832, () => A.cbox('concrete_', 11.3, 6.7, 0, 0.5, 2.9, 0.35, K)); });
}
function* phoenicia(A, ctx) { // a pale slab with patterned balcony fronts over an open colonnade two floors high
  const b = ctx.buildings.get(548110839); if (!b) return; const { wide } = ctx, y = high(wide, b.pts), g = low(wide, b.pts) - 1, p = b.parts.find((q) => q.id === 30648891), W = '#e9e4d8';
  const deck = y + 5, S = '#ddd3c0', V = '#efeade'; // the street falls 9 m towards the sea, so each side stands on its own plinth
  yield* edges(A, b.pts, (L, i, u, v) => { const f = Math.min(deck - 4, Math.max(wide.terrain.at(...u), wide.terrain.at(...v)) + 0.15), m = Math.max(1, Math.round(L / 4.6)), mid = (f + deck) / 2; A.quad('concrete', [0, g, 0], [L, g, 0], [L, f, 0], [0, f, 0], S); A.quad('concrete', [0, f, 0], [L, f, 0], [L, f, -4], [0, f, -4], '#c9bfab'); if (deck - f > 7) A.box('concrete', 0, mid - 0.25, -4, L, mid + 0.25, -0.9, V); if (L > 3) for (let k = 0; k < m; k++) A.cbox('concrete', (k + 0.5) * L / m, f, -0.45, 0.55, deck - f - 0.5, 0.55, V); });
  yield* edges(A, grow(b.pts, -4), (L) => panel(A, L, g, deck - 0.4, { tint: '#b8a88c', fh: 4.6, bay: 4.6, band: 1.1, pier: 1.5, d: 0.3, back: 'dark' })); roof(A, 'concrete', b.pts, deck, '#a9a498'); A.turned(() => A.face('concrete', b.pts.map((q) => [q[0], -q[1]]).reverse(), [], deck - 0.5, S)); A.sweep('concrete', outward(b.pts), [[0, deck - 0.5], [1.6, deck - 0.4], [1.6, deck + 0.4], [0, deck + 0.5]], V);
  if (p) { const top = y + p.h; yield* edges(A, p.pts, function* (L) {
    if (L > 45) { panel(A, L, deck, top, { tint: W, fh: 3.35, bay: 4.2, band: 0.35, pier: 0.3, d: 0.9, out: 1.5, rail: 'concrete' }); const n = Math.round((top - deck) / 3.35), h = (top - deck) / n, m = Math.round(L / (LITE ? 4.2 : 2.1)); // a row of lozenges on every balcony; the exact pattern could not be checked
      for (let k = 1; k < n; k++) { if (k % 3 === 0) yield; const v = deck + k * h + 0.585; for (let i = 0; i < m; i++) { const x = (i + 0.5) * L / m, w = L / m * 0.42; A.quad('concrete_', [x - w, v, 1.47], [x, v - 0.36, 1.47], [x + w, v, 1.47], [x, v + 0.36, 1.47], '#a39884'); } } }
    else panel(A, L, deck, top, { tint: '#d9cdb8', fh: 3.35, bay: 9, band: 0.4, pier: 6.4, d: 0.5 }); }); roof(A, 'concrete', p.pts, top, '#b5afa2'); const [cx, cz] = centre(p.pts), r = grow(p.pts, -4); yield* block(A, r, top - 0.2, top + 5, { tint: W, fh: 5, bay: 5, band: 1.2, pier: 0.4 }); A.sweep('concrete', outward(p.pts), [[0, top - 0.2], [1.8, top], [1.8, top + 0.5], [0, top + 0.5]], W); }
  street(A, ctx, b.pts, (L) => { board(A, ctx, 'phoenicia', L / 2, deck + 0.5, 1.7, 1.5); });
}
function* georges(A, ctx) { // unfinished repairs since the war: bare rosy walls, long balustraded balconies, a white hoarding
  const b = ctx.buildings.get(31306326); if (!b) return; const { wide, wall } = ctx, y = high(wide, b.pts), g = low(wide, b.pts) - 1, h = 20, P = '#b98f78', K = '#c9b795';
  yield* edges(A, b.pts, (L) => { panel(A, L, g, y + 5, { tint: '#a99a80', fh: 9, bay: 4.6, band: 0.7, pier: 0.9, d: 1.6, back: 'dark' }); panel(A, L, y + 5, y + h, { mat: 'plain', tint: P, fh: 3.75, bay: 4.6, band: 0.5, pier: 2.3, d: 0.45, back: 'dark' });
    for (let k = 0; k < 4; k++) { const v = y + 5 + k * 3.75; A.box('concrete', -1.5, v - 0.15, 0, L + 1.5, v + 0.12, 1.6, K); A.box('concrete', -1.5, v + 0.95, 1.38, L + 1.5, v + 1.1, 1.6, K); A.box('concrete', -1.5, v + 0.12, 1.4, L + 1.5, v + 0.24, 1.58, K); const m = Math.round(L / (LITE ? 1.4 : 0.7)); for (let i = 0; i <= m; i++) { const x = -1.4 + (L + 2.8) * i / m; A.quad('concrete_', [x - 0.13, v + 0.2, 1.52], [x + 0.13, v + 0.2, 1.52], [x + 0.13, v + 0.97, 1.52], [x - 0.13, v + 0.97, 1.52], K); } } });
  roof(A, 'concrete', b.pts, y + h, '#8f8675'); A.sweep('concrete', outward(b.pts), [[0, y + h - 0.4], [1.7, y + h - 0.3], [1.7, y + h + 0.1], [0, y + h + 0.1]], K); const [cx, cz] = centre(b.pts); A.at(cx, y + h, cz, 0.62, () => A.cbox('concrete', 0, 0, 0, 9, 3.4, 7, '#a08f78'));
  for (const id of [548110833, 548110834]) { const q = ctx.buildings.get(id); if (q) yield* block(A, q.pts, low(wide, q.pts) - 1, high(wide, q.pts) + 3.6, { tint: '#d9d2c3', fh: 9, bay: 4, band: 0.5, pier: 0.6, d: 0.6, roof: '#b7a68c' }); } // the beach club around it is one low floor
  yield* edges(A, grow(b.pts, 4.5), (L, i, p, q) => { if (wide.terrain.sea((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) return; const m = Math.round(L / 2.5); for (let k = 0; k < m; k++) { const f = (k + 0.5) / m, e = wide.terrain.at(p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f); A.box('plain', L * k / m + 0.04, e - 0.3, -0.03, L * (k + 1) / m - 0.04, e + 2.4, 0.03, '#dedbd2', false); } wall(p, q, 2.4); });
}
function* platinum(A, { wide, buildings }) { // glass behind white slabs, a taller core
  const b = buildings.get(478886809); if (!b) return; const y = low(wide, b.pts), top = y + b.h, W = '#e3e5e2';
  yield* edges(A, b.pts, function* (L) { panel(A, L, y - 1, y + 9, { tint: '#8d9291', fh: 10, bay: 6, band: 0.8, pier: 1, d: 1.6 }); yield; if (L > 40) { for (const [u, v, o] of [[0, 0.3, 1.5], [0.3, 0.7, 0], [0.7, 1, 1.5]]) { yield; A.at(L * u, 0, 0, 0, () => panel(A, L * (v - u), y + 9, top - (o ? 7 : 0), { mat: 'plain', tint: W, fh: 4.1, bay: o ? 6 : 1.9, band: o ? 0.5 : 1.3, pier: o ? 0.4 : 0.16, d: 0.4, out: o, rail: o ? 'plain' : null })); } } else panel(A, L, y + 9, top - 7, { mat: 'plain', tint: W, fh: 4.1, bay: 3.6, band: 1.3, pier: 0.5, d: 0.4 }); });
  roof(A, 'concrete', b.pts, top - 7, '#a5a8a5'); const r = grow(b.pts, -5); yield* block(A, r, top - 7, top, { mat: 'plain', tint: W, fh: 7, bay: 3, band: 0.8, pier: 0.25 });
}
function* seasons(A, { wide, buildings }) { // curved balconies to the sea, glass to the city, an open white frame on top
  const b = buildings.get(275159741); if (!b) return; const y = low(wide, b.pts), top = y + b.h - 14, W = '#e9ecea';
  yield* edges(A, b.pts, (L, i, p, q) => { const north = -(q[1] - p[1]) / L * 0.3 + (q[0] - p[0]) / L < -0.2; panel(A, L, y - 1, y + 8, { tint: '#c5c3bb', fh: 9, bay: 5, band: 0.8, pier: 0.9, d: 1.4 }); panel(A, L, y + 8, top, { mat: 'plain', tint: W, fh: 3.7, bay: 2.6, band: 0.8, pier: L > 8 ? 0.2 : 0, d: 0.3, out: north || L < 8 ? 1.5 : 0.5, rail: north || L < 8 ? 'plain' : null, plain: 0.2 }); });
  roof(A, 'concrete', b.pts, top, '#b4b6b3'); const r = grow(b.pts, -5.5); yield* block(A, r, top, top + 5, { mat: 'plain', tint: W, fh: 5, bay: 3, band: 0.6, pier: 0.2 });
  yield* edges(A, b.pts, (L) => { if (L < 25) return; const m = 12; for (let k = 0; k <= m; k++) { const x = L * k / m, h = 6 + 8 * k / m; beam(A, 'plain', [x, top, -0.4], [x, top + h, -0.4], 0.3, W); if (k < m) for (let e = 3; e < h + 2; e += 3) beam(A, 'plain', [x, top + e, -0.4], [x + L / m, top + e, -0.4], 0.22, W); } });
}
function* monroe(A, ctx) { // the rosy curved hotel in front of it
  const b = ctx.buildings.get(544285930); if (!b) return; const { wide } = ctx, y = low(wide, b.pts), top = y + 41, P = '#c79f8c', o = { mat: 'plain', tint: P, fh: 3.3, bay: 3.9, band: 1.5, pier: 2.1, d: 0.3, plain: 1 };
  yield* edges(A, b.pts, (L) => { panel(A, L, y - 1, y + 5, { ...o, fh: 6, band: 1.2, pier: 1.5 }); panel(A, L, y + 5, y + 11.6, o); panel(A, L, y + 11.6, y + 15, { ...o, band: 1.1, pier: 1.2, d: 1.2, back: 'dark' }); panel(A, L, y + 15, top, o); }); // one open gallery on the fourth floor
  roof(A, 'concrete', b.pts, top, '#b3a497'); A.sweep('plain', outward(b.pts), [[0, top - 0.1], [1.6, top + 0.5], [1.6, top + 0.8], [-1, top + 0.8]], '#d9d2c8'); street(A, ctx, b.pts, (L, g) => board(A, ctx, 'monroe', L / 2, Math.max(y + 5.2, g + 4.2), 1.1, 0.35));
}
function* arena(A, { wide, buildings }) { // the event halls on the new waterfront: plain white sheds
  for (const [id, h] of [[571333494, 18], [855465671, 9]]) { const b = buildings.get(id); if (!b) continue; const y = high(wide, b.pts), g = low(wide, b.pts) - 1; yield* edges(A, b.pts, (L) => { panel(A, L, g, y + 4, { mat: 'plain', tint: '#5d6164', fh: 9, bay: 6, band: 0.4, pier: 0.5, d: 0.3 }); panel(A, L, y + 4, y + h, { mat: 'plain', tint: '#e7e7e3', back: 'plain', backTint: '#d3d4d1', fh: 90, bay: 3, band: 0, pier: 2.6, d: 0.08 }); }); roof(A, 'plain', b.pts, y + h - 0.02, '#dcdcd8'); }
}

// ---------- Zaitunay Bay ----------
const ARC = [[-691, -945], [-705, -935], [-694, -915], [-698, -898], [-703, -881], [-708, -865], [-714, -850], [-725, -829], [-738, -811], [-753, -794], [-775, -773], [-797, -757], [-814, -747], [-837, -736], [-855, -730], [-873, -725], [-888, -724], [-899, -727], [-908, -731], [-916, -736]]; // the water's edge
const PIERS = [[[-738, -811], [-828, -903]], [[-797, -757], [-862, -822]], [[-837, -736], [-898, -800]], [[-873, -725], [-950, -815]]], HEADS = [[[-812, -918], [-843, -889]], [[-851, -833], [-870, -814]], [[-888, -808], [-906, -792]], [[-942, -822], [-958, -809]]];
const DECK = ARC.slice(2, -2).map((p, i, r) => ({ x: p[0], z: p[1], p, q: r[i + 1] })).filter((s) => s.q);
function* promenade(A, ctx, list) {
  const { wide } = ctx, Y = (x, z) => Math.max(0.5, wide.terrain.at(x, z)) + 0.07;
  for (const { p, q } of list) {
    yield; const L = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / L, nz = (q[0] - p[0]) / L, s = wide.terrain.sea((p[0] + q[0]) / 2 + nx * 12, (p[1] + q[1]) / 2 + nz * 12) ? -1 : 1, at = (u, d) => [p[0] + (q[0] - p[0]) * u + nx * s * d, p[1] + (q[1] - p[1]) * u + nz * s * d];
    const quad = (m, a, b, c, d, t) => { const f = [a, b, c, d]; const w = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]); A.quad(m, ...(w < 0 ? f : f.reverse()), t); }, V = (u, d, e = 0) => { const [x, z] = at(u, d); return [x, Y(x, z) + e, z]; };
    const m = Math.ceil(L / 4); for (let i = 0; i < m; i++) for (const [a, b, t] of [[0, 0.6, '#d9d3c6'], [0.6, 4.5, i % 2 ? '#9a7a5b' : '#94755a'], [4.5, 9, i % 2 ? '#a08262' : '#97785b']]) quad('plain_', V(i / m, a), V((i + 1) / m, a), V((i + 1) / m, b), V(i / m, b), t); // boardwalk with a stone edge
    const e = at(0, 0), f = at(1, 0); A.quad('concrete', [e[0], -1.5, e[1]], [f[0], -1.5, f[1]], [f[0], Y(...f), f[1]], [e[0], Y(...e), e[1]], '#b9b1a1'); A.quad('concrete', [f[0], -1.5, f[1]], [e[0], -1.5, e[1]], [e[0], Y(...e), e[1]], [f[0], Y(...f), f[1]], '#b9b1a1');
  }
}
/** The mapped restaurants on the quay: one glass floor under a wide flat roof with a terrace. The land there is baked without the step down from the Corniche, so the roof stands above the street. */
const FOOD = [631766610, 631766611, 631766612, 631766615];
function* food(A, { wide, buildings }) {
  for (const id of FOOD) {
    const b = buildings.get(id); if (!b) continue; const g = low(wide, b.pts) - 0.6, y = high(wide, b.pts), h = y + 4.3, W = '#f1efe9';
    yield* edges(A, b.pts, (L) => { panel(A, L, g, h, { mat: 'plain', tint: '#e4e0d6', fh: 90, bay: 3.2, band: y - g + 0.25, pier: 0.16, d: 0.3, plain: 0.4 }); A.box('plain_', 0, y + 2.9, -0.28, L, y + 3, -0.1, '#55504a', false); });
    roof(A, 'plain', b.pts, h, '#a58a6c'); const r = outward(b.pts); A.sweep('concrete', r, [[0, h - 0.4], [1.5, h - 0.3], [1.5, h + 0.12], [-0.3, h + 0.12]], W); yield;
    yield* edges(A, r, (L) => { const m = Math.max(1, Math.round(L / 2.4)); A.box('metal_', 0, h + 1.05, 0.9, L, h + 1.12, 0.97, '#ddd'); for (let i = 0; i < m; i++) A.cbox('metal_', (i + 0.5) * L / m, h + 0.1, 0.93, 0.05, 0.97, 0.05, '#ddd'); });
  }
}
/** A motor yacht L metres long in the current frame, bow towards +x. */
function yacht(A, L, n) {
  const B = L * 0.14, D = 0.9 + L * 0.055, o = [[-L / 2, -B], [L * 0.12, -B], [L * 0.36, -B * 0.62], [L / 2, 0], [L * 0.36, B * 0.62], [L * 0.12, B], [-L / 2, B]], c = hash(n) < 0.18 ? '#26364a' : '#f0f0ec', f = (p) => [p[0] - (p[0] > L * 0.3 ? L * 0.07 : 0), p[1] * 0.8], up = (p) => D + (p[0] > 0 ? p[0] / L * 1.2 : 0);
  o.forEach((p, i) => { const q = o[(i + 1) % 7], a = f(p), b = f(q); A.quad('plain', [q[0], up(q), q[1]], [p[0], up(p), p[1]], [a[0], -0.1, a[1]], [b[0], -0.1, b[1]], c); }); for (let i = 1; i < 6; i++) A.tri('plain', [o[0][0], D, 0], [o[i + 1 > 5 ? 6 : i + 1][0], up(o[i + 1 > 5 ? 6 : i + 1]), o[i + 1 > 5 ? 6 : i + 1][1]], [o[i][0], up(o[i]), o[i][1]], '#c9b08c'); A.tri('plain', [o[0][0], D, 0], [o[1][0], up(o[1]), o[1][1]], [o[0][0], D, o[0][1]], '#c9b08c');
  const tier = (x0, x1, b, y, h, rake) => { const P = [[x0, -b], [x1, -b], [x1, b], [x0, b]], R = [[x0 + 0.2, -b * 0.9], [x1 - rake, -b * 0.9], [x1 - rake, b * 0.9], [x0 + 0.2, b * 0.9]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, m = (k, t) => [P[k][0] + (R[k][0] - P[k][0]) * t, y + h * t, P[k][1] + (R[k][1] - P[k][1]) * t]; for (const [a, z, g, t] of [[0, 0.35, 'plain', '#f0f0ec'], [0.35, 0.8, 'glass', '#fff'], [0.8, 1, 'plain', '#f0f0ec']]) A.quad(g, m(j, a), m(i, a), m(i, z), m(j, z), t); } A.quad('plain', [R[0][0], y + h, R[3][1]], [R[1][0], y + h, R[2][1]], [R[1][0], y + h, R[1][1]], [R[0][0], y + h, R[0][1]], '#f0f0ec'); };
  if (hash(n + 5) < 0.2) { A.cbox('plain', L * 0.05, D, 0, L * 0.35, 0.7, B, '#f0f0ec'); A.cbox('metal_', L * 0.08, D, 0, 0.14, L * 1.15, 0.14, '#ddd'); A.cbox('canvas_', -L * 0.12, D + 1.6, 0, L * 0.36, 0.3, 0.3, '#33507a'); } else { tier(-L * 0.3, L * 0.24, B * 0.8, D, 1.9, L * 0.07); if (L > 15) tier(-L * 0.24, L * 0.1, B * 0.62, D + 1.9, 1.7, L * 0.06); }
}
const BERTHS = PIERS.flatMap(([a, b], n) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), out = []; for (let t = 22, k = 0; t < L - 8; t += LITE ? 14 : 7, k++) for (const s of [-1, 1]) { const u = t / L, ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, l = 10 + hash(n * 50 + k * 2 + s) * 9; if (hash(n * 31 + k * 5 + s * 3) < 0.14) continue; out.push({ x: a[0] + (b[0] - a[0]) * u - uz * s * (2.2 + l / 2), z: a[1] + (b[1] - a[1]) * u + ux * s * (2.2 + l / 2), l, a: Math.atan2(-ux * s, -uz * s), n: n * 100 + k * 2 + s }); } return out; });
function* berths(A, { wide }, list) { for (const q of list) { if (wide.terrain.sea(q.x, q.z)) A.at(q.x, 0.15, q.z, q.a, () => yacht(A, q.l, q.n)); yield; } }
function pontoons(A, ctx) {
  const run = ([a, b], w) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); A.at(a[0], 0, a[1], Math.atan2(a[1] - b[1], b[0] - a[0]), () => { A.box('plain', 0, 0.35, -w / 2, L, 0.85, w / 2, '#a98c6d'); for (let x = 6; x < L; x += 14) { A.cbox('metal_', x, 0.85, w / 2 - 0.3, 0.2, 1.1, 0.2, '#e8e8e4'); A.cbox('concrete_', x + 5, -1, -w / 2 - 0.2, 0.4, 3.2, 0.4, '#8f8b82'); } }); };
  for (const p of PIERS) run(p, 2.6); for (const p of HEADS) run(p, 3);
  const [x, z] = [-768, -767], y = Math.max(0.5, ctx.wide.terrain.at(x, z)); A.at(x, y, z, Math.PI + 0.75, () => { for (const u of [-3, 3]) A.cbox('metal', u, 0, 0, 0.2, 2.6, 0.2, '#ddd'); board(A, ctx, 'zaitunay', 0, 1.7, 0.9, 0.2); });
}

const one = (id, name, x, z, r, replaces, build) => ({ id, name, at: geo(x, z), r, replaces, build });
export const sites = [
  one('port-silos', 'Beirut port silos', 1121, -599, 40, [1246767717], silos),
  ...spread('port-cranes', 'Container terminal', CRANES, cranes), ...spread('port-yard', 'Container yard', YARD, yard), one('port-ship', 'Container terminal', SHIP.x, SHIP.z, 80, [], ship),
  { ...one('forum', 'Forum de Beyrouth', 2738, -330, 60, [26588989], forum), preload: () => { signs(); } },
  one('holiday-inn', 'Holiday Inn', -1023, -480, 45, [31306327], holiday), one('phoenicia', 'Phoenicia Hotel', -1040, -580, 60, [548110839], phoenicia), one('saint-georges', 'Saint-Georges Hotel', -1056, -794, 35, [31306326, 548110833, 548110834], georges),
  one('platinum', 'Platinum Tower', -892, -593, 35, [478886809], platinum), one('four-seasons', 'Four Seasons Hotel', -628, -732, 30, [275159741], seasons), one('monroe', 'Hotel Monroe', -924, -589, 25, [544285930], monroe),
  one('waterfront-halls', 'Beirut Waterfront', 340, -1180, 60, [571333494, 855465671], arena),
  ...spread('zaitunay-walk', 'Zaitunay Bay', DECK, promenade), one('zaitunay-food', 'Zaitunay Bay', -780, -735, 110, FOOD, food), one('zaitunay-pontoons', 'Zaitunay Bay marina', -790, -800, 120, [], pontoons), ...spread('zaitunay-yachts', 'Zaitunay Bay marina', BERTHS, berths),
];
