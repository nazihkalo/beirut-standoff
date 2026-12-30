// Shared pieces for the old town of Manama: white plaster fronts, shop rows with painted goods, minarets, tiles.
import * as THREE from 'three';
import { outline } from '../../landmarks/arch.js';
import { LITE } from '../../device.js';
import { flip, edges, lid, rand } from '../../wide/landmarks/achrafieh-kit.js';
export { flip, edges, lid, rand };

const HOME = [26.234, 50.5756], M = 111320;
/** Metres from home to [lat, lon], the opposite of world.toLocal. */
export const ll = (x, z) => [HOME[0] - z / M, HOME[1] + x / (M * Math.cos(HOME[0] * Math.PI / 180))];
/** Local (x, z) of a frame { x, z, a } in world metres. */
export const world = (f, x, z) => [f.x + x * Math.cos(f.a) + z * Math.sin(f.a), f.z - x * Math.sin(f.a) + z * Math.cos(f.a)];
/** Solid outline round points of the local frame. */
export const solid = (ctx, f, pts, h) => pts.forEach((p, i) => ctx.wall(world(f, ...p), world(f, ...pts[(i + 1) % pts.length]), h));
export const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/** The highest ground under some points: a floor put there never sinks into the pavement. */
export const floor = (ctx, pts) => Math.max(...pts.map((p) => ctx.wide.terrain.at(p[0], p[1])));

