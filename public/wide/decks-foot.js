// Footbridges: a flat deck high enough for the lorries below, and a flight of steps at each end. Only those that people can reach and that cross a street;
// the boarding bridges of the airport are in the map too, but belong to landmarks/airport.js.
const NOT = new Set([932206287]); // runs through a mapped house
const WIDE = 2.4, FALL = 0.55, ROOM = 5.5, PIECE = 5; // width, slope of the steps, metres above the street, length of a piece

/** `height(road, x, z)` is the surface of a street there. `stairs` are places { x, z, r } where a landmark draws the stairs itself: nothing is built there.
 *  Returns pieces like those of decks-survey.js, with foot: true. */
export function footbridges(roads, streets, terrain, height, stairs = []) {
  const out = [], ends = new Map(); for (const r of roads) for (const id of [r.ids[0], r.ids.at(-1)]) { if (!ends.has(id)) ends.set(id, []); ends.get(id).push(r); }
  for (const r of roads) {
    if (r.drivable || !r.bridge || NOT.has(r.id) || ![r.ids[0], r.ids.at(-1)].some((id) => ends.get(id).length > 1)) continue; if (stairs.some((q) => r.pts.some((p) => Math.hypot(p[0] - q.x, p[1] - q.z) < q.r))) continue; let y = -Infinity;
    for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i]; for (const s of streets.near(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]))) { const k = meet(a, b, s.a, s.b); if (k !== null && s.level < 1) { const x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k; if (s.level < 0 && terrain.at(x, z) - height(s.road, x, z) > 4.4) continue; y = Math.max(y, height(s.road, x, z) + ROOM); } } }
    if (y === -Infinity) continue; for (const p of [r.pts[0], r.pts.at(-1)]) y = Math.max(y, terrain.at(...p)); let n = 0; const id = (k) => `f${r.id}_${k}`;
    const line = (a, b, ya, yb, na, nb, stair) => { const m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / PIECE)); let from = na; for (let k = 1; k <= m; k++) { const P = (q) => [a[0] + (b[0] - a[0]) * q / m, a[1] + (b[1] - a[1]) * q / m], p = P(k - 1), q = P(k), to = k === m ? nb : id('s' + n++); out.push({ a: p, b: q, na: from, nb: to, ya: ya + (yb - ya) * (k - 1) / m, yb: ya + (yb - ya) * k / m, ta: terrain.at(...p), tb: terrain.at(...q), w: WIDE, road: r, level: 1, foot: true, stair }); from = to; } };
    for (let i = 1; i < r.pts.length; i++) line(r.pts[i - 1], r.pts[i], y, y, id(i - 1), id(i), false);
    for (const last of [false, true]) {
      const e = last ? r.pts.at(-1) : r.pts[0], q = last ? r.pts.at(-2) : r.pts[1], l = Math.hypot(e[0] - q[0], e[1] - q[1]) || 1, dx = (e[0] - q[0]) / l, dz = (e[1] - q[1]) / l, eid = last ? r.ids.at(-1) : r.ids[0], rise = y - terrain.at(...e); if (rise < 0.4) continue;
      const flight = (x, z, back) => { const s = [e[0] - dx * back, e[1] - dz * back]; let run = 1; while (run < 40 && y - run * FALL > terrain.at(s[0] + x * run, s[1] + z * run)) run += 0.25; return { s, f: [s[0] + x * run, s[1] + z * run], back }; };
      const free = ({ s, f }) => { let d = 9; for (let k = 1; k <= 8; k++) { const x = s[0] + (f[0] - s[0]) * k / 8, z = s[1] + (f[1] - s[1]) * k / 8; for (const o of streets.near(x - 14, z - 14, x + 14, z + 14)) { const ox = o.b[0] - o.a[0], oz = o.b[1] - o.a[1], t = Math.max(0, Math.min(1, ((x - o.a[0]) * ox + (z - o.a[1]) * oz) / (ox * ox + oz * oz || 1))); d = Math.min(d, Math.hypot(x - o.a[0] - ox * t, z - o.a[1] - oz * t) - o.w / 2 - WIDE / 2); } } return d; };
      const tries = [flight(dx, dz, 0), flight(-dz, dx, WIDE / 2), flight(dz, -dx, WIDE / 2)]; for (const s of ends.get(eid)) if (s.kind === 'steps') { const o = s.ids[0] === eid ? s.pts.at(-1) : s.pts[0], c = o[0] - e[0], g = o[1] - e[1], m = Math.hypot(c, g); if (m > 1) { const turn = (c * dx + g * dz) / m; if (turn > -0.7) tries.unshift(flight(c / m, g / m, turn > 0.7 ? 0 : WIDE / 2)); } } // the mapped steps know the way best
      const scored = tries.map((t) => ({ t, d: Math.min(1, free(t)) })), best = scored.reduce((a, b) => (b.d > a.d + 0.01 ? b : a)).t; line(best.s, best.f, y, terrain.at(...best.f), id(last ? r.pts.length - 1 : 0) + (best.back ? 'x' : ''), id(last ? 'z' : 'a'), true);
      const own = out.filter((p) => p.road === r && !p.stair), end = last ? own.at(-1) : own[0]; if (best.back) end[last ? 'stopB' : 'stopA'] = true; out.at(-1).post = best.f;
    }
  }
  return out;
}
function meet(a, b, c, d) { const rx = b[0] - a[0], rz = b[1] - a[1], qx = d[0] - c[0], qz = d[1] - c[1], D = rx * qz - rz * qx; if (Math.abs(D) < 1e-9) return null; const u = ((c[0] - a[0]) * qz - (c[1] - a[1]) * qx) / D, v = ((c[0] - a[0]) * rz - (c[1] - a[1]) * rx) / D; return u >= 0 && u <= 1 && v >= 0 && v <= 1 ? u : null; }

