// Makes statue-s.bin, the same statue in fewer bytes on the wire, from statue.bin (see statue.py). Run with `npm run small`.
import { readFile, writeFile } from 'node:fs/promises';
import { brotliCompressSync, constants } from 'node:zlib';
import { pack } from '../../public/pack.js';
const dir = new URL('../../public/assets/downtown/', import.meta.url), f = await readFile(new URL('statue.bin', dir)), b = f.buffer.slice(f.byteOffset, f.byteOffset + f.length), dv = new DataView(b), out = []; let o = 0;
while (o < b.byteLength) {
  const nv = dv.getUint32(o, true), nt = dv.getUint32(o + 4, true); o += 8; const P = new Uint16Array(b, o, nv * 3); o += nv * 6 + (nv * 6) % 4; const N = new Uint8Array(b, o, nv * 4); o += nv * 4; const I = new Uint16Array(b, o, nt * 3); o += nt * 6 + (nt * 6) % 4;
  // Points are put in the order the triangles use them, and each triangle starts at its lowest point, so that steps stay small.
  const map = new Map(); for (const i of I) if (!map.has(i)) map.set(i, map.size); for (let i = 0; i < nv; i++) if (!map.has(i)) map.set(i, map.size);
  const p2 = new Uint16Array(P.length), n2 = new Uint8Array(N.length); for (const [a, k] of map) { p2.set(P.subarray(a * 3, a * 3 + 3), k * 3); n2.set(N.subarray(a * 4, a * 4 + 4), k * 4); }
  const body = Buffer.concat([pack(p2, 3, 2), pack(n2, 4, 1), pack(Array.from(I, (i) => map.get(i)), 3, 2)]); out.push(Buffer.from(new Uint32Array([nv, nt]).buffer), body, Buffer.alloc(-body.length & 3));
}
const bin = Buffer.concat(out), wire = (x) => (brotliCompressSync(x, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } }).length / 1e6).toFixed(2); await writeFile(new URL('statue-s.bin', dir), bin);
console.log('statue:', wire(f), 'MB on the wire before,', wire(bin), 'after');
