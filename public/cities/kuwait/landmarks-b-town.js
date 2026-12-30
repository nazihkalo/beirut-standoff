// Smaller sights of the middle: Mubarakiya School, the stock exchange, the old National Library building and Safat Square. Outlines from the map.
import { beam, board, closeOff, edges, geo, low, own, outward, pave, Q } from './landmarks-b-kit.js';
import { bollards, near } from './landmarks-ground.js';
const lid = (A, m, pts, y, t) => { const r = outward(pts); A.turned(() => A.face(m, r.map((p) => [p[0], -p[1]]), [], y, t)); };

// ---------- Mubarakiya School, the first regular school of the country (1911), now a museum. No photo of it could be placed for certain: a plain sand-coloured house with arches. ----------
const SCHOOL = [[-379.7, -56.6], [-367.3, -39.8], [-361.7, -22.4], [-351.3, -26.2], [-352.1, -29.6], [-308.4, -43.6], [-317.3, -62.2], [-314.4, -66.4], [-315.6, -71.6], [-318, -73.6], [-324.1, -74], [-334.7, -87.4], [-368.9, -61], [-372.1, -63.2]];
// ---------- Saud Bin Abdulaziz Street between the school and the souq: dark lamps with three lanterns on both sides and black bollards along the kerbs, as in a street photo ----------
const STREET = [[-323.3, 73.9], [-328.2, 70.2], [-335.3, 61.9], [-338.5, 56.5], [-363.3, 6.2], [-379.2, -25.8], [-397.6, -62.4], [-408.3, -83.5], [-411.2, -93.3]], CROSS = [[[-316, 75], [-282, 59.6]], [[-407.7, -115.9], [-358.7, -141.9]], [[-407.7, -115.9], [-476, -84.3]]];
/** The street moved sideways by `d` metres. */
const beside = (d) => STREET.map((p, i) => { const a = STREET[Math.max(0, i - 1)], b = STREET[Math.min(STREET.length - 1, i + 1)], u = b[0] - a[0], v = b[1] - a[1], l = Math.hypot(u, v); return [p[0] - v / l * d, p[1] + u / l * d]; });
function* spots(line, gap, from) { let left = from; for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); while (left < L) { yield [a[0] + (b[0] - a[0]) * left / L, a[1] + (b[1] - a[1]) * left / L]; left += gap; } left -= L; } }
function lantern(A, x, y, z) { const I = '#23211f'; A.at(x, y, z, 0, () => { A.lathe('plain_', [[0.05, -0.12], [0.13, 0]], 6, I, { smooth: false }); A.lathe('kwGlow_', [[0.12, 0], [0.19, 0.36]], 6, '#fff1d2', { smooth: false }); A.lathe('plain_', [[0.24, 0.36], [0.16, 0.5], [0.03, 0.62], [0, 0.72]], 6, I, { smooth: false }); }); }
function lamps(A, ctx) {
  const T = ctx.wide.terrain, I = '#23211f'; for (const s of [-1, 1]) for (const [x, z] of spots(beside(s * 5.3), 14, s > 0 ? 5 : 12)) { if (CROSS.some((c) => near(x, z, c) < 9)) continue; A.at(x, T.at(x, z), z, 0.46, () => {
    A.lathe('plain', [[0.26, -0.2], [0.26, 0.3], [0.15, 0.42], [0.12, 0.95], [0.16, 1.02], [0.065, 1.15], [0.05, 3.5], [0.09, 3.56], [0.04, 3.66], [0.035, 4.15]], 8, I); for (const q of [-1, 1]) { A.box('plain_', q > 0 ? 0 : -0.55, 3.4, -0.025, q > 0 ? 0.55 : 0, 3.45, 0.025, I); beam(A, 'plain_', [q * 0.05, 3.05, 0], [q * 0.5, 3.42, 0], 0.035, I); lantern(A, q * 0.55, 3.55, 0); } lantern(A, 0, 4.25, 0); });
    ctx.wall([x - 0.2, z - 0.2], [x + 0.2, z + 0.2], 3); ctx.wall([x - 0.2, z + 0.2], [x + 0.2, z - 0.2], 3); }
}
/** The posts belong to the street layer, square by square: the school asks for the northern part, the souq for the southern one. */
export const posts = (ctx, north) => bollards(ctx, 'saud-street', [-1, 1].map((s) => { const l = beside(s * 4.95), k = 4, a = l[k], b = l[k + 1], t = -a[1] / (b[1] - a[1]), m = [a[0] + (b[0] - a[0]) * t, 0]; return north ? [[m[0], -1], ...l.slice(k + 1)] : [...l.slice(1, k + 1), [m[0], 1]]; }));
function* buildSchool(A, ctx) {
  lamps(A, ctx); posts(ctx, true); yield;
  own(ctx); const y = low(ctx.wide, SCHOOL) + 0.2, C = '#dcc598';
  yield* edges(A, SCHOOL, (L) => { const n = L < 4 ? 0 : Math.max(1, Math.round(L / 3.6)), s = L / (n || 1); if (!n) Q(A, 'trim', 0, y - 1.5, L, y + 7.4, 0, C); else A.wall('trim', 0, L, y - 1.5, y + 7.4, Array.from({ length: n }, (_, k) => [{ kind: 'arc', x: (k + 0.5) * s, y: y + (k === n >> 1 ? 0.1 : 0.9), w: 1.7, h: k === n >> 1 ? 3 : 2.3, depth: 0.45, fill: 'plain', fillTint: k === n >> 1 ? '#5f3d27' : '#6d4c34', n: 8 }, { kind: 'rect', x: (k + 0.5) * s, y: y + 4.7, w: 1, h: 1.3, depth: 0.3, bars: [2, 2], lite: true, frameTint: '#5f4230' }]).flat(), { tint: C }); if (n) Q(A, 'concrete', 0.9, y - 1.5, L - 0.9, y + 7, -0.9, '#4a4238'); // or the sun shines through both rows of windows
    A.box('trim', 0, y + 3.85, 0, L, y + 4.05, 0.14, '#ead7af'); A.box('trim', 0, y + 7.1, -0.2, L, y + 7.6, 0.16, '#ead7af'); for (let k = 1; k < n; k += 2) A.box('plain_', k * s - 0.08, y + 6.6, 0, k * s + 0.08, y + 6.76, 0.8, '#5f4230'); if (L > 25) board(A, 'school', L / 2, y + 6.15, 0.75, 0.06); });
  lid(A, 'concrete', SCHOOL, y + 7.1, '#c4b28a'); closeOff(ctx, SCHOOL, 7);
}
export const school = { id: 'kw-mubarakiya-school', name: 'Al Mubarakiya School', at: geo(-344, -52), r: 40, replaces: [154717771], build: buildSchool };

