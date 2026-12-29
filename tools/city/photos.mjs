// Real street photos near a spot, to compare with the game: node tools/city/photos.mjs <empty folder> 33.8903,35.4735 [metres 60] [how many 6]
// From Mapillary (CC BY-SA). For looking at only: never put them in the game. The key is read from .env and never printed.
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
const [out, place, r = 60, n = 6] = process.argv.slice(2), [lat, lon] = place.split(',').map(Number); let key = process.env.MAPILLARY_ACCESS_TOKEN;
for (let d = process.cwd(); !key && d !== '/'; d = path.dirname(d)) if (existsSync(path.join(d, '.env'))) key = /^MAPILLARY_ACCESS_TOKEN=["']?([^"'\n]+)/m.exec(readFileSync(path.join(d, '.env'), 'utf8'))?.[1];
if (!key) throw new Error('No Mapillary key in .env'); const a = r / 111320, b = a / Math.cos(lat * Math.PI / 180);
const res = await fetch('https://graph.mapillary.com/images?' + new URLSearchParams({ fields: 'id,captured_at,compass_angle,geometry,is_pano,creator,thumb_1024_url', bbox: [lon - b, lat - a, lon + b, lat + a].map((v) => v.toFixed(6)).join(), limit: '200' }), { headers: { Authorization: 'OAuth ' + key }, signal: AbortSignal.timeout(20000) }); if (!res.ok) throw new Error('Mapillary ' + res.status);
const all = (await res.json()).data.filter((p) => !p.is_pano).sort((p, q) => q.captured_at - p.captured_at), pick = all.filter((_, i) => i % Math.max(1, Math.floor(all.length / n)) === 0).slice(0, n); await mkdir(out, { recursive: true }); console.log(all.length, 'photos here');
await Promise.all(pick.map(async (p, i) => { const f = path.join(out, `${i}.jpg`), q = await fetch(p.thumb_1024_url, { signal: AbortSignal.timeout(20000) }); if (q.ok) { await writeFile(f, Buffer.from(await q.arrayBuffer())); console.log(f, 'looking', Math.round(p.compass_angle), 'deg', new Date(p.captured_at).toISOString().slice(0, 7), p.geometry.coordinates.map((v) => v.toFixed(5)).reverse().join()); } }));
