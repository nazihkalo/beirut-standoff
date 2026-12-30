// Heights of every bridge, flyover and tunnel of the city, worked out once for the whole network, so that a deck meets the next one whatever square it is in.
// How: the roads around every bridge and tunnel are cut into short pieces. Where one road passes over another, the upper one must be CLEAR metres higher. That demand
// runs outwards along the roads and loses GRADE metres per metre, until it has come down (or up) to the street. So every ramp has the length it needs, also beyond the
// piece that the map calls a bridge, and roads that meet always meet at the same height.
export const CLEAR = 5.9, GRADE = 0.072, STEP = 6; // metres between two road surfaces that cross (deck included), slope of a ramp, length of a piece
const FLAT = 0.06, ROOM = 5.3, STEEP = 0.12, HILL = 0.15, BIG = 1e6;

/** Smallest first. Keys and values in flat arrays, because this runs over the whole city while the player waits. */
class Heap {
  constructor() { this.k = []; this.v = []; }
  push(k, v) { const { k: K, v: V } = this; let i = K.length; K.push(k); V.push(v); while (i) { const p = (i - 1) >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p; } K[i] = k; V[i] = v; }
  pop() { const { k: K, v: V } = this; this.key = K[0]; const out = V[0], k = K.pop(), v = V.pop(), n = K.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= k) break; K[i] = K[c]; V[i] = V[c]; i = c; } K[i] = k; V[i] = v; } return out; }
  get size() { return this.k.length; }
}
/** For every point the lowest of (value at a source + slope x way to it). `only` keeps it to some of the links. */
function spread(net, src, slope, only = null, most = Infinity, land = null, sign = 1) { // `land`: on ordinary streets a ramp follows the hill it is on, or it would never meet the ground again
  const out = Float64Array.from(src), h = new Heap(), { head, next, to, len, kind } = net; for (let i = 0; i < out.length; i++) if (out[i] < BIG) h.push(out[i], i);
  while (h.size) { const v = h.pop(), d = h.key; if (d > out[v]) continue; for (let e = head[v]; e >= 0; e = next[e]) { if (only !== null && kind[e] !== only) continue; const n = d + (land ? Math.max(len[e] * slope, Math.min(kind[e] ? len[e] * 0.135 : BIG, (land[to[e]] - land[v]) * sign + len[e] * 0.035)) : len[e] * slope); if (n < out[to[e]] - 1e-6 && n < most) { out[to[e]] = n; h.push(n, to[e]); } } }
  return out;
}
/** Things (objects) by place, for quick lookups. */
let query = 0; // near() writes its number on what it has seen, which is much cheaper than a Set for every call
export class Cells {
  constructor(size) { this.size = size; this.map = new Map(); }
  key(i, j) { return (i + 2048) * 4096 + j + 2048; }
  add(x0, z0, x1, z1, v) { const s = this.size; for (let i = Math.floor(x0 / s), a = Math.floor(x1 / s); i <= a; i++) for (let j = Math.floor(z0 / s), b = Math.floor(z1 / s); j <= b; j++) { const k = this.key(i, j), l = this.map.get(k); if (l) l.push(v); else this.map.set(k, [v]); } }
  at(x, z) { return this.map.get(this.key(Math.floor(x / this.size), Math.floor(z / this.size))); }
  near(x0, z0, x1, z1) { const s = this.size, out = [], n = ++query, b = Math.floor(z1 / s); for (let i = Math.floor(x0 / s), a = Math.floor(x1 / s); i <= a; i++) for (let j = Math.floor(z0 / s); j <= b; j++) { const l = this.map.get(this.key(i, j)); if (l) for (let k = 0; k < l.length; k++) if (l[k].seen !== n) { l[k].seen = n; out.push(l[k]); } } return out; }
}
const levelOf = (r) => (r.bridge ? Math.max(1, r.layer) : r.tunnel ? Math.min(-1, r.layer) : 0);