// ---------- the stock exchange: heavy ends of brown polished granite, black glass set back under a deep frame ----------
const EX = [[-182.2, -245.8], [-156.4, -265.3], [-103.1, -196.8], [-148.8, -160.9], [-185.4, -207.8]];
function* buildEx(A, ctx) {
  for (const b of ctx.tile.parts || []) if (b.id === 154718637 && b.h > 30) b.custom = false; // the minaret of Al Abdulrazaq Mosque carries the same number on the map: it stays
  own(ctx); const y = low(ctx.wide, EX), T = 26.6, C = '#4b3a35', D = '#40312c';
  yield* edges(A, EX, (L) => { const e = Math.min(9, L * 0.2), g = 3; Q(A, 'metal', 0, y - 1, e, y + T, 0, C); Q(A, 'metal', L - e, y - 1, L, y + T, 0, C); Q(A, 'metal', e, y + 21, L - e, y + T, 0, C);
    A.quad('metal', [e, y - 1, 0], [e, y - 1, -g], [e, y + 21, -g], [e, y + 21, 0], D); A.quad('metal', [L - e, y - 1, -g], [L - e, y - 1, 0], [L - e, y + 21, 0], [L - e, y + 21, -g], D); A.quad('metal', [e, y + 21, 0], [e, y + 21, -g], [L - e, y + 21, -g], [L - e, y + 21, 0], D);
    Q(A, 'glass', e, y - 1, L - e, y + 21, -g, '#4b5358'); Q(A, 'concrete', e, y - 1, L - e, y + 21, -g - 0.4, '#2c2826'); /* glass throws no shadow, this does */ const n = Math.round((L - 2 * e) / 2.6); for (let k = 1; k < n; k++) A.box('frame_', e + k * (L - 2 * e) / n - 0.05, y, -g, e + k * (L - 2 * e) / n + 0.05, y + 21, -g + 0.15, '#3a3634', false); for (let f = 1; f < 6; f++) A.box('frame_', e, y + f * 3.6 - 0.35, -g, L - e, y + f * 3.6, -g + 0.12, '#3a3634');
    for (const c of [e / 2, L - e / 2]) for (let f = 0; f < 5; f++) for (const s of [-0.6, 0.6]) Q(A, 'dark', c + s - 0.22, y + 4 + f * 3.8, c + s + 0.22, y + 6 + f * 3.8, 0.03, '#fff');
    if (L > 50) { board(A, 'bourse', L / 2, y + 23.4, 1.9, 0.06); board(A, 'bourseEn', L / 2, y + 21.7, 1.4, 0.06); } });
  lid(A, 'concrete', EX, y + T - 0.4, '#8d817a'); const u = [0.614, 0.789], v = [-0.789, 0.614], c = [-146, -212]; for (let k = -2; k <= 2; k++) A.at(c[0] + u[0] * k * 13, y + T - 0.4, c[1] + u[1] * k * 13, Math.atan2(-v[1], v[0]), () => { A.quad('glass', [-16, 0, 3], [16, 0, 3], [16, 3, 0], [-16, 3, 0], '#8fa5aa'); A.quad('glass', [16, 0, -3], [-16, 0, -3], [-16, 3, 0], [16, 3, 0], '#8fa5aa'); for (const s of [-1, 1]) { const t = [[-0, 0, 3], [0, 0, -3], [0, 3, 0]].map((p) => [s * 16, p[1], p[2]]); if (s < 0) t.reverse(); A.tri('frame', ...t, '#7a6a62'); } });
  closeOff(ctx, EX, 26);
}
export const bourse = { id: 'kw-stock-exchange', name: 'Boursa Kuwait', at: geo(-146, -212), r: 58, replaces: [154718637], build: buildEx };

