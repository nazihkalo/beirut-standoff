import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { Wanted, SHARED } from '../cloudflare/wanted.mjs';
import { tally } from '../public/start-wanted.js';
import worker from '../cloudflare/worker.mjs';

function setup() {
  const db = new DatabaseSync(':memory:'), clock = { t: Date.parse('2026-12-30T10:00Z') }, box = new Wanted({ storage: { sql: { exec: (q, ...v) => ({ toArray: () => db.prepare(q).all(...v) }) } } }, {}, () => clock.t), env = { WANTED: { idFromName: (n) => n, get: () => box } };
  const ask = async (body, { ip = '192.0.2.1', site = 'same-origin', method = body ? 'POST' : 'GET' } = {}) => { const r = await worker.fetch(new Request('https://x.test/api/wanted', { method, headers: { 'Sec-Fetch-Site': site, 'CF-Connecting-IP': ip }, ...(body && { body: typeof body === 'string' ? body : JSON.stringify(body) }) }), env, {}); return { status: r.status, ...(await r.json()) }; };
  return { db, clock, ask };
}
test('a browser counts once per city, and may ask for several', async () => {
  const { ask } = setup(), a = crypto.randomUUID(), b = crypto.randomUUID(); assert.deepEqual((await ask()).votes, {});
  assert.deepEqual((await ask({ city: 'Doha', who: a })).votes, { Doha: 1 }); assert.deepEqual((await ask({ city: 'Doha', who: a })).votes, { Doha: 1 }); assert.deepEqual((await ask({ city: 'Doha', who: b })).votes, { Doha: 2 }); assert.deepEqual((await ask({ city: 'Amman', who: a })).votes, { Doha: 2, Amman: 1 }); assert.deepEqual((await ask()).votes, { Doha: 2, Amman: 1 });
});
test('nonsense, unknown and built cities, and other sites are refused', async () => {
  const { ask } = setup(), who = crypto.randomUUID(); for (const m of ['{', 'null', { city: 'Atlantis', who }, { city: 'Dubai', who }, { city: 'Doha' }, { city: 'Doha', who: 'me' }, { city: '__proto__', who }, { city: 'Doha', who, more: 'x'.repeat(400) }]) assert.equal((await ask(m)).status, 400, JSON.stringify(m));
  assert.equal((await ask({ city: 'Doha', who }, { site: 'cross-site' })).status, 403); assert.deepEqual((await ask()).votes, {});
  assert.equal((await worker.fetch(new Request('https://x.test/api/wanted', { headers: { 'Sec-Fetch-Site': 'same-origin' } }), {}, {})).status, 404, 'Beirut Standoff has no requests');
});
test('one connection cannot flood a city, and its address is never kept', async () => {
  const { ask, db, clock } = setup(); for (let i = 0; i < SHARED; i++) assert.equal((await ask({ city: 'Doha', who: crypto.randomUUID() })).status, 200);
  assert.equal((await ask({ city: 'Doha', who: crypto.randomUUID() })).status, 429); assert.equal((await ask({ city: 'Doha', who: crypto.randomUUID() }, { ip: '192.0.2.2' })).votes.Doha, SHARED + 1);
  const all = ['votes', 'lately', 'salt'].map((t) => JSON.stringify(db.prepare(`SELECT * FROM ${t}`).all())).join(); assert.ok(!all.includes('192.0.2')); clock.t += 864e5; assert.equal((await ask({ city: 'Doha', who: crypto.randomUUID() })).status, 200); assert.equal(db.prepare('SELECT COUNT(*) AS n FROM lately').get().n, 1, 'yesterday is forgotten');
});
test('the count reads well', () => { assert.equal(tally(0), 'Be the first to ask for it.'); assert.equal(tally(1), '1 request so far.'); assert.equal(tally(1234), '1,234 requests so far.'); assert.equal(tally(null), ''); });
