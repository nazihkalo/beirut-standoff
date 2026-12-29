// Shared by port.js and hamra.js: cheap facades for large modern buildings, beams, name boards.
// A facade here is one recessed pane, a band per floor and a pier per bay, so a 30-storey side costs a few hundred triangles instead of a cut-out hole per window.
import * as THREE from 'three';
import { handOver } from '../../device.js';

const LAT = 33.8953, LON = 35.506, KZ = 111320, KX = KZ * Math.cos(LAT * Math.PI / 180);
/** Metres from downtown back to [lat, lon], which is how a site says where it is. */
export const geo = (x, z) => [LAT - z / KZ, LON + x / KX];
export const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

/** The outline running so that every edge has the outside in front of it (+z of the wall frame). */
export function outward(pts) { let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; } return a > 0 ? pts.slice().reverse() : pts; }
/** Runs fn(length, edge number, p, q) in the wall frame of every edge: x along it, z out. A generator that rests after every edge, so call it with yield*; fn may be one too, for long edges. */
export function* edges(A, pts, fn) { const r = outward(pts); for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.05) continue; const f = (g) => A.at(p[0], 0, p[1], Math.atan2(p[1] - q[1], q[0] - p[0]), g); let it, done = false; f(() => { it = fn(L, i, p, q); }); if (it?.next) while (!done) { f(() => { done = it.next().done; }); yield; } else yield; } }
export const low = (wide, pts) => Math.min(...pts.map((p) => wide.terrain.at(p[0], p[1])));
export const high = (wide, pts) => Math.max(...pts.map((p) => wide.terrain.at(p[0], p[1])));
export function roof(A, mat, pts, y, tint) { A.turned(() => A.face(mat, pts.map((p) => [p[0], -p[1]]), [], y, tint)); }
/** The outline moved outwards by d (inwards when negative). Good enough for outlines without needle corners. */
export function grow(pts, d) { const r = outward(pts), n = r.length, nor = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; }; return r.map((p, i) => { const a = nor(r[(i + n - 1) % n], p), b = nor(p, r[(i + 1) % n]), k = d / Math.max(0.4, 1 + a[0] * b[0] + a[1] * b[1]); return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k]; }); }
export function centre(pts) { let x = 0, z = 0; for (const p of pts) { x += p[0]; z += p[1]; } return [x / pts.length, z / pts.length]; }

/** One side of a building in its wall frame. fh floor height, bay, band = solid height per floor, pier = solid width per bay, d = how deep the panes sit, back = material of the panes, out = depth of balconies. */
export function panel(A, L, y0, y1, { mat = 'concrete', tint = '#ddd', fh = 3.5, bay = 4, band = 0.9, pier = 0.5, d = 0.35, back = 'glass', backTint = '#fff', out = 0, rail = null, proud = 0, plain = 1.6 }) {
  const Q = (m, x0, a, x1, b, z, t) => A.quad(m, [x0, a, z], [x1, a, z], [x1, b, z], [x0, b, z], t);
  if (L < plain) return Q(mat, 0, y0, L, y1, 0, tint);
  const n = Math.max(1, Math.round((y1 - y0) / fh)), h = (y1 - y0) / n, m = Math.max(1, Math.round(L / bay)), z = proud;
  Q(back, 0, y0, L, y1, -d, backTint); if (back === 'glass') Q(mat, 0, y0, L, y1, -d - 0.1, tint); // glass casts no shadow, so a plain wall hidden behind it does
  if (band) for (let k = 0; k <= n; k++) { const a = y0 + k * h, b = k === n ? y1 : Math.min(y1, a + band), c = k === n ? y1 - 0.5 : a; Q(mat, 0, c, L, b, 0, tint); if (k < n) A.quad(mat, [0, b, 0], [L, b, 0], [L, b, -d], [0, b, -d], tint); if (k) A.quad(mat, [0, c, -d], [L, c, -d], [L, c, 0], [0, c, 0], tint); }
  if (pier) for (let i = 0; i <= m; i++) { const x = L * i / m, a = i ? x - pier / 2 : 0, b = i < m ? x + pier / 2 : L; Q(mat, a, y0, b, y1, z + 0.01, tint); if (i) A.quad(mat, [a, y0, -d], [a, y0, z], [a, y1, z], [a, y1, -d], tint); if (i < m) A.quad(mat, [b, y0, z], [b, y0, -d], [b, y1, -d], [b, y1, z], tint); }
  if (out) for (let k = 1; k < n; k++) { const y = y0 + k * h; A.box(mat, 0.1, y - 0.12, 0, L - 0.1, y + 0.12, out, tint); if (rail) Q(rail, 0.1, y + 0.12, L - 0.1, y + 1.05, out - 0.05, tint); }
}
/** All sides of an outline the same way, with a flat roof and a parapet. */
export function* block(A, pts, y0, y1, o) { yield* edges(A, pts, (L) => panel(A, L, y0, y1, o)); roof(A, 'concrete', pts, y1 - 0.05, o.roof || '#a9a498'); }
/** Four-sided bar between two points. */
export function beam(A, mat, p, q, w, tint, h = w) {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1, u = d.map((v) => v / l), s = Math.abs(u[1]) > 0.98 ? [1, 0, 0] : (() => { const k = Math.hypot(u[0], u[2]); return [-u[2] / k, 0, u[0] / k]; })(), t = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]];
  const c = (o, a, b) => [0, 1, 2].map((i) => o[i] + s[i] * a * w / 2 + t[i] * b * h / 2), R = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let i = 0; i < 4; i++) { const a = R[i], b = R[(i + 1) % 4]; A.quad(mat, c(p, ...b), c(p, ...a), c(q, ...a), c(q, ...b), tint); }
}

