// Dickson House, a merchant's house of the 19th century with white walls, blue galleries and a courtyard behind a wall on Arabian Gulf Street; and the garden wall of Dasman Palace, which is all the street sees of it.
import { sides } from '../../wide/landmarks/raouche-kit.js';
import { LL } from './landmarks-a-sharq.js';

const WHITE = '#efece4', BLUE = '#2f62a3', SHADE = '#dcd8ce';
/** An open gallery between white posts, w wide: blue beam above, doors behind. panel: a closed blue parapet, else a rail. */
function gallery(A, w, y, h, bays, panel, deep = 2.1) {
  const s = w / bays; A.quad('plain', [0, y, -deep], [w, y, -deep], [w, y + h, -deep], [0, y + h, -deep], SHADE); A.quad('plain', [0, y, 0], [w, y, 0], [w, y, -deep], [0, y, -deep], '#cfc8b8'); A.quad('plain', [0, y + h, -deep], [w, y + h, -deep], [w, y + h, 0], [0, y + h, 0], WHITE);
  for (let i = 0; i <= bays; i++) A.box('plain', Math.max(0, i * s - 0.25), y, -0.45, Math.min(w, i * s + 0.25), y + h, 0, WHITE, false);
  for (let i = 0; i < bays; i++) { const c = (i + 0.5) * s; A.box('plain', i * s + 0.25, y + h - 0.6, -0.3, (i + 1) * s - 0.25, y + h, -0.1, BLUE); if (i % 2 === 0) A.box('plain_', c - 0.45, y, -deep, c + 0.45, y + 2.05, -deep + 0.06, '#3a5f90', false); else A.quad('dark', [c - 0.4, y + 1, -deep + 0.03], [c + 0.4, y + 1, -deep + 0.03], [c + 0.4, y + 2, -deep + 0.03], [c - 0.4, y + 2, -deep + 0.03], '#fff'); A.quad('dark', [c + s * 0.24, y + 1, -deep + 0.03], [c + s * 0.38, y + 1, -deep + 0.03], [c + s * 0.38, y + 2, -deep + 0.03], [c + s * 0.24, y + 2, -deep + 0.03], '#fff'); if (panel === null) continue; if (panel) A.box('plain', i * s + 0.25, y, -0.3, (i + 1) * s - 0.25, y + 1.05, -0.12, BLUE); else { A.box('iron_', i * s, y + 0.95, -0.26, (i + 1) * s, y + 1.02, -0.18, BLUE); A.box('iron_', i * s, y + 0.5, -0.26, (i + 1) * s, y + 0.55, -0.18, BLUE); } }
}
/** Two storeys on a box: fronts lists the sides (0 street, 1 right, 2 back, 3 left) that have galleries. */
function block(A, x0, x1, z0, z1, h, fronts, panel) {
  const w = x1 - x0, d = z1 - z0; A.at((x0 + x1) / 2, 0, (z0 + z1) / 2, 0, () => { A.sides(w, d, (L, i) => A.at(-L / 2, 0, 0, 0, () => {
    if (!fronts.includes(i)) { A.quad('plain', [0, -0.5, 0], [L, -0.5, 0], [L, h, 0], [0, h, 0], WHITE); return; } const n = Math.max(1, Math.round(L / 4.4)); A.quad('plain', [0, -0.5, 0], [L, -0.5, 0], [L, 0.15, 0], [0, 0.15, 0], WHITE); gallery(A, L, 0.15, 2.75, n, null); A.quad('plain', [0, 2.9, 0], [L, 2.9, 0], [L, 3.6, 0], [0, 3.6, 0], WHITE); gallery(A, L, 3.6, 2.7, n, panel); A.quad('plain', [0, 6.3, 0], [L, 6.3, 0], [L, h, 0], [0, h, 0], WHITE);
  })); A.box('plain', -w / 2, h - 0.5, -d / 2, w / 2, h - 0.45, d / 2, '#cfc8b8'); for (const [a, b, c, e] of [[-w / 2, d / 2 - 0.3, w / 2, d / 2], [-w / 2, -d / 2, w / 2, -d / 2 + 0.3], [-w / 2, -d / 2, -w / 2 + 0.3, d / 2], [w / 2 - 0.3, -d / 2, w / 2, d / 2]]) A.box('plain', a, h - 0.5, b, c, h, e, WHITE, false); });
}
const HOUSE = 733337072;
function build(A, ctx) {
  const b = ctx.buildings.get(HOUSE); if (!b) return; const y = Math.min(...b.pts.map((p) => ctx.wide.terrain.at(...p))) + 0.1;
  sides(A, b.pts, y, (L) => { // the side towards the street is the only long one that looks north
    const m = A.m.elements; if (L < 40 || m[10] > -0.5) return; const D = 37;
    block(A, 34.5, L - 0.5, -D, -3, 7.1, [0, 1, 3], true); block(A, 9, 31, -22, -13, 7, [0, 2], false); block(A, 0.5, 9, -D, -14, 4.1, [], false); block(A, 9, 34.5, -D, -31, 4.1, [], false);
    A.at(0, 4.1, 0, 0, () => { A.railing(0.7, 9, 0, -14.2, 1, 0.5, BLUE); A.railing(31, 34.5, -0.5, -13.2, 1, 0.5, BLUE); }); A.box('plain', 31, 3.1, -16, 34.5, 3.6, -13, WHITE); // the bridge between the two houses
    for (let z = -5; z > -D; z -= 4.35) { const x = L - 0.5; A.quad('plain', [x + 1.5, -0.5, z], [x + 1.5, -0.5, z - 0.5], [x, 3.6, z - 0.5], [x, 3.6, z], WHITE); A.tri('plain', [x, -0.5, z], [x + 1.5, -0.5, z], [x, 3.6, z], WHITE); A.tri('plain', [x + 1.5, -0.5, z - 0.5], [x, -0.5, z - 0.5], [x, 3.6, z - 0.5], WHITE); } // sloping buttresses
    const wall = (x0, x1) => { A.box('plain', x0, -0.6, -0.35, x1, 2.6, 0, WHITE); A.box('plain_', x0, 2.6, -0.42, x1, 2.72, 0.07, SHADE); }; wall(0, 24.6); wall(30.4, 41); wall(43.6, L); for (const x of [24.6, 30.4]) { A.cbox('plain', x, -0.6, -0.17, 0.9, 3.9, 0.9, WHITE); A.lathe('plain_', [[0.3, 0], [0, 0.4]], 8, WHITE); }
    A.box('plain', 25, 0.1, -0.25, 30, 2.4, -0.13, BLUE); for (let x = 25.6; x < 30; x += 0.62) A.box('plain_', x - 0.03, 0.1, -0.13, x + 0.03, 2.4, -0.09, '#27528a', false); A.at(41, 0, -0.17, 0, () => A.railing(0, 2.6, 0, 0, 2.3, 0.2, BLUE)); // the gate, and the small one with bars
    for (const x of [12, 15.6, 19, 33, 36, 39]) A.at(x, 0, 0.7, 0, () => { A.lathe('plain_', [[0.18, -0.1], [0.32, 0.42], [0.26, 0.42]], 8, '#a5573e'); A.lathe('plain_', [[0.2, 0.4], [0.42, 0.7], [0.3, 1.05], [0, 1.2]], 7, '#5d7440', { smooth: false }); });
  });
  sides(A, b.pts, y, (L) => { if (L >= 40 && A.m.elements[10] < -0.5) return; A.box('plain', 0, -0.8, -0.35, L, 2.6, 0, WHITE); A.box('plain_', 0, 2.6, -0.42, L, 2.72, 0.07, SHADE); }); // the wall round the back
  b.pts.forEach((p, i) => ctx.wall(p, b.pts[(i + 1) % b.pts.length], 7));
}
export const dickson = { id: 'dickson-house', name: 'Dickson House', at: LL(64, -872), r: 24, replaces: [HOUSE], build };

