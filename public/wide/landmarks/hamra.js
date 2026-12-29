// Hamra, Clemenceau, Verdun and Mar Elias. See index.js for what a site is.
// Only buildings whose look could be checked are drawn by hand. The others keep the ordinary facade and get their name on the street side.
import { LITE } from '../../device.js';
import { geo, edges, low, high, roof, grow, centre, panel, block, beam, board, street } from './port-kit.js';

const one = (id, name, x, z, r, replaces, build) => ({ id, name, at: geo(x, z), r, replaces, build });

function* murr(A, { wide, buildings }) { // raw concrete, about 40 floors of small square openings, never finished
  const b = buildings.get(57732424); if (!b) return; const y = low(wide, b.pts), H = 140, top = y + H, C = '#a89a80'; // the Council on Tall Buildings says 140 m, the map 157
  yield* edges(A, b.pts, (L, e) => {
    if (L < 9) return panel(A, L, y - 1, top, { tint: '#9c8f77', fh: 900, band: 900, bay: 900, pier: 0 });
    panel(A, L, y - 1, y + 12, { tint: '#94886f', fh: 6, bay: 6, band: 1, pier: 1.3, d: 2, back: 'dark' }); panel(A, L, y + 12, top - 5, { tint: C, fh: (H - 17) / 35, bay: L / Math.max(2, Math.round(L / 4.4)), band: 2.5, pier: 2.5, d: 0.55, back: 'dark' }); panel(A, L, top - 5, top, { tint: '#9f927a', fh: 5, bay: 900, band: 3.6, pier: 0.6, d: 1, back: 'dark' });
  });
  roof(A, 'concrete', b.pts, top - 0.8, '#8a7f6a'); const [cx, cz] = centre(b.pts); A.at(cx, top - 0.8, cz, 0.05, () => { A.cbox('concrete', -2, 0, 0, 12, 5, 8, '#9a8d75'); });
}
function* bdl(A, ctx) { // the central bank: a pale slab with a fine grid of deep cells
  const b = ctx.buildings.get(542304576); if (!b) return; const { wide } = ctx, y = low(wide, b.pts), top = y + Math.max(b.h, 34), C = '#d5d1c5'; // about nine floors in the photos, more than the map says
  yield* edges(A, b.pts, (L) => { panel(A, L, y - 1, y + 7, { tint: '#b7b2a5', fh: 8, bay: 5.3, band: 0.9, pier: 0.9, d: 1.8 }); if (L > 30) panel(A, L, y + 7, top - 4, { tint: C, fh: 3.7, bay: 1.75, band: 0.75, pier: 0.28, d: 0.7, proud: 0.15 }); else panel(A, L, y + 7, top - 4, { tint: C, fh: 3.7, bay: 7.5, band: 0.75, pier: 5.4, d: 0.5 }); panel(A, L, top - 4, top, { tint: C, fh: 4, bay: 3.5, band: 0.9, pier: 0.5, d: 1.4, back: 'dark' }); });
  roof(A, 'concrete', b.pts, top - 0.4, '#a5a196'); A.sweep('concrete', grow(b.pts, 0), [[0, top - 0.5], [0.8, top - 0.4], [0.8, top], [0, top]], C); street(A, ctx, b.pts, (L, g) => board(A, ctx, 'bdl', L / 2, y + 6.8, 1.3, 0.5));
}
function* gefinor(A, ctx) { // Victor Gruen's centre: dark glass between white ribs, over a brown floor of shops with white edges
  // Written sources: a tower of 20 floors, three blocks of 6 and one of 3. Street photos put the tower on 39742276; the block of 3 could not be found on the map.
  for (const [id, floors] of [[296913402, 6], [1015152746, 6], [39742276, 20]]) {
    const b = ctx.buildings.get(id); if (!b) continue; const { wide } = ctx, y = high(wide, b.pts), g = low(wide, b.pts) - 1, top = y + 8.6 + (floors - 2) * 3.6, W = '#e9e8e4';
    yield* edges(A, b.pts, (L) => { panel(A, L, g, y + 4.4, { tint: '#8c857b', fh: 12, bay: 6, band: 0.3, pier: 0.8, d: 0.6 }); panel(A, L, y + 4.4, y + 8.6, { mat: 'plain', tint: '#4b3b33', fh: 4.2, bay: 6, band: 0.5, pier: 0.9, d: 0.2, backTint: '#cfd6d8' }); panel(A, L, y + 8.6, top, { mat: 'plain', tint: W, fh: 3.6, bay: 1.5, band: 0.25, pier: 0.16, d: 0.25, proud: 0.35 }); });
    for (const v of [4.4, 8.6]) A.sweep('plain', b.pts, [[0, y + v - 0.7], [1.8, y + v - 0.7], [1.8, y + v + 0.3], [0, y + v + 0.3]], W); A.sweep('plain', b.pts, [[0, top - 0.6], [0.5, top - 0.6], [0.5, top + 0.4], [-0.4, top + 0.4], [-0.4, top - 0.1]], W); roof(A, 'concrete', b.pts, top - 0.1, '#9b9a95');
    if (id === 296913402) street(A, ctx, b.pts, (L) => board(A, ctx, 'gefinor', L / 2, y + 5.4, 1.1, 1.95));
  }
}
/** The name of a place on the side that looks at the street. */
const named = (id, name, x, z, building, sign, h = 1.3, up = 4.7) => one(id, name, x, z, 30, [], (A, ctx) => { const b = ctx.buildings.get(building); if (b) street(A, ctx, b.pts, (L, g) => board(A, ctx, sign, L / 2, g + up, Math.min(h, L / 9), 1.35, 1.3)); });

