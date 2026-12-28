// Everyone who has the game open shares this one object. It knows how many people are here, what they are playing, and today's score.
// It keeps totals only. No address, name or place is ever stored or passed on.
import { ROLES, dayOf } from '../public/today.js';

const NONE = { p: 0, f: 0, t: 0 }, SOONEST = 25e3, QUIET = 110e3, SWEEP = 60e3; // SOONEST: nobody finishes a mission faster than this
export const GAP = 3000; // at most one update to everyone per this many milliseconds

export class Street {
  constructor(ctx, env, now = Date.now) {
    this.ctx = ctx; this.now = now; this.day = { date: '', ...NONE }; this.told = 0; this.timer = null;
    ctx.blockConcurrencyWhile(async () => { this.day = (await ctx.storage.get('day')) || this.day; });
    if (globalThis.WebSocketRequestResponsePair) ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); // answered without waking this object
  }
  async fetch() {
    const { 0: theirs, 1: ours } = new WebSocketPair(); await this.join(ours);
    return new Response(null, { status: 101, webSocket: theirs });
  }
  async join(ws) {
    this.ctx.acceptWebSocket(ws); ws.serializeAttachment({ r: null, s: 0, j: this.now() }); this.send(ws, this.state()); this.tell();
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(this.now() + SWEEP);
  }
  async webSocketMessage(ws, text) {
    let m; try { m = typeof text === 'string' && text.length < 80 ? JSON.parse(text) : null; } catch {}
    const at = ws.deserializeAttachment(); if (!m || !at) return;
    if (m.t === 'in' && ROLES.includes(m.r)) { ws.serializeAttachment({ ...at, r: m.r, s: this.now() }); this.tell(); }
    else if (m.t === 'out') { ws.serializeAttachment({ ...at, r: null, s: 0 }); this.tell(); }
    else if (m.t === 'end' && at.s && this.now() - at.s >= SOONEST) { // a mission counts once
      ws.serializeAttachment({ ...at, s: 0 }); const side = at.r === 'protest' ? 'p' : at.r === 'forces' ? 'f' : null, k = side ? (m.won === true ? side : side === 'p' ? 'f' : 'p') : m.won === true && at.r !== 'drive' ? 't' : null; if (!k) return;
      this.today(); this.day[k]++; await this.ctx.storage.put('day', this.day); this.send(ws, { ...this.state(), mine: true }); this.tell();
    }
  }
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
