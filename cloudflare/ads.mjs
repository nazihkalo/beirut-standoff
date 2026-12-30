// Renting out the advertising boards of the game: bookings, payment, approval, and how often every board was seen.
// `Desk` does all the work on any SQLite database. Online it lives in one Durable Object, so two people can never rent the same board; on your own computer server.mjs runs the same code.
//
// The life of a booking: draft (not paid yet) -> review (the card is authorised, the boards are kept) -> live (approved and charged) or refused (never charged).
// Also: void (somebody else was faster, never charged), lapsed (nobody reviewed it in time, never charged), removed (taken down while live).
import { KINDS, MOST, WEEK, WEEKS, DAY, quote, cleanLink, hostOf, money } from '../public/ads/rules.js';
import { SPOT, SPOTS } from '../public/ads/spots.js';
import { dayOf } from '../public/today.js';

export const PATIENCE = 6 * DAY; // a card stays authorised for about 7 days, so a booking must be reviewed before that
const LAST = 2 * DAY; // this long before that, the owner is reminded once
const DRAFTS = 2 * DAY, BIGGEST = 450e3; // unpaid drafts are deleted after this; the most bytes of one picture
const REVIEW = 'https://beirutstandoff.app/ads/review';
const LIMIT = { rows: 80, views: 6, secs: 300, clicks: 5 }; // one report of a game covers about two minutes
class Refuse extends Error { constructor(status, text) { super(text); this.status = status; } }
const json = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const hex = (b) => [...new Uint8Array(b)].map((n) => n.toString(16).padStart(2, '0')).join(''), fresh = (n) => hex(crypto.getRandomValues(new Uint8Array(n))), digest = async (t) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
/** Compares without giving away how much was right. Both are digests, so they are equally long. */
const same = (a, b) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const whole = (v, most) => (Number.isFinite(v) ? Math.max(0, Math.min(most, Math.round(v))) : 0), line = (v, most) => (typeof v === 'string' ? v.replace(/[\p{Cc}\p{Cf}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, most) : '');

/** Reads an uploaded picture: base64 in, bytes and type out. Only what really is a JPEG, PNG or WebP of the right size gets through. */
export function readPicture(text, [w, h]) {
  if (typeof text !== 'string' || text.length > BIGGEST * 1.4) throw new Refuse(400, 'The picture is too large.');
  let b; try { b = Uint8Array.from(atob(text.replace(/^data:[^,]*,/, '')), (c) => c.charCodeAt(0)); } catch { throw new Refuse(400, 'The picture could not be read.'); }
  const at = (i, s) => [...s].every((c, k) => b[i + k] === c.charCodeAt(0)), size = [0, 0]; let type = '';
  if (b[0] === 0xff && b[1] === 0xd8) { type = 'image/jpeg'; for (let i = 2; i + 9 < b.length && b[i] === 0xff;) { const m = b[i + 1]; if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) { size[1] = b[i + 5] << 8 | b[i + 6]; size[0] = b[i + 7] << 8 | b[i + 8]; break; } i += 2 + (b[i + 2] << 8 | b[i + 3]); } }
  else if (b[0] === 0x89 && at(1, 'PNG\r\n') && at(12, 'IHDR')) { type = 'image/png'; size[0] = b[18] << 8 | b[19]; size[1] = b[22] << 8 | b[23]; }
  else if (at(0, 'RIFF') && at(8, 'WEBP')) { type = 'image/webp'; if (at(12, 'VP8 ')) { size[0] = (b[26] | b[27] << 8) & 0x3fff; size[1] = (b[28] | b[29] << 8) & 0x3fff; } else if (at(12, 'VP8L')) { size[0] = 1 + (b[21] | (b[22] & 0x3f) << 8); size[1] = 1 + (b[22] >> 6 | b[23] << 2 | (b[24] & 15) << 10); } else if (at(12, 'VP8X')) { size[0] = 1 + (b[24] | b[25] << 8 | b[26] << 16); size[1] = 1 + (b[27] | b[28] << 8 | b[29] << 16); } }
  if (!type || b.length > BIGGEST || size[0] !== w || size[1] !== h) throw new Refuse(400, 'The picture could not be used. Choose it again on the booking page.'); return { type, bytes: b };
}

