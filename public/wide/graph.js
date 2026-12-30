// The road network of the whole city, grown onto the network of downtown. Downtown's node numbers never change, because markers, flags and saved games use them.
import { WORLD_R, inRing } from '../world.js';
import { clamp, wrap } from '../play.js';

/** Adds roads to a network. Returns the numbers of the new points. `walls` leaves out pieces that run through a building. `once`: these roads are added a single time, so points between two crossings need no name to be found again, which saves a hundred thousand of them. */
export function addRoads(g, roads, coreIds, walls = null, inside = null, once = false, middle = 721) {
  const first = g.nodes.length;
  const byKey = g.byKey, edges = g.edges, node = (key, x, z) => { let i = byKey.get(key); if (i === undefined) { i = g.nodes.length; g.nodes.push({ x, z, adj: [] }); byKey.set(key, i); } return i; }, far = (p) => Math.hypot(p[0], p[1]) > WORLD_R, add = (x, z) => g.nodes.push({ x, z, adj: [] }) - 1;
  for (const r of roads) {
    if (!r.drivable || (r.tunnel && r.pts.some((p) => Math.abs(p[0]) < middle && Math.abs(p[1]) < middle))) continue; /* downtown keeps its own tunnel mouths, closed. `middle`: how far it reaches, 0 in a city without one */ const cut = r.cut && !r.tunnel ? new Set(r.cut) : null, core = coreIds.has(r.id);
    for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i - 1], b = r.pts[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 0.01 || (core && !far(a) && !far(b))) continue; // downtown has this piece already
      const n = Math.ceil(len / 25); let prev = node('n' + r.ids[i - 1], a[0], a[1]);
      for (let k = 1; k <= n; k++) { const from = g.nodes[prev], cur = k === n ? node('n' + r.ids[i], b[0], b[1]) : once && !core ? add(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) : node(`s${r.id}_${i}_${k}`, a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n); if (cur !== prev && !(inside && !(inside(from.x, from.z) && inside(g.nodes[cur].x, g.nodes[cur].z))) && !cut?.has(i * 100 + k - 1) && !(walls && !r.tunnel && walls.cast(from.x, from.z, g.nodes[cur].x, g.nodes[cur].z) < 1)) { const e = { a: prev, b: cur, len: len / n, road: r }; edges.push(e); g.nodes[prev].adj.push({ to: cur, e, fwd: true }); g.nodes[cur].adj.push({ to: prev, e, fwd: false }); } prev = cur; }
    }
  }
  return Array.from({ length: g.nodes.length - first }, (_, k) => first + k);
}
/** `inside` keeps routes, traffic and patrols within the edge of the map, where the player has to stop too. */
export function growGraph(g, roads, coreIds = new Set(), inside = null, middle = 721) {
  addRoads(g, roads, coreIds, null, inside, true, middle); const edges = g.edges;
  const comp = new Int32Array(g.nodes.length).fill(-1), size = [];
  for (let i = 0; i < g.nodes.length; i++) { if (comp[i] >= 0) continue; const c = size.length, st = [i]; comp[i] = c; size.push(0); while (st.length) { const v = st.pop(); size[c]++; for (const { to } of g.nodes[v].adj) if (comp[to] < 0) { comp[to] = c; st.push(to); } } }
  const main = size.indexOf(size.reduce((a, b) => Math.max(a, b), 0)), had = new Set(g.main); g.main = [...g.main.filter((i) => comp[i] === main)]; for (let i = 0; i < g.nodes.length; i++) if (comp[i] === main && !had.has(i)) g.main.push(i);
  g.edges = edges.filter((e) => comp[e.a] === main); g.grid = null; return g;
}
/** Takes roads out of a network again. Point numbers stay as they are. */
export function dropRoads(g, roads) {
  if (!roads.size) return; g.edges = g.edges.filter((e) => !roads.has(e.road)); for (const n of g.nodes) if (n.adj.some((a) => roads.has(a.e.road))) n.adj = n.adj.filter((a) => !roads.has(a.e.road)); g.main = g.main.filter((i) => g.nodes[i].adj.length); g.grid = null;
}

