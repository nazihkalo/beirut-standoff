import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import worker from '../cloudflare/worker.mjs';
import { Circle, Friends } from '../cloudflare/friends.mjs';
import { found, sorted, spent } from '../public/players.js';
import { FACE, INVITE, MOST, ago, inOrder, isCode, joinLink, newCode, readAt, readRef, where, withoutRef } from '../public/friends-rules.js';
import { shareLink } from '../public/share.js';
import { hideRefs } from '../public/stats.js';

const DAY = 864e5, jpeg = (w, h) => Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0, 11, 8, h >> 8, h & 255, w >> 8, w & 255, 1, 1, 0x11, 0, 0xff, 0xd9]).toString('base64');
/** A stand-in for Cloudflare's database and sockets, with a clock the test can move. */
function setup(env = {}) {
  const db = new DatabaseSync(':memory:'), clock = { at: Date.parse('2026-12-30T12:00:00Z') }, all = [], kept = new Map(); let alarm = null;
  const ctx = { acceptWebSocket: (w) => all.push(w), getWebSockets: () => all.filter((w) => w.readyState === 1), getWebSocketAutoResponseTimestamp: (w) => w.ping ?? null, storage: { sql: { exec: (q, ...v) => ({ toArray: () => { const s = db.prepare(q), a = v.map((x) => (x instanceof ArrayBuffer ? new Uint8Array(x) : x)); return s.all(...a); } }) }, get: async (k) => kept.get(k), put: async (k, v) => { kept.set(k, v); }, getAlarm: async () => alarm, setAlarm: async (t) => { alarm = t; } } };
  const s = new Friends(ctx, env, () => clock.at), say = (w, m) => s.webSocketMessage(w, typeof m === 'string' ? m : JSON.stringify(m));
  const open = async () => { const w = { readyState: 1, got: [], send(t) { this.got.push(JSON.parse(t)); }, close() { this.readyState = 3; }, serializeAttachment(v) { this.a = structuredClone(v); }, deserializeAttachment() { return structuredClone(this.a); }, last(k) { return this.got.filter((m) => k in m).at(-1); } }; await s.join(w); return w; };
  const hi = async (m = {}) => { const w = await open(); await say(w, { t: 'hi', ...m }); const me = w.last('me')?.me; w.c = me?.c; w.k = me?.k ?? m.k; return w; }, leave = (w) => { w.readyState = 3; s.webSocketClose(w); };
  const picture = (w, body) => s.fetch(new Request('https://game.test/api/friends/pic', { method: 'POST', headers: { 'X-Friend': w.c, 'X-Friend-Key': w.k }, body }));
  return { s, db, clock, say, open, hi, leave, picture, rows: (t) => db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n };
}

