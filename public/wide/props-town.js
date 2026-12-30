// What stands where in the whole city, for placing street furniture: tarmac, junctions, houses and the seaside.
// It is made once from the city-wide files and never from the squares that happen to be loaded, so that a square looks the same whichever way you come to it.
import { streets } from '../cities/gulf.js';
import { inRing } from '../world.js';
const CELL = 24, REACH = 6, key = (i, j) => (i + 2000) * 4001 + j + 2000, at = (v) => Math.floor(v / CELL);
const BIG = /^(trunk|primary|secondary|tertiary)$/;

/** Which things lie in which cell, in two flat lists: the things of cell k are list[from[k]] up to list[from[k + 1]]. A Map of small arrays would take ten times the memory. */
class Bins {
  /** `each(put)` names every thing's box in the same order each time it is called: once to count, once to fill in. */
  constructor(i0, j0, ni, nj, each) {
    this.i0 = i0; this.j0 = j0; this.ni = ni; this.nj = nj; const from = this.from = new Uint32Array(ni * nj + 1);
    const walk = (f) => each((x0, z0, x1, z1, v) => { for (let i = Math.max(0, at(x0) - i0), a = Math.min(ni - 1, at(x1) - i0); i <= a; i++) for (let j = Math.max(0, at(z0) - j0), b = Math.min(nj - 1, at(z1) - j0); j <= b; j++) f(i * nj + j, v); });
    walk((k) => { from[k + 1]++; }); for (let k = 1; k < from.length; k++) from[k] += from[k - 1]; const next = from.slice(), list = this.list = new Uint32Array(from[ni * nj]); walk((k, v) => { list[next[k]++] = v; });
  }
  /** Number of the cell a spot is in, or -1 outside the map. */
  cell(x, z) { const i = at(x) - this.i0, j = at(z) - this.j0; return i < 0 || j < 0 || i >= this.ni || j >= this.nj ? -1 : i * this.nj + j; }
}

