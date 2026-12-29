// Turns the downloaded raw material into what the game streams: public/places/city/. Run fetch.mjs first, then: node tools/city/bake.mjs
//   --out <folder> writes somewhere else, to try a change without touching the game; with --heights it stops after heights.bin.
//   tiles/<i>_<j>.json   buildings, areas, trees, shop fronts and small things of one 240 m square
//   roads.json           every road, once (tiles refer to them by index), with the pieces that run through a building
//   far.bin              every building outside the core as a small outline and a height, for the view into the distance
//   heights.bin, sea.bin ground height every 12 m (Int16, decimetres) and a 6 m sea mask (bits)
//   city.json            sizes, coastline, districts and named places
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { inflateSync } from 'node:zlib';
import path from 'node:path';
import { BOX, HOME } from './area.mjs';
import { projector, ringArea, inRing, stitchRings, buildingHeight, roofOf, colour, finishBuildings, separateWalls, WallGrid, parseWorld, carriageway, hash, ROAD } from '../../public/world.js';
import { frontKind, sameName, placeShops } from '../../public/shops.js';
import { PATCHES, ROOF_SHARE, HILL_SLOPE, hill, onHill, shore, edge } from './patches.mjs';
import { HEIGHTS, guess } from './heights.mjs';
import { roofs, bare, net, grade, press, iron } from './terrain.mjs';

const IN = path.resolve('.cache/city'), TRY = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : null, OUT = path.resolve(TRY || 'public/places/city'), T = 240, CORE = 720;
const P = projector(HOME.lat, HOME.lon), [X0, Z1] = P({ lat: BOX.s, lon: BOX.w }), [X1, Z0] = P({ lat: BOX.n, lon: BOX.e });
const I0 = Math.floor(X0 / T), I1 = Math.floor(X1 / T), J0 = Math.floor(Z0 / T), J1 = Math.floor(Z1 / T), tileOf = (x, z) => [Math.floor(x / T), Math.floor(z / T)];
const x0 = I0 * T, z0 = J0 * T, W = (I1 - I0 + 1) * T, D = (J1 - J0 + 1) * T, inBox = ([x, z]) => x > x0 && x < x0 + W && z > z0 && z < z0 + D;
const osm = JSON.parse(await readFile(path.join(IN, 'osm.json'))).elements, core = parseWorld(JSON.parse(await readFile('public/places/map/world.json')), HOME.lat, HOME.lon);
const coreIds = new Set(core.buildings.map((b) => b.id)), t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a);
if (TRY !== null && (!TRY || /^-/.test(TRY))) throw new Error('--out needs a folder'); if (TRY === null && process.argv.includes('--heights')) throw new Error('--heights only works with --out'); await rm(path.join(OUT, 'tiles'), { recursive: true, force: true }); await mkdir(path.join(OUT, 'tiles'), { recursive: true });
const round = (v) => Math.round(v * 10), mid = (pts) => pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]);
const clean = (pts) => { const o = []; for (const p of pts) if (!o.length || Math.hypot(p[0] - o.at(-1)[0], p[1] - o.at(-1)[1]) > 0.05) o.push(p); while (o.length > 1 && Math.hypot(o[0][0] - o.at(-1)[0], o[0][1] - o.at(-1)[1]) < 0.05) o.pop(); return o; };

