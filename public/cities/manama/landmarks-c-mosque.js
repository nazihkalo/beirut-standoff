// Al Fateh Grand Mosque (Ahmed Al Fateh Islamic Centre, 1988). Drawn in the frame of the building: x away from the qibla (east north east), z along the qibla wall, metres from the middle of the dome.
// Outline from the map; heights measured on street photos: hall 15 m, top of the dome 40 m, minarets 70 m.
import { Arch, sides, flat, prism, finish, merlons, solid, low, box4, ngon, spot } from './landmarks-c-kit.js';

const TURN = 24.27 * Math.PI / 180, S = '#eadbb6', S2 = '#f1e5c8', S3 = '#d6c59b', ROOF = '#cbbf9f', DOME = '#f3ecd8';
const HALL = box4(-43.4, -30.5, 41.7, 34.4), WINGS = [box4(-31.6, -36.4, 2, -30.5), box4(-31.4, 34.4, 2, 40.1)], MIHRAB = box4(-46.2, -15.1, -43.4, 15.5), DOORS = [box4(41.7, -5.7, 54.1, 8.8), box4(2, -40.4, 13, -30.5), box4(2, 34.4, 13.3, 43.1)], TOWERS = [[-35.5, 36.1], [-35.7, -32.4]];
// The open court lies between the prayer hall and the entrance; its place in plan is an estimate.
const COURT = box4(24.5, -11, 38.5, 15);
const H = 15;