// ---------- pictures: small, painted once per game, shared by all squares ----------
const made = new Map();
/** A material with a painted picture. `size` in pixels, `m` = metres [wide, high] of one repeat, null for a sheet of many pictures. */
export function painted(name, size, m, draw, o = {}) {
  let t = made.get(name); if (t) return t; const c = document.createElement('canvas'), k = LITE ? 0.5 : 1; c.width = size[0] * k; c.height = size[1] * k; const g = c.getContext('2d'); g.scale(k, k); draw(g, ...size);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; if (m) { map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(1 / m[0], 1 / m[1]); }
  t = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.75, ...o }); made.set(name, t); return t;
}
const star = (g, x, y, r, n, q = 0.5, a = 0) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const t = a + i * Math.PI / n, k = i % 2 ? r * q : r; g.lineTo(x + Math.cos(t) * k, y + Math.sin(t) * k); } g.closePath(); g.fill(); };
/** Glazed tiles as on the Khawaja mosque: flowers and scrolls on turquoise, for the dome and the fronts. Pure ornament, no writing. */
export const flowers = () => painted('flowers', [256, 256], [2.4, 2.4], (g, w) => {
  g.fillStyle = '#35656b'; g.fillRect(0, 0, w, w); g.lineWidth = 5; g.strokeStyle = '#d9c78a';
  for (const [x, y, s] of [[64, 64, 1], [192, 192, 1], [192, 64, -1], [64, 192, -1]]) { g.beginPath(); for (let i = 0; i < 26; i++) { const a = i * 0.36 * s, r = 6 + i * 1.75; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.stroke(); }
  for (const [x, y] of [[0, 0], [256, 0], [0, 256], [256, 256], [128, 128]]) { g.fillStyle = '#f0ead6'; star(g, x, y, 30, 8, 0.62); g.fillStyle = '#3f5486'; star(g, x, y, 19, 8, 0.6); g.fillStyle = '#cfae62'; star(g, x, y, 8, 6, 0.6); }
  for (const [x, y] of [[128, 0], [128, 256], [0, 128], [256, 128], [64, 64], [192, 192], [192, 64], [64, 192]]) { g.fillStyle = '#a8664f'; star(g, x, y, 14, 6, 0.55); g.fillStyle = '#f4efe0'; star(g, x, y, 6, 5, 0.6); }
}, { roughness: 0.32 });
/** Blue and white star tiles of the round tower. */
export const stars = () => painted('stars', [128, 128], [0.9, 0.9], (g, w) => { g.fillStyle = '#4a5d8c'; g.fillRect(0, 0, w, w); for (const [x, y] of [[0, 0], [128, 0], [0, 128], [128, 128], [64, 64]]) { g.fillStyle = '#e9e6da'; star(g, x, y, 36, 6, 0.72); g.fillStyle = '#6483ab'; star(g, x, y, 25, 6, 0.7); g.fillStyle = '#c98f5a'; star(g, x, y, 10, 6, 0.6); } g.fillStyle = '#93b0b8'; for (const [x, y] of [[64, 0], [64, 128], [0, 64], [128, 64]]) star(g, x, y, 16, 4, 0.5); }, { roughness: 0.32 });
/** Fine blue and white lattice round doors and windows (Bin Khalaf mosque). */
export const lattice = () => painted('lattice', [64, 64], [0.42, 0.42], (g, w) => { g.fillStyle = '#e8e6de'; g.fillRect(0, 0, w, w); g.fillStyle = '#46618f'; star(g, 32, 32, 22, 8, 0.7); for (const [x, y] of [[0, 0], [64, 0], [0, 64], [64, 64]]) star(g, x, y, 14, 4, 0.55); g.fillStyle = '#e8e6de'; star(g, 32, 32, 10, 8, 0.6); });
/** Carved wooden screen: dark holes between stars. */
export const screen = () => painted('screen', [128, 128], [0.8, 0.8], (g, w) => { g.fillStyle = '#7a4a33'; g.fillRect(0, 0, w, w); g.fillStyle = '#1f130c'; for (const [x, y] of [[32, 32], [96, 96], [96, 32], [32, 96]]) star(g, x, y, 25, 8, 0.66); g.fillStyle = '#8f5a40'; for (const [x, y] of [[32, 32], [96, 96], [96, 32], [32, 96]]) star(g, x, y, 11, 8, 0.6); });

// ---------- shops ----------
/** Words over the doors: kinds of goods, no real firms. The number is the picture of the goods below. */
const SIGNS = [['مجوهرات', 'JEWELLERY', '#6b1636', '#f3dfa4', 0], ['ذهب', 'GOLD', '#1d1a17', '#e9c04f', 0], ['بهارات', 'SPICES', '#8a3b12', '#fff3d2', 1], ['عطور', 'PERFUMES', '#15324a', '#f0e6cf', 2], ['أقمشة', 'TEXTILES', '#0f6a63', '#ffffff', 3], ['هدايا', 'GIFTS', '#b3261e', '#ffffff', 4], ['حلوى', 'HALWA', '#e8d9b0', '#6b2a12', 5], ['خياط', 'TAILOR', '#f3f1ea', '#1b2f6b', 3],
  ['ساعات', 'WATCHES', '#23262b', '#ffffff', 2], ['لؤلؤ', 'PEARLS', '#e9e4d6', '#123a56', 0], ['مكسرات', 'NUTS', '#4c6b1f', '#fff6d8', 1], ['عبايات', 'ABAYAS', '#2a1d33', '#e6d6f2', 6], ['أحذية', 'SHOES', '#dc8a1d', '#25160a', 4], ['فوانيس', 'LANTERNS', '#f0e8d6', '#8a2d12', 7], ['جواهر', 'JEWELS', '#0d3f8a', '#ffffff', 0], ['شاي', 'TEA', '#c9a227', '#2a1a08', 5]];
const goods = [
  (g) => { g.fillStyle = '#4a2f18'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#f5e7c4'; g.fillRect(6, 14, 116, 66); for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const x = 16 + i * 19, y = 24 + r * 21; g.strokeStyle = '#c98d12'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 6.5, 0.2, Math.PI - 0.2); g.stroke(); g.fillStyle = '#e8b52c'; g.fillRect(x - 2, y + 5, 4, 7); } g.fillStyle = '#8a5a2c'; g.fillRect(0, 84, 128, 44); g.fillStyle = '#e0c48a'; for (let i = 0; i < 4; i++) g.fillRect(8 + i * 30, 92, 22, 26); },
  (g) => { g.fillStyle = '#3a2a1c'; g.fillRect(0, 0, 128, 128); const c = ['#c8451b', '#d99a1c', '#7d5a2a', '#8c2413', '#b9b26a', '#5d6b2a', '#e2c98e', '#a8641f']; for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) { g.fillStyle = '#c9b48c'; g.fillRect(4 + i * 18, 8 + r * 26, 14, 20); g.fillStyle = c[(i + r * 3) % 8]; g.fillRect(6 + i * 18, 12 + r * 26, 10, 14); } for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) { const x = 14 + i * 25, y = 82 + r * 26; g.fillStyle = '#d8c7a0'; g.fillRect(x - 11, y, 22, 20); g.fillStyle = c[(i * 3 + r) % 8]; g.beginPath(); g.ellipse(x, y, 11, 8, 0, 0, 7); g.fill(); } },
  (g) => { g.fillStyle = '#e9edf0'; g.fillRect(0, 0, 128, 128); for (let r = 0; r < 5; r++) { g.fillStyle = '#8fa0ab'; g.fillRect(0, 22 + r * 23, 128, 3); for (let i = 0; i < 10; i++) { g.fillStyle = ['#c79a3a', '#22303c', '#b86a83', '#6f8fa8', '#e2c987'][(i * 2 + r) % 5]; g.fillRect(5 + i * 12, 8 + r * 23, 8, 14); } } },
  (g) => { g.fillStyle = '#e4dccb'; g.fillRect(0, 0, 128, 128); const c = ['#b3264a', '#1f7a74', '#d9a52a', '#5a3a86', '#e07a2e', '#2b58a0', '#c9c2b2', '#8fae3f']; for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { g.fillStyle = c[(i * 3 + r * 5) % 8]; g.fillRect(3 + i * 14, 6 + r * 19, 12, 16); } for (let i = 0; i < 6; i++) { g.fillStyle = c[(i * 5 + 1) % 8]; g.fillRect(4 + i * 21, 84, 18, 44); } },
  (g) => { g.fillStyle = '#d9cfbd'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 60; i++) { g.fillStyle = ['#b3261e', '#e6e1d4', '#2b58a0', '#d9a52a', '#1d1a17', '#7a4a22', '#1f7a4a'][i % 7]; g.fillRect((i * 37) % 118, 6 + (i * 23) % 112, 6 + i % 7, 9); } },
  (g) => { g.fillStyle = '#f2e6c8'; g.fillRect(0, 0, 128, 128); for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { g.fillStyle = ['#a8301a', '#c97b1c', '#4a5f24', '#7a2a14'][(i + r) % 4]; g.beginPath(); g.arc(14 + i * 20, 24 + r * 24, 8, 0, 7); g.fill(); } g.fillStyle = '#a5672f'; g.fillRect(0, 88, 128, 40); },
  (g) => { g.fillStyle = '#cfc8ba'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 6; i++) { g.fillStyle = ['#17151a', '#1d1822', '#121115'][i % 3]; g.beginPath(); g.moveTo(14 + i * 20, 12); g.lineTo(23 + i * 20, 112); g.lineTo(5 + i * 20, 112); g.fill(); g.fillStyle = '#b79a4a'; g.fillRect(12 + i * 20, 40, 4, 40); } },
  (g) => { g.fillStyle = '#3a2418'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 14; i++) { const x = 10 + (i * 41) % 112, y = 18 + (i * 29) % 90; g.fillStyle = ['#e88a2a', '#d9402a', '#3fa7a0', '#e6c84a', '#6a4aa8'][i % 5]; g.beginPath(); g.ellipse(x, y, 8, 11, 0, 0, 7); g.fill(); g.fillStyle = '#d9b45a'; g.fillRect(x - 3, y - 14, 6, 4); } }];
