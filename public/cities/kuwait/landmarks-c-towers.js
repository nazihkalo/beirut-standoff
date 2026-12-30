// The office towers: Al Hamra, Al Tijaria, KIPCO, Arraya and the National Bank. Every tower is one function of its detail, so that the near and the far shape have the same outline.
import { hash } from './landmarks-b-kit.js';
import { plant } from './landmarks-ground.js';
import { kit, drain, skin, lid, inset, round, block, fence, board } from './landmarks-c-kit.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------- Al Hamra, 413 m
// A square tower with a quarter cut out of its south side. The cut wanders from the south-west at the foot to the south-east at the top: the two flared walls beside the core turn with it, the glass wraps round the rest.
const HAM = { h: 29.5, r: 8, zc: 5, xc: 12, turn: -0.163, west: 350, east: 398, tip: 413, stone: '#dfd0b0', glass: '#98a3aa' };
/** Way along the outside: from the west (side -1) or east (1) face at the core's line southwards, round the corner, to the foot of the core wall. Returns points with their length. */
function hamraSide(side, n) {
  const { h, r, zc, xc } = HAM, a = h - r - zc, b = Math.PI / 2 * r, c = h - r - xc, L = a + b + c, at = (s) => { if (s <= a) return [side * h, zc + s]; if (s <= a + b) { const t = (s - a) / r; return [side * (h - r + Math.cos(t) * r), h - r + Math.sin(t) * r]; } return [side * (h - r - (s - a - b)), h]; };
  const stops = [...Array.from({ length: n }, (_, i) => a * i / n), ...Array.from({ length: n + 1 }, (_, i) => a + b * i / n), ...Array.from({ length: n }, (_, i) => a + b + c * (i + 1) / n)]; return { L, at, stops };
}
function* hamra(A, near) {
  const { h, r, zc, xc, west, east, tip, stone, glass } = HAM, n = near ? 6 : 2, rows = near ? 44 : 12, W = hamraSide(-1, n), E = hamraSide(1, n), fw = (y) => clamp(y / west, 0, 1), fe = (y) => clamp(1 - y / east, 0, 1);
  // the north side, from east to west, with two round corners
  const north = [], arc = near ? 6 : 2; for (let i = 0; i <= arc; i++) { const t = i / arc * Math.PI / 2; north.push([h - r + Math.cos(t) * r, -(h - r) - Math.sin(t) * r]); } for (let i = 0; i <= arc; i++) { const t = i / arc * Math.PI / 2; north.push([-(h - r) - Math.sin(t) * r, -(h - r) - Math.cos(t) * r]); }
  const way = (s, side, f) => side.at(Math.min(s, f * side.L)), es = E.stops.slice().reverse(), ring = (y) => [...es.map((s) => way(s, E, fe(y))), ...north, ...W.stops.map((s) => way(s, W, fw(y)))];
  const u = [...es.map((s) => E.L - s)]; let q = E.at(0), l = E.L; for (const p of north) { l += Math.hypot(p[0] - q[0], p[1] - q[1]); u.push(l); q = p; } l += Math.hypot(q[0] + h, q[1] - zc); for (const s of W.stops) u.push(l + s);
  const total = l + W.L, tops = [[0, east], [E.L, east], [E.L + h + zc, 391], [E.L + 2 * h + h + zc, 381], [l + W.L * 0.45, 366], [total, west]], top = (s) => { for (let i = 1; i < tops.length; i++) if (s <= tops[i][0]) return mix(tops[i - 1][1], tops[i][1], (s - tops[i - 1][0]) / (tops[i][0] - tops[i - 1][0])); return west; };
  const Y = 344, P = Array.from({ length: rows }, (_, k) => { const y = k ? Y * k / (rows - 1) : -2; return ring(y).map((p) => [p[0], y, p[1]]); });
  const crown = [0, 0.5, 1].map((t) => { const a = ring(Y).map((_, i) => mix(Y, top(u[i]), t)); return a.map((y, i) => { const p = ring(y)[i]; return [p[0], y, p[1]]; }); }), tone = near ? (k) => (k % 11 === 10 ? '#838e96' : glass) : null; // plant floors are a little darker
  yield* skin(A, 'pane', P, glass, { u, colour: tone }); yield* skin(A, 'pane', crown, glass, { u }); if (near) yield* skin(A, 'plain', crown, '#8b8f92', { u, back: true });
  // the core wall and its concave top
  const m = near ? 10 : 4, low = (x) => 351 + 38 * ((x + xc) / (2 * xc)) ** 1.5, xs = Array.from({ length: m + 1 }, (_, i) => mix(-xc, xc, i / m)); const uv = (p) => [p[0] / 4, p[1] / 4], z = [0, 0, 1];
  for (let i = 0; i < m; i++) A.quad('concrete', [xs[i], -2, zc], [xs[i + 1], -2, zc], [xs[i + 1], low(xs[i + 1]), zc], [xs[i], low(xs[i]), zc], stone, [z, z, z, z], [[xs[i], -2], [xs[i + 1], -2], [xs[i + 1], low(xs[i + 1])], [xs[i], low(xs[i])]].map(uv)); yield;
  // the flared walls: straight lines from a corner of the core to the edge of the glass
  const levels = near ? 40 : 12, cols = near ? 4 : 1, flare = (side, f, hi) => Array.from({ length: levels + 1 }, (_, k) => { const inner = mix(-2, hi[0], k / levels), outer = mix(-2, hi[1], k / levels), e = side.at(f(outer) * side.L), c = [side === W ? -xc : xc, zc]; return Array.from({ length: cols + 1 }, (_, i) => { const t = side === W ? 1 - i / cols : i / cols; return [mix(c[0], e[0], t), mix(inner, outer, t), mix(c[1], e[1], t)]; }); });
  const fW = flare(W, fw, [351, west]), fE = flare(E, fe, [tip, east]); yield* skin(A, 'concrete', fW, stone, { bay: 4, floor: 4 }); yield* skin(A, 'concrete', fE, stone, { bay: 4, floor: 4 }); yield* skin(A, 'concrete', fE.slice(-(near ? 9 : 4)), stone, { bay: 4, floor: 4, back: true }); if (near) yield* skin(A, 'concrete', fW.slice(-3), stone, { bay: 4, floor: 4, back: true });
  // roof: the glass runs on past it
  lid(A, 'plain', [...ring(Y).map((p) => [p[0], Y, p[1]]), [-xc, Y, zc], [xc, Y, zc]], [0, Y, -6], '#8d8a84'); yield;
  if (!near) return;
  // edge of the stone beside the glass
  for (const [side, f, hi] of [[W, fw, west], [E, fe, east]]) for (let k = 0; k < 40; k++) { const y0 = hi * k / 40, y1 = hi * (k + 1) / 40, w = 0.9, a = side.at(f(y0) * side.L), b = side.at(Math.max(0, f(y0) * side.L - w)), c = side.at(Math.max(0, f(y1) * side.L - w)), d = side.at(f(y1) * side.L), o = 1.012, V = (p, y) => [p[0] * o, y, p[1] * o], g = [V(b, y0), V(a, y0), V(d, y1), V(c, y1)]; if (side === E) A.quad('concrete_', g[1], g[0], g[3], g[2], stone); else A.quad('concrete_', ...g, stone); } yield;
  // small windows in the core wall, every other one shifted; four taller rows half-way up (technical floors)
  const window = (x, y, w, t) => A.quad('dark_', [x - w / 2, y, zc + 0.12], [x + w / 2, y, zc + 0.12], [x + w / 2, y + t, zc + 0.12], [x - w / 2, y + t, zc + 0.12], '#ffffff');
  for (let k = 9; k < 81; k++) { const y = k * 4.2, tall = (k > 40 && k < 45) || k > 78; for (let i = 0; i < 8; i++) window(-xc + 1.9 + i * 2.85 + (k % 2 ? 1.2 : 0), y, 1.05, tall ? 3.3 : 2.3); if (k % 9 === 0) yield; }
}
/** What stands at its foot: the tall lobby arch to the north, the shell of the shopping centre to the south. */
function* hamraFoot(A) {
  const { h, stone } = HAM, z = -h, N = 14;
  A.at(-4, 0, z, Math.PI, () => { // arch over the lobby, thick at the feet
    const out = [], inn = []; for (let i = 0; i <= N; i++) { const t = Math.PI * i / N, c = Math.cos(t), s = Math.sin(t) ** 0.8; out.push([c * 21, s * 25 - 1]); inn.push([c * 17.4, s * 22.6 - 1]); }
    for (let i = 0; i < N; i++) { A.quad('concrete', [out[i][0], out[i][1], 0.8], [out[i + 1][0], out[i + 1][1], 0.8], [inn[i + 1][0], inn[i + 1][1], 0.8], [inn[i][0], inn[i][1], 0.8], stone); A.quad('concrete', [out[i + 1][0], out[i + 1][1], 0.8], [out[i][0], out[i][1], 0.8], [out[i][0], out[i][1], -2], [out[i + 1][0], out[i + 1][1], -2], stone); A.quad('concrete', [inn[i][0], inn[i][1], 0.8], [inn[i + 1][0], inn[i + 1][1], 0.8], [inn[i + 1][0], inn[i + 1][1], -0.4], [inn[i][0], inn[i][1], -0.4], stone); }
  }); yield;
}
const MALL = [[-37, 38], [-49.2, 109.3], [-9.1, 166.9], [8.6, 154], [27, 38]]; // the map's outline of the centre, without the tower
function* mall(A) {
  const pts = round(MALL), rows = [[0, -1], [0, 0.7], [0.6, 0.82], [2.2, 0.92], [5, 0.98], [9, 1]], tall = (p) => mix(39, 27, clamp((p[1] - 60) / 110, 0, 1)); // falls gently to the south
  // finer corners, so that the shell can bend round them
  const fine = []; pts.forEach((p, i) => { const o = pts[(i + pts.length - 1) % pts.length], q = pts[(i + 1) % pts.length], lo = Math.hypot(p[0] - o[0], p[1] - o[1]), lq = Math.hypot(q[0] - p[0], q[1] - p[1]), d = 7; const a = [p[0] + (o[0] - p[0]) * d / lo, p[1] + (o[1] - p[1]) * d / lo], b = [p[0] + (q[0] - p[0]) * d / lq, p[1] + (q[1] - p[1]) * d / lq]; for (let k = 0; k <= 4; k++) { const t = k / 4; fine.push([(1 - t) ** 2 * a[0] + 2 * t * (1 - t) * p[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * p[1] + t * t * b[1]]); } });
  const P = rows.map(([d, f]) => { const r = inset(fine, d); return [...r, r[0]].map((p, i) => [p[0], f < 0 ? -2 : tall(fine[i % fine.length]) * f, p[1]]); });
  yield* skin(A, 'brick', P, '#d3e2ea', { bay: 10, floor: 14 }); lid(A, 'plain', P.at(-1).slice(0, -1), [-12, 32, 95], '#a3a19b'); yield;
}
const hamraSite = {
  id: 'al-hamra-tower', name: 'Al Hamra Tower', at: [29.37934, 47.9931], r: 34, replaces: [188381326, 1456434410],
  *build(_, ctx) {
    const { A, done } = kit(ctx), up = [ctx.x, ctx.y, ctx.z];
    yield* framed(A, ...up, HAM.turn, () => hamra(A, true)); yield* framed(A, ...up, HAM.turn, () => hamraFoot(A)); yield* framed(A, ...up, 0, () => mall(A));
    done(); const c = Math.cos(HAM.turn), s = Math.sin(HAM.turn), H = HAM.h, sq = [[-H, -H], [H, -H], [H, H], [12, H], [12, 5], [-12, 5], [-H, 5]].map(([x, z]) => [x * c + z * s, -x * s + z * c]); fence(ctx.wall, sq, 60, ctx.x, ctx.z); fence(ctx.wall, MALL, 30, ctx.x, ctx.z);
  },
  far(_, ctx) { const { A, done } = kit(ctx); A.at(ctx.x, ctx.y, ctx.z, HAM.turn, () => drain(hamra(A, false))); A.at(ctx.x, ctx.y, ctx.z, 0, () => drain(block(A, 'concrete', MALL, -2, 33, '#8d9ba4', { roof: 'concrete', roofTint: '#a3a19b' }))); done(); },
};

/** Runs a generator in a moved frame, step by step. */
function* framed(A, x, y, z, a, make) { let m; A.at(x, y, z, a, () => { m = A.m; }); const it = make(); for (;;) { const old = A.m; A.m = m; const s = it.next(); A.m = old; if (s.done) return; yield; } }

// ---------------------------------------------------------------- Al Tijaria, 218 m, turns by 80 degrees on its way up
// Two flat sides with a grid of bars, two round ones that shine like metal; the flat sides run on past the roof and end in points.
const TIJ = { a: 19.8, bulge: 5.5, y0: 13, roof: 181, tip: 218, turn: 80 * Math.PI / 180, yaw: -0.405 };
function* tijaria(A, near) {
  const { a, bulge, y0, roof, tip, turn } = TIJ, rows = near ? 34 : 14, n = near ? 12 : 4, spin = (x, z, y) => { const t = turn * (y - y0) / (roof - y0) - 0.1, c = Math.cos(t), s = Math.sin(t); return [x * c - z * s, y, x * s + z * c]; }, ys = Array.from({ length: rows + 1 }, (_, k) => mix(y0 - 3, roof, k / rows));
  for (const s of [1, -1]) {
    yield* skin(A, 'grid', ys.map((y) => Array.from({ length: (near ? 6 : 2) + 1 }, (_, i) => spin(s * mix(-a, a, i / (near ? 6 : 2)), s * a, y))), '#a9bccb', { bay: 13, floor: 17 });
    yield* skin(A, 'pane', ys.map((y) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n * 2 - 1; return spin(s * (a + bulge * (1 - t * t)), -s * t * a, y); })), '#c3d0d6', { bay: 12, floor: 34 });
    // low white rim along the round sides, highest in the middle
    const rim = [0, 1].map((j) => Array.from({ length: 9 }, (_, i) => { const t = i / 8 * 2 - 1; return spin(s * (a - 0.3 + bulge * (1 - t * t)), -s * t * a, roof + j * (1 + 5 * (1 - t * t))); })); yield* skin(A, 'plain', rim, '#e3e6e4'); yield* skin(A, 'plain', rim, '#e3e6e4', { back: true });
  }
  { // the point: the western flat side folds over the roof and rises to the far side
    const L = spin(-a, a, roof), R = spin(a, a, roof), T = spin(0, -a * 0.6, roof), B = [T[0], roof, T[2]]; T[1] = tip; const g = (p, q, r, t, uv) => A.tri('grid', p, q, r, t, null, uv), h = 55 / 17; g(L, R, T, '#d4dee2', [[0, 0], [3, 0], [1.5, h]]); g(R, B, T, '#b4c4cc', [[0, 0], [2.6, 0], [2.6, 37 / 17]]); g(B, L, T, '#b4c4cc', [[0, 0], [2.6, 0], [0, 37 / 17]]);
    if (near) for (const c of [L, R]) { const m = 8, P = (t, up) => [mix(c[0] * 1.03, B[0], t), roof + up * 17 * t * t, mix(c[2] * 1.03, B[2], t)]; for (let i = 0; i < m; i++) { const q = [P(i / m, 0), P((i + 1) / m, 0), P((i + 1) / m, 1), P(i / m, 1)]; A.quad('plain', ...(c === R ? q : [q[1], q[0], q[3], q[2]]), '#eceeec'); } } // a white blade swings up at the foot of it
  }
  const edge = []; for (const s of [1, -1]) for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1; edge.push(spin(s * (a + bulge * (1 - t * t)), -s * t * a, roof)); } lid(A, 'plain', edge, [0, roof, 0], '#9da1a0'); yield;
  if (!near) return;
  for (const [x, z] of [[a, a], [-a, a], [-a, -a], [a, -a]]) for (let k = 0; k < rows; k++) { const e = 0.35, p = (y, d) => spin(x + d[0], z + d[1], y); for (const [d, f] of [[[-e, e], [e, e]], [[e, e], [e, -e]], [[e, -e], [-e, -e]], [[-e, -e], [-e, e]]]) A.quad('metal_', p(ys[k], d), p(ys[k], f), p(ys[k + 1], f), p(ys[k + 1], d), '#e4e8ea'); if (k % 12 === 0) yield; }
}
const tijariaSite = {
  id: 'al-tijaria-tower', name: 'Al Tijaria Tower', at: [29.37014, 47.99236], r: 38, replaces: [290301751],
  *build(_, ctx) {
    const { A, done } = kit(ctx), foot = ctx.buildings.get(290301751)?.pts.map((p) => [p[0] - ctx.x, p[1] - ctx.z]) || [[27.6, -10.1], [-12.3, -27.2], [-28.1, 9.8], [11.8, 26.8]], pod = foot.map((p) => [p[0] * 1.22, p[1] * 1.22]);
    yield* framed(A, ctx.x, ctx.y, ctx.z, TIJ.yaw, () => tijaria(A, true)); yield* framed(A, ctx.x, ctx.y, ctx.z, 0, () => block(A, 'plain', pod, -2, 14, '#4b4b4e', { roof: 'plain', roofTint: '#8c8a86' }));
    // the front towards Al Soor Street: glass entrance, round canopy on posts, the name; the back is plain beige
    const r = round(pod); let best = null; const list = []; r.forEach((p, i) => { const q = r[(i + 1) % 4], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], l = Math.hypot(q[0] - p[0], q[1] - p[1]), f = { p, q, m, l, a: Math.atan2(-(q[1] - p[1]), q[0] - p[0]) }; if (!best || m[0] > best.m[0]) best = f; list.push([f, m, l]);
    }); for (const [f, m, l] of list) if (f !== best && (m[1] > 8 || m[0] < -15)) A.at(ctx.x + m[0], ctx.y, ctx.z + m[1], f.a, () => A.box('concrete', -l / 2, -2, 0, l / 2, 14.3, 0.4, '#b9b096'));
    A.at(ctx.x + best.m[0], ctx.y, ctx.z + best.m[1], best.a, () => { A.box('frame_', -9.6, 0, 0, 13.6, 9.3, 0.2, '#6d6f70'); for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) A.quad('glass', [-9.2 + i * 3.8, 0.1 + j * 4.6, 0.3], [-5.7 + i * 3.8, 0.1 + j * 4.6, 0.3], [-5.7 + i * 3.8, 4.4 + j * 4.6, 0.3], [-9.2 + i * 3.8, 4.4 + j * 4.6, 0.3], '#ffffff'); A.at(1, 4.6, 4, 0, () => { A.lathe('frame', [[0.1, 0], [5.6, 0], [5.8, 0.25], [0.1, 0.4]], 20, '#c9ced0'); for (const s of [-1, 1]) A.cbox('metal', s * 3.8, -4.7, 2.5, 0.25, 4.8, 0.25, '#d5d8d8'); }); A.at(-6, 11.4, 0.35, 0, () => board(A, ctx, 'tijaria', 13, 4.1, [['التجارية', 0.33, 0.5, 1], ['AL-TIJARIA', 0.78, 0.27]], '#eceff0')); });
    done(); fence(ctx.wall, pod, 30, ctx.x, ctx.z);
  },
  far(_, ctx) { const { A, done } = kit(ctx); A.at(ctx.x, ctx.y, ctx.z, TIJ.yaw, () => drain(tijaria(A, false))); A.at(ctx.x, ctx.y, ctx.z, 0, () => drain(block(A, 'plain', [[33, -12], [-15, -33], [-34, 12], [14, 33]], -2, 14, '#77746d', { roof: 'plain' }))); done(); },
};

