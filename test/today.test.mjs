import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../cloudflare/worker.mjs';
import { Street, GAP } from '../cloudflare/street.mjs';
import { cleanName } from '../cloudflare/names.mjs';
import { BOARDS, TOP, clock, crowdText, dayOf, held, live, scoreText } from '../public/today.js';

/** A stand-in for Cloudflare's storage and sockets, with a clock the test can move. */
function street(at = Date.parse('2026-12-28T12:00:00Z'), kept = new Map()) {
  const all = [], clock = { at }; let alarm = null;
  const ctx = { blockConcurrencyWhile: (f) => (ctx.ready = f()), acceptWebSocket: (w) => all.push(w), getWebSockets: () => all, getWebSocketAutoResponseTimestamp: (w) => w.ping ?? null, storage: { get: async (k) => structuredClone(kept.get(k)), put: async (k, v) => { kept.set(k, structuredClone(v)); }, getAlarm: async () => alarm, setAlarm: async (t) => { alarm = t; } } };
  const s = new Street(ctx, {}, () => clock.at);
  const join = async () => { const w = { readyState: 1, got: [], send(t) { this.got.push(JSON.parse(t)); }, close() { this.readyState = 3; }, serializeAttachment(v) { this.a = structuredClone(v); }, deserializeAttachment() { return structuredClone(this.a); }, last() { return this.got.at(-1); } }; await s.join(w); return w; };
  const say = (w, m) => s.webSocketMessage(w, typeof m === 'string' ? m : JSON.stringify(m)), play = async (w, r, won, secs = 60) => { await say(w, { t: 'in', r }); clock.at += secs * 1000; await say(w, { t: 'end', won }); };
  return { s, ctx, clock, kept, join, say, play, all, done: () => clearTimeout(s.timer), alarm: () => alarm };
}
test('everyone here is counted once, by what they are playing', async () => {
  const g = street(), a = await g.join(), b = await g.join(), c = await g.join(); await g.say(a, { t: 'in', r: 'protest' }); await g.say(b, { t: 'in', r: 'forces' }); await g.say(b, { t: 'in', r: 'driver' }); await g.say(c, { t: 'in', r: 'king' });
  assert.deepEqual(g.s.state(), { n: 3, r: { protest: 1, driver: 1 }, d: { p: 0, f: 0, t: 0 } }); await g.say(a, { t: 'out' }); b.readyState = 3; g.s.webSocketClose(b); assert.deepEqual([g.s.state().n, g.s.state().r], [2, {}]); g.done();
});
test('a finished mission moves the shared score, and only once', async () => {
  const g = street(), w = await g.join(); await g.play(w, 'protest', true); await g.say(w, { t: 'end', won: true }); assert.equal(w.got.filter((m) => m.mine).length, 1); assert.deepEqual(g.s.state().d, { p: 1, f: 0, t: 0 });
  await g.play(w, 'protest', false); await g.play(w, 'forces', true); await g.play(w, 'forces', false); assert.deepEqual(g.s.state().d, { p: 2, f: 2, t: 0 });
  await g.play(w, 'driver', true); await g.play(w, 'landed', true); await g.play(w, 'flight', false); await g.play(w, 'drive', true); assert.deepEqual(g.s.state().d, { p: 2, f: 2, t: 2 });
  await g.play(w, 'protest', true, 5); assert.equal(g.s.state().d.p, 2, 'nobody wins in five seconds'); g.done();
});
test('nonsense from a visitor changes nothing', async () => {
  const g = street(), w = await g.join(); for (const m of ['', '{', 'null', '[]', '5', '"in"', { t: 'end', won: true }, { t: 'in' }, { t: 'in', r: '__proto__' }, 'x'.repeat(5000), new ArrayBuffer(8)]) await (m instanceof ArrayBuffer ? g.s.webSocketMessage(w, m) : g.say(w, m));
  assert.deepEqual(g.s.state(), { n: 1, r: {}, d: { p: 0, f: 0, t: 0 } }); g.done();
});
test('the score survives a restart and starts over at midnight in Beirut', async () => {
  const g = street(Date.parse('2026-12-28T21:30:00Z')), w = await g.join(); await g.play(w, 'forces', true); g.done();
  const again = street(g.clock.at, g.kept); await again.ctx.ready; assert.equal(again.s.state().d.f, 1); again.clock.at = Date.parse('2026-12-28T22:00:01Z'); assert.equal(again.s.state().d.f, 0); assert.equal(dayOf(again.clock.at), '2026-12-29');
  assert.deepEqual(Object.keys(g.kept.get('day')).sort(), ['date', 'f', 'p', 't'], 'only totals are stored');
});
test('a rush of visitors is bundled into few messages', async () => {
  const g = street(), first = await g.join(); for (let i = 0; i < 200; i++) await g.join(); assert.ok(first.got.length <= 2, `${first.got.length} messages`); clearTimeout(g.s.timer); g.s.timer = null; g.clock.at += GAP; g.s.tell(); assert.equal(first.last().n, 201); g.done();
});
test('phones that lost their signal are dropped, and an empty street goes to sleep', async () => {
  const g = street(), a = await g.join(), b = await g.join(); assert.ok(g.alarm()); g.clock.at += 200e3; a.ping = new Date(g.clock.at - 5000); await g.s.alarm(); assert.equal(b.readyState, 3); assert.equal(g.s.state().n, 1);
  const was = g.alarm(); a.readyState = 3; g.clock.at += 60e3; await g.s.alarm(); assert.equal(g.alarm(), was, 'no new alarm'); g.done();
});
test('only the game itself can join, and its address is not passed on', async () => {
  let asked = null; const env = { STREET: { idFromName: (n) => n, get: () => ({ fetch: async (r) => { asked = r; return new Response('ok'); } }) } }, go = (h, e = env) => worker.fetch(new Request('https://game.test/api/live', { headers: h }), e, {});
  assert.equal((await go({ Upgrade: 'websocket' })).status, 403); assert.equal((await go({ Upgrade: 'websocket', Origin: 'https://evil.test' })).status, 403); assert.equal((await go({ Origin: 'https://game.test' })).status, 404); assert.equal(asked, null);
  const ok = { Upgrade: 'websocket', Origin: 'https://game.test', 'CF-Connecting-IP': '203.0.113.9' }; assert.equal((await go(ok)).status, 200); assert.ok(![...asked.headers].flat().join().includes('203.0.113.9'));
  assert.equal((await go(ok, { ...env, LIVE_LIMIT: { limit: async () => ({ success: false }) } })).status, 429);
});
test('the words match the numbers', () => {
  assert.equal(crowdText({ n: 4, r: {} }), null); assert.deepEqual(crowdText({ n: 1204, r: { protest: 9, landed: 1, flight: 2 } }), { here: '1,204 people here now', doing: '9 protesting, 3 with a suitcase' });
  assert.equal(held({ p: 0, f: 0 }), 50); assert.ok(held({ p: 1, f: 0 }) < 60); assert.ok(held({ p: 900, f: 100 }) >= 88);
  assert.match(scoreText({ p: 0, f: 0, t: 0 }).from, /first/); assert.match(scoreText({ p: 40, f: 10, t: 1 }).who, /protesters hold 75%/); assert.match(scoreText({ p: 10, f: 40, t: 1 }).who, /security forces hold 75%/); assert.match(scoreText({ p: 3, f: 3, t: 0 }).who, /split/); assert.match(scoreText({ p: 1, f: 0, t: 1 }).from, /^1 mission fought, 1 traveller got through\./);
});
test('the page keeps trying after a lost connection, and says again who you are', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] }); const made = [], seen = [], doc = { hidden: false, addEventListener(_, f) { this.change = f; } };
  class Socket { constructor() { made.push(this); this.readyState = 1; this.out = []; } send(m) { this.out.push(m); } close() { this.readyState = 3; } }
  const c = live((d) => seen.push(d), { url: 'ws://x', Socket, doc }); made[0].onopen(); c.enter('protest'); made[0].onmessage({ data: '{"n":7}' }); assert.deepEqual(seen, [{ n: 7 }]);
  made[0].onclose(); assert.equal(seen.at(-1), null); t.mock.timers.tick(3000); assert.equal(made.length, 2); made[1].onopen(); assert.match(made[1].out[0], /protest/);
  t.mock.timers.tick(110e3); assert.equal(made.length, 3, 'a silent connection is replaced'); doc.hidden = true; doc.change(); t.mock.timers.tick(61e3); assert.equal(made[2].readyState, 3); t.mock.timers.tick(1e6); assert.equal(made.length, 3); doc.hidden = false; doc.change(); assert.equal(made.length, 4);
});
test('the local copy never connects', () => assert.ok(!readFileSync(new URL('../public/index.html', import.meta.url), 'utf8').includes('data-live')));

