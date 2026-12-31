// The online version, built as for a release: what the pages ask for has to be there, and only what never changes may be kept for good.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { exact } from '../public/fresh.js';

const root = fileURLToPath(new URL('..', import.meta.url)), run = promisify(execFile), built = []; let out, page, code; const read = (f) => readFile(path.join(out, f), 'utf8');
before(async () => { for (const site of ['beirut', 'mishwar']) { const out = await mkdtemp(path.join(tmpdir(), site + '-')); built.push({ site, out }); await run(process.execPath, [path.join(root, 'cloudflare/build.mjs'), site], { env: { ...process.env, OUT: out } }); const code = new Map(); for (const f of await readdir(path.join(out, 'v'))) if (f.endsWith('.js')) code.set(f, await readFile(path.join(out, 'v', f), 'utf8')); Object.assign(built.at(-1), { code, page: await readFile(path.join(out, 'index.html'), 'utf8') }); } });
after(() => Promise.all(built.map((b) => rm(b.out, { recursive: true, force: true }))));
/** One test for both sites. */
const both = (name, fn) => test(name, async () => { for (const b of built) { ({ out, page, code } = b); await fn(b.site); } });
const imports = (f) => [...code.get(f).matchAll(/(?:^|[;}\n])(?:import|export)\s*(?:[\w$*{][^"'()]*?from\s*)?"\.\/([\w-]+\.js)"/g)].map((m) => m[1]);
const needs = (f, all = new Set()) => { if (!all.has(f)) { all.add(f); for (const g of imports(f)) needs(g, all); } return all; };
const lists = (html) => [...html.matchAll(/<link rel="modulepreload" href="\/v\/([^"]+)"( fetchpriority="low")?>/g)], scripts = (html) => [...html.matchAll(/<script type="module" src="\/v\/([^"]+)"/g)].map((m) => m[1]);

both('every kept file has an address made from what is in it, and nothing else is kept', async () => {
  const rules = (await read('_headers')).split('\n\n').filter((r) => /Cache-Control/.test(r)); assert.deepEqual(rules, ['/v/*\n  Cache-Control: public, max-age=31536000, immutable']);
  for (const e of await readdir(path.join(out, 'v'), { withFileTypes: true })) {
    if (e.isFile()) { assert.match(e.name, /^[\w]+-[A-Z0-9]{8}\.js$/); continue; }
    const at = path.join(out, 'v', e.name), files = (await readdir(at, { recursive: true, withFileTypes: true })).filter((f) => f.isFile()).map((f) => path.join(f.parentPath, f.name)).sort((a, b) => (path.relative(at, a) < path.relative(at, b) ? -1 : 1)), h = createHash('sha256');
    for (const f of files) h.update(path.relative(at, f)).update('\0').update(await readFile(f)).update('\0'); assert.equal(h.digest('hex').slice(0, 10), e.name, files[0]);
  }
});
both('every address in the pages, styles and code leads to a file', async (site) => {
  const texts = [['index.html', page], ...await Promise.all([...(existsSync(path.join(out, 'ads')) ? ['ads/index.html', 'ads/my.html', 'ads/review.html', 'players.html'] : [])].map(async (f) => [f, await read(f)])), ...code]; let n = 0;
  for (const [f, text] of texts) {
    for (const [, u] of text.matchAll(/["'`(](\/v\/[^"'`)$?]+)/g)) { n++; assert.ok(existsSync(path.join(out, u)), `${f} asks for ${u}`); }
    for (const [u] of text.matchAll(/["'`(]\.?\/?(?:assets(?:-s)?|places)\/[\w$-]+/g)) if (site !== 'beirut' || !/places\/(dubai|manama|kuwait)$/.test(u)) assert.fail(`${f} still says ${u}`);
  }
  assert.ok(n > 40, `${n} addresses`); assert.ok(!/importmap|"three"/.test(page));
});
both('the page has its styles in it and asks first for the code of the menu alone, and three.js is there once', () => {
  const [fresh, main] = scripts(page), links = lists(page), first = links.map((l) => l[1]); assert.ok(!/rel="stylesheet"/.test(page) && page.includes('<style>'), 'the page waits for its styles'); assert.ok(!/fetchpriority="low"/.test(page), 'the game holds up the menu'); assert.match(fresh, /^fresh-/); assert.match(main, /^main-/);
  assert.deepEqual(first.sort(), [...needs(main)].sort()); const three = [...code].filter(([, t]) => t.includes('THREE.WebGLRenderer: ')).map(([f]) => f); assert.equal(three.length, 1); assert.ok(!first.includes(three[0]));
  assert.ok(first.reduce((a, f) => a + code.get(f).length, 0) < 4e5, 'the menu grew'); const lazy = [...code.get(main).matchAll(/import\("\.\/([\w-]+\.js)"\)/g)].map((m) => m[1]); assert.ok(lazy.some((f) => needs(f).has(three[0])), 'the game brings three.js');
  assert.match(code.get(three[0]), /@license[\s\S]*Three\.js Authors/); assert.ok(existsSync(path.join(out, 'vendor/LICENSE.txt')) && existsSync(path.join(out, 'vendor/posthog-LICENSE.txt')));
});
both('page and code carry one version, and an old page can still find it', async () => {
  const build = await read('version.txt'), stub = await read('main.js'), [, fresh] = /^import '\/v\/(fresh-[\w]+\.js)';$/m.exec(stub), has = [...code].filter(([, t]) => t.includes(`"${build}"`)).map(([f]) => f);
  assert.match(page, new RegExp(`data-build="${build}"`)); assert.equal(has.length, 1, 'only one small file changes with every version'); assert.ok(needs(fresh).has(has[0])); assert.ok(code.get(has[0]).length < 6000); assert.match(page, /onerror="import\('\/main\.js'\)/);
});
test('each site has its own cities, and only Beirut Standoff the ad shop and the share pages', async () => {
  const [a, b] = built, maps = async (o) => (await readdir(path.join(o, 'v'), { recursive: true })).filter((f) => /places\/\w+$/.test(f)).map((f) => path.basename(f)).sort(); assert.deepEqual(await maps(a.out), ['airport', 'city', 'map', 'serail']); assert.deepEqual(await maps(b.out), ['airport', 'city', 'dubai', 'kuwait', 'manama', 'map', 'serail']);
  const has = (q, word) => [...q.code.values()].some((t) => t.includes(word)); assert.ok(has(b, 'Dubai Fountain') && !has(a, 'Dubai Fountain')); for (const f of ['ads', 'c', 'players.html']) { assert.ok(existsSync(path.join(a.out, f))); assert.ok(!existsSync(path.join(b.out, f))); } assert.match(b.page, /<title>Mishwar<\/title>/); assert.match(b.page, /content="https:\/\/mishwar\.fun\/assets\/ui\/share-mishwar\.jpg"/); assert.ok(existsSync(path.join(b.out, 'assets/ui/share-mishwar.jpg')));
});
test('the ads pages and the players page load their own code, and none of the game', async () => {
  ({ out, page, code } = built[0]);
  for (const [f, name] of [['ads/index', 'shop'], ['ads/my', 'my'], ['ads/review', 'review'], ['players', 'players']]) { const html = await read(f + '.html'); assert.ok(!/rel="stylesheet"/.test(html)); for (const [, u] of html.matchAll(/property="og:image" content="https:\/\/[^/]+([^"?]+)/g)) assert.ok(existsSync(path.join(out, u)), u); const [js] = scripts(html); assert.ok(js.startsWith(name + '-')); assert.deepEqual(lists(html).map((l) => l[1]).sort(), [...needs(js)].sort()); assert.ok([...needs(js)].every((g) => !code.get(g).includes('WebGLRenderer'))); }
});
both('a place in the bundles is found again in the files we wrote', async () => {
  const real = globalThis.fetch, list = JSON.parse(await read('spots.json')); globalThis.fetch = async () => ({ ok: true, json: async () => list });
  try {
    for (const [file, mark] of [['main.js', 'Fetching the game'], ['main.js', 'No street here'], ['city.js', 'The whole city is yours'], ['wide/far.js', 'far blocks'], ['hud.js', 'They let you off with a lecture']]) {
      const lines = (await readFile(path.join(root, 'public', file), 'utf8')).split('\n'), want = lines.findIndex((l) => l.includes(mark)) + 1; assert.ok(want, mark);
      const [f, text] = [...code].find(([, t]) => t.includes(mark)), at = text.indexOf(mark), line = text.slice(0, at).split('\n').length, col = at - text.lastIndexOf('\n', at - 1), d = await exact({ message: 'x', where: `${f}:${line}:${col}` });
      assert.equal(d.where.split(':')[0], file.split('/').pop()); assert.ok(Math.abs(d.where.split(':')[1] - want) <= 1, `${file}:${want} came back as ${d.where}`);
    }
  } finally { globalThis.fetch = real; }
});
