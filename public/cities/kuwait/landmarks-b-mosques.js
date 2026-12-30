// The ordinary mosques beside the bigger streets, each in one of the ways that street photos show (mapillary, 2016 to 2022). The outlines are the map's, heights are estimates.
// Seen from outside only, closed all round. Their names keep them out of the list of sights and of every job (`solemn` in public/world.js).
import { closeOff, edges, geo, low, merlons, outward } from './landmarks-b-kit.js';

/** Colours and shapes: wall, light stone of cornices and minaret, what the dome is made of; dado: a grey foot as in the old town; rows: rows of pointed windows; arches: tall blind arches; min: [height above the roof, radius, sides, balconies]. */
const KINDS = {
  old: { wall: '#ccb08e', pale: '#dcc6a4', dome: null, dado: '#8f9498', rows: 0, min: [11, 1.15, 12, 1], cap: '#5fae9f' }, // ochre plaster over a grey foot, a short round minaret with a turquoise cap
  cream: { wall: '#e8d4aa', pale: '#f0e2c0', dome: '#efe9da', rows: 2, min: [17, 1.35, 8, 3], cap: '#f1ecdf' }, // pale stone, a white dome, a minaret of three storeys
  plain: { wall: '#e2d2a4', pale: '#e9dcb4', dome: null, rows: 1, min: [20, 1.5, 4, 1], cap: '#d9c793', twin: true }, // bare walls between two square minarets
  panel: { wall: '#c9bda7', pale: '#d8cdb8', dome: '#cfc4b0', rows: 0, arches: true, teeth: true, min: [25, 1.7, 8, 2], cap: '#d8cdb8' }, // a high wall of blind arches under battlements
  pink: { wall: '#d0ae9a', pale: '#dcc0ac', dome: '#d6b4a0', rows: 1, min: [27, 1.35, 8, 2], cap: '#e6c4ab', small: true }, // pink stone, one big and several small domes
  yellow: { wall: '#d8c08c', pale: '#e2cd9e', dome: '#ccb482', rows: 1, teeth: true, min: [27, 1.75, 8, 2], cap: '#8a5a36' }, // yellow brick, a stout minaret with brown balconies
};
function minaret(A, [x, z], y, [h, r, n, floors], K) {
  const P = K.pale, o = { smooth: n > 8, phase: Math.PI / n }; A.at(x, y, z, 0, () => {
    A.lathe('trim', [[r * 1.5, -0.6], [r * 1.5, 1.6], [r * 1.18, 2.2]], n, K.wall, o); let a = 2.2, w = r * 1.12; const top = h * 0.8;
    for (let f = 1; f <= floors; f++) { const b = 2.2 + (top - 2.2) * (floors === 1 ? 1 : 0.55 + 0.45 * (f - 1) / (floors - 1)), v = w * (floors > 1 ? 0.86 : 0.94); A.lathe('trim', [[w, a], [v, b - 1.3], [v * 1.6, b], [v * 1.66, b + 0.12], [v * 1.66, b + 1], [v * 1.5, b + 1], [v * 1.5, b + 0.15], [v * 0.8, b + 0.15]], n, P, o); if (f === floors) for (let i = 0; i < 4; i++) A.at(0, 0, 0, i * Math.PI / 2, () => A.quad('dark', [-0.28, a + (b - a) * 0.45, w], [0.28, a + (b - a) * 0.45, w], [0.28, a + (b - a) * 0.45 + 1.6, w], [-0.28, a + (b - a) * 0.45 + 1.6, w])); a = b + 0.15; w = v * 0.86; }
    const e = h - a; A.lathe('dark', [[w * 0.62, a], [w * 0.62, a + e * 0.45]], 6, '#fff'); for (let i = 0; i < 6; i++) A.at(0, 0, 0, i * Math.PI / 3, () => A.box('trim', -0.13, a, w * 0.72, 0.13, a + e * 0.45, w * 0.98, P, false)); // an open lantern on columns
    A.lathe('trim', [[w * 1.2, a + e * 0.45], [w * 1.25, a + e * 0.52], [w * 0.95, a + e * 0.55], [w * 0.98, a + e * 0.68], [w * 0.7, a + e * 0.85], [w * 0.15, a + e], [0, a + e * 1.02]], 10, K.cap); A.lathe('trim_', [[0.07, h], [0.05, h + 1.2], [0.2, h + 1.35], [0.05, h + 1.6], [0, h + 2.4]], 5, '#7d7a6a');
  });
}
/** A drum with a slightly pointed dome. */
const dome = (A, [x, z], y, r, tint, drum) => A.at(x, y, z, 0, () => { const P = [[r * 1.04, -0.3], [r * 1.04, r * 0.32], [r * 0.98, r * 0.36]]; for (let i = 1; i <= 8; i++) { const t = i / 8 * Math.PI / 2; P.push([r * Math.cos(t), r * (0.36 + Math.sin(t) * 1.02)]); } A.lathe('trim', P.slice(0, 3), 16, drum); A.lathe('trim', P.slice(2), 20, tint); A.lathe('trim_', [[0.09, r * 1.36], [0.24, r * 1.36 + 0.6], [0.05, r * 1.36 + 0.9], [0.05, r * 1.36 + 2], [0, r * 1.36 + 2.1]], 5, '#7d7a6a'); });