// ---------- sea ----------
const lines = osm.filter((e) => e.tags.natural === 'coastline').map((e) => e.geometry.filter(Boolean).map(P)), rows6 = new Map(), S = 6, SW = W / S, SD = D / S, sea = new Uint8Array(Math.ceil(SW * SD / 8));
const chains = (() => { const left = lines.map((l) => l.slice()), out = [], same = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05; while (left.length) { const c = left.pop(); for (let grew = true; grew;) { grew = false; for (let i = 0; i < left.length; i++) { if (same(left[i][0], c.at(-1))) c.push(...left[i].slice(1)); else if (same(left[i].at(-1), c[0])) c.unshift(...left[i].slice(0, -1)); else continue; left.splice(i, 1); grew = true; break; } } out.push(c); } return out; })();
for (const c of chains) for (let i = 1; i < c.length; i++) { const [a, b] = [c[i - 1], c[i]]; if (a[1] === b[1]) continue; const lo = Math.min(a[1], b[1]), hi = Math.max(a[1], b[1]); for (let r = Math.max(0, Math.ceil((lo - z0) / S - 0.5)); r < SD; r++) { const z = z0 + (r + 0.5) * S; if (z >= hi) break; if (z < lo) continue; const l = rows6.get(r) || []; l.push(a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])); rows6.set(r, l); } }
// The open sea lies to the west, so a line from there meets the coast an odd number of times before any piece of land.
for (let r = 0; r < SD; r++) { const xs = (rows6.get(r) || []).sort((a, b) => a - b); let k = 0; for (let i = 0; i < SW; i++) { const x = x0 + (i + 0.5) * S; while (k < xs.length && xs[k] < x) k++; if (k % 2 === 0) sea[(r * SW + i) >> 3] |= 1 << ((r * SW + i) & 7); } }
const isSea = (x, z) => { const i = Math.floor((x - x0) / S), j = Math.floor((z - z0) / S); if (i < 0) return true; if (j < 0) return true; if (i >= SW || j >= SD) return false; const k = j * SW + i; return !!(sea[k >> 3] >> (k & 7) & 1); };
// Pigeon Rocks have a coastline of their own, but they are built by hand (landmarks/raouche-rocks.js) and stand in open water, or no light would fall through the arch.
for (const e of osm) if (e.type === 'relation' && e.id === 7041296) for (const m of e.members) { const r = (m.geometry || []).filter(Boolean).map(P); if (!r.length) continue; const xs = r.map((p) => p[0]), zs = r.map((p) => p[1]); for (let x = Math.min(...xs) - 9; x < Math.max(...xs) + 9; x += S / 2) for (let z = Math.min(...zs) - 9; z < Math.max(...zs) + 9; z += S / 2) { const k = Math.floor((z - z0) / S) * SW + Math.floor((x - x0) / S); sea[k >> 3] |= 1 << (k & 7); } }
await writeFile(path.join(OUT, 'sea.bin'), sea); log('sea');

// ---------- ground heights ----------
function png(b) { let at = 8, w = 0, h = 0, ch = 3; const id = []; while (at < b.length) { const n = b.readUInt32BE(at), t = b.toString('latin1', at + 4, at + 8), d = b.subarray(at + 8, at + 8 + n); if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ch = d[9] === 6 ? 4 : 3; if (d[8] !== 8 || (d[9] !== 2 && d[9] !== 6)) throw new Error('png type ' + d[8] + ' ' + d[9]); } if (t === 'IDAT') id.push(d); at += n + 12; }
  const s = inflateSync(Buffer.concat(id)), L = w * ch, o = Buffer.alloc(L * h); for (let y = 0; y < h; y++) { const f = s[y * (L + 1)]; for (let x = 0; x < L; x++) { const a = x >= ch ? o[y * L + x - ch] : 0, u = y ? o[(y - 1) * L + x] : 0, c = x >= ch && y ? o[(y - 1) * L + x - ch] : 0, p = a + u - c, pa = Math.abs(p - a), pb = Math.abs(p - u), pc = Math.abs(p - c); o[y * L + x] = s[y * (L + 1) + 1 + x] + [0, a, u, (a + u) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? u : c][f]; } } return { w, h, ch, o }; }
