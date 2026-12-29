import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../cloudflare/worker.mjs';
import { Roam, BUDGET, FULL, MOST, ROOMS, SURVEY, TICK } from '../cloudflare/roam.mjs';
import { NEAR, OFTEN, Track, fair, link, moved, othersText, pack, unpack } from '../public/together-rules.js';

const at = (x, z, more) => ({ t: 1000, x, z, y: 3, h: 1, v: 2, look: 'walk', ride: '', colour: 0, steer: 0, air: false, ...more });
/** A stand-in for Cloudflare's storage and sockets, with a clock the test can move. */
function room(kept = new Map(), all = []) {
  const clock = { at: Date.parse('2026-12-29T12:00:00Z') }; let alarm = null;
  const ctx = { blockConcurrencyWhile: (f) => (ctx.ready = f()), acceptWebSocket: (w) => all.push(w), getWebSockets: () => all.filter((w) => w.readyState === 1), getWebSocketAutoResponseTimestamp: (w) => w.ping ?? null, storage: { get: async (k) => structuredClone(kept.get(k)), put: async (k, v) => { kept.set(k, structuredClone(v)); }, getAlarm: async () => alarm, setAlarm: async (t) => { alarm = t; } } };
  const s = new Roam(ctx, {}, () => clock.at), say = (w, m) => s.webSocketMessage(w, typeof m === 'string' ? m : JSON.stringify(m));
  const join = async (n, x, z) => { const w = { readyState: 1, got: [], send(t) { this.got.push(JSON.parse(t)); }, close(c) { this.readyState = 3; this.code = c; }, serializeAttachment(v) { this.a = structuredClone(v); }, deserializeAttachment() { return structuredClone(this.a); } }; await s.join(w); await say(w, { t: 'hi', n }); if (x !== undefined) await say(w, pack(at(x, z))); return w; };
  const run = (ms = TICK) => { clearTimeout(s.timer); s.timer = null; clock.at += ms; s.tick(); }, done = () => { clearTimeout(s.timer); clearTimeout(s.later); }; return { s, clock, kept, all, join, say, run, done };
}
const near = (w) => w.got.filter((m) => m.p).flatMap((m) => m.p);