// ---------- National Library: beige stone with small square windows, dark green glass between broad pale piers on the west, a round hall in front, and the tall glass entrance between two stone cheeks on the south-west (street photos, mapillary) ----------
const LIB = [[-872.4, 81.2], [-872.5, 69], [-876.5, 56.2], [-880.5, 46.8], [-847.7, 17.1], [-801.8, 61.8], [-824.8, 84.2], [-828.8, 80.2], [-834.7, 85.8], [-826.2, 94.6], [-802.8, 119.3], [-809.8, 126.1], [-803, 133.3], [-814.2, 143.9], [-810.4, 148.1], [-819.2, 157.1], [-825.2, 155.1], [-844.1, 172.5], [-876.1, 147.7], [-878.1, 153.5], [-884.1, 161.3], [-901.5, 141.1], [-894.7, 134.9], [-884.5, 122.9], [-875.9, 104.4], [-872.4, 93.3]], DRUM = [-885, 87.3];
/** The entrance: green glass that leans back a little more with every storey, two stone cheeks beside it, a flat canopy, steps, and a low wall with the name. x runs along the wall from 0 to L, z = 0 is the map's outline. */
function entrance(A, ctx, L, y) {
  const H = 24.5, w = 3.4, N = 8, S = '#d9c4a4', z = (h) => 4.8 * (1 - Math.max(0, h) / H) ** 1.35 + 0.2, lv = Array.from({ length: N + 1 }, (_, k) => k / N * H), back = -11;
  for (let k = 0; k < N; k++) { const a = k ? lv[k] : -1.5, b = lv[k + 1], za = z(a), zb = z(b); for (const [x0, x1] of [[0, w], [L - w, L]]) { A.quad('trim', [x0, y + a, za], [x1, y + a, za], [x1, y + b, zb], [x0, y + b, zb], S); A.quad('trim', [x1, y + a, za], [x1, y + a, back], [x1, y + b, back], [x1, y + b, zb], S); A.quad('trim', [x0, y + a, back], [x0, y + a, za], [x0, y + b, zb], [x0, y + b, back], S); }
    A.quad('kwSea', [w, y + a, za - 1.6], [L - w, y + a, za - 1.6], [L - w, y + b, zb - 1.6], [w, y + b, zb - 1.6], k % 2 ? '#47705f' : '#4d7867');
    for (const h of [a + 1.3, a + 2.8]) if (h > 1) Q(A, 'frame_', w, y + h, L - w, y + h + 0.12, z(h) - 1.48, '#b9cabd'); for (let i = 1; i < 9; i++) { const x = w + i * (L - 2 * w) / 9; A.quad('frame_', [x - 0.06, y + a, za - 1.5], [x + 0.06, y + a, za - 1.5], [x + 0.06, y + b, zb - 1.5], [x - 0.06, y + b, zb - 1.5], '#b9cabd'); } }
  A.quad('trim', [0, y + H, z(H)], [L, y + H, z(H)], [L, y + H, back], [0, y + H, back], '#c8b496'); A.quad('trim', [L, y + 17, back], [0, y + 17, back], [0, y + H, back], [L, y + H, back], S);
  const g = 1.9; A.box('trim', w - 0.5, y + g + 3.4, 2, L - w + 0.5 - 2, y + g + 3.7, 7.6, '#e7e2d4'); for (const x of [w + 2, L / 2, L - w - 3]) A.cbox('metal_', x, y + g, 7, 0.16, 3.4, 0.16, '#b8bcb8'); Q(A, 'dark', L / 2 - 5, y + g, L / 2 + 5, y + g + 2.6, z(3) - 1.44, '#fff');
  for (let k = 0; k < 11; k++) A.box('trim_', -2.5, y - 1, 0, L + 2, y + g - k * 0.17, 9 + k * 0.42, k % 2 ? '#a8876c' : '#b6957a', false);
  A.box('trim', -15, y - 1, 4, -2.5, y + 1.5, 13, '#c2a487'); A.at(-8.8, 0, 13.05, 0, () => board(A, 'library', 0, y + 0.35, 1, 0)); A.box('plain_', -14.6, y + 1.5, 4.4, -2.9, y + 2, 12.6, '#55702f');
  const u = [A.m.elements[0], A.m.elements[2]], v = [A.m.elements[8], A.m.elements[10]], o = [A.m.elements[12], A.m.elements[14]], W = (x, q) => [o[0] + u[0] * x + v[0] * q, o[1] + u[1] * x + v[1] * q]; ctx.libFront = [W(-20, 0), W(-20, 23), W(L + 10, 23), W(L + 10, 2)]; const c = [W(-15, 0), W(-15, 13), W(L + 2, 13), W(L + 2, 0)]; for (let i = 0; i < 3; i++) ctx.wall(c[i], c[i + 1], 2);
}
function* buildLib(A, ctx) {
  own(ctx); const y = low(ctx.wide, LIB), T = 20, C = '#c2a487', P = '#d3b99c';
  yield* edges(A, LIB, (L, i, p, q) => { const west = (p[0] + q[0]) / 2 < -870 && L < 23 && (p[1] + q[1]) / 2 < 135, n = Math.max(1, Math.round(L / 2.9)), s = L / n;
    if (Math.hypot(p[0] + 884.1, p[1] - 161.3) < 1 && Math.hypot(q[0] + 901.5, q[1] - 141.1) < 1 || Math.hypot(q[0] + 884.1, q[1] - 161.3) < 1 && Math.hypot(p[0] + 901.5, p[1] - 141.1) < 1) return entrance(A, ctx, L, y);
    if (west) { const m = Math.max(1, Math.round(L / 5.5)); Q(A, 'kwSea', 0, y - 1, L, y + T, -0.4, '#33564e'); for (let k = 0; k <= m; k++) { const x = Math.min(L - 0.8, Math.max(0.8, k * L / m)); A.box('trim', x - 0.8, y - 1, -0.5, x + 0.8, y + T + 1.4, 1, '#ddcfb2'); } for (let f = 1; f < 10; f++) Q(A, 'frame_', 0, y + f * 2, L, y + f * 2 + 0.12, -0.36, '#6f8a80'); return; }
    if (L < 4) return Q(A, 'trim', 0, y - 1, L, y + T, 0, C); A.wall('trim', 0, L, y - 1, y + T, Array.from({ length: n * 4 }, (_, k) => ({ kind: 'rect', x: ((k % n) + 0.5) * s, y: y + 2.2 + Math.floor(k / n) * 4.2, w: 1.2, h: 1.3, depth: 0.35, bars: [1, 1], lite: true, frameTint: '#4c5a52' })), { tint: C }); Q(A, 'concrete', 0.9, y - 1, L - 0.9, y + T - 0.4, -0.9, '#4a4640'); /* a dark wall behind the windows, or the sun shines through the whole house */ for (let f = 1; f < 5; f++) A.box('trim_', 0, y + f * 4.2, 0, L, y + f * 4.2 + 0.22, 0.1, P, false); if (L > 40) { board(A, 'library', L / 2, y + 18.4, 1.3, 0.06); board(A, 'libraryEn', L / 2, y + 17.2, 1, 0.06); } });
  if (ctx.libFront) yield* pave(A, ctx, ctx.libFront, '#b58d7d');
  lid(A, 'concrete', LIB, y + T - 0.3, '#b3a28e');
  A.at(DRUM[0], y, DRUM[1], 0, () => { A.lathe('trim', [[14, -1], [14, 8]], 32, C); A.lathe('kwSea', [[13.7, 8], [13.7, 10.4]], 32, '#33594f'); A.lathe('trim', [[14, 10.4], [14, 15.4], [13.4, 15.6], [0, 15.7]], 32, P); for (let i = 0; i < 28; i++) A.at(0, 0, 0, i / 28 * 6.2832, () => { A.box('trim_', -0.16, 8, 13.6, 0.16, 10.4, 14, '#ece5d6', false); if (i % 2) Q(A, 'dark', -0.6, 2.4, 0.6, 4, 14.02, '#fff'); }); });
  closeOff(ctx, LIB, 20); closeOff(ctx, Array.from({ length: 12 }, (_, i) => [DRUM[0] + Math.cos(i / 6 * Math.PI) * 14, DRUM[1] + Math.sin(i / 6 * Math.PI) * 14]), 15);
}
export const library = { id: 'kw-national-library', name: 'National Library of Kuwait', at: geo(-851, 95), r: 80, replaces: [154717822], build: buildLib };