/** One sheet for all shops: 16 boards above, 8 windows full of goods below. */
export const shopSheet = () => painted('shops', [512, 512], null, (g) => {
  g.textAlign = 'center'; g.textBaseline = 'middle';
  SIGNS.forEach(([ar, en, bg, ink], i) => { const x = (i % 2) * 256, y = (i >> 1) * 32; g.fillStyle = bg; g.fillRect(x, y, 256, 32); g.fillStyle = ink; g.font = 'bold 21px "Geeza Pro", "Noto Sans Arabic", Tahoma, sans-serif'; g.direction = 'rtl'; g.fillText(ar, x + 192, y + 15); g.direction = 'ltr'; g.font = 'bold 17px Georgia, serif'; g.fillText(en, x + 74, y + 17); });
  goods.forEach((f, i) => { g.save(); g.translate((i % 4) * 128, 256 + (i >> 2) * 128); g.beginPath(); g.rect(0, 0, 128, 128); g.clip(); f(g); g.restore(); });
});
const cell = (x, y, w, h) => { const e = 1; return [[(x + e) / 512, 1 - (y + h - e) / 512], [(x + w - e) / 512, 1 - (y + h - e) / 512], [(x + w - e) / 512, 1 - (y + e) / 512], [(x + e) / 512, 1 - (y + e) / 512]]; };
const boardOf = (i) => cell((i % 2) * 256, (i >> 1) * 32, 256, 32), goodsOf = (i) => cell((i % 4) * 128, 256 + (i >> 2) * 128, 128, 128);
const AWN = [['#a33a2a', '#efe4cf'], ['#2f6d62', '#efe4cf'], ['#c98b2b', '#f3ead8'], ['#33507d', '#e9e4d8'], ['#8c7a5c', '#d8ccb4']];
/**
 * A row of small shops along a wall frame, from x0 to x1: window full of goods or a rolled-down shutter, a board, here and there a cloth awning and sacks or a table in front.
 * S: the Arch that takes the picture sheet. o: { seed, kinds: [numbers of SIGNS], awn 0..1, shut 0..1, w: metres of one shop, out: things may stand before the door }
 */
