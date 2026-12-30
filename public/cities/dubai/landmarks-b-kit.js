// What the towers of landmarks-b.js share: small painted pictures that repeat over a front, and walls that follow an outline from the map.
import * as THREE from 'three';
import { LITE } from '../../device.js';
import { onCity } from '../here.js';

const made = {}; onCity(() => { for (const k in made) { const m = made[k]; m.map?.dispose(); m.roughnessMap?.dispose(); m.dispose(); delete made[k]; } });
/** One picture: 128 x 128, `bays` wide and `floors` high. p(points or [x, y, w, h], colour, roughness, metal) paints a colour and how it shines. */
function facade(draw, extra) {
  const N = LITE ? 64 : 128, k = N / 128, make = () => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.scale(k, k); return [c, g]; }, [a, A] = make(), [b, B] = make();
  const p = (s, colour, rough = 0.6, metal = 0) => { A.fillStyle = colour; B.fillStyle = `rgb(0,${Math.round(rough * 255)},${Math.round(metal * 255)})`; for (const g of [A, B]) { if (typeof s[0] === 'number') g.fillRect(...s); else { g.beginPath(); s.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath(); g.fill(); } } };
  draw(p, A, B); const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }, r = tex(b);
  return new THREE.MeshStandardMaterial({ vertexColors: true, map: tex(a, true), roughnessMap: r, metalnessMap: r, roughness: 1, metalness: 1, ...extra });
}
const GLASS = [0.12, 0.62];
// name: [bays, floors, painter]
const FACES = {
  // Address Downtown: white panels with a nearly square window each
  punch: [2, 2, (p) => { p([0, 0, 128, 128], '#eceeee', 0.5); for (const x of [0, 64]) for (const y of [0, 64]) { p([x + 13, y + 12, 40, 38], '#b9bec0', 0.5); p([x + 15, y + 15, 38, 35], '#3f5261', ...GLASS); p([x + 33, y + 15, 2, 35], '#cfd4d5', 0.5); } }],
  // white rounded balconies over a dark recess
  balcony: [2, 2, (p) => { for (const y of [0, 64]) { p([0, y, 128, 64], '#33424d', 0.2, 0.4); for (const x of [0, 32, 64, 96]) p([x, y, 3, 38], '#8e979c', 0.5); p([0, y, 128, 5], '#8b9093', 0.7); p([0, y + 36, 128, 28], '#f0f1f0', 0.5); p([0, y + 36, 128, 3], '#a7adb0', 0.4, 0.5); } }],
  // Address Sky View: silver bands before blue grey glass, fine uprights, a balcony now and then
  sky: [4, 2, (p) => { p([0, 0, 128, 128], '#5d7384', ...GLASS); for (const y of [0, 64]) { p([64, y + 14, 32, 30], '#2f3c47', 0.35, 0.2); for (let x = 0; x < 128; x += 16) p([x, y, 2, 64], '#9aa6af', 0.4, 0.5); p([0, y + 42, 128, 22], '#b7c0c7', 0.38, 0.45); p([0, y + 40, 128, 3], '#e0e5e8', 0.35, 0.5); p([0, y + 62, 128, 2], '#5a656e', 0.6); } }],
  // Address Fountain Views, the two round towers: blue green glass, pale edges of the floors, balconies in stacks
  blue: [4, 2, (p) => { p([0, 0, 128, 128], '#587a8b', ...GLASS); for (const y of [0, 64]) { p([0, y + 10, 34, 34], '#2d3f4a', 0.3, 0.3); p([0, y + 40, 36, 20], '#a9c2cb', 0.16, 0.35); for (let x = 0; x < 128; x += 32) p([x, y, 2, 64], '#c6ced1', 0.45, 0.4); p([34, y, 3, 64], '#dfe4e4', 0.5); p([0, y + 58, 128, 6], '#d7dddd', 0.5); } }],
  // the square tower between them: dark, with white uprights from bottom to top
  ribs: [4, 2, (p) => { p([0, 0, 128, 128], '#2b343d', 0.16, 0.5); for (const y of [0, 64]) { p([0, y + 52, 128, 12], '#5a636b', 0.5, 0.2); p([64, y + 30, 64, 16], '#77828a', 0.25, 0.3); } p([0, 0, 7, 128], '#eceeed', 0.5); p([32, 0, 3, 128], '#aab1b5', 0.5); p([64, 0, 7, 128], '#eceeed', 0.5); p([96, 0, 3, 128], '#aab1b5', 0.5); }],
  // Address Residences Dubai Opera: near black, balcony fronts that jump up and down from bay to bay
  weave: [2, 2, (p) => { p([0, 0, 128, 128], '#181c20', 0.3, 0.3); for (const y of [-64, 0, 64, 128]) { p([[0, y + 40], [58, y + 26], [58, y + 42], [0, y + 56]], '#c4c6c3', 0.55); p([[64, y + 10], [122, y - 4], [122, y + 12], [64, y + 26]], '#c4c6c3', 0.55); p([[0, y + 56], [58, y + 42], [58, y + 48], [0, y + 62]], '#54595b', 0.7); p([[64, y + 26], [122, y + 12], [122, y + 18], [64, y + 32]], '#54595b', 0.7); p([12, y + 4, 30, 18], '#40525f', ...GLASS); p([76, y + 38, 30, 18], '#40525f', ...GLASS); } p([58, 0, 6, 128], '#30353a', 0.5); p([122, 0, 6, 128], '#30353a', 0.5); }],
  dark: [4, 2, (p) => { p([0, 0, 128, 128], '#2c3f52', 0.1, 0.7); for (const y of [0, 64]) p([0, y + 56, 128, 8], '#1c252e', 0.4, 0.3); for (let x = 0; x < 128; x += 32) p([x, 0, x ? 3 : 7, 128], x ? '#5b666f' : '#8d979e', 0.45, 0.5); }],
  // Burj Vista: pale stone grid with one tall window a field ...
  stone: [2, 2, (p) => { p([0, 0, 128, 128], '#ded8ca', 0.75); for (const x of [0, 64]) for (const y of [0, 64]) { p([x + 16, y + 7, 34, 50], '#a9a293', 0.8); p([x + 20, y + 10, 30, 47], '#46606f', ...GLASS); p([x + 20, y + 40, 30, 2], '#c8c2b4', 0.6); } }],
  // ... and on the broad sides slanting blue panes, one storey leaning left, the next right
  slant: [2, 2, (p) => { p([0, 0, 128, 128], '#233645', 0.25, 0.4); for (const [y, s, a] of [[0, 1, 0], [64, -1, 32]]) for (const x of [-64, 0, 64, 128]) { const q = x + a, d = 10 * s; p([[q + 4 + d, y + 6], [q + 40 + d, y + 6], [q + 40 - d, y + 50], [q + 4 - d, y + 50]], '#5e8ea6', 0.1, 0.6); p([[q + 4 - d, y + 36], [q + 40 - d, y + 36], [q + 40 - d, y + 52], [q + 4 - d, y + 52]], '#8fb4c2', 0.15, 0.45); p([[q + 40 + d, y + 6], [q + 45 + d, y + 6], [q + 45 - d, y + 52], [q + 40 - d, y + 52]], '#d5cfc0', 0.7); } p([0, 54, 128, 7], '#d9d3c4', 0.75); p([0, 118, 128, 7], '#d9d3c4', 0.75); }],
  // Dubai Opera: clear glass over a dark warm hall, uprights and cross bars of dark metal
  hall: [2, 4, (p) => { p([0, 0, 128, 128], '#36474a', 0.08, 0.5); for (let y = 0; y < 128; y += 32) { p([6, y + 4, 52, 22], y % 64 ? '#46483f' : '#3d5053', 0.1, 0.42); p([70, y + 4, 52, 22], y % 64 ? '#3b4f51' : '#43473f', 0.1, 0.42); p([0, y, 128, 3], '#23282a', 0.5, 0.4); } for (const x of [0, 64]) p([x, 0, 5, 128], '#1c2022', 0.45, 0.5); }],
  slats: [2, 4, (p) => { p([0, 0, 128, 128], '#2f4043', 0.1, 0.5); for (let y = 0; y < 128; y += 16) { p([0, y, 128, 7], '#4a4038', 0.6); p([0, y, 128, 1.5], '#7c6d5e', 0.6); } for (const x of [0, 64]) p([x, 0, 5, 128], '#1c2022', 0.45, 0.5); }],
  // the white star lattice on its back wall
  stars: [2, 4, (p, A, B) => { p([0, 0, 128, 128], '#2d3130', 0.4, 0.3); for (const [g, c] of [[A, '#e4e1d8'], [B, 'rgb(0,150,0)']]) { g.strokeStyle = c; g.lineWidth = 4.5; for (const [x, y, r] of [[64, 64, 40], [0, 0, 40], [128, 0, 40], [0, 128, 40], [128, 128, 40]]) for (let s = 0; s < 2; s++) { g.beginPath(); for (let i = 0; i < 16; i++) { const t = (i + s) * Math.PI / 8, q = (i % 2 ? 0.52 : 1.12) * r; g.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q); } g.closePath(); g.stroke(); } } }],
  louvre: [4, 1, (p) => { for (let x = 0; x < 128; x += 16) { p([x, 0, 16, 128], '#4a4540', 0.5, 0.4); p([x, 0, 9, 128], '#7d756b', 0.45, 0.45); p([x, 0, 2, 128], '#a89e91', 0.45, 0.45); } p([0, 124, 128, 4], '#3a3632', 0.6); }],
  // podium of Address Sky View: pale stone in long courses, dark slots between some of them
  courses: [1, 1, (p) => { p([0, 0, 128, 128], '#c3beb4', 0.8); for (let y = 0; y < 128; y += 16) p([0, y, 128, 1.5], '#9a958b', 0.85); for (const y of [34, 50, 66]) p([0, y, 128, 8], '#3b3d3e', 0.6); p([62, 0, 1.5, 128], '#a7a298', 0.85); }],
  // Coca-Cola Arena: unlike panels in greys and dark glass, broken by slanting lines
  arena: [2, 2, (p) => { const C = ['#aeb6bb', '#a3acb1', '#b9c0c3', '#99a3a9']; for (let i = -2; i < 8; i++) for (let j = 0; j < 4; j++) { const x = i * 21.33, y = j * 32, d = j % 2 ? 12 : -12, n = (((i + 6) % 6) * 7 + j * 5) % 11; p([[x, y], [x + 21, y], [x + 21 + d, y + 32], [x + d, y + 32]].map(([a, b]) => [a - (j % 2 ? 0 : -12), b]), n % 4 === 1 ? '#7b8891' : C[n % 4], n % 4 === 1 ? 0.2 : 0.36, 0.55); } for (let y = 0; y < 128; y += 32) p([0, y, 128, 1.5], '#59636a', 0.5, 0.4); }],
};
/** The materials for Arch.build: the painted ones and two plain metals. Made when first asked for, once a game. */
export const mine = (names) => { const out = {}; for (const n of names) out[n] = made[n] ||= n === 'shell' ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.1, side: THREE.DoubleSide }) : n === 'steel' ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.75 }) : facade(FACES[n][2]); return out; };
/** Draws the lists of `K` into the scene, with only the materials that were used. */
export const show = (K, ctx) => { const own = Object.keys(K.b).map((k) => k.replace(/_$/, '')).filter((n) => FACES[n] || n === 'shell' || n === 'steel'); K.build(ctx.scene, { ...ctx.mats, ...mine(own) }); };

