// The airfield, square by square: runway markings and lights, taxiway lines, parked airliners, the perimeter fence, hangars, cargo sheds and offices.
// Lines come from the map (tile.things), so nothing here repeats a position except the fence, whose outline is the map's own airport boundary.
import { LITE } from '../../device.js';
import { area, hash, inside, away, place, foot, own, sign, roof, round, strip, paint, vault, park, turn } from './airport-kit.js';

const RING = [-1820, 7465, -1879, 6331, -1897, 6321, -1849, 6286, -1812, 6273, -1783, 6269, -1646, 6270, -1131, 6249, -1115, 6254, -1100, 6270, -1095, 6289, -1096, 6344, -1121, 6554, -1115, 6604, -1092, 6669, -1088, 6720, -1098, 6751, -1111, 6760, -1142, 6744, -1157, 6724, -1164, 6705, -1185, 6714, -1192, 6729, -1172, 6764, -1165, 6760, -1168, 6754, -1130, 6776, -1106, 6782, -1096, 6830, -1065, 6880, -1057, 6903, -1063, 6991, -1084, 7068, -1111, 7086, -1125, 7119, -1129, 7119, -1126, 7138, -1113, 7156, -1121, 7188, -1138, 7189, -1138, 7201, -1124, 7201, -1120, 7206, -1126, 7224, -1136, 7225, -1137, 7252, -1148, 7290, -1164, 7343, -1179, 7369, -1192, 7384, -1216, 7399, -1318, 7419, -1345, 7440, -1353, 7440, -1361, 7462, -1363, 7477, -1353, 7482, -1347, 7644, -1330, 7675, -1307, 7689, -1235, 7709, -1233, 7700, -1109, 7732, -1111, 7752, -1080, 7765, -1039, 7773, -1015, 7736, -982, 7756, -974, 7744, -961, 7747, -934, 7710, -965, 7689, -971, 7660, -927, 7557, -927, 7532, -937, 7497, -928, 7494, -788, 7298, -784, 7300, -774, 7286, -802, 7266, -785, 7242, -794, 7235, -803, 7247, -811, 7241, -816, 7248, -923, 7170, -924, 7162, -885, 7107, -892, 7101, -935, 7157, -1004, 7112, -1036, 7101, -1045, 7091, -1046, 7074, -1027, 7000, -996, 6920, -973, 6907, -942, 6912, -924, 6910, -903, 6896, -878, 6863, -852, 6862, -788, 6898, -638, 6960, -596, 6984, -533, 7034, -514, 7060, -482, 7090, -475, 7083, -462, 7098, -454, 7092, -449, 7106, -389, 7155, 46, 7452, -16, 7549, -51, 7564, -73, 7586, -96, 7635, -365, 8072, -310, 8107, -325, 8133, -380, 8095, -470, 8234, -430, 8268, -432, 8274, -562, 8359, -1241, 9417, -1305, 9553, -2072, 10736, -2148, 10844, -2153, 10841, -2175, 10880, -2187, 10916, -2194, 10957, -2193, 10993, -2207, 10994, -2393, 11286, -2463, 11238, -2488, 11216, -2519, 11171, -2535, 11136, -2554, 11076, -2564, 11009, -2565, 10941, -2558, 10892, -2545, 10840, -2231, 9956, -2240, 9955, -2196, 9609, -2186, 9609, -1952, 9287, -1949, 9278, -1953, 9166, -2022, 8876, -2050, 8861, -2062, 8839, -2064, 8833, -2056, 8831, -2038, 8806, -2060, 8712, -2078, 8700, -2073, 8693, -2088, 8682, -2077, 8667, -2108, 8527, -2091, 8401, -2673, 5880, -2573, 5854, -2439, 5828, -2412, 5925, -2345, 5957, -2359, 6143, -2308, 6362, -2256, 6350, -2251, 6361, -2244, 6360, -2244, 6348, -2188, 6335, -2169, 6672, -2226, 6683, -2090, 7274, -2091, 7440, -2070, 7531, -2022, 7599, -2010, 7622, -1958, 7844, -1942, 7842, -1944, 7824, -1930, 7821, -1894, 7983, -1855, 7973, -1854, 7980, -1792, 7984].reduce((a, v, i, l) => (i % 2 ? a : [...a, [v, l[i + 1]]]), []);
export const NAME = 'Rafic Hariri International Airport';
const T = 240, WHITE = '#e9e9e4', YELLOW = '#e2b52c', mid = (r) => { let a = 0, b = 0; for (const p of r) { a += p[0]; b += p[1]; } return [a / r.length, b / r.length]; };
const HANGARS = new Set([515919436, 515919437, 515919438, 566012368, 566012369, 566012370, 566012371, 566012372]);
const SHEDS = new Set([515925728, 5057661, 5057683, 515925726, 515925727, 5057650, 5057651, 515925731, 515917547, 5057660, 515919439, 5057639, 5057640, 5057641, 5057655, 7475914]), CARGO = new Set([515925728, 5057661, 5057683]);
const OFFICES = { 566149985: [11, 6], 971634466: [20, -1], 47937863: [9, -1], 566024758: [14, -1] }; // height in metres, sign. Heights are assumed: none is mapped

