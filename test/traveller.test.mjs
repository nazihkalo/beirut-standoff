import test from 'node:test';
import assert from 'node:assert/strict';
import { LINES, TRIPS, ROUTE, pacing, trail, fence } from '../public/traveller.js';
import { GOALS, BRIEF, TITLE, WIN, nextGoal } from '../public/standoff-rules.js';

test('both directions have a full mission that ends at the front goal', () => {
  for (const side of TRIPS) { assert.ok(BRIEF[side] && TITLE[side] && WIN[side]); assert.equal(GOALS[side].at(-1).id, 'front'); assert.ok(GOALS[side].slice(0, -1).every((g) => g.done)); }
  assert.equal(nextGoal('landed', { moped: 1, ride: 1 }).id, 'cross'); assert.equal(nextGoal('flight', { car: 1, cross: 1 }).id, 'moped');
});
test('a suitcase slows you down, and over your head there is no running', () => {
  assert.equal(pacing(9, 'none'), 9); assert.ok(pacing(9, 'hand') < 9); assert.ok(pacing(9, 'head') < pacing(5, 'hand')); assert.equal(pacing(2, 'head'), 2);
});
test('a pulled case keeps its distance and swings in behind', () => {
  let base = { x: 1, z: 0 }; for (let z = 0; z < 6; z += 0.05) { base = trail({ x: 0, z }, base, 0.7); assert.ok(Math.abs(Math.hypot(base.x, base.z - z) - 0.7) < 1e-9); } assert.ok(Math.abs(base.x) < 0.01);
});
test('the barriers keep walkers in, and nobody gets round the outside', () => {
  assert.deepEqual(fence(60, 3, 8), [60, 3, false]); assert.equal(fence(60, 7.9, 8)[1], 7.6); assert.equal(fence(60, -8.3, 8)[1], -7.6);
  assert.deepEqual(fence(20, 25, 8), [8, 25, true]); assert.deepEqual(fence(100, -25, 8), [112, -25, true]); assert.deepEqual(fence(130, 25, 8), [130, 25, false]);
  for (let s = 9; s < 111; s++) assert.ok(fence(s, 30, 8)[2]);
});
test('every line fits a speech bubble', () => { const all = (o) => (typeof o === 'string' ? [o] : Object.values(o).flatMap(all)); for (const l of all(LINES)) assert.ok(l.length <= 30, l); });
test('the route has no jumps', () => { for (const leg of [ROUTE.south, ROUTE.north]) for (let i = 1; i < leg.length; i++) assert.ok(Math.hypot(leg[i][0] - leg[i - 1][0], leg[i][1] - leg[i - 1][1]) < 130); });