export class Town {
  constructor(wide) {
    const city = wide.city, roads = city.roads; this.wide = wide; this.roads = roads; this.mains = new Set(); let n = 0, m = 0; for (const r of roads) if (!r.tunnel) { n += r.pts.length - 1; m += r.pts.length; }
    // Every piece of road: its two ends in tenths of a metre, as in the file, so nothing is lost, and the number of its road.
    const E = this.ends = new Int32Array(n * 4), R = this.of = new Uint16Array(n), ids = new Map(), arms = new Uint8Array(m), jx = new Float64Array(m), jz = new Float64Array(m), jw = new Float32Array(m); let s = 0, x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    if (roads.length > 65535) throw new Error('props: too many roads for 16 bits');
    roads.forEach((r, k) => {
      if (r.tunnel) return; const P = r.pts, last = P.length - 1; for (let i = 1; i <= last; i++, s++) { const a = P[i - 1], b = P[i]; E[s * 4] = Math.round(a[0] * 10); E[s * 4 + 1] = Math.round(a[1] * 10); E[s * 4 + 2] = Math.round(b[0] * 10); E[s * 4 + 3] = Math.round(b[1] * 10); R[s] = k; }
      for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
      if (!r.drivable) return; for (let i = 0; i <= last; i++) { let q = ids.get(r.ids[i]); if (q === undefined) { ids.set(r.ids[i], q = ids.size); jx[q] = P[i][0]; jz[q] = P[i][1]; } arms[q] += i > 0 && i < last ? 2 : 1; jw[q] = Math.max(jw[q], r.width / 2); }
      if (BIG.test(r.kind)) for (let i = 1; i <= last; i++) { const a = P[i - 1], b = P[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 12) || 1; for (let k = 0; k <= n; k++) this.mains.add(key(Math.floor((a[0] + (b[0] - a[0]) * k / n) / 12), Math.floor((a[1] + (b[1] - a[1]) * k / n) / 12))); }
    });
    const mouths = []; for (let q = 0; q < ids.size; q++) if (arms[q] > 2) mouths.push(jx[q], jz[q], jw[q]); this.mouths = new Float64Array(mouths); // x, z and half the widest road of every junction
    const i0 = at(x0) - 2, j0 = at(z0) - 2, box = [i0, j0, at(x1) - i0 + 3, at(z1) - j0 + 3], pieces = (drivable, more) => (put) => { for (let q = 0; q < n; q++) { const r = roads[R[q]]; if (r.drivable !== drivable) continue; const pad = r.width / 2 + more, e = q * 4, ax = E[e] / 10, az = E[e + 1] / 10, bx = E[e + 2] / 10, bz = E[e + 3] / 10; put(Math.min(ax, bx) - pad, Math.min(az, bz) - pad, Math.max(ax, bx) + pad, Math.max(az, bz) + pad, q); } };
    this.cells = new Bins(...box, pieces(true, REACH)); this.paths = new Bins(...box, pieces(false, 1.5)); const J = this.mouths; this.joints = new Bins(...box, (put) => { for (let q = 0; q < J.length; q += 3) put(J[q] - 22, J[q + 1] - 22, J[q] + 22, J[q + 1] + 22, q); });
    const a = city.far; this.far = a; // every building of the city, in half metres
    this.homes = new Bins(...box, (put) => { const n = a[0]; let o = 1 + n * 3; for (let k = 0; k < n; k++) for (let q = 0; q < a[3 + k * 3]; q++) { const y0 = a[o + 1], e = a[o + 3], from = o; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; o += 4; for (let v = 0; v < e; v++, o += 2) { x0 = Math.min(x0, a[o]); x1 = Math.max(x1, a[o]); z0 = Math.min(z0, a[o + 1]); z1 = Math.max(z1, a[o + 1]); } if (y0 < 6) put(x0 / 2 - 5, z0 / 2 - 5, x1 / 2 + 5, z1 / 2 + 5, from); } });
    this.seg = -1;
  }
  /** Metres from the middle line of piece n to a spot. */
  off(n, x, z) { const E = this.ends, e = n * 4, ax = E[e] / 10, az = E[e + 1] / 10, dx = E[e + 2] / 10 - ax, dz = E[e + 3] / 10 - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); }
  /** The piece of road that road() found: { ax, az, bx, bz, hw, r }, or null. */
  get last() { if (this.seg < 0) return null; const E = this.ends, e = this.seg * 4, r = this.roads[this.of[this.seg]]; return { ax: E[e] / 10, az: E[e + 1] / 10, bx: E[e + 2] / 10, bz: E[e + 3] / 10, hw: r.width / 2, r }; }
  /** Metres from here to the nearest edge of a carriageway, below 0 on it, at most 6. Leaves the road in this.last. */
  road(x, z, but = null) {
    let best = REACH; this.seg = -1; const B = this.cells, c = B.cell(x, z); if (c < 0) return best;
    for (let k = B.from[c], e = B.from[c + 1]; k < e; k++) { const n = B.list[k], r = this.roads[this.of[n]]; if (r === but) continue; const d = this.off(n, x, z) - r.width / 2; if (d < best) { best = d; this.seg = n; } }
    return best;
  }
  /** Does another road cross here, on it or just beside it, between `lo` and `hi` metres above y? `level(road)` tells how high it is. */
  crossed(x, z, but, level, lo, hi) { const B = this.cells, c = B.cell(x, z); if (c >= 0) for (let k = B.from[c], e = B.from[c + 1]; k < e; k++) { const n = B.list[k], r = this.roads[this.of[n]]; if (r !== but && this.off(n, x, z) < r.width / 2 + 0.4) { const y = level(r); if (y > lo && y < hi) return true; } } return false; }
  /** On a footpath or steps? */
  path(x, z, pad = 0.6) { const B = this.paths, c = B.cell(x, z); if (c >= 0) for (let k = B.from[c], e = B.from[c + 1]; k < e; k++) { const n = B.list[k]; if (this.off(n, x, z) < this.roads[this.of[n]].width / 2 + pad) return true; } return false; }
  /** Does a footpath or do steps lead across this spot, rather than along (dx, dz)? */
  across(x, z, dx, dz, pad) { const B = this.paths, c = B.cell(x, z), E = this.ends; if (c >= 0) for (let k = B.from[c], e = B.from[c + 1]; k < e; k++) { const n = B.list[k], o = n * 4, u = E[o + 2] - E[o], v = E[o + 3] - E[o + 1]; if (Math.abs(u * dx + v * dz) < 0.75 * Math.hypot(u, v) && this.off(n, x, z) < this.roads[this.of[n]].width / 2 + pad) return true; } return false; }
  /** Within `d` metres of the mouth of a junction? */
  joint(x, z, d) { const B = this.joints, J = this.mouths, c = B.cell(x, z); if (c >= 0) for (let k = B.from[c], e = B.from[c + 1]; k < e; k++) { const q = B.list[k]; if (Math.hypot(J[q] - x, J[q + 1] - z) < J[q + 2] + d) return true; } return false; }
  /** Nearest junction within 22 m or so, or null. */
  nearJoint(x, z) { const B = this.joints, J = this.mouths, c = B.cell(x, z); let b = -1, bd = 1e9; if (c >= 0) for (let k = B.from[c], e = B.from[c + 1]; k < e; k++) { const q = B.list[k], d = Math.hypot(J[q] - x, J[q + 1] - z); if (d < bd) { bd = d; b = q; } } return b < 0 ? null : { x: J[b], z: J[b + 1], hw: J[b + 2] }; }
  /** Is a house closer than r metres (at most 5)? Leaves its height in this.high. */
  house(x, z, r) {
    const a = this.far, X = x * 2, Z = z * 2, R = r * r * 4, B = this.homes, c = B.cell(x, z); if (c >= 0) for (let k = B.from[c], end = B.from[c + 1]; k < end; k++) {
      const o = B.list[k], e = a[o + 3], p = o + 4; let inside = false; for (let i = 0, j = e - 1; i < e; j = i++) {
        const xi = a[p + i * 2], zi = a[p + i * 2 + 1], xj = a[p + j * 2], zj = a[p + j * 2 + 1], dx = xj - xi, dz = zj - zi; if ((zi > Z) !== (zj > Z) && X < dx * (Z - zi) / dz + xi) inside = !inside;
        const t = Math.max(0, Math.min(1, ((X - xi) * dx + (Z - zi) * dz) / (dx * dx + dz * dz || 1))), u = X - xi - dx * t, v = Z - zi - dz * t; if (u * u + v * v < R) { this.high = a[o + 2] / 2; return true; }
      }
      if (inside) { this.high = a[o + 2] / 2; return true; }
    }
    return false;
  }
  /** Does a main street run within about 30 m? */
  boulevard(x, z) { const i = Math.floor(x / 12), j = Math.floor(z / 12); for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) if (this.mains.has(key(i + a, j + b))) return true; return false; }
  sea(x, z) { return this.wide.terrain.sea(x, z); }
  /** Distance to the sea going one way, or 1e9 beyond `most`. */
  toSea(x, z, dx, dz, most = 70) { for (let d = 4; d <= most; d += 5) if (this.sea(x + dx * d, z + dz * d)) return d; return 1e9; }
}

