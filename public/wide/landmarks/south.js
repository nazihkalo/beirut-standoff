// Jnah, Horsh Beirut, Badaro, the Museum and Tayouneh. See index.js for what a site is.
// Outlines come from the map, heights from the terrain. The Mausoleum beside the stadium and the hospitals are left to the ordinary, plain buildings.
import { house, within, kerb, core, slim, fence, out, ll, flip, edges, box, lowest, lid, rand } from './achrafieh-kit.js';
import { LITE } from '../../device.js';

const site = (id, name, x, z, r, replaces, draw) => ({ id, name, at: ll(x, z), r, replaces, *build(A, ctx) { yield* draw(A, ctx, (n) => ctx.buildings.get(n)); yield; yield* slim(A); } });

/** National Museum: ochre stone, tall slit windows, a hollow Egyptian cornice, and four lotus columns in a deep porch over broad steps. The porch is on the projecting middle of the side towards the garden and the crossing. */
function* museum(A, ctx, b) {
  const pts = flip(b.pts), es = edges(pts), main = es.slice().sort((p, q) => Math.hypot(p.x - 840, p.z - 1884.6) - Math.hypot(q.x - 840, q.z - 1884.6))[0], T = ctx.wide.terrain, y0 = Math.max(T.at(main.x + main.nx * 4, main.z + main.nz * 4), T.at(main.x, main.z)) + 1.3, low = lowest(ctx, pts) - 0.6 - y0, H = 11, S = '#dfc79c', L2 = '#ead9b6', o = { tint: S, trim: L2, frameTint: '#4a4036' }, P = main.L / 2 - 2.25, D = 4.6;
  const slits = (a, c) => { const n = Math.max(1, Math.floor((c - a) / 3.1)); return c - a < 3 ? [] : Array.from({ length: n }, (_, i) => [{ kind: 'rect', x: a + (i + 0.5) * (c - a) / n, y: 1.4, w: 1.25, h: 3.4, trim: 0.16, bars: [1, 3], lite: true }, { kind: 'rect', x: a + (i + 0.5) * (c - a) / n, y: 6, w: 1.25, h: 3, trim: 0.16, bars: [1, 3], lite: true }]).flat(); };
  for (const e of es) yield* within(A, e.x, y0, e.z, e.a, function* () { yield;
    const h = e.L / 2, spans = e === main ? [[-h, -P], [P, h]] : [[-h, h]]; A.wall('stone', -h, h, low, 0, [], o); for (const [a, c] of spans) A.wall('stone', a, c, 0, H, slits(a + 1, c - 1), o);
    if (e !== main) return; // the porch: side piers, columns, a dark hall behind with three doors
    A.at(0, 0, -D, 0, () => A.wall('stone', -P, P, 0, H, [-4.6, 0, 4.6].map((x) => ({ kind: 'rect', x, y: 0.05, w: 2.3, h: 5.6, fill: 'dark', trim: 0.3, sill: false })), { ...o, tint: '#c2aa80' })); for (const s of [-1, 1]) A.at(s * P, 0, -D / 2, -s * Math.PI / 2, () => A.wall('stone', -D / 2, D / 2, 0, H, [], o));
    A.quad('trim', [-P, 0, 0], [P, 0, 0], [P, 0, -D], [-P, 0, -D], L2); A.box('stone', -P - 2.2, 0, 0, -P, H + 1.5, 1.2, S); A.box('stone', P, 0, 0, P + 2.2, H + 1.5, 1.2, S); A.box('stone', -P, H - 2, -1.4, P, H + 1.5, 1, S);
    for (let i = 0; i < 4; i++) A.at(-P + (i + 0.5) * P / 2, 0, -0.2, 0, () => { A.lathe('trim', [[0.95, 0], [0.95, 0.35], [0.7, 0.4], [0.62, 0.9], [0.66, 2], [0.56, H - 4.4], [0.62, H - 4.3], [0.62, H - 4], [0.56, H - 3.9], [0.7, H - 3.4], [0.98, H - 2.5], [0.86, H - 2.3]], 16, L2); A.cbox('trim', 0, H - 2.35, 0, 1.3, 0.36, 1.3, L2); });
    A.sweep('trim', [[-P - 2.2, 1.2], [P + 2.2, 1.2]], [[0, H + 0.4], [0.16, H + 0.45], [0.16, H + 0.7], [0.1, H + 0.75], [0.22, H + 1.3], [0.7, H + 1.8], [0.7, H + 2.1], [0, H + 2.1]], L2, false); A.box('trim', -P - 2.2, H + 1.5, -D, P + 2.2, H + 2.1, 1.2, L2);
    for (let i = 0; i < 8; i++) A.box('trim', -P - 1 - i * 0.12, low, 1.2, P + 1 + i * 0.12, -i * 0.165, 1.5 + i * 0.36, i % 2 ? L2 : '#ddcaa4', false);
    const c = [[-P - 2, 0], [-P - 2, 4.1], [P + 2, 4.1], [P + 2, 0]].map(([x, z]) => out(e, x, z)); for (let i = 0; i < 3; i++) ctx.wall(c[i], c[i + 1], 6);
  });
  A.at(0, y0, 0, 0, () => { A.sweep('trim', pts, [[0, 5.1], [0.14, 5.15], [0.14, 5.45], [0, 5.5]], L2); A.sweep('trim', pts, [[0, H - 0.6], [0.14, H - 0.55], [0.14, H - 0.3], [0.08, H - 0.25], [0.16, H + 0.2], [0.55, H + 0.65], [0.55, H + 0.9], [-0.3, H + 0.9]], L2); lid(A, 'trim', pts, H + 0.3, '#b7a88c'); core(A, pts, low, H + 0.1, (e) => (e === main ? D + 0.6 : 0.7)); });
}

