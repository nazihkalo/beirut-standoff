// What the sights of Diplomatic Area, Hoora and Juffair share: a few small painted pictures (all together under 1 MB), walls with a repeating picture, battlements, signs.
import * as THREE from 'three';
import { Arch } from '../../landmarks/arch.js';
import { sides, flat, prism } from '../../wide/landmarks/raouche-kit.js';
import { onCity } from '../here.js';
import { fewer } from './landmarks-a-kit.js';
export { Arch, sides, flat, prism };

let made = null; onCity((place) => { if (made && place?.id !== 'manama') { for (const m of Object.values(made)) { m.map?.dispose(); m.dispose(); } made = null; } });
function picture(w, h, draw, rx = 1, ry = 1) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t; }
const ground = (g, w, h, c) => { g.fillStyle = c; g.fillRect(0, 0, w, h); };
/** Carved screen: an eight-pointed star in every square, joined by bars. */
function lattice(g, w, h, back = '#1c1811', shade = '#9c8f6e') {
  ground(g, w, w, back); for (const [c, t] of [[shade, 15], ['#f2e6c6', 10]]) { g.strokeStyle = c; g.lineWidth = w * t / 128;
    for (const x of [0, w]) for (const y of [0, w]) star(g, x, y, w * 0.34); star(g, w / 2, w / 2, w * 0.34); g.beginPath(); for (const k of [0, w / 2, w]) { g.moveTo(k, 0); g.lineTo(k, w * 0.16); g.moveTo(k, w * 0.84); g.lineTo(k, w); g.moveTo(0, k); g.lineTo(w * 0.16, k); g.moveTo(w * 0.84, k); g.lineTo(w, k); } g.stroke(); }
}
function star(g, x, y, r) { g.beginPath(); for (let i = 0; i <= 16; i++) { const a = i * Math.PI / 8, q = i % 2 ? r * 0.72 : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.stroke(); }
/** The museum's sun screens: rows of small scoops, each with its shadow. */
function scoops(g, w) { ground(g, w, w, '#ded3b6'); for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { const x = (i + (j % 2) / 2) * w / 4, y = j * w / 8; for (const o of [0, -w]) { g.fillStyle = '#5b4f38'; g.beginPath(); g.ellipse(x + o + w / 8, y + w / 14, w / 9.5, w / 22, 0, 0, 7); g.fill(); g.fillStyle = '#f6efdb'; g.fillRect(x + o + w / 40, y + w / 90, w / 5, w / 34); } } }
/** The theatre's canopy from below: strips of aluminium woven over and under each other. */
function weave(g, w) { ground(g, w, w, '#4a4234'); const n = 4, s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = (i + j) % 2, x = i * s, y = j * s; g.fillStyle = v ? '#d9cfba' : '#b5a88d'; if (v) g.fillRect(x + s * 0.2, y - s * 0.06, s * 0.6, s * 1.12); else g.fillRect(x - s * 0.06, y + s * 0.2, s * 1.12, s * 0.6); g.fillStyle = 'rgba(0,0,0,.25)'; if (v) { g.fillRect(x + s * 0.2, y - s * 0.06, s * 0.6, s * 0.14); g.fillRect(x + s * 0.2, y + s * 0.92, s * 0.6, s * 0.14); } } }
/** Bronze shingles of the theatre's box. */
function shingles(g, w) { ground(g, w, w, '#6d4c33'); for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { const x = ((i + (j % 2) / 2) * w / 4) % w, y = j * w / 8, k = (i * 7 + j * 5) % 4; g.fillStyle = ['#7d583b', '#876143', '#735036', '#8f694a'][k]; for (const o of [0, -w]) { g.fillRect(x + o, y, w / 4 - 1, w / 8 - 1); } g.fillStyle = 'rgba(40,22,8,.45)'; g.fillRect(0, y + w / 8 - 2, w, 2); } }
/** One bay and one floor of a front: c wall, panes [x, y, w, h] in shares, glass. */
const bay = (wall, panes, glass, line) => (g, w, h) => { ground(g, w, h, wall); for (const [x, y, q, r] of panes) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x * w - 2, y * h - 2, q * w + 4, r * h + 4); const s = g.createLinearGradient(0, y * h, 0, (y + r) * h); s.addColorStop(0, glass[0]); s.addColorStop(1, glass[1]); g.fillStyle = s; g.fillRect(x * w, y * h, q * w, r * h); } if (line) { g.fillStyle = line; g.fillRect(0, h - 2, w, 2); g.fillRect(w - 1, 0, 1, h); } };
const panes = (a, b, line) => (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, a); s.addColorStop(1, b); g.fillStyle = s; g.fillRect(0, 0, w, h); g.fillStyle = line; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 2, h); g.globalAlpha = 0.5; g.fillRect(w / 2, 0, 2, h); g.globalAlpha = 1; };

