import test from 'node:test';
import assert from 'node:assert/strict';
import { describe, exact, spotOf, stale } from '../public/fresh.js';
import { grab, missing, texture } from '../public/grab.js';

const withFetch = async (answers, run) => { const real = globalThis.fetch; let n = 0; globalThis.fetch = async () => { const a = answers[Math.min(n++, answers.length - 1)]; if (a instanceof Error) throw a; return a; }; try { return [await run().catch((e) => e), n]; } finally { globalThis.fetch = real; } }, W = [1, 1], good = { ok: true, json: async () => ({ a: 1 }) };
test('an old page is loaded again, once', () => { assert.ok(stale(undefined, 'b2', null)); assert.ok(stale('a1', 'b2', 'a1')); assert.ok(!stale('b2', 'b2', null)); assert.ok(!stale('a1', 'b2', 'b2'), 'never in circles'); assert.ok(!stale(undefined, 'dev', null), 'not on a local copy'); });
test('a lost download is tried again', async () => {
  assert.deepEqual(await withFetch([new TypeError('Load failed'), { ok: false, status: 503 }, good], () => grab('/x/a.json?1', 'json', W)), [{ a: 1 }, 3]);
  const half = { ok: true, json: async () => { throw new TypeError('network error'); } }; assert.deepEqual(await withFetch([half, good], () => grab('/a.json', 'json', W)), [{ a: 1 }, 2]);
  const [e, n] = await withFetch([new TypeError('Failed to fetch')], () => grab('/assets/people.bin?v=2', 'arrayBuffer', W)); assert.equal(n, 3); assert.match(e.message, /Check that you are online/); assert.deepEqual([e.file, e.why], ['people.bin', 'Failed to fetch']);
  const [m, k] = await withFetch([{ ok: false, status: 404 }], () => grab('/gone.json', 'json', W)); assert.equal(k, 1, 'a missing file stays missing'); assert.equal(m.why, 'status 404'); assert.deepEqual([...missing], ['gone.json'], 'main.js looks for a newer version, a lost connection is no reason to');
});
test('a picture that does not load gives a real message', async () => { let n = 0; const e = await texture({ loadAsync: async () => { n++; throw { type: 'error' }; } }, 'a/wall.webp', W).catch((e) => e); assert.equal(n, 3); assert.ok(e instanceof Error); assert.equal(e.file, 'wall.webp'); });
test('errors are reported with their place, noise is not', () => {
  const e = new TypeError('x is null'); e.stack = 'step@https://beirutstandoff.app/city.js:120:33\nloop@https://beirutstandoff.app/game.js:9:1'; assert.deepEqual(describe(e), { message: 'x is null', where: 'city.js:120' }); assert.equal(spotOf('at Game.step (https://a.b/wide/far.js:7:2)'), 'far.js:7');
  assert.deepEqual(describe('plain', 'https://a.b/hud.js', 4), { message: 'plain', where: 'hud.js:4' }); for (const n of ['', null, 'Script error.', Object.assign(new Error('a'), { stack: 'safari-extension://1/x.js:1:1' }), Object.assign(new Error('a'), { name: 'AbortError' })]) assert.equal(describe(n), null);
});
test('errors in the packed code of the online version are reported by the file we wrote', async () => {
  const f = 'k-ABCD2345.js', list = { ok: true, json: async () => ({ [f]: { files: ['city.js', 'cars.js'], lines: [[], [0, 0, 7, 40, 1, 12, 10, 0, 9]] } }) }, at = (where, answer = list) => withFetch([answer], () => exact({ message: 'x', where })).then(([d, n]) => [d.where, n]);
  assert.equal(spotOf(`at Object.step (https://a.b/v/${f}:2:41)`), f + ':2:41'); assert.equal(describe('plain', `https://a.b/v/${f}`, 2, 3).where, f + ':2:3');
  assert.deepEqual(await at(f + ':2:1'), ['city.js:7', 1]); assert.deepEqual(await at(f + ':2:41'), ['cars.js:12', 1]); assert.deepEqual(await at(f + ':2:9999'), ['city.js:9', 1]);
  assert.deepEqual(await at('city.js:120'), ['city.js:120', 0], 'nothing to look up'); for (const bad of [new TypeError('Failed to fetch'), { ok: true, json: async () => ({}) }]) assert.deepEqual(await at(f + ':2:41', bad), [f + ':2:41', 1]); assert.equal(await exact(null), null);
});
