import test from 'node:test';
import assert from 'node:assert/strict';
import { Street, GAP, REST, STEP } from '../cloudflare/street.mjs';
import { count, crew, holds, isSpot, leader, midnight, peace } from '../public/war.js';
import { dayOf, warText } from '../public/today.js';
import { tidy } from '../public/city-rules.js';
const NOON = Date.parse('2026-12-29T10:00:00Z'), MIN = 60e3; // noon in Beirut

function street(at = NOON, kept = new Map()) {
  const all = [], clock = { at }; const ctx = { blockConcurrencyWhile: (f) => (ctx.ready = f()), acceptWebSocket: (w) => all.push(w), getWebSockets: () => all, getWebSocketAutoResponseTimestamp: () => new Date(clock.at), storage: { get: async (k) => structuredClone(kept.get(k)), put: async (k, v) => { kept.set(k, structuredClone(v)); }, getAlarm: async () => 1, setAlarm: async () => {} } }, s = new Street(ctx, {}, () => clock.at);
  const say = (w, m) => s.webSocketMessage(w, JSON.stringify(m)), join = async (r = 'drive') => { const w = { readyState: 1, got: [], send(t) { this.got.push(JSON.parse(t)); }, close() { this.readyState = 3; }, serializeAttachment(v) { this.a = structuredClone(v); }, deserializeAttachment() { return structuredClone(this.a); }, war() { return this.got.findLast((m) => m.w); } }; await s.join(w); if (r) await say(w, { t: 'in', r }); clock.at += STEP; return w; };
  return { s, ctx, clock, kept, say, join, flag: (w, c, f) => say(w, { t: 'flag', c, f }), done: () => clearTimeout(s.timer) };
}
test('a flag one player raises is seen by everyone, and survives a restart', async () => {
  const g = street(), a = await g.join(), b = await g.join('protest'); assert.deepEqual(a.got[0].w.o, {}); assert.equal(typeof a.got[0].now, 'number'); await g.flag(a, 't3', 'valet'); assert.deepEqual(b.war().w.o, { t3: 'valet' }); assert.deepEqual(a.war().w.o, { t3: 'valet' }); assert.equal(b.war().w.t, undefined, 'the times stay on the server');
  g.done(); const again = street(g.clock.at, g.kept); await again.ctx.ready; assert.deepEqual(again.s.corners().o, { t3: 'valet' });
});
test('two people cannot swap a corner back and forth, and nobody can be everywhere at once', async () => {
  const g = street(), a = await g.join(), b = await g.join(); await g.flag(a, 't0', 'valet'); await g.flag(b, 't0', 'forces'); assert.equal(b.war().no, 'held'); assert.equal(b.war().w.o.t0, 'valet'); g.clock.at += REST; await g.flag(b, 't0', 'forces'); assert.equal(a.war().w.o.t0, 'forces');
  await g.flag(b, 't1', 'forces'); assert.equal(b.war().no, 'soon'); assert.equal(b.war().w.o.t1, undefined); await g.say(b, { t: 'out' }); await g.say(b, { t: 'in', r: 'drive' }); await g.flag(b, 't1', 'forces'); assert.equal(b.war().no, 'soon', 'leaving and coming back does not help'); g.done();
});
test('nonsense raises no flag', async () => {
  const g = street(), a = await g.join(), b = await g.join('protest'), n = await g.join(null); for (const [w, c, f] of [[a, 't8', 'valet'], [a, 't10', 'valet'], [a, '__proto__', 'valet'], [a, 't1', 'king'], [a, 't1', '__proto__'], [a, null, 'valet'], [b, 't1', 'protest'], [n, 't1', 'valet']]) await g.flag(w, c, f);
  assert.deepEqual(g.s.corners().o, {}); assert.equal(g.kept.has('war'), false); assert.ok(isSpot('t7') && !isSpot(['t1'])); g.done();
});
test('corners earn a point a minute, and the day is won at midnight in Beirut', () => {
  let w = { ...peace(NOON), o: { t0: 'valet', t1: 'valet', t2: 'forces' } }; w = count(w, NOON + 10 * MIN); assert.deepEqual(w.p, { protest: 0, forces: 10, valet: 20 }); assert.deepEqual(count(w, NOON).p, w.p, 'a clock that runs backwards takes nothing away');
  const end = midnight(NOON); assert.equal(end, Date.parse('2026-12-29T22:00:00Z')); assert.notEqual(dayOf(end), dayOf(end - 1)); const next = count(w, end + 5 * MIN); assert.deepEqual(next.won, { d: '2026-12-29', f: 'valet' }); assert.deepEqual(next.p, { protest: 0, forces: 5, valet: 10 }, 'flags stay up, points start over');
  assert.equal(count(w, NOON + 3 * 864e5).won.d, '2026-12-31'); assert.equal(count(w, NOON + 400 * 864e5).won.f, 'valet', 'a long sleep is fine'); assert.equal(leader({ protest: 5, forces: 5, valet: 1 }), null); assert.equal(leader({ protest: 0, forces: 0, valet: 0 }), null);
  assert.equal(midnight(Date.parse('2026-07-10T12:00:00Z')), Date.parse('2026-07-10T21:00:00Z'), 'summer time'); assert.equal(midnight(Date.parse('2026-10-24T12:00:00Z')), Date.parse('2026-10-24T22:00:00Z'), 'the day the clocks go back is an hour longer');
});
test('counting in small steps gives the same score', () => { let w = { ...peace(NOON), o: { t0: 'protest' } }; const once = count(w, NOON + 13 * 36e5); for (let t = NOON; t <= NOON + 13 * 36e5; t += 7 * MIN) w = count(w, t); w = count(w, NOON + 13 * 36e5); assert.ok(Math.abs(w.p.protest - once.p.protest) < 1e-6); assert.deepEqual(w.won, once.won); });
test('street crews only bother a side that holds most of the city', async () => {
  const o = Object.fromEntries([0, 1, 2, 3, 4].map((i) => ['t' + i, 'forces'])), t = { t0: NOON - 5e6, t1: NOON - 9e6 }, w = { ...peace(NOON), o, t }; assert.equal(crew({ ...w, o: { t0: 'forces' } }, NOON, () => 0), null); assert.equal(crew(w, NOON, () => 0.9), null); assert.equal(crew(w, NOON, () => 0).f, 'protest'); assert.equal(crew({ ...w, t: Object.fromEntries(Object.keys(o).map((k) => [k, NOON])) }, NOON, () => 0), null, 'a fresh flag is left alone');
  const g = street(), a = await g.join(); g.s.war = w; const was = Math.random; Math.random = () => 0; try { await g.s.alarm(); } finally { Math.random = was; } assert.equal(holds(a.war().w, 'forces'), 4); assert.equal(a.war().w.crew, true, 'and says it was not a player'); g.done();
});
test('the start page says who is ahead', () => { assert.match(warText({}), /first/); assert.equal(warText({ t0: 'valet', t1: 'valet', t2: 'forces' }), 'The Valets hold 2 of 8 corners'); assert.match(warText({ t0: 'valet', t1: 'forces' }), /6 corners are free/); });
test('the daily prize is remembered', () => { assert.equal(tidy({ paid: '2026-12-29' }).paid, '2026-12-29'); assert.equal(tidy({ paid: 5 }).paid, undefined); });
