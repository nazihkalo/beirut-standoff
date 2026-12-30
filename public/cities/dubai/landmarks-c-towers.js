// The tall towers of Sheikh Zayed Road and the financial district. Outlines and heights are the map's, facades and tops are read from street photos.
// Every tower is drawn by one function for both views; `lean` leaves out what cannot be seen from far away, so that nothing jumps when the square is loaded.
import { skins, thrifty, clear, board, geo, round, pane, shaft, taper, peak, square, cut, needle, roof, beam, LITE } from './landmarks-c-kit.js';
const tower = (id, name, x, z, r, replaces, draw, solid) => ({ id, name, at: geo(x, z), r, replaces, build(A, ctx) { skins(ctx.mats); draw(LITE ? thrifty(A) : A, ctx, ctx.y, false); solid?.(ctx); }, far(A, ctx) { skins(ctx.mats); draw(thrifty(A), ctx, ctx.y, true); } });
const ANG = -0.574; // most towers stand square to the road

// ---------- Emirates Towers: two triangles that look at each other ----------
/** T: the high corner with the needle, B and C: the low edge. The two sides that meet at T stand on legs, with a round glass hall between them. */
function emirates(A, y, [T, B, C], lo, hi, tip, lean) {
  const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], W = '#d9dde0', mid = [(T[0] + B[0] + C[0]) / 3, (T[1] + B[1] + C[1]) / 3], leg = y + 57, H = (p) => (p === T ? hi : lo) + y;
  round(A, [T, B, C], (L, i, p, q) => {
    const P = [T, B, C].find((v) => v[0] === p[0] && v[1] === p[1]), Q = [T, B, C].find((v) => v[0] === q[0] && v[1] === q[1]), hp = H(P), hq = H(Q), top = (x) => hp + (hq - hp) * x / L, open = P === T || Q === T, y0 = open ? leg : y - 1;
    A.quad('metal', [0, y0, 0], [L, y0, 0], [L, hq, 0], [0, hp, 0], W);
    const a = P === T ? 0.05 : 0.17, b = Q === T ? 0.95 : 0.83, x0 = L * a, x1 = L * b, t0 = y0 + (open ? 14 : 8), t1 = y + lo - 22; pane(A, 'cBand', x0, x1, t0, t1, 0.3, '#ffffff'); // strips of window between white panels
    const g0 = t1 + 7, m = 0.35, c0 = L * 0.2, c1 = L * 0.8; A.quad('cPane', [c0, g0, m], [c1, g0, m], [c1, Math.max(g0 + 1, top(c1) - 9), m], [c0, Math.max(g0 + 1, top(c0) - 9), m], '#98a3b0'); // the large window under the slope
    if (!lean) { for (const k of [0.4, 0.6]) { const x = L * k; A.box('metal_', x - 0.5, g0, m, x + 0.5, top(x) - 9, m + 0.5, W, false); } if (open) { const s = P === T ? [L * 0.05, L * 0.3] : [L * 0.7, L * 0.95]; for (let k = 0; k < 20; k++) A.box('iron_', s[0], t0 + 6 + k * 7.8, 0.3, s[1], t0 + 6.7 + k * 7.8, 1.3, '#8b8f94'); } }
  });
  const r = [T, B, C], ar = (B[0] - T[0]) * (C[1] - T[1]) - (B[1] - T[1]) * (C[0] - T[0]), o = ar > 0 ? [T, C, B] : r; A.tri('metal', ...o.map((p) => [p[0], H(p) + 0.05, p[1]]), '#c9ced2');
  const ug = ar > 0 ? r : [T, C, B]; A.tri('plain', ...ug.map((p) => [p[0], leg, p[1]]), '#a9adb0');
  const b1 = mix(B, T, 0.24), c1 = mix(C, T, 0.24); shaft(A, 'metal', [B, C, c1, b1], y - 1, leg, W, null); shaft(A, 'metal', [T, mix(T, B, 0.2), mix(T, C, 0.2)], y - 1, leg, W, null);
  const n = lean ? 10 : 20, hall = Array.from({ length: n }, (_, i) => [mid[0] + Math.cos(i / n * 6.2832) * 13, mid[1] + Math.sin(i / n * 6.2832) * 13]); shaft(A, 'cPane', hall, y - 1, leg, '#8fb0c0', null);
  const s = mix(T, mid, 0.05); needle(A, s[0], y + hi - 30, s[1], y + tip, 1.5, '#dfe3e6', lean ? 4 : 8);
}
const OFFICE = [[668.5, -1406.1], [614.5, -1408.5], [643.6, -1454]], HOTEL = [[741.7, -1442.3], [795.7, -1442.7], [769.1, -1395.7]];