/** The Barakat house: two yellow blocks held together at the corner by an open colonnade, with the marks of the war left in the stone. */
function* barakat(A, ctx, b) {
  const pts = flip(b.pts), es = edges(pts), S = '#dcc08a', T = '#e8d5ac', y0 = ctx.wide.terrain.at(215.4, 939.5) + 0.1, low = lowest(ctx, pts) - 0.6 - y0, F = 4.6, N = 4, top = F * N, o = { tint: S, trim: T, frameTint: '#5a5046' };
  const near = (p) => Math.hypot(p[0] - 215.4, p[1] - 938.6) < 3.5, corner = es.find((e) => near(e.p) && near(e.q)), V = 6.2, D = 4.2; let k = 0; // V: length of each arm of the colonnade
  const marks = (a, c, n, bays) => { const step = (c - a) / bays; for (let i = 0; i < n; i++) { const x = a + rand(++k) * (c - a), y = 0.6 + rand(k + 500) * (top - 1.4), r = 0.05 + rand(k + 900) ** 3 * 0.3, m = 6; if (Math.abs((x - a) % step - step / 2) < (y < F ? 1.2 : 0.8) + r) continue; A.face('plain_', Array.from({ length: m }, (_, j) => { const q = r * (0.65 + rand(k * 9 + j) * 0.6); return [x + Math.cos(j / m * 6.283) * q, y + Math.sin(j / m * 6.283) * q]; }), [], 0.012, ['#4a4030', '#5e5038', '#372f24'][k % 3]); } };
  const open = (a, c) => { // arm of the colonnade: slabs, columns, iron rails, a dark room behind
    const n = Math.max(1, Math.round((c - a) / 2.6)); for (let f = 0; f <= N; f++) A.box('trim', a, f * F - (f ? 0.45 : 0.1), -D, c, f * F + 0.05, 0.1, T); A.at(0, 0, -D, 0, () => A.wall('stone', a, c, 0, top, Array.from({ length: N }, (_, f) => ({ kind: 'rect', x: (a + c) / 2, y: f * F + 0.1, w: Math.min(2.4, (c - a) * 0.6), h: 3, fill: 'dark', trim: 0.1, sill: false })), { ...o, tint: '#a8936a' }));
    for (let f = 0; f < N; f++) { for (let i = 0; i <= n; i++) A.column(a + i * (c - a) / n, -0.2, f * F + 0.05, (f + 1) * F - 0.45, 0.2, T, { n: 8, cap: '' }); if (f) A.railing(a, c, f * F + 0.05, -0.05, 0.95, 0.26); }
  };
  for (const e of es) yield* within(A, e.x, y0, e.z, e.a, function* () { yield;
    const h = e.L / 2; if (low < 0) A.wall('stone', -h, h, low, 0, [], o); if (e === corner) { open(-h, h); return; }
    const atStart = corner && e.p === corner.q, atEnd = corner && e.q === corner.p, a = atStart ? -h + V : -h, c = atEnd ? h - V : h, street = atStart || atEnd, L = c - a, n = Math.max(L < 3 ? 0 : 1, Math.floor(L / 3.3));
    for (let f = 0; f < N; f++) { if (f) yield; A.wall('stone', a, c, f * F, (f + 1) * F, Array.from({ length: n }, (_, i) => ({ kind: f ? 'rect' : 'arch', x: a + (i + 0.5) * L / n, y: f * F + (f ? 0.15 : 0.05), w: f ? 1.25 : 2, h: f ? 3 : 3.3, n: 8, fill: f < 2 && street ? 'dark' : 'glass', trim: street ? 0.18 : 0, sill: false, bars: street && f > 1 ? [2, 4] : null, lite: true })), o); }
    if (!street) return; for (let f = 1; f < N; f++) for (let i = 0; i < n; i++) if ((i + f) % 2 || n < 3) { const x = a + (i + 0.5) * L / n; A.box('trim', x - 1.15, f * F - 0.12, 0, x + 1.15, f * F + 0.05, 0.95, T); A.railing(x - 1.1, x + 1.1, f * F + 0.05, 0.88, 0.95, 0.24); for (const s of [-1, 1]) A.at(x + s * 1.1, 0, 0.45, Math.PI / 2, () => A.railing(-0.42, 0.45, f * F + 0.05, 0, 0.95, 0.24)); }
    yield; open(...(atStart ? [-h, a] : [c, h])); yield; marks(a, c, LITE ? 120 : 420, n);
    A.at(atStart ? a : c, 0, -D / 2, atStart ? -Math.PI / 2 : Math.PI / 2, () => A.wall('stone', -D / 2, D / 2, 0, top, [], { ...o, tint: '#bba276' }));
  });
  A.at(0, y0, 0, 0, () => { for (let f = 1; f < N; f++) A.sweep('trim', pts, [[0, f * F - 0.12], [0.12, f * F - 0.1], [0.12, f * F + 0.06], [0, f * F + 0.1]], T); A.cornice('trim', pts, top - 0.2, 0.6, 0.6, T, { dentils: 0.7 }); A.sweep('trim', pts, [[0, top + 0.4], [0, top + 1.2], [-0.3, top + 1.2], [-0.3, top + 0.4]], S); lid(A, 'trim', pts, top + 0.45, '#b5a98f'); });
}

