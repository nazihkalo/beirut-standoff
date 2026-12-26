// Smaller sacred places and ruins around Nejmeh Square and Martyrs' Square.
// Omari Mosque: outer wall after panoramas 971045177046438 and 4082332035161921; Roman columns by the Maronite cathedral after photo 529942104849562.
// Capuchin church: old stone, buttresses and lancets as noted from photos in places/beirut.js. The two churches by Nejmeh Square have no usable
// street photo: size and position are from the map, the fronts follow general knowledge.
import * as THREE from 'three';
import { ringArea } from '../world.js';
import { rectPath, outline } from './arch.js';

const TILE = '#a8623f', corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

export const churches = {
  build(A, w) {
    const get = (id) => { const b = w.buildings.find((q) => q.id === id); if (b) b.custom = true; return b; }; let b, any = false;
    if ((b = get(5044815))) { any = true; church(A, b, [-98.3, -120], w, { tint: '#d9c08e', trim: '#e6d6b2', nave: 13.8, aisle: 8.6, belfry: 'twin', arches: 3 }); } // Greek Orthodox cathedral
    if ((b = get(478037707))) { any = true; church(A, b, [-67, -161], w, { tint: '#d3bb8d', trim: '#e2d2ae', nave: 12.5, aisle: 8, belfry: 'none', arches: 3, dome: true }); } // St Elias
    if ((b = get(483042243))) { any = true; church(A, b, [-329, -295], w, { tint: '#b39a74', trim: '#cbb692', nave: 13.5, aisle: 0, belfry: 'one', arches: 1, win: 'point' }); } // Capuchin St Louis
    if ((b = get(478039544))) { any = true; omari(A, b); }
    if ((b = get(223137125))) { any = true; memorial(A, b); }
    const c = w.toLocal(33.89504, 35.50485); if (Math.hypot(c[0], c[1]) < 700) { any = true; cardo(A, c, w); }
    return any;
  },
};

