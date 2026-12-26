// The Grand Serail (OSM relation 7097787), the Hamidiyyeh clock tower (489230216) and the statue in Riad al-Solh Square.
// Proportions after three Wikimedia Commons photos: Grand-Serail.jpg, Grand Serail, Government Palace, Beirut.jpg and Grand serail solidere 4.jpg. No photo pixels are used.
// The real palace stands on a hill. The game's ground is flat, so a tall plain base stands in for it.
import { makeFlag } from '../standoff-models.js';

const STONE = '#c9b896', TRIM = '#efe8d8', SHUTTER = '#66756a', TILE = '#d0694a', BRONZE = '#3b3a34';
const BASE = 3.4, FLOOR = 5, TOP = BASE + FLOOR * 3, BAY = 3.5;
const area = (r) => r.reduce((a, p, i) => { const q = r[(i + 1) % r.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0);
const flip = (r) => (area(r) > 0 ? r.slice().reverse() : r); // outside on the right-hand side of every edge
const edges = (r) => r.map((p, i) => { const q = r[(i + 1) % r.length], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz) || 1; return { p, q, L, nx: -dz / L, nz: dx / L, x: (p[0] + q[0]) / 2, z: (p[1] + q[1]) / 2, a: -Math.atan2(dz, dx) }; });

export const serail = {
  build(A, w, { scene }) {
    const b = w.buildings.find((q) => q.id === 7097787), t = w.buildings.find((q) => q.id === 489230216); if (t) tower(A, t);
    const s = w.toLocal(33.895108, 35.502864); if (b) statue(A, w, s); if (!b) return false;
    b.custom = true; const out = flip(b.pts), all = edges(out), long = all.filter((e) => e.L > 60), main = long.sort((p, q) => q.nx - p.nx)[0]; // the arcaded front looks east, over the square
    for (const e of all) A.at(e.x, 0, e.z, e.a, () => wing(A, e.L, e === main ? 9.4 : 0, e.nx > 0.5 || e.nz > 0.5));
    A.sweep('trim', out, [[0.12, BASE - 0.25], [0.3, BASE - 0.2], [0.3, BASE], [0, BASE + 0.05]], TRIM);
    for (const y of [BASE + FLOOR, BASE + FLOOR * 2]) A.sweep('trim', out, [[0, y - 0.15], [0.16, y - 0.12], [0.16, y + 0.1], [0, y + 0.14]], TRIM);
    A.cornice('trim', out, TOP - 0.55, 0.7, 0.6, TRIM); roofs(A, out, (b.holes || []).map(flip));
    for (const e of long) A.at(e.x, 0, e.z, e.a, () => { const n = Math.floor(e.L / 13); for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * e.L - e.L / 2; if (e !== main || Math.abs(x) > 12) dormer(A, x); } });
    if (main) { A.at(main.x, 0, main.z, main.a, () => arcade(A)); const g = (x, z) => [main.x + x * Math.cos(main.a) + z * Math.sin(main.a), main.z - x * Math.sin(main.a) + z * Math.cos(main.a)], c = [g(-9.4, 0), g(-9.4, 4.4), g(9.4, 4.4), g(9.4, 0)]; for (let i = 1; i < 4; i++) w.walls.add(c[i - 1], c[i], TOP, b);
      const f = makeFlag('lebanon'), at = g(0, 3.6); f.scale.setScalar(2.4); f.position.set(at[0], TOP + 4.4, at[1]); f.name = 'downtown'; scene.add(f); }
  },
};

