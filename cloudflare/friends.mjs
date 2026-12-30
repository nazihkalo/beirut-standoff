// Players who know each other: a profile (name, picture), who is friends with whom, who is online, and invitations to play.
// A profile has no email and no password. The browser keeps a secret key, and the code in a shared link is public. Nobody has one until they share, open their friends, or come through a friend's link.
import { FACE, INVITE, MOST, isCode, newCode, where } from '../public/friends-rules.js';
import { cleanName } from './names.mjs';
import { readPicture } from './ads.mjs';

const DAY = 864e5, QUIET = 110e3, SWEEP = 60e3, BIGGEST = 60e3, LONELY = 60 * DAY, FORGET = 400 * DAY; // profiles nobody uses are deleted: without friends after LONELY, all others after FORGET
const BURST = 40, RATE = 2, AGAIN = 10e3, VISIT = 30 * 60e3, LIST = 2000; // messages of one connection, per second after a burst; the time between two invitations to the same friend; how long somebody must be away for the next time to count as a visit; and how many players the owner's list shows
const hex = (b) => [...new Uint8Array(b)].map((n) => n.toString(16).padStart(2, '0')).join(''), secret = () => hex(crypto.getRandomValues(new Uint8Array(16))), digest = async (t) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
const json = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const TABLES = [
  'CREATE TABLE IF NOT EXISTS players (code TEXT PRIMARY KEY, key TEXT, name TEXT, pic TEXT, made INTEGER, seen INTEGER)', // key: only its digest. pic: the unguessable id of the picture
  'CREATE TABLE IF NOT EXISTS pics (id TEXT PRIMARY KEY, code TEXT, type TEXT, bytes BLOB)',
  'CREATE TABLE IF NOT EXISTS pairs (a TEXT, b TEXT, via TEXT, at INTEGER, PRIMARY KEY (a, b)) WITHOUT ROWID', // each friendship twice, once from each side. via: whose link it was
  'CREATE TABLE IF NOT EXISTS shut (a TEXT, b TEXT, PRIMARY KEY (a, b)) WITHOUT ROWID', // a removed b, so b cannot come back through an old link
  'CREATE TABLE IF NOT EXISTS asks (a TEXT, b TEXT, w TEXT, at INTEGER, PRIMARY KEY (a, b)) WITHOUT ROWID']; // a invites b

