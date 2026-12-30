// Squeezes the city-wide files into one (`pack` in public/cities/index.js), which the game downloads instead of them. Run after every bake and after every change to the bridges (public/wide/decks*.js):
//   npm run pack                      Beirut
//   npm run pack -- --city dubai      another one, or --all
import { readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { FORMAT } from '../../public/wide/city-pack.js';
import { setFetcher } from '../../public/wide/net.js';
import { loadCity } from '../../public/wide/data.js';
import { Terrain } from '../../public/wide/terrain.js';
import { plan } from '../../public/wide/decks.js';
import { writeDecks } from '../../public/wide/decks-pack.js';
import { CITIES } from '../../public/cities/index.js';
const P = new URL('../../public/', import.meta.url), json = async (f, C) => JSON.parse(await readFile(new URL(f, C))), words = async (f, C) => { const b = await readFile(new URL(f, C)); return new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };

export class Writer {
  constructor() { this.b = []; }
  n(v) { if (!(v >= 0) || v % 1) throw new Error('not a whole number: ' + v); while (v > 127) { this.b.push(v % 128 + 128); v = Math.floor(v / 128); } this.b.push(v); }
  z(v) { this.n(v < 0 ? -v * 2 - 1 : v * 2); }
  bytes(a) { this.n(a.length); for (const v of a) this.b.push(v); }
  json(o) { this.bytes(new TextEncoder().encode(JSON.stringify(o))); }
}
export async function packCity(place = CITIES.beirut) {
  const C = new URL(place.data, P);
  const w = new Writer(), city = await json('city.json', C), roads = await json('roads.json', C), H = await words('heights.bin', C), sea = await readFile(new URL('sea.bin', C)), F = await words('far.bin', C);
  const list = (f) => { const l = [...new Set(roads.map(f))]; return [l, (v) => l.indexOf(v)]; }, [kinds, kind] = list((q) => q.k), [surfaces, surface] = list((q) => q.s || ''), [names, name] = list((q) => q.a || ''), [latins, latin] = list((q) => q.e || '');
  w.json(city); w.json([kinds, surfaces, names, latins]); const at = new Map(), id = [], X = [], Z = [];
  for (const q of roads) q.n.forEach((v, i) => { const x = q.p[i * 2], z = q.p[i * 2 + 1]; if (!at.has(v)) { at.set(v, id.length); id.push(v); X.push(x); Z.push(z); } else if (X[at.get(v)] !== x || Z[at.get(v)] !== z) throw new Error(`point ${v} lies in two places`); });
  w.n(id.length); for (const l of [id, X, Z]) l.forEach((v, i) => w.z(v - (i ? l[i - 1] : 0)));
  w.n(roads.length); let fresh = 0, was = 0; for (const q of roads) {
    w.z(q.i - was); was = q.i; w.n((q.f ? 1 : 0) + (q.o ? 2 : 0) + (q.b ? 4 : 0) + (q.t ? 8 : 0) + (q.x ? 16 : 0)); w.n(q.n.length); for (const v of q.n) { const k = at.get(v); if (k === fresh) { w.n(0); fresh++; } else w.n(fresh - k); }
    w.n(q.w); w.n(kind(q.k)); w.n(q.l || 0); w.z(q.y || 0); w.n(surface(q.s || '')); w.n(name(q.a || '')); w.n(latin(q.e || '')); if (q.x) { w.n(q.x.length); for (const v of q.x) w.n(v); }
  }
  const W = city.gw; for (let i = 0; i < H.length; i++) { const x = i % W; w.z(H[i] - (i < W ? (x ? H[i - 1] : 0) : x ? H[i - 1] + H[i - W] - H[i - W - 1] : H[i - W])); }
  w.bytes(sea); w.n(F.length); const n = F[0]; w.n(n); let o = 1, i = 0, j = 0; for (let k = 0; k < n; k++) { w.z(F[o] - i); w.z(F[o + 1] - j); i = F[o]; j = F[o + 1]; w.n(F[o + 2]); o += 3; }
  for (let x = 0, z = 0; o < F.length;) { const e = F[o + 3]; for (let k = 0; k < 4; k++) w.n(F[o++]); for (let v = 0; v < e; v++) { w.z(F[o] - x); w.z(F[o + 1] - z); x = F[o++]; z = F[o++]; } }
  return w;
}
/** All of it: { id, bytes, zipped }. The id is made from the contents, so it changes with any change to the map or the bridges. */
export async function pack(place = CITIES.beirut) {
  const body = await packCity(place), city = await loadCity(place.data); writeDecks(body, plan({ city, terrain: new Terrain(city) })); const id = createHash('sha256').update(Uint8Array.from(body.b)).digest('hex').slice(0, 16), w = new Writer(); w.n(FORMAT); w.json(id); const bytes = new Uint8Array(w.b.length + body.b.length); bytes.set(w.b); bytes.set(body.b, w.b.length); return { id, bytes };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  setFetcher(async (u) => { const b = await readFile(new URL(u, P)); return { json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; });
  const n = process.argv.indexOf('--city'), all = process.argv.includes('--all') ? Object.values(CITIES) : [CITIES[n < 0 ? 'beirut' : process.argv[n + 1]]]; if (!all[0]) throw new Error('no such city');
  const ID = new URL('wide/city-pack-id.js', P), old = await import(ID); let first = old.PACK; const others = { ...old.PACKS };
  for (const place of all) { const { id, bytes } = await pack(place), out = gzipSync(bytes, { level: 9 }); await writeFile(new URL(place.pack, P), out); if (place.id === 'beirut') first = id; else others[place.id] = id; console.log(`${place.pack} ${id}: ${bytes.length} bytes, ${out.length} squeezed`); }
  await writeFile(ID, `// Written by tools/city/pack.mjs: which city.pack this version of the game belongs to.\nexport const PACK = '${first}';\n/** The same for the other cities. */\nexport const PACKS = ${JSON.stringify(others)};\n`);
}
