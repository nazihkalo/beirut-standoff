// Two towers of the skyline: Liberation Tower (372 m, the height of its parts on the map) and the Central Bank (240 m on the map).
import { along, closeOff, edges, geo, low, own, pave, plainBlock, Q, ring } from './landmarks-b-kit.js';

// ---------- Liberation Tower ----------
const LT = [-242, 853], WHITE = '#e4e2dc', GREY = '#b9bcbd', DARK = '#3b4248';
const shaftR = (y) => 9.4 - 2.6 * Math.min(1, y / 150);
function liberation(A, y, full) {
  const n = full ? 24 : 10, o = { smooth: full };
  A.at(LT[0], y, LT[1], 0, () => {
    A.lathe('trim', [[9.4, -2], ...(full ? [0, 30, 60, 90, 120] : [0]).map((h) => [shaftR(h), h]), [6.8, 150], [6.8, 166]], n, WHITE, o);
    // the plate at 120 to 128 m, on struts; then the big pod from 155 to 190 m
    A.lathe('trim', [[7.2, 106], [10, 112], [20.6, 119.6], [21.8, 120.6]], n, GREY, o); A.lathe('dark', [[21.5, 120.6], [21.5, 124]], n, '#fff', o); A.lathe('trim', [[21.8, 124], [21.8, 127], [20, 128], [6.9, 129]], n, WHITE, o);
    A.lathe('trim', [[6.8, 148], [14.8, 157], [17.2, 159.6], [17.4, 160], [17.4, 162], [15.3, 162.6]], n, WHITE, o); A.lathe('dark', [[15, 162.6], [15, 166]], n, '#fff', o); A.lathe('trim', [[15.3, 166], [15.3, 171]], n, GREY, o); A.lathe('dark', [[15, 171], [15, 175]], n, '#fff', o);
    A.lathe('trim', [[15.3, 175], [18.8, 177], [19, 177.2], [19, 179], [15.3, 179.8], [15.3, 187], [13, 190], [5.6, 190.4], [5.2, 197]], n, WHITE, o);
    A.lathe('trim', [[5.2, 197], [3.4, 200], [2.7, 214], [2.4, 262], [1.7, 312], [0.9, 350], [0.35, 366], [0, 372]], full ? 12 : 6, WHITE, o);
    if (!full) return; for (const [h, r] of [[199, 7.2], [204, 6.2], [209, 5.2], [262, 3.2], [312, 2.5]]) A.lathe('trim', [[2, h - 0.8], [r, h], [r, h + 0.9], [2, h + 1.4]], 16, GREY);
    for (let i = 0; i < 12; i++) A.at(0, 0, 0, i / 12 * 6.2832, () => { // struts under the plate and the pod
      A.quad('trim', [-0.35, 104, 7.4], [0.35, 104, 7.4], [0.35, 119, 20.3], [-0.35, 119, 20.3], '#d2d2cd'); A.quad('trim', [-0.35, 146, 7.1], [0.35, 146, 7.1], [0.35, 158, 16.4], [-0.35, 158, 16.4], '#d2d2cd');
    });
    // rows of long pointed panes up to the plate, every other row shifted by half
    for (let k = 0; k < 24; k++) for (let i = 0; i < 18; i++) A.at(0, 0, 0, (i + (k % 2) / 2) / 18 * 6.2832, () => { const a = 6 + k * 4, r = (h) => shaftR(h) + 0.05, w = 1.25 * shaftR(a) / 9.4; A.quad('trim_', [0, a, r(a)], [w, a + 2.6, r(a + 2.6) - 0.08], [0, a + 7, r(a + 7)], [-w, a + 2.6, r(a + 2.6) - 0.08], '#cbccc8'); });
  });
}
/** Two smooth fins stand out from the shaft, one on the north and one on the south side: seen on photos from the west. */
function fins(A, y) { for (const a of [-2.86, 0.283]) A.at(LT[0], y, LT[1], a, () => { for (let k = 0; k < 4; k++) { const h0 = k ? k * 27 : -2, h1 = (k + 1) * 27, r = (h) => shaftR(Math.max(0, h)) + 1.7 * (1 - h / 125), w = (h) => 2.3 - h / 100, p = (x, h, z) => [x * w(h), h, z]; A.quad('trim', p(-1, h0, r(h0)), p(1, h0, r(h0)), p(1, h1, r(h1)), p(-1, h1, r(h1)), '#eceae4'); for (const s of [1, -1]) { const q = [p(s, h0, r(h0)), p(s, h0, 5), p(s, h1, 5), p(s, h1, r(h1))]; if (s < 0) q.reverse(); A.quad('trim', ...q, '#8f9698'); } } }); }
// The telephone building at its foot: stepped blocks of tan panels, a round hall on top, gabled porches on the west, and white funnels for the air beside it. Heights read from street photos against the shaft.
const TEL = [[-274.5, 928.6], [-288, 918.1], [-281.3, 882.7], [-269.8, 890.3], [-215.7, 873.4], [-216.9, 822], [-245.3, 822.7], [-245.5, 814.5], [-200, 813.3], [-198.9, 858.5], [-178, 858], [-177.3, 885.5]], TAN = '#b99f88', EDGE = '#9d8470';
function panels(A, L, y0, y1, seed) { // upright panels, some of them set forward, narrow dark windows between
  const n = Math.max(1, Math.round(L / 3.4)), s = L / n; for (let k = 0; k < n; k++) { const x = k * s, on = (k * 7 + seed) % 5 < 2; if (on) A.box('trim', x + 0.1, y0, 0, x + s - 0.1, y1 - 1.2, 0.8, '#c4aa92', false); else if ((k + seed) % 3) for (const e of [0.3, 0.7]) Q(A, 'dark', x + s * e - 0.3, y1 - 4.6, x + s * e + 0.3, y1 - 1.4, 0.04, '#fff'); A.box('trim_', x - 0.05, y0, 0, x + 0.05, y1, 0.05, EDGE, false); } A.box('trim', 0, y1 - 0.4, -0.3, L, y1 + 0.5, 0.15, '#cbb29a');
}
function* exchange(A, ctx, y) {
  yield* plainBlock(A, 'trim', TEL, y - 1.5, y + 9, TAN, '#a89583'); yield* edges(A, TEL, (L, i) => { if (L > 5) panels(A, L, y - 0.5, y + 9, i); });
  A.at(-250, y, 902, 0.303, () => { for (const [w, d, a, b, x, z] of [[46, 25, 8.5, 13.5, 0, 0], [31, 21, 13, 17.2, -3, -0.5]]) A.at(x, 0, z, 0, () => { A.box('trim', -w / 2, a, -d / 2, w / 2, b, d / 2, TAN); A.sides(w, d, (l, i) => A.at(-l / 2, 0, 0, 0, () => panels(A, l, a, b, i + 1))); }); A.lathe('kwSea', [[9.2, 17], [9.2, 20]], 24, '#4b4c48'); A.lathe('trim', [[9.5, 20], [9.6, 20.8], [8.8, 21], [0, 21.4]], 24, TAN); for (let i = 0; i < 24; i++) A.at(0, 0, 0, i / 24 * 6.2832, () => A.box('trim_', -0.12, 17, 9, 0.12, 20, 9.5, EDGE, false)); A.lathe('trim', [[2.4, 17], [2.4, 23.4], [2.1, 23.6], [0, 23.7]], 16, TAN); A.at(8.2, 0, 5, 0, () => A.lathe('trim', [[2.3, 13], [2.3, 24], [2, 24.2], [0, 24.3]], 14, '#c4aa92')); }); yield;
  // porches: a gable on two posts over each door of the west end, and round the corner
  for (const [p, q, n] of [[[-288, 918.1], [-281.3, 882.7], 4], [[-274.5, 928.6], [-240, 913.3], 3]]) along(A, ...(p[0] < -280 ? [q, p] : [p, q]), (L) => { for (let k = 0; k < n; k++) A.at((k + 0.5) * L / n, y, 0, 0, () => { const w = 3, e = 3.6; for (const s of [-1, 1]) { A.box('trim', s * w - 0.35, -1, e - 0.8, s * w + 0.35, 3.4, e - 0.1, '#c4aa92'); const r = [[0, 5.3, 0], [0, 5.3, e + 0.3], [s * (w + 0.8), 3.3, e + 0.3], [s * (w + 0.8), 3.3, 0]]; if (s < 0) r.reverse(); A.quad('trim', ...r, '#d9bd9f'); const u = r.map((v) => [v[0], v[1] - 0.35, v[2]]).reverse(); A.quad('trim', ...u, '#a08268'); } A.face('trim', [[-w - 0.8, 2.95], [w + 0.8, 2.95], [w + 0.8, 3.3], [0, 5.3], [-w - 0.8, 3.3]], [], e + 0.3, '#cbb29a'); Q(A, 'dark', -1.6, -0.2, 1.6, 2.7, 0.9, '#fff'); }); }); yield;
  for (const [x, z, k] of [[-259, 836, 14], [-265.5, 833.5, 15.5], [-262.5, 842, 14.5], [-294, 926, 18]]) { const g = ctx.wide.terrain.at(x, z); A.at(x, g, z, 0, () => { A.lathe('trim', [[1.75, -1], [1.7, k - 4.6], [2.9, k - 1.9]], 16, WHITE); A.lathe('dark', [[2.75, k - 1.9], [2.75, k - 1]], 16, '#fff'); A.lathe('trim', [[2.95, k - 1], [2.95, k], [2.4, k + 0.05], [0, k - 0.1]], 16, WHITE); }); closeOff(ctx, ring(x, z, 1.8, 6), 8); }
  // the covered way from the tower to the building
  along(A, [-250.5, 862], [-256, 886], (L) => A.box('trim', 0, y + 8.8, -2, L, y + 11.8, 1.6, '#b5b3a8')); closeOff(ctx, TEL, 12); yield;
}
function* buildLT(A, ctx) { own(ctx); const y = low(ctx.wide, ring(...LT, 9, 8)); liberation(A, y, true); yield; fins(A, y); yield* exchange(A, ctx, low(ctx.wide, TEL.slice(0, 5))); closeOff(ctx, ring(...LT, 9.4, 10), 60); yield; }
export const tower = { id: 'kw-liberation-tower', name: 'Liberation Tower', at: geo(-242, 853), r: 14, replaces: [1585462895, 1456434409, 1470396060, 1470396061, 1470396062, 1470396063, 1476369191], build: buildLT, far(A, ctx) { liberation(A, low(ctx.wide, ring(...LT, 9, 8)), false); } };

