// The start page of the site with many cities: a map of the region. The cities that are built glow and can be picked, all others are small dots that say their name.
import { BOX, LATER } from './region.js';
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const N = 2 ** BOX.z, D = Math.PI / 180;
/** Where a place lies in the picture, 0..1 from the left and from the top. */
export const spotOf = (lat, lon) => [((lon + 180) / 360 * N - BOX.x0) / (BOX.x1 - BOX.x0), ((1 - Math.asinh(Math.tan(lat * D)) / Math.PI) / 2 * N - BOX.y0) / (BOX.y1 - BOX.y0)];
/** How the picture lies on a screen of W x H: its left and top edge and its width, so that the wanted part [south, west, north, east] fits into the area [left, top, right, bottom], and no edge shows in the upper `need` of the screen; the text covers the rest. `under`: how far its left edge may stand in, hidden behind the text. */
export function layout(W, H, part, area, need = H, under = 0) {
  const [l, b] = spotOf(part[0], part[1]), [r, t] = spotOf(part[2], part[3]), deep = (BOX.y1 - BOX.y0) / (BOX.x1 - BOX.x0), w = Math.max(W - under, need / deep, Math.min((area[2] - area[0]) / (r - l), (area[3] - area[1]) / ((b - t) * deep))), h = w * deep;
  const keep = (at, size, len) => Math.min(0, Math.max(len - size, at)); return { x: Math.min(under, Math.max(W - w, (area[0] + area[2]) / 2 - (l + r) / 2 * w)), y: keep((area[1] + area[3]) / 2 - (t + b) / 2 * h, h, need), w, h };
}
const SIDE = { manama: 'left', kuwait: 'left' }; // on which side of the dot the name stands, so that neighbours do not cover each other
/** One line about each city. */
export const ABOUT = {
  beirut: 'Mosques next to churches, and the sea at the end of the street.',
  dubai: 'The tallest tower in the world, and a lot of road around it.',
  manama: 'The gate to the souq, twin towers with windmills, and water on three sides.',
  kuwait: 'The water towers, the old souq, and the Gulf along the road.',
};

export class Region {
  /** `cities`: those that can be played. `pick(id)`: one was chosen, `later(name)`: somebody asked for one that is not built yet. */
  constructor(cities, pick, later) {
    this.pic = make('img', { src: '/assets/ui/region.jpg', alt: '', draggable: false }); this.said = make('span', { className: 'r-said', hidden: true }); this.pins = []; this.dots = new Map();
    const pin = (e, lat, lon) => { this.pins.push([e, ...spotOf(lat, lon)]); return e; };
    const dots = LATER.map(([name, ar, lat, lon]) => pin(this.dot(name, { className: 'r-dot', onpointerenter: () => this.say(name, ar, lat, lon), onpointerleave: () => { this.said.hidden = true; }, onclick: () => { this.say(name, ar, lat, lon); later(name); } }), lat, lon));
    this.buttons = cities.map((c) => { const b = make('button', { type: 'button', className: 'r-city', onclick: () => pick(c.id) }, make('b', { textContent: c.name })); b.dataset.city = c.id; b.dataset.side = SIDE[c.id] || 'right'; return pin(b, c.home.lat, c.home.lon); });
    this.el = make('div', { id: 'n-region', role: 'group', ariaLabel: 'Map of the cities' }, this.pic, ...dots, ...this.buttons, this.said); new ResizeObserver(() => this.lay()).observe(this.el);
  }
  dot(name, props) { const e = make('i', props); this.dots.set(name, e); return e; }
  say(name, ar, lat, lon) { const [x, y] = spotOf(lat, lon), { said, at } = this; said.replaceChildren(name, make('bdi', { lang: 'ar', dir: 'rtl', textContent: ar })); said.hidden = false; const W = this.el.clientWidth, px = at.x + x * at.w; said.style.left = `${Math.max(70, Math.min(W - 70, px))}px`; said.style.top = `${at.y + y * at.h}px`; }
  lay() {
    const W = this.el.clientWidth, H = this.el.clientHeight; if (!W || !H) return; const tall = W <= H, at = this.at = tall ? layout(W, H, [22, 31.5, 37, 59], [0, H * 0.06, W, H * 0.48], H * 0.66) : layout(W, H, [11.5, 25, 42.5, 63], [Math.max(W * 0.34, 440), H * 0.02, W * 0.98, H * 0.98], H, W < 900 ? 300 : 0);
    Object.assign(this.pic.style, { left: at.x + 'px', top: at.y + 'px', width: at.w + 'px', height: at.h + 'px' }); for (const [e, x, y] of this.pins) { e.style.left = at.x + x * at.w + 'px'; e.style.top = at.y + y * at.h + 'px'; } this.said.hidden = true;
  }
  /** Marks the chosen city: one that is built by its id, or one to come by its name. */
  show(id, name = null) { for (const [n, e] of this.dots) e.classList.toggle('on', n === name); for (const b of this.buttons) b.setAttribute('aria-pressed', b.dataset.city === id); }
}
