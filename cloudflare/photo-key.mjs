// Stores the Mapillary token from .env as an encrypted secret of the online game, without showing it.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { parseEnv } from 'node:util';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url))); let key = '';
for (const dir of [root, path.dirname(root)]) { try { key ||= parseEnv(readFileSync(path.join(dir, '.env'), 'utf8')).MAPILLARY_ACCESS_TOKEN || ''; } catch { /* no file here */ } }
if (!key) { console.error('No MAPILLARY_ACCESS_TOKEN in .env'); process.exit(1); }
process.exit(spawnSync('npx', ['wrangler@4', 'secret', 'put', 'MAPILLARY_ACCESS_TOKEN'], { cwd: root, input: key, stdio: ['pipe', 'inherit', 'inherit'] }).status ?? 1);