/** A polyline measured from its start: at(d) gives a point and the direction there. */
function track(p) {
  const d = [0]; for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  let i = 1; return { len: d.at(-1), at(s) { if (s < d[i - 1]) i = 1; while (i < p.length - 1 && d[i] < s) i++; const L = d[i] - d[i - 1] || 1, k = (s - d[i - 1]) / L, e = [(p[i][0] - p[i - 1][0]) / L, (p[i][1] - p[i - 1][1]) / L]; return { o: [p[i - 1][0] + e[0] * k * L, p[i - 1][1] + e[1] * k * L], d: e }; } };
}
// Painted digits from seven bars: top, upper right, lower right, bottom, lower left, upper left, middle.
const DIGIT = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgecd', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' }, BAR = { a: [0, 1, 0.88, 1], b: [0.78, 1, 0.5, 1], c: [0.78, 1, 0, 0.5], d: [0, 1, 0, 0.12], e: [0, 0.22, 0, 0.5], f: [0, 0.22, 0.5, 1], g: [0, 1, 0.44, 0.56] };

function runway(ctx, A, r, here) {
  const t = track(r.line), W = (r.width || 45) / 2, put = (s, u0, u1, v0, v1, c, flip) => { const q = t.at(s), d = flip ? [-q.d[0], -q.d[1]] : q.d, m = (v0 + v1) / 2; if (here(q.o[0] + d[0] * m, q.o[1] + d[1] * m)) paint(ctx, A, q.o, d, u0, u1, v0, v1, c); };
  const names = r.ref.split('/'), lamp = (x, z, c, h = 0.4) => { if (here(x, z)) A.at(x, ctx.wide.y(x, z), z, 0, () => A.box('apLight_', -0.18, 0.05, -0.18, 0.18, h, 0.18, c, false)); };
  for (let s = 90; s < t.len - 90; s += 50) put(s, -0.45, 0.45, 0, 30, WHITE);
  for (let s = 0; s < t.len; s += 10) { const n = Math.min(10, t.len - s); put(s, -W + 1, -W + 1.9, 0, n, WHITE); put(s, W - 1.9, W - 1, 0, n, WHITE); }
  for (const end of [0, 1]) {
    const s = end ? t.len : 0, q = t.at(s), d = end ? [-q.d[0], -q.d[1]] : q.d, bear = (Math.atan2(d[0], -d[1]) * 18 / Math.PI + 36) % 36, off = (n) => { const e = Math.abs(+n - bear) % 36; return Math.min(e, 36 - e); }, name = off(names[0]) < off(names[1]) ? names[0] : names[1], n = W > 25 ? 8 : 6;
    for (const k of [1, -1]) { for (let i = 0; i < n; i++) { const u = 2.2 + i * (W - 5) / n; put(s, ...[k * u, k * (u + 1.8)].sort((a, b) => a - b), 6, 36, WHITE, end); } for (const [a, b, u] of [[400, 445, 9], [300, 322, 9], [600, 622, 9]]) put(s, ...(a === 400 ? [k * u, k * (u + 6)] : [k * u, k * (u + 2)]).sort((x, y) => x - y), a, b, WHITE, end); }
    /* larger than life, to be read from a car */ [...name].forEach((c, i) => { for (const b of DIGIT[c]) { const [u0, u1, v0, v1] = BAR[b], x = i ? 2 : -10; put(s, x + u0 * 8, x + u1 * 8, 48 + v0 * 24, 48 + v1 * 24, WHITE, end); } });
    for (let u = -W; u <= W; u += 3) { const x = q.o[0] - d[1] * u, z = q.o[1] + d[0] * u; lamp(x - d[0], z - d[1], '#37ff7a'); lamp(x + d[0] * 0.2, z + d[1] * 0.2, '#ff3b30'); }
    for (let i = 0; i < 4; i++) { const a = t.at(end ? t.len - 400 : 400), u = -W - 14 - i * 6; lamp(a.o[0] - d[1] * u, a.o[1] + d[0] * u, i < 2 ? '#ff4030' : '#ffffff', 1); } // the four lamps that show a pilot the right slope
  }
  for (let s = 30; s < t.len; s += 60) { const q = t.at(s); for (const u of [-W - 1.5, W + 1.5]) lamp(q.o[0] - q.d[1] * u, q.o[1] + q.d[0] * u, s < 600 || s > t.len - 600 ? '#ffd27a' : '#fffbe8'); }
}
function* taxiways(ctx, A, lines, runs, here, apron) {
  const far = (x, z) => { let m = 1e9; for (const r of runs) for (let i = 1; i < r.line.length; i++) m = Math.min(m, away(x, z, r.line[i - 1], r.line[i])); return m; };
  for (const l of lines) {
    const t = track(l.line); let was = null;
    for (let i = 1; i < l.line.length; i++) { // the line itself, in pieces short enough to follow the ground
      const [a, b] = [l.line[i - 1], l.line[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 10), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; for (let k = 0; k < n; k++) { const o = [a[0] + d[0] * L * k / n, a[1] + d[1] * L * k / n]; if (here(...o)) paint(ctx, A, o, d, -0.16, 0.16, 0, L / n + 0.08, YELLOW); }
    }
    yield;
    for (let s = 0; s < t.len; s += 10) {
      const q = t.at(s), x = q.o[0], z = q.o[1]; if (!here(x, z)) { was = null; continue; }
      const f = far(x, z), hold = 80; if (was !== null && (f - hold) * (was - hold) < 0) { for (const k of [0, 0.7]) paint(ctx, A, q.o, q.d, -9, 9, k, k + 0.3, YELLOW); for (let u = -9; u < 9; u += 1.8) for (const k of [1.4, 2.1]) paint(ctx, A, q.o, q.d, u, u + 0.9, k, k + 0.3, YELLOW); }
      was = f; if (!LITE && s % 60 === 0 && f > 30 && !apron(x, z)) for (const u of [-11.5, 11.5]) { const a = x - q.d[1] * u, b = z + q.d[0] * u; A.at(a, ctx.wide.y(a, b), b, 0, () => A.box('apLight_', -0.13, 0.05, -0.13, 0.13, 0.35, 0.13, '#3a6bff', false)); }
    }
  }
}
/** Airliners stand where a taxiway line ends on the apron. */
function stands(ctx, A, lines, here, apron, blocked) {
  const ends = [], list = []; for (const l of lines) for (const [p, q] of [[l.line[0], l.line[1]], [l.line.at(-1), l.line.at(-2)]]) if (!lines.some((o) => o !== l && o.line.some((v, i) => (i && away(p[0], p[1], o.line[i - 1], v) < 1.5)))) ends.push({ p, a: Math.atan2(p[0] - q[0], p[1] - q[1]) });
  for (const e of ends) {
    const [x, z] = e.p, n = Math.round(Math.abs(x * 7 + z * 3)), small = z < 6720, gap = small ? 30 : 37; if (!here(x, z) || !apron(x - Math.sin(e.a) * 5, z - Math.cos(e.a) * 5)) continue; if (hash(n) > 0.82 || ends.some((o) => o !== e && Math.hypot(o.p[0] - x, o.p[1] - z) < gap && o.p[0] + o.p[1] * 1e-3 < x + z * 1e-3)) continue;
    const size = small ? 0.45 : hash(n + 5) > 0.85 ? 1.25 : 1, B = (u, v) => [x + (Math.cos(e.a) * u + Math.sin(e.a) * v) * size, z + (-Math.sin(e.a) * u + Math.cos(e.a) * v) * size]; if ([[0, 0], [17, -21], [-17, -21], [9, -14], [-9, -14], [0, -36]].some((c) => blocked(...B(...c)))) continue;
    const y = Math.max(ctx.wide.y(...B(0, -4.6)), ctx.wide.y(...B(0, -18))); list.push({ x, y, z, a: e.a, size, n, flag: !small && hash(n + 2) < 0.4 }); if (small) continue;
    A.at(x, y, z, e.a, () => { A.cbox('plain', 6, 0.35, -8, 1.6, 0.9, 3.2, '#d8b23a'); A.cbox('plain', 6, 0, -8, 1.3, 0.35, 2.6, '#222'); for (let k = 0; k < 3; k++) { A.cbox('plain', 7 + k * 0.1, 0.5, -24 - k * 2.6, 1.6, 1.5, 2, ['#cfd4d6', '#b9c4cc', '#d9d3c4'][k]); A.cbox('plain', 7 + k * 0.1, 0.1, -24 - k * 2.6, 1.4, 0.4, 1.8, '#333'); } for (const s of [1, -1]) A.lathe('plain_', [[0.32, 0], [0.05, 0.7]], 6, '#ff7a1a'); });
  }
  park(ctx, list);
}
/** Outward normals of the boundary: one per corner, one per side. */
const OUT = (() => { const s = area(RING) > 0 ? 1 : -1, n = RING.map((a, i) => { const b = RING[(i + 1) % RING.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [s * (b[1] - a[1]) / L, -s * (b[0] - a[0]) / L]; }); return { side: n, corner: n.map((v, i) => { const u = n[(i + n.length - 1) % n.length], x = u[0] + v[0], z = u[1] + v[1], L = Math.hypot(x, z) || 1; return [x / L, z / L]; }) }; })();
/** Roads that cross the line get a gap with gate posts. Where a road only runs along it, the fence steps outwards to the far kerb and stays closed. */
function* fence(ctx, A, here, roads) {
  const N = RING.length, side = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), front = (x, z) => z > 7680 && z < 7790 && x > -1345 && x < -925; // the terminal itself closes the line there
  for (let i = 0; i < N; i++) {
    const a = RING[i], b = RING[(i + 1) % N], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 4), x0 = Math.min(a[0], b[0]) - 24, x1 = Math.max(a[0], b[0]) + 24, z0 = Math.min(a[1], b[1]) - 24, z1 = Math.max(a[1], b[1]) + 24; if (x1 < ctx.tile.x || x0 > ctx.tile.x + T || z1 < ctx.tile.z || z0 > ctx.tile.z + T) continue; yield;
    const over = [], along = []; for (const r of roads) for (let k = 1; k < r.pts.length; k++) { const p = r.pts[k - 1], q = r.pts[k]; if (Math.max(p[0], q[0]) < x0 || Math.min(p[0], q[0]) > x1 || Math.max(p[1], q[1]) < z0 || Math.min(p[1], q[1]) > z1) continue; (side(a, b, p) * side(a, b, q) < 0 && side(p, q, a) * side(p, q, b) < 0 && Math.abs((q[0] - p[0]) * (b[1] - a[1]) - (q[1] - p[1]) * (b[0] - a[0])) > 0.3 * L * Math.hypot(q[0] - p[0], q[1] - p[1]) ? over : along).push({ a: p, b: q, r: r.width / 2 }); }
    const hit = (l, x, z, pad) => l.some((q) => away(x, z, q.a, q.b) < q.r + pad), at = Array.from({ length: n + 1 }, (_, k) => { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n, o = k === 0 ? OUT.corner[i] : k === n ? OUT.corner[(i + 1) % N] : OUT.side[i]; for (let d = 0; d < 16; d += 0.5) if (!hit(along, x + o[0] * d, z + o[1] * d, 0.4)) return [x + o[0] * d, z + o[1] * d]; return [x, z]; });
    const open = (k) => { if (k < 0 || k >= n) return false; const x = (at[k][0] + at[k + 1][0]) / 2, z = (at[k][1] + at[k + 1][1]) / 2; return front(x, z) || hit(over, x, z, 2.2) || hit(along, x, z, 0); };
    let from = null; const stop = (k) => { for (let m = from; from !== null && m < k; m++) ctx.wall(at[m], at[m + 1], 2.7); from = null; };
    for (let k = 0; k < n; k++) {
      const p = at[k], q = at[k + 1], x = a[0] + (b[0] - a[0]) * (k + 0.5) / n, z = a[1] + (b[1] - a[1]) * (k + 0.5) / n; if (!here(x, z) || open(k)) { stop(k); continue; } if (from === null) from = k;
      const y = ctx.wide.y(...p), Y = ctx.wide.y(...q), w = Math.hypot(q[0] - p[0], q[1] - p[1]); if (w < 0.05) continue;
      A.quad('apFence_', [p[0], y + 0.3, p[1]], [q[0], Y + 0.3, q[1]], [q[0], Y + 2.5, q[1]], [p[0], y + 2.5, p[1]], '#fff', null, [[0, 0], [w * 3, 0], [w * 3, 7], [0, 7]]);
      A.at(p[0], y, p[1], Math.atan2(p[1] - q[1], q[0] - p[0]), () => { A.box('plain_', 0, -0.4, -0.1, w, 0.32 + Math.min(0, Y - y), 0.1, '#b3aea3', false); A.box('plain_', -0.04, 0, -0.04, 0.04, 2.95, 0.04, '#8b9396', false); });
      const gate = open(k + 1) ? q : open(k - 1) ? p : null; if (gate && !front(...gate)) A.at(gate[0], ctx.wide.y(...gate), gate[1], 0, () => { A.box('plain', -0.3, -0.3, -0.3, 0.3, 2.9, 0.3, '#d9d4c8'); A.box('plain_', -0.32, 1.9, -0.32, 0.32, 2.2, 0.32, '#c8202f'); }); // the gate itself stands open
    }
    stop(n);
  }
}
function hangar(ctx, A, b, apron) {
  const y = foot(ctx, b.pts), R = turn(b.pts), H = 13, big = Math.max(...R.map((p, i) => Math.hypot(p[0] - R[(i + 1) % R.length][0], p[1] - R[(i + 1) % R.length][1]))), [c0, c1, c2, c3] = R; let doors = -1, best = -1;
  R.forEach((p, i) => { const q = R[(i + 1) % R.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 20) return; for (const e of [6, 14, 24]) { const x = (p[0] + q[0]) / 2 - (q[1] - p[1]) / L * e, z = (p[1] + q[1]) / 2 + (q[0] - p[0]) / L * e; if (apron(x, z) && L - e > best) { best = L - e; doors = i; } } }); if (doors < 0) doors = 0;
  round(A, R, y, (_, L, i) => {
    strip(A, 'plain', 0, L, -2, 1.2, 0, '#9c9c97'); strip(A, 'plain', 0, L, 1.2, H, 0, '#d5d9d8'); strip(A, 'plain_', 0, L, H - 1.2, H - 0.2, 0.05, '#3f6f8a'); for (let x = 6; x < L; x += 6) A.box('plain_', x - 0.12, 1.2, 0, x + 0.12, H - 1.2, 0.14, '#c2c7c6', false);
    if (i === doors) { const w = L - 6, n = Math.round(w / 7); strip(A, 'plain', 3, L - 3, 0, H - 2, 0.16, '#5d6a72'); for (let k = 0; k < n; k++) { const x = 3 + k * w / n; A.box('plain_', x, 0, 0.16, x + 0.25, H - 2, 0.34, '#828d93', false); strip(A, 'glass', x + 0.9, x + w / n - 0.7, H - 5, H - 3.4, 0.2); } A.box('plain', 2, H - 2, 0, L - 2, H - 1.4, 0.8, '#8a9499'); }
    else for (let x = 9; x < L - 5; x += 12) strip(A, 'glass', x - 2.5, x + 2.5, H - 4, H - 2.6, 0.06);
  });
  if (R.length === 4) { const m = (a, c) => [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], along = doors % 2 ? [m(c1, c2), m(c3, c0)] : [m(c0, c1), m(c2, c3)], half = Math.min(big, Math.hypot(...(doors % 2 ? [c1[0] - c2[0], c1[1] - c2[1]] : [c0[0] - c1[0], c0[1] - c1[1]]))) / 2; vault(A, along[0], along[1], half, y + H, Math.min(7, half * 0.24), '#c9d0d2', { clear: 0.1, over: 0.6, ribs: 14, end: 'plain', endTint: '#d5d9d8' }); } else roof(A, 'plain', R, y + H, '#c4cacb');
}
function* shed(ctx, A, b, apron) {
  const y = foot(ctx, b.pts), R = turn(b.pts), H = Math.max(9, Math.min(12, b.h)), tint = ['#d8d3c6', '#cdd3d4', '#d6d6cf'][b.id % 3], c = mid(R); let signed = false;
  round(A, R, y, (_, L) => {
    strip(A, 'plain', 0, L, -2, 1, 0, '#99968f'); strip(A, 'plain', 0, L, 1, H + 0.8, 0, tint); strip(A, 'plain_', 0, L, H - 0.3, H + 0.8, 0.05, CARGO.has(b.id) ? '#2f6c4c' : '#54707f'); if (L < 16) return;
    const n = Math.floor((L - 4) / 8); for (let k = 0; k < n; k++) { const x = L / 2 + (k - (n - 1) / 2) * 8; strip(A, 'plain_', x - 2.4, x + 2.4, 0, 4.6, 0.05, '#7e8a90'); for (const h of [1.1, 2.2, 3.3]) strip(A, 'plain_', x - 2.4, x + 2.4, h, h + 0.12, 0.08, '#5f6a70'); A.box('plain_', x - 2.7, 4.6, 0, x + 2.7, 4.85, 1.6, '#e6e3da'); strip(A, 'glass', x - 1.8, x + 1.8, H - 2.6, H - 1.4, 0.06); }
    if (!signed && CARGO.has(b.id) && L > 40) { signed = true; sign(A, 5, L / 2, H - 0.9, 0.2, 16); }
  });
  yield; roof(A, 'plain', R, y + H, '#bcc1c0'); yield; const L = Math.hypot(R[1][0] - R[0][0], R[1][1] - R[0][1]) || 1; A.at(c[0], y + H, c[1], Math.atan2(R[0][1] - R[1][1], R[1][0] - R[0][0]), () => { for (let k = -2; k < 3; k++) if (inside(c[0] + (R[1][0] - R[0][0]) / L * k * 11, c[1] + (R[1][1] - R[0][1]) / L * k * 11, R)) { A.cbox('plain_', k * 11, 0, 0, 5, 0.9, 1.6, '#dfe5e6'); A.lathe('plain_', [[0.7, 0], [0.7, 0.8], [0.2, 1.1]], 8, '#cfd4d5'); } });
}
/** A plain modern office block: pale bands and long windows. */
export function* office(ctx, A, b, H, board = -1, { floor = 3.6, band = '#ebe8df', deep = '#cfc9bb' } = {}) {
  const y = foot(ctx, b.pts), R = turn(b.pts), n = Math.max(1, Math.round((H - 1) / floor)), f = (H - 1) / n, longest = R.reduce((m, p, i) => { const q = R[(i + 1) % R.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); return L > m[0] ? [L, i] : m; }, [0, 0])[1];
  round(A, R, y, (_, L, i) => { strip(A, 'plain', 0, L, -3, 0.9, 0, deep); for (let k = 0; k < n; k++) { const h = k * f; strip(A, 'glass', 0, L, h + 0.9, h + f - 0.7, -0.02); A.box('plain', 0, h + f - 0.7, -0.2, L, h + f + (k === n - 1 ? 1 : 0.9), 0.18, band); if (L > 3) for (let m = 1, c = Math.round(L / (LITE ? 7 : 3.5)); m < c; m++) A.box('plain_', m * L / c - 0.14, h + 0.9, -0.02, m * L / c + 0.14, h + f - 0.7, 0.14, band, false); } if (i === longest && board >= 0) sign(A, board, L / 2, H - 2.2, 0.3, Math.min(L * 0.7, 18)); }); yield;
  roof(A, 'plain', R, y + H, '#c9c5ba'); for (const h of b.holes || []) round(A, h.slice().reverse(), y, (_, L) => strip(A, 'plain', 0, L, 0, H, 0, band)); const c = mid(R); if (inside(...c, R)) A.at(c[0], y + H, c[1], 0, () => { A.cbox('plain', 0, 0, 0, 7, 2.6, 5, '#d8d3c6'); A.cbox('plain', 6, 0, 3, 3, 1.4, 2, '#aab0b1'); });
}
function bridges(ctx, A, here) {
  for (const r of ctx.tile.roads) if (JET.has(r.id)) for (let i = 1; i < r.pts.length; i++) {
    const a = r.pts[i - 1], b = r.pts[i], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!here(...m) || L < 0.5) continue; const last = i === r.pts.length - 1, y = Math.max(ctx.wide.y(...a), ctx.wide.y(...b));
    A.at(a[0], y, a[1], Math.atan2(a[1] - b[1], b[0] - a[0]), () => { A.box('plain', 0, 3.7, -1.6, L, 6.7, 1.6, '#dfe2e1'); for (const s of [1, -1]) A.at(0, 0, 0, s > 0 ? 0 : Math.PI, () => strip(A, 'glass', s > 0 ? 0.5 : -L + 0.5, s > 0 ? L - 0.5 : -0.5, 4.9, 6, 1.63)); if (last) { A.box('plain', L - 2, 3.5, -2.1, L + 1.4, 6.9, 2.1, '#6b7a82'); A.box('plain', L - 5, 0.9, -0.35, L - 4.3, 3.7, 0.35, '#8e979a'); A.box('plain', L - 6, 0, -1.6, L - 3.4, 1, 1.6, '#3a3d40'); } });
  }
}
const JET = new Set([1336675339, ...Array.from({ length: 22 }, (_, i) => 1207030065 + i)]);

