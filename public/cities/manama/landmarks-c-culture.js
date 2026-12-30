// Three more: Bait Al Quran in Hoora, the Isa Cultural Centre beside the great mosque, and what the street shows of Gudaibiya Palace: its wall and a gate.
// Outlines from the map, heights and forms from street photos. The carved bands of Bait Al Quran hold scripture. No writing is imitated: here they carry star ornament, plainly a pattern.
import { Matrix4 } from 'three';
import { hash } from '../../world.js';
import { Arch, sides, prism, finish, solid, low, box4, spot, placed, skin, lettering } from './landmarks-c-kit.js';
const start = (ctx, a) => { const A = new Arch(); A.m.makeRotationY(a).setPosition(ctx.x, ctx.y, ctx.z); return A; };

/** One tree, planted with the square's own ones. The street layer plants a mapped row of two points in its middle and draws the kind from the first coordinate, so the points lie a metre or so to both sides, where the wanted kind comes up. */
function tree(tile, [x, z], broad) { for (let k = 0; k < 9; k++) { const d = (k % 2 ? -1 : 1) * (0.4 + k / 2); if ((hash(Math.round(x + d) + 77) > 0.7) === broad) { tile.things.push({ kind: 'tree_row', line: [[x + d, z], [x - d, z]] }); return; } } }
/** Trees along a wall, `off` metres to its right hand side. */
function rowOf(ctx, line, off, gap, broad, id = 'a') { if (ctx.tile.things['row' + id]) return; ctx.tile.things['row' + id] = true; for (let i = 0; i + 1 < line.length; i++) { const [p, q] = [line[i], line[i + 1]], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(L / gap); for (let k = 0; k < n; k++) { const u = (k + 0.5) / n; tree(ctx.tile, [p[0] + (q[0] - p[0]) * u + (q[1] - p[1]) / L * off, p[1] + (q[1] - p[1]) * u - (q[0] - p[0]) / L * off], broad); } } }
/** The underside of a slab, seen from below: prism() draws no floor. */
const under = (A, pts, y, tint) => { const m = A.m.clone(); A.m.multiply(new Matrix4().makeRotationX(Math.PI / 2)); A.face('trim', pts, [], -y, tint); A.m.copy(m); };
// ---- Bait Al Quran: two smooth sandstone blocks with rounded corners, the lower one hanging over a glass hall, and a slim old-style minaret ----
const TQ = 33.8 * Math.PI / 180, SAND = '#dccdac', SAND2 = '#cfbf9c';
const round = (x0, z0, x1, z1, r, n = 6) => [[x1 - r, z1 - r, 0], [x0 + r, z1 - r, 1], [x0 + r, z0 + r, 2], [x1 - r, z0 + r, 3]].flatMap(([x, z, q]) => Array.from({ length: n + 1 }, (_, i) => { const a = (q + i / n) * Math.PI / 2; return [x + Math.cos(a) * r, z + Math.sin(a) * r]; }));
const LOW = round(-23.5, -10, 19.5, 26.2, 5), BACKQ = round(-19.8, -24.4, 12, 6, 4), HIGH = round(10, -24.4, 31, 23.6, 4.5), IN = box4(-15.5, 17.5, 16.2, 21.5);
function quranMass(A, base, lean) {
  const S = (pts, y0, y1, t = SAND) => { skin(A, 'concrete', pts, y0, y1, 4, 4, t, { smooth: true, fit: false }); };
  S(BACKQ, base, 12.5, SAND2); S(HIGH, base, 18.2);
  if (lean) S(LOW, base, 13.6); else { S(LOW, 7.4, 13.6); under(A, LOW, 7.4, '#e6dcc6'); // its underside, over the entrance
    S(round(-23.5, -10, 19.5, 17.5, 2), base, 7.4); for (const [x0, x1] of [[-23.5, -15.5], [16.2, 19.5]]) prism(A, 'concrete', box4(x0, 17, x1, 26.2 - (x0 < 0 ? 4 : 0.4)), base, 7.4, SAND); }
  A.at(8, 0, -13, 0, () => { const n = lean ? 8 : 16; A.lathe('concrete', [[2, base], [1.9, 14], [1.62, 28.4], [2, 29], [2.5, 29.6], [2.5, 30.8], [2.3, 30.8], [2.3, 29.8], [1.5, 29.8], [1.5, 33.4], [1.75, 33.7], [1.4, 34.2], [1.1, 35.6], [0.1, 38]], n, SAND2); });
}
function* quran(_, ctx) {
  const A = start(ctx, TQ), base = low(ctx, TQ, box4(-23, -24, 30, 26)) - ctx.y - 0.3; quranMass(A, base); yield;
  // Joints of the cladding, and on the hanging block its two carved bands, with stars instead of the verses.
  for (const [r, y0, y1, k] of [[LOW, 7.4, 13.6, 2], [HIGH, 0, 18.2, 2.6], [BACKQ, 0, 12.5, 2.6]]) for (let y = y0 + k; y < y1 - 0.5; y += k) A.sweep('trim_', r, [[0.012, y - 0.03], [0.012, y + 0.03]], '#a68f63');
  A.at(0, 0, 26.2, 0, () => { for (const y of [9.75, 11.65]) { const n = 26; A.quad('relief', [-18.4, y, 0.06], [14.4, y, 0.06], [14.4, y + 1.26, 0.06], [-18.4, y + 1.26, 0.06], '#f6ecd2', null, [[0, 0], [n / 0.3, 0], [n / 0.3, 1 / 0.3], [0, 1 / 0.3]]); for (const q of [-0.12, 1.26]) A.box('trim_', -18.5, y + q, 0, 14.5, y + q + 0.12, 0.16, SAND, false); } }); yield;
  if (!ctx.tile.things.quranPalms) { const P = placed(ctx, TQ); ctx.tile.things.quranPalms = true; for (const u of [-24, -14, -4, 18, 27]) tree(ctx.tile, P([u, 29.6]), false); }
  // The glass hall behind round white columns, up a flight of steps, with a golden door frame.
  A.box('trim', -15.5, base, 17.5, 16.2, 1.4, 24.2, '#d9d0bc', false); for (let k = 0; k < 6; k++) A.box('trim', 3, base, 24.2 + k * 0.42, 13, 1.4 - (k + 1) * 0.22, 24.2 + (k + 1) * 0.42, '#e3dac6', false);
  A.quad('glass', [-15.5, 1.4, 21.5], [16.2, 1.4, 21.5], [16.2, 7.4, 21.5], [-15.5, 7.4, 21.5], '#a9c4c0'); for (let k = 0; k <= 12; k++) { const x = -15.5 + k * 31.7 / 12; A.box('frame_', x - 0.03, 1.4, 21.5, x + 0.03, 7.4, 21.56, '#d5ddd8', false); } for (const x of [-9, -2.5, 4, 10.5]) A.at(x, 0, 20.2, 0, () => A.lathe('trim', [[0.42, 1.4], [0.42, 7.4]], 12, '#e9e6dc'));
  A.box('frame', 5, 1.4, 21.5, 11, 4.9, 21.75, '#a9813c'); A.box('dark', 5.3, 1.4, 21.6, 10.7, 4.6, 21.78, '#6d665a'); yield;
  lettering(ctx, TQ, [25.2, 5, 23.75], 0, 5.4, 'بيت القرآن', 'BEIT AL QURAN', '#7a6234'); finish(A, ctx); solid(ctx, TQ, box4(-23.4, -24.3, 31, 23.8), 12);
}
const quranFar = (_, ctx) => { const A = start(ctx, TQ); quranMass(A, -1, true); finish(A, ctx); };

