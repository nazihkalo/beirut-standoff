// Collects everything Cloudflare serves for one site: node cloudflare/build.mjs [beirut|mishwar] [--live]. --live refuses a site that has no address.
import { createHash } from 'node:crypto';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build as bundle, transform } from 'esbuild';
import { CARDS, cardFile } from '../public/share.js';
import { CITIES } from '../public/cities/index.js';
import { SITES } from './sites.mjs';
import { lineTable } from './spots.mjs';
const which = process.argv.slice(2).find((a) => !a.startsWith('-')) || 'beirut', S = SITES[which]; if (!S) throw new Error(`No site ${which}. There are: ${Object.keys(SITES).join(', ')}`);
if (process.argv.includes('--live') && !S.home) throw new Error(`${S.name} has no address yet. Fill in cloudflare/sites.mjs and its wrangler file first.`);
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(here), pub = path.join(root, 'public'), out = path.resolve(process.env.OUT || path.join(here, S.out)) /* the tests build elsewhere */, three = path.join(root, 'node_modules/three'), posthog = path.join(root, 'node_modules/posthog-js');
const site = process.env.SITE || S.home || '', beirut = S.standoff; // link previews need the full address
const read = (f) => readFile(f, 'utf8'), put = async (f, text) => { await mkdir(path.dirname(path.join(out, f)), { recursive: true }); await writeFile(path.join(out, f), text); }, clean = (f) => !path.basename(f).startsWith('.'), id = (...parts) => { const h = createHash('sha256'); for (const p of parts) h.update(p).update('\0'); return h.digest('hex').slice(0, 10); };
await rm(out, { recursive: true, force: true }); await mkdir(path.join(out, 'vendor'), { recursive: true });
await cp(path.join(here, 'shops'), path.join(out, 'shops'), { recursive: true });
await cp(path.join(three, 'LICENSE'), path.join(out, 'vendor/LICENSE.txt')); await cp(path.join(posthog, 'LICENSE'), path.join(out, 'vendor/posthog-LICENSE.txt'));
for (const d of ['cards', 'ui']) await cp(path.join(pub, 'assets', d), path.join(out, 'assets', d), { recursive: true, filter: clean }); // link previews ask for these by a name that stays the same
if (beirut) await cp(path.join(pub, 'assets/ads/share.jpg'), path.join(out, 'assets/ads/share.jpg'));