const make = (id, name, x, z, kind) => ({ id: 'kw-mosque-' + id, name, type: 'mosque', at: geo(x, z), r: 5, replaces: [id], *build(A, ctx) {
  const b = ctx.buildings.get(id); if (!b) return; const K = KINDS[kind], pts = b.pts, y = low(ctx.wide, pts), size = Math.sqrt(b.area), H = Math.max(kind === 'old' ? 6 : 8.5, Math.min(kind === 'panel' ? 13 : 11, b.h || 9)), T = y + H;
  yield* edges(A, pts, (L) => {
    const s = K.arches ? 4.6 : 4, n = L < 3.2 ? 0 : Math.max(1, Math.floor((L - 1) / s)), w = L / (n || 1), ops = [];
    for (let i = 0; i < n; i++) { const X = (i + 0.5) * w; if (K.arches) ops.push({ kind: 'point', x: X, y: y + 1.2, w: Math.min(3, w - 1), h: H - 3.4, depth: 0.35, fill: 'trim', fillTint: '#b8ab94', n: 8 }); else if (K.rows) { ops.push({ kind: 'point', x: X, y: y + H - 4.6, w: 1.25, h: 2.6, depth: 0.3, fill: 'dark', n: 8 }); if (K.rows > 1) ops.push({ kind: 'rect', x: X, y: y + 1.5, w: 1.5, h: 1.9, depth: 0.25, fill: 'dark' }); } else if (i % 2 || n < 3) ops.push({ kind: 'rect', x: X, y: y + H - 2.2, w: 0.8, h: 0.7, depth: 0.25, fill: 'dark' }); }
    if (ops.length) A.wall('trim', 0, L, y - 1, T + 0.9, ops, { tint: K.wall }); else A.quad('trim', [0, y - 1, 0], [L, y - 1, 0], [L, T + 0.9, 0], [0, T + 0.9, 0], K.wall);
    A.quad('trim', [L, T - 0.2, -0.3], [0, T - 0.2, -0.3], [0, T + 0.9, -0.3], [L, T + 0.9, -0.3], K.wall); A.quad('trim', [0, T + 0.9, 0], [L, T + 0.9, 0], [L, T + 0.9, -0.3], [0, T + 0.9, -0.3], K.pale);
    if (L > 11 && !K.arches) for (const X of L > 24 ? [w * Math.floor(n / 4 + 0.01), L - w * Math.floor(n / 4 + 0.01)] : [w * Math.floor(n / 2)]) if (X > 1.6 && X < L - 1.6) { A.box('trim', X - 1.45, y - 0.5, 0, X + 1.45, y + 3.5, 0.22, K.pale); A.box('trim_', X - 0.95, y - 0.5, 0.2, X + 0.95, y + 2.8, 0.27, '#5a3c28', false); A.box('trim_', X - 1.8, y + 3.5, 0, X + 1.8, y + 3.72, 0.75, K.pale); } // carved doors between two windows, a small roof over them
    if (K.dado) A.box('trim_', 0, y - 1, 0, L, y + 1.5, 0.05, K.dado); else A.box('trim_', 0, T - 0.1, 0, L, T + 0.2, 0.14, K.pale); if (K.teeth && L > 3) merlons(A, 'trim_', L, T + 0.9, { w: 0.9, step: 1.5, h: 0.9, d: 0.3, tint: K.pale });
  });
  A.turned(() => A.face('concrete', outward(pts).map((p) => [p[0], -p[1]]), [], T, '#c9bda4')); yield;
  const c = pts.reduce((a, q) => [a[0] + q[0] / pts.length, a[1] + q[1] / pts.length], [0, 0]), far = pts.slice().sort((p, q) => Math.hypot(q[0] - c[0], q[1] - c[1]) - Math.hypot(p[0] - c[0], p[1] - c[1])), into = (p, d) => { const l = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1; return [p[0] + (c[0] - p[0]) * d / l, p[1] + (c[1] - p[1]) * d / l]; };
  const m = K.min, one = into(far[0], m[1] * 2.6); minaret(A, one, T, m, K); if (K.twin && size > 26) { const q = far.find((p) => Math.hypot(p[0] - one[0], p[1] - one[1]) > size * 0.6 && Math.hypot(p[0] - far[0][0], p[1] - far[0][1]) < size * 1.25); if (q) minaret(A, into(q, m[1] * 2.6), T, m, K); } yield;
  if (K.dome) { const r = Math.min(8, size * 0.19); dome(A, c, T, r, K.dome, K.pale); if (K.small) for (const p of far.slice(1, 4)) { const q = into(p, r * 0.9 + 2.5); if (Math.hypot(q[0] - c[0], q[1] - c[1]) > r * 1.7 && Math.hypot(q[0] - one[0], q[1] - one[1]) > r) dome(A, q, T, r * 0.42, K.dome, K.pale); } }
  closeOff(ctx, pts, H);
} });

export const mosques = [
  // told apart on photos
  make(452342681, 'Al Otaibi Mosque', -292, 580, 'pink'), make(154718585, 'Abdulaziz Al Othman Mosque', -1213, 357, 'panel'), make(452260134, 'Abu Huraira Mosque', 1795, -620, 'cream'), make(154718605, 'Al Sayid Abdullah Al Aealam Mosque', 134, -470, 'old'), make(452341484, 'Al Awadhi Mosque', 1029, -744, 'plain'), make(1147631403, 'Imam Sadiq Mosque', 238, 134, 'yellow'),
  // not seen on a photo: the way of building that fits the quarter
  ...[[733337076, 234, -865], [733337080, 157, -929], [154718632, -269, -559], [154718649, -5, -270], [452491357, -325, -221]].map(([id, x, z]) => make(id, 'Old town mosque', x, z, 'old')),
  ...[[1147585043, 2032, -1396], [543577263, 2393, 221], [433717334, 1106, -1278], [452491355, -903, 36], [452594028, -879, 185]].map(([id, x, z]) => make(id, 'Mosque', x, z, 'cream')),
  ...[[452319801, 635, 179], [452745147, 1133, -352], [308547558, 867, -871]].map(([id, x, z]) => make(id, 'Mosque', x, z, 'plain')),
];