// The airport fence, simplified to 12 m from the outline in landmarks/airport-field.js. Behind it: runways, aprons and service roads, where nothing of ours belongs.
const FENCE = [-1820, 7465, -1879, 6331, -1897, 6321, -1849, 6286, -1783, 6269, -1131, 6249, -1100, 6270, -1121, 6554, -1088, 6720, -1111, 6760, -1164, 6705, -1192, 6729, -1172, 6764, -1106, 6782, -1057, 6903, -1063, 6991, -1084, 7068, -1129, 7119, -1113, 7156, -1138, 7201, -1120, 7206, -1179, 7369, -1216, 7399, -1353, 7440, -1347, 7644, -1330, 7675, -1109, 7732, -1111, 7752, -1039, 7773, -1015, 7736, -982, 7756, -934, 7710, -965, 7689, -971, 7660, -927, 7557, -937, 7497, -774, 7286, -802, 7266, -785, 7242, -816, 7248, -923, 7170, -892, 7101, -935, 7157, -1045, 7091, -996, 6920, -973, 6907, -924, 6910, -878, 6863, -852, 6862, -638, 6960, -482, 7090, -454, 7092, -389, 7155, 46, 7452, -16, 7549, -73, 7586, -365, 8072, -310, 8107, -325, 8133, -380, 8095, -470, 8234, -432, 8274, -562, 8359, -1241, 9417, -1305, 9553, -2153, 10841, -2187, 10916, -2193, 10993, -2393, 11286, -2488, 11216, -2535, 11136, -2564, 11009, -2558, 10892, -2231, 9956, -2196, 9609, -1952, 9287, -1953, 9166, -2022, 8876, -2064, 8833, -2038, 8806, -2060, 8712, -2088, 8682, -2077, 8667, -2108, 8527, -2091, 8401, -2673, 5880, -2439, 5828, -2412, 5925, -2345, 5957, -2359, 6143, -2308, 6362, -2244, 6360, -2188, 6335, -2169, 6672, -2226, 6683, -2090, 7274, -2091, 7440, -2070, 7531, -2010, 7622, -1958, 7844, -1930, 7821, -1894, 7983, -1792, 7984].reduce((a, v, i, l) => (i % 2 ? a : [...a, [v, l[i + 1]]]), []);
/** On the airfield, or within `pad` metres of its fence? */
export const onAirfield = (x, z, pad = 6) => streets().stuff.airfield === true && x > -2690 && x < 60 && z > 5810 && z < 11300 && (inRing(x, z, FENCE) || edge(x, z, FENCE) < pad);
/** Metres to the outline of a shape. */
export const edge = (x, z, l) => { let best = 1e18; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const a = l[j], b = l[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); const u = x - a[0] - dx * t, v = z - a[1] - dz * t, d = u * u + v * v; if (d < best) best = d; } return Math.sqrt(best); };

export const boxOf = (a) => (a.box ||= [Math.min(...a.pts.map((p) => p[0])), Math.min(...a.pts.map((p) => p[1])), Math.max(...a.pts.map((p) => p[0])), Math.max(...a.pts.map((p) => p[1]))]);
export const inArea = (x, z, a) => { const b = boxOf(a); return x >= b[0] && z >= b[1] && x <= b[2] && z <= b[3] && inRing(x, z, a.pts) && !a.holes.some((h) => inRing(x, z, h)); };

/** Keeps things of one square from standing inside each other. */
export class Spots {
  constructor() { this.m = new Map(); }
  free(x, z, r) { const i = Math.floor(x / 8), j = Math.floor(z / 8); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of this.m.get(key(i + a, j + b)) || []) if (Math.hypot(q[0] - x, q[1] - z) < q[2] + r) return false; return true; }
  take(x, z, r) { const k = key(Math.floor(x / 8), Math.floor(z / 8)), l = this.m.get(k); if (l) l.push([x, z, r]); else this.m.set(k, [[x, z, r]]); }
}
