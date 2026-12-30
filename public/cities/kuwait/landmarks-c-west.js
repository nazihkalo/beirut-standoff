// West and south of the old town: the National Assembly, the museum's garden roof, Sadu House and two gates of the old wall.
import { kit, drain, skin, lid, inset, round, block, fence, board } from './landmarks-c-kit.js';
import { framed } from './landmarks-c-towers.js';
import { bollards, inside, kerbOf, lay } from './landmarks-ground.js';
const mix = (a, b, t) => a + (b - a) * t, WHITE = '#f1efe9';
/** The frame of a wall from p to q (left to right as seen from outside): middle, turn and length. */
const face = (p, q) => ({ x: (p[0] + q[0]) / 2, z: (p[1] + q[1]) / 2, a: Math.atan2(-(q[1] - p[1]), q[0] - p[0]), l: Math.hypot(q[0] - p[0], q[1] - p[1]) });

// ---------------------------------------------------------------- National Assembly (Jorn Utzon): a roof of concrete like cloth hung over two rows of piers
/** x along the front (0..L), z = 0 the front, the roof runs back to -D. Troughs hang between the piers, high in front, low behind. */
function* canopy(A, { L, D, bays, front, rear, dip, near, base = 0 }) {
  const w = L / bays, cols = near ? 8 : 2, rows = near ? 11 : 4, crest = (d) => rear + (front - rear) * (1 - d) ** 2.1, P = Array.from({ length: rows + 1 }, (_, k) => { const d = k / rows, y = crest(d), m = dip * mix(1, 0.75, d); return Array.from({ length: bays * cols + 1 }, (_, i) => [i / cols * w, y - Math.sin(Math.PI * (i % cols) / cols) * m, -D * d]); }), lone = Array.from({ length: bays - 1 }, (_, i) => (i + 1) * cols);
  yield* skin(A, 'plain', P, WHITE, { lone }); yield* skin(A, 'plain', P, '#e9e6de', { lone, back: true });
  for (let i = 0; i < bays * cols; i++) { const a = P[0][i], b = P[0][i + 1], t = front + 0.9; A.quad('plain', [a[0], a[1] - 0.35, 0.3], [b[0], b[1] - 0.35, 0.3], [b[0], t, 0.3], [a[0], t, 0.3], WHITE); A.quad('plain', [b[0], a[1], 0], [a[0], b[1], 0], [a[0], t, 0], [b[0], t, 0], WHITE); } A.box('plain', 0, front + 0.5, -0.1, L, front + 0.95, 0.3, WHITE);
  const pier = near ? [[-1 - base, 2.6, 5.4], [6, 2.3, 4.6], [12, 2.1, 3.8], [17, 1.9, 3.1], [21, 1.05, 2.4], [25, 0.65, 1.8], [front, 0.5, 1.5]] : [[-1, 2.4, 5], [17, 1.9, 3], [front, 0.5, 1.5]];
  for (let i = 0; i <= bays; i++) for (const back of near || !base ? [0, 1] : [0]) { const s = back ? (rear - 0.4) / front : 1, z = back ? -D + 1 : 0.4, x = i * w; const Q = pier.map(([y, a, d]) => { const h = y < 0 ? y : y * s; return [[x - a / 2, h, z], [x + a / 2, h, z], [x + a / 2, h, z - d * s], [x - a / 2, h, z - d * s], [x - a / 2, h, z]]; }); yield* skin(A, 'plain', Q, WHITE, { lone: [1, 2, 3] }); }
  if (near && !base) { for (const [y, z, h] of [[9.6, -1.6, 1.3], [9.6, -3.6, 1.1]]) A.box('plain', 0, y, z - 0.6, L, y + h, z, WHITE); A.box('plain', 0, 9.6, -3.6, L, 9.9, -1.6, '#e4e1d9'); }
}
const ASM = { front: [[3.9, -138.8], [-50.4, -66.1]], west: [[-13.4, -43], [-38.6, -1.8], [-56.9, 36], [-56.9, 73.8], [-40.9, 117.3], [-15.7, 159.6], [0.3, 169.9]], rest: [[58.7, -134.6], [40.4, -110.5], [-13.4, -43], [-14, 0], [-31, 40], [-31, 70], [-17, 108], [2, 140], [14, 149.5], [167.4, -64.7]], sand: '#e2d2ab' };
/** Point s metres along the west front, pushed out by o metres. */
function along(path) {
  const n = path.length, nor = path.map((p, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), at = [0]; for (let i = 1; i < n; i++) at.push(at[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  return { L: at[n - 1], point(s, o) { let i = 1; while (i < n - 1 && s > at[i]) i++; const t = Math.min(1, Math.max(0, (s - at[i - 1]) / (at[i] - at[i - 1]))), e = nor[i - 1], f = nor[i]; return [mix(path[i - 1][0], path[i][0], t) + mix(e[0], f[0], t) * o, mix(path[i - 1][1], path[i][1], t) + mix(e[1], f[1], t) * o]; } };
}
/** The offices along the west: five floors of bays that swell out like shells, each floor shifted by half a bay, over an open ground floor. */
function* offices(A) {
  const { L, point } = along(ASM.west), bay = 6.6, n = Math.round(L / bay), w = L / n, g = 4.6, st = 3.55, C = 6, tint = ASM.sand;
  for (let f = 0; f < 5; f++) { const y0 = g + f * st, y1 = y0 + st, shift = f % 2 ? 0.5 : 0; for (let i = 0; i < n * C; i++) {
    const wave = (k) => { const t = ((k / C + shift) % 1 + 1) % 1; return 0.25 + 1.25 * Math.sin(Math.PI * t) ** 1.3; }, a = point(i * w / C, wave(i)), b = point((i + 1) * w / C, wave(i + 1)), e = point(i * w / C, -0.9), h = point((i + 1) * w / C, -0.9);
    A.quad('concrete', [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], tint); A.quad('concrete_', [e[0], y0, e[1]], [h[0], y0, h[1]], [b[0], y0, b[1]], [a[0], y0, a[1]], tint); A.quad('concrete_', [a[0], y1, a[1]], [b[0], y1, b[1]], [h[0], y1, h[1]], [e[0], y1, e[1]], '#d8c79f');
    const t = ((i / C + shift) % 1 + 1) % 1; if (t > 0.3 && t < 0.62) { const p = point(i * w / C, wave(i) + 0.06), q = point((i + 1) * w / C, wave(i + 1) + 0.06); A.quad('glass', [p[0], y0 + 1.15, p[1]], [q[0], y0 + 1.15, q[1]], [q[0], y0 + 2.85, q[1]], [p[0], y0 + 2.85, p[1]], '#a9b6bf'); }
    if (i % 24 === 23) yield; } }
  const top = g + 5 * st; for (let i = 0; i < n * 2; i++) { const s0 = i * w / 2, s1 = (i + 1) * w / 2, a = point(s0, -2.6), b = point(s1, -2.6), c = point(s0, 0.2), d = point(s1, 0.2), e = point(s0, -3), f = point(s1, -3), i0 = point(s0, -22), i1 = point(s1, -22), Q = (m, p, q, y0, y1, t) => A.quad(m, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], t);
    Q('glass', a, b, -1, g, '#8d979c'); if (i % 2 === 0) A.at(c[0], 0, c[1], 0, () => A.cbox('plain', 0, -1, 0, 0.55, g + 1, 0.55, '#d9d3c4')); Q('concrete', i1, i0, 13, top, tint); A.quad('plain', [c[0], top, c[1]], [d[0], top, d[1]], [f[0], top + 1.5, f[1]], [e[0], top + 1.5, e[1]], '#9dbfae'); A.quad('roof', [e[0], top + 1.5, e[1]], [f[0], top + 1.5, f[1]], [i1[0], top, i1[1]], [i0[0], top, i0[1]], '#cfc8b8'); if (i % 9 === 8) yield; }
  for (const s of [0, L]) { const a = point(s, 0.2), b = point(s, -22), [p, q] = s ? [a, b] : [b, a]; A.quad('concrete', [p[0], -1, p[1]], [q[0], -1, q[1]], [q[0], top, q[1]], [p[0], top, p[1]], tint); }
}
/** Rows of plain windows between white uprights on the straight sides. */
function* modules(A, p, q, floors, st, y0) { const f = face(p, q), n = Math.max(1, Math.round(f.l / 5.2)), w = f.l / n; let m; A.at(f.x, 0, f.z, f.a, () => { m = A.m; }); for (let i = 0; i < n; i++) { const old = A.m; A.m = m; const x = -f.l / 2 + (i + 0.5) * w; for (let j = 0; j < floors; j++) A.quad('glass', [x - 1.7, y0 + j * st + 0.9, 0.06], [x + 1.7, y0 + j * st + 0.9, 0.06], [x + 1.7, y0 + j * st + 3.1, 0.06], [x - 1.7, y0 + j * st + 3.1, 0.06], '#8d979c'); A.box('plain', x - w / 2 - 0.3, -1, 0, x - w / 2 + 0.3, y0 + floors * st + 0.5, 0.7, WHITE, false); A.m = old; if (i % 6 === 5) yield; } }
const assembly = {
  id: 'national-assembly', name: 'Kuwait National Assembly', at: [29.36994, 47.96347], r: 125, replaces: [154717742],
  *build(_, ctx) {
    const { A, done } = kit(ctx), up = [ctx.x, ctx.y, ctx.z], F = face(...ASM.front), [p0] = ASM.front, turn = F.a, at0 = [ctx.x + p0[0], ctx.y, ctx.z + p0[1]];
    yield* framed(A, ...at0, turn, () => canopy(A, { L: F.l, D: 43, bays: 9, front: 28.5, rear: 14.5, dip: 3.9, near: true }));
    yield* framed(A, ...up, 0, () => offices(A)); yield* framed(A, ...up, 0, () => block(A, 'plain', ASM.rest, -1.5, 13.5, WHITE, { roofTint: '#d6d1c6' }));
    const r = round(ASM.rest); for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; if (face(p, q).l > 60 || p[0] > 35 && q[0] > 35) yield* framed(A, ...up, 0, () => modules(A, p, q, 3, 4.2, 0.6)); }
    // the chamber behind the square: the same cloth of concrete, smaller, over closed walls
    const c = Math.cos(turn), s = Math.sin(turn), hall = [ctx.x + 88, ctx.y, ctx.z - 106]; yield* framed(A, ...hall, turn, () => canopy(A, { L: 62, D: 40, bays: 6, front: 26, rear: 17, dip: 3.2, near: true, base: 0.5 }));
    A.at(...hall, turn, () => { for (const [x, a] of [[0.4, -1], [61.6, 1]]) { const N = 10, y = (k) => 17 + 9 * (1 - k / N) ** 2.1 - 0.5; for (let k = 0; k < N; k++) { const g = [[x, 13, -4 * k], [x, 13, -4 * (k + 1)], [x, y(k + 1), -4 * (k + 1)], [x, y(k), -4 * k]]; A.quad('plain', ...(a > 0 ? g : [g[1], g[0], g[3], g[2]]), WHITE); } } A.quad('glass', [0.4, 13, -5], [61.6, 13, -5], [61.6, 21, -5], [0.4, 21, -5], '#8d979c'); A.quad('plain', [61.6, 13, -39.6], [0.4, 13, -39.6], [0.4, 17, -39.6], [61.6, 17, -39.6], WHITE); }); yield;
    // plaza under the big roof, white flower boxes and an iron fence towards the gulf road, the name
    A.at(...at0, turn, () => { A.box('trim', -2, -1.2, -44, F.l + 2, 0.25, 2, '#e4ddcc'); });
    for (let i = 0; i < 17; i++) { A.at(...at0, turn, () => A.at(2.6 + i * 5.35, 0, 6.2, 0, () => { A.cbox('plain', 0, -0.5, 0, 4.7, 1.45, 1.5, '#f4f3ef'); A.cbox('plain', 0, 0.95, 0, 4.4, 0.16, 1.2, '#a83244'); A.lathe('plain_', [[0.12, 0.9], [0.12, 1.5], [0.95, 1.6], [1.15, 1.9], [1.15, 2.6], [0.95, 2.95], [0.05, 3.1]], 12, '#33501f'); if (i < 16) A.railing(-2.6, 2.75, 0, -1.6, 2, 0.45); })); if (i % 4 === 3) yield; }
    A.at(...at0, turn, () => { A.at(F.l * 4 / 9, 14, 1, 0, () => { const N = 28, R = 3.4, ring = Array.from({ length: N }, (_, i) => [Math.cos(i / N * 6.2832) * R, Math.sin(i / N * 6.2832) * R]); A.slab('plain', ring, -0.3, 0, '#fbfaf6'); A.at(0, 0, 0.08, 0, () => board(A, ctx, 'assembly', 5.6, 2.8, [['مجلس الأمة', 0.36, 0.4, 1], ['NATIONAL ASSEMBLY', 0.76, 0.14]], '#23302c')); }); });
    done(); fence(ctx.wall, [...ASM.west, ...ASM.rest.slice(-1), ASM.rest[0], ASM.rest[1]], 14, ctx.x, ctx.z); const W = (x, z) => [at0[0] + x * c + z * s, at0[2] - x * s + z * c]; ctx.wall(W(0, 5), W(F.l, 5), 2.2); ctx.wall(W(0, 5), W(0, -40), 2.2); ctx.wall(W(F.l, 5), W(F.l, -40), 2.2);
  },
  far(_, ctx) { const { A, done } = kit(ctx), F = face(...ASM.front), [p0] = ASM.front; A.at(ctx.x + p0[0], ctx.y, ctx.z + p0[1], F.a, () => drain(canopy(A, { L: F.l, D: 43, bays: 9, front: 28.5, rear: 14.5, dip: 3.9, near: false }))); A.at(ctx.x, ctx.y, ctx.z, 0, () => { drain(block(A, 'plain', ASM.rest, -1.5, 13.5, WHITE, { roof: 'plain', roofTint: '#d6d1c6' })); drain(block(A, 'plain', [...ASM.west, ...ASM.rest.slice(3, 9).reverse()], -1.5, 22.3, ASM.sand, { roof: 'plain', roofTint: '#cfc8b8' })); drain(block(A, 'plain', [[88, -106], [51, -56], [83, -32], [120, -82]], 13, 20, WHITE, { roof: 'plain' })); }); done(); },
};

// ---------------------------------------------------------------- National Museum: closed houses of upright grey-beige panels under a row of small vaults, the open lattice roof over the garden between them, and the round planetarium
const PANEL = '#b9ad99', SHADE = '#7f7567';
/** One house. On the long sides every bay ends in a vault that stands out over the wall; the short sides are plain panels. Read from street photos, the height is the map's. */
function* vaulted(A, pts, y, H) {
  const r = round(pts), list = r.map((p, i) => face(p, r[(i + 1) % r.length])), most = Math.max(...list.map((f) => f.l)), box = r.length === 4, deep = box ? Math.min(...list.map((f) => f.l)) / 2 : 4.5, top = H - 2.6;
  for (const f of list) {
    const long = box ? f.l > most * 0.8 : f.l > 20, n = Math.max(1, Math.round(f.l / (long ? 5.2 : 4))), w = f.l / n, e = f.l / 2; let k = 0;
    while (k < n) { const stop = Math.min(n, k + 5); A.at(f.x, y, f.z, f.a, () => { for (; k < stop; k++) { const x = -e + k * w, Q = (x0, y0, x1, y1, z, t, m = 'concrete') => A.quad(m, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], t);
      Q(x, -2, x + w, top, 0, SHADE); A.box('concrete', x + 0.22, -2, 0, x + w - 0.22, long ? top - 3.4 : top - 0.8, 0.32, k % 3 === 1 ? '#c0b5a2' : PANEL); if (!long) { A.box('concrete', x, top - 0.8, 0, x + w, top + 0.3, 0.4, PANEL); continue; }
      const o = [[0, top - 4.2], [0, top - 0.6], [0.27, top + 2.6], [0.73, top + 2.6], [1, top - 0.6], [1, top - 4.2]], i = [[0.09, top - 4.2], [0.09, top - 0.9], [0.31, top + 1.8], [0.69, top + 1.8], [0.91, top - 0.9], [0.91, top - 4.2]], P = (q, z) => [x + q[0] * w, q[1], z], Z = 1.5;
      A.face('concrete', i.map((q) => [x + q[0] * w, q[1]]), [], 0.04, '#6b6256'); for (let j = 0; j < 5; j++) { A.quad('concrete', P(o[j], Z), P(i[j], Z), P(i[j + 1], Z), P(o[j + 1], Z), '#cbc0ad'); A.quad('concrete', P(i[j], 0), P(i[j], Z), P(i[j + 1], Z), P(i[j + 1], 0), '#8d8271'); if (j && j < 4) A.quad('concrete', P(o[j], Z), P(o[j + 1], Z), P(o[j + 1], -deep), P(o[j], -deep), j === 2 ? '#c6bba8' : '#aa9f8c'); }
      A.quad('concrete', P(o[0], Z), P(o[5], Z), P(o[5], 0), P(o[0], 0), '#8d8271');
    } }); yield; }
  }
  A.at(0, y, 0, 0, () => A.turned(() => A.face('roof', r.map((p) => [p[0], -p[1]]), [], top - 0.4, '#a89e8d'))); yield;
}
const GARDEN = [[-1119, 291], [-1137, 283], [-1137, 262], [-1084, 226], [-1028, 182], [-995, 212], [-930, 292], [-962, 320], [-1000, 296], [-1078, 338]];
const museum = {
  id: 'national-museum', name: 'Kuwait National Museum', at: [29.37331, 47.96685], r: 95, replaces: [1469408407, 154718655, 154718562, 154717734, 154717873],
  *build(_, ctx) {
    const { A, done } = kit(ctx), Q = (ctx.buildings.get(1469408407)?.pts || [[1.4, -44], [-43.3, -4], [-2.4, 41.8], [42.4, 1.9]].map((p) => [p[0] + ctx.x, p[1] + ctx.z])), N = 9, lo = ctx.y + 15.6, hi = ctx.y + 18, C = '#5a4f45';
    const P = (i, j, y) => { const u = i / N, v = j / N, a = [mix(Q[0][0], Q[1][0], u), mix(Q[0][1], Q[1][1], u)], b = [mix(Q[3][0], Q[2][0], u), mix(Q[3][1], Q[2][1], u)]; return [mix(a[0], b[0], v), y, mix(a[1], b[1], v)]; };
    const bar = (a, b, r = 0.11) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), s = Math.hypot(d[0], d[2]) || 1, u = [-d[2] / s * r, 0, d[0] / s * r], v = [-d[1] * d[0] / (l * s) * r, s / l * r, -d[1] * d[2] / (l * s) * r], c = [0, 1, 2].map((k) => { const t = k * 2.0944 - 0.5236, x = Math.cos(t), y = Math.sin(t); return [u[0] * x + v[0] * y, u[1] * x + v[1] * y, u[2] * x + v[2] * y]; }), at = (p, q) => [p[0] + q[0], p[1] + q[1], p[2] + q[2]]; for (let k = 0; k < 3; k++) { const m = c[k], n = c[(k + 1) % 3]; A.quad('frame_', at(b, m), at(b, n), at(a, n), at(a, m), C); } };
    for (let i = 0; i <= N; i++) { for (let j = 0; j <= N; j++) { if (i < N) bar(P(i, j, hi), P(i + 1, j, hi)); if (j < N) bar(P(i, j, hi), P(i, j + 1, hi)); if (i < N && j < N) { const m = P(i + 0.5, j + 0.5, lo); for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) bar(m, P(i + a, j + b, hi), 0.08); if (i + 1 < N) bar(m, P(i + 1.5, j + 0.5, lo)); if (j + 1 < N) bar(m, P(i + 0.5, j + 1.5, lo)); } } yield; }
    for (const [i, j] of [[1.5, 1.5], [7.5, 1.5], [7.5, 7.5], [1.5, 7.5], [4.5, 1.5], [4.5, 7.5]]) { const p = P(i, j, 0), g = ctx.wide.terrain.at(p[0], p[2]); A.at(p[0], 0, p[2], 0, () => A.lathe('frame', [[0.42, g - 0.4], [0.34, lo]], 10, C)); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) bar([p[0], lo - 3.5, p[2]], P(i + a, j + b, lo), 0.13); const e = 0.5; ctx.wall([p[0] - e, p[2]], [p[0] + e, p[2]], 4); ctx.wall([p[0], p[2] - e], [p[0], p[2] + e], 4); } yield;
    const d = ctx.buildings.get(154718655); if (d) { const c = d.pts.reduce((a, p) => [a[0] + p[0] / d.pts.length, a[1] + p[1] / d.pts.length], [0, 0]), y = ctx.wide.terrain.at(...c), R = d.pts.reduce((a, p) => a + Math.hypot(p[0] - c[0], p[1] - c[1]) / d.pts.length, 0); const D = (h) => Math.cos(h) * (R - 0.4), E = (h) => 1.4 + Math.sin(h) * (R + 0.6); A.at(c[0], y, c[1], 0, () => {
      A.lathe('concrete', [[R + 0.3, -1.5], [R + 0.3, 1.2], [R - 0.4, 1.4]], 32, '#a79c8a'); A.lathe('concrete', Array.from({ length: 9 }, (_, i) => [D(i / 8 * 1.5708), E(i / 8 * 1.5708)]), 36, '#c3bdaf');
      for (let i = 0; i < 18; i++) A.at(0, 0, 0, i / 18 * 6.2832, () => { for (let k = 0; k < 8; k++) { const a = k / 8 * 1.5, b = (k + 1) / 8 * 1.5, o = 0.22, e = 0.2, p = (x, h) => [x * (h > 1.3 ? 0.6 : 1), E(h) + Math.sin(h) * o, D(h) + Math.cos(h) * o]; A.quad('frame', p(-e, a), p(e, a), p(e, b), p(-e, b), '#4a4640'); } }); // dark ribs, two rings across them
      for (const h of [0.45, 0.95]) A.lathe('frame_', [[D(h) + 0.12, E(h) - 0.08], [D(h + 0.015) + 0.12, E(h) + 0.14]], 36, '#4a4640'); A.lathe('frame', [[1.2, E(1.5) + 0.1], [0, E(1.5708) + 0.4]], 12, '#4a4640');
    }); fence(ctx.wall, d.pts, 8); } yield;
    const hall = ctx.tile.buildings.find((b) => b.id === 154718610); if (hall) hall.custom = true; // not in the list above: the dome of a mosque 480 m away carries the same number on the map and must stay
    for (const id of [154718562, 154717734, 154717873, 154718610]) { const b = id === 154718610 ? hall : ctx.buildings.get(id); if (!b) continue; yield* vaulted(A, b.pts, Math.min(...b.pts.map((p) => ctx.wide.terrain.at(...p))), 14.5); fence(ctx.wall, b.pts, 12); }
    // light gravel round the houses, towards the road a low clipped hedge and stone posts
    const T = ctx.wide.terrain, kerb = kerbOf(ctx.tile), f = (x, z) => Math.min(inside(x, z, GARDEN), kerb(x, z) - 0.5); yield* lay(A, T, [-1138, 180, -928, 340], 4, f, '#c9c0ad');
    for (const [p, q] of [[GARDEN[2], GARDEN[3]], [GARDEN[3], GARDEN[4]]]) { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(L / 5), a = Math.atan2(p[1] - q[1], q[0] - p[0]); for (let k = 0; k < n; k++) { if (k % 7 === 6) continue; const x = mix(p[0], q[0], (k + 0.5) / n), z = mix(p[1], q[1], (k + 0.5) / n); if (kerb(x, z) < 1.2) continue; A.at(x, T.at(x, z), z, a, () => A.cbox('plain', 0, -0.4, 0, L / n, 1.3, 1.4, k % 2 ? '#3f5a2c' : '#486433')); } yield; }
    bollards(ctx, 'museum', [[[-1138, 257], [-1086, 221], [-1030, 176]]]); done();
  },
};

