// Souq Sharq (1998): the long mall on the old waterfront with seven pairs of wind towers, arcades and galleries towards the marina, and the fish market next to it.
// Walls stand on the outline of the map. Two service roads run through the building under the cinema: that part stands on pillars.
import * as THREE from 'three';
import { sides, flat } from '../../wide/landmarks/raouche-kit.js';

const TAN = '#dcc194', CREAM = '#efe5cd', PALE = '#f3ead6', ROOF = '#cbbd9e';
export const LL = (x, z) => [29.3759 - z / 111320, 47.9775 + x / (111320 * Math.cos(29.3759 * Math.PI / 180))];

// ---------- lettering: one small picture for all signs of this file ----------
let ink = null;
function signs() {
  if (ink) return ink; const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
  [['سوق شرق', 'Souq Sharq', '#6d2333', '#f4ead8'], ['سوق السمك', 'Fish Market', '#2c5a72', '#f4f1e6']].forEach(([a, b, bg, fg], i) => { g.fillStyle = bg; g.fillRect(0, i * 128, 512, 128); g.fillStyle = fg; g.direction = 'rtl'; g.font = '600 58px "Geeza Pro", "Noto Naskh Arabic", Arial, sans-serif'; g.fillText(a, 256, i * 128 + 42, 480); g.direction = 'ltr'; g.font = '500 38px Georgia, serif'; g.fillText(b, 256, i * 128 + 98, 480); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (ink = new THREE.MeshStandardMaterial({ map: t, roughness: 0.75 }));
}
/** A board with line k, w metres wide, in the present frame of A. */
function board(A, ctx, k, x, y, z, w) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), signs()), u = m.geometry.attributes.uv; for (let i = 0; i < 4; i++) u.setY(i, (1 - k + u.getY(i)) / 2); m.applyMatrix4(A.m.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z))); ctx.scene.add(m); }

/** A flat arch, as all over this building: counter-clockwise from bottom left. */
const low = (x, y, w, h, rise = w * 0.22, n = 6) => { const r = (w * w / 4 + rise * rise) / (2 * rise), cy = y + h - r, a = Math.asin(w / 2 / r), p = [[x - w / 2, y], [x + w / 2, y]]; for (let i = 0; i <= n; i++) { const t = a - 2 * a * i / n; p.push([x + Math.sin(t) * r, cy + Math.cos(t) * r]); } return p; };
const box4 = (x, y, w, h) => [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x - w / 2, y + h]];
/** An opening with its reveal, its back and a flat frame round it. */
function hole(A, p, deep, fill, tint, frame, wall = TAN, grow = 0.34) {
  A.band('trim', p, 0, -deep, wall, false); A.face(fill, p, [], -deep, tint); if (!frame) return; let x = 0, y = 1e9, t = -1e9; for (const q of p) { x += q[0] / p.length; y = Math.min(y, q[1]); t = Math.max(t, q[1]); } const w = Math.max(...p.map((q) => q[0])) - Math.min(...p.map((q) => q[0])), mx = (Math.max(...p.map((q) => q[0])) + Math.min(...p.map((q) => q[0]))) / 2;
  const o = p.map((q) => [mx + (q[0] - mx) * (w + 2 * grow) / w, q[1] <= y + 0.01 ? y : q[1] + grow]); for (let i = 1; i < p.length; i++) { const j = (i + 1) % p.length; A.quad('trim_', [o[i][0], o[i][1], 0.1], [o[j][0], o[j][1], 0.1], [p[j][0], p[j][1], 0.1], [p[i][0], p[i][1], 0.1], frame); A.quad('trim_', [o[j][0], o[j][1], 0.1], [o[i][0], o[i][1], 0.1], [o[i][0], o[i][1], 0], [o[j][0], o[j][1], 0], frame); }
}
/** Carved screen: a pale grid before a dark ground. */
function screen(A, x, y, w, h, z = -0.18) { const n = Math.max(2, Math.round(w / 0.45)), m = Math.max(2, Math.round(h / 0.45)); for (let i = 1; i < n; i++) A.quad('trim_', [x - w / 2 + w * i / n - 0.05, y, z], [x - w / 2 + w * i / n + 0.05, y, z], [x - w / 2 + w * i / n + 0.05, y + h, z], [x - w / 2 + w * i / n - 0.05, y + h, z], CREAM); for (let i = 1; i < m; i++) A.quad('trim_', [x - w / 2, y + h * i / m - 0.05, z], [x + w / 2, y + h * i / m - 0.05, z], [x + w / 2, y + h * i / m + 0.05, z], [x - w / 2, y + h * i / m + 0.05, z], CREAM); }
const cap = (A, L, y, h, out, tint = CREAM) => A.box('trim', -out * 0.7, y, -0.4, L + out * 0.7, y + h, out, tint);

