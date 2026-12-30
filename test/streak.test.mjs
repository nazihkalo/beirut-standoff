import test from 'node:test';
import assert from 'node:assert/strict';
import { dayOf, gap, tidy, play, look, prize, title, forCounts } from '../public/streak.js';
const run = (days, r = tidy(null)) => { let day; for (const d of days) ({ r, day } = play(r, d)); return { r, day }; };

test('days are calendar days, across months, years and clock changes', () => {
  assert.equal(dayOf(new Date(2027, 0, 5, 23, 59)), '2027-01-05'); assert.equal(gap('2026-12-31', '2027-01-01'), 1); assert.equal(gap('2028-02-28', '2028-03-01'), 2); assert.equal(gap('2027-03-27', '2027-03-29'), 2);
});
test('playing every day builds a streak, and twice a day counts once', () => {
  const { r } = run(['2026-12-30', '2026-12-30', '2026-12-31', '2027-01-01']); assert.deepEqual([r.n, r.run, r.best, r.rest], [3, 3, 3, true]); assert.equal(play(r, '2027-01-01').day, null); assert.equal(r.due, prize(2) + prize(3));
});
test('the first day ever pays nothing, unless they played before days were noted', () => {
  assert.equal(run(['2026-12-30']).day.cash, 0); assert.equal(play(tidy(null, true), '2026-12-30').day.cash, 100);
});
test('one missed day is forgiven once, by a rest day', () => {
  assert.equal(run(['2027-01-01', '2027-01-03']).r.run, 1); const a = run(['2027-01-01', '2027-01-02', '2027-01-03', '2027-01-05']); assert.equal(a.r.run, 4); assert.ok(a.day.rested); assert.equal(a.r.rest, false);
  assert.equal(play(a.r, '2027-01-07').r.run, 1); assert.equal(play(a.r, '2027-01-07').r.best, 4); assert.equal(run(['2027-01-01', '2027-01-02', '2027-01-03', '2027-01-06']).r.run, 1);
});
test('flying west or a clock set wrong never costs or gives a day', () => {
  const { r } = run(['2027-01-01', '2027-01-02']); assert.deepEqual(play(r, '2027-01-01'), { r, day: null }); const far = run(['2030-01-01']).r, back = play(far, '2027-01-02'); assert.equal(back.day, null); assert.equal(back.r.first, '2027-01-02'); assert.equal(play(back.r, '2027-01-03').r.run, 2);
});
test('the start page knows where a streak stands', () => {
  const { r } = run(['2027-01-01', '2027-01-02', '2027-01-03']); const at = (d) => look(r, d).state;
  assert.deepEqual([at('2027-01-03'), at('2027-01-04'), at('2027-01-05'), at('2027-01-06')], ['done', 'open', 'saved', 'over']); assert.equal(look(tidy(null), '2027-01-01').state, 'new'); assert.equal(look(tidy(null, true), '2027-01-01').state, 'back');
  assert.deepEqual(look(r, '2027-01-04').week, [false, false, false, true, true, true, false]); assert.equal(look(r, '2027-01-04').next, prize(4)); assert.equal(title(2), ''); assert.equal(title(8), 'Neighbour');
});
test('broken storage starts over, and does not throw', () => {
  for (const s of [null, 5, 'x', [], { first: 'no', last: 'no', n: 3 }, { first: '2027-13-45', last: '2027-01-01', n: 1 }, { first: '2027-01-01', last: '2027-01-01', n: 1, run: -4, days: 'x', due: -5 }]) { const r = play(tidy(s), '2027-01-02').r; assert.ok(r.n >= 1 && r.run >= 1 && r.due >= 0); }
});
test('the counts see dates and numbers, and nothing else', () => {
  const { r } = run(['2026-12-30', '2027-01-02']); assert.deepEqual(forCounts({ ...r, name: 'Rima' }), { first_day: '2026-12-30', day_number: 3, days_played: 2, streak: 1, played_before: false });
});
