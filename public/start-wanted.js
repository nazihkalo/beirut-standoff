// Asking for a city that is not built yet: the card that shows when one of the small dots is picked, and the list of all of them with their number of requests.
import { LATER } from './region.js';
import { count } from './stats.js';
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const KEY = 'mishwar:wanted', load = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); if (typeof v?.who === 'string' && Array.isArray(v.asked)) return v; } catch {} return { who: crypto.randomUUID(), asked: [] }; };
/** What the card says about the number of requests. null: not known. */
export const tally = (n) => (n === null ? '' : n === 0 ? 'Be the first to ask for it.' : `${n.toLocaleString('en')} ${n === 1 ? 'request' : 'requests'} so far.`);

export class Wanted {
  /** `picked(name)`: one of these cities was chosen in the list. */
  constructor(picked) {
    this.votes = null; this.mine = load(); this.name = null; this.title = make('h2', { tabIndex: -1 }); this.line = make('p'); this.go = make('button', { type: 'button', className: 'go', onclick: () => this.ask() }); this.said = make('p', { className: 'w-said', role: 'status' });
    this.card = make('div', { id: 'n-want', hidden: true }, this.title, this.line, this.go, this.said); this.list = make('div', { id: 'n-more', role: 'group', ariaLabel: 'Cities that are not built yet', hidden: true });
    this.rows = LATER.map(([name]) => { const n = make('span'), b = make('button', { type: 'button', onclick: () => picked(name) }, name, n); b.dataset.name = name; return { name, n, b }; }); this.sort(); this.fetch();
  }
  async fetch(body) {
    const r = await fetch('/api/wanted', { signal: AbortSignal.timeout?.(8000), ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) }).catch(() => null), v = await r?.json().catch(() => null);
    if (r?.ok && v?.votes) { this.votes = v.votes; this.sort(); this.draw(); return null; } return v?.error || 'That did not reach us. Check that you are online and try again.';
  }
  of(name) { return this.votes ? this.votes[name] || 0 : null; }
  /** The most wanted first, the rest by name. */
  sort() { const at = document.activeElement; this.rows.sort((a, b) => (this.of(b.name) || 0) - (this.of(a.name) || 0) || a.name.localeCompare(b.name)); for (const r of this.rows) { const n = this.of(r.name); r.n.textContent = n ? n.toLocaleString('en') : ''; r.n.ariaLabel = n ? tally(n) : null; } this.list.replaceChildren(...this.rows.map((r) => r.b)); if (this.list.contains(at)) at.focus({ preventScroll: true }); }
  show(name) { this.name = name; this.said.textContent = ''; this.card.hidden = !name; this.draw(); }
  draw() {
    for (const r of this.rows) r.b.setAttribute('aria-pressed', r.name === this.name); if (!this.name) return; const done = this.mine.asked.includes(this.name), ar = LATER.find((c) => c[0] === this.name)[1];
    this.title.replaceChildren(this.name, make('bdi', { lang: 'ar', dir: 'rtl', textContent: ar })); this.line.textContent = `Not built yet. ${tally(this.of(this.name))}`; this.go.textContent = done ? 'Requested' : `Request ${this.name}`; this.go.classList.toggle('done', done); this.go.setAttribute('aria-disabled', done);
  }
  async ask() {
    const name = this.name; if (this.busy || this.mine.asked.includes(name)) return; this.busy = true; this.said.textContent = ''; const no = await this.fetch({ city: name, who: this.mine.who }); this.busy = false;
    if (no) { if (this.name === name) this.said.textContent = no; return; }
    this.mine.asked.push(name); try { localStorage.setItem(KEY, JSON.stringify(this.mine)); } catch {} count('city_wanted', { city: name }); this.draw(); if (this.name === name) this.said.textContent = 'Thanks, your request is counted.';
  }
}
