// Collects everything Cloudflare serves for one site: node cloudflare/build.mjs [beirut|mishwar] [--live]. --live refuses a site that has no address.
import { createHash } from 'node:crypto';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CARDS, cardFile } from '../public/share.js';
import { CITIES } from '../public/cities/index.js';
import { SITES } from './sites.mjs';
const which = process.argv.slice(2).find((a) => !a.startsWith('-')) || 'beirut', S = SITES[which]; if (!S) throw new Error(`No site ${which}. There are: ${Object.keys(SITES).join(', ')}`);
if (process.argv.includes('--live') && !S.home) throw new Error(`${S.name} has no address yet. Fill in cloudflare/sites.mjs and its wrangler file first.`);
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(here), out = path.join(here, S.out), three = path.join(root, 'node_modules/three');
const site = process.env.SITE || S.home || '', beirut = S.standoff; // link previews need the full address
await rm(out, { recursive: true, force: true });
await cp(path.join(root, 'public'), out, { recursive: true, filter: (f) => !path.basename(f).startsWith('.') });
await rm(path.join(out, 'cities/README.md'));
await cp(path.join(here, 'shops'), path.join(out, 'shops'), { recursive: true });
await writeFile(path.join(out, 'site.js'), `export const SITE = ${JSON.stringify({ id: S.id, name: S.name, home: site || 'https://beirutstandoff.app', hosts: S.hosts, stats: S.stats, cities: S.cities, standoff: S.standoff, arabic: S.arabic })};\n`);
// What this site does not show stays off it. Beirut's own files always go along, because the engine leans on them.
for (const c of Object.values(CITIES)) if (c.id !== 'beirut' && !S.cities.includes(c.id)) for (const f of [`cities/${c.id}`, c.data]) await rm(path.join(out, f), { recursive: true });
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
if (!beirut) {
  const title = `<title>${S.name}</title>`, was = page.match(/<meta name="description" content="([^"]*)">/)[1]; swap('<title>Beirut Standoff</title>', title); page = page.replaceAll(was, S.about); swap('<meta property="og:title" content="Beirut Standoff">', `<meta property="og:title" content="${S.name}">`);
  page = page.replace(/\n<script>\/\* the first landmark[^\n]*/, ''); swap('href="assets/ui/title.webp"', 'href="/assets/ui/region.jpg"'); swap('<body>', '<body class="elsewhere region">'); swap('<h1>Beirut <br>Standoff</h1>', `<h1>${S.name}</h1>`); swap('Take a side in a street standoff. Or take the whole city.', 'Pick a city, take any car and go for a drive.');
  swap('<button id="s-credits"', '<a href="https://beirutstandoff.app" target="_blank" rel="noopener">Play Beirut Standoff</a> <button id="s-credits"');
  page = page.replace('/assets/ui/share.jpg?v=2', `/assets/ui/share-${S.id}.jpg`);
  const own = page.match(/\n *<p>If you share the game, open Friends,[^\n]*/)[0]; swap(own, ''); swap('Apart from a profile for friends, nothing else', 'Nothing else'); // profiles and friends are on Beirut Standoff only
}
if (site && !beirut) swap(`content="/assets/ui/share-${S.id}.jpg"`, `content="${site}/assets/ui/share-${S.id}.jpg"><meta property="og:url" content="${site}/"><link rel="canonical" href="${site}/"`); else if (site) swap('content="/assets/ui/share.jpg?v=2"', `content="${site}/assets/ui/share.jpg?v=2"><meta property="og:url" content="${site}/"><link rel="canonical" href="${site}/"`);
swap('Some missions are written by Claude.', '');
swap('<section id="today"', '<section id="today" data-live');
// The page and the code carry the same version, see public/fresh.js.
const sum = createHash('sha256').update(page); for (const f of (await readdir(out, { recursive: true })).filter((f) => /\.(js|css|json)$/.test(f)).sort()) sum.update(f).update(await readFile(path.join(out, f)));
const build = sum.digest('hex').slice(0, 12), fresh = await readFile(path.join(out, 'fresh.js'), 'utf8'); if (!fresh.includes("BUILD = 'dev'")) throw new Error('fresh.js no longer has its version');
swap('<html lang="en"', `<html lang="en" data-build="${build}"`); await writeFile(path.join(out, 'fresh.js'), fresh.replace("BUILD = 'dev'", `BUILD = '${build}'`)); await writeFile(path.join(out, 'version.txt'), build);
await writeFile(path.join(out, 'index.html'), page);
// One small page per share picture: chat apps read the picture from it, people are sent on to the game.
// Without Beirut there are neither its share pictures nor the ad shop.
if (!beirut) for (const f of ['players.html', 'players.js']) await rm(path.join(out, f)); if (beirut) await mkdir(path.join(out, 'c')); else for (const f of ['index', 'my', 'review']) await rm(path.join(out, 'ads', f + '.html')); const about = page.match(/<meta name="description" content="[^"]*">/)[0], esc = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
if (beirut) for (const c of CARDS.slice(1)) await writeFile(path.join(out, 'c', c.id + '.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Beirut Standoff</title>${about}<meta property="og:title" content="Beirut Standoff"><meta property="og:description" content="${esc(c.line)}"><meta property="og:type" content="website"><meta property="og:url" content="${site}/c/${c.id}"><meta property="og:image" content="${site}${cardFile(c.id)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(c.name)}"><meta name="twitter:card" content="summary_large_image"><script>location.replace('/' + location.search)</script></head><body><a href="/">Play Beirut Standoff</a></body></html>`);
// Cloudflare compresses only some file types; served as wasm, the 9.8 MB of people shrinks to 6.3 MB.
await writeFile(path.join(out, '_headers'), '/*\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n  Referrer-Policy: strict-origin-when-cross-origin\n\n/assets/*.bin\n  Content-Type: application/wasm\n\nhttps://:sub.nazihkalo.workers.dev/*\n  X-Robots-Tag: noindex\n');
console.log('Built', S.name, 'in', path.relative(root, out));
