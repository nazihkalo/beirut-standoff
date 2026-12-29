// What there is to do in the rest of Beirut: districts, sights, places to begin, and errands across town. No drawing here, see atlas.js for that.
// The numbers are map ids (OpenStreetMap), looked up in places/city/city.json, so names and positions stay with the map.
import { solemn, nearestNode, nodesNear, WORLD_R } from '../world.js';
import { EVENTS, roadside } from '../city-rules.js';

const HOLY = /masdjid|masjid|mosque|church|cathedral|mussall?a|مسجد|جامع|كنيسة/i, CARE = /hospital|clinic|medical|h[oô]pital|clinique|red cross|مستشفى|مستوصف|عيادات|الصليب الأحمر/i, CLOSED = /^(hospital|clinic|doctors|cemetery|social_facility|school|kindergarten|military|police|embassy|government|courthouse)$/;
/** Places no errand may ever lead to: worship, graves, memorials, hospitals, and also schools, camps and anything guarded. */
export const offLimits = (type = '', name = '') => solemn(type, name) || HOLY.test(name) || CARE.test(name) || CLOSED.test(type);
const D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), pick = (a) => a[Math.floor(Math.random() * a.length)];

// ---------- districts ----------
/** Everyday English spellings, where the map has another one or none. */
const SPELL = { 'El Hamra': 'Hamra', Raoucheh: 'Raouche', 'Ayn El Mrayseh': 'Ain El Mreisseh', 'بيضون': 'Baydoun', 'البدوي': 'Badawi', Msaitbeh: 'Mousaitbeh', Moussaitbeh: 'Mousaitbeh', 'Al Mazraa': 'Mazraa' };
/** Two the map has no district point for. The airport is long, so it gets a few points. */
const MORE = [['Downtown', 'وسط بيروت', [[0, -60], [-230, -60]]], ['Beirut Airport', 'مطار بيروت', [[-1339, 7720], [-1000, 6700], [-1500, 6300], [-1350, 9000]]]];
export function districts(city) {
  const out = MORE.flatMap(([name, arabic, at]) => at.map(([x, z]) => ({ name, arabic, x, z, big: true })));
  for (const d of city.districts) if (/^(suburb|neighbourhood|town|village)$/.test(d.k) && d.n !== 'Park') out.push({ name: SPELL[d.n] || d.n, arabic: d.a, x: d.p[0], z: d.p[1], big: d.k !== 'neighbourhood' }); return out;
}
/** The district around a point. The one you were in keeps you for another 60 m, so a street along the border does not flicker. */
export function districtAt(list, x, z, was = null) {
  let best = null, bd = 1600, old = Infinity; for (const d of list) { const q = Math.hypot(d.x - x, d.z - z); if (q < bd) { bd = q; best = d; } if (was && d.name === was.name && q < old) old = q; } return was && best && old < bd + 60 ? was : best;
}

// ---------- sights ----------
/** [map id, name, where to stand if the middle is out of reach]. All of them are open to anybody, or seen from the street. */
const SIGHTS = [[7041296, 'Pigeon Rocks'], [276071581, 'Corniche Beirut'], [25579036, 'American University of Beirut'], [633016577, 'Old Lighthouse'], [548157831, 'Pink House'], [26409808, 'Sanayeh Garden'], [275970596, 'Zaitunay Bay'], [31306326, 'Saint Georges Hotel'], [514531322, 'Beit Beirut'], [478623062, 'Sursock Museum'], [26220147, 'National Museum'], [481312160, 'Beirut Hippodrome'], [5037938, 'Horsh Beirut'], [30742784, 'Sioufi Garden'], [42763129, 'Jesuit Garden'], [31294450, 'ABC Achrafieh'], [7784053, 'ABC Verdun'], [244891449, 'Lebanese American University'], [5054304, 'Golf Club of Lebanon'], [261130670, 'City Centre Mall'], [26588989, 'Forum de Beyrouth'], [80092, 'Bourj Hammoud Stadium'], [13271009, 'Beirut Airport', [-1180, 7640]]];
/** Everything worth finding outside downtown. A hand-made landmark comes first and replaces the map's entry for the same thing. */
export function sights(world, sites = []) {
  const w = world.wide, out = [], byId = new Map(w.city.places.map((p) => [p.i, p])), key = (n) => n.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''), add = (o) => { if (Math.hypot(o.x, o.z) < WORLD_R - 40 || CARE.test(o.name) || solemn(o.type, o.name) || out.some((q) => key(q.name) === key(o.name) || D(q, o) < 45)) return; const n = world.graph.nodes[nearestNode(world.graph, o.x, o.z)]; out.push({ h: 8, ...o, wide: true, r: Math.min(280, Math.max(48, D(n, o) + 25)) }); };
  for (const s of sites) add({ name: s.name, x: s.x, z: s.z, type: s.type || 'attraction', site: true });
  for (const [id, name, at] of SIGHTS) { const p = byId.get(id); if (p && !(p.t === 'aerodrome' && out.some((q) => /airport/i.test(q.name)))) add({ name, x: at ? at[0] : p.x, z: at ? at[1] : p.z, type: p.t }); } return out;
}

