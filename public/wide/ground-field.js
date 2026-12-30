// The numbers behind the streets of one square: distance to the kerb, to walls and to the water's edge, on downtown's 1.5 m grid.
// Neighbouring squares must agree to the last digit along their border, or cracks open. So everything here comes from data that covers
// the whole city (roads, the far view's outlines, the coast) or from areas that every square they touch knows, never from "what is loaded now".
import { WallGrid } from '../world.js';
import { here } from '../cities/here.js';
import { streets, shore } from '../cities/gulf.js';
import { styles, FAST, PAVERS, STAIRS, TURNED } from './ground-street.js';

export const CELL = 1.5, SPAN = 160, M = 16, N = SPAN + 1 + 2 * M, DIP = 0.11; // M nodes beyond each border, so that blurring and trimming see the same there
const BIG = 100, key = (i, j) => (i + 500) * 1000 + j + 500;
/** Roads drawn as part of the ground. Bridges and tunnels belong to decks.js. */
export const flat = (r) => !r.bridge && !r.tunnel;
export const cobbled = (r) => /sett|cobble|paving_stones/.test(r.surface);

/** The race track of the Hippodrome is mapped as a pitch with the lawn inside it on top. */
export const track = (a) => a.kind === 'pitch' && !!streets().ground.track?.test(a.name);
/** 0 to 1: is this stretch of shore a beach? `beaches` of the city's shore, the same stretches as kindAt() in sea-shore.js: [x from, x to, z from, z to], fading out at their ends. */
export const sandy = (x, z) => { let m = 0; for (const [a, b, c, d] of shore().beaches) m = Math.max(m, Math.min(x - a, b - x, z - c, d - z) / 14); return Math.min(1, m); };
const beach = (x, z, s) => shore().beaches.some(([a, b, c, d]) => x < b && x + s > a && z < d && z + s > c);

/** Whole-city lookups, made once. */
export class Town {
  constructor(wide) {
    const c = wide.city; this.c = c; this.wide = wide; this.style = styles(c.districts || []);
    this.roads = new WallGrid(80); this.all = new WallGrid(80); for (const r of c.roads) for (let i = 1; i < r.pts.length; i++) { if (flat(r)) this.roads.add(r.pts[i - 1], r.pts[i], r.width / 2, r); this.all.add(r.pts[i - 1], r.pts[i], 0, r); }
    this.coast = new WallGrid(60); for (const l of c.coast) for (let i = 1; i < l.length; i++) this.coast.add(l[i - 1], l[i], 0, null);
    const a = this.outline = c.far, n = a[0]; this.far = new Map(); let at = 1 + n * 3; for (let k = 0; k < n; k++) { this.far.set(key(a[1 + k * 3], a[2 + k * 3]), [at, a[3 + k * 3]]); for (let q = 0; q < a[3 + k * 3]; q++) at += 4 + a[at + 3] * 2; }
    // The height grid falls to the sea bed in steps of 12 m. Land keeps its height up to the real shore line instead, where a quay wall or a beach ends it.
    const H = c.heights, W = c.gw, D = c.gd, B = this.base = new Float32Array(H.length), wet = new Uint8Array(H.length); for (let k = 0; k < H.length; k++) { B[k] = H[k] / 10; if (H[k] <= -25) wet[k] = 1; }
    for (let p = 0; p < 3; p++) { const set = []; for (let j = 1; j < D - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; if (!wet[k]) continue; let s = 0, m = 0; for (const o of [-1, 1, -W, W, -W - 1, 1 - W, W - 1, W + 1]) if (!wet[k + o]) { s += B[k + o]; m++; } if (m) set.push(k, s / m); } for (let q = 0; q < set.length; q += 2) { B[set[q]] = set[q + 1]; wet[set[q]] = 0; } }
  }
  /** Pieces of road [ax, az, bx, bz, half width] that decks.js carries at about the height of the ground. `on` is set by ground.js. */
  *decked(x0, z0, x1, z1) {
    if (!this.on) return; for (const s of this.all.near(x0, z0, x1, z1)) { const r = s.owner, dx = s.bx - s.ax, dz = s.bz - s.az, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 8)); if (s.bx < x0 && s.ax < x0 || s.bx > x1 && s.ax > x1 || s.bz < z0 && s.az < z0 || s.bz > z1 && s.az > z1) continue;
      for (let k = 0; k < n; k++) { const x = s.ax + dx * (k + 0.5) / n, z = s.az + dz * (k + 0.5) / n, y = this.on(r, x, z); if (y !== null && Math.abs(y + DIP - this.wide.terrain.at(x, z)) < 1.5) yield [s.ax + dx * k / n, s.az + dz * k / n, s.ax + dx * (k + 1) / n, s.az + dz * (k + 1) / n, r.width / 2]; } }
  }
  /** Height of the pavement level, without kerbs. */
  height(x, z) {
    const c = this.c, u = (x - c.x0) / c.grid, v = (z - c.z0) / c.grid, i = Math.max(0, Math.min(c.gw - 2, Math.floor(u))), j = Math.max(0, Math.min(c.gd - 2, Math.floor(v))), s = Math.max(0, Math.min(1, u - i)), t = Math.max(0, Math.min(1, v - j)), B = this.base, k = j * c.gw + i;
    return (B[k] * (1 - s) + B[k + 1] * s) * (1 - t) + (B[k + c.gw] * (1 - s) + B[k + c.gw + 1] * s) * t;
  }
  /** Walls of all buildings that reach the ground near a square, as [x, z] outlines. */
  *outlines(i0, j0, x0, z0, x1, z1) {
    const a = this.outline; for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) {
      const f = this.far.get(key(i, j)); if (!f) continue; let at = f[0]; for (let q = 0; q < f[1]; q++) {
        const y0 = a[at + 1] / 2, e = a[at + 3]; at += 4; let ax = 1e9, az = 1e9, bx = -1e9, bz = -1e9; const r = []; for (let v = 0; v < e; v++) { const x = a[at++] / 2, z = a[at++] / 2; r.push([x, z]); if (x < ax) ax = x; if (x > bx) bx = x; if (z < az) az = z; if (z > bz) bz = z; }
        if (y0 < 3 && bx > x0 && ax < x1 && bz > z0 && az < z1) yield r;
      }
    }
  }
}