// ---- Isa Cultural Centre: a long cream library; to the north a round front of tall columns carries five open shells ----
const CR = '#ecdfbf', CR2 = '#f3e9cf', LOBES = [[-32.6, -65.8, -0.52], [-17.2, -73.6, -0.24], [0, -76.6, 0], [17.1, -73.4, 0.24], [32.4, -65.4, 0.52]];
/** One shell: a pointed arch that leans out, tapering back to the roof like a scoop, with a carved screen inside. */
function shell(A, lean) {
  const n = lean ? 6 : 12, m = lean ? 1 : 4, W = 7.9, H = 9.2, p = (i, j) => { const a = Math.PI * i / n, t = j / m, k = 1 - 0.72 * t ** 1.4, x = Math.cos(a) * W * k, y = Math.sin(a) ** 0.85 * H * (1 - 0.94 * t ** 1.5); return [x, y, 3 + y * 0.42 * (1 - t) - t * 15]; };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) A.quad('egg', p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), CR2); if (lean) return;
  for (let i = 0; i < n; i++) { const q = (v, f) => [v[0] * f, v[1] * f, v[2] + 0.12], a = p(i, 0), b = p(i + 1, 0); A.quad('trim', q(a, 0.93), q(a, 1.02), q(b, 1.02), q(b, 0.93), CR2); }
  const s = []; for (let i = 0; i <= n; i++) { const v = p(i, 0); s.push([v[0] * 0.86, v[1] * 0.84]); } A.at(0, 0, -0.4, 0, () => { A.face('relief', s, [], 0, '#f0e6cc'); });
}
function isaMass(A, base, lean) {
  prism(A, 'trim', [[-65, -33.5], [-46, -33.5], [-46, -39], [-40, -39], [-40, -58], [-28, -67], [-14, -72], [0, -73.5], [14, -72], [28, -67], [40, -58], [40, -40], [46.6, -40], [46.6, -34], [66.6, -34], [66.6, -7], [-65, -7]].map(([x, z]) => (z < -45 ? [x * 0.88, z + 5] : [x, z])), base, 11, CR, '#cdbf9c');
  prism(A, 'trim', box4(-26, 4.6, 25, 26), base, 15, CR, '#cdbf9c'); for (const s of [-1, 1]) prism(A, 'trim', [[s * 25.5, 26], [s * 43, 36.6], [s * 32.6, 54.6], [s * 11.4, 44.2], [s * 0.2, 44.2], [s * 0.2, 26]], base, 13, CR, '#cdbf9c'); prism(A, 'trim', box4(-11.3, 44.2, 10.4, 50), base, 15, CR2, '#cdbf9c');
  A.box('trim', -26, 5.2, -7, 25, 11, 4.6, CR); // over the drive, which passes under the house
  const ring = LOBES.map(([x, z]) => [x, z]), band = [[-41, -57], ...ring, [41, -57]], inner = band.map(([x, z]) => [x * 0.72, z + 12]).reverse(); prism(A, 'trim', [...band, ...inner], 10.6, 12.6, CR2, '#d8cba9'); under(A, [...band, ...inner], 10.6, '#ddd1b2');
  for (const [x, z, a] of LOBES) A.at(x, 12.6, z, Math.PI - a, () => shell(A, lean));
}
function* isa(_, ctx) {
  const A = start(ctx, 0), base = low(ctx, 0, box4(-60, -80, 60, 50)) - ctx.y - 0.3; isaMass(A, base); yield;
  // The tall columns under the shells, two rows of round-headed windows behind them.
  const cols = [[-41, -57], [-39, -62], ...LOBES.slice(0, 4).flatMap(([x, z], i) => { const q = LOBES[i + 1]; return [[x, z], [(x + q[0]) / 2, (z + q[1]) / 2]]; }), LOBES[4], [39, -62], [41, -57]]; for (const [x, z] of cols) A.at(x, 0, z + 0.9, 0, () => A.lathe('trim', [[0.85, base], [0.85, 0.5], [0.62, 0.9], [0.56, 9.2], [0.9, 10], [0.95, 10.6]], 12, CR2)); yield;
  const win = (L, y, n, h, w) => Array.from({ length: n }, (_, k) => [(k + 0.5) * L / n, y, w, h]), glaze = (L, list) => { for (const [x, y, w, h] of list) { A.box('trim_', x - w / 2 - 0.25, y - 0.25, 0, x + w / 2 + 0.25, y + h + 0.3, 0.12, CR2, false); A.face('glass', [[x - w / 2, y], [x + w / 2, y], ...Array.from({ length: 7 }, (_, i) => [x + Math.cos(Math.PI * i / 6) * w / 2, y + h - w / 2 + Math.sin(Math.PI * i / 6) * w / 2])], [], 0.14, '#7d8f94'); } };
  for (const [x, z, a, L, n] of [[-65, -33.5, Math.PI, 0, 0], [-65, -7, 0, 38, 7], [28, -7, 0, 38, 7], [-65, -33.5, -Math.PI / 2, 26, 5], [66.6, -7, Math.PI / 2, 26, 5], [-46, -33.5, Math.PI, 19, 3], [66.6, -34, Math.PI, 19, 3], [-35, -48, -Math.PI / 2, 0, 0]]) if (n) A.at(x, 0, z, a, () => glaze(L, [...win(L, 1.2, n, 3.6, 1.7), ...win(L, 6.2, n, 3.2, 1.7)])); yield;
  { const f = [[35.2, -53], [24.6, -62], [12.3, -67], [0, -68.5], [-12.3, -67], [-24.6, -62], [-35.2, -53]]; for (let i = 0; i < 6; i++) { const [p, q] = [f[i], f[i + 1]], L = Math.hypot(q[0] - p[0], q[1] - p[1]); A.at(p[0], 0, p[1], -Math.atan2(q[1] - p[1], q[0] - p[0]), () => glaze(L, [...win(L, 1.2, 3, 3.6, 1.7), ...win(L, 6.2, 3, 3.2, 1.7)])); } } yield;
  // South porch with one great arch, and the two covered drives that swing round to it.
  A.at(-11.3, 0, 50, 0, () => { A.box('dark', 7.2, 0.3, 0, 14.5, 7, 0.02, '#8f8573', false); A.wall('trim', 0, 21.7, base, 15, [{ kind: 'round', x: 10.85, y: 0.3, w: 9, h: 11, depth: 0.4, fill: 'glass', bars: [6, 5], fillTint: '#8fa0a3' }, ...[2.9, 18.8].map((x) => ({ kind: 'round', x, y: 1.5, w: 2.2, h: 8.5, depth: 0.35, fill: 'screen', fillTint: '#dccfa9' }))], { tint: CR2, z: 0.45 }); });
  for (const s of [-1, 1]) { const arm = [[-51.4, 69.8], [-62.2, 69.9], [-60.8, 24.1], [-59, 14.3], [-56.6, 6.7], [-57, -7], [-26.1, -7], [-26.1, 3], [-34.9, 4.8], [-42.4, 9.6], [-47.7, 16.8], [-50, 25.5], [-50.3, 33.5]].map(([x, z]) => [x * -s, z]); prism(A, 'trim', arm, 5.2, 6.1, CR2, '#d8cba9'); under(A, arm, 5.2, '#cfc3a4'); for (const z of [68, 58, 48, 38, 28]) for (const x of [51.6, 60]) A.cbox('trim', s * (x + (z < 40 ? 0.2 : 0)), base, z, 0.7, 5.2 - base, 0.7, CR); } yield;
  for (const r of [box4(-65, -33.5, 66.6, -7), box4(-26, 4.6, 25, 26)]) sides(A, r, 0, (L) => A.box('trim_', 0, r[0][1] < 0 ? 10.4 : 14.4, 0, L, r[0][1] < 0 ? 11 : 15, 0.3, CR2, false));
  lettering(ctx, 0, [-0.4, 13.4, 50.6], 0, 8.4, 'مركز عيسى الثقافي', 'ISA CULTURAL CENTRE', '#7a6234'); finish(A, ctx);
  for (const r of [box4(-65, -33.5, 66.6, -7), [[-35, -33], [-35, -53], [-12, -67], [12, -67], [35, -53], [35, -33]], box4(-26, 4.6, 25, 26), [[-43, 36.6], [-25.5, 26], [25.5, 26], [43, 36.6], [32.6, 54.6], [11.4, 50.4], [-11.4, 50.4], [-32.6, 54.6]]]) solid(ctx, 0, r, 11); for (const [x, z] of cols) solid(ctx, 0, box4(x - 0.6, z + 0.3, x + 0.6, z + 1.5), 10);
}
const isaFar = (_, ctx) => { const A = start(ctx, 0); isaMass(A, -1, true); finish(A, ctx); };