/** An outline without doubled points, in the direction that has the outside on the right hand (see the frame of a wall in arch.js). */
export function ring(pts) { const r = pts.filter((p, i) => { const q = pts[(i + 1) % pts.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.2; }); let a = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; }); return a > 0 ? r.reverse() : r; }
export const inset = (r, d) => { const n = r.length, e = r.map((p, i) => { const q = r[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; }); return r.map((p, i) => { const a = e[(i + n - 1) % n], b = e[i], k = d / Math.max(0.5, 1 + a[0] * b[0] + a[1] * b[1]); return [p[0] - (a[0] + b[0]) * k, p[1] - (a[1] + b[1]) * k]; }); };
export const middle = (r) => [r.reduce((a, p) => a + p[0], 0) / r.length, r.reduce((a, p) => a + p[1], 0) / r.length];
/** n points at equal distances along a closed line, corners rounded off by that: for shapes with a changing plan. */
export function even(r, n) { const L = [0]; r.forEach((p, i) => { const q = r[(i + 1) % r.length]; L.push(L[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); }); const all = L.at(-1), out = []; for (let k = 0, i = 0; k < n; k++) { const s = k / n * all; while (L[i + 1] < s) i++; const t = (s - L[i]) / (L[i + 1] - L[i]), p = r[i], q = r[(i + 1) % r.length]; out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } return out; }
export const oval = (x, z, a, b, turn, n = 28) => ring(Array.from({ length: n }, (_, i) => { const t = i / n * 2 * Math.PI, u = Math.cos(t) * a, v = Math.sin(t) * b; return [x + u * Math.cos(turn) - v * Math.sin(turn), z + u * Math.sin(turn) + v * Math.cos(turn)]; }));
const F0 = (mat) => (FACES[mat.replace(/_$/, '')] || [1, 1])[1], at = (y, p) => (typeof y === 'function' ? y(p) : y);
/**
 * A wall along the outline `r` from y0 to y1 (numbers, or functions of a point). `to`: another outline with as many points for the upper edge.
 * bay and floor in metres; whole bays fit between two corners. `pick(i)`: another material for one piece, or null for none.
 */
export function skin(K, mat, r, y0, y1, { bay = 3.2, floor = 4, to = r, tint = '#fff', pick = null } = {}) {
  const n = r.length, e = r.map((p, i) => { const q = r[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l, l]; }), bend = (i) => { const a = e[(i + n - 1) % n], b = e[i]; return a[0] * b[0] + a[1] * b[1]; };
  const name = (i) => (pick ? pick(i) : mat), cut = (i) => bend(i) < 0.8 || name(i) !== name((i + n - 1) % n), g = Math.min(...r.map((p) => at(y0, p))), tall = Math.max(0.1, Math.max(...to.map((p) => at(y1, p))) - g), h = Math.max(1, Math.round(tall / floor)) / F0(mat) / tall; // one scale for the whole ring, or the storeys would jump under a sloping edge
  let first = 0; for (let i = 0; i < n; i++) if (cut(i)) { first = i; break; }
  for (let k = 0; k < n;) {
    let L = 0, m = k; do { L += e[(first + m) % n][2]; m++; } while (m < n && !cut((first + m) % n)); const face = name((first + k) % n), [B] = FACES[face?.replace(/_$/, '')] || [1, 1], fit = Math.max(1, Math.round(L / bay)) / L / B; let s = 0;
    for (; k < m; k++) {
      const i = (first + k) % n, j = (i + 1) % n, a = r[i], b = r[j], c = to[j], d = to[i], ya = at(y0, a), yb = at(y0, b), yc = at(y1, c), yd = at(y1, d), u = s * fit, v = (s + e[i][2]) * fit; s += e[i][2]; if (!face) continue;
      const soft = (h) => { if (bend(h) < 0.8) return [e[i][0], 0, e[i][1]]; const o = e[h === i ? (i + n - 1) % n : j]; return [(e[i][0] + o[0]) / 2, 0, (e[i][1] + o[1]) / 2]; }, na = soft(i), nb = soft(j), lean = (ya === yd ? 0 : ((d[0] - a[0]) * e[i][0] + (d[1] - a[1]) * e[i][1]) / (yd - ya)); na[1] = nb[1] = -lean;
      K.quad(face, [a[0], ya, a[1]], [b[0], yb, b[1]], [c[0], yc, c[1]], [d[0], yd, d[1]], tint, [na, nb, nb, na], [[u, (ya - g) * h], [v, (yb - g) * h], [v, (yc - g) * h], [u, (yd - g) * h]]);
    }
  }
}
/** A flat (or, with y as a function, gently bent) face inside an outline, seen from above or below. */
export function lid(K, mat, r, y, tint = '#fff', below = false) {
  const V = r.map((p) => new THREE.Vector2(p[0], p[1])); if (THREE.ShapeUtils.area(V) < 0) V.reverse(); // three wants this direction, and then a, c, b looks up
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(V, [])) { const q = (below ? [a, b, c] : [a, c, b]).map((i) => [V[i].x, at(y, [V[i].x, V[i].y]), V[i].y]); K.tri(mat, ...q, tint); }
}
/** A slab that stands out before the wall: front, top and underside, for the pieces that `pick` allows. */
export function ledge(K, mat, r, y, out, h, tint = '#fff', pick = null) {
  const o = inset(r, -out), n = r.length; for (let i = 0; i < n; i++) { if (pick && !pick(i)) continue; const j = (i + 1) % n, a = r[i], b = r[j], c = o[j], d = o[i], y0 = at(y, a), y1 = at(y, b), P = (p, v) => [p[0], v, p[1]];
    K.quad(mat, P(d, y0), P(c, y1), P(c, y1 + h), P(d, y0 + h), tint); K.quad(mat, P(d, y0 + h), P(c, y1 + h), P(b, y1 + h), P(a, y0 + h), tint); K.quad(mat, P(a, y0), P(b, y1), P(c, y1), P(d, y0), tint); }
}
/** A square bar from one point to another. */
export function bar(K, mat, a, b, w, tint = '#fff', d = w) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), f = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l], flat = Math.hypot(f[0], f[2]), s = flat > 0.05 ? [-f[2] / flat, 0, f[0] / flat] : [1, 0, 0], t = [s[1] * f[2] - s[2] * f[1], s[2] * f[0] - s[0] * f[2], s[0] * f[1] - s[1] * f[0]];
  const c = (p, i, k) => [p[0] + s[0] * i * w / 2 + t[0] * k * d / 2, p[1] + s[1] * i * w / 2 + t[1] * k * d / 2, p[2] + s[2] * i * w / 2 + t[2] * k * d / 2], Q = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (let i = 0; i < 4; i++) { const p = Q[i], q = Q[(i + 1) % 4]; K.quad(mat, c(a, ...p), c(b, ...p), c(b, ...q), c(a, ...q), tint); } K.quad(mat, ...Q.map((q) => c(b, ...q)).reverse(), tint);
}
/** Solid walls round an outline. */
export const fence = (ctx, r, h) => { for (let i = 0; i < r.length; i++) ctx.wall(r[i], r[(i + 1) % r.length], h); };
