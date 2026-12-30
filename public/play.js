// Small pure rules of play: gears, junctions, discoveries, camera clearance. No rendering, so all of it is unit tested.
import { nearestNode, nodesNear, route } from './world.js';
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** Five-speed gearbox. Speed in m/s; returns the gear (1..5) and engine speed as a 0..1 share of the red line. */
const TOPS = [0, 7, 13, 20, 27, 37];
export function gearbox(speed, last = 1) {
  const v = Math.abs(speed); let g = clamp(last, 1, 5);
  while (g < 5 && v > TOPS[g]) g++;
  while (g > 1 && v < TOPS[g - 1] * 0.8) g--; // hysteresis, so it does not hunt between gears
  return { gear: g, rpm: clamp(0.18 + 0.82 * v / TOPS[g], 0.18, 1) };
}

/** Junction id for each graph node (-1 = not a junction). Crossing points closer than `join` metres act as one junction. */
export function junctions(g, join = 13) {
  const id = new Int32Array(g.nodes.length).fill(-1), js = g.nodes.map((n, i) => i).filter((i) => g.nodes[i].adj.length > 2), list = [], C = join * 1.6, cells = new Map(), cell = (v) => Math.floor(v / C);
  for (const i of js) { const n = g.nodes[i], k = cell(n.x) + ',' + cell(n.z); if (cells.has(k)) cells.get(k).push(i); else cells.set(k, [i]); }
  const around = (v) => { const n = g.nodes[v], out = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) out.push(...(cells.get((cell(n.x) + a) + ',' + (cell(n.z) + b)) || [])); return out.sort((a, b) => a - b); };
  for (const s of js) {
    if (id[s] >= 0) continue;
    const c = list.length, st = [s], group = []; id[s] = c;
    while (st.length) { const v = st.pop(); group.push(v); for (const q of around(v)) if (id[q] < 0 && Math.hypot(g.nodes[q].x - g.nodes[s].x, g.nodes[q].z - g.nodes[s].z) < join * 1.6 && Math.hypot(g.nodes[q].x - g.nodes[v].x, g.nodes[q].z - g.nodes[v].z) < join) { id[q] = c; st.push(q); } }
    list.push(group);
  }
  return { id, list };
}
/** One car at a time through each junction, first come first served, with a time limit so nothing locks up for good. */
export class Locks {
  constructor() { this.m = new Map(); }
  take(j, who, t, hold = 6) { const l = this.m.get(j); if (!l || l.who === who || t > l.until) { if (!l || l.who !== who) this.m.set(j, { who, until: t + hold }); return true; } return false; }
  free(who, except = -1) { for (const [j, l] of this.m) if (l.who === who && j !== except) this.m.delete(j); }
}

/** How far a camera can sit from its subject along a line. Tests the middle and both sides, so its edges never enter a wall. */
export function clearance(walls, x, z, dx, dz, want, height, half = 0.3) {
  const L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L; let best = want;
  for (const s of [0, half, -half]) {
    const ox = x + uz * s, oz = z - ux * s, k = walls.cast(x, z, ox, oz, height, true) < 1 ? 0 : walls.cast(ox, oz, ox + ux * (want * L + 0.45), oz + uz * (want * L + 0.45), height, true);
    if (k < 1) best = Math.min(best, (k * (want * L + 0.45) - 0.45) / L);
  }
  return Math.max(0, best);
}

/** Things worth finding: named landmarks, once each. */
export function discoveries(world) {
  const out = [], seen = new Set();
  const add = (name, x, z, h, type) => { const k = name.toLowerCase().trim(); if (!name || seen.has(k) || out.some((o) => Math.hypot(o.x - x, o.z - z) < 12) || out.length >= 16) return; seen.add(k); out.push({ name, x, z, h, type }); };
  for (const p of world.places) if (p.landmark) {
    const b = world.buildings.find((q) => q.landmark && Math.hypot(...mid(q.pts).map((v, i) => v - [p.x, p.z][i])) < 25); add(p.name, p.x, p.z, b ? b.h : 8, p.type);
  }
  return out;
}
export const mid = (pts) => pts.reduce((a, q) => [a[0] + q[0] / pts.length, a[1] + q[1] / pts.length], [0, 0]);