/** Footbridges over water, in cities without a hand-made centre: a deck from bank to bank, level with both, at least LOW metres above the sea. The map has them as footways tagged as a bridge; those that cross a street are above.
 *  `bank(x, z)`: the ground without its fall into the sea. `drawn(road)`: a landmark draws this one itself. A post near each end keeps cars off. Pieces like those of footbridges(), in the heights of the bare ground. */
export function crossings(roads, terrain, bank, drawn) {
  const LOW = 1.2, out = [], high = (p) => Math.max(LOW, bank(p[0], p[1]));
  for (const r of roads) {
    if (r.drivable || !r.bridge || drawn(r)) continue; const way = [0]; let wet = 0; for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 2)); way.push(way.at(-1) + L); for (let k = 0; k < n; k++) if (terrain.sea(a[0] + (b[0] - a[0]) * (k + 0.5) / n, a[1] + (b[1] - a[1]) * (k + 0.5) / n)) wet += L / n; }
    const all = way.at(-1), ya = high(r.pts[0]), yb = high(r.pts.at(-1)), id = (k) => `w${r.id}_${k}`; if (wet < 4 || all < 6) continue; let n = 0, from = 'w' + r.ids[0];
    for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i - 1], b = r.pts[i], L = way[i] - way[i - 1]; if (L < 0.1) continue; const m = Math.max(1, Math.ceil(L / PIECE)), cuts = Array.from({ length: m + 1 }, (_, k) => L * k / m); if (i === 1 && L > 2.5) cuts.splice(1, 0, 1); if (i === r.pts.length - 1 && L > 2.5) cuts.splice(-1, 0, L - 1); cuts.sort((p, q) => p - q);
      for (let k = 1; k < cuts.length; k++) { const P = (d) => [a[0] + (b[0] - a[0]) * d / L, a[1] + (b[1] - a[1]) * d / L], Y = (d) => ya + (yb - ya) * (way[i - 1] + d) / all, p = P(cuts[k - 1]), q = P(cuts[k]), end = i === r.pts.length - 1 && k === cuts.length - 1, to = end ? 'w' + r.ids.at(-1) : id(n++); if (cuts[k] - cuts[k - 1] < 0.05 && !end) { n--; continue; }
        out.push({ a: p, b: q, na: from, nb: to, ya: Y(cuts[k - 1]), yb: Y(cuts[k]), ta: terrain.at(...p), tb: terrain.at(...q), w: Math.max(WIDE, r.width), road: r, level: 1, foot: true, stair: false, ...((way[i - 1] + cuts[k] < 1.1 && all > 6) || (!end && way[i - 1] + cuts[k] > all - 1.1) ? { post: q } : {}) }); from = to; }
    }
  }
  return out;
}