/** Is this message really from Stripe? https://docs.stripe.com/webhooks#verify-manually */
export async function signed(header, body, secret, now) {
  const parts = (header || '').split(',').map((p) => p.split('=')), t = parts.find(([k]) => k === 't')?.[1], all = parts.filter(([k]) => k === 'v1').map(([, v]) => v || ''); if (!secret || !t || Math.abs(now / 1000 - t) > 300) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), want = hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${t}.${body}`))); return all.some((v) => same(v, want));
}

/** The few things we ask of Stripe. Card details never come near this code: people type them on Stripe's own page. */
export class Stripe {
  constructor(key, ask = (...a) => fetch(...a)) { this.key = key; this.ask = ask; }
  async call(path, form, once) {
    const r = await this.ask('https://api.stripe.com/v1/' + path, { method: form ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + this.key, 'Stripe-Version': '2026-11-18.endive', ...(form && { 'Content-Type': 'application/x-www-form-urlencoded' }), ...(once && { 'Idempotency-Key': once }) }, ...(form && { body: new URLSearchParams(form).toString() }), signal: AbortSignal.timeout(20000) });
    const v = await r.json().catch(() => ({})); if (!r.ok) { console.error('stripe:', path.split('/')[0], r.status, v.error?.code || v.error?.type || ''); throw new Refuse(502, 'The payment service did not answer as expected. Nothing was charged. Try again in a minute.'); } return v;
  }
  /** A payment page that authorises the card but does not charge it yet. Only cards (with them Apple Pay and Google Pay): the others keep an authorisation for a different time, or cannot wait at all. Managed Payments is on by default in new accounts, and refuses what we sell and the note under the button. */
  open(o, site, expires) {
    return this.call('checkout/sessions', { mode: 'payment', 'allowed_payment_method_types[0]': 'card', 'wallet_options[link][display]': 'never', 'managed_payments[enabled]': 'false', client_reference_id: o.id, customer_email: o.email, expires_at: String(Math.floor(expires / 1000)), success_url: `${site}/ads/my?order=${o.id}`, cancel_url: `${site}/ads/?back=1`,
      'payment_intent_data[capture_method]': 'manual', 'payment_intent_data[description]': `Beirut Standoff ads, booking ${o.id.slice(0, 8)}`, 'payment_intent_data[metadata][order]': o.id,
      'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': 'usd', 'line_items[0][price_data][unit_amount]': String(o.amount), 'line_items[0][price_data][product_data][name]': `${o.n} advertising ${o.n === 1 ? 'board' : 'boards'} for ${o.weeks} ${o.weeks === 1 ? 'week' : 'weeks'}`,
      'custom_text[submit][message]': 'Your card is charged only after your ad has been approved.' }, 'open-' + o.id);
  }
  async paid(session) { const s = await this.call(`checkout/sessions/${encodeURIComponent(session)}?expand[]=payment_intent`), p = s.payment_intent; return { intent: p?.id, status: p?.status, amount: p?.amount }; }
  capture(intent) { return this.call(`payment_intents/${encodeURIComponent(intent)}/capture`, {}, 'capture-' + intent); }
  cancel(intent) { return this.call(`payment_intents/${encodeURIComponent(intent)}/cancel`, {}, 'cancel-' + intent); }
}

const TABLES = [
  'CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, key TEXT, name TEXT, email TEXT, link TEXT, weeks INTEGER, amount INTEGER, n INTEGER, state TEXT, made INTEGER, paid INTEGER, begins INTEGER, ends INTEGER, session TEXT, intent TEXT, note TEXT)',
  'CREATE TABLE IF NOT EXISTS booked (order_id TEXT, spot TEXT, PRIMARY KEY (order_id, spot)) WITHOUT ROWID',
  'CREATE TABLE IF NOT EXISTS art (id TEXT PRIMARY KEY, order_id TEXT, kind TEXT, type TEXT, bytes BLOB)',
  'CREATE TABLE IF NOT EXISTS seen (order_id TEXT, day TEXT, spot TEXT, views INTEGER, secs INTEGER, clicks INTEGER, PRIMARY KEY (order_id, day, spot)) WITHOUT ROWID', // order_id is empty while nobody rents the board
  'CREATE TABLE IF NOT EXISTS reach (order_id TEXT, day TEXT, n INTEGER, PRIMARY KEY (order_id, day)) WITHOUT ROWID',
  'CREATE TABLE IF NOT EXISTS mailed (order_id TEXT, what TEXT, PRIMARY KEY (order_id, what)) WITHOUT ROWID', // emails to the owner that have left: new, last
  // Without these, every page load reads all bookings and, once per running ad, all pictures. An older database gets them on its next start: that writes one row per booking and per picture, once.
  // There is none on `seen` on purpose: every count would then write two rows instead of one, and the free plan has far fewer writes than reads. market() finds its rows by booking and day, as they are stored.
  'CREATE INDEX IF NOT EXISTS orders_state ON orders (state, ends)',
  'CREATE INDEX IF NOT EXISTS art_order ON art (order_id)'];

export class Desk {
  /** `sql(query, ...values)` returns rows. `test`: practise without real payments. `admin`: the password of the review page. `mail({ subject, text })` writes to the owner. `wake(time)` asks for post() to be called then. */
  constructor(sql, { stripe = null, hook = '', admin = '', test = false, mail = null, wake = null, now = Date.now } = {}) { Object.assign(this, { sql, stripe, hook, admin, test: test && !stripe, mail, wake, now }); for (const t of TABLES) sql(t); }
  /** Nothing is sold until somebody can be paid, be told about it, and review what is sold. */
  get open() { return !!this.admin && (this.test || !!(this.stripe && this.hook)); }

  async fetch(req) {
    const url = new URL(req.url), path = url.pathname.replace(/^\/api\/ads/, ''), post = req.method === 'POST', body = async (most = 2e6) => { if (+req.headers.get('Content-Length') > most) throw new Refuse(413, 'Too large.'); const t = await req.text(); if (t.length > most) throw new Refuse(413, 'Too large.'); try { const v = JSON.parse(t); if (v && typeof v === 'object') return v; } catch {} throw new Refuse(400, 'Bad request.'); };
    try {
      if (post && path === '/stripe') return await this.told(await req.text(), req.headers.get('Stripe-Signature'));
      if (path === '/live' && !post) return json(this.live());
      if (path === '/market' && !post) return json(this.market());
      if (path === '/order' && post) return json(await this.order(await body(), url.origin));
      if (path === '/mine' && !post) return json(await this.mine(url.searchParams.get('order'), req.headers.get('X-Ads-Key')));
      if (path === '/seen' && post) { this.count(await body(2e4)); return json({ ok: true }); }
      if (path === '/practice' && post && this.test) { const m = await body(1e3); await this.owner(m.order, m.key); this.hold(m.order, 'practice'); return json({ ok: true }); }
      if (path === '/queue' && !post) { await this.boss(req); return json(this.queue()); }
      if (path === '/hello' && post) { await this.boss(req); if (!this.mail) throw new Refuse(409, 'Emails are not set up yet.'); try { await this.mail({ subject: 'Test: booking emails work', text: 'You will get an email like this for every new ad booking.' }); } catch (e) { console.error('mail:', e.code || '', e.message); throw new Refuse(502, `The email could not be sent (${e.code || 'no reason given'}).`); } return json({ ok: true }); }
      if (path === '/decide' && post) { await this.boss(req); return json(await this.decide(await body(5e3))); }
      const pic = /^\/art\/([0-9a-f]{32})$/.exec(path); if (pic && !post) { const [a] = this.sql('SELECT type, bytes FROM art WHERE id = ?', pic[1]); if (a) return new Response(a.bytes, { headers: { 'Content-Type': a.type, 'Cache-Control': 'private, max-age=604800, immutable', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'" } }); }
      throw new Refuse(404, 'Not found.');
    } catch (e) { if (!e.status) console.error('ads:', e.message); return json({ error: e.status ? e.message : 'Something went wrong. Try again in a minute.' }, e.status || 500); }
  }
  async boss(req) { if (!this.admin || !same(await digest(req.headers.get('X-Ads-Admin') || ''), await digest(this.admin))) throw new Refuse(403, 'That is not the right password.'); }
  async owner(id, key) { const [o] = this.sql('SELECT * FROM orders WHERE id = ?', String(id || '')), k = await digest(String(key || '')); if (!o || !same(k, o.key)) throw new Refuse(403, 'This booking cannot be opened. Use the private link you got when you booked.'); return o; }

  // ---------- what is rented ----------
  /** Boards nobody else can have now: name of the board -> booking. */
  taken() { const now = this.now(); return new Map(this.sql("SELECT b.spot, b.order_id FROM booked b JOIN orders o ON o.id = b.order_id WHERE (o.state = 'review' AND o.paid > ?) OR (o.state = 'live' AND o.ends > ?) ORDER BY b.order_id, b.spot", now - PATIENCE, now).map((r) => [r.spot, r.order_id])); }
  arts(id) { return Object.fromEntries(this.sql('SELECT id, kind FROM art WHERE order_id = ?', id).map((a) => [a.kind, a.id])); }
  spots(id) { return this.sql('SELECT spot FROM booked WHERE order_id = ?', id).map((r) => r.spot); }
  /** What the game hangs up. */
  live() { const now = this.now(); return { open: this.open, test: this.test, ads: this.sql("SELECT id, name, link FROM orders WHERE state = 'live' AND ends > ? ORDER BY begins, rowid", now).map((o) => ({ ...o, host: hostOf(o.link), art: this.arts(o.id), spots: this.spots(o.id) })) }; }
  /** What the shop shows: which boards are gone, and how often each was seen in the last seven full days and today. */
  market() {
    const from = this.now() - WEEK; // only a booking that still ran on one of these days can have been seen on them, so the others are not looked at ('' is every board nobody rented). Two days more, because a day starts before `from`
    return { open: this.open, test: this.test, taken: [...this.taken().keys()], seen: Object.fromEntries(this.sql("SELECT spot, SUM(views) AS n FROM seen WHERE order_id IN (SELECT '' UNION ALL SELECT id FROM orders WHERE state IN ('live', 'removed') AND ends > ?) AND day >= ? GROUP BY spot", from - 2 * DAY, dayOf(from)).map((r) => [r.spot, r.n])) };
  }

  // ---------- booking ----------
  async order(m, site) {
    if (!this.open) throw new Refuse(503, 'Ad space is not on sale yet.');
    const name = line(m.name, 40), email = line(m.email, 120), link = cleanLink(m.link), list = [...new Set(Array.isArray(m.spots) ? m.spots.slice(0, MOST + 1) : [])], spots = list.map((id) => SPOT.get(id));
    if (!name) throw new Refuse(400, 'Tell us the name of the advertiser.'); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Refuse(400, 'That email address does not look right.'); if (!link) throw new Refuse(400, 'The link must be a normal https address, such as example.com.');
    if (!WEEKS.includes(m.weeks)) throw new Refuse(400, 'Choose for how long.'); if (!spots.length || spots.length > MOST || spots.some((s) => !s)) throw new Refuse(400, 'Choose your boards first.'); if (m.rules !== true) throw new Refuse(400, 'Please agree to the ad rules.');
    const pics = Object.keys(KINDS).filter((k) => spots.some((s) => s.kind === k)).map((k) => ({ kind: k, ...readPicture(m.art?.[k], KINDS[k].art) }));
    const id = fresh(16), key = fresh(24), hash = await digest(key), now = this.now(), taken = this.taken(), gone = list.filter((s) => taken.has(s)); if (gone.length) throw Object.assign(new Refuse(409, `${gone.length === 1 ? 'One of your boards was' : `${gone.length} of your boards were`} just rented by somebody else. Reload the map and choose again.`));
    const q = quote(spots, m.weeks, SPOTS, new Set(taken.keys())); if (q.total !== m.total) throw new Refuse(409, `The price is now ${money(q.total)}. Reload the page and check it.`);
    this.sweep(); const o = { id, email, weeks: m.weeks, amount: q.total, n: q.n };
    this.sql('INSERT INTO orders (id, key, name, email, link, weeks, amount, n, state, made) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', id, hash, name, email, link, m.weeks, q.total, q.n, 'draft', now);
    for (const s of list) this.sql('INSERT INTO booked (order_id, spot) VALUES (?, ?)', id, s); for (const p of pics) this.sql('INSERT INTO art (id, order_id, kind, type, bytes) VALUES (?, ?, ?, ?, ?)', fresh(16), id, p.kind, p.type, p.bytes);
    if (this.test) return { order: id, key, pay: null };
    const s = await this.stripe.open(o, site, now + 60 * 60e3); this.sql('UPDATE orders SET session = ? WHERE id = ?', s.id, id); return { order: id, key, pay: s.url };
  }
  /** Drafts that were never paid leave nothing behind. */
  sweep() { for (const { id } of this.sql("SELECT id FROM orders WHERE state = 'draft' AND made < ?", this.now() - DRAFTS)) for (const [t, c] of [['art', 'order_id'], ['booked', 'order_id'], ['orders', 'id']]) this.sql(`DELETE FROM ${t} WHERE ${c} = ?`, id); }
  /** The money is there: keep the boards for this booking. False if somebody else was faster. Nothing may wait in here, or two bookings could both get through. */
  hold(id, intent) {
    const [o] = this.sql('SELECT state FROM orders WHERE id = ?', id); if (o?.state !== 'draft') return true; const taken = this.taken(), ok = !this.spots(id).some((s) => taken.has(s));
    this.sql('UPDATE orders SET state = ?, paid = ?, intent = ?, note = ? WHERE id = ?', ok ? 'review' : 'void', this.now(), intent, ok ? null : 'Somebody else rented one of these boards a moment before you. Your card was not charged.', id); if (ok) this.ring(); return ok;
  }
  /** Asks Stripe whether a draft has been paid. Both the message from Stripe and the visitor's return lead here, in any order. */
  async check(o) { if (o.state !== 'draft' || !o.session || !this.stripe) return; const p = await this.stripe.paid(o.session); if (p.status !== 'requires_capture' || p.amount !== o.amount) return; if (!this.hold(o.id, p.intent)) await this.stripe.cancel(p.intent); }
  async told(body, header) {
    if (!this.stripe || !(await signed(header, body, this.hook, this.now()))) throw new Refuse(400, 'Bad signature.'); let e; try { e = JSON.parse(body); } catch { throw new Refuse(400, 'Bad request.'); }
    if (e.type === 'checkout.session.completed') { const [o] = this.sql('SELECT * FROM orders WHERE session = ?', String(e.data?.object?.id || '')); if (o) await this.check(o); } return json({ ok: true }); // a failure above makes Stripe try again later
  }

  // ---------- emails to the owner ----------
  /** Emails that are still to be sent: { o, what, at }. One when a booking comes in, one shortly before it lapses. */
  letters() {
    if (!this.mail) return []; const sent = new Set(this.sql('SELECT order_id, what FROM mailed').map((r) => r.order_id + r.what));
    return this.sql("SELECT * FROM orders WHERE state = 'review' AND paid > ?", this.now() - PATIENCE).flatMap((o) => [{ o, what: 'new', at: o.paid }, { o, what: 'last', at: o.paid + PATIENCE - LAST }]).filter((l) => !sent.has(l.o.id + l.what)).sort((a, b) => a.at - b.at);
  }
  /** Sets the alarm for the next email. Booking never waits for the post, and never fails because of it. */
  ring(least = 0) { const [l] = this.letters(); if (l) this.wake?.(Math.max(l.at, this.now() + least)); }
  /** Sends what is due. What fails is tried again ten minutes later. */
  async post() {
    let failed = false; for (const { o, what, at } of this.letters()) {
      if (at > this.now()) break; const spots = this.spots(o.id).map((s) => SPOT.get(s)).filter(Boolean), areas = [...new Set(spots.map((s) => s.area))], left = Math.round((o.paid + PATIENCE - this.now()) / DAY);
      try {
        await this.mail({ subject: what === 'new' ? `New ad booking: ${o.name}, ${money(o.amount)}` : `${left} days left to review the ad from ${o.name}`, text: [`${o.name} booked ${o.n} ${o.n === 1 ? 'board' : 'boards'} for ${o.weeks} ${o.weeks === 1 ? 'week' : 'weeks'}, ${money(o.amount)}.`, `Where: ${areas.slice(0, 5).join(', ')}${areas.length > 5 ? ` and ${areas.length - 5} more` : ''}`, `Leads to: ${hostOf(o.link)}`, `Advertiser's email: ${o.email}`, '', `Approve or refuse it here: ${REVIEW}`, '', `The card is held, not charged. You have ${left} days. After that the booking lapses and nobody is charged.`].join('\n') });
        this.sql('INSERT INTO mailed (order_id, what) VALUES (?, ?) ON CONFLICT DO NOTHING', o.id, what);
      } catch (e) { failed = true; console.error('mail:', e.code || '', e.message); }
    } this.ring(failed ? 10 * 60e3 : 1000);
  }

  // ---------- the owner of the game ----------
  stateOf(o) { return o.state === 'review' && o.paid <= this.now() - PATIENCE ? 'lapsed' : o.state === 'live' && o.ends <= this.now() ? 'ended' : o.state; }
  queue() { return { test: this.test, mail: !!this.mail, orders: this.sql("SELECT id, name, email, link, weeks, amount, n, state, made, paid, begins, ends, note FROM orders WHERE state != 'draft' ORDER BY paid DESC LIMIT 200").map((o) => ({ ...o, state: this.stateOf(o), left: o.paid + PATIENCE - this.now(), art: this.arts(o.id), spots: this.spots(o.id), views: this.sql('SELECT SUM(views) AS n FROM seen WHERE order_id = ?', o.id)[0].n || 0 })) }; }
  async decide(m) {
    const [o] = this.sql('SELECT * FROM orders WHERE id = ?', String(m.order || '')), state = o && this.stateOf(o), note = line(m.note, 300) || null, now = this.now(), real = this.stripe && o?.intent !== 'practice';
    if (m.do === 'approve' && state === 'review') { if (real) await this.stripe.capture(o.intent); this.sql("UPDATE orders SET state = 'live', begins = ?, ends = ?, note = ? WHERE id = ? AND state = 'review'", now, now + o.weeks * WEEK, note, o.id); }
    else if (m.do === 'refuse' && state === 'review') { if (real) await this.stripe.cancel(o.intent); this.sql("UPDATE orders SET state = 'refused', note = ? WHERE id = ? AND state = 'review'", note, o.id); }
    else if (m.do === 'remove' && state === 'live') this.sql("UPDATE orders SET state = 'removed', ends = ?, note = ? WHERE id = ?", now, note, o.id); // money back is a decision of its own, made in Stripe
    else throw new Refuse(409, 'This booking has changed in the meantime. Reload the page.'); return { ok: true };
  }

  // ---------- counting ----------
  /** One report from one game: { s: [[board, views, seconds, clicks]], f: [bookings seen for the first time in this visit] }. Who sent it is not kept. */
  count(m) {
    const day = dayOf(this.now()), now = this.now(), live = new Map(this.sql("SELECT b.spot, b.order_id FROM booked b JOIN orders o ON o.id = b.order_id WHERE o.state = 'live' AND o.ends > ?", now).map((r) => [r.spot, r.order_id])), met = new Set();
    for (const q of Array.isArray(m.s) ? m.s.slice(0, LIMIT.rows) : []) {
      if (!Array.isArray(q) || !SPOT.has(q[0]) || met.has(q[0])) continue; met.add(q[0]); const v = whole(q[1], LIMIT.views), s = whole(q[2], LIMIT.secs), c = whole(q[3], LIMIT.clicks), o = live.get(q[0]) || ''; if (!v && !s && !c) continue;
      this.sql('INSERT INTO seen (order_id, day, spot, views, secs, clicks) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO UPDATE SET views = views + excluded.views, secs = secs + excluded.secs, clicks = clicks + excluded.clicks', o, day, q[0], v, s, o ? c : 0);
    }
    const running = new Set(live.values()); for (const id of new Set(Array.isArray(m.f) ? m.f.slice(0, 40) : [])) if (running.has(id)) this.sql('INSERT INTO reach (order_id, day, n) VALUES (?, ?, 1) ON CONFLICT DO UPDATE SET n = n + 1', id, day);
  }
  /** What an advertiser sees: the booking, and its numbers by day and by board. */
  async mine(id, key) {
    let o = await this.owner(id, key); if (o.state === 'draft') { await this.check(o); [o] = this.sql('SELECT * FROM orders WHERE id = ?', o.id); }
    const { name, link, weeks, amount, n, made, paid, begins, ends, note } = o;
    return { order: o.id, test: this.test, name, link, weeks, amount, n, made, paid, begins, ends, note, state: this.stateOf(o), art: this.arts(o.id), spots: this.spots(o.id), today: dayOf(this.now()), from: begins && dayOf(begins),
      days: this.sql('SELECT day, SUM(views) AS views, SUM(secs) AS secs, SUM(clicks) AS clicks FROM seen WHERE order_id = ? GROUP BY day ORDER BY day', o.id), reach: this.sql('SELECT day, n FROM reach WHERE order_id = ? ORDER BY day', o.id), boards: this.sql('SELECT spot, SUM(views) AS views, SUM(secs) AS secs, SUM(clicks) AS clicks FROM seen WHERE order_id = ? GROUP BY spot', o.id) };
  }
}

const SENDER = 'bookings@beirutstandoff.app';
/** The one object that keeps all of this online. */
export class Ads {
  constructor(ctx, env) {
    const db = ctx.storage.sql, sql = (q, ...v) => db.exec(q, ...v.map((x) => (x instanceof Uint8Array ? x.buffer : x ?? null))).toArray();
    this.desk = new Desk(sql, { stripe: env.STRIPE_SECRET_KEY ? new Stripe(env.STRIPE_SECRET_KEY) : null, hook: env.STRIPE_WEBHOOK_SECRET, admin: env.ADS_ADMIN_KEY, test: env.ADS_PRACTICE === '1', wake: (t) => ctx.waitUntil(ctx.storage.setAlarm(t)),
      mail: env.EMAIL && env.ADS_NOTIFY ? (m) => env.EMAIL.send({ to: env.ADS_NOTIFY, from: { email: SENDER, name: 'Beirut Standoff ads' }, ...m }) : null });
    this.desk.ring(1000); // bookings that came in before the emails were set up
  }
  fetch(req) { return this.desk.fetch(req); }
  alarm() { return this.desk.post(); }
}