/** A postcard spot near each landmark: open ground, off the road, clear of walls. */
export function hideCards(world, finds, onRoad, max = 8) {
  const out = [];
  for (const f of finds) {
    if (out.length >= max) break;
    const n = world.graph.nodes[world.graph.main.reduce((a, i) => { const q = world.graph.nodes[i], d = Math.hypot(q.x - f.x, q.z - f.z); return d < a.d ? { d, i } : a; }, { d: Infinity }).i];
    for (let k = 0; k < 40; k++) {
      const r = 6 + k * 0.7, a = k * 2.4, x = n.x + Math.cos(a) * r, z = n.z + Math.sin(a) * r, q = world.walls.resolve(x, z, 1.2);
      if (q.hit || onRoad(x, z) || world.walls.cast(n.x, n.z, x, z, 1.5) < 1 || out.some((o) => Math.hypot(o.x - x, o.z - z) < 25)) continue;
      out.push({ x, z, name: f.name }); break;
    }
  }
  return out;
}

/** Is a subject in the frame of a photo? Yaw is the direction the camera looks (0 = +z). */
export function inFrame(me, yaw, target, far = 170) {
  const dx = target.x - me.x, dz = target.z - me.z, d = Math.hypot(dx, dz);
  return d < far && (d < 6 || Math.abs(wrap(Math.atan2(dx, dz) - yaw)) < 0.6);
}

/** Progress along a path: the segment we are on, how far off it we are, and the metres left. Looks a little way ahead only, so crossing paths do not confuse it. */
export function along(path, x, z, reach = 60) {
  let best = { i: 0, off: Infinity, left: 0 }, walked = 0, k0 = 0;
  for (let i = 0; i + 1 < path.length && walked < reach; i++) {
    const a = path[i], b = path[i + 1], dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1, k = clamp(((x - a.x) * dx + (z - a.z) * dz) / L2, 0, 1), off = Math.hypot(a.x + dx * k - x, a.z + dz * k - z);
    if (off < best.off - 0.01) { best = { i, off, left: 0 }; k0 = k; } walked += Math.sqrt(L2);
  }
  if (path.length === 1) return { i: 0, off: Math.hypot(path[0].x - x, path[0].z - z), left: Math.hypot(path[0].x - x, path[0].z - z) };
  for (let i = best.i; i + 1 < path.length; i++) best.left += Math.hypot(path[i + 1].x - path[i].x, path[i + 1].z - path[i].z) * (i === best.i ? 1 - k0 : 1);
  return best;
}

/** Can someone at (x, z) see a point at height y1? Walls count at their real height; props and the subject's own building do not. */
export function sees(walls, x, z, tx, tz, y1, own = null, y0 = 1.6) {
  const rx = tx - x, rz = tz - z;
  for (const s of walls.near(Math.min(x, tx), Math.min(z, tz), Math.max(x, tx), Math.max(z, tz))) {
    const o = s.owner; if (o && (o.prop || o === own || (own && o.host === own))) continue;
    const sx = s.bx - s.ax, sz = s.bz - s.az, den = rx * sz - rz * sx; if (Math.abs(den) < 1e-9) continue;
    const t = ((s.ax - x) * sz - (s.az - z) * sx) / den, u = ((s.ax - x) * rz - (s.az - z) * rx) / den;
    if (t > 0 && t < 1 && u >= 0 && u <= 1 && s.h > y0 + (y1 - y0) * t) return false;
  }
  return true;
}

/**
 * Cost from every node to one target, and the next node on the way, so a route can start from whichever nearby node suits the car best.
 * With `wrong` above 1, a metre against a one-way street costs that many: cars go round, unless there is no other way. `metres` is the real length.
 * The city has a hundred thousand nodes and most targets are a few streets away. So with `later` nothing is worked out yet: `reach(nodes)` works outwards from the target until those nodes, and with them the whole way from there, are final, and carries on from there the next time. Read only nodes that were asked for. The answers are the same as after working out everything.
 */
