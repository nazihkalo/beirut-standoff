// The map on the start page: all of Beirut in one picture, with the missions and the places to begin on it. Nothing here needs the game itself.
/** The picture's corners and the edge of the playable city, in metres from the middle of the game: west, north, east, south. tools/city/startmap.mjs draws the picture. */
export const MAP = { box: [-4800, -8000, 12000, 9600], city: [-4080, -1920, 4320, 9600], look: [-3750, -1250, 3900, 8500] };
export const SEA = [165, 207, 227];

/** Where the missions are. `place` is the street in places/index.js, `at` where free roam begins there. */
export const MISSIONS = [
  { id: 'serail', place: 'serail', name: 'Grand Serail', x: -372, z: 15, pic: 'cards/serail', text: 'The crowd wants the palace steps. The soldiers would rather it did not.' },
  { id: 'downtown', place: 'downtown', name: 'Downtown', usual: true, x: 60, z: -20, pic: 'cards/mosque', text: 'A standoff in front of the Al-Amin Mosque. Hold the street, or clear it.' },
  { id: 'airport', place: 'airport', name: 'Airport Road', x: -1045, z: 6950, pic: 'cards/airport', text: 'The road is closed and somebody has a flight. Get through it, or be the reason.' },
];
/** Good places to begin in the open city: the same ids as STARTS in wide/places.js. `side` is where the name goes, so that no two names touch. */
export const SPOTS = [
  { id: 'raouche', name: 'Raouche', text: 'Pigeon Rocks, and the best sunset in town', x: -3150, z: 609, side: 'left' }, { id: 'corniche', name: 'Corniche', text: 'Walkers, joggers and the open sea', x: -1890, z: -742, side: 'left' },
  { id: 'hamra', name: 'Hamra', text: 'Cafés, cinemas and one-way traffic', x: -2216, z: -20, side: 'left' }, { id: 'zaitunay', name: 'Zaitunay Bay', text: 'The marina, a short walk from downtown', x: -900, z: -735, side: 'above' },
  { id: 'verdun', name: 'Verdun', text: 'Shop windows and double parking', x: -2153, z: 1061, side: 'right' }, { id: 'sassine', name: 'Sassine', text: 'Up on the hill, in the east of the city', x: 1373, z: 889, side: 'right' },
  { id: 'mikhael', name: 'Mar Mikhael', text: 'Workshops by day, noise by night', x: 1771, z: -174, side: 'right' }, { id: 'burj', name: 'Burj Hammoud', text: 'Narrow streets where everything gets repaired', x: 3050, z: 716, side: 'right' },
  { id: 'badaro', name: 'Badaro', text: 'Quiet streets under the trees', x: 928, z: 2171, side: 'right' }, { id: 'airport', name: 'Beirut Airport', text: 'Just landed, with the whole city ahead of you', x: -1180, z: 7640, side: 'right' },
].map((s) => ({ ...s, pic: 'start/' + s.id }));
/** Names to find your way by. The second list only shows once you are closer. */
export const NAMES = [
  ['Mazraa', -300, 1717], ['Jnah', -1950, 3295], ['Chiyah', 1107, 3349], ['Ghobeiry', -30, 4050], ['Hazmieh', 2901, 4586], ['Dahieh', 97, 5571], ['Ouzai', -2000, 5100], ['Hadath', 2703, 6713], ['Sinn El Fil', 2928, 1942], ['Choueifat', 1137, 8500], ['Baabda', 3280, 7300],
  ['Ras Beirut', -2850, 192, 2], ['Ain El Mreisseh', -1534, -480, 2], ['Clémenceau', -1579, -230, 2], ['Sanayeh', -1488, 378, 2], ['Zuqaq El Blat', -699, 330, 2], ['Mousaitbeh', -900, 1100, 2], ['Basta', -210, 1000, 2], ['Achrafieh', 800, 480, 2], ['Gemmayzeh', 560, -130, 2], ['Saifi', 330, 180, 2], ['Geitawi', 2191, 103, 2], ['Karantina', 2419, -505, 2], ['The port', 1000, -620, 2], ['Mar Elias', -1300, 1650, 2], ['Cola', -945, 2157, 2], ['Unesco', -2240, 1826, 2], ['Tariq El Jdideh', -31, 2454, 2], ['Ras El Nabaa', 294, 1490, 2], ['Furn El Chebbak', 1705, 2694, 2], ['Bir Hassan', -1539, 3795, 2], ['Haret Hreik', 443, 4798, 2], ['Burj El Brajneh', -644, 6038, 2], ['Hay El Sellom', 489, 8000, 2], ['Dekwaneh', 3756, 1558, 2], ['Dora', 4000, 250, 2],
];
/** What to call a spot somebody picked by hand: the closest name. */
export function nameNear(x, z) { let best = 'Beirut', d = 1500; for (const [n, a, b] of [...NAMES, ...SPOTS.map((s) => [s.name, s.x, s.z]), ['Downtown', 0, -60]]) { const q = Math.hypot(a - x, b - z); if (q < d) { d = q; best = n; } } return best; }

