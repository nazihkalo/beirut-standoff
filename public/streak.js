// Days in a row: the rules. One play a day counts, whatever it is. No drawing and no storage here, see regular.js for that.
import { SITE } from './site.js';
export const TITLES = [[30, SITE.standoff ? 'Beirut legend' : 'Local legend', 10000], [14, 'Everybody’s cousin', 5000], [7, 'Neighbour', 2000], [3, 'Regular', 500]]; // days in a row, what the city calls you, extra money
const DAY = /^\d{4}-\d\d-\d\d$/, whole = (v, min = 0) => (Number.isInteger(v) && v >= min ? v : min);
/** The player's own calendar day, not the one in Beirut: a streak ends at their midnight. */
export const dayOf = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const gap = (a, b) => Math.round((Date.parse(b + 'T00:00Z') - Date.parse(a + 'T00:00Z')) / 864e5);
const real = (d) => typeof d === 'string' && DAY.test(d) && !Number.isNaN(Date.parse(d + 'T00:00Z'));

/** What was saved, made safe. `old`: this browser had played before days were noted, so its first day is not known. */
export function tidy(s, old = false) {
  const ok = s && real(s.first) && real(s.last) && s.n > 0, base = { won: whole(s?.won), due: whole(s?.due), old: !!(s ? s.old : old) };
  if (!ok) return { ...base, first: null, last: null, n: 0, run: 0, best: 0, rest: false, days: [] };
  const run = whole(s.run, 1); return { ...base, first: s.first, last: s.last, n: whole(s.n, 1), run, best: Math.max(run, whole(s.best)), rest: !!s.rest, days: (Array.isArray(s.days) ? s.days : []).filter(real).slice(-7) };
}
/** Money for playing on this day of a streak. */
export const prize = (run) => 100 * Math.min(run, 7) + (TITLES.find(([n]) => n === run)?.[2] || 0);
export const title = (run) => TITLES.find(([n]) => run >= n)?.[1] || '';
/** Would playing today carry the streak on? A rest day forgives one missed day. */
const holds = (r, today) => { const d = gap(r.last, today); return d === 1 || (d === 2 && r.rest); };

/** Notes a play. Returns the new record, and what the first play of a day brought; `day` is null when today was already counted. */
export function play(r, today) {
  if (r.n) { const d = gap(r.last, today); if (d === 0 || d === -1) return { r, day: null }; if (d < 0) return { r: { ...r, last: today, first: r.first > today ? today : r.first }, day: null }; } // a flight west gives a day back; a clock that was set wrong is put right
  const back = r.n > 0 || r.old, on = r.n > 0 && holds(r, today), rested = on && gap(r.last, today) === 2, run = on ? r.run + 1 : 1, cash = back ? prize(run) : 0;
  const next = { ...r, first: r.first || today, last: today, n: r.n + 1, run, best: Math.max(r.best, run), rest: run % 3 === 0 || (on && r.rest && !rested), due: r.due + cash, days: [...r.days, today].slice(-7) };
  return { r: next, day: { cash, run, rested, title: TITLES.find(([n]) => n === run)?.[1] || '' } };
}
/** Where things stand before today's play: is it done, still open, or is the streak over? `week` is the last seven days, today last. */
export function look(r, today) {
  const week = Array.from({ length: 7 }, (_, i) => r.days.some((d) => gap(d, today) === 6 - i)); if (!r.n) return { state: r.old ? 'back' : 'new', run: 0, next: r.old ? prize(1) : 0, week };
  if (gap(r.last, today) <= 0) return { state: 'done', run: r.run, next: prize(r.run + 1), week }; const on = holds(r, today);
  return { state: !on ? 'over' : gap(r.last, today) === 2 ? 'saved' : 'open', run: on ? r.run : 0, next: prize(on ? r.run + 1 : 1), week };
}
/** What the counts get to see: dates and numbers, no name and nothing that tells one player from another. */
export const forCounts = (r) => ({ first_day: r.first, day_number: gap(r.first, r.last), days_played: r.n, streak: r.run, played_before: r.old });
