// Blue street name plates on house corners, and the overhead signs of the big roads.
import { L, mul } from '../facadekit.js';
import { isArabic, DOWN, UP } from './shops-ink.js';
import { baseOf } from './buildings.js';
import { SIGNS } from './shops-signs-data.js';
import { plan } from './shops-signs-plan.js';
import { here } from '../cities/here.js';
import { streets } from '../cities/gulf.js';

const WHITE = [232, 234, 230];

// ---------- street name plates ----------
/** What a plate says. Streets that are only numbered carry the number of their sector first: 16-14 is street 14 of sector 16. */
export function plateText(r) {
  const n = r.name && r.name !== 'undefined' ? r.name.trim() : '', ar = isArabic(n) ? n : '', la = (r.latin && r.latin !== 'undefined' ? r.latin : isArabic(n) ? '' : n).trim(), m = /(?:^|\s)(\d{1,2})-(\d{1,3})\b/.exec(n + ' ' + la);
  return ar || la ? { ar: ar || (m && /^(rue|street)/i.test(la) ? `شارع ${m[1]}-${m[2]}` : ''), la, sector: m ? m[1] : '' } : null;
}
export function* namePlates(C, fronts, low) {
  const { plates } = streets().signs; if (!plates) return; const { t, wide, q, ink, paint } = C, white = paint(plates.ink), nodes = new Map();
  for (const r of t.roads) { if (r.tunnel || r.bridge) continue; r.ids.forEach((id, i) => { const p = r.pts[i]; if (p[0] < t.x - 25 || p[1] < t.z - 25 || p[0] > t.x + t.size + 25 || p[1] > t.z + t.size + 25) return; let j = nodes.get(id); if (!j) nodes.set(id, j = { x: p[0], z: p[1], arms: [] });
    for (const k of [i - 1, i + 1]) { const o = r.pts[k]; if (!o) continue; const l = Math.hypot(o[0] - p[0], o[1] - p[1]); if (l > 0.5) j.arms.push({ r, dx: (o[0] - p[0]) / l, dz: (o[1] - p[1]) / l }); } }); }
  yield; if (plates.on === 'post') { yield* namePosts(C, nodes, plates, white); return; } const cells = new Map(), key = (x, z) => Math.floor(x / 30) + ',' + Math.floor(z / 30); let count = 0;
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
  const { plates } = streets().signs;
  const T = [n[1], -n[0]], W = 0.44, H = sector ? 0.31 : 0.25, D = 0.09, at = (v) => [o[0] + n[0] * (D + 0.022), y + v, o[1] + n[1] * (D + 0.022)];
  q.box(o, T, n, -W, W, y - H, y + H, 0, D, L.metal, plates.edge); q.box(o, T, n, -W + 0.022, W - 0.022, y - H + 0.022, y + H - 0.022, D, D + 0.012, L.metal, plates.bg);
  const up = sector ? 0.06 : 0; if (ar && la) { ink.put(ar, at(0.11 + up), n, 0.27, 0.8, white); ink.put(la, at(-0.1 + up), n, 0.2, 0.8, white); } else ink.put(ar || la, at(up), n, 0.28, 0.8, white);
  if (sector) ink.put(plates.sector.replace('#', sector), at(-0.225), n, 0.13, 0.8, white);
}

/** Name plates on a post at the corner of the pavement, one for each street that meets there, each running along its own street. */
function* namePosts(C, nodes, plates, white) {
  const { t, wide, q, ink } = C, done = [], [W, H] = plates.size || [0.6, 0.17]; let count = 0;
  for (const j of nodes.values()) {
    if (++count % 40 === 0) yield; if (j.arms.length < 3 || wide.terrain.inCore(j.x, j.z) || j.x < t.x || j.z < t.z || j.x >= t.x + t.size || j.z >= t.z + t.size) continue;
    const names = new Map(); for (const a of j.arms) { if (/^(motorway|trunk)/.test(a.r.kind)) continue; const s = plateText(a.r); if (s && !names.has(s.ar + s.la)) names.set(s.ar + s.la, { ...s, a }); } const list = [...names.values()].slice(0, 2); if (!list.length || done.some((d) => Math.hypot(d.x - j.x, d.z - j.z) < 40)) continue;
    const arms = j.arms.map((a) => ({ t: Math.atan2(a.dz, a.dx), w: a.r.width / 2 })).sort((a, b) => a.t - b.t); let spot = null; // between two neighbouring streets, on the first bit of free pavement
    for (let i = 0; i < arms.length && !spot; i++) { const a = arms[i], b = arms[(i + 1) % arms.length], gap = (b.t - a.t + Math.PI * 2) % (Math.PI * 2) || Math.PI * 2; if (gap < 0.7 || gap > 3.4) continue; const m = a.t + gap / 2, c = Math.cos(m), s = Math.sin(m); for (let d = 4; d < 26; d += 1) { const x = j.x + c * d, z = j.z + s * d, e = C.clear(x, z); if (e < 0.7 || (t.kerb && (t.kerb(x, z) < 0.45 || t.median?.(x, z) > 0))) continue; /* a car park or the wedge between two streets is no place for a post */ if (e < 2.4 && !C.solid(x, z, 0.4)) spot = [x, z]; break; } }
    if (!spot) continue; done.push(j); const y = C.y(...spot), n0 = [0, 1], T0 = [1, 0]; q.box(spot, T0, n0, -0.035, 0.035, y - 0.3, y + 2.62 + list.length * (H * 2 + 0.04), -0.035, 0.035, L.metal, plates.post, { back: true });
    list.forEach((s, i) => { const T = [s.a.dx, s.a.dz], n = [-T[1], T[0]], v = y + 2.62 + H + i * (H * 2 + 0.04); q.box(spot, T, n, -W, W, v - H, v + H, -0.028, 0.028, L.metal, plates.edge, { back: true }); for (const k of [1, -1]) { const N = [n[0] * k, n[1] * k], Tk = [T[0] * k, T[1] * k], at = (u) => [spot[0] + N[0] * 0.042, v + u, spot[1] + N[1] * 0.042]; q.box(spot, Tk, N, -W + 0.015, W - 0.015, v - H + 0.015, v + H - 0.015, 0.028, 0.034, L.metal, plates.bg);
      if (s.ar && s.la) { ink.put(s.ar, at(H * 0.42), N, H * 1.05, W * 1.85, white); ink.put(s.la, at(-H * 0.45), N, H * 0.8, W * 1.85, white); } else ink.put(s.ar || s.la, at(0), N, H * 1.3, W * 1.85, white); } });
  }
}