// ---------- the Gate ----------
function gate(A, ctx, y, lean) { // a square block with a tall opening through it, on the axis of the district
  const W = 62.7, h = W / 2, o = 13, H = 60, S = y + 44, G = '#c6c3bb'; A.at(519.5, 0, -1086, -0.487, () => {
    for (const s of [-1, 1]) { const x0 = s > 0 ? o : -h, x1 = s > 0 ? h : -o; for (const f of [0, 1]) A.at(0, 0, 0, f * Math.PI, () => { const a = f ? -x1 : x0, b = f ? -x0 : x1; pane(A, 'plain', a, b, y - 1, S, h, G); pane(A, 'cGranite', a + 2.2, b - 2.2, y + 8, S + 0.1, h + 0.15, '#ffffff'); pane(A, 'cPane', a + 2.2, b - 2.2, y, y + 7, h + 0.15, '#6f8a8c'); }); }
    for (const f of [0, 1]) A.at(0, 0, 0, f * Math.PI, () => { pane(A, 'plain', -h, h, S, y + H, h, G); pane(A, 'cGranite', -h + 2.2, h - 2.2, S + 3.4, y + H - 3, h + 0.15, '#ffffff'); pane(A, 'plain', -h + 2, h - 2, S - 2.2, S + 3.6, h + 0.2, G); if (!lean) { A.box('trim_', -o - 1, S - 0.9, h, o + 1, S + 0.7, h + 0.8, '#ddd8cc'); A.box('trim_', -h, y + H - 1.6, h, h, y + H, h + 0.7, '#ddd8cc'); for (const x of [-h + 1, -o - 1, o + 1, h - 1]) A.box('trim_', x - 1, y - 1, h, x + 1, x > -h + 2 && x < h - 2 ? S - 1 : y + H - 1.6, h + 0.6, '#ddd8cc'); } });
    for (const s of [-1, 1]) A.at(0, 0, 0, s * Math.PI / 2, () => { pane(A, 'plain', -h, h, y - 1, y + H, h, G); pane(A, 'cGranite', -h + 2.2, h - 2.2, y + 8, y + H - 3, h + 0.15, '#ffffff'); pane(A, 'cPane', -h + 2.2, h - 2.2, y, y + 7, h + 0.15, '#6f8a8c'); });
    for (const s of [-1, 1]) A.at(s * o, 0, 0, -s * Math.PI / 2, () => { pane(A, 'cGranite', -h, h, y - 1, S, 0, '#e4e0d6'); });
    A.quad('plain', [-o, S, -h], [o, S, -h], [o, S, h], [-o, S, h], '#8f8b82'); roof(A, 'plain', square(W), y + H, '#a8a49b'); if (!lean) { A.box('plain', -20, y + H, -14, 20, y + H + 3.4, 14, '#9b978e'); if (!LITE) for (let k = -3; k <= 3; k++) A.box('trim_', -o, S - 0.6, k * 8 - 0.5, o, S, k * 8 + 0.5, '#b9b4aa'); }
  });
}