/** Sports City: a ring of concrete ribs, raked stands down to the grass, and one long roof over the western side. */
function* stadium(A, ctx, b) {
  const ring = b.pts, hole = b.holes[0]; if (!hole) return; const c = hole.reduce((s, p) => [s[0] + p[0] / hole.length, s[1] + p[1] / hole.length], [0, 0]), N = 72, T = ctx.wide.terrain;
  const cast = (r, a) => { const dx = Math.cos(a), dz = Math.sin(a); let best = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length], ex = q[0] - p[0], ez = q[1] - p[1], d = dx * ez - dz * ex; if (Math.abs(d) < 1e-9) continue; const u = ((p[0] - c[0]) * ez - (p[1] - c[1]) * ex) / d, v = ((p[0] - c[0]) * dz - (p[1] - c[1]) * dx) / d; if (u > 0 && v >= 0 && v <= 1) best = Math.max(best, u); } return best; };
  const y0 = T.at(...c), low = Math.min(lowest(ctx, ring), y0) - 1, R = Array.from({ length: N + 1 }, (_, i) => { const a = i / N * Math.PI * 2; return { x: Math.cos(a), z: Math.sin(a), o: cast(ring, a), i: cast(hole, a), h: 17 + 7 * Math.max(0, -Math.cos(a)) }; }), P = (q, r, y) => [c[0] + q.x * r, y, c[1] + q.z * r];
  const rows = 9, SEAT = ['#d8d4c8', '#c8c4b7', '#d1ccbf', '#c4beb0'];
  for (let k = 0; k < N; k++) {
    if (k % 6 === 5) yield; const p = R[k], q = R[k + 1], hp = y0 + p.h, hq = y0 + q.h; A.quad('concrete', P(q, q.o, low), P(p, p.o, low), P(p, p.o, hp - 7), P(q, q.o, hq - 7), '#b8b0a0'); A.quad('concrete', P(q, q.o + 1.4, hq - 7), P(p, p.o + 1.4, hp - 7), P(p, p.o + 1.4, hp + 1), P(q, q.o + 1.4, hq + 1), '#d6cfc0'); A.quad('concrete', P(p, p.o - 0.1, hp - 7), P(p, p.o + 1.4, hp - 7), P(q, q.o + 1.4, hq - 7), P(q, q.o - 0.1, hq - 7), '#9c9486');
    A.quad('concrete', P(p, p.o + 1.4, hp + 1), P(p, p.o - 1, hp + 1), P(q, q.o - 1, hq + 1), P(q, q.o + 1.4, hq + 1), '#cfc7b8');
    for (let j = 0; j < rows; j++) { const f = (w, u, h) => P(w, w.i + (w.o - 1 - w.i) * u, y0 + 2 + (h - 2) * u ** 1.12), u0 = j / rows, u1 = (j + 1) / rows, a = f(p, u0, p.h), d = f(q, u0, q.h), e = f(p, u1, p.h), g = f(q, u1, q.h), ya = f(p, u1, p.h)[1], yq = f(q, u1, q.h)[1], col = k % 6 === 0 ? '#a8a194' : j === 4 ? '#a8a194' : SEAT[Math.floor(k / 6) % 4]; A.quad('frame', a, d, [d[0], yq, d[2]], [a[0], ya, a[2]], '#8d8779'); A.quad('frame', [a[0], ya, a[2]], [d[0], yq, d[2]], g, e, col); }
    A.quad('concrete', P(p, p.i, low), P(q, q.i, low), P(q, q.i, y0 + 2.6), P(p, p.i, y0 + 2.6), '#c9c2b3');
    if (k % 2 === 0) A.at(...P(p, p.o + 0.6, 0), -Math.atan2(p.z, p.x), () => A.box('concrete', -0.5, low, -0.4, 1.1, hp + 1, 0.4, '#c4bcad', false));
    if (p.x < -0.55 && q.x < -0.55) { const z = (w, u, y) => P(w, w.o + 2 - u * 34, y0 + w.h + y), a = [z(p, 0, 7), z(q, 0, 7), z(q, 1, 10.5), z(p, 1, 10.5)], under = a.map((v) => [v[0], v[1] - 0.9, v[2]]); A.quad('concrete', ...a.slice().reverse(), '#eeece4'); A.quad('concrete', ...under, '#cfcabd'); A.quad('concrete', under[3], under[2], a[2], a[3], '#eeece4'); A.quad('concrete', a[3], a[2], under[2], under[3], '#eeece4'); if (k % 2 === 0) A.at(...P(p, p.o - 1, 0), -Math.atan2(p.z, p.x), () => A.box('concrete', -0.4, y0 + p.h, -0.35, 0.4, y0 + p.h + 7, 0.35, '#d8d1c3', false)); }
  }
  yield; // the red running track, eight lanes round the mapped pitch: two straights and two half circles
  const m = [-912.2, 3143.2], ax = -0.0519, az = 0.9987, r0 = 37, lane = 1.22, st = 42.2, V = []; for (let i = 0; i <= 64; i++) { const t = i / 64 * Math.PI * 2, e = Math.sin(t) >= 0 ? 1 : -1; V.push([Math.cos(t), Math.sin(t), e * st]); if (i === 32) V.push([-1, 0, -st]); } V.push([1, 0, st]);
  const at = (v, r, y) => { const l = v[1] * r + v[2], w = v[0] * r, x = m[0] + ax * l - az * w, z = m[1] + az * l + ax * w; return [x, ctx.wide.y(x, z) + y, z]; }, strip = (r, q, y, tint, n) => { for (let i = 1; i < V.length; i++) for (let j = 0; j < n; j++) { const a = r + (q - r) * j / n, b = r + (q - r) * (j + 1) / n; let o = [at(V[i - 1], a, y), at(V[i], a, y), at(V[i], b, y), at(V[i - 1], b, y)]; const up = (o[1][2] - o[0][2]) * (o[2][0] - o[0][0]) - (o[1][0] - o[0][0]) * (o[2][2] - o[0][2]) > 0; A.quad('frame', ...(up ? o : o.reverse()), tint); } };
  strip(r0, r0 + 8 * lane, 0.06, '#a8452f', 3); yield; for (let i = 0; i <= 8; i++) { strip(r0 + i * lane - 0.03, r0 + i * lane + 0.03, 0.075, '#efe9dd', 1); yield; }
}

