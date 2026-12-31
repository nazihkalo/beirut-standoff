// Which city? A row of names on the start page. Beirut comes first and keeps its page as it is; any other city shows its name, one line about it and a button to drive off,
// before a picture of its own streets at dusk, drawn from the map the game will load anyway. Where exactly to begin is asked on the big map once the city stands.
import { CITIES, SHOWN } from './cities/index.js';
import { SITE } from './site.js';
import { ABOUT, Region } from './start-region.js';
import { Wanted } from './start-wanted.js';
import { metres } from './cities/plain.js';

const $ = (id) => document.getElementById(id), make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const LIGHTS = [['motorway|trunk', 13, '#ffd08a'], ['primary', 9, '#ffbe6b'], ['secondary', 7, '#d99a55'], ['tertiary', 5, '#a9845c'], ['residential|unclassified|living_street|pedestrian|_link', 2.6, '#61686a']];

/** The streets as seen from high above, in the evening. `mid`: what should stand in the middle of the part that nothing covers. */
export function dusk(c, W, H, mid = [0, 0]) {
  const e = make('canvas', { width: W, height: H }), x = e.getContext('2d'), tall = H > W, wide = c.sw * c.sea, deep = c.sd * c.sea, k = Math.max(W / wide, H / deep) * (tall ? 1.15 : 1.05), px = W * (tall ? 0.5 : 0.66), pz = H * (tall ? 0.3 : 0.5);
  const fit = (at, lo, size, len) => Math.min(-lo * k, Math.max(len - (lo + size) * k, at)); x.fillStyle = '#19303b'; x.fillRect(0, 0, W, H); x.setTransform(k, 0, 0, k, fit(px - mid[0] * k, c.x0, wide, W), fit(pz - mid[1] * k, c.z0, deep, H));
  const land = make('canvas', { width: c.sw, height: c.sd }), l = land.getContext('2d'), im = l.createImageData(c.sw, c.sd); for (let i = 0; i < c.sw * c.sd; i++) if (!(c.seaBits[i >> 3] >> (i & 7) & 1)) im.data.set([33, 39, 42, 255], i * 4); l.putImageData(im, 0, 0); x.imageSmoothingQuality = 'high'; x.drawImage(land, c.x0, c.z0, wide, deep);
  x.lineCap = x.lineJoin = 'round'; for (const [kind, w, col] of LIGHTS.toReversed()) { const is = new RegExp(kind); x.beginPath(); for (const r of c.roads) if (r.drivable && !r.tunnel && is.test(r.kind)) r.pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.strokeStyle = col; x.lineWidth = w; x.stroke(); }
  return e;
}

