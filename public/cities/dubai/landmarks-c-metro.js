// The red line of the metro: its viaduct along Sheikh Zayed Road and the golden shells of three stations. The roads layer knows nothing of railways.
// The viaduct is cut into pieces of about 480 m that come and go with their squares. All pieces have the same name, so the map shows it once.
import * as THREE from 'three';
import { skins, thrifty, geo, net, board, beam, toLine, pane, LITE } from './landmarks-c-kit.js';
// Middle between the two tracks, as mapped, from the northern edge of the map to the southern one.
const LINE = [[720, -1914], [668, -1829], [371, -1348], [-49, -679], [-161, -497.5], [-295.4, -272.3], [-351.3, -155.6], [-371.7, -96], [-395.6, -3.2], [-413.4, 54.2], [-433.4, 98.5], [-457, 137], [-610.3, 332.2], [-645.2, 375.3], [-684.3, 422.3], [-723, 466.5], [-754, 501.8], [-780.2, 539.3], [-841, 632.3], [-885, 704.4], [-903, 734.2], [-936.5, 786.4], [-959.7, 816.8], [-1004.9, 862.2], [-1069, 918.3], [-1123.4, 973.5], [-1177.6, 1037.3], [-1398, 1297]];
const STEP = 8, SPOTS = [], C = '#cdc6b6', KEEP = 60; { let rest = 0; for (let i = 1; i < LINE.length; i++) { const [a, b] = [LINE[i - 1], LINE[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let t = rest; for (; t < L; t += STEP) SPOTS.push([a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L]); rest = t - L; } }
const smooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
/** Height of the track above the ground: higher where it crosses the flyovers of the interchange at Burj Khalifa (their decks lie up to 5.8 m up). */
const lift = (s) => 10.6 + 3.2 * smooth((s - 1980) / 160) * smooth((2720 - s) / 160);
const GROUND = new WeakMap();
/** Points of the track with their direction. The ground is averaged over 200 m, a railway does not follow every bump. */
function track(wide) {
  let l = GROUND.get(wide); if (l) return l; const g = SPOTS.map(([x, z]) => wide.terrain.at(x, z)), n = SPOTS.length; l = SPOTS.map(([x, z], i) => { let a = 0, m = 0; for (let k = Math.max(0, i - 12); k <= Math.min(n - 1, i + 12); k++) { a += g[k]; m++; } const p = SPOTS[Math.max(0, i - 1)], q = SPOTS[Math.min(n - 1, i + 1)], d = Math.hypot(q[0] - p[0], q[1] - p[1]); return { x, z, y: Math.max(a / m, g[i] - 0.5) + lift(i * STEP), nx: -(q[1] - p[1]) / d, nz: (q[0] - p[0]) / d }; }); GROUND.set(wide, l); return l;
}
// Cross-section of the trough, clockwise seen along the line: a deep belly between two thin parapets.
const TROUGH = [[-5, 1], [-5, -0.5], [-2.7, -2.3], [2.7, -2.3], [5, -0.5], [5, 1], [4.7, 1], [4.7, 0], [-4.7, 0], [-4.7, 1]], PLAIN = [[-4.9, 0.9], [-4.9, -0.5], [-2.6, -2.2], [2.6, -2.2], [4.9, -0.5], [4.9, 0.9]];
function sweep(A, l, from, to, step, shape) { for (let i = from; i < to; i += step) { const a = l[i], b = l[Math.min(to, i + step)], P = (q, [o, h]) => [q.x + q.nx * o, q.y + h, q.z + q.nz * o]; shape.forEach((s, k) => { const e = shape[(k + 1) % shape.length]; A.quad('plain', P(a, s), P(b, s), P(b, e), P(a, e), k === 7 ? '#8d8a83' : C); }); } }
// ---------- trains ----------
// Two of them, one on each track, five cars each. Where they are follows from the clock alone, so every piece of the line can show the one that is passing.
const STOPS = [...[[386, -1378], [-45, -693], [-646, 375]].map(([x, z]) => { let b = 0, d = 1e9; SPOTS.forEach((p, i) => { const q = Math.hypot(p[0] - x, p[1] - z); if (q < d) { d = q; b = i; } }); return b * STEP; })], END = (SPOTS.length - 1) * STEP, LEGS = [], REST = 14, CAR = 15.6; let ROUND = 0;
{ const m = [40, ...STOPS, END - 40]; for (let i = 1; i < m.length; i++) { const t = (m[i] - m[i - 1]) / 15 + 6; LEGS.push([ROUND, t, m[i - 1], m[i]]); ROUND += t + REST; } }
const place = (t) => { t = ((t % ROUND) + ROUND) % ROUND; for (const [a, d, p, q] of LEGS) if (t < a + d + REST) return p + (q - p) * smooth((t - a) / d); return END - 40; };
let car = null; const M4 = new THREE.Matrix4();
function carShape() {
  if (car) return car; const p = [], c = [], n = [], box = (x0, y0, z0, x1, y1, z1, h) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).toNonIndexed(), k = new THREE.Color(h); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); for (let i = 0; i < 36; i++) c.push(k.r, k.g, k.b); };
  box(-7.6, 0.25, -1.35, 7.6, 3.6, 1.35, '#e4e8ea'); box(-7.2, 1.5, -1.38, 7.2, 2.7, 1.38, '#1f2b36'); box(-7.62, 0.7, -1.39, 7.62, 1.05, 1.39, '#2f7fb8'); box(-6.6, 3.6, -1, 6.6, 3.85, 1, '#aeb4b8');
  car = new THREE.BufferGeometry(); car.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); car.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); car.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); car.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); return car;
}
/** Shows the trains whose middle is on this piece, and moves them. */
function trains({ scene, step, mats }, l, from, to) {
  const T = [1, -1].map((way) => { const o = new THREE.InstancedMesh(carShape(), mats.metal, 5); o.visible = false; o.frustumCulled = false; o.userData.shared = true; o.matrixAutoUpdate = false; scene.add(o); return { o, way }; });
  const move = () => { const now = performance.now() / 1000; for (const { o, way } of T) { const s = way > 0 ? place(now) : END - place(now + ROUND * 0.37), on = s >= from * STEP && s < to * STEP; o.visible = on; if (!on) continue;
    for (let k = 0; k < 5; k++) { const u = Math.max(0.01, Math.min(l.length - 1.01, (s + (k - 2) * CAR) / STEP)), i = Math.floor(u), f = u - i, a = l[i], b = l[i + 1], nx = a.nx + (b.nx - a.nx) * f, nz = a.nz + (b.nz - a.nz) * f; M4.makeRotationY(Math.atan2(nx, nz)); M4.setPosition(a.x + (b.x - a.x) * f + nx * way * 2.6, a.y + (b.y - a.y) * f, a.z + (b.z - a.z) * f + nz * way * 2.6); o.setMatrixAt(k, M4); } o.instanceMatrix.needsUpdate = true; } };
  move(); step(move);
}
/** Where a road runs right below the track: one column on each side of it, as near as there is room, and a beam across. */
function portal(A, { wide, wall, buildings }, l, i, roads) {
  const o = l[i], near = [...roads].filter((w) => !w.tunnel && w.drivable && toLine(o.x, o.z, w.pts) < 50), walls = [...buildings.values()].map((b) => [...b.pts, b.pts[0]]).filter((p) => toLine(o.x, o.z, p) < 40);
  const free = (x, z) => near.every((w) => toLine(x, z, w.pts) >= w.width / 2 + 1.5) && walls.every((p) => toLine(x, z, p) >= 1.6);
  let best = null; for (const d of [0, 1, -1, 2, -2]) { const q = l[i + d]; if (!q) continue; const side = (s) => { for (let o = 1.5; o <= 17; o += 0.5) if (free(q.x + q.nx * o * s, q.z + q.nz * o * s)) return o * s; return null; }, a = side(-1), b = side(1); if (a !== null && b !== null && (!best || b - a < best.b - best.a)) best = { q, a, b }; }
  if (!best) return; const { q, a, b } = best, top = q.y - 2.2, at = (o) => [q.x + q.nx * o, q.z + q.nz * o];
  A.at(q.x, 0, q.z, Math.atan2(q.nx, q.nz) - Math.PI / 2, () => A.box('plain', Math.min(a, -3) - 1.2, top - 1.5, -1.1, Math.max(b, 3) + 1.2, top + 0.1, 1.1, C));
  for (const o of [a, b]) { const [x, z] = at(o); A.at(x, 0, z, 0, () => A.lathe('plain', [[0.95, wide.terrain.at(x, z) - 0.6], [0.95, top - 1.4]], LITE ? 8 : 14, C)); for (let e = 0; e < 4; e++) { const c = (v) => [x + Math.cos((e + v) * Math.PI / 2 + 0.78) * 1.4, z + Math.sin((e + v) * Math.PI / 2 + 0.78) * 1.4]; wall(c(0), c(1), 6); } }
}
function piece(n, from, to) {
  const m = SPOTS[(from + to) >> 1];
  return { id: 'metro-' + n, name: 'Dubai Metro', at: geo(...m), r: 1, replaces: [],
    *build(A, ctx) {
      const { wide, tile, wall } = ctx, l = track(wide); if (LITE) thrifty(A); trains(ctx, l, from, to); if (!LITE) for (const s of [-3.35, -1.85, 1.85, 3.35]) for (let i = from; i < to; i += 2) { const a = l[i], b = l[Math.min(to, i + 2)], P = (q, o) => [q.x + q.nx * o, q.y + 0.16, q.z + q.nz * o]; A.quad('iron_', P(a, s + 0.09), P(a, s - 0.09), P(b, s - 0.09), P(b, s + 0.09), '#7d7a76'); A.quad('iron_', P(a, s - 0.09), P(a, s + 0.09), P(b, s + 0.09), P(b, s - 0.09), '#7d7a76'); } const roads = new Set([...tile.roads, ...(wide.near || [])]); sweep(A, l, from, to, LITE ? 2 : 1, TROUGH); yield;
      for (const s of [-4.85, 4.85]) for (let i = from; i < to; i += 2) { const a = l[i], b = l[Math.min(to, i + 2)]; beam(A, 'iron_', [a.x + a.nx * s, a.y + 1.45, a.z + a.nz * s], [b.x + b.nx * s, b.y + 1.45, b.z + b.nz * s], 0.07, '#b9bdc0'); if (!LITE) A.box('iron_', a.x + a.nx * s - 0.04, a.y + 1, a.z + a.nz * s - 0.04, a.x + a.nx * s + 0.04, a.y + 1.45, a.z + a.nz * s + 0.04, '#b9bdc0', false); } yield;
      for (let i = Math.ceil(from / 4) * 4; i < to; i += 4) { // a pier every 32 m, moved a little where it would stand on a road
        let k = null; for (const d of [0, 1, -1, 2, -2]) { const q = l[i + d]; if (!q) continue; let ok = true; for (const w of roads) if (!w.tunnel && w.drivable && toLine(q.x, q.z, w.pts) < w.width / 2 + 1.6) { ok = false; break; } if (ok) { k = q; break; } } if (!k) { portal(A, ctx, l, i, roads); continue; }
        const g = wide.terrain.at(k.x, k.z) - 0.6, top = k.y - 2.3, a = Math.atan2(k.nx, k.nz); A.at(k.x, 0, k.z, a, () => { A.lathe('plain', [[1.05, g], [1.05, top - 1.7], [1.35, top - 1.1]], LITE ? 8 : 14, C); const H = [[-1.3, top - 1.5], [1.3, top - 1.5], [3.9, top - 0.45], [3.9, top + 0.25], [-3.9, top + 0.25], [-3.9, top - 0.45]]; A.at(0, 0, 0, Math.PI / 2, () => { A.face('plain', H, [], 1.35, C); A.at(0, 0, 0, Math.PI, () => A.face('plain', H, [], 1.35, C)); for (const [p, q] of [[H[1], H[2]], [H[2], H[3]], [H[4], H[5]], [H[5], H[0]]]) A.quad('plain', [p[0], p[1], 1.35], [p[0], p[1], -1.35], [q[0], q[1], -1.35], [q[0], q[1], 1.35], C); for (const f of [0, 1]) A.at(0, 0, 0, f * Math.PI, () => A.face('plain', [[-3.6, top - 0.1], [-2.7, top - 0.42], [2.7, top - 0.42], [3.6, top - 0.1], [2.9, top + 0.12], [-2.9, top + 0.12]], [], 1.4, '#a8433a')); }); });
        const r = 1.1; for (let e = 0; e < 4; e++) { const c = (v) => [k.x + Math.cos((e + v) * Math.PI / 2 + 0.78) * r * 1.4, k.z + Math.sin((e + v) * Math.PI / 2 + 0.78) * r * 1.4]; wall(c(0), c(1), 6); }
      }
    },
    far(A, { wide }) { sweep(A, track(wide), from, to, 6, PLAIN); } };
}
const pieces = []; for (let i = 0, n = 0; i < SPOTS.length - 1; n++) { const e = SPOTS.length - 1 - i < KEEP * 1.5 ? SPOTS.length - 1 : i + KEEP; pieces.push(piece(n, i, e)); i = e; }