// ---------- people stay out of houses ----------
// Outside Beirut the map draws many footways straight through malls and office towers. A piece that never crosses an outline on its way, because it lies wholly inside, escaped the test in addRoads.
/** Files the solid houses of a square by 40 m cells, as t.rooms. What a hand-made landmark replaces is left to the landmark: a souq has lanes. */
export function furnish(t, wide) {
  const made = wide.madeHere ||= new Set(wide.place.sites.flatMap((s) => s.replaces || [])); t.rooms = new Map(); for (const b of [...t.buildings, ...t.parts]) {
    if (b.hidden || !(b.minH < 2.2) || b.kind === 'roof' || made.has(b.id) || made.has(b.host?.id)) continue; const X = b.pts.map((p) => p[0]), Z = b.pts.map((p) => p[1]), c = (v) => Math.floor(v / 40);
    for (let i = c(Math.min(...X)); i <= c(Math.max(...X)); i++) for (let j = c(Math.min(...Z)); j <= c(Math.max(...Z)); j++) { const k = i * 65536 + j; if (t.rooms.has(k)) t.rooms.get(k).push(b); else t.rooms.set(k, [b]); }
  }
}
/** The house a spot lies in, or null. */
export function houseAt(wide, x, z) {
  const T = wide.city.tile, k = Math.floor(x / 40) * 65536 + Math.floor(z / 40), i = Math.floor(x / T), j = Math.floor(z / T); for (let a = i - 1; a <= i + 1; a++) for (let c = j - 1; c <= j + 1; c++) for (const b of wide.tiles.get(a + '_' + c)?.rooms?.get(k) || []) if (!b.custom && inRing(x, z, b.pts) && !b.holes.some((h) => inRing(x, z, h))) return b; return null;
}
/** Takes a piece of way out of the walkers' network if it runs inside a house. True when it is gone. */
export function indoors(g, wide, e) {
  const r = e.road, a = g.nodes[e.a], b = g.nodes[e.b], n = Math.max(2, Math.ceil(e.len / 2)); if (e.gone) return true; if (r.bridge || r.tunnel || r.layer > 0) return false; let k = 1; while (k < n && !houseAt(wide, a.x + (b.x - a.x) * k / n, a.z + (b.z - a.z) * k / n)) k++; if (k === n) return false;
  for (const q of [a, b]) q.adj = q.adj.filter((o) => o.e !== e); return e.gone = true;
}

