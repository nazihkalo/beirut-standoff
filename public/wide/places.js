// What there is to do in the city: districts, sights, places to begin, and errands across town. No drawing here, see atlas.js for that. What each city has stands in cities/<id>/map.js.
import { solemn, nearestNode, nodesNear, WORLD_R } from '../world.js';
import { EVENTS, roadside } from '../city-rules.js';
import { here } from '../cities/here.js';

const HOLY = /masdjid|masjid|mosque|church|cathedral|mussall?a|مسجد|جامع|كنيسة/i, CARE = /hospital|clinic|medical|h[oô]pital|clinique|red cross|مستشفى|مستوصف|عيادات|الصليب الأحمر/i, CLOSED = /^(hospital|clinic|doctors|cemetery|social_facility|school|kindergarten|military|police|embassy|government|courthouse)$/;
/** Places no errand may ever lead to: worship, graves, memorials, hospitals, and also schools, camps and anything guarded. */
export const offLimits = (type = '', name = '') => solemn(type, name) || HOLY.test(name) || CARE.test(name) || CLOSED.test(type) || (!here.place.core && (SACRED.test(name) || (type !== 'hotel' && !INN.test(name) && (type === 'castle' || PALACE.test(name)))));
/** Outside Beirut also houses of the Quran, temples and the palaces of the rulers. Hotels may call themselves a palace. */
const SACRED = /qur[’']?an|\btemple\b|\bchapel\b|قرآن|القران|معبد/i, PALACE = /\bpalace\b|\bqasr\b|قصر/i, INN = /\bhotel\b|^the palace\b/i;
const D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), pick = (a) => a[Math.floor(Math.random() * a.length)];

/** Downtown's own round of streets, where the small game knows every place itself. Cities without a hand-made middle have none. */
const middle = (city, x, z) => city.core > 0 && Math.hypot(x, z) < WORLD_R - 40;

// ---------- districts ----------
export function districts(city) {
  const M = here.place.map.districts, out = M.more.flatMap(([name, arabic, at]) => at.map(([x, z]) => ({ name, arabic, x, z, big: true })));
  for (const d of city.districts) if (/^(suburb|neighbourhood|town|village)$/.test(d.k) && !M.leave?.test(d.n)) out.push({ name: M.spell[d.n] || d.n, arabic: d.a, x: d.p[0], z: d.p[1], big: d.k !== 'neighbourhood' }); return out;
}
/** The district around a point. The one you were in keeps you for another 60 m, so a street along the border does not flicker. */
export function districtAt(list, x, z, was = null) {
  let best = null, bd = 1600, old = Infinity; for (const d of list) { const q = Math.hypot(d.x - x, d.z - z); if (q < bd) { bd = q; best = d; } if (was && d.name === was.name && q < old) old = q; } return was && best && old < bd + 60 ? was : best;
}

// ---------- sights ----------
/** Everything worth finding, in Beirut outside downtown. A hand-made landmark comes first and replaces the map's entry for the same thing. */
export function sights(world, sites = []) {
  const w = world.wide, out = [], byId = new Map(w.city.places.map((p) => [p.i, p])), key = (n) => n.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''), add = (o) => { if (middle(w.city, o.x, o.z) || CARE.test(o.name) || solemn(o.type, o.name) || out.some((q) => key(q.name) === key(o.name) || D(q, o) < 45)) return; const n = world.graph.nodes[nearestNode(world.graph, o.x, o.z)]; out.push({ h: 8, ...o, wide: true, r: Math.min(280, Math.max(48, D(n, o) + 25)) }); };
  for (const s of sites) add({ name: s.name, x: s.x, z: s.z, type: s.type || 'attraction', site: true });
  for (const [id, name, at] of here.place.map.sights) { const p = id ? byId.get(id) : at && { t: 'attraction' }; if (p && !(p.t === 'aerodrome' && out.some((q) => /airport/i.test(q.name)))) add({ name, x: at ? at[0] : p.x, z: at ? at[1] : p.z, type: p.t }); } return out;
}

