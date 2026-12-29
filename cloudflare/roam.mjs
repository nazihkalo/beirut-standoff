// One room of the open city: everybody in it can see everybody else. It passes on where people are in the game and forgets it again; only the day's number of messages is stored.
import { NEAR, fair } from '../public/together-rules.js';
import { cleanName } from './names.mjs';

export const ROOMS = 3, FULL = 60; // people in a room; the next ones go to the next room
/** Messages a room takes per day. The free plan has 2 million for the whole site, and the leaderboard must keep working when these run out. On a paid plan they can go up. */
export const BUDGET = [1e6, 4e5, 2e5];
export const TICK = 100, SURVEY = 3000, MOST = 24; // TICK: how often news goes out. SURVEY: how often everybody's dot on the map moves. MOST: how many neighbours one player gets
const QUIET = 110e3, SWEEP = 60e3, RATE = 12, BURST = 40, GREET = 900, KINDS = ['wave', 'horn'];

export class Roam {
  constructor(ctx, env, now = Date.now) {
    this.ctx = ctx; this.now = now; this.all = new Map(); this.used = { d: '', n: 0 }; this.timer = this.later = null; this.surveyed = 0; this.stale = false; this.room = 0;
    ctx.blockConcurrencyWhile(async () => { this.used = (await ctx.storage.get('used')) || this.used; this.room = (await ctx.storage.get('room')) || 0; });
    for (const ws of ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a) this.all.set(ws, this.fresh(a)); } // woken up again: everybody is still connected
    if (globalThis.WebSocketRequestResponsePair) ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); // answered without waking this object
  }
  /** What is kept about somebody: id, name, last position, and what they have been told about the others. */
  fresh(a) { return { id: a.id, n: a.n, p: a.p || null, j: a.j, rev: a.p ? 1 : 0, told: new Map(), left: BURST, seen: this.now(), greeted: 0 }; }
  async fetch(req) {
    const room = +new URL(req.url).searchParams.get('room') || 0; if (room !== this.room) { this.room = room; await this.ctx.storage.put('room', room); }
    if (this.here().length >= FULL || this.spent()) return new Response('full', { status: 409 });
    const { 0: theirs, 1: ours } = new WebSocketPair(); await this.join(ours); return new Response(null, { status: 101, webSocket: theirs });
  }
  async join(ws) {
    this.ctx.acceptWebSocket(ws); const a = { id: Math.max(0, ...[...this.all.values()].map((q) => q.id)) + 1, n: '', j: this.now() }; ws.serializeAttachment(a); this.all.set(ws, this.fresh(a));
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(this.now() + SWEEP);
  }
  spent() { const d = new Date(this.now()).toISOString().slice(0, 10); if (this.used.d !== d) this.used = { d, n: 0 }; return this.used.n >= (BUDGET[this.room] ?? BUDGET.at(-1)); }
  async webSocketMessage(ws, text) {
    const me = this.all.get(ws); if (!me) return; this.used.n++; if (this.spent()) return this.shut();
    const now = this.now(); me.left = Math.min(BURST, me.left + (now - me.seen) / 1000 * RATE) - 1; me.seen = now; if (me.left < -400) return this.drop(ws, 1008, 'too many messages'); if (me.left < 0) return;
    let m; try { m = typeof text === 'string' && text.length < 160 ? JSON.parse(text) : null; } catch {} if (!m) return;
    if (Array.isArray(m)) { if (!me.n || !fair(m)) return; me.p = m; me.rev++; this.stale = true; this.soon(); }
    else if (m.t === 'hi' && !me.n) {
      me.n = cleanName(m.n) || `Guest ${me.id}`; this.keep(ws, me); const rest = [...this.all.values()].filter((q) => q !== me && q.n);
      this.send(ws, { me: me.id, n: me.n, all: rest.map((q) => [q.id, q.n]), m: this.dots(rest) }); this.tell({ in: [me.id, me.n] }, ws);
    } else if (KINDS.includes(m.t) && me.p && now - me.greeted > GREET) { me.greeted = now; for (const [w, q] of this.all) if (q !== me && this.close(me, q)) this.send(w, { e: [me.id, m.t] }); }
  }
  close(a, b, far = NEAR) { return !!a.p && !!b.p && Math.hypot(a.p[1] - b.p[1], a.p[2] - b.p[2]) < far * 100; }
  dots(list) { return list.filter((q) => q.p).map((q) => [q.id, Math.round(q.p[1] / 100), Math.round(q.p[2] / 100)]); }
  soon() { this.timer ??= setTimeout(() => { this.timer = null; this.tick(); }, TICK); }
  /** Sends everybody what is new near them, and now and then where all the others are. */
  tick() {
    const now = this.now();
    for (const [ws, me] of this.all) {
      if (!me.p) continue; const news = [];
      for (const q of this.all.values()) { if (q === me || !q.n) continue; if (!this.close(me, q)) { me.told.delete(q.id); continue; } if (me.told.get(q.id) !== q.rev) news.push([Math.hypot(me.p[1] - q.p[1], me.p[2] - q.p[2]), q]); }
      if (!news.length) continue; if (news.length > MOST) { news.sort((a, b) => a[0] - b[0]); news.length = MOST; }
      for (const [, q] of news) me.told.set(q.id, q.rev); this.send(ws, { p: news.map(([, q]) => [q.id, ...q.p]) });
    }
    if (this.stale) { if (now - this.surveyed >= SURVEY) { this.surveyed = now; this.stale = false; const m = this.dots([...this.all.values()]); if (m.length > 1) this.tell({ m }); for (const [ws, q] of this.all) this.keep(ws, q); } else this.later ??= setTimeout(() => { this.later = null; this.tick(); }, SURVEY - (now - this.surveyed)); } // on its own timer, so that it never holds up the quick news
  }
  /** Whatever must survive a nap of this object is kept with the connection. */
  keep(ws, me) { if (ws.readyState === 1) ws.serializeAttachment({ id: me.id, n: me.n, j: me.j, p: me.p }); }
  gone(ws) { const me = this.all.get(ws); if (!me) return; this.all.delete(ws); for (const q of this.all.values()) q.told.delete(me.id); if (me.n) this.tell({ out: me.id }); }
  drop(ws, code, why) { try { ws.close(code, why); } catch {} this.gone(ws); }
  /** The day's messages are used up: everybody plays on alone. */
  async shut() { for (const ws of [...this.all.keys()]) { this.all.delete(ws); try { ws.close(1013, 'full'); } catch {} } await this.ctx.storage.put('used', this.used); }
  webSocketClose(ws) { try { ws.close(); } catch {} this.gone(ws); }
  webSocketError(ws) { this.gone(ws); }
  /** Once a minute: forget phones that lost their signal, and write down how much of the day's messages is used. */
  async alarm() {
    for (const [ws, me] of [...this.all]) if (this.now() - Math.max(+(this.ctx.getWebSocketAutoResponseTimestamp(ws) || 0), me.j, me.seen) > QUIET) this.drop(ws, 1001, 'quiet');
    this.spent(); await this.ctx.storage.put('used', this.used); if (this.here().length) await this.ctx.storage.setAlarm(this.now() + SWEEP);
  }
  here() { return [...this.all.keys()].filter((w) => w.readyState === 1); }
  send(ws, v) { try { ws.send(typeof v === 'string' ? v : JSON.stringify(v)); } catch {} }
  tell(v, but) { const t = JSON.stringify(v); for (const [w, q] of this.all) if (w !== but && q.n) this.send(w, t); }
}