/** One minaret: a broad shaft with cut corners, a slimmer one on it, the gallery, a small dome. */
function minaret(A, x, z, y0, lean) {
  const cut = (r, c) => [[-r, -r + c], [-r + c, -r], [r - c, -r], [r, -r + c], [r, r - c], [r - c, r], [-r + c, r], [-r, r - c]], ring = (r) => (lean ? box4(-r, -r, r, r) : cut(r, r * 0.42));
  A.at(x, 0, z, 0, () => {
    const taper = (y, r, Y, R, tint) => { const a = ring(r), b = ring(R), n = a.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; A.quad('trim', [a[j][0], y, a[j][1]], [a[i][0], y, a[i][1]], [b[i][0], Y, b[i][1]], [b[j][0], Y, b[j][1]], tint); } };
    taper(y0, 4.05, 34.5, 3.75, S); taper(34.5, 3.75, 38.2, 2.95, S2); taper(38.2, 2.95, 56, 2.75, S);
    if (lean) { A.lathe('trim', [[2.7, 56], [4, 58.5], [4, 60], [3, 60], [3, 63.4], [3.8, 64], [2.7, 65], [2, 67], [0.3, 68.3], [0.1, 71]], 8, S2, { smooth: false }); return; }
    // Narrow screens in long round-headed recesses on the four broad sides.
    for (let k = 0; k < 4; k++) A.at(0, 0, 0, k * Math.PI / 2, () => { for (const [y, h, w, r0, r1, Y0, Y1] of [[7, 23.5, 1.15, 4.05, 3.75, y0, 34.5], [41, 12.5, 0.9, 2.95, 2.75, 38.2, 56]]) { const at = (q) => r0 + (r1 - r0) * (q - Y0) / (Y1 - Y0) + 0.04, z0 = at(y), z1 = at(y + h), W = w / 2, e = 0.28; A.quad('screen', [-W, y, z0], [W, y, z0], [W, y + h, z1], [-W, y + h, z1], '#d8c79c');
      for (const s of [-1, 1]) A.quad('trim_', [s * (W + e / 2) - e / 2, y, z0 + 0.1], [s * (W + e / 2) + e / 2, y, z0 + 0.1], [s * (W + e / 2) + e / 2, y + h, z1 + 0.1], [s * (W + e / 2) - e / 2, y + h, z1 + 0.1], S2); A.box('trim_', -W - e, y + h, z1, W + e, y + h + 0.4, z1 + 0.16, S2); A.box('trim_', -W - e, y - 0.4, z0, W + e, y, z0 + 0.25, S2); }
      A.box('trim', -0.85, 38.4, 2.7, 0.85, 39.3, 3.85, S2); A.box('trim_', -0.55, 37.7, 2.7, 0.55, 38.4, 3.5, S3); });
    A.lathe('trim', [[2.75, 55.6], [3.05, 56], [3.05, 56.6], [3.4, 57], [3.4, 57.6], [3.8, 58], [3.8, 58.6], [4.1, 58.9], [4.1, 60.1], [3.85, 60.1], [3.85, 59.1], [0, 59.1]], 20, S2, { smooth: false });
    for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832; A.at(Math.cos(a) * 3.55, 57.62, Math.sin(a) * 3.55, -a, () => A.cbox('trim_', 0, 0, 0, 0.5, 0.36, 0.5, S3)); }
    A.lathe('dark', [[2.35, 59.1], [2.35, 63.4]], 12, '#4a4030', { smooth: false });
    for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * 6.2832; A.at(Math.cos(a) * 2.95, 0, Math.sin(a) * 2.95, -a, () => { A.box('trim', -0.32, 59.1, -0.36, 0.32, 62.6, 0.36, S, false); }); }
    A.lathe('trim', [[3.25, 62.3], [3.25, 63.3], [3.95, 63.8], [3.95, 64.4], [2.95, 64.5], [2.85, 65.4], [2.65, 65.5], [2.5, 66.3], [2, 67.2], [1.2, 67.9], [0.35, 68.2], [0.2, 68.5]], 20, S2);
    finial(A, 0, 68.3, 0, 2.7);
  });
}
/** Two balls and the crescent, in dark bronze. */
function finial(A, x, y, z, h) {
  A.at(x, y, z, 0, () => { A.lathe('metal_', [[0.06, 0], [0.09, h * 0.12], [h * 0.09, h * 0.2], [0.07, h * 0.29], [h * 0.065, h * 0.37], [0.05, h * 0.45], [0.05, h * 0.6]], 8, '#8a7444'); const n = 12, r = h * 0.17, cy = h * 0.79; for (let i = 0; i < n; i++) { const p = (k) => { const a = -Math.PI / 2 + (k / n - 0.5) * 5.1, w = 0.42 * Math.sin(Math.PI * k / n) + 0.03; return [[Math.cos(a) * r, cy + Math.sin(a) * r], [Math.cos(a) * r * (1 - w), cy + Math.sin(a) * r * (1 - w) + 0]]; }, [a, b] = p(i), [c, d] = p(i + 1); A.quad('metal_', [c[0], c[1], 0.05], [a[0], a[1], 0.05], [b[0], b[1], 0.05], [d[0], d[1], 0.05], '#8a7444'); A.quad('metal_', [a[0], a[1], -0.05], [c[0], c[1], -0.05], [d[0], d[1], -0.05], [b[0], b[1], -0.05], '#8a7444'); } });
}
/** The dome: white fibreglass, nearly half a ball, with ribs that meet in pointed scallops at its foot. */
function dome(A, lean) {
  const R = 12.6, Y = 26.8, P = [], n = lean ? 7 : 14; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; P.push([Math.max(0.02, Math.cos(a) * R), Y + Math.sin(a) * 13.2]); }
  A.lathe('plain', P, lean ? 20 : 40, DOME); if (lean) return;
  const at = (a, t, o = 0.05) => { const c = Math.cos(t) * (R + o); return [Math.cos(a) * c, Y + Math.sin(t) * (13.2 + o), Math.sin(a) * c]; }, line = (f, k, w, tint) => { for (let i = 0; i < k; i++) { const [a, t] = f(i / k), [b, u] = f((i + 1) / k), p = at(a - w / Math.cos(t), t), q = at(a + w / Math.cos(t), t), r = at(b + w / Math.cos(u), u), s = at(b - w / Math.cos(u), u), N = (v) => { const l = Math.hypot(v[0], v[1] - Y, v[2]); return [v[0] / l, (v[1] - Y) / l, v[2] / l]; }; A.quad('plain_', q, p, s, r, tint, [N(q), N(p), N(s), N(r)]); } };
  for (let i = 0; i < 32; i++) { const a = i / 32 * 6.2832, d = 6.2832 / 64; line((k) => [a, 0.42 + k * 0.98], 6, 0.0065, '#cfc4a8'); for (const s of [-1, 1]) line((k) => [a + s * d * (1 - k * k), 0.02 + k * 0.4], 4, 0.006, '#cfc4a8'); }
  finial(A, 0, Y + 13.1, 0, 4.4);
}
const rows = (from, to, n) => Array.from({ length: n }, (_, i) => from + (i + 0.5) * (to - from) / n);

