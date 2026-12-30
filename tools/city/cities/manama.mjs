// What is Manama's alone when its map is baked. The fields are explained at the top of ../bake.mjs.
// Manama's raw map needs work before it can be baked (houses on the carriageway, half of the souq missing, paths across open water), so there are two steps:
//   node tools/city/cities/manama.mjs --city manama <folder>          writes a corrected copy of .cache/manama to <folder>/.cache/manama. The download itself stays as it is. Needs the sea.bin of an earlier bake
//   (cd <folder> && node <repo>/tools/city/bake.mjs --city manama --out <repo>/public/places/manama)
// then decks-tight.mjs, pack.mjs and farland.mjs as usual. A plain bake.mjs --city manama works too, but gives the uncorrected map.
import { mkdir, readdir, readFile, copyFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { at, beaches, P } from '../patches.mjs';
import { byTown } from '../heights.mjs';
import { BOX, DATA, HOME, RAW } from '../area.mjs';
import { ROAD, WallGrid, carriageway, hash, inRing, ringArea } from '../../../public/world.js';

BOX.n = 26.2495; // the Four Seasons, United Tower and the north end of The Avenues stand just beyond the box of public/cities/index.js: two more rows of squares give them ground and sea. The download reaches that far, because it holds whole outlines

/** Heights in metres, or [from, to] for a piece that starts above the ground, by OpenStreetMap id (ways and relations): what the map leaves out or has wrong. Only put a number here that has a source or was counted on a photo. */
export const heights = {
  1469991383: 230, // Al Tijaria Tower or Symphony Tower: en.wikipedia.org/wiki/List_of_tallest_structures_in_Bahrain (the map: 215)
  1486033839: 150, // Era View Tower: the same list (the map: 120)
  483710424: 98, // Trust Insurance: the same list
  1360205831: 100.9, // National Bank of Bahrain: the same list
  1487119612: 49, // The Regency: 12 floors counted on photos (the map: 65)
  484131166: 28, // Unitag House: the map gives 8 floors and 40 m, too high for them; 8 floors of 3.5 m
  1361759357: 8.6, // Bait Khalaf: an old house of two floors (the map: 18.6)
  // The Bahrain World Trade Center is right: its outline is the 10 m podium, the two towers are mapped pieces of 10 to 240 m.
};

// Usual number of floors by part of town: [name, x, z, from, to, share of towers, tower from, tower to]. A building without a mapped height takes the values of the nearest centre.
// These are the character of a district, not measurements. Mappers here give nearly every tower its height, so what is left without one is mostly low: podiums, wings and old blocks between the towers.
const TOWN = [
  ['Souq', 26.2325, 50.5760, 2, 5, 0, 0, 0], ['Naim', 26.2280, 50.5680, 2, 3, 0, 0, 0], ['Qudaibiya', 26.2260, 50.5900, 3, 5, 0.02, 8, 10], ['Hoora', 26.2320, 50.5880, 4, 7, 0.08, 10, 15], ['Ras Rumman', 26.2375, 50.5835, 2, 4, 0.03, 8, 12], ['Diplomatic Area', 26.2400, 50.5870, 5, 10, 0.08, 14, 22],
  ['Financial Harbour', 26.2390, 50.5730, 1, 2, 0, 0, 0], ['Bahrain Bay', 26.2450, 50.5800, 1, 2, 0, 0, 0], ['Seafront', 26.2355, 50.5930, 5, 11, 0.15, 13, 20], ['Exhibition Avenue', 26.2310, 50.5945, 4, 9, 0.08, 12, 17], ['Salmaniya', 26.2190, 50.5720, 2, 4, 0, 0, 0], ['Adhari', 26.2150, 50.5830, 2, 3, 0, 0, 0], ['Qafool', 26.2235, 50.5690, 2, 4, 0, 0, 0], ['Juffair', 26.2170, 50.6000, 5, 11, 0.12, 13, 20],
].map(([name, lat, lon, ...floors]) => [name, ...at(lat, lon), ...floors]);
const usual = byTown(TOWN, { house: [2, 3], storey: 3.4, light: /^(tent|houseboat|service|transformer_tower|toilets|container|static_caravan|fuel|shelter)$/ });
/** Outlines from the satellite are small pieces of rows: they get the floors of a whole house, not those of a shed. */
/** Schools here have two or three floors, small rooms on their grounds one: street photos in Hoora, Naim and Gudaibiya. */
const classes = (area, id) => 1 + 3.5 * (area < 110 ? 1 : 2 + (hash(id % 1e6) < 0.55));
export const guess = (tags, area, id, c) => tags.building === 'school' ? classes(area, id) : usual(tags, tags.added ? Math.max(area, 170) : area, id, c);

/** The old quarters stand wall to wall, but map and satellite know only half of the houses there. [lat, lon, metres round it, 0..1 how full]: rows of plain narrow houses along the streets where the ground is still empty.
 *  Their outlines are made up, their height follows TOWN. */
const INFILL = [[26.2322, 50.5762, 340, 0.94], [26.2312, 50.5735, 270, 0.9], [26.2280, 50.5685, 300, 0.8], [26.2255, 50.5740, 280, 0.72], [26.2262, 50.5895, 300, 0.78], [26.2375, 50.5832, 130, 0.72], [26.2325, 50.5885, 260, 0.72], [26.2305, 50.5915, 230, 0.7], [26.2295, 50.5958, 230, 0.68]].map(([la, lo, r, q]) => [...at(la, lo), r, q]);
/** Ground of the hand-made places in public/cities/manama/landmarks-a.js, metres from home: nothing is put there. The two shop streets are outlines, so that houses can stand against their backs; the other places keep the radius of their site. */
const KEEP = [[[-28, 47], [43.5, 11], [106, 116], [27.5, 158.5]], [[143.5, 188.2], [189.3, 178], [192, 188.6], [173.5, 204.5], [175, 214.3], [134.4, 223.6], [131.5, 213.4], [144, 198]]];
/** Three round squares and yards without a site of their own. */
const YARDS = [[4, -2, 40], [-13, -32, 20], [64, -83, 16]];

/** Areas the map has wrong count as nothing, buildings that are not there are left out: ids with a reason each. */
export const skip = new Set([]), drop = new Set([
  9326283, // the whole Gulf, which would be listed as one of the sights
  9000639779076973, 9000378564547915, 9000792933519471, 9000257274978930, 9000399831781461, 9000448618977690, 9000675744496060, 9001077631946581, 9000627583419857, // outlines from the satellite inside the hand-made souq and gold street
  9000529008633046, 9000774466398610, 9000543069448200, 9000997154911633, // four boxes on the lawn between museum and theatre: from the satellite, seen on no photo
]);

// The old town lies on a rise of a few metres, everything towards the sea is made land. The measurement is older than some of that and gives it 0.
export const ground = { reach: 360, share: 0.2, top: 5, low: 2.2 }, steepest = 0.05;
/** Lagoons and basins the coastline leaves out. The two ponds lie in a park. */
export const water = { min: 3500, ponds: new Set([22131853, 22131854]) };
/** A bridge whose ends lie low sinks into the sea on its way across, because its deck follows the bottom. So the bottom gets a row of humps under it, like piers: [way, metres above the sea]. Nobody sees them, the land ends at the coast. */
const humps = (list, every = 30) => ({ last(H, { line, G, x0, z0, GW, GD }) { for (const [id, top] of list) { const l = line(id); let rest = every / 2; for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; rest < L; rest += every) { const i0 = Math.floor((a[0] + (b[0] - a[0]) * rest / L - x0) / G), j0 = Math.floor((a[1] + (b[1] - a[1]) * rest / L - z0) / G); for (const [i, j] of [[i0, j0], [i0 + 1, j0], [i0, j0 + 1], [i0 + 1, j0 + 1]]) if (i >= 0 && j >= 0 && i < GW && j < GD) H[j * GW + i] = Math.max(H[j * GW + i], top); } rest -= L; } } } });
export const patches = [beaches(), humps([[477951312, 1], [477951315, 1], [1191713290, 1.4], [941421189, 1.4]])]; // later ones win. level(id, 'way' or 'relation', metres) evens out a square or a quay

