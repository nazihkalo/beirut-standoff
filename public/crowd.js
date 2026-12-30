// Keeps the streets around the player busy: walkers on nearby pavements, and small groups that stand, talk or sit.
import * as actors from './actors.js';
import * as people from './people.js';
import { hash } from './world.js';
import { wrap } from './play.js';
import { LITE } from './device.js';
import { streets } from './cities/gulf.js';
import { barred, bustle, byCars, footfall, pace, stuck, turn } from './wide/life-rules.js';
import { Ways } from './wide/decks-walk.js';

const NEAR = 35, FAR = 90, WALKERS = LITE ? 24 : 36, SEATED = LITE ? 12 : 26, KEEP = 95, POP = 44, CELL = 100, ARM = 0.72; // ARM: from the middle of a person to a hand that swings, and a little air; beyond POP metres a person is small enough to appear in plain sight
const FOOD = /cafe|restaurant|fast_food|bar|pub|bakery|ice_cream|coffee|food/i;
/** Poses the character model offers beyond walking. Anything it lacks falls back to a quiet standing idle. */
const POSES = new Set(people.POSES);
const pose = (want) => (POSES.has(want) ? want : 'move');

/** Places where people linger: { x, z, kind, a }. Pure apart from the tests it is handed. */
export function spots(world, road, clear, planters = []) {
  const out = [], free = (x, z, r) => !out.some((o) => Math.hypot(o.x - x, o.z - z) < (o.seats ? 3 : r)), add = (x, z, kind, a, r = 7) => { if (free(x, z, r) && !road(x, z)) out.push({ x, z, kind, a }); };
  out.push(...tables(world.seats).filter((t) => t.kind !== 'planter' || hash(Math.round(t.x * 7 + t.z * 3)) < 0.1)); // planters are high to sit on: a few people do
  for (const f of world.fronts || []) if (f.at) { const food = FOOD.test(`${f.type} ${f.kind}`); if (!food && hash(Math.round(f.x * 7 + f.z * 13)) > 0.45) continue; const x = f.at.x + f.at.nx * 2, z = f.at.z + f.at.nz * 2; if (clear(x, z, 0.9)) add(x, z, 'talk', Math.atan2(f.at.nx, f.at.nz)); }
  for (const r of world.roads) if (r.kind === 'pedestrian') for (let i = 1; i < r.pts.length; i++) { const [a, b] = [r.pts[i - 1], r.pts[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = 8; d < L; d += 17) { const s = (hash(r.id % 9973 + i * 31 + d) - 0.5) * r.width * 0.7, x = a[0] + (b[0] - a[0]) * d / L - (b[1] - a[1]) / L * s, z = a[1] + (b[1] - a[1]) * d / L + (b[0] - a[0]) / L * s; if (clear(x, z, 0.9)) add(x, z, 'talk', 0, 12); } }
  for (const p of planters) if (hash(Math.round(p.x * 3 + p.z * 5)) < 0.5) for (const q of [0, 1.57, 3.14, 4.71]) { const x = p.x + Math.sin(p.a + q) * 1.5, z = p.z + Math.cos(p.a + q) * 1.5; if (clear(x, z, 0.8) && free(x, z, 9)) { add(x, z, 'talk', p.a + q, 9); break; } }
  for (const p of world.places) if (p.landmark) for (let k = 0; k < 14; k++) { const n = world.graph.nodes[p.node], a = k * 2.4, d = 9 + k * 1.7, x = n.x + Math.cos(a) * d, z = n.z + Math.sin(a) * d; if (clear(x, z, 1) && k % 3 === 0) add(x, z, 'look', Math.atan2(p.x - x, p.z - z), 9); }
  return out;
}

/** Neighbouring seats from the props module, grouped into one spot per table, bench or planter. */
export function tables(seats) {
  const out = []; for (const q of seats || []) { const g = out.at(-1); if (g && g.kind === q.kind && Math.hypot(g.seats[0].x - q.x, g.seats[0].z - q.z) < 1.9) g.seats.push(q); else out.push({ x: q.x, z: q.z, kind: q.kind, seats: [q] }); } return out;
}
// (who walks in this city's streets: streets.people.looks, a name twice for twice as many; `alike` are clothes that many wear at once)

export class Crowd {
  /** Is someone dressed the same already close to this spot? */
  twin(x, z, look, self) { return this.g.peds.some((p) => p !== self && !p.lost && p.rig?.outfit === look && Math.hypot(p.x - x, p.z - z) < 25); }
  outfit(x, z) { const { looks, alike } = streets().people, free = looks.filter((l) => alike?.test(l) || !this.twin(x, z, l)), from = free.length ? free : looks; return from[Math.floor(Math.random() * from.length)]; }
  constructor(g) {
    this.g = g; const W = g.world.walls; this.next = 0; const wide = g.world.wide; this.ways = wide && !wide.city.core ? new Ways(g, wide) : null; // people on bridges and by the water; Beirut walks as it always did
    this.spots = spots(g.world, g.road, (x, z, r) => !W.resolve(x, z, r).hit && !g.world.buildings.some((b) => Math.abs(b.pts[0][0] - x) < 90 && Math.abs(b.pts[0][1] - z) < 90 && inside(x, z, b.pts)), g.scene.userData.planters);
    this.near = new Map(); this.lay(g.pg.edges.filter((e) => e.road.kind !== 'service' && e.len > 4).map((e) => { const a = g.pg.nodes[e.a], b = g.pg.nodes[e.b]; return { e, x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, w: /pedestrian|living/.test(e.road.kind) ? 2 : /trunk|motorway/.test(e.road.kind) ? 0.4 : 1 }; }));
  }
  /** Streets sorted by squares of CELL metres: the list only ever grows, so nobody may search all of it. */
  lay(edges) { for (const q of edges) { const k = Math.floor(q.x / CELL) + '_' + Math.floor(q.z / CELL); if (!this.near.has(k)) this.near.set(k, []); this.near.get(k).push(q); } }
  /** More of the city arrived: its streets, and the spots where people linger. */
  widen(edges, t) {
    const g = this.g, W = g.world.walls, from = (e) => ({ e, x: (g.pg.nodes[e.a].x + g.pg.nodes[e.b].x) / 2, z: (g.pg.nodes[e.a].z + g.pg.nodes[e.b].z) / 2, ...footfall(e.road) });
    this.lay(edges.filter((e) => e.road.kind !== 'service' && e.len > 4).map(from)); t.spots = spots({ seats: t.seats, fronts: t.fronts, roads: t.newRoads.filter((r) => r.kind === 'pedestrian'), places: [] }, g.road, (x, z, r) => !W.resolve(x, z, r).hit).filter((s) => s.x >= t.x && s.x < t.x + t.size && s.z >= t.z && s.z < t.z + t.size); this.spots.push(...t.spots);
  }
  /** The walk along the sea, once the railing stands: stretches of points from life-shore.js. Only the first time a square is met, as streets are never taken out again either. */
  strand(key, runs) {
    if ((this.shores ||= new Set()).has(key)) return; this.shores.add(key); const N = this.g.pg.nodes, road = { id: 'strand ' + key, kind: 'pedestrian', width: 5.5, latin: '' }, out = [];
    for (const run of runs) { let was = -1; for (const p of run) { const i = N.push({ x: p.x, z: p.z, adj: [] }) - 1; if (was >= 0) { const o = N[was], e = { a: was, b: i, len: Math.hypot(o.x - p.x, o.z - p.z), road }; o.adj.push({ to: i, e, fwd: true }); N[i].adj.push({ to: was, e, fwd: false }); out.push({ e, x: (o.x + p.x) / 2, z: (o.z + p.z) / 2, w: 2, shore: true, strand: true }); } was = i; } } this.lay(out); const m = this.g.me; if (out.some((q) => Math.hypot(q.x - m.x, q.z - m.z) < FAR)) this.sea = Math.max(this.sea || 0, 3);
  }
  narrow(t) { if (!t.spots) return; for (const s of t.spots) if (s.on) this.clear(s); const gone = new Set(t.spots); this.spots = this.spots.filter((s) => !gone.has(s)); }
  fill() { for (let i = 0; i < WALKERS; i++) this.g.spawnPed(); for (let i = 0; i < 16; i++) this.gather(true); }
  /** A free piece of pavement around the player. `quiet` = not where they can see it appear. */
  street(quiet, ped) {
    const g = this.g, m = g.me, near = [], I = Math.floor(m.x / CELL), J = Math.floor(m.z / CELL); for (let i = I - 1; i <= I + 1; i++) for (let j = J - 1; j <= J + 1; j++) for (const q of this.near.get(i + '_' + j) || []) { const d = Math.hypot(q.x - m.x, q.z - m.z); if (d < FAR && d > (quiet ? NEAR : 6)) near.push(q); } if (!near.length) return null; const sea = near.filter((q) => q.strand), most = Math.min(0.8, sea.length / 8); this.sea = sea.length; // by the sea people walk by the sea
    for (let k = 0; k < 24; k++) {
      const from0 = Math.random() < most ? sea : near, q = from0[Math.floor(Math.random() * from0.length)], e = q.e; if (Math.random() * 1.6 > q.w && k < 20) continue; if (this.ways?.shut(e)) continue; const deck = this.ways?.state(e) === 1, side = Math.random() < 0.5 ? 1 : -1, ab = Math.random() < 0.5, from = ab ? e.a : e.b, to = ab ? e.b : e.a;
      const p = g.pavement(from, to, e, side), o = g.pavement(to, from, e, -side), u = Math.random(), x = p.x + (o.x - p.x) * u, z = p.z + (o.z - p.z) * u;
      if ((!deck && g.road(x, z)) || (this.ways && g.world.wide.closed(x, z)) || g.world.walls.resolve(x, z, 0.45).hit || byCars(g.world.walls, g.cars, x, z, ARM) || (quiet && Math.hypot(x - m.x, z - m.z) < POP && g.onScreen({ x, z })) || g.peds.some((c) => !c.lost && Math.hypot(c.x - x, c.z - z) < 1.5)) continue;
      if (k < (quiet ? 12 : 4) && Math.abs(wrap(Math.atan2(x - m.x, z - m.z) - (g.yaw || 0))) > 0.8) continue; // prefer the side the player is looking at
      if (k < 20 && ped && this.twin(x, z, ped.rig?.look?.name, ped)) continue;
      const look = ped?.rig?.look?.name || '', sporty = /tee|pony|long|white|bob/.test(look); return { x, z, ...(deck ? { gy: this.ways.high(e, x, z) } : {}), from, to, side, strand: !!q.strand, h: Math.atan2(p.x - x, p.z - z), walk: pace(q.shore, sporty ? Math.random() * 0.45 : 1, Math.random()) }; // by the sea those dressed for it jog
    }
    return null;
  }
  /** Bring one group to life at a nearby spot. */
  gather(open = false) {
    const g = this.g, m = g.me, bench = pose('bench') !== 'move', all = this.spots.filter((s) => !s.on && !s.off && (bench || !s.seats) && Math.hypot(s.x - m.x, s.z - m.z) < FAR && (open || Math.hypot(s.x - m.x, s.z - m.z) > POP || (Math.hypot(s.x - m.x, s.z - m.z) > 22 && !g.onScreen(s)))); if (!all.length) return;
    const ahead = all.filter((s) => Math.abs(wrap(Math.atan2(s.x - m.x, s.z - m.z) - (g.yaw || 0))) < 0.9), seen = ahead.filter((s) => g.onScreen(s)), list = seen.length && Math.random() < 0.6 ? seen : ahead.length && Math.random() < 0.7 ? ahead : all; // most of them where the player is going
    if (g.peds.filter((p) => p.stay && !p.keep).length >= SEATED * Math.min(1, this.busy || 1)) return; const s = list[Math.floor(Math.random() * list.length)];
    const seats = s.seats && s.seats.slice().sort(() => Math.random() - 0.5), n = seats ? Math.min(seats.length, s.kind === 'planter' ? 1 : 1 + Math.floor(Math.random() * 2.4)) : s.kind === 'look' ? 1 + (Math.random() < 0.6) : 2 + (Math.random() < 0.4), turn = Math.random() * 6.3, group = [];
    for (let i = 0; i < n; i++) {
      let x, z, h, mode, lift = 0;
      if (seats) { const q = seats[i]; h = q.h; x = q.x + Math.sin(h) * 0.42; z = q.z + Math.cos(h) * 0.42; lift = Math.max(0, q.y - g.y(q.x, q.z) - 0.45); mode = pose(n > 1 ? 'benchtalk' : 'bench'); }
      else if (s.kind === 'look') { x = s.x + Math.cos(s.a) * i * 0.75; z = s.z - Math.sin(s.a) * i * 0.75; h = s.a + (i ? -0.15 : 0.1); mode = pose(i ? 'phone' : 'stand'); }
      else { const a = turn + i * Math.PI * 2 / n, r = n > 2 ? 0.65 : 0.55; x = s.x + Math.sin(a) * r; z = s.z + Math.cos(a) * r; h = wrap(a + Math.PI); mode = pose(i > 1 ? 'stand' : 'talk'); }
      // The spots were chosen before the square had its parked cars and posts, so look again now.
      if (this.ways && g.world.wide.closed(x, z)) { s.off = true; return; } if (!seats && byCars(g.world.walls, [], x, z, ARM)) { s.off = true; return; } if (!seats && (byCars(g.world.walls, g.cars, x, z, ARM) || g.world.walls.resolve(x, z, 0.3).hit)) return; group.push({ x, z, h, mode, lift });
    }
    s.on = []; for (const { x, z, h, mode, lift } of group) { const free = g.peds.find((p) => p.lost && !p.stay && (g.peds.length > WALKERS + SEATED + 4 || !this.twin(x, z, p.rig?.look?.name, p))), p = g.spawnPed(free, { x, z }); Object.assign(p, { fear: 0, h, stay: { h, mode, s, lift }, lost: 0 }); s.on.push(p); }
  }
  /** Someone stops lingering, usually because a car came too close. */
  leave(p) { const s = p.stay.s; p.stay = null; p.from = null; p.to = nearest(this.g.pg, p.x, p.z); s.on = s.on.filter((q) => q !== p); if (!s.on.length) s.on = null; }
  step(dt) {
    for (const p of this.g.peds) if (p.beside && !p.stay && !p.down && !(p.jump > 0)) this.aside(p, dt);
    if ((this.next -= dt) > 0) return; this.next = 0.35; const g = this.g, m = g.me; this.busy = g.world.wide ? bustle(m.x, m.z) : 1; const away = (p) => Math.hypot(p.x - m.x, p.z - m.z);
    for (const p of g.peds) p.beside = !p.stay && !p.lost && away(p) < 60 && byCars(g.world.walls, g.cars, p.x, p.z, ARM + 0.4);
    for (const p of g.peds) if (!p.stay && !p.lost && !p.down && !p.fear) { this.course(p); if (stuck(p, 0.35)) this.free(p); } else p.sx = undefined;
    if (this.ways) for (const p of g.peds) if (!p.lost && !p.down) this.shore(p);
    for (const s of this.spots) if (s.on && Math.hypot(s.x - m.x, s.z - m.z) > KEEP && !g.onScreen(s)) this.clear(s);
    if (this.at && Math.hypot(m.x - this.at.x, m.z - this.at.z) > 25) this.refill(); this.at = { x: m.x, z: m.z };
    if (g.peds.filter((p) => !p.lost && away(p) < 85 && g.onScreen(p)).length < 7) { // too quiet ahead: bring over people nobody is looking at
      const s = this.spots.find((q) => q.on && Math.hypot(q.x - m.x, q.z - m.z) > 32 && !g.onScreen(q)); if (s) this.clear(s); const w = g.peds.find((p) => !p.stay && !p.fear && away(p) > 32 && !g.onScreen(p)); if (w) g.spawnPed(w, null, true);
    }
    if (this.sea > 2) { let by = 0, off = null; for (const p of g.peds) if (!p.stay && !p.lost && !p.keep) { if (p.strand) by++; else { by -= 1.5; if (!off && !p.fear && away(p) > 12 && !g.onScreen(p)) off = p; } } if (by < 0 && off) g.spawnPed(off, null, true); } // who walks behind the houses comes to the sea instead
    this.gather(); if (this.thin(1) < 0) g.spawnPed(null, null, true);
  }
  /** Takes up to `most` people out of the street when there are more than belong here, only where nobody sees it. Returns how many too many there were; below zero there are too few. */
  thin(most) {
    const g = this.g, m = g.me, away = (p) => Math.hypot(p.x - m.x, p.z - m.z), walk = g.peds.filter((p) => !p.stay), extra = walk.length - Math.round(WALKERS * this.busy) + (this.sea > 2 ? g.peds.filter((p) => p.keep).length : 0); // by the sea those who stop there are part of the usual number
    for (let n = Math.min(most, extra); n > 0; n--) { const i = walk.findIndex((q) => q.lost || (away(q) > 45 && !g.onScreen(q))); if (i < 0) break; this.drop(walk.splice(i, 1)[0]); } return extra;
  }
  /** Once for each piece of the way: if a barrier lies across it, take the other side, another street, or go back. */
  course(p) {
    const g = this.g, N = g.pg.nodes, key = `${p.from},${p.to},${p.side}`; if (p.from == null || p.leg === key) return; p.leg = key; p.turns = 0;
    const ways = N[p.from].adj, now = ways.find((q) => q.to === p.to); if (!now) return; const ok = (q, side) => { if (this.ways?.shut(q.e)) return false; const t = g.pavement(p.from, q.to, q.e, side); return !barred(g.world.walls, p.x, p.z, t.x, t.z); };
    for (const q of [now, ...ways.filter((q) => q !== now)]) for (const side of [p.side, -p.side]) if (ok(q, side)) { p.to = q.to; p.side = side; p.leg = `${p.from},${p.to},${side}`; return; }
    turn(p, N); p.leg = `${p.from},${p.to},${p.side}`;
  }
  /** Nobody stands on water or beyond the edge: whoever got there (a jump aside, a corner cut) goes back, and starts again elsewhere where nobody sees it. On a deck they keep to its height. */
  shore(p) {
    const g = this.g, N = g.pg.nodes, m = g.me; if (!g.world.wide.closed(p.x, p.z)) { p.out = 0; if (p.from == null || p.stay) return; const e = N[p.from].adj.find((q) => q.to === p.to)?.e; if (!e || this.ways.state(e) !== 1) return; const y = this.ways.high(e, p.x, p.z); if (y !== undefined && p.gy !== undefined && Math.abs(y - p.gy) > 1.2) p.gy = y; return; }
    p.out = (p.out || 0) + 1; if (p.stay) this.leave(p); if (!g.onScreen(p) || Math.hypot(p.x - m.x, p.z - m.z) > POP || p.out > 12) { p.out = 0; g.spawnPed(p, null, true); p.turns = 0; p.leg = null; } else if (p.out === 1 && !p.fear) turn(p, N);
  }
  /** Someone is caught at a wall or a corner: back the way they came, by whichever side they can reach in a straight line. If that fails too and nobody sees it, they start again elsewhere. */
  free(p) {
    const g = this.g, N = g.pg.nodes, m = g.me; if (p.turns > 1 && (Math.hypot(p.x - m.x, p.z - m.z) > POP || !g.onScreen(p))) { g.spawnPed(p, null, true); p.turns = 0; p.leg = null; return; }
    turn(p, N); const l = N[p.from]?.adj.find((q) => q.to === p.to), open = (side) => { const t = g.pavement(p.from, p.to, l.e, side); return g.world.walls.cast(p.x, p.z, t.x, t.z) === 1; }; if (l && !open(p.side) && open(-p.side)) p.side = -p.side; p.leg = `${p.from},${p.to},${p.side}`;
  }
  /** Walk round a parked car with the hands clear of it: the game itself only keeps the shoulders out. */
  aside(p, dt) {
    const g = this.g, w = g.world.walls.resolve(p.x, p.z, ARM - 0.1), o = this.tmp ||= { x: 0, z: 0 }; o.x = w.x; o.z = w.z; for (const c of g.cars) if (Math.abs(c.x - o.x) < 4 && Math.abs(c.z - o.z) < 4 && Math.hypot(c.vx, c.vz) < 1) g.aroundCar(o, c, 1);
    const k = 1 - Math.exp(-9 * dt), x = p.x + (o.x - p.x) * k, z = p.z + (o.z - p.z) * k; if (g.world.walls.resolve(x, z, 0.3).hit) return; p.x = x; p.z = z;
  }
  clear(s) { for (const p of s.on) if (p.stay) { p.stay = null; p.lost = 1; p.root.visible = false; } s.on = null; }
  /** The player was moved: set the new place up at once, as at the start. */
  refill() { const g = this.g, m = g.me; for (const s of this.spots) if (s.on && Math.hypot(s.x - m.x, s.z - m.z) > FAR) this.clear(s); for (const p of g.peds) if (!p.stay && Math.hypot(p.x - m.x, p.z - m.z) > FAR) g.spawnPed(p); for (let i = 0; i < 10; i++) this.gather(true); }
  drop(p) { const g = this.g; g.scene.remove(p.root); g.peds.splice(g.peds.indexOf(p), 1); g.bubbles.forEach((b) => { if (b.who === p) b.t = 0; }); actors.disposePerson?.(p); }
}
function inside(x, z, r) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; }
function nearest(g, x, z) { let b = 0, bd = Infinity; for (const i of g.main) { const n = g.nodes[i], d = (n.x - x) ** 2 + (n.z - z) ** 2; if (d < bd) { bd = d; b = i; } } return b; }
