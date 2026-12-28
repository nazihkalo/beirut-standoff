// Makes people-s.json and people-s.bin, the lighter bodies for phones, from people.json and people.bin. Run with `npm run small`.
// Phones draw everybody with the middle and far shapes; only the player's own character keeps the finest one.
import { readFile, writeFile } from 'node:fs/promises';
import { brotliCompressSync, constants } from 'node:zlib';
import { pack } from '../../public/pack.js';
const dir = new URL('../../public/assets/actors/', import.meta.url), J = JSON.parse(await readFile(new URL('people.json', dir), 'utf8')), file = await readFile(new URL('people.bin', dir)), B = file.buffer.slice(file.byteOffset, file.byteOffset + file.length);
const T = { f: Float32Array, b: Uint8Array, h: Uint16Array, s: Int8Array, w: Int16Array }, get = ([o, n, t]) => new T[t](B, o, n), out = []; let off = 0;
const add = (u) => { const o = off; out.push(u); off += u.length; return o; };
const FULL = new Set((process.env.FULL ?? 'hero').split(','));
for (const l of J.looks) {
  const A = Object.fromEntries(Object.entries(l.arr).map(([k, v]) => [k, get(v)])), lods = l.lods.map(get).slice(FULL.has(l.name) ? 0 : 1), map = new Map();
  for (const ix of [...lods].reverse()) for (const i of ix) if (!map.has(i)) map.set(i, map.size); // far shape first, so that neighbours in the list are neighbours on the body
  const keep = [...map.keys()], cut = (a, w, f = (v) => v) => keep.flatMap((i) => Array.from({ length: w }, (_, c) => f(a[i * w + c], c)));
  const lo = [0, 1, 2].map((c) => Math.min(...keep.map((i) => A.position[i * 3 + c]))), span = Math.max(...[0, 1, 2].map((c) => Math.max(...keep.map((i) => A.position[i * 3 + c])) - lo[c])) / 65535;
  const put = (a, wide, bytes, more) => [add(pack(a, wide, bytes)), a.length, 'p', wide, bytes, ...(more || [])];
  l.arr = { position: put(cut(A.position, 3, (v, c) => Math.round((v - lo[c]) / span)), 3, 2, [lo, span]), normal: put(cut(A.normal, 4, (v) => v & 255), 4, 1, ['s']), uv: put(cut(A.uv, 2, (v) => Math.round(v / 65535 * 4095)), 2, 2, ['uv']), ...Object.fromEntries(['slot', 'skinIndex', 'skinWeight'].map((k) => [k, put(cut(A[k], 4), 4, 1)])) };
  l.lods = lods.map((ix) => put(Array.from(ix, (i) => map.get(i)), 3, 2));
}
for (const c of Object.values(J.clips)) { off % 4 && add(new Uint8Array(4 - off % 4)); for (const k of ['q', 't']) { const a = get(c[k]); c[k] = [add(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)), a.length, c[k][2]]; off % 4 && add(new Uint8Array(4 - off % 4)); } }
const bin = Buffer.concat(out); await writeFile(new URL('people-s.json', dir), JSON.stringify(J)); await writeFile(new URL('people-s.bin', dir), bin);
console.log('phone people:', (bin.length / 1e6).toFixed(2), 'MB,', (brotliCompressSync(bin, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } }).length / 1e6).toFixed(2), 'MB on the wire');
