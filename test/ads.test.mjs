import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createHmac } from 'node:crypto';
import { Desk, Stripe, PATIENCE, readPicture } from '../cloudflare/ads.mjs';
import worker from '../cloudflare/worker.mjs';
import { quote, whole, priceOf, cleanLink, KINDS, LEAST, PACKS, TIERS, WEEK, VIEW } from '../public/ads/rules.js';
import { SPOTS, SPOT } from '../public/ads/spots.js';
import { Counter, shareOf } from '../public/ads/boards.js';
import { idOf } from '../public/ads/standing.js';
import { warp, CORNERS } from '../public/ads/scene.js';
import { AUDIENCE, COMMENTS, LINKS } from '../public/ads/audience.js';

const jpeg = (w, h) => Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0, 11, 8, h >> 8, h & 255, w >> 8, w & 255, 1, 1, 0x11, 0, 0xff, 0xd9]).toString('base64');
const ART = { big: jpeg(1024, 512), street: jpeg(512, 880) }, BIG = SPOTS.filter((s) => s.kind === 'big').slice(0, 4).map((s) => s.id);
/** A desk with a pretend Stripe and a clock that can be turned. */
function setup(over = {}) {
  const db = new DatabaseSync(':memory:'), clock = { t: Date.parse('2026-12-29T10:00Z') }, calls = [], pay = new Map(); let n = 0;
  const stripe = new Stripe('sk_test_x', async (url, o) => {
    const path = url.replace('https://api.stripe.com/v1/', ''), form = Object.fromEntries(new URLSearchParams(o.body || '')); calls.push({ path, form, headers: o.headers }); let m;
    if (path === 'checkout/sessions') { const id = 'cs_' + ++n; pay.set(id, { id: 'pi_' + n, status: 'requires_payment_method', amount: +form['line_items[0][price_data][unit_amount]'] }); return Response.json({ id, url: 'https://checkout.stripe.com/' + id }); }
    if ((m = /^checkout\/sessions\/(\w+)\?/.exec(path))) return Response.json({ id: m[1], payment_intent: pay.get(m[1]) }); return Response.json({ id: 'ok' });
  });
  const desk = new Desk((q, ...v) => db.prepare(q).all(...v.map((x) => x ?? null)), { stripe, hook: 'whsec', admin: 'pw', now: () => clock.t, ...over });
  const call = async (path, body, headers = {}) => { const r = await desk.fetch(new Request('https://game.test/api/ads/' + path, { method: body ? 'POST' : 'GET', headers, ...(body && { body: typeof body === 'string' ? body : JSON.stringify(body) }) })); return { status: r.status, ...(await r.json()) }; };
  const book = (spots = BIG.slice(0, 1), more = {}) => call('order', { name: 'Shop', email: 'a@b.co', link: 'example.com', weeks: 1, spots, rules: true, art: ART, total: quote(spots.map((s) => SPOT.get(s)), more.weeks || 1, SPOTS, new Set(desk.taken().keys())).total, ...more });
  const tell = (session, sig) => { const body = JSON.stringify({ type: 'checkout.session.completed', data: { object: { id: session } } }), t = Math.floor(clock.t / 1000); return call('stripe', body, { 'Stripe-Signature': sig ?? `t=${t},v1=${createHmac('sha256', 'whsec').update(`${t}.${body}`).digest('hex')}` }); };
  const authorise = async (k) => { pay.get('cs_' + k).status = 'requires_capture'; return tell('cs_' + k); }, decide = (order, what) => call('decide', { order, do: what, note: 'n' }, { 'X-Ads-Admin': 'pw' }), mine = (o) => call('mine?order=' + o.order, null, { 'X-Ads-Key': o.key });
  return { desk, clock, calls, pay, call, book, tell, authorise, decide, mine };
}

