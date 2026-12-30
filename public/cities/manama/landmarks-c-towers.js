// Towers: the Diplomat (Radisson Blu) with its two office towers, Diplomat Tower, the Gulf Hotel. Outlines and heights from the map, fronts and crowns from street photos.
import { Arch, sides, flat, prism, finish, solid, box4, spot, skin, lettering } from './landmarks-c-kit.js';
const start = (ctx, a) => { const A = new Arch(); A.m.makeRotationY(a).setPosition(ctx.x, ctx.y, ctx.z); return A; }, W = '#ebe8de', W2 = '#d6d2c6';

// ---- The Diplomat: a long white slab whose windows lie in rows between broad ribs, on a wide low base ----
const BASE = [[-46.5, 13.5], [-39.3, 23.1], [-42.6, 27], [-35, 34.5], [-37.8, 37.3], [-24.6, 52.9], [16.7, 23.5], [23, 24.5], [28.7, 0.9], [41.2, 2.5], [52.4, -70.8], [37.6, -73.4], [13.3, -77.6], [7.2, -78.6], [1.7, -51.9], [-13.4, -53.7], [-16.7, -35.7], [-52.4, -41.5], [-58.5, -15.1], [-35.3, -10.8], [-37.9, -6.7], [-33.7, -1.4], [-39.1, 2.7], [-36.4, 5.9]];
const SLAB = [[35.5, -144.1], [29.4, -140.7], [19.7, -95.8], [26.1, -94.4], [22.7, -75.9], [13.2, -77.7], [2.3, -18.1], [8.4, -17], [8.1, -15.1], [14.6, -13.9], [14.9, -12.4], [21.2, -11.4], [21.4, -12.9], [27.8, -11.8], [37.7, -73.4], [32.7, -74.2], [35.8, -93.9], [41.6, -93], [49.3, -137.6], [45.2, -142.8]];
const FL = 60 / 14;
function hotelMass(A) { skin(A, 'rows', SLAB, 12, 72, 5.2, FL, '#fff'); prism(A, 'trim', SLAB, 72, 75, W, W2); prism(A, 'trim', SLAB, -1, 12, W, W2); }
function* hotel(_, ctx) {
  const A = start(ctx, 0); hotelMass(A); yield; prism(A, 'trim', BASE, -1, 10, W2, '#bdb8ab');
  sides(A, BASE, 0, (L) => { if (L < 5) return; const n = Math.max(1, Math.round(L / 5.5)); for (let k = 0; k < n; k++) { const x = (k + 0.5) * L / n; A.quad('glass', [x - 0.75, 0.6, 0.04], [x + 0.75, 0.6, 0.04], [x + 0.75, 8.4, 0.04], [x - 0.75, 8.4, 0.04], '#8c9aa0'); A.box('trim_', x - 1.1, 0, 0, x - 0.8, 9.2, 0.4, W, false); A.box('trim_', x + 0.8, 0, 0, x + 1.1, 9.2, 0.4, W, false); } A.box('trim_', 0, 9.1, 0, L, 10.2, 0.5, W, false); }); yield;
  // Ribs up the long fronts, and the open frame that crowns them.
  sides(A, SLAB, 0, (L) => { if (L < 9) return; const n = Math.round(L / 5.2); for (let k = 0; k <= n; k += 2) { const x = Math.min(L - 0.4, Math.max(0.4, k * L / n)); A.box('trim', x - 0.4, 12, 0, x + 0.4, 76.5, 0.55, W, false); } A.box('trim', 0, 75.8, -0.2, L, 76.6, 0.6, W); }); yield;
  // The round porch before the door, on shining columns.
  A.at(-44, 0, 32, 0, () => { A.lathe('trim', [[8.2, 5.4], [8.7, 5.6], [8.7, 6.6], [8.2, 6.8], [0, 7]], 24, W); A.lathe('trim', [[0, 5.4], [8.2, 5.4]], 24, W2, { smooth: false }); for (let k = 0; k < 6; k++) A.at(Math.cos(k * 1.047) * 7, 0, Math.sin(k * 1.047) * 7, 0, () => A.lathe('metal', [[0.4, -0.3], [0.4, 5.4]], 10, '#d9dcdd')); });
  finish(A, ctx); lettering(ctx, 0, [-33, 8, 44.6], -Math.PI / 4, 7, 'فندق الدبلومات', 'THE DIPLOMAT', '#3b4a63'); solid(ctx, 0, BASE, 10); solid(ctx, 0, [[19.7, -95.8], [13.3, -77.6], [37.6, -73.4], [49.3, -137.6], [45.2, -142.8], [35.5, -144.1], [29.4, -140.7]], 12);
}
const hotelFar = (_, ctx) => { const A = start(ctx, 0); hotelMass(A); finish(A, ctx); };