// ---- Gudaibiya Palace, from outside only --------------------------------------------------------------------------------------------------
// Along Bani Otbah Avenue: pale piers with ball lanterns and rows of small arches filled with dark grilles. Along Al Fatih Highway: a plain white wall with panels.
const AVENUE = [[1507, 1798], [1528, 1839], [1548, 1869], [1561, 1886], [1576, 1896], [1602, 1913], [1627, 1921], [1650, 1925], [1674, 1925], [1751, 1917]], AVENUE2 = [[1782, 1914], [1878, 1897]], HIGHWAY = [[1934, 1896], [2050, 1891], [2088, 1846], [2090, 1749], [2116, 1547], [2122, 1507]], GATE = [[1751, 1917], [1760, 1904], [1770, 1900], [1778, 1905], [1782, 1914]];
const PINK = '#ece4d3', WHITE = '#efece4';
/** Old broad fig trees stand on the pavement right before the wall. Every square plants those that fall into it, so the four squares along the avenue all ask for the whole row. The mapped wall on this line is left out: ours stands there. */
function ficus(ctx) { rowOf(ctx, AVENUE, -1.9, 7.5, true); rowOf(ctx, AVENUE2, -1.9, 7.5, true, 'b'); const near = ([x, z]) => AVENUE.some((p) => Math.hypot(p[0] - x, p[1] - z) < 1.5); for (const q of ctx.tile.things) if (q.kind === 'barrier:wall' && q.line?.filter(near).length > 3) q.kind = 'hand-made wall'; }
function* palaceWall(_, ctx, west) {
  const A = new Arch(), Y = (x, z) => ctx.wide.terrain.at(x, z), run = function* (line, piece, fn) { for (let i = 0; i + 1 < line.length; i++) { const p = line[i], q = line[i + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / piece)); for (let k = 0; k < n; k++) { const a = [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n], b = [p[0] + (q[0] - p[0]) * (k + 1) / n, p[1] + (q[1] - p[1]) * (k + 1) / n], y = Math.min(Y(...a), Y(...b)); A.at(a[0], y, a[1], -Math.atan2(b[1] - a[1], b[0] - a[0]), () => fn(L / n, k)); if (k % 3 === 2) yield; } ctx.wall?.(p, q, 3); } };
  const pier = (x, h, w, tint, ball) => { A.box('trim', x - w, -0.4, -w, x + w, h, w, tint, false); A.box('trim_', x - w - 0.12, h, -w - 0.12, x + w + 0.12, h + 0.2, w + 0.12, tint); A.box('trim_', x - w - 0.08, -0.4, -w - 0.08, x + w + 0.08, 0.45, w + 0.08, tint, false); if (ball) A.at(x, h + 0.2, 0, 0, () => A.lathe('plain_', [[0.1, 0], [0.12, 0.15], [0.32, 0.32], [0.36, 0.5], [0.28, 0.72], [0.05, 0.86]], 6, '#cdb98e')); };
  const arches = (L) => { pier(0, 2.75, 0.5, PINK, true); const n = Math.max(2, Math.round((L - 0.9) / 1.15)), s = (L - 0.84) / n, xs = Array.from({ length: n }, (_, k) => 0.42 + (k + 0.5) * s);
    A.wall('trim', 0.42, L - 0.42, -0.4, 2.3, xs.map((x) => ({ kind: 'round', x, y: 0.75, w: s * 0.68, h: 1.3, depth: 0.1, fill: 'trim', fillTint: '#c4b9a3', n: 4 })), { tint: PINK, z: 0.4 }); // plain towards the garden, where nobody goes
    A.quad('trim', [L - 0.42, -0.4, -0.4], [0.42, -0.4, -0.4], [0.42, 2.3, -0.4], [L - 0.42, 2.3, -0.4], PINK); A.box('trim_', 0.4, 2.3, -0.48, L - 0.4, 2.46, 0.48, PINK, false); };
  const panels = (L) => { pier(0, 2.8, 0.42, WHITE); A.box('trim', 0.3, -0.4, -0.36, L - 0.3, 2.5, 0.36, WHITE, false); A.box('trim_', 0.3, 2.5, -0.44, L - 0.3, 2.66, 0.44, '#d9d2c4'); for (const f of [1]) for (let k = 0; k < 3; k++) { const s = (L - 1) / 3, x = 0.5 + k * s, z = f * 0.37; A.box('trim_', x + 0.12, 0.5, Math.min(z, z + f * 0.05), x + s - 0.12, 2.2, Math.max(z, z + f * 0.05), '#f7f5ef'); } };
  const flowers = (line) => { for (let i = 0; i + 1 < line.length; i++) { const p = line[i], q = line[i + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let k = 0; k < L / 27; k++) A.at(p[0], Y(...p), p[1], -Math.atan2(q[1] - p[1], q[0] - p[0]), () => { const x0 = 6 + k * 27 + hash(i * 9 + k) * 9; for (let m = 0; m < 260 && x0 < L - 5; m++) { const h = (n) => hash(m * 13 + n + k * 101 + i * 997), x = x0 + (h(1) + h(6) - 1) * 1.9, y = 1.95 + h(2) * 0.95 - Math.abs(x - x0) * 0.2, z = 0.42 + h(3) * 0.4, s = 0.1 + h(4) * 0.1, a = (h(5) - 0.5) * 2.2; A.tri('plain_', [x - s * Math.cos(a), y - s, z], [x + s * Math.cos(a), y - s * 0.6, z + s * Math.sin(a)], [x, y + s, z + 0.1], ['#c2417f', '#d8629a', '#4f6b35', '#a93370'][m % 4]); } }); } };
  ficus(ctx); if (west) { yield* run(AVENUE, 6.4, arches); flowers(AVENUE.slice(-2)); yield; return finish(A, ctx); }
  flowers(AVENUE2); yield* run(AVENUE2, 6.4, arches); yield; yield* run(HIGHWAY, 5.2, panels); yield; yield* run([[1878, 1897], [1881, 1879], [1934, 1896]], 5.2, panels); yield;
  // The gate, set back in a half circle of wall and shut: two tall posts, dark iron leaves with a gold line.
  yield* run(GATE.slice(0, 2), 5.2, arches); yield* run(GATE.slice(3), 5.2, arches); const [p, q] = [GATE[1], GATE[3]], L = Math.hypot(q[0] - p[0], q[1] - p[1]); ctx.wall?.(p, q, 4); A.at(p[0], Y(...GATE[2]), p[1], -Math.atan2(q[1] - p[1], q[0] - p[0]), () => { for (const x of [0, L]) pier(x, 4.6, 0.75, PINK, true); for (const x of [L * 0.24, L * 0.76]) pier(x, 3.6, 0.45, PINK, true); for (const [a, b] of [[0.8, L * 0.24 - 0.5], [L * 0.24 + 0.5, L * 0.76 - 0.5], [L * 0.76 + 0.5, L - 0.8]]) { A.railing(a, b, 0.15, 0, 3, 0.16); for (const y of [1.1, 2.7]) A.box('metal_', a, y, -0.05, b, y + 0.1, 0.05, '#b8934a'); } });
  yield; finish(A, ctx);
}

