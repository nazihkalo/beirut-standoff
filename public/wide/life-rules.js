// Who sits outside a corner store and what they do there. No drawing, so all of it is unit tested (test/life.test.mjs).
import { hash } from '../world.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

/** Up and down again within a repeating while: 0 at rest, 1 at the lips. `t` seconds, `every` how often, `long` how long the hand stays up. */
export function lift(t, every, long = 1.1, move = 0.7) { const u = ((t % every) + every) % every; return ease(u / move) * (1 - ease((u - move - long) / move)); }
/** Drawing on a cigarette or a water pipe, and breathing out just after: each 0..1. */
export function puff(t, every, long = 1.1) { const u = ((t % every) + every) % every; return { up: lift(t, every, long), draw: u > 0.7 && u < 0.7 + long ? 1 : 0, out: u > 1.9 + long && u < 3.1 + long ? 1 : 0 }; }

const MEN = ['suit', 'tee', 'long', 'white', 'denim', 'jacket', 'tee2'], OLD = ['elder', 'long2', 'white', 'suit', 'jacket'], WOMEN = ['f_tee', 'f_pony', 'f_shirt', 'f_bob', 'f_lady', 'hijab'];
/** For each kind of place: how likely an older man and a woman are, how many seats are taken, what people do, and how often someone stands in the door. */
export const KINDS = {
  dekkeneh: { old: 0.68, women: 0.08, full: 0.85, acts: ['coffee', 'both', 'smoke', 'talk', 'coffee', 'phone'], game: 0.45, keeper: 0.75, by: 0.45 },
  coffee: { old: 0.4, women: 0.2, full: 0.8, acts: ['coffee', 'both', 'smoke', 'coffee', 'phone'], game: 0.15, keeper: 0.4, by: 0.8 },
  cafe: { old: 0.18, women: 0.48, full: 0.72, acts: ['coffee', 'talk', 'phone', 'coffee', 'smoke', 'talk'], game: 0.08, keeper: 0.12, by: 0.2 },
  nargileh: { old: 0.35, women: 0.25, full: 0.8, acts: ['hose', 'coffee', 'talk', 'phone', 'coffee'], game: 0.4, keeper: 0.3, by: 0.15 },
  food: { old: 0.2, women: 0.42, full: 0.6, acts: ['talk', 'phone', 'talk', 'coffee'], game: 0, keeper: 0.35, by: 0.3 },
};
const seedOf = (t) => Math.abs(Math.round(t.x * 13.7) * 31 + Math.round(t.z * 7.3)) % 1000003;

/** The chairs that have the table right in front of them, not beside them. */
export function atTable(t) { return !t.table ? [] : (t.seats || []).map((s, i) => { const dx = t.table[0] - s.x, dz = t.table[1] - s.z, f = dx * Math.sin(s.h) + dz * Math.cos(s.h), r = dx * Math.cos(s.h) - dz * Math.sin(s.h); return f > 0.4 && f < 1 && Math.abs(r) < 0.3 ? i : -1; }).filter((i) => i >= 0); }
/** The people of one terrace: { seat: index or -1, stand: 'keeper'|'lean'|'bags'|null, act, look, every, off }. The same spot always has the same people. */
export function cast(t) {
  if (t.people) return t.people; // the shore has already said who comes
  const K = KINDS[t.kind] || KINDS.cafe, s = seedOf(t), r = (n) => hash(s + n * 101), out = [], used = new Set();
  const one = (n, seat, stand, act) => {
    let list = r(n + 1) < K.women ? WOMEN : r(n + 2) < K.old / (1 - K.women) ? OLD : MEN; if (stand === 'keeper' && list === WOMEN && r(n + 7) < 0.6) list = MEN; const i = Math.floor(r(n + 3) * list.length), look = [...list.slice(i), ...list.slice(0, i), ...MEN, ...WOMEN].find((l) => !used.has(l)) || list[i]; used.add(look);
    out.push({ seat, stand, act, look, every: 7 + r(n + 4) * 8, off: r(n + 5) * 20, wide: r(n + 6) });
  };
  const seats = t.seats || [], want = seats.length ? clamp(Math.round(seats.length * (K.full - 0.25 + r(1) * 0.5)), 1, seats.length) : 0, pair = atTable(t), play = want > 1 && pair.length > 1 && !t.cups && r(2) < K.game, first = Math.floor(r(3) * seats.length);
  const order = seats.map((_, i) => (first + i) % seats.length); if (play) order.sort((a, b) => (pair.indexOf(b) >= 0 && pair.indexOf(b) < 2) - (pair.indexOf(a) >= 0 && pair.indexOf(a) < 2));
  for (let i = 0; i < want; i++) one(10 + i * 10, order[i], null, play && i < 2 ? (r(4) < 0.65 ? 'board' : 'cards') : i === 0 && t.kind === 'nargileh' ? 'hose' : K.acts[(Math.floor(r(15) * K.acts.length) + i) % K.acts.length]);
  if (r(5) < K.keeper) one(110, -1, 'keeper', ['fold', 'coffee', 'smoke', 'fold'][Math.floor(r(6) * 4)]);
  if (r(7) < K.by) { const bags = r(8) > 0.65; one(130, -1, bags ? 'bags' : 'lean', bags ? 'bags' : r(9) < 0.6 ? 'coffee' : 'both'); }
  return out;
}

