// Looks things up in the raw map. node tools/city/find.mjs [--city dubai] "raouche|corniche"   or   node tools/city/find.mjs 33.8903 35.4703 150   (in quotes or not)
// Prints the map id, the middle in game metres, the footprint in square metres and the tags. Run bake.mjs first: it writes the list.
import { readFile } from 'node:fs/promises';
import { RAW } from './area.mjs';
import { at } from './patches.mjs';
const list = JSON.parse(await readFile(RAW + '/index.json')), [a, b, r] = process.argv.slice(2).flatMap((v, i, l) => /^\s*[\d.]+[\s,]+[\d.]+([\s,]+[\d.]+)?\s*$/.test(v) ? v.trim().split(/[\s,]+/) : [v]); let out;
if (b) { const [x, z] = at(+a, +b); console.log(`centre x=${x.toFixed(0)} z=${z.toFixed(0)}`); out = list.map((q) => ({ ...q, d: Math.round(Math.hypot(q.x - x, q.z - z)) })).filter((q) => q.d < (+r || 80)).sort((p, q) => p.d - q.d); } else { const re = new RegExp(a, 'i'); out = list.filter((q) => re.test(Object.entries(q.tags).filter(([k]) => /name|operator|wikidata|tourism|historic|leisure|amenity/.test(k)).map(([, v]) => v).join(' '))); }
for (const q of out.slice(0, 60)) console.log(JSON.stringify(q)); console.log(out.length, 'found');