function* build(_, ctx) {
  const A = new Arch(), y = low(ctx, TURN, HALL) - 0.3, top = ctx.y;
  A.m.makeRotationY(TURN).setPosition(ctx.x, top, ctx.z); const base = y - top;
  // The hall: tall round-headed recesses, each with a carved screen set back in it.
  const arch = (x) => [{ kind: 'round', x, y: 0.05, w: 3.1, h: 11.2, depth: 0.75, fill: 'trim', fillTint: '#e2cd9c', n: 10 }];
  const screen = (x, y0, w, h, z) => { const n = 8, p = [[x - w / 2, y0], [x + w / 2, y0]]; for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; p.push([x + Math.cos(a) * w / 2, y0 + h - w / 2 + Math.sin(a) * w / 2]); } A.face('screen', p, [], z, '#dccb9e'); A.band('trim_', p, z + 0.14, z, S3, true); };
  // Sides of HALL as `sides` gives them, by length and direction.
  const E = 41.7, W = -43.4, N = -30.5, Z = 34.4;
  const front = (ox, oz, a, L, xs) => A.at(ox, 0, oz, a, () => { A.wall('trim', 0, L, base, H, xs.flatMap(arch), { tint: S, trim: S2 }); for (const x of xs) screen(x, 2.4, 1.85, 7.9, -0.72); });
  front(E, Z, Math.PI / 2, Z - N, [...rows(4.1, 25, 5), ...rows(40.6, 60.8, 5)]); yield;
  front(W, Z, 0, E - W, [...rows(60.5, 81, 5)]); yield; front(E, N, Math.PI, E - W, [...rows(4.1, 25, 5)]); yield;
  A.at(W, 0, N, -Math.PI / 2, () => A.wall('trim', 0, Z - N, base, H, [6, 11.2, 53.7, 58.9].map((x) => ({ kind: 'round', x, y: 3, w: 1.5, h: 8.6, depth: 0.5, fill: 'screen', fillTint: '#d8c79c' })), { tint: S }));
  const C = COURT.map((p) => [p[0], -p[1]]); A.turned(() => A.face('concrete', HALL.map((p) => [p[0], -p[1]]), [C], H, ROOF));
  A.sweep('trim', HALL, [[0, H - 2.2], [0.14, H - 2.15], [0.14, H - 1.8], [0, H - 1.75], [0, H - 0.6], [0.3, H - 0.4], [0.3, H], [-0.6, H]], S2); yield; merlons(A, HALL, H); yield;
  // The court: paved in pale stone, arches on its four sides.
  flat(A, 'trim', COURT, 0.25, '#e9dfc8'); { const [x0, z0, x1, z1] = [24.5, -11, 38.5, 15]; for (const [ox, oz, a, L, n] of [[x0, z0, 0, x1 - x0, 3], [x1, z0, -Math.PI / 2, z1 - z0, 6], [x1, z1, Math.PI, x1 - x0, 3], [x0, z1, Math.PI / 2, z1 - z0, 6]]) A.at(ox, 0, oz, a, () => A.wall('trim', 0, L, 0.2, H, rows(0.6, L - 0.6, n).map((x) => ({ kind: 'round', x, y: 0.25, w: 3, h: 9.5, depth: 0.7, fill: 'plain', fillTint: '#8f7e5c' })), { tint: S2 })); } yield;
  // Low galleries beside the minarets, open arches.
  for (const [i, w] of WINGS.entries()) { const [[x0, z0], , [x1, z1]] = w; A.at(i ? x0 : x1, 0, i ? z1 : z0, i ? 0 : Math.PI, () => A.wall('trim', 0, x1 - x0, base, 9.2, rows(0.8, 32.6, 7).map((x) => ({ kind: 'round', x, y: 0.05, w: 3.3, h: 7.2, depth: 0.9, fill: 'plain', fillTint: '#7d6c4c' })), { tint: S }));
    for (const x of [x0, x1]) A.at(x, 0, x === x0 ? z0 : z1, x === x0 ? -Math.PI / 2 : Math.PI / 2, () => A.quad('trim', [0, base, 0], [z1 - z0, base, 0], [z1 - z0, 9.2, 0], [0, 9.2, 0], S)); flat(A, 'concrete', w, 9.2, ROOF); merlons(A, w, 9.2, { skip: [] }); } yield;
  // The mihrab's wall and the three porches, higher than the hall's arches, with one great arch each.
  prism(A, 'trim', MIHRAB, base, 13, S, ROOF); merlons(A, MIHRAB, 13);
  for (const [i, d] of DOORS.entries()) { const [[x0, z0], , [x1, z1]] = d, a = [Math.PI / 2, Math.PI, 0][i], L = i ? x1 - x0 : z1 - z0, D = i ? z1 - z0 : x1 - x0, T = i ? 13.5 : 17; A.at([x1, x1, x0][i], 0, [z1, z0, z1][i], a, () => {
    A.wall('trim', 0, L, base, T, [{ kind: 'round', x: L / 2, y: 0.1, w: L * 0.52, h: T * 0.74, depth: 2.2, fill: 'none', n: 14 }], { tint: S2 }); A.quad('trim', [0, 0.1, -2.2], [L, 0.1, -2.2], [L, T * 0.8, -2.2], [0, T * 0.8, -2.2], '#d6c08e');
    for (const x of [L / 2 - 1.75, L / 2, L / 2 + 1.75]) { A.box('plain_', x - 0.78, 0.15, -2.2, x + 0.78, 4.1, -2.1, '#5b3a22'); A.box('plain_', x - 0.05, 0.15, -2.12, x + 0.05, 4.1, -2.04, '#3f2614'); } A.quad('screen', [L / 2 - 2.6, 4.7, -2.15], [L / 2 + 2.6, 4.7, -2.15], [L / 2 + 2.6, T * 0.56, -2.15], [L / 2 - 2.6, T * 0.56, -2.15], '#dccb9e');
    for (const s of [0, 1]) A.at(s ? L : 0, 0, s ? 0 : -D, s ? Math.PI / 2 : -Math.PI / 2, () => A.quad('trim', [0, base, 0], [D, base, 0], [D, T, 0], [0, T, 0], S)); A.quad('trim', [0, T, 0], [L, T, 0], [L, T, -D], [0, T, -D], ROOF); if (T > H) A.quad('trim', [L, H, -D], [0, H, -D], [0, T, -D], [L, T, -D], S);
    for (const x of [L * 0.12, L * 0.88]) A.box('trim_', x - 0.5, 1.5, 0, x + 0.5, T * 0.8, 0.12, '#e3cf9f'); A.box('trim_', 0, T - 1.5, 0, L, T - 1.1, 0.25, S2); }); merlons(A, d, T); } yield;
  // The roof rises in steps: a low hall, corner turrets, the drum with its windows, the dome.
  const two = box4(-21, -19, 21, 23), three = box4(-15.8, -13.8, 15.8, 17.8); A.at(0, 0, 0, 0, () => {
    sides(A, two, 0, (L) => { A.wall('trim', 0, L, H, 19.6, rows(6, L - 6, 6).map((x) => ({ kind: 'round', x, y: H + 1.1, w: 1.7, h: 2.7, depth: 0.35, fill: 'glass', bars: null })), { tint: S }); A.box('trim_', 0, 18.7, 0, L, 19.05, 0.25, S2); }); flat(A, 'concrete', two, 19.6, ROOF); merlons(A, two, 19.6);
    sides(A, three, 0, (L) => { A.quad('trim', [0, 19.6, 0], [L, 19.6, 0], [L, 23, 0], [0, 23, 0], S); A.box('trim_', 0, 22.1, 0, L, 22.45, 0.25, S2); }); flat(A, 'concrete', three, 23, ROOF); merlons(A, three, 23);
    for (const x of [-14.2, 14.2]) for (const z of [-12.2, 16.2]) { const t = box4(x - 3, z - 3, x + 3, z + 3); prism(A, 'trim', t, 19.6, 24.6, S2, ROOF); merlons(A, t, 24.6, { w: 0.7, gap: 0.6 }); } });
  yield;
  A.at(0, 0, 2, 0, () => { const drum = ngon(0, 0, 13.1, 24, Math.PI / 24); sides(A, drum, 0, (L) => A.wall('trim', 0, L, 23, 26.6, [{ kind: 'round', x: L / 2, y: 23.7, w: 1.25, h: 2, depth: 0.3, fill: 'glass', bars: null, n: 6 }], { tint: S })); A.sweep('trim', drum, [[0, 26], [0.35, 26.2], [0.35, 26.7], [-0.7, 26.9]], S2); dome(A); }); yield;
  for (const [x, z] of TOWERS) { minaret(A, x, z, base); yield; }
  // A plinth all round, so that the building stands on something where the ground dips.
  for (const r of [HALL, ...DOORS, MIHRAB]) sides(A, r, 0, (L) => A.box('stone_', 0, base, 0, L, 0.45, 0.12, '#cbb88c', false)); yield;
  finish(A, ctx); for (const r of [HALL, ...WINGS, ...DOORS, MIHRAB]) solid(ctx, TURN, r, 15); for (const [x, z] of TOWERS) solid(ctx, TURN, box4(x - 4, z - 4, x + 4, z + 4), 15);
}
function far(_, ctx) {
  const A = new Arch(); A.m.makeRotationY(TURN).setPosition(ctx.x, ctx.y, ctx.z);
  prism(A, 'trim', HALL, -1, H + 0.7, S, ROOF); for (const w of WINGS) prism(A, 'trim', w, -1, 9.8, S, ROOF); DOORS.forEach((d, i) => prism(A, 'trim', d, -1, i ? 14 : 17.6, S2, ROOF)); prism(A, 'trim', box4(-21, -19, 21, 23), H, 20.2, S, ROOF); prism(A, 'trim', box4(-16.6, -14.6, 16.6, 18.6), 19.6, 24, S2, ROOF);
  A.at(0, 0, 2, 0, () => { A.lathe('trim', [[13.2, 23], [13.2, 26.8]], 16, S); dome(A, true); }); for (const [x, z] of TOWERS) minaret(A, x, z, -1, true); finish(A, ctx);
}
export const site = { id: 'al-fateh-mosque', name: 'Al Fateh Grand Mosque', at: spot(2270, 1669), r: 60, replaces: [29253447], build, far };
