// Where the overhead signs of the big roads stand and what they say: writes public/wide/shops-signs-data.js. Run it after bake.mjs, when roads have changed (a test tells you).
//   node tools/city/roadsigns.mjs
// It follows the roads right up to the edge of the map, further than one can drive: that is where Tripoli and Saida begin.
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { PLACES } from '../../public/wide/shops-signs.js';

const PACE = { motorway: 22, trunk: 16, primary: 12, secondary: 10, tertiary: 7.5 }, pace = (k) => PACE[k] || (/^(motorway|trunk)_link$/.test(k) ? 11 : /_link$/.test(k) ? 8 : 0);
/** Where signs stand and what they say: the shortest drive to every place, from every fork of the big roads. */
export function* plan(wide, out) {
  const g = wide.world.graph, N = g.nodes, ok = (a) => !a.e.road.oneway || a.fwd, none = [], big = [], costs = [];
  for (const n of N) { const l = n.adj.filter((a) => pace(a.e.road.kind)); big.push(l.length ? l : none); if (big.length % 8000 === 0) yield; }
  for (const [, , , reach, ...at] of PLACES) { // backwards from the place
    const D = new Float32Array(N.length).fill(Infinity), heap = [], push = (d, i) => { let k = heap.length; heap.push([d, i]); while (k) { const p = k - 1 >> 1; if (heap[p][0] <= d) break; heap[k] = heap[p]; k = p; } heap[k] = [d, i]; };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= last[0]) break; heap[k] = heap[c]; k = c; } heap[k] = last; } return top; };
    for (let i = 0; i < N.length; i++) if (big[i].length) for (let k = 0; k < at.length; k += 2) if (Math.abs(N[i].x - at[k]) < reach && Math.hypot(N[i].x - at[k], N[i].z - at[k + 1]) < reach) { D[i] = 0; push(0, i); break; }
    let n = 0; while (heap.length) { const [d, i] = pop(); if (d > D[i]) continue; for (const a of big[i]) { if (a.e.road.oneway && a.fwd) continue; const c = Math.fround(d + a.e.len / pace(a.e.road.kind)); if (c < D[a.to]) { D[a.to] = c; push(c, a.to); } } if (++n % 1500 === 0) yield; }
    costs.push(D); yield;
  }
  const dir = (i, j) => { const x = N[j].x - N[i].x, z = N[j].z - N[i].z, l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
  /** Follows a road from i by way of j for some metres, as straight as it goes. Returns the direction from i to there. */
  const follow = (i, j, most) => { let a = i, b = j, run = Math.hypot(N[j].x - N[i].x, N[j].z - N[i].z); while (run < most) { const d = dir(a, b); let best = null, dot = 0.5; for (const e of big[b]) if (e.to !== a && ok(e)) { const q = dir(b, e.to), v = q[0] * d[0] + q[1] * d[1]; if (v > dot) { dot = v; best = e; } } if (!best) break; run += best.e.len; a = b; b = best.to; } return dir(i, b); };
  const found = []; for (let i = 0; i < N.length; i++) {
    if (i % 1500 === 0) yield; if (big[i].length < 3) continue; const n = N[i]; if (wide.terrain.inCore(n.x, n.z)) continue;
    for (const into of big[i]) { // `into` leads back to where the driver comes from
      const r = into.e.road; if (!/^(motorway|trunk|primary)$/.test(r.kind) || (r.oneway && into.fwd)) continue; const d = dir(into.to, i);
      const ways = big[i].filter((a) => a.to !== into.to && ok(a)).map((a) => { const w = follow(i, a.to, 45); return { a, turn: Math.atan2(w[1] * d[0] - w[0] * d[1], w[0] * d[0] + w[1] * d[1]) }; }).filter((w) => Math.abs(w.turn) < 2); if (ways.length < 2) continue;
      for (const w of ways) w.to = []; PLACES.forEach((p, k) => { let best = null, c = Infinity; for (const w of ways) { const v = costs[k][w.a.to] + w.a.e.len / pace(w.a.e.road.kind); if (v < c) { c = v; best = w; } } let away = Infinity, ahead = 0; for (let q = 4; q < p.length; q += 2) { const x = p[q] - n.x, z = p[q + 1] - n.z, l = Math.hypot(x, z); if (l < away) { away = l; ahead = (x * d[0] + z * d[1]) / l; } } if (best && away > 500 && ahead > -0.25 && c < 20 + away / 7) best.to.push({ k, c, away }); });
      const good = ways.filter((w) => w.to.length); if (good.length < 2 && !(good.length && good[0].to.length > 1)) continue;
      // Back along the road to where the sign stands, not beyond another fork.
      let a = i, b = into.to, run = Math.hypot(N[b].x - n.x, N[b].z - n.z); while (run < 55) { const h = dir(b, a); if (big[b].filter((e) => e.to !== a && ok(e) && dir(b, e.to)[0] * h[0] + dir(b, e.to)[1] * h[1] > -0.5).length) break; const e = big[b].find((q) => q.to !== a && (!q.e.road.oneway || !q.fwd) && /^(motorway|trunk|primary)$/.test(q.e.road.kind) && dir(q.to, b)[0] * h[0] + dir(q.to, b)[1] * h[1] > 0.8); if (!e) break; run += e.e.len; a = b; b = e.to; }
      const h = dir(b, a), e = big[b].find((q) => q.to === a), road = e.e.road; if (run < 18 || road.bridge || road.tunnel) continue; const u = Math.min(3, e.e.len * 0.3); found.push({ x: N[b].x + h[0] * u, z: N[b].z + h[1] * u, dx: h[0], dz: h[1], w: road.width, two: !road.oneway, good, value: pace(road.kind) + good.length * 4 });
    }
  }
  yield; const all = new Map(); let m = 0; for (const e of g.edges) { if (++m % 6000 === 0) yield; const n = N[e.a], k = Math.floor(n.x / 40) + ',' + Math.floor(n.z / 40); if (!all.has(k)) all.set(k, []); all.get(k).push(e); }
  yield; const gap = (x, z, bridges) => { let d = 20; for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const e of all.get((Math.floor(x / 40) + u) + ',' + (Math.floor(z / 40) + v)) || []) { if (bridges && !e.road.bridge) continue; const a = N[e.a], b = N[e.b], X = b.x - a.x, Z = b.z - a.z, s = Math.max(0, Math.min(1, ((x - a.x) * X + (z - a.z) * Z) / (X * X + Z * Z || 1))); d = Math.min(d, Math.hypot(x - a.x - X * s, z - a.z - Z * s) - e.road.width / 2); } return d; };
  found.sort((a, b) => b.value - a.value); let n = 0; for (const s of found) {
    if (++n % 40 === 0) yield; if (out.some((o) => { const d = Math.hypot(o.x - s.x, o.z - s.z); return d < 45 || (d < 230 && o.dx * s.dx + o.dz * s.dz > 0.6); }) || gap(s.x, s.z, true) < 9) continue;
    s.ends = [1, -1].map((k) => { const q = s.w / 2 + 0.8, x = s.x - s.dz * k * q, z = s.z + s.dx * k * q; return { k, x, z, ok: gap(x, z) > 0.35 }; }).filter((e) => e.ok); if (!s.ends.length) continue;
    // At most three boards, one for each way first, then a second place for the way straight on. Far places are worth more on big roads.
    const main = s.good.reduce((a, b) => (Math.abs(b.turn) < Math.abs(a.turn) ? b : a)), pick = (w) => w.to.sort((a, b) => (PLACES[a.k][2] ? 0.55 : 1) * a.c - (PLACES[b.k][2] ? 0.55 : 1) * b.c), cells = []; for (const w of [main, ...s.good.filter((q) => q !== main)].slice(0, 3)) cells.push({ p: pick(w)[0].k, turn: w.turn, straight: w === main && Math.abs(w.turn) < 0.6 }); if (cells.length < 3 && main.to[1]) cells.push({ p: main.to[1].k, turn: main.turn, straight: Math.abs(main.turn) < 0.6 });
    s.cells = cells.sort((a, b) => a.turn - b.turn); s.good = null; out.push(s);
  }
}
/** All signs as short rows: x, z, direction of travel (2 numbers), width of the road, posts [side, x, z], boards [place, turn in radians, 1 for straight on]. */
export function rows(wide) {
  const out = [], n2 = (v) => +v.toFixed(2), n3 = (v) => +v.toFixed(4); for (const _ of plan(wide, out)); return out.map((s) => [n2(s.x), n2(s.z), n3(s.dx), n3(s.dz), s.w, s.ends.map((e) => [e.k, n2(e.x), n2(e.z)]), s.cells.map((c) => [c.p, n3(c.turn), +c.straight])]);
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const P = new URL('../../public/', import.meta.url), { setFetcher } = await import(new URL('wide/net.js', P)); setFetcher(async (u) => { const b = await readFile(new URL(u, P)); return { json: () => JSON.parse(b), arrayBuffer: () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; });
  const { loadCity } = await import(new URL('wide/data.js', P)), { Terrain } = await import(new URL('wide/terrain.js', P)), { growGraph } = await import(new URL('wide/graph.js', P)), { parseWorld } = await import(new URL('world.js', P));
  const city = await loadCity(), world = parseWorld(JSON.parse(await readFile(new URL('places/map/world.json', P))), 33.8953, 35.506); growGraph(world.graph, city.roads, new Set(world.roads.map((r) => r.id)));
  const R = rows({ world, terrain: new Terrain(city) }); await writeFile(new URL('wide/shops-signs-data.js', P), `// Written by tools/city/roadsigns.mjs: x, z, direction of travel (2 numbers), width of the road, posts [side, x, z], boards [place in PLACES (shops-signs.js), turn in radians, 1 for straight on].\nexport const SIGNS = [\n${R.map((r) => '  ' + JSON.stringify(r) + ',').join('\n')}\n];\n`); console.log(R.length + ' signs');
}