// ---------- Index Tower ----------
function index(A, ctx, y, lean) { // a slab of glass hung between four pale piers that lean against it, closed ends, glass fins on the roof
  const P = '#bdb9b1', z0 = -304.6, z1 = -281, X = [[138, 162.5], [165.6, 188.8], [191.9, 214.8]];
  for (const [a, b] of X) { for (const [v0, v1, d] of [[y + 9, y + 130, 0.6], [y + 138, y + 322, 0]]) { A.quad('cPane', [b, v0, z0 - d], [a, v0, z0 - d], [a, v1, z0 - d], [b, v1, z0 - d], '#93a8b4'); A.quad('cShade', [a, v0, z1 + d], [b, v0, z1 + d], [b, v1, z1 + d], [a, v1, z1 + d], '#ffffff'); A.quad('plain', [a, v1, z1 + d], [b, v1, z1 + d], [b, v1, z0 - d], [a, v1, z0 - d], '#8f918f'); A.quad('plain', [a, v0, z0 - d], [b, v0, z0 - d], [b, v0, z1 + d], [a, v0, z1 + d], '#77756f'); }
    A.box('dark', a, y + 130, z0 + 5, b, y + 138, z1 - 5, lean || LITE ? '#24211e' : '#fff', false); for (const x of [a + 5, b - 5]) A.box('metal', x - 0.35, y + 318, z0 + 0.4, x + 0.35, y + 326, z1 - 0.4, '#c6d0d6', false); }
  for (const x of [134.8, 162.5, 188.8, 214.8]) { const w = 3.2, f = [-310.5, -275.1], t = [-307.6, -278], Y = y + 300, q = y - 1; // a pier: broad at the foot
    A.quad('plain', [x, q, f[1]], [x + w, q, f[1]], [x + w, Y, t[1]], [x, Y, t[1]], P); A.quad('plain', [x + w, q, f[0]], [x, q, f[0]], [x, Y, t[0]], [x + w, Y, t[0]], P); A.quad('plain', [x + w, q, f[1]], [x + w, q, f[0]], [x + w, Y, t[0]], [x + w, Y, t[1]], P); A.quad('plain', [x, q, f[0]], [x, q, f[1]], [x, Y, t[1]], [x, Y, t[0]], P); A.quad('plain', [x, Y, t[1]], [x + w, Y, t[1]], [x + w, Y, t[0]], [x, Y, t[0]], '#aaa69e'); }
  for (const [a, b] of [[126.2, 134.8], [218, 226.7]]) { A.box('plain', a, y - 1, -304.3, b, y + 300, -301, P, false); A.box('plain', a, y - 1, -284.2, b, y + 300, -281, P, false); A.box('cPane', a + 0.6, y - 1, -301, b - 0.6, y + 299, -284.2, '#7c8c96', false); if (!lean) for (let k = 1; k < 20; k++) A.box('plain_', a, y + k * 15, -301, b, y + k * 15 + 1.1, -284.2, P, false); }
  const base = [[106, -317.4], [106, -275], [239.8, -275], [239.8, -317.4]]; shaft(A, 'cPane', base, y - 1, y + 4, '#6d7a80', '#b5b0a5');
}