// Everything under /v/ has an address that changes with what is in it, so browsers keep it for good and never ask again. All the rest is asked for again every time.
// Pictures, models and maps move there folder by folder: assets/mosque/ becomes /v/<id of its files>/assets/mosque/. A change to one folder leaves the others where they are.
const moved = new Map();
/** Moves folders or files that share one id. `text`: what to write instead of what is in public. */
async function keep(paths, text = null) {
  const files = []; for (const p of paths) { if (text !== null) { files.push([p, text]); continue; } const at = path.join(pub, p); if (p.endsWith('/')) for (const e of await readdir(at, { recursive: true, withFileTypes: true })) { const f = path.join(e.parentPath, e.name); if (e.isFile() && clean(f)) files.push([path.relative(pub, f), await readFile(f)]); } else files.push([p, await readFile(at)]); }
  const at = `/v/${id(...files.sort((a, b) => (a[0] < b[0] ? -1 : 1)).flat())}/`; for (const [f, bytes] of files) await put(at + f, bytes); for (const p of paths) moved.set(p, at + p);
}
const folders = async (d) => (await readdir(path.join(pub, d), { withFileTypes: true })).filter((e) => e.isDirectory()).map((e) => e.name), small = await folders('assets-s'), PICS = ['cards', 'start'];
await keep(PICS.map((d) => `assets/${d}/`)); moved.set('assets/', moved.get('assets/start/').replace('start/', '')); // together, because the start page says `/assets/${pic}`
for (const d of await folders('assets')) if (!PICS.includes(d)) await keep([`assets/${d}/`, ...(small.includes(d) ? [`assets-s/${d}/`] : [])]); // together, because asset() in device.js turns one address into the other
const away = Object.values(CITIES).filter((c) => c.id !== 'beirut' && !S.cities.includes(c.id)); // what this site does not show stays off it. Beirut's own files always go along, because the engine leans on them
for (const d of await folders('places')) if (!away.some((c) => c.data === `places/${d}/`)) await keep([`places/${d}/`]);
await keep(['wide/city.pack']); await keep(['wide/far-land.webp', 'wide/far-land-s.webp']); const land = moved.get('wide/far-land.webp').replace('far-land.webp', '');
await keep(['vendor/posthog.js'], (await read(path.join(posthog, 'dist/module.slim.js'))).replace(/\n\/\/# sourceMappingURL=.*\s*$/, '\n')); // visitor counts, see public/stats.js
const names = [...moved.keys()].filter((k) => k !== 'assets/').sort((a, b) => b.length - a.length).map((k) => k.replace('.', '\\.')).join('|'), OURS = new RegExp(`(?<=["'\`(])(?:\\./|/)?(${names}|assets/(?=\\$\\{))`, 'g'), LEFT = /["'`(](?:\.\/|\/)?(?:assets(?:-s)?\/(?!['"])|places\/[\w-]+\/|vendor\/|wide\/[\w-]+\.(?!js))[^"'`)]*/;
/** Points the addresses in a page, a style sheet or a module at the kept copies. An address this does not know stops the build, so nothing can be served old or missing. */
function point(text, file) {
  if (file === 'wide/far.js') { const a = "new URL('./' + LAND"; if (!text.includes(a)) throw new Error('wide/far.js no longer says: ' + a); text = text.replace(a, `new URL('${land}' + LAND`); } // Beirut's land lies next to the code
  const now = text.replace(OURS, (_, k) => moved.get(k)), left = LEFT.exec(away.reduce((t, c) => t.replaceAll(c.data, ''), now)); if (left) throw new Error(`${file}: the build does not know the address ${left[0].slice(1)}`); return now;
}

let page = await read(path.join(pub, 'index.html'));
const swap = (a, b) => { if (!page.includes(a)) throw new Error('index.html no longer says: ' + a); page = page.replace(a, () => b); };
swap('<span id="s-writer"> Place names in the game go to Claude to write jobs.</span>', '');
if (!beirut) {
  const title = `<title>${S.name}</title>`, was = page.match(/<meta name="description" content="([^"]*)">/)[1]; swap('<title>Beirut Standoff</title>', title); page = page.replaceAll(was, S.about); swap('<meta property="og:title" content="Beirut Standoff">', `<meta property="og:title" content="${S.name}">`);
  swap('href="assets/ui/title.webp"', 'href="/assets/ui/region.jpg"'); swap('<body>', '<body class="elsewhere region">'); swap('<h1>Beirut <br>Standoff</h1>', `<h1>${S.name}</h1>`); swap('Take a side in a street standoff. Or take the whole city.', 'Pick a city, take any car and go for a drive.');
  swap('<button id="s-credits"', '<a href="https://beirutstandoff.app" target="_blank" rel="noopener">Play Beirut Standoff</a> <button id="s-credits"');
  page = page.replace('/assets/ui/share.jpg?v=2', `/assets/ui/share-${S.id}.jpg`);
  const own = page.match(/\n *<p>If you share the game, open Friends,[^\n]*/)[0]; swap(own, ''); swap('Apart from a profile for friends, nothing else', 'Nothing else'); // profiles and friends are on Beirut Standoff only
}
if (site && !beirut) swap(`content="/assets/ui/share-${S.id}.jpg"`, `content="${site}/assets/ui/share-${S.id}.jpg"><meta property="og:url" content="${site}/"><link rel="canonical" href="${site}/"`); else if (site) swap('content="/assets/ui/share.jpg?v=2"', `content="${site}/assets/ui/share.jpg?v=2"><meta property="og:url" content="${site}/"><link rel="canonical" href="${site}/"`);
swap('Some missions are written by Claude.', '');
swap('<section id="today"', '<section id="today" data-live');
const MAPS = /<script type="importmap">.*?<\/script>/, SIDE = { 'ads/index': 'ads/shop', 'ads/my': 'ads/my', 'ads/review': 'ads/review', players: 'players' }, sides = new Map(); // pages beside the game, with their code. Without Beirut there are neither these nor the share pictures. The bundles have three.js inside
if (beirut) for (const f of Object.keys(SIDE)) sides.set(f, point((await read(path.join(pub, f + '.html'))).replace(MAPS, ''), f)); const LIST = '<!-- modules -->', listed = /(?:<link rel="modulepreload"[^>]*>)+/; if (!listed.test(page)) throw new Error('index.html no longer lists its modules');
page = point(page.replace(MAPS, '').replace(listed, LIST), 'index.html');

// The page and the code carry the same version, see public/fresh.js.
const code = new Map(); for (const f of (await readdir(pub, { recursive: true })).filter((f) => /\.(js|css)$/.test(f)).sort()) code.set(f, point(await read(path.join(pub, f)), f));
if (!code.has('site.js')) throw new Error('public/site.js is gone'); code.set('site.js', `export const SITE = ${JSON.stringify({ id: S.id, name: S.name, home: site || 'https://beirutstandoff.app', hosts: S.hosts, stats: S.stats, cities: S.cities, standoff: S.standoff, arabic: S.arabic })};\n`);
const build = id(page, ...sides.values(), ...[...code].flat(), await read(fileURLToPath(import.meta.url)), await read(path.join(root, 'package-lock.json')));
if (!code.get('fresh.js').includes("BUILD = 'dev'")) throw new Error('fresh.js no longer has its version'); code.set('fresh.js', code.get('fresh.js').replace("BUILD = 'dev'", `BUILD = '${build}'`)); await put('version.txt', build);
swap('<html lang="en"', `<html lang="en" data-build="${build}"`);