// ---------- somewhere to drive to ----------
/** A road point a car can stop at: near, on an ordinary street, not on a motorway, a bridge or a slip road. `wide` also allows the big avenues by the sea. */
const FAST = /motorway|trunk|_link|service|track/, FASTER = /motorway|_link|service|track/;
export function stopAt(g, x, z, r = 110, wide = false) {
  let best = -1, bd = r; if (!g.reached || g.reached.n !== g.main.length) { g.reached = new Set(g.main); g.reached.n = g.main.length; }
  for (const i of nodesNear(g, x, z, r)) { const n = g.nodes[i], d = Math.hypot(n.x - x, n.z - z); if (d < bd && g.reached.has(i) && n.adj.length && n.adj.every(({ e }) => !(wide ? FASTER : FAST).test(e.road.kind) && !e.road.bridge && !e.road.tunnel && !e.road.layer)) { bd = d; best = i; } } return best;
}
const VISIT = /^(mall|cinema|theatre|hotel|hostel|museum|park|garden|marina|stadium|track|gallery|exhibition_centre|supermarket|sports_centre)$/, FAMOUS = /^(university|attraction|bank)$/, ODD = /^(SITE|Shaila|Bbeit|Salwa|Old Residence)|abandoned|Complex|Compound/i, latin = /^[\p{Script=Latin}\p{N}\p{P}\p{Zs}\p{S}]+$/u;
/** Named places all over town for the jobs that say "anywhere". They have the shape of world.places. */
export function stops(world, list) {
  const w = world.wide, g = world.graph, more = here.place.map.stops || [], quiet = here.place.map.districts.quiet, out = [], had = new Set(world.places.map((p) => p.name.toLowerCase())), first = Math.max(0, ...world.places.map((p) => p.id)) + 1;
  const add = (name, type, x, z) => { const k = name.toLowerCase(); if (middle(w.city, x, z) || had.has(k) || offLimits(type, name) || !latin.test(name)) return; const node = stopAt(g, x, z); if (node < 0 || out.some((o) => D(g.nodes[o.node], g.nodes[node]) < 30)) return; had.add(k); out.push({ id: first + out.length, name, type, x, z, node, metres: Math.round(Math.hypot(x, z)), landmark: false, mission: true, wide: true }); };
  for (const s of list) if (!s.site) add(s.name, s.type, s.x, s.z); for (const p of w.city.places) if ((VISIT.test(p.t) || (p.w && FAMOUS.test(p.t)) || more.includes(p.n)) && !ODD.test(p.n)) add(p.n, p.t, p.x, p.z);
  for (const d of districts(w.city)) if (!quiet?.test(d.name)) add(d.name, 'street', d.x, d.z); return out; // a hand-made landmark says nothing about what it is, so it is no stop; type "street": a district needs no floating sign
}
/** The places an older job may use from here: within a few minutes' drive, or simply the closest ones. Photo jobs stay downtown, where every subject is known to be in sight of the street. */
export function around(places, me, kind = '') {
  if (!places.some((p) => p.wide)) return places; if (kind === 'photo' && here.place.core) return places.filter((p) => !p.wide); const near = places.filter((p) => D(p, me) < 1100); if (near.filter((p) => p.mission).length >= 6) return near;
  return places.filter((p) => p.mission).sort((a, b) => D(a, me) - D(b, me)).slice(0, 8);
}

/** Good places to begin, in Beirut outside downtown. */
export const starts = (g) => here.place.map.starts.map(({ id, name, note, x, z }) => { const near = stopAt(g, x, z, 170, true), node = near < 0 ? nearestNode(g, x, z) : near, n = g.nodes[node]; return { kind: 'start', town: id, name, note, colour: '#ff8c1e', x: n.x, z: n.z, node }; });
/** Where the player left off, anywhere in the city. The older rule only kept spots downtown. */
export const lastSpot = (saved, wide) => { const at = saved?.at; return Array.isArray(at) && at.length === 2 && at.every(Number.isFinite) && !wide.closed(...at) ? [...at] : null; };

/** Errands across town: long drives, offered like the other things that come up by themselves. */
export const runs = () => here.place.map.errands;