/** Everything that is stored. It works on any SQLite database. */
export class Circle {
  constructor(sql, now = Date.now) {
    this.sql = sql; this.now = now; for (const t of TABLES) sql(t);
    const has = sql("SELECT sql FROM sqlite_master WHERE name = 'players'")[0].sql; for (const c of ['visits', 'games', 'secs']) if (!has.includes(c)) sql(`ALTER TABLE players ADD COLUMN ${c} INTEGER DEFAULT 0`); // added after the first profiles were made, so those start at 0. secs: time online
  }
  get(code) { return this.sql('SELECT code, name, pic, seen FROM players WHERE code = ?', code)[0]; }
  async create(name) { const key = secret(), hash = await digest(key); let code; do code = newCode(); while (this.get(code)); const t = this.now(); this.sql('INSERT INTO players (code, key, name, pic, made, seen) VALUES (?, ?, ?, NULL, ?, ?)', code, hash, cleanName(name), t, t); return { code, key }; }
  async owns(code, key) { if (!isCode(code) || typeof key !== 'string' || key.length !== 32) return false; const p = this.sql('SELECT key FROM players WHERE code = ?', code)[0]; return !!p && p.key === await digest(key); } // digests are compared, so timing tells nothing about the key
  saw(code) { this.sql('UPDATE players SET seen = ? WHERE code = ?', this.now(), code); }
  came(code, fresh) { const t = this.now(); this.sql('UPDATE players SET visits = visits + (? OR seen < ?), seen = ? WHERE code = ?', fresh ? 1 : 0, t - VISIT, t, code); }
  played(code) { this.sql('UPDATE players SET games = games + 1 WHERE code = ?', code); }
  stayed(code, ms) { this.sql('UPDATE players SET secs = secs + ? WHERE code = ?', Math.max(0, Math.round(ms / 1000)), code); }
  /** For the owner: everybody, those seen last first. */
  everybody() { return { total: this.sql('SELECT COUNT(*) AS n FROM players')[0].n, players: this.sql('SELECT code, name, pic, made, seen, visits, games, secs, (SELECT COUNT(*) FROM pairs WHERE a = code) AS friends, (SELECT COUNT(*) FROM pairs WHERE a = code AND via = code) AS brought FROM players ORDER BY seen DESC LIMIT ?', LIST) }; }
  rename(code, name) { const n = cleanName(name); if (n) this.sql('UPDATE players SET name = ? WHERE code = ?', n, code); return n; }
  friends(code) { return this.sql('SELECT p.code, p.name, p.pic, p.seen FROM pairs JOIN players p ON p.code = pairs.b WHERE pairs.a = ?', code); }
  codes(code) { return this.sql('SELECT b FROM pairs WHERE a = ?', code).map((r) => r.b); }
  are(a, b) { return this.sql('SELECT 1 AS yes FROM pairs WHERE a = ? AND b = ?', a, b).length > 0; }
  count(code) { return this.sql('SELECT COUNT(*) AS n FROM pairs WHERE a = ?', code)[0].n; }
  brought(code) { return this.sql('SELECT COUNT(*) AS n FROM pairs WHERE a = ? AND via = ?', code, code)[0].n; }
  /** `me` opened the link of `host`. Says what came of it: new, already, self, gone, shut or full. */
  meet(me, host) {
    if (me === host) return 'self'; if (!this.get(host)) return 'gone'; if (this.are(me, host)) return 'already'; if (this.sql('SELECT 1 AS yes FROM shut WHERE a = ? AND b = ?', host, me).length) return 'shut';
    if (this.count(me) >= MOST || this.count(host) >= MOST) return 'full'; const t = this.now(); this.sql('DELETE FROM shut WHERE a = ? AND b = ?', me, host);
    for (const [a, b] of [[me, host], [host, me]]) this.sql('INSERT INTO pairs (a, b, via, at) VALUES (?, ?, ?, ?)', a, b, host, t); return 'new';
  }
  part(a, b) { if (!this.are(a, b)) return false; for (const t of ['pairs', 'asks']) this.sql(`DELETE FROM ${t} WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)`, a, b, b, a); this.sql('INSERT OR IGNORE INTO shut (a, b) VALUES (?, ?)', a, b); return true; }
  ask(a, b, w) { if (!this.are(a, b)) return false; const t = this.now(), had = this.sql('SELECT at FROM asks WHERE a = ? AND b = ?', a, b)[0]; if (had && t - had.at < AGAIN) return false; this.sql('INSERT OR REPLACE INTO asks (a, b, w, at) VALUES (?, ?, ?, ?)', a, b, JSON.stringify(w), t); return true; }
  asks(code) { return this.sql('SELECT a, w, at FROM asks WHERE b = ? AND at > ? ORDER BY at', code, this.now() - INVITE).map((r) => ({ c: r.a, w: JSON.parse(r.w), at: r.at })); }
  answered(code, from) { this.sql('DELETE FROM asks WHERE a = ? AND b = ?', from, code); }
  /** Takes the picture, or takes it away with null. The id changes every time, so browsers can keep a picture for ever. */
  dress(code, pic) { this.sql('DELETE FROM pics WHERE code = ?', code); const id = pic ? secret() : null; if (pic) this.sql('INSERT INTO pics (id, code, type, bytes) VALUES (?, ?, ?, ?)', id, code, pic.type, pic.bytes); this.sql('UPDATE players SET pic = ? WHERE code = ?', id, code); return id; }
  pic(id) { return this.sql('SELECT type, bytes FROM pics WHERE id = ?', id)[0]; }
  forget(code) { for (const t of ['pairs', 'asks', 'shut']) this.sql(`DELETE FROM ${t} WHERE a = ? OR b = ?`, code, code); this.sql('DELETE FROM pics WHERE code = ?', code); this.sql('DELETE FROM players WHERE code = ?', code); }
  tidy() { const t = this.now(); this.sql('DELETE FROM asks WHERE at < ?', t - INVITE); for (const { code } of this.sql('SELECT code FROM players WHERE seen < ? OR (seen < ? AND NOT EXISTS (SELECT 1 FROM pairs WHERE a = code)) LIMIT 200', t - FORGET, t - LONELY)) this.forget(code); }
}

