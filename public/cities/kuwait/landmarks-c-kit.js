// Tools for the towers of landmarks-c: curved skins, three small painted patterns, plain lettering.
import * as THREE from 'three';
import { Arch } from '../../landmarks/arch.js';

/** One pattern is four bays wide and four floors high, painted light: the colour of a tower comes from its own tint. */
const paint = (draw) => { const c = document.createElement('canvas'); c.width = c.height = 128; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
const grey = (v) => `rgb(${v | 0},${v | 0},${v | 0})`, draw01 = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const PATTERN = {
  // Panes with a line at every floor and thin posts.
  pane: (g) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { g.fillStyle = grey(176 + 34 * draw01(i + j * 9)); g.fillRect(i * 16, j * 32, 16, 32); } g.fillStyle = grey(150); for (let j = 0; j < 4; j++) g.fillRect(0, j * 32, 128, 7); g.fillStyle = grey(238); for (let j = 0; j < 4; j++) g.fillRect(0, j * 32 + 6, 128, 2); g.fillStyle = 'rgba(235,240,242,.5)'; for (let i = 0; i < 8; i++) g.fillRect(i * 16, 0, 1, 128); },
  // A grid of light bars, as on the flat sides of Al Tijaria.
  grid: (g) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.fillStyle = grey(120 + 40 * draw01(i * 3 + j * 7)); g.fillRect(i * 32, j * 32, 32, 32); } g.fillStyle = grey(245); for (let j = 0; j < 4; j++) { g.fillRect(0, j * 32, 128, 3); g.fillRect(0, j * 32 + 10, 128, 1); } for (let i = 0; i < 4; i++) g.fillRect(i * 32, 0, 2, 128); },
  // Silvery panes in a thin grid, a few of them lighter and higher than the rest: the shell of the Al Hamra mall.
  brick: (g) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.fillStyle = grey(158 + 22 * draw01(i * 5 + j * 11)); g.fillRect(i * 32, j * 32, 32, 32); } g.fillStyle = grey(226); for (const [x, y, w, h] of [[0, 0, 32, 20], [64, 32, 32, 32], [32, 70, 32, 26], [96, 96, 32, 18]]) g.fillRect(x, y, w, h); g.fillStyle = grey(118); for (let j = 0; j < 8; j++) g.fillRect(0, j * 16, 128, j % 2 ? 1 : 2); for (let i = 0; i < 4; i++) g.fillRect(i * 32, 0, 2, 128); },
};
let made = null;
/** The materials of this file, made once and kept. */
export const mine = () => made ||= Object.fromEntries([['pane', 0.16, 0.62], ['grid', 0.2, 0.6], ['brick', 0.18, 0.55]].map(([n, roughness, metalness]) => [n, new THREE.MeshStandardMaterial({ map: paint(PATTERN[n]), vertexColors: true, roughness, metalness })]));
export const BAY = 6, FLOOR = 16; // metres of one pattern

/** A new Arch that knows our own patterns as well. Call done() at the end. */
export function kit(ctx) { const A = new Arch(); return { A, done: () => A.build(ctx.scene, { ...ctx.mats, ...mine() }) }; }
export const drain = (it) => { for (const _ of it); };

/**
 * A smooth skin through a net of points: P[row][column] = [x, y, z], rows from bottom to top, columns from left to right as seen from outside.
 * u gives the metres along a row (else the length of the middle row). `lone`: columns with a sharp edge.
 */
