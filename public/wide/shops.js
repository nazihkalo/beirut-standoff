// Shop fronts, street name plates, road signs and fuel stations of one square.
// Every square makes at most three meshes: `base` (windows, boards, plates, posts), `near` (awnings, chairs, lamps: only drawn close by) and the lettering (shops-ink.js).
import * as THREE from 'three';
import { hash } from '../world.js';
import { L, Quads, facadeMaterials, hex, mul } from '../facadekit.js';
import { boardText } from '../storefronts.js';
import { LITE } from '../device.js';
import { Ink, FACES, ink as paint, isArabic } from './shops-ink.js';
import { namePlates, roadSigns, planSigns } from './shops-signs.js';
import { streets } from '../cities/gulf.js';
import { fuelStations } from './shops-fuel.js';
import { tidy, streetWalls, unnamed, covered } from './shops-more.js';
import { baseOf } from './buildings.js';
import { kinds, kindOf, crowded } from './shops-kinds.js';
import { kit, GOODS, terrace } from './shops-goods.js';

const NEAR = LITE ? 40 : 80, TEXT = LITE ? 110 : 190, FAR = LITE ? 200 : 330; // metres from the eye to the square
const BOARDS = { food: ['#6f2a22', '#1f3f35', '#8a5a2a', '#26343f', '#ece4d2'], style: ['#1c1c22', '#cfc6b6', '#4e2a3a', '#2f3b52', '#e9e6df'], service: ['#1d4467', '#125049', '#3a3f55', '#e6e6e2'], shop: ['#7d3322', '#24505f', '#9a7a34', '#33492f', '#e8dfc8'] };
const ROOMS = ['cafe', 'rest', 'bake', 'deli', 'rail', 'bags', 'goods', 'books', 'wares', 'desk']; // in the order of facadekit.js
const seed = (s) => { let h = 7; for (const c of s) h = Math.imul(h, 31) + c.codePointAt(0) | 0; return hash(Math.abs(h)); };
const dark = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11 < 140;

/** What a business looks like from outside: the room behind the glass, its board colours, and what stands in front. */
function look(f, r) {
  const t = f.type || '', out = { bg: BOARDS[f.kind][Math.floor(r * BOARDS[f.kind].length)] };
  if (/pharmacy|drug|chemist/.test(t)) return { bg: '#eef0ea', fg: '#0d6b41', room: 'desk', cross: true, word: 'صيدلية', edge: '#0d6b41' };
  if (/bank|credit_union/.test(t)) return { bg: ['#16324f', '#23262b', '#5a1f28', '#e4e2da'][Math.floor(r * 4)], room: 'desk', bank: true, word: streets().shops.bank };
  const key = kindOf(f), K = kinds()[key]; if (K) return { ...K, key, bg: K.bg[Math.floor(r * K.bg.length)], sign: K.sign[Math.floor(r * 97 % 1 * K.sign.length)], awning: K.awn > r * 31 % 1, word: f.word || '' };
  if (/bag|sport/.test(t)) return { ...out, room: 'bags' };
  if (/decor|gallery|home|carpet|antiq|kitchen|curtain|gift|art/.test(t)) return { ...out, room: 'wares', sign: 'letters' };
  return { ...out, room: f.kind === 'service' ? 'desk' : 'goods' };
}
/** The number that makes the shader show a given room behind the glass. Must match roomAt in facadekit.js. */
const roomKey = (room, r) => 255 * (Math.floor(r * 3) + (ROOMS.indexOf(room) + 0.5) / 12) / 3.7;