// ---- The Diplomat's office towers: two lenses. The west one is blue glass under a curved top that climbs to a stone pier, the east one is white with small square windows ----
const FOOT = [[22.6, -47.1], [-47.7, 3.2], [-49.7, 5.1], [-50.7, 8.6], [-50.6, 12.7], [-39.5, 23.2], [-26.8, 29.1], [-16.9, 30.6], [-9.5, 29.8], [6.5, 21.7], [16.4, 14.2], [24.2, 7.2], [38.6, -11.7], [45.2, -24.7], [46.8, -29.6], [45.5, -38.6], [42.2, -42]];
const NORTH = [[-35.7, -1], [-33.5, -3.3], [-30.6, -5.5], [-25.6, -7.6], [-18.6, -7.8], [-12.2, -6.1], [-7.4, -3.1], [-3.5, 1.5], [-1.2, 6.1], [0.1, 10.2], [0.8, 13.5], [1, 16.8], [0.7, 19.5]], SOUTH = [[0.7, 19.5], [-1.5, 20], [-7.5, 20.1], [-13.2, 19.1], [-17.5, 18], [-22.8, 15.5], [-26.3, 12.5], [-29.8, 9.3], [-32.4, 6.3], [-34.7, 2.7], [-35.7, -1]];
const EAST = [[24.9, -0.6], [21.8, -1.3], [18.4, -2.6], [14, -5.8], [10.1, -11.6], [8.2, -17.9], [8.2, -23.5], [10.1, -29.3], [12.7, -33.7], [15.6, -36.9], [18, -39.3], [20.6, -41.2], [23.1, -42.4], [24.8, -40.7], [26.3, -38.5], [28, -35.8], [28.9, -33.8], [30.1, -30.4], [31.5, -26.1], [32.1, -20.3], [31.4, -15.8], [30.5, -11], [29.4, -7.3], [27.5, -3.4]];
const climb = ([x]) => 131 + 24.6 * Math.sin(Math.min(1, Math.max(0, (x + 35.7) / 36.7)) * Math.PI / 2), vault = ([, z]) => 134 + 9 * Math.sqrt(Math.max(0, 1 - ((z + 21.5) / 21.5) ** 2));
/** An open run of wall whose top follows `top`. */
function run(A, mat, line, y0, top, w, h, tint, out = 0) { let u = 0; for (let i = 0; i + 1 < line.length; i++) { const p = line[i], q = line[i + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]), v = u + L / w, a = top(p), b = top(q); A.quad(mat, [q[0], y0, q[1]], [p[0], y0, p[1]], [p[0], a, p[1]], [q[0], b, q[1]], tint, null, [[-v, 0], [-u, 0], [-u, (a - y0) / h], [-v, (b - y0) / h]]); if (out) A.quad('trim', [q[0], b, q[1]], [p[0], a, p[1]], [p[0], a + out, p[1]], [q[0], b + out, q[1]], W); u = v; } }
/** A roof that bends with the top: strips from the outline to its middle. */
function lid(A, ring, top, tint) { const n = ring.length, c = ring.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]); for (let i = 0; i < n; i++) { const p = ring[i], q = ring[(i + 1) % n]; A.tri('egg', [p[0], top(p), p[1]], [q[0], top(q), q[1]], [c[0], top(c), c[1]], tint); } }
function officeMass(A) {
  run(A, 'dots', NORTH, 18, climb, 3, 4, '#fff', 1); run(A, 'lens', SOUTH, 18, climb, 3.4, 4, '#fff', 1); lid(A, [...NORTH.slice(0, -1), ...SOUTH.slice(0, -1)], climb, W2);
  run(A, 'dots', [...EAST, EAST[0]], 18, vault, 3, 4, '#fff', 1); lid(A, EAST, vault, W2);
  A.at(1, 0, 17.5, 0, () => { A.box('trim', -3.4, 18, -4.2, 4.4, 157, 4, W); A.box('trim', -1.6, 157, -2.6, 2.6, 160, 2.4, W2); for (const z of [-2.4, 0, 2.4]) A.quad('lens', [4.45, 20, z + 0.35], [4.45, 20, z - 0.35], [4.45, 153, z - 0.35], [4.45, 153, z + 0.35], '#fff', null, [[0, 0], [0.2, 0], [0.2, 33], [0, 33]]); for (const x of [-2, 0.5, 3]) A.quad('lens', [x - 0.35, 20, 4.05], [x + 0.35, 20, 4.05], [x + 0.35, 153, 4.05], [x - 0.35, 153, 4.05], '#fff', null, [[0, 0], [0.2, 0], [0.2, 33], [0, 33]]); });
}
/** The base: a car park of six floors that bends round the towers. To the north-west a drive under round columns with rounded pale panels above it; on the curve a closed ground floor under grey bands with dark slots between them. Photos of 2022 to 2025. */
function officeBase(A, lean) {
  const GREY = '#c3c2bb', STONE = '#aaa497', PALE = '#d3d2cc'; prism(A, 'trim', FOOT, 18.2, 19.6, STONE, W2);
  sides(A, FOOT, 0, (L) => {
    if (L < 60) { A.quad('trim', [0, -1, 0], [L, -1, 0], [L, 5.2, 0], [0, 5.2, 0], '#b7ae9f'); A.quad('dark', [0, 5.2, -1], [L, 5.2, -1], [L, 18.2, -1], [0, 18.2, -1], '#fff'); for (let y = 5.2; y < 18; y += 3.25) A.box('trim', 0, y, -1.2, L, y + 1.75, 0.12, GREY); return; }
    // Everything here is measured from the middle of the front.
    const m = L / 2, half = 28, n = 8, s = half * 2 / n; for (const [a, b] of [[0, m - half], [m + half, L]]) { A.box('trim', a, -1, -5, b, 18.2, 0, STONE); if (!lean) for (let k = 0; k < 4; k++) A.box('frame', (a + b) / 2 - 0.4, 3.4 + k * 3.7, 0, (a + b) / 2 + 0.4, 5.4 + k * 3.7, 0.03, '#23282b'); }
    A.quad('dark', [m - half, 0, -4.8], [m + half, 0, -4.8], [m + half, 18.2, -4.8], [m - half, 18.2, -4.8], '#fff'); A.box('trim', m - half, 5.2, -4.8, m + half, 8, 0.5, '#b3ac9e'); if (lean) { A.quad('trim', [m - half, 8, 0], [m + half, 8, 0], [m + half, 18.2, 0], [m - half, 18.2, 0], GREY); return; }
    for (let k = 0; k <= n; k++) A.at(m - half + k * s, 0, -0.4, 0, () => { A.lathe('trim', [[0.85, -1], [0.85, 5.2]], 12, STONE); A.lathe('trim', [[0.6, 8], [0.6, 18.2]], 10, STONE); });
    for (let k = 0; k < n; k++) { const a = m - half + k * s + 0.75, b = a + s - 1.5; A.box('frame', a + 0.4, 0, -4.7, b - 0.4, 3.6, -4.6, '#4a5254', false); for (let r = 0; r < 3; r++) { const y0 = 8.3 + r * 3.3, prof = [[0, -0.5], [0.12, 0.25], [0.7, 0.62], [1.35, 0.72], [2, 0.62], [2.5, 0.25], [2.6, -0.5]]; for (let i = 0; i + 1 < prof.length; i++) { const [p, q] = [prof[i], prof[i + 1]]; A.quad('trim', [a, y0 + p[0], p[1]], [b, y0 + p[0], p[1]], [b, y0 + q[0], q[1]], [a, y0 + q[0], q[1]], PALE); } for (const x of [a, b]) A.face && A.at(x, y0, 0, x === a ? -Math.PI / 2 : Math.PI / 2, () => { const o = prof.map(([y, z]) => [x === a ? z : -z, y]); A.face('trim', x === a ? o : o.slice().reverse(), [], 0, '#bdbcb5'); }); } }
  });
}
function* offices(_, ctx) {
  const A = start(ctx, 0); officeMass(A); yield; officeBase(A); yield;
  const [p, q] = [FOOT[0], FOOT[1]], a = -Math.atan2(p[1] - q[1], p[0] - q[0]) + Math.PI, n = [Math.sin(a), Math.cos(a)]; lettering(ctx, 0, [(p[0] + q[0]) / 2 + n[0] * 0.62, ctx.y + 6.6, (p[1] + q[1]) / 2 + n[1] * 0.62], a, 6.6, 'المكاتب التجارية', 'COMMERCIAL OFFICES', '#33383c');
  A.cbox('metal', 1, 160, 17.4, 0.25, 9, 0.25, '#c8ccd0'); finish(A, ctx); solid(ctx, 0, FOOT, 19);
}
function officesFar(_, ctx) { const A = start(ctx, 0); officeMass(A); officeBase(A, true); finish(A, ctx); }