test('a moment survives the trip, and nonsense is refused', () => {
  const s = at(-1234.56, 8000.25, { h: -3, v: 21.5, look: 'forces', ride: 'tank', colour: 0xf2a93b, steer: -0.5 }), back = unpack(pack(s)); assert.ok(fair(pack(s))); for (const k of ['x', 'z', 'y', 'h', 'v', 'steer']) assert.ok(Math.abs(back[k] - s[k]) < 0.011, k); assert.deepEqual([back.look, back.ride, back.colour], ['forces', 'tank', 0xf2a93b]);
  const good = pack(s); assert.ok(fair(pack(at(0, 0, { t: 2 ** 31 + 5, h: 50, v: 900, steer: 7 })))); for (const [i, v] of [[1, 1e9], [2, null], [3, 0.5], [6, 99], [7, -1], [8, '1'], [10, 2]]) { const bad = [...good]; bad[i] = v; assert.ok(!fair(bad), `${i}`); } assert.ok(!fair([...good, 1])); assert.ok(!fair({ length: 11 })); assert.ok(!fair(pack(at(NaN, 0))));
});
test('standing still says nothing', () => { const a = pack(at(1, 1)); assert.ok(moved(null, a)); assert.ok(!moved(a, pack(at(1.01, 1, { t: 9000 })))); for (const m of [{ h: 1.2 }, { v: 0 }, { ride: 'taxi' }, { look: 'girl' }, { air: true }, { y: 4 }]) assert.ok(moved(a, pack(at(1, 1, m))), JSON.stringify(m)); });
test('movement is smooth between moments, over pauses, and across town', () => {
  const T = new Track(); assert.equal(T.at(0), null); for (let i = 0; i < 20; i++) T.push(at(i * 4, 0, { t: 5000 + i * OFTEN, v: 20, h: Math.PI / 2 }), 100 + i * OFTEN + (i % 3) * 30);
  let was = null, most = 0, least = 1; for (let t = 1000; t < 3800; t += 16) { const x = T.at(t).x; if (was !== null) { most = Math.max(most, x - was); least = Math.min(least, x - was); } was = x; } assert.ok(least > 0.2 && most < 0.45, `${least} to ${most} metres in a frame`);
  const end = T.at(20000); assert.ok(end.x < 19 * 4 + 8 && end.v === 0, 'they stop when nothing more is heard');
  const P = new Track(); P.push(at(0, 0, { t: 0, v: 0 }), 0); P.push(at(1, 0, { t: 10000 }), 10000); assert.ok(P.at(10100).x < 0.01, 'a pause is not a slow glide'); const F = new Track(); F.push(at(0, 0, { t: 0 }), 0); F.push(at(3000, 0, { t: 200 }), 200); const x = F.at(420).x; assert.ok(x < 10 || x > 2990, 'nobody slides through the city');
  const R = new Track(); R.push(at(0, 0, { t: 500 }), 0); R.push(at(9, 0, { t: 400 }), 10); assert.equal(R.list.length, 1, 'late news is dropped');
});
test('people meet by name, see who is near, and only a dot for the rest', async () => {
  const g = room(), a = await g.join('Rana', 0, 0), b = await g.join('Ziad', 50, 0), c = await g.join('hitler', NEAR + 200, 0); assert.deepEqual(a.got[0], { me: 1, n: 'Rana', all: [], m: [] }); assert.deepEqual(b.got[0].all, [[1, 'Rana']]); assert.equal(c.got[0].n, 'Guest 3');
  assert.deepEqual(a.got.filter((m) => m.in).map((m) => m.in), [[2, 'Ziad'], [3, 'Guest 3']]); g.run(SURVEY); assert.deepEqual(near(a).map((p) => p[0]), [2]); assert.deepEqual(near(c), []); assert.deepEqual(c.got.findLast((m) => m.m).m, [[1, 0, 0], [2, 50, 0], [3, NEAR + 200, 0]]);
  a.got.length = 0; await g.say(a, pack(at(1, 0))); g.run(); assert.deepEqual(near(a), [], 'nothing new about Ziad'); assert.equal(near(b).at(-1)[2], 100); await g.say(c, pack(at(100, 0))); g.run(); assert.deepEqual(near(c).map((p) => p[0]).sort(), [1, 2], 'whoever arrives also sees those who stand still');
  b.readyState = 3; g.s.webSocketClose(b); assert.deepEqual(a.got.at(-1), { out: 2 }); g.done();
});
test('news keeps going out many times a second, also between two surveys', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); const g = room(), a = await g.join('A', 0, 0), b = await g.join('B', 9, 0); g.s.surveyed = g.clock.at; b.got.length = 0;
  for (let i = 1; i <= 25; i++) { await g.say(a, pack(at(i, 0))); g.clock.at += OFTEN; t.mock.timers.tick(OFTEN); } assert.ok(near(b).length >= 25, `${near(b).length} of 25 moments`); assert.ok(b.got.filter((m) => m.m).length <= 2, 'the map dots stay rare');
});
test('waves reach those nearby, and not too often', async () => {
  const g = room(), a = await g.join('A', 0, 0), b = await g.join('B', 9, 0), c = await g.join('C', 5000, 0), e = (w) => w.got.filter((m) => m.e).map((m) => m.e); await g.say(a, { t: 'wave' }); await g.say(a, { t: 'wave' }); await g.say(a, { t: 'shout' }); assert.deepEqual([e(a), e(b), e(c)], [[], [[1, 'wave']], []]); g.done();
});
test('nonsense and floods change nothing for the others', async () => {
  const g = room(), a = await g.join('A', 0, 0), b = await g.join('B', 9, 0); g.run(); b.got.length = 0; for (const m of ['', '{', 'null', '5', '[]', '[1,2]', { t: '__proto__' }, { t: 'hi', n: 'Other' }, 'x'.repeat(9999)]) await g.say(a, m); await g.s.webSocketMessage(a, new ArrayBuffer(8)); g.run(); assert.deepEqual(near(b), []); assert.equal(g.s.all.get(a).n, 'A');
  for (let i = 0; i < 600; i++) await g.say(a, pack(at(i, 0))); assert.equal(a.readyState, 3); assert.deepEqual(b.got.at(-1), { out: 1 }); g.done();
});
test('nobody is flooded in a crowd', async () => { const g = room(), all = []; for (let i = 0; i < FULL; i++) all.push(await g.join('P' + i, i, 0)); g.run(); const last = all[0].got.findLast((m) => m.p).p; assert.equal(last.length, MOST); assert.deepEqual(last.map((p) => p[0]).slice(0, 3), [2, 3, 4], 'the closest first'); g.done(); });
test('a full room, or one that used up its day, sends people on', async () => {
  const g = room(), req = new Request('https://x/api/roam?room=1'); for (let i = 0; i < FULL; i++) await g.join('P' + i); assert.equal((await g.s.fetch(req)).status, 409); g.done();
  const h = room(), a = await h.join('A', 0, 0); h.s.used.n = BUDGET[0]; await h.say(a, pack(at(5, 5))); assert.equal(a.readyState, 3); assert.equal((await h.s.fetch(new Request('https://x/?room=0'))).status, 409); h.clock.at += 864e5; assert.ok(!h.s.spent(), 'a new day'); h.done();
  assert.ok(BUDGET.length === ROOMS && BUDGET.reduce((x, y) => x + y) / 20 <= 8e4, 'the free plan has 100,000 requests a day, 20 messages each, and the leaderboard needs some');
});
test('after a nap of the server everybody is still there', async () => {
  const g = room(), a = await g.join('Rana', 0, 0), b = await g.join('Ziad', 9, 0); g.run(SURVEY); g.done(); const h = room(g.kept, g.all); await h.say(a, pack(at(2, 0))); h.run(); assert.equal(near(b).at(-1)[2], 200); const c = await h.join('New'); assert.deepEqual(c.got[0].all, [[1, 'Rana'], [2, 'Ziad']]); assert.equal(c.got[0].me, 3); h.done();
});
test('only the number of messages is stored', async () => { const g = room(), a = await g.join('Rana', 0, 0); g.run(SURVEY); await g.s.alarm(); assert.deepEqual([...g.kept.keys()], ['used']); assert.deepEqual(Object.keys(g.kept.get('used')), ['d', 'n']); g.clock.at += 200e3; await g.s.alarm(); assert.equal(a.readyState, 3, 'a lost phone is forgotten'); g.done(); });
test('the site tries one room after the other, and keeps the address to itself', async () => {
  const asked = [], env = { ROAM: { idFromName: (n) => n, get: (n) => ({ fetch: async (r) => { asked.push([n, r.url, [...r.headers].flat().join()]); return new Response('', { status: n === 'room-1' ? 200 : 409 }); } }) } }, go = (h, e = env) => worker.fetch(new Request('https://game.test/api/roam', { headers: h }), e, {}), ok = { Upgrade: 'websocket', Origin: 'https://game.test', 'CF-Connecting-IP': '203.0.113.9' };
  assert.equal((await go({ ...ok, Origin: 'https://evil.test' })).status, 403); assert.equal((await go(ok, {})).status, 404); assert.equal((await go(ok)).status, 200); assert.deepEqual(asked.map((q) => q[0]), ['room-0', 'room-1']); assert.match(asked[1][1], /room=1$/); assert.ok(!asked.flat().join().includes('203.0.113.9'));
  env.ROAM.get = () => ({ fetch: async () => new Response('', { status: 409 }) }); assert.equal((await go(ok)).status, 503);
});
test('the connection says hello again after a break, and ends for good', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] }); const made = [], got = [], doc = { hidden: false, addEventListener() {}, removeEventListener() {} }; class Socket { constructor() { made.push(this); this.readyState = 1; this.out = []; } send(m) { this.out.push(m); } close() { this.readyState = 3; } }
  const l = link((m) => got.push(m), () => ({ t: 'hi', n: 'Rana' }), { url: 'ws://x', Socket, doc }); made[0].onopen(); assert.match(made[0].out[0], /Rana/); assert.ok(l.say([1])); made[0].onclose(); assert.equal(got.at(-1), null); assert.ok(!l.say([1])); t.mock.timers.tick(3000); made[1].onopen(); assert.match(made[1].out[0], /Rana/); l.end(); t.mock.timers.tick(1e6); assert.equal(made.length, 2);
});
test('the words fit the number of players', () => { assert.equal(othersText([], { x: 0, z: 0 }), 'No other players right now'); assert.equal(othersText([{ x: 0, z: 240 }], { x: 0, z: 0 }), '1 other player, 240 m away'); assert.equal(othersText([{ x: 0, z: 2400 }, {}], { x: 0, z: 0 }), '2 other players, nearest 2.4 km away'); assert.equal(othersText([{}], { x: 0, z: 0 }), '1 other player'); });
