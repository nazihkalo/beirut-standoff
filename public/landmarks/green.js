// Walled and terraced ground: Bashoura cemetery (OSM way 5062671) and the terraced garden beside the road north of the Serail hill.
import { inRing } from '../world.js';
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
/** Puts a box round each street or building. The questions below are asked at hundreds of points, and nearly everything in town is too far away to matter. */
const boxed = (list) => list.map(({ pts, width }) => { const b = { pts, width, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 }; for (const [x, z] of pts) { b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.z0 = Math.min(b.z0, z); b.z1 = Math.max(b.z1, z); } return b; });
const boxedRoads = (w) => boxed(w.roads.filter((r) => r.drivable)), within = (list, x, z) => list.some((b) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && inRing(x, z, b.pts));
/** Distance from a point to the edge of the nearest road that cars use. `roads` comes from boxedRoads(). */
const roadGap = (roads, x, z) => { let m = 1e9; for (const r of roads) if (Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.z0 - z, 0, z - r.z1)) - r.width / 2 < m + 1e-6) for (let i = 1; i < r.pts.length; i++) { const p = r.pts[i - 1], q = r.pts[i], dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t) - r.width / 2); } return m; };

/** Old brown stone retaining wall seen in panoramas 4049021165144440 and 501477487565600; about 5 m high on the west street, lower elsewhere (estimated).
 * Inside: bare raised earth, cypresses and broad trees, and plain unmarked stone slabs. No benches, no names, nobody walks here. */
export const cemetery = {
  build(A, w) {
    const c = w.toLocal(33.89185, 35.50248), area = w.areas.find((a) => a.kind === 'cemetery' && inRing(c[0], c[1], a.pts)); if (!area) return false;
    const P = [], roads = boxedRoads(w), src = area.pts, inside = (x, z) => inRing(x, z, src);
    src.forEach((p, i) => { const q = src[(i + 1) % src.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / 7)); let nx = (q[1] - p[1]) / L, nz = -(q[0] - p[0]) / L; if (!inside((p[0] + q[0]) / 2 + nx * 0.5, (p[1] + q[1]) / 2 + nz * 0.5)) { nx = -nx; nz = -nz; }
      for (let k = 0; k < n; k++) { let x = p[0] + (q[0] - p[0]) * k / n, z = p[1] + (q[1] - p[1]) * k / n; for (let s = 0; s < 30 && roadGap(roads, x, z) < 1.9; s++) { x += nx * 0.4; z += nz * 0.4; } P.push([x, z]); } });
    let area2 = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; area2 += p[0] * q[1] - q[0] * p[1]; }); if (area2 > 0) P.reverse();
    const B = boxed(w.buildings.filter((b) => !b.lot)), built = (x, z) => within(B, x, z), DECK = 1.9, west = Math.min(...P.map((p) => p[0]));
    const high = (p, q) => { const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1; return -dz / l < -0.7 && p[1] > c[1] - 75; };
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.3 || built((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) return;
      const u = i * 4.67, g = Math.floor(i / 4), H = high(p, q) ? 4.7 + hash(g) * 0.7 : 2.5 + hash(g + 9) * 0.25, v = 0.86 + hash(i) * 0.2, tint = `rgb(${Math.round(112 * v)},${Math.round(99 * v)},${Math.round(86 * v)})`;
      A.at(p[0], 0, p[1], -Math.atan2(q[1] - p[1], q[0] - p[0]), () => {
        A.quad('stone', [0, 0, 0], [L, 0, 0], [L, H, 0], [0, H, 0], tint, null, [[u, 0], [u + L / 1.5, 0], [u + L / 1.5, H / 1.5], [u, H / 1.5]]); // small rubble-like courses A.quad('stone', [L, 0, -0.6], [0, 0, -0.6], [0, H, -0.6], [L, H, -0.6], tint); A.box('stone', -0.03, H, -0.66, L + 0.03, H + 0.16, 0.06, '#756a5c');
        A.quad('stone', [0, 0, -0.6], [0, 0, 0], [0, H, 0], [0, H, -0.6], tint); A.quad('stone', [L, 0, 0], [L, 0, -0.6], [L, H, -0.6], [L, H, 0], tint);
      });
      w.walls.add(p, q, H, { landmark: true });
    });
    // raised earth, laid as a grid of patches so that the colour varies
    const xs = P.map((p) => p[0]), zs = P.map((p) => p[1]), ok = (x, z) => inRing(x, z, P) && !built(x, z), S = 6; let id = 1;
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), trees = (w.planted ||= []);
    const earth = (x, z) => { const v = 0.8 + hash(Math.round(x / S) * 31 + Math.round(z / S) * 57) * 0.3; return `rgb(${Math.round(104 * v)},${Math.round(98 * v)},${Math.round(70 * v)})`; };
    for (let x = x0; x < x1; x += S) for (let z = z0; z < z1; z += S) if ([[0, 0], [S, 0], [S, S], [0, S]].every(([a, b]) => inRing(x + a, z + b, P))) A.quad('concrete', [x, DECK, z + S], [x + S, DECK, z + S], [x + S, DECK, z], [x, DECK, z], earth(x + S / 2, z + S / 2));
    for (let x = x0; x < x1; x += 4.2) for (let z = z0; z < z1; z += 5.5) {
      id++; const X = x + hash(id) * 1.6, Z = z + hash(id + 500) * 1.6; if (![-2.5, 2.5].every((k) => ok(X + k, Z) && ok(X, Z + k))) continue;
      if (hash(id + 900) < 0.2) { trees.push([X, Z, hash(id + 70) < 0.45 ? 4 : Math.floor(hash(id + 71) * 3), 1.35 + hash(id + 72) * 0.4]); continue; }
      if (hash(id + 901) < 0.62) A.at(X, DECK, Z, 0.35 + (hash(id + 3) - 0.5) * 0.12, () => A.box('concrete_', -0.45, 0, -1, 0.45, 0.32, 1, ['#c9c5ba', '#b9b4a8', '#d3cfc4'][id % 3], false));
    }
    return true;
  },
};