/** The wider city inside the open city: made by City, stepped by City. */
export class Town {
  constructor(city) {
    const g = city.g, w = g.world; this.city = city; this.g = g; this.wide = w.wide; this.districts = districts(w.wide.city); this.sights = sights(w, w.wide.layers?.find((l) => l.name === 'landmarks')?.sites); this.starts = starts(g.g); this.waiting = []; this.here = null; this.seen = new Map(); this.next = 0;
    for (const p of w.places) if (offLimits(p.type, p.name)) p.mission = false; const old = new Set(g.finds.map((f) => f.name.toLowerCase())); g.finds.push(...this.sights.filter((s) => !old.has(s.name.toLowerCase()))); w.places.push(...stops(w, this.sights));
  }
  near(x, z) { return districtAt(this.districts, x, z); }
  start(id) { return this.starts.find((s) => s.town === id); }
  /** Somewhere to send the player: usually a few streets away, and now and then a passenger wants to cross the city. */
  place(used, step) {
    const g = this.g, all = g.world.places.filter((p) => p.mission && !used.includes(p.id)), d = (p) => D(p, g.me), long = step?.rider === 'out' && Math.random() < 0.3 ? all.filter((p) => d(p) > 1000 && d(p) < 3500) : [], ok = long.length ? long : all.filter((p) => d(p) > 150 && d(p) < 620), p = pick(ok.length > 2 ? ok : (all.length ? all : g.world.places.filter((q) => q.mission)).sort((a, b) => Math.abs(d(a) - 500) - Math.abs(d(b) - 500)).slice(0, 5));
    used.push(p.id); const n = g.g.nodes[p.node]; return { x: n.x, z: n.z, node: p.node, name: p.name };
  }
  /** What may come up near the player. A long drive has to be one. */
  events() { const g = this.g; const { map, sides } = here.place, d = (id) => { const s = this.start(id); return s ? D(s, g.me) : Infinity; }; return [...EVENTS.filter((e) => sides || !e.sides), ...map.events, ...map.errands.filter((r) => this.start(r.to) && d(r.to) > 1300 && (!r.from || d(r.from) < 1500))]; }
  /** Runs `fn` once the streets around a spot stand: before that nobody knows where the walls are. Returns false when they already do. */
  after(at, fn) { if (this.wide.ready(at.x, at.z, 60)) return false; this.waiting.push({ x: at.x, z: at.z, fn, end: this.g.t + 90 }); return true; }
  step() {
    const g = this.g, me = g.car || g.me; if (this.waiting.length) { const now = this.waiting; this.waiting = []; for (const q of now) if (this.wide.ready(q.x, q.z, 60)) q.fn(); else if (g.t < q.end) this.waiting.push(q); }
    if (g.t < this.next) return; this.next = g.t + 0.5; if (g.beacon.visible) g.beacon.position.y = g.y(g.beacon.position.x, g.beacon.position.z) + 0.05; // the ground under a far marker is only exact once its square stands
    const d = districtAt(this.districts, me.x, me.z, this.here); if (!d || d.name === this.here?.name) return void (this.turn = null); if (!this.here) { this.here = d; this.seen.set(d.name, g.t); return; }
    if (this.turn !== d.name) { this.turn = d.name; return; } this.turn = null; this.here = d; // half a second later still there: a real change
    const last = this.seen.get(d.name); this.seen.set(d.name, g.t); if (last !== undefined && g.t - last < 240 || g.heat > 0 || g.arrest) return; g.ui.moment('district', 'Now in', d.name, d.arabic === d.name ? '' : d.arabic, 2800);
  }
  /** What to call the place you are in when no street has a name here. */
  get area() { const d = this.here; return d && { latin: d.name, name: d.arabic }; }
  /** Somebody waiting for a lift far away steps off the road once that road is there. */
  settle(o, at) { this.after(at, () => { const q = o.stay && roadside(this.g.world, this.g.road, at.node); if (q) Object.assign(o, { x: q.x, z: q.z, gy: undefined }); }); }
}