const dem = new Map(), n13 = 2 ** 13, raw = async (tx, ty) => { const k = tx + '_' + ty; if (!dem.has(k)) dem.set(k, png(await readFile(path.join(IN, `dem_13_${k}.png`)).catch(() => { throw new Error('missing height tile ' + k); }))); return dem.get(k); };
for (let x = 4902; x <= 4905; x++) for (let y = 3274; y <= 3278; y++) await raw(x, y);
const kz = 111320, kx = kz * Math.cos(HOME.lat * Math.PI / 180), px = (gx, gy) => { const t = dem.get((gx >> 8) + '_' + (gy >> 8)); if (!t) return 0; const k = ((gy & 255) * t.w + (gx & 255)) * t.ch; return t.o[k] * 256 + t.o[k + 1] + t.o[k + 2] / 256 - 32768; };
const demAt = (x, z) => { const lat = HOME.lat - z / kz, lon = HOME.lon + x / kx, u = (lon + 180) / 360 * n13 * 256 - 0.5, v = (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * n13 * 256 - 0.5, i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j; return (px(i, j) * (1 - s) + px(i + 1, j) * s) * (1 - t) + (px(i, j + 1) * (1 - s) + px(i + 1, j + 1) * s) * t; };
const G = 12, GW = W / G + 1, GD = D / G + 1, grid = { x0, z0, G, GW, GD };

// ---------- roads ----------
const roads = [], areas = [], buildings = [], parts = [], trees = [], shopsRaw = [], pois = [], things = [], districts = [], index = [];
const polysOf = (e) => { const line = (g) => (g || []).filter(Boolean).map(P); if (e.type === 'relation') { const get = (role) => stitchRings(e.members.filter((m) => (m.role || 'outer') === role).map((m) => line(m.geometry))); const holes = get('inner'); return get('outer').map((o) => ({ o, holes: holes.filter((h) => inRing(h[0][0], h[0][1], o)) })); } return [{ o: line(e.geometry), holes: [] }]; };
for (const e of osm) {
  const t = e.tags, type = t.shop || t.amenity || t.tourism || t.leisure || t.historic;
  if (e.type === 'node') { const p = P(e); if (!inBox(p)) continue;
    if (t.natural === 'tree') trees.push([p[0], p[1]]); if (t.place && t.name) districts.push({ n: t['name:en'] || t.name, a: t['name:ar'] || t.name, k: t.place, p: p.map(Math.round) });
    if (t.name && (t.shop || t.amenity || t.tourism)) shopsRaw.push({ name: t['name:en'] || t.name, x: p[0], z: p[1], kind: frontKind(t.shop || t.amenity || t.tourism, t.shop ? 'shopping' : null), type: t.shop || t.amenity || t.tourism, c: 2 });
    if (t.name && type) pois.push({ n: t['name:en'] || t.name, t: type, p, w: !!t.wikidata, id: e.id }); if (t.man_made || t.highway === 'traffic_signals' || t.aeroway) things.push({ k: t.man_made || (t.aeroway ? 'aeroway:' + t.aeroway : 'signals'), p, r: t.ref || '' }); continue; }
  if (e.type === 'way' && ROAD[t.highway] && t.area !== 'yes') {
    const pts = [], ids = []; e.geometry.forEach((g, i) => { if (g) { pts.push(P(g)); ids.push(e.nodes[i]); } }); if (pts.length < 2 || !pts.some(inBox)) continue;
    const [w0, d] = ROAD[t.highway], oneway = t.oneway === 'yes' || t.oneway === '1' || t.junction === 'roundabout', lanes = parseInt(t.lanes) || 0, tunnel = !!t.tunnel && t.tunnel !== 'no';
    roads.push({ id: e.id, pts, ids, width: carriageway(t.highway, w0, lanes, oneway), mapped: !!parseFloat(t.width), drivable: !!d && t.access !== 'no', kind: t.highway, oneway, lanes, bridge: !!t.bridge && t.bridge !== 'no', tunnel, layer: parseInt(t.layer) || 0, surface: t.surface || '', name: t.name || '', latin: t['name:en'] || t['name:fr'] || '' }); continue;
  }
  if (e.type === 'way' && e.geometry.length > 1 && (t.barrier || t.railway || t.waterway || t.aeroway || (t.man_made && !t.building) || t.natural === 'tree_row') && !t.landuse) { const l = e.geometry.filter(Boolean).map(P); if (l.length > 1 && l.some(inBox)) things.push({ k: t.aeroway ? 'aeroway:' + t.aeroway : t.railway ? 'rail:' + t.railway : t.waterway ? 'water:' + t.waterway : t.barrier ? 'barrier:' + t.barrier : t.man_made || t.natural, l, w: parseFloat(t.width) || 0, r: t.ref || '', h: parseFloat(t.height) || 0 }); }
  const kind = t.building && t.building !== 'no' ? 'building' : t['building:part'] && t['building:part'] !== 'no' ? 'part' : t.natural === 'water' ? 'water' : /^(beach|sand)$/.test(t.natural) ? 'sand' : /^(bare_rock|cliff|shingle)$/.test(t.natural) ? 'rock' : /^(runway|taxiway|apron)$/.test(t.aeroway) ? 'apron'
    : /^(brownfield|construction|quarry|landfill)$/.test(t.landuse) ? 'dirt' : t.amenity === 'parking' && (t.parking || 'surface') === 'surface' ? 'parking' : t.highway === 'pedestrian' || (t.place === 'square' && !t.leisure && !t.landuse) ? 'plaza' : t.landuse === 'cemetery' || t.amenity === 'grave_yard' ? 'cemetery'
    : /^(pitch|track)$/.test(t.leisure) ? 'pitch' : t.leisure === 'swimming_pool' ? 'pool' : t.landuse === 'forest' || t.natural === 'wood' ? 'wood' : /^(park|garden|playground|golf_course|nature_reserve)$/.test(t.leisure) || /^(grass|recreation_ground|village_green|meadow|orchard|farmland|greenfield)$/.test(t.landuse) || (/^(scrub|grassland|heath)$/.test(t.natural) && e.id !== 1381450907 /* covers whole quarters */) ? 'grass' : /^(industrial|port|harbour|military|railway)$/.test(t.landuse) && e.id !== 5466662 /* the whole city, tagged as a harbour by mistake */ ? 'yard' : null;
  // A line that does not close is no area. Runways and taxiways are mapped as such lines: give them their width.
  const open = e.type === 'way' && e.geometry.length > 1 && (e.geometry[0]?.lat !== e.geometry.at(-1)?.lat || e.geometry[0]?.lon !== e.geometry.at(-1)?.lon);
  if (open && kind === 'apron') { const l = e.geometry.filter(Boolean).map(P), w = (parseFloat(t.width) || (t.aeroway === 'runway' ? 45 : 23)) / 2, side = l.map((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / n * w, (b[0] - a[0]) / n * w]; }), pts = [...l.map((p, i) => [p[0] + side[i][0], p[1] + side[i][1]]), ...l.map((p, i) => [p[0] - side[i][0], p[1] - side[i][1]]).reverse()]; if (l.some(inBox)) areas.push({ kind, pts, holes: [], area: Math.abs(ringArea(pts)), name: t.ref || '' }); continue; }
  for (const { o, holes } of open || (e.type === 'way' && e.geometry.length < 4) ? [] : polysOf(e)) {
    const pts = clean(o), hs = holes.map(clean).filter((h) => h.length > 2); if (pts.length < 3) continue; const area = Math.abs(ringArea(pts)), c = mid(pts); if (area < 6 || !inBox(c)) { if (!pts.some(inBox) || area < 6) continue; }
    if (t.name && type) { pois.push({ n: t['name:en'] || t.name, t: type, p: c, w: !!t.wikidata, a: Math.round(area), id: e.id }); if ((t.shop || t.amenity || t.tourism) && area < 2500) shopsRaw.push({ name: t['name:en'] || t.name, x: c[0], z: c[1], kind: frontKind(t.shop || t.amenity || t.tourism, t.shop ? 'shopping' : null), type: t.shop || t.amenity || t.tourism, c: 2 }); }
    else if (t.name && (t.wikidata || t.building || t.aeroway)) pois.push({ n: t['name:en'] || t.name, t: t.aeroway || t.landuse || t.building || 'place', p: c, w: !!t.wikidata, a: Math.round(area), id: e.id, b: 1 });
    if (kind === 'building' || kind === 'part' || t.name) index.push({ id: e.id, x: Math.round(c[0]), z: Math.round(c[1]), area: Math.round(area), tags: t });
    if (/^(grass|wood)$/.test(kind) && pts.some((p, i) => { const q = pts[(i + 1) % pts.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1500; })) continue; // cut off by the edge of the map and closed by a straight line across town
    if (!kind) continue; if (kind !== 'building' && kind !== 'part') { areas.push({ kind, pts, holes: hs, area, name: t['name:en'] || t.name || '' }); continue; }
    if (t.location === 'underground' || t.layer < 0 || !inBox(c)) continue;
    const known = parseFloat(t.height) > 1.5 || parseFloat(t['building:levels']) > 0, minH = parseFloat(t.min_height) || 3.2 * (parseFloat(t['building:min_level']) || 0), h = Math.max(HEIGHTS[e.id] || (known ? buildingHeight(t, area, e.id) : guess(t, area, e.id, c)), minH + 1);
    const wide = 4 * area / pts.reduce((a, p, i) => a + Math.hypot(p[0] - pts[(i + 1) % pts.length][0], p[1] - pts[(i + 1) % pts.length][1]), 0), made = /^(column|obelisk|tower|chimney|silo|storage_tank|water_tower|mast|lighthouse|cooling_tower)$/.test(t.man_made), worship = /^(mosque|church|cathedral|chapel|temple|synagogue|shrine|monastery)$/.test(t.building);
    (kind === 'part' ? parts : buildings).push({ id: e.id, pts, holes: hs, solid: made || (area < 400 && /^(memorial|monument)$/.test(t.historic)), wide, area, h, minH, tagged: true, known, kind: t.building || 'part', name: t['name:en'] || t.name || '', roof: roofOf(t, pts, h, minH), roofShaped: !!t['roof:shape'], ruins: !!t.ruins, colour: colour(t['building:colour']), roofColour: colour(t['roof:colour']), stone: worship, landmark: worship || !!t.wikidata, parts: [] });
  }
}
log('read', roads.length, 'roads', buildings.length, 'buildings');
finishBuildings(buildings, parts, {}, {}); separateWalls([...buildings.filter((b) => !b.hidden), ...parts]); log('walls');
// ---------- the shape of the ground ----------
{ // needs the buildings (to take their roofs off again) and the streets (to make them drivable); see terrain.mjs
  const n = GW * GD, raw = new Float32Array(n), land = new Uint8Array(n), each = (f) => { for (let j = 0, k = 0; j < GD; j++) for (let i = 0; i < GW; i++, k++) f(k, x0 + i * G, z0 + j * G, i, j); };
  each((k, x, z) => { raw[k] = Math.max(0, demAt(x, z)); land[k] = isSea(x, z) ? 0 : 1; });
  // Distance from the sea in grid steps, so that the shore meets the water.
  const dist = new Float32Array(n).fill(1e4), pull = (k, m, d) => { if (dist[m] + d < dist[k]) dist[k] = dist[m] + d; }; each((k) => { if (!land[k]) dist[k] = 0; });
  for (let j = 0; j < GD; j++) for (let i = 0; i < GW; i++) { const k = j * GW + i; if (i) pull(k, k - 1, 1); if (j) { pull(k, k - GW, 1); if (i) pull(k, k - GW - 1, 1.41); if (i < GW - 1) pull(k, k - GW + 1, 1.41); } }
  for (let j = GD - 1; j >= 0; j--) for (let i = GW - 1; i >= 0; i--) { const k = j * GW + i; if (i < GW - 1) pull(k, k + 1, 1); if (j < GD - 1) { pull(k, k + GW, 1); if (i) pull(k, k + GW - 1, 1.41); if (i < GW - 1) pull(k, k + GW + 1, 1.41); } }
  const V = roofs(grid, buildings), H = bare(grid, raw, V, land, ROOF_SHARE), ctx = { raw, V, land, dist, G, x0, z0, GW, GD, each, shape: (id, type) => polysOf(osm.find((e) => e.id === id && e.type === type)), line: (id) => osm.find((e) => e.id === id && e.type === 'way').geometry.filter(Boolean).map(P) };

  for (const p of PATCHES) if (p.grid) p.grid(H, ctx);
  const limit = (x, z) => hill(x, z, edge(Math.max(Math.abs(x), Math.abs(z)) - CORE - 24));
  each((k, x, z) => { let h = H[k]; if (land[k]) { h = Math.min(Math.max(1.6, h), shore(dist[k] * G, k)); for (const p of PATCHES) if (p.at) h = p.at(x, z, h, dist[k] * G, k); } else h = -3;
    // The hand-made downtown is flat at 0 although the real one is not. Behind it the hills rise no faster than a steep street until they reach their true height.
    const d = Math.max(Math.abs(x), Math.abs(z)) - CORE - 24; if (d <= 0) h = 0; else if (land[k]) h = Math.min(h, limit(x, z)); H[k] = h; });
  const inside = (x, z) => x > x0 + G && z > z0 + G && x < x0 + W - G && z < z0 + D - G && Math.max(Math.abs(x), Math.abs(z)) > CORE - 30, core = new Uint8Array(n); each((k, x, z) => { core[k] = Math.max(Math.abs(x), Math.abs(z)) <= CORE + 24 ? 1 : 0; });
  const streets = net(roads, inside, (x, z) => Math.max(Math.abs(x), Math.abs(z)) <= CORE + 24); let near; for (let q = 0; q < 4; q++) { grade(grid, H, streets, (x, z) => onHill(x, z) ? HILL_SLOPE : 0.12); near = press(grid, H, streets, land, core); } // again and again, so that streets side by side agree
  each((k, x, z) => { if (land[k] && !core[k]) H[k] = Math.min(H[k], limit(x, z) + 0.2); });
  iron(grid, H, (k) => land[k] || near[k], core, 1, 0.5);
  for (let k = 0; k < n; k++) { if (core[k]) H[k] = 0; else if (land[k]) H[k] = Math.max(H[k], 0.6); else if (!near[k]) H[k] = -3; }
  for (const p of PATCHES) if (p.last) p.last(H, { ...ctx, near, core });
  await writeFile(path.join(OUT, 'heights.bin'), Buffer.from(Int16Array.from(H, round).buffer)); log('heights, highest', H.reduce((a, b) => Math.max(a, b)).toFixed(0)); if (process.argv.includes('--heights')) process.exit(0);
}

const walls = new WallGrid(); for (const b of [...buildings.filter((q) => !q.hidden), ...parts]) if (b.minH < 3 && b.kind !== 'roof') for (const r of [b.pts, ...b.holes]) walls.addRing(r, b.h, b);
// Hardly any small street has a width on the map, and in the dense quarters the usual one would run through the houses. Measure the room between them instead.
{ let slim = 0; const small = /^(residential|unclassified|living_street|service|tertiary)$/; for (const r of roads) {
  if (!r.drivable || r.tunnel || r.bridge || r.mapped || !small.test(r.kind) || r.pts.some(([x, z]) => Math.abs(x) < CORE + 10 && Math.abs(z) < CORE + 10)) continue; const room = [], far = r.width / 2 + 1.2;
  for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L; for (let k = 1; k < L; k += 3) { const x = a[0] + dx * k, z = a[1] + dz * k; room.push(Math.min(walls.cast(x, z, x - dz * far, z + dx * far), walls.cast(x, z, x + dz * far, z - dx * far)) * far); } }
  if (!room.length) continue; room.sort((a, b) => a - b); const w = Math.max(3, 2 * (room[Math.floor(room.length * 0.3)] - 0.5)); if (w < r.width - 0.2) { r.width = w; slim++; }
} log('streets narrowed to the room between houses', slim); }
let cut = 0; for (const r of roads) { r.cut = []; if (!r.drivable || r.tunnel || r.layer > 0) continue; for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 25)); for (let k = 0; k < n; k++) if (walls.cast(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n) < 1) { r.cut.push(i * 100 + k); cut++; } } } log('road pieces inside buildings', cut);

