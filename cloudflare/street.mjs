// Everyone who has the game open shares this one object. It knows how many people are here, what they are playing, today's score, and the fastest finishes.
// It keeps totals, and the leaderboard: the name a player typed, their time and the place in the game. No address is ever stored or passed on.
import { BOARDS, ROLES, TOP, dayOf } from '../public/today.js';
import { cleanName } from './names.mjs';

const PLACES = ['downtown', 'serail', 'airport'], CLOCK = 300e3, SLACK = 2000; // CLOCK: a mission lasts five minutes
const NONE = { p: 0, f: 0, t: 0 }, SOONEST = 25e3, QUIET = 110e3, SWEEP = 60e3; // SOONEST: nobody finishes a mission faster than this
export const GAP = 3000; // at most one update to everyone per this many milliseconds

export class Street {
  constructor(ctx, env, now = Date.now) {
    this.ctx = ctx; this.now = now; this.day = { date: '', ...NONE }; this.best = {}; this.told = 0; this.timer = null;
    ctx.blockConcurrencyWhile(async () => { this.day = (await ctx.storage.get('day')) || this.day; this.best = (await ctx.storage.get('best')) || {}; });
    if (globalThis.WebSocketRequestResponsePair) ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); // answered without waking this object
  }
  async fetch() {
    const { 0: theirs, 1: ours } = new WebSocketPair(); await this.join(ours);
    return new Response(null, { status: 101, webSocket: theirs });
  }
  async join(ws) {
    this.ctx.acceptWebSocket(ws); ws.serializeAttachment({ r: null, s: 0, j: this.now() }); this.send(ws, { ...this.state(), b: this.board() }); this.tell();
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(this.now() + SWEEP);
  }
  async webSocketMessage(ws, text) {
    let m; try { m = typeof text === 'string' && text.length < 120 ? JSON.parse(text) : null; } catch {}
    const at = ws.deserializeAttachment(); if (!m || !at) return;
    if (m.t === 'in' && ROLES.includes(m.r)) { ws.serializeAttachment({ j: at.j, r: m.r, s: this.now(), p: PLACES.includes(m.p) ? m.p : null }); this.tell(); }
    else if (m.t === 'out') { ws.serializeAttachment({ j: at.j, r: null, s: 0 }); this.tell(); }
    else if (m.t === 'name') await this.sign(ws, at, m.n);
    else if (m.t === 'end' && at.s && this.now() - at.s >= SOONEST) { // a mission counts once
      const run = this.timed(at, m); ws.serializeAttachment({ ...at, s: 0, run: run?.rank ? run : null }); const side = at.r === 'protest' ? 'p' : at.r === 'forces' ? 'f' : null, k = side ? (m.won === true ? side : side === 'p' ? 'f' : 'p') : m.won === true && at.r !== 'drive' ? 't' : null; if (!k) return;
      this.today(); this.day[k]++; await this.ctx.storage.put('day', this.day); this.send(ws, { ...this.state(), mine: true, run }); this.tell();
    }
  }
  /** Where a finish would stand: { r, ms, p, rank }, with rank 0 below the list. `late` means the connection is younger than the mission, so the time cannot be checked. */
  timed(at, m) {
    if (m.won !== true || !BOARDS.includes(at.r) || !at.p || !Number.isInteger(m.ms) || m.ms < SOONEST || m.ms >= CLOCK) return null;
    if (m.ms > this.now() - at.s + SLACK) return { r: at.r, ms: m.ms, late: true, rank: 0 };
    const rank = this.board()[at.r].filter((q) => q.ms <= m.ms).length + 1; return { r: at.r, ms: m.ms, p: at.p, rank: rank > TOP ? 0 : rank };
  }
  /** Puts a name to the finish this visitor has just made. Every name keeps only its best time. */
  async sign(ws, at, raw) {
    const run = at.run; if (!run) return this.send(ws, { ...this.state(), signed: { why: 'gone' } }); const n = cleanName(raw); if (!n) return this.send(ws, { ...this.state(), signed: { why: 'name' } });
    ws.serializeAttachment({ ...at, run: null }); const list = this.board()[run.r], same = (q) => q.n.toLowerCase() === n.toLowerCase(), had = list.find(same);
    if (had && had.ms <= run.ms) return this.send(ws, { ...this.state(), signed: { r: run.r, rank: list.indexOf(had) + 1, kept: had.ms } });
    const rest = list.filter((q) => !same(q)), i = rest.filter((q) => q.ms <= run.ms).length; rest.splice(i, 0, { n, ms: run.ms, p: run.p }); this.best = { ...this.best, [run.r]: rest.slice(0, TOP) };
    await this.ctx.storage.put('best', this.best); this.send(ws, { ...this.state(), signed: { r: run.r, rank: i < TOP ? i + 1 : 0 } });
    const v = { ...this.state(), b: this.board() }; for (const w of this.here()) this.send(w, v);
  }
  /** The fastest finishes of each mission, without names that have since been taken off. */
  board() { return Object.fromEntries(BOARDS.map((r) => [r, (this.best[r] || []).filter((q) => cleanName(q.n))])); }
  webSocketClose(ws) { try { ws.close(); } catch {} this.tell(ws); }
  webSocketError(ws) { this.tell(ws); }
  /** Once a minute: forget phones that lost their signal, and start a new score after midnight in Beirut. */
  async alarm() {
    for (const ws of this.ctx.getWebSockets()) if (this.now() - Math.max(+(this.ctx.getWebSocketAutoResponseTimestamp(ws) || 0), ws.deserializeAttachment()?.j || 0) > QUIET) try { ws.close(1001, 'quiet'); } catch {}
    if (!this.here().length) return; this.tell(); await this.ctx.storage.setAlarm(this.now() + SWEEP);
  }
  here(gone) { return this.ctx.getWebSockets().filter((w) => w !== gone && w.readyState === 1); }
  today() { const date = dayOf(this.now()); if (this.day.date !== date) this.day = { date, ...NONE }; return this.day; }
  state(gone) { const all = this.here(gone), r = {}; for (const w of all) { const k = w.deserializeAttachment()?.r; if (k) r[k] = (r[k] || 0) + 1; } const { p, f, t } = this.today(); return { n: all.length, r, d: { p, f, t } }; }
  send(ws, v) { try { ws.send(JSON.stringify(v)); } catch {} }
  /** Tells everyone, but bundles a rush of changes into one message. */
  tell(gone) {
    if (this.timer) return; const wait = this.told + GAP - this.now(); if (wait > 0) { this.timer = setTimeout(() => { this.timer = null; this.tell(); }, wait); return; }
    const v = JSON.stringify(this.state(gone)); this.told = this.now(); if (v === this.last) return; this.last = v; for (const w of this.here(gone)) try { w.send(v); } catch {}
  }
}