// ---------- Safat Square: paving, date palms, low walls to sit on, and two tall yellow sails full of holes beside a flagpole. The sails are in photos from two sides; their height (11 and 14 m) is an estimate ----------
const SAFAT = [[-394, 443], [-318, 401], [-352, 484], [-410, 530], [-441, 517], [-451, 500]];
function* buildSafat(A, ctx) {
  own(ctx); const T = ctx.wide.terrain, c = [-388, 480]; yield* pave(A, ctx, SAFAT, '#c2ae94'); const inner = SAFAT.map((p) => [c[0] + (p[0] - c[0]) * 0.55, c[1] + (p[1] - c[1]) * 0.55]); yield* pave(A, ctx, inner, '#a8836a', { lift: 0.13 });
  for (let i = 0; i < 6; i++) { const p = inner[i], q = inner[(i + 1) % 6], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.floor(L / 11); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t, y = T.at(x, z), a = Math.atan2(p[1] - q[1], q[0] - p[0]), u = [Math.cos(a), -Math.sin(a)]; A.at(x, y, z, a, () => { A.box('trim', -2.6, -0.4, -1, 2.6, 0.55, 1, '#d2bb98'); A.box('trim', -2.75, 0.45, -1.15, 2.75, 0.58, 1.15, '#e2cfae'); A.box('plain', -2.2, 0.58, -0.6, 2.2, 1.05, 0.6, '#4d6b34', false); }); ctx.wall([x - u[0] * 2.7, z - u[1] * 2.7], [x + u[0] * 2.7, z + u[1] * 2.7], 1); const o = [x + (x - c[0]) * 0.28, z + (z - c[1]) * 0.28]; ctx.tile.trees.push(o); } yield; }
  const g = [-362, 470], y = T.at(...g); own(ctx);
  A.at(g[0], y, g[1], 0.35, () => { for (const [x, H, w, turn] of [[-2.6, 14, 4.6, 0.25], [2.2, 10.8, 4, -0.35]]) A.at(x, 0, x > 0 ? 1.6 : 0, turn, () => {
    const N = 11, C = 5, P = (u, h, o = 0) => { const t = h / H, a = (u - 0.5) * 1.5, k = w * (1 - t ** 2.2 * 0.92), s = Math.sin(a) / Math.sin(0.75) / 2; return [s * k + t * t * 1.4, h, Math.cos(a) * 2.2 - 1.6 + o * Math.cos(a)]; };
    for (let k = 0; k < N; k++) for (let i = 0; i < C; i++) { const a = [i / C, k * H / N], b = [(i + 1) / C, (k + 1) * H / N], q = [P(a[0], a[1]), P(b[0], a[1]), P(b[0], b[1]), P(a[0], b[1])]; A.quad('plain', ...q, '#dba53c'); A.quad('plain', q[1], q[0], q[3], q[2], '#c08f34'); if (k < 1 || k > 9) continue; for (const [e, f] of (k + i) % 2 ? [[0.3, 0.3], [0.7, 0.72]] : [[0.68, 0.28], [0.3, 0.7]]) { const m = (r, h, o) => P((i + e + r) / C, (k + f + h) * H / N, o); for (const o of [0.03, -0.03]) { const d = [m(-0.13, 0, o), m(0, -0.12, o), m(0.13, 0, o), m(0, 0.12, o)]; if (o < 0) d.reverse(); A.quad('plain_', ...d, '#5b4420'); } } }
  }); A.lathe('trim', [[3.8, -0.4], [3.8, 0.35], [3.5, 0.45], [0, 0.45]], 20, '#d2bb98'); A.at(-1, 0, -4.4, 0, () => A.lathe('metal', [[0.13, -0.3], [0.1, 9], [0.06, 19], [0, 19.1]], 8, '#d5d8d6')); });
  closeOff(ctx, Array.from({ length: 8 }, (_, i) => [g[0] + Math.cos(i / 4 * Math.PI) * 3.8, g[1] + Math.sin(i / 4 * Math.PI) * 3.8]), 4); yield;
}
export const safat = { id: 'kw-safat-square', name: 'Safat Square', at: geo(-388, 485), r: 9, replaces: [], build: buildSafat };