/** Returns { pieces }: { a, b, ya, yb, ta, tb, w, road, level }. `a`, `b` are the ends, y the surface, t the bare ground there. */
export function survey(roads, terrain) {
  const drive = roads.filter((r) => r.drivable), flagged = drive.filter((r) => r.bridge || r.tunnel);
  // Which roads can be touched at all: those within 230 m of driving from a bridge or tunnel.
  const links = new Map(), link = (a, b, l) => { let q = links.get(a); if (!q) links.set(a, q = []); q.push(b, l); };
  for (const r of drive) for (let i = 1; i < r.pts.length; i++) { const l = Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]); link(r.ids[i - 1], r.ids[i], l); link(r.ids[i], r.ids[i - 1], l); }
  const way = new Map(), h = new Heap(); for (const r of flagged) for (const i of r.ids) if (!way.has(i)) { way.set(i, 0); h.push(0, i); }
  { // and the streets that pass over or under one, however far away by road: they may have to give way
    const lines = new Cells(60), all = []; for (const r of flagged) for (let i = 1; i < r.pts.length; i++) { const [a, b] = [r.pts[i - 1], r.pts[i]]; lines.add(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), { a, b, na: -1 }); }
    for (const r of drive) if (!r.bridge && !r.tunnel) for (let i = 1; i < r.pts.length; i++) { const [a, b] = [r.pts[i - 1], r.pts[i]], s = { a, b, na: -1 }; for (const o of lines.near(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]))) if (cross(s, o)) { all.push(r.ids[i - 1], r.ids[i]); break; } }
    for (const i of all) if (!way.has(i)) { way.set(i, 130); h.push(130, i); }
  }
  while (h.size) { const v = h.pop(), d = h.key; if (d > way.get(v)) continue; const q = links.get(v); for (let k = 0; k < q.length; k += 2) { const n = d + q[k + 1]; if (n < 230 && !(n >= way.get(q[k]))) { way.set(q[k], n); h.push(n, q[k]); } } }
  const dug0 = underpasses(drive), levelAt = (r, a, b) => (dug0.flat.has(r) ? 0 : dug0.low.has(r) && dug0.under(r, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2) ? -1 : levelOf(r));
  // Cut them up.
  const rim = new Set(), X = [], Z = [], ids = new Map(), segs = [], cells = new Cells(30), net = { head: [], next: [], to: [], len: [], kind: [] };
  const node = (x, z) => { X.push(x); Z.push(z); net.head.push(-1); return X.length - 1; }, named = (id, p) => { let n = ids.get(id); if (n === undefined) ids.set(id, n = node(p[0], p[1])); return n; };
  const join = (a, b, l, k) => { for (const [u, v] of [[a, b], [b, a]]) { net.next.push(net.head[u]); net.to.push(v); net.len.push(l); net.kind.push(k); net.head[u] = net.to.length - 1; } };
  for (const r of drive) for (let i = 1; i < r.pts.length; i++) {
    const p = r.pts[i - 1], q = r.pts[i], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.01 && r.ids[i] === r.ids[i - 1]) continue; const mine = way.has(r.ids[i - 1]) || way.has(r.ids[i]);
    if (!mine) { rim.add(r.ids[i - 1]); rim.add(r.ids[i]); const s = { a: p, b: q, na: -1, nb: -1, road: r, level: levelOf(r), w: r.width }; cells.add(Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), s); continue; }
    const n = Math.max(1, Math.ceil(L / STEP)); let prev = named(r.ids[i - 1], p);
    for (let k = 1; k <= n; k++) { const x = p[0] + (q[0] - p[0]) * k / n, z = p[1] + (q[1] - p[1]) * k / n, cur = k === n ? named(r.ids[i], q) : node(x, z); if (cur === prev) continue; const a = [X[prev], Z[prev]], b = [X[cur], Z[cur]], level = levelAt(r, a, b), s = { a, b, na: prev, nb: cur, road: r, level, w: r.width, len: L / n }; if (dug0.flat.has(r)) s.keep = true; join(prev, cur, L / n, level > 0 ? 1 : level < 0 ? 2 : 0); segs.push(s); cells.add(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), s); prev = cur; }
  }
  const N = X.length, T = new Float64Array(N), up = new Uint8Array(N), down = new Uint8Array(N), street = new Uint8Array(N), core = new Uint8Array(N); for (let i = 0; i < N; i++) { T[i] = terrain.at(X[i], Z[i]); core[i] = +terrain.inCore(X[i], Z[i]); }
  for (const s of segs) { const m = s.level > 0 ? up : s.level < 0 ? down : street; m[s.na] = m[s.nb] = 1; }
  // Surfaces of one level that overlap and run the same way (two halves of a bridge, a slip road leaving a flyover) are one structure: tie them. Only the way along the road counts, or hopping from one half to the other would be a short cut for slopes.
  const foot = new Float64Array(N).fill(BIG); for (let i = 0; i < N; i++) if (up[i]) foot[i] = 0; const AIR = terrain.c?.core === 0 ? 150 : 90, ramp = spread(net, foot, 1, null, AIR); // streets that lead up to a bridge fork while they are still in the air. Ramps are longer than 90 m where they add up; Beirut keeps what it was checked with
  const tied = new Set(); for (const s of segs) for (const o of cells.near(Math.min(s.a[0], s.b[0]) - 6, Math.min(s.a[1], s.b[1]) - 6, Math.max(s.a[0], s.b[0]) + 6, Math.max(s.a[1], s.b[1]) + 6)) {
    if (o.na < 0 || o.road === s.road || (o.level < 0) !== (s.level < 0)) continue; const same = s.level && o.level === s.level, along = Math.abs((s.b[0] - s.a[0]) * (o.b[0] - o.a[0]) + (s.b[1] - s.a[1]) * (o.b[1] - o.a[1])) > 0.86 * s.len * o.len;
    if (!(same && (along || cross(s, o))) && !(ramp[s.na] < AIR && ramp[o.na] < AIR && fork(s, o))) continue; const kind = same ? (s.level > 0 ? 1 : 2) : 0;
    for (const u of [s.na, s.nb]) for (const v of [o.na, o.nb]) { if (u >= v) continue; const d = Math.hypot(X[u] - X[v], Z[u] - Z[v]), k = u * N + v; if (d < (s.w + o.w) / 2 - 0.3 && !tied.has(k)) { tied.add(k); join(u, v, Math.max(0.3, Math.abs((X[u] - X[v]) * (s.b[0] - s.a[0]) + (Z[u] - Z[v]) * (s.b[1] - s.a[1])) / s.len), kind); } }
  }
  // Streets that join on the way down to a tunnel overlap in the same way. Close to its mouth a wall stands between them instead.
  const pit = new Float64Array(N).fill(BIG); for (let i = 0; i < N; i++) if (down[i]) pit[i] = 0; const dip = spread(net, pit, 1, null, 230), dug = []; for (const s of segs) if (dip[s.na] < 230 && dip[s.na] > 50 && !s.level) for (const o of cells.near(Math.min(s.a[0], s.b[0]) - 6, Math.min(s.a[1], s.b[1]) - 6, Math.max(s.a[0], s.b[0]) + 6, Math.max(s.a[1], s.b[1]) + 6)) {
    if (o.na < 0 || o.level || o.road.id <= s.road.id || !(dip[o.na] < 230) || Math.abs((s.b[0] - s.a[0]) * (o.b[0] - o.a[0]) + (s.b[1] - s.a[1]) * (o.b[1] - o.a[1])) < 0.86 * s.len * o.len || !fork(s, o)) continue; const d = Math.hypot(X[s.na] - X[o.na], Z[s.na] - Z[o.na]); if (d && d < (s.w + o.w) / 2 - 0.3) dug.push({ na: s.na, nb: o.na, level: 0, len: Math.max(0.3, Math.abs((X[s.na] - X[o.na]) * (s.b[0] - s.a[0]) + (Z[s.na] - Z[o.na]) * (s.b[1] - s.a[1])) / s.len) });
  }
  for (const s of segs) if (s.keep) for (const o of cells.near(Math.min(s.a[0], s.b[0]) - 6, Math.min(s.a[1], s.b[1]) - 6, Math.max(s.a[0], s.b[0]) + 6, Math.max(s.a[1], s.b[1]) + 6)) { // two halves of a street-level bridge that touch
    if (o.na < 0 || o.level || o.road === s.road || Math.abs((s.b[0] - s.a[0]) * (o.b[0] - o.a[0]) + (s.b[1] - s.a[1]) * (o.b[1] - o.a[1])) < 0.86 * s.len * o.len) continue; const d = Math.hypot(X[s.na] - X[o.na], Z[s.na] - Z[o.na]); if (d && d < (s.w + o.w) / 2 - 0.3) dug.push({ na: s.na, nb: o.na, level: 0, len: Math.max(0.3, Math.abs((X[s.na] - X[o.na]) * (s.b[0] - s.a[0]) + (Z[s.na] - Z[o.na]) * (s.b[1] - s.a[1])) / s.len) });
  }
  // Who passes over whom.
  const over = []; for (const s of segs) for (const o of cells.near(Math.min(s.a[0], s.b[0]), Math.min(s.a[1], s.b[1]), Math.max(s.a[0], s.b[0]), Math.max(s.a[1], s.b[1]))) {
    if (o.level >= s.level && !(o.na < 0 && s.level < 0)) continue; const q = cross(s, o); if (q) over.push(s.level > o.level ? { hi: s, lo: o, u: q[0], v: q[1] } : { hi: o, lo: s, u: q[1], v: q[0] });
  }
  // Long flyovers stay up between the streets they cross; their ends come down inside the piece that is mapped as a bridge.
  const end = new Float64Array(N).fill(BIG), hard = new Float64Array(N).fill(BIG); for (let i = 0; i < N; i++) if (up[i] && (street[i] || down[i] || core[i])) end[i] = 0;
  const count = new Uint8Array(N); for (const s of segs) if (!s.level && !/^motorway|_link$/.test(s.road.kind)) { count[s.na]++; count[s.nb]++; } for (let i = 0; i < N; i++) if (core[i] || (!down[i] && count[i] > 2)) hard[i] = 0;
  const toEnd = spread(net, end, 1, 1), toStreet = spread(net, hard, 1, null, 200), group = parts(net, N, up), size = new Map(); for (const s of segs) if (s.level > 0) size.set(group[s.na], (size.get(group[s.na]) || 0) + s.len);
  const lift = new Float64Array(N).fill(BIG), sink = new Float64Array(N).fill(BIG); // lift is kept negative, so that both are "lowest wins"
  for (let i = 0; i < N; i++) if (up[i] && !core[i]) lift[i] = -T[i];
  { const deck = spread(net, lift, FLAT, 1); for (let i = 0; i < N; i++) if (up[i] && !core[i]) lift[i] = Math.min(deck[i], -(T[i] + (size.get(group[i]) > 150 ? Math.min(CLEAR, 0.055 * Math.min(toEnd[i], 1e3)) : 0))); }
  for (let i = 0; i < N; i++) if (down[i] && !core[i]) sink[i] = T[i] - Math.min(CLEAR, 0.055 * toStreet[i]);
  // Downtown is flat and stays so. A street under a flyover may dip but not climb, and one over a tunnel may climb but not dip: ramps have to be done before they get there.
  const noUp = new Float64Array(N).fill(BIG), noDown = new Float64Array(N).fill(BIG); for (let i = 0; i < N; i++) if (core[i]) noUp[i] = noDown[i] = 0; for (const id of rim) { const n = ids.get(id); if (n !== undefined && !up[n] && !down[n]) noUp[n] = noDown[n] = 0; } /* beyond here nothing is raised or dug, so it has to be done by then */
  for (const { hi, lo } of over) for (const [s, m] of [[hi, noDown], [lo, noUp]]) if (!s.level && s.na >= 0) for (const n of [s.na, s.nb]) if (!up[n] && !down[n]) m[n] = 0;
  const most = spread(net, noUp, 0.11, null, 40), least = spread(net, noDown, 0.11, null, 40);
  const y = new Float64Array(N), solve = () => { const lo = spread(net, lift, GRADE, null, Infinity, T, -1), hi = spread(net, sink, GRADE, null, Infinity, T, 1); for (let i = 0; i < N; i++) y[i] = T[i] + Math.max(-least[i], Math.min(most[i], Math.max(0, -lo[i] - T[i]) + Math.min(0, hi[i] - T[i]))); };
  const at = (s, k) => (s.na < 0 ? terrain.at(s.a[0] + (s.b[0] - s.a[0]) * k, s.a[1] + (s.b[1] - s.a[1]) * k) : y[s.na] + (y[s.nb] - y[s.na]) * k);
  const ground = (s, k) => terrain.at(s.a[0] + (s.b[0] - s.a[0]) * k, s.a[1] + (s.b[1] - s.a[1]) * k);
  solve(); for (let pass = 0; pass < 6; pass++) {
    let more = false; for (const { hi, lo, u, v } of over) {
      let miss = CLEAR - (at(hi, u) - at(lo, v)); if (miss < 0.05) continue;
      if (lo.level < 0) { const want = (hi.level ? at(hi, u) : ground(hi, u)) - CLEAR; for (const n of [lo.na, lo.nb]) if (!core[n] && want < sink[n] - 0.01) { sink[n] = want; more = true; } }
      else if (hi.level > 0) { const g = ground(lo, v), up2 = lo.level || (lo.na >= 0 && [lo.na, lo.nb].some((n) => up[n] && group[n] !== group[hi.na])), want = Math.min(g + 2.2 * CLEAR, up2 ? Math.max(g, at(lo, v)) : g) + CLEAR; /* a street that this very bridge has lifted does not count, or they would chase each other into the sky */ for (const n of [hi.na, hi.nb]) if (!core[n] && -want < lift[n] - 0.01) { lift[n] = -want; more = true; } }
    } if (!more) break; solve();
  }
  // Where a ramp is too short to make the room alone, the other road gives way: the street below dips, or the one above a tunnel gets a hump.
  for (let pass = 0; pass < 8; pass++) {
    let more = false; for (const { hi, lo, u, v } of over) {
      if (at(hi, u) - at(lo, v) > ROOM - 0.05) continue; const [s, m, want] = !lo.level ? [lo, sink, at(hi, u) - ROOM] : !hi.level ? [hi, lift, -at(lo, v) - ROOM] : []; if (!s || s.na < 0) continue; if ([s.na, s.nb].some((n) => (lo.level ? -want - T[n] > most[n] : T[n] - want > least[n]))) continue; /* no room to give either */ for (const n of [s.na, s.nb]) if (want < m[n] - 0.01) { m[n] = want; more = true; }
    } if (!more) break; solve();
  }
  // Where downtown's flat edge leaves a ramp no way to climb over a street, the two cross on the level and the ramp starts behind it.
  const level = new Set(); for (const { hi, lo, u, v } of over) if (hi.level > 0 && !lo.level && at(hi, u) - at(lo, v) < 1.5) { const g = at(lo, v); for (const n of [hi.na, hi.nb]) if (!core[n]) { y[n] = g; level.add(n); } }
  // Round off the kinks at the top and the foot of the ramps.
  const still = new Float64Array(N).fill(BIG); for (let i = 0; i < N; i++) if (core[i] || ((!noUp[i] || !noDown[i]) && Math.abs(y[i] - T[i]) < 0.02)) still[i] = 0;
  for (const q of segs) if (q.keep) for (const n of [q.na, q.nb]) if (!core[n]) still[n] = BIG; // a street-level bridge may still be graded, where the hill is too steep to drive
  for (const n of level) still[n] = 0; for (let i = 0; i < N; i++) if (!up[i] && !down[i] && net.head[i] >= 0 && net.next[net.head[i]] < 0 && Math.abs(y[i] - T[i]) < 0.5) still[i] = 0; // a street that ends, ends on the ground
  const move = new Uint8Array(N); for (let i = 0; i < N; i++) move[i] = +(still[i] > 0 && (Math.abs(y[i] - T[i]) > 0.02 || (up[i] && !street[i]) || (down[i] && !street[i])));
  for (let q = 0; q < 8; q++) { const was = y.slice(); for (let i = 0; i < N; i++) if (move[i]) { let sum = 0, n = 0; for (let e = net.head[i]; e >= 0; e = net.next[e]) { const k = 1 / Math.max(1, net.len[e]); sum += was[net.to[e]] * k; n += k; } if (n) y[i] = was[i] * 0.5 + sum / n * 0.5; } }
  // Hills and ramps can add up. Wherever a road is too steep its two ends share the difference, and so on outwards until the slope has room.
  // Streets near a bridge are eased too: the ground grid is too coarse for a street that ends at the edge of a cutting.
  ease([...segs, ...dug], y, still);
  // A few metres of drive that hang from a road in a cutting and end there: the map has them, but there is nowhere to go. They stay up on the street, behind the wall.
  const ends = new Map(), stubs = new Set(); for (const r of drive) for (const i of [0, r.ids.length - 1]) ends.set(r.ids[i], (ends.get(r.ids[i]) || 0) + 1);
  for (const r of drive) if (!r.bridge && !r.tunnel) for (const [i, j] of [[0, r.ids.length - 1], [r.ids.length - 1, 0]]) { const n = ids.get(r.ids[j]); if (n === undefined || Math.abs(y[n] - T[n]) < 1.2 || links.get(r.ids[i]).length > 2 || ends.get(r.ids[i]) > 1) continue; let l = 0; for (let k = 1; k < r.pts.length; k++) l += Math.hypot(r.pts[k][0] - r.pts[k - 1][0], r.pts[k][1] - r.pts[k - 1][1]); if (l < 40) stubs.add(r); }
  const pieces = []; for (const s of segs) { if ((core[s.na] && core[s.nb]) || stubs.has(s.road)) continue; if (s.level || s.keep || Math.abs(y[s.na] - T[s.na]) > 0.03 || Math.abs(y[s.nb] - T[s.nb]) > 0.03) pieces.push({ a: s.a, b: s.b, na: s.na, nb: s.nb, ya: y[s.na], yb: y[s.nb], ta: T[s.na], tb: T[s.nb], w: s.w, road: s.road, level: s.level }); }
  return { pieces, cells, stubs, flat: dug0.flat, over: over.map((o) => ({ ...o, gap: at(o.hi, o.u) - at(o.lo, o.v) })) };
}
/** Short bridges that have no room to climb: a street junction right at both ends, and below them only a main road that no other street crosses close by. Such a bridge is the street itself,
 *  and the main road dips under it (Selim Rustom Baz Street at Sassine). Returns the bridges that stay flat, the roads that dip, and where those are covered. */