// ---------------------------------------------------------------- KIPCO, 240 m: two green glass shells with a dark slot between them, widest below the middle
const swell = (t) => 0.93 + 0.13 * Math.sin(Math.PI * Math.min(1, t * 1.05) ** 0.9) - 0.42 * Math.max(0, t - 0.45) ** 1.9 / 0.55 ** 1.9;
const LENS = [[23.2, 5.1], [16.5, 10.5], [7.3, 13.9], [0.2, 14.7], [-9.3, 13.9], [-19, 11.1], [-22.7, 8.7], [-20.4, 1.4], [-24.6, -6.6], [-16.9, -11.2], [-7.6, -14.8], [3, -15.8], [13.7, -14.1], [23.2, -9], [18.6, -1.6]];
function* kipco(A, near) {
  const south = LENS.slice(0, 7).reverse(), north = LENS.slice(8, 14).reverse(), rows = near ? 26 : 9;
  for (const [shell, H] of [[south, 240], [north, 229]]) {
    const pts = near ? shell.flatMap((p, i) => i + 1 < shell.length ? [p, [(p[0] + shell[i + 1][0]) / 2, (p[1] + shell[i + 1][1]) / 2]] : [p]) : shell, sg = Math.sign(shell[2][1]), P = Array.from({ length: rows + 1 }, (_, k) => { const t = k / rows, w = swell(t); return pts.map((p) => [p[0] * w, k ? H * t : -2, p[1] * mix(w, 1, 0.25)]); });
    yield* skin(A, 'pane', P, '#a9dcd6', { bay: 10, floor: 16, colour: (k) => (k === (near ? 4 : 1) ? '#cfc2a4' : '#a9dcd6') }); // its ends turn in towards the slot. One pale band low down
    if (near) { // coloured panes scattered over the glass
      for (let i = 0; i < 230; i++) { const u = hash(i * 1.7 + H) * (pts.length - 1), v = 1 + Math.floor((0.05 + 0.9 * hash(i * 3.1 + H)) * 60) / 60 * (rows - 2), c = Math.min(pts.length - 2, Math.floor(u)), r = Math.floor(v), a = Math.floor((u - c) * 3) / 3, at = (s, t) => { const g = [0, 1, 2].map((m) => mix(mix(P[r][c][m], P[r][c + 1][m], s), mix(P[r + 1][c][m], P[r + 1][c + 1][m], s), t)), l = Math.hypot(g[0] * 0.4, g[2]) || 1; return [g[0] + g[0] * 0.4 / l * 0.08, g[1], g[2] + g[2] / l * 0.08]; }, t = v - r, h = 0.16;
        const q = [at(a + 0.02, t), at(a + 0.31, t), at(a + 0.31, Math.min(1, t + h)), at(a + 0.02, Math.min(1, t + h))]; A.quad('metal_', ...q, ['#d6483f', '#f0cf4a', '#3f86c8', '#e8a23c', '#4aa7c9'][Math.floor(hash(i * 7.3) * 5)]); if (i % 60 === 59) yield; }
    }
    for (const e of [0, pts.length - 1]) { const at = (r, t) => [mix(r[e][0], r[e][0] * 0.8, t), r[e][1], mix(r[e][2], sg * 1.2, t)]; for (const back of [false, true]) for (const [t0, t1, c] of near ? [[0, 0.16, '#dfe5e1'], [0.16, 1, '#3d4a48']] : [[0, 1, '#55625f']]) yield* skin(A, 'plain', P.map((r) => [at(r, t0), at(r, t1)]), c, { back }); } // a thin white edge, then the dark slot
    const top = P.at(-1); lid(A, 'plain', [...top, [top.at(-1)[0] * 0.8, H, sg * 1.2], [top[0][0] * 0.8, H, sg * 1.2]], [0, H, sg * 5], '#8f9a95');
  }
  const core = [[17, 1.3], [17, -1.3], [-18, -1.3], [-18, 1.3]], C = Array.from({ length: rows + 1 }, (_, k) => { const w = swell(k / rows); return [...core, core[0]].map((p) => [p[0] * w, 226 * k / rows - (k ? 0 : 2), p[1]]); }); yield* skin(A, 'pane', C, '#3a4f4d', { bay: 10, floor: 16, lone: [1, 2, 3] });
}
/** What stands at its foot: two dark wings over the ends of the slot, a pale entrance storey, and palms on the lawn. */
function kipcoFoot(A) {
  for (const s of [-1, 1]) A.at(s * 21, 0, 0, s < 0 ? Math.PI : 0, () => { const p = [[0, 27, -4], [0, 27, 4], [13, 31, 2], [13, 31, -2]], q = p.map((v, i) => [v[0], v[1] + (i > 1 ? 0.6 : 3.4), v[2]]), F = (a, b, c, d, t) => A.quad('metal', a, b, c, d, t); F(q[0], q[1], q[2], q[3], '#4a4f55'); F(p[3], p[2], p[1], p[0], '#34383d'); F(p[1], p[2], q[2], q[1], '#40454b'); F(p[3], p[0], q[0], q[3], '#40454b'); F(p[2], p[3], q[3], q[2], '#5a6066'); });
}
const kipcoSite = {
  id: 'kipco-tower', name: 'KIPCO Tower', at: [29.37586, 47.98693], r: 26, replaces: [1456434398],
  *build(_, ctx) { const { A, done } = kit(ctx); yield* framed(A, ctx.x, ctx.y, ctx.z, 0, () => kipco(A, true)); A.at(ctx.x, ctx.y, ctx.z, 0, () => kipcoFoot(A)); done(); plant(ctx, 'kipco', Array.from({ length: 22 }, (_, i) => { const a = i / 22 * 6.2832; return [ctx.x + Math.cos(a) * (30 + (i % 2) * 5), ctx.z + Math.sin(a) * (22 + (i % 2) * 6)]; })); fence(ctx.wall, ctx.buildings.get(1456434398)?.pts || LENS.map((p) => [p[0] + ctx.x, p[1] + ctx.z]), 60); },
  far(_, ctx) { const { A, done } = kit(ctx); A.at(ctx.x, ctx.y, ctx.z, 0, () => drain(kipco(A, false))); done(); },
};

