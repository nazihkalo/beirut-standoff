// Turns OpenStreetMap data into game-ready geometry. Pure functions, no rendering.
// Coordinates are metres from the chosen address: +x east, +z south.

import { LOOKS, EXTRA } from './places/beirut.js';

export const WORLD_R = 560; // playable radius

export const ROAD = { // width in metres; drivable
  motorway: [14, 1], trunk: [14, 1], primary: [13, 1], secondary: [12, 1], tertiary: [10, 1],
  motorway_link: [7, 1], trunk_link: [7, 1], primary_link: [7, 1], secondary_link: [7, 1], tertiary_link: [7, 1],
  residential: [8.5, 1], unclassified: [8, 1], living_street: [7, 1], service: [5, 1], road: [8, 1],
  pedestrian: [6, 0], footway: [2, 0], path: [1.6, 0], cycleway: [2.4, 0], steps: [2, 0], track: [3, 0],
};

/** Width of a road. One half of a divided road is as wide as its mapped lanes, so the strip between the two halves stays free. */
export function carriageway(kind, usual, lanes, oneway) {
  if (!oneway || !(lanes > 0) || !/^(motorway|trunk|primary|secondary)$/.test(kind)) return usual;
  return Math.min(usual, Math.max(7.6, lanes * 3.4 + (/^p|^s/.test(kind) ? 3.4 : 1.4))); // town streets also have room to pull over
}

export function hash(n) { // stable 0..1 noise, so a place always looks the same
  let x = Math.imul((n % 2147483647) ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

export function projector(lat0, lon0) {
  const kz = 111320, kx = kz * Math.cos(lat0 * Math.PI / 180);
  return (p) => [(p.lon - lon0) * kx, -(p.lat - lat0) * kz];
}

export function ringArea(r) {
  let a = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1];
  return a / 2;
}

export function inRing(x, z, r) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, zi] = r[i], [xj, zj] = r[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}

/** Tells whether a point is inside a building that stands on the ground. Buildings are filed by 40 m squares, because the props ask this many thousand times. */
export function buildingAt(buildings, size = 40) {
  const file = new Map(), key = (i, j) => i * 65536 + j;
  for (const b of buildings) {
    if (!(b.minH < 3)) continue; const xs = b.pts.map((p) => p[0]), zs = b.pts.map((p) => p[1]), at = (v) => Math.floor(v / size);
    for (let i = at(Math.min(...xs)); i <= at(Math.max(...xs)); i++) for (let j = at(Math.min(...zs)); j <= at(Math.max(...zs)); j++) { const k = key(i, j); if (file.has(k)) file.get(k).push(b.pts); else file.set(k, [b.pts]); }
  }
  return (x, z) => !!file.get(key(Math.floor(x / size), Math.floor(z / size)))?.some((r) => inRing(x, z, r));
}

function cleanRing(pts) { // drop repeats, including the closing point
  const out = [];
  for (const p of pts) {
    const q = out[out.length - 1];
    if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.05) out.push(p);
  }
  while (out.length > 1 && Math.hypot(out[0][0] - out.at(-1)[0], out[0][1] - out.at(-1)[1]) < 0.05) out.pop();
  return out;
}

export function stitchRings(lines) { // join multipolygon member ways end to end; unclosed leftovers are dropped
  const same = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05;
  const left = lines.filter((l) => l.length > 1).map((l) => l.slice()), rings = [];
  while (left.length) {
    const cur = left.pop();
    for (let grew = true; grew && !same(cur[0], cur.at(-1));) {
      grew = false;
      for (let i = 0; i < left.length; i++) {
        const l = left[i], end = cur.at(-1);
        if (same(l[0], end)) cur.push(...l.slice(1));
        else if (same(l.at(-1), end)) cur.push(...l.slice(0, -1).reverse());
        else continue;
        left.splice(i, 1); grew = true; break;
      }
    }
    if (cur.length > 3 && same(cur[0], cur.at(-1))) rings.push(cur);
  }
  return rings;
}

export function buildingHeight(t, area, id) {
  const h = parseFloat(t.height);
  if (h > 1.5 && h < 900) return h;
  const l = parseFloat(t['building:levels']);
  if (l > 0 && l < 200) return l * 3.2 + 1;
  const r = hash(id), k = t.building;
  if (/^(garage|garages|shed|roof|carport|hut|kiosk)$/.test(k)) return 3;
  if (/^(house|detached|semidetached_house|terrace|bungalow|residential)$/.test(k) && area < 400) return r < 0.4 ? 4.2 : 7.4;
  if (/^(apartments|hotel|office|commercial)$/.test(k)) return (3 + Math.floor(r * 4)) * 3.2 + 1;
  if (/^(industrial|warehouse|retail|supermarket)$/.test(k)) return 6 + r * 3;
  if (area < 60) return 3.2;
  if (area < 260) return r < 0.35 ? 4.2 : 7.4;
  return (2 + Math.floor(r * 3)) * 3.2 + 1;
}

