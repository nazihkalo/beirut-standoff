// Two hotels and two old merchants' houses of Manama: the Regency, the Gulf Gate, Bait Khalaf and the white house with the long carved balcony beside Bin Khalaf mosque.
import { Arch } from '../../landmarks/arch.js';
import { ll, painted, floor, flip, edges, lid, leaf, hoop, screen, windows, flag } from './landmarks-a-kit.js';

// ---------- the Regency ----------
// A slab of guest floors over a low dark base. Silvery panels and dark window niches change places from floor to floor, brown bands between. Height counted from photos: about 49 m (the map says 65).
const SLAB = [[-190.1, -157.6], [-206.5, -147.3], [-167.2, -83.4], [-151.3, -92.8]], BASE = [[-190.1, -157.6], [-151.9, -96], [-151.4, -92.8], [-167.2, -83.5], [-219.9, -52.2], [-235.2, -78.1], [-206.4, -95.1], [-229.2, -133.2], [-206.4, -147.3]], TOP = 49, LOW = 10.5;
const grid = () => painted('regency', [256, 256], [7.4, 7], (g) => {
  g.fillStyle = '#b9c6d3'; g.fillRect(0, 0, 256, 256); for (const [y, dx] of [[0, 0], [128, 128]]) { g.fillStyle = '#c9d4de'; g.fillRect(0, y, 256, 128); g.fillStyle = '#a9b7c6'; for (const x of [58, 122, 186, 250]) g.fillRect(x, y, 2, 128); for (const o of [-256, 0, 256]) { g.fillStyle = '#23262c'; g.fillRect(dx + 14 + o, y + 14, 100, 96); g.fillStyle = '#8d9aa8'; g.fillRect(dx + 52 + o, y + 14, 24, 96); g.fillStyle = '#a58a76'; g.fillRect(dx + 14 + o, y + 14, 14, 96); } g.fillStyle = '#8b7465'; g.fillRect(0, y + 110, 256, 18); g.fillStyle = '#5f4f46'; g.fillRect(0, y + 124, 256, 4); }
}, { roughness: 0.45 });
function* regency(A, ctx) {
  const T = new Arch(), y = floor(ctx, BASE) + 0.02;
  for (const e of edges(flip(SLAB))) { const L = e.L / 2, long = e.L > 40; A.at(e.x, y, e.z, e.a, () => { T.m = A.m;
    if (long) { T.quad('grid', [-L + 1, LOW, 0], [L - 1, LOW, 0], [L - 1, TOP, 0], [-L + 1, TOP, 0], '#fff'); for (let k = 0; k < 11; k++) A.box('plain_', -L + 1, LOW + k * 3.5, 0, L - 1, LOW + k * 3.5 + 0.48, 0.3, '#8b7465'); for (const s of [-1, 1]) A.box('plain', s < 0 ? -L : L - 1, LOW - 1, -0.6, s < 0 ? -L + 1 : L, TOP + 0.6, 0.4, '#d9dde0'); }
    else { A.quad('plain', [-L, LOW, 0], [L, LOW, 0], [L, TOP, 0], [-L, TOP, 0], '#6b655f'); for (let k = 0; k < 11; k++) for (const s of [-1, 1]) A.box('plain', s < 0 ? -L : 0.6 + (k % 2) * 1.2, LOW + k * 3.5 + 0.3, 0, s < 0 ? -0.6 - (k % 2) * 1.2 : L, LOW + k * 3.5 + 2.9, 0.9, '#e3e6e8'); }
    A.box('plain', -L, TOP, -0.4, L, TOP + 1.1, 0.35, '#8b7465'); }); yield; }
  for (const e of edges(flip(BASE))) { const L = e.L / 2, front = e.nx > 0.7 && e.L > 60; A.at(e.x, y, e.z, e.a, () => {
    if (front) { A.quad('plain', [-L, -1, 0], [L, -1, 0], [L, LOW, 0], [-L, LOW, 0], '#aebccb'); A.box('plain', -L, LOW - 1.7, 0, L, LOW, 0.3, '#5d5750'); const n = 18; for (let i = 0; i < n; i++) { const x = -L + (i + 0.5) * e.L / n; A.quad('glass', [x - 1.3, 4.7, 0.03], [x + 1.3, 4.7, 0.03], [x + 1.3, 7.2, 0.03], [x - 1.3, 7.2, 0.03], '#3a4650'); A.quad('glass', [x - 1.3, 0.8, 0.03], [x + 1.3, 0.8, 0.03], [x + 1.3, 3.6, 0.03], [x - 1.3, 3.6, 0.03], '#2f3a43'); }
      A.box('plain', -8, -0.5, 0, 8, 8.2, 1.2, '#4a4340', false); A.box('plain', -8, 4.9, 0, 8, 6.4, 8.5, '#57504b'); for (const s of [-1, 1]) A.box('plain', s * 7 - 0.6, -0.8, 7, s * 7 + 0.6, 4.9, 8.2, '#4a4340', false); A.quad('glass', [-4, 0, 1.22], [4, 0, 1.22], [4, 4.2, 1.22], [-4, 4.2, 1.22], '#394650'); }
    else { A.quad('plain', [-L, -1, 0], [L, -1, 0], [L, LOW, 0], [-L, LOW, 0], '#6d5a4e'); const n = Math.floor(e.L / 0.7); for (let i = 0; i < n; i++) A.box('plain_', -L + i * 0.7, 0, 0, -L + i * 0.7 + 0.26, LOW - 0.5, 0.16, '#7d685a', false); A.box('plain', -L, LOW - 0.5, -0.3, L, LOW + 0.6, 0.3, '#57504b'); } }); yield; }
  A.at(0, y, 0, 0, () => { lid(A, 'plain', BASE, LOW, '#a9a49b'); lid(A, 'plain', SLAB, TOP, '#a9a49b'); });
  A.at(-178.8, y + TOP, -120.3, -Math.atan2(63.9, 39.3), () => { A.box('plain', -13, 0, -5, 13, 5, 5, '#4f8d8b'); for (const z of [-5.02, 5.02]) A.at(0, 0, z, z > 0 ? 0 : Math.PI, () => { for (let i = 0; i < 8; i++) A.quad('glass', [-12.4 + i * 3.1, 1.4, 0], [-9.8 + i * 3.1, 1.4, 0], [-9.8 + i * 3.1, 4.3, 0], [-12.4 + i * 3.1, 4.3, 0], '#5fa39d'); }); flag(A, 0, 5, 0, 6); }); yield; T.build(ctx.scene, { grid: grid() });
}
function regencyFar(A, ctx) { const T = new Arch(), y = ctx.y; for (const e of edges(flip(SLAB))) { const L = e.L / 2; A.at(e.x, y, e.z, e.a, () => { T.m = A.m; if (e.L > 40) T.quad('grid', [-L, LOW, 0], [L, LOW, 0], [L, TOP, 0], [-L, TOP, 0], '#fff'); else A.quad('plain', [-L, 0, 0], [L, 0, 0], [L, TOP, 0], [-L, TOP, 0], '#c9cdd0'); A.box('plain', -L, TOP, -0.4, L, TOP + 1.1, 0.3, '#8b7465'); }); } A.at(0, y, 0, 0, () => lid(A, 'plain', SLAB, TOP, '#a9a49b')); for (const e of edges(flip(BASE))) A.at(e.x, y, e.z, e.a, () => A.quad('plain', [-e.L / 2, -1, 0], [e.L / 2, -1, 0], [e.L / 2, LOW, 0], [-e.L / 2, LOW, 0], '#7d7069')); A.at(0, y, 0, 0, () => lid(A, 'plain', BASE, LOW, '#a9a49b')); A.at(-178.8, y + TOP, -120.3, -Math.atan2(63.9, 39.3), () => A.box('plain', -13, 0, -5, 13, 5, 5, '#4f8d8b')); T.build(ctx.scene, { grid: ctx.distant ? ctx.distant(grid()) : grid() }); }