function underpasses(drive) {
  const plain = (r) => !r.bridge && !r.tunnel, main = (r) => plain(r) && /^(motorway|trunk|primary)/.test(r.kind), of = new Map(), grid = new Cells(60), bridges = drive.filter((r) => r.bridge), flat = new Set(), low = new Set(), spans = [];
  for (const r of drive) { r.ids.forEach((id, i) => { let l = of.get(id); if (!l) of.set(id, l = []); l.push([r, i]); }); for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i]; grid.add(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), { a, b, na: -1, road: r }); } }
  const long = (r) => { let l = 0; for (let i = 1; i < r.pts.length; i++) l += Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]); return l; };
  const junction = (id, r0) => { let list = of.get(id), r = r0, d = 0; for (let k = 0; k < 12; k++) { // streets that meet within 30 m of the end
    const arms = list.flatMap(([q, i]) => (q === r ? [] : [i > 0 ? [q, i, -1] : null, i < q.ids.length - 1 ? [q, i, 1] : null].filter(Boolean))); if (list.some(([q]) => q !== r0 && !plain(q))) return false; if (arms.length > 1) return true; if (!arms.length) return false;
    let [q, i, s] = arms[0]; for (; ;) { d += Math.hypot(q.pts[i + s][0] - q.pts[i][0], q.pts[i + s][1] - q.pts[i][1]); if (d > 30) return false; i += s; if (of.get(q.ids[i]).length > 1) break; if (!q.ids[i + s]) return false; } list = of.get(q.ids[i]); r = q; if (q.ids[i + s] && list.length > 1) return true;
  } return false; };
  const known = new Map(), crossed = (r) => { if (known.has(r)) return known.get(r); const out = []; known.set(r, out); for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], s = { a, b, na: -1 }; for (const o of grid.near(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]))) if (o.road !== r && cross(s, o) && !o.road.ids.some((id) => r.ids.includes(id))) { const q = cross(s, o); out.push({ road: o.road, x: a[0] + (b[0] - a[0]) * q[0], z: a[1] + (b[1] - a[1]) * q[0] }); } } return out; };
  const busy = ({ road, x, z }) => { const near = new Set([road]); for (const id of road.ids) for (const [q] of of.get(id)) if (main(q)) near.add(q); // a street that meets the main road at a wide angle within 35 m would be cut off
    for (const r of near) for (let i = 0; i < r.pts.length; i++) { if (Math.hypot(r.pts[i][0] - x, r.pts[i][1] - z) > 35) continue; const j = r.pts[i - 1] || r.pts[i + 1], a = Math.atan2(r.pts[i][1] - j[1], r.pts[i][0] - j[0]); for (const [q, k] of of.get(r.ids[i])) if (q !== r && plain(q) && !main(q) && q.kind !== 'service') for (const m of [k - 1, k + 1]) if (q.pts[m] && Math.abs(Math.sin(a - Math.atan2(q.pts[m][1] - q.pts[k][1], q.pts[m][0] - q.pts[k][0]))) > 0.72) return true; } return false; };
  for (const r of bridges) { if (main({ ...r, bridge: 0 }) && !/^primary/.test(r.kind) || long(r) > 90) continue; const under = crossed(r); if (!under.length || !under.every((u) => main(u.road)) || under.some(busy) || !junction(r.ids[0], r) || !junction(r.ids.at(-1), r)) continue; flat.add(r); }
  for (const r of bridges) if (!flat.has(r) && long(r) < 90) { const under = crossed(r); if (under.length && under.every((u) => main(u.road)) && [...flat].some((f) => { const a = crossed(f); return under.some((u) => a.some((v) => Math.hypot(u.x - v.x, u.z - v.z) < 25)); })) flat.add(r); } // the other half of a pair
  for (const r of flat) { for (const u of crossed(r)) low.add(u.road); for (let i = 1; i < r.pts.length; i++) spans.push({ a: r.pts[i - 1], b: r.pts[i], w: r.width / 2 + 3.5 }); }
  const under = (r, x, z) => spans.some(({ a, b, w }) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < w; });
  for (const r of [...low]) r.ids.forEach((id, i) => { if (under(r, ...r.pts[i])) for (const [q] of of.get(id)) if (plain(q)) low.add(q); }); // slip roads that leave it down there
  return { flat, low, under };
}
/** Do two roads share a point close to these pieces? Then one leaves the other here. */
const fork = (s, o) => { const A = s.road, B = o.road; for (let i = 0; i < A.ids.length; i++) if (Math.abs(A.pts[i][0] - s.a[0]) < 30 && Math.abs(A.pts[i][1] - s.a[1]) < 30 && B.ids.includes(A.ids[i])) return true; return false; };
function ease(segs, y, still) {
  const touch = Array.from(y, () => []); segs.forEach((s, i) => { touch[s.na].push(i); touch[s.nb].push(i); }); let list = segs.map((s, i) => i); // later rounds only look again at what moved
  for (let q = 0; q < 400 && list.length; q++) {
    const again = new Set(); for (const i of list) { const s = segs[i], { na, nb } = s, fa = still[na] > 0, fb = still[nb] > 0, d = y[nb] - y[na], over = Math.abs(d) - (s.level || s.keep ? STEEP : HILL) * s.len; if (over < 0.01 || (!fa && !fb)) continue; const k = Math.sign(d) * over / (fa && fb ? 2 : 1); if (fa) { y[na] += k; for (const e of touch[na]) again.add(e); } if (fb) { y[nb] -= k; for (const e of touch[nb]) again.add(e); } }
    list = [...again].reverse();
  }
}
/** Where two pieces cross, as shares of their lengths, or null. Ends that merely touch do not count. */
function cross(s, o) {
  const rx = s.b[0] - s.a[0], rz = s.b[1] - s.a[1], qx = o.b[0] - o.a[0], qz = o.b[1] - o.a[1], d = rx * qz - rz * qx; if (Math.abs(d) < 1e-9) return null; if (s.na >= 0 && (s.na === o.na || s.na === o.nb || s.nb === o.na || s.nb === o.nb)) return null;
  const u = ((o.a[0] - s.a[0]) * qz - (o.a[1] - s.a[1]) * qx) / d, v = ((o.a[0] - s.a[0]) * rz - (o.a[1] - s.a[1]) * rx) / d; return u >= 0 && u <= 1 && v >= 0 && v <= 1 ? [u, v] : null;
}
/** Number of the connected bridge each point belongs to. */
function parts(net, N, up) { const g = new Int32Array(N).fill(-1); let c = 0; for (let i = 0; i < N; i++) { if (!up[i] || g[i] >= 0) continue; const st = [i]; g[i] = c; while (st.length) { const v = st.pop(); for (let e = net.head[v]; e >= 0; e = net.next[e]) if (net.kind[e] === 1 && g[net.to[e]] < 0) { g[net.to[e]] = c; st.push(net.to[e]); } } c++; } return g; }