const LANDMARK = /^(mosque|church|cathedral|chapel|temple|synagogue|shrine|monastery|minaret|bell_tower)$/;
const SOLEMN = /martyr|memorial|mausoleum|cemetery|graveyard|\btombs?\b|\bshrine\b|monument aux morts|cimeti[eè]re|m[ée]morial|mausol[ée]e|شهداء|الشهيد|شهيد|نصب تذكاري|النصب|ضريح|مقبرة|مقابر|مدافن|جبانة/i;
/** Places of worship, graves and memorials are never mission targets, whatever type the map gives them. */
export const solemn = (type, name = '') => SACRED.test(type) || SOLEMN.test(name);
const SACRED = /^(place_of_worship|memorial|grave_yard|tomb|monastery|wayside_shrine)$/;
// What people mean when they tag a building "red": brick, not a traffic light.
const PAINTS = { white: '#eeebe4', black: '#3a3a3c', grey: '#8f8f8c', darkgrey: '#5d5f61', lightgrey: '#c3c2bd', silver: '#b4b6b6', brown: '#7d5a43', lightbrown: '#b08d68', darkbrown: '#4a3426', redbrown: '#8a4b38', red: '#9a4a35', darkred: '#74332a', lightred: '#b9705c', maroon: '#6b322c', orange: '#b9703f', yellow: '#d9bd7c', lightyellow: '#e8d9a8', gold: '#b8954a', cream: '#e8dcc0', ivory: '#ece5d3', beige: '#d8c8a8', sand: '#d6c098', tan: '#c4a57c', pink: '#d3a79c', salmon: '#cf917c', purple: '#75627c', green: '#5f7a62', darkgreen: '#40573f', lightgreen: '#9db196', blue: '#5d7890', darkblue: '#3d4f66', lightblue: '#9fb6c4', turquoise: '#6ba09c', copper: '#6f9a88' };
/** A map colour as a believable #rrggbb, or null when it is missing or not understood. */
export function colour(c) {
  let s = String(c || '').trim().toLowerCase(); if (s[0] !== '#') return PAINTS[s.replace(/[ _-]/g, '').replace('gray', 'grey')] || null;
  if (/^#[0-9a-f]{3}$/.test(s)) s = '#' + [...s.slice(1)].map((k) => k + k).join(''); if (!/^#[0-9a-f]{6}$/.test(s)) return null;
  let v = [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)); const hi = Math.max(...v), lo = Math.min(...v);
  if (hi - lo <= 110 && hi >= 58) return s.length === String(c).trim().length ? String(c).trim() : s;
  if (hi - lo > 110) { const g = v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11, k = 110 / (hi - lo); v = v.map((q) => g + (q - g) * k); } // no paint is this pure
  if (Math.max(...v) < 58) { const d = 58 - Math.max(...v); v = v.map((q) => q + d); }
  return '#' + v.map((q) => Math.max(0, Math.min(255, Math.round(q))).toString(16).padStart(2, '0')).join('');
}

/** Roof shape and height from map tags. Domes default to a half sphere. */
export function roofOf(t, pts, h, minH) {
  const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]), wide = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
  let shape = t['roof:shape'] || 'flat', rise = parseFloat(t['roof:height']);
  // Slender towers (minarets, spires) are usually mapped as plain boxes; give those a pointed cap.
  if (shape === 'flat' && /^(tower|minaret)$/.test(t['building:part'] || t.building) && h - minH > wide * 6) { shape = 'cone'; rise = wide * 2.2; }
  if (!(rise > 0)) rise = shape === 'dome' || shape === 'onion' || shape === 'round' ? wide / 2 : wide * 0.4;
  return { shape, rise: Math.min(rise, h - minH) };
}