// ---------------------------------------------------------------- Arraya, 300 m with a mast of 45 m
const ARR = { x: 18.6, z: 11, yaw: -0.817 };
function* arraya(A, near) {
  const { x, z } = ARR, teal = '#7fb0b4', deep = '#4f7f93', body = [[-x, z], [x - 4, z], [x, z - 4], [x, -z], [-x, -z]];
  yield* block(A, 'pane', body, -2, 228, teal, { roof: 'plain', roofTint: '#9aa09f', bay: 9 });
  A.quad('pane', [x - 4, -2, z + 0.15], [x + 0.15, -2, z - 4], [x + 0.15, 228, z - 4], [x - 4, 228, z + 0.15], deep, null, [[0, 0], [0.7, 0], [0.7, 14], [0, 14]]);
  for (const [w, d, a, b, t] of [[x + 3, z + 3, 228, 229.4, '#eceeec'], [10, 7, 229, 250, teal]]) yield* block(A, a > 228.5 ? 'pane' : 'plain', [[-w, d], [w, d], [w, -d], [-w, -d]], a, b, t, { roof: 'plain', roofTint: '#c9cdca' });
  // the blade on the north-east side: glass in a white frame that ends in a gable above the roof
  const f = [[-13, 244], [0, 262], [13, 244], [13, -2], [-13, -2]]; A.at(0, 0, -z - 1.2, Math.PI, () => { A.slab('pane', f.map((p) => p).reverse(), -0.4, 0.4, '#9cc3c4'); A.at(0, 0, -0.8, Math.PI, () => A.face('pane', f.map((p) => [-p[0], p[1]]), [], 0, '#9cc3c4')); for (let i = 0; i < f.length; i++) { const p = f[i], q = f[(i + 1) % f.length]; if (p[1] < 0 && q[1] < 0) continue; const l = Math.hypot(q[0] - p[0], q[1] - p[1]), a = Math.atan2(q[1] - p[1], q[0] - p[0]), c = Math.cos(a), s = Math.sin(a), at = (u, v, w) => [p[0] + c * u - s * v, p[1] + s * u + c * v, w], e = 0.7; for (const [m, n] of [[[-e, e], [e, e]], [[e, e], [e, -e]], [[e, -e], [-e, -e]], [[-e, -e], [-e, e]]]) { const Q = [at(0, m[0], m[1]), at(0, n[0], n[1]), at(l, n[0], n[1]), at(l, m[0], m[1])]; A.quad('plain', ...Q.reverse(), '#f1f3f1'); } } });
  yield; // the mast leans a little, as in the photos
  A.at(0, 0, 0, 0, () => { for (let k = 0; k < 4; k++) { const y0 = 249 + k * 12.75, y1 = y0 + 12.75, r0 = 1.3 - k * 0.28, r1 = r0 - 0.28, o0 = k * 0.6, o1 = o0 + 0.6; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832, b = (i + 1) / 6 * 6.2832, p = (t, r, o, y) => [Math.cos(t) * r + o, y, Math.sin(t) * r]; A.quad('plain', p(b, r0, o0, y0), p(a, r0, o0, y0), p(a, r1, o1, y1), p(b, r1, o1, y1), '#e9ecec'); } } });
  if (!near) return;
  // open floors near one corner of the south-east side
  for (let k = 3; k < 54; k++) { const y = k * 4.16; A.box('dark_', x - 0.2, y, -z + 0.6, x + 0.12, y + 1.3, -z + 7.6, '#ffffff', false); if (k % 9 === 0) yield; }
  // white upright beside it, stone foot
  A.box('plain', x - 0.3, -2, -z + 8, x + 0.7, 228, -z + 9, '#eceeec', false); yield* block(A, 'concrete', [[-x - 0.4, z + 0.4], [x + 0.4, z + 0.4], [x + 0.4, -z - 0.4], [-x - 0.4, -z - 0.4]], -2, 7, '#d8c9ae', { roof: null });
  A.at(x + 0.5, 0, 0, Math.PI / 2, () => { for (let i = -1; i <= 1; i++) A.quad('glass', [i * 6 - 2.4, 0.2, 0.1], [i * 6 + 2.4, 0.2, 0.1], [i * 6 + 2.4, 5.6, 0.1], [i * 6 - 2.4, 5.6, 0.1], '#ffffff'); });
  for (const [dz, a] of [[z + 0.5, 0], [-z - 0.5, Math.PI]]) A.at(0, 0, dz, a, () => { for (let i = -3; i <= 3; i++) A.quad('glass', [i * 5 - 1.9, 0.2, 0.1], [i * 5 + 1.9, 0.2, 0.1], [i * 5 + 1.9, 5.6, 0.1], [i * 5 - 1.9, 5.6, 0.1], '#ffffff'); });
}
const arrayaSite = {
  id: 'arraya-tower', name: 'Arraya Tower', at: [29.37638, 47.99031], r: 24, replaces: [543577248],
  *build(_, ctx) { const { A, done } = kit(ctx); yield* framed(A, ctx.x, ctx.y, ctx.z, ARR.yaw, () => arraya(A, true)); done(); fence(ctx.wall, ctx.buildings.get(543577248)?.pts || [[4.5, 21.4], [-21, -5.8], [-4.9, -21], [20.7, 6.2]].map((p) => [p[0] + ctx.x, p[1] + ctx.z]), 60); },
  far(_, ctx) { const { A, done } = kit(ctx); A.at(ctx.x, ctx.y, ctx.z, ARR.yaw, () => drain(arraya(A, false))); done(); },
};

