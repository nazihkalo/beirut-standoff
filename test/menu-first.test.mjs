import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { code } from '../public/grab.js';
import { reopen, reopened, arrived } from '../public/fresh.js';

/** Every module that has to arrive before this one can run. */
async function needs(file, all = new Set()) {
  if (all.has(file)) return all; all.add(file); const at = new URL('../public/' + file, import.meta.url), text = await readFile(at, 'utf8');
  for (const [, u] of text.matchAll(/^(?:import|export)\s(?:[^'";]*?from\s*)?'([^']+)'/gm)) if (u.startsWith('.')) await needs(new URL(u, at).pathname.split('/public/')[1], all); else all.add(u);
  return all;
}
test('the start page runs before the game has arrived', async () => {
  const menu = await needs('main.js'), game = await needs('heavy.js'); assert.ok(menu.has('hud.js') && menu.has('wide/atlas.js')); assert.ok(game.has('three') && game.has('city.js'));
  assert.deepEqual([...menu].filter((f) => f === 'three' || ['heavy.js', 'game.js', 'city.js', 'device.js', 'scenery.js'].includes(f)), []); assert.ok(menu.size < 50, `${menu.size} modules before the menu works`);
});
test('the page asks for all the code of the menu at once, not wave after wave', async () => {
  const page = await readFile(new URL('../public/index.html', import.meta.url), 'utf8'), links = [...page.matchAll(/<link rel="modulepreload" href="([^"]+)"( fetchpriority="low")?>/g)];
  assert.deepEqual(links.filter((l) => !l[2]).map((l) => l[1]).sort(), [...await needs('main.js')].sort(), 'index.html needs a modulepreload for exactly these'); assert.deepEqual(links.filter((l) => l[2]).map((l) => l[1]), ['heavy.js', '/vendor/three.core.js']);
});
test('main.js takes everything that heavy.js offers', async () => {
  const names = (t) => t.split(',').map((n) => n.trim().split(' as ').at(-1)).sort(), main = await readFile(new URL('../public/main.js', import.meta.url), 'utf8'), heavy = await readFile(new URL('../public/heavy.js', import.meta.url), 'utf8');
  const taken = names(/\(\{ ([^}]+) \} = m\)/.exec(main)[1]); assert.deepEqual(taken, [...heavy.matchAll(/^export \{ ([^}]+) \}/gm)].flatMap((m) => names(m[1])).sort()); assert.deepEqual(names(/^let (Game, .+), coming = null;/m.exec(main)[1]), taken);
});
test('lost code is asked for again, broken code is not', async () => {
  for (const say of ['Failed to fetch dynamically imported module: https://a.b/heavy.js', 'error loading dynamically imported module: https://a.b/heavy.js', 'Importing a module script failed.']) {
    let n = 0; assert.equal(await code('heavy.js', async () => { if (++n < 3) throw new TypeError(say); return 'game'; }, [1, 1]), 'game'); assert.equal(n, 3);
    n = 0; const e = await code('heavy.js', async () => { n++; throw new TypeError(say); }, [1, 1]).catch((e) => e); assert.equal(n, 3); assert.equal(e.file, 'heavy.js'); assert.match(e.message, /Check that you are online/); assert.equal(e.why, say);
  }
  let n = 0; const bad = new SyntaxError("The requested module './city.js' does not provide an export named 'City'"); assert.equal(await code('heavy.js', async () => { n++; throw bad; }, [1, 1]).catch((e) => e), bad, 'an old page with new code: load() looks for a new version'); assert.equal(n, 1);
});
test('a page is opened again for lost code once per click, and only with a connection', async () => {
  const had = ['sessionStorage', 'location', 'fetch'].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]), box = new Map(); let loads = 0, online = true;
  const put = (k, value) => Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
  put('sessionStorage', { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: (k) => box.delete(k) }); put('location', { reload: () => loads++ }); put('fetch', async () => { if (!online) throw new TypeError('Failed to fetch'); return { ok: true }; });
  try {
    online = false; assert.equal(await reopen('again'), false); assert.equal(loads, 0); assert.equal(reopened(), null, 'offline leaves nothing behind');
    online = true; assert.equal(await reopen('again', () => false), false, 'the player pressed Cancel'); assert.equal(loads, 0);
    assert.equal(await reopen('again'), true); assert.equal(loads, 1); assert.equal(reopened(), 'again'); assert.notEqual(reopened(), 'again', 'told once');
    assert.equal(await reopen('again'), false, 'never in circles'); assert.equal(loads, 1); assert.equal(await reopen('link'), true, 'the next click may'); assert.equal(loads, 2);
    arrived(); assert.equal(reopened(), null);
  } finally { for (const [k, d] of had) if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k]; }
});
