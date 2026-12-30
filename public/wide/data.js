// Reads the baked city (tools/city/bake.mjs) back into the shapes the game uses: metres from downtown, +x east, +z south.
import { asJson, asBytes } from './net.js';
import { unzip, readCity } from './city-pack.js';
import * as ids from './city-pack-id.js';
import { CITIES } from '../cities/index.js';
const BASE = CITIES.beirut.data;
const pairs = (a, ox = 0, oz = 0) => { const out = []; for (let i = 0; i < a.length; i += 2) out.push([a[i] / 10 + ox, a[i + 1] / 10 + oz]); return out; };

/** `base` is the folder of the city, see cities/index.js. It stays on the city as `city.base`, so that its squares are found again. */
export async function loadCity(base = BASE) {
  const [city, roads, heights, sea, far] = await Promise.all([asJson(base + 'city.json'), asJson(base + 'roads.json'), asBytes(base + 'heights.bin'), asBytes(base + 'sea.bin'), asBytes(base + 'far.bin')]);
  return { ...city, base, roads: roads.map(road), heights: new Int16Array(heights), seaBits: new Uint8Array(sea), far: new Int16Array(far), coast: city.coast.map((c) => pairs(c)) };
}
/** The same from the one squeezed file, { city, decks }. An old browser that cannot open it gets the plain files. */
export async function loadPacked(place = CITIES.beirut) {
  const base = place.data, id = ids.PACKS?.[place.id] || (place.id === 'beirut' ? ids.PACK : null); if (!id || typeof DecompressionStream === 'undefined') return { city: await loadCity(base), decks: null }; // no id: this city has not been squeezed yet
  try { const r = readCity(await unzip(await asBytes(place.pack + '?v=' + id)), id); r.city.base = base; return r; } catch (e) { console.warn('city.pack:', e.message); return { city: await loadCity(base), decks: null }; }
}
export function road(q) { return { id: q.i, pts: pairs(q.p), ids: q.n, width: q.w / 10, kind: q.k, drivable: !q.f, oneway: !!q.o, lanes: q.l || 0, bridge: !!q.b, tunnel: !!q.t, layer: q.y || 0, surface: q.s || '', name: q.a || '', latin: q.e || '', cut: q.x || null }; }

/** One 240 m square, as { i, j, x, z, size, buildings, parts, roads, areas, trees, fronts, things }. */
export const loadTile = async (city, i, j) => tile(await asJson(`${city.base || BASE}tiles/${i}_${j}.json`), city);
export function tile(q, city) {
  const T = city.tile, x = q.i * T, z = q.j * T, buildings = [], parts = [], byId = new Map();
  for (const b of q.b) {
    const pts = pairs(b.p, x, z), g = b.g || 0, kind = b.H !== undefined || b.k === 'part' ? 'part' : b.k || 'yes', o = { id: b.i, pts, holes: (b.o || []).map((h) => pairs(h, x, z)), h: b.h / 10, minH: (b.m || 0) / 10, area: Math.abs(area(pts)), kind, name: b.n || '', colour: b.c || null, roofColour: b.rc || null, roof: b.r ? { shape: b.r[0], rise: b.r[1] / 10 } : { shape: 'flat', rise: 0 }, stone: !!(g & 1), landmark: !!(g & 2), solid: !!(g & 4), hidden: !!(g & 8), known: !!(g & 16), ruins: !!(g & 32), added: !!(g & 64) /* outline from satellite data, not on the map */, bare: b.e ? new Set(b.e) : undefined, parts: [], host: b.H };
    if (kind === 'part') parts.push(o); else { buildings.push(o); byId.set(o.id, o); }
  }
  for (const p of parts) { p.host = byId.get(p.host); p.host?.parts.push(p); }
  const fronts = (q.f || []).map((f) => ({ name: f.n, kind: f.k, type: f.t, x: f.x / 10 + x, z: f.z / 10 + z, at: { x: f.a[0] / 10 + x, z: f.a[1] / 10 + z, nx: f.a[2], nz: f.a[3], w: f.a[4] / 10, h: f.a[5] / 10, host: byId.get(f.b), street: 5, used: true } })).filter((f) => f.at.host);
  return { i: q.i, j: q.j, x, z, size: T, buildings, parts, roads: q.r.map((n) => city.roads[n]), areas: (q.a || []).map((a) => ({ kind: a.k, pts: pairs(a.p, x, z), holes: (a.o || []).map((h) => pairs(h, x, z)), name: a.n || '' })), trees: pairs(q.t || [], x, z), fronts, things: (q.s || []).map((s) => ({ kind: s.k, at: s.p && pairs(s.p, x, z)[0], line: s.l && pairs(s.l, x, z), ref: s.r || '', width: s.w || 0, h: s.h || 0 })) };
}
const area = (r) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return a / 2; };
