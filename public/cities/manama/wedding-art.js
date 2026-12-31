// The look of the wedding, taken from the couple's own invitation: midnight blue and cream, thin hand-drawn lines, the fountain between two palms, a new moon, and little stars with round points like jasmine.
// Everything is drawn here with our own pen, in lines that shake a little; no picture is copied or loaded. `NIGHT` is the paper and `CREAM` the ink, and on the cake it is the other way round, as on the invitation by day.
import * as THREE from 'three';
import { LITE } from '../../device.js';
import { COUPLE_AR, DAY, MET } from './wedding-rules.js';

export const NIGHT = '#141d52', CREAM = '#efe5d9', PALE = '#a9bbe2', BLUE = '#5a73c0';
const r01 = (i) => { const s = Math.sin(i * 91.7 + 4.3) * 43758.5453; return s - Math.floor(s); }, TAU = Math.PI * 2;

// ---------- the pen ----------
let seed = 1; const shake = (k) => (r01(seed++) - 0.5) * k;
/** A line through points, a little unsure of itself. */
const line = (g, pts, k = 1, shut = false) => { g.beginPath(); pts.forEach(([x, y], i) => { const X = x + shake(k), Y = y + shake(k); i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); if (shut) g.closePath(); g.stroke(); };
const oval = (g, x, y, a, b, k, from = 0, to = TAU, n = 40) => line(g, Array.from({ length: n + 1 }, (_, i) => { const t = from + (to - from) * i / n; return [x + Math.cos(t) * a, y + Math.sin(t) * b]; }), k);
/** The outline of a star: five round points. Also bent out of wire, see `wire`. */
const starAt = (t, r) => r * (0.66 + 0.34 * Math.cos(5 * t));
export function star(g, x, y, r, turn = 0) { const n = r > 14 ? 40 : 25; line(g, Array.from({ length: n }, (_, i) => { const t = i / n * TAU, q = starAt(t, r); return [x + Math.cos(t + turn) * q, y + Math.sin(t + turn) * q]; }), r * 0.09, true); if (r > 9) oval(g, x, y, r * 0.14, r * 0.14, 0, 0, TAU, 7); }
/** The two edges of a new moon as [x, y] with y upwards and the radius 1: a circle, and a second one that bites into it from the right. Tilted a little, as on the invitation. */
const moonLine = (n = 18) => { const c = 0.5, q = 0.87, a = Math.acos((1 + c * c - q * q) / (2 * c)), b = Math.atan2(Math.sin(a), Math.cos(a) - c), k = -0.32, out = []; for (let i = 0; i <= n; i++) { const t = a + (TAU - 2 * a) * i / n; out.push([Math.cos(t), Math.sin(t)]); } for (let i = 1; i < n; i++) { const t = -b - (TAU - 2 * b) * i / n; out.push([c + Math.cos(t) * q, Math.sin(t) * q]); } return out.map(([x, y]) => [x * Math.cos(k) - y * Math.sin(k), x * Math.sin(k) + y * Math.cos(k)]); };
export const moon = (g, x, y, r) => line(g, moonLine().map(([a, b]) => [x + a * r, y - b * r]), r * 0.02, true);

/** A date palm from its foot (x, y), h high. */
export function palm(g, x, y, h, lean = 0.05) {
  const R = h * 0.46, X = x + lean * h, Y = y - h * 0.7, w = h * 0.032, w0 = g.lineWidth, n = 15, m = Math.max(6, Math.min(17, Math.round(h / w0 / 7))); for (const s of [-1, 1]) line(g, Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [x + (X - x) * t * t + s * w * (1.25 - 0.45 * t), y + (Y - y) * t]; }), w * 0.3);
  g.lineWidth = w0 * 0.7; for (let i = 1; i < n; i++) { const t = i / n, c = x + (X - x) * t * t, q = y + (Y - y) * t, k = w * (1.2 - 0.45 * t); line(g, [[c - k, q - k * 0.6], [c - k * 0.2, q + k * 0.35], [c + k, q - k * 0.5]], w * 0.3); }
  for (const a of [-3.35, -3.0, -2.6, -2.2, -1.85, -1.5, -1.15, -0.8, -0.4, -0.05, 0.25]) { // a frond: a rib that hangs over, with short strokes on both sides
    const L = R * (0.88 + 0.2 * r01(seed)), c = [X + Math.cos(a) * L * 0.55, Y + Math.sin(a) * L * 0.85 - L * 0.16], e = [X + Math.cos(a) * L, Y + Math.sin(a) * L * 0.72 + L * 0.3], P = (t) => [(1 - t) ** 2 * X + 2 * t * (1 - t) * c[0] + t * t * e[0], (1 - t) ** 2 * Y + 2 * t * (1 - t) * c[1] + t * t * e[1]];
    g.lineWidth = w0 * 0.62; line(g, Array.from({ length: 8 }, (_, i) => P(i / 7)), 0.4); for (let i = 1; i < m; i++) { const t = 0.1 + 0.9 * i / m, p = P(t), q = P(t + 0.03), b = Math.atan2(q[1] - p[1], q[0] - p[0]), l = L * 0.21 * Math.sin(Math.min(1, t * 1.25 + 0.16) * Math.PI * 0.86 + 0.12); for (const s of [-1, 1]) line(g, [p, [p[0] + Math.cos(b + s * 0.75) * l, p[1] + Math.sin(b + s * 0.75) * l + l * 0.14]], l * 0.2); }
  }
  for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.08 + 0.84 * i / 8), l = h * (0.05 + 0.05 * r01(i + 3)); line(g, [[x + (i - 4) * h * 0.022, y], [x + (i - 4) * h * 0.03 + Math.cos(a) * l, y + Math.sin(a) * l]], 1); } g.lineWidth = w0;
}
/** The fountain of La Fontaine: (x, y) is the middle of the pool, w its width. `wet`: with the threads that fall from the big bowl. */
export function fountain(g, x, y, w, wet = true) {
  const u = w / 100, w0 = g.lineWidth, k = u * 0.35, by = y - 27 * u; oval(g, x, y, 50 * u, 11.5 * u, k, 0, TAU, 70); oval(g, x, y - 0.6 * u, 46.5 * u, 9.6 * u, k, 0, TAU, 70); oval(g, x, y - 1 * u, 12 * u, 2.6 * u, k);
  const urn = [[5, -1.5], [5, -5], [3.6, -6.5], [5.5, -9], [7.6, -14], [7.2, -18.5], [4.6, -21], [6.4, -22.5], [6.4, -24]]; for (const s of [-1, 1]) line(g, urn.map(([a, b]) => [x + s * a * u, y + b * u]), k); for (const [a, b] of [[5, -5], [3.6, -6.5], [4.6, -21], [6.4, -23]]) oval(g, x, y + b * u, a * u, 0.9 * u, 0, 0, Math.PI, 9);
  g.lineWidth = w0 * 0.7; for (const s of [-0.66, -0.25, 0.25, 0.66]) line(g, urn.slice(3, 7).map(([a, b]) => [x + s * a * u, y + b * u + 0.7 * u]), k);
  g.lineWidth = w0; oval(g, x, by, 27 * u, 3.1 * u, k, 0, TAU, 50); oval(g, x, by + 0.8 * u, 25 * u, 2.1 * u, k, Math.PI, TAU, 30); line(g, Array.from({ length: 17 }, (_, i) => { const t = i / 16 * 2 - 1; return [x + t * 27 * u, by + 0.8 * u + 3.6 * u * Math.sqrt(1 - t * t)]; }), k);
  // the water: threads of short strokes from the bowl, a small dome of it on top and a spray over that
  g.lineWidth = w0 * 0.75; for (let i = 0; wet && i < 27; i++) { const t = (i + 0.5) / 27 * 2 - 1, X = x + t * 26.6 * u, top = by + 3.2 * u * Math.sqrt(1 - t * t) + u, low = y + 5.5 * u * Math.sqrt(1 - t * t) - 4 * u; if (Math.abs(t) < 0.3 && i % 2) continue; for (let q = top + r01(i) * 3 * u; q < low;) { const l = (1.2 + 2.6 * r01(seed++)) * u; line(g, [[X, q], [X, Math.min(low, q + l)]], 0.3); q += l + (0.8 + 1.4 * r01(seed++)) * u; } }
  for (let i = 0; i < 13; i++) { const t = i / 12 * 2 - 1; line(g, [[x + t * 7 * u, by - 8.4 * u + t * t * 1.2 * u], [x + t * 8.8 * u, by - 7 * u + t * t * u], [x + t * 9.4 * u, by - 1.4 * u]], 0.4); } for (const t of [-1, -0.5, 0, 0.5, 1]) line(g, [[x + t * 0.7 * u, by - 14 * u + Math.abs(t) * u], [x + t * 2.6 * u, by - 12 * u], [x + t * 3.8 * u, by - 8.8 * u]], 0.4);
  g.fillStyle = g.strokeStyle; for (let i = 0; i < 11; i++) { const a = -Math.PI * (0.12 + 0.76 * i / 10), q = (3.2 + (i % 2) * 1.5) * u; g.beginPath(); g.arc(x + Math.cos(a) * q, by - 13.4 * u + Math.sin(a) * q * 0.7, 0.32 * u, 0, 7); g.fill(); }
  for (let i = 0; i < 30; i++) { const a = r01(i + 60) * TAU, q = 0.35 + 0.6 * r01(i + 160), X = x + Math.cos(a) * q * 45 * u, Y = y + Math.sin(a) * q * 8.8 * u, l = (1.4 + 2.4 * r01(i)) * u; line(g, [[X - l, Y], [X, Y + 0.45 * u], [X + l, Y]], 0.4); } g.lineWidth = w0;
}
/** Two people dancing, h high, standing on (x, y). `paper` covers what lies behind them. */
export function dancers(g, x, y, h, paper) {
  const P = (l) => l.map(([a, b]) => [x + a * h, y - b * h]), shape = (l) => { g.fillStyle = paper; g.beginPath(); P(l).forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fill(); line(g, P(l), h * 0.008, true); }, head = (a, b, long) => { g.fillStyle = paper; g.beginPath(); g.arc(x + a * h, y - b * h, 0.062 * h, 0, 7); g.fill(); g.stroke(); g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(x + a * h, y - (b + 0.018) * h, 0.066 * h, long ? 2.6 : 3.3, long ? 6.6 : 6.1); g.fill(); };
  shape([[-0.2, 0.8], [-0.1, 0.81], [-0.07, 0.56], [0, 0.2], [-0.16, 0.16], [-0.31, 0.2], [-0.2, 0.55]]); for (const a of [-0.2, -0.1]) line(g, P([[a, 0.17], [a - 0.01, 0.02], [a - 0.06, 0]]), 0.5);
  shape([[-0.02, 0.83], [0.13, 0.83], [0.17, 0.6], [0.15, 0.46], [0.24, 0.02], [0.17, 0.0], [0.08, 0.36], [0.05, 0.0], [-0.03, 0.0], [0, 0.46], [-0.02, 0.6]]); shape([[0.04, 0.82], [0.0, 0.75], [-0.24, 0.72], [-0.5, 0.71], [-0.53, 0.755], [-0.24, 0.78]]); head(-0.13, 0.9, true); head(0.05, 0.93, false);
}
const sky = (g, w, h, n, r, keep = () => true, from = 0) => { const got = []; for (let i = 0; i < n * 8 && got.length < n; i++) { const x = r01(i * 2 + from) * w, y = r01(i * 2 + 1 + from) * h, q = r * (0.55 + 0.7 * r01(i + from + 9)); if (x < q || x > w - q || y < q || y > h - q || !keep(x, y) || got.some((p) => Math.hypot(p[0] - x, p[1] - y) < r * 4.2)) continue; got.push([x, y]); g.globalAlpha = 0.6 + 0.4 * r01(i + 5); star(g, x, y, q, i); } g.globalAlpha = 1; };