/** The window onto the map. `free` is the part of the screen nothing covers: { x, y, w, h }. `s` is pixels per metre. */
export class Window {
  size(W, H, free) { const [a, b, c, d] = MAP.look; Object.assign(this, { W, H, free }); this.whole = Math.min(free.w / (c - a), free.h / (d - b)); this.most = Math.max(this.whole, 0.6); return this; }
  /** The whole city, in the middle of the free part. */
  all() { const [a, b, c, d] = MAP.look, f = this.free; this.s = this.whole; this.x = f.x + f.w / 2 - (a + c) / 2 * this.s; this.y = f.y + f.h / 2 - (b + d) / 2 * this.s; return this; }
  at(x, z) { return [this.x + x * this.s, this.y + z * this.s]; }
  from(px, py) { return [(px - this.x) / this.s, (py - this.y) / this.s]; }
  /** Zooms and keeps the spot under the pointer where it is. */
  zoom(k, px = this.free.x + this.free.w / 2, py = this.free.y + this.free.h / 2) { const [x, z] = this.from(px, py); this.s = Math.min(this.most, Math.max(this.whole, this.s * k)); this.x = px - x * this.s; this.y = py - z * this.s; return this.keep(); }
  move(dx, dy) { this.x += dx; this.y += dy; return this.keep(); }
  /** The city never leaves the free part: from its edges inwards when it is bigger, in the middle when it is not. */
  keep() { const [a, b, c, d] = MAP.look, f = this.free, on = (at, lo, hi, from, len) => { const p = from - lo * this.s, q = from + len - hi * this.s; return p < q ? (p + q) / 2 : Math.min(p, Math.max(q, at)); }; this.x = on(this.x, a, c, f.x, f.w); this.y = on(this.y, b, d, f.y, f.h); return this; }
}