// ---------- stations ----------
/** A long shell on columns: louvres that lean outwards below, glass, and a golden roof whose edge rises to a prow at both ends. `at` its middle, `len` and `wide` in metres; `foot`: the footbridge to the other side of the road. */
function shell(A, ctx, len, broad, lean, name) {
  if (lean) { const buf = A.buf; A.buf = function (m) { return buf.call(this, m === 'cGold' ? m : 'cLouvreIn'); }; } // two draw calls from far away
  const { wide } = ctx, l = track(wide); let i0 = 0, bd = 1e9; l.forEach((q, i) => { const d = Math.hypot(q.x - ctx.x, q.z - ctx.z); if (d < bd) { bd = d; i0 = i; } }); const o = l[i0], N = lean ? 10 : LITE ? 20 : 36, M = lean ? 8 : LITE ? 12 : 18, R = 14.5, base = o.y + 0.6, fl = o.y - 4.2, dx = o.nz, dz = -o.nx; // along the track
  const W = (t) => Math.max(5.6, broad / 2 * Math.sqrt(Math.max(0, 1 - Math.abs(t) ** 2.4))), at = (t, u, y) => [o.x + dx * t * len / 2 + o.nx * u, y, o.z + dz * t * len / 2 + o.nz * u], arc = (t, a) => { const h = R * (1 - 0.42 * t * t); return at(t, Math.cos(a) * W(t) * 1.02, base + Math.sin(a) * h); }, edge = (t) => 0.16 + 0.62 * Math.abs(t) ** 1.7;
  const rows = (a0, a1, m) => { const g = []; for (let i = 0; i <= N; i++) { const t = -1 + 2 * i / N, row = []; for (let j = 0; j <= m; j++) row.push(arc(t, a0(t) + (a1(t) - a0(t)) * j / m)); g.push(row); } return g; }, uv = (m, len2) => (i, j) => [i / N * len, j / m * len2];
  net(A, 'cGold', rows(edge, (t) => Math.PI - edge(t), M), uv(M, 40));
  for (const s of [0, 1]) { const f = s ? (a) => Math.PI - a : (a) => a, g = rows(() => f(0), (t) => f(edge(t)), 3); net(A, 'cPaneIn', g, uv(3, 8)); // glass below the edge of the shell
    const low2 = []; for (let i = 0; i <= N; i++) { const t = -1 + 2 * i / N, w = W(t) * 1.02, k = s ? -1 : 1; low2.push([at(t, k * w, base), at(t, k * w * 0.9, (base + fl) / 2 + 0.8), at(t, k * w * 0.74, fl)]); } net(A, 'cLouvreIn', low2, (i, j) => [i / N * len, j * 2.6]); }
  const soffit = []; for (let i = 0; i <= N; i++) { const t = -1 + 2 * i / N, w = W(t) * 0.76; soffit.push([at(t, -w, fl), at(t, w, fl)]); } net(A, 'cSoffit', soffit, (i, j) => [i, j]);
  for (const e of [-1, 1]) { const m = 8, t = e * 0.985, g = [[], []]; for (let j = 0; j <= m; j++) { const p = arc(t, Math.PI * j / m); g[0].push(p); g[1].push([p[0], fl, p[2]]); } net(A, 'cLouvreIn', g, (i, j) => [j * 1.5, g[i][j][1] * 0.6]); } // the ends, where the track goes in
  if (!lean) for (const e of [-1, 1]) { const n = 14, g = [[], []]; for (let j = 0; j <= n; j++) { const a = Math.PI * j / n; g[0].push(arc(e * 0.999, a)); g[1].push(at(e * 1.035, Math.cos(a) * W(e) * 1.12, base + Math.sin(a) * R * 0.63)); } net(A, 'cSoffit', g, (i, j) => [i, j]); } // the lip of the shell at both ends
  if (!lean) for (const e of [-1, 1]) for (const k of [-1, 1]) { const p = at(e * 0.42, k * (W(0.42) * 1.02 + 0.35), base - 1.1); board(A, name, ...p, k * o.nx, k * o.nz, 13); }
  return { o, at, W, fl, base, len };
}
const own = (ctx) => { const m = skins(ctx.mats); if (!m.cGold) { const two = (s, c) => { const n = s.clone(); n.side = 2; if (c) n.color.set(c); return n; }; extra ||= { cGold: two(m.cShell, '#c0aa88'), cPaneIn: two(m.cPane, '#5f7078'), cLouvreIn: two(m.cLouvre), cSoffit: two(m.plain, '#8d8a84') }; Object.assign(m, extra); } return m; }; let extra = null;
/** A closed glass bridge for people. */
function bridge(A, ctx, p, q, y) {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]), a = Math.atan2(p[1] - q[1], q[0] - p[0]), { wide, tile, wall } = ctx, roads = new Set([...tile.roads, ...(wide.near || [])]);
  A.at(p[0], y, p[1], a, () => { A.box('plain', 0, -0.9, -2.4, L, 0, 2.4, '#a9aaa6'); A.box('metal', 0, 3.3, -2.5, L, 3.6, 2.5, '#b9bdbf'); for (const f of [0, 1]) A.at(f ? L : 0, 0, 0, f * Math.PI, () => { pane(A, 'glass', 0, L, 0, 3.3, 2.3, '#c9d6da'); A.box('metal_', 0, 1.1, 2.3, L, 1.25, 2.42, '#c8ccce'); const n = Math.round(L / 3); for (let k = 0; k <= n; k++) A.box('metal_', L * k / n - 0.09, 0, 2.3, L * k / n + 0.09, 3.4, 2.5, '#c8ccce', false); }); });
  const n = Math.max(1, Math.round(L / 14)); for (let k = 1; k <= n; k++) { const x = p[0] + (q[0] - p[0]) * k / n, z = p[1] + (q[1] - p[1]) * k / n; let ok = true; for (const w of roads) if (w.drivable && !w.tunnel && toLine(x, z, w.pts) < w.width / 2 + 1.5) ok = false; if (!ok) continue; const g = wide.terrain.at(x, z) - 0.5; A.at(x, 0, z, a, () => { A.box('plain', -0.7, g, -0.7, 0.7, y - 0.9, 0.7, C, false); A.box('plain', -1, y - 1.7, -2.2, 1, y - 0.9, 2.2, C); }); wall([x - 0.8, z - 0.8], [x + 0.8, z + 0.8], 5); wall([x - 0.8, z + 0.8], [x + 0.8, z - 0.8], 5); }
}
const station = (id, sign, name, x, z, len, broad, replaces, foot) => ({ id, name, at: geo(x, z), r: 30, replaces,
  *build(A, ctx) {
    own(ctx); const { wide, tile, wall } = ctx, s = shell(A, ctx, len, broad, false, sign); yield; const roads = new Set([...tile.roads, ...(wide.near || [])]);
    for (let k = -3; k <= 3; k++) for (const e of [-1, 1]) { const t = k * 0.24, p = s.at(t, e * s.W(t) * 0.45, 0); let ok = true; for (const w of roads) if (w.drivable && !w.tunnel && toLine(p[0], p[2], w.pts) < w.width / 2 + 1.4) ok = false; if (!ok) continue; const g = wide.terrain.at(p[0], p[2]) - 0.6; A.at(p[0], 0, p[2], Math.atan2(s.o.nx, s.o.nz), () => A.box('plain', -1.1, g, -0.8, 1.1, s.fl + 0.1, 0.8, C, false)); wall([p[0] - 1, p[2] - 1], [p[0] + 1, p[2] + 1], 6); wall([p[0] - 1, p[2] + 1], [p[0] + 1, p[2] - 1], 6); }
    yield; for (const [p, q] of foot) bridge(A, ctx, p, q, s.fl + 0.9);
  },
  far(A, ctx) { own(ctx); shell(A, ctx, len, broad, true); } });
const stations = [
  station('emirates-towers-station', 'emirates', 'Emirates Towers Metro Station', 386, -1378, 122, 33, [242814798], [[[374, -1372], [279, -1430]]]),
  station('financial-centre-station', 'financial', 'Financial Centre Metro Station', -45, -693, 122, 33, [204269426], [[[-60, -686], [-147, -738]]]),
  station('burj-khalifa-dubai-mall-station', 'mall', 'Burj Khalifa / Dubai Mall Metro Station', -646, 375, 122, 34, [47517410], [[[-652, 347], [-772, 263]]]),
];
export const metro = [...stations, ...pieces];