/** The `stay` of somebody at a party. The crowd empties `s.on` and may set it to null when a person gets up (Crowd.leave), so everyone gets an `s` of their own and the party keeps its own list. */
export const guest = (party, p, h, mode, lift) => ({ h, mode, lift, party, s: { on: [p], x: p.x, z: p.z } });
/** Takes those who got up since the last look off the party's list, and tells `gone` about each. Returns how many. */
export function remain(party, gone) { let n = 0; for (let i = party.on.length - 1; i >= 0; i--) { const p = party.on[i]; if (p.stay?.party === party) continue; party.on.splice(i, 1); gone(p); n++; } return n; }

/** Whose turn it is to talk in a group of n, changing every few seconds; -1 for a silence. */
export function speaker(t, n, s = 0) { const k = Math.floor(t / 4.6), r = hash(s + k * 17); return n < 2 || r < 0.22 ? -1 : Math.floor((r - 0.22) / 0.78 * n) % n; }

/** How many people each party gets: a Map from party to number. The closest come first. Everybody near gets one person, then a second to talk to, and what is left fills up the closest, so that no table is full while the next five are empty.
 * `list` = [{ d, n, on, seen }]: metres, how many would like to come, how many are there, and false if out of sight. Whoever sits there already keeps the place until another party is clearly closer. */
export function share(list, cap, reach) {
  const out = new Map(), key = (q) => q.d - (q.on ? 6 : 0) + (q.seen === false ? 10 : 0), near = list.filter((q) => q.n > 0 && q.d < (q.on ? reach + 8 : reach)).sort((a, b) => key(a) - key(b)); let left = cap;
  for (const want of [1, 2, Infinity]) for (const q of near) { const had = out.get(q) || 0, k = Math.min(q.n, want) - had; if (k <= 0 || left <= 0) continue; const n = Math.min(k, left); out.set(q, had + n); left -= n; } return out;
}

/** Does the way between two points cross a barrier, such as the concrete blocks between two carriageways? They are too low for the sight tests, and stand end to end, so nobody gets round them. */
export function barred(walls, x0, z0, x1, z1) {
  const rx = x1 - x0, rz = z1 - z0; for (const s of walls.near(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1))) {
    const p = s.owner?.prop && s.h < 1.2 && s.owner.pts; if (!p || !p.some((q, i) => i && i < 3 && Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) >= 1.9)) continue; // an outline, or a plain line of two points
    const sx = s.bx - s.ax, sz = s.bz - s.az, den = rx * sz - rz * sx; if (Math.abs(den) < 1e-9) continue; const t = ((s.ax - x0) * sz - (s.az - z0) * sx) / den, u = ((s.ax - x0) * rz - (s.az - z0) * rx) / den; if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return true;
  } return false;
}
/** Has a walker hardly moved for three seconds, although nothing told them to wait? Call it now and then with the time since the last call. */
export function stuck(p, dt) { if (p.waits || p.sx === undefined || Math.hypot(p.x - p.sx, p.z - p.sz) > 0.5) { p.sx = p.x; p.sz = p.z; p.still = 0; return false; } if ((p.still += dt) < 3) return false; p.still = 0; return true; }
/** Back the way they came, along the same pavement: seen from the other end it is the other side. A second time in a row they try across the street. */
export function turn(p, nodes) { const from = p.from ?? nodes[p.to].adj[0]?.to; if (from === undefined) return; p.from = p.to; p.to = from; p.turns = (p.turns || 0) + 1; if (p.turns % 2) p.side = -p.side; p.trip = p.veer = p.balk = 0; p.leg = null; }