// ---------- shops ----------
const merged = [], near = new Map(), cellOf = (x, z) => Math.floor(x / 120) + ',' + Math.floor(z / 120), listed = JSON.parse(await readFile(path.join(IN, 'shops.json')));
for (const s of [...shopsRaw, ...listed.sort((a, b) => b.confidence - a.confidence).map((s) => { const [x, z] = P(s); return { name: s.name, x, z, kind: frontKind(s.type, s.group), type: s.type }; })]) { if (!s.kind || !inBox([s.x, s.z])) continue; let dup = false; for (let a = -1; a < 2 && !dup; a++) for (let b = -1; b < 2 && !dup; b++) dup = (near.get(cellOf(s.x + a * 120, s.z + b * 120)) || []).some((o) => Math.hypot(o.x - s.x, o.z - s.z) < 120 && sameName(o.name, s.name)); if (dup) continue; const k = cellOf(s.x, s.z); if (!near.has(k)) near.set(k, []); near.get(k).push(s); merged.push(s); }

// ---------- tiles ----------
const tiles = new Map(), tile = (i, j) => { const k = i + '_' + j; if (!tiles.has(k)) tiles.set(k, { i, j, b: [], r: [], a: [], t: [], f: [], s: [] }); return tiles.get(k); }, ok = (i, j) => i >= I0 && i <= I1 && j >= J0 && j <= J1;
const flat = (pts, i, j) => pts.flatMap(([x, z]) => [round(x - i * T), round(z - j * T)]), touching = (pts, pad) => { const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]), out = [], [a, b] = tileOf(Math.min(...xs) - pad, Math.min(...zs) - pad), [c, d] = tileOf(Math.max(...xs) + pad, Math.max(...zs) + pad); for (let i = a; i <= c; i++) for (let j = b; j <= d; j++) if (ok(i, j)) out.push([i, j]); return out; };
const byTile = new Map(); for (const b of [...buildings, ...parts]) { if (coreIds.has(b.id) || coreIds.has(b.host?.id)) continue; const [i, j] = tileOf(...mid((b.host || b).pts)); if (!ok(i, j)) continue; b.tile = [i, j]; const k = i + '_' + j; if (!byTile.has(k)) byTile.set(k, []); byTile.get(k).push(b);
  const q = { i: b.id, p: flat(b.pts, i, j), h: round(b.h) }; if (b.holes.length) q.o = b.holes.map((h) => flat(h, i, j)); if (b.minH) q.m = round(b.minH); if (b.kind !== 'yes') q.k = b.kind; if (b.name) q.n = b.name; if (b.colour) q.c = b.colour; if (b.roofColour) q.rc = b.roofColour; if (b.roof?.shape !== 'flat') q.r = [b.roof.shape, round(b.roof.rise)]; if (b.host) q.H = b.host.id; if (b.bare) q.e = [...b.bare];
  const g = (b.stone && 1) | (b.landmark && 2) | (b.solid && 4) | (b.hidden && 8) | (b.known && 16) | (b.ruins && 32); if (g) q.g = g; tile(i, j).b.push(q); }