/** One front, two storeys high. sea: arcade below and a gallery with columns above; land: closed walls with arches and screens. y0: where it starts (over the passage only the upper storey). */
function front(A, L, k, sea, H, from = 0) {
  const n = Math.max(1, Math.round(L / 7.6)), w = L / n; if (from) { A.quad('trim', [0, from, 0], [L, from, 0], [L, H, 0], [0, H, 0], TAN); }
  else if (L < 4) { A.quad('trim', [0, 0, 0], [L, 0, 0], [L, H, 0], [0, H, 0], TAN); }
  else for (let i = 0; i < n; i++) A.at(i * w, 0, 0, 0, () => {
    const c = w / 2, v = (i * 7 + k * 3) % 5, arch = low(c, 0, Math.min(5.2, w * 0.72), 4.2), up = sea ? null : box4(c, 6.6, w * 0.66, 2.1);
    if (sea) {
      A.face('trim', [[0, 0], [w, 0], [w, 5.6], [0, 5.6]], [arch], 0, TAN); hole(A, arch, 2.6, i % 3 === 2 ? 'dark' : 'glass', i % 3 === 2 ? '#8a6f55' : '#c9d2d4', CREAM);
      A.quad('trim', [0, 5.6, 0], [w, 5.6, 0], [w, 5.6, -2.8], [0, 5.6, -2.8], PALE); A.quad('glass', [0, 5.6, -2.8], [w, 5.6, -2.8], [w, 9.2, -2.8], [0, 9.2, -2.8], '#c2ccce'); A.quad('trim', [0, 9.2, -2.8], [w, 9.2, -2.8], [w, 9.2, 0], [0, 9.2, 0], PALE); A.quad('trim', [0, 9.2, 0], [w, 9.2, 0], [w, H, 0], [0, H, 0], TAN);
      for (const x of [0.32, 1.05, w / 2]) A.box('trim', x - 0.2, 5.6, -0.55, x + 0.2, 9.2, -0.15, PALE, false); A.box('iron_', 0, 6.55, -0.32, w, 6.65, -0.24, '#7a4a3c'); for (let q = 0.4; q < w; q += 0.6) A.quad('iron_', [q - 0.02, 5.6, -0.26], [q + 0.02, 5.6, -0.26], [q + 0.02, 6.6, -0.26], [q - 0.02, 6.6, -0.26], '#7a4a3c');
    } else {
      A.face('trim', [[0, 0], [w, 0], [w, H], [0, H]], [arch, up], 0, TAN); hole(A, arch, 0.55, v === 1 ? 'glass' : v === 3 ? 'dark' : 'trim', v === 1 ? '#c9d2d4' : v === 3 ? '#8a6f55' : '#d8bf92', CREAM); hole(A, up, 0.45, 'dark', '#fff', CREAM); for (const x of [-1, 0, 1]) screen(A, c + x * w * 0.22, 6.6, w * 0.2, 2.1);
    }
    A.box('trim', -0.35, 0, -0.1, 0.35, 5.2, 0.22, CREAM, false); A.box('stone', -0.5, 0, -0.1, 0.5, 1.1, 0.36, PALE, false);
  });
  if (!from) { A.box('trim', 0, 5.15, -0.1, L, 5.6, 0.32, CREAM); A.quad('stone_', [0, 0, 0.06], [L, 0, 0.06], [L, 0.01, 0.06], [0, 0.01, 0.06], PALE); }
  A.box('trim', 0, H - 1.3, -0.1, L, H - 1, 0.14, CREAM); cap(A, L, H - 0.55, 0.55, 0.65);
}

