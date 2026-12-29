// The road network of the whole city, grown onto the network of downtown. Downtown's node numbers never change, because markers, flags and saved games use them.
import { WORLD_R } from '../world.js';

/** Adds roads to a network. Returns the numbers of the new points. `walls` leaves out pieces that run through a building. `once`: these roads are added a single time, so points between two crossings need no name to be found again, which saves a hundred thousand of them. */
export function addRoads(g, roads, coreIds, walls = null, inside = null, once = false) {
  const first = g.nodes.length;
  const byKey = g.byKey, edges = g.edges, node = (key, x, z) => { let i = byKey.get(key); if (i === undefined) { i = g.nodes.length; g.nodes.push({ x, z, adj: [] }); byKey.set(key, i); } return i; }, far = (p) => Math.hypot(p[0], p[1]) > WORLD_R, add = (x, z) => g.nodes.push({ x, z, adj: [] }) - 1;
  for (const r of roads) {
    if (!r.drivable || (r.tunnel && r.pts.some((p) => Math.abs(p[0]) < 721 && Math.abs(p[1]) < 721))) continue; /* downtown keeps its own tunnel mouths, closed */ const cut = r.cut && !r.tunnel ? new Set(r.cut) : null, core = coreIds.has(r.id);
    for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i - 1], b = r.pts[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 0.01 || (core && !far(a) && !far(b))) continue; // downtown has this piece already
      const n = Math.ceil(len / 25); let prev = node('n' + r.ids[i - 1], a[0], a[1]);
      for (let k = 1; k <= n; k++) { const from = g.nodes[prev], cur = k === n ? node('n' + r.ids[i], b[0], b[1]) : once && !core ? add(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) : node(`s${r.id}_${i}_${k}`, a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n); if (cur !== prev && !(inside && !(inside(from.x, from.z) && inside(g.nodes[cur].x, g.nodes[cur].z))) && !cut?.has(i * 100 + k - 1) && !(walls && !r.tunnel && walls.cast(from.x, from.z, g.nodes[cur].x, g.nodes[cur].z) < 1)) { const e = { a: prev, b: cur, len: len / n, road: r }; edges.push(e); g.nodes[prev].adj.push({ to: cur, e, fwd: true }); g.nodes[cur].adj.push({ to: prev, e, fwd: false }); } prev = cur; }
    }
  }
  return Array.from({ length: g.nodes.length - first }, (_, k) => first + k);
}
/** `inside` keeps routes, traffic and patrols within the edge of the map, where the player has to stop too. */
export function growGraph(g, roads, coreIds = new Set(), inside = null) {
  addRoads(g, roads, coreIds, null, inside, true); const edges = g.edges;
  const comp = new Int32Array(g.nodes.length).fill(-1), size = [];
  for (let i = 0; i < g.nodes.length; i++) { if (comp[i] >= 0) continue; const c = size.length, st = [i]; comp[i] = c; size.push(0); while (st.length) { const v = st.pop(); size[c]++; for (const { to } of g.nodes[v].adj) if (comp[to] < 0) { comp[to] = c; st.push(to); } } }
  const main = size.indexOf(size.reduce((a, b) => Math.max(a, b), 0)), had = new Set(g.main); g.main = [...g.main.filter((i) => comp[i] === main)]; for (let i = 0; i < g.nodes.length; i++) if (comp[i] === main && !had.has(i)) g.main.push(i);
  g.edges = edges.filter((e) => comp[e.a] === main); g.grid = null; return g;
}
/** Takes roads out of a network again. Point numbers stay as they are. */
export function dropRoads(g, roads) {
  if (!roads.size) return; g.edges = g.edges.filter((e) => !roads.has(e.road)); for (const n of g.nodes) if (n.adj.some((a) => roads.has(a.e.road))) n.adj = n.adj.filter((a) => !roads.has(a.e.road)); g.main = g.main.filter((i) => g.nodes[i].adj.length); g.grid = null;
}
