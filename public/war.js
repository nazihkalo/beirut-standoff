// The war for the corners, shared by everyone online. Pure, and used by the server as well as the page.
// Every corner earns the side that holds it one point a minute, also while nobody is looking. At midnight in Beirut the side with the most points wins the day.
import { dayOf } from './today.js';
export const CREWS = ['protest', 'forces', 'valet'], SPOTS = 8, RAISE = 5; // RAISE: seconds on foot to get a flag up
const NIL = () => ({ protest: 0, forces: 0, valet: 0 }), HOUR = 3600e3;

/** o = who holds which corner, p = points today, s = when those points were counted, won = who won the last day that had a winner. */
export const peace = (now) => ({ o: {}, p: NIL(), s: now, won: null });
export const isSpot = (id) => typeof id === 'string' && /^t\d$/.test(id) && +id[1] < SPOTS;
/** The first moment of the next day in Beirut. Found by halving, because clocks there change twice a year. */
export function midnight(ms) { const day = dayOf(ms); let lo = ms, hi = ms + 26 * HOUR; while (hi - lo > 1) { const at = Math.floor((lo + hi) / 2); if (dayOf(at) === day) lo = at; else hi = at; } return hi; }
export function leader(p) { const top = Math.max(...CREWS.map((f) => p[f])), who = CREWS.filter((f) => p[f] === top); return top >= 1 && who.length === 1 ? who[0] : null; }
/** The same war with its points counted up to `now`, and any day that ended on the way decided. */
export function count(war, now) {
  let { p, s, won } = war; const add = (to) => { const q = { ...p }; for (const f of Object.values(war.o)) q[f] += Math.max(0, to - s) / 60e3; p = q; s = Math.max(s, to); };
  if (now - s > 72 * HOUR) { s = now - 48 * HOUR; p = NIL(); } // after a long sleep only the last days matter
  while (dayOf(s) < dayOf(now)) { const day = dayOf(s); add(midnight(s)); const f = leader(p); if (f) won = { d: day, f }; p = NIL(); } add(now); return { ...war, p, s, won };
}
export const holds = (war, f) => Object.values(war.o).filter((q) => q === f).length;
/** When one side holds most of the city, now and then its rivals' street crew takes back the corner it has held longest. Returns { id, f }, or null. */
export function crew(war, now, rand = Math.random) {
  const top = CREWS.find((f) => holds(war, f) >= 5); if (!top || rand() > 0.3) return null; const own = Object.keys(war.o).filter((id) => war.o[id] === top && now - (war.t?.[id] || 0) > 10 * 60e3); if (!own.length) return null;
  const id = own.sort((a, b) => (war.t?.[a] || 0) - (war.t?.[b] || 0))[0], others = CREWS.filter((f) => f !== top); return { id, f: others[Math.floor(rand() * others.length)] };
}