/** Is there a parked car within r metres of a person's middle? Those of props.js are walls 1.4 m high with the car's outline as owner; `cars` are the game's own. */
export function byCars(walls, cars, x, z, r) {
  for (const s of walls.near(x - r, z - r, x + r, z + r)) {
    if (s.h !== 1.4 && s.h !== 2) continue; const p = s.owner?.prop && s.owner.pts; if (!p) continue; const dx = s.bx - s.ax, dz = s.bz - s.az, k = clamp(((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (Math.hypot(x - s.ax - dx * k, z - s.az - dz * k) < r) return true;
    let c = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; c += Math.sign((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])); } if (Math.abs(c) === p.length) return true; // in the middle of it
  }
  for (const c of cars) { const dx = x - c.x, dz = z - c.z; if (Math.abs(dx) > 5 || Math.abs(dz) > 5) continue; const [l, w] = c.m?.half || [2.35, 1.05], sn = Math.sin(c.h), cs = Math.cos(c.h); if (Math.abs(dx * sn + dz * cs) < l + r && Math.abs(dx * cs - dz * sn) < w + r) return true; } return false;
}

// ---------- how busy the streets are ----------
const BUSY = [[-2216, -20, 520, 1.3], [3050, 716, 620, 1.35], [-1150, 1230, 420, 1.2], [1771, -174, 420, 1.15], [660, -90, 380, 1.1], [-31, 2454, 560, 1.25], [1373, 889, 260, 1.15], [-945, 2157, 260, 1.2], [-3150, 609, 420, 1.1], [-1890, -742, 700, 1.25], [-2153, 1061, 420, 0.95], [928, 2171, 420, 0.8], [2419, -505, 420, 0.35], [-1339, 7720, 1500, 0.3], [-2072, 5100, 500, 0.85]]; // x, z, radius, share of the usual number: Hamra, Bourj Hammoud, Mar Elias, Mar Mikhael, Gemmayzeh, Tariq el Jdideh, Sassine, Cola, Raouche, the Corniche, Verdun, Badaro, Karantina, the airport, Ouzai
/** Share of the usual number of walkers around a spot. Downtown is 1. */
export function bustle(x, z) { if (Math.max(Math.abs(x), Math.abs(z)) < 560) return 1; let v = 0.72, best = 1; for (const q of BUSY) { const k = Math.hypot(q[0] - x, q[1] - z) / q[2]; if (k < best) { best = k; v = q[3]; } } return v; }
const SHORE = /corniche(?! (pierre|al nah))|avenue de paris|paris avenue|general de gaulle/i, HIGH = /hamra street|armenia street|gouraud|mar elias|arax|bliss street|ouzai street/i;
/** How much people like to walk along a street, and whether it is the seafront. */
export function footfall(road) { const name = (road.latin || '').normalize('NFD').replace(/[\u0300-\u036f]/g, ''), shore = SHORE.test(name); return { shore, w: shore ? 1.6 : /trunk|motorway/.test(road.kind) ? 0.02 : /pedestrian|living/.test(road.kind) ? 2 : HIGH.test(name) ? 1.8 : /primary|secondary/.test(road.kind) ? 0.9 : 0.7 }; }
/** Walking pace in m/s. By the sea every third person jogs and the others stroll. */
export function pace(shore, a, b) { return shore ? (a < 0.34 ? 2.5 + b * 0.9 : 0.8 + b * 0.5) : 1.05 + b * 0.75; }
