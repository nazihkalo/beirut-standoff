// The live count of players, the score everyone shares, and the fastest finishes. Online only; without a connection the game simply shows none of them.
export const ROLES = ['protest', 'forces', 'driver', 'landed', 'flight', 'drive', 'girl'], FEW = 5; // under FEW people the count would only make the game look empty
export const BOARDS = ['protest', 'forces', 'driver', 'landed', 'flight'], TOP = 10; // each mission has its own leaderboard, because their times cannot be compared
/** 83460 ms is 1:23.4. Tenths are cut, not rounded, so nobody seems faster than they were. */
export const clock = (ms) => { const t = Math.floor(ms / 100); return `${Math.floor(t / 600)}:${String(Math.floor(t / 10) % 60).padStart(2, '0')}.${t % 10}`; };
/** The date in Beirut: the score starts over there at midnight. */
export const dayOf = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Beirut', year: 'numeric', month: '2-digit', day: '2-digit' }).format(ms);
/** How much of the street the protesters hold today, in percent. It starts in the middle, and the first few missions only nudge it. */
export const held = ({ p, f }) => Math.round((100 * (p + 5)) / (p + f + 10));
const many = (n, one, more) => `${n.toLocaleString('en')} ${n === 1 ? one : more}`;

export function crowdText({ n, r }) {
  if (n < FEW) return null; const parts = [[r.protest, 'protesting'], [r.forces, 'with the soldiers'], [r.driver, 'stuck in traffic'], [(r.landed || 0) + (r.flight || 0), 'with a suitcase'], [r.drive, 'out driving'], [r.girl, 'on the way to Pilates']].filter(([k]) => k);
  return { here: `${many(n, 'person', 'people')} here now`, doing: parts.map(([k, t]) => `${k.toLocaleString('en')} ${t}`).join(', ') };
}
/** Who is ahead in the war for the corners right now, for the start page. */
export function warText(o) {
  const n = { protest: 0, forces: 0, valet: 0 }; for (const f of Object.values(o)) n[f]++; const top = Math.max(...Object.values(n)), who = Object.keys(n).filter((f) => n[f] === top), name = { protest: 'The protesters hold', forces: 'The security forces hold', valet: 'The Valets hold' };
  const free = 8 - Object.keys(o).length; return !top ? 'Every corner is free. Be the first to raise a flag.' : who.length > 1 ? `Nobody is ahead. ${free === 1 ? 'One corner is' : `${free || 'No'} corners are`} free.` : `${name[who[0]]} ${top} of 8 corners`;
}
export function scoreText({ p, f, t }) {
  const at = held({ p, f }), who = at === 50 ? 'Today the street is split down the middle' : at > 50 ? `Today the protesters hold ${at}% of the street` : `Today the security forces hold ${100 - at}% of the street`;
  if (!p && !f && !t) return { at, who: 'Today’s street is still even', from: 'Nobody has finished a mission yet today. Yours would be the first.' };
  return { at, who, from: [p + f && `${many(p + f, 'mission', 'missions')} fought`, t && `${many(t, 'traveller', 'travellers')} got through`].filter(Boolean).join(', ') + '. A new street every midnight in Beirut.' };
}

const PING = 45e3, AWAY = 60e3, WAITS = [2e3, 8e3, 30e3, 12e4, 3e5];
/** Keeps one light connection open. `show` gets the latest numbers, or null when there are none to trust. */
export function live(show, { url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/live`, Socket = WebSocket, doc = document } = {}) {
  let ws = null, tries = 0, again = 0, beat = 0, hide = 0, role = null, place = null, heard = 0;
  const say = (m) => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };
  const stop = () => { clearInterval(beat); clearTimeout(again); const old = ws; ws = null; if (old) { old.onclose = old.onmessage = old.onopen = null; old.close(); } show(null); };
  function open() {
    clearTimeout(again); if (ws || doc.hidden) return; let me; try { me = ws = new Socket(url); } catch { return; }
    me.onopen = () => { heard = Date.now(); if (role) say({ t: 'in', r: role, p: place }); beat = setInterval(() => { if (Date.now() - heard > PING * 2.2) { stop(); open(); } else if (me.readyState === 1) me.send('ping'); }, PING); };
    me.onmessage = (e) => { heard = Date.now(); tries = 0; if (e.data === 'pong') return; try { show(JSON.parse(e.data)); } catch {} };
    me.onclose = () => { stop(); again = setTimeout(open, WAITS[Math.min(tries++, WAITS.length - 1)] * (0.7 + Math.random() * 0.6)); };
  }
  doc.addEventListener('visibilitychange', () => { clearTimeout(hide); if (doc.hidden) hide = setTimeout(stop, AWAY); else open(); }); open();
  return { enter(r, p) { role = r; place = p; say({ t: 'in', r, p }); }, finish(won, ms) { say({ t: 'end', won: !!won, ms }); }, flag(c, f) { say({ t: 'flag', c, f }); return ws?.readyState === 1; }, sign(n) { say({ t: 'name', n }); return ws?.readyState === 1; }, leave() { role = null; say({ t: 'out' }); } };
}
