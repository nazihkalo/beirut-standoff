// What is Kuwait City's alone when its map is baked. The fields are explained at the top of ../bake.mjs.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { at, beaches } from '../patches.mjs';
import { byTown } from '../heights.mjs';
import { BOX, HOME, RAW } from '../area.mjs';
import { projector, inRing, stitchRings, carriageway, ROAD } from '../../../public/world.js';

// The cape behind the Kuwait Towers ends 19 m north of the last row of squares. The sea goes on beyond the map as it is at its edge, so a strip of land ran from there to the horizon. One more row of squares closes the cape.
// To be written into `box` in public/cities/index.js as well; only bake.mjs reads this file, and nothing in the running game asks for the box.
BOX.n = Math.max(BOX.n, 29.3945);

/** Heights in metres, or [from, to] for a piece that starts above the ground, by OpenStreetMap id (ways and relations): what the map leaves out or has wrong. Only put a number here that has a source or was counted on a photo. */
export const heights = {
  // Floors with a slip of ten in the map: 60 for 6, 40 for 4 and so on, beside houses of 2 and 3 floors. en.wikipedia.org/wiki/List_of_tallest_buildings_in_Kuwait has no such towers there.
  // The three of them that stand on an empty plot were counted on photos: 12 floors, 17 with the plant floor, 14 (mapillary, 29.3779,48.0008, 2022-11).
  378032838: 40, 378032959: 56, 378032958: 47, 378035464: 21, 378033078: 14.6, 378033347: 14.6, 378033349: 14.6, 378033350: 14.6, 378033351: 11, 154718629: 18,
  // Bneid Al Gar beside the ring road: rows of windows counted on photos (mapillary, 29.3722,48.0000, 2022-11) at 3.3 m a floor. Which outline is which tower was told by its direction.
  463339839: 50, 463339840: 56, 964761415: 50, 463339852: 48, 463339848: 42,
  // The same slip: 30 floors for 3 beside pieces of 9 m of the same block.
  1325615336: 9,
  // Side streets off Fahad Al Salem Street, by one mapper: 30 floors and 100 m on footprints of 260 to 470 m2. Their twins in the same rows (1325615348, 1325615352, 1325615362, 1325615367) are mapped a second time with 4 floors and 12 m.
  1325615344: 14, 1325615345: 14, 1325615346: 14, 1325615347: 14, 1326257874: 14,
};

// Usual number of floors by part of town: [name, x, z, from, to, share of towers, tower from, tower to]. A building without a mapped height takes the values of the nearest centre.
// These are the character of a district, not measurements. Mappers here give nearly every tower its height, so what is left without one is mostly low: podiums, wings and old blocks between the towers.
const TOWN = [
  ['Mubarakiya', 29.3765, 47.9745, 2, 3, 0, 0, 0], ['Qibla', 29.3690, 47.9700, 3, 6, 0, 0, 0], ['Mirqab', 29.3680, 47.9830, 3, 6, 0, 0, 0], ['Sharq', 29.3800, 47.9880, 3, 9, 0.05, 12, 18], ['Sharq shore', 29.3870, 47.9920, 2, 6, 0, 0, 0], ['Dasman', 29.3885, 48.0000, 2, 4, 0, 0, 0],
  ['Bneid Al Gar', 29.3730, 48.0010, 4, 11, 0.18, 12, 16], ['Dasma', 29.3665, 48.0000, 2, 3, 0, 0, 0], ['Abdullah Al Salem', 29.3600, 47.9850, 2, 3, 0, 0, 0], ['Mansouriya', 29.3610, 47.9960, 2, 3, 0, 0, 0], ['Shuwaikh', 29.3640, 47.9620, 3, 7, 0, 0, 0],
].map(([name, lat, lon, ...floors]) => [name, ...at(lat, lon), ...floors]);
export const guess = byTown(TOWN, { house: [2, 3], storey: 3.4, light: /^(tent|houseboat|service|transformer_tower|toilets|container|static_caravan|fuel|shelter)$/ });