// ---------- the sheets ----------
const LATIN = '"Mrs Saint Delafield", "Snell Roundhand", "Savoye LET", "Apple Chancery", "Segoe Script", "Dancing Script", cursive', ARAB = '"Aref Ruqaa", "Diwan Thuluth", "DecoType Naskh", "Farah", "Aldhabi", "Geeza Pro", "Noto Naskh Arabic", "Noto Sans Arabic", Tahoma, serif', PLAIN = '"Helvetica Neue", Helvetica, Arial, sans-serif';
/** The letters of the invitation: free fonts under the SIL Open Font License (fonts/OFL.txt). Fetched once, and only for somebody who comes to the wedding; without them the game goes on in the letters of the device. */
let asked = null; export const letters = () => asked ||= Promise.race([new Promise((r) => setTimeout(r, 4000)), Promise.all([['Aref Ruqaa', 'aref-ruqaa-400', '400'], ['Aref Ruqaa', 'aref-ruqaa-700', '700'], ['Mrs Saint Delafield', 'mrs-saint-delafield-400', '400'], ['Playfair', 'playfair-300', '300']].map(async ([name, file, weight]) => { try { document.fonts.add(await new FontFace(name, `url(${new URL(`fonts/${file}.woff2`, import.meta.url)})`, { weight }).load()); } catch (e) { console.warn('font skipped:', file, e.message); } }))]);
/** Both names in both scripts, woven into each other as on the invitation: [text, x, y of its top, size, Arabic] on a field of 160 by 124. */
export const LOCKUP = ([lama, taymour]) => [[lama, 108, -3, 60, true], [taymour, 2, 46, 56, true], ['Lama', 3, 28, 42, false], ['Taymour', 66, 80, 42, false]];
/** x: the middle, y: the top, s: the width. */
export function names(g, x, y, s) {
  const u = s / 160; g.save(); g.fillStyle = g.strokeStyle; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; for (const [text, X, Y, size, ar] of LOCKUP(COUPLE_AR)) { g.direction = ar ? 'rtl' : 'ltr'; g.font = `${ar ? 'bold ' : ''}${size * u}px ${ar ? ARAB : LATIN}`; const m = g.measureText(text), top = y + Y * u + (size * u + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2; g.fillText(text, x - s / 2 + X * u, top); if (!ar) { g.lineWidth = u * 0.5; g.strokeText(text, x - s / 2 + X * u, top); } } g.restore();
}
const spaced = (g, text, x, y, px, gap, max) => { g.font = `${px}px ${PLAIN}`; const w = (q) => [...text].reduce((a, c) => a + g.measureText(c).width + q, -q); if (w(gap) > max) gap -= (w(gap) - max) / text.length; g.textAlign = 'left'; let X = x - w(gap) / 2; for (const c of text) { g.fillText(c, X, y); X += g.measureText(c).width + gap; } g.textAlign = 'center'; };
function sheet(w, h, paper, ink, draw) {
  const c = document.createElement('canvas'), k = LITE ? 0.5 : 1; c.width = w * k; c.height = h * k; const g = c.getContext('2d'); g.scale(k, k); if (paper) { g.fillStyle = paper; g.fillRect(0, 0, w, h); } g.strokeStyle = ink; g.lineCap = g.lineJoin = 'round'; seed = 1; draw(g, w, h);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return map;
}
/** The side of a round tablecloth: the drawing of the invitation, all the way round. */
export const clothSide = () => { const m = sheet(1024, 300, NIGHT, CREAM, (g, w, h) => {
  g.lineWidth = 3; line(g, Array.from({ length: 33 }, (_, i) => [i * 32, h - 12]), 1.4); g.lineWidth = 2; line(g, Array.from({ length: 33 }, (_, i) => [i * 32, h - 21]), 1.4); g.lineWidth = 2.6; palm(g, 330, 262, 214, 0.02); palm(g, 690, 262, 184, -0.02); fountain(g, 512, 246, 268); dancers(g, 404, 270, 76, NIGHT); g.lineWidth = 3; moon(g, 832, 84, 38); sky(g, w, h - 40, 15, 13, (x) => x < 235 || x > 775 && (x < 780 || x > 880)); }); m.wrapS = THREE.RepeatWrapping; m.repeat.x = 2; return m; };
/** Its top: stars, and a thin line along the edge. */
export const clothTop = () => sheet(512, 512, NIGHT, CREAM, (g, w) => { g.lineWidth = 2.6; oval(g, 256, 256, 240, 240, 1.6, 0, TAU, 90); sky(g, w, w, 26, 15, (x, y) => { const d = Math.hypot(x - 256, y - 256); return d < 215 && d > 70; }); });
/** The carpet of the aisle, twelve metres of night sky with the names where she comes in and the moon where she stops. */
export const carpet = () => sheet(384, 3072, NIGHT, CREAM, (g, w, h) => {
  g.lineWidth = 4; for (const x of [16, w - 16]) line(g, Array.from({ length: 97 }, (_, i) => [x, i * 32]), 2); g.lineWidth = 2.2; for (const x of [28, w - 28]) line(g, Array.from({ length: 97 }, (_, i) => [x, i * 32]), 2);
  g.lineWidth = 3.4; moon(g, w / 2, 300, 78); g.lineWidth = 3; palm(g, 106, h - 520, 176, 0.03); palm(g, 284, h - 520, 146, -0.03); fountain(g, w / 2, h - 500, 236); names(g, w / 2, h - 440, 270); g.lineWidth = 3; sky(g, w - 80, h - 40, 74, 19, (x, y) => (y < 190 || y > 410) && (y < h - 740 || y > h - 190), 40); });
/** The cover on the back of a chair. */
export const chairBack = () => sheet(256, 256, NIGHT, CREAM, (g) => { g.lineWidth = 6; star(g, 128, 122, 62, -Math.PI / 2); g.lineWidth = 4; for (const [x, y, r] of [[42, 48, 16], [214, 60, 13], [52, 206, 13], [208, 204, 17]]) star(g, x, y, r, x); });
/** One tier of the cake, blue on cream. */
export const cakeSide = () => { const m = sheet(1024, 192, '#fbf6ec', NIGHT, (g, w, h) => { g.lineWidth = 2.5; palm(g, 366, 180, 168, 0.02); palm(g, 660, 180, 146, -0.02); fountain(g, 512, 162, 230); g.lineWidth = 3.4; moon(g, 800, 66, 34); sky(g, w, h - 14, 12, 15, (x) => x < 270 || x > 745 && (x < 755 || x > 850)); }); m.wrapS = THREE.RepeatWrapping; return m; };
/** The board inside the gate: the invitation itself. */
export const board = () => sheet(720, 1010, NIGHT, CREAM, (g, w, h) => {
  g.lineWidth = 3; sky(g, w, h, 34, 12, (x, y) => !(x > 66 && x < 670 && y > 70 && y < 975)); moon(g, 608, 122, 48); names(g, w / 2, 74, 372); g.lineWidth = 2.6; palm(g, 196, 690, 330, 0.03); palm(g, 556, 690, 268, -0.03); fountain(g, 372, 676, 400); dancers(g, 176, 736, 112, NIGHT);
  g.fillStyle = CREAM; g.textAlign = 'center'; g.direction = 'rtl'; g.font = `46px ${ARAB}`; g.fillText(MET.ar, w / 2, 826); g.direction = 'ltr'; spaced(g, MET.en.toUpperCase(), w / 2, 866, 22, 5, 560); g.lineWidth = 2; for (const s of [-1, 1]) line(g, [[w / 2 + s * 60, 904], [w / 2 + s * 150, 904]], 1); for (const x of [-28, 0, 28]) star(g, w / 2 + x, 904, x ? 7 : 11, 1); spaced(g, `BAHRAIN · ${DAY.toUpperCase()}`, w / 2, 952, 22, 5, 560); });

// ---------- shapes ----------
/** A little flower that is also a star of the invitation, looking towards +z. One layer thin, so its material has to show both sides. */
export function blossom(r, points = 5) {
  const n = points * (LITE ? 4 : 6), V = [], q = Array.from({ length: n }, (_, i) => { const t = i / n * TAU, k = r * (0.4 + 0.62 * Math.abs(Math.cos(points * t / 2)) ** 0.7); return [Math.cos(t) * k, Math.sin(t) * k, r * 0.3 * (k / r) ** 2]; }); for (let i = 0; i < n; i++) { const a = q[i], b = q[(i + 1) % n]; V.push(0, 0, 0, ...a, ...b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.computeVertexNormals(); return g;
}
/** The turn that makes +z look along (x, y, z), in the order that merge() uses. */
export const facing = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [Math.atan2(-y / l, z / l), Math.asin(Math.max(-1, Math.min(1, x / l)))]; };
/** A star or a moon bent out of thin wire, r in metres, upright and looking towards +z. */
export function wire(kind, r, t = r * 0.055) { const pts = kind === 'moon' ? moonLine(14).map(([x, y]) => new THREE.Vector3(x * r, y * r, 0)) : Array.from({ length: 25 }, (_, i) => { const a = i / 25 * TAU + Math.PI / 2, q = starAt(i / 25 * TAU, r); return new THREE.Vector3(Math.cos(a) * q, Math.sin(a) * q, 0); }); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'catmullrom', kind === 'moon' ? 0.2 : 0.5), kind === 'moon' ? 56 : 40, t, 5, true); }
/** A cloth over a round table: folds that open towards the ground. Its picture runs once round it. */
export function drape(r, h, folds = 13) {
  const rows = 6, g = new THREE.LatheGeometry(Array.from({ length: rows + 1 }, (_, i) => { const t = i / rows; return new THREE.Vector2(r * (1.13 - 0.13 * Math.sqrt(t)), 0.012 + (h - 0.012) * t); }), LITE ? 40 : 78), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), k = 1 + 0.035 * (1 - a.getY(i) / h) * Math.sin(Math.atan2(x, z) * folds); a.setX(i, x * k); a.setZ(i, z * k); } g.computeVertexNormals(); return g;
}
