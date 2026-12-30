// Fuel stations: the city's streets.shops.stations. Positions and names are from OpenStreetMap (amenity=fuel), taken out of the raw map once because the bake leaves them out.
// A row is x, z, angle and size of the outline (null when the map only has a point), 1 = the map has the canopy as a building, 2 = another building; name, Arabic name, and if wanted the number of its colours in streets.shops.bands.
import { L } from '../facadekit.js';
import { streets } from '../cities/gulf.js';
const WHITE = [226, 226, 220], STEEL = [150, 154, 156];

/** Canopy, pumps and a price post. `C` is the square being built, see shops.js. */
export function* fuelStations(C) {
  const { t, wide, q, ink, hex, paint, clear, solid } = C, inside = (s) => s[0] >= t.x && s[0] < t.x + t.size && s[1] >= t.z && s[1] < t.z + t.size;
  const { stations, bands } = streets().shops; for (const s of stations.filter(inside)) {
    const [x0, z0, turn, , , drawn, name, arabic, colours] = s; if (drawn === 2 || wide.terrain.inCore(x0, z0)) continue; const near = C.nearest(x0, z0, 60); if (!near) continue;
    const a = drawn && turn !== null ? turn : Math.atan2(near.dz, near.dx), c = [Math.cos(a), Math.sin(a)]; let n = [-c[1], c[0]]; if ((near.x - x0) * n[0] + (near.z - z0) * n[1] < 0) n = [-n[0], -n[1]]; const T = [n[1], -n[0]]; // n looks at the street
    // The map often has only a point: try canopies of falling size, a little further from the street each time, until one stands free. The smallest is a pump at the kerb without a roof.
    let fit = null; if (drawn) fit = { x: x0, z: z0, w: s[3] * Math.abs(Math.cos(a - turn)) + 0.1, d: s[4] }; else search: for (const [w, d] of [[15, 9], [12, 7.5], [9, 6], [7, 4.5], [3.4, 1.2]]) for (const back of [0, 2, 4, -2, 6, 8, -5]) for (const side of [0, 4, -4, 8, -8, 13, -13]) {
      const x = x0 - n[0] * back + T[0] * side, z = z0 - n[1] * back + T[1] * side; let ok = true; for (const [u, v] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) { const px = x + T[0] * u * w / 2 + n[0] * v * d / 2, pz = z + T[1] * u * w / 2 + n[1] * v * d / 2; if (clear(px, pz) < 0.6 || solid(px, pz, 1)) { ok = false; break; } }
      if (ok) { fit = { x, z, w, d, bare: w < 5 }; break search; } }
    yield; if (!fit) continue;
    const o = [fit.x, fit.z], y = wide.y(o[0], o[1], wide.terrain.at(o[0], o[1])), [bg, fg] = bands[(colours ?? Math.abs(Math.round(x0 * 7 + z0))) % bands.length], band = hex(bg), h = fit.w / 2, e = fit.d / 2, P = (u, v, w) => [o[0] + T[0] * u + n[0] * w, v, o[1] + T[1] * u + n[1] * w], at = (u, w) => { const p = P(u, 0, w); return [p[0], p[2]]; };
    if (!drawn && !fit.bare) { const top = y + 5.2; q.box(o, T, n, -h, h, top - 0.75, top, -e, e, L.metal, WHITE, { back: true }); for (const w of [e, -e - 0.04]) q.box(o, T, n, -h - 0.04, h + 0.04, top - 0.62, top - 0.12, w, w + 0.04, L.metal, band, { back: true }); for (const u of [h, -h - 0.04]) q.box(o, T, n, u, u + 0.04, top - 0.62, top - 0.12, -e, e, L.metal, band, { back: true });
      for (const u of fit.w > 10 ? [-h * 0.55, h * 0.55] : [0]) q.box(at(u, 0), T, n, -0.17, 0.17, y - 0.6, top - 0.75, -0.17, 0.17, L.metal, STEEL, { back: true, bottom: false }); ink.put(name || arabic, P(0, top - 0.37, e + 0.055), n, 0.62, fit.w - 1, paint(fg)); if (name && arabic) ink.put(arabic, P(0, top - 0.37, -e - 0.055), [-n[0], -n[1]], 0.62, fit.w - 1, paint(fg)); }
    const m = Math.max(1, Math.min(4, Math.round(fit.w / 4.5))); for (let i = 0; i < m; i++) { const u = fit.w * ((i + 0.5) / m - 0.5) + (fit.bare ? 0 : fit.w > 10 ? 0.6 : 0.8), g = P(u, 0, 0), gy = wide.y(g[0], g[2], wide.terrain.at(g[0], g[2])), k = [g[0], g[2]];
      q.box(k, T, n, -0.9, 0.9, gy - 0.3, gy + 0.16, -0.45, 0.45, L.concrete, [186, 182, 172], { back: true, bottom: false }); q.box(k, T, n, -0.42, 0.42, gy + 0.16, gy + 1.75, -0.24, 0.24, L.metal, WHITE, { back: true, bottom: false }); q.box(k, T, n, -0.44, 0.44, gy + 1.42, gy + 1.8, -0.26, 0.26, L.metal, band, { back: true }); q.box(k, T, n, -0.28, 0.28, gy + 1.02, gy + 1.32, -0.25, 0.25, L.metal, [38, 44, 48], { back: true });
      wide.wall(t, [k[0] - T[0] * 0.9, k[1] - T[1] * 0.9], [k[0] + T[0] * 0.9, k[1] + T[1] * 0.9], 1.8); }
    for (const u of [h + 1.2, -h - 1.2]) { const p = P(u, 0, e), gy = wide.y(p[0], p[2], wide.terrain.at(p[0], p[2])); if (clear(p[0], p[2]) < 0.9 || solid(p[0], p[2], 0.8)) continue; const k = [p[0], p[2]], f = [T[0], T[1]], b = [-T[0], -T[1]]; // the post shows its sides to both directions of the street
      q.box(k, [-n[0], -n[1]], f, -0.7, 0.7, gy - 0.3, gy + 4.4, -0.12, 0.12, L.metal, WHITE, { back: true }); q.box(k, [-n[0], -n[1]], f, -0.72, 0.72, gy + 3.4, gy + 4.42, -0.14, 0.14, L.metal, band, { back: true }); for (const w of [f, b]) { const F = [k[0] + w[0] * 0.155, 0, k[1] + w[1] * 0.155]; ink.put(name || arabic, [F[0], gy + (name && arabic ? 3.72 : 3.92), F[2]], w, 0.5, 1.3, paint(fg)); if (name && arabic) ink.put(arabic, [F[0], gy + 4.12, F[2]], w, 0.5, 1.3, paint(fg)); } break; }
    yield;
  }
}