// ---------------------------------------------------------------- Head office of the National Bank (Foster + Partners), 300 m: a bud of sand-coloured concrete ribs that close to a point, glass towards the gulf
const BANK = [[28, -3.7], [28.3, 4.5], [24.4, 11.9], [14.2, 21.8], [3.9, 28.8], [-6, 27.6], [-13.8, 23.4], [-20.4, 17.2], [-25.2, 9.6], [-27.2, 2.8], [-25.8, -8.3], [-19.2, -14.8], [-9.7, -15.6], [10.4, -17.6], [19.5, -17.3], [25.3, -11.2]], TOP = [2, -2];
function* bank(A, near) {
  const H = 300, rows = near ? 26 : 9, ring = round(BANK), n = ring.length, len = [0]; for (let i = 0; i < n; i++) { const p = ring[i], q = ring[(i + 1) % n]; len.push(len[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); } const L = len[n];
  const on = (s) => { s = (s % L + L) % L; let i = 0; while (len[i + 1] < s) i++; const t = (s - len[i]) / (len[i + 1] - len[i]), p = ring[i], q = ring[(i + 1) % n]; return [mix(p[0], q[0], t), mix(p[1], q[1], t)]; }, wide = (t) => Math.max(0.012, 1 - t ** 2.2) ** 0.52, put = (p, t, out) => { const w = wide(t), l = Math.hypot(p[0], p[1]), k = w * (1 + out * Math.min(1, w * 2.5) / l); return [TOP[0] * t ** 2 + p[0] * k, t ? H * t : -2, TOP[1] * t ** 2 + p[1] * k]; };
  const T = Array.from({ length: rows + 1 }, (_, k) => 1 - (1 - k / rows) ** 1.25), m = near ? 40 : 14; yield* skin(A, 'pane', T.map((t) => Array.from({ length: m + 1 }, (_, i) => put(on(i * L / m), t, -0.9))), '#5d6a70', { bay: 9, floor: 19 });
  const count = near ? 34 : 17, C = '#d9c2a0', shell = (p) => p[1] > 25; // the broad smooth wall looks south
  for (let i = 0; i < count; i++) { const s = (i + 0.5) * L / count, p = on(s); if (p[1] < -14.5 && Math.abs(p[0]) < 13) continue; const half = shell(p) ? L / count / 2 + 0.05 : near ? 0.75 : 1.1, a = on(s - half), b = on(s + half);
    for (let k = 0; k < rows; k++) { const [t, v] = [T[k], T[k + 1]], q = (e, t, o) => { const w = wide(t), c = Math.max(0.35, w); return put(shell(p) ? e : [mix(p[0], e[0], 1 / c), mix(p[1], e[1], 1 / c)], t, o); }, nor = [p[0] / Math.hypot(...p), 0.25 * t * t, p[1] / Math.hypot(...p)]; // ribs keep their width while the tower grows thinner
      A.quad('concrete', q(a, t, 0.6), q(b, t, 0.6), q(b, v, 0.6), q(a, v, 0.6), C, [nor, nor, nor, nor]); if (!shell(p)) { A.quad('concrete', q(b, t, 0.6), q(b, t, -1), q(b, v, -1), q(b, v, 0.6), C); A.quad('concrete', q(a, t, -1), q(a, t, 0.6), q(a, v, 0.6), q(a, v, -1), C); } }
    if (i % 2) yield; }
}
const bankSite = {
  id: 'nbk-tower', name: 'NBK Headquarters', at: [29.37794, 47.99186], r: 32, replaces: [543577247],
  *build(_, ctx) { const { A, done } = kit(ctx); yield* framed(A, ctx.x, ctx.y, ctx.z, 0, () => bank(A, true)); done(); fence(ctx.wall, ctx.buildings.get(543577247)?.pts || BANK.map((p) => [p[0] + ctx.x, p[1] + ctx.z]), 60); },
  far(_, ctx) { const { A, done } = kit(ctx); A.at(ctx.x, ctx.y, ctx.z, 0, () => drain(bank(A, false))); done(); },
};
export const towers = [hamraSite, tijariaSite, kipcoSite, arrayaSite, bankSite];
export { framed };
