// The owner's page: everybody who has a profile, in a table that sorts by any column. See players() in cloudflare/friends.mjs.
import { ago, initial, tint, whatText } from './friends-rules.js';

export const spent = (s) => { const m = Math.floor(s / 60); return s < 60 ? `${s} s` : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
/** The columns: key, heading, and which way up the first click sorts. */
export const COLUMNS = [['name', 'Player', 1], ['seen', 'Last here', -1], ['made', 'Joined', -1], ['visits', 'Visits', -1], ['games', 'Games started', -1], ['secs', 'Time online', -1], ['friends', 'Friends', -1], ['brought', 'Brought in', -1]];
/** Sorted by one column. People without a name come last, whichever way the names run; ties go to whoever was here last. */
export function sorted(list, key, way) {
  return [...list].sort((a, b) => (key === 'name' ? !a.name - !b.name || way * (a.name || '').localeCompare(b.name || '') : way * (a[key] - b[key])) || b.seen - a.seen);
}
export const found = (list, text) => { const t = text.trim().toLowerCase(); return t ? list.filter((p) => (p.name || '').toLowerCase().includes(t) || p.code.includes(t)) : list; };

function start() {
  const $ = (id) => document.getElementById(id), PAGE = 100, day = (ms) => new Date(ms).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' }), make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  let pass = '', data = null, key = 'seen', way = -1, shown = PAGE;
  const face = (p) => { const plain = () => { const e = make('span', { className: 'face', textContent: initial({ n: p.name }), ariaHidden: 'true' }); e.style.background = tint(p.code); return e; }; if (!p.pic) return plain(); const i = make('img', { className: 'face', loading: 'lazy', alt: '', src: `/api/friends/pic/${p.pic}` }); i.onerror = () => i.replaceWith(plain()); return i; };
  const row = (p) => make('tr', {}, make('td', {}, make('div', { className: 'who' }, face(p), make('div', {}, make(p.name ? 'b' : 'em', { textContent: p.name || 'No name yet' }), make('small', { className: 'dim', textContent: p.code })))),
    make('td', p.on ? { className: 'now', textContent: `Online. ${whatText(p.w)}` } : { textContent: ago(data.now - p.seen), title: new Date(p.seen).toLocaleString('en') }), make('td', { textContent: day(p.made) }), ...['visits', 'games', 'secs', 'friends', 'brought'].map((k) => make('td', { className: 'r num', textContent: k === 'secs' ? spent(p.secs) : p[k].toLocaleString('en') })));
  function draw() {
    const list = sorted(found(data.players, $('find').value), key, way), sum = (f) => data.players.filter(f).length;
    $('sums').replaceChildren(...[[data.total, 'players'], [sum((p) => p.on), 'online now'], [sum((p) => data.now - p.seen < 864e5), 'here in the last 24 hours'], [sum((p) => p.pic), 'with a picture']].map(([n, t]) => make('div', {}, make('b', { textContent: n.toLocaleString('en') }), make('small', { textContent: t }))));
    $('all').tHead.replaceChildren(make('tr', {}, ...COLUMNS.map(([k, t, first], i) => { const h = make('th', { scope: 'col', className: i > 2 ? 'r' : '' }, make('button', { type: 'button', textContent: t, onclick: () => { way = key === k ? -way : first; key = k; shown = PAGE; draw(); $('all').tHead.querySelectorAll('button')[i].focus(); } })); if (k === key) h.ariaSort = way > 0 ? 'ascending' : 'descending'; return h; })));
    $('all').tBodies[0].replaceChildren(...list.slice(0, shown).map(row)); $('more').hidden = list.length <= shown; $('said').textContent = !list.length ? 'Nobody found.' : data.total > data.players.length ? `Only the ${data.players.length.toLocaleString('en')} seen last are listed.` : '';
  }
  async function load() { const r = await fetch('/api/friends/players', { headers: { 'X-Ads-Admin': pass } }), v = await r.json().catch(() => ({})); if (!r.ok) throw new Error(v.error || 'The list did not load. Try again.'); data = v; $('door').hidden = true; $('in').hidden = false; draw(); }
  $('door').addEventListener('submit', async (e) => { e.preventDefault(); pass = $('pass').value; $('err').textContent = ''; try { await load(); } catch (err) { $('err').textContent = err.message; } });
  $('again').addEventListener('click', async () => { try { await load(); } catch (e) { $('said').textContent = e.message; } }); $('find').addEventListener('input', () => { shown = PAGE; draw(); }); $('more').addEventListener('click', () => { shown += PAGE; draw(); });
}
if (globalThis.document?.getElementById('door')) start();