// ---------- the Gulf Gate ----------
const SAND = '#cdb07a', WHITE = '#f6f2e8';
const HOTEL = [[-463.5, 62.2], [-449.4, 80], [-434.6, 68.5], [-429.6, 74.8], [-429.9, 75.6], [-423.5, 82.3], [-419.6, 79.6], [-415.2, 84.9], [-423.3, 94], [-414.5, 104.1], [-372.9, 68.8], [-395.1, 41.2], [-422, 16], [-431.5, 18], [-492.5, 64.3], [-492, 66.5], [-491.4, 71.6], [-486.8, 81]];
const WALL = [[-489.2, 82.8], [-497.6, 71.6], [-498, 65], [-496.4, 59], [-435.6, 12.9], [-424, 13.6]];
function* gate(A, ctx) {
  const y = floor(ctx, HOTEL) + 0.02, H = 12.6;
  for (const e of edges(flip(HOTEL))) { const L = e.L / 2, street = e.nx < -0.4 && e.nz < 0.4; A.at(e.x, y, e.z, e.a, () => {
    A.quad('plain', [-L, -0.8, 0], [L, -0.8, 0], [L, H, 0], [-L, H, 0], SAND); A.box('plain', -L, H - 0.35, -0.3, L, H + 0.1, 0.28, WHITE); A.box('plain', -L, 4.35, 0, L, 4.6, 0.16, WHITE, false); if (e.L < 3.4) return; const n = Math.max(1, Math.round(e.L / 4)), w = e.L / n;
    for (let i = 0; i < n; i++) { const x = -L + (i + 0.5) * w; if (street) for (const v of [1.1, 5.6, 9.1]) { A.box('plain', x - 0.95, v - 0.2, 0, x + 0.95, v + 1.65, 0.1, WHITE); A.quad('glass', [x - 0.72, v, 0.12], [x + 0.72, v, 0.12], [x + 0.72, v + 1.4, 0.12], [x - 0.72, v + 1.4, 0.12], '#4a5358'); }
      else { for (const v of [5.3, 8.9]) { leaf(A, 'glass', 'point', x, v, 1.35, 2.1, 0.04, '#4a5358', 8); hoop(A, 'plain', 'point', x, v, 1.35, 2.1, 0.24, 0.14, WHITE, 8); A.box('plain', x - 1, v - 0.25, 0, x + 1, v, 0.22, WHITE); } leaf(A, 'dark', 'point', x, 0, 2, 3.3, 0.04, '#fff', 8); hoop(A, 'plain', 'point', x, 0, 2, 3.3, 0.22, 0.14, WHITE, 8); } }
  }); if (e.L > 9) yield; }
  A.at(0, y, 0, 0, () => lid(A, 'plain', HOTEL, H - 0.1, '#b3a78f')); yield;
  for (const [x, z, w, d, a] of [[-400, 68, 9, 7, 0.8], [-442, 38, 8, 6, 0.65], [-480, 68, 6, 6, 0.65]]) A.at(x, y + H - 0.1, z, a, () => { A.cbox('plain', 0, 0, 0, w, 2.8, d, SAND); A.cbox('plain', 0, 2.8, 0, w + 0.4, 0.3, d + 0.4, WHITE); });
  // the garden wall to the streets: ochre piers, pink brick fields, iron fence, globe lamps
  for (let j = 0; j + 1 < WALL.length; j++) { const [p, q] = [WALL[j], WALL[j + 1]], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / 5)), w = L / n; A.at((p[0] + q[0]) / 2, y, (p[1] + q[1]) / 2, -Math.atan2(p[1] - q[1], p[0] - q[0]), () => { A.box('plain', -L / 2, -0.8, -0.2, L / 2, 2.2, 0, SAND, false); A.box('plain', -L / 2, 2.2, -0.26, L / 2, 2.35, 0.08, WHITE); for (let i = 0; i <= n; i++) { const x = -L / 2 + i * w; A.box('plain', x - 0.28, -0.8, -0.35, x + 0.28, 3.3, 0.12, SAND, false); A.box('plain', x - 0.4, 3.3, -0.47, x + 0.4, 3.5, 0.24, WHITE); if (i % 2 === 0) A.at(x, 3.5, -0.12, 0, () => { A.lathe('iron', [[0.05, 0], [0.04, 0.9]], 5, '#e8e6e0'); A.lathe('egg', [[0.02, 0.85], [0.24, 1], [0.28, 1.15], [0.2, 1.35], [0, 1.42]], 9, '#fbfaf4'); }); if (i < n) { A.quad('plain', [x + 0.6, 0.35, 0.03], [x + w - 0.6, 0.35, 0.03], [x + w - 0.6, 1.95, 0.03], [x + 0.6, 1.95, 0.03], (i + j) % 3 ? '#d9a3b0' : '#c27f93'); A.railing(x + 0.3, x + w - 0.3, 2.35, -0.1, 0.9, 0.3); } } }); yield; }
}

