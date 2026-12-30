// The numbers behind the shore: what kind of edge the land has at every few metres of the mapped coast, and how far any point is from it.
// Rocks and boulders lean on the edge that ground.js cuts along the same mapped line, so nothing here has to be watertight.
import { shore } from '../cities/gulf.js';
export const QUAY = 0, ROCK = 1, SAND = 2, ARMOUR = 3; // a plain wall, natural rock, beach, heaped boulders
const STEP = 4, REACH = 60, KINDS = { quay: QUAY, rock: ROCK, sand: SAND, armour: ARMOUR };

/** The kind of shore: `beaches`, then `edges` or the function `kind`, then `edge` of the city's shore. Breakwaters are recognised per square, in sea.js. */
export function kindAt(x, z) {
  const s = shore(), box = (b, i) => x > b[i] && x < b[i + 1] && z > b[i + 2] && z < b[i + 3]; if (s.beaches.some((b) => box(b, 0))) return SAND;
  for (const e of s.edges || []) if (box(e, 1)) return KINDS[e[0]]; return KINDS[s.kind?.(x, z) || s.edge] ?? QUAY;
}
export const distance = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u); };

export class Shore {
  constructor(wide) {
    this.wide = wide; this.cells = new Map(); this.T = wide.city.tile; // samples by square
    for (const [n, c] of wide.city.coast.entries()) {
      let left = 0, s = 0; const run = []; for (let i = 1; i < c.length; i++) { const a = c[i - 1], b = c[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; left < L; left += STEP, s++) { const u = left / L; run.push({ x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, s, n }); } left -= L; }
      if (run.length < 3 || (n && !shore().islets)) continue; // Beirut's islets are Pigeon Rocks, a landmark of their own
      run.forEach((p, i) => { const w = kindAt(p.x, p.z) === SAND ? 9 : 2, a = run[Math.max(0, i - w)], b = run[Math.min(run.length - 1, i + w)], L = Math.hypot(b.x - a.x, b.z - a.z) || 1; p.nx = -(b.z - a.z) / L; p.nz = (b.x - a.x) / L; p.kind = kindAt(p.x, p.z); p.next = run[i + 1] || null; p.prev = run[i - 1] || null; }); // the sea lies to the right of a mapped coast
      for (const p of run) { const k = Math.floor(p.x / this.T) + '_' + Math.floor(p.z / this.T); if (!this.cells.has(k)) this.cells.set(k, []); this.cells.get(k).push(p); }
    }
  }
  in(t) { return this.cells.get(t.key) || []; }
  /** Ground beside the water. The height grid falls to the sea bed near the edge, so look a little inland until there is land. */
  top(p) { if (p.y !== undefined) return p.y; const at = (d) => this.wide.y(p.x - p.nx * d, p.z - p.nz * d, 1e3); let y = 0; for (const d of [1, 5, 9, 14, 20]) { y = at(d); if (y > 0.25) break; } return p.y = Math.max(0.1, y); }
  /** Metres to the edge of the land as a picture for the water: red = distance (128 = the edge, 2 steps a metre), green = kind of shore. */
  map() {
    const c = this.wide.city, C = 8, W = Math.ceil(c.sw * c.sea / C), H = Math.ceil(c.sd * c.sea / C), d = new Float32Array(W * H).fill(1e3), px = new Uint8Array(W * H * 2), k3 = [0, 128, 255, 100], T = this.wide.terrain;
    for (const l of c.coast) for (let q = 1; q < l.length; q++) {
      const a = l[q - 1], b = l[q], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - REACH - c.x0) / C)), i1 = Math.min(W - 1, Math.ceil((Math.max(a[0], b[0]) + REACH - c.x0) / C)), j0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - REACH - c.z0) / C)), j1 = Math.min(H - 1, Math.ceil((Math.max(a[1], b[1]) + REACH - c.z0) / C)), kind = k3[kindAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)];
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = c.x0 + (i + 0.5) * C, z = c.z0 + (j + 0.5) * C, v = distance(x, z, a, b), k = j * W + i; if (v < Math.abs(d[k]) - 1e-3) { d[k] = v < 5 ? v * (dx * (z - a[1]) - dz * (x - a[0]) > 0 ? 1 : -1) : v; px[k * 2 + 1] = kind; } }
    }
    for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k++) { const v = Math.abs(d[k]) >= 5 ? d[k] * (T.sea(c.x0 + (i + 0.5) * C, c.z0 + (j + 0.5) * C) ? 1 : -1) : d[k]; px[k * 2] = Math.max(0, Math.min(255, Math.round(128 + v * 2))); }
    return { px, W, H, x0: c.x0, z0: c.z0, w: W * C, h: H * C };
  }
}
