// People who come back: the greeting on the start page, days in a row, and "same again". All of it is kept in this browser only.
import { dayOf, tidy, play, look, title, forCounts } from './streak.js';
const $ = (id) => document.getElementById(id), show = (id, on) => { $(id).hidden = !on; }, usd = (n) => '$' + n.toLocaleString('en'), days = (n) => (n === 1 ? '1 day' : n + ' days');

/** keep: the browser's storage; count: the visitor counts; stats: () => what else this player has done, as short texts; busy: () => is the line under the title taken, by a city that tells about itself? */
export function makeRegular(keep, count, stats, renamed, busy = () => false) {
  let seen = false; try { seen = Object.keys(localStorage).some((k) => /^turf:(place|name|found:)/.test(k)); } catch {}
  const get = () => tidy(keep.get('days', null), seen), put = (r) => keep.set('days', r), name = () => String(keep.get('name', '') || '').trim();
  put(get()); // so that someone who only looks around today does not pass for an old player tomorrow
  const me = {
    name,
    /** Has this browser never played before? */
    fresh: () => look(get(), dayOf()).state === 'new',
    /** A game has started. The first one of the day counts. */
    played() { const { r, day } = play(get(), dayOf()); put(r); if (day) { count('day_played', forCounts(r)); if (day.cash) me.news = day; } me.draw(); return day; },
    finished(won) { me.played(); if (won) { const r = get(); put({ ...r, won: r.won + 1 }); } },
    /** Hands over the money that is waiting, once. */
    collect() { const r = get(), cash = r.due, news = me.news; me.news = null; if (cash) put({ ...r, due: 0 }); return cash ? { cash, news } : null; },
    /** One line for the end of a mission. */
    line() { const r = get(), s = look(r, dayOf()); if (s.state !== 'done') return ''; return `${r.run > 1 ? `Day ${r.run} in a row. ` : ''}${r.due ? `${usd(r.due)} is waiting for you in free roam. ` : ''}Play again tomorrow for ${usd(s.next)} more.`; },
    draw() {
      const r = get(), s = look(r, dayOf()), n = name(), back = s.state !== 'new'; show('n-you', back); if (!back) return; if (!busy()) $('n-hello').textContent = `${s.state === 'done' ? 'Good to see you' : 'Welcome back'}${n ? ', ' + n : ''}.`;
      $('y-week').replaceChildren(...s.week.map((on, i) => { const e = document.createElement('i'); e.className = (on ? 'on' : '') + (i === 6 ? ' now' : ''); return e; }));
      $('y-run').textContent = s.run ? `${s.run === 1 ? 'One day so far' : `${s.run} days in a row`}${title(s.run) ? `  ·  ${title(s.run)}` : ''}` : 'Start a new streak';
      $('y-next').textContent = { done: `Today counts. Come back tomorrow for ${usd(s.next)}.${r.rest ? ' You have a rest day, so you can miss one.' : ''}`, open: `Play today for ${usd(s.next)}.`, saved: `You missed a day, and your rest day saved the streak. Play today for ${usd(s.next)}.`, over: `Your best is ${days(r.best)} in a row. Play today for ${usd(s.next)}.`, back: `Play every day and the money grows. Today: ${usd(s.next)}.` }[s.state];
      const done = [r.won && `${r.won} ${r.won === 1 ? 'mission' : 'missions'} won`, ...stats()].filter(Boolean); $('y-done').textContent = done.join('  ·  '); show('y-done', done.length > 0); show('y-ask', !n && $('y-form').hidden);
    },
  };
  $('y-ask').addEventListener('click', () => { show('y-ask', false); show('y-form', true); $('y-name').focus(); });
  $('y-form').addEventListener('submit', (e) => { e.preventDefault(); const n = $('y-name').value.trim(); show('y-form', false); if (n) { keep.set('name', n); renamed(n); } me.draw(); $('n-play').focus({ preventScroll: true }); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('start').hidden) me.draw(); }); // a tab left open overnight
  return me;
}
