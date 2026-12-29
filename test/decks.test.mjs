import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { setFetcher } from '../public/wide/net.js';
import { loadCity } from '../public/wide/data.js';
import { Terrain } from '../public/wide/terrain.js';
import { growGraph } from '../public/wide/graph.js';
import { nearestNode, route, parseWorld } from '../public/world.js';
import { plan, layer, hold, Walls } from '../public/wide/decks.js';
import { minus } from '../public/wide/decks-mesh.js';

setFetcher(async (u) => { const b = await readFile(new URL('../public/' + u, import.meta.url)); return { json: () => JSON.parse(b), arrayBuffer: () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; });
const city = await loadCity(), terrain = new Terrain(city), S = plan({ city, terrain }), DIP = 0.11;
const y = (x, z, from) => layer.at(x, z, from) ?? terrain.at(x, z) - DIP, core = (x, z) => terrain.inCore(x, z);
/** Drives along points in steps of `step` and calls f(x, z, height, change). */
function drive(pts, from, step, f) { let h = from; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / step)); for (let k = i > 1 ? 1 : 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n, was = h; h = y(x, z, h); f(x, z, h, h - was, L / n); } } }

test('every bridge and tunnel can be driven from end to end without a jump', () => {
  const bad = []; let steps = 0; for (const r of city.roads) { if (!r.drivable || !(r.bridge || r.tunnel) || r.pts.every((p) => core(...p))) continue; const start = layer.on(r, ...r.pts[0]) ?? 0; let first = true;
    drive(r.pts, start, 2, (x, z, h, d) => { steps++; if (core(x, z)) return; if (!first && Math.abs(d) > 0.3) bad.push(`${r.id} ${r.latin} ${x | 0},${z | 0} ${d.toFixed(2)}`); first = false; const own = layer.on(r, x, z); if (own !== null && Math.abs(own - h) > 0.6) bad.push(`${r.id} off its own deck at ${x | 0},${z | 0}: ${h.toFixed(1)} instead of ${own.toFixed(1)}`); if (terrain.sea(x, z) && !layer.at(x, z)) bad.push(`${r.id} closed at ${x | 0},${z | 0}`); }); }
  assert.ok(steps > 15000); assert.deepEqual(bad.slice(0, 40), [], bad.length + ' bad spots');
});
test('no wall stands across a street, on a deck, under one or beside downtown', () => {
  // Known and left: two streets that the map ends inside a cutting, and eight short overlaps at forks, where the mapped lines of two roads at different heights nearly coincide. Nothing may join this list.
  const known = new Set([987924821, 1127813144, 26261495, 26727310, 27102197, 200606163, 237737302, 454043460, 454927165, 473786775]);
  const bad = [], out = {}; let n = 0; for (const r of city.roads) if (r.drivable && r.kind !== 'service' && !known.has(r.id)) for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], m = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2); for (let k = 0; k < m; k++) { const x = a[0] + (b[0] - a[0]) * k / m, z = a[1] + (b[1] - a[1]) * k / m; if (core(x, z) && (r.bridge || r.tunnel) || !S.solids.at(x, z)) continue; n++; const h = layer.on(r, x, z) ?? terrain.at(x, z) - DIP, ux = (b[0] - a[0]) / m, uz = (b[1] - a[1]) / m, L = Math.hypot(ux, uz) || 1; /* a wall may nudge a car sideways, never stop it */ if (new Walls(h).cast(x, z, x + ux, z + uz) < 1 || (hold(x, z, h, 0.95, out) && Math.abs((out.x - x) * ux + (out.z - z) * uz) / L > 0.35)) bad.push(`${r.id} ${r.latin} ${x | 0},${z | 0} ${(h - terrain.at(x, z)).toFixed(1)}`); } }
  assert.ok(n > 20000, n); assert.deepEqual(bad.slice(0, 40), [], bad.length + ' bad spots');
});
test('the street out of downtown over the Franjieh tunnels is free on both sides of its middle', () => {
  const r = city.roads.find((q) => q.id === 448290769), bad = []; let n = 0; for (const o of [-1.5, 0, 1.5]) for (const back of [false, true]) { const P = r.pts.filter((p) => Math.abs(p[0] + 740) < 40); if (back) P.reverse(); for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L; let h; for (let s = 0; s < L; s += 0.5) { const x = a[0] + dx * s - dz * o, z = a[1] + dz * s + dx * o, was = h ?? layer.on(r, x, z) ?? 0; h = y(x, z, was); n++; if (Math.abs(h - was) > 0.3 || new Walls(h).cast(x, z, x + dx * 0.5, z + dz * 0.5) < 1) bad.push(`${x.toFixed(0)},${z.toFixed(0)} ${o} ${(h - was).toFixed(2)}`); } } }
  assert.ok(n > 300, n); assert.deepEqual(bad.slice(0, 20), []);
});
test('a car that goes down beside a street that stays up keeps to its own road, on all four wheels', () => {
  const known = new Set([987924821, 1127813144, 454043460, 26261495]), bad = []; let n = 0; /* known and left: the first two end inside a cutting, the others fork at a step */ for (const r of city.roads) { if (!r.drivable || known.has(r.id) || r.kind === 'service' || !S.pieces.some((p) => p.road === r)) continue;
    for (const pts of [r.pts, r.pts.slice().reverse()]) { let h; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L; for (let s = 0; s < L; s += 1) { const x = a[0] + dx * s, z = a[1] + dz * s, own = layer.on(r, x, z); if (own === null || core(x, z)) { h = undefined; continue; } if (h === undefined) h = own; const was = h; h = [[0.8, 1.3], [-0.8, 1.3], [0.8, -1.3], [-0.8, -1.3]].reduce((q, [u, v]) => q + y(x + dz * u + dx * v, z - dx * u + dz * v, was) / 4, 0); n++; if (Math.abs(h - was) > 0.4 || Math.abs(h - own) > 0.8) { bad.push(`${r.id} ${x | 0},${z | 0} ${was.toFixed(1)} to ${h.toFixed(1)}, own ${own.toFixed(1)}`); h = own; } } } } }
  assert.ok(n > 40000, n); assert.deepEqual(bad.slice(0, 40), [], bad.length + ' bad spots');
});
test('a wheel over the edge of a cutting does not pull a car on the street down', () => {
  const bad = []; let n = 0; for (const p of S.pieces) if (!p.roof && p.lift < -2.5) for (const g of [0, 1]) for (const r of p.sides[g]) { if (r.capped) continue; const s = g ? 1 : -1, x = (r.a[0] + r.b[0]) / 2, z = (r.a[1] + r.b[1]) / 2, w = [x + p.dz * s * 0.6, z - p.dx * s * 0.6], street = terrain.at(...w) - DIP; n++; const h = y(...w, street); if (Math.abs(h - street) > 0.9) bad.push(`${p.road.id} ${x | 0},${z | 0} ${h.toFixed(1)} below ${street.toFixed(1)}`); }
  assert.ok(n > 500, n); assert.deepEqual(bad.slice(0, 20), [], bad.length + ' bad spots');
});
test('a street under a flyover and the flyover keep to themselves, with room for a lorry', () => {
  // Only where the two cross within 15 m of downtown's edge, where every road must already be at height 0, there is no way to make room: Fakhreddine Street over the
  // Franjieh tunnel slip road (11 m from the edge), and the Sea Highway bridges over two slip roads (1 to 2 m from it).
  const tight = new Set(['448290769 over 26492313', '453841364 over 691982740', '453841364 over 691982743', '453841365 over 691982743']); let n = 0; const low = [];
  for (const { hi, lo, u, gap } of S.over) {
    const x = hi.a[0] + (hi.b[0] - hi.a[0]) * u, z = hi.a[1] + (hi.b[1] - hi.a[1]) * u, name = `${hi.road.id} over ${lo.road.id}`; if (core(x, z)) continue; n++;
    if (gap < 4.4) { if (tight.has(name) && terrain.inCore(x, z, -15)) continue; low.push(`${gap.toFixed(1)} ${name} at ${x | 0},${z | 0}`); continue; }
    const top = layer.on(hi.road, x, z) ?? terrain.at(x, z) - DIP, under = layer.on(lo.road, x, z) ?? terrain.at(x, z) - DIP; assert.ok(Math.abs(y(x, z, top) - top) < 0.9, `${hi.road.id} top ${top} ${y(x, z, top)}`); assert.ok(Math.abs(y(x, z, under) - under) < 0.9, `${lo.road.id} under ${under} ${y(x, z, under)}`);
  }
  assert.ok(n > 300); assert.deepEqual(low, []);
});
test('people can walk up, over and down every footbridge, and cars cannot', () => {
  const by = new Map(); for (const p of S.pieces) if (p.foot) { if (!by.has(p.road)) by.set(p.road, []); by.get(p.road).push(p); } assert.ok(by.size >= 10); assert.ok(![...by.keys()].some((r) => r.id === 483736939), 'the landmark draws Saint Nicolas Stairs'); const out = {}, bad = [];
  for (const [r, l] of by) {
    const deck = l.filter((p) => !p.stair), top = deck[0].ya; for (const p of l) if (p.post && !hold(p.post[0] + 0.3, p.post[1], p.tb, 0.95, out)) bad.push(r.id + ' open to cars');
    for (const p of deck) { const x = (p.a[0] + p.b[0]) / 2, z = (p.a[1] + p.b[1]) / 2; if (Math.abs(y(x, z, top) - top) > 0.2) bad.push(`${r.id} deck ${x | 0},${z | 0}`); }
    for (const e of l.filter((p) => p.post)) { let p = e, h = e.yb; for (let k = 0; p && k < 40; k++) { for (let s = p.len; s >= 0; s -= 0.1) { const x = p.a[0] + p.dx * s, z = p.a[1] + p.dz * s, was = h; h = y(x, z, h); if (Math.abs(h - was) > 0.3) bad.push(`${r.id} step of ${(h - was).toFixed(2)} at ${x | 0},${z | 0}`); } p = l.find((q) => q.stair && q.nb === p.na); } if (Math.abs(h - top) > 0.3) bad.push(`${r.id} steps end at ${h.toFixed(1)}, deck is at ${top.toFixed(1)}`); }
  }
  assert.deepEqual(bad, []);
});
test('from downtown to the airport without a jump', async () => {
  const world = parseWorld(JSON.parse(await readFile(new URL('../public/places/map/world.json', import.meta.url))), 33.8953, 35.506), g = growGraph(world.graph, city.roads, new Set(world.roads.map((r) => r.id)));
  for (const [name, to] of [['airport', [-1300, 7600]], ['Dora', [4300, 120]], ['Cola', [-960, 1700]], ['Sports City', [-1850, 3700]]]) {
    const way = route(g, nearestNode(g, 0, 0), nearestNode(g, ...to)); assert.ok(way, name); const pts = way.path.map((i) => [g.nodes[i].x, g.nodes[i].z]), bad = []; let decks = 0; drive(pts, 0, 2, (x, z, h, d) => { if (core(x, z)) return; if (layer.at(x, z, h) !== null) decks++; if (Math.abs(d) > 0.4) bad.push(`${x | 0},${z | 0} ${d.toFixed(2)}`); if (terrain.sea(x, z) && !layer.at(x, z)) bad.push(`closed ${x | 0},${z | 0}`); });
    console.log(`${name}: ${Math.round(way.length)} m, ${decks * 2} m of it on decks`); assert.deepEqual(bad.slice(0, 20), [], name);
  }
});
test('from inside a tunnel the camera behind a car finds the tunnel, not the street above', () => {
  const bad = []; let n = 0; for (const p of S.pieces) { if (!p.roof || p.lift > -4) continue; for (const [e, k] of [[p.a, 1], [p.b, -1]]) { const q = S.pieces.find((o) => o !== p && o.road === p.road && o.roof && (k > 0 ? o.nb === p.na : o.na === p.nb)); if (!q) continue; const from = k > 0 ? p.yb : p.ya, m = [(q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2], h = y(...m, from), want = (q.ya + q.yb) / 2; n++; if (h > terrain.at(...m) - 2.5 && want < terrain.at(...m) - 3) bad.push(`${p.road.id} at ${m.map(Math.round)}: ${h.toFixed(1)} instead of ${want.toFixed(1)}`); } }
  assert.ok(n > 100); assert.deepEqual(bad, []);
});
test('a hole is cut out of a triangle exactly', () => {
  const area = (p) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a.x * b.z - b.x * a.z; }, 0)) / 2, tri = [{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 0, z: 10 }], mid = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k });
  for (const [q, left] of [[[[1, 1], [3, 1], [3, 3], [1, 3]], 46], [[[1, 3], [3, 3], [3, 1], [1, 1]], 46], [[[20, 20], [30, 20], [30, 30], [20, 30]], 50], [[[-5, -5], [50, -5], [50, 50], [-5, 50]], 0]]) { const out = []; minus(tri, q, out, mid); assert.ok(Math.abs(out.reduce((s, p) => s + area(p), 0) - left) < 1e-6); }
});