// ---------- autodrive ----------
// Outside Beirut the car plans its way before it steers. The road ahead is cut into rows every 2 m with a place every half metre across, and the cheapest chain of free places wins: parked cars, posts, house corners and parapets are seen long before the bumper is there.
const ROW = 2, CELL = 0.5, HALF = 13, WIDE = HALF * 2 + 1;
/** The car's plan: `x`, `z` every 2 m, and `pace`, the speed that is safe now. `c` is the car, `top` its usual speed. */
export function chart(G, c, top) {
  const W = G.world.wide, v = Math.abs(c.f), fx = Math.sin(c.h), fz = Math.cos(c.h), want = Math.min(80, 26 + v * 2.8), pts = [...(G.path || []), G.targetNode].filter(Boolean); let i0 = 0, bd = Infinity, bx = 0, bz = 0;
  for (let i = 1; i < pts.length && i < 12; i++) { const a = pts[i - 1], b = pts[i], dx = b.x - a.x, dz = b.z - a.z, k = clamp(((c.x - a.x) * dx + (c.z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1), x = a.x + dx * k, z = a.z + dz * k, d = Math.hypot(x - c.x, z - c.z); if (d < bd - 0.5) { bd = d; i0 = i; bx = x; bz = z; } }
  if (!i0 || bd > 5.5) { i0 = 0; bx = c.x; bz = c.z; } // off the route: first a straight line to where it begins
  // The middle of the road, its height and how far from it we would like to be
  const X = [], Z = [], Y = [], side = [], hw = []; let px = bx, pz = bz, y = c.gy ?? W.y(c.x, c.z), left = 0;
  for (let i = i0; i < pts.length && X.length * ROW < want; i++) {
    const b = pts[i], a = pts[i - 1], L = Math.hypot(b.x - px, b.z - pz), r = a?.adj?.find((q) => G.g.nodes[q.to] === b)?.e.road; if (L < 0.05) continue; let s = left;
    for (; s < L && X.length * ROW < want; s += ROW) { const x = px + (b.x - px) * s / L, z = pz + (b.z - pz) * s / L; y = (r && W.on(r, x, z)) ?? W.y(x, z, y); X.push(x); Z.push(z); Y.push(y); side.push(G.lane * (!r || r.oneway ? -1.2 : -clamp(r.width / 4, 1.05, 2.6))); hw.push(r ? r.width / 2 : 4); }
    left = Math.max(0, s - L); px = b.x; pz = b.z;
  }
  const n = X.length; if (n < 3) return null; const mx = X.slice(), mz = Z.slice(); for (let k = 1; k < n - 1; k++) { let sx = 0, sz = 0, m = Math.min(2, k, n - 1 - k); for (let q = -m; q <= m; q++) { sx += X[k + q]; sz += Z[k + q]; } mx[k] = sx / (2 * m + 1); mz[k] = sz / (2 * m + 1); } // round the corners
  const ux = [], uz = []; for (let k = 0; k < n; k++) { const a = Math.max(0, k - 1), b = Math.min(n - 1, k + 1), L = Math.hypot(mx[b] - mx[a], mz[b] - mz[a]) || 1; ux.push((mx[b] - mx[a]) / L); uz.push((mz[b] - mz[a]) / L); }
  // Whoever else is there, at the row where we would meet
  const seen = [], mine = Math.max(v, 5); for (const o of [...G.cars, ...G.peds]) {
    if (o === c || Math.abs(o.x - c.x) > want + 14 || Math.abs(o.z - c.z) > want + 14) continue; let k = -1, d = 12; for (let q = 0; q < n; q++) { const e = Math.hypot(o.x - mx[q], o.z - mz[q]); if (e < d) { d = e; k = q; } }
    if (k < 0 || (o.gy !== undefined && Math.abs(o.gy - Y[k]) > 2.2)) continue; // on the bridge above or the street below
    const ex = o.x - mx[k], ez = o.z - mz[k], a = k * ROW + ex * ux[k] + ez * uz[k], s = ex * uz[k] - ez * ux[k], vx = o.vx || 0, vz = o.vz || 0, on = vx * ux[k] + vz * uz[k], over = vx * uz[k] - vz * ux[k], cos = o.m ? Math.abs(Math.sin(o.h) * ux[k] + Math.cos(o.h) * uz[k]) : 1, sin = Math.sqrt(Math.max(0, 1 - cos * cos)), half = o.m ? (o.m.slim ? 0.45 + 0.6 * sin : 0.95 * cos + 2.3 * sin) : 0.25, long = o.m ? (o.m.slim ? 1 : 2.3 * cos + 0.95 * sin) : 0.35;
    if ((o.x - c.x) * fx + (o.z - c.z) * fz < -2.5) continue; const meet = Math.max(a, 0) * (on < mine - 1 ? clamp(mine / (mine - on), 0.4, 4) : 9), t = Math.min(2, meet / mine); seen.push({ a: a - long - 2.4, from: meet - long - 2.6, to: meet + long + 2.6, s, s1: Math.abs(over) > 0.4 ? s + over * t : s, w: half + 1.1, v: on });
  }
  // Row by row to the cheapest free place
  const free = new Int8Array(n * WIDE), look = (k, j) => { const q = k * WIDE + j; if (free[q]) return free[q]; const s = (j - HALF) * CELL, x = mx[k] + uz[k] * s, z = mz[k] - ux[k] * s, out = Math.abs(s) > hw[k] + 0.2 && !G.road(x, z); return free[q] = !G.clear(x, z, Y[k], 1.02) || (out && W.closed(x, z)) ? 4 : (G.clear(x, z, Y[k], 1.4) ? 1 : 2) + (out ? 4 : 0); }; // 1 free, 2 narrow, 4 shut, 5 and 6 the same beside the road
  const cost = new Float64Array(n * WIDE).fill(Infinity), came = new Int8Array(n * WIDE), s0 = (c.x - mx[0]) * uz[0] - (c.z - mz[0]) * ux[0], j0 = clamp(Math.round(s0 / CELL) + HALF, 0, WIDE - 1), step = v > 9 ? 1 : 2, turn = 0.35 + v * 0.09; const jam = look(0, j0) === 4; cost[j0] = 0; let last = 0; // jam: already touching something, so the first metres are allowed
  for (let k = 1; k < n; k++) {
    let any = false; for (let j = 0; j < WIDE; j++) {
      let b = Infinity, from = 0; for (let d = -step; d <= step; d++) { const q = j + d; if (q < 0 || q >= WIDE) continue; const e = cost[(k - 1) * WIDE + q] + d * d * turn; if (e < b) { b = e; from = d; } } if (b === Infinity) continue;
      const l = look(k, j), s = (j - HALF) * CELL; if (l === 4 && (k > 2 || !jam)) continue; b += (l === 4 ? 6 : l & 2 ? 3 : 0) + (l > 4 ? 4 : 0) + Math.abs(s - side[k]) * 0.22;
      for (const o of seen) if (k * ROW > o.from && k * ROW < o.to && (Math.abs(s - o.s) < o.w + 0.15 || Math.abs(s - o.s1) < o.w)) b += 14; cost[k * WIDE + j] = b; came[k * WIDE + j] = from; any = true;
    }
    if (!any) break; last = k;
  }
  let j = 0; for (let q = 1; q < WIDE; q++) if (cost[last * WIDE + q] < cost[last * WIDE + j]) j = q; const x = new Array(last + 1), z = new Array(last + 1), at = new Array(last + 1); let pace = top;
  for (let k = last; k >= 0; k--) { const s = k ? (j - HALF) * CELL : s0; at[k] = s; x[k] = mx[k] + uz[k] * s; z[k] = mz[k] - ux[k] * s; if (k) { if (free[k * WIDE + j] & 2) pace = Math.min(pace, Math.sqrt(64 + 10 * Math.max(0, k * ROW - 4))); j += came[k * WIDE + j]; } }
  for (let k = 3; k + 3 <= last; k++) { const t = Math.abs(wrap(Math.atan2(x[k + 3] - x[k], z[k + 3] - z[k]) - Math.atan2(x[k] - x[k - 3], z[k] - z[k - 3]))); if (t > 0.12) pace = Math.min(pace, Math.sqrt(Math.max(18, 50 / t) + 10 * Math.max(0, k * ROW - 5))); } // bends
  const wall = last < n - 1 ? last * ROW - 1.5 : Infinity; let who = false; if (wall < 80) pace = Math.min(pace, Math.sqrt(10 * Math.max(0, wall)));
  for (const o of seen) { const k = clamp(Math.round((o.a + 2.4) / ROW), 0, last); if (Math.abs(at[k] - o.s) > o.w && Math.abs(at[k] - o.s1) > o.w - 0.1) continue; const g = o.a - 1 - v * 0.12, p = o.v < -0.5 ? Math.sqrt(12 * Math.max(0, g + o.v * 1.6)) : g > 0 ? Math.sqrt(Math.max(0, o.v) ** 2 + 11 * g) : Math.max(0, o.v - 1.5 + g * 0.6); if (p < pace) { pace = p; who = p < 2; } }
  return { x, z, pace, who, wall };
}
/** One step of autodrive along that plan. A car that does not get on backs up, with an eye on what is behind it. */
export function pilot(G, c, top, dt) {
  if (!c.plan || G.t >= c.plan.next || c.plan.to !== G.targetNode) { const p = chart(G, c, top); if (!p) { c.plan = null; return false; } p.next = G.t + 0.1; p.to = G.targetNode; c.plan = p; }
  const p = c.plan, v = Math.abs(c.f), n = p.x.length; let i = 0, bd = Infinity; for (let k = 0; k < n && k < 8; k++) { const d = Math.hypot(p.x[k] - c.x, p.z[k] - c.z); if (d < bd) { bd = d; i = k; } }
  i = Math.min(n - 1, i + Math.max(2, Math.round((3.6 + v * 0.36) / ROW))); const diff = wrap(Math.atan2(p.x[i] - c.x, p.z[i] - c.z) - c.h), want = Math.min(p.pace, Math.max(4.2, top * (1 - Math.abs(diff) * 0.95)));
  if (p.who) { c.held = (c.held || 0) + dt; if (c.held < 6) c.stuck = c.still0 = 0; } else c.held = Math.max(0, (c.held || 0) - 2 * dt); if (c.held > 1.5 && G.t > (c.honk || 0)) { c.honk = G.t + 2.5; G.press('KeyH'); }
  if (v < 0.8) c.stuck += dt; else if (c.stuck < 1.2) c.stuck = 0;
  if (c.stuck > 1.2) { c.stuck += dt; const x = c.x - Math.sin(c.h) * 3.4, z = c.z - Math.cos(c.h) * 3.4; if (c.stuck > 3.4 || (c.stuck > 1.7 && !G.clear(x, z, c.gy, 0.9))) c.stuck = 0; G.drive(c, { gas: -0.8, steer: Math.sign(diff || 1), top, sure: true }, dt); return true; }
  G.drive(c, { gas: clamp(((c.held > 6 ? Math.max(want, 4) : want) - c.f) * 0.5, -1, 1), steer: clamp(diff * 2, -1, 1), top, sure: true }, dt); return true;
}
