// The big map: everything there is to do, and a marker or a taxi to get there.
import { FACTIONS, SIDES, rank } from './city-rules.js';
const $ = (id) => document.getElementById(id), make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const GROUPS = [['event', 'Right now'], ['hq', 'The three sides'], ['contact', 'People with a job'], ['turf', 'Corners'], ['garage', 'Garage'], ['sight', 'Sights']];
/** From a spot in the world to a share of the map's width and height, north up, and back. R is half the map's width in metres. */
export const toMap = (x, z, R) => [(x + R) / (2 * R), (z + R) / (2 * R)];
export const fromMap = (u, v, R) => [u * 2 * R - R, v * 2 * R - R];

export class Atlas {
  /** `open(on)` pauses the game and shows the dialog. `blocked()` says when the map may not open. */
  constructor(el, game, open, blocked) {
    Object.assign(this, { el, game, open, blocked }); this.canvas = el.querySelector('canvas'); this.at = null;
    $('a-close').onclick = () => this.toggle(false); el.addEventListener('click', (e) => { if (e.target === el) this.toggle(false); }); el.addEventListener('keydown', (e) => { if (!['Escape', 'KeyN'].includes(e.code)) e.stopPropagation(); });
    this.canvas.onclick = (e) => { const g = game(), r = this.canvas.getBoundingClientRect(), [x, z] = fromMap((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, this.R); this.choose({ kind: 'spot', name: 'Your marker', note: 'Anywhere you like', x, z, node: this.nearest(g, x, z) }); };
    $('a-go').onclick = () => { const p = this.at; this.toggle(false); if (p) { const g = game(), n = g.g.nodes[p.node]; g.city.guide(p.kind === 'spot' || p.kind === 'sight' ? { ...p, x: n.x, z: n.z } : p); } };
    $('a-taxi').onclick = () => { const p = this.at; this.toggle(false); if (p) game().city.ride(p); };
  }
  nearest(g, x, z) { let b = g.g.main[0], d = Infinity; for (const i of g.g.main) { const n = g.g.nodes[i], q = Math.hypot(n.x - x, n.z - z); if (q < d) { d = q; b = i; } } return b; }
  toggle(on = this.el.hidden) { if (on === !this.el.hidden || (on && this.blocked())) return; this.open(on); if (on) this.draw(); }
  draw() {
    const g = this.game(), c = this.canvas.getContext('2d'), W = this.canvas.width, city = g.city; this.R = 575; const full = g.map.R, src = g.map.canvas, k = src.width / (2 * full), o = (full - this.R) * k; c.fillStyle = '#e8e4da'; c.fillRect(0, 0, W, W); c.drawImage(src, o, o, 2 * this.R * k, 2 * this.R * k, 0, 0, W, W);
    const list = city.places().map((p) => ({ ...p, node: p.node ?? this.nearest(g, p.x, p.z) })); $('a-who').textContent = `${city.title}. $${g.cash.toLocaleString('en')}. ${g.count('l:')} of ${g.finds.length} sights found.`;
    $('a-pins').replaceChildren(...list.map((p) => { const [u, v] = toMap(p.x, p.z, this.R), b = make('button', { type: 'button', className: 'pin ' + p.kind + (p.known ? ' known' : ''), title: p.name, onclick: () => this.choose(p) }); b.setAttribute('aria-label', `${p.name}. ${p.note}`); b.style.cssText = `left:${u * 100}%;top:${v * 100}%;--c:${p.colour}`; p.pin = b; return b; }), (() => { const [u, v] = toMap(g.me.x, g.me.z, this.R), m = make('i', { className: 'me' }); m.style.cssText = `left:${u * 100}%;top:${v * 100}%;rotate:${Math.PI - (g.car ? g.car.h : g.me.h)}rad`; return m; })());
    $('a-stand').replaceChildren(...SIDES.map((f) => { const n = city.s.standing[f], bar = make('i'); bar.style.cssText = `--c:${FACTIONS[f].colour};--v:${(n + 100) / 200}`; return make('div', {}, make('span', { textContent: FACTIONS[f].name.replace('The ', '') }), bar, make('b', { textContent: city.faction === f ? FACTIONS[f].ranks[rank(n)] : n <= -40 ? 'Angry' : n < 0 ? 'Wary' : n < 25 ? 'Neutral' : 'Friendly' })); }));
    const away = (p) => Math.hypot(p.x - g.me.x, p.z - g.me.z); $('a-list').replaceChildren(...GROUPS.flatMap(([kind, title]) => { const all = list.filter((p) => p.kind === kind).sort((a, b) => away(a) - away(b)); return all.length ? [make('h3', { textContent: title }), ...all.map((p) => { const dot = make('i'); dot.style.background = p.colour; return make('button', { type: 'button', onclick: () => this.choose(p) }, dot, make('span', { textContent: p.name }), make('small', { textContent: `${Math.round(away(p) / 10) * 10} m` })); })] : []; }));
    this.choose(list.find((p) => p.kind === 'event') || list.filter((p) => p.kind === 'hq').sort((a, b) => away(a) - away(b))[0] || list[0]); $('a-go').focus({ preventScroll: true });
  }
  choose(p) {
    this.at = p; if (!p) return; for (const q of $('a-pins').querySelectorAll('.on, .spot')) { q.classList.remove('on'); if (q.classList.contains('spot')) q.remove(); }
    if (p.pin) p.pin.classList.add('on'); else { const [u, v] = toMap(p.x, p.z, this.R), i = make('i', { className: 'pin spot on' }); i.style.cssText = `left:${u * 100}%;top:${v * 100}%;--c:#ff8c1e`; $('a-pins').append(i); }
    $('a-name').textContent = p.name; $('a-note').textContent = p.note; $('a-taxi').hidden = !(p.kind === 'sight' && p.known); $('a-go').textContent = this.game().city.run && this.game().run.job?.id !== 'way' ? 'Drop my job and go there' : 'Set a marker';
  }
}