/** Areas the map has wrong count as nothing, buildings that are not there are left out: ids with a reason each. */
export const skip = new Set([]), drop = new Set([]);

// ---------- what the map lacks ----------
// bake.mjs reads .cache/kuwait/osm.json right after this file. The download itself is kept beside it as osm-map.json; osm.json is written anew from it every time, with the changes below, so that a bake always gives the same.
/** Lawns by hand, metres [x, z]. From photos (mapillary, 2022-11): hedges, palms and grass on the park side of the street at 29.3707,47.9932; hedges and palms round 29.3889,48.0017. How far each lawn reaches was drawn along the roads and paths of the map. */
const LAWNS = [
  // Al Shaheed Park: the map has its paths, ponds and museums, but no outline. East and west of Al Shaab Gate
  [[1612, 172], [1640, 138], [1668, 142], [1700, 182], [1743, 226], [1762, 264], [1768, 330], [1764, 420], [1753, 500], [1724, 640], [1666, 806], [1604, 911], [1551, 996], [1496, 1058], [1447, 1113], [1422, 1123], [1312, 1030], [1310, 978], [1354, 922], [1432, 842], [1480, 787], [1507, 717], [1537, 692], [1562, 622], [1597, 577], [1602, 450], [1606, 330]],
  [[1205, 1128], [1235, 1133], [1328, 1206], [1320, 1238], [1238, 1328], [1128, 1417], [1008, 1477], [940, 1516], [907, 1502], [873, 1440], [868, 1390], [902, 1352], [987, 1292], [1107, 1202], [1182, 1142]],
  // Between the car park of the Kuwait Towers and the shore
  [[2440, -1478], [2520, -1478], [2490, -1440], [2450, -1400]], [[2462, -1385], [2500, -1405], [2550, -1395], [2562, -1350], [2490, -1275], [2470, -1300]],
  // Along the sea side of Arabian Gulf Street, north and east
  [[1420, -1716], [1530, -1722], [1530, -1692], [1420, -1688]], [[1660, -1722], [1840, -1724], [1840, -1712], [1660, -1710]], [[1890, -1696], [2100, -1700], [2100, -1712], [1890, -1710]], [[2476, -1240], [2496, -1232], [2504, -1050], [2488, -1050]], [[2496, -905], [2512, -900], [2536, -745], [2524, -745]],
];
/** Dense planting: the belt of shrubs and palms between Al Shaheed Park and the street before Al Tijaria Tower. */
const GROVES = [[[1312, 1030], [1310, 978], [1354, 922], [1432, 842], [1480, 787], [1490, 795], [1442, 852], [1366, 931], [1324, 984], [1326, 1024]], [[1507, 717], [1537, 692], [1548, 700], [1520, 724], [1494, 790], [1482, 784]], [[905, 1354], [987, 1296], [1107, 1206], [1182, 1146], [1190, 1156], [1114, 1218], [994, 1308], [914, 1364]]];
/** Rows of date palms: the walk behind the east beach. */
const ROWS = [[[2500, -1235], [2508, -1060]], [[2516, -940], [2540, -770]]];
/** Two breakwaters run out of the map at x 2880, which would draw them to the horizon like the cape: water across their ends. */
const ENDS = [[[2868, -408], [2904, -408], [2904, -192], [2868, -192]]];
const GONE = new Set([
  24849764, 24849765, 24849766, 24849767, 24849768, 24849769, 24849770, 24849771, // the Aquapark and its pools: pulled down according to a local paper, see landmarks-a-towers.js
  265610316, // a lane that the map draws through the middle of the mosque 378054871
]), CUT = { 265610288: 1491799701, 265610331: 1227406063 }; // lanes drawn through a house: the piece inside is left out
{ const osm = path.join(RAW, 'osm.json'), map = path.join(RAW, 'osm-map.json'); let raw = JSON.parse(await readFile(osm)); if (raw.changed) raw = JSON.parse(await readFile(map)); else await writeFile(map, JSON.stringify(raw)); // a fresh download is put aside
  const P = projector(HOME.lat, HOME.lon), ll = ([x, z]) => { const [kx] = P({ lat: HOME.lat, lon: HOME.lon + 1 }); return { lat: HOME.lat - z / 111320, lon: HOME.lon + x / kx }; }, ring = (e) => (e.geometry || []).filter(Boolean).map(P), rings = (e) => e.type === 'relation' ? stitchRings(e.members.filter((m) => m.geometry && (m.role || 'outer') === 'outer').map((m) => m.geometry.filter(Boolean).map(P))) : e.type === 'way' ? [ring(e)] : [];
  let id = 90000000000; const way = (pts, tags, close = true) => { const g = (close ? [...pts, pts[0]] : pts).map(ll), first = id; id += 1000; return { type: 'way', id: first, tags, nodes: g.map((_, i) => first + 1 + i % pts.length), geometry: g }; }, by = new Map(raw.elements.map((e) => [e.id, e])), park = ring(by.get(24849764)), out = [];
  for (const e of raw.elements) { if (GONE.has(e.id) || e.tags.man_made === 'pipeline' /* on the sea bed: it would make a square of land out of every piece of sea it crosses */ || (e.type === 'way' && ROAD[e.tags.highway]?.[1] === 0 && ring(e).every((p) => inRing(...p, park)))) continue;
    if (!CUT[e.id]) { out.push(e); continue; } const house = ring(by.get(CUT[e.id])), pts = ring(e), inHouse = (x, z) => [0, 1, 2, 3, 4, 5, 6, 7].some((a) => inRing(x + 2.5 * Math.cos(a * 0.785), z + 2.5 * Math.sin(a * 0.785), house)); let run = [], ids = [], last = null;
    const end = () => { if (last) { run.push(last); ids.push(null); } if (run.length > 1) { const w = way(run, e.tags, false); w.nodes = w.nodes.map((n, i) => ids[i] ?? n); out.push(w); } run = []; ids = []; last = null; }; // points of the map keep their numbers, or the lane would hang on no other
    pts.forEach((p, i) => { const q = pts[i + 1] || p, n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]))); for (let k = 0; k < n; k++) { const c = [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]; if (inHouse(...c)) end(); else if (!k || !run.length) { run.push(c); ids.push(k ? null : e.nodes[i]); last = null; } else last = c; } last = i === pts.length - 1 ? null : last; }); end(); }
  for (const l of LAWNS) out.push(way(l, { landuse: 'grass' })); for (const l of GROVES) out.push(way(l, { natural: 'wood' })); for (const l of ROWS) out.push(way(l, { natural: 'tree_row' }, false)); for (const l of ENDS) out.push(way(l, { natural: 'water' }));
  for (const l of empty(out, rings)) out.push(way(l, { natural: 'sand' }));
  await writeFile(osm, JSON.stringify({ ...raw, changed: true, elements: out })); }