export function shops(A, S, x0, x1, o = {}) {
  const { seed = 1, kinds = null, awn = 0.5, shut = 0.12, w = 3.7, out = true, h = 2.75, tint = '#e9e2d2' } = o, n = Math.max(1, Math.round((x1 - x0) / w)), W = (x1 - x0) / n; S.m = A.m; // both draw in the same frame
  for (let i = 0; i < n; i++) {
    const r = (k) => rand(seed * 17.3 + i * 5.1 + k), a = x0 + i * W + 0.18, b = x0 + (i + 1) * W - 0.18, k = kinds ? kinds[Math.floor(r(1) * kinds.length)] : Math.floor(r(1) * 16), z = 0.1, closed = r(2) < shut;
    A.box('plain', a - 0.18, 0, 0, a, h + 0.75, 0.3, tint, false); if (i === n - 1) A.box('plain', b, 0, 0, b + 0.18, h + 0.75, 0.3, tint, false); A.box('plain', a, 0, 0, b, 0.16, 0.42, '#b9b2a4', false);
    if (closed) { A.quad('frame', [a, 0.16, z], [b, 0.16, z], [b, h, z], [a, h, z], r(3) < 0.5 ? '#a99c84' : '#8c9196'); for (let y = 0.5; y < h; y += 0.45) A.quad('frame', [a, y, z + 0.01], [b, y, z + 0.01], [b, y + 0.05, z + 0.01], [a, y + 0.05, z + 0.01], '#77705f'); }
    else { S.quad('sheet', [a, 0.16, z], [b, 0.16, z], [b, h, z], [a, h, z], '#fff', null, goodsOf(SIGNS[k][4])); const d = r(4) < 0.5 ? a + 0.1 : b - 1.05; A.quad('frame', [d, 0.16, z + 0.02], [d + 0.95, 0.16, z + 0.02], [d + 0.95, h - 0.5, z + 0.02], [d, h - 0.5, z + 0.02], '#1a1511'); }
    A.box('frame', a - 0.1, h, 0, b + 0.1, h + 0.72, 0.5, '#4a453d'); S.quad('sheet_', [a - 0.05, h + 0.04, 0.51], [b + 0.05, h + 0.04, 0.51], [b + 0.05, h + 0.68, 0.51], [a - 0.05, h + 0.68, 0.51], '#fff', null, boardOf(k));
    if (r(5) < awn) { const c = AWN[Math.floor(r(6) * AWN.length)], m = 6, d = 1.45, y = h - 0.02, e = h - 0.55; for (let j = 0; j < m; j++) { const p = a + (b - a) * j / m, q = a + (b - a) * (j + 1) / m, t = c[j % 2]; A.quad('canvas', [p, e, d], [q, e, d], [q, y, 0.5], [p, y, 0.5], t); A.quad('canvas', [p, e - 0.2, d], [q, e - 0.2, d], [q, e, d], [p, e, d], t); } }
    if (out && !closed && r(7) < 0.6) { const g = SIGNS[k][4], v = g === 1 || g === 5; if (v) for (let j = 0; j < 4; j++) { const x = a + 0.45 + j * (b - a - 0.9) / 3; A.at(x, 0, 0.85, 0, () => { A.lathe('plain_', [[0.26, 0], [0.3, 0.3], [0.28, 0.5]], 7, '#cdbb93'); A.lathe('plain_', [[0.26, 0.48], [0, 0.66]], 7, ['#c8451b', '#d99a1c', '#7d5a2a', '#b9b26a', '#8c2413'][(j + i) % 5]); }); } else if (g > 2) { A.box('plain_', a + 0.2, 0.55, 0.55, b - 0.9, 0.62, 1.15, '#8a6a44'); for (let j = 0; j < 5; j++) A.cbox('plain_', a + 0.45 + j * (b - a - 1.5) / 5, 0.62, 0.85, 0.32, 0.12 + 0.16 * r(9 + j), 0.4, ['#b3264a', '#1f7a74', '#d9a52a', '#5a3a86', '#e6e1d4', '#2b58a0'][(j + i * 2) % 6]); for (const x of [a + 0.3, b - 1]) A.box('plain_', x, 0, 0.6, x + 0.06, 0.55, 1.1, '#5d452b', false); } }
  }
}
/** Windows of an upper floor: painted flat, with a frame and here and there an air conditioner. */
export function windows(A, xs, y, w, h, o = {}) { const { frame = '#6d4a30', glass = '#2b3238', ac = 0, seed = 1, z = 0.02, shutter = null } = o; xs.forEach((x, i) => { A.quad('frame', [x - w / 2 - 0.08, y - 0.08, z], [x + w / 2 + 0.08, y - 0.08, z], [x + w / 2 + 0.08, y + h + 0.08, z], [x - w / 2 - 0.08, y + h + 0.08, z], frame); for (const s of [-1, 1]) A.quad('glass', [x + (s < 0 ? -w / 2 : 0.03), y, z + 0.015], [x + (s < 0 ? -0.03 : w / 2), y, z + 0.015], [x + (s < 0 ? -0.03 : w / 2), y + h, z + 0.015], [x + (s < 0 ? -w / 2 : 0.03), y + h, z + 0.015], glass); if (shutter) for (const s of [-1, 1]) A.box('plain_', x + s * (w * 0.75 + 0.1) - w / 4, y, 0, x + s * (w * 0.75 + 0.1) + w / 4, y + h, 0.07, shutter, false); if (rand(seed + i * 3.7) < ac) A.box('plain_', x - 0.38, y - 0.62, 0, x + 0.38, y - 0.14, 0.42, '#cfcac0'); }); }

