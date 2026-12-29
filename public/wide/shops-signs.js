// Blue street name plates on house corners, and the overhead signs of the big roads.
import { L, mul } from '../facadekit.js';
import { isArabic, DOWN, UP } from './shops-ink.js';
import { baseOf } from './buildings.js';
import { SIGNS } from './shops-signs-data.js';

const WHITE = [232, 234, 230], BLUE = [24, 66, 142];

// ---------- street name plates ----------
/** What a plate says. Streets that are only numbered carry the number of their sector first: 16-14 is street 14 of sector 16. */
export function plateText(r) {
  const n = r.name && r.name !== 'undefined' ? r.name.trim() : '', ar = isArabic(n) ? n : '', la = (r.latin && r.latin !== 'undefined' ? r.latin : isArabic(n) ? '' : n).trim(), m = /(?:^|\s)(\d{1,2})-(\d{1,3})\b/.exec(n + ' ' + la);
  return ar || la ? { ar: ar || (m && /^(rue|street)/i.test(la) ? `شارع ${m[1]}-${m[2]}` : ''), la, sector: m ? m[1] : '' } : null;
}
export function* namePlates(C, fronts, low) {
  const { t, wide, q, ink, paint } = C, white = paint('#f6f7f3'), nodes = new Map();
  for (const r of t.roads) { if (r.tunnel || r.bridge) continue; r.ids.forEach((id, i) => { const p = r.pts[i]; if (p[0] < t.x - 25 || p[1] < t.z - 25 || p[0] > t.x + t.size + 25 || p[1] > t.z + t.size + 25) return; let j = nodes.get(id); if (!j) nodes.set(id, j = { x: p[0], z: p[1], arms: [] });
    for (const k of [i - 1, i + 1]) { const o = r.pts[k]; if (!o) continue; const l = Math.hypot(o[0] - p[0], o[1] - p[1]); if (l > 0.5) j.arms.push({ r, dx: (o[0] - p[0]) / l, dz: (o[1] - p[1]) / l }); } }); }
  yield; const cells = new Map(), key = (x, z) => Math.floor(x / 30) + ',' + Math.floor(z / 30); let count = 0;
  for (const b of t.buildings) { // house corners, by 30 m squares
    if (b.hidden || b.custom || b.stone || b.minH > 0.5 || b.h < 4.5 || b.kind === 'roof') continue; let A = 0; const P = b.pts; for (let i = 0, j = P.length - 1; i < P.length; j = i++) A += P[j][0] * P[i][1] - P[i][0] * P[j][1];
    for (let i = 0; i < P.length; i++) { const a = P[i], c = P[(i + 1) % P.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l < 2.2) continue; const dx = (c[0] - a[0]) / l, dz = (c[1] - a[1]) / l, s = A > 0 ? 1 : -1, n = [dz * s, -dx * s]; for (const [p, d] of [[a, 1], [c, -1]]) { const k = key(p[0], p[1]); if (!cells.has(k)) cells.set(k, []); cells.get(k).push({ x: p[0], z: p[1], dx: dx * d, dz: dz * d, n, b }); } }
    if (++count % 25 === 0) yield;
  }
  const done = [], shopAt = (x, z, n) => fronts.find((f) => f.signTop && f.at.nx * n[0] + f.at.nz * n[1] > 0.9 && Math.hypot(f.at.x - x, f.at.z - z) < f.signHalf + 0.6);
  for (const j of nodes.values()) {
    if (j.arms.length < 3 || wide.terrain.inCore(j.x, j.z)) continue; const seen = new Set();
    for (const a of j.arms) {
      if (/^motorway/.test(a.r.kind)) continue; const text = plateText(a.r); if (!text) continue; const id = text.ar + '|' + text.la; if (seen.has(id) || done.some((d) => d.id === id && Math.hypot(d.x - j.x, d.z - j.z) < 45)) continue;
      let best = null, score = 34; const w = a.r.width / 2;
      for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const c of cells.get(key(j.x + u * 30, j.z + v * 30)) || []) {
        if (c.dx * a.dx + c.dz * a.dz < 0.88) continue; const rx = c.x - j.x, rz = c.z - j.z, along = rx * a.dx + rz * a.dz, side = rx * a.dz - rz * a.dx, off = Math.abs(side); // the wall runs away from the crossing, beside the street, and looks at it
        if (along < 0.5 || along > 26 || off > w + 10 || off < w * 0.6 || (c.n[0] * a.dz - c.n[1] * a.dx) * Math.sign(side) > -0.8) continue; let s = along + (off - w) * 1.2; if (s < score) { const x = c.x + c.dx * 0.95 + c.n[0] * 0.2, z = c.z + c.dz * 0.95 + c.n[1] * 0.2; if (shopAt(x, z, c.n)) s += 9; /* better a corner without a shop board */ if (s >= score) continue; const to = off - 0.4; if (wide.world.walls.cast(x, z, x + c.n[0] * to, z + c.n[1] * to) < 1) continue; score = s; best = c; }
      }
      if (!best) continue; seen.add(id); done.push({ id, x: j.x, z: j.z }); const c = best, x = c.x + c.dx * 0.95, z = c.z + c.dz * 0.95; if (x < t.x - 30 || x > t.x + t.size + 30) continue;
      let y = C.y(x + c.n[0] * 0.5, z + c.n[1] * 0.5) + 2.75; const shop = shopAt(x, z, c.n); if (shop) y = Math.max(y, shop.signTop + 0.32);
      if (!low.has(c.b)) low.set(c.b, baseOf(c.b, wide)); if (y + 0.4 > low.get(c.b) + c.b.h) continue; plate(C, [x, z], c.n, y, text, white);
    }
    if (seen.size) yield;
  }
}
function plate({ q, ink }, o, n, y, { ar, la, sector }, white) {
  const T = [n[1], -n[0]], W = 0.44, H = sector ? 0.31 : 0.25, D = 0.09, at = (v) => [o[0] + n[0] * (D + 0.022), y + v, o[1] + n[1] * (D + 0.022)];
  q.box(o, T, n, -W, W, y - H, y + H, 0, D, L.metal, WHITE); q.box(o, T, n, -W + 0.022, W - 0.022, y - H + 0.022, y + H - 0.022, D, D + 0.012, L.metal, BLUE);
  const up = sector ? 0.06 : 0; if (ar && la) { ink.put(ar, at(0.11 + up), n, 0.27, 0.8, white); ink.put(la, at(-0.1 + up), n, 0.2, 0.8, white); } else ink.put(ar || la, at(up), n, 0.28, 0.8, white);
  if (sector) ink.put(`Secteur ${sector} قطاع`, at(-0.225), n, 0.13, 0.8, white);
}

