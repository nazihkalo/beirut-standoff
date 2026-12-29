import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { setFetcher } from '../public/wide/net.js';
import { loadCity } from '../public/wide/data.js';
import { Terrain } from '../public/wide/terrain.js';
import { growGraph } from '../public/wide/graph.js';
import { parseWorld } from '../public/world.js';
import { SIGNS } from '../public/wide/shops-signs-data.js';
import { PLACES } from '../public/wide/shops-signs.js';
import { rows } from '../tools/city/roadsigns.mjs';

const file = (u) => readFile(new URL('../public/' + u, import.meta.url));
setFetcher(async (u) => { const b = await file(u); return { json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; });
test('the overhead signs on file are the ones the roads call for (else run: node tools/city/roadsigns.mjs)', async () => {
  const city = await loadCity(), world = parseWorld(JSON.parse(await file('places/map/world.json')), 33.8953, 35.506); growGraph(world.graph, city.roads, new Set(world.roads.map((r) => r.id)));
  assert.deepEqual(SIGNS, rows({ world, terrain: new Terrain(city) })); assert.ok(SIGNS.length > 30); for (const s of SIGNS) for (const [p] of s[6]) assert.ok(PLACES[p]);
});