// ---------- fewer draw calls ----------
/** Puts small parts into a neighbour's mesh: every mesh saved is saved again in the reflections. Dark fillings become dark paint, and flat pictures on a wall need no shadow of their own. */
export function fewer(A) {
  const b = A.b, move = (from, to, k = null) => { const s = b[from]; if (!s) return; const d = A.buf(to); for (const q of ['p', 'n', 'u']) for (const v of s[q]) d[q].push(v); s.c.forEach((v, i) => d.c.push(k ? v * k[i % 3] : v)); delete b[from]; };
  const NIGHT = [0.008, 0.0065, 0.0048]; move('frame_', 'frame'); move('dark', 'frame', NIGHT); move('dark_', 'frame', NIGHT); move('sheet', 'sheet_');
}

// ---------- mosques ----------
/** Teeth along the top of the walls. */
export function teeth(A, pts, y, h, tint, step = 0.9, mat = 'plain_') { for (const e of edges(flip(pts))) A.at(e.x, y, e.z, e.a, () => { const n = Math.max(1, Math.round(e.L / step)), w = e.L / n; for (let i = 0; i < n; i++) { const x = -e.L / 2 + (i + 0.5) * w; A.box(mat, x - w * 0.36, 0, -0.22, x + w * 0.36, h * 0.6, 0, tint, false); A.box(mat, x - w * 0.18, h * 0.6, -0.22, x + w * 0.18, h, 0, tint, false); } }); }
export const dome = (r, y, h, n = 8, bulge = 0) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n * Math.PI / 2; return [Math.max(0.001, r * Math.cos(t) * (1 + bulge * Math.sin(2 * t))), y + h * Math.sin(t)]; });
export function crescent(A, y, h, tint = '#b8923e') {
  A.lathe('metal', [[0.05, y], [h * 0.09, y + h * 0.12], [0.04, y + h * 0.24], [h * 0.06, y + h * 0.34], [0.02, y + h * 0.45], [0.02, y + h * 0.62]], 6, tint);
  const R = h * 0.19, c = y + h * 0.62 + R, n = 9, P = (k, d) => { const a = (115 + 310 * k / n) * Math.PI / 180, q = R - d * h * 0.09 * Math.sin(Math.PI * k / n); return [Math.cos(a) * q, c + Math.sin(a) * q, 0]; }; // open at the top
  for (let k = 0; k < n; k++) { const q = [P(k, 0), P(k + 1, 0), P(k + 1, 1), P(k, 1)]; A.quad('metal', ...q, tint); A.quad('metal', ...q.reverse(), tint); }
}
/** A ring of small stone consoles in steps, as under the balconies of the minarets here. */
export function corbels(A, r0, r1, y, h, n, tint, dark, rows = 3) { for (let k = 0; k < rows; k++) { const a = r0 + (r1 - r0) * k / rows, b = r0 + (r1 - r0) * (k + 1) / rows, y0 = y + h * k / rows, y1 = y + h * (k + 1) / rows; A.lathe('plain', [[a, y0], [b, y0 + (y1 - y0) * 0.55], [b, y1]], n, k % 2 ? tint : dark, { phase: Math.PI / n, smooth: false }); } }
/** Flag of Bahrain: red with a white hoist of five points, slightly folded by the wind. */
export function flag(A, x, y, z, h) { A.at(x, y, z, 0, () => { A.lathe('metal', [[0.06, 0], [0.035, h]], 5, '#d9d9d6'); const H = h * 0.3, L = H * 1.65, f = (u) => 0.16 * Math.sin(u * 5.5) * u, P = (u, v) => [u * L, h - H * (1 - v) - 0.1 - 0.12 * u, f(u)]; for (let i = 0; i < 6; i++) { const a = 0.42 + i * 0.58 / 6, b = a + 0.58 / 6; A.quad('canvas', P(a, 0), P(b, 0), P(b, 1), P(a, 1), '#b8152c'); } for (let i = 0; i < 5; i++) { const a = i / 5, b = (i + 1) / 5; A.tri('canvas', P(0.28, a), P(0.42, (a + b) / 2), P(0.28, b), '#f4f2ee'); A.tri('canvas', P(0.28, a), P(0.42, a), P(0.42, (a + b) / 2), '#b8152c'); A.tri('canvas', P(0.28, b), P(0.42, (a + b) / 2), P(0.42, b), '#b8152c'); } A.quad('canvas', P(0, 0), P(0.28, 0), P(0.28, 1), P(0, 1), '#f4f2ee'); }); }
/** A flat piece of the given outline ('arch', 'point', 'rect') in front of a wall. */
export const leaf = (A, mat, kind, x, y, w, h, z, tint, n = 10) => A.face(mat, outline(kind, x, y, w, h, n), [], z, tint);
/** The same as a raised frame round the outline, t metres wide. */
export const hoop = (A, mat, kind, x, y, w, h, t, z, tint, n = 10) => { const a = outline(kind, x, y, w, h, n), b = outline(kind, x, y, w + 2 * t, h + t, n); for (let i = 1; i < a.length; i++) { const j = (i + 1) % a.length; A.quad(mat, [b[i][0], b[i][1], z], [b[j][0], b[j][1], z], [a[j][0], a[j][1], z], [a[i][0], a[i][1], z], tint); A.quad(mat, [b[i][0], b[i][1], 0], [b[j][0], b[j][1], 0], [b[j][0], b[j][1], z], [b[i][0], b[i][1], z], tint); } };