export class CityChoice {
  /** `first` is the city the page opens with, `on(id)` hears about every change. */
  constructor(first, on) {
    this.on = on; this.id = SITE.standoff ? 'beirut' : null; this.url = null; this.turn = 0; const h1 = $('n-home').querySelector('h1'), p = $('n-home').querySelector('h1 + p'); this.home = { h1, p, was: [[...h1.childNodes], p.textContent, $('n-play').textContent], form: $('n-together'), next: $('n-go') };
    if (!SITE.standoff) return void this.region(first); this.row = $('n-cities'); if (SHOWN.length < 2) this.row.remove(); // one city: nothing to choose
    this.row.append(...SHOWN.map((c) => { const b = make('button', { type: 'button', textContent: c.name, onclick: () => this.pick(c.id) }); b.dataset.city = c.id; b.setAttribute('aria-pressed', c.id === 'beirut'); return b; })); if (first !== 'beirut') this.pick(first, true);
  }
  get other() { return !SITE.standoff || this.id !== 'beirut'; }
  /** The site with many cities opens on a map of the region, and keeps its own name as the title. */
  region(first) {
    this.row = $('n-cities'); this.map = new Region(SHOWN, (id) => this.pick(id), (name) => this.want(name)); this.wanted = new Wanted((name) => this.want(name));
    this.row.append(...SHOWN.map((c) => { const b = make('button', { type: 'button', textContent: c.name, onclick: () => this.pick(c.id) }); b.dataset.city = c.id; return b; }));
    this.home.h1.replaceChildren(SITE.name, make('bdi', { lang: 'ar', dir: 'rtl', textContent: SITE.arabic })); this.home.p.after(this.row); this.more = make('button', { type: 'button', textContent: 'More cities', onclick: () => this.open(this.wanted.list.hidden) }); this.more.setAttribute('aria-expanded', false); this.row.append(this.more); this.row.after(this.wanted.list, make('p', { id: 'n-about' }), this.wanted.card); document.body.classList.add('elsewhere', 'region'); $('start').querySelector('.art').after(this.map.el); $('n-play').parentNode.after(this.home.form); this.pick(first, true);
  }
  /** A city that is not built yet: its card takes the place of the button that starts the game. */
  want(name) { this.open(false); this.wanted.show(name); this.map.show(null, name); document.body.classList.add('wanting'); $('status').textContent = ''; for (const b of this.row.children) if (b.dataset.city) b.setAttribute('aria-pressed', false); this.wanted.title.focus({ preventScroll: true }); this.wanted.card.scrollIntoView({ block: 'nearest' }); }
  /** The list of those cities. While it is open it has the place of the card to itself. */
  open(on) { if (!this.wanted) return; document.body.classList.toggle('listing', on); this.wanted.list.hidden = !on; this.more.setAttribute('aria-expanded', on); this.more.textContent = on ? 'Close list' : 'More cities'; }
  pick(id, still = false) {
    const back = document.body.classList.contains('wanting'); if (id === this.id && !back) return void (this.map && this.open(false)); if (back) { document.body.classList.remove('wanting'); this.wanted.show(null); } this.open(false); this.id = id; const c = CITIES[id], { h1, p, was, form, next } = this.home, turn = ++this.turn, body = document.body; for (const b of this.row.children) if (b.dataset.city) b.setAttribute('aria-pressed', b.dataset.city === id);
    if (!still) { const u = new URL(location.href); if (this.other) u.searchParams.set('city', id); else u.searchParams.delete('city'); for (const k of ['side', 'place', 'beat', 'wedding']) u.searchParams.delete(k); history.replaceState(null, '', u); } // a reload, which phones need between two games, comes back to the same city
    if (this.map) { this.map.show(id); $('n-play').textContent = `Drive in ${c.name}`; $('n-about').textContent = ABOUT[id] || ''; $('status').textContent = ''; return void this.on(id); }
    body.classList.toggle('elsewhere', this.other); h1.replaceChildren(...(this.other ? [c.name, make('bdi', { lang: 'ar', dir: 'rtl', textContent: c.arabic })] : was[0])); p.textContent = this.other ? 'Take any car, and the whole city is yours to explore.' : was[1]; $('n-play').textContent = this.other ? 'Drive' : was[2]; if (this.other) $('n-play').parentNode.after(form); else next.before(form); this.on(id);
    this.art(null); if (this.other) this.dress(c, turn).catch((e) => console.info('no picture of the city:', e.message));
  }
  async dress(c, turn) {
    const { map = {} } = await c.load(); if (turn !== this.turn) return; if (map.start?.text) this.home.p.textContent = map.start.text; if (map.start?.pic) return this.art(`/assets/${map.start.pic}.jpg`);
    const { loadPacked } = await import('./wide/data.js'), { city } = await loadPacked(c); if (turn !== this.turn) return; const s = map.starts?.[0], k = Math.min(2, devicePixelRatio || 1), size = [innerWidth, innerHeight].map((v) => Math.min(2400, Math.round(v * k))), pic = dusk(city, ...size, s ? s.at ? metres(c, s.at) : [s.x, s.z] : [0, 0]);
    pic.toBlob((b) => { if (b && turn === this.turn) this.art(URL.createObjectURL(b), true); }, 'image/webp', 0.9);
  }
  art(src, own = false) { if (this.url) URL.revokeObjectURL(this.url); this.url = own ? src : null; const s = document.body.style; if (src) s.setProperty('--art', `url("${src}")`); else s.removeProperty('--art'); }
}
