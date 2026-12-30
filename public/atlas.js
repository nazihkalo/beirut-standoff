// The big map: everything there is to do, and a marker or a taxi to get there. It is also where a visit to the open city begins.
import { FACTIONS, SIDES, rank } from './city-rules.js';
import { holds } from './war.js';
const $ = (id) => document.getElementById(id), make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const GROUPS = [['start', 'Good places to start'], ['event', 'Right now'], ['player', 'Other players'], ['hq', 'The three sides'], ['contact', 'People with a job'], ['turf', 'Corners'], ['garage', 'Garage'], ['sight', 'Sights']];
/** From a spot in the world to a share of the map's width and height, north up, and back. R is half the map's width in metres. */
export const toMap = (x, z, R) => [(x + R) / (2 * R), (z + R) / (2 * R)];
export const fromMap = (u, v, R) => [u * 2 * R - R, v * 2 * R - R];

export class Atlas {
  /** `open(on)` pauses the game and shows the dialog. `blocked()` says when the map may not open. */
  constructor(el, game, open, blocked) {
    Object.assign(this, { el, game, open, blocked }); this.canvas = el.querySelector('canvas'); this.at = null; this.begin = null;
    this.title = $('a-title').textContent; $('a-close').onclick = () => this.toggle(false); el.addEventListener('click', (e) => { if (e.target === el && !this.begin) this.toggle(false); }); el.addEventListener('keydown', (e) => { if (!['Escape', 'KeyN'].includes(e.code)) e.stopPropagation(); });
    this.canvas.onclick = (e) => { const g = game(), r = this.canvas.getBoundingClientRect(), [x, z] = fromMap((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, this.R); this.choose({ kind: 'spot', name: this.begin ? 'This spot' : 'Your marker', note: 'Anywhere you like', x, z, node: this.nearest(g, x, z) }); };
    $('a-go').onclick = () => { if (this.begin) return this.toggle(false); const p = this.at; this.toggle(false); if (p) { const g = game(), n = g.g.nodes[p.node]; g.city.guide(p.kind === 'spot' || p.kind === 'sight' ? { ...p, x: n.x, z: n.z } : p); } };
    $('a-taxi').onclick = () => { if (this.begin) { const g = game(), far = g.world.wide ? 4200 : 430, mid = g.world.bare ? g.g.nodes[g.world.spawn] : { x: 0, z: 0 }, near = g.g.main.filter((q) => { const n = g.g.nodes[q]; return Math.hypot(n.x - mid.x, n.z - mid.z) < far && (far < 500 || n.adj.some((a) => /residential|tertiary|secondary|pedestrian|living/.test(a.e.road.kind))); }), i = near[Math.floor(Math.random() * near.length)], n = g.g.nodes[i]; this.at = { kind: 'spot', x: n.x, z: n.z, node: i }; return this.toggle(false); } const p = this.at; this.toggle(false); if (p) game().city.ride(p); };
  }
  nearest(g, x, z) { let b = g.g.main[0], d = Infinity; for (const i of g.g.main) { const n = g.g.nodes[i], q = Math.hypot(n.x - x, n.z - z); if (q < d) { d = q; b = i; } } return b; }
  toggle(on = this.el.hidden) {
    if (on === !this.el.hidden || (on && this.blocked())) return; const begin = this.begin; if (!on && begin) { this.begin = null; begin(this.at); } // however it closes, the visit starts at the chosen spot
    this.open(on); if (on) this.draw();
  }
  /** Asks where to start. It opens behind the loading screen, and `done(place)` is called while the map still covers the street. */
  ask(done) { this.begin = done; this.open(true); this.draw(); }
  draw() {
    const g = this.game(), c = this.canvas.getContext('2d'), W = this.canvas.width, city = g.city; this.R = 575; const full = g.map.R, src = g.map.canvas, k = src.width / (2 * full), o = (full - this.R) * k; c.fillStyle = '#e8e4da'; c.fillRect(0, 0, W, W); c.drawImage(src, o, o, 2 * this.R * k, 2 * this.R * k, 0, 0, W, W);
    this.tip(); const begin = !!this.begin; for (const i of ['a-close', 'a-stand', 'a-likes']) $(i).hidden = begin || !!city.folk && i !== 'a-close'; $('a-title').textContent = begin ? 'Where do you want to start?' : this.title;
    const list = (begin ? city.starts() : city.places()).map((p) => ({ ...p, node: p.node ?? this.nearest(g, p.x, p.z) })); $('a-who').textContent = begin ? 'Pick a place from the list, or anywhere on the map.' : `${city.title}. $${g.cash.toLocaleString('en')}. ${g.finds.length ? `${g.count('l:')} of ${g.finds.length} sights found.` : ''}`;
    $('a-pins').replaceChildren(...list.map((p) => { const [u, v] = toMap(p.x, p.z, this.R), b = make('button', { type: 'button', className: 'pin ' + p.kind + (p.known ? ' known' : ''), onclick: () => this.choose(p), onmouseenter: () => this.tip(p), onmouseleave: () => this.tip(), onfocus: () => b.matches(':focus-visible') && this.tip(p), onblur: () => this.tip() }); b.setAttribute('aria-label', `${p.name}. ${p.note}`); b.style.cssText = `left:${u * 100}%;top:${v * 100}%;--c:${p.colour}`; p.pin = b; return b; }), (() => { const [u, v] = toMap(g.me.x, g.me.z, this.R), m = make('i', { className: 'me', hidden: begin }); m.style.cssText = `left:${u * 100}%;top:${v * 100}%;rotate:${Math.PI - (g.car ? g.car.h : g.me.h)}rad`; return m; })());
    $('a-stand').replaceChildren(...SIDES.map((f) => { const n = city.s.standing[f], bar = make('i'); bar.style.cssText = `--c:${FACTIONS[f].colour};--v:${(n + 100) / 200}`; return make('div', {}, make('span', { textContent: FACTIONS[f].name.replace('The ', '') }), bar, make('b', { textContent: city.faction === f ? FACTIONS[f].ranks[rank(n)] : n <= -40 ? 'Angry' : n < 0 ? 'Wary' : n < 25 ? 'Neutral' : 'Friendly' })); }));
    this.drawWar(); const away = (p) => Math.hypot(p.x - g.me.x, p.z - g.me.z); $('a-list').replaceChildren(...GROUPS.flatMap(([kind, title]) => { const all = list.filter((p) => p.kind === kind).sort((a, b) => (begin ? 0 : away(a) - away(b))); return all.length ? [make('h3', { textContent: title }), ...all.map((p) => { const dot = make('i'); dot.style.background = p.colour; return make('button', { type: 'button', onclick: () => this.choose(p), onmouseenter: () => this.tip(p), onmouseleave: () => this.tip() }, dot, make('span', { textContent: p.name }), make('small', { textContent: begin ? '' : `${Math.round(away(p) / 10) * 10} m` })); })] : []; }));
    $('a-list').scrollTop = 0; this.choose(list.find((p) => p.kind === (begin ? 'start' : 'event')) || list.filter((p) => p.kind === 'hq').sort((a, b) => away(a) - away(b))[0] || list[0]); $('a-go').focus({ preventScroll: true });
  }
  /** A small name tag at a pin, for whoever points at it or at its line in the list. Without a place it goes away. */
  tip(p) {
    const el = $('a-tip'); $('a-pins').querySelector('.hint')?.classList.remove('hint'); el.hidden = !p?.pin; if (el.hidden) return; p.pin.classList.add('hint'); el.firstChild.textContent = p.name; el.lastChild.textContent = p.note || '';
    const W = el.parentNode.clientWidth, w = el.offsetWidth, h = el.offsetHeight, [u, v] = toMap(p.x, p.z, this.R), gap = p.pin.offsetHeight / 2 + 7, up = v * W - gap - h > 4; el.style.left = `${Math.min(Math.max(u * W - w / 2, 4), W - w - 4)}px`; el.style.top = `${v * W + (up ? -gap - h : gap)}px`;
  }
  /** Today's points. Only the online game has a war to show. */
  drawWar() {
    const c = this.game()?.city, w = c && !c.folk && c.on.war?.(), el = $('a-war'); el.hidden = !w; if (!w) return; const top = Math.max(1, ...SIDES.map((f) => w.p[f])), n = (f) => holds(w, f);
    $('a-score').replaceChildren(...SIDES.map((f) => { const bar = make('i'); bar.style.cssText = `--c:${FACTIONS[f].colour};--v:${w.p[f] / top}`; return make('div', {}, make('span', { textContent: FACTIONS[f].name.replace('The ', '') }), bar, make('b', { textContent: `${Math.floor(w.p[f]).toLocaleString('en')} ${Math.floor(w.p[f]) === 1 ? 'point' : 'points'}`, title: `${n(f)} of 8 corners` })); }));
    $('a-won').textContent = `Each corner earns a point a minute until midnight in Beirut.${w.won ? ` ${FACTIONS[w.won.f].name} won last time.` : ''}`;
  }
  choose(p) {
    this.at = p; if (!p) return; for (const q of $('a-pins').querySelectorAll('.on, .spot')) { q.classList.remove('on'); if (q.classList.contains('spot')) q.remove(); }
    if (p.pin) p.pin.classList.add('on'); else { const [u, v] = toMap(p.x, p.z, this.R), i = make('i', { className: 'pin spot on' }); i.style.cssText = `left:${u * 100}%;top:${v * 100}%;--c:#ff8c1e`; $('a-pins').append(i); }
    $('a-name').textContent = p.name; $('a-note').textContent = p.note; $('a-taxi').textContent = this.begin ? 'Surprise me' : 'Take a taxi, $20'; if (this.begin) { $('a-taxi').hidden = false; $('a-go').textContent = 'Start here'; return; } $('a-taxi').hidden = !(p.kind === 'sight' && p.known || p.kind === 'player'); if (p.kind === 'player') $('a-taxi').textContent = 'Go there now, free'; $('a-go').textContent = this.game().city.run && this.game().run.job?.id !== 'way' ? 'Drop my job and go there' : 'Set a marker';
  }
}