const NONE = Object.freeze([]); let asked = 0; // number of the question a wall was last found for
/** Grid of wall segments for collisions and line-of-sight tests. */
export class WallGrid {
  constructor(cell = 20) { this.cell = cell; this.map = new Map(); this.segs = []; }
  key(i, j) { return i * 100003 + j; }
  addRing(r, height, owner) { for (let i = 0; i < r.length; i++) this.add(r[i], r[(i + 1) % r.length], height, owner); }
  add(a, b, height, owner) {
    const s = { ax: a[0], az: a[1], bx: b[0], bz: b[1], h: height, owner, ask: 0 };
    this.segs.push(s);
    this.each(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), (k) => {
      const l = this.map.get(k); if (l) l.push(s); else this.map.set(k, [s]);
    });
    return s;
  }
  /** Takes walls out again, given what add() returned. */
  drop(list) {
    if (!list.length) return; const gone = new Set(list); this.segs = this.segs.filter((s) => !gone.has(s)); const cells = new Set(); for (const s of list) this.each(Math.min(s.ax, s.bx), Math.min(s.az, s.bz), Math.max(s.ax, s.bx), Math.max(s.az, s.bz), (k) => cells.add(k));
    for (const k of cells) { const l = this.map.get(k)?.filter((s) => !gone.has(s)); if (l?.length) this.map.set(k, l); else this.map.delete(k); }
  }
  each(x0, z0, x1, z1, f) {
    const c = this.cell;
    for (let i = Math.floor(x0 / c); i <= Math.floor(x1 / c); i++) for (let j = Math.floor(z0 / c); j <= Math.floor(z1 / c); j++) f(this.key(i, j));
  }
  /** The walls in the cells that a box touches, each once. Only to be read: it may be the grid's own list. People and cars ask this hundreds of times a frame. */
  near(x0, z0, x1, z1) {
    const c = this.cell, i0 = Math.floor(x0 / c), i1 = Math.floor(x1 / c), j0 = Math.floor(z0 / c), j1 = Math.floor(z1 / c); if (i0 === i1 && j0 === j1) return this.map.get(this.key(i0, j0)) || NONE;
    const out = [], ask = ++asked; for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const s of this.map.get(this.key(i, j)) || NONE) if (s.ask !== ask) { s.ask = ask; out.push(s); }
    return out;
  }
  /** Push a circle out of walls. Returns the corrected position and the last wall normal hit. */
  resolve(x, z, r, thin = false) { // thin = brush past poles and posts
    let hit = null;
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      for (const s of this.near(x - r, z - r, x + r, z + r)) {
        const dx = s.bx - s.ax, dz = s.bz - s.az, L = dx * dx + dz * dz || 1; if (thin && s.owner?.prop && L < 1) continue;
        const t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L));
        const nx = x - s.ax - dx * t, nz = z - s.az - dz * t, d = Math.hypot(nx, nz);
        if (d >= r || d < 1e-6) continue;
        x += nx / d * (r - d + 1e-3); z += nz / d * (r - d + 1e-3);
        hit = [nx / d, nz / d]; moved = true;
      }
      if (!moved) break;
    }
    return { x, z, hit };
  }
  /** Fraction (0..1) along a line where it first meets a wall taller than minH, or 1. `noProps` looks through trees, posts and parked cars. */
  cast(x0, z0, x1, z1, minH = 0, noProps = false) {
    let best = 1;
    const rx = x1 - x0, rz = z1 - z0;
    for (const s of this.near(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1))) {
      if (s.h < minH || (noProps && s.owner?.prop)) continue;
      const sx = s.bx - s.ax, sz = s.bz - s.az, den = rx * sz - rz * sx;
      if (Math.abs(den) < 1e-9) continue;
      const t = ((s.ax - x0) * sz - (s.az - z0) * sx) / den, u = ((s.ax - x0) * rz - (s.az - z0) * rx) / den;
      if (t >= 0 && t < best && u >= 0 && u <= 1) best = t;
    }
    return best;
  }
}

/** Returns a test for whether a point lies on a drivable road surface. */
export function onRoad(roads) {
  const g = new WallGrid(), add = (r) => { if (r.drivable) for (let i = 1; i < r.pts.length; i++) g.add(r.pts[i - 1], r.pts[i], r.width / 2, null); };
  roads.forEach(add);
  return Object.assign((x, z) => {
    for (const s of g.near(x - 8, z - 8, x + 8, z + 8)) {
      const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(x - s.ax - dx * t, z - s.az - dz * t) < s.h + 0.3) return true;
    }
    return false;
  }, { add });
}

/** Road network. Edges that run through a building are left out, so every route is really drivable. */
export function buildGraph(roads, walls, reach = WORLD_R) {
  const nodes = [], byKey = new Map(), edges = [];
  const node = (key, x, z) => {
    let i = byKey.get(key);
    if (i === undefined) { i = nodes.length; nodes.push({ x, z, adj: [] }); byKey.set(key, i); }
    return i;
  };
  for (const r of roads) {
    if (!r.drivable) continue;
    for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i - 1], b = r.pts[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (Math.hypot(...a) > reach || Math.hypot(...b) > reach || len < 0.01) continue;
      const n = Math.ceil(len / 25);
      let prev = node('n' + r.ids[i - 1], a[0], a[1]), px = a[0], pz = a[1];
      for (let k = 1; k <= n; k++) {
        const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n;
        const cur = k === n ? node('n' + r.ids[i], x, z) : node(`s${r.id}_${i}_${k}`, x, z);
        if (cur !== prev && walls.cast(px, pz, x, z) === 1) {
          const e = { a: prev, b: cur, len: len / n, road: r };
          edges.push(e); nodes[prev].adj.push({ to: cur, e, fwd: true }); nodes[cur].adj.push({ to: prev, e, fwd: false });
        }
        prev = cur; px = x; pz = z;
      }
    }
  }
  // Keep the biggest connected part, so anything we pick on it can be reached.
  const comp = new Int32Array(nodes.length).fill(-1), size = [];
  for (let i = 0; i < nodes.length; i++) {
    if (comp[i] >= 0) continue;
    const c = size.length, st = [i]; comp[i] = c; size.push(0);
    while (st.length) { const v = st.pop(); size[c]++; for (const { to } of nodes[v].adj) if (comp[to] < 0) { comp[to] = c; st.push(to); } }
  }
  const main = size.indexOf(Math.max(...size));
  return { byKey, nodes, edges: edges.filter((e) => comp[e.a] === main), main: nodes.map((_, i) => i).filter((i) => comp[i] === main) };
}