export function field(g, to, wrong = 1, later = false) {
  const n = g.nodes.length, dist = new Float64Array(n).fill(Infinity), metres = new Float64Array(n).fill(Infinity), next = new Int32Array(n).fill(-1), done = new Uint8Array(n), buckets = [[to]]; dist[to] = metres[to] = 0; // buckets of 4 m keep this near linear
  let b = 0; const f = { dist, metres, next, to, reach(nodes) {
    for (let i = 0; b < buckets.length; b++) {
      if (nodes) { while (i < nodes.length && dist[nodes[i]] < b * 4) i++; if (i === nodes.length) break; } // all that is nearer than this bucket cannot change any more
      const q = buckets[b]; if (q) for (let k = 0; k < q.length; k++) {
        const v = q[k]; if (done[v] || dist[v] >= (b + 1) * 4) continue; done[v] = 1;
        for (const { to: w, e, fwd } of g.nodes[v].adj) { const d = dist[v] + e.len * (fwd && e.road?.oneway ? wrong : 1); if (d < dist[w] - 1e-9) { dist[w] = d; metres[w] = metres[v] + e.len; next[w] = v; done[w] = 0; (buckets[Math.floor(d / 4)] ||= []).push(w); } } // we drive w to v, so v to w being "forward" means against the arrow
      }
      buckets[b] = null;
    }
    return f;
  } };
  return later ? f : f.reach();
}
/** Best way to join a route from a car at (x, z, h): short, in sight, and not behind it. `sees` answers true, false, or the extra metres a node is worth avoiding by. */
export function join(g, f, x, z, h, sees, turn = 7) {
  let best = -1, bc = Infinity, near = -1, nd = Infinity;
  const close = nodesNear(g, x, z, 90); f.reach(close.filter((i) => Math.hypot(g.nodes[i].x - x, g.nodes[i].z - z) <= 42)); for (const i of close.length ? close : g.main) {
    const n = g.nodes[i], dx = n.x - x, dz = n.z - z, d = Math.hypot(dx, dz); if (d < nd) { nd = d; near = i; } if (d > 42 || f.dist[i] === Infinity) continue;
    const c = f.dist[i] + d * 1.15 + (h === null || d < 4 ? 0 : Math.abs(wrap(Math.atan2(dx, dz) - h)) * turn); if (c >= bc) continue; const s = sees(n); if (s === false) continue; const k = c + (s === true ? 0 : s); if (k < bc) { bc = k; best = i; }
  }
  if (best < 0) f.reach([best = near]); if (f.dist[best] === Infinity) return null;
  const path = []; for (let v = best; v !== -1; v = f.next[v]) path.push(v); return { path, length: f.metres[best] };
}
/** A way off for a patrol car that gives up: to any crossing 450 to 600 m from here. It is gone within 40 seconds, 440 m at its pace, so the rest of the city need not be searched. On a small map with nothing that far, anywhere out of sight. */
export function wayOff(g, x, z, random = Math.random) {
  const off = (i) => Math.hypot(g.nodes[i].x - x, g.nodes[i].z - z), ring = nodesNear(g, x, z, 600).filter((i) => off(i) > 450), far = ring.length ? ring : g.main.filter((i) => off(i) > 180);
  return (far.length && route(g, nearestNode(g, x, z), far[Math.floor(random() * far.length)])?.path.map((i) => g.nodes[i])) || [{ x, z }];
}
/** Fastest safe speed now, given the corners ahead and how hard the car can brake. `pts` starts with the car itself. */
export function cornerSpeed(pts, top, brake = 6) {
  let v = top, d = 0;
  for (let i = 1; i + 1 < pts.length && d < 70; i++) { const a = pts[i - 1], b = pts[i], c = pts[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z); d += L; if (L < 0.5) continue; const t = Math.abs(wrap(Math.atan2(c.x - b.x, c.z - b.z) - Math.atan2(b.x - a.x, b.z - a.z))); if (t > 0.25) v = Math.min(v, Math.sqrt(Math.max(5, 18 - t * 10) ** 2 + 2 * brake * Math.max(0, d - 7))); }
  return v;
}

