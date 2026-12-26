// Copies the maps saved on this computer into the online store, so those places load even when the free map servers are down.
// Usage: node cloudflare/seed.mjs [--local]
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { completeMap, mapKey, KEEP } from '../sources.mjs';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url))), cache = process.env.MAP_CACHE || path.join(root, '.cache'), list = [];
for (const f of await readdir(cache)) {
  const m = /^v2_(-?[\d.]+)_(-?[\d.]+)\.json$/.exec(f); if (!m) continue;
  const bytes = await readFile(path.join(cache, f)); if (completeMap(bytes)) list.push({ key: await mapKey(+m[1], +m[2]), value: bytes.toString('utf8'), expiration_ttl: KEEP });
}
const dir = await mkdtemp(path.join(tmpdir(), 'maps-')), file = path.join(dir, 'maps.json');
try {
  await writeFile(file, JSON.stringify(list));
  const r = spawnSync('npx', ['wrangler@4', 'kv', 'bulk', 'put', file, '--binding', 'MAPS', process.argv.includes('--local') ? '--local' : '--remote'], { cwd: root, stdio: 'inherit' });
  if (r.status) process.exitCode = 1; else console.log(`${list.length} maps copied`);
} finally { await rm(dir, { recursive: true, force: true }); }
