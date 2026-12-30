// Where people walk near water, in cities without a hand-made centre. The pavement of game.js lies beside a street, which on a bridge is beside the deck: there people keep to the edge of the deck itself.
// A way that leads over water without anything to stand on, or beyond the edge of the map, is not walked at all.
const AGAIN = 6, GAP = 0.55; // seconds after which a wet spot is looked at again (its square may only just have arrived); metres between a person's middle and the rail

export class Ways {
  constructor(g, wide) { this.g = g; this.wide = wide; this.roads = new Map(wide.city.roads.map((r) => [r.id, r])); this.plain = g.pavement.bind(g); g.pavement = (from, to, e, side) => this.pavement(from, to, e, side); }
  /** 0: an ordinary street. 1: beside it is water, so walk on the deck. 2: closed. */
  state(e) {
    const g = this.g, now = g.t; if (e.wet !== undefined && (e.wet === 0 || now - e.wetAt < AGAIN)) return e.wet; const a = g.pg.nodes[e.a], b = g.pg.nodes[e.b], L = e.len || 1, dx = (b.x - a.x) / L, dz = (b.z - a.z) / L, n = Math.max(2, Math.ceil(L / 4)), w = this.wide, off = e.road.width / 2 + 1.5; let wet = 0;
    for (let i = 0; i <= n && wet < 2; i++) { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n; if (w.closed(x, z)) wet = 2; else if (!wet && (w.closed(x - dz * off, z + dx * off) || w.closed(x + dz * off, z - dx * off))) wet = 1; } e.wetAt = now; return e.wet = wet;
  }
  shut(e) { return this.state(e) === 2; }
  /** Does a leg to this point have to end on a deck? Also where the next street is a bridge, or people would cut the corner over the water. */
  wetEnd(i, e) { if (this.state(e) === 1) return true; for (const q of this.g.pg.nodes[i].adj) if (this.state(q.e) === 1) return true; return false; }
  pavement(from, to, e, side) {
    if (!this.wetEnd(to, e)) return this.plain(from, to, e, side); const k = side > 0 ? (to === e.b ? 'l1' : 'l2') : (to === e.b ? 'l3' : 'l4'); if (e[k]) return e[k];
    const a = this.g.pg.nodes[from], b = this.g.pg.nodes[to], L = e.len || 1, off = Math.max(0, e.road.width / 2 - GAP) * side; return e[k] = { x: b.x - (b.z - a.z) / L * off, z: b.z + (b.x - a.x) / L * off };
  }
  /** Height of the deck of this very street at a spot, or undefined. */
  high(e, x, z) { const r = this.roads.get(e.road.id); return r ? this.wide.on(r, x, z) : undefined; }
}
