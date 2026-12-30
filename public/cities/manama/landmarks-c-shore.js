// The museum shore: Bahrain National Museum (1988, travertine halls set at 45 degrees along the lagoon, and the arcade with its cast sun screens) and the National Theatre (2012, a bronze box above a woven canopy on thin posts).
// Outlines from the map; heights measured on street photos: arcade 7.5 m, canopy 11 m, bronze box about 24 m.
import { Arch, sides, flat, prism, finish, solid, low, box4, spot, placed, lettering } from './landmarks-c-kit.js';

const TURN = 21 * Math.PI / 180, T = '#efe4ca', T2 = '#e4d7b9', SKIN = '#eee1cf', ROOF = '#d2c8b6', C = '#e6dcc4';
const start = (ctx) => { const A = new Arch(); A.m.makeRotationY(TURN).setPosition(ctx.x, ctx.y, ctx.z); return A; };

// ---- The museum -------------------------------------------------------------------------------------------------------------------------
const PLAN = [[-15.2, 75.9], [7, 75.8], [6.9, 45.6], [16.9, 45.4], [24.1, 52.5], [43.5, 33.7], [27.8, 19], [28.1, 13.7], [42.7, -2], [27.6, -17.5], [27.4, -22.3], [42.3, -38.3], [20.1, -57.9], [13.2, -50.2], [3.2, -50.4], [3.1, -85.9], [-17.7, -85.8], [-17.6, -49.8], [-23, -44.9], [-17.6, -40.2], [-16.6, 8.4], [-27.8, -2], [-46, 16.3], [-27.6, 34.6], [-16.3, 25.4], [-16, 41]];
const turned = (x, z, r) => [[x + r, z], [x, z + r], [x - r, z], [x, z - r]], HALLS = [[turned(23.9, 33.7, 18.4), 12], [turned(23.9, -2, 18.3), 13.5], [turned(22.5, -38.3, 18.6), 12], [turned(-27.5, 16.3, 17.6), 13.5], [box4(-17.7, -85.9, 3.1, -66), 11.5]];
const halls = (A, base) => { prism(A, 'trim', PLAN, base, 6.4, SKIN, ROOF); for (const [r, h] of HALLS) prism(A, 'trim', r, 6, h, SKIN, ROOF); };
/** The arcade: concrete frames on splayed feet every 5.2 m, sun screens between them on both sides, a flat roof. Along x from 0 to L, 7 m deep. */
function arcade(A, L, base) {
  const n = Math.round(L / 5.2), s = L / n, D = 7;
  for (const f of [0, 1]) A.at(f ? 0 : L, 0, f ? D / 2 : -D / 2, f ? 0 : Math.PI, () => {
    for (let k = 0; k <= n; k++) { const x = Math.min(L - 0.3, Math.max(0.3, k * s)), w = 0.28; // a foot like a wedge, then a slim blade that leans out to the roof
      const side = [[-0.7, base], [1.5, base], [1.5, 0.7], [0.42, 2.8], [0.75, 7.1], [0, 7.1], [-0.35, 2.8]]; A.at(x, 0, 0, -Math.PI / 2, () => A.slab('concrete', side, -w, w, C)); }
    for (let k = 0; k < n; k++) { const x0 = Math.max(0.6, k * s + 0.32), x1 = (k + 1) * s - 0.32, m = (x0 + x1) / 2, z0 = 0.12, z1 = 0.52; A.quad('scoop', [x0, 2.95, z0], [x1, 2.95, z0], [x1, 6.85, z1], [x0, 6.85, z1], '#fff'); A.quad('concrete', [x1, 2.95, z0 - 0.12], [x0, 2.95, z0 - 0.12], [x0, 6.85, z1 - 0.12], [x1, 6.85, z1 - 0.12], '#b9ad92'); A.quad('trim_', [m - 0.07, 2.95, z0 + 0.05], [m + 0.07, 2.95, z0 + 0.05], [m + 0.07, 6.85, z1 + 0.05], [m - 0.07, 6.85, z1 + 0.05], '#f3eddc'); A.box('trim_', x0, 2.78, z0 - 0.12, x1, 2.98, z0 + 0.1, C); }
  });
  A.box('concrete', -0.6, 7.1, -D / 2 - 1.1, L + 0.6, 7.55, D / 2 + 1.1, C);
}
const ARMS = [[-92, -82.4, 0, 66], [-88.5, -78.6, -Math.PI / 2, 68]]; // the arm that faces the theatre and the arm along the drive; between them lies the sculpture court
function* museum(_, ctx) {
  const A = start(ctx), base = low(ctx, TURN, PLAN) - ctx.y - 0.3; halls(A, base); yield;
  sides(A, PLAN, 0, (L) => { A.box('trim_', 0, 6.4, -0.35, L, 6.75, 0.06, T2, false); A.box('trim_', 0, base, 0, L, 0.35, 0.14, T2, false); }); for (const [r, h] of HALLS) sides(A, r, 0, (L) => { A.box('trim_', 0, h, -0.4, L, h + 0.35, 0.06, T2, false); A.box('trim_', L * 0.86, h - 2.2, -0.02, L, h - 2, 0.05, '#c9bb98', false); }); yield;
  // Large smooth slabs of travertine: long level joints, and a few upright ones.
  for (const [r, y0, y1] of [[PLAN, 0.35, 6.4], ...HALLS.map(([r, h]) => [r, 6.4, h])]) sides(A, r, 0, (L) => { for (let y = y0 + 1.1; y < y1 - 0.4; y += 1.1) A.quad('trim_', [0, y, 0.015], [L, y, 0.015], [L, y + 0.035, 0.015], [0, y + 0.035, 0.015], '#c3b39c'); const n = Math.round(L / 6); for (let k = 1; k < n; k++) A.quad('trim_', [k * L / n - 0.02, y0, 0.015], [k * L / n + 0.02, y0, 0.015], [k * L / n + 0.02, y1, 0.015], [k * L / n - 0.02, y1, 0.015], '#c3b39c'); }); yield;
  // The way in from the sculpture court: a wide glass front under a deep lintel. Its size is an estimate.
  A.at(-17.2, 0, -21, -Math.PI / 2, () => { A.box('trim', -7.6, 4.9, -0.6, 7.6, 6, 2.6, SKIN); for (const x of [-7.6, 6.8]) A.box('trim', x, base, -0.6, x + 0.8, 4.9, 2.2, SKIN); A.quad('glass', [-6.8, 0.1, 0.3], [6.8, 0.1, 0.3], [6.8, 4.9, 0.3], [-6.8, 4.9, 0.3], '#9fb4b6'); for (let k = 0; k <= 8; k++) A.box('frame', -6.8 + k * 1.7 - 0.04, 0.1, 0.3, -6.8 + k * 1.7 + 0.04, 4.9, 0.42, '#4b4a45', false); A.box('frame', -6.8, 2.6, 0.3, 6.8, 2.7, 0.42, '#4b4a45', false); }); yield;
  // Tall narrow doorways and windows, few of them, as in the real walls.
  for (const [i, xs] of [[7, [5, 12]], [8, [6, 15]], [10, [8, 14]], [11, [9]], [0, [8, 15]], [14, [6, 14]]]) { let k = 0; sides(A, PLAN, 0, (L) => { if (k++ !== i) return; for (const x of xs) if (x < L - 1) { A.box('dark', x - 0.7, 0.3, 0, x + 0.7, 4.2, 0.03, '#7a6f58', false); A.quad('glass', [x - 0.6, 0.35, 0.05], [x + 0.6, 0.35, 0.05], [x + 0.6, 4.1, 0.05], [x - 0.6, 4.1, 0.05], '#9db0b4'); } }); } yield;
  const y = (u, v) => ctx.wide.terrain.at(...placed(ctx, TURN)([u, v])) - ctx.y;
  for (const [u, v, a, L] of ARMS) { const c = Math.cos(a), s = Math.sin(a), at = (d) => [u + c * d, v - s * d], h = Math.min(y(...at(0)), y(...at(L))); A.at(u, h, v, a, () => arcade(A, L, -0.5)); const n = Math.round(L / 5.2); if (ctx.wall) for (let k = 0; k <= n; k++) for (const q of [-3.5, 3.5]) { const d = k * L / n, P = placed(ctx, TURN), p = [u + c * d + s * q, v - s * d + c * q]; ctx.wall(P([p[0] - 0.6, p[1] - 0.6]), P([p[0] + 0.6, p[1] + 0.6]), 2.6); } yield; }
  // Blue planters along the arcade, and sculptures of pale stone in the court: simple shapes, no copies of real works.
  for (const [u, v] of [[-84, -75], [-72, -75], [-52, -75], [-80, -60], [-80, -44], [-80, -28]]) { const g = y(u, v); A.at(u, g, v, 0, () => { A.lathe('plain', [[0.62, 0], [0.8, 1.15], [0.86, 1.15], [0.86, 1.32], [0.7, 1.32], [0.6, 1.1], [0, 1.1]], 14, '#2349a8'); for (let k = 0; k < 14; k++) { const a = k * 2.4, r = 0.5 + 0.35 * ((k * 7) % 5) / 5, q = [Math.cos(a) * r, 2.1 - r * 0.6, Math.sin(a) * r], d = [-Math.sin(a) * 0.1, Math.cos(a) * 0.1]; A.tri('canvas_', [-d[0], 1.1, -d[1]], [d[0], 1.1, d[1]], q, '#70813f'); } }); }
  for (let k = 0; k < 9; k++) { const u = -70 + (k % 3) * 17 + (k * 5) % 4, v = -62 + Math.floor(k / 3) * 17 + (k * 3) % 5, g = y(u, v), h = 2.2 + (k * 7 % 5) * 0.3; A.at(u, g, v, k * 1.3, () => { A.cbox('stone', 0, -0.2, 0, 1.1, 0.8, 1.1, T); if (k % 3 === 0) A.lathe('trim', [[0.42, 0.6], [0.36, h * 0.6], [0.44, h * 0.85], [0.3, h], [0.02, h + 0.35]], 12, T2); else { for (let i = 0; i < 7; i++) A.at(0, 0.6 + i * h / 9, 0, i * (k % 3 === 1 ? 0.3 : 0.16), () => A.cbox('trim', 0.12 * Math.sin(i), 0, 0, 0.8 - i * 0.06, h / 9, 0.5 - i * 0.03, T2)); } }); if (ctx.wall) solid(ctx, TURN, box4(u - 0.55, v - 0.55, u + 0.55, v + 0.55), 1.6); } yield;
  finish(A, ctx); solid(ctx, TURN, PLAN, 6.4);
}
function museumFar(_, ctx) { const A = start(ctx); halls(A, -1); for (const [u, v, a, L] of ARMS) A.at(u, 0, v, a, () => { A.box('trim', 0, 7.1, -4.6, L, 7.55, 4.6, C); A.box('trim', 0, 2.9, -4, L, 7.1, 4, '#c8bc9e'); }); finish(A, ctx); }

