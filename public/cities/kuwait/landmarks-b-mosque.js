// The Grand Mosque. The outline is the map's; dome 26 m wide and 43 m high, minaret 74 m (published figures). Heights of the walls were measured on street photos.
// Seen from outside only: a wall all round, nobody drives or walks in.
import { along, board, closeOff, geo, low, merlons, own, pave, plainBlock, Q } from './landmarks-b-kit.js';

const HALL = [[-305.4, -379.9], [-249.3, -316.5], [-190, -370.5], [-246.7, -432.6]], COURT = [[-190, -370.5], [-194.4, -375.9], [-170.9, -396.3], [-218.4, -450.1], [-242.9, -428.5], [-246.7, -432.6]], DOME = [-250.4, -369.3], MIN = [-320.8, -414.3];
const NORTH = [[-247, -433], [-301, -384.5], [-316, -401], [-309, -411], [-266, -450]]; // the low rooms between hall and minaret
const FENCE = [[-326, -423], [-313, -440.5], [-277.8, -471], [-240, -436], [-218, -456], [-166, -398], [-187, -366], [-250.5, -308.5], [-309.5, -375.5], [-328, -406]];
const FRONT = [[-250.5, -308], [-166, -397.5], [-150, -412], [-122, -400], [-146, -352], [-172, -326], [-204, -301], [-232, -286], [-252, -291], [-266, -308], [-309, -374], [-309.5, -375.5]], BALLS = [[-122, -400], [-146, -352], [-172, -326], [-204, -301], [-232, -286], [-252, -291], [-266, -308], [-300, -360]];
const SAND = '#e3cda0', PALE = '#ecdcb8', DEEP = '#c9ab78', BROWN = '#8a5a36', TOP = 20.4;

function minaret(A, y, n) {
  A.at(MIN[0], y, MIN[1], 0, () => {
    A.lathe('trim', [[3.75, 0], [3.7, 9], [3.6, 9.2], [2.9, 49], [2.95, 49.2]], 8, PALE, { smooth: false, phase: 0.39 }); A.lathe('plain', [[2.95, 49.2], [3.05, 51.8]], 8, '#d9a77a', { smooth: false, phase: 0.39 });
    A.lathe('trim', [[2.9, 51.8], [4.3, 54.6], [4.5, 54.8], [4.5, 55.5], [4.2, 55.5]], 16, PALE, { smooth: false }); A.lathe('dark', [[3.1, 55.4], [3.1, 60.2]], 8, '#fff', { smooth: false });
    if (n) for (let i = 0; i < 12; i++) A.at(0, 0, 0, i * Math.PI / 6, () => { A.box('plain', -0.3, 55.4, 3.75, 0.3, 60.3, 4.35, BROWN); A.box('plain_', -1.1, 56.5, 4, 1.1, 56.7, 4.2, BROWN); A.box('plain_', -1.15, 58.9, 3.95, 1.15, 60.3, 4.25, BROWN); }); else A.lathe('plain', [[4.2, 55.5], [4.2, 60.2]], 12, BROWN, { smooth: false });
    A.lathe('trim', [[4.6, 60.2], [4.7, 60.8], [4.3, 61.2], [2, 61.3], [1.75, 62], [1.6, 69.2], [1.9, 69.5], [1.9, 70], [1.6, 70.6], [1, 71.4], [0, 71.9]], n ? 16 : 8, PALE); A.lathe('metal', [[0.12, 71.7], [0.3, 72.3], [0.1, 72.7], [0.2, 73], [0, 73.4]], 6, '#7d7a6a'); A.lathe('metal', [[0, 73.3], [0.05, 73.4], [0.05, 73.6], [0, 73.7]], 5, '#7d7a6a'); crescent(A, 73.7, 0.42);
  });
}
function crescent(A, y, r) { for (let i = 0; i < 10; i++) { const p = (k) => { const a = -Math.PI / 2 + (k / 10 - 0.5) * 5.2, w = r * 0.3 * Math.sin(Math.PI * k / 10); return [[Math.cos(a) * r, y + Math.sin(a) * r], [Math.cos(a) * (r - w), y + Math.sin(a) * (r - w)]]; }, [a, b] = p(i), [c, d] = p(i + 1); for (const z of [0.03, -0.03]) { const l = [[...a, z], [...c, z], [...d, z], [...b, z]]; if (z < 0) l.reverse(); A.quad('metal_', ...l, '#7d7a6a'); } } }
function dome(A, y, n, m) { A.at(DOME[0], y, DOME[1], 0, () => { const P = [[15.8, TOP - 0.2], [15.8, 28.4], [15.4, 28.9], [15, 29.6]]; for (let i = 0; i <= m; i++) { const t = i / m * Math.PI / 2; P.push([14.9 * Math.cos(t), 29.6 + 12.6 * Math.sin(t)]); } A.lathe('trim', P, n, '#ead9b2'); A.lathe('metal', [[0.3, 41.8], [0.5, 42.4], [0.2, 42.9], [0.35, 43.3], [0.06, 43.8], [0.06, 44.4]], 6, '#6f6a55'); crescent(A, 44.9, 0.6); }); }

