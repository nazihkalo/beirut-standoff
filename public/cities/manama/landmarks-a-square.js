// What faces Bab Al Bahrain across its square: Unitag House with the fluted low block under a folded roof edge, and the silver panel front of the Murad Building. Forms from street photos of 2017 to 2025.
// Outlines from the map. The heights are counted on the photos: low block about 13 m, offices 24 m, sign block 28 m (the map gives the whole of it 40 m).
import { edges, flip, lid, rand, painted, floor, shops, rect } from './landmarks-a-kit.js';
const BROWN = '#b39a86', DARK = '#5b4c42', EAVE = '#a78c78';
const FOOT = [[-82.5, -3.5], [-99.9, -32.3], [-117.2, -21.8], [-99.7, 7]], LONG = 33.7, DEEP = 20.1, BACK = 27.3; // the long side looks at the square; behind the block a strip of two floors
const MURAD = [[-56.7, 1.7], [-68.7, 8.4], [-58, 27.7], [-55, 33.1], [-43, 26.4]], MURAD_H = 20.2;
export const REPLACED = [484131166, 484131167, 484077653];
/** Brown offices: a band of windows and a band of wall. */
const offices = () => painted('unitag', [64, 64], [3, 3.5], (g) => { g.fillStyle = '#8f7a68'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#39474f'; g.fillRect(0, 14, 64, 30); g.fillStyle = '#8fa3ab'; g.fillRect(3, 16, 26, 11); g.fillStyle = '#b8ab9b'; g.fillRect(0, 44, 64, 3); g.fillRect(30, 14, 4, 30); });
/** Silver panels round nearly square windows. */
const silver = () => painted('silver', [64, 64], [3.2, 3.3], (g) => { g.fillStyle = '#b4b9bb'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#6f777b'; g.fillRect(0, 0, 64, 1); g.fillRect(0, 0, 1, 64); g.fillStyle = '#d3d7d7'; g.fillRect(6, 9, 52, 46); g.fillStyle = '#48626f'; g.fillRect(9, 12, 46, 40); g.fillStyle = '#86a4b2'; g.fillRect(11, 14, 20, 17); g.fillStyle = '#c4c9ca'; g.fillRect(31, 12, 3, 40); }, { roughness: 0.4, metalness: 0.25 });
const name = () => painted('unitagName', [256, 32], null, (g, w, h) => { g.fillStyle = '#9b8269'; g.fillRect(0, 0, w, h); g.fillStyle = '#f1ede4'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 25px "Helvetica Neue", Arial, sans-serif'; g.fillText('UNITAG HOUSE', w / 2, h / 2 + 1, 246); });

/** One side of the low block: shops, close upright fins before a dark wall, a roof edge folded like paper. */
function fluted(A, S, L, seed) {
  shops(A, S, 0.3, L - 0.3, { seed, kinds: [8, 7, 4, 3, 14], awn: 0.08, shut: 0.05, w: 4.2, out: false, tint: '#8c7867' });
  A.quad('frame', [0, 3.5, -0.7], [L, 3.5, -0.7], [L, 13, -0.7], [0, 13, -0.7], DARK); A.box('plain', 0, 3.5, -0.7, L, 3.95, 0.55, BROWN); const n = Math.round(L / 1.05); for (let k = 0; k <= n; k++) { const x = Math.min(L - 0.15, Math.max(0.15, k * L / n)); A.box('plain', x - 0.15, 3.95, -0.7, x + 0.15, 11.9, 0.4, BROWN, false); }
  const m = Math.round(L / 6.7), w = L / m; for (let k = 0; k < m; k++) for (const s of [0, 1]) { const a = (k + s * 0.5) * w, b = a + w / 2, ya = s ? 13.3 : 11.7, yb = s ? 11.7 : 13.3; A.quad('canvas', [a, ya, 1.3], [b, yb, 1.3], [b, 13.3, -3.5], [a, 13.3, -3.5], EAVE); A.quad('canvas', [a, ya - 0.5, 1.3], [b, yb - 0.5, 1.3], [b, yb, 1.3], [a, ya, 1.3], '#c2aa97'); A.quad('canvas', [a, ya - 0.5, 1.3], [b, yb - 0.5, 1.3], [b, 12.8, -0.7], [a, 12.8, -0.7], '#7d6858'); }
}
/** P and Q take the two pictures, N the name, S the sheet of the shops. */
export function* avenue(A, S, P, Q, N, ctx) {
  const [p, q] = FOOT, y = floor(ctx, FOOT) + 0.03, a = -Math.atan2(q[1] - p[1], q[0] - p[0]), both = (x, h, z, t, fn) => A.at(x, h, z, t, () => { P.m = N.m = A.m; fn(); });
  for (const [x, z, t, L, s] of [[0, 0, 0, LONG, 3], [0, -DEEP, -Math.PI / 2, DEEP, 4], [LONG, 0, Math.PI / 2, DEEP, 5]]) { A.at(p[0], y, p[1], a, () => A.at(x, 0, z, t, () => fluted(A, S, L, s))); yield; }
  A.at(p[0], y, p[1], a, () => {
    lid(A, 'plain', rect(0, -DEEP, LONG, 0), 13.28, '#9c9080'); A.box('plain', 0, -1, -BACK, LONG, 7.4, -DEEP, '#c3b3a0', false); A.quad('plain', [LONG, 7, -DEEP], [0, 7, -DEEP], [0, 13.3, -DEEP], [LONG, 13.3, -DEEP], BROWN);
    const walls = (x0, z0, x1, z1, y0, y1, fn) => { for (const [x, z, t, L] of [[x0, z1, 0, x1 - x0], [x1, z1, Math.PI / 2, z1 - z0], [x1, z0, Math.PI, x1 - x0], [x0, z0, -Math.PI / 2, z1 - z0]]) both(x, 0, z, t, () => fn(L, y0, y1)); lid(A, 'plain', rect(x0, z0, x1, z1), y1, '#a2978a'); };
    walls(1.5, -26, 27, -5.5, 7, 23.9, (L, y0, y1) => { P.quad('offices', [0, y0, 0], [L, y0, 0], [L, y1, 0], [0, y1, 0]); A.box('plain', 0, y1 - 0.3, -0.2, L, y1 + 0.7, 0.15, '#b7a695', false); });
    walls(4, -23, 20, -9, 23.9, 28.4, (L, y0, y1) => { A.quad('plain', [0, y0, 0], [L, y0, 0], [L, y1, 0], [0, y1, 0], '#9b8269'); N.quad('name_', [0.8, y0 + 1.6, 0.05], [L - 0.8, y0 + 1.6, 0.05], [L - 0.8, y0 + 1.6 + (L - 1.6) / 8, 0.05], [0.8, y0 + 1.6 + (L - 1.6) / 8, 0.05], '#fff', null, [[0, 0], [1, 0], [1, 1], [0, 1]]); });
  }); yield;
  const g = floor(ctx, MURAD) + 0.03; for (const [i, e] of edges(flip(MURAD)).entries()) { A.at(e.x, g, e.z, e.a, () => { const H = e.L / 2; Q.m = A.m; Q.quad('silver', [-H, 4, 0], [H, 4, 0], [H, MURAD_H, 0], [-H, MURAD_H, 0]); A.box('plain', -H, MURAD_H, -0.3, H, MURAD_H + 0.9, 0.1, '#c0c4c4', false); A.quad('plain', [-H, -1, 0], [H, -1, 0], [H, 4, 0], [-H, 4, 0], '#8f9496'); if (e.L > 9) shops(A, S, -H, H, { seed: 60 + i, awn: 0.1, shut: 0.08, w: 4.4, out: false, tint: '#8b9194' }); }); yield; }
  lid(A, 'plain', MURAD, g + MURAD_H, '#a7a9a6'); for (let k = 0; k < 7; k++) A.cbox('frame', -57 + 6 * rand(k), g + MURAD_H, 14 + 7 * rand(k + 20), 0.12, 3 + 3 * rand(k + 40), 0.12, '#c9ccca'); // the aerials on its roof
  yield;
}
export const pictures = () => ({ offices: offices(), silver: silver(), name: name() });
export function avenueFar(A, ctx) {
  const y = ctx.wide.terrain.at(...FOOT[0]), [p, q] = FOOT; A.at(p[0], y, p[1], -Math.atan2(q[1] - p[1], q[0] - p[0]), () => { A.box('plain', 0, -1, -BACK, LONG, 13, 0, BROWN, false); A.box('plain', 1.5, 13, -26, 27, 24.4, -5.5, '#7d7065', false); A.box('plain', 4, 24.4, -23, 20, 28.4, -9, '#9b8269', false); });
  for (const e of edges(flip(MURAD))) A.at(e.x, y, e.z, e.a, () => A.quad('plain', [-e.L / 2, -1, 0], [e.L / 2, -1, 0], [e.L / 2, MURAD_H + 0.9, 0], [-e.L / 2, MURAD_H + 0.9, 0], '#97a1a5')); lid(A, 'plain', MURAD, y + MURAD_H, '#a7a9a6');
}