/** Bundles pages' code into /v/. Names stay as they are: that costs 2%, errors stay readable, and three.js tells materials apart by the text of their functions. */
const spots = {};
async function pack(entries) {
  const { outputFiles, metafile } = await bundle({ entryPoints: entries, bundle: true, splitting: true, format: 'esm', target: 'es2022', minifyWhitespace: true, minifySyntax: true, legalComments: 'eof', charset: 'utf8', outdir: path.join(here, 'v') /* only a name: the ids of the files depend on it, so it is the same for every build */, entryNames: '[name]-[hash]', chunkNames: 'k-[hash]', sourcemap: 'external', sourcesContent: false, metafile: true, write: false, absWorkingDir: root, external: ['/v/*'], logLevel: 'warning',
    alias: { 'three/addons': path.join(three, 'examples/jsm'), three: path.join(three, 'build/three.module.js') },
    plugins: [{ name: 'ours', setup(b) { b.onLoad({ filter: /\.js$/ }, ({ path: p }) => { const f = path.relative(pub, p).split(path.sep).join('/'); if (away.some((c) => f.startsWith(`cities/${c.id}/`))) return { contents: 'export const map = null;' }; return code.has(f) ? { contents: code.get(f), loader: 'js' } : null; }); } }] });
  for (const f of outputFiles) { const name = path.basename(f.path); if (name.startsWith('three-')) continue; if (!name.endsWith('.map')) await put('v/' + name, f.contents); else spots[name.slice(0, -4)] = lineTable(JSON.parse(f.text)); }
  const all = Object.fromEntries(Object.entries(metafile.outputs).map(([k, o]) => [path.basename(k), o])), of = (entry) => Object.keys(all).find((k) => all[k].entryPoint === entry);
  /** A module of public and all it needs before it can run, itself first. */
  const needs = (entry, seen = new Set()) => { const go = (k) => { if (seen.has(k)) return; seen.add(k); for (const i of all[k].imports) if (i.kind === 'import-statement' && !i.external) go(path.basename(i.path)); }; go(of('public/' + entry)); return [...seen]; };
  return needs;
}
const link = (f) => `<link rel="modulepreload" href="/v/${f}">`, script = (f) => `src="/v/${f}"`;
const styles = async (f) => { const { code: css } = await transform(code.get(f), { loader: 'css', minifyWhitespace: true, charset: 'utf8' }); if (/<\/style/i.test(css)) throw new Error(f + ' would end its own style element'); return `<style>${css}</style>`; }; // in the page itself, so that the first picture of it waits for nothing else
const game = await pack({ fresh: 'public/fresh.js', main: 'public/main.js', three: 'three' /* asked for in full, so that its file stays the same when the game takes something new from it */ }), menu = game('main.js');
swap('<link rel="stylesheet" href="style.css">', await styles('style.css'));
swap(LIST, menu.map(link).join('')); // not the game: in two big files it shares the line with the menu, whatever its priority, and holds up Play. main.js asks for it next
swap('<script type="module" src="main.js"', `<script type="module" ${script(game('fresh.js')[0])}></script><script type="module" ${script(menu[0])}`); // fresh.js apart and first, so that it hears about whatever breaks in the rest
// A page from before the last update finds its code gone. This file keeps its name: it brings today's fresh.js, which sees the old page and loads it again.
swap(`onerror="`, `onerror="import('/main.js');`); await put('main.js', `import '/v/${game('fresh.js')[0]}';\n`);
await put('index.html', page);
if (beirut) {
  const needs = await pack(Object.fromEntries(Object.values(SIDE).map((js) => [path.basename(js), `public/${js}.js`]))), look = await styles('ads/ads.css');
  for (const [f, html] of sides) { const js = SIDE[f] + '.js', a = '<link rel="stylesheet" href="/ads/ads.css">', b = `src="/${js}"`; if (!html.includes(a) || !html.includes(b)) throw new Error(f + '.html no longer loads its code'); const all = needs(js); await put(f + '.html', html.replace(a, () => look).replace(b, script(all[0])).replace('</head>', all.map(link).join('') + '</head>')); }
}
await put('spots.json', JSON.stringify(spots)); // where each piece of the bundles came from, only fetched to report an error
// One small page per share picture: chat apps read the picture from it, people are sent on to the game.
const about = page.match(/<meta name="description" content="[^"]*">/)[0], esc = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
if (beirut) for (const c of CARDS.slice(1)) await put(`c/${c.id}.html`, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Beirut Standoff</title>${about}<meta property="og:title" content="Beirut Standoff"><meta property="og:description" content="${esc(c.line)}"><meta property="og:type" content="website"><meta property="og:url" content="${site}/c/${c.id}"><meta property="og:image" content="${site}${cardFile(c.id)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(c.name)}"><meta name="twitter:card" content="summary_large_image"><script>location.replace('/' + location.search)</script></head><body><a href="/">Play Beirut Standoff</a></body></html>`);
// Cloudflare compresses only some file types; served as wasm, the 9.8 MB of people shrinks to 6.3 MB.
await put('_headers', '/*\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n  Referrer-Policy: strict-origin-when-cross-origin\n\n/v/*\n  Cache-Control: public, max-age=31536000, immutable\n\n/v/*.bin\n  Content-Type: application/wasm\n\nhttps://:sub.nazihkalo.workers.dev/*\n  X-Robots-Tag: noindex\n');
console.log('Built', S.name, 'in', path.relative(root, out));
