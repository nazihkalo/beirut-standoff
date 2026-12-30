// Bridges, flyovers, underpasses and tunnels outside downtown.
//   decks-survey.js  how high every piece of them is, worked out once for the whole city
//   decks-foot.js    footbridges
//   decks-floor.js   what else one can stand on: bridges that a landmark draws itself, jetties
//   decks-tight.js   where a house leaves less room than the map's usual width
//   decks-mesh.js    what they look like, and how the ground is opened for an underpass
//   this file        standing on them, and being held by their walls
// A street below and a bridge above share a spot, so everything asks with the height it is at now. That is also why the parapets, piers and tunnel walls are not in the
// shared wall list, which knows no heights: step() keeps cars and people between them.
// For others: on(road, x, z) is the height of that very road at a spot (null where it lies on the ground); open(x, z) is true where an underpass has taken the ground away;
// away(x, z, y) is true for whatever is on a deck and so out of reach of the walls of the street.
import { DIP } from './ground-field.js';
import { survey, Cells } from './decks-survey.js';
import { footbridges, crossings } from './decks-foot.js';
import { Floors, banks } from './decks-floor.js';
import { dropRoads } from './graph.js';
import { TIGHT } from './decks-tight.js';
import { sites } from './landmarks/achrafieh.js';
import { preload, draw, openGround } from './decks-mesh.js';

const STEPUP = 0.5, HEAD = 5; // metres one can be below a surface and still be on it; free height in a tunnel
const smooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
let S = null, land = null;

/** The two steps that turn what the survey found into a piece: its lengths and lifts, then its corners and its place in the lookups. */
function layout(at, cells, bySquare, size) {
  const measure = (p) => {
    const dx = p.b[0] - p.a[0], dz = p.b[1] - p.a[1], L = p.len = Math.hypot(dx, dz) || 1e-6; p.dx = dx / L; p.dz = dz / L; p.hw = p.w / 2; p.r = [[p.hw, p.hw], [p.hw, p.hw]]; p.e = [[p.hw, p.hw], [p.hw, p.hw]]; p.ya -= DIP; p.yb -= DIP; p.ta -= DIP; p.tb -= DIP; p.la = p.ya - p.ta; p.lb = p.yb - p.tb; p.lift = (p.la + p.lb) / 2;
    p.roof = p.level < 0 ? p.lift < -HEAD - 0.35 : p.lift < -8; for (const n of [p.na, p.nb]) { const l = at.get(n); if (l) l.push(p); else at.set(n, [p]); }
  };
  // Left and right edge at both ends, mitred with the piece that follows, so bends have no gaps.
  const out = (p, n) => { const l = at.get(n), same = l.filter((q) => q !== p && q.road === p.road), q = same.length === 1 ? same[0] : l.length === 2 ? l[l[0] === p ? 1 : 0] : null; let x = p.dx, z = p.dz; if (q) { const s = (q.nb === n) === (p.na === n) ? 1 : -1, c = p.dx * q.dx * s + p.dz * q.dz * s; if (c > 0.3) { x += q.dx * s; z += q.dz * s; const m = Math.hypot(x, z); x /= m; z /= m; const k = 1 / Math.max(0.6, x * p.dx + z * p.dz); return [-z * k, x * k]; } } return [-z, x]; };
  const place = (p) => {
    p.oa = out(p, p.na); p.ob = out(p, p.nb); const m = p.hw + 1.5; cells.add(Math.min(p.a[0], p.b[0]) - m, Math.min(p.a[1], p.b[1]) - m, Math.max(p.a[0], p.b[0]) + m, Math.max(p.a[1], p.b[1]) + m, p);
    const k = Math.floor((p.a[0] + p.b[0]) / 2 / size) + '_' + Math.floor((p.a[1] + p.b[1]) / 2 / size); if (!bySquare.has(k)) bySquare.set(k, []); bySquare.get(k).push(p);
  };
  return { measure, place };
}
/** The whole city's decks: { pieces, cells, solids, bySquare }. */
export function plan(wide) {
  const T = wide.terrain, { pieces, cells: roads, over, stubs } = survey(wide.city.roads, T), cells = new Cells(12), at = new Map(), size = wide.city.tile, bySquare = new Map(); land = T;
  const { measure, place } = layout(at, cells, bySquare, size); pieces.forEach(measure);
  // A street that crosses an underpass needs something to drive on, however shallow it is there.
  const skew = (a, b) => Math.abs((a.b[0] - a.a[0]) * (b.b[0] - b.a[0]) + (a.b[1] - a.a[1]) * (b.b[1] - b.a[1])) / (Math.hypot(a.b[0] - a.a[0], a.b[1] - a.a[1]) * Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1]) || 1);
  const byRoad = new Map(); for (const p of pieces) if (p.lift < 0) { if (!byRoad.has(p.road)) byRoad.set(p.road, []); byRoad.get(p.road).push(p); }
  for (const { hi, lo, v, gap } of over) if (!hi.level && gap > 1.6) { const x = lo.a[0] + (lo.b[0] - lo.a[0]) * v, z = lo.a[1] + (lo.b[1] - lo.a[1]) * v; for (const p of byRoad.get(lo.road) || []) if (Math.hypot((p.a[0] + p.b[0]) / 2 - x, (p.a[1] + p.b[1]) / 2 - z) < (hi.w / 2 + 1 + lo.w / 2 * skew(hi, lo)) / Math.max(0.35, Math.sqrt(1 - skew(hi, lo) ** 2)) + 4 && p.lift < -1.6) p.roof = true; }
  S = { pieces, cells, roads, stubs, at, bySquare, solids: new Cells(16), wide, over }; pieces.forEach(place);
  const foot = footbridges(wide.city.roads, roads, T, (r, x, z) => on(r, x, z) ?? T.at(x, z) - DIP, stairSites()); for (const p of foot) { p.ya += DIP; p.yb += DIP; p.ta += DIP; p.tb += DIP; } foot.forEach(measure); foot.forEach(place); pieces.push(...foot);
  streets = new Map(); trim(); edges(); piers(); streets.clear(); return adopt(S, wide);
}
/** Uses a plan that is already there, from plan() or from a file. It needs: wide { terrain, world }, pieces, cells and solids (Cells), at (Map: point -> its pieces), bySquare (Map: 'i_j' -> pieces), stubs (Set of roads). */
export function adopt(ready, wide = ready.wide) {
  S = ready; S.wide = wide; land = wide.terrain; if (wide.world?.graph) dropRoads(wide.world.graph, S.stubs); return S;
}