/** One side of the hall: solid corners, three bays between pairs of buttresses, a dark strip under the frieze. `open` has pointed windows, the side towards Mecca is nearly blank. */
function side(A, L, y, open) {
  const c = 7.5, b = 1.5, g = 0.9, D = 1.9, w = (L - 2 * c - 2 * (2 * b + g)) / 3, F = 15.6; Q(A, 'trim', 0, y - 1, c, y + F, 0, SAND); Q(A, 'trim', L - c, y - 1, L, y + F, 0, SAND); Q(A, 'trim', 0, y + F, L, y + TOP, 0, PALE);
  A.quad('trim', [c, y + F, 0], [c, y + F, -D - 0.4], [L - c, y + F, -D - 0.4], [L - c, y + F, 0], DEEP); A.quad('trim', [c, y - 1, 0], [c, y - 1, -D], [c, y + F, -D], [c, y + F, 0], DEEP); A.quad('trim', [L - c, y - 1, -D], [L - c, y - 1, 0], [L - c, y + F, 0], [L - c, y + F, -D], DEEP);
  for (let k = 0; k < 3; k++) {
    const x = c + k * (w + 2 * b + g), n = Math.max(3, Math.round(w / 4.6)), s = w / n; if (open) A.wall('trim', x, x + w, y - 1, y + 12.4, Array.from({ length: n }, (_, i) => ({ kind: 'point', x: x + (i + 0.5) * s, y: y + 6.6, w: 2.3, h: 4.3, depth: 0.6, fill: 'dark', trim: 0.35, trimOut: 0.12, n: 8 })), { z: -D, tint: SAND, trim: '#d8b88a' }); else Q(A, 'trim', x, y - 1, x + w, y + 12.4, -D + (k === 1 ? 0.9 : 0), PALE);
    Q(A, 'dark', x, y + 12.4, x + w, y + F, -D - 0.3); for (let i = 0; i <= n; i++) A.box('trim', x + i * s - 0.24, y - 1, -D, x + i * s + 0.24, y + F, -D + 0.75, SAND, false);
    if (open) for (let i = 0; i < n; i++) { const X = x + (i + 0.5) * s; A.box('trim_', X - s / 2 + 0.3, y + 5.2, -D, X + s / 2 - 0.3, y + 5.7, -D + 0.3, DEEP); }
    if (k < 2) for (const e of [0, b + g]) A.box('trim', x + w + e, y - 1, -D, x + w + e + b, y + TOP + 1.1, 1.2, PALE, false);
    if (k < 2) Q(A, 'trim', x + w + b, y - 1, x + w + b + g, y + TOP, 0.4, DEEP);
  }
  // the frieze: a line of small raised panels between two mouldings
  for (const [a, h, o] of [[F, 0.35, 0.3], [18.9, 0.35, 0.3], [TOP - 0.3, 0.6, 0.75]]) { A.quad('trim_', [0, y + a, o], [L, y + a, o], [L, y + a + h, o], [0, y + a + h, o], PALE); A.quad('trim_', [0, y + a, 0], [L, y + a, 0], [L, y + a, o], [0, y + a, o], DEEP); A.quad('trim_', [0, y + a + h, o], [L, y + a + h, o], [L, y + a + h, -0.3], [0, y + a + h, -0.3], PALE); }
  const n = Math.round(L / 1.6); for (let i = 0; i < n; i++) { const x = (i + 0.5) * L / n; Q(A, 'trim_', x - 0.55, y + 16.5, x + 0.55, y + 18.3, 0.06, DEEP); Q(A, 'trim_', x - 0.3, y + 16.9, x + 0.3, y + 17.9, 0.1, PALE); }
}
function* arches(A, L, y, h, tint, bay = 3.4) { // a low wing: slender piers with pointed openings between them
  const n = Math.max(1, Math.round(L / bay)), s = L / n; if (L < 3) return Q(A, 'trim', 0, y - 1, L, y + h, 0, tint); A.wall('trim', 0, L, y - 1, y + h, Array.from({ length: n }, (_, i) => ({ kind: 'point', x: (i + 0.5) * s, y: y + 0.7, w: s * 0.46, h: 2.9, depth: 0.7, fill: 'dark', n: 6 })), { tint }); for (let i = 0; i <= n; i++) A.box('trim', Math.max(0, i * s - 0.28), y - 1, 0, Math.min(L, i * s + 0.28), y + h + 0.5, 0.45, PALE, false); yield;
}
function* build(A, ctx) {
  own(ctx); const { wide } = ctx, y = low(wide, HALL) + 0.6; closeOff(ctx, FENCE, 2.6); closeOff(ctx, HALL, 22); closeOff(ctx, COURT, 10);
  for (let i = 0; i < 4; i++) { along(A, HALL[i], HALL[(i + 1) % 4], (L) => side(A, L, y, i !== 0)); yield; along(A, HALL[i], HALL[(i + 1) % 4], (L) => { const n = Math.round(L / 1.75), s = L / n; for (let k = 0; k < n; k++) A.at(k * s, 0, 0, 0, () => { merlons(A, 'trim', s, y + TOP + 0.3, { w: s * 0.84, step: s, h: 2.4, d: 0.75, tint: PALE }); Q(A, 'plain_', s * 0.27, y + TOP + 0.3, s * 0.73, y + TOP + 1.9, 0.03, '#a86f4c'); }); }); yield; }
  A.turned(() => A.face('concrete', HALL.map((p) => [p[0], -p[1]]), [], y + TOP - 0.1, '#cdbb95')); dome(A, y, 40, 12); yield; minaret(A, y - 0.6, true); yield;
  // the court on the north-east and the rooms around the minaret
  for (let i = 0; i < COURT.length - 1; i++) { let it; along(A, COURT[i], COURT[i + 1], (L) => { it = arches(A, L, y, 9, SAND, 4.4); it.next(); }); yield; } A.turned(() => A.face('concrete', COURT.map((p) => [p[0], -p[1]]), [], y + 8.6, '#d3c29c')); yield* plainBlock(A, 'trim', NORTH, y - 1.6, y + 8.4, SAND, '#d3c29c');
  for (let i = 1; i < NORTH.length; i++) along(A, NORTH[(i + 1) % NORTH.length], NORTH[i], (L) => { const n = Math.floor(L / 6); for (let k = 0; k < n; k++) { const x = (k + 0.5) * L / n; Q(A, 'dark', x - 1.7, y + 4.6, x + 1.7, y + 6.9, 0.05); A.box('trim_', x - 2.4, y - 1, 0, x - 2, y + 8.8, 0.5, PALE); } }); yield;
  // the lower gallery that wraps the south corner
  const p = HALL[1], u = [0.7393, -0.6733], v = [0.6627, 0.7489], P = (a, b) => [p[0] + u[0] * a + v[0] * b, p[1] + u[1] * a + v[1] * b], G = [P(22, 0), P(22, 6), P(-5, 6), P(-5, -24), P(0, -24), P(0, 0)].reverse(); const run = (a, b) => { let it; along(A, a, b, (L) => { it = arches(A, L, y, 8.6, PALE, 3); it.next(); }); };
  run(P(-5, 6), P(22, 6)); yield; run(P(-5, -24), P(-5, 6)); yield; along(A, P(22, 6), P(22, 0), (L) => Q(A, 'trim', 0, y - 1, L, y + 8.6, 0, PALE)); along(A, P(0, -24), P(-5, -24), (L) => Q(A, 'trim', 0, y - 1, L, y + 8.6, 0, PALE)); A.turned(() => A.face('concrete', G.map((q) => [q[0], -q[1]]), [], y + 8.2, '#d3c29c')); closeOff(ctx, G, 9);
  // the low wall of the grounds, in pinkish stone with a hedge behind it, and the name beside the gate
  for (let i = 0; i < FENCE.length; i++) { const b = FENCE[i], a = FENCE[(i + 1) % FENCE.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 5)); for (let k = 0; k < n; k++) { const f = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], m = f((k + 0.5) / n), g = wide.terrain.at(m[0], m[1]); along(A, f(k / n), f((k + 1) / n), (l) => { A.box('trim', 0, g - 0.8, -0.35, l, g + 1.75 + (k % 3 === 1 ? 0.25 : 0), 0, '#dcc0a4', false); A.box('plain', 0.1, g, -1.5, l - 0.1, g + 2.45, -0.5, k % 2 ? '#3f5a2b' : '#48642f', false); if (i === 6 && k === n >> 1) board(A, 'mosque', l / 2, g + 0.5, 0.85, 0.03); }); } yield; }
  // red paving and stone balls along the kerb, as on the whole square in front
  yield* pave(A, ctx, FENCE, '#b9a68c'); yield* pave(A, ctx, FRONT, '#b57d74'); for (let i = 0; i + 1 < BALLS.length; i++) { const a = BALLS[i], b = BALLS[i + 1], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3.6); for (let k = 0; k < n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n; A.at(x, wide.terrain.at(x, z), z, 0, () => A.lathe('plain', [[0.2, 0], [0.16, 0.22], [0.3, 0.32], [0.38, 0.52], [0.3, 0.75], [0, 0.88]], 7, '#d8c3a0')); } yield; }
  for (const [x, z] of [[-317, -432], [-300, -447], [-285, -459], [-322, -404], [-268, -333], [-280, -346], [-292, -360], [-237, -325], [-226, -335], [-214, -346], [-203, -356], [-195, -364]]) ctx.tile.trees.push([x, z]);
}
function far(A, { wide }) {
  const y = low(wide, HALL) + 0.6; for (let i = 0; i < 4; i++) along(A, HALL[i], HALL[(i + 1) % 4], (L) => { Q(A, 'trim', 0, y - 2, L, y + 12.4, 0, SAND); Q(A, 'trim', 0, y + 12.4, L, y + 15.6, 0, '#7d6c50'); Q(A, 'trim', 0, y + 15.6, L, y + 22, 0, PALE); });
  A.turned(() => A.face('trim', HALL.map((p) => [p[0], -p[1]]), [], y + 21.5, '#cdbb95')); for (let i = 0; i < COURT.length - 1; i++) along(A, COURT[i], COURT[i + 1], (L) => Q(A, 'trim', 0, y - 2, L, y + 9, 0, SAND)); A.turned(() => A.face('trim', COURT.map((p) => [p[0], -p[1]]), [], y + 9, '#d3c29c')); dome(A, y, 18, 6); minaret(A, y - 0.6, false);
}
export const site = { id: 'kw-grand-mosque', name: 'Grand Mosque', at: geo(-236, -390), r: 125, replaces: [1470396057, 1470396058, 1470396059], build, far };