/** One side of the palace. `gap` is half the width left open for the arcade; `rich` sides get glazing bars, shutters and round vents. */
function wing(A, L, gap, rich) {
  const H = L / 2, n = Math.max(1, Math.round(L / BAY)), step = L / n, xs = Array.from({ length: n }, (_, i) => -H + (i + 0.5) * step).filter((x) => Math.abs(x) > gap + 0.9 || !gap), few = L < 6, o = { tint: STONE, trim: TRIM, frameTint: '#f3f0e8' };
  const row = (y0, ops) => { for (const [a, b] of gap ? [[-H, -gap], [gap, H]] : [[-H, H]]) A.wall('stone', a, b, y0[0], y0[1], few ? [] : ops.filter((q) => q.x > a && q.x < b), o); };
  row([0, BASE], xs.filter((_, i) => i % 4 === 1).map((x) => ({ kind: 'arch', x, y: 1.1, w: 1.9, h: 1.5, n: 8, fill: 'dark', trim: rich ? 0.2 : 0, sill: false })));
  row([BASE, BASE + FLOOR], xs.map((x) => ({ kind: 'rect', x, y: BASE + 1, w: 1.25, h: 2.2, trim: rich ? 0.2 : 0, bars: rich ? [2, 3] : null, lite: true })));
  for (const k of [1, 2]) { const y = BASE + FLOOR * k + 1.15; row([BASE + FLOOR * k, BASE + FLOOR * (k + 1)], xs.map((x) => ({ kind: 'rect', x, y, w: 1.25, h: 2.6, trim: 0.17, sillOut: rich ? 0.22 : 0, bars: rich ? [2, 3] : null, lite: true }))); if (!few) for (const x of xs) for (const s of [-1, 1]) A.box('plain_', x + s * 1.12 - 0.31, y, 0.02, x + s * 1.12 + 0.31, y + 2.6, 0.1, SHUTTER, false); }
  if (rich) xs.forEach((x, i) => { if (i % 3 === 1) A.at(x + step / 2, BASE + 4, 0, 0, () => { const c = (r) => Array.from({ length: 10 }, (_, k) => [Math.cos(k / 5 * Math.PI) * r, Math.sin(k / 5 * Math.PI) * r]); A.slab('trim_', c(0.42), 0, 0.08, TRIM); A.face('dark', c(0.26), [], 0.09, '#fff'); }); });
  if (L > 20) for (const x of [-H + 0.35, H - 0.35]) A.box('trim', x - 0.35, BASE, 0, x + 0.35, TOP - 0.5, 0.1, TRIM, false);
}

/** Three storeys of pointed arches on slim columns, under the curved gable with its round window. */
function arcade(A) {
  const W = 9.4, D = 4.4, n = 6, bw = (2 * W - 1.6) / n;
  A.box('stone', -W, 0, 0, W, BASE, D, STONE, false); A.box('trim', -W - 0.12, BASE - 0.25, 0, W + 0.12, BASE, D + 0.15, TRIM);
  for (let k = 0; k < 3; k++) {
    const y = BASE + FLOOR * k, arch = (x) => ({ kind: 'point', x, y: y + 0.12, w: bw - 0.42, h: 4.2, n: 12, fill: 'none', trim: 0.14, trimOut: 0.07, sill: false, depth: 0.45 }), o = { tint: STONE, trim: TRIM };
    A.at(0, 0, D, 0, () => { A.wall('stone', -W, W, y, y + FLOOR, Array.from({ length: n }, (_, i) => arch(-W + 0.8 + (i + 0.5) * bw)), o); for (let i = 0; i <= n; i++) A.column(-W + 0.8 + i * bw, 0.06, y + 0.1, y + 2.5, 0.17, TRIM, { n: 8, cap: '' }); if (k) for (let i = 0; i < n; i++) { const x = -W + 0.8 + (i + 0.5) * bw; A.railing(x - bw / 2 + 0.2, x + bw / 2 - 0.2, y + 0.1, -0.2, 1, 0.24); } });
    for (const s of [-1, 1]) A.at(s * W, 0, D / 2, s * Math.PI / 2, () => A.wall('stone', -D / 2, D / 2, y, y + FLOOR, [{ ...arch(0), w: 2.5 }], o));
    A.wall('stone', -W, W, y, y + FLOOR, Array.from({ length: n }, (_, i) => ({ kind: 'point', x: -W + 0.8 + (i + 0.5) * bw, y: y + 0.12, w: 1.5, h: 3.3, n: 8, fill: 'dark', trim: 0.12, sill: false, depth: 0.2 })), { tint: '#a8977a', trim: TRIM });
    A.box('trim', -W - 0.1, y + FLOOR - 0.14, 0, W + 0.1, y + FLOOR + 0.12, D + 0.18, TRIM);
  }
  const half = [[9.6, 0], [9.6, 1.2], [8.4, 1.25], [7.6, 1.6], [7.1, 2.3], [6, 2.45], [4.8, 2.6], [4, 3.1], [3.3, 3.9], [2.2, 4.25], [1.1, 4.45], [0.8, 5]].map(([x, y]) => [x, TOP + y]), line = [...half, ...half.slice().reverse().map(([x, y]) => [-x, y])];
  A.slab('stone', line, D - 0.7, D, STONE); A.at(0, 0, D - 0.7, Math.PI, () => A.face('stone', line, [], 0, STONE)); A.at(0, 0, D, 0, () => { for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], e = [[a[0], a[1]], [b[0], b[1]], [b[0] * 0.965, b[1] - 0.32], [a[0] * 0.965, a[1] - 0.32]]; A.slab('trim_', e, 0, 0.16, TRIM); } });
  A.at(0, TOP + 2.35, D, 0, () => { const c = (r) => Array.from({ length: 18 }, (_, k) => [Math.cos(k / 9 * Math.PI) * r, Math.sin(k / 9 * Math.PI) * r]); A.slab('trim_', c(1.05), 0, 0.16, TRIM); A.face('stone', c(0.78), [], 0.17, '#a8977a'); for (const s of [-1, 1]) A.slab('trim_', s > 0 ? [[2.2, -0.9], [5.2, -0.9], [2.2, 0.5]] : [[-5.2, -0.9], [-2.2, -0.9], [-2.2, 0.5]], 0, 0.12, TRIM); });
  A.box('roof', -W, TOP, 0, W, TOP + 0.3, D - 0.7, TILE);
}