/** Cities without a hand-made centre: footbridges over water and the floors that landmarks declare. Worked out at every start, so the pack need not know them. */
export function overWater(wide) {
  const T = wide.terrain, bank = banks(T); floors = new Floors(bank); floors.wet = (x, z) => T.sea(x, z); if (wide.city.core) return; const { toLocal } = wide.world || {}, sites = (wide.place?.sites || []).map((s) => ({ s, p: toLocal ? toLocal(...s.at) : [1e6, 1e6] }));
  for (const { s } of sites) for (const f of s.floors || []) floors.add({ ...f }, 4);
  const has = new Set(S.pieces.filter((p) => p.foot).map((p) => p.road)), drawn = (r) => has.has(r) || r.pts.some((b, i) => { if (!i) return false; const a = r.pts[i - 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3) || 1; for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n; if (T.sea(x, z) && (floors.by(x, z, 0) || sites.some(({ p }) => Math.hypot(p[0] - x, p[1] - z) < 10))) return true; } return false; }); // a site that stands on the way is a bridge by hand
  const list = crossings(wide.city.roads, T, bank, drawn); if (!list.length) return; const { measure, place } = layout(S.at, S.cells, S.bySquare, wide.city.tile); list.forEach(measure); for (const p of list) p.la = p.lb = Math.max(1.2, p.lift); /* does not lean with the bed of the sea */ S.roads ||= new Cells(30); list.forEach(place); S.pieces.push(...list); streets = new Map(); edges(list); piers(list); streets.clear();
}
let floors = new Floors(() => 0);
export { floors };

