// The ground of the whole city: measured heights on a 12 m grid, and where the sea is. Flat (0) in the hand-made downtown.
export class Terrain {
  constructor(city) { this.c = city; }
  /** Bare ground in metres above downtown, smooth in every direction. Negative under the sea. */
  at(x, z) {
    const c = this.c, u = (x - c.x0) / c.grid, v = (z - c.z0) / c.grid, i = Math.max(0, Math.min(c.gw - 2, Math.floor(u))), j = Math.max(0, Math.min(c.gd - 2, Math.floor(v))), s = Math.max(0, Math.min(1, u - i)), t = Math.max(0, Math.min(1, v - j)), H = c.heights, k = j * c.gw + i;
    return ((H[k] * (1 - s) + H[k + 1] * s) * (1 - t) + (H[k + c.gw] * (1 - s) + H[k + c.gw + 1] * s) * t) / 10;
  }
  /** Is this point in the sea? Beyond the map it goes on as at the edge: in Beirut that is open water in the west and north, and land in the east and south. */
  sea(x, z) { const c = this.c; let i = Math.floor((x - c.x0) / c.sea), j = Math.floor((z - c.z0) / c.sea); if (c.core) { if (i < 0 || j < 0) return true; if (i >= c.sw || j >= c.sd) return false; } else { i = Math.max(0, Math.min(c.sw - 1, i)); j = Math.max(0, Math.min(c.sd - 1, j)); } const k = j * c.sw + i; return !!(c.seaBits[k >> 3] >> (k & 7) & 1); }
  inside(x, z, pad = 0) { const c = this.c; return x > c.x0 + pad && z > c.z0 + pad && x < c.x0 + (c.i1 - c.i0 + 1) * c.tile - pad && z < c.z0 + (c.j1 - c.j0 + 1) * c.tile - pad; }
  /** On the hand-made square in the middle? Cities without one have core 0: never. */
  inCore(x, z, pad = 0) { if (!this.c.core) return false; const C = this.c.core - pad; return Math.abs(x) < C && Math.abs(z) < C; }
}