const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
/** Fills `el` with the map. `pick(spot)` is called with whatever is chosen; `last()` gives the spot where the player left off, or null. */
export class StartMap {
  constructor(el, pick, last) {
    Object.assign(this, { el, pick, last, view: new Window() }); const q = (s) => el.querySelector(s); this.pic = q('.m-pic'); this.pins = q('.m-pins'); this.tip = q('.m-tip'); this.lines = q('svg'); this.cards = q('.m-cards'); this.said = q('.m-said'); this.stage = q('.m-stage');
    this.list = [...SPOTS.map((s) => this.pin({ ...s, kind: 'place' })), ...MISSIONS.map((m) => this.pin({ ...m, kind: 'mission', side: m.id === 'airport' ? 'right' : m.id === 'serail' ? 'left' : 'right' }))];
    for (const [name, x, z, near] of NAMES) this.list.push({ x, z, el: this.pins.appendChild(make('span', { className: near ? 'm-name near' : 'm-name', textContent: name })) });
    for (const m of MISSIONS) { const p = this.list.find((o) => o.kind === 'mission' && o.id === m.id), c = make('button', { type: 'button', className: 'm-card ' + m.id, onclick: () => pick(m) }, make('img', { src: `/assets/${m.pic}-s.jpg`, alt: '' }), make('span', {}, make('i', { textContent: 'Mission' }), make('b', { textContent: m.name }), make('small', { textContent: m.text }))); for (const [on, off] of [['mouseenter', 'mouseleave'], ['focus', 'blur']]) { c.addEventListener(on, () => p.el.classList.add('on')); c.addEventListener(off, () => p.el.classList.remove('on')); } this.cards.append(c); p.card = c; p.line = this.lines.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'path')); }
    this.hand(); for (const [s, k] of [['.m-in', 1.7], ['.m-out', 1 / 1.7]]) q(s).onclick = () => { this.view.zoom(k); this.draw(); }; new ResizeObserver(() => this.fit()).observe(el);
  }
  pin(p) {
    const b = p.el = make('button', { type: 'button', className: `m-pin ${p.kind} ${p.side} ${p.id}`, onclick: () => this.pick(p) }, make('i'), make('b', { textContent: p.name })); b.dataset.id = p.id; b.setAttribute('aria-label', `${p.kind === 'mission' ? 'Mission: ' : ''}${p.name}. ${p.text}`);
    b.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && this.show(p)); b.addEventListener('pointerleave', () => this.show()); b.addEventListener('focus', () => b.matches(':focus-visible') && this.show(p)); b.addEventListener('blur', () => this.show()); this.pins.append(b); return p;
  }
  /** Comes up with the whole city in view. */
  open() {
    this.pic.src ||= '/assets/start/beirut-s.webp'; const l = this.last(), old = this.list.findIndex((p) => p.id === 'last'); if (old >= 0) { this.list[old].el.remove(); this.list.splice(old, 1); } this.mark?.remove(); this.mark = null; this.said.textContent = '';
    if (l) this.list.push(this.pin({ id: 'last', kind: 'place', name: 'Where you left off', text: 'Carry on from the same street', x: l[0], z: l[1], side: 'below' })); this.view.s = 0; this.fit();
  }
  fit() {
    const W = this.el.clientWidth, H = this.el.clientHeight; if (!W) return; const s = getComputedStyle(this.el), n = (k) => parseFloat(s.getPropertyValue(k)) || 0, was = this.view.s, whole = this.view.whole, mid = was && was > whole * 1.01 ? this.view.from(W / 2, H / 2) : null, docked = s.getPropertyValue('--dock').trim(), box = this.cards.getBoundingClientRect(), top = n('--top');
    this.view.size(W, H, { x: docked === 'side' ? box.right + 10 : 0, y: top, w: docked === 'side' ? W - box.right - 10 : W, h: H - top - (docked === 'below' ? H - box.top + 12 : n('--foot')) }).all(); this.docked = !!docked && docked !== 'none'; if (mid) { this.view.s = Math.min(this.view.most, Math.max(was, this.view.whole)); this.view.x = W / 2 - mid[0] * this.view.s; this.view.y = H / 2 - mid[1] * this.view.s; this.view.keep(); } this.draw();
  }
  draw() {
    const v = this.view, [a, b, c] = MAP.box, near = v.s > v.whole * 1.8; this.pic.style.transform = `translate(${v.x + a * v.s}px,${v.y + b * v.s}px) scale(${(c - a) * v.s / 1000})`; this.el.classList.toggle('near', near); this.el.classList.toggle('in', v.s > v.whole * 1.2);
    if (!this.sharp && (c - a) * v.s * devicePixelRatio > 2600) { this.sharp = true; const i = new Image(); i.src = '/assets/start/beirut.webp'; i.decode().then(() => { this.pic.src = i.src; }, () => { this.sharp = false; }); } // the fine picture only comes when it would show
    for (const p of [...this.list, ...(this.mark ? [this.mark.at] : [])]) { const [x, y] = v.at(p.x, p.z); p.el.style.transform = `translate(${x}px,${y}px)`; }
    const E = this.el.getBoundingClientRect(); for (const p of this.list) if (p.line) { // from the card to its pin
      const r = p.card.getBoundingClientRect(), [x, y] = v.at(p.x, p.z), l = r.left - E.left, t = r.top - E.top, sx = Math.min(l + r.width - 24, Math.max(l + 24, x)), above = t + r.height < y; p.line.setAttribute('d', this.docked ? '' : above && x > l - 40 && x < l + r.width + 40 ? `M${sx} ${t + r.height}L${x} ${y}` : `M${x > l ? l + r.width : l} ${t + r.height / 2}L${x} ${y}`); }
    this.el.querySelector('.m-out').disabled = v.s <= v.whole * 1.01; this.show();
  }
  /** A small preview beside a pin. */
  show(p) {
    const t = this.tip; t.hidden = !p || p.kind === 'mission' && !this.docked && !this.el.classList.contains('in'); if (t.hidden) return; const img = t.querySelector('img'), src = p.pic && `/assets/${p.pic}-s.jpg`; img.hidden = !src; if (src && !img.src.endsWith(src)) img.src = src; t.querySelector('b').textContent = p.name; t.querySelector('span').textContent = p.text;
    const [x, y] = this.view.at(p.x, p.z), w = t.offsetWidth, h = t.offsetHeight, { W } = this.view, up = y + h + 28 > this.view.H; t.style.transform = `translate(${Math.min(W - w - 8, Math.max(8, x - w / 2))}px,${up ? y - h - 22 : y + 24}px)`;
  }
  /** Somewhere of your own choosing. Water and the land beyond the last street are no use. */
  tap(px, py) {
    const [x, z] = this.view.from(px, py), [a, b, c, d] = MAP.city; if (x < a || z < b || x > c || z > d || this.wet(x, z)) { this.said.textContent = this.wet(x, z) ? 'That is the sea. Pick a spot on land.' : 'The game’s streets end before that. Pick a spot closer in.'; return; }
    this.mark?.remove(); const el = this.mark = make('i', { className: 'm-mark' }); el.at = { x, z, el }; this.pins.append(el); this.draw(); this.pick({ id: 'spot', kind: 'place', name: `Near ${nameNear(x, z)}`, x, z });
  }
  wet(x, z) {
    const i = this.pic; if (x < MAP.box[0]) return true; if (!i.naturalWidth) return false; if (!this.dots) { const c = make('canvas', { width: 525, height: Math.round(525 * i.naturalHeight / i.naturalWidth) }); this.dots = c.getContext('2d', { willReadFrequently: true }); this.dots.drawImage(i, 0, 0, c.width, c.height); }
    const k = 525 / (MAP.box[2] - MAP.box[0]), p = this.dots.getImageData((x - MAP.box[0]) * k, (z - MAP.box[1]) * k, 1, 1).data; return SEA.every((v, n) => Math.abs(p[n] - v) < 9);
  }
  /** Drag, wheel, pinch, tap. */
  hand() {
    const s = this.stage, on = new Map(); let far = 0, gap = 0; const at = (e) => { const r = this.el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, two = () => { const [p, q] = [...on.values()]; return [Math.hypot(p[0] - q[0], p[1] - q[1]), (p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; };
    s.addEventListener('pointerdown', (e) => { if (e.button) return; s.setPointerCapture(e.pointerId); on.set(e.pointerId, at(e)); if (on.size === 1) far = 0; else { far = 99; gap = two()[0]; } });
    s.addEventListener('pointermove', (e) => { const was = on.get(e.pointerId); if (!was) return; const now = at(e), dx = now[0] - was[0], dy = now[1] - was[1]; if (on.size === 1) { far += Math.hypot(dx, dy); if (far > 7) { this.view.move(dx, dy); this.draw(); } on.set(e.pointerId, now); } else if (on.size === 2) { on.set(e.pointerId, now); const [g, x, y] = two(); this.view.move(dx / 2, dy / 2); if (gap > 0) this.view.zoom(g / gap, x, y); gap = g; this.draw(); } });
    s.addEventListener('pointerup', (e) => { if (on.delete(e.pointerId) && !on.size && far <= 7) this.tap(...at(e)); }); s.addEventListener('pointercancel', (e) => { on.delete(e.pointerId); far = 99; });
    this.el.addEventListener('wheel', (e) => { e.preventDefault(); this.view.zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0022)), ...at(e)); this.draw(); }, { passive: false });
  }
}