export function* buildField(A, ctx) {
  yield* own(ctx.mats); const t = ctx.tile, here = (x, z) => x >= t.x && x < t.x + T && z >= t.z && z < t.z + T, lines = (k) => t.things.filter((s) => s.kind === 'aeroway:' + k && s.line), runs = lines('runway').filter((r) => r.ref), taxi = lines('taxiway'), aprons = t.areas.filter((a) => a.kind === 'apron' && Math.abs(a.pts.length) && a.pts.length > 5 && inside(-1300, 8150, a.pts) || (a.kind === 'apron' && inside(-1400, 6600, a.pts))), apron = (x, z) => aprons.some((a) => inside(x, z, a.pts));
  const near = [...ctx.buildings.values()], blocked = (x, z) => near.some((b) => Math.abs(b.pts[0][0] - x) < 320 && inside(x, z, b.pts));
  for (const r of runs) { runway(ctx, A, r, here); yield; } for (const l of taxi) { yield* taxiways(ctx, A, [l], runs, here, apron); } stands(ctx, A, taxi, here, apron, blocked); yield; yield* fence(ctx, A, here, t.roads.filter((r) => r.drivable && !r.tunnel)); bridges(ctx, A, here); yield;
  for (const b of t.buildings) if (HANGARS.has(b.id)) { b.custom = true; hangar(ctx, A, b, apron); yield; } else if (SHEDS.has(b.id)) { b.custom = true; yield* shed(ctx, A, b, apron); } else if (OFFICES[b.id]) { b.custom = true; yield* office(ctx, A, b, ...OFFICES[b.id]); }
}
/** One site for every square that the airport touches. They share the terminal's name, so the list of sights keeps only the first; r is small, so that trees may grow. */
export const field = () => {
  const out = []; for (let i = -12; i < 1; i++) for (let j = 24; j < 43; j++) { const x = i * T, z = j * T, hit = RING.some((p, k) => { const q = RING[(k + 1) % RING.length], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 20) || 1; for (let m = 0; m <= n; m++) { const a = p[0] + (q[0] - p[0]) * m / n, b = p[1] + (q[1] - p[1]) * m / n; if (a >= x && a < x + T && b >= z && b < z + T) return true; } return false; }) || inside(x + T / 2, z + T / 2, RING); if (hit) out.push({ id: `airfield ${i}_${j}`, name: NAME, at: place(x + T / 2, z + T / 2), r: 1, build: buildField }); }
  return out;
};
