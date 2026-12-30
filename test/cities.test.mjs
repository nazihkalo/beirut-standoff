import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { CITIES, cityId } from '../public/cities/index.js';
import { enter, here, onCity } from '../public/cities/here.js';
import { setFetcher } from '../public/wide/net.js';
import { loadCity } from '../public/wide/data.js';
import { Terrain } from '../public/wide/terrain.js';
import { growGraph } from '../public/wide/graph.js';
import { emptyWorld, settleIn } from '../public/wide/bare.js';
import { runs, starts, stops, sights, districts, offLimits } from '../public/wide/places.js';
import { link } from '../public/together-rules.js';
import worker from '../cloudflare/worker.mjs';

const file = (u) => readFile(new URL('../public/' + u, import.meta.url));
setFetcher(async (u) => { const b = await file(u); return { json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; });
const others = Object.values(CITIES).filter((c) => c.id !== 'beirut');

test('the address picks the city, and anything unknown is Beirut', () => {
  assert.equal(cityId('?city=dubai'), 'dubai'); for (const s of ['', '?city=', '?city=paris', '?city=__proto__', '?city=toString', '?side=drive']) assert.equal(cityId(s), 'beirut');
});
test('a city that leaves everything out still has words, tips, people and a place to begin', async () => {
  const seen = []; onCity((p) => seen.push(p.id)); for (const c of others) { const p = await enter(c.id); assert.equal(here.place, p); assert.equal(p.sides, false); assert.equal(p.core, 0); const m = p.map; assert.ok(m.starts.length && m.contacts.length && m.tips.length > 3 && m.words.hello.length && m.words.cab.length, c.id); assert.match(m.words.open, new RegExp(c.name)); }
  assert.deepEqual(seen, others.map((c) => c.id)); await enter(others.at(-1).id); assert.equal(seen.length, others.length, 'the same city again is no change');
});
test('no sides, no weapons and nothing from Beirut in the other cities', async () => {
  for (const c of others) { const { map } = await enter(c.id); assert.doesNotMatch(JSON.stringify(map), /Beirut|Raouche|(?<!Al )Hamra\b(?! Tower)|protest|police|patrol|tank|weapon|soldier|militia|faction|standoff/i, c.id); } // Al Hamra Tower stands in Kuwait; the Hamra of Beirut is meant
});
for (const c of others) test(`${c.name}: the streets are one net, and every start and errand lies on it`, async (t) => {
  if (!existsSync(new URL(`../public/${c.data}city.json`, import.meta.url))) return t.skip('not baked yet');
  const place = await enter(c.id), city = await loadCity(place.data), world = emptyWorld(place), terrain = new Terrain(city); assert.equal(city.core, 0); world.wide = { city, terrain, layers: [], closed: (x, z) => !terrain.inside(x, z, 40) || terrain.sea(x, z) };
  growGraph(world.graph, city.roads, new Set(), (x, z) => terrain.inside(x, z, 60), 0); settleIn(world); const g = world.graph, main = new Set(g.main); assert.ok(g.main.length > 200); assert.ok(main.has(world.spawn)); assert.ok(terrain.inside(g.nodes[world.spawn].x, g.nodes[world.spawn].z, 40));
  const list = starts(g); assert.ok(list.length); for (const s of list) { assert.ok(main.has(s.node), s.name); assert.ok(!terrain.sea(g.nodes[s.node].x, g.nodes[s.node].z), s.name); } for (const r of runs()) assert.ok(list.some((s) => s.town === r.to), r.id);
  assert.ok(districts(city)); for (const p of stops(world, sights(world))) assert.ok(!offLimits(p.type, p.name), p.name);
});
test('players of another city meet in a room of their own', async () => {
  const asked = [], env = { ROAM: { idFromName: (n) => n, get: (n) => ({ fetch: async (r) => { asked.push([n, new URL(r.url).search]); return new Response('', { status: 200 }); } }) } }, go = (q) => worker.fetch(new Request('https://game.test/api/roam' + q, { headers: { Upgrade: 'websocket', Origin: 'https://game.test' } }), env, {});
  for (const c of others) assert.equal((await go('?city=' + c.id)).status, 200, c.id); assert.equal((await go('')).status, 200); for (const q of ['?city=', '?city=paris', '?city=__proto__']) assert.equal((await go(q)).status, 404);
  assert.deepEqual(asked.map((q) => q[0]), [...others.map((c) => c.id + '-0'), 'room-0']);
});
test('the browser asks for the room of its city, and for Beirut as before', () => {
  const urls = []; globalThis.location = { protocol: 'https:', host: 'game.test' }; class Socket { constructor(u) { urls.push(u); } close() {} } const doc = { hidden: false, addEventListener() {}, removeEventListener() {} };
  for (const o of [{}, { city: 'dubai' }]) link(() => {}, () => ({}), { ...o, Socket, doc }).end(); delete globalThis.location; assert.deepEqual(urls, ['wss://game.test/api/roam', 'wss://game.test/api/roam?city=dubai']);
});