/** Half the width on one side (0 left, 1 right) at share k of the length. `r` is what one can stand on, `e` what is drawn and walled. */
const wide1 = (w, side, k) => w[side][0] + (w[side][1] - w[side][0]) * Math.max(0, Math.min(1, k));
/** Streets near a spot that simply lie on the ground, in the shape of pieces. */
let streets = new Map(); function ground(c) {
  const l = []; for (const s of S.roads.near(c[0] - 9, c[1] - 9, c[0] + 9, c[1] + 9)) {
    if (s.level) continue; let q = streets.get(s); if (q === undefined) { const L = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) || 1e-6, h = s.w / 2, w = [[h, h], [h, h]]; q = on(s.road, (s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2) === null ? { a: s.a, b: s.b, dx: (s.b[0] - s.a[0]) / L, dz: (s.b[1] - s.a[1]) / L, len: L, hw: h, r: w, e: w, ya: land.at(...s.a) - DIP, yb: land.at(...s.b) - DIP, road: s.road, plain: true } : null; streets.set(s, q); } if (q) l.push(q);
  } return l;
}
/** Two roads that part side by side, one going down, share the overlap: each keeps its half, and a wall stands on the line between. Houses take their part as well. */
function trim() {
  const ends = new Map(), note = (p, k, g, h, arr) => { const key = p.road.id + ' ' + (k ? p.nb : p.na) + ' ' + g + arr; ends.set(key, Math.min(ends.get(key) ?? Infinity, h)); };
  // A street on the ground that runs over the middle of a deep cutting has to have a roof under it.
  for (const p of S.pieces) if (!p.foot && !p.roof && p.lift < -4.6) { const c = [(p.a[0] + p.b[0]) / 2, (p.a[1] + p.b[1]) / 2]; if (ground(c).some((q) => { const s = (c[0] - q.a[0]) * q.dx + (c[1] - q.a[1]) * q.dz, along = Math.abs(p.dx * q.dx + p.dz * q.dz); return s > -3 && s < q.len + 3 && Math.abs((c[1] - q.a[1]) * q.dx - (c[0] - q.a[0]) * q.dz) < (along > 0.86 ? p.hw * 0.6 : q.hw + p.hw * along + 1); })) p.roof = true; }
  const cross = new Map(); for (const { hi, lo, u } of S.over) for (const [a, b] of [[hi, lo], [lo, hi]]) { const k = a.road.id + ' ' + b.road.id; if (!cross.has(k)) cross.set(k, []); cross.get(k).push([hi.a[0] + (hi.b[0] - hi.a[0]) * u, hi.a[1] + (hi.b[1] - hi.a[1]) * u]); }
  const crossing = (p, q, c) => (cross.get(p.road.id + ' ' + q.road.id) || []).some((m) => Math.hypot(m[0] - c[0], m[1] - c[1]) < 30); // one passes over the other here: nothing to share
  for (const p of S.pieces) if (!p.foot) for (const k of [0, 1]) {
    const c = k ? p.b : p.a, y = k ? p.yb : p.ya; for (const q of [...S.cells.at(c[0], c[1]) || [], ...ground(c)]) {
      if (q.road === p.road || q.foot || crossing(p, q, c) || Math.abs(p.dx * q.dx + p.dz * q.dz) < 0.86) continue; const ex = c[0] - q.a[0], ez = c[1] - q.a[1], s = ex * q.dx + ez * q.dz; if (s < -0.6 || s > q.len + 0.6) continue;
      const u = Math.max(0, Math.min(1, s / q.len)), gap = Math.abs(q.ya + (q.yb - q.ya) * u - y); if (gap < 0.3 || (gap > 4.4 && !(q.plain && !p.roof && p.lift < 0))) continue; const vx = -ex + q.dx * s, vz = -ez + q.dz * s, d = Math.hypot(vx, vz); if (d < 0.5 || d > p.hw + q.hw) continue;
      const g = -vx * p.dz + vz * p.dx > 0 ? 1 : 0, h = Math.max(1.3, d * p.hw / (p.hw + q.hw)), t = smooth((gap - 0.3) / 0.4); if (h < p.hw) note(p, k, g, p.hw + (h - p.hw) * t, 'r');
    }
    for (const [x, z, g, h, face] of TIGHT[p.road.id] || []) if (Math.abs(x - c[0]) < 0.3 && Math.abs(z - c[1]) < 0.3) { note(p, k, g, h, 'e'); if (face) (p.face ||= [0, 0])[g]++; }
  }
  const settle = () => { for (const p of S.pieces) for (const k of [0, 1]) for (const g of [0, 1]) { const key = p.road.id + ' ' + (k ? p.nb : p.na) + ' ' + g; p.r[g][k] = Math.min(p.hw, ends.get(key + 'r') ?? p.hw); p.e[g][k] = Math.min(p.r[g][k], ends.get(key + 'e') ?? p.hw); } }; settle();
  // Whatever edge still cuts through the middle of a street that runs along with it moves in further.
  for (let pass = 0; pass < 3; pass++) {
    let more = false; for (const p of S.pieces) if (!p.foot && !p.roof && Math.abs(p.lift) > 0.35) { const c = [(p.a[0] + p.b[0]) / 2, (p.a[1] + p.b[1]) / 2]; for (const q of [...S.cells.at(c[0], c[1]) || [], ...ground(c)]) {
      if (q.road === p.road || q.foot || crossing(p, q, c) || Math.abs(p.dx * q.dx + p.dz * q.dz) < 0.7) continue; const s = (c[0] - q.a[0]) * q.dx + (c[1] - q.a[1]) * q.dz; if (s < -4 || s > q.len + 4) continue; const gap = Math.abs(q.ya + (q.yb - q.ya) * Math.max(0, Math.min(1, s / q.len)) - (p.ya + p.yb) / 2); if (gap < 0.6 || (gap > 4.4 && !(q.plain && p.lift < 0))) continue;
      const lat = (m) => (m[0] - p.a[0]) * -p.dz + (m[1] - p.a[1]) * p.dx, along = (m) => (m[0] - p.a[0]) * p.dx + (m[1] - p.a[1]) * p.dz, u0 = along(q.a), u1 = along(q.b), at = (u) => lat(q.a) + (lat(q.b) - lat(q.a)) * (u - u0) / (u1 - u0 || 1e-6), g = at(p.len / 2) > 0 ? 1 : 0;
      for (const k of [0, 1]) { const d = at(k * p.len) * (g ? 1 : -1), h = Math.max(1.3, d * p.hw / (p.hw + q.hw)); if (d < p.r[g][k] + 0.95 && h < p.r[g][k] - 0.05) { note(p, k, g, h, 'r'); more = true; } }
    } } if (!more) break; settle();
  }
}
/** Public stairs that a landmark draws, in metres. All of them are in Achrafieh. */
const stairSites = () => sites.filter((s) => /stairs/.test(s.id)).map((s) => ({ x: (s.at[1] - 35.506) * 111320 * Math.cos(33.8953 * Math.PI / 180), z: (33.8953 - s.at[0]) * 111320, r: s.r }));
// ---------- heights ----------
/** Height of one piece at a spot that is `s` metres along it. Near the ground it leans with the street, or its edges would stand up or sink in. */
function surface(p, x, z, s) {
  const k = Math.max(0, Math.min(1, s / p.len)), y = p.ya + (p.yb - p.ya) * k, lift = Math.abs(p.la + (p.lb - p.la) * k); if (lift > 1.2) return y;
  const cx = p.a[0] + p.dx * p.len * k, cz = p.a[1] + p.dz * p.len * k; return y + (land.at(x, z) - land.at(cx, cz)) * (1 - smooth(lift / 1.2));
}
const past = (p, x, z, s, w = p.r) => { const o = (z - p.a[1]) * p.dx - (x - p.a[0]) * p.dz; return Math.abs(o) - wide1(w, o > 0 ? 1 : 0, s / p.len); }; // metres beyond the edge, negative on the deck
/** Height of the deck at a spot for something at height `from`, else null for the ground. */
export function at(x, z, from) {
  const y = pick(x, z, from); if (from === undefined || !S) return y; const l = S.cells.at(x, z); if (!l) return y; const g = land.at(x, z) - DIP, here = y ?? g; if (Math.abs(here - from) < 0.9) return y;
  // A wheel that hangs over a parapet stays level with the rest of the car: neither the street far below a bridge counts, nor the bottom of a cutting for a car beside it.
  let edge = false; for (const p of l) { const s = (x - p.a[0]) * p.dx + (z - p.a[1]) * p.dz; if (s < -0.5 || s > p.len + 0.5) continue; const o = past(p, x, z, s); if (o < 1 && Math.abs(surface(p, x, z, s) - from) < 0.6) return surface(p, x, z, s) || 1e-6; if (y !== null && o < 0.41 && past(p, x, z, s, p.e) > -1) edge = true; }
  return edge && Math.abs(g - from) < 0.6 ? null : y;
}
/** Highest deck that `from` can stand on. Where decks overlap their heights are mixed by how far inside each one we are, so nothing jumps. */
function pick(x, z, from) {
  if (!S) return null; const l = S.cells.at(x, z); if (!l) return null;
  if (from === undefined) from = land.sea(x, z) ? 1e3 : land.at(x, z); // nobody said: whoever is on the ground. Over water there is only the bridge
  let best = -Infinity, low = Infinity, gone = false; for (let pass = 0; pass < 2; pass++) { // first pass: on the pieces themselves; second: the wedges outside a bend and at an end
    for (let i = 0; i < l.length; i++) { const p = l[i], ex = x - p.a[0], ez = z - p.a[1], s = ex * p.dx + ez * p.dz; if (past(p, x, z, s) > 0.4) continue; if (pass ? s < -p.hw * 0.5 || s > p.len + p.hw * 0.5 : s < -0.02 || s > p.len + 0.02) continue; const y = surface(p, x, z, s); if (y <= from + STEPUP && y > best) best = y; if (y < low) low = y; if (!p.roof && p.lift < -0.02) gone = true; }
    if (best > -Infinity) break;
  }
  if (best === -Infinity) { if (!gone && (low === Infinity || from > land.at(x, z) - 2)) return null; best = low; } // an open underpass has no ground beside it to stand on, and from inside a tunnel the way up is the tunnel too, not the street above (the camera looks up the slope behind a car)
  else if (best < land.at(x, z) - 1 && !gone && from > land.at(x, z) - DIP - STEPUP) return null; // on the street above a tunnel
  let sum = 0, w = 0; for (let i = 0; i < l.length; i++) { const p = l[i], ex = x - p.a[0], ez = z - p.a[1], s = ex * p.dx + ez * p.dz, o = past(p, x, z, s); if (o > 0.4 || s < -0.02 || s > p.len + 0.02) continue; const y = surface(p, x, z, s); const far = Math.abs(y - best) / 1.3; if (far >= 1) continue; const k = (0.41 - o) / p.hw * (1 - far * far); sum += y * k; w += k; }
  return (w ? sum / w : best) || 1e-6; // never exactly 0, which reads as "nothing here"
}
export function on(road, x, z) { let out = null, near = Infinity; for (const p of S?.cells.at(x, z) || []) { if (p.road !== road) continue; const along = (x - p.a[0]) * p.dx + (z - p.a[1]) * p.dz; if (along < -1.5 || along > p.len + 1.5) continue; const s = Math.max(0, Math.min(p.len, along)), d = Math.hypot(x - p.a[0] - p.dx * s, z - p.a[1] - p.dz * s); if (d < near) { near = d; out = surface(p, x, z, s); } } return out; }
export function open(x, z, pad = 0) { for (const p of S?.cells.at(x, z) || []) { if (p.roof || p.lift > -0.3) continue; const ex = x - p.a[0], ez = z - p.a[1], s = ex * p.dx + ez * p.dz; if (past(p, x, z, s, p.e) < 0.4 + pad && s > -pad && s < p.len + pad) return true; } return false; }

