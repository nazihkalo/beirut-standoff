// The road network of the whole city, grown onto the network of downtown. Downtown's node numbers never change, because markers, flags and saved games use them.
import { WORLD_R } from '../world.js';

/** Adds roads to a network. Returns the numbers of the new points. `walls` leaves out pieces that run through a building. */
export function addRoads(g, roads, coreIds, walls = null) {
  const first = g.nodes.length;
  const byKey = g.byKey, edges = g.edges, node = (key, x, z) => { let i = byKey.get(key); if (i === undefined) { i = g.nodes.length; g.nodes.push({ x, z, adj: [] }); byKey.set(key, i); } return i; }, far = (p) => Math.hypot(p[0], p[1]) > WORLD_R;
  for (const r of roads) {
    if (!r.drivable || r.tunnel) continue; const cut = r.cut ? new Set(r.cut) : null, core = coreIds.has(r.id);
    for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i - 1], b = r.pts[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 0.01 || (core && !far(a) && !far(b))) continue; // downtown has this piece already
      const n = Math.ceil(len / 25); let prev = node('n' + r.ids[i - 1], a[0], a[1]);
      for (let k = 1; k <= n; k++) { const from = g.nodes[prev], cur = k === n ? node('n' + r.ids[i], b[0], b[1]) : node(`s${r.id}_${i}_${k}`, a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n); if (cur !== prev && !cut?.has(i * 100 + k - 1) && !(walls && walls.cast(from.x, from.z, g.nodes[cur].x, g.nodes[cur].z) < 1)) { const e = { a: prev, b: cur, len: len / n, road: r }; edges.push(e); g.nodes[prev].adj.push({ to: cur, e, fwd: true }); g.nodes[cur].adj.push({ to: prev, e, fwd: false }); } prev = cur; }
    }
  }
  return Array.from({ length: g.nodes.length - first }, (_, k) => first + k);
}
export function growGraph(g, roads, coreIds = new Set()) {
  addRoads(g, roads, coreIds); const edges = g.edges;
  const comp = new Int32Array(g.nodes.length).fill(-1), size = [];
  for (let i = 0; i < g.nodes.length; i++) { if (comp[i] >= 0) continue; const c = size.length, st = [i]; comp[i] = c; size.push(0); while (st.length) { const v = st.pop(); size[c]++; for (const { to } of g.nodes[v].adj) if (comp[to] < 0) { comp[to] = c; st.push(to); } } }
  const main = size.indexOf(size.reduce((a, b) => Math.max(a, b), 0)), had = new Set(g.main); g.main = [...g.main.filter((i) => comp[i] === main)]; for (let i = 0; i < g.nodes.length; i++) if (comp[i] === main && !had.has(i)) g.main.push(i);
  g.edges = edges.filter((e) => comp[e.a] === main); g.grid = null; return g;
}