test('opening a link makes both people friends, once, and both hear about it', async () => {
  const g = setup(), a = await g.hi({ n: 'Rana' }), b = await g.hi({ n: 'Omar', ref: a.c }); assert.ok(isCode(a.c)); assert.deepEqual(b.last('met').met, { c: a.c, how: 'new' }); assert.deepEqual(b.last('all').all.map((f) => [f.n, f.on]), [['Rana', 1]]); assert.deepEqual([a.last('f').f.n, a.last('f').f.on], ['Omar', 1]);
  const again = await g.hi({ c: b.c, k: b.k, ref: a.c }); assert.equal(again.last('met').met.how, 'already'); assert.equal(again.last('all').all.length, 1); assert.equal((await g.hi({ c: a.c, k: a.k, ref: a.c })).last('met').met.how, 'self'); assert.equal((await g.hi({ c: a.c, k: a.k })).last('me').me.brought, 1); assert.equal((await g.hi({ ref: 'zzzzzzzz' })).last('met').met.how, 'gone');
});
test('a profile opens only with its key, and the key is not stored', async () => {
  const g = setup(), a = await g.hi({ n: 'Rana' }), n = g.rows('players'); for (const k of [undefined, '', 'x'.repeat(32), a.c]) { const w = await g.hi({ c: a.c, k }); assert.ok(w.last('gone')); assert.ok(!w.last('me')); await g.say(w, { t: 'name', n: 'Thief' }); }
  assert.equal(g.rows('players'), n); assert.equal(g.s.book.get(a.c).name, 'Rana'); assert.ok(!JSON.stringify(g.db.prepare('SELECT * FROM players').all()).includes(a.k)); assert.equal((await g.picture({ c: a.c, k: 'x'.repeat(32) }, jpeg(FACE, FACE))).status, 403);
});
test('friends see who is online and what they play, but not where they stand', async () => {
  const g = setup(), a = await g.hi({ n: 'Rana' }), b = await g.hi({ n: 'Omar', ref: a.c }), c = await g.hi({ n: 'Stranger' }), quiet = c.got.length; await g.say(b, { t: 'at', w: { side: 'drive', x: 5, z: 6 } }); assert.deepEqual(a.last('f').f.w, { side: 'drive' });
  const second = await g.hi({ c: b.c, k: b.k }); g.leave(b); assert.equal(a.last('f').f.on, 1, 'another window is still open'); g.clock.at += 5000; g.leave(second); assert.ok(!a.last('f').f.on); assert.equal(a.last('f').f.at, g.clock.at); assert.equal(c.got.length, quiet, 'strangers hear nothing');
  const late = await g.hi({ c: b.c, k: b.k }); g.clock.at += 200e3; a.ping = new Date(g.clock.at); await g.s.alarm(); assert.equal(late.readyState, 3); assert.ok(!a.last('f').f.on, 'a phone without signal goes offline');
});
test('an invitation reaches a friend now or later, for a day, and nobody else', async () => {
  const g = setup(), a = await g.hi({ n: 'Rana' }), b = await g.hi({ n: 'Omar', ref: a.c }), c = await g.hi({}); await g.say(a, { t: 'ask', c: b.c, w: { side: 'drive', x: 12, z: -340 } }); assert.deepEqual(b.last('ask').ask.w, { side: 'drive', x: 12, z: -340 }); assert.deepEqual([a.last('asked').ok, a.last('asked').on], [true, true]);
  const n = b.got.length; await g.say(a, { t: 'ask', c: b.c, w: null }); assert.equal(b.got.length, n, 'not twice in ten seconds'); await g.say(c, { t: 'ask', c: b.c }); assert.equal(b.got.length, n, 'not from a stranger'); await g.say(b, { t: 'done', c: a.c }); assert.equal(g.rows('asks'), 0);
  g.leave(b); g.clock.at += 60e3; await g.say(a, { t: 'ask', c: b.c, w: { side: 'protest', place: 'serail' } }); assert.equal(a.last('asked').on, false); assert.deepEqual((await g.hi({ c: b.c, k: b.k })).last('asks').asks.map((q) => q.w), [{ side: 'protest', place: 'serail' }]); g.clock.at += INVITE + 1; assert.deepEqual((await g.hi({ c: b.c, k: b.k })).last('asks').asks, []);
});
test('who was removed cannot come back through an old link, but can be let in again', async () => {
  const g = setup(), a = await g.hi({}), b = await g.hi({ ref: a.c }); await g.say(a, { t: 'drop', c: b.c }); assert.equal(b.last('x').x, a.c); assert.equal(g.rows('pairs'), 0); assert.equal((await g.hi({ c: b.c, k: b.k, ref: a.c })).last('met').met.how, 'shut'); assert.equal((await g.hi({ c: a.c, k: a.k, ref: b.c })).last('met').met.how, 'new');
});
test('a list has an end', async () => {
  const g = setup(), a = await g.hi({}); for (let i = 0; i < MOST; i++) g.leave(await g.hi({ ref: a.c })); assert.equal((await g.hi({ ref: a.c })).last('met').met.how, 'full'); assert.equal(g.s.book.count(a.c), MOST);
});
test('pictures: only small square ones, and the old one goes away', async () => {
  const g = setup(), a = await g.hi({}), b = await g.hi({ ref: a.c }), get = (id) => g.s.fetch(new Request('https://game.test/api/friends/pic/' + id)); for (const bad of [jpeg(500, 500), 'PHN2Zz4=', '%%%']) assert.equal((await g.picture(a, bad)).status, 400); assert.equal((await g.picture(a, 'A'.repeat(200e3))).status, 413);
  const { pic } = await (await g.picture(a, jpeg(FACE, FACE))).json(); assert.equal(b.last('f').f.pic, pic); const r = await get(pic); assert.equal(r.headers.get('Content-Type'), 'image/jpeg'); assert.equal(Buffer.from(await r.arrayBuffer()).toString('base64'), jpeg(FACE, FACE));
  await g.picture(a, jpeg(FACE, FACE)); assert.equal((await get(pic)).status, 404); await g.picture(a, ''); assert.equal(g.rows('pics'), 0); assert.equal(b.last('f').f.pic, null);
});
test('names are filtered, deleting leaves nothing, and unused profiles go', async () => {
  const g = setup(), a = await g.hi({ n: 'Rana' }), b = await g.hi({ n: 'Omar', ref: a.c }); await g.say(b, { t: 'name', n: 'hitler' }); assert.deepEqual(b.last('name'), { name: 'Omar', no: 'name' }); await g.say(b, { t: 'name', n: 'Omar B' }); assert.equal(a.last('f').f.n, 'Omar B'); await g.picture(b, jpeg(FACE, FACE)); await g.say(a, { t: 'ask', c: b.c });
  await g.say(b, { t: 'bye' }); assert.ok(b.last('gone')); assert.equal(a.last('x').x, b.c); for (const t of ['pairs', 'pics', 'asks']) assert.equal(g.rows(t), 0, t); assert.equal(g.rows('players'), 1);
  const c = await g.hi({}), d = await g.hi({ ref: c.c }); g.clock.at += 61 * DAY; g.s.book.tidy(); assert.ok(g.s.book.get(c.c) && g.s.book.get(d.c)); assert.ok(!g.s.book.get(a.c)); g.clock.at += 400 * DAY; g.s.book.tidy(); assert.equal(g.rows('players'), 0);
});
test('nonsense changes nothing', async () => {
  const g = setup(), w = await g.open(); for (const m of ['', '{', 'null', '[]', '5', { t: 'at', w: { side: 'drive' } }, { t: 'ask', c: 'zzzzzzzz' }, { t: 'bye' }, 'x'.repeat(5000)]) await g.say(w, m); assert.equal(w.got.length, 0); assert.equal(g.rows('players'), 0); for (let i = 0; i < 80; i++) await g.say(w, { t: 'hi' }); assert.ok(g.rows('players') <= 1);
});
test('the worker lets only the game in, and keeps the address of the visitor', async () => {
  let asked = null; const env = { FRIENDS: { idFromName: (n) => n, get: () => ({ fetch: async (r) => { asked = r; return new Response('ok'); } }) } }, go = (path, h, e = env, method = 'GET') => worker.fetch(new Request('https://game.test/api/friends/' + path, { headers: h, method, ...(method === 'POST' && { body: 'abc' }) }), e, {});
  assert.equal((await go('live', { Upgrade: 'websocket', Origin: 'https://evil.test' })).status, 403); assert.equal((await go('pic/' + 'a'.repeat(32), {})).status, 403); assert.equal((await go('pic', { 'Sec-Fetch-Site': 'same-origin' }, {})).status, 404); assert.equal(asked, null);
  assert.equal((await go('live', { Upgrade: 'websocket', Origin: 'https://game.test', 'CF-Connecting-IP': '203.0.113.9' })).status, 200); assert.ok(![...asked.headers].join().includes('203.0'));
  await go('pic', { 'Sec-Fetch-Site': 'same-origin', 'CF-Connecting-IP': '203.0.113.9', 'X-Friend': 'code' }, env, 'POST'); assert.equal(await asked.text(), 'abc'); assert.equal(asked.headers.get('X-Friend'), 'code'); assert.ok(![...asked.headers].join().includes('203.0'));
  assert.equal((await go('pic', { 'Sec-Fetch-Site': 'same-origin' }, { ...env, ADS_LIMIT: { limit: async () => ({ success: false }) } }, 'POST')).status, 429);
});
test('codes and links', () => {
  for (let i = 0; i < 50; i++) assert.ok(isCode(newCode())); for (const c of ['', 'abc', 'ABCDEFGH', 'abcdefg1', null, ['abcdefgh']]) assert.ok(!isCode(c));
  assert.equal(shareLink({ card: 'egg', side: 'forces', place: 'serail', ms: 90000, ref: 'abcdefgh' }), 'https://beirutstandoff.app/c/egg?ref=abcdefgh&side=forces&place=serail&beat=90000'); assert.equal(shareLink({ ref: '<x>' }), 'https://beirutstandoff.app/');
  assert.equal(readRef('?side=protest&ref=ABCDEFGH'), 'abcdefgh'); assert.equal(readRef('?ref=nope'), null); assert.equal(withoutRef('https://x.y/?ref=abcdefgh&side=protest#a'), '/?side=protest#a'); assert.equal(withoutRef('https://x.y/?ref=abcdefgh'), '/');
  const w = { side: 'drive', x: 12, z: -340 }; assert.equal(joinLink(w), '/?side=drive&at=12_-340&meet=1'); assert.deepEqual(readAt('?at=12_-340'), { x: 12, z: -340 }); for (const q of ['', '?at=1', '?at=99999_0', '?at=a_b']) assert.equal(readAt(q), null, q); assert.equal(joinLink({ side: 'protest', place: 'serail' }), '/?side=protest&place=serail'); assert.equal(where({ side: '__proto__' }), null);
});
test('no friend code reaches the counts', () => {
  assert.deepEqual(hideRefs({ a: 'https://x.y/?ref=abcdefgh', b: 'https://x.y/c/egg?side=protest&ref=abcdefgh', c: 'https://x.y/?ref=abcdefgh&side=protest#t', n: 5, o: { r: '?ref=abcdefgh' } }), { a: 'https://x.y/', b: 'https://x.y/c/egg?side=protest', c: 'https://x.y/?side=protest#t', n: 5, o: { r: '' } });
});
test('the list and its words', () => {
  assert.deepEqual(inOrder([{ c: 'a', at: 9 }, { c: 'b', at: 1, on: 1 }, { c: 'c', at: 20 }]).map((f) => f.c), ['b', 'c', 'a']); assert.deepEqual([0, 60e3 * 5, 3600e3, DAY * 3].map(ago), ['just now', '5 minutes ago', '1 hour ago', '3 days ago']);
});
test('the owner sees everybody with their numbers, and only with the password', async () => {
  const g = setup({ ADS_ADMIN_KEY: 'pw' }), list = async (pass) => { const r = await g.s.fetch(new Request('https://game.test/api/friends/players', { headers: pass ? { 'X-Ads-Admin': pass } : {} })); return [r.status, await r.json()]; };
  const a = await g.hi({ n: 'Rana' }), b = await g.hi({ n: 'Omar', ref: a.c }); await g.say(a, { t: 'at', w: { side: 'drive' } }); await g.say(a, { t: 'at', w: null }); await g.say(a, { t: 'at', w: { side: 'forces', place: 'serail' } }); g.clock.at += 90e3; g.leave(b); g.clock.at += 30e3;
  for (const bad of ['', 'nope', 'pw ' + 'x']) { const [s, v] = await list(bad); assert.equal(s, 403); assert.ok(!v.players); } const none = setup(); assert.equal((await none.s.fetch(new Request('https://game.test/api/friends/players', { headers: { 'X-Ads-Admin': '' } }))).status, 403, 'no password set, no list');
  const [s, v] = await list('pw'), by = Object.fromEntries(v.players.map((p) => [p.name, p])); assert.equal(s, 200); assert.equal(v.total, 2); assert.ok(!JSON.stringify(v).includes(a.k)); assert.ok(v.players.every((p) => !('key' in p)));
  assert.deepEqual([by.Rana.visits, by.Rana.games, by.Rana.secs, by.Rana.friends, by.Rana.brought, by.Rana.on, by.Rana.w], [1, 2, 120, 1, 1, 1, { side: 'forces', place: 'serail' }]); assert.deepEqual([by.Omar.visits, by.Omar.games, by.Omar.secs, by.Omar.brought, by.Omar.on], [1, 0, 90, 0, undefined]);
  g.leave(await g.hi({ c: b.c, k: b.k })); assert.equal((await list('pw'))[1].players.find((p) => p.code === b.c).visits, 1, 'a lost connection is not a new visit'); g.clock.at += 31 * 60e3; await g.hi({ c: b.c, k: b.k }); assert.equal((await list('pw'))[1].players.find((p) => p.code === b.c).visits, 2);
});
test('profiles from before the counts are kept, and start at 0', () => {
  const db = new DatabaseSync(':memory:'), sql = (q, ...v) => db.prepare(q).all(...v); sql('CREATE TABLE players (code TEXT PRIMARY KEY, key TEXT, name TEXT, pic TEXT, made INTEGER, seen INTEGER)'); sql("INSERT INTO players VALUES ('abcdefgh', 'k', 'Rana', NULL, 1, 1)");
  for (let i = 0; i < 2; i++) { const [p] = new Circle(sql, () => 5).everybody().players; assert.deepEqual([p.name, p.visits, p.games, p.secs], ['Rana', 0, 0, 0]); }
});
test('the table sorts by any column, with nameless players last by name', () => {
  const l = [{ code: 'a', name: '', seen: 3, games: 1 }, { code: 'b', name: 'Omar', seen: 2, games: 5 }, { code: 'c', name: 'rana', seen: 1, games: 5 }], ids = (...q) => sorted(l, ...q).map((p) => p.code).join('');
  assert.equal(ids('seen', -1), 'abc'); assert.equal(ids('name', 1), 'bca'); assert.equal(ids('name', -1), 'cba'); assert.equal(ids('games', -1), 'bca'); assert.equal(found(l, ' RAN').length, 1); assert.deepEqual([59, 3599, 3660].map(spent), ['59 s', '59 min', '1 h 1 min']);
});