/** Basilica on the footprint: the edge nearest `at` (metres from the reference point 33.8953, 35.5060) is the front. */
function church(A, b, at, w, s) {
  const ref = w.toLocal(33.8953, 35.5060), fx = at[0] + ref[0], fz = at[1] + ref[1], pts = ringArea(b.pts) > 0 ? b.pts.slice().reverse() : b.pts, n = pts.length, win = s.win || 'arch';
  let best = 0, bd = 1e9; pts.forEach((p, i) => { const q = pts[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]), d = Math.hypot((p[0] + q[0]) / 2 - fx, (p[1] + q[1]) / 2 - fz); if (L > 4 && d < bd) { bd = d; best = i; } });
  let p = pts[best], q = pts[(best + 1) % n], a = -Math.atan2(q[1] - p[1], q[0] - p[0]), W = Math.hypot(q[0] - p[0], q[1] - p[1]), mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], D;
  if (n > 4) { // crooked outline: use the longest side as the direction of the nave
    let e = [0, 0]; pts.forEach((r, i) => { const t = pts[(i + 1) % n], v = [t[0] - r[0], t[1] - r[1]]; if (Math.hypot(...v) > Math.hypot(...e)) e = v; });
    const l = Math.hypot(...e), c = pts.reduce((m, r) => [m[0] + r[0] / n, m[1] + r[1] / n], [0, 0]); let d = [e[0] / l, e[1] / l]; if ((mid[0] - c[0]) * d[0] + (mid[1] - c[1]) * d[1] < 0) d = [-d[0], -d[1]];
    const al = pts.map((r) => (r[0] - c[0]) * d[0] + (r[1] - c[1]) * d[1]), ac = pts.map((r) => -(r[0] - c[0]) * d[1] + (r[1] - c[1]) * d[0]), k = (Math.max(...ac) + Math.min(...ac)) / 2, f = Math.max(...al) - 1;
    a = Math.atan2(d[0], d[1]); W = (Math.max(...ac) - Math.min(...ac)) * 0.92; D = f - Math.min(...al); mid = [c[0] + d[0] * f - d[1] * k, c[1] + d[1] * f + d[0] * k];
  } else { const nx = Math.sin(a), nz = Math.cos(a); D = Math.max(...pts.map((r) => -((r[0] - p[0]) * nx + (r[1] - p[1]) * nz))) - 0.2; }
  const H = W / 2, o = { tint: s.tint, trim: s.trim, frameTint: '#5a4634' };
  A.at(mid[0], 0, mid[1], a, () => {
    const N = s.aisle ? H * 0.5 : H - 0.1, rise = N * (s.aisle ? 0.42 : 0.6), m = Math.max(3, Math.round(D / 5)), top = s.nave;
    A.box('trim', -H - 0.2, 0, -D, H + 0.2, 0.3, 1.8, s.trim); A.box('trim', -H - 0.1, 0, -D, H + 0.1, 0.55, 1.2, s.trim);
    // front: gabled middle with rose window over arched doors, lower wings
    const aw = s.arches === 3 ? Math.min(2.6, N * 0.5) : 3, xs = s.arches === 3 ? [-1, 0, 1].map((k) => k * N * 0.62) : [0], R = Math.min(1.7, N * 0.3);
    const circ = (r, y) => Array.from({ length: 28 }, (_, i) => [Math.cos(i / 28 * 6.2832) * r, y + Math.sin(i / 28 * 6.2832) * r]), ry = top - R * 0.35;
    const ds = xs.map((x) => ({ kind: win, x, y: 0.56, w: aw * 0.78, h: x ? 4.6 : 5.4, n: 12, sill: false })), doors = ds.map((d) => outline(d.kind, d.x, d.y, d.w, d.h, d.n));
    A.face('stone', [[-N, 0.5], [N, 0.5], [N, top], [0, top + rise], [-N, top]], [...doors, circ(R, ry)], 0, s.tint);
    doors.forEach((d, i) => { A.band('stone', d, 0, -0.7, s.tint, false); A.face('plain', d, [], -0.7, '#4d3322'); A.surround('trim', ds[i], 0.3, 0, 0.14, s.trim); });
    const co = circ(R + 0.32, ry), ci = circ(R, ry), ring = (u, v, z) => { for (let i = 0; i < 28; i++) { const j = (i + 1) % 28; A.quad('trim_', [...u[i], z], [...u[j], z], [...v[j], z], [...v[i], z], s.trim); } };
    A.band('stone', ci, 0, -0.4, s.tint, false); A.face('glass', ci, [], -0.4, '#fff'); ring(co, ci, 0.16); A.band('trim_', co, 0.16, 0, s.trim, true); A.band('trim_', ci, 0.16, 0, s.trim, false); ring(circ(R * 0.32, ry), circ(R * 0.2, ry), -0.24);
    for (let k = 0; k < 10; k++) { const t = k / 10 * 6.2832, c = Math.cos(t), z = Math.sin(t), e = 0.05, r0 = R * 0.28; A.quad('trim_', [c * r0 + z * e, ry + z * r0 - c * e, -0.25], [c * R + z * e, ry + z * R - c * e, -0.25], [c * R - z * e, ry + z * R + c * e, -0.25], [c * r0 - z * e, ry + z * r0 + c * e, -0.25], s.trim); }
    for (const k of [-1, 1]) { // corner piers and raking coping
      A.box('stone', k * (N - 0.45) - 0.45, 0.5, 0, k * (N - 0.45) + 0.45, top, 0.25, s.tint, false);
      const e = N + 0.4, put = (g, flip) => { if (flip) g.reverse(); A.quad('trim', ...g, s.trim); };
      put([[k * e, top - 0.12, 0.45], [0, top + rise, 0.45], [0, top + rise + 0.42, 0.45], [k * e, top + 0.3, 0.45]], k > 0);
      put([[k * e, top + 0.3, 0.45], [0, top + rise + 0.42, 0.45], [0, top + rise + 0.42, -0.4], [k * e, top + 0.3, -0.4]], k > 0);
      put([[k * e, top - 0.12, 0.45], [0, top + rise, 0.45], [0, top + rise, 0], [k * e, top - 0.12, 0]], k < 0);
    }
    A.cornice('trim', [[-N, 0], [N, 0]], 6.6, 0.55, 0.4, s.trim, { closed: false, dentils: 0.4 }); A.cbox('trim', 0, top + rise + 0.3, 0, 0.7, 0.6, 0.7, s.trim); A.cross(0, top + rise + 0.9, 0, 1.6);
    if (s.aisle) for (const k of [-1, 1]) A.at(k * (N + H) / 2, 0, 0, 0, () => { const v = (H - N) / 2; A.wall('stone', -v, v, 0.5, s.aisle + 1, [{ kind: 'arch', x: 0, y: 2.6, w: 1.6, h: 3.8, trim: 0.24, bars: [2, 4] }], o); A.cornice('trim', [[-v, 0], [v, 0]], s.aisle + 0.6, 0.6, 0.5, s.trim, { closed: false, dentils: 0.4 }); });
    for (const k of [-1, 1]) { // flanks and roofs
      const side = (x, y0, y1, wy, wh, ww, but) => A.at(k * x, 0, -D / 2, k * Math.PI / 2, () => { A.wall('stone', -D / 2, D / 2, y0, y1, Array.from({ length: m }, (_, i) => ({ kind: win, x: -D / 2 + (i + 0.5) * D / m, y: wy, w: ww, h: wh, trim: 0.2, bars: [2, 4], lite: true })), o); for (let i = 0; i <= m; i++) { const x1 = Math.min(D / 2 - 0.4, Math.max(-D / 2 + 0.4, -D / 2 + i * D / m)); A.box('stone', x1 - 0.4, y0, 0, x1 + 0.4, y1 - (but ? 2.6 : 0.3), but || 0.3, s.tint); } A.cornice('trim', [[-D / 2, 0], [D / 2, 0]], y1 - 0.3, 0.6, 0.5, s.trim, { closed: false }); });
      if (s.aisle) { side(H, 0, s.aisle, 2.6, 3.8, 1.5); side(N, s.aisle, top, s.aisle + 2.1, 2.1, 1.3); const r = [[k * (H + 0.4), s.aisle + 0.3, 0], [k * (H + 0.4), s.aisle + 0.3, -D], [k * N, s.aisle + 1.9, -D], [k * N, s.aisle + 1.9, 0]]; if (k < 0) r.reverse(); A.quad('roof', ...r, TILE); } else side(N, 0, top, 4.5, 6, 1.4, 0.8);
      const r = [[k * (N + 0.5), top + 0.25, -0.35], [k * (N + 0.5), top + 0.25, -D - 0.3], [0, top + rise + 0.1, -D - 0.3], [0, top + rise + 0.1, -0.35]]; if (k < 0) r.reverse(); A.quad('roof', ...r, TILE);
    }
    A.at(0, 0, -D, Math.PI, () => { if (s.aisle) A.wall('stone', -H, H, 0, s.aisle + 0.4, [], o); A.face('stone', [[-N, 0], [N, 0], [N, top + 0.2], [0, top + rise], [-N, top + 0.2]], [], 0.01, s.tint); });
    const tower = (x, z, d, y0, y1) => A.at(x, 0, z, 0, () => {
      A.sides(d, d, () => { A.wall('stone', -d / 2, d / 2, y0, y1, [{ kind: win, x: 0, y: y1 - 4.4, w: d * 0.36, h: 3.5, fill: 'none', depth: 0.45, trim: 0.18 }, ...(y0 < 2 ? [{ kind: win, x: 0, y: 8.5, w: 0.8, h: 2.4, trim: 0.16, bars: [1, 3] }] : [])], o); for (const e of [-1, 1]) A.box('stone', e * (d / 2 - 0.35) - 0.35, y0, 0, e * (d / 2 - 0.35) + 0.35, y1, 0.16, s.tint, false); });
      const sq = rectPath(-d / 2, -d / 2, d / 2, d / 2);
      A.cbox('dark', 0, y1 - 5.6, 0, d - 1, 1.2, d - 1); A.lathe('metal', [[0.5, y1 - 3.2], [0.42, y1 - 3], [0.3, y1 - 2.4], [0, y1 - 2.1]], 12, '#6b5534'); A.cbox('iron', 0, y1 - 2.15, 0, d - 0.8, 0.1, 0.1);
      A.cornice('trim', sq, y1 - 5.3, 0.45, 0.35, s.trim); A.cornice('trim', sq, y1 - 0.1, 0.7, 0.55, s.trim, { dentils: 0.36 });
      if (s.belfry === 'one') A.lathe('roof', [[(d / 2 + 0.5) * 1.414, y1 + 0.6], [0.1, y1 + 5.2]], 4, TILE, { phase: Math.PI / 4, smooth: false }); else A.lathe('metal', [[d * 0.46, y1 + 0.6], [d * 0.45, y1 + 1.2], [d * 0.36, y1 + 2.1], [d * 0.2, y1 + 2.7], [0.1, y1 + 3]], 16, '#8f9a98');
      A.cross(0, y1 + (s.belfry === 'one' ? 5 : 2.9), 0, 1.5);
    });
    if (s.belfry === 'twin') for (const k of [-1, 1]) tower(k * (N + 2.1), -2.0, 4.0, s.aisle, top + 5.2);
    if (s.belfry === 'one') tower(H - 2.1, -2.3, 4.2, 0, 22);
    if (s.dome) A.at(0, 0, -D * 0.66, 0, () => { const y = top + rise; A.lathe('stone', [[3.4, top], [3.4, y + 2.2]], 24, s.tint); A.lathe('trim', [[3.4, y + 2], [3.8, y + 2.2], [3.8, y + 2.5], [3.3, y + 2.6]], 24, s.trim); A.lathe('roof', Array.from({ length: 9 }, (_, i) => [Math.cos(i / 8 * 1.5) * 3.4, y + 2.5 + Math.sin(i / 8 * 1.5708) * 2.9]), 24, TILE); A.cross(0, y + 5.3, 0, 1.5); });
  });
}