// ---------- the corrected copy of the raw map ----------
const back = ([x, z]) => { const [ex, ez] = P({ lat: HOME.lat + 1, lon: HOME.lon + 1 }); return { lat: HOME.lat + z / ez, lon: HOME.lon + x / ex }; }, middle = (r) => r.reduce((a, p) => [a[0] + p[0] / r.length, a[1] + p[1] / r.length], [0, 0]), size = (r) => Math.abs(ringArea(r));
const tidy = (r) => { const o = []; for (const p of r) if (!o.length || Math.hypot(p[0] - o.at(-1)[0], p[1] - o.at(-1)[1]) > 0.05) o.push(p); while (o.length > 1 && Math.hypot(o[0][0] - o.at(-1)[0], o[0][1] - o.at(-1)[1]) < 0.05) o.pop(); return o; };
const gap = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t); };
/** An outline as points at most `step` metres apart. */
const dots = (r, step = 3) => r.flatMap((a, i) => { const b = r[(i + 1) % r.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); return Array.from({ length: n }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); });
/** The part of an outline that lies more than w metres to one side (e: 1 or -1) of the line a b. */
const beyond = (r, a, b, w, e) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * e, nz = (b[0] - a[0]) / l * e, d = (p) => (p[0] - a[0]) * nx + (p[1] - a[1]) * nz - w, o = []; r.forEach((p, i) => { const q = r[(i + 1) % r.length], u = d(p), v = d(q); if (u >= 0) o.push(p); if ((u >= 0) !== (v >= 0)) o.push([p[0] + (q[0] - p[0]) * u / (u - v), p[1] + (q[1] - p[1]) * u / (u - v)]); }); return tidy(o); };
/** Things by place. */
class Near { constructor(s = 50) { this.s = s; this.m = new Map(); } put(r, v, pad = 0) { const xs = r.map((p) => p[0]), zs = r.map((p) => p[1]), s = this.s; for (let i = Math.floor((Math.min(...xs) - pad) / s); i <= Math.floor((Math.max(...xs) + pad) / s); i++) for (let j = Math.floor((Math.min(...zs) - pad) / s); j <= Math.floor((Math.max(...zs) + pad) / s); j++) { const k = i + '_' + j; if (!this.m.has(k)) this.m.set(k, []); this.m.get(k).push(v); } } at(r) { const s = this.s, o = new Set(), xs = r.map((p) => p[0]), zs = r.map((p) => p[1]); for (let i = Math.floor(Math.min(...xs) / s); i <= Math.floor(Math.max(...xs) / s); i++) for (let j = Math.floor(Math.min(...zs) / s); j <= Math.floor(Math.max(...zs) / s); j++) for (const v of this.m.get(i + '_' + j) || []) o.add(v); return o; } }