/** Thumb stick on foot: pushed all the way it runs, a little less and it walks. The gap between the two numbers stops it flickering at the edge. */
export const running = (was, push) => push > (was ? 0.8 : 0.92);
/** Where the player's car waits: by the kerb at the spawn node, further out if that is tight, or else at the next node with room. `hit(x, z)` says whether a 1.2 m circle touches a wall. */
export function startSpot(g, spawn, lane, hit) {
  const s = g.nodes[spawn], few = nodesNear(g, s.x, s.z, 260), order = [spawn, ...(few.length > 60 ? few : g.main).filter((i) => i !== spawn).sort((a, b) => Math.hypot(g.nodes[a].x - s.x, g.nodes[a].z - s.z) - Math.hypot(g.nodes[b].x - s.x, g.nodes[b].z - s.z)).slice(0, 60)]; let first = null;
  for (const i of order) for (const { to, e } of g.nodes[i].adj) {
    const a = g.nodes[i], b = g.nodes[to], h = Math.atan2(b.x - a.x, b.z - a.z), max = Math.max(0, Math.min(e.road.width / 2 - 1.2, 3));
    for (const k of [1, 0.6, 0.3, 0]) { const off = max * k * lane, p = { x: a.x - Math.cos(h) * off, z: a.z + Math.sin(h) * off, h }; first ||= p; if (![-1.4, 0, 1.4].some((d) => hit(p.x + Math.sin(h) * d, p.z + Math.cos(h) * d))) return p; }
  }
  return first;
}

/** Does a straight drive from (x, z) to (tx, tz) cross a road divider? */
export function divided(walls, x, z, tx, tz) {
  const rx = tx - x, rz = tz - z;
  for (const s of walls.near(Math.min(x, tx) - 7, Math.min(z, tz) - 7, Math.max(x, tx) + 7, Math.max(z, tz) + 7)) {
    const sx = s.bx - s.ax, sz = s.bz - s.az; if (s.owner?.kind !== 'barrier' && !(s.owner?.prop && s.h < 1.2 && Math.hypot(sx, sz) >= 1.9)) continue; // downtown's dividers, and the long low blocks along the roads outside it, with room for a car to turn round their ends
    const m = s.owner.kind === 'barrier' ? 0 : 7 / Math.hypot(sx, sz), den = rx * sz - rz * sx; if (Math.abs(den) < 1e-9) continue;
    const t = ((s.ax - x) * sz - (s.az - z) * sx) / den, u = ((s.ax - x) * rz - (s.az - z) * rx) / den; if (t > 0 && t < 1 && u >= -m && u <= 1 + m) return true;
  }
  return false;
}

/** An IQOS break, second by second: load the stick, wait for the lights, two puffs, take the stick out. Every value runs from 0 to 1. */
export const BREAK = 10.4;
export function smokeBreak(t) {
  const e = (a, len) => { const k = clamp((t - a) / len, 0, 1); return k * k * (3 - 2 * k); }, there = (a, b, len = 0.45) => e(a, len) * (1 - e(b, len)), PUFFS = [2.9, 5.9];
  return {
    hold: there(0, BREAK - 0.45), // the device is in the hand
    left: there(0.25, 1.5) + there(8.7, 9.75), // the other hand holds the stick
    inside: e(1, 0.4) * (1 - e(9.25, 0.35)), // the stick is in the device
    heat: t > 1.5 && t < 9.2 ? clamp((t - 1.5) / 1.3, 0, 1) : 0,
    lift: PUFFS.reduce((s, a) => s + there(a, a + 1.25, 0.5), 0), // device to the mouth
    draw: PUFFS.some((a) => t > a + 0.5 && t < a + 1.2) ? 1 : 0,
    out: PUFFS.reduce((s, a) => s + there(a + 1.65, a + 2.5, 0.25), 0), // breathing out
    done: t >= BREAK,
  };
}
