// What the sites round the lake share: walls in the style of the Old Town, wooden eaves, signs, lantern masts.
import * as THREE from 'three';
export { sides, flat, beam, rnd } from '../../wide/landmarks/raouche-kit.js';
import { sides, rnd } from '../../wide/landmarks/raouche-kit.js';
import { outline } from '../../landmarks/arch.js';

const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
const WOOD = '#5a3f2d'; let own = null;
/** Own materials, made once: `town` four windows on one picture, `sign` all lettering. */
export function own_() {
  if (own) return own; const page = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const town = page(512, 512, (g) => {
    g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, 512, 512); const cell = (i, j, f) => { g.save(); g.translate(i * 256, j * 256); g.beginPath(); g.rect(0, 0, 256, 256); g.clip(); f(); g.restore(); };
    const arch = (x, y, w, h, kind = 'point') => { g.beginPath(); outline(kind, x + w / 2, 0, w, h, 16).forEach((p, i) => (i ? g.lineTo : g.moveTo).call(g, p[0], y + h - p[1])); g.closePath(); };
    const pane = (x, y, w, h, shape) => { shape(); g.save(); g.clip(); const s = g.createLinearGradient(0, y, 0, y + h); s.addColorStop(0, '#1d2a2e'); s.addColorStop(0.35, '#3f5a60'); s.addColorStop(1, '#2a3a3e'); g.fillStyle = s; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x, y, w, h * 0.1); g.fillRect(x, y, w * 0.07, h); g.restore(); };
    const lattice = (x, y, w, h, s) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = '#7b5a41'; g.lineWidth = 3; g.beginPath(); for (let k = -h; k < w; k += s) { g.moveTo(x + k, y + h); g.lineTo(x + k + h, y); g.moveTo(x + k, y); g.lineTo(x + k + h, y + h); } g.stroke(); g.restore(); };
    cell(0, 0, () => { g.fillStyle = '#e2dfda'; arch(56, 22, 144, 208); g.fill(); pane(70, 38, 116, 180, () => arch(70, 38, 116, 180)); g.strokeStyle = '#6d5443'; g.lineWidth = 7; g.strokeRect(70, 118, 116, 100); g.beginPath(); g.moveTo(128, 40); g.lineTo(128, 218); g.stroke(); g.fillStyle = '#d9d5ce'; g.fillRect(48, 222, 160, 12); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(48, 234, 160, 5); });
    cell(1, 0, () => { for (const x of [30, 140]) { g.fillStyle = '#e2dfda'; g.fillRect(x - 9, 50, 104, 168); pane(x, 60, 86, 146, () => { g.beginPath(); g.rect(x, 60, 86, 146); }); g.strokeStyle = '#6d5443'; g.lineWidth = 6; g.strokeRect(x + 2, 62, 82, 142); g.beginPath(); g.moveTo(x + 43, 60); g.lineTo(x + 43, 206); g.stroke(); } g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(20, 218, 216, 5); });
    cell(0, 1, () => { g.fillStyle = '#e2dfda'; arch(16, 10, 224, 246); g.fill(); g.fillStyle = '#5b5048'; arch(30, 24, 196, 232); g.fill(); pane(56, 70, 144, 186, () => { g.beginPath(); g.rect(56, 70, 144, 186); }); g.fillStyle = 'rgba(20,14,10,.4)'; arch(30, 24, 196, 232); g.save(); g.clip(); g.fillRect(30, 24, 196, 60); g.restore(); g.fillStyle = '#3a3029'; g.fillRect(30, 178, 196, 6); for (let x = 32; x < 226; x += 11) g.fillRect(x, 180, 4, 76); });
    cell(1, 1, () => { g.fillStyle = '#e2dfda'; g.fillRect(48, 30, 160, 200); g.fillStyle = '#2c231c'; g.fillRect(60, 42, 136, 176); lattice(60, 42, 136, 176, 15); g.fillStyle = '#7b5a41'; g.fillRect(60, 124, 136, 8); g.strokeStyle = '#7b5a41'; g.lineWidth = 8; g.strokeRect(62, 44, 132, 172); });
  });
  const L = [['Souk Al Bahar', 'سوق البحار'], ['The Dubai Mall', 'دبي مول'], ['The Palace Downtown', ''], ['BOARDWALK', '']], sign = page(512, 256, (g) => { g.textAlign = 'center'; g.textBaseline = 'middle'; L.forEach(([a, b], i) => { g.fillStyle = i === 3 ? '#15181a' : i === 1 ? '#c9b893' : '#cdb58c'; g.fillRect(0, i * 64, 512, 64); g.fillStyle = i === 3 ? '#fff' : i === 1 ? '#2a2622' : '#4a3424'; g.font = `600 ${i === 3 ? 44 : 34}px Georgia, serif`; g.fillText(a, b ? 165 : 256, i * 64 + 33, b ? 300 : 480); if (b) { g.direction = 'rtl'; g.font = '700 38px "Geeza Pro", Tahoma, sans-serif'; g.fillText(b, 415, i * 64 + 31, 180); g.direction = 'ltr'; } }); });
  return (own = { town: std({ map: town, roughness: 0.85 }), sign: std({ map: sign, roughness: 0.6 }) });
}
/** One line of lettering, w wide and w / 8 high, its middle at x, y in the frame of a wall. */
export const sign = (B, line, x, y, z, w) => { const h = w / 16, v = 1 - line / 4; B.quad('sign_', [x - w / 2, y - h, z], [x + w / 2, y - h, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], '#fff', null, [[0, v - 0.25], [1, v - 0.25], [1, v], [0, v]]); };