/** UNESCO Palace: a long pale hall behind a row of tall square pillars. Which side carries the entrance is not on the map, so the pillars go all round. */
function* unesco(A, ctx, b) {
  const pts = flip(b.pts), S = '#e9dcc0', y0 = Math.max(...pts.map((p) => ctx.wide.terrain.at(p[0], p[1]))) + 0.1, low = lowest(ctx, pts) - 0.5 - y0, H = 13;
  for (const e of edges(pts)) yield* within(A, e.x, y0, e.z, e.a, function* () { yield; const h = e.L / 2, n = Math.max(1, Math.round(e.L / 4.4)); A.wall('stone', -h, h, low, 0, [], { tint: '#cdbf9f' }); A.wall('trim', -h, h, 0, H, e.L < 6 ? [] : Array.from({ length: n }, (_, i) => ({ kind: 'rect', x: -h + (i + 0.5) * e.L / n, y: 0.8, w: 2.4, h: 9.6, bars: [2, 5], lite: true, depth: 0.5, frameTint: '#6a6154' })), { tint: S }); if (e.L > 6) for (let i = 0; i <= n; i++) A.box('trim', Math.max(-h, -h + i * e.L / n - 0.5), 0, 0, Math.min(h, -h + i * e.L / n + 0.5), H - 1.2, 0.7, '#f1e7d0', false); });
  A.at(0, y0, 0, 0, () => { A.cornice('trim', pts, H - 1.2, 1.1, 1.1, '#f4ead4'); lid(A, 'trim', pts, H + 0.05, '#b8ad98'); core(A, pts, low, H, 0.8); }); const B = box(pts); A.at(B.x, y0, B.z, B.a, () => A.box('trim', -B.w * 0.3, H, -B.d * 0.3, B.w * 0.3, H + 5, B.d * 0.3, S));
}

