import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pack, unpack } from '../public/pack.js';
import { once } from '../public/device.js';
import { buildingAt, inRing } from '../public/world.js';

test('packed numbers come back exactly', () => {
  const two = Uint16Array.from([0, 65535, 32768, 65535, 0, 32767, 1, 2, 3]), one = Uint8Array.from([0, 255, 128, 127, 255, 0, 129, 1]);
  assert.deepEqual(unpack(pack(two, 3, 2), 3, 2), two); assert.deepEqual(unpack(pack(one, 4, 1), 4, 1), one);
});

test('the phone bodies are whole and match the full ones', async () => {
  const at = (f) => new URL('../public/assets/actors/' + f, import.meta.url), J = JSON.parse(await readFile(at('people.json'))), S = JSON.parse(await readFile(at('people-s.json'))), bin = await readFile(at('people-s.bin')), code = await readFile(new URL('../public/people.js', import.meta.url), 'utf8');
  assert.ok(code.includes(`J_LAYERS = ${J.layers}, J_NLAYERS = ${J.nlayers}`), 'the picture counts in people.js must match the data'); assert.equal(S.looks.length, J.looks.length);
  const read = ([o, n, , wide, bytes]) => unpack(new Uint8Array(bin.buffer, bin.byteOffset + o, n * bytes), wide, bytes);
  S.looks.forEach((l, k) => {
    assert.equal(l.lods.length, l.name === 'hero' ? 3 : 2); const n = l.arr.position[1] / 3; for (const [name, w] of [['normal', 4], ['uv', 2], ['slot', 4], ['skinIndex', 4], ['skinWeight', 4]]) assert.equal(l.arr[name][1] / w, n, name);
    l.lods.forEach((ix, i) => { assert.equal(ix[1], J.looks[k].lods.at(i - l.lods.length)[1]); assert.ok(read(ix).every((v) => v < n)); });
  });
});

test('the statue keeps every point and triangle', async () => {
  const at = (f) => new URL('../public/assets/downtown/' + f, import.meta.url), size = async (f) => { const b = await readFile(at(f)); return [b.readUInt32LE(0), b.readUInt32LE(4)]; };
  assert.deepEqual(await size('statue-s.bin'), await size('statue.bin'));
});

test('a loader runs once, and again after a failure', async () => {
  let runs = 0; const f = once(async () => { if (++runs === 1) throw new Error('offline'); return runs; });
  await assert.rejects(f()); assert.deepEqual(await Promise.all([f(), f()]), [2, 2]); assert.equal(runs, 2);
});

test('looking up buildings by square gives the same answer as asking every building', () => {
  let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  const all = Array.from({ length: 80 }, (_, i) => { const x = r() * 600 - 300, z = r() * 600 - 300, w = 5 + r() * 90, d = 5 + r() * 90; return { minH: i % 9 ? 0 : 6, pts: [[x, z], [x + w, z + 4], [x + w * 0.6, z + d], [x - 3, z + d * 0.7]] }; }), at = buildingAt(all); let inside = 0;
  for (let i = 0; i < 4000; i++) { const x = r() * 800 - 400, z = r() * 800 - 400, want = all.some((b) => b.minH < 3 && inRing(x, z, b.pts)); assert.equal(at(x, z), want); inside += want; } assert.ok(inside > 100);
});
