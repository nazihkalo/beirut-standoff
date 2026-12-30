import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { setFetcher } from '../public/wide/net.js';
import { loadCity } from '../public/wide/data.js';
import { enter } from '../public/cities/here.js';
import { Terrain } from '../public/wide/terrain.js';
import { growGraph } from '../public/wide/graph.js';
import { parseWorld, onRoad, solemn, nodesNear } from '../public/world.js';
import { field, join } from '../public/play.js';
import { spread, JOBS, EVENTS, CityRun } from '../public/city-rules.js';
import { runs, starts, stops, sights, districts, districtAt, offLimits, around, lastSpot, stopAt } from '../public/wide/places.js';
import { View, tilesIn, levelFor, wayTo, search, streets, plain, rankOf, distance, LEVELS, PX } from '../public/wide/atlas.js';

const file = (u) => readFile(new URL('../public/' + u, import.meta.url));
setFetcher(async (u) => { const b = await file(u); return { json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; });
await enter('beirut'); const RUNS = runs(), map = JSON.parse(await file('places/map/world.json')), fresh = () => parseWorld(map, 33.8953, 35.506), alone = fresh(), world = fresh(), city = await loadCity(), terrain = new Terrain(city);
world.wide = { city, terrain, closed: (x, z) => !terrain.inside(x, z, 40) || terrain.sea(x, z) }; growGraph(world.graph, city.roads, new Set(world.roads.map((r) => r.id)));
const g = world.graph, main = new Set(g.main), seen = sights(world), all = stops(world, seen);

test('downtown keeps its road numbers and its corners when the city grows round it', () => {
  alone.graph.nodes.forEach((n, i) => { assert.equal(n.x, g.nodes[i].x); assert.equal(n.z, g.nodes[i].z); });
  const at = (w) => spread(w, onRoad(alone.roads), 8, 150).map((s) => s.node); assert.deepEqual(at(world), at(alone));
});
test('no errand leads to worship, graves, memorials, hospitals or schools', () => {
  assert.ok(all.length > 60); for (const p of all) assert.ok(!offLimits(p.type, p.name), p.name);
  const care = city.places.filter((p) => solemn(p.t, p.n) || /^(hospital|school|social_facility|military)$/.test(p.t)); assert.ok(care.length > 50); for (const p of care) { assert.ok(offLimits(p.t, p.n), p.n); assert.ok(!all.some((q) => q.name === p.n), p.n); }
  for (const [type, name] of [['museum', 'Masdjid Djamil'], ['building', 'Saint George Hospital'], ['x', 'مستشفى الروم'], ['monument', 'Mausoleum of Somebody']]) assert.ok(offLimits(type, name), name);
  for (const s of seen) assert.ok(!solemn(s.type, s.name) && !/hospital/i.test(s.name), s.name);
});
test('every stop and every start is a street a car can reach', () => {
  const list = starts(g); assert.ok(list.length >= 10); for (const id of ['raouche', 'hamra', 'sassine', 'corniche', 'airport']) assert.ok(list.some((s) => s.town === id), id);
  for (const p of [...all, ...list]) { assert.ok(main.has(p.node), p.name); const n = g.nodes[p.node]; for (const { e } of n.adj) assert.ok(!/motorway/.test(e.road.kind) && !e.road.bridge && !e.road.tunnel, p.name); assert.ok(!terrain.sea(n.x, n.z), p.name); }
  assert.equal(new Set([...world.places, ...all].map((p) => p.id)).size, world.places.length + all.length); assert.equal(stopAt(g, -9000, 0), -1);
});
test('long drives are well formed and lead to a known start', () => {
  const ids = new Set([...JOBS, ...EVENTS.map((e) => e.job)].map((j) => j.id)); for (const r of RUNS) { assert.ok(starts(g).some((s) => s.town === r.to), r.id); assert.ok(!ids.has(r.job.id), r.id); assert.ok(r.job.outro && r.text && r.yes); const run = new CityRun(r.job); while (run.step) { assert.ok(run.step.at === 'here' || run.step.at === 'town:' + r.to); assert.ok(run.step.objective); run.next(); } assert.equal(run.state, 'complete'); }
});
test('districts have two names, and a border does not flicker', () => {
  const D = districts(city); for (const [x, z, name] of [[0, 0, 'Downtown'], [-2200, 0, 'Hamra'], [-3150, 700, 'Raouche'], [1300, 900, 'Achrafieh'], [-1200, 7700, 'Beirut Airport']]) { const d = districtAt(D, x, z); assert.equal(d.name, name); assert.match(d.arabic, /[\u0600-\u06ff]/); }
  const two = [{ name: 'A', x: 0, z: 0 }, { name: 'B', x: 200, z: 0 }]; assert.equal(districtAt(two, 110, 0, two[0]).name, 'A'); assert.equal(districtAt(two, 110, 0, two[1]).name, 'B'); assert.equal(districtAt(two, 150, 0, two[0]).name, 'B'); assert.equal(districtAt(two, 9000, 0), null);
});
test('older jobs stay close by, and photo jobs stay downtown', () => {
  const list = [...world.places, ...all], hamra = { x: -2200, z: 0 }; assert.deepEqual(around(alone.places, hamra), alone.places);
  for (const me of [hamra, { x: -1200, z: 7700 }, { x: 0, z: 0 }]) assert.ok(around(list, me).filter((p) => p.mission).length >= 6); assert.ok(around(list, hamra).every((p) => Math.hypot(p.x - hamra.x, p.z) < 1100)); assert.ok(around(list, hamra, 'photo').every((p) => !p.wide));
});
test('the last spot is kept anywhere on land, and nowhere else', () => {
  assert.deepEqual(lastSpot({ at: [-2200, 0] }, world.wide), [-2200, 0]); for (const at of [[-3900, -1500], [99999, 0], ['a', 1], [NaN, 0], null, [1]]) assert.equal(lastSpot({ at }, world.wide), null); assert.equal(lastSpot(null, world.wide), null);
});
test('a route across town follows real streets from end to end', () => {
  const [a, b] = ['raouche', 'airport'].map((id) => starts(g).find((s) => s.town === id)), w = wayTo(g, a, b.node, true); assert.ok(w.metres > 7000 && w.metres < 14000, w.metres); assert.equal(w.path.at(-1), g.nodes[b.node]);
  for (let i = 2; i < w.path.length; i++) assert.ok(Math.hypot(w.path[i].x - w.path[i - 1].x, w.path[i].z - w.path[i - 1].z) < 26, 'no jumps'); assert.equal(distance(w.metres), (w.metres / 1000).toFixed(1) + ' km'); assert.equal(distance(243), '240 m');
});
test('a route worked out only as far as it is needed is the same route, from anywhere, and leaves the rest of the city alone', () => {
  const n = g.nodes, near = nodesNear(g, 0, 0, 900), at = (i) => near[(i * 7919) % near.length], count = (f) => f.dist.reduce((k, d) => k + (d < Infinity), 0), all = (n) => (n.x | 0) % 3 ? true : (n.z | 0) % 2 ? 70 : false;
  for (const [k, wrong] of [[1, 5], [2, 1], [3, 5]]) {
    const to = at(k), full = field(g, to, wrong), f = field(g, to, wrong, true), same = (x, z) => assert.deepEqual(join(g, f, x, z, 1, all), join(g, full, x, z, 1, all)); assert.equal(count(f), 1);
    const by = nodesNear(g, n[to].x, n[to].z, 300)[0]; same(n[by].x + 3, n[by].z); assert.ok(count(f) < g.main.length / 3, `${count(f)} nodes for a target round the corner`);
    for (let i = 0; i < 60; i++) { const q = n[i % 6 ? at(i * 31 + k) : g.main[(i * 9973) % g.main.length]]; same(q.x + (i % 5) * 9, q.z - 4); } // drives about, also far away
    f.reach([g.main.at(-1)]); assert.equal(f.dist[g.main.at(-1)], full.dist[g.main.at(-1)]); f.reach(); for (const part of ['dist', 'metres', 'next']) assert.deepEqual(f[part], full[part]);
  }
});
test('the map view zooms round the pointer and never leaves the city', () => {
  const v = new View(1400, [-4080, -1920, 4320, 10320]).go(0, 0, 1), p = v.toWorld(300, 900); v.zoom(2, 300, 900); const q = v.toWorld(300, 900); assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-6); assert.deepEqual(v.toScreen(...v.toWorld(12, 34)).map(Math.round), [12, 34]);
  v.go(-9e4, 9e4); const r = v.rect; assert.ok(r[0] >= -4080.01 && r[3] <= 10320.01); v.zoom(1e-6); assert.ok(v.rect[1] <= -1919.9 && v.rect[3] >= 10319.9); v.zoom(1e9); assert.equal(v.s, 4);
  v.fit([{ x: -3000, z: 600 }, { x: -1200, z: 7700 }]); for (const [x, z] of [[-3000, 600], [-1200, 7700]]) assert.ok(v.toScreen(x, z).every((n) => n > 0 && n < 1400));
});
test('tiles cover a view without gaps, at a level that is sharp enough', () => {
  for (const s of [0.12, 0.3, 0.7, 1.2, 2]) { const l = levelFor(s), S = PX / LEVELS[l], rect = [-500, 200, 900, 1600], t = new Set(tilesIn(l, ...rect).map(String)); assert.ok(LEVELS[l] >= s * 0.75); for (let x = rect[0]; x <= rect[2]; x += 100) for (let z = rect[1]; z <= rect[3]; z += 100) assert.ok(t.has(Math.floor(x / S) + ',' + Math.floor(z / S))); } assert.equal(levelFor(2, 3), 3);
});
test('streets are found by name, with or without accents', () => {
  const list = streets(city.roads).map((s) => ({ ...s, order: 2, key: plain(s.name) + ' ' + plain(s.arabic) })), first = (q) => search(list, q)[0]?.name; assert.equal(first('hamra st'), 'Hamra Street'); assert.match(first('charles helou'), /H[eé]lou/); assert.ok(search(list, 'شارع الحمر').length); assert.equal(search(list, 'h').length, 0); assert.equal(search(list, 'zzzz').length, 0);
  assert.equal(rankOf({ drivable: true, kind: 'motorway' }), 4); assert.equal(rankOf({ drivable: true, kind: 'service' }), 0); assert.equal(rankOf({ drivable: false, kind: 'footway' }), -1);
});
test('the rough picture of parks and water covers the whole city exactly', async () => {
  const code = (await file('wide/atlas.js')).toString(), s = /const GREEN = '([^']+)'/.exec(code)[1]; let n = 0; for (const [, , l] of s.matchAll(/([a-e])([0-9A-Z]*)/g)) n += l ? parseInt(l, 36) : 1; assert.equal(n, 210 * 306);
});
