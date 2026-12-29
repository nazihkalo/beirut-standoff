// The map of the advertising boards, for the shop and for the pages behind it: the city picture of the start page with a mark for every board.
import { MAP, NAMES, SPOTS, Window } from '../startmap.js';
import { KINDS } from './rules.js';
const LOOK = { free: ['#ffa234', '#161d22'], taken: ['#a9adab', '#ffffff'], chosen: ['#1f6fc4', '#ffffff'], mine: ['#1f6fc4', '#ffffff'] };
export const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter((k) => k !== null && k !== undefined)); return e; };
export const where = (s) => `${s.street || 'Side street'}, ${s.area}`;

export class Plan {
  /** `look(board)` says how a board is drawn: free, taken, chosen, mine, or null to leave it out. `pick` is called with a clicked board, `tell` gives the lines of its tip. */
  constructor(el, boards, { look, pick = null, tell }) {
    Object.assign(this, { el, boards, lookOf: look, pick, tell, view: new Window() }); this.pic = Object.assign(new Image(), { src: '/assets/start/beirut-s.webp', onload: () => this.draw() });
    this.c = make('canvas', { tabIndex: -1 }); this.c.setAttribute('role', 'img'); this.c.setAttribute('aria-label', 'Map of the boards. The list beside it has the same boards.'); this.tip = make('div', { className: 'tip', hidden: true });
    const zoom = make('div', { className: 'zoom' }, ...[['+', 'Closer', 1.7], ['−', 'Further away', 1 / 1.7]].map(([t, n, k]) => { const b = make('button', { type: 'button', textContent: t, onclick: () => { this.view.zoom(k); this.draw(); } }); b.setAttribute('aria-label', n); return b; }));
    el.classList.add('plan'); el.append(this.c, zoom, this.tip); this.hand(); new ResizeObserver(() => this.fit()).observe(el);
  }
  fit() { const W = this.el.clientWidth, H = this.el.clientHeight; if (!W || !H) return; const old = this.view.s ? [...this.view.from(this.view.W / 2, this.view.H / 2), this.view.s] : null, k = this.k = Math.min(2, devicePixelRatio || 1); this.c.width = W * k; this.c.height = H * k; this.view.size(W, H, { x: 0, y: 0, w: W, h: H }).all(); if (this.asked) this.show(this.asked); else if (old) { this.view.s = Math.max(old[2], this.view.whole); this.centre(old[0], old[1]); } this.draw(); }
  centre(x, z) { const v = this.view; v.x = v.W / 2 - x * v.s; v.y = v.H / 2 - z * v.s; v.keep(); }
  /** Brings these boards into view. */
  show(list) {
    if (!list.length) return; if (!this.view.W) { this.asked = list; return; } this.asked = null; const xs = list.map((s) => s.x), zs = list.map((s) => s.z), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...zs), d = Math.max(...zs), v = this.view;
    v.s = Math.min(v.most, Math.max(v.whole, Math.min(v.W * 0.7 / Math.max(300, b - a), v.H * 0.7 / Math.max(300, d - c)))); this.centre((a + b) / 2, (c + d) / 2); this.draw();
  }
  draw() { if (!this.due) { this.due = true; requestAnimationFrame(() => { this.due = false; this.paint(); }); } }
  paint() {
    const v = this.view, x = this.c.getContext('2d'), [a, b, c, d] = MAP.box; if (!v.W) return; if (!this.sharp && (c - a) * v.s * this.k > 2600) { this.sharp = true; const i = new Image(); i.onload = () => { this.pic = i; this.draw(); }; i.src = '/assets/start/beirut.webp'; }
    x.setTransform(this.k, 0, 0, this.k, 0, 0); x.fillStyle = '#a5cfe3'; x.fillRect(0, 0, v.W, v.H); if (this.pic.naturalWidth) x.drawImage(this.pic, v.x + a * v.s, v.y + b * v.s, (c - a) * v.s, (d - b) * v.s);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; const near = v.s > v.whole * 1.8, names = [...NAMES, ...SPOTS.map((s) => [s.name, s.x, s.z])], grow = Math.min(2, Math.max(0.6, v.s / v.whole / 2.2));
    for (const turn of ['taken', 'free', 'chosen', 'mine']) for (const s of this.boards) if (this.lookOf(s) === turn) { const [px, py] = v.at(s.x, s.z), r = (s.kind === 'big' ? 5 : 3) * grow; if (px < -20 || py < -20 || px > v.W + 20 || py > v.H + 20) continue; const [fill, line] = LOOK[turn]; x.fillStyle = fill; x.strokeStyle = line; x.lineWidth = (turn === 'free' ? 1 : 1.5) * Math.min(1, grow); x.beginPath(); if (s.kind === 'big') x.rect(px - r * 1.25, py - r * 0.8, r * 2.5, r * 1.6); else x.arc(px, py, r, 0, 7); x.fill(); x.stroke(); }
    for (const [n, nx, nz, far] of names) { if (far && !near) continue; const [px, py] = v.at(nx, nz); x.font = `600 ${near ? 14 : 12}px "Avenir Next", "Segoe UI", system-ui, sans-serif`; x.strokeStyle = '#fffd'; x.lineWidth = 4; x.fillStyle = '#161d22'; x.strokeText(n, px, py); x.fillText(n, px, py); }
  }
  at(px, py) { let best = null, bd = 14; for (const s of this.boards) { if (!this.lookOf(s)) continue; const [x, y] = this.view.at(s.x, s.z), d = Math.hypot(x - px, y - py) - (s.kind === 'big' ? 3 : 0); if (d < bd) { bd = d; best = s; } } return best; }
  hint(s) {
    const t = this.tip; t.hidden = !s; this.c.style.cursor = s && this.pick ? 'pointer' : 'grab'; if (!s) return; t.replaceChildren(make('b', { textContent: KINDS[s.kind].name }), ...this.tell(s).map((l) => make('span', { textContent: l }))); const [x, y] = this.view.at(s.x, s.z), w = t.offsetWidth, h = t.offsetHeight; t.style.transform = `translate(${Math.max(8, Math.min(this.view.W - w - 8, x - w / 2))}px,${y + h + 24 > this.view.H ? y - h - 14 : y + 14}px)`;
  }
  /** Drag, wheel, pinch, tap. */
  hand() {
    const c = this.c, on = new Map(); let far = 0, gap = 0; const at = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, two = () => { const [p, q] = [...on.values()]; return [Math.hypot(p[0] - q[0], p[1] - q[1]), (p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; };
    c.addEventListener('pointerdown', (e) => { if (e.button) return; c.setPointerCapture(e.pointerId); on.set(e.pointerId, at(e)); if (on.size === 1) far = 0; else { far = 99; gap = two()[0]; } });
    c.addEventListener('pointermove', (e) => { const now = at(e), was = on.get(e.pointerId); if (!was) return this.hint(this.at(...now)); const dx = now[0] - was[0], dy = now[1] - was[1]; on.set(e.pointerId, now); if (on.size === 1) { far += Math.hypot(dx, dy); if (far > 6) { this.hint(null); this.view.move(dx, dy); this.draw(); } } else if (on.size === 2) { const [g, x, y] = two(); this.view.move(dx / 2, dy / 2); if (gap > 0) this.view.zoom(g / gap, x, y); gap = g; this.draw(); } });
    c.addEventListener('pointerup', (e) => { if (on.delete(e.pointerId) && !on.size && far <= 6) { const s = this.at(...at(e)); if (s) this.pick?.(s); this.hint(s); } }); c.addEventListener('pointercancel', (e) => { on.delete(e.pointerId); far = 99; }); c.addEventListener('pointerleave', () => this.hint(null));
    c.addEventListener('wheel', (e) => { e.preventDefault(); this.view.zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0022)), ...at(e)); this.hint(null); this.draw(); }, { passive: false });
  }
}

/** Asks the ad server. Errors arrive as sentences that can be shown. */
export async function api(path, o = {}) { let r; try { r = await fetch('/api/ads/' + path, { ...o, ...(o.body && { method: 'POST', body: JSON.stringify(o.body), headers: { 'Content-Type': 'application/json', ...o.headers } }) }); } catch { throw new Error('The server cannot be reached. Check your connection and try again.'); } const v = await r.json().catch(() => ({})); if (!r.ok) throw new Error(v.error || 'Something went wrong. Try again in a minute.'); return v; }
/** The bookings made in this browser: { order: key }. */
export const keys = { all() { try { return JSON.parse(localStorage.getItem('turf:ads')) || {}; } catch { return {}; } }, add(order, key) { try { localStorage.setItem('turf:ads', JSON.stringify({ ...this.all(), [order]: key })); } catch {} } };