/** Marks points of side roads that lie on the carriageway of a bigger road, so a car there is not taken to be on the side road. */
function markInner(g, roads) {
  const near = new WallGrid(); for (const r of roads) if (r.drivable) for (let i = 1; i < r.pts.length; i++) near.add(r.pts[i - 1], r.pts[i], r.width / 2, r);
  for (const n of g.nodes) {
    const own = new Set(n.adj.map((a) => a.e.road)), wide = Math.max(0, ...[...own].map((r) => r.width));
    for (const s of near.near(n.x - 8, n.z - 8, n.x + 8, n.z + 8)) {
      if (own.has(s.owner) || s.owner.width <= wide) continue; const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((n.x - s.ax) * dx + (n.z - s.az) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(n.x - s.ax - dx * t, n.z - s.az - dz * t) < s.h) { n.inner = true; break; }
    }
  }
}

/** Reachable points within r metres. In a whole city this looks them up instead of trying each one. */
export function nodesNear(g, x, z, r) {
  if (g.main.length < 6000) return g.main.filter((i) => Math.hypot(g.nodes[i].x - x, g.nodes[i].z - z) < r);
  if (!g.grid) { g.grid = new Map(); for (const i of g.main) { const n = g.nodes[i], k = Math.floor(n.x / 60) * 4096 + Math.floor(n.z / 60); if (g.grid.has(k)) g.grid.get(k).push(i); else g.grid.set(k, [i]); } }
  const out = [], f = (v) => Math.floor(v / 60); for (let a = f(x - r); a <= f(x + r); a++) for (let b = f(z - r); b <= f(z + r); b++) for (const i of g.grid.get(a * 4096 + b) || []) if (Math.hypot(g.nodes[i].x - x, g.nodes[i].z - z) < r) out.push(i); return out;
}

/** Closest reachable point of the network. Points marked `inner` count as 15 m further away, unless `exact`. */
export function nearestNode(g, x, z, exact = false) {
  let best = -1, bd = Infinity;
  if (g.main.length > 6000) for (const r of [60, 200, 700]) { // a whole city: look close by first. 15 m is what an inner point is held back by
    for (const i of nodesNear(g, x, z, r)) { const n = g.nodes[i], d = Math.hypot(n.x - x, n.z - z) + (n.inner && !exact ? 15 : 0); if (d < bd) { bd = d; best = i; } } if (bd < r) return best;
  }
  bd = Infinity;
  for (const i of g.main) { const n = g.nodes[i], d = n.inner && !exact ? (Math.hypot(n.x - x, n.z - z) + 15) ** 2 : (n.x - x) ** 2 + (n.z - z) ** 2; if (d < bd) { bd = d; best = i; } }
  return best;
}

/** Dijkstra with a small binary heap. Returns { path: [node], length } or null. */
export function route(g, from, to) {
  const dist = new Float64Array(g.nodes.length).fill(Infinity), prev = new Int32Array(g.nodes.length).fill(-1);
  const heap = [[0, from]]; dist[from] = 0;
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1; if (c >= heap.length) break;
        if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++;
        if (heap[c][0] >= last[0]) break;
        heap[i] = heap[c]; i = c;
      }
      heap[i] = last;
    }
    return top;
  };
  const push = (v) => {
    let i = heap.push(v) - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= v[0]) break; heap[i] = heap[p]; i = p; }
    heap[i] = v;
  };
  while (heap.length) {
    const [d, v] = pop();
    if (v === to) break;
    if (d > dist[v]) continue;
    for (const { to: w, e } of g.nodes[v].adj) {
      const nd = d + e.len; if (nd < dist[w]) { dist[w] = nd; prev[w] = v; push([nd, w]); }
    }
  }
  if (dist[to] === Infinity) return null;
  const path = []; for (let v = to; v !== -1; v = prev[v]) path.push(v);
  return { path: path.reverse(), length: dist[to] };
}