/** The one object that keeps the profiles online, and one light connection to everybody who has one. */
export class Friends {
  constructor(ctx, env, now = Date.now) {
    const db = ctx.storage.sql, sql = (q, ...v) => db.exec(q, ...v.map((x) => (x instanceof Uint8Array ? x.buffer : x ?? null))).toArray();
    this.ctx = ctx; this.now = now; this.admin = env.ADS_ADMIN_KEY || ''; this.book = new Circle(sql, now); this.pace = new WeakMap();
    if (globalThis.WebSocketRequestResponsePair) ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); // answered without waking this object
  }
  async fetch(req) {
    const path = new URL(req.url).pathname.replace(/^\/api\/friends/, ''), id = /^\/pic\/([0-9a-f]{32})$/.exec(path)?.[1];
    if (path === '/live') { const { 0: theirs, 1: ours } = new WebSocketPair(); await this.join(ours); return new Response(null, { status: 101, webSocket: theirs }); }
    if (id && req.method === 'GET') { const p = this.book.pic(id); return p ? new Response(p.bytes, { headers: { 'Content-Type': p.type, 'Cache-Control': 'private, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' } }) : json({ error: 'That picture is gone.' }, 404); }
    if (path === '/pic' && req.method === 'POST') return this.picture(req);
    if (path === '/players' && req.method === 'GET') return this.players(req);
    return json({ error: 'Not found.' }, 404);
  }
  /** The owner's list, behind the same password as /ads/review. Without a password there is no list. */
  async players(req) {
    if (!this.admin || await digest(req.headers.get('X-Ads-Admin') || '') !== await digest(this.admin)) return json({ error: 'That is not the right password.' }, 403);
    const on = this.online(), since = new Map(), all = this.book.everybody(), now = this.now(); for (const w of this.here()) { const a = w.deserializeAttachment(); if (a?.c) since.set(a.c, (since.get(a.c) || 0) + now - (a.j || now)); }
    return json({ now, total: all.total, players: all.players.map((p) => ({ ...p, ...(on.has(p.code) && { on: 1, w: on.get(p.code), seen: now, secs: p.secs + Math.round((since.get(p.code) || 0) / 1000) }) })) });
  }
  async picture(req) {
    const code = req.headers.get('X-Friend'), no = (t, s = 400) => json({ error: t }, s); if (!(await this.book.owns(code, req.headers.get('X-Friend-Key')))) return no('This profile is no longer there. Load the page again.', 403);
    if (+req.headers.get('Content-Length') > BIGGEST * 1.5) return no('The picture is too large.', 413); const text = await req.text(); if (text.length > BIGGEST * 1.5) return no('The picture is too large.', 413);
    let pic = null; if (text) { try { pic = readPicture(text, [FACE, FACE]); } catch { return no('That picture could not be used. Try another one.'); } if (pic.bytes.length > BIGGEST) return no('The picture is too large.', 413); }
    if (!this.book.get(code)) return no('This profile is no longer there. Load the page again.', 403); const v = this.book.dress(code, pic); this.changed(code); for (const w of this.of(code)) this.send(w, { pic: v }); return json({ pic: v });
  }
  async join(ws) { this.ctx.acceptWebSocket(ws); ws.serializeAttachment({ j: this.now() }); if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(this.now() + SWEEP); }
  slow(ws) { const t = this.now(), p = this.pace.get(ws) || { left: BURST, t }; p.left = Math.min(BURST, p.left + (t - p.t) / 1000 * RATE) - 1; p.t = t; this.pace.set(ws, p); return p.left < 0; }

  async webSocketMessage(ws, text) {
    if (this.slow(ws)) return; let m; try { m = typeof text === 'string' && text.length < 400 ? JSON.parse(text) : null; } catch {} const at = ws.deserializeAttachment(); if (!m || typeof m !== 'object' || !at) return;
    if (m.t === 'hi') return at.c || at.busy ? undefined : this.hello(ws, at, m); const me = at.c, b = this.book; if (!me || !b.get(me)) return;
    if (m.t === 'at') { ws.serializeAttachment({ ...at, w: where(m.w) }); if (where(m.w)) b.played(me); this.changed(me); }
    else if (m.t === 'name') { const was = b.get(me).name, n = b.rename(me, m.n); this.send(ws, { name: n || was, ...(!n && { no: 'name' }) }); if (n && n !== was) this.changed(me); }
    else if (m.t === 'bye') { const all = b.codes(me), mine = this.of(me); b.forget(me); for (const c of all) this.to(c, { x: me }); for (const w of mine) { w.serializeAttachment({ j: at.j }); this.send(w, { gone: true }); } }
    else if (!isCode(m.c)) return;
    else if (m.t === 'drop') { if (b.part(me, m.c)) { this.to(me, { x: m.c }); this.to(m.c, { x: me }); } }
    else if (m.t === 'ask') { const w = where(m.w) || { side: 'drive' }, ok = b.ask(me, m.c, w), on = this.of(m.c).length > 0; this.send(ws, { asked: m.c, ok, on }); if (ok) this.to(m.c, { ask: { c: me, w, at: this.now() } }); }
    else if (m.t === 'done') b.answered(me, m.c);
  }
  /** The first message: who are you, and whose link brought you here? Somebody new gets a profile. */
  async hello(ws, at, m) {
    const b = this.book; ws.serializeAttachment({ ...at, busy: true }); let code = m.c, key;
    if (code !== undefined) { if (!(await b.owns(code, m.k))) { ws.serializeAttachment(at); return this.send(ws, { gone: true }); } } else ({ code, key } = await b.create(m.n));
    ws.serializeAttachment({ j: at.j, c: code, w: where(m.w) }); b.came(code, !!key); const met = isCode(m.ref) ? b.meet(code, m.ref) : null, me = b.get(code), on = this.online();
    this.send(ws, { me: { c: code, ...(key && { k: key }), n: me.name, pic: me.pic, brought: b.brought(code) }, now: this.now(), all: b.friends(code).map((p) => this.row(p, on)), asks: b.asks(code), ...(met && { met: { c: m.ref, how: met } }) }); this.changed(code);
  }
  /** One friend, as the others see them. */
  row(p, on) { return { c: p.code, n: p.name, pic: p.pic, at: p.seen, ...(on.has(p.code) && { on: 1, w: on.get(p.code) }) }; }
  here(gone) { return this.ctx.getWebSockets().filter((w) => w !== gone && w.readyState === 1); }
  /** Who is online, and what they are playing. With two windows open, the one with a game counts. */
  online(gone) { const all = new Map(); for (const ws of this.here(gone)) { const a = ws.deserializeAttachment(); if (a?.c) all.set(a.c, this.place(a.w) || all.get(a.c) || null); } return all; }
  place(w) { return w ? { side: w.side, ...(w.place && { place: w.place }) } : null; } // where somebody stands is told only to those they invite
  of(code) { return this.here().filter((w) => w.deserializeAttachment()?.c === code); }
  to(code, v) { for (const w of this.of(code)) this.send(w, v); }
  /** Something about this player is new: tell their friends. */
  changed(code, gone) { const p = this.book.get(code); if (!p) return; const f = this.row(p, this.online(gone)), all = new Set(this.book.codes(code)); if (!all.size) return; const t = JSON.stringify({ f, now: this.now() }); for (const w of this.here(gone)) if (all.has(w.deserializeAttachment()?.c)) this.send(w, t); }
  left(ws) { const a = ws.deserializeAttachment(), c = a?.c; if (!c) return; try { ws.serializeAttachment({ j: 0 }); } catch {} this.book.saw(c); this.book.stayed(c, this.now() - (a.j || this.now())); this.changed(c, ws); }
  webSocketClose(ws) { this.left(ws); try { ws.close(); } catch {} }
  webSocketError(ws) { this.left(ws); }
  /** Once a minute: forget phones that lost their signal. Once a day: delete what nobody uses. */
  async alarm() {
    for (const ws of this.here()) if (this.now() - Math.max(+(this.ctx.getWebSocketAutoResponseTimestamp(ws) || 0), ws.deserializeAttachment()?.j || 0) > QUIET) { this.left(ws); try { ws.close(1001, 'quiet'); } catch {} }
    if (this.now() - ((await this.ctx.storage.get('tidied')) || 0) > DAY) { await this.ctx.storage.put('tidied', this.now()); this.book.tidy(); } if (this.here().length) await this.ctx.storage.setAlarm(this.now() + SWEEP);
  }
  send(ws, v) { try { ws.send(typeof v === 'string' ? v : JSON.stringify(v)); } catch {} }
}