// ---------- somewhere to drive to ----------
/** A road point a car can stop at: near, on an ordinary street, not on a motorway, a bridge or a slip road. `wide` also allows the big avenues by the sea. */
const FAST = /motorway|trunk|_link|service|track/, FASTER = /motorway|_link|service|track/;
export function stopAt(g, x, z, r = 110, wide = false) {
  let best = -1, bd = r; if (!g.reached || g.reached.n !== g.main.length) { g.reached = new Set(g.main); g.reached.n = g.main.length; }
  for (const i of nodesNear(g, x, z, r)) { const n = g.nodes[i], d = Math.hypot(n.x - x, n.z - z); if (d < bd && g.reached.has(i) && n.adj.length && n.adj.every(({ e }) => !(wide ? FASTER : FAST).test(e.road.kind) && !e.road.bridge && !e.road.tunnel && !e.road.layer)) { bd = d; best = i; } } return best;
}
const VISIT = /^(mall|cinema|theatre|hotel|hostel|museum|park|garden|marina|stadium|track|gallery|exhibition_centre|supermarket|sports_centre)$/, FAMOUS = /^(university|attraction|bank)$/, ODD = /^(SITE|Shaila|Bbeit|Salwa|Old Residence)|abandoned|Complex|Compound/i, latin = /^[\p{Script=Latin}\p{N}\p{P}\p{Zs}\p{S}]+$/u;
/** Districts named after a holy place, or whose name stands for a tragedy. They are on the map, but no joke is delivered there. */
const QUIET = /^(Dar Al Fatwa|Dahieh|Haret Hreik|Karantina|Tall Al Zaatar|Palais de Justice|Mar (?!Mikhael)|Patriarcat|Al Hikmat)/;
/** Named places all over town for the jobs that say "anywhere". They have the shape of world.places. */
export function stops(world, list) {
  const w = world.wide, g = world.graph, out = [], had = new Set(world.places.map((p) => p.name.toLowerCase())), first = Math.max(0, ...world.places.map((p) => p.id)) + 1;
  const add = (name, type, x, z) => { const k = name.toLowerCase(); if (Math.hypot(x, z) < WORLD_R - 40 || had.has(k) || offLimits(type, name) || !latin.test(name)) return; const node = stopAt(g, x, z); if (node < 0 || out.some((o) => D(g.nodes[o.node], g.nodes[node]) < 30)) return; had.add(k); out.push({ id: first + out.length, name, type, x, z, node, metres: Math.round(Math.hypot(x, z)), landmark: false, mission: true, wide: true }); };
  for (const s of list) if (!s.site) add(s.name, s.type, s.x, s.z); for (const p of w.city.places) if ((VISIT.test(p.t) || (p.w && FAMOUS.test(p.t)) || p.n === 'Souk al Ahad') && !ODD.test(p.n)) add(p.n, p.t, p.x, p.z);
  for (const d of districts(w.city)) if (!QUIET.test(d.name)) add(d.name, 'street', d.x, d.z); return out; // a hand-made landmark says nothing about what it is, so it is no stop; type "street": a district needs no floating sign
}
/** The places an older job may use from here: within a few minutes' drive, or simply the closest ones. Photo jobs stay downtown, where every subject is known to be in sight of the street. */
export function around(places, me, kind = '') {
  if (!places.some((p) => p.wide)) return places; if (kind === 'photo') return places.filter((p) => !p.wide); const near = places.filter((p) => D(p, me) < 1100); if (near.filter((p) => p.mission).length >= 6) return near;
  return places.filter((p) => p.mission).sort((a, b) => D(a, me) - D(b, me)).slice(0, 8);
}

