// The city-wide files (roads, heights, sea, outlines of every building, bridges) in one small download: public/wide/city.pack, written by tools/city/pack.mjs.
// Everything is whole numbers, stored as the difference to what one would expect and then squeezed: a third of the download, and nothing for the main thread to parse as text.
/** Reads numbers one after another: small ones take one byte, the largest seven. */
export class Reader {
  constructor(bytes) { this.b = bytes; this.at = 0; }
  /** A whole number from 0 up. */
  n() { const b = this.b; let c = b[this.at++]; if (c < 128) return c; let v = c & 127, k = 128; do { c = b[this.at++]; v += (c & 127) * k; k *= 128; } while (c > 127); return v; }
  /** A whole number of either sign. */
  z() { const c = this.b[this.at]; if (c < 128) { this.at++; return c & 1 ? -(c + 1 >> 1) : c >> 1; } const v = this.n(); return v % 2 ? -(v + 1) / 2 : v / 2; }
  json() { const n = this.n(), t = new TextDecoder().decode(this.b.subarray(this.at, this.at + n)); this.at += n; return JSON.parse(t); }
  bytes() { const n = this.n(); this.at += n; return this.b.slice(this.at - n, this.at); }
}
export async function unzip(bytes) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); } // off the main thread

export const FORMAT = 1; // goes up whenever the order of things in the file changes
/** The same as loadCity() in data.js, and `decks`, a Reader standing at the packed bridges. `id` names the very file this version of the game belongs to: any other one is refused. */
export function readCity(bytes, want) {
  const r = new Reader(bytes), format = r.n(), own = r.json(); if (format !== FORMAT || own !== want) throw new Error(`made for another version of the game (${format} ${own})`); const city = r.json(), [kinds, surfaces, names, latins] = r.json();
  // Points of the road network: numbers in the order in which the roads first use them.
  const N = r.n(), id = new Float64Array(N), px = new Int32Array(N), pz = new Int32Array(N); for (let i = 0, a = 0; i < N; i++) id[i] = a += r.z(); for (let i = 0, a = 0; i < N; i++) px[i] = a += r.z(); for (let i = 0, a = 0; i < N; i++) pz[i] = a += r.z();
  const roads = new Array(r.n()); let fresh = 0, was = 0; for (let k = 0; k < roads.length; k++) {
    const own = was += r.z(), f = r.n(), n = r.n(), ids = new Array(n), pts = new Array(n); for (let i = 0; i < n; i++) { const d = r.n(), q = d ? fresh - d : fresh++; ids[i] = id[q]; pts[i] = [px[q] / 10, pz[q] / 10]; }
    roads[k] = { id: own, pts, ids, width: r.n() / 10, kind: kinds[r.n()], drivable: !(f & 1), oneway: !!(f & 2), lanes: r.n(), bridge: !!(f & 4), tunnel: !!(f & 8), layer: r.z(), surface: surfaces[r.n()], name: names[r.n()], latin: latins[r.n()], cut: f & 16 ? Array.from({ length: r.n() }, () => r.n()) : null };
  }
  const W = city.gw, H = new Int16Array(W * city.gd); for (let i = 0; i < H.length; i++) { const x = i % W; H[i] = r.z() + (i < W ? (x ? H[i - 1] : 0) : x ? H[i - 1] + H[i - W] - H[i - W - 1] : H[i - W]); }
  const seaBits = r.bytes(), F = new Int16Array(r.n()), n = F[0] = r.n(); let at = 1; for (let k = 0, i = 0, j = 0; k < n; k++) { F[at++] = i += r.z(); F[at++] = j += r.z(); F[at++] = r.n(); }
  for (let x = 0, z = 0; at < F.length;) { F[at++] = r.n(); F[at++] = r.n(); F[at++] = r.n(); const e = F[at++] = r.n(); for (let v = 0; v < e; v++) { F[at++] = x += r.z(); F[at++] = z += r.z(); } }
  const coast = city.coast.map((c) => { const out = []; for (let i = 0; i < c.length; i += 2) out.push([c[i] / 10, c[i + 1] / 10]); return out; });
  return { city: { ...city, roads, heights: H, seaBits, far: F, coast }, decks: r };
}