/** A wind tower on its outline: closed below, tall slots on all four sides above, a wide flat cap. */
function windTower(A, p, y, H = 18.4) {
  sides(A, p, y, (L) => {
    A.quad('trim', [0, 0, 0], [L, 0, 0], [L, 12.4, 0], [0, 12.4, 0], TAN); A.box('stone', -0.12, 0, -0.1, L + 0.12, 1.2, 0.14, PALE, false);
    for (const x of [L * 0.3, L * 0.7]) { A.quad('dark', [x - 0.8, 8.2, 0.03], [x + 0.8, 8.2, 0.03], [x + 0.8, 10.4, 0.03], [x - 0.8, 10.4, 0.03], '#fff'); screen(A, x, 8.2, 1.6, 2.2, 0.1); A.box('trim_', x - 1, 10.4, 0, x + 1, 10.6, 0.16, CREAM); A.box('trim_', x - 1, 8, 0, x + 1, 8.2, 0.16, CREAM); }
    A.box('trim', -0.14, 12.2, -0.3, L + 0.14, 12.65, 0.16, CREAM); A.quad('dark', [0.6, 12.6, -1.1], [L - 0.6, 12.6, -1.1], [L - 0.6, 17.2, -1.1], [0.6, 17.2, -1.1], '#5a4632');
    const n = 5; for (let i = 0; i <= n; i++) { const x = 0.55 + (L - 1.1) * i / n, r = i === 0 || i === n ? 0.62 : 0.24; A.box('trim', x - r, 12.6, -0.9, x + r, 17.2, 0.02, i === 0 || i === n ? TAN : CREAM, false); }
    A.box('trim', 0, 16.6, -0.9, L, 17.3, 0.04, TAN); A.box('trim', -0.35, 17.3, -0.5, L + 0.35, 17.65, 0.35, CREAM); A.box('trim', -0.95, 17.65, -0.8, L + 0.95, H - 0.25, 0.95, CREAM);
  });
  const c = [0, 1].map((k) => (p[0][k] + p[1][k] + p[2][k] + p[3][k]) / 4), o = p.map((q) => q.map((v, k) => c[k] + (v - c[k]) * 1.18)); flat(A, 'trim', o, y + H - 0.26, ROOF); sides(A, o, y + H - 0.26, (L) => { A.tri('trim', [0, 0, 0], [L, 0, 0], [L / 2, 1.1, -L * 0.42], CREAM); });
}

const MALL = 378053187, TOWERS = [[378053188, 378053189], [378053200, 378053199], [378053190, 378053191], [378053192, 378053193], [378053196, 378053194], [378053198, 378053197], [378053201, 378053202]];
const PASS = [[[320, -1533], [327, -1539], [334, -1544], [342, -1551], [355, -1561], [366, -1570]], [[298, -1569], [307, -1564], [313, -1563], [324, -1570], [334, -1576], [348, -1588], [352, -1591]], [[337, -1540], [334, -1544], [326, -1557], [319, -1567]], [[359, -1556], [349, -1570], [342, -1579]]]; // two roads and two footways of the map
const awayFrom = (x, z, l) => { let d = 1e9; for (let i = 0; i + 1 < l.length; i++) { const a = l[i], u = l[i + 1][0] - a[0], v = l[i + 1][1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v))); d = Math.min(d, Math.hypot(x - a[0] - u * t, z - a[1] - v * t)); } return d; };
const deepIn = (x, z, l, r) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const a = l[i], b = l[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c && awayFrom(x, z, [...l, l[0]]) > r; };
const nearest = (l, p) => { let b = 0, d = 1e9; l.forEach((q, i) => { const e = Math.hypot(q[0] - p[0], q[1] - p[1]); if (e < d) { d = e; b = i; } }); return b; };