// ---------- Dasman Palace ----------
const STREET = [[2288, -1510], [2299, -1496], [2310, -1481], [2319, -1468], [2325, -1458], [2334, -1442], [2343, -1422], [2351, -1402], [2358, -1384], [2364, -1366], [2368, -1349], [2372, -1330], [2381, -1266], [2388, -1206]]; // Arabian Gulf Street on the map, its landward lanes
function* wallOf(A, ctx) {
  const T = ctx.wide.terrain, line = STREET.map((p, i) => { const a = STREET[Math.max(0, i - 1)], b = STREET[Math.min(STREET.length - 1, i + 1)], u = b[0] - a[0], v = b[1] - a[1], l = Math.hypot(u, v); return [p[0] - v / l * 15, p[1] + u / l * 15]; });
  // Photos of 2022: in the north a plain wall the colour of the pink pavement behind a clipped hedge, from the palms at 29.3877 on a wire fence with a hedge at its foot and a grove of date palms behind it. The palace itself stays out of sight.
  let rest = 0; for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i], b = line[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 8)), open = (a[1] + b[1]) / 2 > -1375, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; ctx.wall(a, b, 3.4);
    for (let k = 0; k < n; k++) { const p = [0, 1].map((q) => a[q] + (b[q] - a[q]) * k / n), q = [0, 1].map((j) => a[j] + (b[j] - a[j]) * (k + 1) / n), y = Math.min(T.at(...p), T.at(...q)), w = L / n; A.at(p[0], y, p[1], -Math.atan2(q[1] - p[1], q[0] - p[0]), () => {
      if (open) { for (let m = 0; m < 3; m++) A.cbox('iron_', (m + 0.5) * w / 3, -0.4, 0, 0.07, 3.1, 0.07); for (const h of [0.5, 1.6, 2.6]) A.box('iron_', 0, h, -0.02, w, h + 0.035, 0.02); for (let x = 0.4; x < w; x += 0.45) A.box('iron_', x, 0.5, -0.01, x + 0.02, 2.6, 0.01, '#fff', false); A.box('plain', 0, -0.5, -1.5, w, 0.85, -0.5, '#4d6130'); return; } // the hedge stands behind the wire
      A.box('trim', 0, -0.6, -0.2, w, 3, 0.2, '#cdb098'); A.box('trim', -0.05, 3, -0.26, w + 0.05, 3.16, 0.26, '#dcc5ae'); A.box('trim', -0.3, -0.6, -0.3, 0.3, 3.2, 0.3, '#d2b7a0', false); }); }
    if (!ctx.tile.palace) for (rest += L; rest > 9; rest -= 9) { const f = Math.min(1, rest / L), x = b[0] - u[0] * L * f * 0.9, z = b[1] - u[1] * L * f * 0.9; for (const d of open ? [6, 14, 23, 32] : [7, 16]) ctx.tile.trees.push([x - u[1] * d + (i * 7 % 5) - 2, z + u[0] * d + (i * 11 % 5) - 2]); } yield;
  }
  ctx.tile.palace = true;
}
export const dasman = { id: 'dasman-palace', name: 'Dasman Palace', at: LL(2352, -1350), r: 8, replaces: [], build: wallOf };