/** Replaces the large corners of an outline by arcs of radius r (less where the sides are short). */
export function roundCorners(pts, r) {
  return pts.flatMap((c, i) => {
    const p = pts[(i + pts.length - 1) % pts.length], q = pts[(i + 1) % pts.length], l1 = Math.hypot(p[0] - c[0], p[1] - c[1]), l2 = Math.hypot(q[0] - c[0], q[1] - c[1]), u = [(p[0] - c[0]) / l1, (p[1] - c[1]) / l1], v = [(q[0] - c[0]) / l2, (q[1] - c[1]) / l2], th = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1])));
    if (!(th > 0.5 && th < 2.7)) return [c]; const cut = Math.min(r / Math.tan(th / 2), 0.45 * Math.min(l1, l2)), R = cut * Math.tan(th / 2); if (cut < 2) return [c];
    const m = Math.hypot(u[0] + v[0], u[1] + v[1]), o = [c[0] + (u[0] + v[0]) / m * R / Math.sin(th / 2), c[1] + (u[1] + v[1]) / m * R / Math.sin(th / 2)], a0 = Math.atan2(c[1] + u[1] * cut - o[1], c[0] + u[0] * cut - o[0]); let da = Math.atan2(c[1] + v[1] * cut - o[1], c[0] + v[0] * cut - o[0]) - a0; da = Math.atan2(Math.sin(da), Math.cos(da));
    const n = Math.max(2, Math.ceil(Math.abs(da) / 0.24)); return Array.from({ length: n + 1 }, (_, k) => [o[0] + Math.cos(a0 + da * k / n) * R, o[1] + Math.sin(a0 + da * k / n) * R]);
  });
}

/** Outline pushed outwards by d, with mitred corners. */
export function grow(pts, d) {
  const n = pts.length, s = Math.sign(ringArea(pts)); return pts.map((c, i) => { const p = pts[(i + n - 1) % n], q = pts[(i + 1) % n], a = Math.hypot(c[0] - p[0], c[1] - p[1]) || 1, b = Math.hypot(q[0] - c[0], q[1] - c[1]) || 1, u = [(c[1] - p[1]) / a * s, -(c[0] - p[0]) / a * s], v = [(q[1] - c[1]) / b * s, -(q[0] - c[0]) / b * s], k = Math.max(0.5, 1 + u[0] * v[0] + u[1] * v[1]); return [c[0] + (u[0] + v[0]) * d / k, c[1] + (u[1] + v[1]) * d / k]; });
}

/**
 * Outlines, their building:part pieces and overlapping neighbours often share a wall, and two walls in one plane flicker.
 * Where one wall hides the other completely, the hidden edge is listed in `bare` and not drawn; otherwise the winner moves out by 4 cm.
 * Parts win over outlines, then the higher one wins.
 */
export function separateWalls(list) {
  const grid = new WallGrid(), order = [...list].sort((a, b) => (a.kind === 'part') - (b.kind === 'part') || a.h - b.h || a.id - b.id), at = new Map(order.map((b, i) => [b, i])), rank = new Map(), under = new Map();
  for (const b of order) { const s = Math.sign(ringArea(b.pts)); b.pts.forEach((p, i) => { const q = b.pts[(i + 1) % b.pts.length]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.5) grid.add(...(s > 0 ? [p, q] : [q, p]), b.h, { b, i }); }); }
  for (const e of grid.segs) {
    const L = Math.hypot(e.bx - e.ax, e.bz - e.az), tx = (e.bx - e.ax) / L, tz = (e.bz - e.az) / L, { b, i } = e.owner, cover = [];
    for (const o of grid.near(Math.min(e.ax, e.bx), Math.min(e.az, e.bz), Math.max(e.ax, e.bx), Math.max(e.az, e.bz))) {
      const w = o.owner.b; if (w === b || at.get(w) < at.get(b) || Math.min(w.h, b.h) - Math.max(w.minH, b.minH) < 0.1) continue;
      const off = (x, z) => (x - e.ax) * tz - (z - e.az) * tx, a = (o.ax - e.ax) * tx + (o.az - e.az) * tz, z = (o.bx - e.ax) * tx + (o.bz - e.az) * tz;
      if (z <= a || Math.abs(off(o.ax, o.az)) > 0.035 || Math.abs(off(o.bx, o.bz)) > 0.035) continue; const s0 = Math.max(0, a), s1 = Math.min(L, z); if (s1 - s0 < 0.3) continue;
      if (w.minH <= b.minH + 0.1 && w.h >= b.h - 0.05) cover.push([s0, s1]);
      if (!under.has(w)) under.set(w, new Set()); under.get(w).add(b);
    }
    cover.sort((p, q) => p[0] - q[0]); let end = 0; for (const [p, q] of cover) if (p < end + 0.1) end = Math.max(end, q);
    if (end > L - 0.1) (b.bare ||= new Set()).add(i);
  }
  for (const b of order) { const u = under.get(b); if (!u) continue; const r = Math.min(4, 1 + Math.max(...[...u].map((q) => rank.get(q) || 0))); rank.set(b, r); if ([...u].some((q) => Math.abs(q.h - b.h) < 0.05)) b.h += 0.03 * r; }
  for (const [b, r] of rank) b.pts = grow(b.pts, 0.04 * r);
}

