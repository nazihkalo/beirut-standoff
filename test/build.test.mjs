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

const root = fileURLToPath(new URL('..', import.meta.url)); let out, page, code; const read = (f) => readFile(path.join(out, f), 'utf8');
before(async () => { out = await mkdtemp(path.join(tmpdir(), 'beirut-build-')); await promisify(execFile)(process.execPath, [path.join(root, 'cloudflare/build.mjs')], { env: { ...process.env, OUT: out } }); page = await read('index.html'); code = new Map(); for (const f of await readdir(path.join(out, 'v'))) if (f.endsWith('.js')) code.set(f, await read('v/' + f)); });
after(() => rm(out, { recursive: true, force: true }));
const imports = (f) => [...code.get(f).matchAll(/(?:^|[;}\n])(?:import|export)\s*(?:[\w$*{][^"'()]*?from\s*)?"\.\/([\w-]+\.js)"/g)].map((m) => m[1]);
const needs = (f, all = new Set()) => { if (!all.has(f)) { all.add(f); for (const g of imports(f)) needs(g, all); } return all; };
const lists = (html) => [...html.matchAll(/<link rel="modulepreload" href="\/v\/([^"]+)"( fetchpriority="low")?>/g)], scripts = (html) => [...html.matchAll(/<script type="module" src="\/v\/([^"]+)"/g)].map((m) => m[1]);

test('every kept file has an address made from what is in it, and nothing else is kept', async () => {
  const rules = (await read('_headers')).split('\n\n').filter((r) => /Cache-Control/.test(r)); assert.deepEqual(rules, ['/v/*\n  Cache-Control: public, max-age=31536000, immutable']);
  for (const e of await readdir(path.join(out, 'v'), { withFileTypes: true })) {
    if (e.isFile()) { assert.match(e.name, /^[\w]+-([A-Z0-9]{8}\.js|[0-9a-f]{10}\.css)$/); continue; }
    const at = path.join(out, 'v', e.name), files = (await readdir(at, { recursive: true, withFileTypes: true })).filter((f) => f.isFile()).map((f) => path.join(f.parentPath, f.name)).sort((a, b) => (path.relative(at, a) < path.relative(at, b) ? -1 : 1)), h = createHash('sha256');
    for (const f of files) h.update(path.relative(at, f)).update('\0').update(await readFile(f)).update('\0'); assert.equal(h.digest('hex').slice(0, 10), e.name, files[0]);
  }
});
test('every address in the pages, styles and code leads to a file', async () => {
  const texts = [['index.html', page], ...await Promise.all(['ads/index.html', 'ads/my.html', 'ads/review.html', ...(await readdir(path.join(out, 'v'))).filter((f) => f.endsWith('.css')).map((f) => 'v/' + f)].map(async (f) => [f, await read(f)])), ...code]; let n = 0;
  for (const [f, text] of texts) {
    for (const [, u] of text.matchAll(/["'`(](\/v\/[^"'`)$?]+)/g)) { n++; assert.ok(existsSync(path.join(out, u)), `${f} asks for ${u}`); }
    for (const [u] of text.matchAll(/["'`(]\.?\/?(?:assets(?:-s)?|places)\/[\w$]/g)) assert.fail(`${f} still says ${u}`);
  }
  assert.ok(n > 40, `${n} addresses`); assert.ok(!/importmap|"three"/.test(page));
});
test('the page lists the code of the menu first, then the game, and three.js is there once', () => {
  const [fresh, main] = scripts(page), links = lists(page), first = links.filter((l) => !l[2]).map((l) => l[1]), later = links.filter((l) => l[2]).map((l) => l[1]); assert.match(fresh, /^fresh-/); assert.match(main, /^main-/);
  assert.deepEqual(first.sort(), [...needs(main)].sort()); const three = [...code].filter(([, t]) => t.includes('THREE.WebGLRenderer: ')).map(([f]) => f); assert.equal(three.length, 1); assert.ok(later.includes(three[0]));
  assert.ok(first.reduce((a, f) => a + code.get(f).length, 0) < 4e5, 'the menu grew'); const lazy = [...code.get(main).matchAll(/import\("\.\/([\w-]+\.js)"\)/g)].map((m) => m[1]); assert.ok(lazy.includes(later[0]), 'the game itself comes first'); assert.deepEqual([...needs(later[0])].filter((f) => !first.includes(f)).sort(), later.sort());
  assert.match(code.get(three[0]), /@license[\s\S]*Three\.js Authors/); assert.ok(existsSync(path.join(out, 'vendor/LICENSE.txt')) && existsSync(path.join(out, 'vendor/posthog-LICENSE.txt')));
});
test('page and code carry one version, and an old page can still find it', async () => {
  const build = await read('version.txt'), stub = await read('main.js'), [, fresh] = /^import '\/v\/(fresh-[\w]+\.js)';$/m.exec(stub), has = [...code].filter(([, t]) => t.includes(`"${build}"`)).map(([f]) => f);
  assert.match(page, new RegExp(`data-build="${build}"`)); assert.equal(has.length, 1, 'only one small file changes with every version'); assert.ok(needs(fresh).has(has[0])); assert.ok(code.get(has[0]).length < 6000); assert.match(page, /onerror="import\('\/main\.js'\)/);
});
test('the ads pages load their own code, and none of the game', async () => {
  for (const [f, name] of [['index', 'shop'], ['my', 'my'], ['review', 'review']]) { const html = await read(`ads/${f}.html`), [js] = scripts(html); assert.ok(js.startsWith(name + '-')); assert.deepEqual(lists(html).map((l) => l[1]).sort(), [...needs(js)].sort()); assert.ok([...needs(js)].every((g) => !code.get(g).includes('WebGLRenderer'))); }
});
test('a place in the bundles is found again in the files we wrote', async () => {
  const real = globalThis.fetch, list = JSON.parse(await read('spots.json')); globalThis.fetch = async () => ({ ok: true, json: async () => list });
  try {
    for (const [file, mark] of [['main.js', 'Fetching the game'], ['main.js', 'No street here'], ['city.js', 'The whole city is yours'], ['wide/far.js', 'far blocks'], ['hud.js', 'They let you off with a lecture']]) {
      const lines = (await readFile(path.join(root, 'public', file), 'utf8')).split('\n'), want = lines.findIndex((l) => l.includes(mark)) + 1; assert.ok(want, mark);
      const [f, text] = [...code].find(([, t]) => t.includes(mark)), at = text.indexOf(mark), line = text.slice(0, at).split('\n').length, col = at - text.lastIndexOf('\n', at - 1), d = await exact({ message: 'x', where: `${f}:${line}:${col}` });
      assert.equal(d.where.split(':')[0], file.split('/').pop()); assert.ok(Math.abs(d.where.split(':')[1] - want) <= 1, `${file}:${want} came back as ${d.where}`);
    }
  } finally { globalThis.fetch = real; }
});