// ---------------------------------------------------------------- Sadu House: a white house of the old kind, the big arched gate towards the gulf road
const CREAM = '#efe8d8', WOOD = '#4b221a', SADU = [[3.4, -18.4], [-49, 27.1], [-37.5, 39.7], [-40.8, 42.7], [-16, 66.1], [-3.1, 55], [2.7, 60.1], [42, 39.8], [43.6, 33.9]];
const doors = (A, x, y, w, h, z) => { A.box('frame', x - w / 2, y, z, x + w / 2, y + h, z + 0.12, WOOD, false); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) A.box('frame_', x - w / 2 + 0.15 + i * (w - 0.2) / 4, y + 0.2 + j * (h - 0.2) / 4, z + 0.12, x - w / 2 + (i + 1) * (w - 0.2) / 4, y + (j + 1) * (h - 0.2) / 4, z + 0.18, '#582a20', false); };
const sadu = {
  id: 'sadu-house', name: 'Sadu House', at: [29.3747, 47.96726], r: 26, replaces: [1470396078],
  *build(_, ctx) {
    const { A, done } = kit(ctx), pts = round(ctx.buildings.get(1470396078)?.pts.map((p) => [p[0] - ctx.x, p[1] - ctx.z]) || SADU), H = 6.4; A.at(ctx.x, ctx.y, ctx.z, 0, () => { drain(block(A, 'concrete', pts, -1.5, H, CREAM, { roofTint: '#d9cfba' })); }); yield;
    let front = 0; pts.forEach((p, i) => { if (face(p, pts[(i + 1) % pts.length]).l > face(pts[front], pts[(front + 1) % pts.length]).l) front = i; });
    for (let i = 0; i < pts.length; i++) { const f = face(pts[i], pts[(i + 1) % pts.length]), e = f.l / 2; A.at(ctx.x + f.x, ctx.y, ctx.z + f.z, f.a, () => {
      A.box('concrete', -e, H, -0.45, e, H + 0.7, 0, CREAM, false); // parapet, wooden rain spouts below it
      for (let x = -e + 3; x < e - 2; x += 5.2) if (i !== front || Math.abs(x) > 6) A.box('frame_', x - 0.12, H - 0.7, 0, x + 0.12, H - 0.45, 1.05, '#4a3324');
      if (i === front) {
        const arch = (w, h, n = 14) => Array.from({ length: n + 1 }, (_, k) => { const t = Math.PI * k / n; return [Math.cos(t) * w, h + Math.sin(t) * w * 1.02]; }), hole = [[2.6, 0], ...arch(2.6, 3.7), [-2.6, 0]], ring = [[3.2, 0], ...arch(3.2, 3.7), [-3.2, 0]];
        A.at(0, 0, 0.9, 0, () => { A.face('concrete', [[-5, -1], [5, -1], [5, 8], [-5, 8]], [[[2.6, -0.98], ...hole.slice(1, -1), [-2.6, -0.98]]], 0, CREAM); A.band('concrete', [[2.6, -1], ...hole.slice(1, -1), [-2.6, -1]], 0, -0.86, '#dccdaa', false); for (let k = 0; k + 1 < ring.length; k++) A.quad('concrete', [ring[k][0], ring[k][1], 0.18], [ring[k + 1][0], ring[k + 1][1], 0.18], [hole[k + 1][0], hole[k + 1][1], 0.18], [hole[k][0], hole[k][1], 0.18], '#f4eee0'); A.band('concrete', ring, 0.18, 0, '#f4eee0', true); });
        A.quad('concrete', [-5, -1, 0], [-5, -1, 0.9], [-5, 8, 0.9], [-5, 8, 0], CREAM); A.quad('concrete', [5, -1, 0.9], [5, -1, 0], [5, 8, 0], [5, 8, 0.9], CREAM); A.box('concrete', -5, 7.6, -0.8, 5, 8, 0.9, CREAM); A.quad('concrete', [5, H, -0.8], [-5, H, -0.8], [-5, 8, -0.8], [5, 8, -0.8], CREAM); A.quad('concrete', [-2.6, -1, 0.06], [2.6, -1, 0.06], [2.6, 6.4, 0.06], [-2.6, 6.4, 0.06], '#d8c7a2'); doors(A, 0, 0, 3.1, 3.3, 0.08);
        for (const s of [-1, 1]) A.box('concrete', s * 2.6 - (s < 0 ? 1.3 : 0), -1, 0.9, s * 2.6 + (s < 0 ? 0 : 1.3), 0.7, 1.7, CREAM);
        doors(A, -9, 0.9, 2.5, 3.4, 0.02); for (let k = 0; k < 4; k++) A.box('concrete', -10.4, -1, 0, -7.6, 0.9 - k * 0.22, 0.5 + k * 0.32, CREAM); A.at(-9, 5.35, 0.05, 0, () => board(A, ctx, 'sadu', 2.6, 1.3, [['بيت السدو', 0.35, 0.36, 1], ['SADU HOUSE', 0.76, 0.2]], '#4a3a28', '#d9caa8'));
        for (const x of [-15, -18, -21, -24, -27, 12, 16, 20, 24, 28]) if (Math.abs(x) < e - 1.5) { A.box('frame_', x - 0.45, 1.6, 0, x + 0.45, 3.7, 0.08, WOOD, false); A.box('concrete_', x - 0.6, 1.45, 0, x + 0.6, 1.6, 0.2, CREAM); }
      } else { for (let x = -e + 2.4; x < e - 1.4; x += 4.2) { const o = [[x - 0.5, 1.4], [x + 0.5, 1.4], [x + 0.5, 3.1], [x + 0.3, 3.65], [x, 4], [x - 0.3, 3.65], [x - 0.5, 3.1]]; A.face('dark', o, [], 0.05, '#ffffff'); } A.box('concrete_', -e, -1, 0, e, 1, 0.08, '#a9a397', false); }
    }); yield; }
    // the wind tower at the north corner, over the parapet
    const c = pts[front], m = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]), t = 0.16, F = face(pts[front], pts[(front + 1) % pts.length]); A.at(ctx.x + mix(c[0], m[0], t), ctx.y, ctx.z + mix(c[1], m[1], t), F.a, () => { A.cbox('concrete', 0, H - 0.5, 0, 4, 4.4, 4, CREAM); A.cbox('concrete', 0, H + 3.9, 0, 4.4, 0.3, 4.4, '#f4eee0'); A.sides(4, 4, () => { for (const x of [-0.9, 0.9]) A.quad('dark_', [x - 0.55, H + 1.5, 0.04], [x + 0.55, H + 1.5, 0.04], [x + 0.55, H + 3.2, 0.04], [x - 0.55, H + 3.2, 0.04], '#ffffff'); }); });
    done(); fence(ctx.wall, pts, 7, ctx.x, ctx.z);
  },
};