/** The race course: a white running rail along both edges of the sand. */
function* rails(A, ctx) {
  const a = ctx.tile.areas.find((q) => /Hippodrome/.test(q.name)); if (!a) return; const T = ctx.wide.terrain, W = '#f4f2ea', c = a.pts.reduce((s, p) => [s[0] + p[0] / a.pts.length, s[1] + p[1] / a.pts.length], [0, 0]), y = (p) => T.at(p[0], p[1]);
  for (const k of [0.985, 0.8]) { const r = a.pts.map((p) => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]); for (let i = 0; i < r.length; i++) { yield; const p = r[i], q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / 6)); let u = p; for (let j = 1; j <= n; j++) { const v = [p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n], h = 1.15, a0 = [u[0], y(u) + h, u[1]], b0 = [v[0], y(v) + h, v[1]], up = (s) => [s[0], s[1] + 0.12, s[2]]; A.quad('frame', a0, b0, up(b0), up(a0), W); A.quad('frame', b0, a0, up(a0), up(b0), W); A.cbox('frame', v[0], y(v) - 0.1, v[1], 0.09, h + 0.12, 0.09, W); u = v; } } }
}

/** Museum Square: the slim statue called the Lady of Byblos, and the low late-antique stones in the museum garden. The memorial beside them is left alone. */
function* mathaf(A, ctx) {
  const y = (x, z) => ctx.wide.y(x, z), S = '#cdbf9f';
  A.at(818.4, y(818.4, 1864.1), 1864.1, 0.9, () => { A.cbox('trim', 0, -0.4, 0, 1.5, 1.5, 1.5, S); A.lathe('trim', [[0.36, 1.1], [0.3, 1.9], [0.24, 2.5], [0.33, 3], [0.3, 3.3], [0.12, 3.45], [0.11, 3.55], [0.17, 3.7], [0.16, 3.9], [0, 4]], 10, '#a39a86'); }); fence(ctx, [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]].map(([a, b]) => [818.4 + a, 1864.1 + b]), 3);
  for (let i = 0; i < 9; i++) { const x = 874 + (i % 3) * 2.6 - 2.6, z = 1866.9 + Math.floor(i / 3) * 2.4 - 2.4; A.at(x, y(x, z), z, rand(i) * 0.5, () => (i % 4 === 0 ? A.lathe('trim', [[0.42, -0.3], [0.42, 0.15], [0.32, 0.25], [0.3, 0.9 + rand(i + 9) * 1.3], [0, 0.95 + rand(i + 9) * 1.3]], 10, S) : A.cbox('trim', 0, -0.3, 0, 1.6 + rand(i), 0.65 + rand(i + 3) * 0.4, 0.7, S))); }
}
/** Tayouneh: the round green of Place Omar Bayham, inside a low stone edge. */
function* tayouneh(A, ctx) { kerb(A, ctx, Array.from({ length: 28 }, (_, i) => [757.7 + Math.cos(i / 14 * Math.PI) * 27.4, 2754.8 + Math.sin(i / 14 * Math.PI) * 27.4]), 0.45, 0.4, '#d3c8b0'); }
/** A bus stop post with a blue board, at the stops the map knows round Cola. */
function* stop(A, ctx) { A.at(ctx.x, ctx.wide.y(ctx.x, ctx.z), ctx.z, 0, () => { A.cbox('frame', 0, -0.3, 0, 0.08, 3.1, 0.08, '#8d9296'); for (const a of [0, Math.PI]) A.at(0, 0, 0, a, () => { A.box('frame', -0.35, 2, 0.04, 0.35, 2.75, 0.07, '#235a9c', false); A.box('frame', -0.2, 2.25, 0.07, 0.2, 2.6, 0.08, '#f2f2ee', false); A.box('frame', -0.15, 2.4, 0.08, 0.15, 2.53, 0.085, '#235a9c', false); for (const s of [-0.12, 0.12]) A.box('frame', s - 0.05, 2.17, 0.07, s + 0.05, 2.26, 0.08, '#f2f2ee', false); }); }); }