export const sites = [
  { id: 'bait-al-quran', name: 'Bait Al Quran', at: spot(1591, -638), r: 34, replaces: [28657149], build: quran, far: quranFar },
  { id: 'isa-cultural-centre', name: 'Isa Cultural Centre', at: spot(2384, 1520), r: 60, replaces: [175305770, 1574428295], build: isa, far: isaFar },
  { id: 'gudaibiya-palace', name: 'Gudaibiya Palace gate', at: spot(1770, 1912), r: 16, replaces: [], build: (A, ctx) => palaceWall(A, ctx, false) },
  // The same name, so that the map shows one sight: the wall west of the gate, and the trees that lie in the next squares.
  { id: 'gudaibiya-palace-west', name: 'Gudaibiya Palace gate', at: spot(1560, 1880), r: 4, replaces: [], build: (A, ctx) => palaceWall(A, ctx, true) },
  { id: 'gudaibiya-palace-trees', name: 'Gudaibiya Palace gate', at: spot(1655, 1932), r: 1, replaces: [], build(A, ctx) { ficus(ctx); } },
  { id: 'gudaibiya-palace-trees-2', name: 'Gudaibiya Palace gate', at: spot(1715, 1932), r: 1, replaces: [], build(A, ctx) { ficus(ctx); } },
];
