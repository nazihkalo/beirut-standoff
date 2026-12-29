// Real street photos from Mapillary. The token stays on this server: it is never sent to the page, logged,
// or put into the environment (which the mission writer's process would inherit).
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import path from 'node:path';
import { photoCellPath, isPhotoHost } from './sources.mjs';
import { fileURLToPath } from 'node:url';

/** Photo details for one square of the map. The page asks for all squares and sorts them itself. */
export const photoCell = (lat, lon, i) => ask(photoCellPath(lat, lon, i));

const HERE = path.dirname(fileURLToPath(import.meta.url)), API = 'https://graph.mapillary.com';
function token() {
  if (process.env.MAPILLARY_ACCESS_TOKEN) return process.env.MAPILLARY_ACCESS_TOKEN; // node --env-file=... server.mjs
  for (const dir of [HERE, path.dirname(HERE)]) {
    try { const t = parseEnv(readFileSync(path.join(dir, '.env'), 'utf8')).MAPILLARY_ACCESS_TOKEN; if (t) return t; } catch { /* no file here */ }
  }
  return null;
}
async function ask(url) {
  const t = token(); if (!t) throw new Error('no MAPILLARY_ACCESS_TOKEN in .env');
  const r = await fetch(API + url, { headers: { Authorization: 'OAuth ' + t }, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error('Mapillary: HTTP ' + r.status);
  return r.json();
}

export async function photoFile(id) {
  const d = await ask(`/${id}?fields=thumb_2048_url`), url = new URL(d.thumb_2048_url); // links expire, so ask each time
  if (!isPhotoHost(url)) throw new Error('unexpected photo host');
  const r = await fetch(url, { signal: AbortSignal.timeout(20000) }), type = r.headers.get('content-type') || '';
  if (!r.ok || !type.startsWith('image/')) throw new Error('photo: HTTP ' + r.status);
  return { type, data: Buffer.from(await r.arrayBuffer()) };
}