// ---- The theatre ------------------------------------------------------------------------------------------------------------------------
const ROOFS = box4(-38, -64.6, 37.8, 64.9), BACK = box4(-32, -57, 30.6, -1.9), FOYER = box4(-20.7, -1.9, 20.8, 43.4), FLOOR = 10.6;
/** The box: leaning walls, highest behind the stage and lower towards the lagoon. */
function box(A) {
  const n = 8, at = (t) => { const w = t > 0.74 ? 15.6 - (t - 0.74) * 10 : 15.6, u = w - 2.6, h = 24.5 - 4.6 * t ** 1.7; return { b: [w, -40.4 + 61 * t], t: [u, -33 + 49 * t], h }; };
  for (let i = 0; i < n; i++) { const p = at(i / n), q = at((i + 1) / n); for (const s of [1, -1]) { const a = [s * p.b[0], FLOOR, p.b[1]], b = [s * q.b[0], FLOOR, q.b[1]], c = [s * q.t[0], q.h, q.t[1]], d = [s * p.t[0], p.h, p.t[1]], uv = [[p.b[1], 0], [q.b[1], 0], [q.t[1], q.h - FLOOR], [p.t[1], p.h - FLOOR]]; if (s > 0) A.quad('bronze', b, a, d, c, '#fff', null, [uv[1], uv[0], uv[3], uv[2]]); else A.quad('bronze', a, b, c, d, '#fff', null, uv); }
    A.quad('bronze', [-q.t[0], q.h, q.t[1]], [q.t[0], q.h, q.t[1]], [p.t[0], p.h, p.t[1]], [-p.t[0], p.h, p.t[1]], '#e9dccb'); }
  const p = at(0), q = at(1); A.quad('bronze', [p.b[0], FLOOR, p.b[1]], [-p.b[0], FLOOR, p.b[1]], [-p.t[0], p.h, p.t[1]], [p.t[0], p.h, p.t[1]], '#fff'); A.quad('bronze', [-q.b[0], FLOOR, q.b[1]], [q.b[0], FLOOR, q.b[1]], [q.t[0], q.h, q.t[1]], [-q.t[0], q.h, q.t[1]], '#fff');
}
function* theatre(_, ctx) {
  const A = start(ctx), base = Math.min(low(ctx, TURN, ROOFS), ctx.y) - ctx.y - 0.4; const [[x0, z0], , [x1, z1]] = ROOFS; let floor = 0.22; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 8; j++) floor = Math.max(floor, Math.min(0.9, ctx.wide.terrain.at(...placed(ctx, TURN)([x0 + (x1 - x0) * i / 4, z0 + (z1 - z0) * j / 8])) - ctx.y + 0.06));
  prism(A, 'trim', box4(x0 + 0.5, z0 + 0.5, x1 - 0.5, z1 - 0.5), Math.max(base, -2.5), floor, '#d9d0bd', '#e6ddca'); yield; // the terrace it stands on, at the water's edge
  // The canopy: woven underside, a thin white rim, posts.
  A.quad('weave', [x0, FLOOR, z0], [x1, FLOOR, z0], [x1, FLOOR, z1], [x0, FLOOR, z1], '#fff', null, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]); A.quad('weave', [x0, FLOOR + 0.55, z1], [x1, FLOOR + 0.55, z1], [x1, FLOOR + 0.55, z0], [x0, FLOOR + 0.55, z0], '#cfc8b8', null, [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]);
  sides(A, ROOFS, 0, (L) => { A.quad('frame', [0, FLOOR, 0], [L, FLOOR, 0], [L, FLOOR + 0.55, 0], [0, FLOOR + 0.55, 0], '#efece4'); const n = Math.round(L / 9.2); for (let k = 0; k <= n; k++) { const x = 1.6 + k * (L - 3.2) / n; if (k < n) A.at(x, 0, -1.6, 0, () => A.lathe('metal', [[0.17, 0.2], [0.17, FLOOR]], 8, '#e6e6e2')); if (k < n) for (const f of [0.25, 0.75]) { const q = x + f * (L - 3.2) / n; A.box('frame_', q - 0.05, FLOOR + 0.55, -2.6, q + 0.05, FLOOR + 0.8, 0.5, '#f1eee6', false); } } }); yield;
  // White stone round the stage, glass round the foyer that looks over the lagoon.
  sides(A, BACK, 0, (L, i) => { A.quad('stone', [0, 0.2, 0], [L, 0.2, 0], [L, FLOOR, 0], [0, FLOOR, 0], '#f3eee1'); for (let k = 1; k < 7; k++) A.box('trim_', 0, 0.2 + k * 1.5, 0, L, 0.25 + k * 1.5, 0.03, '#ddd5c2', false); if (i !== 2) for (const x of [L * 0.3, L * 0.7]) { A.quad('glass', [x - 1.1, 0.25, 0.05], [x + 1.1, 0.25, 0.05], [x + 1.1, 3.1, 0.05], [x - 1.1, 3.1, 0.05], '#8fa2a8'); } });
  sides(A, FOYER, 0, (L, i) => { if (i === 0 && L < 1) return; A.quad('glass', [0, 0.2, 0], [L, 0.2, 0], [L, FLOOR, 0], [0, FLOOR, 0], '#b9d6cf'); const n = Math.round(L / 2.1); for (let k = 0; k <= n; k++) { const x = k * L / n; A.box('frame_', x - 0.03, 0.2, 0, x + 0.03, FLOOR, 0.45, '#cfe3dc', false); } A.box('frame_', 0, 5.2, 0, L, 5.28, 0.1, '#dfe8e4', false); }); yield;
  box(A); yield; lettering(ctx, TURN, [-32.1, 7, -42], -Math.PI / 2, 9, 'مسرح البحرين الوطني', 'BAHRAIN NATIONAL THEATRE', '#6b5232');
  finish(A, ctx); solid(ctx, TURN, BACK, 10); solid(ctx, TURN, FOYER, 10);
}
function theatreFar(_, ctx) { const A = start(ctx); prism(A, 'trim', ROOFS, FLOOR, FLOOR + 0.6, '#ded8ca', '#cfc8b8'); prism(A, 'trim', BACK, -1, FLOOR, '#f3eee1'); prism(A, 'glass', FOYER, -1, FLOOR, '#b9d6cf'); box(A); finish(A, ctx); }

export const sites = [
  { id: 'national-museum', name: 'Bahrain National Museum', at: spot(2270, -776), r: 45, replaces: [28582671], build: museum, far: museumFar },
  { id: 'national-theatre', name: 'Bahrain National Theatre', at: spot(2312, -957), r: 60, replaces: [605434146, 1581964404, 1581964405], build: theatre, far: theatreFar },
];