// ---------- overhead signs ----------
// Which sign stands where is worked out beforehand by tools/city/roadsigns.mjs: the shortest drive to every place, from every fork of the big roads.
// Where the big roads lead. Places far away are the points where their road leaves the map. [Arabic, Latin, long distance (green) or district (blue), reach in metres, x, z, ...more x, z]
export const PLACES = [
  ['المطار', 'Airport', 1, 450, -1250, 7700], ['وسط المدينة', 'Centre Ville', 1, 280, 0, 0], ['طرابلس', 'Tripoli', 1, 140, 4383, 133], ['صيدا', 'Saida', 1, 160, -2460, 11480, -2161, 10900], ['دمشق', 'Damascus', 1, 380, 4200, 5150],
  ['الحمرا', 'Hamra', 0, 240, -2216, -20], ['الروشة', 'Raouche', 0, 240, -2934, 879], ['فردان', 'Verdun', 0, 200, -2153, 1061], ['الكولا', 'Cola', 0, 200, -945, 2157], ['الأشرفية', 'Achrafieh', 0, 260, 1350, 900], ['المتحف', 'Musée', 0, 200, 830, 1818],
  ['المرفأ', 'Port', 0, 220, 950, -330], ['الدورة', 'Dora', 0, 260, 4000, 230], ['الجناح', 'Jnah', 0, 260, -2034, 3295], ['الأوزاعي', 'Ouzai', 0, 260, -2072, 5100], ['الحازمية', 'Hazmieh', 0, 300, 2901, 4586],
];
const ALL = SIGNS.map(([x, z, dx, dz, w, ends, cells]) => ({ x, z, dx, dz, w, ends: ends.map(([k, ex, ez]) => ({ k, x: ex, z: ez })), cells: cells.map(([p, turn, on]) => ({ p, turn, straight: !!on })) }));
export function* roadSigns(C) {
  const { t, wide, q, ink, paint } = C;
  const steel = [146, 150, 152], white = paint('#ffffff');
  for (const s of ALL) {
    if (s.x < t.x || s.z < t.z || s.x >= t.x + t.size || s.z >= t.z + t.size) continue; const ends = s.ends.filter((e) => !C.solid(e.x, e.z, 0.5)); if (!ends.length) continue;
    const n = [-s.dx, -s.dz], T = [n[1], -n[0]], o = [s.x, s.z], y = C.y(s.x, s.z), m = s.cells.length, w = Math.min(3.5, (s.w + 1.2) / m), h = w * 0.52, Y = y + 5.7, half = s.w / 2 + 0.8; // T points to the driver's right
    for (const e of ends) { const gy = C.y(e.x, e.z); q.box([e.x, e.z], T, n, -0.15, 0.15, gy - 0.4, Y + h * 0.85, -0.15, 0.15, L.metal, steel, { back: true, bottom: false }); q.box([e.x, e.z], T, n, -0.35, 0.35, gy - 0.4, gy + 0.25, -0.35, 0.35, L.concrete, [176, 172, 164], { back: true, bottom: false }); wide.wall(t, [e.x - 0.2, e.z], [e.x + 0.2, e.z], 3); }
    const a = ends.length > 1 ? -half : Math.min(ends[0].k * half, -m * w / 2), b = ends.length > 1 ? half : Math.max(ends[0].k * half, m * w / 2); for (const v of [0.25, 0.75]) q.box(o, T, n, a, b, Y + h * v - 0.09, Y + h * v + 0.09, -0.12, 0.06, L.metal, steel, { back: true });
    s.cells.forEach((c, i) => { const [ar, la, far] = PLACES[c.p], x0 = (i - m / 2) * w + 0.04, x1 = x0 + w - 0.08, mid = (x0 + x1) / 2, bg = far ? [22, 116, 84] : [28, 84, 168], at = (v) => [o[0] + T[0] * mid + n[0] * 0.17, Y + h * v, o[1] + T[1] * mid + n[1] * 0.17];
      q.box(o, T, n, x0, x1, Y, Y + h, 0.07, 0.14, L.metal, WHITE, { back: true }); q.box(o, T, n, x0 + 0.05, x1 - 0.05, Y + 0.05, Y + h - 0.05, 0.14, 0.15, L.metal, bg);
      ink.put(ar, at(0.78), n, h * 0.38, w - 0.4, white); ink.put(la, at(0.5), n, h * 0.29, w - 0.4, white); const k = Math.abs(c.turn); ink.put(c.straight ? DOWN : UP, at(0.2), n, h * 0.36, w, white, undefined, c.straight ? 0 : Math.sign(c.turn) * (k > 1.15 ? Math.PI / 2 : Math.PI / 4)); });
    yield;
  }
}
/** For checking: every sign with what it says. */
export const signList = () => ALL.map((s) => ({ x: Math.round(s.x), z: Math.round(s.z), to: [Math.round(s.dx * 10) / 10, Math.round(s.dz * 10) / 10], says: s.cells.map((c) => PLACES[c.p][1] + ' ' + (c.straight ? 'ahead' : Math.round(c.turn * 57))) }));