// ---------- name boards: one small picture for all of them ----------
const BOARDS = [['forum', 'FORUM DE BEYROUTH', '#f2f2ee', '#2b3340'], ['phoenicia', 'PHOENICIA', '#efe9dc', '#5b4a2c'], ['monroe', 'hotel monroe', '#c9a896', '#ffffff'], ['bdl', 'مصرف لبنان   BANQUE DU LIBAN', '#3b3d40', '#e8e4d8'], ['gefinor', 'GEFINOR CENTER', '#4a3a30', '#f0ece4'], ['piccadilly', 'PICCADILLY   بيكاديللي', '#7c1f24', '#f4e4b8'], ['estral', 'ESTRAL', '#2f3f5a', '#f2f2f2'], ['commodore', 'LE COMMODORE', '#4b2a2a', '#ecdcb0'], ['concorde', 'CENTRE CONCORDE', '#33383d', '#f2f2f2'], ['v730', 'VERDUN 730', '#1f2226', '#f2f2f2'], ['v732', 'VERDUN 732', '#1f2226', '#f2f2f2'], ['dunes', 'DUNES', '#c2a26a', '#ffffff'], ['haigazian', 'HAIGAZIAN UNIVERSITY', '#e6dfcf', '#6b1f2b'], ['lau', 'LEBANESE AMERICAN UNIVERSITY', '#e9e5da', '#1d5a43'], ['zaitunay', 'ZAITUNAY BAY', '#f1efe9', '#2d5c74'], ['sanayeh', 'حديقة الصنائع   SANAYEH GARDEN', '#2f4a35', '#f2ecd8']];
let sign = null; const cut = new Map();
/** Draws the picture of all name boards, once. Call it while loading: it takes a few milliseconds. */
export function signs() {
  if (sign) return sign; const c = document.createElement('canvas'), H = 64; c.width = 1024; c.height = 1024; const x = c.getContext('2d'); x.textBaseline = 'middle'; x.textAlign = 'center';
  BOARDS.forEach(([id, text, bg, ink], i) => { x.font = '600 38px "Helvetica Neue", Arial, sans-serif'; const w = Math.min(1024, Math.ceil(x.measureText(text).width) + 56); x.fillStyle = bg; x.fillRect(0, i * H, 1024, H); x.fillStyle = ink; x.fillText(text, w / 2, i * H + H / 2 + 2, w - 20); cut.set(id, { u: w / 1024, v0: 1 - (i * H + H - 1) / 1024, v1: 1 - (i * H + 1) / 1024, r: w / H, bg }); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return (sign = new THREE.MeshStandardMaterial({ map: handOver(t), roughness: 0.7, vertexColors: true }));
}
/** A board h metres high centred on x in the current wall frame, its front at z and `deep` metres thick. */
export function board(A, ctx, id, x, y, h, z, deep = 0.3) {
  ctx.mats.boards ||= signs(); const s = cut.get(id), w = h * s.r / 2, B = '#6b6b68';
  A.quad('boards_', [x - w, y, z], [x + w, y, z], [x + w, y + h, z], [x - w, y + h, z], '#fff', null, [[0, s.v0], [s.u, s.v0], [s.u, s.v1], [0, s.v1]]); A.box('plain_', x - w, y, z - deep, x + w, y + h, z - 0.01, B); return w;
}
/** The side of a building that looks at a street: calls fn(length) in its wall frame. */
export function street(A, ctx, pts, fn) {
  const r = outward(pts), roads = ctx.wide.near.length ? new Set([...ctx.tile.roads, ...ctx.wide.near]) : ctx.tile.roads; let best = null;
  r.forEach((p, i) => { const q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 7) return; const x = (p[0] + q[0]) / 2 - (q[1] - p[1]) / L * 5, z = (p[1] + q[1]) / 2 + (q[0] - p[0]) / L * 5; let d = 1e9; for (const w of roads) if (w.drivable && !w.tunnel) d = Math.min(d, toLine(x, z, w.pts)); d -= Math.min(L, 30) * 0.12; if (!best || d < best.d) best = { d, p, q, L }; });
  if (!best) return; const { p, q, L } = best; A.at(p[0], 0, p[1], Math.atan2(p[1] - q[1], q[0] - p[0]), () => fn(L, ctx.wide.terrain.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)));
}
export function toLine(x, z, pts) { let d = 1e9; for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], dx = pts[i][0] - ax, dz = pts[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return d; }