/** Good places to begin outside downtown: [id, name, note, x, z]. */
const STARTS = [
  ['raouche', 'Raouche, by the Pigeon Rocks', 'Sea air, and the best sunset in town', -3150, 609], ['corniche', 'The Corniche', 'Walkers, joggers and the open sea', -1890, -742], ['hamra', 'Hamra Street', 'Cafés, cinemas and one-way traffic', -2216, -20], ['zaitunay', 'Zaitunay Bay', 'The marina, a short walk from downtown', -900, -735],
  ['sassine', 'Sassine Square, Achrafieh', 'Up on the hill, in the east of the city', 1373, 889], ['mikhael', 'Mar Mikhael', 'Workshops by day, noise by night', 1771, -174], ['badaro', 'Badaro', 'Quiet streets under the trees', 928, 2171], ['verdun', 'Verdun', 'Shop windows and double parking', -2153, 1061], ['burj', 'Burj Hammoud', 'Narrow streets where everything gets repaired', 3050, 716], ['airport', 'Beirut Airport', 'Just landed, with the whole city ahead of you', -1180, 7640],
];
export const starts = (g) => STARTS.map(([id, name, note, x, z]) => { const near = stopAt(g, x, z, 170, true), node = near < 0 ? nearestNode(g, x, z) : near, n = g.nodes[node]; return { kind: 'start', town: id, name, note, colour: '#ff8c1e', x: n.x, z: n.z, node }; });
/** Where the player left off, anywhere in the city. The older rule only kept spots downtown. */
export const lastSpot = (saved, wide) => { const at = saved?.at; return Array.isArray(at) && at.length === 2 && at.every(Number.isFinite) && !wide.closed(...at) ? [...at] : null; };

// ---------- errands across town ----------
const lift = { do: 'go', at: 'here', wheels: true, rider: 'in', text: 'Bring a car to them' }, far = (at, text, clock) => ({ do: 'go', at: 'town:' + at, ride: true, rider: 'out', text, ...(clock && { clock }) });
/** Long drives, offered like the other things that come up by themselves. `to` is one of the STARTS. */
export const RUNS = [
  { id: 'flight', to: 'airport', name: 'A family with six suitcases', text: 'Our flight leaves soon, the taxi never came, and my aunt is still saying goodbye to the neighbours.', yes: 'Drive them to the airport', job: { id: 'flight', by: null, title: 'Airport Run', giver: 'The family with six suitcases', pay: 1200, steps: [lift, far('airport', 'Get them to {place} in time', true)], outro: 'We made it! Wait. Who has the passports?' } },
  { id: 'sunset', to: 'raouche', name: 'A couple looking at the sky', text: 'We promised each other a sunset by the sea. It is happening now, and we are here.', yes: 'Take them to the sea', job: { id: 'sunset', by: null, title: 'The Last Ten Minutes of Sun', giver: 'The couple', pay: 700, steps: [lift, far('raouche', 'Take them to {place}')], outro: 'Look at that. All right, half of that. It was still worth it.' } },
  { id: 'spare', to: 'burj', name: 'A man holding a coffee machine', text: 'She has made coffee since 1987 and today she stopped. There is one man in Burj Hammoud who can save her.', yes: 'Take the coffee machine', job: { id: 'spare', by: null, title: 'Coffee Emergency', giver: 'The man with the coffee machine', pay: 650, steps: [{ do: 'go', at: 'town:burj', wheels: true, text: 'Bring the coffee machine to {place}' }], outro: 'It was the plug. Forty years of experience, and it was the plug.' } },
  { id: 'lunch', to: 'badaro', name: 'Somebody late for lunch', text: 'It is lunch with my mother-in-law, in Badaro, and it started an hour ago. Please drive like you mean it.', yes: 'Give them a lift', job: { id: 'lunch', by: null, title: 'Late for Lunch', giver: 'A nervous son-in-law', pay: 600, steps: [lift, far('badaro', 'Drive them to {place}', true)], outro: 'She kept a plate warm. She also kept a list.' } },
  { id: 'landed', to: 'hamra', name: 'Somebody with a map from 1998', text: 'I am back after all these years. Take me to Hamra Street. I will tell you the way, and it will be wrong.', yes: 'Drive them into town', job: { id: 'landed', by: null, title: 'Back in Town', giver: 'A traveller', pay: 900, steps: [lift, far('hamra', 'Drive them to {place}')], outro: 'My old café is a shoe shop now. The noise is the same, thank God.' } },
];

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
  events() { const g = this.g; return [...EVENTS, ...RUNS.filter((r) => D(this.start(r.to), g.me) > 1300 && (r.id !== 'landed' || D(this.start('airport'), g.me) < 1500))]; }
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