/** Everything the makers of one square share. */
function context(t, wide) {
  const q = new Quads(true), near = new Quads(true), ink = new Ink(), segs = [], W = wide.world.walls;
  for (const r of t.roads) if (r.drivable && !r.tunnel && !r.bridge) for (let i = 1; i < r.pts.length; i++) { const [a, b] = [r.pts[i - 1], r.pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 0.05) segs.push({ x: a[0], z: a[1], dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l, l, h: r.width / 2, r }); }
  const lanes = []; if (streets().shops.strip?.(t.x + 120, t.z + 120)) for (const r of t.roads) if (!r.drivable && !r.tunnel && !r.bridge && /^(footway|pedestrian|path)$/.test(r.kind)) for (let i = 1; i < r.pts.length; i++) { const [a, b] = [r.pts[i - 1], r.pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 0.05) lanes.push({ x: a[0], z: a[1], dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l, l, h: r.width / 2, r }); } // the lanes of a souq that no car can enter have shops too
  const off = (s, x, z) => { const u = Math.max(0, Math.min(s.l, (x - s.x) * s.dx + (z - s.z) * s.dz)); return Math.hypot(x - s.x - s.dx * u, z - s.z - s.dz * u); };
  const C = { t, wide, q, near, ink, hex, paint, segs, terraces: [], goods: [], old: crowded(t.x + 120, t.z + 120),
    /** Metres of pavement to the kerb as it is drawn (ground.js). */
    free: (x, z) => (t.kerb ? (t.motorway?.(x, z) || t.median?.(x, z) ? -1 : Math.min(t.kerb(x, z), C.clear(x, z) + 0.4)) : C.clear(x, z)),
    /** Does another shop front lie on this stretch of wall? */
    taken: (p, n, half, me) => C.fronts.some((f) => f !== me && f.at.nx * n[0] + f.at.nz * n[1] > 0.7 && Math.hypot(f.at.x - p[0], f.at.z - p[1]) < f.at.w / 2 + half),
    y: (x, z) => wide.y(x, z, wide.terrain.at(x, z)),
    /** Metres to the edge of the nearest carriageway, negative on it. */
    clear: (x, z) => { let d = 60; for (const s of segs) if (Math.abs(s.x - x) < s.l + d + s.h && Math.abs(s.z - z) < s.l + d + s.h) d = Math.min(d, off(s, x, z) - s.h); return d; },
    solid: (x, z, r) => !!W.resolve(x, z, r).hit || t.buildings.some((b) => b.minH < 3 && Math.hypot(b.pts[0][0] - x, b.pts[0][1] - z) < 90 && inside(b.pts, x, z)),
    lane: (x, z) => { let best = null, most = 5; for (const s of lanes) { const d = off(s, x, z); if (d < most) { most = d; const u = Math.max(0, Math.min(s.l, (x - s.x) * s.dx + (z - s.z) * s.dz)); best = { x: s.x + s.dx * u, z: s.z + s.dz * u, dx: s.dx, dz: s.dz, r: s.r }; } } return best; },
    nearest: (x, z, most) => { let best = null; for (const s of segs) { const d = off(s, x, z); if (d < most) { most = d; const u = Math.max(0, Math.min(s.l, (x - s.x) * s.dx + (z - s.z) * s.dz)); best = { x: s.x + s.dx * u, z: s.z + s.dz * u, dx: s.dx, dz: s.dz, r: s.r }; } } return best; },
    /** Makes the newest quads glow, from quad colour number `from` on. */
    glow: (m, from) => { for (let i = from + 3; i < m.c.length; i += 4) m.c[i] = 0; } };
  return C;
}
const inside = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };

function shopFront(C, f, low) {
  const { q, near, ink, wide } = C, { at } = f, n = [at.nx, at.nz], t = [n[1], -n[0]], o = [at.x, at.z], h = at.w / 2, id = f.key || f.name, r = seed(id), r2 = seed(id + 'x'), k = look(f, r2), flat = k.sign === 'paint' || k.sign === 'faded', light = k.sign === 'light', front = k.front || 'glass';
  const P = (s, y, d) => [o[0] + t[0] * s + n[0] * d, y, o[1] + t[1] * s + n[1] * d], G = (s, d) => { const p = P(s, 0, d); return C.y(p[0], p[2]); }, on = (s, d) => { const p = P(s, 0, d); return [p[0], p[2]]; };
  // On a slope the floor sits at the doorstep, with a plinth below it. The board must stay under the first balcony, which the building counts from its own ground floor.
  const g = [G(-h, 0.5), G(0, 0.5), G(h, 0.5)], hi = Math.max(...g), y0 = Math.max(g[1], hi - 0.35) + 0.04, rise = y0 - low, floor = (at.floor || 4) - rise, roof = low + at.host.h - y0;
  const B = k.sign === 'stack' && k.word && floor > 3.7 ? 0.95 : k.sign === 'letters' ? 0.72 : 0.62; let top = Math.max(2.35, Math.min(2.7, floor - B - 0.35)); if (at.hole) top = Math.max(top, at.hole - rise); if (top + B > roof - 0.1) top = roof - B - 0.1; if (f.cover) top = Math.min(top, f.cover.y - y0 - B - 0.12); if (top < 2 || h < 1) return;
  const bg = hex(k.bg), wall = at.wall || (r > 0.5 ? [206, 198, 182] : [178, 174, 166]), glass = /stone|ottoman|derelict/.test(at.style || '') ? L.stoneDoorShop : r < 0.62 ? L.modDoorShop : L.flatDoorShop, F = 0.16;
  q.box(o, t, n, -h, h, Math.min(...g) - 0.4, y0, 0, F + 0.03, L.concrete, mul(wall, 0.8), { bottom: false });
  const skin = k.bank ? [214, 208, 196] : r2 < 0.5 ? mul(bg, dark(bg) ? 1 : 0.8) : wall;
  if (front === 'glass') q.box(o, t, n, -h, h, y0, y0 + top, 0, F, L.panel, [...skin, roomKey(k.room, r)], { front: glass, bottom: false }); else openFront(C, { o, t, n, P, h, y0, top, F, r, front, room: k.room, skin: front === 'shut' ? wall : skin, deep: at.hole && Math.abs(rise) < 0.25 ? 1.5 : 0 });
  // the board and the name
  const y1 = y0 + top, ym = y1 + B / 2, fg = k.fg || (light ? (dark(bg) ? '#ffffff' : '#1c1a18') : dark(bg) ? (r > 0.6 ? '#e8cf96' : '#f5efe2') : r > 0.6 ? '#5a2a20' : '#24211e'), col = paint(fg), face = FACES[Math.floor(seed(id + 'f') * FACES.length)], w2 = h * 2;
  // Uphill the first balcony comes down to the height of the board: there the board hangs in front of it, on a flat canopy, as it does in the real streets.
  const kerb = C.clear(...on(0, 1.5)); let out = !f.cover && rise > 0.35 && !at.hole && kerb > -0.2 ? 1.45 : 0, X = out || F, bare = flat && !out; if (out) q.box(o, t, n, -h, h, y1 - 0.02, y1 + 0.1, F, out, L.metal, mul(bg, 0.65), { back: true });
  if (flat && !out) { q.box(o, t, n, -h, h, y1, y1 + B, 0, F, L.plaster, wall, { bottom: false }); if (k.sign === 'paint') q.box(o, t, n, -h + 0.08, h - 0.08, y1 + 0.04, y1 + B - 0.05, F, F + 0.012, L.plaster, bg.map((v, i) => v * 0.78 + wall[i] * 0.22)); X = F - 0.055; } // painted straight on the wall, a little washed out
  else if (light) { const a = q.c.length, pale = bg.map((v) => Math.min(255, v * 0.8 + 8)); q.box(o, t, n, -h + 0.04, h - 0.04, y1 + 0.02, y1 + B, out && out - 0.05, X + 0.14, L.metal, pale, { back: !!out }); C.glow(q, a); for (const y of [y1 - 0.01, y1 + B - 0.02]) q.box(o, t, n, -h, h, y, y + 0.045, out && out - 0.06, X + 0.16, L.metal, [176, 178, 178], { back: !!out }); X += 0.07; }
  else { q.box(o, t, n, -h, h, y1, y1 + B, out && out - 0.05, X + 0.07, L.metal, bg, { back: !!out }); if (k.sign !== 'letters') q.box(o, t, n, -h - 0.02, h + 0.02, y1 + B, y1 + B + 0.06, out && out - 0.05, X + 0.12, L.metal, k.edge ? hex(k.edge) : mul(bg, 0.65), { back: !!out }); } f.signTop = y1 + B + 0.06; f.signHalf = h;
  if (f.cover && r2 > 0.8) { const c = f.cover, y = c.y + 0.18, d = c.depth; q.box(o, t, n, -h + 0.2, h - 0.2, y - 0.31, y + 0.31, d, d + 0.08, L.metal, bg, { back: true }); ink.put(boardText(tidy(f.name)), P(0, y, d + 0.095), n, 0.62, w2 - 0.7, col, face); } // again on the edge of the canopy, for the street
  const word = k.word && (f.key || !isArabic(f.name)) && w2 > 3 ? k.word : '', stack = word && B > 0.9, side = word && !stack ? Math.min(f.key ? w2 * 0.42 : 1.25, w2 * (f.key ? 0.42 : 0.28)) : 0, name = boardText(tidy(f.name)), tone = k.sign === 'faded' ? paint('#6a5f54') : col, big = k.sign === 'letters' ? 0.8 : 0.66; // the name as mapped, and the trade in another language beside or below it
  if (name) { if (stack) { ink.put(name, P(0, y1 + 0.62, X + 0.085), n, 0.62, w2 - 0.3, tone, face); ink.put(word, P(0, y1 + 0.2, X + 0.085), n, 0.36, w2 - 0.5, tone); } else { ink.put(name, P(-side / 2, ym, X + 0.085), n, big, w2 - 0.3 - side, tone, bare ? FACES[2] : face); if (word) ink.put(word, P(h - side / 2 - 0.08, ym, X + 0.085), n, 0.56, side - 0.08, tone); } }
  // a small sign across the pavement, for those who come along it
  if (k.key && !out && !f.cover && !k.cross && r2 > 0.52 && front !== 'shut' && kerb > -0.6 && name) { const s = (r > 0.5 ? 1 : -1) * (h - 0.12), v = y1 + B - 0.27, c = on(s, F + 0.62), T = [n[0], n[1]], N = [-t[0], -t[1]], text = word || name; const a = q.c.length; q.box(c, T, N, -0.44, 0.44, v - 0.27, v + 0.27, -0.05, 0.05, L.metal, bg, { back: true }); if (light) C.glow(q, a); q.box(o, t, n, s - 0.02, s + 0.02, v + 0.2, v + 0.24, 0, F + 0.2, L.metal, [90, 92, 94]); for (const e of [1, -1]) ink.put(text, [c[0] + N[0] * e * 0.062, v, c[1] + N[1] * e * 0.062], [N[0] * e, N[1] * e], 0.4, 0.8, col, FACES[3]); }
  if (r > 0.45 && !k.awning && front === 'glass') { const a = near.c.length; near.box(o, t, n, -h + 0.1, h - 0.1, y1 - 0.05, y1 - 0.01, F + 0.01, F + 0.05, L.lamp, [255, 244, 220]); C.glow(near, a); }
  if (k.cross) { // a green cross on an arm, to be seen from along the pavement
    const c = on(h - 0.25, X + 0.6), yc = y1 + (out || f.cover ? -0.45 : B + 0.1), a = near.c.length, green = [40, 178, 92]; near.box(c, n, [-t[0], -t[1]], -0.36, 0.36, yc - 0.13, yc + 0.13, -0.06, 0.06, L.metal, green, { back: true }); near.box(c, n, [-t[0], -t[1]], -0.13, 0.13, yc - 0.36, yc + 0.36, -0.065, 0.065, L.metal, green, { back: true }); C.glow(near, a); near.box(o, t, n, h - 0.27, h - 0.23, yc - 0.02, yc + 0.02, 0, X + 0.26, L.metal, [90, 92, 94]);
  }
  if (k.bank) { const s = glass === L.modDoorShop ? h - 0.75 : -h + 0.75; near.box(o, t, n, s - 0.42, s + 0.42, y0 + 0.55, y0 + 1.95, F, F + 0.12, L.metal, bg); const a = near.c.length; near.box(o, t, n, s - 0.2, s + 0.2, y0 + 1.3, y0 + 1.58, F + 0.12, F + 0.13, L.metal, [96, 150, 190]); C.glow(near, a); near.box(o, t, n, s - 0.2, s + 0.2, y0 + 1.02, y0 + 1.16, F + 0.12, F + 0.2, L.metal, [60, 62, 66]); ink.put('ATM', P(s, y0 + 1.78, F + 0.135), n, 0.26, 0.7, paint(dark(bg) ? '#ffffff' : '#222222')); }
  if (k.awning && !out && !f.cover && kerb > -0.1) { const c = dark(bg) ? bg : [150, 60, 44], reach = 1.2, ya = y1 - 0.02, drop = 0.42, m = k.stripes || r2 * 7 % 1 < 0.3 ? Math.max(4, Math.round(w2 / 0.6)) : 1, white = [232, 226, 212];
    for (let i = 0; i < m; i++) { const a = -h + w2 * i / m, b = -h + w2 * (i + 1) / m, cc = i % 2 ? white : c, A = P(a, ya - drop, reach), D = P(b, ya - drop, reach), low2 = (v) => [v[0], v[1] - 0.2, v[2]]; near.flat(A, D, P(b, ya, F), P(a, ya, F), L.plaster, cc, 2); near.flat(low2(A), low2(D), D, A, L.plaster, cc, 2); near.flat(D, A, P(a, ya, F), P(b, ya, F), L.plaster, mul(cc, 0.65), 2); near.flat(low2(D), low2(A), A, D, L.plaster, mul(cc, 0.65), 2); }
    near.tri(P(-h, ya - drop, F), P(-h, ya - drop, reach), P(-h, ya, F), L.plaster, mul(c, 0.85)); near.tri(P(h, ya - drop, reach), P(h, ya - drop, F), P(h, ya, F), L.plaster, mul(c, 0.85)); }
  if (!f.lane && (k.goods?.length || k.seat)) outside(C, f, k, { at: o, t, n, h, y1, F, r, w2, glass, front });
}
/** A shop without a window: its picture lies in a frame, set back into the wall where the house has an opening for it. */
function openFront(C, { o, t, n, P, h, y0, top, F, r, front, room, skin, deep }) {
  const { q } = C, side = 0.14, a = -h + side, b = h - side, lid = y0 + top - 0.1, sill = front === 'hatch' ? y0 + 1.02 : y0, D = front === 'shut' ? F - 0.09 : deep ? -deep : 0.08, dim = [150, 146, 138];
  q.box(o, t, n, -h, a, y0, y0 + top, 0, F, L.panel, skin, { bottom: false }); q.box(o, t, n, b, h, y0, y0 + top, 0, F, L.panel, skin, { bottom: false }); q.box(o, t, n, a, b, lid, y0 + top, 0, F, L.metal, [84, 86, 86]);
  const roll = (from, to, d) => { const k = (to - from) / (lid - y0); q.quad(P(a, from, d), P(b, from, d), P(b, to, d), P(a, to, d), [n[0], 0, n[1]], [0.12, 0.02 + 0.6 * (1 - k), 0.88, 0.62], L.gate, b - a, to - from, [255, 255, 255]); };
  if (front === 'shut') { roll(y0, lid, D); return; }
  const from = q.c.length; if (room === 'tiles') butchery(C, { o, t, n, a, b, D, y0, lid }); else if (room === 'empty') q.quad(P(a, sill, D), P(b, sill, D), P(b, lid, D), P(a, lid, D), [n[0], 0, n[1]], [0, 0, 1, 1], L.metal, 1, 1, [40, 38, 36]); /* a dark workshop */ else q.quad(P(a, sill, D), P(b, sill, D), P(b, lid, D), P(a, lid, D), [n[0], 0, n[1]], [0.02, front === 'hatch' ? 0.34 : 0.03, 0.98, 0.92], L['room_' + room], b - a, lid - sill, [255, 255, 255]); if (!/empty|tiles/.test(room)) C.glow(q, from);
  if (deep) { q.flat(P(a, sill, D), P(a, sill, 0.02), P(a, lid, 0.02), P(a, lid, D), L.plaster, dim); q.flat(P(b, sill, 0.02), P(b, sill, D), P(b, lid, D), P(b, lid, 0.02), L.plaster, dim); q.flat(P(a, sill, 0.02), P(b, sill, 0.02), P(b, sill, D), P(a, sill, D), L.panel, dim); q.flat(P(a, lid, D), P(b, lid, D), P(b, lid, 0.02), P(a, lid, 0.02), L.plaster, dim); }
  if (front === 'hatch') { q.box(o, t, n, a, b, y0, sill, 0, F, L.panel, mul(skin, 0.9), { bottom: false }); q.box(o, t, n, a - 0.05, b + 0.05, sill, sill + 0.05, 0, F + 0.24, L.metal, [168, 170, 168]); }
  if (front === 'half') { const y = lid - (lid - y0) * (0.18 + r * 0.4); roll(y, lid, F - 0.05); q.box(o, t, n, a, b, y - 0.05, y, 0.03, F - 0.03, L.metal, [92, 94, 94]); }
}
/** Behind the butcher's counter: pale tiles, a rail with joints of meat, a white counter. */
function butchery(C, { o, t, n, a, b, D, y0, lid }) {
  const { q } = C, w = b - a, from = q.c.length, box = (s0, s1, y, Y, d, D2, col) => q.box(o, t, n, s0, s1, y, Y, d, D2, L.panel, col, { bottom: false }); box(a, b, y0, lid, D - 0.02, D, [206, 212, 208]); box(a, b, y0 + 1, y0 + 1.03, D, D + 0.01, [150, 60, 54]); box(a, b, lid - 0.36, lid - 0.33, D, D + 0.03, [120, 124, 126]);
  for (let i = 0, m = Math.max(2, Math.floor(w / 0.42)); i < m; i++) { const s = a + w * (i + 0.5) / m, l = 0.5 + (i * 7 % 4) * 0.1; box(s - 0.11, s + 0.11, lid - 0.36 - l, lid - 0.36, D, D + 0.05, i % 3 ? [168, 58, 50] : [214, 158, 142]); } C.glow(q, from);
  box(a, b, y0, y0 + 0.95, D, D + 0.06, [226, 228, 224]);
}
/** In the popular quarters these owners sit in front of their own shop. */
const SITS = /^(barber|garage|tyres|tools|tailor|veg|roastery|furniture|plastics|lamps|laundry|phone|butcher)$/;
const PLACE = { dekkeneh: 0, coffee: 0.15, nargileh: 0, cafe: 0.1, food: 0.3 };
/** Goods on both sides of the door and, now and then, people's chairs. A way of 1.2 m stays free along the kerb, and the door is never blocked. */
function outside(C, f, k, { at, t, n, h, y1, F, r, w2, glass, front }) {
  const spot = (s) => C.free(at[0] + t[0] * s + n[0] * 0.7, at[1] + t[1] * s + n[1] * 0.7) + 0.7, room = Math.min(spot(-h * 0.7), spot(0), spot(h * 0.7)) - 1.2 - F, K = kit(C, at, t, n, r), seat = k.seat || (streets().shops.sits && C.old > 0.5 && SITS.test(k.key) && r * 19 % 1 > 0.2 ? 'coffee' : ''), door = front === 'glass' ? (glass === L.flatDoorShop ? -h * 0.55 : h * 0.55) : seat ? Math.max(0, 2.4 - h) : 0, gap = front === 'hatch' ? 0.35 : 0.5, top = y1 - (k.awning ? 0.12 : 0);
  if (C.solid(...[0, 1].map((i) => at[i] + n[i] * 0.8), 0.5)) return; const D = Math.min(1.05, room), sides = [[-h + 0.12, door - gap], [door + gap, h - 0.12]].filter(([a, b]) => b - a > 0.55).sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]));
  // Who sits here? A chair or two fit against the wall even on a narrow pavement, as long as people can still squeeze past; a round table needs the full width.
  const lean = room > 1.65 ? room : Math.min(room + 0.5, 1.6);
  if (seat && lean > 0.58 && t2(C, f) && r * 13 % 1 > PLACE[seat]) { const a = sides[0]; let g = a && terrace(K, a[0], a[1], F + 0.02, lean, seat); if (g) { sides.shift(); const p = K.P(door, 0, F); g.door = [p[0], p[2]]; } else { for (const e of r > 0.5 ? [1, -1] : [-1, 1]) { const s0 = e > 0 ? h + 0.1 : -h - 2.3, s1 = s0 + 2.2, mid = (s0 + s1) / 2, p = (s, d) => [at[0] + t[0] * s + n[0] * d, at[1] + t[1] * s + n[1] * d]; if (C.taken(p(mid, 0), n, 1.1, f) || !C.solid(...p(s0 + 0.1, -0.4), 0.05) || !C.solid(...p(s1 - 0.1, -0.4), 0.05) || Math.min(C.free(...p(s0, 0.7)), C.free(...p(s1, 0.7))) + 0.7 < 2.1) continue; g = terrace(K, s0, s1, 0.04, Math.min(lean, 1.5), seat); if (g) break; } } if (g) { g.door ??= null; C.terraces.push(g); } }
  if (!k.goods?.length) return; const list = LITE ? k.goods.slice(0, 2) : k.goods; let i = 0, used = 0;
  for (const [a, b] of sides) for (let s = a; i < list.length && b - s > 0.55;) { const name = list[(i + (r > 0.5 && k.goods.length > 2 ? 1 : 0)) % list.length], thin = /hang|pole|posters|cloth|bulbs|rates|brooms|meat|spit|oven/.test(name); if (!thin && D < 0.42) { i++; continue; } const w = GOODS[name](K, s, Math.min(b, s + 2.4), Math.max(D, 0.12), F + 0.02, top); i++; if (/hang|cloth|bulbs/.test(name)) { if (used++ > 1) break; continue; } if (!w) continue; if (!/pole|posters|rates|brooms/.test(name)) for (let m = Math.ceil(w / 0.9), j = 0; j < m; j++) { const p = K.P(s + w * (j + 0.5) / m, 0, F + 0.3); C.goods.push([p[0], p[2], Math.max(0.35, w / m / 2)]); } s += w + 0.05; if (f.cover || f.key || i < 2) continue; break; }
}
/** Far enough from the last group? */
function t2(C, f) { const { x, z } = f.at, kind = C.nearest(x, z, 18)?.r.kind || '', far = /primary|secondary|tertiary|pedestrian/.test(kind) ? 38 - C.old * 12 : 48 - C.old * 22; return !C.terraces.some((g) => Math.hypot(g.x - x, g.z - z) < far); }