function omari(A, b) {
  const pts = ringArea(b.pts) > 0 ? b.pts.slice().reverse() : b.pts, n = pts.length, T = '#c9a468', C = '#dcc491', h = 7.6, o = { tint: T, trim: C, frameTint: '#6b3f24' };
  pts.forEach((p, i) => { const q = pts[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]); A.at(p[0], 0, p[1], -Math.atan2(q[1] - p[1], q[0] - p[0]), () => {
    const m = Math.max(1, Math.round(L / 3.1)), bw = L / m, gate = L > 40 ? m >> 1 : -1;
    A.wall('stone', 0, L, 0, h, Array.from({ length: m }, (_, k) => (k === gate ? { kind: 'rect', x: (k + 0.5) * bw, y: 0.35, w: 2.2, h: 6.2, fill: 'plain', fillTint: '#5b3218', sill: false, depth: 0.5 } : { kind: 'rect', x: (k + 0.5) * bw, y: 1.9, w: 1.25, h: 4.6, bars: [2, 4], lite: true, depth: 0.45 })), o);
    A.box('trim', 0, 0, 0, L, 1.1, 0.3, C); for (let k = 0; k <= m; k++) for (const s of [-0.42, 0.42]) { const x = k * bw + s; if (x > 0.2 && x < L - 0.2) A.box('stone', x - 0.27, 1.1, 0, x + 0.27, h - 0.5, s > 0 ? 0.26 : 0.2, T, false); }
    A.box('stone', 0, h - 0.7, 0, L, h, 0.36, T);
  }); });
  A.sweep('trim', pts, [[0, h], [0.45, h], [0.45, h + 0.22], [-0.6, h + 0.22], [-0.6, h - 0.6]], C);
  const V = pts.map((p) => new THREE.Vector2(p[0], p[1])).reverse(); for (const t of THREE.ShapeUtils.triangulateShape(V, [])) { const [a, c, d] = t.map((k) => [V[k].x, h - 0.5, V[k].y]); A.tri('concrete', a, d, c, '#b9ad95'); }
  // prayer hall: the vaulted 12th-century church along the south side, with a small dome; two minarets (general knowledge)
  const c = pts.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]);
  A.at(c[0] - 1, 0, c[1] + 10, 0.03, () => {
    const L = 36, W = 9, o2 = { tint: '#c3a06a', trim: C }, sq = rectPath(-L / 2, -W / 2, L / 2, W / 2);
    A.sides(L, W, (l) => { const m = Math.round(l / 5); A.wall('stone', -l / 2, l / 2, h - 1, 12.4, Array.from({ length: m }, (_, k) => ({ kind: 'point', x: -l / 2 + (k + 0.5) * l / m, y: 9, w: 1.1, h: 2.4, trim: 0.14, bars: [1, 3], lite: true })), o2); }); A.cornice('trim', sq, 12.3, 0.5, 0.35, C); A.cbox('concrete', 0, 12.3, 0, L, 0.4, W, '#bcae92');
    A.lathe('stone', [[3, 12.6], [3, 14.2]], 16, '#c3a06a', { smooth: false }); A.lathe('trim', [[3, 14.1], [3.3, 14.2], [3.3, 14.45], [2.95, 14.5]], 16, C); A.lathe('trim', Array.from({ length: 9 }, (_, i) => [Math.cos(i / 8 * 1.5) * 2.95, 14.45 + Math.sin(i / 8 * 1.5708) * 2.9]), 24, '#d8ccb0'); A.lathe('metal', [[0.07, 17.2], [0.07, 18.6], [0, 19]], 6, '#8a6a2e');
  });
  const r = 1.5, H = 27; for (const [x, z] of [[pts[0][0], pts[0][1]], [pts[0][0] + 45, pts[0][1] + 16]]) A.at(c[0] + (x - c[0]) * 0.86, 0, c[1] + (z - c[1]) * 0.86, 0, () => {
    A.cbox('stone', 0, h - 1, 0, 3.6, 7, 3.6, T); A.cornice('trim', rectPath(-1.8, -1.8, 1.8, 1.8), h + 5.7, 0.5, 0.3, C);
    A.lathe('stone', [[r, h + 6], [r, H - 6]], 8, T, { smooth: false }); A.lathe('trim', [[r, H - 6.8], [r + 0.35, H - 6.3], [r + 0.8, H - 5.9], [r + 0.8, H - 5.65], [0, H - 5.6]], 8, C, { smooth: false }); for (let k = 0; k < 8; k++) A.at(0, 0, 0, (k + 0.5) * Math.PI / 4, () => A.balustrade(-0.86, 0.86, H - 5.6, 2.02, 0.85, C, 0.35));
    A.lathe('stone', [[1.05, H - 5.6], [1.05, H - 1.8]], 8, T, { smooth: false }); A.lathe('trim', [[1.05, H - 1.9], [1.35, H - 1.7], [1.35, H - 1.5], [1.1, H - 1.4], [1.05, H - 0.6], [0.7, H + 0.4], [0.1, H + 1]], 16, C); A.lathe('metal', [[0.06, H + 0.9], [0.06, H + 2.2], [0, H + 2.5]], 6, '#8a6a2e');
  });
}

