// Shared by the landmarks-b files: places in metres, the sign picture, the few materials the common kit does not have, arches, battlements and walls.
import * as THREE from 'three';
import { handOver } from '../../device.js';
import { edges, outward } from '../../wide/landmarks/port-kit.js';
export { edges, outward, grow, roof, beam, panel, centre, low, high, hash, toLine } from '../../wide/landmarks/port-kit.js';

const LAT = 29.3759, LON = 47.9775, KZ = 111320, KX = KZ * Math.cos(LAT * Math.PI / 180);
/** Metres from the city's home back to [lat, lon], which is how a site says where it is. */
export const geo = (x, z) => [LAT - z / KZ, LON + x / KX];

// ---------- lettering: one picture of 512 x 512 for everything in this list ----------
const WHITE = '#f4f1e8', GOLD = '#e8c25a';
const TEXT = [ // [name, words, ground, ink]. Two columns, 16 lines
  ['souq', 'سوق المباركية', '#5a1f1a', GOLD], ['souqEn', 'Souq Al Mubarakiya', '#5a1f1a', WHITE], ['kiosk', 'كشك الشيخ مبارك', '#5a1f1a', GOLD], ['kioskEn', 'Sheikh Mubarak Kiosk', '#5a1f1a', WHITE],
  ['school', 'المدرسة المباركية', '#c9b48c', '#4a2c16'], ['library', 'مكتبة الكويت الوطنية', '#b8927a', '#f6f0e4'], ['libraryEn', 'National Library of Kuwait', '#b8927a', '#f6f0e4'], ['bourse', 'بورصة الكويت', '#3c302e', WHITE], ['bourseEn', 'Boursa Kuwait', '#3c302e', WHITE],
  ['mosque', 'المسجد الكبير', '#e2cfa8', '#5d4526'], ['safat', 'ساحة الصفاة', '#a98a64', '#f6f0e4'],
  // The shops: what they sell, no real firm.
  ['dates', 'تمور', '#6b3a1c', WHITE], ['spice', 'بهارات وتوابل', '#7a2d14', GOLD], ['spice2', 'بهارات', '#1f4a34', WHITE], ['perfume', 'عطور وبخور', '#231a16', GOLD], ['perfume2', 'دهن عود', '#3a1428', GOLD], ['fish', 'أسماك طازجة', '#1f5a78', WHITE], ['veg', 'خضار وفواكه', '#2f6a35', WHITE], ['nuts', 'مكسرات', '#80521c', WHITE], ['honey', 'عسل وسمن', '#a8701a', WHITE],
  ['cafe', 'قهوة شعبية', '#2f6f70', WHITE], ['tea', 'شاي وقهوة', '#6a2f22', WHITE], ['grill', 'مشاوي', '#7c1f24', WHITE], ['abaya', 'عبايات', '#1c1a1c', GOLD], ['bisht', 'بشوت', '#2a2320', GOLD], ['cloth', 'أقمشة', '#3d4f7a', WHITE], ['gold', 'مجوهرات', '#26211a', GOLD], ['pots', 'أواني منزلية', '#4a4f54', WHITE], ['sweets', 'حلويات', '#8a3558', WHITE], ['toys', 'هدايا وتحف', '#31586b', WHITE], ['beads', 'مسابح', '#4b3a2a', GOLD], ['seif', 'قصر السيف', '#c79a62', '#3d2a18'],
];
const cut = new Map(); let mat = null, gold = null, glow = null, sea = null;
function lettering() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
  TEXT.forEach(([id, words, bg, ink], i) => { const x = (i % 2) * 256, y = (i >> 1) * 32; g.fillStyle = bg; g.fillRect(x, y, 256, 32); g.fillStyle = ink; g.direction = /[a-z]/i.test(words) ? 'ltr' : 'rtl'; g.font = /[a-z]/i.test(words) ? '600 21px "Helvetica Neue", Arial, sans-serif' : '700 24px "Geeza Pro", "Noto Naskh Arabic", Tahoma, Arial, sans-serif'; const w = Math.min(248, g.measureText(words).width + 28); g.fillText(words, x + 128, y + 16, 236); cut.set(id, { u0: (x + 128 - w / 2) / 512, u1: (x + 128 + w / 2) / 512, v0: 1 - (y + 31) / 512, v1: 1 - (y + 1) / 512, r: w / 30, bg }); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return handOver(t);
}
/** Our own materials beside the common ones, made once. */
export function own(ctx) {
  mat ||= new THREE.MeshStandardMaterial({ map: lettering(), roughness: 0.7, vertexColors: true }); gold ||= new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.28, metalness: 0.85, vertexColors: true }); glow ||= new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffc878, emissiveIntensity: 1.6, roughness: 0.6, vertexColors: true });
  sea ||= new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.16, metalness: 0.35, vertexColors: true }); ctx.mats.kwSea = sea; ctx.mats.kwText = mat; ctx.mats.kwGold = gold; ctx.mats.kwGlow = glow;
}
/** A board h high, its middle at x and its foot at y, its front at z in the wall frame. `w` stretches the ground colour to that width. */
export function board(A, id, x, y, h, z, w = 0) {
  const s = cut.get(id), k = h * s.r / 2; A.quad('kwText_', [x - k, y, z], [x + k, y, z], [x + k, y + h, z], [x - k, y + h, z], '#fff', null, [[s.u0, s.v0], [s.u1, s.v0], [s.u1, s.v1], [s.u0, s.v1]]);
  const W = Math.max(k, w / 2); if (w) for (const e of [-1, 1]) if (W > k + 0.02) { const a = e < 0 ? x - W : x + k, b = e < 0 ? x - k : x + W; A.quad('plain_', [a, y, z], [b, y, z], [b, y + h, z], [a, y + h, z], s.bg); } return k;
}