/** Everything a square's ground is drawn from. A generator: it hands back control every couple of milliseconds. */
export class Field {
  constructor(t) { this.x0 = t.x - M * CELL; this.z0 = t.z - M * CELL; this.d = null; this.water = null; this.extra = null; }
  read(a, x, z) {
    const u = Math.min(N - 1.001, Math.max(0, (x - this.x0) / CELL)), v = Math.min(N - 1.001, Math.max(0, (z - this.z0) / CELL)), i = u | 0, j = v | 0, s = u - i, t = v - j, k = j * N + i;
    return (a[k] * (1 - s) + a[k + 1] * s) * (1 - t) + (a[k + N] * (1 - s) + a[k + N + 1] * s) * t;
  }
  flag(a, x, z) { return a[Math.max(0, Math.min(N - 1, Math.round((z - this.z0) / CELL))) * N + Math.max(0, Math.min(N - 1, Math.round((x - this.x0) / CELL)))]; }
  sd(x, z) { return this.read(this.d, x, z); }
  stamp(ax, az, bx, bz, reach, f) { // visits grid nodes within `reach` of a line; returns how many were looked at
    const X = this.x0, Z = this.z0, i0 = Math.max(0, Math.ceil((Math.min(ax, bx) - reach - X) / CELL)), i1 = Math.min(N - 1, Math.floor((Math.max(ax, bx) + reach - X) / CELL)), j0 = Math.max(0, Math.ceil((Math.min(az, bz) - reach - Z) / CELL)), j1 = Math.min(N - 1, Math.floor((Math.max(az, bz) + reach - Z) / CELL)); if (i1 < i0 || j1 < j0) return 0;
    const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, R = reach * reach;
    for (let j = j0; j <= j1; j++) { const pz = j * CELL + Z - az; for (let i = i0; i <= i1; i++) { const px = i * CELL + X - ax, t = Math.max(0, Math.min(1, (px * dx + pz * dz) / L)), ex = px - dx * t, ez = pz - dz * t, q = ex * ex + ez * ez; if (q < R) f(j * N + i, Math.sqrt(q), px, pz); } }
    return (i1 - i0 + 1) * (j1 - j0 + 1);
  }
  /** Signed distance to outlines (negative inside), merged into `out` where it is smaller. True beyond `reach` only in sign. */
  *shape(out, rings, reach) {
    const e = this.tmp ||= new Float32Array(N * N); e.fill(reach); let w = 0;
    for (const r of rings) for (let q = 0; q < r.length; q++) { const a = r[q], b = r[(q + 1) % r.length]; w += this.stamp(a[0], a[1], b[0], b[1], reach, (k, v) => { if (v < e[k]) e[k] = v; }) + 4; if (w > 60000) { w = 0; yield; } }
    const xs = []; for (let j = 0; j < N; j++) { const z = this.z0 + j * CELL + 1e-4; xs.length = 0; for (const r of rings) for (let q = 0, p = r.length - 1; q < r.length; p = q++) { const a = r[p], b = r[q]; if ((a[1] > z) !== (b[1] > z)) xs.push(a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])); } xs.sort((a, b) => a - b); for (let q = 0; q + 1 < xs.length; q += 2) for (let i = Math.max(0, Math.ceil((xs[q] - this.x0) / CELL)); i < N && i * CELL + this.x0 < xs[q + 1]; i++) e[j * N + i] *= -1; }
    for (let k = 0; k < e.length; k++) if (e[k] < out[k]) out[k] = e[k]; yield;
  }
  *build(t, town, green, turn, dir, core) {
    const n = N * N, X = this.x0, Z = this.z0, S = (N - 1) * CELL, d = this.d ||= new Float32Array(n), F = (v) => new Float32Array(n).fill(v), wall = F(14), main = F(9), lot = F(9), tar = F(6), set = F(6), mid = F(9), near = F(45), own = F(6), alley = F(9); d.fill(6); let w = 0;
    const c0 = 127.5 + 127 * Math.cos(turn), s0 = 127.5 + 127 * Math.sin(turn); for (let k = 0; k < n; k++) { dir[k * 4] = c0; dir[k * 4 + 1] = s0; dir[k * 4 + 2] = 38; dir[k * 4 + 3] = 4; } yield;
    for (const r of town.outlines(t.i, t.j, X - 14, Z - 14, X + S + 14, Z + S + 14)) { for (let q = 0; q < r.length; q++) { const a = r[q], b = r[(q + 1) % r.length]; w += this.stamp(a[0], a[1], b[0], b[1], 14, (k, v) => { if (v < wall[k]) wall[k] = v; }) + 9; } if (w > 90000) { w = 0; yield; } }
    yield; this.segs = [...town.roads.near(X - 48, Z - 48, X + S + 48, Z + S + 48)];
    for (const s of this.segs) {
      const r = s.owner; if (!r.drivable) continue; const h = r.width / 2, sv = r.kind === 'service', mine = cobbled(r) ? set : tar, dx = s.bx - s.ax, dz = s.bz - s.az;
      if (!sv && Math.hypot(dx, dz) > 1) { // paving turns with the nearest street, exactly as downtown
        const way = Math.atan2(dz, dx), look = town.style(r); let a = way * 4 - turn * 4; a = Math.atan2(Math.sin(a), Math.cos(a)) / 4; a = Math.abs(a) < 0.03 ? turn : turn + a; const c = 127.5 + 127 * Math.cos(a), q0 = 127.5 + 127 * Math.sin(a), bits = look[1] | (Math.abs(Math.cos(way - a)) < 0.7 ? TURNED : 0);
        w += this.stamp(s.ax, s.az, s.bx, s.bz, 40, (k, q) => { if (q - h < near[k]) { near[k] = q - h; dir[k * 4] = c; dir[k * 4 + 1] = q0; dir[k * 4 + 2] = look[0]; dir[k * 4 + 3] = bits; } });
      }
      w += this.stamp(s.ax, s.az, s.bx, s.bz, h + 9, (k, q) => { const e = q - h; if (e < mine[k]) mine[k] = e; if (q < mid[k]) mid[k] = q; if (e < d[k]) d[k] = e; if (!sv && e < main[k]) main[k] = e; if (!sv && r.width < 5.3 && e < alley[k]) alley[k] = e; if (sv && e - 5.4 < lot[k]) lot[k] = e - 5.4; });
      if (w > 60000) { w = 0; yield; }
    }
    yield; this.raw = d.slice(); // before anything narrows the roads
    yield* this.special(dir);  const { median, middle, fast } = this; for (let k = 0; k < n; k++) if (median[k]) lot[k] = 9;
    for (let k = 0; k < n; k++) if (alley[k] < 3 && alley[k] <= d[k] && alley[k] + wall[k] < 1.9) d[k] = -wall[k] - 0.5; // lanes between houses have no pavement: the road runs up to the walls
      else if (d[k] < 1) d[k] = Math.max(d[k], Math.min(1.5 - wall[k], mid[k] - 2.4)); // streets tight against walls keep a narrow pavement
    const inner = (k) => { const i = k % N - M, j = (k / N | 0) - M; return i > 6 && j > 6 && i < SPAN - 6 && j < SPAN - 6; }; // a lawn or car park that ends just short of the border is unknown next door, so it must not change the kerbs there
    const open = new Uint8Array(n); for (let k = 0; k < n; k++) if (lot[k] < 9) { const e = Math.max(lot[k], 3.6 - wall[k], 2.6 - main[k], inner(k) && green(k) ? 3 : -9); if (lot[k] < 0.5 && main[k] > 1.5) open[k] = 1; if (e < d[k]) d[k] = e; } // service lanes in the open are car parks
    yield; const bays = t.areas.filter((a) => a.kind === 'parking'); if (bays.length) { const p = F(6); for (const a of bays) { const one = F(6); yield* this.shape(one, [a.pts, ...a.holes], 6); const xs = a.pts.map((v) => v[0]), zs = a.pts.map((v) => v[1]), W = Math.min(...xs) > t.x, E = Math.max(...xs) < t.x + t.size, A = Math.min(...zs) > t.z, B = Math.max(...zs) < t.z + t.size; for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) { const l = (i - M) * CELL, u = (j - M) * CELL, e = Math.min(W ? l : 99, E ? 240 - l : 99, A ? u : 99, B ? 240 - u : 99), v = one[k] + Math.max(0, 10 - e) * 2; if (v < p[k]) p[k] = v; } yield; } for (let k = 0; k < n; k++) if (p[k] < 1) { const e = Math.max(p[k] + 0.4, 2 - wall[k]); if (e < d[k]) d[k] = e; if (e < 0 && main[k] > 1) open[k] = 1; } }
    yield; // thin slivers of pavement become road; strips along walls stay
    const trim = (T0) => { const cut = []; for (let j = 4; j < N - 4; j++) for (let i = 4; i < N - 4; i++) { const k = j * N + i, T = T0 > 0.9 && fast[k] ? 1.8 : T0; if (d[k] <= -0.3 || d[k] >= T || wall[k] < 2.4 || median[k]) continue; let keep = false; for (let b = -1; b <= 1 && !keep; b++) for (let a = -1; a <= 1; a++) if (d[k + b * N + a] >= T) { keep = true; break; } if (!keep) cut.push(k); } for (const k of cut) d[k] = Math.min(-0.5, -Math.abs(d[k])); };
    trim(1); yield;
    const v = own; for (let p = 0; p < 5; p++) { // a light blur rounds the corners
      if (p === 4) trim(0.6);
      for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) v[k] = (d[k - (i > 0)] + 2 * d[k] + d[k + (i < N - 1)]) / 4;
      for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) d[k] = (v[k - (j > 0 ? N : 0)] + 2 * v[k] + v[k + (j < N - 1 ? N : 0)]) / 4;
    } yield;
    for (let k = 0; k < n; k++) if (alley[k] < 1.5) d[k] = Math.min(d[k], alley[k] + wall[k] < 1.9 ? -wall[k] - 0.5 : alley[k]); // the blur would close lanes of 3 m
    for (let k = 0; k < n; k++) if (middle[k] > -2) d[k] = middle[k]; this.middle = null; // the true distance on both sides of a divider's kerb, or the kerb would zigzag along the grid
    if (core) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { // meet downtown's kerbs exactly: carry the difference at its edge a few metres outwards
      const x = X + i * CELL, z = Z + j * CELL, cx = Math.max(-720, Math.min(720, x)), cz = Math.max(-720, Math.min(720, z)), o = Math.max(Math.abs(x - cx), Math.abs(z - cz)), k = j * N + i; if (o >= 9 || (!o && Math.abs(x) < 720 && Math.abs(z) < 720)) continue;
      const e = Math.round((cz + 720) / 1.5) * 961 + Math.round((cx + 720) / 1.5), I = (cz - Z) / CELL * N + (cx - X) / CELL; if (cx < X || cz < Z || cx > X + S || cz > Z + S) continue; (core.fix ||= []).push(k, core.d(e) - d[I], 1 - o / 9); }
    if (core?.fix) { const f = core.fix; for (let q = 0; q < f.length; q += 3) d[f[q]] += f[q + 1] * f[q + 2]; core.fix = null; }
    yield; this.wall = wall; this.kind = new Uint8Array(n); this.open = open; for (let k = 0; k < n; k++) if (median[k]) open[k] = 1; else if (d[k] > 0.3) open[k] = 0; for (let k = 0; k < n; k++) this.kind[k] = 255 * Math.min(1, Math.max(0, 0.5 + (tar[k] - Math.max(0, set[k])) * 0.25)); // asphalt wins where both meet
    yield* this.level(town); yield* this.shore(t, town);
  }
  /** Dividers between the two halves of an avenue (`median`, kept however narrow they are mapped), ground beside a motorway (`fast`: no pavement), and which stones a street is paved with. */
  *special(dir) {
    const n = N * N, F = (v) => new Float32Array(n).fill(v), e1 = F(9), e2 = F(9), fx = F(0), fz = F(0), ux = F(0), uz = F(0), mw = F(9), ot = F(9), pv = F(9), st = F(9), median = this.median = new Uint8Array(n), middle = this.middle = F(-9), fast = this.fast = new Uint8Array(n); let w = 0;
    const half = this.segs.filter((s) => s.owner.oneway && /^(motorway|trunk|primary|secondary|tertiary)$/.test(s.owner.kind)), dirs = half.map((s) => { const L = Math.hypot(s.bx - s.ax, s.bz - s.az) || 1; return [(s.bx - s.ax) / L, (s.bz - s.az) / L]; });
    for (const s of this.segs) { const r = s.owner; if (!r.drivable) continue; const h = r.width / 2, a = /^motorway/.test(r.kind) ? mw : ot, b = cobbled(r) ? (/paving/.test(r.surface) ? pv : st) : null; w += this.stamp(s.ax, s.az, s.bx, s.bz, h + 9, (k, q) => { const e = q - h; if (e < a[k]) a[k] = e; if (b && e < b[k]) b[k] = e; }); if (w > 60000) { w = 0; yield; } }
    for (const s of this.segs) if (s.owner.kind === 'steps') w += this.stamp(s.ax, s.az, s.bx, s.bz, s.h + 1.6, (k) => { dir[k * 4 + 3] |= STAIRS; });
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < half.length; i++) {
      const s = half[i], [dx, dz] = dirs[i], h = s.h; w += this.stamp(s.ax, s.az, s.bx, s.bz, h + 9, (k, q, px, pz) => {
        const e = q - h, side = dx * pz - dz * px > 0 ? 1 : -1, nx = -dz * side, nz = dx * side; if (!pass) { if (e < e1[k]) { e1[k] = e; fx[k] = nx; fz[k] = nz; ux[k] = dx; uz[k] = dz; } } else if (e < e2[k] && nx * fx[k] + nz * fz[k] < -0.8 && dx * ux[k] + dz * uz[k] < -0.8) e2[k] = e;
      }); if (w > 60000) { w = 0; yield; }
    }
    for (let k = 0; k < n; k++) {
      if (pv[k] < st[k]) dir[k * 4 + 3] |= PAVERS; if (mw[k] < 9 && mw[k] <= ot[k]) { fast[k] = 1; dir[k * 4 + 3] |= FAST; }
      const gap = e1[k] + e2[k]; if (e2[k] >= 9 || gap < 0.3 || gap > 16) continue; const e = Math.min(e1[k], e2[k]), wide = Math.max(0, 1.5 - gap / 2), v = this.raw[k] < e - 0.05 ? this.raw[k] : e + wide; if (v > -2) middle[k] = v; if (v > 0) median[k] = 1; // at least 3 m wide, or the 1.5 m grid would lose it
    } yield;
  }
  /** Streets lie level across: the ground beside a road's middle takes the middle's height, over the carriageway and the pavement, and eases back into the slope behind them.
   *  A crossfall of 1 in 40 is left alone, as on real streets, which also keeps most of the ground exactly on the coarse grid. Near bridge ends the slope stays, because decks lean with it. */
  *level(town) {
    const n = N * N, X = this.x0, Z = this.z0, sum = new Float32Array(n), ws = new Float32Array(n), top = new Float32Array(n), H = new Float32Array(n).fill(NaN), sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); }; let w = 0; this.extra = null;
    for (const s of this.segs) {
      if (!s.owner.drivable) continue; const dx = s.bx - s.ax, dz = s.bz - s.az, L = dx * dx + dz * dz; if (L < 0.01) continue; const h = s.owner.width / 2;
      w += 3 * this.stamp(s.ax, s.az, s.bx, s.bz, h + 9.5, (k, q, px, pz) => {
        const F = 1 - sm((q - h - 2.5) / 7); if (F < 1e-4) return; const u = Math.max(0, Math.min(1, (px * dx + pz * dz) / L)); if (H[k] !== H[k]) H[k] = town.height(px + s.ax, pz + s.az);
        let e = town.height(s.ax + dx * u, s.az + dz * u) - H[k]; e -= Math.max(-0.025 * q, Math.min(0.025 * q, e)); const v = F / (q * q / (h * h) + 0.02); sum[k] += v * e; ws[k] += v; if (F > top[k]) top[k] = F;
      }); if (w > 50000) { w = 0; yield; }
    }
    yield; for (const s of town.decked(X - 30, Z - 30, X + (N - 1) * CELL + 30, Z + (N - 1) * CELL + 30)) { w += this.stamp(s[0], s[1], s[2], s[3], s[4] + 14, (k, q) => { top[k] = Math.min(top[k], sm((q - s[4] - 2) / 12)); }); if (w > 60000) { w = 0; yield; } }
    let any = false; for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) { if (!ws[k]) continue; const o = Math.max(Math.abs(X + i * CELL), Math.abs(Z + j * CELL)) - here.place.core; let e = sum[k] / ws[k] * top[k] * (here.place.core ? Math.max(0, Math.min(1, o / 12)) : 1); if (Math.abs(e) < 0.004) e = 0; sum[k] = e; if (e) any = true; }
    if (any) this.extra = sum; yield;
  }
  /** `water`: metres to the water's edge, positive on land; null on a square without water. `extra`: beaches slope down to the sea. */
  *shore(t, town) {
    const n = N * N, X = this.x0, Z = this.z0, S = (N - 1) * CELL, T = town.wide.terrain; this.water = null;
    const pools = t.areas.filter((a) => a.kind === 'water'), coast = [...town.coast.near(X - 24, Z - 24, X + S + 24, Z + S + 24)]; let sea = coast.length > 0; for (let j = 0; j < N && !sea; j += 8) for (let i = 0; i < N; i += 8) if (T.sea(X + i * CELL, Z + j * CELL)) { sea = true; break; }
    if (!sea && !pools.length) return; const W = new Float32Array(n).fill(24), side = new Float32Array(n); let w = 0;
    if (sea) {
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (T.sea(X + i * CELL, Z + j * CELL)) side[j * N + i] = -1; else side[j * N + i] = 1; yield;
      const best = new Float32Array(n); for (const s of coast) { const dx = s.bx - s.ax, dz = s.bz - s.az, L = Math.hypot(dx, dz) || 1; w += this.stamp(s.ax, s.az, s.bx, s.bz, 23, (k, q, px, pz) => { const c = (dx * pz - dz * px) / L; if (q < W[k] - 1e-3 || (q < W[k] + 1e-3 && Math.abs(c) > best[k])) { W[k] = Math.min(W[k], q); best[k] = Math.abs(c); side[k] = c < 0 ? 1 : -1; } }); if (w > 60000) { w = 0; yield; } } // land lies to the left of a mapped coast
      for (let k = 0; k < n; k++) W[k] *= side[k]; yield;
      if (coast.length && beach(X, Z, (N - 1) * CELL)) { // sand runs on past the mapped line: level with the sea 15 m out, where sea-water.js starts to draw, and on below it to 24 m
        const E = this.extra ||= new Float32Array(n), sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
        for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) { const x = X + i * CELL, z = Z + j * CELL, b = sandy(x, z), v = W[k]; if (!b) continue; if (v < 22) { const e = E[k]; E[k] = e + ((v > -15 ? 0.055 : 0.1) * (v + 15) - town.height(x, z) - e) * b * (1 - sm((v - 2) / 20)) * Math.min(1, Math.max(0, this.raw[k] / 3)); } W[k] = v + 24 * b; } yield;
      }
    }
    if (pools.length) { const p = new Float32Array(n).fill(24); for (const a of pools) yield* this.shape(p, [a.pts, ...a.holes], 8); for (let k = 0; k < n; k++) if (p[k] < W[k]) W[k] = p[k]; }
    for (let k = 0; k < n; k++) W[k] = Math.max(W[k], Math.min(4, 1.6 - this.raw[k])); this.water = W; // a road that is not a bridge always has ground under it
  }
}