/** Lowest road surface within `pad` metres east-west and north-south, or Infinity: how deep the ground has to stay clear. */
export function deep(x, z, pad = 0) { let y = Infinity; for (const p of S?.cells.near(x - pad, z - pad, x + pad, z + pad) || []) if (p.lift < 0) y = Math.min(y, p.ya, p.yb); return y; }
/** Is something at height y on a deck well above or below the street? Then nothing in the shared wall list, which stands on the street, can touch it. Returns what stands there instead: false, or the deck's own walls. */
export function away(x, z, y) { if (!S || y === undefined) return false; const d = at(x, z, y); return d !== null && Math.abs(d + DIP - land.at(x, z)) > 0.9 && Math.abs(d - y) < 1.5 && new Walls(y); }
/** The walls of bridges and tunnels at one height, with the calls of WallGrid in world.js. step() already pushes cars and people off them, so resolve() leaves that alone. */
export class Walls {
  constructor(y) { this.y = y; }
  resolve(x, z) { return { x, z, hit: null }; }
  near() { return []; }
  /** How far along a line one gets, 0 to 1. Walls lower than minH are looked over. */
  cast(x0, z0, x1, z1, minH = 0) {
    const y = this.y, rx = x1 - x0, rz = z1 - z0, n = Math.max(1, Math.ceil(Math.hypot(rx, rz) / 2)); let best = 1;
    for (let k = 0; k <= n; k++) for (const s of S.solids.at(x0 + rx * k / n, z0 + rz * k / n) || []) { if (y < s.y0 - 0.9 || y > s.y1 || s.y1 < y + minH) continue; const qx = s.bx - s.ax, qz = s.bz - s.az, D = rx * qz - rz * qx; if (!D) continue; const u = ((s.ax - x0) * qz - (s.az - z0) * qx) / D, v = ((s.ax - x0) * rz - (s.az - z0) * rx) / D; if (u >= 0 && u < best && v >= -0.02 && v <= 1.02) best = u; }
    return best;
  }
}