// ---------- Sanayeh garden ----------
const PARK = [[-1401, 99], [-1539, 110], [-1529, 251], [-1379, 240], [-1381, 169], [-1385, 108], [-1394, 99]], GATES = [[-1468, 104], [-1459, 245], [-1534, 146], [-1380, 200]], POND = [-1462, 174, 16];
function* garden(A, ctx) { // low stone wall with iron rails between stone posts, and the round basin in the middle
  const { wide, wall } = ctx, S = '#c4ad86', Y = (x, z) => wide.terrain.at(x, z);
  yield* edges(A, PARK, function* (L, i, p, q) {
    const at = (x) => [p[0] + (q[0] - p[0]) * x / L, p[1] + (q[1] - p[1]) * x / L], gap = GATES.map((g) => { const t = ((g[0] - p[0]) * (q[0] - p[0]) + (g[1] - p[1]) * (q[1] - p[1])) / L; const [x, z] = at(t); return t > 4 && t < L - 4 && Math.hypot(x - g[0], z - g[1]) < 9 ? t : -99; }).filter((t) => t > 0).sort((a, b) => a - b), runs = []; let x0 = 0; for (const t of gap) { runs.push([x0, t - 2.5]); x0 = t + 2.5; } runs.push([x0, L]);
    for (const [a, b] of runs) { const m = Math.max(1, Math.round((b - a) / 4)); if (b - a < 1) continue; wall(at(a), at(b), 2.2); for (let k = 0; k <= m; k++) { if (k % 4 === 3) yield; const x = a + (b - a) * k / m, g = Y(...at(x)), end = k === 0 || k === m, h = end ? 2.9 : 2.3, w = end ? 0.42 : 0.28; A.box('stone', x - w, g - 0.4, -w, x + w, g + h, w, S, false); A.box('trim_', x - w - 0.07, g + h, -w - 0.07, x + w + 0.07, g + h + 0.16, w + 0.07, '#d8c8a6'); if (k === m) break; const x2 = a + (b - a) * (k + 1) / m, g2 = Y(...at(x2)); const lo = Math.min(g, g2); A.quad('stone', [x, lo - 0.4, 0.2], [x2, lo - 0.4, 0.2], [x2, g2 + 0.75, 0.2], [x, g + 0.75, 0.2], S); A.quad('stone', [x2, lo - 0.4, -0.2], [x, lo - 0.4, -0.2], [x, g + 0.75, -0.2], [x2, g2 + 0.75, -0.2], S); A.quad('trim_', [x, g + 0.75, 0.2], [x2, g2 + 0.75, 0.2], [x2, g2 + 0.75, -0.2], [x, g + 0.75, -0.2], '#d8c8a6');
      for (const e of [0.95, 1.95]) beam(A, 'iron_', [x, g + e, 0], [x2, g2 + e, 0], 0.05, '#fff'); const n = LITE ? 4 : 9; for (let j = 1; j < n; j++) { const f = j / n, u = x + (x2 - x) * f, v = g + (g2 - g) * f; A.quad('iron_', [u - 0.02, v + 0.75, 0], [u + 0.02, v + 0.75, 0], [u + 0.02, v + 2.1, 0], [u - 0.02, v + 2.1, 0], '#fff'); A.quad('iron_', [u + 0.02, v + 0.75, 0], [u - 0.02, v + 0.75, 0], [u - 0.02, v + 2.1, 0], [u + 0.02, v + 2.1, 0], '#fff'); } } }
    if (gap.length && i === 0) { const [x, z] = at(gap[0]), g = Y(x, z); for (const u of [-2.4, 2.4]) A.cbox('iron', gap[0] + u, g, 0, 0.14, 4.2, 0.14, '#fff'); board(A, ctx, 'sanayeh', gap[0], g + 3.5, 0.62, 0.1, 0.12); }
  });
  const [x, z, R] = POND, n = LITE ? 20 : 36, ring = Array.from({ length: 12 }, (_, i) => [x + Math.cos(i / 12 * 6.2832) * (R + 0.4), z + Math.sin(i / 12 * 6.2832) * (R + 0.4)]), y = high(wide, ring); ring.forEach((p, i) => wall(p, ring[(i + 1) % 12], 0.5));
  A.at(x, y, z, 0, () => { A.lathe('trim', [[R + 0.45, -1.5], [R + 0.45, 0.4], [R + 0.5, 0.5], [R - 0.1, 0.5], [R - 0.15, -0.1]], n, '#d6c9ae', { smooth: false }); A.lathe('glass', [[R, 0.24], [0, 0.24]], n, '#8fc0c4'); A.lathe('trim', [[2.2, 0], [2.2, 0.7], [1.9, 0.8], [0.5, 0.85], [0.4, 1.7], [1.2, 2.1], [1.2, 2.2], [0, 2.1]], 14, '#d6c9ae'); });
}

