// city.pack is what the game downloads instead of the city-wide files. It has to say exactly the same.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import { setFetcher } from '../public/wide/net.js';
import { loadCity, loadPacked } from '../public/wide/data.js';
import { readCity } from '../public/wide/city-pack.js';
import { PACK } from '../public/wide/city-pack-id.js';
import { readDecks } from '../public/wide/decks-pack.js';
import { plan } from '../public/wide/decks.js';
import { Terrain } from '../public/wide/terrain.js';
import { pack } from '../tools/city/pack.mjs';

const file = (u) => readFile(new URL('../public/' + u.split('?')[0], import.meta.url)), reply = (b) => ({ json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) });
const from = (packed) => setFetcher(async (u) => reply(/city\.pack/.test(u) ? await packed() : await file(u))), good = () => file('wide/city.pack'); from(good);
const quiet = async (f) => { const w = console.warn, said = []; console.warn = (...a) => said.push(a.join(' ')); try { return [await f(), said]; } finally { console.warn = w; } };

test('the packed city is up to date (after a bake or a change to the bridges: npm run pack)', async () => {
  const now = await pack(), bytes = gunzipSync(await good()); assert.equal(PACK, now.id, 'public/wide/city.pack is out of date. Run: npm run pack'); assert.ok(Buffer.from(now.bytes).equals(bytes), 'city.pack differs from its sources. Run: npm run pack');
});
test('the packed city is exactly the city: every road, point number, height, shore and house', async () => {
  const [{ city }, said] = await quiet(loadPacked), plain = await loadCity(); assert.deepEqual(said, []); assert.deepStrictEqual(city, plain);
});
test('the packed bridges are the planned ones, to the millimetre', async () => {
  const { city, decks } = await loadPacked(), wide = { city, terrain: new Terrain(city) }, A = plan(wide), t = performance.now(), B = readDecks(decks, wide), ms = performance.now() - t; assert.ok(ms < 400, `${ms} ms`); assert.equal(decks.at, decks.b.length, 'something is left over in the file');
  const name = new Map(A.pieces.flatMap((p, i) => [[p.na, B.pieces[i].na], [p.nb, B.pieces[i].nb]])), same = (a, b, at) => {
    if (typeof a === 'number' && typeof b === 'number' && Number.isFinite(a)) { if (Math.abs(a - b) > 0.004) assert.fail(`${at}: ${a} became ${b}`); return; }
    if (a && typeof a === 'object' && !(a.ids && a.pts)) { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (k === 'na' || k === 'nb' || k === 'n') assert.equal(b[k], name.get(a[k]), at + k); else if (k !== 'seen' && !(k === 'keep')) same(a[k] || (a[k] === 0 ? 0 : undefined), b[k] || (b[k] === 0 ? 0 : undefined), at + '.' + k); return; } assert.equal(b, a, at);
  };
  assert.equal(B.pieces.length, A.pieces.length); A.pieces.forEach((p, i) => same(p, B.pieces[i], `piece ${i} of road ${p.road.id}`)); assert.deepEqual([...B.stubs], [...A.stubs]);
  const num = new Map([A, B].flatMap((S) => S.pieces.map((p, i) => [p, i]))); for (const k of ['cells', 'at', 'bySquare']) { const a = A[k].map || A[k], b = B[k].map || B[k]; let off = 0; for (const [key, l] of a) { const m = b.get(k === 'at' ? name.get(key) : key) || []; if (l.map((p) => num.get(p)).join() !== m.map((p) => num.get(p)).join()) off++; } assert.ok(off <= a.size / 500, `${k}: ${off} of ${a.size} lists differ`); } // a point right on the line between two squares may fall on either side
  let off = 0; for (const [k, l] of A.solids.map) { const m = B.solids.map.get(k) || []; if (l.length !== m.length) { off++; continue; } l.forEach((s, i) => same(s, m[i], 'wall in ' + k)); } assert.ok(off <= A.solids.map.size / 500, `${off} squares of walls differ`);
});
test('a missing, damaged or foreign pack is replaced by the plain files', async () => {
  const plain = await loadCity(), bytes = gunzipSync(await good()), cut = await good();
  for (const [name, bad] of [['missing', async () => { throw new Error('404'); }], ['cut short', async () => cut.subarray(0, 5e5)], ['a web page', async () => Buffer.from('<!doctype html>')], ['one byte wrong', async () => { const b = Buffer.from(cut); b[9e5] ^= 255; return b; }]]) {
    from(bad); const [{ city, decks }, said] = await quiet(loadPacked); assert.equal(said.length, 1, name); assert.equal(decks, null); assert.equal(city.roads.length, plain.roads.length, name);
  }
  from(async () => gzipSync(bytes)); const { city } = await loadPacked(); assert.equal(city.far.length, plain.far.length); assert.throws(() => readCity(bytes, 'another'), /another version/); from(good);
});
