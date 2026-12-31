import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile, stat } from 'node:fs/promises';
import { VIEWS, viewFile } from '../public/backdrop.js';
const pub = new URL('../public/', import.meta.url);

test('every landmark behind the start page has its picture, light enough for a phone, and no picture is left over', async () => {
  for (const v of VIEWS) { const s = await stat(new URL('.' + viewFile(v.id), pub)); assert.ok(s.size > 2e4 && s.size < 2e5, `${v.id}: ${s.size}`); assert.ok(v.name); for (const p of [v.x, v.y]) assert.ok(p >= 0 && p <= 100); }
  assert.deepEqual((await readdir(new URL('assets/title/', pub))).filter((f) => !f.startsWith('.')).sort(), VIEWS.map((v) => v.id + '.webp').sort());
});
test('the page asks for the first landmark early, from the same list in the same order', async () => {
  const page = await readFile(new URL('index.html', pub), 'utf8'), list = /const v=\[([^\]]+)\],i=window\.firstView/.exec(page)[1]; assert.deepEqual(list.split(',').map((s) => s.slice(1, -1)), VIEWS.map((v) => v.id)); assert.ok(page.includes("href:'" + viewFile("'+v[i]+'") + "'"));
  assert.ok(page.indexOf('window.firstView') > page.indexOf('href="main.js"') && page.indexOf('window.firstView') < page.indexOf('href="heavy.js"'), 'after the menu, before the game');
});