test('a whole neighborhood of the dearest kind costs $15 a week, and nothing costs more', () => {
  const of = (a) => SPOTS.filter((s) => s.area === a), cost = (l, w = 1) => quote(l, w, SPOTS).total; assert.equal(cost(of('Downtown')), 1500); assert.equal(cost(of('Beirut Airport')), 1500);
  for (const a of new Set(SPOTS.map((s) => s.area))) { const w = whole(a, SPOTS), l = of(a); if (w) assert.ok(w.price <= 1500 && w.price <= w.apart * 0.6, a); for (let i = 1; i <= l.length; i++) { const q = quote(l.slice(0, i), 1, SPOTS); if (w) assert.ok(q.total <= Math.max(LEAST, w.price), `${a}: part of it costs more than all of it`); assert.equal(q.full - q.lines.reduce((c, x) => c + x.cents, 0) + q.least, q.total, 'the lines add up'); } }
  for (const t of [...TIERS, ...PACKS]) for (const a of t.areas) assert.ok(of(a).length, `${a} is spelled as in spots.js`);
});
test('the more boards, weeks and whole neighborhoods, the cheaper', () => {
  const d = SPOTS.filter((s) => s.area === 'Downtown' && s.kind === 'street'), P = 100, all = (...l) => SPOTS.filter((s) => l.includes(s.area)), cost = (l, w = 1, taken) => quote(l, w, SPOTS, taken).total;
  assert.equal(cost(d.slice(0, 1)), LEAST); assert.equal(cost(d.slice(0, 6)), 6 * P * 0.9); assert.equal(cost(d.slice(0, 10)), 10 * P * 0.8); assert.equal(cost(d.slice(0, 26)), 1500, 'part of downtown never costs more than all of it'); assert.equal(cost(d.slice(0, 6), 4), 3 * 6 * P * 0.9, 'four weeks for the price of three');
  assert.equal(cost(all('Downtown', 'Beirut Airport')), 3e3 * 0.9); assert.equal(quote(d, 1, SPOTS).near.area, 'Downtown'); assert.equal(cost([]), 0); const cheap = SPOTS.find((s) => priceOf(s, SPOTS) === 100); assert.equal(cost([cheap]), LEAST, 'the smallest booking');
  const gone = new Set(d.slice(0, 5).map((s) => s.id)); assert.deepEqual(quote(all('Downtown').filter((s) => !gone.has(s.id)), 1, SPOTS, gone).areas, ['Downtown'], 'rented boards are not needed for a whole neighborhood');
});
test('links lead to ordinary secure pages only', () => {
  assert.equal(cleanLink('example.com/a'), 'https://example.com/a'); for (const bad of ['http://a.com', 'javascript:alert(1)', 'https://a:b@c.com', 'https://localhost', 'https://10.0.0.1', 'https://a.com:81', 'data:text/html,x', 'a b.com', '']) assert.equal(cleanLink(bad), '', bad);
});
test('only real pictures of the right size are taken', () => {
  assert.equal(readPicture(ART.big, [1024, 512]).type, 'image/jpeg'); for (const bad of [jpeg(10, 10), btoa('<svg onload=alert(1)>'), '%%', undefined, btoa('GIF89a')]) assert.throws(() => readPicture(bad, [1024, 512]), { status: 400 });
});
test('a booking is authorised, approved, charged once, shown, and ends', async () => {
  const s = setup(), o = await s.book(BIG.slice(0, 2)); assert.match(o.pay, /^https:\/\/checkout\.stripe\.com/); const f = s.calls[0].form; assert.equal(f['payment_intent_data[capture_method]'], 'manual'); assert.equal(f['allowed_payment_method_types[0]'], 'card'); assert.equal(f['managed_payments[enabled]'], 'false'); assert.equal(f['line_items[0][price_data][unit_amount]'], '500');
  assert.equal((await s.mine(o)).state, 'draft'); assert.equal((await s.call('live')).ads.length, 0); assert.equal((await s.call('market')).taken.length, 0, 'unpaid bookings block nothing');
  await s.authorise(1); assert.equal((await s.mine(o)).state, 'review'); assert.equal((await s.call('market')).taken.length, 2); assert.equal((await s.call('live')).ads.length, 0, 'nothing shows before approval');
  assert.equal((await s.decide(o.order, 'approve')).status, 200); assert.equal(s.calls.filter((c) => c.path === 'payment_intents/pi_1/capture').length, 1); assert.equal((await s.decide(o.order, 'approve')).status, 409);
  const [ad] = (await s.call('live')).ads; assert.deepEqual([...ad.spots].sort(), BIG.slice(0, 2).sort()); assert.ok(!JSON.stringify(ad).includes('a@b.co'), 'the email stays private');
  s.clock.t += WEEK + 1; assert.equal((await s.call('live')).ads.length, 0); assert.equal((await s.mine(o)).state, 'ended'); assert.equal((await s.call('market')).taken.length, 0);
});
test('two people cannot rent the same board, and the slower one never pays', async () => {
  const s = setup(), a = await s.book(), b = await s.book(BIG.slice(0, 2)); await s.authorise(2); await s.authorise(1); assert.equal((await s.mine(b)).state, 'review'); assert.equal((await s.mine(a)).state, 'void'); assert.ok(s.calls.some((c) => c.path === 'payment_intents/pi_1/cancel')); assert.ok(!s.calls.some((c) => c.path.endsWith('capture')));
  assert.equal((await s.book()).status, 409);
});
test('a refused booking gives the hold on the card back, and so does time', async () => {
  const s = setup(), a = await s.book(); await s.authorise(1); await s.decide(a.order, 'refuse'); assert.ok(s.calls.some((c) => c.path === 'payment_intents/pi_1/cancel')); assert.equal((await s.mine(a)).state, 'refused');
  const b = await s.book(); await s.authorise(2); s.clock.t += PATIENCE; assert.equal((await s.mine(b)).state, 'lapsed'); assert.equal((await s.decide(b.order, 'approve')).status, 409); assert.equal((await s.book()).status, 200);
});
test('a live ad can be taken down', async () => { const s = setup(), a = await s.book(); await s.authorise(1); await s.decide(a.order, 'approve'); await s.decide(a.order, 'remove'); assert.equal((await s.call('live')).ads.length, 0); assert.equal((await s.mine(a)).state, 'removed'); });
test('the server sets the price and checks everything', async () => {
  const s = setup(); assert.equal((await s.book(BIG.slice(0, 1), { total: 1 })).status, 409); for (const bad of [{ spots: ['b1_1'], total: 0 }, { weeks: 3 }, { link: 'javascript:1' }, { email: 'x' }, { name: ' ' }, { rules: false }, { art: {} }]) assert.equal((await s.book(BIG.slice(0, 1), bad)).status, 400, JSON.stringify(bad)); assert.equal(s.calls.length, 0);
});
test('doors stay shut without the right key', async () => {
  const s = setup(), a = await s.book(); assert.equal((await s.mine({ ...a, key: 'x' })).status, 403); assert.equal((await s.call('queue')).status, 403); assert.equal((await s.call('decide', { order: a.order, do: 'approve' }, { 'X-Ads-Admin': 'no' })).status, 403); assert.equal((await s.call('practice', { order: a.order, key: a.key })).status, 404, 'no practice bookings where real ones are sold');
  s.pay.get('cs_1').status = 'requires_capture'; assert.equal((await s.tell('cs_1', 't=1,v1=00')).status, 400); assert.equal((await s.tell('cs_1', '')).status, 400);
});
test('nothing is on sale until payment, messages and review are set up', async () => { for (const o of [{ admin: '' }, { hook: '' }, { stripe: null }]) { const s = setup(o); assert.equal((await s.call('live')).open, false); assert.equal((await s.book()).status, 503); } });
test('views go to whoever rents the board, and one report cannot claim much', async () => {
  const s = setup(), a = await s.book(); await s.authorise(1); await s.decide(a.order, 'approve'); const [mineId, other] = BIG;
  await s.call('seen', { s: [[mineId, 2, 9, 1], [mineId, 2, 9, 1], [other, 1, 3, 1], ['b0_0', 1, 1, 0], [BIG[2], 1e9, 1e9, -4], null], f: [a.order, a.order, 'nobody'] });
  const m = await s.mine(a); assert.deepEqual(m.boards, [{ spot: mineId, views: 2, secs: 9, clicks: 1 }]); assert.deepEqual(m.reach.map((r) => r.n), [1]); const seen = (await s.call('market')).seen; assert.equal(seen[other], 1); assert.equal(seen[BIG[2]], 6); assert.equal(seen.b0_0, undefined);
});
test('a view takes a second without a break, and a glance away is not a new one', () => {
  const c = new Counter(), on = new Map([['b1', 'o']]); for (let t = 0; t < 0.8; t += 0.2) c.look(on, t, 0.2); c.look(new Map(), 1, 0.2); assert.equal(c.take(), null);
  let t = 2; const watch = (secs) => { for (let i = 0; i < Math.round(secs / 0.2); i++) c.look(on, t += 0.2, 0.2); }, away = (secs) => { for (let i = 0; i < Math.round(secs / 0.2); i++) c.look(new Map(), t += 0.2, 0.2); };
  watch(3); away(5); watch(2); assert.deepEqual(c.take(), { s: [['b1', 1, 5, 0]], f: ['o'] }); away(VIEW.again + 1); watch(2); assert.deepEqual(c.take(), { s: [['b1', 1, 2, 0]], f: [] });
  assert.ok(shareOf(1.04, 1.8, 1, 5, 62, 1.6) > VIEW.share && shareOf(1.04, 1.8, 1, 30, 62, 1.6) < VIEW.share);
});
test('the list of boards is sound', () => { assert.ok(SPOTS.length > 500); assert.equal(SPOT.size, SPOTS.length); for (const s of SPOTS) { assert.equal(idOf(s.kind, s.x, s.z), s.id); assert.ok(s.area); } });
test('online, Stripe may knock from outside, everybody else only from the game', async () => {
  const got = [], env = { ADS: { idFromName: (n) => n, get: () => ({ fetch: async (r) => { got.push(new URL(r.url).pathname); return new Response('{}'); } }) } }, go = (p, method, h = {}) => worker.fetch(new Request('https://game.test/api/ads/' + p, { method, headers: h }), env, {});
  assert.equal((await go('stripe', 'POST')).status, 200); assert.equal((await go('live', 'GET')).status, 403); assert.equal((await go('live', 'GET', { 'Sec-Fetch-Site': 'same-origin' })).status, 200); assert.deepEqual(got, ['/api/ads/stripe', '/api/ads/live']);
});
test('the owner gets one email per booking and one reminder, and a broken post never breaks a booking', async () => {
  const sent = [], alarms = []; let broken = true; const s = setup({ mail: async (m) => { if (broken) throw new Error('down'); sent.push(m); }, wake: (t) => alarms.push(t) }), o = await s.book(BIG.slice(0, 2), { name: 'Shop\r\nBcc: x@y.z' }); assert.equal(alarms.length, 0, 'nothing for a draft');
  assert.equal((await s.authorise(1)).status, 200); assert.equal((await s.mine(o)).state, 'review'); assert.equal(alarms.at(-1), s.clock.t, 'at once'); await s.desk.post(); assert.equal(sent.length, 0); assert.equal(alarms.at(-1), s.clock.t + 6e5, 'again later');
  broken = false; s.clock.t += 6e5; await s.desk.post(); await s.desk.post(); assert.equal(sent.length, 1); assert.match(sent[0].subject, /^New ad booking: Shop Bcc: x@y\.z, \$5$/); assert.match(sent[0].text, /ads\/review/); assert.ok(!sent[0].text.includes(o.key)); assert.equal(alarms.at(-1), s.clock.t - 6e5 + 4 * 864e5);
  s.clock.t = alarms.at(-1); await s.desk.post(); await s.desk.post(); assert.equal(sent.length, 2); assert.match(sent[1].subject, /^2 days left/);
  await s.book(BIG.slice(2, 3)); await s.authorise(2); await s.desk.post(); assert.equal(sent.length, 3); const p = await s.book(BIG.slice(3, 4)); await s.authorise(3); await s.decide(p.order, 'refuse'); await s.desk.post(); assert.equal(sent.length, 3, 'already decided');
  assert.equal((await s.call('hello', {})).status, 403); assert.equal((await s.call('hello', {}, { 'X-Ads-Admin': 'pw' })).status, 200); assert.equal(sent.length, 4);
});
test('the preview puts the corners of an ad on the corners of the board', () => {
  for (const [kind, c] of Object.entries(CORNERS)) {
    const [w, h] = KINDS[kind].art, p = c.map(([x, y]) => [x * 1600, y * 900]), m = warp(w, h, p);
    [[0, 0], [w, 0], [w, h], [0, h]].forEach(([x, y], i) => { const d = m[3] * x + m[7] * y + m[15]; assert.ok(Math.hypot((m[0] * x + m[4] * y + m[12]) / d - p[i][0], (m[1] * x + m[5] * y + m[13]) / d - p[i][1]) < 1e-6, `${kind} ${i}`); });
  }
});
test('what the shop says about the players adds up, and its links are safe', () => {
  const A = AUDIENCE; assert.ok(A.players <= A.visitors && A.phones <= A.visitors && A.top.length < A.countries && A.top.reduce((c, [, n]) => c + n, 0) < A.visitors); assert.ok(Date.parse(A.from) <= Date.parse(A.to));
  for (const l of [...LINKS.map((q) => q[1]), ...COMMENTS.map((q) => q.link)]) assert.match(l, /^https:\/\/(www\.)?(reddit|instagram|x|tiktok)\.com\//); for (const c of COMMENTS) assert.ok(c.text && c.by);
});
test('no page load reads whole tables, also in a database from before the indexes', () => {
  const db = new DatabaseSync(':memory:'), asked = new Set(), now = Date.parse('2026-12-29T10:00Z'), sql = (q, ...v) => { asked.add(q); return db.prepare(q).all(...v.map((x) => x ?? null)); }, open = () => new Desk(sql, { admin: 'pw', test: true, now: () => now }), names = () => db.prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND sql IS NOT NULL ORDER BY name").all().map((r) => r.name);
  open(); for (const n of names()) db.exec('DROP INDEX ' + n); sql("INSERT INTO orders (id, name, link, state, begins, ends) VALUES ('a', 'A', 'https://a.com', 'live', 1, ?)", now + WEEK); sql("INSERT INTO art VALUES ('p', 'a', 'big', 'image/jpeg', NULL)"); // what an older version left behind
  const desk = open(); open(); assert.deepEqual(names(), ['art_order', 'orders_state']); assert.deepEqual({ ...desk.live().ads[0].art }, { big: 'p' });
  asked.clear(); desk.live(); desk.market(); desk.count({ s: [[BIG[0], 1, 1, 0]], f: ['a'] }); desk.sweep(); assert.ok(asked.size >= 8);
  for (const q of asked) for (const { detail } of db.prepare('EXPLAIN QUERY PLAN ' + q).all(...Array(q.split('?').length - 1).fill(1))) assert.ok(!/^SCAN (?!CONSTANT)/.test(detail), `${detail}: ${q}`);
});
test('the indexes change no order: ads by start and then by booking, rented boards by booking, pictures as they were sent', () => {
  const s = setup(), now = s.clock.t, add = (id, weeks, spots) => { s.desk.sql("INSERT INTO orders (id, name, link, state, begins, ends) VALUES (?, ?, 'https://a.com', 'live', ?, ?)", id, id, now, now + weeks * WEEK); for (const b of spots) s.desk.sql('INSERT INTO booked VALUES (?, ?)', id, b); for (const k of ['street', 'big']) s.desk.sql('INSERT INTO art VALUES (?, ?, ?, ?, NULL)', k + id, id, k, 'x'); };
  const [a, b, c] = [...BIG].sort(); add('m', 4, [a]); add('z', 1, [b]); add('c', 2, [c]);
  assert.deepEqual(s.desk.live().ads.map((o) => o.id), ['m', 'z', 'c']); assert.deepEqual(s.desk.market().taken, [c, a, b]); assert.deepEqual(Object.keys(s.desk.live().ads[0].art), ['street', 'big']);
});
test('the shop counts what ended or removed ads were seen, for as long as it counts everything else', async () => {
  const s = setup(), seen = () => s.desk.market().seen[BIG[0]] || 0, look = () => s.desk.count({ s: [[BIG[0], 2, 9, 0]], f: [] }), rent = async (n) => { const o = await s.book(BIG.slice(0, 1)); await s.authorise(n); await s.decide(o.order, 'approve'); return o; };
  look(); assert.equal(seen(), 2); const o = await rent(1); look(); await s.decide(o.order, 'remove'); assert.equal(seen(), 4, 'removed'); s.clock.t += WEEK; assert.equal(seen(), 4, 'the last day that counts'); s.clock.t += 864e5; assert.equal(seen(), 0);
  await rent(2); s.clock.t += WEEK - 1; look(); s.clock.t += 2; assert.equal(seen(), 2, 'ended'); s.clock.t += WEEK; assert.equal(seen(), 2); s.clock.t += 864e5; assert.equal(seen(), 0);
});