roads.forEach((r, n) => { const seen = new Set(); for (let k = 1; k < r.pts.length; k++) for (const [i, j] of touching([r.pts[k - 1], r.pts[k]], r.width / 2 + 8)) if (!seen.has(i + '_' + j)) { seen.add(i + '_' + j); tile(i, j).r.push(n); } });
areas.sort((a, b) => b.area - a.area); for (const a of areas) for (const [i, j] of touching(a.pts, 0)) { const q = { k: a.kind, p: flat(a.pts, i, j) }; if (a.holes.length) q.o = a.holes.map((h) => flat(h, i, j)); if (a.name) q.n = a.name; tile(i, j).a.push(q); }
for (const p of trees) { const [i, j] = tileOf(...p); if (ok(i, j)) tile(i, j).t.push(round(p[0] - i * T), round(p[1] - j * T)); }
for (const s of things) for (const [i, j] of s.p ? [tileOf(...s.p)] : touching(s.l, 0)) if (ok(i, j)) tile(i, j).s.push({ k: s.k, ...(s.p ? { p: flat([s.p], i, j) } : { l: flat(s.l, i, j) }), ...(s.r && { r: s.r }), ...(s.w && { w: s.w }), ...(s.h && { h: s.h }) });
for (let i = I0; i <= I1; i++) for (let j = J0; j <= J1; j++) { let land = false; for (let u = 6; u < T && !land; u += 12) for (let v = 6; v < T && !land; v += 12) land = !isSea(i * T + u, j * T + v); if (land) tile(i, j); } // bare land needs ground too
const shopAt = new Map(); for (const s of merged) { const k = tileOf(s.x, s.z).join('_'); if (!shopAt.has(k)) shopAt.set(k, []); shopAt.get(k).push(s); } let fronts = 0; const taken = new Set();
for (const t of tiles.values()) { const list = shopAt.get(t.i + '_' + t.j); if (!list) continue; const bs = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) bs.push(...(byTile.get((t.i + a) + '_' + (t.j + b)) || [])); for (const f of placeShops({ buildings: bs, roads: t.r.map((n) => roads[n]), walls }, list)) { const k = Math.round(f.at.x * 2) + ',' + Math.round(f.at.z * 2); if (taken.has(k) || !f.at.host.tile) continue; taken.add(k); fronts++; const [hi, hj] = f.at.host.tile; /* kept with its building */ tile(hi, hj).f.push({ n: f.name, k: f.kind, t: f.type || '', x: round(f.x - hi * T), z: round(f.z - hj * T), a: [round(f.at.x - hi * T), round(f.at.z - hj * T), +f.at.nx.toFixed(3), +f.at.nz.toFixed(3), round(f.at.w), round(f.at.h)], b: f.at.host.id }); } } log('shop fronts', fronts);
for (const t of tiles.values()) for (const k of ['a', 't', 'f', 's']) if (!t[k].length) delete t[k];
let bytes = 0; for (const t of tiles.values()) { const s = JSON.stringify(t); bytes += s.length; await writeFile(path.join(OUT, 'tiles', `${t.i}_${t.j}.json`), s); } log('tiles', tiles.size, (bytes / 1e6).toFixed(1) + ' MB');
await writeFile(path.join(OUT, 'roads.json'), JSON.stringify(roads.map((r) => { const q = { i: r.id, p: r.pts.flatMap((p) => p.map(round)), n: r.ids, w: round(r.width), k: r.kind }; if (!r.drivable) q.f = 1; if (r.oneway) q.o = 1; if (r.lanes) q.l = r.lanes; if (r.bridge) q.b = 1; if (r.tunnel) q.t = 1; if (r.layer) q.y = r.layer; if (r.surface) q.s = r.surface; if (r.name) q.a = r.name; if (r.latin && r.latin !== r.name) q.e = r.latin; if (r.cut.length) q.x = r.cut; return q; })));