const CELL = { arch: [0, 0.5], pair: [0.5, 0.5], loggia: [0, 0], lattice: [0.5, 0] };
export const bay = (B, x0, y0, x1, y1, z, kind, tint) => { const [u, v] = CELL[kind], e = 0.004; B.quad('town', [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], tint, null, [[u + e, v + e], [u + 0.5 - e, v + e], [u + 0.5 - e, v + 0.5 - e], [u + e, v + 0.5 - e]]); };
/** Projecting wooden eaves on brackets round a box w by d whose middle is the frame, with a low roof on top. */
export function eaves(A, w, d, y, out, step = 1.2) {
  A.box('plain', -w / 2 - out, y, -d / 2 - out, w / 2 + out, y + 0.3, d / 2 + out, WOOD); A.lathe('plain', [[1, y + 0.3], [0.02, y + 1.5]].map(([k, q]) => [k * (Math.min(w, d) / 2 + out) * 1.414, q]), 4, '#6b4f3b', { phase: Math.PI / 4, smooth: false });
  A.sides(w, d, (L) => { const n = Math.max(2, Math.round(L / step)); for (let i = 0; i <= n; i++) { const x = -L / 2 + i * L / n; A.quad('plain_', [x - 0.09, y, out * 0.9], [x - 0.09, y - 0.8, 0], [x + 0.09, y - 0.8, 0], [x + 0.09, y, out * 0.9], '#4a3223'); } });
}
/** One house of the row: the frame at its left foot, x along its front, z out. An arcade of pointed arches below, windows above, a cornice or battlements on top. */
export function house(A, B, w, h, { d = 6, tint = '#d8c6a4', seed = 1, arcade = true, base = 5, crown = 0, low = -2, left = 0, right = 0 } = {}) {
  const r = (k) => rnd(seed * 3.7 + k), m = Math.max(1, Math.round(w / 3.7)), bw = w / m, n = Math.max(1, Math.round((h - base - 1) / 3.6)), fh = (h - base - 1) / n, P = 'plain', pale = '#eadbbb';
  if (arcade) { // a deep walk behind the arches
    const holes = Array.from({ length: m }, (_, i) => outline('point', (i + 0.5) * bw, 0, bw * 0.68, base - 0.9, 8)); A.face(P, [[0, low], [w, low], [w, base], [0, base]], holes, 0, tint); for (const o of holes) A.band(P, o, 0, -0.7, tint, false);
    A.quad('glass', [0, low, -1.6], [w, low, -1.6], [w, base, -1.6], [0, base, -1.6], '#6d6a62'); A.quad(P, [0, 0.03, -1.6], [w, 0.03, -1.6], [w, 0.03, 0], [0, 0.03, 0], '#a99a80');
  } else { A.quad(P, [0, low, 0], [w, low, 0], [w, 0.9, 0], [0, 0.9, 0], tint); for (let i = 0; i < m; i++) bay(B, i * bw, 0.9, (i + 1) * bw, base, 0, r(i) < 0.5 ? 'lattice' : 'arch', tint); }
  A.box('plain_', 0, base - 0.12, 0, w, base + 0.16, 0.22, pale, false);
  const main = ['pair', 'arch', 'loggia'][Math.floor(r(1) * 3)], other = ['arch', 'loggia', 'pair'][Math.floor(r(2) * 3)];
  for (let f = 0; f < n; f++) for (let i = 0; i < m; i++) { const y = base + f * fh, k = f === n - 1 ? other : main; bay(B, i * bw, y, (i + 1) * bw, y + fh, 0, k, tint);
    if (k !== 'loggia' && r(i * 7 + f * 31) < 0.13) { const x = (i + 0.5) * bw; A.box('plain_', x - 1.1, y + 0.5, 0, x + 1.1, y + 0.7, 0.95, WOOD); A.box('plain_', x - 1, y + 0.7, 0, x + 1, y + fh - 0.5, 0.8, '#7a5a42'); A.box('plain_', x - 0.85, y + 1, 0.8, x + 0.85, y + fh - 0.9, 0.82, '#35271d'); A.box('plain_', x - 1.25, y + fh - 0.5, 0, x + 1.25, y + fh - 0.35, 1.1, WOOD); } } // a wooden bay window
  A.quad(P, [0, h - 1, 0], [w, h - 1, 0], [w, h, 0], [0, h, 0], tint); A.box('plain_', 0, h - 0.95, 0, w, h - 0.7, 0.28, pale); if (crown) { const c = Math.round(w / 1.3); for (let i = 0; i < c; i++) A.box('plain_', (i + 0.2) * w / c, h, -0.35, (i + 0.8) * w / c, h + 0.75, 0, tint, false); } else A.box('plain_', -0.1, h, -0.4, w + 0.1, h + 0.18, 0.15, pale);
  const c = base - 0.2; // at a corner of the block the side ends behind the arches (left, right: metres), or it would stand in the walk of the house round the corner
  { const e = right || d, f = left || d; A.quad(P, [w, low, 0], [w, low, -e], [w, c, -e], [w, c, 0], tint); A.quad(P, [w, c, 0], [w, c, -d], [w, h, -d], [w, h, 0], tint); A.quad(P, [0, low, -f], [0, low, 0], [0, c, 0], [0, c, -f], tint); A.quad(P, [0, c, -d], [0, c, 0], [0, h, 0], [0, h, -d], tint); } A.quad(P, [w, 0, -d], [0, 0, -d], [0, h, -d], [w, h, -d], tint); A.quad(P, [0, h, 0], [w, h, 0], [w, h, -d], [0, h, -d], '#cbbd9f');
}
const TINTS = ['#d8c6a4', '#dfd1b4', '#cdb78f', '#e4dac5', '#d2bd98'];
/** Rows of such houses along the long sides of an outline; short sides stay a plain wall. gap(i, L) returns [from, to] to leave free on side i. */
export function* rows(A, B, ctx, pts, y, { from = 14, to = 19, long = 6.5, wide = 12, seed = 1, arcade = () => true, gap = () => null }) {
  const jobs = []; sides(A, pts, y, (L, i) => jobs.push([A.m.clone(), L, i])); const run = (m, f) => { const a = A.m, b = B.m; A.m = m; B.m = m; f(); A.m = a; B.m = b; };
  for (const [m, L, i] of jobs) {
    run(m, () => { if (L < long) A.quad('plain', [0, -2, -0.1], [L, -2, -0.1], [L, from - 1, -0.1], [0, from - 1, -0.1], TINTS[(i + seed) % 5]); if (L > 2.6 && L < long) { const k = Math.max(1, Math.round(L / 3.7)); for (let f = 0; f < 3; f++) for (let j = 0; j < k; j++) bay(B, j * L / k, 1.2 + f * 3.7, (j + 1) * L / k, 4.9 + f * 3.7, 0, f ? 'pair' : 'arch', TINTS[(i + seed) % 5]); } });
    if (L >= long) { const g = gap(i, L), spans = g ? [[0, g[0]], [g[1], L]] : [[0, L]]; for (const [a, b] of spans) { if (b - a < 3) continue; const n = Math.max(1, Math.round((b - a) / wide)); let x = a; for (let k = 0; k < n; k++) { const e = k === n - 1 ? b : a + (b - a) * (k + 0.75 + 0.5 * rnd(seed + i * 9 + k)) / n, s = seed + i * 13 + k * 5; run(m.clone().multiply(new THREE.Matrix4().makeTranslation(x, 0, 0.1 + 0.8 * rnd(s))), () => { const o = 0.15 + 0.8 * rnd(s); house(A, B, e - x, from + (to - from) * rnd(s + 2), { d: Math.min(7, L * 0.6), tint: TINTS[Math.floor(rnd(s + 4) * 5)], seed: s, arcade: arcade(i), crown: rnd(s + 6) < 0.3, left: x === 0 ? o : 0, right: e === L ? o : 0 }); }); x = e; yield; } } }
  }
}
/** A square tower with a window high up on each side, under wide wooden eaves. */
export const tower = (A, B, x, y, z, a, w, h, tint = '#d8c6a4') => A.at(x, y, z, a, () => { const m = B.m; A.sides(w, w, (L) => { B.m = A.m; A.quad('plain', [-L / 2, -2, 0], [L / 2, -2, 0], [L / 2, h - 4.4, 0], [-L / 2, h - 4.4, 0], tint); bay(B, -L / 2, h - 4.4, L / 2, h, 0, 'arch', tint); A.box('plain_', -L / 2, h - 4.6, 0, L / 2, h - 4.35, 0.2, '#eadbbb'); }); B.m = m; eaves(A, w, w, h, 1.3); });
/** The masts of the promenade: two poles with a pierced lantern box between them. */
export const mast = (A, x, y, z, a) => A.at(x, y, z, a, () => { for (const s of [-0.32, 0.32]) A.cbox('metal_', s, 0, 0, 0.12, 8.6, 0.12, '#8c9194'); A.cbox('metal_', 0, 5.6, 0, 0.9, 2.8, 0.9, '#777d80'); A.cbox('plain_', 0, 5.5, 0, 0.7, 0.12, 0.7, '#dfe9e6'); A.cbox('concrete', 0, 0, 0, 1.1, 1.3, 0.7, '#8b8a86'); });
