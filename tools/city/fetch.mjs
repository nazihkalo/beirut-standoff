// Downloads the raw material for a city: OpenStreetMap, Overture business names, building outlines that OpenStreetMap lacks (new cities only) and
// ground heights (Terrain Tiles on AWS). Everything lands in .cache/<city>, so it is fetched only once. Then run bake.mjs.
//   node tools/city/fetch.mjs --city dubai
// Beirut's map came from Geofabrik's extract of Lebanon. The other cities use the Overpass server: a small box, asked for once.
import { writeFile, mkdir, access } from 'node:fs/promises';
import path from 'node:path';
import { DuckDBInstance } from '@duckdb/node-api';
import { usable } from '../../shops.mjs';
import { BOX, CITY, RAW } from './area.mjs';

const OUT = RAW, PBF = path.join(OUT, 'lebanon.osm.pbf'); await mkdir(OUT, { recursive: true });
const has = (f) => access(f).then(() => true, () => false);
const c = await (await DuckDBInstance.create(':memory:', { extension_directory: '.cache/duckdb' })).connect(); await c.run("INSTALL httpfs; LOAD httpfs; INSTALL spatial; LOAD spatial; SET s3_region='us-west-2';");
/** Fetches gently: three tries, waiting longer each time. */
const get = async (u, o) => { for (let n = 1; ; n++) { const r = await fetch(u, { ...o, signal: AbortSignal.timeout(200000) }).catch((e) => ({ ok: false, status: e.message })); if (r.ok) return r; if (n > 2 || r.status === 404) throw new Error(`${new URL(u).host}: ${r.status}`); await new Promise((q) => setTimeout(q, n * 20000)); } };
const rows = async (q) => (await c.runAndReadAll(q)).getRowObjectsJson();

if (CITY.id !== 'beirut' && !await has(path.join(OUT, 'osm.json'))) {
  const query = `[out:json][timeout:180];(nwr(${[BOX.s, BOX.w, BOX.n, BOX.e].join()}););out body geom;`, got = await (await get('https://overpass-api.de/api/interpreter', { method: 'POST', headers: { 'User-Agent': 'map-tools/1.0' }, body: new URLSearchParams({ data: query }) })).json(); if (got.remark) throw new Error('Overpass: ' + got.remark);
  await writeFile(path.join(OUT, 'osm.json'), JSON.stringify({ made: got.osm3s?.timestamp_osm_base, elements: got.elements.filter((e) => e.tags) }));
}
if (CITY.id === 'beirut' && !await has(path.join(OUT, 'osm.json'))) {
  if (!await has(PBF)) { const r = await fetch('https://download.geofabrik.de/asia/lebanon-latest.osm.pbf'); if (!r.ok) throw new Error('Geofabrik ' + r.status); await writeFile(PBF, Buffer.from(await r.arrayBuffer())); }
  const M = 0.004, src = `ST_ReadOSM('${PBF}')`, tags = (l) => Object.fromEntries((l || []).map((t) => [t.key, t.value]));
  await c.run(`CREATE TABLE n AS SELECT id, lat, lon, tags FROM ${src} WHERE kind = 'node' AND lat BETWEEN ${BOX.s - M} AND ${BOX.n + M} AND lon BETWEEN ${BOX.w - M} AND ${BOX.e + M}`);
  await c.run(`CREATE TABLE w AS SELECT id, tags, refs FROM ${src} WHERE kind = 'way'`);
  await c.run('CREATE TABLE inbox AS SELECT DISTINCT w.id FROM (SELECT id, unnest(refs) AS r FROM w) w JOIN n ON n.id = w.r');
  await c.run(`CREATE TABLE rel AS SELECT * FROM ${src} WHERE kind = 'relation' AND (tags['type'] = 'multipolygon' OR tags['building'] IS NOT NULL)`);
  await c.run("CREATE TABLE m AS SELECT id, unnest(refs) AS r, unnest(ref_types) AS t, unnest(ref_roles) AS role FROM rel");
  await c.run("CREATE TABLE goodrel AS SELECT DISTINCT m.id FROM m JOIN inbox ON m.r = inbox.id WHERE m.t = 'way'");
  await c.run("CREATE TABLE need AS SELECT id FROM inbox UNION SELECT r FROM m JOIN goodrel USING (id) WHERE t = 'way'");
  await c.run(`CREATE TABLE pts AS SELECT id, lat, lon FROM ${src} WHERE kind = 'node' AND id IN (SELECT unnest(refs) FROM w JOIN need USING (id))`);
  const at = new Map((await rows('SELECT id, lat, lon FROM pts')).map((r) => [String(r.id), { lat: +r.lat, lon: +r.lon }]));
  const ways = new Map((await rows('SELECT id, tags, refs FROM w JOIN need USING (id)')).map((r) => [String(r.id), r])), inside = new Set((await rows('SELECT id FROM inbox')).map((r) => String(r.id)));
  const geom = (w) => w.refs.map((r) => at.get(String(r)) || null), elements = [];
  for (const [id, w] of ways) if (inside.has(id) && w.tags?.length) elements.push({ type: 'way', id: +id, tags: tags(w.tags), nodes: w.refs.map(Number), geometry: geom(w) });
  const members = new Map(); for (const q of await rows("SELECT m.id, r, role FROM m JOIN goodrel USING (id) WHERE t = 'way'")) { const l = members.get(q.id) || []; l.push(q); members.set(q.id, l); }
  for (const r of await rows('SELECT rel.id, tags FROM rel JOIN goodrel USING (id)')) elements.push({ type: 'relation', id: +r.id, tags: tags(r.tags), members: members.get(r.id).filter((q) => ways.has(String(q.r))).map((q) => ({ type: 'way', role: q.role, geometry: geom(ways.get(String(q.r))) })) });
  for (const n of await rows('SELECT * FROM n WHERE tags IS NOT NULL AND len(map_keys(tags)) > 0')) elements.push({ type: 'node', id: +n.id, lat: +n.lat, lon: +n.lon, tags: tags(n.tags) });
  await writeFile(path.join(OUT, 'osm.json'), JSON.stringify({ elements })); console.log('osm', elements.length);
}
// Overture lists what area each of its files covers, so only the one or two that touch the box are opened: reading all of them takes minutes.
let release = null; const files = async (kind) => { release ||= (await (await get('https://stac.overturemaps.org/catalog.json')).json()).latest; if (!/^\d{4}-\d\d-\d\d\.\d+$/.test(release)) throw new Error('unexpected release name');
  const list = await (await get(`https://stac.overturemaps.org/${release}/${kind}/collection.json`)).json(), boxes = list.extent.spatial.bbox.slice(1), items = list.links.filter((l) => l.rel === 'item'); if (boxes.length !== items.length) throw new Error('unexpected list of files');
  const out = []; for (const [i, [w, s, e, n]] of boxes.entries()) if (w <= BOX.e && e >= BOX.w && s <= BOX.n && n >= BOX.s) { const u = (await (await get(items[i].href)).json()).assets.aws.alternate.s3.href; if (!u.startsWith('s3://overturemaps-us-west-2/')) throw new Error('unexpected file ' + u); out.push(`'${u}'`); } if (!out.length) throw new Error('no file covers the box'); return `read_parquet([${out.join()}])`; };
