// What stands where in the whole city, for placing street furniture: tarmac, junctions, houses and the seaside.
// It is made once from the city-wide files and never from the squares that happen to be loaded, so that a square looks the same whichever way you come to it.
import { inRing } from '../world.js';
const CELL = 24, REACH = 6, key = (i, j) => (i + 2000) * 4001 + j + 2000, at = (v) => Math.floor(v / CELL);
const BIG = /^(trunk|primary|secondary|tertiary)$/;

export class Town {
  constructor(wide) {
    const city = wide.city; this.wide = wide; this.segs = []; this.cells = new Map(); this.paths = new Map(); this.mains = new Set(); const nodes = new Map();
    for (const r of city.roads) {
      if (r.tunnel) continue; const seg = (map, pad) => { for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], n = this.segs.push({ ax: a[0], az: a[1], bx: b[0], bz: b[1], hw: r.width / 2, r }) - 1; this.file(map, Math.min(a[0], b[0]) - pad, Math.min(a[1], b[1]) - pad, Math.max(a[0], b[0]) + pad, Math.max(a[1], b[1]) + pad, n); } };
      if (!r.drivable) { seg(this.paths, r.width / 2 + 1.5); continue; } seg(this.cells, r.width / 2 + REACH);
      r.pts.forEach((p, i) => { const id = r.ids[i], q = nodes.get(id) || { x: p[0], z: p[1], arms: 0, hw: 0 }; q.arms += i > 0 && i < r.pts.length - 1 ? 2 : 1; q.hw = Math.max(q.hw, r.width / 2); nodes.set(id, q); });
      if (BIG.test(r.kind)) for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 12) || 1; for (let k = 0; k <= n; k++) this.mains.add(key(Math.floor((a[0] + (b[0] - a[0]) * k / n) / 12), Math.floor((a[1] + (b[1] - a[1]) * k / n) / 12))); }
    }
    this.joints = new Map(); for (const q of nodes.values()) if (q.arms > 2) this.file(this.joints, q.x - 22, q.z - 22, q.x + 22, q.z + 22, q);
    const a = city.far, n = a[0]; let o = 1 + n * 3; this.far = a; this.homes = new Map(); // every building of the city, in half metres
    for (let k = 0; k < n; k++) for (let q = 0; q < a[3 + k * 3]; q++) { const y0 = a[o + 1], e = a[o + 3], from = o; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; o += 4; for (let v = 0; v < e; v++, o += 2) { x0 = Math.min(x0, a[o]); x1 = Math.max(x1, a[o]); z0 = Math.min(z0, a[o + 1]); z1 = Math.max(z1, a[o + 1]); } if (y0 < 6) this.file(this.homes, x0 / 2 - 5, z0 / 2 - 5, x1 / 2 + 5, z1 / 2 + 5, from); }
  }
  file(map, x0, z0, x1, z1, v) { for (let i = at(x0); i <= at(x1); i++) for (let j = at(z0); j <= at(z1); j++) { const k = key(i, j), l = map.get(k); if (l) l.push(v); else map.set(k, [v]); } }
  /** Metres from here to the nearest edge of a carriageway, below 0 on it, at most 6. Leaves the road in this.last. */
  road(x, z, but = null) {
    let best = REACH; this.last = null; for (const n of this.cells.get(key(at(x), at(z))) || []) { const s = this.segs[n]; if (s.r === but) continue; const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - s.ax - dx * t, z - s.az - dz * t) - s.hw; if (d < best) { best = d; this.last = s; } }
    return best;
  }
  /** Does another road cross here, on it or just beside it, between `lo` and `hi` metres above y? `level(road)` tells how high it is. */
  crossed(x, z, but, level, lo, hi) { for (const n of this.cells.get(key(at(x), at(z))) || []) { const s = this.segs[n]; if (s.r === but) continue; const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - s.ax - dx * t, z - s.az - dz * t) < s.hw + 0.4) { const y = level(s.r); if (y > lo && y < hi) return true; } } return false; }
  /** On a footpath or steps? */
  path(x, z, pad = 0.6) { for (const n of this.paths.get(key(at(x), at(z))) || []) { const s = this.segs[n], dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - s.ax - dx * t, z - s.az - dz * t) < s.hw + pad) return true; } return false; }
  /** Within `d` metres of the mouth of a junction? */
  joint(x, z, d) { for (const q of this.joints.get(key(at(x), at(z))) || []) if (Math.hypot(q.x - x, q.z - z) < q.hw + d) return true; return false; }
  /** Nearest junction within 22 m or so, or null. */
  nearJoint(x, z) { let b = null, bd = 1e9; for (const q of this.joints.get(key(at(x), at(z))) || []) { const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; b = q; } } return b; }
  /** Is a house closer than r metres (at most 5)? Leaves its height in this.high. */
  house(x, z, r) {
    const a = this.far, X = x * 2, Z = z * 2, R = r * r * 4; for (const o of this.homes.get(key(at(x), at(z))) || []) {
      const e = a[o + 3], p = o + 4; let inside = false; for (let i = 0, j = e - 1; i < e; j = i++) {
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
export const onAirfield = (x, z, pad = 6) => x > -2690 && x < 60 && z > 5810 && z < 11300 && (inRing(x, z, FENCE) || edge(x, z, FENCE) < pad);
/** Metres to the outline of a shape. */
export const edge = (x, z, l) => { let best = 1e9; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const a = l[j], b = l[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); best = Math.min(best, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)); } return best; };

export const inArea = (x, z, a) => { a.box ||= [Math.min(...a.pts.map((p) => p[0])), Math.min(...a.pts.map((p) => p[1])), Math.max(...a.pts.map((p) => p[0])), Math.max(...a.pts.map((p) => p[1]))]; const b = a.box; return x >= b[0] && z >= b[1] && x <= b[2] && z <= b[3] && inRing(x, z, a.pts) && !a.holes.some((h) => inRing(x, z, h)); };

/** Keeps things of one square from standing inside each other. */
export class Spots {
  constructor() { this.m = new Map(); }
  free(x, z, r) { const i = Math.floor(x / 8), j = Math.floor(z / 8); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of this.m.get(key(i + a, j + b)) || []) if (Math.hypot(q[0] - x, q[1] - z) < q[2] + r) return false; return true; }
  take(x, z, r) { const k = key(Math.floor(x / 8), Math.floor(z / 8)), l = this.m.get(k); if (l) l.push([x, z, r]); else this.m.set(k, [[x, z, r]]); }
}
