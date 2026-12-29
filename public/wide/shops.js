// Shop fronts, street name plates, road signs and fuel stations of one square.
// Every square makes at most three meshes: `base` (windows, boards, plates, posts), `near` (awnings, chairs, lamps: only drawn close by) and the lettering (shops-ink.js).
import * as THREE from 'three';
import { hash } from '../world.js';
import { L, Quads, facadeMaterials, hex, mul } from '../facadekit.js';
import { boardText } from '../storefronts.js';
import { LITE } from '../device.js';
import { Ink, FACES, ink as paint, isArabic } from './shops-ink.js';
import { namePlates, roadSigns } from './shops-signs.js';
import { fuelStations } from './shops-fuel.js';
import { tidy, streetWalls, unnamed, covered } from './shops-more.js';
import { baseOf } from './buildings.js';

const NEAR = LITE ? 45 : 90, TEXT = LITE ? 110 : 190, FAR = LITE ? 200 : 330; // metres from the eye to the square
const BOARDS = { food: ['#6f2a22', '#1f3f35', '#8a5a2a', '#26343f', '#ece4d2'], style: ['#1c1c22', '#cfc6b6', '#4e2a3a', '#2f3b52', '#e9e6df'], service: ['#1d4467', '#125049', '#3a3f55', '#e6e6e2'], shop: ['#7d3322', '#24505f', '#9a7a34', '#33492f', '#e8dfc8'] };
const ROOMS = ['cafe', 'rest', 'bake', 'deli', 'rail', 'bags', 'goods', 'books', 'wares', 'desk']; // in the order of facadekit.js
const seed = (s) => { let h = 7; for (const c of s) h = Math.imul(h, 31) + c.codePointAt(0) | 0; return hash(Math.abs(h)); };
const dark = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11 < 140;

/** What a business looks like from outside: the room behind the glass, its board colours, and what stands in front. */
function look(f, r) {
  const t = f.type || '', is = (re) => re.test(t) || re.test(f.name), out = { bg: BOARDS[f.kind][Math.floor(r * BOARDS[f.kind].length)] };
  if (/pharmacy|drug|chemist/.test(t)) return { bg: '#eef0ea', fg: '#0d6b41', room: 'desk', cross: true, word: 'صيدلية', edge: '#0d6b41' };
  if (/bank|credit_union|bureau_de_change/.test(t)) return { bg: ['#16324f', '#23262b', '#5a1f28', '#e4e2da'][Math.floor(r * 4)], room: 'desk', bank: /bank|credit/.test(t), word: /bank/.test(t) ? 'مصرف' : 'صيرفة' };
  if (f.kind === 'food') {
    if (/baker|pastry|confection|chocolate/.test(t)) return { ...out, bg: ['#8a5a2a', '#ece4d2', '#6b3a24'][Math.floor(r * 3)], room: 'bake', awning: true, word: /baker/.test(t) ? 'مخبز' : 'حلويات' };
    if (is(/caf[eé]|coffee|espresso|tea_/i)) return { ...out, room: 'cafe', awning: r < 0.7, seats: 2, word: '' };
    if (/juice|ice_cream|fast_food|casual/.test(t)) return { ...out, room: 'deli', awning: r < 0.5, seats: r < 0.4 ? 1 : 0 };
    return { ...out, room: 'rest', awning: r < 0.45, seats: /bar$|pub|lounge|restaurant/.test(t) && r > 0.45 ? 2 : 0 };
  }
  if (/book|station|copy|librar/.test(t)) return { ...out, room: 'books', word: /book|station/.test(t) ? 'مكتبة' : '' };
  if (/supermarket|convenience|grocer|butcher|food_and_beverage|deli|seafood|farmers/.test(t)) return { ...out, room: 'deli', awning: r < 0.6, word: /supermarket/.test(t) ? 'سوبرماركت' : '' };
  if (/florist|flower/.test(t)) return { ...out, room: 'deli', awning: true, bg: '#33492f' };
  if (/shoe|bag|jewel|optic|watch|sport/.test(t)) return { ...out, room: 'bags' };
  if (/hair|beauty|personal|cosmetic|perfum/.test(t)) return { ...out, room: /hair|service/.test(t) ? 'wares' : 'bags' };
  if (f.kind === 'style') return { ...out, room: 'rail', awning: r < 0.2 };
  if (/furnit|decor|gallery|home|carpet|antiq|houseware|kitchen|curtain|gift/.test(t)) return { ...out, room: 'wares' };
  return { ...out, room: f.kind === 'service' ? 'desk' : 'goods' };
}
/** The number that makes the shader show a given room behind the glass. Must match roomAt in facadekit.js. */
const roomKey = (room, r) => 255 * (Math.floor(r * 3) + (ROOMS.indexOf(room) + 0.5) / 12) / 3.7;