// ---- Diplomat Tower, 1980s: tan concrete, a deep grid of windows to the two sides with the colonnade, blank walls with one strip of windows on the others ----
const TD = 36.5 * Math.PI / 180, TAN = '#cdbf9e', BLOCK = box4(-16.9, -15, 16.4, 15.4);
function diplomatMass(A, lean) {
  sides(A, BLOCK, 0, (L, i) => { const grid = i % 2; if (grid) { A.quad('deep', [0, 9, 0], [L, 9, 0], [L, 82, 0], [0, 82, 0], '#fff', null, [[0, 0], [9, 0], [9, 17], [0, 17]]); A.quad('concrete', [0, 82, 0], [L, 82, 0], [L, 85, 0], [0, 85, 0], TAN); }
    else { A.quad('concrete', [0, -1, 0], [L, -1, 0], [L, 85, 0], [0, 85, 0], TAN); A.quad('deep', [L * 0.36, 22, 0.05], [L * 0.62, 22, 0.05], [L * 0.62, 82, 0.05], [L * 0.36, 82, 0.05], '#e9e2d2', null, [[0, 0], [3, 0], [3, 14], [0, 14]]); if (!lean) { A.box('trim_', L * 0.36, 21, 0, L * 0.62, 22, 0.6, '#ddd3b8', false); for (let k = 0; k <= 14; k++) A.box('concrete_', L * 0.36, 21.6 + k * 60 / 14, 0, L * 0.62, 22.3 + k * 60 / 14, 0.7, TAN); } } }); flat(A, 'concrete', BLOCK, 85, '#b9a981');
}
function* diplomat(_, ctx) {
  const A = start(ctx, TD); diplomatMass(A); yield; const N = box4(-13.4, -15, 12.9, 15.4); sides(A, N, 0, (L, i) => { if (i % 2) A.quad('glass', [0, -0.5, 0], [L, -0.5, 0], [L, 7, 0], [0, 7, 0], '#6f6a5e'); }); for (const s of [0, 1]) A.quad('concrete', ...(s ? [[-16.9, 7, 15.4], [-13.4, 7, 15.4], [-13.4, 7, -15], [-16.9, 7, -15]] : [[12.9, 7, 15.4], [16.4, 7, 15.4], [16.4, 7, -15], [12.9, 7, -15]]).reverse(), '#a8976f');
  sides(A, BLOCK, 0, (L, i) => { if (!(i % 2)) return; A.box('trim', 0, 7, -0.6, L, 9, 0.35, '#d8ccac'); for (let k = 0; k <= 7; k++) { const x = 0.7 + k * (L - 1.4) / 7; A.box('concrete', x - 0.55, -1, -1.1, x + 0.55, 7, 0, TAN, false); } for (let k = 0; k <= 9; k++) A.box('concrete', k * L / 9 - 0.22, 9, 0, k * L / 9 + 0.22, 82, 0.6, TAN, false); }); yield;
  lettering(ctx, TD, [-17.35, 8, 0], -Math.PI / 2, 8, 'برج الدبلومات', 'DIPLOMAT TOWER', '#4d432c'); finish(A, ctx); solid(ctx, TD, BLOCK, 80);
}
const diplomatFar = (_, ctx) => { const A = start(ctx, TD); diplomatMass(A, true); finish(A, ctx); };