export function* skin(A, mat, P, tint, { u = null, bay = BAY, floor = FLOOR, lone = [], back = false, colour = null } = {}) {
  const R = P.length, C = P[0].length, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], sharp = new Set([0, C - 1, ...lone]); let n = 0;
  if (!u) { u = [0]; const m = P[R >> 1]; for (let i = 1; i < C; i++) u.push(u[i - 1] + Math.hypot(...sub(m[i], m[i - 1]))); }
  const normal = (k, i, side) => { // side -1: belongs to the piece left of column i
    let a = i - 1, b = i + 1; if (sharp.has(i)) side < 0 ? b = i : a = i; a = Math.max(0, a); b = Math.min(C - 1, b); if (Math.hypot(...sub(P[k][b], P[k][a])) < 1e-6) { a = Math.max(0, a - 2); b = Math.min(C - 1, b + 2); }
    const s = sub(P[k][b], P[k][a]), t = sub(P[Math.min(R - 1, k + 1)][i], P[Math.max(0, k - 1)][i]), v = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]], l = Math.hypot(...v); return l > 1e-9 ? v.map((q) => q / l) : [0, 0, 1];
  };
  for (let k = 0; k + 1 < R; k++) for (let i = 0; i + 1 < C; i++) {
    const a = P[k][i], b = P[k][i + 1], c = P[k + 1][i + 1], d = P[k + 1][i], q = (p, j) => [(Array.isArray(u[0]) ? u[k][j] : u[j]) / bay, p[1] / floor], t = colour ? colour(k, i) : tint, N = [normal(k, i, 1), normal(k, i + 1, -1), normal(k + 1, i + 1, -1), normal(k + 1, i, 1)];
    if (back) A.quad(mat, b, a, d, c, t, [N[1], N[0], N[3], N[2]].map((m) => m.map((x) => -x)), [q(b, i + 1), q(a, i), q(d, i), q(c, i + 1)]); else A.quad(mat, a, b, c, d, t, N, [q(a, i), q(b, i + 1), q(c, i + 1), q(d, i)]);
    if (++n % 90 === 0) yield;
  }
}
/** Lid over a ring that runs counter-clockwise seen from above; the middle may be higher or lower. */
export function lid(A, mat, ring, mid, tint, closed = true) { for (let i = 0; i + (closed ? 0 : 1) < ring.length; i++) A.tri(mat, ring[i], ring[(i + 1) % ring.length], mid, tint); }
/** The outline d metres further in (d < 0: out). Points [x, z] in any direction. */
export function inset(pts, d) {
  let a = 0; const n = pts.length; for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; } const s = a > 0 ? 1 : -1;
  return pts.map((p, i) => { const o = pts[(i + n - 1) % n], q = pts[(i + 1) % n], e = [p[0] - o[0], p[1] - o[1]], f = [q[0] - p[0], q[1] - p[1]], le = Math.hypot(...e), lf = Math.hypot(...f), m = [-e[1] / le * s, e[0] / le * s], k = [-f[1] / lf * s, f[0] / lf * s], w = d / Math.max(0.35, 1 + m[0] * k[0] + m[1] * k[1]); return [p[0] + (m[0] + k[0]) * w, p[1] + (m[1] + k[1]) * w]; });
}
/** Counter-clockwise seen from above (left to right as seen from outside). */
export const round = (pts) => { let a = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; }); return a > 0 ? pts.slice().reverse() : pts; };
/** Upright walls round an outline, and its roof. */
export function* block(A, mat, pts, y0, y1, tint, { roof = 'roof', roofTint = '#b9b2a4', bay = BAY, floor = FLOOR } = {}) {
  const r = round(pts); let s = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); A.quad(mat, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], tint, null, mine()[mat] ? [[s / bay, y0 / floor], [(s + l) / bay, y0 / floor], [(s + l) / bay, y1 / floor], [s / bay, y1 / floor]] : null); s += l; } yield;
  if (roof) A.turned(() => A.face(roof, r.map((p) => [p[0], -p[1]]), [], y1, roofTint));
}
/** Solid sides along an outline in world metres. */
export const fence = (wall, pts, h, x = 0, z = 0) => pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; wall([p[0] + x, p[1] + z], [q[0] + x, q[1] + z], h); });

/** A board with plain lettering, w by h metres, in the xy plane of the frame. ink on ground; ground null: letters only. */
const boards = new Map();
export function board(A, ctx, key, w, h, lines, ink, ground = null) {
  let m = boards.get(key); if (!m) { const c = document.createElement('canvas'); c.width = 512; c.height = Math.max(32, Math.round(512 * h / w / 16) * 16); const g = c.getContext('2d'); if (ground) { g.fillStyle = ground; g.fillRect(0, 0, c.width, c.height); } g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [text, y, size, rtl] of lines) { g.direction = rtl ? 'rtl' : 'ltr'; g.font = `${rtl ? 700 : 600} ${size * c.height}px ${rtl ? '"Geeza Pro", "Noto Naskh Arabic", Tahoma' : 'Helvetica, Arial'}, sans-serif`; g.fillText(text, 256, y * c.height, 490); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, transparent: !ground, alphaTest: ground ? 0 : 0.4 }); boards.set(key, m); }
  const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.applyMatrix4(A.m); ctx.scene.add(q); return q;
}