/** Big empty plots are bare sand; the ground between the houses, the forecourts and the islands of the junctions are paved (`yards` in public/cities/kuwait/streets.js). So the plots have to be marked: land far from streets, houses and everything the map knows. */
function empty(all, rings) {
  const G = 7, [X0, Z1] = at(BOX.s, BOX.w), [X1, Z0] = at(BOX.n, BOX.e), W = Math.ceil((X1 - X0) / G), D = Math.ceil((Z1 - Z0) / G), full = new Uint8Array(W * D), P = projector(HOME.lat, HOME.lon), lim = (v, n) => Math.max(0, Math.min(n - 1, v));
  const line = (a, b, r, v = 1) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1; if (Math.min(a[0], b[0]) - r > X1 || Math.max(a[0], b[0]) + r < X0 || Math.min(a[1], b[1]) - r > Z1 || Math.max(a[1], b[1]) + r < Z0) return; for (let j = lim(Math.floor((Math.min(a[1], b[1]) - r - Z0) / G), D); j <= lim(Math.ceil((Math.max(a[1], b[1]) + r - Z0) / G), D); j++) for (let i = lim(Math.floor((Math.min(a[0], b[0]) - r - X0) / G), W); i <= lim(Math.ceil((Math.max(a[0], b[0]) + r - X0) / G), W); i++) { const x = X0 + i * G - a[0], z = Z0 + j * G - a[1], t = Math.max(0, Math.min(1, (x * dx + z * dz) / L)); if (Math.hypot(x - dx * t, z - dz * t) < r) full[j * W + i] = v; } };
  const shape = (r, pad) => { r.forEach((p, i) => line(p, r[(i + 1) % r.length], pad)); const xs = r.map((p) => p[0]), zs = r.map((p) => p[1]); for (let j = lim(Math.floor((Math.min(...zs) - Z0) / G), D); j <= lim(Math.ceil((Math.max(...zs) - Z0) / G), D); j++) for (let i = lim(Math.floor((Math.min(...xs) - X0) / G), W); i <= lim(Math.ceil((Math.max(...xs) - X0) / G), W); i++) if (inRing(X0 + i * G, Z0 + j * G, r)) full[j * W + i] = 1; };
  for (const e of all) if (e.tags.natural === 'coastline') { const g = e.geometry.filter(Boolean).map(P); for (let i = 1; i < g.length; i++) line(g[i - 1], g[i], 32, 2); } // 2: the shore, a dam for the flood below
  { const todo = []; for (const p of [[-1500, -1500], [0, -1700], [2850, -1500], [2850, -600], [350, -1370], [0, -1100], [-1330, 260]]) { const k = lim(Math.round((p[1] - Z0) / G), D) * W + lim(Math.round((p[0] - X0) / G), W); if (!full[k]) { full[k] = 1; todo.push(k); } } while (todo.length) { const k = todo.pop(), i = k % W; for (const [m, ok] of [[k - 1, i > 0], [k + 1, i < W - 1], [k - W, k >= W], [k + W, k < W * (D - 1)]]) if (ok && !full[m]) { full[m] = 1; todo.push(m); } } }
  for (const e of all) { const t = e.tags; if (e.type === 'node' || t.natural === 'coastline') continue;
    if (e.type === 'way' && ROAD[t.highway] && t.area !== 'yes') { const [w, d] = ROAD[t.highway], g = e.geometry.filter(Boolean).map(P), pad = !d ? 3 : (d ? carriageway(t.highway, w, parseInt(t.lanes) || 0, t.oneway === 'yes') : w) / 2 + (t.highway === 'service' ? 5 : 9); for (let i = 1; i < g.length; i++) line(g[i - 1], g[i], pad); continue; }
    const house = (t.building && t.building !== 'no'), known = house || t.amenity || t.leisure || /^(grass|recreation_ground|cemetery|construction|brownfield|industrial|military)$/.test(t.landuse) || /^(water|wood|beach|sand|scrub)$/.test(t.natural) || t.place === 'square' || t.highway === 'pedestrian'; if (!known) continue;
    for (const r of rings(e)) if (r.length > 2 && !(!house && r.some((p, i) => Math.hypot(p[0] - r[(i + 1) % r.length][0], p[1] - r[(i + 1) % r.length][1]) > 1500))) shape(r, house ? 13 : 5); }
  for (const [x, z, r] of [[-560, -560, 270], [-1090, -230, 230], [2470, -1540, 130]]) line([x, z], [x + 1, z], r); // the grounds of Seif Palace, the ministry beside it and the Kuwait Towers are gardens and paving
  const near = (m, v) => { const o = new Uint8Array(m); for (let j = 1; j < D - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; if (m[k] !== v && [-1, 1, -W, W].some((q) => m[k + q] === v)) o[k] = v; } return o; }; let m = full.map((v) => (v ? 0 : 1)); for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) if (!i || !j || i > W - 2 || j > D - 2) m[j * W + i] = 0; m = near(m, 0); m = near(m, 1); // slivers go
  const seen = new Uint8Array(W * D), loops = []; for (let k0 = 0; k0 < m.length; k0++) { if (!m[k0] || seen[k0]) continue; const part = new Set([k0]), todo = [k0]; seen[k0] = 1; while (todo.length) { const k = todo.pop(); for (const q of [-1, 1, -W, W]) if (m[k + q] && !seen[k + q]) { seen[k + q] = 1; part.add(k + q); todo.push(k + q); } } if (part.size * G * G < 3000) continue;
    // Walk round its outer edge along the borders of the cells, then drop points on a straight line and round the steps off. A hole is filled: what lies in it is smaller and drawn on top.
    const next = new Map(), n = W + 1; for (const k of part) { const i = k % W, j = (k - i) / W, c = j * n + i; for (const [q, a, b] of [[-W, c, c + 1], [1, c + 1, c + 1 + n], [W, c + 1 + n, c + n], [-1, c + n, c]]) if (!part.has(k + q)) next.set(a * 4 + (q === -W ? 0 : q === 1 ? 1 : q === W ? 2 : 3), b); }
    const start = Math.min(...[...next.keys()].filter((a) => a % 4 === 0)); let a = start, l = []; do { l.push(a >> 2); const b = next.get(a), dir = a % 4; a = [1, 0, 3].map((t) => b * 4 + (dir + t) % 4).find((q) => next.has(q)); } while (a !== start && l.length < 1e5);
    let p = l.map((c) => [X0 + (c % n - 0.5) * G, Z0 + (Math.floor(c / n) - 0.5) * G]); p = p.map((_, i) => [-2, -1, 0, 1, 2].reduce((s, q) => { const v = p[(i + q + p.length) % p.length]; return [s[0] + v[0] / 5, s[1] + v[1] / 5]; }, [0, 0])); const thin = (o, tol) => { if (o.length < 3) return o; const a = o[0], b = o.at(-1), L = Math.hypot(b[0] - a[0], b[1] - a[1]); let w = 0, at = 0; o.forEach((c, i) => { const d = L < 0.01 ? Math.hypot(c[0] - a[0], c[1] - a[1]) : Math.abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / L; if (d > w) { w = d; at = i; } }); return w < tol ? [a, b] : [...thin(o.slice(0, at + 1), tol).slice(0, -1), ...thin(o.slice(at), tol)]; }; p = thin([...p, p[0]], 2).slice(0, -1); if (p.length > 3) loops.push(p.map((c) => c.map((v) => +v.toFixed(1)))); }
  console.log('empty plots', loops.length); return loops;
}