export const sites = [
  site('national-museum', 'National Museum of Beirut', 826, 1896, 50, [26220147], function* (A, ctx, b) { if (b(26220147)) yield* museum(A, ctx, b(26220147)); }),
  site('residence-des-pins', 'Résidence des Pins', 214, 2015, 45, [26361743], function* (A, ctx, b) { const q = b(26361743); if (q) yield* house(A, ctx, q, { open: true, tint: '#e0cda6', trim: '#efe3c6', base: 5.2, floors: [5.2], front: [1, 0], both: true, n: 5, aw: 2, arch: 'point', shops: true, shutter: null, roof: 'flat' }); }),
  site('hippodrome', 'Beirut Hippodrome', 540, 1990, 220, [], rails),
  site('beit-beirut', 'Beit Beirut', 220, 926, 30, [514531322], function* (A, ctx, b) { if (b(514531322)) yield* barakat(A, ctx, b(514531322)); }),
  site('sports-city', 'Camille Chamoun Sports City Stadium', -915, 3141, 150, [7115531], function* (A, ctx, b) { if (b(7115531)) yield* stadium(A, ctx, b(7115531)); }),
  site('unesco', 'UNESCO Palace', -1912, 1760, 45, [410526991], function* (A, ctx, b) { if (b(410526991)) yield* unesco(A, ctx, b(410526991)); }),
  site('museum-square', 'Museum Square', 846, 1865, 40, [], mathaf), site('tayouneh', 'Tayouneh', 757.7, 2754.8, 45, [], tayouneh),
  site('cola-stop', 'Cola', -961.7, 2130, 10, [], stop), site('cola-buses-north', 'Cola', -1016, 1855, 10, [], stop), site('cola-buses-south', 'Cola', -1048, 2203, 10, [], stop),
];
