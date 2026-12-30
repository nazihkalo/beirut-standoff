// Tools for the towers of Manama's harbour front: curved skins, ribs along a curve, and a few small repeating pictures of glass and panels.
import * as THREE from 'three';
import { Arch } from '../../landmarks/arch.js';
import { onCity } from '../here.js';

/** A smooth curve through points [[at, value], ...] that never overshoots them. */
export function curve(p) {
  const n = p.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
  return (x) => { if (x <= p[0][0]) return p[0][1]; if (x >= p[n - 1][0]) return p[n - 1][1]; let i = 0; while (x > p[i + 1][0]) i++; const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, a = 1 - t; return (1 + 2 * t) * a * a * p[i][1] + t * a * a * h * m[i] + t * t * (3 - 2 * t) * p[i + 1][1] - t * t * a * h * m[i + 1]; };
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** A curved skin: fn(s, t) -> [x, y, z] for s, t in 0..1, uv(s, t) -> [u, v]. `inner`: any point behind it, so that it always faces outwards. */
export function sheet(A, mat, fn, ns, nt, uv, inner, tint = '#fff') {
  const P = [], N = [], U = []; for (let j = 0; j <= nt; j++) for (let i = 0; i <= ns; i++) { P.push(fn(i / ns, j / nt)); U.push(uv(i / ns, j / nt)); }
  const at = (i, j) => P[Math.max(0, Math.min(nt, j)) * (ns + 1) + Math.max(0, Math.min(ns, i))]; let sign = 0;
  for (let j = 0; j <= nt; j++) for (let i = 0; i <= ns; i++) { let c = cross(sub(at(i + 1, j), at(i - 1, j)), sub(at(i, j + 1), at(i, j - 1))); if (Math.hypot(...c) < 1e-5) { const k = j ? j - 1 : j + 1; c = cross(sub(at(i + 1, k), at(i - 1, k)), sub(at(i, k + 1), at(i, k - 1))); } N.push(unit(c)); sign += dot(c, sub(at(i, j), inner)); }
  if (sign < 0) for (const n of N) { n[0] = -n[0]; n[1] = -n[1]; n[2] = -n[2]; }
  for (let j = 0; j < nt; j++) for (let i = 0; i < ns; i++) { const k = j * (ns + 1) + i, q = [k, k + 1, k + ns + 2, k + ns + 1]; if (sign < 0) q.reverse(); A.quad(mat, ...q.map((v) => P[v]), tint, q.map((v) => N[v]), q.map((v) => U[v])); }
}
/** A square bar along points; `out(i)` is the direction it stands out in. Its back is left open. */
export function rib(A, mat, pts, out, w, h, tint = '#fff') {
  const n = pts.length, R = pts.map((p, i) => { const d = unit(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])), o = unit(out(i)), s = unit(cross(d, o)), f = (a, b) => [p[0] + s[0] * a + o[0] * b, p[1] + s[1] * a + o[1] * b, p[2] + s[2] * a + o[2] * b]; return [f(w / 2, -0.4), f(w / 2, h), f(-w / 2, h), f(-w / 2, -0.4)]; });
  for (let i = 0; i + 1 < n; i++) for (let k = 0; k < 3; k++) A.quad(mat, R[i][k], R[i][k + 1], R[i + 1][k + 1], R[i + 1][k], tint);
  A.quad(mat, R[0][3], R[0][2], R[0][1], R[0][0], tint); A.quad(mat, R[n - 1][0], R[n - 1][1], R[n - 1][2], R[n - 1][3], tint);
}
/** Is this ring of [x, z] clockwise seen on the map, x to the right and z down? Then a wall from point to point faces outwards. */
const turns = (r) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return a > 0; };
/** Rings with the outside on the right-hand side, which is how `walls` wants them. */
export const ring = (pts) => (turns(pts) ? pts : pts.slice().reverse());
/** Upright walls round a ring from y0 to y1 with a picture that repeats every (w, h) metres, whole pictures to each wall. pick(i, length) may name another material or null. */
export function walls(A, mat, pts, y0, y1, w, h, tint = '#fff', pick = null) {
  const r = ring(pts), n = r.length; for (let i = 0; i < n; i++) { const a = r[i], b = r[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) continue; const m = pick ? pick(a, b, L) : mat; if (!m) continue; const u = L < w * 0.6 ? L / w : Math.round(L / w), v = (y1 - y0) / h; A.quad(m, [b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], tint, null, [[u, 0], [0, 0], [0, v], [u, v]]); }
}
/** A flat roof (or, with `down`, a ceiling) over a ring. */
export function lid(A, mat, pts, y, tint = '#fff', down = false) {
  const v = pts.map((p) => new THREE.Vector2(p[0], p[1])); for (const t of THREE.ShapeUtils.triangulateShape(v, [])) { let [a, b, c] = t.map((k) => pts[k]); const up = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0; if (up === down) [b, c] = [c, b]; A.tri(mat, [a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], tint); }
}
/** A solid block over a ring. */
export const block = (A, mat, pts, y0, y1, w, h, tint, top = 'white', roof = '#c9c7c0') => { walls(A, mat, pts, y0, y1, w, h, tint); lid(A, top, pts, y1, roof); };
/** The ring moved `d` metres outwards (negative: inwards). For simple outlines only. */
export function grow(pts, d) { const r = ring(pts), n = r.length; return r.map((p, i) => { const e = (a, b) => { const x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z) || 1; return [z / l, -x / l]; }, a = e(r[(i + n - 1) % n], p), b = e(p, r[(i + 1) % n]), k = d / Math.max(0.4, 1 + a[0] * b[0] + a[1] * b[1]); return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k]; }); }
/** Nobody walks through these walls. */
export const solid = (ctx, pts, h) => { for (let i = 0; i < pts.length; i++) ctx.wall(pts[i], pts[(i + 1) % pts.length], h); };

