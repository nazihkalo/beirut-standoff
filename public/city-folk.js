// The open city where nobody takes sides: no headquarters, no corners to hold, no patrol. A few people with a job stand around the player instead, and come along when
// the player moves to another part of town, because the city is far too large to look for them. Who they are stands in cities/<id>/map.js (contacts).
import { spread } from './city-rules.js';
import { here } from './cities/here.js';
import { nearestNode } from './world.js';
import { hideCards } from './play.js';
import { makeCard } from './effects.js';

const REACH = 235, LOST = 520; // metres: only close by are the walls known, and beyond LOST nobody walks back
export class Folk {
  constructor(city) { this.city = city; this.next = 0; this.shown(); this.deal(); this.gather(true); }
  /** A postcard near each of the first eight sights. Where exactly is decided once the walls around it stand; until then it lies out of the world. */
  deal() { const { g, town } = this.city; this.unlaid = town.sights.slice(0, 8).map((s) => { const m = makeCard(), c = { name: s.name, x: 1e7, z: 1e7, m, by: s }; m.visible = false; g.scene.add(m); g.cards.push(c); return c; }); }
  lay() {
    const g = this.city.g, w = g.world.wide; for (const c of this.unlaid) if (Math.hypot(c.by.x - g.me.x, c.by.z - g.me.z) < 260 && w.ready(c.by.x, c.by.z, 60)) {
      const [q] = hideCards(g.world, [c.by], g.road, 1); this.unlaid.splice(this.unlaid.indexOf(c), 1); if (q && !w.closed(q.x, q.z)) { c.x = q.x; c.z = q.z; c.m.position.set(q.x, g.y(q.x, q.z), q.z); c.m.visible = true; } return; }
  }
  /** Hand-made landmarks are no stops for deliveries, but the picture editor wants them. */
  shown() {
    const { g, town } = this.city, w = g.world, had = new Set(w.places.map((p) => p.name)); let id = Math.max(0, ...w.places.map((p) => p.id));
    for (const s of town.sights) if (!had.has(s.name)) w.places.push({ id: ++id, name: s.name, type: 'street', x: s.x, z: s.z, node: nearestNode(g.g, s.x, s.z), metres: Math.round(Math.hypot(s.x, s.z)), landmark: false, mission: false, wide: true }); // type 'street': no floating sign
  }
  /** Puts everybody on free ground beside the streets around the player. */
  gather(first = false) {
    const c = this.city, g = c.g, me = g.car || g.me, all = here.place.map.contacts.filter((q) => q.id !== 'photo' || g.finds.length > 1), old = c.posts.filter((p) => p.kind === 'contact'); if (old.some((p) => p === c.panel?.at)) return;
    const at = spread(g.world, g.road, all.length, 85, [...c.posts.filter((p) => p.kind !== 'contact'), ...(g.garage ? [g.garage] : []), { x: me.x, z: me.z }], REACH, { x: me.x, z: me.z }); if (!at.length) return;
    for (const p of old) { c.unmark(p); for (const q of p.crew || []) if (q) { q.keep = false; if (q.stay && g.peds.includes(q)) g.crowd.leave(q); } } c.posts = c.posts.filter((p) => !old.includes(p));
    const fresh = at.map((q, i) => ({ ...q, id: 'c:' + all[i].id, kind: 'contact', contact: all[i], name: all[i].name, colour: 0xffffff })); for (const p of fresh) c.mark(p); c.posts.push(...fresh); c.man(first);
  }
  step(dt) {
    if ((this.next -= dt) > 0) return; this.next = 1; this.lay(); const c = this.city, g = c.g, me = g.car || g.me; if (c.run || g.dark || (g.car && Math.abs(g.car.f) > 14)) return; // passing through at speed: wait until they arrive somewhere
    const posts = c.posts.filter((p) => p.kind === 'contact'); if (posts.some((p) => Math.hypot(p.x - me.x, p.z - me.z) < LOST)) return; if (g.world.wide.ready(me.x, me.z, REACH)) this.gather();
  }
}