/** Stone planters, clipped hedges, a second terrace with a stair, and trees: photo 912215439350893. The camera position may be some metres off; layout simplified. */
export const terraces = {
  build(A, w) {
    const o = w.toLocal(33.89604, 35.50223); if (Math.hypot(o[0], o[1]) > 900) return false;
    const trees = (w.planted ||= []), hedges = (w.hedges ||= []), T = '#cdb892', C = '#ddcba8', roads = boxedRoads(w), B = boxed(w.buildings), built = (x, z) => within(B, x, z);
    const line = [[33.89604, 35.50209], [33.89630, 35.50203], [33.89653, 35.50203], [33.89681, 35.50213]].map((p) => w.toLocal(...p)); // north along the west side of the street
    const strip = (pts, off, h, stair) => { let run = 0;
      for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], L = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], n = [d[1], -d[0]]; // n points west, away from the street
        for (let s = 0; s + 5 <= L; s += 6) { run++; let k = off, x = 0, z = 0; for (; k < off + 9; k += 0.5) { x = p[0] + d[0] * (s + 2.5) + n[0] * k; z = p[1] + d[1] * (s + 2.5) + n[1] * k; if (roadGap(roads, x, z) > 2.4 && roadGap(roads, x + n[0] * 1.6, z + n[1] * 1.6) > 1.2) break; }
          if (k >= off + 9 || built(x, z) || built(x + n[0] * 2, z + n[1] * 2)) continue; const st = run % 5 === stair;
          A.at(x, 0, z, Math.atan2(-n[0], -n[1]), () => { // +z towards the street
            if (st) { for (let j = 0; j < 9; j++) A.box('trim', -1.4, 0, -0.35 * (j + 1), 1.4, h * (j + 1) / 9, -0.35 * j, j % 2 ? C : T, false); for (const e of [-1, 1]) A.box('trim', e * 1.65 - 0.25, 0, -3.2, e * 1.65 + 0.25, h + 0.6, 0.1, C); return; }
            A.box('stone', -2.95, 0, -1.7, 2.95, h, 0, T, false); A.box('trim', -3, h, -1.75, 3, h + 0.14, 0.08, C); });
          if (!st) { const a = Math.atan2(-d[1], d[0]); for (let j = -2; j <= 2; j++) hedges.push({ x: x + n[0] * 0.85 + d[0] * j * 1.15, z: z + n[1] * 0.85 + d[1] * j * 1.15, y: h + 0.1, a, s: 1.2, sy: 0.55, sz: 1.2 }); const t = [x + n[0] * 3.2, z + n[1] * 3.2]; if (!built(...t) && roadGap(roads, ...t) > 1) trees.push([t[0], t[1], run % 3, 1.25]); }
          const e = [[-2.95, 0], [2.95, 0], [2.95, 1.7], [-2.95, 1.7]].map(([u, v]) => [x + d[0] * u + n[0] * v, z + d[1] * u + n[1] * v]); w.walls.addRing(e, h, { landmark: true }); } } };
    strip(line, 0, 0.95, 99); strip(line, 12, 1.9, 2);
    // trees behind a fence on the east side
    const E = [[33.89608, 35.50238], [33.89653, 35.50241], [33.89676, 35.50245]].map((p) => w.toLocal(...p));
    for (let i = 1; i < E.length; i++) { const p = E[i - 1], q = E[i], L = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; A.at(p[0], 0, p[1], -Math.atan2(d[1], d[0]), () => A.railing(0, L, 0, 0, 1.1, 0.4)); w.walls.add(p, q, 1.1, { landmark: true });
      for (let s = 2; s < L; s += 4.5) for (const k of [2.5, 7]) { const x = p[0] + d[0] * s - d[1] * k + hash(s + k) * 1.5, z = p[1] + d[1] * s + d[0] * k; if (!built(x, z) && !built(x + 2, z) && roadGap(roads, x, z) > 1) trees.push([x, z, Math.floor(hash(s * 3 + k) * 3), 1.1]); } }
    return true;
  },
};
