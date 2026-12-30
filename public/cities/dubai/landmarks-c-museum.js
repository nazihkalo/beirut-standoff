// Museum of the Future: a ring of steel, 77 m high, standing on a green hill beside the metro. The outline on the ground is the map's, the ring's own proportions are read from street photos.
import * as THREE from 'three';
import { skins, geo, sheet, round, board, hash, LITE } from './landmarks-c-kit.js';
// The ring runs along `u` from its thin south-western end to its thick north-eastern one. Ground plan: metres from the middle and half the width there, from the outline of the building.
const MID = [586, -1592], DIR = [0.7, -0.714], TOP = 77, HILL = 10.5, HALF = [[-68, 5], [-58, 10], [-44, 14], [-26, 17.5], [-8, 19.5], [12, 20.5], [30, 21.5], [44, 22], [56, 18], [66, 8]];
const EDGE = [[587, -1541], [566, -1535], [546, -1529], [523, -1512], [504, -1495], [500, -1500], [513, -1530], [537, -1570], [561, -1607], [582, -1644], [588, -1642], [597, -1643], [603, -1650], [610, -1655], [627, -1649], [636, -1645], [642, -1636], [654, -1636], [671, -1629], [716, -1598], [721, -1590], [712, -1582], [689, -1583], [667, -1579], [658, -1576], [642, -1567], [629, -1564], [617, -1570], [607, -1564], [597, -1552], [592, -1546]];
const half = (u) => { for (let i = 1; i < HALF.length; i++) if (u <= HALF[i][0]) { const [a, b] = [HALF[i - 1], HALF[i]], t = Math.max(0, (u - a[0]) / (b[0] - a[0])); return a[1] + (b[1] - a[1]) * t; } return HALF.at(-1)[1]; };
/** Points of the ring: i goes round the hole, j round the tube. */
function ring(y, N, M) {
  const g = []; for (let i = 0; i <= N; i++) { const a = (i / N - 0.25) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), out = [67 * c, 39.5 + 37.5 * s], inn = [-9 + 37 * c, 42 + 21.5 * s], mu = (out[0] + inn[0]) / 2, mv = (out[1] + inn[1]) / 2, du = (out[0] - inn[0]) / 2, dv = (out[1] - inn[1]) / 2, w = half(mu * 1.12) * (1 - 0.2 * Math.max(0, s)), row = [];
    for (let j = 0; j <= M; j++) { const b = (j / M + 0.5) * 2 * Math.PI, k = (v) => Math.sign(v) * Math.abs(v) ** 0.82, r = k(Math.cos(b)), q = k(Math.sin(b)) * w, u = mu + du * r, v = mv + dv * r, lean = (v - 20) * 0.06; row.push([MID[0] + DIR[0] * u - DIR[1] * (q + lean), y + v, MID[1] + DIR[1] * u + DIR[0] * (q + lean)]); }
    g.push(row); } return g;
}
const OUT = { flip: true, round: true }; // the rows run so that the plain order of sheet() would show the inside of the tube
const nearest = (x, z) => { let best = [1e9, 0, 0]; EDGE.forEach((a, i) => { const b = EDGE[(i + 1) % EDGE.length], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))), px = a[0] + dx * t, pz = a[1] + dz * t, d = Math.hypot(px - x, pz - z); if (d < best[0]) best = [d, px, pz]; }); return best; };
const within = (x, z) => { let c = false; EDGE.forEach((a, i) => { const b = EDGE[(i + 1) % EDGE.length]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; }); return c; };
/** The hill: a lawn over the lower floors, rising from a low white wall at its foot. Points outside the outline are drawn to it. */
function hill(ctx, step) {
  const X0 = 498, Z0 = -1658, nx = Math.ceil(226 / step), nz = Math.ceil(166 / step), P = [], ix = [], c = new THREE.Color();
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { let x = X0 + i * step, z = Z0 + j * step; const [d, px, pz] = nearest(x, z), inn = within(x, z); if (!inn) { x = px; z = pz; } const t = inn ? Math.min(1, d / 13) : 0, k = Math.max(0.3, Math.min(1, 1.15 - Math.max(0, x - 632) / 80)); P.push({ inn, p: [x, ctx.wide.terrain.at(x, z) + 0.75 + HILL * k * (0.35 * t + 0.65 * t * t * (3 - 2 * t)), z] }); }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const q = [i * (nz + 1) + j, i * (nz + 1) + j + 1, (i + 1) * (nz + 1) + j + 1, (i + 1) * (nz + 1) + j]; if (q.some((v) => P[v].inn)) ix.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
  const g = new THREE.BufferGeometry(), C = []; P.forEach((_, i) => { c.set('#6d8748').multiplyScalar(0.88 + 0.24 * hash(i)); C.push(c.r, c.g, c.b); }); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap((v) => v.p), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(P.flatMap((v) => [(v.p[0] + v.p[1]) / 3.5, (v.p[2] + v.p[1]) / 3.5]), 2)); g.setIndex(ix); g.computeVertexNormals(); // one smooth lawn
  const o = new THREE.Mesh(g, ctx.mats.cLawn); o.receiveShadow = o.castShadow = true; o.matrixAutoUpdate = false; ctx.scene.add(o);
}
function* build(A, ctx) {
  const { wide, scene, wall, y } = ctx; skins(ctx.mats); const N = LITE ? 48 : 84, M = LITE ? 18 : 28;
  sheet(scene, ctx.mats.cScript, ring(y, N, M), (i, j) => [i / N * 7, j / M * 3], OUT); yield; hill(ctx, LITE ? 6 : 3.5); yield;
  round(A, EDGE, (L, i, p, q) => { const a = wide.terrain.at(...p), b = wide.terrain.at(...q); A.quad('plain', [0, a - 0.5, 0.15], [L, b - 0.5, 0.15], [L, b + 0.95, 0.15], [0, a + 0.95, 0.15], '#dcd9d2'); A.quad('plain', [0, a + 0.95, 0.15], [L, b + 0.95, 0.15], [L, b + 0.95, -0.35], [0, a + 0.95, -0.35], '#e6e3dc'); wall(p, q, 2.5); }); board(A, 'museum', 523.8, wide.terrain.at(523.8, -1550.6) + 1.3, -1550.6, -0.858, -0.514, 15);
}
function far(A, ctx) { skins(ctx.mats); sheet(ctx.scene, ctx.mats.cScript, ring(ctx.y, 36, 12), (i, j) => [i / 36 * 7, j / 12 * 3], OUT); hill(ctx, 24); }
export const museum = { id: 'museum-of-the-future', name: 'Museum of the Future', at: geo(...MID), r: 62, replaces: [23154417, 1054289435, 1346576978], build, far };
