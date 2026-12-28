// Downloads the raw material for the wide city: OpenStreetMap (Geofabrik's daily extract of Lebanon), Overture business names and
// ground heights (Terrain Tiles on AWS). Everything lands in .cache/city, so it is fetched only once. Then run bake.mjs.
import { writeFile, mkdir, access } from 'node:fs/promises';
import path from 'node:path';
import { DuckDBInstance } from '@duckdb/node-api';
import { usable } from '../../shops.mjs';
import { BOX } from './area.mjs';

const OUT = path.resolve('.cache/city'), PBF = path.join(OUT, 'lebanon.osm.pbf'); await mkdir(OUT, { recursive: true });
const has = (f) => access(f).then(() => true, () => false);
const c = await (await DuckDBInstance.create(':memory:', { extension_directory: '.cache/duckdb' })).connect(); await c.run("INSTALL httpfs; LOAD httpfs; INSTALL spatial; LOAD spatial; SET s3_region='us-west-2';");
const rows = async (q) => (await c.runAndReadAll(q)).getRowObjectsJson();

if (!await has(path.join(OUT, 'osm.json'))) {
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
if (!await has(path.join(OUT, 'shops.json'))) {
  const rel = (await (await fetch('https://stac.overturemaps.org/catalog.json')).json()).latest; if (!/^\d{4}-\d\d-\d\d\.\d+$/.test(rel)) throw new Error('unexpected release name');
  await writeFile(path.join(OUT, 'shops.json'), JSON.stringify(usable(await rows(`SELECT names.primary AS name, taxonomy.hierarchy[1] AS "group", basic_category AS type, confidence, operating_status AS status, bbox.xmin::DOUBLE AS lon, bbox.ymin::DOUBLE AS lat
    FROM read_parquet('s3://overturemaps-us-west-2/release/${rel}/theme=places/type=place/*') WHERE bbox.xmin BETWEEN ${BOX.w} AND ${BOX.e} AND bbox.ymin BETWEEN ${BOX.s} AND ${BOX.n}`))));
}
const Z = 13, X = (lon) => Math.floor((lon + 180) / 360 * 2 ** Z), Y = (lat) => Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * 2 ** Z); // about 16 m a pixel
for (let x = X(BOX.w - 0.01); x <= X(BOX.e + 0.01); x++) for (let y = Y(BOX.n + 0.01); y <= Y(BOX.s - 0.01); y++) {
  const f = path.join(OUT, `dem_${Z}_${x}_${y}.png`); if (await has(f)) continue;
  const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${x}/${y}.png`); if (!r.ok) throw new Error('heights ' + r.status); await writeFile(f, Buffer.from(await r.arrayBuffer()));
}
