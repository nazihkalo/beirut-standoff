// Real business names from Overture Maps (free, open data). Overture publishes plain files, so
// DuckDB reads only the rows near the address, straight from the files.
import { mkdir } from 'node:fs/promises';
import { readCache, writeCache } from './fetchkit.mjs';
import path from 'node:path';

const MIN_CONFIDENCE = 0.6; // below this, many entries are closed, moved or run from someone's home
const PILE = 25; // this many businesses on one exact point means "somewhere in the city", not a real address

async function latestRelease() {
  const r = await fetch('https://stac.overturemaps.org/catalog.json', { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error('release list: HTTP ' + r.status);
  const id = (await r.json()).latest; // old releases are deleted after a while, so always ask
  if (!/^\d{4}-\d\d-\d\d\.\d+$/.test(id)) throw new Error('unexpected release name');
  return id;
}

/** Keep businesses that are open, likely real, and placed at an actual address. */
export function usable(rows) {
  const at = (r) => r.lon.toFixed(5) + ',' + r.lat.toFixed(5), pile = new Map();
  for (const r of rows) pile.set(at(r), (pile.get(at(r)) || 0) + 1);
  return rows.filter((r) => r.name && r.confidence >= MIN_CONFIDENCE && !/closed/.test(r.status || '') && pile.get(at(r)) < PILE)
    .map(({ name, group, type, lat, lon, confidence }) => ({ name, group, type, lat, lon, confidence }));
}

export async function shopsNear(lat, lon, radius, cache) {
  const file = path.join(cache, `shops1_${lat.toFixed(4)}_${lon.toFixed(4)}.json`);
  const cached = await readCache(file); if (cached) return cached;
  await mkdir(cache, { recursive: true });
  const { DuckDBInstance } = await import('@duckdb/node-api'), release = await latestRelease();
  const db = await DuckDBInstance.create(':memory:', { extension_directory: path.join(cache, 'duckdb') }), c = await db.connect();
  const dLat = radius / 111320, dLon = dLat / Math.cos(lat * Math.PI / 180);
  try {
    await c.run("INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2';");
    const rows = (await c.runAndReadAll(`
      SELECT names.primary AS name, taxonomy.hierarchy[1] AS "group", basic_category AS type, confidence, operating_status AS status,
             bbox.xmin::DOUBLE AS lon, bbox.ymin::DOUBLE AS lat
      FROM read_parquet('s3://overturemaps-us-west-2/release/${release}/theme=places/type=place/*')
      WHERE bbox.xmin BETWEEN ${lon - dLon} AND ${lon + dLon} AND bbox.ymin BETWEEN ${lat - dLat} AND ${lat + dLat}`)).getRowObjectsJson();
    const text = JSON.stringify(usable(rows));
    await writeCache(file, text);
    return text;
  } finally { c.closeSync(); db.closeSync(); }
}