export const sites = [
  one('murr', 'Burj el Murr', -865, -9, 35, [57732424], murr), one('banque-du-liban', 'Banque du Liban', -1578, -33, 40, [542304576], bdl), one('gefinor', 'Gefinor Center', -1706, -296, 60, [296913402, 1015152746, 39742276], gefinor), one('sanayeh', 'Sanayeh Garden', -1460, 175, 80, [], garden),
  named('piccadilly', 'Piccadilly Theatre', -2054, 15, 486779491, 'piccadilly', 1.5), named('estral', 'Estral', -1835, -19, 41676393, 'estral'), named('commodore', 'Le Commodore', -2366, 87, 541502180, 'commodore'), named('concorde', 'Centre Concorde', -1781, 238, 544737498, 'concorde', 1.4),
  named('verdun-730', 'Verdun 730', -2131, 1034, 531315517, 'v730', 1.6, 5), named('verdun-732', 'Verdun 732', -2056, 1048, 531315518, 'v732', 1.6, 5), named('dunes', 'Dunes', -2121, 1240, 998164107, 'dunes', 1.6, 5),
  named('haigazian', 'Haigazian University', -1284, -50, 566103026, 'haigazian', 1, 4), named('lau', 'Lebanese American University', -2539, 211, 585168666, 'lau', 1.1, 4),
];
