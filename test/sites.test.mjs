import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SITES } from '../cloudflare/sites.mjs';
import { SITE } from '../public/site.js';
import { CITIES } from '../public/cities/index.js';
import { LATER } from '../public/region.js';
import { spotOf, layout } from '../public/start-region.js';
import worker from '../cloudflare/worker.mjs';

const settings = async (f) => JSON.parse((await readFile(new URL('../' + f, import.meta.url), 'utf8')).replace(/(^|\s)\/\/ .*$/gm, ''));
const FILES = { beirut: 'wrangler.jsonc', mishwar: 'wrangler.mishwar.jsonc' };

test('Beirut Standoff shows Beirut only, and Mishwar every city without the standoff', () => {
  assert.deepEqual(SITES.beirut.cities, ['beirut']); assert.ok(SITES.beirut.standoff); assert.deepEqual(SITES.mishwar.cities, Object.keys(CITIES)); assert.equal(SITES.mishwar.standoff, false);
  assert.deepEqual(SITE.cities, Object.keys(CITIES), 'on your own computer every city can be played'); for (const s of Object.values(SITES)) for (const c of s.cities) assert.ok(CITIES[c], c);
});
test('each site is published from its own folder, under its own name, and lets only its own cities meet', async () => {
  const all = await Promise.all(Object.entries(SITES).map(async ([id, s]) => [s, await settings(FILES[id])]));
  for (const [s, w] of all) { assert.equal(w.assets.directory, 'cloudflare/' + s.out); assert.equal(w.vars.CITIES, s.cities.join()); }
  assert.equal(new Set(all.map(([, w]) => w.name)).size, all.length); assert.equal(new Set(all.map(([s]) => s.out)).size, all.length);
});
test('each site counts its visits in a PostHog project of its own', () => {
  const keys = Object.values(SITES).map((s) => s.stats); for (const k of keys) assert.match(k, /^phc_\w{40,}$/); assert.equal(new Set(keys).size, keys.length);
});
test('a room for a city that the site does not have is refused', async () => {
  const env = (CITIES) => ({ CITIES, ROAM: { idFromName: (n) => n, get: () => ({ fetch: async () => new Response('', { status: 200 }) }) } });
  const go = async (cities, q) => (await worker.fetch(new Request('https://x.test/api/roam' + q, { headers: { Origin: 'https://x.test', Upgrade: 'websocket' } }), env(cities), {})).status;
  assert.equal(await go('beirut', ''), 200); assert.equal(await go('beirut', '?city=dubai'), 404); assert.equal(await go('dubai,manama', '?city=dubai'), 200); assert.equal(await go('dubai,manama', '?city=kuwait'), 404); assert.equal(await go('dubai,manama', ''), 404);
});
test('every city lies on the map of the region, on a computer and on a phone', () => {
  const on = (q) => q.every((v) => v > 0.02 && v < 0.98); for (const c of Object.values(CITIES)) assert.ok(on(spotOf(c.home.lat, c.home.lon)), c.id); for (const [name, , lat, lon] of LATER) assert.ok(on(spotOf(lat, lon)), name); assert.ok(LATER.length > 25); for (const name of ['Haifa', 'Tel Aviv', 'Jerusalem', 'Beersheba', 'Baghdad', 'Irbid']) assert.ok(!LATER.some((c) => c[0] === name), name);
  for (const [W, H, part, area, need] of [[1280, 800, [11.5, 25, 42.5, 63], [435, 16, 1254, 784], 800], [390, 844, [22, 31.5, 37, 59], [0, 50, 390, 405], 557]]) { const at = layout(W, H, part, area, need); assert.ok(at.x <= 0 && at.y <= 0 && at.x + at.w >= W - 0.01 && at.y + at.h >= need - 0.01, 'no edge shows'); for (const c of Object.values(CITIES)) { const [x, y] = spotOf(c.home.lat, c.home.lon), px = at.x + x * at.w, py = at.y + y * at.h; assert.ok(px > area[0] && px < area[2] && py > area[1] && py < area[3], `${c.id} at ${W}`); } }
});
test('a start page without the map of the region has no list of later cities to open', async () => {
  const { CityChoice } = await import('../public/start-city.js'); const page = Object.create(CityChoice.prototype); assert.doesNotThrow(() => page.open(false)); assert.doesNotThrow(() => page.open(true));
});