// ---- The Gulf Hotel: four broad fronts of sea-green glass between thin pink piers, deep shafts of pink stone in the cut corners, and a brown crown with slots that arches over every front. Photo of 2025 from the north-west ----
const TG = 1.5 * Math.PI / 180, PINK = '#c9aba1', ROSE = '#ab877c', CROWN = '#84695f', OCT = [[-10, -21.7], [-17.2, -13.8], [-17.1, 13.9], [-8.8, 22.8], [9, 21.9], [16.6, 14.3], [16, -14.8], [9.8, -21.8]];
function gulfMass(A, lean) {
  const Y0 = 9.2, Y1 = 41.5, END = 46.6; flat(A, 'trim', OCT, 45.8, '#978980');
  sides(A, OCT, 0, (L) => {
    const wall = (mat, x0, x1, y0, y1, z, t) => A.quad(mat, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], t);
    if (L < 13) { // a corner: the shaft runs from the ground up to the crown, which spans it and carries the name
      const p = 1.5, d = -3.6; for (const x of [0, L - p]) wall('trim', x, x + p, -1, Y1, 0, PINK); wall('trim', p, L - p, -1, Y1, d, ROSE); A.quad('trim', [p, -1, 0], [p, -1, d], [p, Y1, d], [p, Y1, 0], '#9c7a70'); A.quad('trim', [L - p, -1, d], [L - p, -1, 0], [L - p, Y1, 0], [L - p, Y1, d], '#9c7a70');
      A.box('trim', 0, Y1, d, L, END, 0.35, CROWN); if (!lean) for (let y = 4; y < Y1; y += 3.2) { A.box('trim_', p, y, d, L - p, y + 0.07, d + 0.03, '#86665d', false); for (const x of [0, L - p]) A.box('trim_', x, y, 0, x + p, y + 0.07, 0.03, '#a98c82', false); } return;
    }
    const bays = 3, s = (L - 0.8) / bays, top = (x) => END + 2.7 * Math.sin(Math.PI * x / L); wall('trim', 0, L, 5.8, Y0, 0.02, PINK);
    for (let k = 0; k < bays; k++) { const a = 0.4 + k * s + 0.3, b = a + s - 0.6, m = Math.round((b - a) / 1.55); wall('aqua', a, b, Y0, Y1, 0, '#fff'); A.quad('aqua', [a, Y0, 0.03], [b, Y0, 0.03], [b, Y1, 0.03], [a, Y1, 0.03], '#fff', null, [[0, 0], [m / 2, 0], [m / 2, 9.6], [0, 9.6]]); } for (let k = 0; k <= bays; k++) { const x = 0.4 + k * s; wall('trim', Math.max(0, x - 0.3), Math.min(L, x + 0.3), Y0, Y1, 0.12, PINK); }
    // The stone sweeps out like a skirt over the ground floor, which is dark glass between pink piers.
    const f = [[5.8, 0.02], [4.9, 0.35], [4.2, 1.1], [3.8, 2.2], [3.6, 3.4], [3.2, 3.4], [3.2, 0]]; for (let i = 0; i + 1 < f.length; i++) { const [p, q] = [f[i + 1], f[i]]; A.quad('trim', [0, p[0], p[1]], [L, p[0], p[1]], [L, q[0], q[1]], [0, q[0], q[1]], i < 4 ? '#d2b6ac' : PINK); } if (!lean) for (const x of [0, L]) { const o = f.map(([y, z]) => [x ? -z : z, y]); A.at(x, 0, 0, x ? Math.PI / 2 : -Math.PI / 2, () => A.face('trim', x ? o : o.slice().reverse(), [], 0, PINK)); }
    wall('glass', 0, L, -1, 3.2, 0, '#7f8a88'); if (!lean) for (let k = 0; k <= 5; k++) A.box('trim', Math.min(L - 0.7, k * L / 5), -1, 0, Math.min(L, k * L / 5 + 0.7), 3.2, 0.4, PINK, false);
    const n = lean ? 8 : Math.round(L / 1.35), w = L / n; for (let k = 0; k < n; k++) { const x0 = k * w, x1 = x0 + w, a = top(x0), b = top(x1), z = 0.35; A.quad('trim', [x1, b, -0.6], [x0, a, -0.6], [x0, a, z], [x1, b, z], CROWN); A.quad('trim', [x1, 45, -0.6], [x0, 45, -0.6], [x0, a, -0.6], [x1, b, -0.6], '#725b52'); if (lean) { A.quad('trim', [x0, Y1, z], [x1, Y1, z], [x1, b, z], [x0, a, z], CROWN); continue; }
      const c = x0 + w * 0.36, d = x1 - w * 0.36, at = (x) => a + (b - a) * (x - x0) / w, y = Y1 + 1.6, t = Math.min(a, b) - 0.9; A.quad('trim', [x0, Y1, z], [c, Y1, z], [c, at(c), z], [x0, a, z], CROWN); A.quad('trim', [d, Y1, z], [x1, Y1, z], [x1, b, z], [d, at(d), z], CROWN); A.quad('trim', [c, Y1, z], [d, Y1, z], [d, y, z], [c, y, z], CROWN); A.quad('trim', [c, t, z], [d, t, z], [d, at(d), z], [c, at(c), z], CROWN); wall('frame', c, d, y, t, z - 0.25, '#17110f'); A.box('trim', x0 - 0.08, Y1 - 0.5, 0, x0 + 0.08, Y1 + 0.3, 0.75, '#4c3831', false); }
  });
}
function* gulf(_, ctx) {
  const A = start(ctx, TG); gulfMass(A); yield; const [p, q] = [OCT[0], OCT[1]], a = Math.atan2(-0.739, -0.674), m = [(p[0] + q[0]) / 2 + Math.sin(a) * 0.45, (p[1] + q[1]) / 2 + Math.cos(a) * 0.45];
  lettering(ctx, TG, [m[0], ctx.y + 44.1, m[1]], a, 9.2, 'فندق الخليج', 'GULF HOTEL', '#f1ece4'); finish(A, ctx); solid(ctx, TG, OCT, 45);
}
const gulfFar = (_, ctx) => { const A = start(ctx, TG); gulfMass(A, true); finish(A, ctx); };

export const sites = [
  { id: 'diplomat-hotel', name: 'The Diplomat', at: spot(1620, -880), r: 20, replaces: [1360754436, 1360754437, 1360754438], build: hotel, far: hotelFar },
  { id: 'diplomat-offices', name: 'Diplomat Office Towers', at: spot(1634, -789), r: 20, replaces: [1360415078, 1469991379, 1469991380], build: offices, far: officesFar },
  { id: 'diplomat-tower', name: 'Diplomat Tower', at: spot(1408, -916), r: 18, replaces: [483700546], build: diplomat, far: diplomatFar },
  { id: 'gulf-hotel', name: 'Gulf Hotel', at: spot(1903, 1969), r: 26, replaces: [1361765925], build: gulf, far: gulfFar },
];
