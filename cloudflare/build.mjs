// Collects everything Cloudflare serves into cloudflare/dist.
import { createHash } from 'node:crypto';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CARDS, cardFile } from '../public/share.js';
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
if (site) swap('content="/assets/ui/share.jpg?v=2"', `content="${site}/assets/ui/share.jpg?v=2"><meta property="og:url" content="${site}/"><link rel="canonical" href="${site}/"`);
swap('Some missions are written by Claude.', '');
swap('<section id="today"', '<section id="today" data-live');
// The page and the code carry the same version, see public/fresh.js.
const sum = createHash('sha256').update(page); for (const f of (await readdir(out, { recursive: true })).filter((f) => /\.(js|css|json)$/.test(f)).sort()) sum.update(f).update(await readFile(path.join(out, f)));
const build = sum.digest('hex').slice(0, 12), fresh = await readFile(path.join(out, 'fresh.js'), 'utf8'); if (!fresh.includes("BUILD = 'dev'")) throw new Error('fresh.js no longer has its version');
swap('<html lang="en"', `<html lang="en" data-build="${build}"`); await writeFile(path.join(out, 'fresh.js'), fresh.replace("BUILD = 'dev'", `BUILD = '${build}'`)); await writeFile(path.join(out, 'version.txt'), build);
await writeFile(path.join(out, 'index.html'), page);
// One small page per share picture: chat apps read the picture from it, people are sent on to the game.
await mkdir(path.join(out, 'c')); const about = page.match(/<meta name="description" content="[^"]*">/)[0], esc = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
for (const c of CARDS.slice(1)) await writeFile(path.join(out, 'c', c.id + '.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Beirut Standoff</title>${about}<meta property="og:title" content="Beirut Standoff"><meta property="og:description" content="${esc(c.line)}"><meta property="og:type" content="website"><meta property="og:url" content="${site}/c/${c.id}"><meta property="og:image" content="${site}${cardFile(c.id)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(c.name)}"><meta name="twitter:card" content="summary_large_image"><script>location.replace('/' + location.search)</script></head><body><a href="/">Play Beirut Standoff</a></body></html>`);
// Cloudflare compresses only some file types; served as wasm, the 9.8 MB of people shrinks to 6.3 MB.
await writeFile(path.join(out, '_headers'), '/*\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n  Referrer-Policy: strict-origin-when-cross-origin\n\n/assets/*.bin\n  Content-Type: application/wasm\n\nhttps://:sub.nazihkalo.workers.dev/*\n  X-Robots-Tag: noindex\n');
console.log('Built', path.relative(root, out));