/** Everything the makers of one square share. */
function context(t, wide) {
  const q = new Quads(true), near = new Quads(true), ink = new Ink(), segs = [], W = wide.world.walls;
  for (const r of t.roads) if (r.drivable && !r.tunnel && !r.bridge) for (let i = 1; i < r.pts.length; i++) { const [a, b] = [r.pts[i - 1], r.pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 0.05) segs.push({ x: a[0], z: a[1], dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l, l, h: r.width / 2, r }); }
  const off = (s, x, z) => { const u = Math.max(0, Math.min(s.l, (x - s.x) * s.dx + (z - s.z) * s.dz)); return Math.hypot(x - s.x - s.dx * u, z - s.z - s.dz * u); };
  return { t, wide, q, near, ink, hex, paint, segs,
    y: (x, z) => wide.y(x, z, wide.terrain.at(x, z)),
    /** Metres to the edge of the nearest carriageway, negative on it. */
    clear: (x, z) => { let d = 60; for (const s of segs) if (Math.abs(s.x - x) < s.l + d + s.h && Math.abs(s.z - z) < s.l + d + s.h) d = Math.min(d, off(s, x, z) - s.h); return d; },
    solid: (x, z, r) => !!W.resolve(x, z, r).hit || t.buildings.some((b) => b.minH < 3 && Math.hypot(b.pts[0][0] - x, b.pts[0][1] - z) < 90 && inside(b.pts, x, z)),
    nearest: (x, z, most) => { let best = null; for (const s of segs) { const d = off(s, x, z); if (d < most) { most = d; const u = Math.max(0, Math.min(s.l, (x - s.x) * s.dx + (z - s.z) * s.dz)); best = { x: s.x + s.dx * u, z: s.z + s.dz * u, dx: s.dx, dz: s.dz, r: s.r }; } } return best; },
    /** Makes the newest quads glow, from quad colour number `from` on. */
    glow: (m, from) => { for (let i = from + 3; i < m.c.length; i += 4) m.c[i] = 0; } };
}
const inside = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };

function shopFront(C, f, low) {
  const { q, near, ink, wide } = C, { at } = f, n = [at.nx, at.nz], t = [n[1], -n[0]], o = [at.x, at.z], h = at.w / 2, id = f.key || f.name, r = seed(id), r2 = seed(id + 'x'), k = look(f, r2); if (f.key) k.word = f.word;
  const P = (s, y, d) => [o[0] + t[0] * s + n[0] * d, y, o[1] + t[1] * s + n[1] * d], G = (s, d) => { const p = P(s, 0, d); return C.y(p[0], p[2]); }, on = (s, d) => { const p = P(s, 0, d); return [p[0], p[2]]; };
  // On a slope the floor sits at the doorstep, with a plinth below it. The board must stay under the first balcony, which the building counts from its own ground floor.
  const g = [G(-h, 0.5), G(0, 0.5), G(h, 0.5)], hi = Math.max(...g), y0 = Math.max(g[1], hi - 0.35) + 0.04, rise = y0 - low, floor = (at.floor || 4) - rise, roof = low + at.host.h - y0;
  const B = 0.62; let top = Math.max(2.35, Math.min(2.7, floor - B - 0.35)); if (at.hole) top = Math.max(top, at.hole - rise); if (top + B > roof - 0.1) top = roof - B - 0.1; if (f.cover) top = Math.min(top, f.cover.y - y0 - B - 0.12); if (top < 2 || h < 1) return;
  const bg = hex(k.bg), wall = at.wall || (r > 0.5 ? [206, 198, 182] : [178, 174, 166]), glass = /stone|ottoman|derelict/.test(at.style || '') ? L.stoneDoorShop : r < 0.62 ? L.modDoorShop : L.flatDoorShop, F = 0.16;
  q.box(o, t, n, -h, h, Math.min(...g) - 0.4, y0, 0, F + 0.03, L.concrete, mul(wall, 0.8), { bottom: false });
  q.box(o, t, n, -h, h, y0, y0 + top, 0, F, L.panel, [...(k.bank ? [214, 208, 196] : r2 < 0.5 ? mul(bg, dark(bg) ? 1 : 0.8) : wall), roomKey(k.room, r)], { front: glass, bottom: false });
  // the board and the name
  const y1 = y0 + top, ym = y1 + B / 2, fg = k.fg || (dark(bg) ? (r > 0.6 ? '#e8cf96' : '#f5efe2') : r > 0.6 ? '#5a2a20' : '#24211e'), col = paint(fg), face = FACES[Math.floor(seed(id + 'f') * FACES.length)], w2 = h * 2;
  // Uphill the first balcony comes down to the height of the board: there the board hangs in front of it, on a flat canopy, as it does in the real streets.
  const kerb = C.clear(...on(0, 1.5)), out = !f.cover && rise > 0.35 && !at.hole && kerb > -0.2 ? 1.45 : 0, X = out || F; if (out) q.box(o, t, n, -h, h, y1 - 0.02, y1 + 0.1, F, out, L.metal, mul(bg, 0.65), { back: true });
  q.box(o, t, n, -h, h, y1, y1 + B, out && out - 0.05, X + 0.07, L.metal, bg, { back: !!out }); q.box(o, t, n, -h - 0.02, h + 0.02, y1 + B, y1 + B + 0.06, out && out - 0.05, X + 0.12, L.metal, k.edge ? hex(k.edge) : mul(bg, 0.65), { back: !!out }); f.signTop = y1 + B + 0.06; f.signHalf = h;
  if (f.cover && r2 > 0.45) { const c = f.cover, y = c.y + 0.18, d = c.depth; q.box(o, t, n, -h + 0.2, h - 0.2, y - 0.31, y + 0.31, d, d + 0.08, L.metal, bg, { back: true }); ink.put(boardText(tidy(f.name)), P(0, y, d + 0.095), n, 0.62, w2 - 0.7, col, face); } // again on the edge of the canopy, for the street
  const word = k.word && !isArabic(f.name) && w2 > 3 ? k.word : '', side = word ? Math.min(1.25, w2 * 0.28) : 0; // the name as mapped, and the plain Arabic word for the trade beside it
  ink.put(boardText(tidy(f.name)), P(-side / 2, ym, X + 0.085), n, 0.66, w2 - 0.3 - side, col, face); if (word) ink.put(word, P(h - side / 2 - 0.08, ym, X + 0.085), n, 0.6, side - 0.08, col);
  if (r > 0.45 && !k.awning) { const a = near.c.length; near.box(o, t, n, -h + 0.1, h - 0.1, y1 - 0.05, y1 - 0.01, F + 0.01, F + 0.05, L.lamp, [255, 244, 220]); C.glow(near, a); }
  if (k.cross) { // a green cross on an arm, to be seen from along the pavement
    const c = on(h - 0.25, X + 0.6), yc = y1 + (out || f.cover ? -0.45 : B + 0.1), a = near.c.length, green = [40, 178, 92]; near.box(c, n, [-t[0], -t[1]], -0.36, 0.36, yc - 0.13, yc + 0.13, -0.06, 0.06, L.metal, green, { back: true }); near.box(c, n, [-t[0], -t[1]], -0.13, 0.13, yc - 0.36, yc + 0.36, -0.065, 0.065, L.metal, green, { back: true }); C.glow(near, a); near.box(o, t, n, h - 0.27, h - 0.23, yc - 0.02, yc + 0.02, 0, X + 0.26, L.metal, [90, 92, 94]);
  }
  if (k.bank) { const s = glass === L.modDoorShop ? h - 0.75 : -h + 0.75; near.box(o, t, n, s - 0.42, s + 0.42, y0 + 0.55, y0 + 1.95, F, F + 0.12, L.metal, bg); const a = near.c.length; near.box(o, t, n, s - 0.2, s + 0.2, y0 + 1.3, y0 + 1.58, F + 0.12, F + 0.13, L.metal, [96, 150, 190]); C.glow(near, a); near.box(o, t, n, s - 0.2, s + 0.2, y0 + 1.02, y0 + 1.16, F + 0.12, F + 0.2, L.metal, [60, 62, 66]); ink.put('ATM', P(s, y0 + 1.78, F + 0.135), n, 0.26, 0.7, paint(dark(bg) ? '#ffffff' : '#222222')); }
  if (k.awning && !out && !f.cover && kerb > -0.1) { const c = dark(bg) ? bg : [150, 60, 44], reach = 1.2, ya = y1 - 0.02, drop = 0.42, m = r2 * 7 % 1 < 0.45 ? Math.max(4, Math.round(w2 / 0.6)) : 1, white = [232, 226, 212];
    for (let i = 0; i < m; i++) { const a = -h + w2 * i / m, b = -h + w2 * (i + 1) / m, cc = i % 2 ? white : c, A = P(a, ya - drop, reach), D = P(b, ya - drop, reach), low2 = (v) => [v[0], v[1] - 0.2, v[2]]; near.flat(A, D, P(b, ya, F), P(a, ya, F), L.plaster, cc, 2); near.flat(low2(A), low2(D), D, A, L.plaster, cc, 2); near.flat(D, A, P(a, ya, F), P(b, ya, F), L.plaster, mul(cc, 0.65), 2); near.flat(low2(D), low2(A), A, D, L.plaster, mul(cc, 0.65), 2); }
    near.tri(P(-h, ya - drop, F), P(-h, ya - drop, reach), P(-h, ya, F), L.plaster, mul(c, 0.85)); near.tri(P(h, ya - drop, reach), P(h, ya - drop, F), P(h, ya, F), L.plaster, mul(c, 0.85)); }
  if (k.seats) { const right = glass !== L.flatDoorShop, N = LITE ? 1 : k.seats; for (let i = 0; i < N; i++) { const s = (right ? 1 : -1) * (h - 0.95 - i * 1.9), c = on(s, 1.15); if (Math.abs(s) > h - 0.8 || (i && (right ? s < -h + 2 : s > h - 2)) || C.clear(...c) < 0.55 || C.solid(...c, 0.6)) continue; table(near, c, t, n, C.y(...c), r2); } }
}
/** A small round-the-corner cafe table with two chairs. */
function table(q, c, t, n, y, r) {
  const wood = r < 0.5 ? [128, 88, 54] : [70, 74, 74], iron = [44, 44, 46], o = { back: true, bottom: false }; q.box(c, t, n, -0.32, 0.32, y + 0.7, y + 0.74, -0.32, 0.32, L.metal, wood, { back: true }); q.box(c, t, n, -0.03, 0.03, y, y + 0.7, -0.03, 0.03, L.metal, iron, o); q.box(c, t, n, -0.2, 0.2, y, y + 0.03, -0.2, 0.2, L.metal, iron, o);
  for (const s of [-1, 1]) { const a = s * 0.66; q.box(c, t, n, a - 0.2, a + 0.2, y + 0.43, y + 0.47, -0.2, 0.2, L.metal, wood, { back: true }); q.box(c, t, n, Math.min(a + s * 0.18, a + s * 0.21), Math.max(a + s * 0.18, a + s * 0.21), y + 0.47, y + 0.88, -0.19, 0.19, L.metal, wood, o); for (const u of [-0.18, 0.15]) for (const v of [-0.18, 0.15]) q.box(c, t, n, a + u, a + u + 0.03, y, y + 0.43, v, v + 0.03, L.metal, iron, o); }
}

