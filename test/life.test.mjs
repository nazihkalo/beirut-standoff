import test from 'node:test';
import assert from 'node:assert/strict';
import { benchesOf, railing, stops, walkway } from '../public/wide/life-shore.js';
import { WallGrid } from '../public/world.js';
import { barred, stuck, turn, atTable, bustle, byCars, cast, footfall, guest, KINDS, lift, pace, puff, remain, share, speaker } from '../public/wide/life-rules.js';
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
test('everybody near gets one person before anybody gets a full table, and never more people than allowed', () => {
  const l = [50, 10, 30, 20, 40, 90].map((d) => ({ d, n: 4 })), of = (cap, list = l) => { const m = share(list, cap, 62); return list.map((q) => m.get(q) || 0); };
  assert.deepEqual(of(6), [1, 2, 1, 1, 1, 0]); assert.deepEqual(of(3), [0, 1, 1, 1, 0, 0]); assert.deepEqual(of(14), [2, 4, 2, 4, 2, 0]); assert.deepEqual(of(99), [4, 4, 4, 4, 4, 0]);
  const a = { d: 40, n: 5, on: true }, b = { d: 37, n: 5 }; assert.deepEqual(of(1, [a, b]), [1, 0], 'whoever sits there stays for a slightly closer party'); assert.deepEqual(of(6, [{ d: 66, n: 2, on: true }, { d: 66, n: 2 }]), [2, 0]);
  assert.deepEqual(of(1, [{ d: 30, n: 2, seen: false }, { d: 35, n: 2, seen: true }]), [0, 1], 'those in view first');
});
test('hands stay out of parked cars, those of the street and those of the game', () => {
  const W = new WallGrid(), pts = [[-0.9, -2.2], [0.9, -2.2], [0.9, 2.2], [-0.9, 2.2]], owner = { prop: true, pts }; pts.forEach((p, i) => W.add(p, pts[(i + 1) % 4], 1.4, owner)); W.add([5, -5], [5, 5], 12, {});
  assert.ok(byCars(W, [], 1.4, 0, 0.7)); assert.ok(byCars(W, [], 0, 0, 0.3), 'in the middle of the car'); assert.ok(!byCars(W, [], 1.7, 0, 0.7)); assert.ok(!byCars(W, [], 4.7, 0, 0.7), 'a house is no car');
  const c = [{ x: 20, z: 0, h: Math.PI / 2, m: { half: [2.35, 1.05] } }]; assert.ok(byCars(W, c, 22.6, 0, 0.7)); assert.ok(byCars(W, c, 20, 1.6, 0.7)); assert.ok(!byCars(W, c, 20, 2.2, 0.7));
});
const coast = () => { const W = new WallGrid(); for (let i = 0; i < 30; i++) W.add([i * 14, 0], [i * 14 + 14, 0], 1.05, null); W.add([0, 30], [400, 30], 12, {}); return railing(W.segs, (x, z) => z < -6); };
test('by the sea people walk beside the railing, on the side of the land', () => {
  const R = coast(); assert.equal(R.length, 30); assert.ok(R.every((q) => q.nz < -0.99)); const runs = walkway(R, () => true, () => true); assert.equal(runs.length, 1); assert.ok(runs[0].every((p) => Math.abs(p.z - 2.9) < 1e-6)); assert.ok(runs[0].at(-1).x - runs[0][0].x > 400);
  assert.equal(walkway(R, (x) => Math.abs(x - 210) > 5, () => true).length, 2, 'a gap splits the walk'); assert.deepEqual(railing(coast().map(() => ({ ax: 0, az: 0, bx: 9, bz: 0, h: 1.05 })), () => false), [], 'no sea, no promenade');
});
test('by the sea: some at the railing, some fishing, some on chairs, a cart; nobody in the water, grown men and women smoke, not in the way of each other', () => {
  const S = stops(coast(), [{ x: 50, z: 4, nx: 0, nz: 1 }, { x: 90, z: 4, nx: 0, nz: 1 }, { x: 130, z: 4, nx: 0, nz: 1 }], () => true), all = S.flatMap((q) => q.people); assert.deepEqual(S, stops(coast(), [{ x: 50, z: 4, nx: 0, nz: 1 }, { x: 90, z: 4, nx: 0, nz: 1 }, { x: 130, z: 4, nx: 0, nz: 1 }], () => true));
  for (const k of ['rail', 'fish', 'cart']) assert.ok(all.some((o) => o.stand === k), k); assert.ok(S.some((q) => q.things.some((o) => o.kind === 'chair'))); const carts = S.filter((q) => q.things.some((o) => o.kind === 'cart')); assert.ok(carts.length >= 1 && carts.length < 4);
  for (const q of S) { assert.ok(cast(q) === q.people); for (const o of q.people) { const p = o.at || q.seats[o.seat]; assert.ok(p.z > 0.2, 'on land'); if (o.stand === 'rail' || o.stand === 'fish') assert.ok(Math.cos(p.h) < -0.9, 'faces the sea'); } }
  for (const q of S) if (q.seats.length === 2 && q.things.length) { const [a, b] = q.seats, k = Math.sign(b.x - a.x); assert.ok(Math.sin(a.h) * k > 0 && Math.sin(b.h) * k < 0, 'chairs are turned to each other'); }
});
test('nobody walks through the barriers of a median, and whoever stands still for three seconds turns round', () => {
  const W = new WallGrid(), ring = (x, z, w, d, h, prop = true) => { const pts = [[x - w, z - d], [x + w, z - d], [x + w, z + d], [x - w, z + d]], owner = { prop, pts }; pts.forEach((p, i) => W.add(p, pts[(i + 1) % 4], h, owner)); };
  for (let i = 0; i < 5; i++) ring(0, i * 4, 0.25, 2, 0.9); ring(10, 0, 0.12, 0.12, 0.8); ring(20, 0, 0.9, 2.2, 1.4);
  assert.ok(barred(W, -3, 1, 3, 12)); assert.ok(!barred(W, -3, 1, -1, 12)); assert.ok(!barred(W, 9, 0, 11, 0), 'round a bollard'); assert.ok(!barred(W, 17, 0, 23, 0), 'round a car');
  for (const pts of [[], [[40, 0]], [[40, -3], [40, 3]]]) { const V = new WallGrid(); V.add([40, -3], [40, 3], 0.9, { prop: true, pts }); assert.equal(barred(V, 38, 0, 42, 0), pts.length === 2, `an owner with ${pts.length} points`); assert.ok(!byCars(V, [], 38, 0, 0.7)); }
  const p = { x: 0, z: 0, from: 1, to: 2, side: 1 }; let n = 0; while (!stuck(p, 0.35)) n++; assert.ok(n * 0.35 > 2.6 && n * 0.35 < 3.5); const w = { x: 0, z: 0, waits: true }; for (let i = 0; i < 30; i++) assert.ok(!stuck(w, 0.35), 'waiting at the kerb'); const m = { x: 0, z: 0 }; for (let i = 0; i < 30; i++) { m.x += 0.3; assert.ok(!stuck(m, 0.35)); }
  turn(p, []); assert.deepEqual([p.from, p.to, p.side], [2, 1, -1]); turn(p, []); assert.deepEqual([p.from, p.to, p.side], [1, 2, -1]);
  const lost = { from: null, to: 0, side: 1 }; turn(lost, [{ adj: [{ to: 4 }] }]); assert.equal(lost.to, 4); turn({ from: null, to: 0 }, [{ adj: [] }]);
});
test('benches are found among the walls', () => { const o = { prop: true, pts: [[0, 0], [1.8, 0], [1.8, 0.5], [0, 0.5]] }, w = o.pts.map((p, i) => ({ ax: p[0], az: p[1], bx: o.pts[(i + 1) % 4][0], bz: o.pts[(i + 1) % 4][1], h: 0.8, owner: o })); const b = benchesOf(w); assert.equal(b.length, 1); assert.ok(Math.abs(b[0].x - 0.9) < 1e-9 && Math.abs(b[0].nz) > 0.99); });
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