const inBox = `bbox.xmin BETWEEN ${BOX.w} AND ${BOX.e} AND bbox.ymin BETWEEN ${BOX.s} AND ${BOX.n}`;
if (!await has(path.join(OUT, 'shops.json'))) {
  await writeFile(path.join(OUT, 'shops.json'), JSON.stringify(usable(await rows(`SELECT names.primary AS name, taxonomy.hierarchy[1] AS "group", basic_category AS type, confidence, operating_status AS status, bbox.xmin::DOUBLE AS lon, bbox.ymin::DOUBLE AS lat
    FROM ${await files('places/place')} WHERE ${inBox}`)))); console.log('shops');
}
// Outlines traced by machine from satellite pictures (Microsoft, Google, Esri). bake.mjs takes only those that stand on empty ground.
if (CITY.id !== 'beirut' && !await has(path.join(OUT, 'buildings.json'))) {
  const list = await rows(`SELECT id, height, num_floors AS floors, class AS kind, names.primary AS name, sources[1].dataset AS source, sources[1].confidence AS confidence, ST_AsGeoJSON(geometry) AS shape FROM ${await files('buildings/building')} WHERE ${inBox} AND sources[1].dataset <> 'OpenStreetMap'`);
  await writeFile(path.join(OUT, 'buildings.json'), JSON.stringify(list.map((b) => ({ ...b, shape: JSON.parse(b.shape).coordinates })))); console.log('outlines', list.length);
}
const Z = 13, X = (lon) => Math.floor((lon + 180) / 360 * 2 ** Z), Y = (lat) => Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * 2 ** Z); // about 16 m a pixel
for (let x = X(BOX.w - 0.01); x <= X(BOX.e + 0.01); x++) for (let y = Y(BOX.n + 0.01); y <= Y(BOX.s - 0.01); y++) {
  const f = path.join(OUT, `dem_${Z}_${x}_${y}.png`); if (await has(f)) continue;
  const r = await get(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${x}/${y}.png`); await writeFile(f, Buffer.from(await r.arrayBuffer()));
}