/** Own materials, made once and shared by near and far shapes. */
export function own() {
  if (made) return made; const M = (map, o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, map, roughness: 0.9, ...o });
  return made = {
    relief: M(picture(128, 128, (g, w, h) => lattice(g, w, h, '#cbbd9a', '#a8997a'), 0.3, 0.3)), // the same pattern as shallow relief on a wall
    screen: M(picture(128, 128, lattice, 0.55, 0.55)), scoop: M(picture(128, 128, scoops, 0.7, 0.7)), weave: M(picture(128, 128, weave, 0.42, 0.42), { roughness: 0.55, metalness: 0.25, side: THREE.DoubleSide }),
    bronze: M(picture(128, 128, shingles, 0.4, 0.4), { roughness: 0.5, metalness: 0.4 }),
    lens: M(picture(64, 64, panes('#4f83ab', '#3d6f97', '#244258')), { roughness: 0.14, metalness: 0.55 }), aqua: M(picture(64, 64, panes('#5faea8', '#4a9893', '#2c6460')), { roughness: 0.16, metalness: 0.45 }),
    dots: M(picture(64, 64, bay('#e4e3dd', [[0.24, 0.26, 0.52, 0.46]], ['#23303a', '#40525e'], '#c4c3bc')), { roughness: 0.7 }), rows: M(picture(128, 64, bay('#e8e4d8', [[0.05, 0.3, 0.6, 0.55], [0.72, 0.3, 0.23, 0.55]], ['#56625f', '#7c8a86'], null)), { roughness: 0.7 }),
    deep: M(picture(64, 64, bay('#c8ba98', [[0.14, 0.2, 0.72, 0.62]], ['#1c1710', '#3a332a'], null)), { roughness: 0.85 }), punch: M(picture(64, 64, bay('#dcc394', [[0.3, 0.32, 0.4, 0.4]], ['#27373a', '#44575a'], null)), { roughness: 0.85 }),
  };
}
/** Puts an Arch with these materials into the site's group. */
export const finish = (A, ctx) => { fewer(A); A.build(ctx.scene, { ...ctx.mats, ...own() }); };

/** Walls round an outline with a picture of one bay and floor. smooth: soft light over slight bends. closed false: an open line. */
export function skin(A, mat, pts, y0, y1, w, h, tint = '#fff', { smooth = false, fit = true, top = null } = {}) {
  let a = 0; const n = pts.length; for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; } const r = a > 0 ? pts.slice().reverse() : pts, N = r.map((p, i) => { const q = r[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / L, 0, (q[0] - p[0]) / L]; });
  const mix = (a, b) => { if (!smooth || a[0] * b[0] + a[2] * b[2] < 0.75) return null; const x = a[0] + b[0], z = a[2] + b[2], l = Math.hypot(x, z); return [x / l, 0, z / l]; }; let along = 0;
  for (let i = 0; i < n; i++) { const p = r[i], q = r[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.05) continue; const m = fit && !smooth ? Math.max(1, Math.round(L / w)) : L / w, u0 = smooth ? along : 0, u1 = u0 + m, na = mix(N[(i + n - 1) % n], N[i]) || N[i], nb = mix(N[i], N[(i + 1) % n]) || N[i], ya = top ? top(p) : y1, yb = top ? top(q) : y1; along = u1;
    A.quad(mat, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], yb, q[1]], [p[0], ya, p[1]], tint, [na, nb, nb, na], [[u0, 0], [u1, 0], [u1, (yb - y0) / h], [u0, (ya - y0) / h]]); }
  if (!top) flat(A, 'trim', r, y1, '#b9b2a2');
}
export const ngon = (x, z, r, n, turn = 0) => Array.from({ length: n }, (_, i) => { const a = turn + i / n * Math.PI * 2; return [x + Math.cos(a) * r, z + Math.sin(a) * r]; });
export const box4 = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/** Battlements on an outline: stones and gaps. */
export function merlons(A, pts, y, { w = 0.9, gap = 0.75, h = 0.85, t = 0.35, tint = '#efdfb8', low = '#d3a894', skip = [] } = {}) {
  sides(A, pts, y, (L, i) => { if (skip.includes(i)) return; A.box('trim_', 0, 0, -t, L, h * 0.45, 0, low, false); const n = Math.max(1, Math.round(L / (w + gap))), s = L / n; for (let k = 0; k < n; k++) A.box('trim_', (k + 0.5) * s - w / 2, h * 0.45, -t, (k + 0.5) * s + w / 2, h, 0, tint, false); });
}
/** Turns a point of the site's own frame (turned by a) into the world, and makes an outline solid. */
export const placed = (ctx, a) => { const c = Math.cos(a), s = Math.sin(a); return ([u, v]) => [ctx.x + c * u + s * v, ctx.z - s * u + c * v]; };
export function solid(ctx, a, pts, h) { if (!ctx.wall) return; const W = placed(ctx, a), r = pts.map(W); r.forEach((p, i) => ctx.wall(p, r[(i + 1) % r.length], h)); }
/** Lettering without a board: a transparent picture, Arabic above Latin. */
const signs = new Map(); onCity((place) => { if (place?.id !== 'manama') { for (const m of signs.values()) { m.map.dispose(); m.dispose(); } signs.clear(); } });
export function lettering(ctx, a, [u, y, v], turn, w, arabic, latin, ink = '#fff') {
  const key = arabic + latin + ink; let m = signs.get(key); if (!m) { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d'); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.font = '700 42px "Geeza Pro", "Noto Naskh Arabic", Tahoma, sans-serif'; g.fillText(arabic, 128, latin ? 28 : 48, 246); if (latin) { g.direction = 'ltr'; g.font = '600 34px Georgia, "Times New Roman", serif'; g.fillText(latin, 128, 72, 246); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; signs.set(key, m = new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.3, roughness: 0.6 })); }
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 96 / 256), m), [x, z] = placed(ctx, a)([u, v]); o.position.set(x, y, z); o.rotation.y = a + turn; ctx.scene.add(o);
}
/** The lowest ground under an outline, so that no wall floats. */
export const low = (ctx, a, pts) => { const W = placed(ctx, a); let y = Infinity; for (const p of pts) y = Math.min(y, ctx.wide.terrain.at(...W(p))); return y; };
/** Latitude and longitude of a point given in metres from the city's home, the way find.mjs prints it: the reverse of world.toLocal. */
export const spot = (x, z) => [26.234 - z / 111320, 50.5756 + x / (111320 * Math.cos(26.234 * Math.PI / 180))];
