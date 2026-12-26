import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { firstToWork, readCache, writeCache, villageFirst } from '../fetchkit.mjs';

const after = (ms, v, fail) => () => new Promise((ok, no) => setTimeout(() => (fail ? no(new Error(v)) : ok(v)), ms));

test('the next source starts as soon as one fails, not after the full gap', async () => {
  const t = Date.now();
  assert.equal(await firstToWork([after(5, 'a', true), after(5, 'b', true), after(5, 'c')], 2000), 'c');
  assert.ok(Date.now() - t < 1000);
});

test('a slow source is overtaken after the gap, and then told to stop', async () => {
  let stopped = false;
  const slow = (signal) => new Promise((ok, no) => signal.addEventListener('abort', () => { stopped = true; no(new Error('stopped')); }));
  assert.equal(await firstToWork([slow, after(5, 'fast')], 20), 'fast');
  assert.ok(stopped);
});

test('a working first source means the others are never asked', async () => {
  let asked = 0;
  assert.equal(await firstToWork([after(1, 'a'), async () => { asked++; }], 40), 'a');
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(asked, 0);
});

test('fails only when every source has failed', async () => {
  await assert.rejects(firstToWork([after(1, 'a', true), after(1, 'b', true)], 10), /b/);
});

test('a half-written cache file is thrown away and can be replaced', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'cache-')), f = path.join(dir, 'x.json');
  try {
    await writeFile(f, '{"elements":[1,2');
    assert.equal(await readCache(f), null);
    assert.deepEqual(await readdir(dir), []);
    await writeCache(f, '{"ok":1}');
    assert.equal(await readCache(f), '{"ok":1}');
    assert.deepEqual(await readdir(dir), ['x.json']);
  } finally { await rm(dir, { recursive: true }); }
});

test('a village comes before its own municipality, but nothing else changes order', () => {
  const town = { category: 'boundary', name: 'Dorf', lat: '47.53', lon: '13.62' }, village = { category: 'place', name: 'Dorf', lat: '47.56', lon: '13.65' };
  const far = { ...village, lat: '40' }, square = { category: 'highway', name: 'Dorf', lat: '47.5', lon: '13.6' };
  assert.deepEqual(villageFirst([town, square, village]), [village, town, square]);
  assert.deepEqual(villageFirst([town, far]), [town, far]);
  assert.deepEqual(villageFirst([square, village]), [square, village]);
  assert.deepEqual(villageFirst([]), []);
});