// ---------- materials ----------
// Each picture shows a few metres of a front and repeats. Made when the first tower needs it, thrown away when another city is entered.
const line = (c, col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let i = 0; i < p.length; i += 4) { c.moveTo(p[i], p[i + 1]); c.lineTo(p[i + 2], p[i + 3]); } c.stroke(); };
const fill = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const PICTURES = {
  // name: [width, height, metalness, roughness, draw]
  diagrid: [128, 128, 0.6, 0.2, (c) => { fill(c, '#6d8799', 0, 0, 128, 128); c.fillStyle = 'rgba(170,190,205,.2)'; c.beginPath(); c.moveTo(64, 0); c.lineTo(128, 64); c.lineTo(64, 128); c.lineTo(0, 64); c.fill(); line(c, '#b9cfdc', 5, -4, 60, 68, 132, 60, -4, 132, 68, -4, 68, 68, -4, 60, 132, 132, 60); }],
  sail: [128, 128, 0.25, 0.5, (c) => { fill(c, '#e3e7e8', 0, 0, 128, 128); fill(c, '#7f929c', 0, 42, 128, 12); fill(c, '#7f929c', 0, 106, 128, 12); line(c, 'rgba(120,130,136,.45)', 2, 0, 0, 0, 128, 64, 0, 64, 128); }],
  teal: [128, 128, 0.6, 0.18, (c) => { fill(c, '#3e6e70', 0, 0, 128, 128); fill(c, '#4f8584', 0, 6, 128, 22); fill(c, '#4a7d7d', 0, 70, 128, 22); line(c, '#1d3436', 4, 0, 2, 128, 2, 0, 34, 128, 34, 0, 66, 128, 66, 0, 98, 128, 98); line(c, 'rgba(20,40,42,.5)', 2, 32, 0, 32, 128, 96, 0, 96, 128); }],
  deck: [128, 128, 0.55, 0.2, (c) => { fill(c, '#34506a', 0, 0, 128, 128); fill(c, '#4c7391', 0, 40, 128, 40); fill(c, '#1d2b38', 0, 0, 128, 16); line(c, '#8fa3b0', 3, 0, 0, 0, 128, 43, 0, 43, 128, 85, 0, 85, 128); }],
  green: [128, 256, 0.55, 0.2, (c) => { fill(c, '#5c9f94', 0, 0, 128, 256); for (let k = 0; k < 4; k++) { fill(c, '#3f7f76', 0, k * 64 + 44, 128, 20); fill(c, 'rgba(190,230,220,.25)', 0, k * 64 + 6, 128, 14); line(c, '#a9cfc6', 1.5, 0, k * 64 + 43, 128, k * 64 + 43); } fill(c, '#1f4642', 0, 0, 128, 9); line(c, 'rgba(210,235,228,.55)', 1.5, 0, 0, 0, 256, 32, 0, 32, 256, 64, 0, 64, 256, 96, 0, 96, 256); }],
  stripe: [64, 64, 0.35, 0.35, (c) => { fill(c, '#e4e8e6', 0, 0, 64, 64); fill(c, '#3f7f76', 0, 8, 64, 28); }],
  gate: [256, 128, 0.35, 0.4, (c) => { fill(c, '#a9adb1', 0, 0, 256, 128); fill(c, '#2f716a', 0, 34, 256, 50); fill(c, '#4b958b', 0, 36, 256, 16); line(c, '#cfd6d4', 2.5, 0, 34, 0, 84, 64, 34, 64, 84, 128, 34, 128, 84, 192, 34, 192, 84); line(c, 'rgba(70,74,78,.55)', 2, 0, 0, 256, 0, 0, 106, 256, 106, 0, 0, 0, 34, 0, 84, 0, 128, 128, 0, 128, 34, 128, 84, 128, 128); }],
  twist: [128, 128, 0.72, 0.2, (c) => { fill(c, '#8d9eac', 0, 0, 128, 128); fill(c, '#96a7b4', 0, 66, 42, 60); fill(c, '#8697a5', 43, 2, 42, 60); line(c, '#5d6b77', 2.5, 0, 1, 128, 1, 0, 64, 128, 64); line(c, '#74828d', 1.5, 0, 0, 0, 128, 43, 0, 43, 128, 85, 0, 85, 128); }],
  weave: [128, 128, 0.15, 0.5, (c) => { fill(c, '#cfd3d5', 0, 0, 128, 128); for (const [x, y] of [[0, 0], [64, 64], [-64, 64]]) { fill(c, '#d3d7d9', x, y, 64, 30); c.fillStyle = '#565d63'; c.beginPath(); c.moveTo(x + 6, y + 60); c.lineTo(x + 62, y + 60); c.lineTo(x + 62, y + 32); c.fill(); line(c, '#f0f2f2', 3, x, y + 61, x + 64, y + 61); } }],
  park: [128, 64, 0, 0.85, (c) => { fill(c, '#cfc9b6', 0, 0, 128, 64); fill(c, '#1e1f1f', 0, 4, 128, 28); fill(c, '#a8a18d', 0, 32, 128, 4); line(c, '#77736a', 3, 0, 4, 0, 32); }],
  slab: [128, 128, 0, 0.88, (c) => { fill(c, '#d5cab6', 0, 0, 128, 128); for (let k = 0; k < 16; k++) fill(c, k * 7 % 5 < 2 ? 'rgba(255,250,240,.1)' : k * 7 % 5 < 4 ? 'rgba(110,95,75,.045)' : 'rgba(0,0,0,0)', (k % 4) * 32, (k >> 2) * 32, 32, 32); line(c, 'rgba(110,98,80,.28)', 1.5, 0, 0, 128, 0, 0, 32, 128, 32, 0, 64, 128, 64, 0, 96, 128, 96, 0, 0, 0, 128, 64, 0, 64, 128); }],
  smoke: [128, 128, 0.5, 0.25, (c) => { fill(c, '#3b4247', 0, 0, 128, 128); fill(c, '#4d565c', 0, 10, 128, 38); fill(c, '#48525a', 0, 74, 128, 38); line(c, '#22272b', 3, 0, 0, 128, 0, 0, 64, 128, 64); line(c, '#6b747a', 1.5, 32, 0, 32, 128, 96, 0, 96, 128); }],
  blue: [128, 128, 0.25, 0.25, (c) => { fill(c, '#a3b4cb', 0, 0, 128, 128); fill(c, '#a9bad0', 0, 4, 60, 58); fill(c, '#9dafc7', 66, 68, 60, 58); line(c, '#c3d0de', 2, 0, 1, 128, 1, 0, 64, 128, 64, 0, 0, 0, 128, 64, 0, 64, 128); }],
  mall: [256, 256, 0, 0.82, (c) => { // 8 m wide, 14 m high: two pairs of small windows over tall round-headed arches
    fill(c, '#ece7da', 0, 0, 256, 256); line(c, 'rgba(150,140,120,.35)', 1.5, 0, 64, 256, 64, 0, 100, 256, 100, 0, 128, 256, 128, 0, 192, 256, 192, 0, 0, 0, 256, 128, 0, 128, 64); fill(c, '#d5cebd', 0, 0, 256, 8);
    for (const x of [32, 160]) { fill(c, '#bdb4a0', x - 3, 41, 70, 23); fill(c, '#5a4a3c', x, 44, 64, 18); fill(c, '#bdb4a0', x - 3, 73, 70, 23); fill(c, '#5a4a3c', x, 76, 64, 18); c.fillStyle = '#c3baa6'; c.beginPath(); c.arc(x + 32, 150, 36, Math.PI, 0); c.lineTo(x + 68, 246); c.lineTo(x - 4, 246); c.fill(); c.fillStyle = '#55463a'; c.beginPath(); c.arc(x + 32, 150, 31, Math.PI, 0); c.lineTo(x + 63, 246); c.lineTo(x + 1, 246); c.fill(); fill(c, '#22292c', x + 3, 196, 58, 50); line(c, 'rgba(160,140,115,.45)', 2, x + 32, 122, x + 32, 246, x + 2, 170, x + 62, 170, x + 2, 196, x + 62, 196); } fill(c, '#b9b09c', 0, 246, 256, 10); }],
  pale: [128, 128, 0, 0.82, (c) => { fill(c, '#ece7da', 0, 0, 128, 128); line(c, 'rgba(150,140,120,.3)', 1, 0, 16, 128, 16, 0, 48, 128, 48, 0, 80, 128, 80, 0, 112, 128, 112, 32, 0, 32, 128, 96, 0, 96, 128); }],
  bank: [128, 128, 0.6, 0.2, (c) => { fill(c, '#2c6f76', 0, 0, 128, 128); fill(c, '#3a858b', 0, 6, 128, 34); fill(c, '#357d84', 0, 70, 128, 34); line(c, '#1b474d', 3, 0, 1, 128, 1, 0, 64, 128, 64); line(c, 'rgba(150,200,200,.35)', 2, 0, 0, 0, 128, 64, 0, 64, 128); }],
  cut: [128, 128, 0, 0.9, (c) => { fill(c, '#55585a', 0, 0, 128, 128); for (let y = 0, k = 0; y < 128; y += 8) for (let x = (y * 5) % 40 - 40; x < 128; x += 40, k++) { fill(c, ['#6e7172', '#4a4d4f', '#5f6263', '#7b7d7c'][(k * 7 + y) % 4], x, y, 38, 7); } }],
};
let made = {}; onCity(() => { for (const m of Object.values(made)) { m.map?.dispose(); m.dispose(); } made = {}; });
function skin(name) {
  const [w, h, metalness, roughness, draw] = PICTURES[name], e = document.createElement('canvas'); e.width = w; e.height = h; draw(e.getContext('2d'));
  const map = new THREE.CanvasTexture(e); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 8; map.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map, metalness, roughness, vertexColors: true });
}
/** The pictures above and three plain ones by name, to be used like the kit's own materials. */
export const MATS = new Proxy({}, { get: (_, k) => made[k] ||= k === 'white' ? new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.1, roughness: 0.55 }) : k === 'steel' ? new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.65, roughness: 0.35 }) : skin(k) });
/** Draws with these materials: skins(ctx.scene, (B) => { ... }). */
export function skins(scene, fn) { const B = new Arch(); fn(B); B.build(scene, MATS); return B; }

/** Plain lettering on a wall, [[text, size], ...] from top to bottom, in metres. (x, y, z): the middle, `a` the way it faces (0: south). */
export function letters(ctx, text, x, y, z, a, w, h, ink = '#33302c') {
  const key = 'ink ' + text; if (!made[key]) { const e = document.createElement('canvas'); e.width = 256; e.height = Math.max(32, Math.round(256 * h / w / 16) * 16); const c = e.getContext('2d'); c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle';
  const rows = [].concat(text), H = e.height / rows.length; rows.forEach((s, i) => { c.direction = /[\u0600-\u06ff]/.test(s) ? 'rtl' : 'ltr'; let k = H * 0.72; do c.font = `600 ${k--}px "Noto Sans Arabic", "Helvetica Neue", Arial, sans-serif`; while (k > 6 && c.measureText(s).width > 246); c.fillText(s, 128, H * (i + 0.52)); });
  made[key] = new THREE.MeshStandardMaterial({ map: Object.assign(new THREE.CanvasTexture(e), { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 }), transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); }
  const m = made[key], o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.y = a; o.updateMatrix(); o.matrixAutoUpdate = false; o.receiveShadow = true; o.name = 'sign'; ctx.scene.add(o);
}
