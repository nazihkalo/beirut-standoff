import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseWorld, onRoad } from '../public/world.js';
import { FACTIONS, SIDES, JOBS, EVENTS, SHIFT, DRIFT, FEE, CityRun, fresh, tidy, earn, join, leave, price, settle, counter, rank, spread } from '../public/city-rules.js';
import { shareLink, shareText, readDare } from '../public/share.js';
import { toMap, fromMap } from '../public/atlas.js';

const job = (id) => JOBS.find((j) => j.id === id);

test('switching sides works, and the old side remembers it', () => {
  const s = fresh(); assert.deepEqual(join(s, 'protest', 0), { cost: 0, left: null }); s.standing.protest = 50;
  assert.equal(join(s, 'forces', 0).left, 'protest'); assert.equal(s.faction, 'forces'); assert.equal(s.standing.protest, 20);
  assert.ok(join(s, 'forces', 0).why);
});
test('a side you hurt badly wants money, and takes you back for it', () => {
  const s = fresh(); s.standing.forces = -60; assert.equal(price(s, 'forces'), FEE); assert.ok(join(s, 'forces', FEE - 1).why); assert.equal(s.faction, null);
  assert.equal(join(s, 'forces', FEE).cost, FEE); assert.equal(s.standing.forces, 5); assert.equal(price(s, 'forces'), 0);
});
test('helping one side costs you with its rival, but not with the Valets', () => {
  const s = fresh(); earn(s, 'protest', 20); assert.deepEqual(s.standing, { protest: 20, forces: -10, valet: 0 });
});
test('working against your own side gets you thrown out', () => {
  const s = fresh(); join(s, 'forces', 0); let out = null; for (let i = 0; i < 5 && !out; i++) out = settle(s, job('boot')).out; assert.equal(out, 'forces'); assert.equal(s.faction, null);
});
test('selling a job to another side pays more and burns the one who sent you', () => {
  const s = fresh(), a = settle(fresh(), job('leak'), 'protest'), b = settle(s, job('leak'), 'forces'); assert.ok(b.cash > a.cash); assert.ok(b.sold); assert.ok(s.standing.protest <= -25); assert.ok(s.standing.forces > 0);
});
test('members and higher ranks are paid more', () => {
  const s = fresh(), out = settle(s, job('boot')).cash; join(s, 'protest', 0); s.standing.protest = 10; const member = settle(s, job('boot')).cash; s.standing.protest = 80; assert.ok(out < member && member < settle(s, job('boot')).cash); assert.equal(rank(80), 2);
});
test('leaving is possible and a broken save still loads', () => {
  const s = fresh(); join(s, 'valet', 0); assert.equal(leave(s), 'valet'); assert.equal(s.faction, null); assert.deepEqual(tidy(null), fresh());
  const d = tidy({ faction: 'pirates', standing: { protest: 1e9, forces: 'x' }, turf: { t1: 'valet', t2: 'nobody' } }); assert.equal(d.faction, null); assert.equal(d.standing.protest, 100); assert.equal(d.standing.forces, 0); assert.deepEqual(d.turf, { t1: 'valet' });
});
test('rivals only take corners once you hold three, and never one you stand near', () => {
  const spots = [1, 2, 3].map((id) => ({ id, owner: 'protest' })); assert.equal(counter(spots.slice(0, 2), 'protest', () => false), null); assert.equal(counter(spots, null, () => false), null); assert.equal(counter(spots, 'protest', () => true), null);
  for (let i = 0; i < 40; i++) { const m = counter(spots, 'protest', (q) => q.id === 1); assert.notEqual(m.spot.id, 1); assert.notEqual(m.owner, 'protest'); }
});
test('every job can be finished by every choice', () => {
  for (const j of [...JOBS, SHIFT, DRIFT, ...EVENTS.map((e) => e.job)]) {
    const last = j.steps.at(-1), ways = last.do === 'choose' ? last.options : [null];
    for (const o of ways) { const r = new CityRun(j); let n = 0; while (r.state === 'active' && n++ < 20) { assert.ok(['take', 'go', 'lose', 'raise', 'drift', 'choose'].includes(r.step.do)); assert.ok(r.step.objective); r.begin(); if (r.step.do === 'choose') r.choose(o); else r.next(); } assert.equal(r.state, 'complete', j.id); assert.ok(r.m.outro, j.id + ' says something at the end'); if (o) assert.equal(r.to, o.to); }
  }
  assert.equal(new Set(JOBS.map((j) => j.id)).size, JOBS.length); for (const f of SIDES) assert.ok(JOBS.filter((j) => j.by === f).length >= 4); assert.ok(FACTIONS.valet.rival === null);
});
test('a step on the clock fails when time is up, and can be tried again', () => {
  const r = new CityRun(job('cake')); r.begin(2); assert.equal(r.tick(1), null); assert.equal(r.tick(1.5), 'failed'); assert.equal(r.next(), null); r.begin(5); assert.equal(r.state, 'active'); r.begin(0); assert.equal(r.tick(1e4), null);
});
test('the corners fit on the real map: off the road, in the open, well apart', async () => {
  const w = parseWorld(JSON.parse(await readFile(new URL('../public/places/map/world.json', import.meta.url))), 33.8953, 35.506), road = onRoad(w.roads), spots = spread(w, road, 8, 150); assert.equal(spots.length, 8);
  for (const s of spots) { assert.ok(!road(s.x, s.z)); assert.ok(!w.walls.resolve(s.x, s.z, 0.9).hit); for (const o of spots) if (o !== s) assert.ok(Math.hypot(o.x - s.x, o.z - s.z) > 60); }
  assert.deepEqual(spread(w, road, 8, 150), spots);
});
test('a shared link carries the mission and the time, and nothing else', () => {
  assert.equal(shareLink({ side: 'protest', place: 'downtown', ms: 83460 }), 'https://beirutstandoff.app/?side=protest&place=downtown&beat=83460'); assert.equal(shareLink({ side: 'drive', place: 'downtown' }), 'https://beirutstandoff.app/?side=drive'); assert.equal(shareLink({}, 'http://localhost:4173'), 'https://beirutstandoff.app/'); assert.equal(shareLink({ side: '<b>' }), 'https://beirutstandoff.app/');
  assert.deepEqual(readDare('?side=protest&place=downtown&beat=83460'), { side: 'protest', place: 'downtown', ms: 83460 }); for (const bad of ['', '?side=protest', '?side=protest&beat=1', '?side=x&beat=83460', '?side=drive&beat=83460', '?side=protest&beat=9e9', '?side=protest&place=moon&beat=83460']) assert.equal(readDare(bad), null);
  assert.match(shareText({ side: 'protest', ms: 83460 }), /1:23\.4/); assert.match(shareText({ side: 'drive', who: 'valet', corners: 1 }), /1 corner\./); for (const side of [null, 'drive', 'driver', 'landed']) assert.ok(shareText({ side }));
});
test('the big map maps there and back', () => { const [u, v] = toMap(100, -200, 575); const [x, z] = fromMap(u, v, 575); assert.ok(Math.abs(x - 100) < 1e-9 && Math.abs(z + 200) < 1e-9); assert.ok(v < 0.5, 'north is up'); });
test('the last spot is kept, and a broken one is ignored', () => { assert.deepEqual(tidy({ at: [12, -40] }).at, [12, -40]); for (const at of [[1], [1, 'x'], [9999, 0], 'here', [NaN, 1]]) assert.equal(tidy({ at }).at, undefined); });