/** Neighbours on one wall must not run into each other. */
function spread(list) {
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = list[i].at, b = list[j].at, dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d > 7 || a.nx * b.nx + a.nz * b.nz < 0.5 || Math.abs(dx * a.nx + dz * a.nz) > 1) continue; const over = (a.w + b.w) / 2 + 0.12 - d; if (over > 0) { a.w -= over; b.w -= over; } }
}

let clock = 0;
export const layer = {
  name: 'shops', casts: false,
  *build(t, wide) {
    const C = context(t, wide), low = new Map(), named = t.fronts.filter((f) => !f.at.host.custom); spread(named); yield;
    const walls = yield* streetWalls(C), list = [...named, ...(yield* unnamed(C, walls, named))]; yield* covered(C, walls, list);
    for (const f of list) { const b = f.at.host; if (!low.has(b)) low.set(b, baseOf(b, wide)); shopFront(C, f, low.get(b)); yield; }
    yield* fuelStations(C); yield* namePlates(C, list, low); yield* roadSigns(C);
    const g = new THREE.Group(), [solid] = facadeMaterials(), add = (m, far) => { m.receiveShadow = true; m.userData.far = far; g.add(m); };
    if (!C.q.empty) { add(C.q.mesh(solid), list.some((f) => f.at.hole) ? Infinity : FAR); yield; } if (!C.near.empty) { add(C.near.mesh(solid), NEAR); yield; }
    const words = yield* C.ink.finish(); if (words) { add(words.mesh, TEXT); t.shopInk = words; } if (!g.children.length) return null; for (const m of g.children) m.visible = false; clock = 0; return g;
  },
  drop(t) { t.shopInk?.free(); t.shopInk = null; },
  step(dt, wide, game) {
    if ((clock -= dt) > 0) return; clock = 0.25; const m = game.camera.position;
    for (const t of wide.tiles.values()) { const g = t.objects?.get('shops'); if (g) { const d = wide.away(t.key, m.x, m.z); for (const o of g.children) o.visible = d < o.userData.far; } }
  },
};