function* mall(A, ctx) {
  const b = ctx.buildings.get(MALL); if (!b) return; const y = ctx.y, H = 11.2, top = 14.2; let r = b.pts.slice(); // the wing over the roads lies between these two corners
  let p = nearest(r, [368.5, -1559.8]), q = nearest(r, [324.3, -1533.5]); if (p > q) { r.reverse(); p = r.length - 1 - p; q = r.length - 1 - q; if (p > q) [p, q] = [q, p]; }
  const wing = r.slice(p, q + 1), P0 = r[q], P1 = r[p], len = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]), e = [(P1[0] - P0[0]) / len, (P1[1] - P0[1]) / len], o = [e[1], -e[0]], at = (s, t) => [P0[0] + e[0] * s + o[0] * t, P0[1] + e[1] * s + o[1] * t]; // s along the seam, t away from the mall
  const body = [...r.slice(0, p), at(len + 0.2, -3), at(0, -3), ...r.slice(q + 1)];
  // The map's outline would close the roads: its walls make way for our own.
  for (const t of ctx.wide.tiles.values()) { const l = t.walls.filter((s) => s.owner?.id === MALL); if (l.length) { t.walls = t.walls.filter((s) => !l.includes(s)); ctx.w.walls.drop(l); } }
  const solid = (l, h) => l.forEach((a, i) => ctx.wall(a, l[(i + 1) % l.length], h));
  let work = []; sides(A, body, y, (L, i) => work.push([A.m, L, i])); // one front at a time, with a pause between
  const draw = function* (list, fn) { let c = 0; for (const [m, L, i] of list) { const old = A.m; A.m = m; fn(L, i); A.m = old; if ((c += L) > 22) { c = 0; yield; } } }, facing = (m) => { const v = m.elements; return v[8] * (430 - v[12]) + v[10] * (-1390 - v[14]) > 0 && v[14] > -1562; };
  for (const w of work) w.push(facing(w[0])); yield* draw(work, (L, i) => front(A, L, i, work[i]?.[3] ?? false, H)); flat(A, 'trim', body, y + H - 0.5, ROOF); solid(body, H); yield;
  for (let i = 0, n = 0; i < 900 && n < 34; i++) { const x = 200 + (i * 73.7) % 345, z = -1610 + (i * 41.3) % 300; if (!deepIn(x, z, body, 9)) continue; n++; const k = 1.2 + (i % 5) * 0.4; A.at(x, y + H - 0.5, z, 0.45, () => { A.cbox('metal', 0, 0, 0, k * 2.2, 1.1 + (i % 3) * 0.4, k * 1.4, '#c9c5ba'); if (i % 2) A.cbox('trim_', k * 2.4, 0, 0, 1.2, 0.8, 5, '#d3cbb8'); }); } // cooling plant on the roof
  yield;
  // the cinema wing: closed on the far side of the roads, on pillars above them
  const deep = 45.5, back = [at(len - 2, deep), ...wing.slice(2, -2), at(-5.5, deep)].filter((v, i, l) => { const t = (v[0] - P0[0]) * o[0] + (v[1] - P0[1]) * o[1]; return t > deep - 0.5 || i === 0 || i === l.length - 1; });
  work = []; sides(A, back, y, (L, i) => work.push([A.m, L, i])); yield* draw(work, (L, i) => front(A, L, i, false, 11.2)); solid(back, top); yield;
  const over = [...wing]; sides(A, over, y, (L) => { front(A, L, 0, false, top, 5.2); A.box('trim', 0, 5, -0.4, L, 5.7, 0.28, CREAM); const n = Math.max(1, Math.round(L / 6)); for (let i = 0; i < n; i++) { const x = (i + 0.5) * L / n; if (L > 5) { A.quad('dark', [x - 1.6, 11, 0.02], [x + 1.6, 11, 0.02], [x + 1.6, 12, 0.02], [x - 1.6, 12, 0.02], '#6b5a45'); screen(A, x, 11, 3.2, 1, 0.06); } A.box('trim', x - L / n / 2 - 0.2, 5.7, 0, x - L / n / 2 + 0.2, top - 1.3, 0.16, CREAM, false); } });
  flat(A, 'trim', over, y + top - 0.5, ROOF); yield;
  { const c = over, V = c.map((v) => new THREE.Vector2(v[0], v[1])); for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(V, [])) { const f = [c[i], c[j], c[k]], a = (f[1][0] - f[0][0]) * (f[2][1] - f[0][1]) - (f[1][1] - f[0][1]) * (f[2][0] - f[0][0]), g = a > 0 ? f : [f[0], f[2], f[1]]; A.tri('trim', ...g.map((v) => [v[0], y + 5.1, v[1]]), PALE); } } // the ceiling, seen from below
  for (let s = 1.5; s < len; s += 7.8) for (const t of [10.5, 15, 25.5, 43.5]) { // pillars, never in a lane or on a crossing
    const [x, z] = at(s, t); if (awayFrom(x, z, PASS[0]) < 4.6 || awayFrom(x, z, PASS[1]) < 4.6 || awayFrom(x, z, PASS[2]) < 2.4 || awayFrom(x, z, PASS[3]) < 2.4) continue;
    A.at(x, y, z, Math.atan2(-e[1], e[0]), () => { A.cbox('stone', 0, 0, 0, 1.3, 1.2, 1.3, PALE); A.cbox('trim', 0, 1.2, 0, 1, 3.2, 1, CREAM); A.cbox('trim', 0, 4.4, 0, 1.5, 0.7, 1.5, PALE); }); solid([at(s - 0.6, t - 0.6), at(s + 0.6, t - 0.6), at(s + 0.6, t + 0.6), at(s - 0.6, t + 0.6)], 5);
  }
  for (let s = 5; s < len - 2; s += 7.8) A.at(...((v) => [v[0], y, v[1]])(at(s, 22)), Math.atan2(-e[1], e[0]), () => A.box('trim_', -0.3, 4.7, -22, 0.3, 5.12, 23, PALE)); // beams across the ceiling
  yield;
  // seven pairs of wind towers with a gate between the two
  const mid = [370, -1505]; for (const [k, pair] of TOWERS.entries()) {
    const c = []; for (const id of pair) { const t = ctx.buildings.get(id); if (!t) continue; windTower(A, t.pts, y); c.push([0, 1].map((k) => t.pts.reduce((a, v) => a + v[k], 0) / t.pts.length)); yield; } if (c.length < 2) continue;
    const m = [(c[0][0] + c[1][0]) / 2, (c[0][1] + c[1][1]) / 2], d = Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]), u = [(c[1][0] - c[0][0]) / d, (c[1][1] - c[0][1]) / d]; let v = [-u[1], u[0]]; if (v[0] * (m[0] - mid[0]) + v[1] * (m[1] - mid[1]) < 0) v = [-v[0], -v[1]];
    if (k === 0 && v[0] < 0) v = [-v[0], -v[1]]; const w = Math.max(5.2, d - 6), g = low(0, 0, Math.min(4.6, w * 0.8), 7.6, 1);
    for (const f of k === 1 ? [1] : [1, -1]) A.at(m[0] + v[0] * f * 4.2, y, m[1] + v[1] * f * 4.2, Math.atan2(v[0] * f, v[1] * f), () => { A.face('trim', [[-w / 2, 0], [w / 2, 0], [w / 2, 12], [-w / 2, 12]], [g], 0, TAN); hole(A, g, 1.2, 'glass', '#9fa8aa', CREAM); for (const x of [-1.1, 1.1]) A.box('frame_', x - 0.05, 0, -1.2, x + 0.05, 7, -1.1, '#5b4636'); A.box('frame_', -2.3, 2.9, -1.2, 2.3, 3.05, -1.1, '#5b4636'); A.box('trim', -w / 2, 11.6, -0.3, w / 2, 12.2, 0.3, CREAM); if (k % 2 === 0) board(A, ctx, 0, 0, 9.9, 0.12, 4.4); });
    flat(A, 'trim', [[m[0] + u[0] * w / 2 + v[0] * 4.2, m[1] + u[1] * w / 2 + v[1] * 4.2], [m[0] - u[0] * w / 2 + v[0] * 4.2, m[1] - u[1] * w / 2 + v[1] * 4.2], [m[0] - u[0] * w / 2 - v[0] * 4.2, m[1] - u[1] * w / 2 - v[1] * 4.2], [m[0] + u[0] * w / 2 - v[0] * 4.2, m[1] + u[1] * w / 2 - v[1] * 4.2]], y + 12, ROOF); yield;
  }
}