// ---------- the hotels and offices along the road ----------
function gevora(A, ctx, y, lean) { // grey green glass between sand-coloured corners, a pale lantern and a steep pointed roof under a lattice
  const S = '#cbc5b6', G = '#aebfb2', D = '#b9ac92'; A.at(115.3, 0, -842.7, ANG, () => {
    shaft(A, 'cPane', cut(30, 2.2), y + 24, y + 288, G, null); shaft(A, 'cPunch', square(31), y - 1, y + 24, S);
    A.sides(30, 30, () => { for (const x of [-12.8, 12.8]) pane(A, 'cPunch', x - 1.4, x + 1.4, y + 24, y + 288, 0.35, S); pane(A, 'cPunch', -2, 2, y + 24, y + 280, 0.45, '#c2bba6'); if (!lean) for (const x of [-2.6, 2.6]) A.box('plain_', x - 0.45, y + 24, 0, x + 0.45, y + 288, 1.1, '#cfc8b6', false); });
    A.box('plain', -16.4, y + 286, -16.4, 16.4, y + 289.5, 16.4, S); shaft(A, 'cPunch', cut(27, 3), y + 289.5, y + 313, '#cfcdc6', null); A.box('plain', -14.6, y + 312, -14.6, 14.6, y + 314, 14.6, S);
    A.sides(27.6, 27.6, () => { A.tri('plain', [-10, y + 314, 0], [10, y + 314, 0], [0, y + 328, -1.5], '#cbc9c2'); }); peak(A, 'plain', square(26), y + 314, 0, y + 353, 0, '#a3a19b'); needle(A, 0, y + 344, 0, y + 356, 0.7, D, 5);
    if (!lean) for (const [a, b] of [[-13, -13], [13, -13], [13, 13], [-13, 13]]) { beam(A, 'plain_', [a, y + 314, b], [0, y + 353, 0], 0.8, '#dedcd5'); if (!LITE) for (let k = 1; k < 6; k++) { const u = 1 - k / 6, v = y + 314 + 39 * k / 6 + 0.3, c = [-b, a]; beam(A, 'plain_', [a * u, v, b * u], [c[0] * u, v, c[1] * u], 0.4, '#d9d7d0'); for (const e of [-1, 1]) beam(A, 'plain_', [(a + c[0]) / 2 * u * 1.02 + (c[0] - a) / 6 * e * u, v, (b + c[1]) / 2 * u * 1.02 + (c[1] - b) / 6 * e * u], [(a + c[0]) / 2 * (u + 1 / 6) * 1.02, v - 6.5, (b + c[1]) / 2 * (u + 1 / 6) * 1.02], 0.3, '#ddd6c4'); } }
  }); if (!lean) board(A, 'gevora', 115.3 - 0.84 * 16, y + 6.2, -842.7 - 0.543 * 16, -0.84, -0.543, 14);
}
const C21 = [[34, -695.6], [11.4, -659.3], [6.6, -662.3], [3.1, -665.1], [1.1, -668.1], [-0.7, -671.9], [-1.8, -675], [-2.4, -678.4], [-2.6, -682.2], [-2.3, -686], [-1, -689.6], [11.5, -709.6]];
function century(A, ctx, y, lean) { // blue glass bent round one corner, white walls with strips of window behind
  const top = y + 262; round(A, C21, (L) => { const flat = L > 25; pane(A, flat ? 'cBand' : 'cPane', 0, L, y + 6, top, 0, flat ? '#ffffff' : '#a3bdd6'); pane(A, 'cPane', 0, L, y - 1, y + 6, 0, '#54636e'); if (flat) for (const [a, b] of [[0, 3], [L - 3, L]]) pane(A, 'metal', a, b, y + 6, top, 0.25, '#dfe3e6'); if (!lean) A.box('metal_', 0, top - 1.2, 0, L, top + 1.6, 0.5, '#e4e8ea'); }); roof(A, 'plain', C21, top, '#9b9fa1');
  A.at(14, 0, -684, ANG, () => { shaft(A, 'cPane', square(17), top, y + 269, '#a9bac8'); });
}
const ROSE = (() => { const a = [56.5, -782.5], b = [42.4, -759.9], n = 8, r = [[74.4, -765.7], [62.8, -747.2]], o = [[76.9, -769.7]]; const nx = -0.848, nz = -0.529, arc = []; for (let i = 0; i <= n; i++) { const t = i / n, k = 5 * (1 - (2 * t - 1) ** 2); arc.push([b[0] + (a[0] - b[0]) * t + nx * k, b[1] + (a[1] - b[1]) * t + nz * k]); } return [r[1], ...arc, o[0]]; })();
function rose(A, ctx, y, lean) { // a slender shaft of blue glass with a bent front, white floors at its corners, and a pointed top
  const c = [59.6, -764.8], S = (k) => ROSE.map((p) => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]), B = '#a0bcd8';
  round(A, ROSE, (L) => pane(A, L > 12 ? 'cBand' : 'cPane', 0, L, y + 5, y + 268, 0, L > 12 ? '#e8eef4' : B)); round(A, S(1.02), (L) => pane(A, 'plain', 0, L, y - 1, y + 5, 0, '#c8cbcc'));
  taper(A, 'cPane', ROSE, y + 268, S(0.82), y + 289, B); taper(A, 'cPane', S(0.82), y + 289, S(0.42), y + 306, B); taper(A, 'metal', S(0.42), y + 306, S(0.1), y + 318, '#d5dce2', '#d5dce2'); needle(A, c[0], y + 314, c[1], y + 333, 1, '#e4e8ea');
  if (!lean) { board(A, 'rose', 49.4 - 0.848 * 5.6, y + 5.6, -771.2 - 0.529 * 5.6, -0.848, -0.529, 15); for (const [k, v] of [[1.02, 267], [0.84, 288.4], [0.44, 305.4]]) round(A, S(k), (L) => A.box('metal_', 0, y + v, -0.6, L, y + v + 1.3, 0.3, '#e9edf0')); A.at(c[0], y + 322, c[1], 0, () => A.lathe('metal', [[0, -1.8], [1.4, -1.2], [1.9, 0], [1.4, 1.2], [0, 1.8]], 10, '#e6d9a8')); }
}
function yaqoub(A, ctx, y, lean) { // the shape of a clock tower, with a round window where the clock would be, a lantern and a brick-red point
  const C = '#dccdab', B = '#a58a76', R = '#a85f45'; A.at(380.4, 0, -1291.5, ANG, () => {
    shaft(A, 'cPunch', square(34, 25, 0, -4.5), y - 1, y + 262, C); shaft(A, 'cPunch', square(30, 13, 1.6, 10.5), y - 1, y + 250, B); A.box('plain', -14, y + 250, 3.6, 17.4, y + 253, 17.6, '#b59d88');
    A.at(0, 0, -4.5, 0, () => {
      for (const s of [-1, 1]) for (const f of [-1, 1]) A.box('plain', s * 15.6 - 1.8, y - 1, f * 11.2 - 1.8, s * 15.6 + 1.8, y + 266, f * 11.2 + 1.8, '#e6d9ba', false);
      A.box('plain', -14, y + 262, -13.4, 14, y + 265, 13.4, '#e8dcc0'); shaft(A, 'cPunch', square(23), y + 265, y + 270, C, null); shaft(A, 'plain', square(24), y + 270, y + 291, '#e4d7b6', null);
      A.sides(24, 24, () => A.at(0, y + 280.5, 0, 0, () => { const n = lean ? 12 : 24, ring = (r0, r1, z, t, m) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; A.quad(m, [Math.cos(a) * r0, Math.sin(a) * r0, z], [Math.cos(a) * r1, Math.sin(a) * r1, z], [Math.cos(b) * r1, Math.sin(b) * r1, z], [Math.cos(b) * r0, Math.sin(b) * r0, z], t); } };
        ring(0, 7.4, 0.2, '#6b6a64', 'glass'); ring(6.8, 8.4, 0.5, '#f0e6cc', 'plain'); if (!lean) { ring(3, 3.8, 0.5, '#f0e6cc', 'plain'); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4, c = Math.cos(a) * 7, s = Math.sin(a) * 7; beam(A, 'plain_', [-c, -s, 0.45], [c, s, 0.45], 0.45, '#f0e6cc'); } for (const x of [-10.6, 10.6]) A.box('trim_', x - 1.2, -10.5, 0, x + 1.2, 10.5, 0.8, '#eadfc3', false); } }));
      A.box('plain', -13.4, y + 291, -13.4, 13.4, y + 293.5, 13.4, '#efe5cb'); taper(A, 'metal', square(25), y + 293.5, square(15), y + 301, R); shaft(A, 'cPunch', square(14), y + 301, y + 307, '#efe5cb', null); A.box('plain', -7.8, y + 307, -7.8, 7.8, y + 308.2, 7.8, '#efe5cb'); peak(A, 'metal', square(14.4), y + 308.2, 0, y + 324, 0, R); needle(A, 0, y + 320, 0, y + 328, 0.5, '#d8c48c', 5);
    });
  });
}
function theTower(A, ctx, y, lean) { // glass with white ribs that cross each other in a band below the top
  A.at(405.3, 0, -1331.8, ANG, () => {
    shaft(A, 'cRib', square(28.4), y - 1, y + 196, '#ffffff'); A.box('metal', -14.8, y + 196, -14.8, 14.8, y + 198, 14.8, '#e8ebed'); taper(A, 'cPane', square(28), y + 198, square(24), y + 212, '#8fa8bb'); shaft(A, 'cRib', square(24), y + 212, y + 224, '#ffffff', '#b9c0c4'); peak(A, 'cPane', square(24.6), y + 224, 0, y + 240, 0, '#9db3c2'); needle(A, 0, y + 236, 0, y + 242, 0.4, '#e4e8ea', 4);
    if (!lean) A.sides(28.6, 28.6, () => { const n = 9, w = 28.6 / n; for (let i = 0; i < n; i++) for (const s of [0, 1]) { const x = -14.3 + (i + s) * w, u = -14.3 + (i + 1 - s) * w; beam(A, 'metal_', [x, y + 198, 0], [(x + u) / 2 * 0.94, y + 205, -0.8], 0.5, '#f1f3f4'); beam(A, 'metal_', [(x + u) / 2 * 0.94, y + 205, -0.8], [u * 0.86, y + 212, -2], 0.5, '#f1f3f4'); } });
  });
}
function dusit(A, ctx, y, lean) { // two hands laid together: two legs that meet above a tall pointed gate, a waist, broad shoulders, all in a silver net
  const W = 23.4, D = 20, P = [[0.86, 0], [1, 76], [0.93, 82], [1, 111], [0.8, 119], [0.78, 150]], out = [...P.map(([w, h]) => [w * W, y + h]), ...P.slice().reverse().map(([w, h]) => [-w * W, y + h])], hole = [[-6.6, y], [6.6, y], [6.6, y + 66], [5.6, y + 73], [3.4, y + 78], [0, y + 80.5], [-3.4, y + 78], [-5.6, y + 73], [-6.6, y + 66]];
  A.at(-305.7, 0, -157.7, 1.053, () => {
    for (const f of [0, 1]) A.at(0, 0, 0, f * Math.PI, () => { A.face('cHatch', out, [hole], D, '#ffffff'); A.band('cHatch', hole, D, 4, '#5f6870', false); A.face('cPane', hole, [], 4, '#1c242b'); if (!lean) for (const s of [-1, 1]) beam(A, 'metal_', [s * 6.8, y, D + 0.1], [s * 6.8, y + 66, D + 0.1], 0.5, '#d9dee2'); if (!lean) { for (const s of [-1, 1]) beam(A, 'plain_', [0, y + 80, D + 0.1], [s * 7, y + 86, D + 0.1], 0.7, '#4a5058'); for (const s of [-1, 1]) beam(A, 'plain_', [s * 7, y + 86, D + 0.1], [s * 7.6, y + 149, D + 0.1], 0.6, '#2f3a44'); } });
    const r = out; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; if (i === r.length - 1) continue; A.quad(i === P.length - 1 ? 'plain' : 'cHatch', [a[0], a[1], D], [a[0], a[1], -D], [b[0], b[1], -D], [b[0], b[1], D], i === P.length - 1 ? '#b3b7ba' : '#ffffff'); }
    A.box('plain', -W * 0.86, y - 1.5, -D, W * 0.86, y + 0.02, D, '#8c9094', false); A.box('metal', -8, y + 150, -8, 8, y + 153, 8, '#c9ced2');
  }); if (!lean) for (const s of [-1, 1]) board(A, 'dusit', -305.7 + s * 0.869 * 20.3, y + 88.5, -157.7 + s * 0.495 * 20.3, s * 0.869, s * 0.495, 12);
}
// ---------- Gate Village: ten blocks clad in pale stone, with shaded lanes six metres wide between them ----------
// The map has one outline round all ten. The lanes and the number of floors of each block are ours: true are the outline, the ten blocks, the width of the lanes and the greatest height.
const VILLAGE = [
  [6, [[645.8, -1028.1], [636.7, -1029.1], [623.4, -986.7], [622.1, -984.1], [642.6, -973.1], [666.1, -1017.3]]],
  [8, [[619.3, -978.7], [619.0, -978.1], [594.4, -947.4], [584.7, -940.5], [616.4, -923.7], [639.8, -967.8]]],
  [7, [[580.0, -936.2], [573.5, -924.0], [583.3, -883.2], [590.8, -875.6], [613.5, -918.4]]],
  [5, [[723.8, -1032.0], [677.6, -1026.0], [674.2, -1019.8], [707.8, -1001.9]]],
  [8, [[671.4, -1014.5], [647.9, -970.3], [681.5, -952.5], [705.0, -996.6]]],
  [7, [[645.1, -965.0], [621.6, -920.9], [655.2, -903.0], [678.7, -947.2]]],
  [6, [[618.8, -915.6], [595.4, -871.4], [612.8, -862.2], [639.1, -880.8], [644.5, -882.9], [652.4, -897.7]]],
  [8, [[765.7, -1017.2], [731.0, -1032.8], [713.1, -999.1], [746.6, -981.3], [751.8, -996.9], [755.6, -1005.1], [761.3, -1008.8]]],
  [7, [[710.3, -993.8], [686.8, -949.7], [710.3, -937.2], [727.5, -945.2], [743.8, -976.0]]],
  [5, [[684.0, -944.4], [660.5, -900.2], [669.4, -895.5], [684.3, -909.3], [705.9, -932.7]]]];