// The land rises evenly from the shore to some 15 m at the first ring road.
export const ground = { reach: 420, share: 0.25, top: 18, low: 2 }, steepest = 0.05;
/** The old dhow harbour is mapped as plain water. The ponds of the green belt lie above the sea. */
export const water = { min: 4000, ponds: new Set([543577110, 982574953, 982574954]) };
/** Al Shaheed Park has gentle grass mounds between its paths. How high is a guess, so they stay low: [x, z, metres round it, height]. Clear of the ponds, the museums and the streets. */
const MOUNDS = [[1672, 260, 34, 2.2], [1630, 380, 34, 2.4], [1722, 440, 30, 2], [1612, 700, 34, 2.4], [1480, 860, 38, 2.8], [1410, 900, 40, 2.6], [1552, 940, 34, 2.4], [1440, 1010, 30, 1.8], [1240, 1290, 40, 2.8], [1120, 1330, 38, 2.4], [1270, 1190, 34, 2.4], [1010, 1330, 30, 1.8]];
export const patches = [beaches(), { at: (x, z, h) => MOUNDS.reduce((s, [a, b, r, up]) => { const d = Math.hypot(x - a, z - b) / r; return d < 1 ? s + up * (0.5 + 0.5 * Math.cos(Math.PI * d)) : s; }, h) }]; // later ones win
