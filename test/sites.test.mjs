import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SITES } from '../cloudflare/sites.mjs';
import { SITE } from '../public/site.js';
import { CITIES } from '../public/cities/index.js';
import worker from '../cloudflare/worker.mjs';

const settings = async (f) => JSON.parse((await readFile(new URL('../' + f, import.meta.url), 'utf8')).replace(/(^|\s)\/\/ .*$/gm, ''));
const FILES = { beirut: 'wrangler.jsonc', cities: 'wrangler.cities.jsonc' };

test('Beirut Standoff shows Beirut only, and the other site never shows it', () => {
  assert.deepEqual(SITES.beirut.cities, ['beirut']); assert.ok(!SITES.cities.cities.includes('beirut'));
  assert.deepEqual(SITE.cities, Object.keys(CITIES), 'on your own computer every city can be played'); for (const s of Object.values(SITES)) for (const c of s.cities) assert.ok(CITIES[c], c);
});
test('each site is published from its own folder, under its own name, and lets only its own cities meet', async () => {
  const all = await Promise.all(Object.entries(SITES).map(async ([id, s]) => [s, await settings(FILES[id])]));
  for (const [s, w] of all) { assert.equal(w.assets.directory, 'cloudflare/' + s.out); assert.equal(w.vars.CITIES, s.cities.join()); }
  assert.equal(new Set(all.map(([, w]) => w.name)).size, all.length); assert.equal(new Set(all.map(([s]) => s.out)).size, all.length);
});
test('a room for a city that the site does not have is refused', async () => {
  const env = (CITIES) => ({ CITIES, ROAM: { idFromName: (n) => n, get: () => ({ fetch: async () => new Response('', { status: 200 }) }) } });
  const go = async (cities, q) => (await worker.fetch(new Request('https://x.test/api/roam' + q, { headers: { Origin: 'https://x.test', Upgrade: 'websocket' } }), env(cities), {})).status;
  assert.equal(await go('beirut', ''), 200); assert.equal(await go('beirut', '?city=dubai'), 404); assert.equal(await go('dubai,manama', '?city=dubai'), 200); assert.equal(await go('dubai,manama', '?city=kuwait'), 404); assert.equal(await go('dubai,manama', ''), 404);
});