// ---------- walls ----------
/** What stands along both sides of every piece: p.sides = [left, right], each a list of { a, b, ya, yb, kind }. Nothing where another deck joins. */
function edges(list = S.pieces) {
  const solid = (a, b, y0, y1) => S.solids.add(Math.min(a[0], b[0]) - 1.3, Math.min(a[1], b[1]) - 1.3, Math.max(a[0], b[0]) + 1.3, Math.max(a[1], b[1]) + 1.3, { ax: a[0], az: a[1], bx: b[0], bz: b[1], y0, y1 });
  const joined = (p, x, z, y) => { for (const q of [...S.cells.at(x, z) || [], ...ground([x, z])]) { // two roads that run side by side with a step between them keep a wall on the line where they meet
    if (q === p || q.road === p.road && (q.na === p.nb || q.nb === p.na)) continue; const s = (x - q.a[0]) * q.dx + (z - q.a[1]) * q.dz; if (s < -0.6 || s > q.len + 0.6) continue; const o = past(q, x, z, s, q.e), beside = q.road !== p.road && Math.abs(q.dx * p.dx + q.dz * p.dz) > 0.86;
    if (o < (beside ? 0.1 : -0.1) && Math.abs(q.ya + (q.yb - q.ya) * s / q.len - y) < (q.plain ? 0.8 : beside && o > -0.6 ? 0.6 : 1.6)) return true; } return false; };
  // Where a street or a bridge crosses above, a wall ends below it.
  const roofAt = (p, x, z, y) => { let top = p.roof ? land.at(x, z) - DIP : Infinity; for (const q of S.cells.at(x, z) || []) { if (q.road === p.road) continue; const s = (x - q.a[0]) * q.dx + (z - q.a[1]) * q.dz; if (s < -0.3 || s > q.len + 0.3 || past(q, x, z, s, q.e) > -0.8) continue; const h = q.ya + (q.yb - q.ya) * s / q.len; if (h > y + 0.9) top = Math.min(top, h); } return top - 0.35; };
  for (const p of list) {
    p.sides = [[], []]; const kind = p.roof ? 'tunnel' : p.lift < -0.35 ? 'cut' : p.lift > 0.35 ? 'rail' : null; if (!kind) continue; const n = p.len > 3 ? 3 : 1;
    for (const e of [0, 1]) {
      const g = e ? 1 : -1, P = (k) => { const h = (wide1(p.e, e, k) + 0.15) * g, x = p.a[0] + (p.b[0] - p.a[0]) * k + (p.oa[0] * (1 - k) + p.ob[0] * k) * h, z = p.a[1] + (p.b[1] - p.a[1]) * k + (p.oa[1] * (1 - k) + p.ob[1] * k) * h; return [x, z]; }, Y = (k) => p.ya + (p.yb - p.ya) * k; let run = null;
      for (let i = 0; i < n; i++) { const m = P((i + 0.5) / n), shut = !joined(p, m[0], m[1], Y((i + 0.5) / n)); if (shut) { const top = kind === 'rail' ? Infinity : Math.min(...[i, i + 0.5, i + 1].map((k) => roofAt(p, ...P(k / n), Y(k / n)))), cap = top < Math.max(p.ta, p.tb) + (p.roof ? -0.6 : 0.8); if (run && !cap && !run.capped) run.k1 = (i + 1) / n; else p.sides[e].push(run = { k0: i / n, k1: (i + 1) / n, capped: cap }); run.top = Math.min(run.top ?? Infinity, top); } else run = null; }
      for (const r of p.sides[e]) { r.a = P(r.k0); r.b = P(r.k1); r.ya = Y(r.k0); r.yb = Y(r.k1); r.kind = kind; const lo = Math.min(r.ya, r.yb), hi = Math.max(r.ya, r.yb), t = Math.max(p.ta, p.tb); solid(r.a, r.b, kind === 'rail' && p.lift < 2.6 ? Math.min(p.ta, p.tb) : lo, Math.min(r.top, kind === 'rail' ? hi + 0.9 : kind === 'cut' ? t + 1 : lo + HEAD - 0.4)); }
    }
    if (p.foot) { // people may go up the steps, cars may not: a post stands at the foot
      for (const [end, q, o] of [[p.stopA, p.a, p.oa], [p.stopB, p.b, p.ob]]) if (end) { const h = p.hw + 0.15, a = [q[0] - o[0] * h, q[1] - o[1] * h], b = [q[0] + o[0] * h, q[1] + o[1] * h]; (p.stops ||= []).push({ a, b }); solid(a, b, p.ya, p.ya + 0.9); }
      if (p.post) solid(p.post, [p.post[0] + 0.02, p.post[1]], p.tb - 0.5, p.tb + 1); continue;
    }
    // A tunnel that runs into downtown is closed there: downtown has its own mouth for it.
    for (const [n, q, o] of [[p.na, p.a, p.oa], [p.nb, p.b, p.ob]]) if (p.lift < -1.5 && S.at.get(n).length === 1) { const h = p.hw + 0.3; p.shut = { n, a: [q[0] - o[0] * h, q[1] - o[1] * h], b: [q[0] + o[0] * h, q[1] + o[1] * h] }; solid(p.shut.a, p.shut.b, Math.min(p.ya, p.yb), p.roof ? p.ya + HEAD - 0.4 : Math.max(p.ta, p.tb) + 1); }
  }
}
/** A pier every 24 m or so, but never in a road below. */
function piers(list = S.pieces) {
  let road = null, way = 0; for (const p of list) {
    if (p.road !== road) { road = p.road; way = 12; } way += p.len; if (p.lift < 2.6 || way < 24) continue; const x = (p.a[0] + p.b[0]) / 2, z = (p.a[1] + p.b[1]) / 2, y = (p.ya + p.yb) / 2, near = [...S.roads.near(x - 16, z - 16, x + 16, z + 16)].filter((s) => s.road !== p.road);
    const free = (o) => { const px = x - p.dz * o, pz = z + p.dx * o; return !near.some((s) => { const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], t = Math.max(0, Math.min(1, ((px - s.a[0]) * dx + (pz - s.a[1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(px - s.a[0] - dx * t, pz - s.a[1] - dz * t); return d < s.w / 2 + 1.4 && !((on(s.road, s.a[0] + dx * t, s.a[1] + dz * t) ?? -1e3) > y - 2.5 && s.level > 0); }); }; // decks beside this one do not count, streets and lower decks do
    const o = [0, 0.22, -0.22, 0.36, -0.36].map((k) => k * p.w).find(free); if (o === undefined) continue; way = 0; const px = x - p.dz * o, pz = z + p.dx * o; p.pier = { x: px, z: pz, o };
    const l = 1.1, c = { ax: px - p.dx * l * 0.5, az: pz - p.dz * l * 0.5, bx: px + p.dx * l * 0.5, bz: pz + p.dz * l * 0.5, y0: Math.min(p.ta, p.tb) - 1, y1: y - 2, r: 0.75 }; S.solids.add(px - 2.5, pz - 2.5, px + 2.5, pz + 2.5, c);
  }
}
/** Pushes a circle at height y out of the walls around it. Writes into `out`; true when it moved. */
export function hold(x, z, y, r, out) {
  let moved = false; const l = S?.solids.at(x, z); if (l) for (let pass = 0; pass < 2; pass++) for (let i = 0; i < l.length; i++) {
    const s = l[i]; if (y < s.y0 - 0.9 || y > s.y1) continue; const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1))), nx = x - s.ax - dx * t, nz = z - s.az - dz * t, d = Math.hypot(nx, nz), R = r + (s.r || 0.1); if (d >= R || d < 1e-6) continue; x += nx / d * (R - d); z += nz / d * (R - d); out.nx = nx / d; out.nz = nz / d; moved = true;
  }
  out.x = x; out.z = z; return moved;
}
const hit = { x: 0, z: 0, nx: 0, nz: 0 };
function keepCar(c) {
  if (c.mode === 'traffic' || c.gy === undefined || !S.solids.at(c.x, c.z)) return; const slim = c.m.slim, e = slim ? 0.62 : 1.2, r = slim ? 0.42 : 0.95;
  for (const k of [e, -e]) { const fx = Math.sin(c.h), fz = Math.cos(c.h), px = c.x + fx * k, pz = c.z + fz * k; if (!hold(px, pz, c.gy, r, hit)) continue; const dx = hit.x - px, dz = hit.z - pz; c.x += dx; c.z += dz; c.h += Math.max(-0.12, Math.min(0.12, (dx * fz - dz * fx) / k)) * 0.5; const v = c.vx * hit.nx + c.vz * hit.nz; if (v < 0) { c.vx = (c.vx - hit.nx * v * 1.25) * 0.985; c.vz = (c.vz - hit.nz * v * 1.25) * 0.985; } }
}

export const layer = {
  name: 'decks', at, on, open, away, deep,
  /** Does something r metres wide on each side touch a parapet, pier or cutting wall there? */
  tight: (x, z, y, r) => !!S?.solids.at(x, z) && hold(x, z, y, r, hit),
  async preload(wide) { if (S?.wide !== wide) plan(wide); overWater(wide); S.roads = S.over = null; /* only the planning needs them */ await preload(); },
  *build(t, wide) {
    const list = S.bySquare.get(t.key); yield* openGround(t, S); if (!list) return null; return yield* draw(list, S, wide);
  },
  step(dt, wide, game) {
    if (!S || !game) return; for (const c of game.cars) { keepCar(c); if (c.mode === 'traffic' && c.edge) { const y = on(c.edge.road, c.x, c.z); if (y !== null && Math.abs(y - c.gy) > 1.5) c.gy = y; } } /* traffic belongs to its road, whatever else is above or below */ const m = game.me; if (m.state === 'foot' && hold(m.x, m.z, (m.gy ?? 0) + m.y, 0.38, hit)) { m.x = hit.x; m.z = hit.z; }
  },
};