/** Rafik Hariri memorial: plain white canopies over a stone floor with low planting. Kept simple on purpose. */
function memorial(A, b) {
  const pts = b.pts, n = pts.length, c = pts.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]), a = -Math.atan2(pts[1][1] - pts[0][1], pts[1][0] - pts[0][0]) + Math.PI, V = pts.map((p) => new THREE.Vector2(p[0], p[1])), W = '#f1efea';
  if (ringArea(pts) < 0) V.reverse(); for (const t of THREE.ShapeUtils.triangulateShape(V, [])) { const q = t.map((k) => [V[k].x, 0.2, V[k].y]); A.tri('trim', q[0], q[2], q[1], '#d9d2c3'); } A.sweep('trim', pts, [[0, 0], [0, 0.2]], '#cfc7b6');
  A.at(c[0] - 2, 0, c[1] + 1, a, () => {
    const S = 7.4, T = 8, P = (u, v) => { const r = Math.max(Math.abs(u), Math.abs(v)), e = Math.min(Math.abs(u), Math.abs(v)); return [u * S / 2, 3.3 + 2.5 * (1 - r) ** 2.1 - 0.22 * (1 - e * e) * r * r, v * S / 2]; }, f = (k) => k / T * 2 - 1;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) A.at(i * S, 0, j * S, 0, () => {
      for (const [x, z] of corners) A.cbox('trim', x * (S / 2 - 0.12), 0.2, z * (S / 2 - 0.12), 0.12, 3.1, 0.12, W);
      for (let p = 0; p < T; p++) for (let q = 0; q < T; q++) A.quad('canvas', P(f(p), f(q + 1)), P(f(p + 1), f(q + 1)), P(f(p + 1), f(q)), P(f(p), f(q)), W);
    });
    for (const [x, z] of [[-4.5, 1], [0, 0], [4.5, 1]]) { A.cbox('trim', x, 0.2, z, 2.6, 0.35, 4, '#ece8de'); for (let k = 0; k < 40; k++) A.cbox('plain_', x + Math.sin(k * 12.9 + x) * 1.15, 0.55, z + Math.sin(k * 7.7 + 2) * 1.8, 0.26, 0.16 + 0.1 * Math.abs(Math.sin(k)), 0.26, k % 4 ? '#f3f1ea' : '#4e6638'); }
  });
}