// ---------- the view into the distance ----------
const far = [...byTile.entries()].map(([k, l]) => [k.split('_').map(Number), l.filter((b) => !b.hidden && b.h > 3.5 && b.area > 25 && b.kind !== 'roof')]).filter(([, l]) => l.length), simple = (pts) => { let p = pts; for (let tol = 0.8; p.length > 10 && tol < 12; tol *= 1.5) { p = p.filter((c, i) => { const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return i % 2 === 0 || Math.abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / L > tol; }); } return p.slice(0, 32); };
const head = [far.length], body = []; for (const [[i, j], l] of far) { head.push(i, j, l.length); for (const b of l) { const p = simple(b.pts), sg = ringArea(p) > 0 ? p : p.slice().reverse(); body.push(b.id % 32749, Math.round(b.minH * 2), Math.round(b.h * 2), sg.length, ...sg.flatMap(([x, z]) => [Math.round(x * 2), Math.round(z * 2)])); } } // half metres; outlines run the same way round
await writeFile(path.join(OUT, 'far.bin'), Buffer.from(Int16Array.from([...head, ...body]).buffer)); log('far', ((head.length + body.length) * 2 / 1e6).toFixed(1) + ' MB');

const seen = new Set(), good = pois.filter((p) => inBox(p.p) && (p.w || p.a > 2500 || /^(hospital|university|stadium|theatre|museum|cinema|marketplace|attraction|viewpoint|embassy|terminal|aerodrome)$/.test(p.t)) && !/^(parking|fuel|apartments|yes|residential)$/.test(p.t)).sort((a, b) => (b.w - a.w) || (b.a || 0) - (a.a || 0)).filter((p) => { const k = p.n.toLowerCase(); return seen.has(k) ? false : seen.add(k); });
await writeFile(path.join(OUT, 'city.json'), JSON.stringify({ made: new Date().toISOString().slice(0, 10), tile: T, core: CORE, i0: I0, i1: I1, j0: J0, j1: J1, x0, z0, grid: G, gw: GW, gd: GD, sea: S, sw: SW, sd: SD, tiles: [...tiles.keys()], coast: chains.filter((c) => c.some(inBox)).map((c) => c.flatMap((p) => p.map(round))), districts, places: good.map((p) => ({ i: p.id, n: p.n, t: p.t, x: Math.round(p.p[0]), z: Math.round(p.p[1]), ...(p.w && { w: 1 }), ...(p.a && { a: p.a }) })) }));
if (!TRY) await writeFile(path.join(IN, 'index.json'), JSON.stringify(index)); log('done', good.length, 'places', districts.length, 'districts');
