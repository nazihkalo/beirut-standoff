// Which city should be built next: one shared object counts the requests from the start page of Mishwar.
// A browser counts once per city, under a random code it made up itself. The visitor's address is never stored: only a scrambled form of it, for one day, so that one connection cannot send hundreds.
import { LATER } from '../public/region.js';

const DAY = 864e5, NAMES = new Set(LATER.map((c) => c[0])), CODE = /^[0-9a-f-]{36}$/;
export const SHARED = 20; // requests a day for one city from one connection: whole families and phone networks share an address
const json = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

export class Wanted {
  constructor(ctx, env, now = Date.now) {
    this.now = now; this.q = (q, ...v) => ctx.storage.sql.exec(q, ...v).toArray(); this.salt = { day: 0, text: '' };
    this.q('CREATE TABLE IF NOT EXISTS votes (city TEXT, who TEXT, at INTEGER, PRIMARY KEY (city, who)) WITHOUT ROWID'); this.q('CREATE TABLE IF NOT EXISTS lately (day INTEGER, line TEXT, city TEXT, n INTEGER, PRIMARY KEY (day, line, city)) WITHOUT ROWID'); this.q('CREATE TABLE IF NOT EXISTS salt (day INTEGER PRIMARY KEY, text TEXT)');
  }
  /** { Doha: 12, ... }: only cities somebody asked for and that are not built yet. */
  votes() { return Object.fromEntries(this.q('SELECT city, COUNT(*) AS n FROM votes GROUP BY city').filter((r) => NAMES.has(r.city)).map((r) => [r.city, Number(r.n)])); }
  /** Today's secret for scrambling addresses. Yesterday's is thrown away, and with it what it scrambled. */
  secret(day) { const had = this.q('SELECT text FROM salt WHERE day = ?', day)[0]; if (had) return had.text; const text = crypto.randomUUID(); this.q('DELETE FROM salt'); this.q('DELETE FROM lately'); this.q('INSERT INTO salt VALUES (?, ?)', day, text); return text; }
  async fetch(req) {
    if (req.method === 'GET') return json({ votes: this.votes() });
    const text = await req.text(); let m = null; try { m = text.length < 300 ? JSON.parse(text) : null; } catch {} if (!m || !NAMES.has(m.city) || typeof m.who !== 'string' || !CODE.test(m.who)) return json({ error: 'That city cannot be requested.' }, 400);
    if (!this.q('SELECT 1 AS x FROM votes WHERE city = ? AND who = ?', m.city, m.who).length) {
      const day = Math.floor(this.now() / DAY), sum = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(this.secret(day) + (req.headers.get('CF-Connecting-IP') || 'local'))), line = Array.from(new Uint8Array(sum).slice(0, 12), (b) => b.toString(16).padStart(2, '0')).join('');
      if (Number(this.q('SELECT n FROM lately WHERE day = ? AND line = ? AND city = ?', day, line, m.city)[0]?.n || 0) >= SHARED) return json({ error: 'Too many requests from this connection today. Try again tomorrow.' }, 429);
      this.q('INSERT INTO lately VALUES (?, ?, ?, 1) ON CONFLICT DO UPDATE SET n = n + 1', day, line, m.city); this.q('INSERT OR IGNORE INTO votes VALUES (?, ?, ?)', m.city, m.who, this.now());
    }
    return json({ votes: this.votes() });
  }
}