// ---------------------------------------------------------------- Gates of the old wall (the wall itself was pulled down in 1957)
/** Mud walls along the map's outline. `gates`: numbers of outline edges that lie back between two blocks: there the gate stands under a lintel. */
function* gate(A, ctx, id, { H, tint, merlon, notch, gates }) {
  const b = ctx.buildings.get(id); if (!b) return; const pts = round(b.pts.map((p) => [p[0] - ctx.x, p[1] - ctx.z])), n = pts.length; A.at(ctx.x, ctx.y, ctx.z, 0, () => drain(block(A, 'concrete', pts, -1.5, H, tint, { roofTint: '#b49a80' }))); yield;
  const list = pts.map((p, i) => face(p, pts[(i + 1) % n])), open = gates(list, pts);
  for (let i = 0; i < n; i++) { const f = list[i], e = f.l / 2; A.at(ctx.x + f.x, ctx.y, ctx.z + f.z, f.a, () => {
    const deep = open.get(i), z = deep || 0; if (deep) { A.box('concrete', -e, H - 2, 0, e, H + 0.35, z, tint); A.box('frame', -e + 0.05, -0.5, 0, e - 0.05, H - 2, 0.15, '#4e3524', false); for (let k = 1; k < 8; k++) A.box('frame_', -e + k * f.l / 8 - 0.04, 0, 0.15, -e + k * f.l / 8 + 0.04, H - 2, 0.22, '#2f1f16', false); for (const y of [0.9, 2.1, 3.2]) A.box('frame_', -e, y, 0.15, e, y + 0.16, 0.26, '#2f1f16', false); }
    else { A.box('concrete', -e, H, -0.4, e, H + 0.35, 0, tint, false); if (f.l > 7) for (let x = -e + 2.2; x < e - 1.4; x += 3.4) { const Q = (a, b, c, d, z, t) => A.quad('concrete_', [x + a, b, z], [x + c, b, z], [x + c, d, z], [x + a, d, z], t); Q(-0.5, 1.5, 0.5, 3.2, 0.03, '#7d6c59'); Q(-0.38, 1.5, 0.5, 3.05, 0.05, '#97836c'); } }
    if (notch) { const m = Math.max(1, Math.round(f.l / 2.1)), w = f.l / m; for (let k = 0; k < m; k++) A.box('concrete', -e + (k + 0.2) * w, H + 0.35, z - 0.4, -e + (k + 0.8) * w, H + 0.95, z, tint, false); } // a top edge with gaps
    if (merlon) { const m = Math.max(1, Math.round(f.l / 1.3)), w = f.l / m; for (let k = 0; k < m; k++) A.slab('concrete', [[-e + k * w, H + 0.35], [-e + (k + 1) * w, H + 0.35], [-e + (k + 0.5) * w, H + 1.15]], z - 0.35, z, tint); }
  }); yield; }
  fence(ctx.wall, pts, 5, ctx.x, ctx.z);
}
/** Edges whose two neighbours both step forward: the gateways. Returns edge -> how far back it lies. */
const recesses = (from, to) => (list, pts) => { const out = new Map(), n = pts.length; for (let i = 0; i < n; i++) { const f = list[i]; if (f.l < from || f.l > to) continue; const nx = Math.sin(f.a), nz = Math.cos(f.a), a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], d = pts[(i + 2) % n], p = (a[0] - b[0]) * nx + (a[1] - b[1]) * nz, q = (d[0] - c[0]) * nx + (d[1] - c[1]) * nz; if (p > 0.6 && q > 0.6 && list[(i + n - 1) % n].l < 4 && list[(i + 1) % n].l < 4) out.set(i, Math.min(p, q)); } return out; };
const shaab = { id: 'al-shaab-gate', name: 'Al Shaab Gate', at: [29.36615, 47.99053], r: 60, replaces: [1043265716], *build(_, ctx) { const { A, done } = kit(ctx); yield* gate(A, ctx, 1043265716, { H: 5.6, tint: '#b8a58d', notch: true, gates: recesses(4, 8) }); done(); } };
const shamiya = { id: 'al-shamiya-gate', name: 'Al Shamiya Gate', at: [29.36149, 47.97441], r: 70, replaces: [1043265718], *build(_, ctx) {
  const { A, done } = kit(ctx); yield* gate(A, ctx, 1043265718, { H: 6, tint: '#c0a891', merlon: true, gates: recesses(4, 8) });
  A.at(ctx.x - 36.4, ctx.y, ctx.z + 5.4, 0.09, () => { const y = 9.2; A.quad('concrete', [-2.6, -1.5, 2.2], [2, -1.5, 2.2], [2, y - 1.6, 2.2], [-1, y, 2.2], '#c0a891'); A.quad('concrete', [2, -1.5, -2.2], [-2.6, -1.5, -2.2], [-1, y, -2.2], [2, y - 1.6, -2.2], '#c0a891'); A.quad('concrete', [-2.6, -1.5, -2.2], [-2.6, -1.5, 2.2], [-1, y, 2.2], [-1, y, -2.2], '#c0a891'); A.quad('concrete', [2, -1.5, 2.2], [2, -1.5, -2.2], [2, y - 1.6, -2.2], [2, y - 1.6, 2.2], '#c0a891'); A.quad('concrete', [-1, y, 2.2], [2, y - 1.6, 2.2], [2, y - 1.6, -2.2], [-1, y, -2.2], '#c0a891'); }); done(); } };
export const west = [assembly, museum, sadu, shaab, shamiya];
