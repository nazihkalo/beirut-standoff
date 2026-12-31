import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { CityRun, settle, tidy } from '../public/city-rules.js';
import { CITIES } from '../public/cities/index.js';
import { SITES } from '../cloudflare/sites.mjs';
import { PLOT, GATE, POOL, HOUSE, TOWERS, PALMS, at, local, eastWall } from '../public/cities/manama/fontaine-plan.js';
import { map as MANAMA } from '../public/cities/manama/map.js';
import * as W from '../public/cities/manama/wedding-rules.js';

const read = (p) => readFile(new URL('../' + p, import.meta.url), 'utf8');
const inside = ([u, v], pad) => u > PLOT[0][0] + pad && u < eastWall(v) - pad && v > PLOT[0][1] + pad && v < PLOT[2][1] - pad;

test('the mission leads from the rings to the chair in the front row, and cannot be failed', () => {
  const r = new CityRun(W.WEDDING), steps = r.m.steps; assert.deepEqual(steps.map((s) => s.at), ['rings', 'auntie', 'gate', 'seat']); assert.equal(steps.at(-1).scene, 'wedding'); assert.ok(steps.every((s) => !s.clock && !s.secs));
  r.begin(0); assert.equal(r.tick(9999), r.tick(1)); assert.notEqual(r.state, 'failed'); for (let i = 0; i < 3; i++) assert.equal(r.next(), 'arrived'); assert.equal(r.next(), 'complete'); assert.equal(settle(tidy(null), W.WEDDING).cash, 2000);
  assert.deepEqual(W.WALK_IN.steps.map((s) => s.at), ['seat']); for (const i of Object.keys(W.ON_THE_WAY)) assert.ok(steps[i]);
});
test('everything said at the wedding fits in a speech bubble and in its part', () => {
  for (const p of W.PARTS) for (const [t, who, text] of p.lines) { assert.ok(text.length <= 30, `${text.length}: ${text}`); assert.ok(t < p.s || p.ask, `${p.id}: ${text}`); assert.ok(['host', 'lama', 'taymour', 'auntie', 'guest'].includes(who)); } for (const o of W.RINGS.options) assert.ok(o.say.length <= 30, o.say);
  assert.deepEqual(W.PARTS.filter((p) => p.ask).map((p) => p.id), ['rings']); assert.equal(W.PARTS.at(-1).id, 'party');
});
test('the link that skips the errands starts at the gate, and the friend with the invitation offers the same', async () => {
  const [, x, z] = /id: 'la-fontaine', x: (\d+), z: (\d+)/.exec(await read('public/main.js')), g = at(28, 0); assert.ok(Math.hypot(x - g.x, z - g.z) < 3); assert.ok(MANAMA.contacts.find((c) => c.id === 'wedding').skip); assert.equal(MANAMA.contacts.filter((c) => c.skip).length, 1);
});
test('she reaches the arch before the next part begins', () => { const aisle = W.PARTS.find((p) => p.id === 'aisle'); assert.ok(0.4 + (W.ENTER - W.ALTAR) / W.WALK <= aisle.s); });
test('chairs, tables, cake and arch stand inside the walls, clear of the fountain, the towers and the aisle', () => {
  const all = [...W.seats(), W.ME], solid = [...W.TABLES.map((q) => [q, 0.95]), [W.CAKE, 0.7], [[W.ARCH, 1.35], 0.2], [[W.ARCH, -1.35], 0.2], ...all.map((q) => [q, 0.3])];
  for (const [q, r] of solid) { assert.ok(inside(q, r + 0.6), `outside: ${q}`); assert.ok(Math.hypot(...q) > POOL + r, `in the water: ${q}`); assert.ok(q[0] > HOUSE[2] + 3.3); for (const [u, v, R] of TOWERS) assert.ok(Math.hypot(q[0] - u, q[1] - v) > R + r); }
  for (const [u, v] of all) assert.ok(Math.abs(v) - 0.21 > 0.9, `in the aisle: ${u}, ${v}`); assert.equal(new Set(all.map(String)).size, all.length); assert.ok(W.ENTER < eastWall(GATE.v)); assert.ok(Math.abs(GATE.v) + 0.9 < GATE.half);
});
test('the plan of La Fontaine turns into the world and back', () => { for (const [u, v] of PLOT) { const p = at(u, v), q = local(p.x, p.z); assert.ok(Math.hypot(q[0] - u, q[1] - v) < 1e-6); } });
test('the wedding is only on the site that has Manama', async () => {
  assert.ok(CITIES.manama); const has = Object.values(SITES).filter((s) => s.cities.includes('manama')); assert.ok(has.length && has.every((s) => !s.hosts.includes('beirutstandoff.app')));
  for (const f of ['public/city.js', 'public/main.js', 'public/game.js', 'public/girl-day.js']) assert.doesNotMatch(await read(f), /from '.*manama|import\('.*manama/, f); assert.match(await read('public/main.js'), /invited = SITE\.cities\.includes\('manama'\)/);
});
test('the water falls from bowl to bowl and lands in the pool, and the two palms of the invitation stand free', async () => {
  const src = await read('public/cities/manama/fontaine-water.js'), F = await import('../public/cities/manama/fontaine-water.js'), T = F.airtime(F.BOWL.y, 0, F.POND), [r, y] = F.drop(F.BOWL.r, F.BOWL.y, 0.55, 0, T);
  assert.ok(Math.abs(y - F.POND) < 1e-9 && r > F.BOWL.r && r < POOL - 0.6, `${r}, ${y}`); const jet = F.airtime(F.JET.y, F.JET.up, F.CUP.y); assert.ok(F.drop(0.03, F.JET.y, F.JET.out, F.JET.up, jet)[0] < F.CUP.r); assert.match(src, /offset\.y - dt/); // plus would let it run up again
  for (const q of PALMS) { assert.ok(inside(q, 1.8)); assert.ok(Math.hypot(...q) > POOL + 1.3); assert.ok(q[0] > HOUSE[2] + 4.4); for (const [u, v, R] of TOWERS) assert.ok(Math.hypot(q[0] - u, q[1] - v) > R + 1.3); for (const t of [...W.TABLES, W.CAKE]) assert.ok(Math.hypot(q[0] - t[0], q[1] - t[1]) > 2.5); }
});