function village(A, ctx, y, lean) {
  for (const [n, pts] of VILLAGE) { const h = y + 4.5 + (n - 1) * 3.9, C = n % 2 ? '#d3cabb' : '#c9c0b0'; roof(A, 'plain', pts, h, '#a39e93'); round(A, pts, (L) => {
    const u = Math.max(1, Math.round(L / 4)) * 4, v = h - y - 4.5; if (L < 3) pane(A, 'plain', 0, L, y + 4.5, h, 0, C); else A.quad('cPunch', [0, y + 4.5, 0], [L, y + 4.5, 0], [L, h, 0], [0, h, 0], C, null, [[0, 0], [u, 0], [u, v], [0, v]]); // whole windows only
    pane(A, 'plain', 0, L, y - 1.5, y + 4.5, 0, C); if (L < 7) return; pane(A, 'cPane', 1.6, L - 1.6, y + 0.3, y + 3.9, 0.06, '#5f6f74'); if (lean) return;
    for (let x = 1.6; x < L; x += (L - 3.2) / Math.max(1, Math.round((L - 3.2) / 5.5))) A.box('plain', x - 0.35, y - 1, 0, x + 0.35, y + 4, 0.35, C, false); A.box('trim_', 0, y + 4.2, 0, L, y + 4.9, 0.5, '#ded6c8', false); A.box('trim_', 0, h - 0.2, -0.5, L, h + 0.9, 0.3, '#ded6c8', false);
  }); }
}
function villageWalls(ctx) { clear(ctx, [319521202]); for (const [n, pts] of VILLAGE) pts.forEach((p, i) => ctx.wall(p, pts[(i + 1) % pts.length], n * 3.9)); }
/** Two legs instead of the whole block, so that people can walk through the opening. */
function gateWalls(ctx) { clear(ctx, [256973497]); const c = Math.cos(0.487), s = Math.sin(0.487), P = (x, z) => [519.5 + x * c - z * s, -1086 + x * s + z * c], h = 31.35; for (const [a, b] of [[-h, -13], [13, h]]) { const q = [P(a, -h), P(b, -h), P(b, h), P(a, h)]; q.forEach((p, i) => ctx.wall(p, q[(i + 1) % 4], 44)); } }
const parts = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
export const towers = [
  tower('emirates-office-tower', 'Emirates Office Tower', 643, -1422, 34, [393391114, ...parts(1001192974, 1001192983)], (A, c, y, l) => emirates(A, y, OFFICE, 236, 311, 354.6, l)),
  tower('emirates-towers-hotel', 'Jumeirah Emirates Towers', 768, -1428, 34, [393391115], (A, c, y, l) => emirates(A, y, HOTEL, 200, 268, 309, l)),
  tower('difc-gate', 'The Gate', 519, -1087, 48, [256973497], gate, gateWalls), tower('gate-village', 'Gate Village', 668, -946, 100, [319521202], village, villageWalls),
  tower('index-tower', 'Index Tower', 176, -293, 70, [182071958, ...parts(935572013, 935572041), 936115283, 937048146], index),
  tower('gevora-hotel', 'Gevora Hotel', 115, -843, 24, [125848289], gevora), tower('al-yaqoub-tower', 'Al Yaqoub Tower', 380.4, -1291.5, 26, [238284900], yaqoub), tower('rose-rayhaan', 'Rose Rayhaan', 60, -765, 22, [64890199], rose),
  tower('the-tower', 'The Tower', 405, -1332, 22, [326498603], theTower), tower('21st-century-tower', '21st Century Tower', 14, -684, 26, [125848288], century), tower('dusit-thani', 'Dusit Thani', -305.7, -157.7, 34, [125029561], dusit),
];
