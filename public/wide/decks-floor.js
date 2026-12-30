// Floors: places to stand on that are neither ground nor a road bridge. A landmark's own bridge, a jetty, a boardwalk. Only in cities without a hand-made centre; in Beirut the list stays empty.
//   { line: [[x, z], [x, z], ...], half, y }   a way that is 2 x half metres wide      { pts: [[x, z], ...], y }   any outline
//   y: metres, or a function (x, z) => metres. Left out: from the ground at the first point evenly to the ground at the last one, 5 cm above it.
// A landmark declares them in its site as `floors`, so the whole city knows them from the start: the railing of the quay opens there, and people cross before the square is built.
import { inRing } from '../world.js';

const CELL = 24, STEPUP = 0.5, key = (i, j) => (i + 2048) * 4096 + j + 2048;
/** The spot on a line nearest to x, z: { d: metres from it, k: 0..1 how far along }. One object, used again. */
const spot = { d: 0, k: 0 };
function near(f, x, z) {
  let best = Infinity, at = 0, way = 0; for (let i = 1; i < f.line.length; i++) { const a = f.line[i - 1], b = f.line[i], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.sqrt(dx * dx + dz * dz) || 1e-6, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (L * L))), ex = x - a[0] - dx * t, ez = z - a[1] - dz * t, d = ex * ex + ez * ez; if (d < best) { best = d; at = way + L * t; } way += L; }
  spot.d = Math.sqrt(best); spot.k = at / way; return spot;
}

/** The ground at the water's edge. The measured grid falls to the sea bed within 12 m, but the drawn land keeps its height up to the shore (Town.base in ground-field.js): points of the grid that lie in the sea do not count. */
export const banks = (T) => (x, z) => {
  const c = T.c, u = (x - c.x0) / c.grid, v = (z - c.z0) / c.grid, i = Math.floor(u), j = Math.floor(v); let sum = 0, w = 0;
  for (let r = 0; r < 3 && !w; r++) for (let b = -r; b <= 1 + r; b++) for (let a = -r; a <= 1 + r; a++) { const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= c.gw || q >= c.gd) continue; const h = c.heights[q * c.gw + p]; if (h <= -25) continue; const k = r ? 1 / (0.1 + (p - u) ** 2 + (q - v) ** 2) : Math.max(0, 1 - Math.abs(p - u)) * Math.max(0, 1 - Math.abs(q - v)) + 1e-6; sum += k * h / 10; w += k; }
  return w ? sum / w : 1.2;
};

export class Floors {
  /** `bank(x, z)`: the ground beside the water. */
  constructor(bank) { this.bank = bank; this.map = new Map(); this.size = 0; }
  add(f, pad = 0) {
    const l = f.line || f.pts, m = (f.half || 0) + pad, xs = l.map((p) => p[0]), zs = l.map((p) => p[1]); f.keys = []; this.size++;
    for (let i = Math.floor((Math.min(...xs) - m) / CELL); i <= Math.floor((Math.max(...xs) + m) / CELL); i++) for (let j = Math.floor((Math.min(...zs) - m) / CELL); j <= Math.floor((Math.max(...zs) + m) / CELL); j++) { const k = key(i, j); f.keys.push(k); if (!this.map.has(k)) this.map.set(k, []); this.map.get(k).push(f); } return f;
  }
  drop(f) { for (const k of f.keys) { const l = this.map.get(k), i = l ? l.indexOf(f) : -1; if (i >= 0) l.splice(i, 1); if (l && !l.length) this.map.delete(k); } this.size--; }
  list(x, z) { return this.size ? this.map.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) : undefined; }
  /** Height of the highest floor that something at height `from` can stand on, else null. With `from` left out: the highest there is. */
  at(x, z, from = 1e3) { const l = this.list(x, z); if (!l) return null; let y = null, low = null; for (const f of l) { if (f.line ? near(f, x, z).d > f.half : !inRing(x, z, f.pts)) continue; const h = this.high(f, x, z); if (low === null || h < low) low = h; if (h <= from + STEPUP && (y === null || h > y)) y = h; } return y ?? (low !== null && this.wet?.(x, z) ? low : null); } // over water there is nothing below to stand on
  high(f, x, z) { if (typeof f.y === 'number') return f.y; if (f.y) return f.y(x, z); const l = f.line || f.pts, a = l[0], b = l.at(-1), k = f.line ? near(f, x, z).k : 0; return this.bank(a[0], a[1]) * (1 - k) + this.bank(b[0], b[1]) * k + 0.05; }
  /** Does a floor lie within `pad` metres? For the openings in a railing. */
  by(x, z, pad) { const l = this.list(x, z); if (l) for (const f of l) if (f.line ? near(f, x, z).d < f.half + pad : inRing(x, z, f.pts)) return true; return false; }
}