// ---------- the fish market: one large hall in the same colours, a line of small windows high up, slanted walls at the corners, a porch on each street side ----------
const FISH = 378053371;
function* market(A, ctx) {
  const b = ctx.buildings.get(FISH); if (!b) return; const y = ctx.y, H = 9.6, work = []; sides(A, b.pts, y, (L, i) => work.push([A.m, L, i])); const old = A.m;
  for (const [m, L] of work) {
    A.m = m; const n = Math.round(L / 6.2), w = L / n; A.quad('trim', [0, 0, 0], [L, 0, 0], [L, H, 0], [0, H, 0], TAN); A.box('stone', 0, 0, -0.1, L, 1.1, 0.16, PALE, false);
    for (let i = 0; i < n; i++) { const c = (i + 0.5) * w; A.quad('glass', [c - w * 0.4, 6.2, 0.03], [c + w * 0.4, 6.2, 0.03], [c + w * 0.4, 7.9, 0.03], [c - w * 0.4, 7.9, 0.03], '#aab4b6'); for (const x of [-0.4, -0.13, 0.13, 0.4]) A.box('trim_', c + x * w - 0.12, 6.2, 0, c + x * w + 0.12, 7.9, 0.22, CREAM, false); A.box('trim', i * w - 0.3, 0, 0, i * w + 0.3, H - 0.6, 0.3, CREAM, false); if (Math.abs(c - L / 2) > 9 && i % 2) { const g = box4(c, 1.6, 2.4, 2.4); A.face('dark', g, [], 0.03, '#fff'); screen(A, c, 1.6, 2.4, 2.4, 0.08); } }
    A.box('trim_', 0, 5.9, 0, L, 6.2, 0.4, CREAM); A.box('trim_', 0, 7.9, 0, L, 8.2, 0.4, CREAM); cap(A, L, H - 0.5, 0.5, 0.6);
    for (const x of [0, L - 5]) { A.quad('stone', [x, 0, 1.6], [x + 5, 0, 1.6], [x + 5, H + 1.2, 0.4], [x, H + 1.2, 0.4], CREAM); A.quad('stone', [x + 5, 0, 1.6], [x + 5, 0, 0], [x + 5, H + 1.2, 0], [x + 5, H + 1.2, 0.4], CREAM); A.quad('stone', [x, 0, 0], [x, 0, 1.6], [x, H + 1.2, 0.4], [x, H + 1.2, 0], CREAM); A.box('trim', x - 0.2, H + 1, -1.4, x + 5.2, H + 1.5, 0.7, PALE); A.box('trim', x, H - 0.6, -1.2, x + 5, H + 1, 0, TAN); }
    A.at(L / 2, 0, 0, 0, () => { for (const x of [-6.4, -2.4, 2.4, 6.4]) { A.cbox('stone', x, 0, 4.6, 1.1, 1.1, 1.1, PALE); A.cbox('trim', x, 1.1, 4.6, 0.8, 3, 0.8, CREAM); } A.box('trim', -7.6, 4.1, 0, 7.6, 5, 5.6, CREAM); A.box('trim', -8, 5, 0, 8, 5.35, 6, PALE); A.quad('glass', [-2, 0, 0.18], [2, 0, 0.18], [2, 3, 0.18], [-2, 3, 0.18], '#8d989a'); A.box('frame_', -0.05, 0, 0.18, 0.05, 3, 0.24, '#5b4636'); board(A, ctx, 1, 0, 4.55, 5.63, 3.4); }); A.m = old; yield;
  }
  flat(A, 'trim', b.pts, y + H - 0.4, ROOF); for (let i = 0; i < 4; i++) { const a = b.pts[i], c = b.pts[(i + 1) % 4]; ctx.wall(a, c, H); }
}
export const souq = { id: 'souq-sharq', name: 'Souq Sharq', at: LL(368, -1514), r: 30, replaces: [MALL, ...TOWERS.flat()], build: mall };
export const fish = { id: 'fish-market', name: 'Souq Sharq Fish Market', at: LL(146, -1196.5), r: 30, replaces: [FISH], build: market };
