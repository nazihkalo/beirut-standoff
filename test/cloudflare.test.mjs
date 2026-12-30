import test from 'node:test';
import assert from 'node:assert/strict';
import worker, * as entry from '../cloudflare/worker.mjs';
import { photoCellPath, completeMap } from '../sources.mjs';
import { findPhotos } from '../public/photos.js';

const inside = { 'Sec-Fetch-Site': 'same-origin' }, ctx = { waitUntil: (p) => p };
const call = (path, env = {}, headers = inside, method = 'GET') => worker.fetch(new Request('https://game.test' + path, { headers, method }), env, ctx);
/** Replaces fetch for one test. */
async function withFetch(fake, run) { const real = globalThis.fetch; globalThis.fetch = fake; try { return await run(); } finally { globalThis.fetch = real; } }

test('only the game itself may use the online server', async () => {
  for (const h of [{}, { 'Sec-Fetch-Site': 'cross-site' }, { 'Sec-Fetch-Site': 'same-site' }]) assert.equal((await call('/api/geocode?q=x', {}, h)).status, 403);
  assert.equal((await call('/api/world?lat=1&lon=1', { MAP_LIMIT: { limit: async () => ({ success: false }) } })).status, 429);
  assert.equal((await call('/api/world?lat=95&lon=1')).status, 400); assert.equal((await call('/api/nope')).status, 404);
});
test('Cloudflare refuses a main file that exports anything but its handler and its objects', () => assert.deepEqual(Object.keys(entry).sort(), ['Ads', 'Friends', 'Roam', 'Street', 'Wanted', 'default']));
test('online missions are the built-in ones', async () => assert.deepEqual(await (await call('/api/mission', {}, inside, 'POST')).json(), { off: true }));
test('cut-off maps are refused, good ones are kept for next time', async () => {
  const b = (s) => new TextEncoder().encode(s), good = '{"elements":[{"id":1}]}';
  assert.ok(completeMap(b(good))); assert.ok(!completeMap(b('{"elements":[],"remark":"runtime error: Query timed out"}'))); assert.ok(!completeMap(b('<html>busy</html>'))); assert.ok(!completeMap(b('{"elements":[')));
  const kept = new Map(), MAPS = { get: async (k) => (kept.has(k) ? new Response(kept.get(k)).body : null), put: async (k, v) => { kept.set(k, v); } }; let asked = 0;
  await withFetch(async () => { asked++; return new Response(good); }, async () => { for (let i = 0; i < 2; i++) assert.equal(await (await call('/api/world?lat=12.3456&lon=1', { MAPS })).text(), good); });
  assert.equal(asked, 1); assert.ok(![...kept.keys()].join().includes('12.3'), 'the store must not show where people looked');
});
test('business names are cut to the area around the player', async () => {
  const all = [{ name: 'near', lat: 33.895, lon: 35.506 }, { name: 'far', lat: 33.8999, lon: 35.5001 }], ASSETS = { fetch: async (u) => (u.endsWith('/shops/3389_3550.json') ? Response.json(all) : new Response('', { status: 404 })) };
  assert.deepEqual((await (await call('/api/shops?lat=33.8925&lon=35.506', { ASSETS })).json()).map((s) => s.name), ['near']); assert.deepEqual(await (await call('/api/shops?lat=48&lon=2', { ASSETS })).json(), []);
});
test('the photo key stays on the server and photos come from known hosts only', async () => {
  const env = { MAPILLARY_ACCESS_TOKEN: 'k-e-y' };
  await withFetch(async (u, o) => { assert.match(o.headers.Authorization, /k-e-y/); return Response.json({ thumb_2048_url: 'https://evil.test/a.jpg' }); }, async () => { const r = await call('/api/photo/12345', env); assert.equal(r.status, 502); assert.ok(!(await r.text()).includes('k-e-y')); });
  assert.match(await (await call('/api/photo/12345')).text(), /not set up/);
});
test('the 16 photo squares cover the whole area, and failed ones only leave gaps', async () => {
  const box = (i) => new URLSearchParams(photoCellPath(33.9, 35.5, i).split('?')[1]).get('bbox').split(',').map(Number), all = Array.from({ length: 16 }, (_, i) => box(i));
  const area = all.reduce((s, [a, b, c, d]) => s + (c - a) * (d - b), 0), w = Math.max(...all.map((b) => b[2])) - Math.min(...all.map((b) => b[0])), h = Math.max(...all.map((b) => b[3])) - Math.min(...all.map((b) => b[1]));
  assert.ok(Math.abs(area / (w * h) - 1) < 1e-3); assert.ok(Math.abs(h * 111320 - 1200) < 2); assert.throws(() => photoCellPath(1, 1, 16));
  const one = { data: [{ id: 7, computed_geometry: { coordinates: [35.5, 33.9] }, captured_at: 1.6e12 }] }, api = async (u) => { if (!u.endsWith('cell=3')) throw new Error('busy'); return one; };
  assert.equal((await findPhotos(api, { lat: 33.9, lon: 35.5 })).length, 1); await assert.rejects(findPhotos(async () => { throw new Error('busy'); }, { lat: 1, lon: 1 }), /busy/);
});