async function prepare(folder) {
  const raw = JSON.parse(await readFile(path.join(RAW, 'osm.json'))), say = (...a) => console.log(...a), yes = (v) => v && v !== 'no', line = (e) => e.geometry.filter(Boolean).map(P); let E = raw.elements.filter((e) => !drop.has(e.id)), next = 8e9;
  const { sites } = await import('../../../public/cities/manama/landmarks.js'), hand = new Set(sites.flatMap((s) => s.replaces || [])), circles = [...sites.filter((s) => !/souq|gold/.test(s.id) && s.r < 80).map((s) => [...at(...s.at), s.r + 2]), ...YARDS], kept = (r) => { const d = dots(r); return circles.some(([x, z, R]) => d.some((p) => Math.hypot(p[0] - x, p[1] - z) < R)) || KEEP.some((k) => d.some((p) => inRing(...p, k)) || k.some((p) => inRing(...p, r))); };
  const city = JSON.parse(await readFile(path.join(DATA, 'city.json'))), sea = await readFile(path.join(DATA, 'sea.bin')), wet = (x, z) => { const i = Math.floor((x - city.x0) / city.sea), j = Math.floor((z - city.z0) / city.sea); if (i < 0 || j < 0 || i >= city.sw || j >= city.sd) return false; const k = j * city.sw + i; return !!(sea[k >> 3] >> (k & 7) & 1); };

  // Mosques and churches built by hand: with a roof on record the bake does not invent a dome and a tower for them, whose numbers would change with every bake.
  for (const e of E) if (hand.has(e.id) && /^(mosque|church|cathedral|chapel)$/.test(e.tags?.building)) e.tags['roof:shape'] ||= 'flat';

  // Schools: their houses are often mapped without saying so and would get shops, and only two of them have their wall on the map.
  const schools = E.filter((e) => e.type === 'way' && e.tags.amenity === 'school' && !e.tags.building).map((e) => ({ e, r: tidy(line(e)) })); let n = 0;
  for (const e of E) if (e.type === 'way' && e.tags.building === 'yes' && !e.tags.shop) { const c = middle(line(e)); if (schools.some((s) => inRing(...c, s.r))) { e.tags.building = 'school'; n++; } } const lessons = (c) => schools.some((s) => inRing(...c, s.r)); for (const { e } of schools) if (!e.tags.barrier) E.push({ type: 'way', id: next++, nodes: e.nodes, geometry: e.geometry, tags: { barrier: 'wall' } }); say('houses on school grounds', n);

  // The lanes of the souq are laid with grey blocks (photos of 2019 to 2022); the map says so for three of them and nothing about the others.
  for (const e of E) if (e.type === 'way' && /^(residential|unclassified|service|living_street|pedestrian)$/.test(e.tags.highway) && !e.tags.surface && e.geometry?.some((g) => { if (!g) return false; const [x, z] = P(g); return Math.hypot(x - 40, z - 160) < 215; })) e.tags.surface = 'paving_stones';

  // Streets, and how wide the bake will make the small ones: as in bake.mjs, from the room between the houses.
  const houses = E.filter((e) => e.type === 'way' && yes(e.tags.building) && !hand.has(e.id) && e.geometry.length > 3 && !(e.tags.layer < 0) && e.tags.location !== 'underground').map((e) => ({ e, r: tidy(line(e)), low: !(parseFloat(e.tags.min_height) > 3 || e.tags['building:min_level'] > 0 || e.tags.layer > 0 || yes(e.tags.bridge) || /^(roof|carport)$/.test(e.tags.building)) })).filter((h) => h.r.length > 2), fixed = E.filter((e) => e.type === 'relation' && yes(e.tags.building)).flatMap((e) => e.members.filter((m) => (m.role || 'outer') === 'outer' && m.geometry?.length > 3).map((m) => tidy(line(m)))).concat(E.filter((e) => e.type === 'way' && (hand.has(e.id) || (yes(e.tags['building:part']) && !e.tags.building)) && e.geometry.length > 3).map((e) => tidy(line(e))));
  const roads = E.filter((e) => e.type === 'way' && ROAD[e.tags.highway] && e.tags.area !== 'yes' && e.geometry.length > 1).map((e) => { const t = e.tags, [w0, d] = ROAD[t.highway], oneway = t.oneway === 'yes' || t.oneway === '1' || t.junction === 'roundabout'; return { e, id: e.id, pts: line(e), kind: t.highway, width: carriageway(t.highway, w0, parseInt(t.lanes) || 0, oneway), oneway, drive: !!d && t.access !== 'no', air: yes(t.bridge) || yes(t.tunnel) }; });
  const walls = new WallGrid(); for (const h of houses) if (h.low) walls.addRing(h.r, 5, h); for (const r of fixed) walls.addRing(r, 5, r);
  for (const r of roads) { r.full = r.width; if (!r.drive || r.air || parseFloat(r.e.tags.width) || !/^(residential|unclassified|living_street|service|tertiary)$/.test(r.kind)) continue; const room = [], far = r.width / 2 + 1.2; for (let i = 1; i < r.pts.length; i++) { const [a, b] = [r.pts[i - 1], r.pts[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L; for (let k = 1; k < L; k += 3) { const x = a[0] + dx * k, z = a[1] + dz * k; room.push(Math.min(walls.cast(x, z, x - dz * far, z + dx * far), walls.cast(x, z, x + dz * far, z - dx * far)) * far); } } if (room.length) { room.sort((p, q) => p - q); r.width = Math.min(r.width, Math.max(3, 2 * (room[Math.floor(room.length * 0.3)] - 0.5))); } }
  const lanes = new Near(); for (const r of roads) if (!r.air) for (let i = 1; i < r.pts.length; i++) if (Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]) > 0.3) lanes.put([r.pts[i - 1], r.pts[i]], [r.pts[i - 1], r.pts[i], r], 9);

  // A house that stands on the carriageway loses the strip in front of the kerb, a third of its ground if that is enough.
  let cut = 0, stuck = 0; for (const h of houses) { if (!h.low) continue; const was = size(h.r), c = middle(h.r); let r = h.r, bad = false;
    for (const [a, b, q] of lanes.at(r)) { if (!q.drive) continue; const w = q.width / 2 + (/^(motorway|trunk|primary|secondary)/.test(q.kind) ? 1.3 : 0.6), l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (p) => ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l; if (!dots(r, 1.5).some((p) => u(p) > 0 && u(p) < l && gap(p, a, b) < w - 0.05)) continue; const e = (c[0] - a[0]) * -(b[1] - a[1]) + (c[1] - a[1]) * (b[0] - a[0]) > 0 ? 1 : -1; let done = false; for (const [v, keep] of [[w, 0.62], [w - 0.7, 0.62], [w - 0.7, 0.3]]) { const o = beyond(r, a, b, v, e); if (o.length > 2 && size(o) > was * keep) { r = o; done = true; break; } } if (!done) bad = true; }
    if (bad) stuck++; if (r !== h.r) { cut++; h.r = r; const g = r.map(back); h.e.geometry = [...g, g[0]]; } }
  say('houses trimmed to the kerb', cut, 'too deep in the street', stuck);

  // Outlines from the satellite: a machine takes a whole block for one house. Cut it along every street that crosses it and keep the pieces.
  const list = JSON.parse(await readFile(path.join(RAW, 'buildings.json'))), had = new WallGrid(), near = new Near(), put = (r) => { had.addRing(r, 3, r); near.put(r, r); }, out = []; for (const h of houses) put(h.r); for (const r of fixed) put(r);
  const free = (r) => (q) => (!q.drive ? 1.75 : Math.max(2.45, q.width / 2 + 0.75)) - 0.01 * r, blocked = (ring, k = 0) => { const d = dots(ring), w = free(k); return [...lanes.at(ring)].find(([a, b, q]) => d.some((p) => gap(p, a, b) < w(q)) || inRing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ring) || inRing(...a, ring)); };
  const taken = (ring) => { const c = middle(ring), s = ring.map((p) => [p[0] + (c[0] - p[0]) * 0.05, p[1] + (c[1] - p[1]) * 0.05]); return s.some((p, i) => had.cast(...p, ...s[(i + 1) % s.length]) < 1) || [...near.at(ring)].some((h) => inRing(...c, h) || s.some((p) => inRing(...p, h)) || inRing(...middle(h), ring)); };
  const nameless = (q) => 9e15 + parseInt(q.id.replace(/-/g, '').slice(0, 10), 16) % 7e12; let pieces = 0; for (const q of list) { if (drop.has(nameless(q))) continue; const rings = typeof q.shape[0][0][0] === 'number' ? q.shape : q.shape[0], ring = tidy(rings[0].map(([lon, lat]) => P({ lon, lat }))); if (ring.length < 3 || size(ring) < 25 || hand.has(nameless(q)) || !blocked(ring, 10)) { out.push(q); if (ring.length > 2 && !taken(ring)) put(ring); continue; }
    const bits = [ring], done = []; for (let g = 0; g < 60 && bits.length; g++) { const bit = bits.pop(), hit = blocked(bit, 1); if (!hit) { done.push(bit); continue; } for (const e of [1, -1]) { const o = beyond(bit, hit[0], hit[1], free(0)(hit[2]), e); if (o.length > 2 && size(o) > 30) bits.push(o); } }
    done.forEach((d, i) => { if (taken(d) || kept(d)) return; put(d); pieces++; out.push({ ...q, height: null, floors: null, id: (parseInt(q.id.replace(/-/g, '').slice(0, 10), 16) + 977 * (i + 1)).toString(16).padStart(10, '0'), shape: [[...d, d[0]].map(back).map((p) => [p.lon, p.lat])] }); }); }

  // Rows of plain houses in the old quarters, along every street and path, wherever the ground is still empty.
  const marked = new Near(); for (const e of E) { const t = e.tags; if (e.type === 'way' && e.geometry.length > 3 && !t.building && !t.highway && (/^(parking|school|place_of_worship|grave_yard|fuel|marketplace|hospital|police)$/.test(t.amenity) || t.leisure || t.natural === 'water' || t.place === 'square' || /^(cemetery|grass|recreation_ground)$/.test(t.landuse))) { const r = tidy(line(e)); if (r.length > 2 && size(r) < 3e5) marked.put(r, r); } }
  let rows = 0; const sorted = roads.filter((r) => !r.air && r.full < 14 && !/motorway|trunk|_link/.test(r.kind)).sort((a, b) => b.drive - a.drive || b.width - a.width); for (const r of sorted) for (let i = 1; i < r.pts.length; i++) { const [a, b] = [r.pts[i - 1], r.pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 7) continue; const t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], o = free(0)(r) + 0.03;
    for (const e of [1, -1]) for (let s = 0.4, k = 0; s < l - 5; k++) { const v = hash(r.id % 1e6 + i * 31 + k * 7 + e), len = Math.min(8 + v * 7, l - s - 0.4), c = [a[0] + t[0] * (s + len / 2), a[1] + t[1] * (s + len / 2)], q = INFILL.find(([x, z, R]) => Math.hypot(x - c[0], z - c[1]) < R); if (!q || c[1] < -50 - 0.67 * c[0] /* Government Avenue and what lies north of it is no old quarter */ || hash(r.id % 1e6 + i * 17 + k * 3 + e) > q[3]) { s += len; continue; }
      const at0 = (u, d) => [a[0] + t[0] * u - t[1] * e * d, a[1] + t[1] * u + t[0] * e * d]; let ok = null; for (const [W, D] of [[len, 10 + hash(r.id % 1e6 + k * 13 + i) * 5], [len, 8], [len, 5.8], [Math.min(len, 6), 5.8]]) { const ring = [at0(s, o), at0(s + W, o), at0(s + W, o + D), at0(s, o + D)]; if (blocked(ring, 1) || taken(ring) || kept(ring) || dots(ring).some((p) => wet(...p)) || [...marked.at(ring)].some((m) => ring.some((p) => inRing(...p, m)))) continue; ok = [ring, W]; break; }
      if (!ok) { s += 2.5; continue; } s += ok[1] + 0.02; const [ring] = ok, id = (0x7000000000 + rows * 104729).toString(16).padStart(10, '0'); put(ring); rows++; out.push({ id, height: null, floors: null, kind: null, name: null, source: 'made up', shape: [[...ring, ring[0]].map(back).map((p) => [p.lon, p.lat])] }); } }
  // What the satellite saw on school grounds are class rooms, not blocks of flats with shops.
  let rooms = 0; for (let i = out.length; i--;) { const q = out[i], rings = typeof q.shape[0][0][0] === 'number' ? q.shape : q.shape[0], ring = tidy(rings[0].map(([lon, lat]) => P({ lon, lat }))); if (q.source === 'made up' || ring.length < 3 || size(ring) < 25 || !lessons(middle(ring))) continue; out.splice(i, 1); const g = ring.map(back), was = nameless(q); rooms++; E.push({ type: 'way', id: was, nodes: [...ring.map((_, k) => k + 1), 1], geometry: [...g, g[0]], tags: { building: 'school' } }); } say('class rooms from the satellite', rooms);
  say('pieces of cut outlines', pieces, 'plain houses in the old quarters', rows);

  // Footpaths: people follow them, so a stretch through a house or over open water has to go. Real bridges for cars are not touched.
  let gone = 0; const solid = new Near(); for (const h of houses) if (h.low) solid.put(h.r, h.r); for (const r of fixed) solid.put(r, r); const add = []; for (const r of roads) { if (r.drive) continue; const e = r.e, ok = r.pts.map((b, i) => { if (!i) return false; const a = r.pts[i - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.ceil(l / 2)); let sunk = 0, inside = 0; for (let k = 0; k <= m; k++) { const p = [a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m]; if (wet(...p)) sunk++; if (!r.air) for (const h of solid.at([p])) if (inRing(...p, h)) { inside++; break; } } return !(sunk * l / m > 3 || inside * l / m > 1.5); }); if (ok.every((v, i) => !i || v) || e.geometry.some((g) => !g)) continue; gone++; const runs = []; let run = null; for (let i = 1; i < r.pts.length; i++) if (ok[i]) (run ||= (runs.push([i - 1]), runs.at(-1))).push(i); else run = null; const g = e.geometry, ids = e.nodes; if (!runs.length) { e.tags = {}; continue; } runs.forEach((l, k) => { const q = { geometry: l.map((i) => g[i]), nodes: l.map((i) => ids[i]) }; if (k) add.push({ ...e, id: next++, tags: { ...e.tags }, ...q }); else Object.assign(e, q); }); }
  E = [...E.filter((e) => Object.keys(e.tags).length), ...add]; say('footpaths shortened', gone);

  // White fences on the strip between the two halves of an avenue, inside town.
  let fence = 0; /* The rebuilt part of Al Fateh Highway: a low concrete wall on either side of the fence, photos of 2024 and 2026 */ const rebuilt = (r, z) => /al fat[ei]h highway/i.test(r.e.tags['name:en'] || '') && z > -120 && z < 1150, edge = (l) => { if (l.length > 1) E.push({ type: 'way', id: next++, nodes: l.map((_, i) => i), geometry: l.map(back), tags: { barrier: 'jersey_barrier' } }); }; const main = roads.filter((r) => r.oneway && !r.air && /^(primary|secondary)$/.test(r.kind)); for (const r of main) { let run = [], near = [], over = []; const flush = () => { edge(near); edge(over); near = []; over = []; if (run.length > 1) { E.push({ type: 'way', id: next++, nodes: run.map((_, i) => i), geometry: run.map(back), tags: { barrier: 'fence' } }); fence += 6 * (run.length - 1); } run = []; }; for (let i = 1; i < r.pts.length; i++) { const [a, b] = [r.pts[i - 1], r.pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (let s = 0; s < l; s += 6) { const p = [a[0] + t[0] * s, a[1] + t[1] * s]; let best = null; for (const [c, d, q] of lanes.at([p, [p[0] + t[1] * 24, p[1] - t[0] * 24], [p[0] - t[1] * 24, p[1] + t[0] * 24]])) { if (q.id <= r.id || !q.oneway || q.kind !== r.kind) continue; const m = Math.hypot(d[0] - c[0], d[1] - c[1]); if (((d[0] - c[0]) * t[0] + (d[1] - c[1]) * t[1]) / m > -0.95) continue; const g = gap(p, c, d); if (g < 24 && (!best || g < best.g)) { const o = -((c[0] - p[0]) * t[1] - (c[1] - p[1]) * t[0]); best = { g, side: Math.sign(o), w: q.width / 2 }; } } const v = best && best.g - r.width / 2 - best.w; if (!best || v < 1.2 || v > (rebuilt(r, p[1]) ? 14 : 9) || !best.side) { flush(); continue; } if (rebuilt(r, p[1]) && v > 2.4) for (const [l, u] of [[near, r.width / 2 + 0.55], [over, r.width / 2 + v - 0.55]]) l.push([p[0] - t[1] * u * best.side, p[1] + t[0] * u * best.side]); const d = (r.width / 2 + v / 2) * best.side; run.push([p[0] - t[1] * d, p[1] + t[0] * d]); } } flush(); } say('metres of fence', fence);

  const TO = path.join(path.resolve(folder), '.cache', 'manama'); await mkdir(TO, { recursive: true }); for (const f of await readdir(RAW)) if (/^dem_|^shops\.json$/.test(f)) await copyFile(path.join(RAW, f), path.join(TO, f)); await writeFile(path.join(TO, 'osm.json'), JSON.stringify({ ...raw, elements: E })); await writeFile(path.join(TO, 'buildings.json'), JSON.stringify(out)); say('written to', TO, E.length, 'things', out.length, 'outlines');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { if (!process.argv[2]) throw new Error('needs a folder'); await prepare(process.argv[2]); }