/** Re-erected grey granite columns and low walls of the Roman cardo, west of the Maronite cathedral. */
function cardo(A, [x, z], w) {
  const G = '#a39e94';
  for (let i = 0; i < 6; i++) { const pz = z - 1.5 - i * 5.4, full = i !== 3 && i !== 0, h = i === 0 ? 5.2 : full ? 6.4 : 2.9; A.at(x, 0, pz, 0, () => {
    A.cbox('trim', 0, 0, 0, 1.5, 0.55, 1.5, '#b9ae98'); A.lathe('trim', [[0.66, 0.55], [0.7, 0.68], [0.6, 0.82], [0.56, 0.95], [0.54, 1], [0.47, h], ...(full ? [[0.52, h + 0.02], [0.5, h + 0.12]] : []), [0, h + 0.13]], 18, G); if (i % 3 === 0 && full) { A.lathe('trim', [[0.5, h + 0.1], [0.55, h + 0.5], [0.75, h + 0.95]], 14, '#c2b7a0'); A.cbox('trim', 0, h + 0.95, 0, 1.5, 0.18, 1.5, '#c2b7a0'); } });
    w.walls.addRing(rectPath(x - 0.7, pz - 0.7, x + 0.7, pz + 0.7), 3, { landmark: true }); }
  for (let i = 0; i < 9; i++) { const r = (k) => Math.abs(Math.sin(i * 5.3 + k * 2.1)); A.at(x + 2.2 + r(1) * 3, 0, z - 8 - i * 3.2, r(2) * 0.5, () => { for (let k = 0; k < 5; k++) { const q = Math.abs(Math.sin(i * 2.3 + k * 4.7)), l = 0.7 + q * 0.5; A.at(k * 1.02, 0, (q - 0.5) * 0.25, (q - 0.5) * 0.3, () => A.cbox('trim', 0, 0, 0, l, 0.22 + 0.32 * q, 0.55 + 0.2 * q, q > 0.5 ? '#a89a80' : '#b8aa8c')); } }); }
}