/** Neighbours on one wall must not run into each other. */
function spread(list) {
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = list[i].at, b = list[j].at, dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d > 7 || a.nx * b.nx + a.nz * b.nz < 0.5 || Math.abs(dx * a.nx + dz * a.nz) > 1) continue; const over = (a.w + b.w) / 2 + 0.12 - d; if (over > 0) { a.w -= over; b.w -= over; } }
}

let clock = 0;
export const layer = {
  name: 'shops', casts: false, preload: planSigns,
  *build(t, wide) {
    const C = context(t, wide), low = new Map(), none = new Set(streets().shops.none || []), named = t.fronts.filter((f) => !f.at.host.custom && !none.has(f.at.host.id)); C.none = none; /* houses without any shop front */ spread(named); yield;
    const walls = yield* streetWalls(C), more = yield* unnamed(C, walls, named), list = [...more.filter((f) => f.trade === 'dekkeneh'), ...named, ...more.filter((f) => f.trade !== 'dekkeneh')]; /* the corner stores choose first who may put chairs out */ yield* covered(C, walls, list); C.fronts = list;
    for (const f of list) { const b = f.at.host; if (!low.has(b)) low.set(b, baseOf(b, wide)); shopFront(C, f, low.get(b)); yield; } t.terraces = C.terraces; t.goods = C.goods; /* for life.js: where people sit, and what stands on the pavement as [x, z, half width] */
    yield* fuelStations(C); yield* namePlates(C, list, low); yield* roadSigns(C);
    const g = new THREE.Group(), [solid] = facadeMaterials(), add = (m, far) => { m.receiveShadow = true; m.userData.far = far; g.add(m); };
    if (!C.q.empty) { add(C.q.mesh(solid), list.some((f) => f.at.hole) ? Infinity : FAR); yield; } if (!C.near.empty) { add(C.near.mesh(solid), NEAR); yield; }
    const words = yield* C.ink.finish(); if (words) { add(words.mesh, TEXT); t.shopInk = words; } if (!g.children.length) return null; for (const m of g.children) m.visible = false; clock = 0; return g;
  },
  drop(t) { t.shopInk?.free(); t.shopInk = t.terraces = t.goods = null; },
  step(dt, wide, game) {
    if ((clock -= dt) > 0) return; clock = 0.25; const m = game.camera.position;
    for (const t of wide.tiles.values()) { const g = t.objects?.get('shops'); if (g) { const d = wide.away(t.key, m.x, m.z); for (const o of g.children) o.visible = d < o.userData.far; } }
  },
};