// ---------- shapes ----------
export const Q = (A, m, x0, y0, x1, y1, z, t) => A.quad(m, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], t);
/** The frame of a line from p to q with the outside (+z) on its right-hand side as seen from above when z points south: fn(length). */
export const along = (A, p, q, fn) => A.at(p[0], 0, p[1], Math.atan2(p[1] - q[1], q[0] - p[0]), () => fn(Math.hypot(q[0] - p[0], q[1] - p[1])));
/** Rounded battlements along x: upright leaves with a gap between them. */
export function merlons(A, m, L, y, { w = 0.75, step = 1.15, h = 0.9, d = 0.35, z = 0, tint } = {}) {
  const n = Math.max(1, Math.round(L / step)), s = L / n; for (let i = 0; i < n; i++) { const x = (i + 0.5) * s, a = x - w / 2, b = x + w / 2, k = h * 0.68, P = [[a, y], [b, y], [b, y + k], [x + w * 0.27, y + h * 0.93], [x, y + h], [x - w * 0.27, y + h * 0.93], [a, y + k]]; for (const [f, g] of [[z, 1], [z - d, -1]]) for (let j = 1; j + 1 < P.length; j++) { const T = [P[0], P[j], P[j + 1]]; if (g < 0) T.reverse(); A.tri(m, ...T.map((p) => [p[0], p[1], f]), tint); } for (let j = 1; j < P.length; j++) { const p = P[j], q = P[(j + 1) % P.length]; A.quad(m, [p[0], p[1], z], [p[0], p[1], z - d], [q[0], q[1], z - d], [q[0], q[1], z], tint); } }
}
/** Something solid all round an outline. */
export function closeOff(ctx, pts, h) { for (let i = 0; i < pts.length; i++) ctx.wall(pts[i], pts[(i + 1) % pts.length], h); }
/** Plain walls and a flat roof on an outline. */
export function* plainBlock(A, m, pts, y0, y1, tint, roofTint = tint) { yield* edges(A, pts, (L) => Q(A, m, 0, y0, L, y1, 0, tint)); const r = outward(pts); A.turned(() => A.face(m, r.map((p) => [p[0], -p[1]]), [], y1, roofTint)); }
/** A ring of n-sided prism: outline of a regular polygon. */
export const ring = (x, z, r, n, a = 0) => Array.from({ length: n }, (_, i) => [x + Math.cos(a + i / n * 6.2832) * r, z + Math.sin(a + i / n * 6.2832) * r]);
/** The walls the map's own outline of a house has put up are taken away again: for houses that have lanes one walks through. */
export function openUp(ctx, ids) { const S = new Set(ids), W = ctx.wide.world.walls; for (const t of ctx.wide.tiles.values()) { if (!t.walls) continue; const gone = t.walls.filter((s) => S.has(s.owner?.id)); if (gone.length) { W.drop(gone); t.walls = t.walls.filter((s) => !gone.includes(s)); } } }
/** Paving laid on the ground: the outline cut into squares that follow the slope. */
export function* pave(A, ctx, pts, tint, { mat = 'concrete', lift = 0.09, cell = 12 } = {}) {
  const T = ctx.wide.terrain, xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z1 = Math.max(...zs); const cutBy = (P, f) => { const out = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], u = f(a), v = f(b); if (u >= 0) out.push(a); if (u * v < 0) { const t = u / (u - v); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return out; };
  for (let z = Math.min(...zs); z < z1; z += cell) { let row = cutBy(cutBy(pts, (p) => p[1] - z), (p) => z + cell - p[1]); if (row.length < 3) continue; for (let x = x0; x < x1; x += cell) { const c = cutBy(cutBy(row, (p) => p[0] - x), (p) => x + cell - p[0]); if (c.length < 3) continue; const V = c.map((p) => new THREE.Vector2(p[0], -p[1])); if (Math.abs(THREE.ShapeUtils.area(V)) < 0.05) continue; if (THREE.ShapeUtils.area(V) < 0) V.reverse(); const at = (i) => [V[i].x, T.at(V[i].x, -V[i].y) + lift, -V[i].y]; for (const t of THREE.ShapeUtils.triangulateShape(V, [])) A.tri(mat + '_', at(t[0]), at(t[1]), at(t[2]), tint); } yield; }
}