// ---------- overhead signs ----------
// Which sign stands where is worked out beforehand by tools/city/roadsigns.mjs: the shortest drive to every place, from every fork of the big roads.
// Where the big roads lead stands in the city's streets.signs.places: [Arabic, Latin, long distance (1) or district (0), reach in metres, x, z, ...more x, z]. Beirut's signs are worked out beforehand, those of the other cities while the game loads.
export { PLACES } from '../cities/beirut/streets.js';
const BEIRUT = () => SIGNS.map(([x, z, dx, dz, w, ends, cells]) => ({ x, z, dx, dz, w, ends: ends.map(([k, ex, ez]) => ({ k, x: ex, z: ez })), cells: cells.map(([p, turn, on]) => ({ p, turn, straight: !!on })) }));
let ALL = null, of = null;
/** Works out the city's signs, once per game. Gives the page a rest now and then. */
export async function planSigns(wide) {
  if (ALL && of === wide) return; of = wide; if (!here.loaded || here.place.id === 'beirut') { ALL = BEIRUT(); return; } const out = [], { places } = streets().signs; ALL = out; if (!places.length) return;
  let end = performance.now() + 12; for (const _ of plan(wide, out, places)) if (performance.now() > end) { await new Promise((r) => setTimeout(r)); if (of !== wide) return; end = performance.now() + 12; }
}
export function* roadSigns(C) {
  const { t, wide, q, ink, paint } = C, { places: PLACES, boards } = streets().signs, steel = boards.steel, white = paint(boards.ink), frame = boards.edge; if (!ALL) ALL = BEIRUT();
  for (const s of ALL) {
    if (s.x < t.x || s.z < t.z || s.x >= t.x + t.size || s.z >= t.z + t.size) continue; const ends = s.ends.filter((e) => !C.solid(e.x, e.z, 0.5)); if (!ends.length) continue;
    const n = [-s.dx, -s.dz], T = [n[1], -n[0]], o = [s.x, s.z], y = C.y(s.x, s.z), m = s.cells.length, w = Math.min(3.5, (s.w + 1.2) / m), h = w * 0.52, Y = y + 5.7, half = s.w / 2 + 0.8; // T points to the driver's right
    for (const e of ends) { const gy = C.y(e.x, e.z); q.box([e.x, e.z], T, n, -0.15, 0.15, gy - 0.4, Y + h * 0.85, -0.15, 0.15, L.metal, steel, { back: true, bottom: false }); q.box([e.x, e.z], T, n, -0.35, 0.35, gy - 0.4, gy + 0.25, -0.35, 0.35, L.concrete, [176, 172, 164], { back: true, bottom: false }); wide.wall(t, [e.x - 0.2, e.z], [e.x + 0.2, e.z], 3); }
    const a = ends.length > 1 ? -half : Math.min(ends[0].k * half, -m * w / 2), b = ends.length > 1 ? half : Math.max(ends[0].k * half, m * w / 2); for (const v of [0.25, 0.75]) q.box(o, T, n, a, b, Y + h * v - 0.09, Y + h * v + 0.09, -0.12, 0.06, L.metal, steel, { back: true });
    s.cells.forEach((c, i) => { const [ar, la, far] = PLACES[c.p], x0 = (i - m / 2) * w + 0.04, x1 = x0 + w - 0.08, mid = (x0 + x1) / 2, bg = far ? boards.far : boards.near, at = (v) => [o[0] + T[0] * mid + n[0] * 0.17, Y + h * v, o[1] + T[1] * mid + n[1] * 0.17];
      q.box(o, T, n, x0, x1, Y, Y + h, 0.07, 0.14, L.metal, frame, { back: true }); q.box(o, T, n, x0 + 0.05, x1 - 0.05, Y + 0.05, Y + h - 0.05, 0.14, 0.15, L.metal, bg);
      ink.put(ar, at(0.78), n, h * 0.38, w - 0.4, white); ink.put(la, at(0.5), n, h * 0.29, w - 0.4, white); const k = Math.abs(c.turn); ink.put(c.straight ? DOWN : UP, at(0.2), n, h * 0.36, w, white, undefined, c.straight ? 0 : Math.sign(c.turn) * (k > 1.15 ? Math.PI / 2 : Math.PI / 4)); });
    yield;
  }
}
/** For checking: every sign with what it says. */
export const signList = () => (ALL || BEIRUT()).map((s) => ({ x: Math.round(s.x), z: Math.round(s.z), to: [Math.round(s.dx * 10) / 10, Math.round(s.dz * 10) / 10], says: s.cells.map((c) => streets().signs.places[c.p][1] + ' ' + (c.straight ? 'ahead' : Math.round(c.turn * 57))) }));