// ---------- Central Bank ----------
// Two walls of pale stone with thin slots meet in an upright edge that looks inland. Their free edges bend inwards on the way up, so that the top is some 0.6 as wide as the foot; the stone is cut at a slant and green glass fills the corner above it.
// The side towards the sea is blue-grey glass behind slanting ribs. Read from six street photos (mapillary, 2022-11): the shares of the height are measured there, the 240 m are the map's.
const POD = [[-133.2, -725], [16.1, -575.7], [19.1, -572.5], [25.8, -565.8], [31.4, -571.2], [38.7, -563.7], [69.7, -593.9], [57.3, -606.6], [69.5, -618.4], [-80.6, -773.5]], TRI = [[-97.8, -692], [-53.7, -648.2], [-9.3, -689.1]], STONE = '#e0d3ba', TIP = '#5f9a8c', SEAGLASS = '#6f8799', TOP = 240, HIGH = 236, CUT = 212, H = 20;
const HOUSE = [[-97, -690.5], ...POD.slice(1, 9), [0.7, -689.5]]; // the low building behind the tower; before its glass side lies an open court
const wide = (h) => 1 - 0.4 * Math.max(0, h / TOP) ** 1.7;
function bank(A, y, full) {
  const levels = Array.from({ length: full ? 17 : 7 }, (_, k, a = full ? 16 : 6) => k / a * HIGH);
  for (const i of [0, 1]) along(A, TRI[i], TRI[i + 1], (L) => {
    const at = (h, m = 0) => (i ? L * wide(h) - m : L * (1 - wide(h)) + m), spine = i ? 0 : L, face = (m, p, t) => A.face(m, i ? p : p.slice().reverse(), [], 0, t);
    const edge = levels.map((h) => [at(h), y + h]); face('trim', [[spine, y - 1], [at(0), y - 1], ...edge, [spine, y + CUT]], STONE); face('kwSea', [[spine, y + CUT], [at(HIGH), y + HIGH], [at(TOP), y + TOP], [spine, y + TOP]], TIP);
    const slit = (a, b, Y, h) => Q(A, 'dark', Math.min(a, b), Y, Math.max(a, b), Y + h, full ? 0.04 : 0.15, '#fff'), s = i ? 1 : -1;
    if (!full) { for (let h = 26; h < CUT - 8; h += 7.9) slit(spine + s * 3, at(h, 7), y + h, 1.1); return; }
    for (let h = 24; h < CUT - 5; h += 3.95) { const Y = y + h; slit(spine + s * 2.6, spine + s * 4.8, Y, 0.8); slit(spine + s * 6.2, spine + s * 8.4, Y, 0.8); slit(spine + s * 9.8, at(h, 4.5 + 3 * h / TOP), Y, 0.8); }
    for (let k = 1; k < 5; k++) { const a = k * 3.8; A.box('frame_', spine + s * a - 0.1, y + CUT + a * 24 / (L * 0.6), 0, spine + s * a + 0.1, y + TOP, 0.12, '#a9c4bf', false); }
  });
  along(A, TRI[2], TRI[0], (L) => { // x from the east corner to the west one, z out to the sea. Going up, the glass moves back as the two walls grow narrower
    const back = 43.4, P = (u, h, o = 0) => { const w = wide(h); return [L / 2 + (u - 0.5) * L * w, y + h, -back * (1 - w) + o]; }, rows = full ? 12 : 5; for (let k = 0; k < rows; k++) { const a = k / rows * TOP, b = (k + 1) / rows * TOP; A.quad('kwSea', P(0, a ? a : -1), P(1, a ? a : -1), P(1, b), P(0, b), SEAGLASS); for (const e of [0, 1]) { const m = 1.7 / L, u = e ? 1 - m : 0, v = e ? 1 : m; A.quad('trim', P(u, a, 0.5), P(v, a, 0.5), P(v, b, 0.5), P(u, b, 0.5), STONE); } }
    if (!full) return; for (let f = 1; f < 60; f++) { const h = f * 3.95, t = f % 9 ? 0.28 : 0.9; A.quad('frame_', P(0.02, h, 0.07), P(0.98, h, 0.07), P(0.98, h + t, 0.07), P(0.02, h + t, 0.07), '#a7b4bc'); }
    // the ribs lean towards the middle; every other one leans the other way, so that they cross
    for (let j = 0; j < 22; j++) { const u0 = 0.03 + j / 21 * 0.94, c = u0 - 0.5, u1 = 0.5 + (j % 2 ? c * 0.45 : Math.sign(c) * Math.min(0.46, Math.abs(c) * 0.75 + 0.14)); for (let k = 0; k < 6; k++) { const q = (n) => u0 + (u1 - u0) * n / 6, a = k / 6 * TOP, b = (k + 1) / 6 * TOP, e = 0.32 / L; A.quad('metal_', P(q(k) - e, a, 0.35), P(q(k) + e, a, 0.35), P(q(k + 1) + e, b, 0.35), P(q(k + 1) - e, b, 0.35), '#b8c0c4'); } }
  });
  const p = (q, h) => { const w = wide(h); return [TRI[1][0] + (q[0] - TRI[1][0]) * w, y + h, TRI[1][1] + (q[1] - TRI[1][1]) * w]; }; A.tri('concrete', p(TRI[0], TOP), p(TRI[1], TOP), p(TRI[2], TOP), '#a9b5b0');
}
/** A stone box with an open front and a window set back in it. */
function lookout(A, x0, x1, y0, y1, z0, z1, t) {
  const d = 2.2, w = 1.3; A.box('trim', x0, y0, z0, x1, y1, z1 - d, t); const o = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], i = [[x0 + w, y0 + w], [x1 - w, y0 + w], [x1 - w, y1 - w], [x0 + w, y1 - w]]; A.face('trim', o, [i], z1, t); A.band('trim', o, z1, z1 - d, t, true); A.band('trim', i, z1 - d, z1, '#cbb696', true);
  Q(A, 'kwSea', i[0][0], i[0][1], i[2][0], i[2][1], z1 - d + 0.03, '#4c6170'); const n = Math.round((x1 - x0) / 2); for (let k = 1; k < n; k++) A.box('frame_', x0 + k * (x1 - x0) / n - 0.05, y0 + w, z1 - d, x0 + k * (x1 - x0) / n + 0.05, y1 - w, z1 - d + 0.16, '#2f3a42', false); for (let f = y0 + w + 2; f < y1 - w; f += 2) Q(A, 'frame_', i[0][0], f, i[2][0], f + 0.1, z1 - d + 0.12, '#2f3a42');
}
function* buildBank(A, ctx) {
  own(ctx); const y = low(ctx.wide, POD); yield* plainBlock(A, 'trim', HOUSE, y - 1, y + H, STONE, '#c9bfa9');
  yield* edges(A, HOUSE, (L, i, p, q) => { if (L < 6 || Math.max(p[1], q[1]) < -685) return; const n = Math.round(L / 6), s = L / n; for (let k = 0; k < n; k++) { const x = (k + 0.5) * s; Q(A, 'kwSea', x - s * 0.3, y + 0.4, x + s * 0.3, y + 4.4, 0.04, '#5b6f7c'); for (const h of [7, 10, 13, 16]) Q(A, 'dark', x - s * 0.36, y + h, x + s * 0.36, y + h + 0.7, 0.04, '#fff'); } A.box('trim', 0, y + 5, 0, L, y + 5.5, 0.4, '#efe6d2'); A.box('trim', 0, y + H - 0.6, 0, L, y + H + 0.7, 0.35, '#efe6d2'); });
  bank(A, y, true); yield; const S = '#d3bd9c';
  yield* pave(A, ctx, [[-131, -725], [-97.8, -692], [-9.3, -689.1], [0, -690], [-80.6, -771.5]], '#b9b0a2');
  along(A, TRI[2], TRI[0], () => { lookout(A, 36, 54, y + 33, y + 45, -6, 11, S); lookout(A, 41, 58, y - 1, y + 22, -4, 20, S); });
  // the wall of the court runs along the street and grows lower towards the entrance; the rest is a fence
  along(A, [-9, -699], [-54, -745.5], (L) => { const P = (x, h, z) => [x, y + h, z], a = 6.5, b = 13.5; A.quad('trim', P(0, -1, 0), P(L, -1, 0), P(L, b, 0), P(0, a, 0), S); A.quad('trim', P(L, -1, -0.9), P(0, -1, -0.9), P(0, a, -0.9), P(L, b, -0.9), S); A.quad('trim', P(0, a, 0), P(L, b, 0), P(L, b, -0.9), P(0, a, -0.9), '#e4d4b8'); A.quad('trim', P(L, -1, 0), P(L, -1, -0.9), P(L, b, -0.9), P(L, b, 0), S); A.quad('trim', P(0, -1, -0.9), P(0, -1, 0), P(0, a, 0), P(0, a, -0.9), S);
    for (let k = 1; k < 16; k++) { const x = k * L / 16; A.box('trim_', x - 0.03, y, 0, x + 0.03, y + a + (b - a) * k / 16 - 0.1, 0.02, '#b9a484', false); } for (let h = 1.6; h < 13; h += 1.6) Q(A, 'trim_', Math.max(0, (h - a) / (b - a) * L), y + h, L, y + h + 0.06, 0.02, '#b9a484'); }); yield;
  for (const [p, q] of [[[-54, -746], [-80.6, -773.5]], [[-80.6, -773.5], [-133.2, -725]]]) along(A, p, q, (L) => { A.box('trim', 0, y - 1, -0.4, L, y + 0.7, 0, '#dcccb0'); A.railing(0, L, y + 0.7, -0.2, 2, 0.5); }); closeOff(ctx, POD, 20); yield;
}
export const central = { id: 'kw-central-bank', name: 'Central Bank of Kuwait', at: geo(-50, -670), r: 100, replaces: [378054086, 378059683], build: buildBank, far(A, ctx) { own(ctx); const y = low(ctx.wide, POD); for (const _ of plainBlock(A, 'trim', HOUSE, y - 2, y + H, STONE, '#c9bfa9')); bank(A, y, false); } };
