// Collects everything Cloudflare serves into cloudflare/dist.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(here), out = path.join(here, 'dist'), three = path.join(root, 'node_modules/three');
const site = process.env.SITE || 'https://beirutstandoff.app'; // link previews need the full address
await rm(out, { recursive: true, force: true });
await cp(path.join(root, 'public'), out, { recursive: true, filter: (f) => !path.basename(f).startsWith('.') });
await cp(path.join(here, 'shops'), path.join(out, 'shops'), { recursive: true });
await mkdir(path.join(out, 'vendor/addons/geometries'), { recursive: true });
for (const f of ['three.module.js', 'three.core.js']) await cp(path.join(three, 'build', f), path.join(out, 'vendor', f));
await cp(path.join(three, 'examples/jsm/geometries/RoundedBoxGeometry.js'), path.join(out, 'vendor/addons/geometries/RoundedBoxGeometry.js'));
await cp(path.join(three, 'LICENSE'), path.join(out, 'vendor/LICENSE.txt'));
const posthog = path.join(root, 'node_modules/posthog-js'); // visitor counts, see public/stats.js
await writeFile(path.join(out, 'vendor/posthog.js'), (await readFile(path.join(posthog, 'dist/module.slim.js'), 'utf8')).replace(/\n\/\/# sourceMappingURL=.*\s*$/, '\n'));
await cp(path.join(posthog, 'LICENSE'), path.join(out, 'vendor/posthog-LICENSE.txt'));
let page = await readFile(path.join(out, 'index.html'), 'utf8');
const swap = (a, b) => { if (!page.includes(a)) throw new Error('index.html no longer says: ' + a); page = page.replace(a, b); };
swap('<span id="s-writer"> Place names in the game go to Claude to write jobs.</span>', '');
if (site) swap('content="/assets/ui/share.jpg"', `content="${site}/assets/ui/share.jpg"><meta property="og:url" content="${site}/"><link rel="canonical" href="${site}/"`);
swap('Some missions are written by Claude.', '');
swap('<section id="today"', '<section id="today" data-live');
await writeFile(path.join(out, 'index.html'), page);
// Cloudflare compresses only some file types; served as wasm, the 9.8 MB of people shrinks to 6.3 MB.
await writeFile(path.join(out, '_headers'), '/*\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n  Referrer-Policy: strict-origin-when-cross-origin\n\n/assets/*.bin\n  Content-Type: application/wasm\n\nhttps://:sub.nazihkalo.workers.dev/*\n  X-Robots-Tag: noindex\n');
console.log('Built', path.relative(root, out));