/** Attach detailed 3D parts to their building, and fill in what the map leaves out. */
export function finishBuildings(buildings, parts, looks = {}, extra = {}) {
  const wrong = new Set(extra.mapHeightWrong), lots = new Set(extra.lots);
  for (const p of parts) {
    const c = p.pts.reduce((a, q) => [a[0] + q[0] / p.pts.length, a[1] + q[1] / p.pts.length], [0, 0]);
    const host = buildings.filter((b) => inRing(c[0], c[1], b.pts)).sort((a, b) => a.area - b.area)[0];
    if (!host) continue;
    p.host = host; p.solid ||= !!host.solid; p.landmark = host.landmark; p.stone = host.stone; p.colour ||= host.colour; host.parts.push(p);
  }
  for (const b of buildings) { // the outline is only a placeholder once ground-level parts cover it
    const cover = b.parts.filter((p) => p.minH < 1).reduce((a, p) => a + p.area, 0);
    b.hidden = cover > b.area * 0.85;
  }
  // Unmapped heights: copy a similar-sized building nearby that does have one, instead of a worldwide guess.
  const known = buildings.filter((b) => b.tagged && !b.landmark && b.area > 40);
  if (known.length >= 15) for (const b of buildings) {
    if (b.tagged || b.landmark || b.area < 90 || /^(garage|garages|shed|roof|carport|hut|kiosk)$/.test(b.kind)) continue;
    const like = known.map((k) => [Math.abs(Math.log(k.area / b.area)), k]).sort((x, y) => x[0] - y[0]).slice(0, 7);
    b.h = Math.max(b.minH + 1, like[Math.floor(hash(b.id + 3) * like.length)][1].h);
  }
  // A height seen in photos beats a guess, and beats mapped heights that were checked and found wrong. Map ids are unique worldwide, so other places are untouched.
  for (const b of buildings) if ((!b.tagged || wrong.has(b.id)) && looks[b.id]?.height > 0) b.h = Math.max(b.minH + 1, looks[b.id].height);
  for (const b of buildings) if (extra.rounded?.[b.id]) b.pts = roundCorners(b.pts, extra.rounded[b.id]); // mapped as a plain polygon, but the real corners are round
  for (const b of buildings) if (lots.has(b.id)) b.hidden = b.lot = true; // building sites and gardens: nothing stands there
  // Places of worship mapped only as an outline still get a recognisable (invented) silhouette.
  for (const b of buildings) {
    if (b.parts.length || b.roofShaped || b.ruins || b.area < 60) continue;
    const kind = b.kind === 'mosque' ? 'mosque' : /^(church|cathedral|chapel)$/.test(b.kind) ? 'church' : null;
    if (!kind) continue;
    if (!b.tagged && !(looks[b.id]?.height > 0)) b.h = Math.max(b.h, Math.min(14, 6 + Math.sqrt(b.area) * 0.2));
    const c = b.pts.reduce((a, q) => [a[0] + q[0] / b.pts.length, a[1] + q[1] / b.pts.length], [0, 0]), size = Math.sqrt(b.area);
    const circle = (x, z, r, n = 16) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * Math.PI * 2) * r, z + Math.sin(i / n * Math.PI * 2) * r]);
    const part = (pts, minH, h, roof, roofColour) => parts.push(Object.assign({ id: b.id + parts.length, pts, holes: [], area: Math.abs(ringArea(pts)), h, minH, kind: 'part', roof, colour: b.colour, roofColour, landmark: true, stone: true, host: b, parts: [], invented: true }));
    const corner = b.pts.reduce((a, q) => (Math.hypot(q[0] - c[0], q[1] - c[1]) > Math.hypot(a[0] - c[0], a[1] - c[1]) ? q : a)), d = Math.hypot(corner[0] - c[0], corner[1] - c[1]) || 1;
    const w = Math.min(2.4, size * 0.09), k = (d - w * 1.6) / d, tx = c[0] + (corner[0] - c[0]) * k, tz = c[1] + (corner[1] - c[1]) * k;
    if (kind === 'mosque') {
      const r = size * 0.24; if (inRing(c[0], c[1], b.pts)) part(circle(c[0], c[1], r), b.h, b.h + r * 1.5, { shape: 'dome', rise: r }, null);
      if (inRing(tx, tz, b.pts)) part(circle(tx, tz, w * 0.6, 10), b.h, b.h + Math.min(24, 8 + size * 0.5), { shape: 'cone', rise: w * 2.4 }, null);
    } else {
      b.roof = { shape: 'gabled', rise: Math.min(6, size * 0.25) };
      const s = w * 1.1; if (inRing(tx, tz, b.pts)) part([[tx - s, tz - s], [tx + s, tz - s], [tx + s, tz + s], [tx - s, tz + s]], b.h, b.h + Math.min(18, 7 + size * 0.35), { shape: 'pyramidal', rise: s * 2.4 }, null);
    }
  }
}