/** Red tiles over all four wings, sloping to the street and to the courtyard. */
function roofs(A, out, holes) {
  const rise = 2.7, run = 5.5, y = TOP + 0.12, inset = (r, d) => { const e = edges(r); return r.map((p, i) => { const a = e[(i + r.length - 1) % r.length], b = e[i], k = d / Math.max(0.35, 1 + a.nx * b.nx + a.nz * b.nz); return [p[0] + (a.nx + b.nx) * k, p[1] + (a.nz + b.nz) * k]; }); };
  A.sweep('roof', out, [[0.55, y], [-run, y + rise]], TILE); for (const h of holes) { A.sweep('stone', h, [[0, TOP], [0, 0]], STONE); A.sweep('roof', h, [[run, y + rise], [-0.4, y]], TILE); }
  const lid = (r) => r.map(([x, z]) => [x, -z]); A.turned(() => A.face('roof', lid(inset(out, -run)), holes.map((h) => lid(inset(h, run))), y + rise, TILE));
}

function dormer(A, x) { // a small white gable with a dark opening, sitting on the lower part of the roof
  const y = TOP + 0.7, z = -0.9; A.box('trim', x - 0.75, y, z - 2.4, x + 0.75, y + 1, z, TRIM, false); A.slab('trim', [[x - 1.05, y + 1], [x + 1.05, y + 1], [x, y + 1.85]], z - 2.6, z + 0.12, TRIM); A.face('dark', [[x - 0.45, y + 0.15], [x + 0.45, y + 0.15], [x + 0.45, y + 0.9], [x, y + 1.35], [x - 0.45, y + 0.9]], [], z + 0.13, '#fff');
  for (const s of [-1, 1]) { const q = [[x + s * 1.15, y + 0.98, z + 0.2], [x, y + 1.95, z + 0.2], [x, y + 1.95, z - 2.7], [x + s * 1.15, y + 0.98, z - 2.7]]; A.quad('roof', ...(s > 0 ? [q[0], q[3], q[2], q[1]] : q.reverse() && [q[3], q[2], q[1], q[0]]), TILE); }
}