/** Plays one mission to a win and gives the server's answer. `secs` is how long the server saw it last. */
async function win(g, w, r, ms, { secs = ms / 1000 + 1, p = 'downtown' } = {}) { await g.say(w, { t: 'in', r, p }); g.clock.at += secs * 1000; await g.say(w, { t: 'end', won: true, ms }); return w.got.findLast((m) => m.mine)?.run; }
const sign = async (g, w, n) => { await g.say(w, { t: 'name', n }); return w.got.findLast((m) => m.signed)?.signed; };
test('fast wins can be signed, in order, and everyone sees them', async () => {
  const g = street(), w = await g.join(), other = await g.join(); assert.deepEqual(Object.keys(w.got[0].b), BOARDS);
  assert.equal((await win(g, w, 'protest', 90000)).rank, 1); assert.deepEqual(await sign(g, w, 'Rana'), { r: 'protest', rank: 1 });
  assert.equal((await win(g, w, 'protest', 80000, { p: 'serail' })).rank, 1); await sign(g, w, 'Ziad'); assert.equal((await win(g, w, 'protest', 90000)).rank, 3, 'on a tie the earlier one stays ahead'); await sign(g, w, 'Maya');
  assert.deepEqual(other.got.findLast((m) => m.b).b.protest, [{ n: 'Ziad', ms: 80000, p: 'serail' }, { n: 'Rana', ms: 90000, p: 'downtown' }, { n: 'Maya', ms: 90000, p: 'downtown' }]); assert.deepEqual(g.s.board().forces, []);
  assert.deepEqual(await sign(g, w, 'Again'), { why: 'gone' }, 'one name for each win'); g.done(); const again = street(g.clock.at, g.kept); await again.ctx.ready; assert.equal(again.s.board().protest.length, 3, 'it survives a restart');
});
test('a name keeps its best time, and the list stays short', async () => {
  const g = street(), w = await g.join(); await win(g, w, 'driver', 60000); await sign(g, w, 'Karim'); await win(g, w, 'driver', 70000); assert.deepEqual(await sign(g, w, 'karim'), { r: 'driver', rank: 1, kept: 60000 });
  await win(g, w, 'driver', 50000); await sign(g, w, 'KARIM'); assert.deepEqual(g.s.board().driver.map((q) => q.ms), [50000]);
  for (let i = 0; i < TOP + 3; i++) { await win(g, w, 'driver', 100000 - i * 1000); await sign(g, w, 'P' + 'abcdefghijklmnop'[i]); } assert.equal(g.s.board().driver.length, TOP); assert.equal((await win(g, w, 'driver', 200000)).rank, 0); assert.deepEqual(await sign(g, w, 'Slow'), { why: 'gone' }); g.done();
});
test('times that cannot be true are refused', async () => {
  const g = street(), w = await g.join(); assert.equal((await win(g, w, 'protest', 90000, { secs: 30 })).late, true); assert.deepEqual(await sign(g, w, 'Cheat'), { why: 'gone' });
  for (const ms of [1000, 300000, -5, 60000.5, '60000', null, undefined]) assert.equal(await win(g, w, 'protest', ms, { secs: 400 }), null, String(ms));
  assert.equal(await win(g, w, 'drive', 60000), null); assert.equal(await win(g, w, 'protest', 60000, { p: 'moon' }), null); await g.say(w, { t: 'in', r: 'protest', p: 'downtown' }); g.clock.at += 90e3; await g.say(w, { t: 'end', won: false, ms: 60000 }); assert.deepEqual(await sign(g, w, 'Lost'), { why: 'gone' });
  await win(g, w, 'protest', 60000); await g.say(w, { t: 'in', r: 'forces', p: 'downtown' }); assert.deepEqual(await sign(g, w, 'Late'), { why: 'gone' }, 'a new mission drops the old time'); assert.deepEqual(g.s.board().protest, []); g.done();
});
test('names are short, plain and decent', async () => {
  for (const [a, b] of [['  Nazih   K ', 'Nazih K'], ['Élodie', 'Élodie'], ['زياد', 'زياد'], ['<b>Jo</b>', 'bJob'], ['a\u202Eb', 'ab'], ['Z\u0335\u0336o', 'Zo'], ['x'.repeat(40), 'x'.repeat(14)], ['Dickens', 'Dickens'], ['Ali99', 'Ali99']]) assert.equal(cleanName(a), b);
  for (const n of ['', '   ', '--', '\u{1F600}', 5, null, {}, 'Sh1t', 'f u c k', 'Nazi', 'شرموطة']) assert.equal(cleanName(n), '', String(n));
  const g = street(), w = await g.join(); await win(g, w, 'flight', 90000); assert.deepEqual(await sign(g, w, 'f.u.c.k'), { why: 'name' }); assert.equal((await sign(g, w, 'Better')).rank, 1, 'they can try again'); g.done();
});
test('times are cut to tenths', () => { assert.equal(clock(83460), '1:23.4'); assert.equal(clock(60999), '1:00.9'); assert.equal(clock(9000), '0:09.0'); });