export function parseWorld(osm, lat, lon, looks = LOOKS, extra = EXTRA) {
  const P = projector(lat, lon), walls = new WallGrid();
  const buildings = [], parts = [], roads = [], tunnels = [], areas = [], trees = [], rawPlaces = [], osmShops = [];
  const line = (g) => (g || []).filter(Boolean).map(P);
  const inside = (r) => r.some(([x, z]) => Math.hypot(x, z) < WORLD_R + 60);
  for (const e of osm.elements) {
    const t = e.tags || {};
    const type = t.shop || t.amenity || t.tourism || t.leisure || t.historic;
    if (e.type === 'node') {
      const p = P(e);
      if (t.name && (t.shop || t.amenity || t.tourism)) osmShops.push({ name: t['name:en'] || t.name, type: t.shop || t.amenity || t.tourism, shop: !!t.shop, x: p[0], z: p[1] });
      if (t.natural === 'tree') trees.push(p);
      else if (t.name && type) rawPlaces.push({ name: t['name:en'] || t.name, type, x: p[0], z: p[1], known: !!t.wikidata });
      continue;
    }
    let polys;
    if (e.type === 'relation') {
      const get = (role) => stitchRings((e.members || []).filter((m) => m.type === 'way' && (m.role || 'outer') === role).map((m) => line(m.geometry)));
      const holes = get('inner');
      polys = get('outer').map((o) => ({ o, holes: holes.filter((h) => inRing(h[0][0], h[0][1], o)) }));
    } else {
      const pts = line(e.geometry);
      if (ROAD[t.highway] && t.area !== 'yes') {
        if (!inside(pts)) continue;
        const [w0, d] = ROAD[t.highway], drivable = !!d && t.access !== 'no', oneway = t.oneway === 'yes' || t.oneway === '1' || t.junction === 'roundabout', lanes = parseInt(t.lanes) || 0;
        const w = carriageway(t.highway, w0, lanes, oneway), over = { bridge: !!t.bridge && t.bridge !== 'no', layer: parseInt(t.layer) || 0, lanes };
        if (t.tunnel && t.tunnel !== 'no') { if (drivable) tunnels.push({ id: e.id, pts, width: w, kind: t.highway, oneway, name: t.name || '', latin: t['name:en'] || t['name:fr'] || '', ...over }); continue; }
        roads.push({ id: e.id, pts, ids: e.nodes, width: w, drivable, surface: t.surface || '', name: t.name || '', latin: t['name:en'] || t['name:fr'] || '', kind: t.highway, oneway, ...over });
        continue;
      }
      polys = [{ o: pts, holes: [] }];
      if (t.name && type && pts.length) {
        const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]);
        rawPlaces.push({ name: t['name:en'] || t.name, type, x: c[0], z: c[1], known: !!t.wikidata, area: Math.abs(ringArea(pts)) });
        if ((t.shop || t.amenity || t.tourism) && Math.abs(ringArea(pts)) < 2500) osmShops.push({ name: t['name:en'] || t.name, type: t.shop || t.amenity || t.tourism, shop: !!t.shop, x: c[0], z: c[1] });
      }
    }
    const kind = t.building && t.building !== 'no' ? 'building' : t['building:part'] && t['building:part'] !== 'no' ? 'part' : t.natural === 'water' ? 'water' : t.natural === 'beach' || t.natural === 'sand' ? 'sand'
      : /^(brownfield|construction)$/.test(t.landuse) ? 'dirt' : t.amenity === 'parking' && (t.parking || 'surface') === 'surface' ? 'parking' : t.highway === 'pedestrian' || (t.place === 'square' && !t.leisure && !t.landuse) ? 'plaza'
      : t.landuse === 'cemetery' ? 'cemetery' : t.leisure === 'pitch' ? 'pitch' : t.landuse === 'forest' || t.natural === 'wood' ? 'wood' : t.leisure || t.landuse || t.natural === 'scrub' ? 'grass' : null;
    if (!kind) continue;
    for (const { o, holes } of polys) {
      const pts = cleanRing(o), hs = holes.map(cleanRing).filter((h) => h.length > 2);
      if (pts.length < 3 || !inside(pts)) continue;
      const area = Math.abs(ringArea(pts));
      if (area < 6) continue;
      if (kind !== 'building' && kind !== 'part') { areas.push({ kind, pts, holes: hs, area }); continue; }
      if (t.location === 'underground' || t.layer < 0) continue;
      const tagged = parseFloat(t.height) > 1.5 || parseFloat(t['building:levels']) > 0;
      const minH = parseFloat(t.min_height) || 3.2 * (parseFloat(t['building:min_level']) || 0), h = Math.max(buildingHeight(t, area, e.id), minH + 1);
      const wide = 4 * area / pts.reduce((a, p, i) => a + Math.hypot(p[0] - pts[(i + 1) % pts.length][0], p[1] - pts[(i + 1) % pts.length][1]), 0), body = h - minH, made = /^(column|obelisk|tower|chimney|ventilation_shaft|silo|storage_tank|water_tower|mast|lighthouse|cross|cooling_tower)$/.test(t.man_made);
      // Nobody lives in these: monuments, statues, shafts, and pieces far taller than wide.
      const solid = made || (area < 400 && (/^(memorial|monument|column|obelisk)$/.test(t.historic) || !!t.memorial || (!!t.artwork_type && t.artwork_type !== 'architecture'))) || (kind === 'part' && wide < 4.2 && body > wide * 4.5);
      const b = { id: e.id, pts, holes: hs, solid, wide, area, h, minH, tagged, kind: t.building || 'part', name: t.name || '', roof: roofOf(t, pts, h, minH),
        roofShaped: !!t['roof:shape'], ruins: !!t.ruins, colour: colour(t['building:colour']), roofColour: colour(t['roof:colour']), stone: LANDMARK.test(t.building), landmark: LANDMARK.test(t.building) || (!!t.building && !!t.wikidata), parts: [] };
      (kind === 'part' ? parts : buildings).push(b);
    }
  }
  finishBuildings(buildings, parts, looks, extra);
  separateWalls([...buildings.filter((q) => !q.hidden), ...parts]);
  for (const b of [...buildings.filter((q) => !q.hidden), ...parts]) if (b.minH < 3 && b.kind !== 'roof') for (const r of [b.pts, ...b.holes]) walls.addRing(r, b.h, b);
  areas.sort((a, b) => b.area - a.area); // small shapes draw over large ones
  const graph = buildGraph(roads, walls);
  if (graph.main.length < 10) throw new Error('There are not enough mapped roads here to play. Try a nearby town or street.');

  // The home building: the one containing the address, else the closest wall within 40 m.
  let home = buildings.find((b) => inRing(0, 0, b.pts)) || null;
  if (!home) {
    let bd = 40;
    for (const s of walls.near(-40, -40, 40, 40)) {
      const dx = s.bx - s.ax, dz = s.bz - s.az, u = Math.max(0, Math.min(1, -(s.ax * dx + s.az * dz) / (dx * dx + dz * dz || 1)));
      const d = Math.hypot(s.ax + dx * u, s.az + dz * u); if (d < bd) { bd = d; home = s.owner.host || s.owner; }
    }
  }
  markInner(graph, roads);
  const spawn = nearestNode(graph, 0, 0, true);

  // Places a mission can use: named, unique, and close to a reachable road.
  const seen = new Set(), places = [];
  const dull = /^(parking|bench|atm|bicycle_parking|waste_basket|toilets|vending_machine|parking_space|charging_station|recycling)$/;
  const add = (name, type, x, z, big) => {
    if (seen.has(name) || Math.hypot(x, z) > WORLD_R - 40) return;
    const n = nearestNode(graph, x, z, true), nd = graph.nodes[n];
    if (Math.hypot(nd.x - x, nd.z - z) > (big ? 130 : 60)) return;
    const r = route(graph, spawn, n); if (!r || r.length < 60) return;
    seen.add(name); places.push({ id: places.length + 1, name, type, x, z, node: n, metres: Math.round(r.length), landmark: !!big, mission: !solemn(type, name) });
  };
  const ranked = rawPlaces.filter((p) => !dull.test(p.type)).sort((a, b) => hash(a.name.length * 977 + a.x * 13) - hash(b.name.length * 977 + b.x * 13));
  // The best-known, biggest places come first, so landmarks always get their sign.
  for (const p of ranked.filter((q) => q.known).sort((a, b) => (b.area || 0) - (a.area || 0)).slice(0, 12)) add(p.name, p.type, p.x, p.z, true);
  for (const p of ranked) { if (places.length >= 36) break; add(p.name, p.type, p.x, p.z); }
  if (places.filter((p) => p.mission).length < 6) for (const r of roads) { // quiet areas: use street names instead
    if (places.length >= 18) break;
    if (!r.name || !r.drivable) continue;
    const m = r.pts[r.pts.length >> 1]; add(r.name, 'street', m[0], m[1]);
  }
  return { lat, lon, toLocal: (la, lo) => P({ lat: la, lon: lo }), osmShops, buildings, parts, roads, tunnels, areas, trees, walls, graph, home, spawn, places };
}