// ---------- old houses ----------
/** Bait Khalaf, 1921: a pearl merchant's house of two floors round a court. Kept plain: only its size, age and wooden fittings are known for sure. */
function* bait(A, ctx) {
  const b = ctx.buildings.get(1361759357); if (!b) return; const y = floor(ctx, b.pts) + 0.02, H = 8.6, p = b.pts, C = '#eee3cd', c = [(p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2], inn = p.map((q) => [c[0] + (q[0] - c[0]) * 0.42, c[1] + (q[1] - c[1]) * 0.36]);
  for (const e of edges(flip(p))) { const L = e.L / 2, n = Math.max(1, Math.round(e.L / 3.2)), w = e.L / n; A.at(e.x, y, e.z, e.a, () => { const ops = []; for (let i = 0; i < n; i++) { const x = -L + (i + 0.5) * w, door = e.L > 20 && i === n >> 1; ops.push({ kind: 'arch', x, y: 5, w: 1.05, h: 2.3, n: 8, depth: 0.25, bars: [2, 3], frameTint: '#6e4426', lite: true }); ops.push(door ? { kind: 'arch', x, y: 0, w: 1.9, h: 3.2, n: 10, fill: 'frame', fillTint: '#6e4426', depth: 0.35, trim: 0.22 } : { kind: 'rect', x, y: 1.5, w: 0.85, h: 1.5, depth: 0.25, bars: [2, 2], frameTint: '#6e4426', lite: true }); } A.wall('plain', -L, L, -0.8, H, ops, { tint: C, trim: '#fbf5e6' }); A.box('plain', -L, 4.05, 0, L, 4.2, 0.09, '#fbf5e6', false); A.box('plain', -L, H, -0.35, L, H + 0.18, 0.12, '#fbf5e6'); }); yield; }
  for (const e of edges(flip(inn))) A.at(e.x, y, e.z, e.a, () => { const L = e.L / 2; A.quad('plain', [L, 4.4, 0], [-L, 4.4, 0], [-L, H, 0], [L, H, 0], '#d9ceb8'); }); A.at(0, y, 0, 0, () => { lid(A, 'plain', p, H, '#b5a98f', [inn]); lid(A, 'plain', inn, 4.4, '#8d8370'); });
}
/** White house with a long balcony of carved brown wood under a green eave, as in a photo taken from the crossing. */
function* balcony(A, ctx) {
  const b = ctx.buildings.get(9000449941548800); if (!b) return; const T = new Arch(), y = floor(ctx, b.pts) + 0.02, W = '#f7f4ee', RED = '#7d4a36', GREEN = '#44795a', PINK = '#d99a98', H = 8.2;
  for (const e of edges(flip(b.pts))) { const L = e.L / 2, front = e.nz > 0.6 && e.L > 8, side = e.nx < -0.6 && e.L > 5 && e.x > 400; A.at(e.x, y, e.z, e.a, () => { T.m = A.m; A.quad('plain', [-L, -0.8, 0], [L, -0.8, 0], [L, H, 0], [-L, H, 0], W); A.box('plain', -L, H, -0.3, L, H + 0.35, 0.05, PINK, false); const n = Math.max(1, Math.round(e.L / 2.8)), w = e.L / n, xs = Array.from({ length: n }, (_, i) => -L + (i + 0.5) * w); if (!front && !side) { windows(A, xs, 1.7, 0.9, 1.3, { frame: PINK }); windows(A, xs, 5.2, 0.9, 1.5, { frame: PINK, ac: 0.3 }); return; }
    const d = 1.35, a = -L - (side ? 0 : 0), c = L + (side ? 0 : 0); windows(A, xs.slice(0, -1), 1.9, 0.75, 1, { frame: PINK }); if (front) { hoop(A, 'plain', 'arch', L - 1.6, 0, 1.4, 2.9, 0.45, 0.14, PINK); leaf(A, 'frame', 'arch', L - 1.6, 0, 1.4, 2.9, 0.03, '#7a2f1a'); }
    A.box('frame', a, 3.85, 0, c, 4.1, d, GREEN); T.quad('screen', [a, 4.1, d], [c, 4.1, d], [c, 5.25, d], [a, 5.25, d], '#fff'); A.box('frame', a, 5.25, d - 0.12, c, 5.4, d + 0.06, RED); const m = Math.round((c - a) / 1.15); for (let i = 0; i <= m; i++) { const x = a + (c - a) * i / m; A.box('frame', x - 0.05, 4.1, d - 0.1, x + 0.05, 7.35, d + 0.03, RED, false); if (i < m) T.quad('screen_', [x + 0.05, 6.75, d - 0.02], [x + (c - a) / m - 0.05, 6.75, d - 0.02], [x + (c - a) / m - 0.05, 7.35, d - 0.02], [x + 0.05, 7.35, d - 0.02], '#d9b8a0'); }
    A.quad('plain', [a, 4.1, 0.03], [c, 4.1, 0.03], [c, 7.3, 0.03], [a, 7.3, 0.03], '#a59a90'); A.box('frame', a - 0.2, 7.35, 0, c + 0.2, 7.55, d + 0.45, GREEN); A.quad('frame', [a - 0.2, 7.55, d + 0.45], [c + 0.2, 7.55, d + 0.45], [c + 0.2, 8.15, 0], [a - 0.2, 8.15, 0], '#4d8264'); }); yield; }
  A.at(0, y, 0, 0, () => lid(A, 'plain', b.pts, H, '#c9c4ba')); A.at(404.2, y + H, 495.2, 0.41, () => { A.cbox('plain', 0, 0, -0.6, 8, 2.6, 4.2, W); A.cbox('plain', 0, 2.6, -0.6, 8.2, 0.12, 4.4, PINK); A.balustrade(-4, 4, 2.7, 1.4, 0.8, '#fbf8f2', 0.4); A.cbox('plain', 2.6, 2.7, -1, 2.8, 2.8, 3.2, W); A.cbox('plain', 2.6, 5.5, -1, 3, 0.12, 3.4, PINK); }); T.build(ctx.scene, { screen: screen() });
}

export const sites = [
  { id: 'regency-hotel', name: 'The Regency Hotel', at: ll(-182, -112), r: 48, replaces: [67151277, 1487119612], build: regency, far: regencyFar },
  { id: 'gulf-gate-hotel', name: 'Gulf Gate Hotel', at: ll(-435, 55), r: 20, replaces: [65001480], build: gate },
  { id: 'bait-khalaf', name: 'Bait Khalaf', at: ll(371.7, 510.2), r: 15, replaces: [1361759357], build: bait },
  { id: 'balcony-house', name: 'House with the Carved Balcony', at: ll(402, 494), r: 11, replaces: [9000449941548800], build: balcony },
];