/** Four storeys of banded stone with a clock on each side and a crown of battlements. */
function tower(A, b) {
  b.custom = true; const r = flip(b.pts), e = edges(r), n = r.length, c = r.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]), long = e.slice().sort((p, q) => q.L - p.L)[0], S = Math.min(5.4, long.L), H = S / 2, o = { tint: STONE, trim: TRIM };
  A.at(c[0], 0, c[1], long.a, () => {
    for (let k = 0; k < 4; k++) A.at(0, 0, 0, k * Math.PI / 2, () => A.at(0, 0, H, 0, () => {
      A.wall('stone', -H, H, 0, 20.5, [{ kind: 'point', x: 0, y: 0.1, w: 1.5, h: 3.6, fill: 'dark', trim: 0.25, sill: false }, { kind: 'point', x: 0, y: 7, w: 1.1, h: 2.8, trim: 0.22, bars: [2, 3] }, { kind: 'point', x: 0, y: 12.2, w: 1.5, h: 3, fill: 'dark', trim: 0.25 }], o);
      A.at(0, 18.2, 0, 0, () => { const ring = (q) => Array.from({ length: 24 }, (_, i) => [Math.cos(i / 12 * Math.PI) * q, Math.sin(i / 12 * Math.PI) * q]); A.slab('trim_', ring(1.45), 0, 0.14, TRIM); A.face('plain_', ring(1.2), [], 0.16, '#f7f5ee'); for (let i = 0; i < 12; i++) A.at(0, 0, 0.17, 0, () => { const t = i / 6 * Math.PI, x = Math.sin(t) * 1, y = Math.cos(t) * 1; A.box('plain_', x - 0.05, y - 0.05, 0, x + 0.05, y + 0.05, 0.02, '#22252a'); }); A.box('plain_', -0.05, 0, 0.17, 0.05, 0.85, 0.21, '#22252a'); A.box('plain_', 0, -0.05, 0.17, 0.6, 0.05, 0.21, '#22252a'); });
      for (let i = 0; i < 5; i++) A.box('trim', -H - 0.3 + i * (S + 0.6 - 0.7) / 4, 22, -0.2, -H + 0.4 + i * (S + 0.6 - 0.7) / 4, 23, 0.3, TRIM);
    }));
    const sq = [[-H, -H], [H, -H], [H, H], [-H, H]]; for (const y of [5.6, 11, 15.9]) A.cornice('trim', sq, y, 0.45, 0.3, TRIM); A.cornice('trim', sq, 20.4, 0.9, 0.5, TRIM, { dentils: 0.6 }); A.box('stone', -H - 0.3, 21.2, -H - 0.3, H + 0.3, 22, H + 0.3, STONE);
  });
}

/** A loose bronze figure in a long coat and a tarboosh, on a tapering pale plinth. */
function statue(A, w, [x, z]) {
  A.at(x, 0, z, Math.atan2(1, 0.2), () => {
    A.cbox('trim', 0, 0, 0, 5, 0.5, 5, TRIM); A.lathe('trim', [[1.75, 0.5], [1.15, 4.6], [1.4, 4.7], [1.4, 4.95], [0, 4.95]], 4, TRIM, { phase: Math.PI / 4, smooth: false });
    A.at(0, 4.95, 0, 0, () => { for (const s of [-1, 1]) { A.at(s * 0.2, 0, s * 0.08, 0, () => A.lathe('metal', [[0.2, 0], [0.17, 0.3], [0.21, 1.3]], 8, BRONZE)); A.at(s * 0.56, 0, 0.04, 0, () => A.lathe('metal', [[0, 1.05], [0.1, 1.1], [0.12, 1.6], [0.17, 2.25], [0, 2.42]], 8, BRONZE)); } A.lathe('metal', [[0.52, 0.95], [0.47, 1.4], [0.5, 1.9], [0.46, 2.25], [0.18, 2.48], [0.15, 2.6]], 12, BRONZE); A.lathe('metal', [[0.12, 2.55], [0.24, 2.7], [0.26, 2.88], [0.22, 3.02], [0.25, 3.03], [0.2, 3.34], [0, 3.35]], 12, BRONZE); });
  });
  const c = [[-2.5, -2.5], [2.5, -2.5], [2.5, 2.5], [-2.5, 2.5]].map(([a, b]) => [x + a, z + b]); for (let i = 0; i < 4; i++) w.walls.add(c[i], c[(i + 1) % 4], 5, { prop: true });
}
