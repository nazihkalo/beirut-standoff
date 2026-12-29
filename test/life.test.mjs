import test from 'node:test';
import assert from 'node:assert/strict';
import { atTable, bustle, cast, choose, footfall, guest, KINDS, lift, pace, puff, remain, speaker } from '../public/wide/life-rules.js';
import { Crowd } from '../public/crowd.js';

const spot = (kind, i = 0, n = 2) => ({ x: 100 + i * 7.3, z: -40 + i * 3.1, h: 0, kind, seats: Array.from({ length: n }, (_, k) => ({ x: Math.cos(k * 6.283 / n) * 0.7, z: Math.sin(k * 6.283 / n) * 0.7, h: Math.atan2(-Math.cos(k * 6.283 / n), -Math.sin(k * 6.283 / n)) })), table: [0, 0] });
const many = (kind, n = 2) => Array.from({ length: 400 }, (_, i) => cast(spot(kind, i, n)));

test('the same terrace always has the same people, each on a chair of their own', () => {
  for (const kind of Object.keys(KINDS)) for (let i = 0; i < 60; i++) { const a = cast(spot(kind, i, 4)); assert.deepEqual(a, cast(spot(kind, i, 4))); const s = a.filter((o) => o.seat >= 0).map((o) => o.seat); assert.ok(s.length >= 1); assert.equal(new Set(s).size, s.length); assert.ok(s.every((q) => q < 4)); assert.equal(new Set(a.map((o) => o.look)).size, a.length, 'nobody is dressed alike'); }
});
test('older men outside a dekkeneh, a mixed crowd at a cafe', () => {
  const share = (kind, re) => { const all = many(kind).flat(); return all.filter((o) => re.test(o.look)).length / all.length; }, old = /elder|long2/, women = /^f_|hijab/;
  assert.ok(share('dekkeneh', old) > share('cafe', old) * 2); assert.ok(share('cafe', women) > 0.3 && share('dekkeneh', women) < 0.15);
});
test('a board needs two players and a table; a water pipe only where they are served', () => {
  for (const kind of Object.keys(KINDS)) for (const c of many(kind)) { const n = c.filter((o) => /board|cards/.test(o.act)).length; assert.ok(n === 0 || n === 2); if (kind !== 'nargileh') assert.ok(!c.some((o) => o.act === 'hose')); }
  assert.ok(!cast({ ...spot('dekkeneh'), table: null }).some((o) => /board|cards/.test(o.act))); assert.ok(many('nargileh').every((c) => c.some((o) => o.act === 'hose' || /board|cards/.test(o.act))));
});
test('nobody plays across a table that stands beside them, or that is full of cups', () => {
  const row = (i) => ({ ...spot('dekkeneh', i), seats: [{ x: 0, z: 0, h: 0 }, { x: 1, z: 0, h: 0 }], table: [0.5, 0] }); assert.deepEqual(atTable(row(0)), []); assert.deepEqual(atTable(spot('cafe')), [0, 1]);
  for (let i = 0; i < 200; i++) { assert.ok(!cast(row(i)).some((o) => /board|cards/.test(o.act))); assert.ok(!cast({ ...spot('dekkeneh', i), cups: true }).some((o) => /board|cards/.test(o.act))); }
});
test('terraces without chairs and unknown kinds do not break anything', () => { assert.ok(Array.isArray(cast({ x: 1, z: 2, h: 0, kind: 'coffee', table: null }))); assert.ok(cast(spot('something')).length); });
test('a hand goes up to the mouth and comes down again, smoothly', () => {
  assert.equal(lift(0, 8), 0); assert.equal(lift(1.2, 8), 1); assert.equal(lift(5, 8), 0); for (let t = 0; t < 30; t += 1 / 60) assert.ok(Math.abs(lift(t + 1 / 60, 8) - lift(t, 8)) < 0.05);
  for (let t = 0; t < 20; t += 0.05) { const p = puff(t, 9); if (p.draw) assert.ok(p.up > 0.95); if (p.out) assert.equal(p.draw, 0); }
});
test('people take turns to talk', () => { const seen = new Set(); for (let t = 0; t < 300; t += 1) seen.add(speaker(t, 3, 5)); assert.deepEqual([...seen].sort(), [-1, 0, 1, 2]); assert.equal(speaker(10, 1), -1); });
test('the closest parties come first, never more people than allowed, and none far away', () => {
  const l = [{ d: 50, n: 4 }, { d: 10, n: 3 }, { d: 30, n: 4 }, { d: 90, n: 1 }], got = choose(l, 8, 62); assert.deepEqual([...got].map((q) => q.d), [10, 30]);
  const a = { d: 40, n: 5, on: true }, b = { d: 37, n: 5 }; assert.ok(choose([a, b], 6, 62).has(a), 'whoever sits there stays for a slightly closer party'); assert.ok(choose([{ d: 66, n: 2, on: true }], 6, 62).size === 1); assert.ok(choose([{ d: 66, n: 2 }], 6, 62).size === 0);
});
test('busy in Hamra, Bourj Hammoud and Mar Elias, quiet by the airport, nobody strolls on a motorway', () => {
  for (const [x, z] of [[-2100, -20], [3140, 200], [-1200, 1250]]) assert.ok(bustle(x, z) > 1, `${x},${z}`); assert.equal(bustle(0, 0), 1); assert.ok(bustle(-1339, 7720) < 0.5);
  assert.ok(footfall({ kind: 'motorway' }).w < 0.05); assert.ok(footfall({ kind: 'secondary', latin: 'Hamra Street' }).w > footfall({ kind: 'residential' }).w); assert.ok(footfall({ kind: 'trunk', latin: 'Paris Avenue' }).shore); assert.ok(!footfall({ kind: 'trunk', latin: 'Corniche Pierre Gemayel' }).shore);
  assert.ok(pace(true, 0.1, 0.5) > 2.4 && pace(true, 0.9, 0.5) < 1.4 && pace(false, 0.1, 0.5) < 1.9);
});
test('when a car scares off the last person, or one of several, the party notices and lets them go', () => {
  const crowd = { g: { pg: { main: [0], nodes: [{ x: 0, z: 0 }] } } }, sit = (n) => { const party = { on: [] }; for (let i = 0; i < n; i++) { const p = { x: i, z: 0, name: i }; p.stay = guest(party, p, 0, 'bench', 0); party.on.push(p); } return party; }, left = [], gone = (p) => left.push(p.name);
  const one = sit(1); Crowd.prototype.leave.call(crowd, one.on[0]); assert.deepEqual(one.on.length, 1, 'the crowd must not touch the list of the party'); assert.equal(remain(one, gone), 1); assert.deepEqual(one.on, []); assert.deepEqual(left, [0]);
  const three = sit(3); Crowd.prototype.leave.call(crowd, three.on[1]); assert.equal(remain(three, gone), 1); assert.deepEqual(three.on.map((p) => p.name), [0, 2]); assert.deepEqual(left, [0, 1]); assert.equal(remain(three, gone), 0);
});
