// The stone squares of Downtown: grey granite slabs with a darker strip every few metres, round the lake and before the mall. The square of the opera is plain ground: `zones` in streets.js.
// Laid over the ground of one square of the map, wherever it is neither road nor lawn nor water. Which slab lies where is ours, sizes and colours are read from street photos.
import * as THREE from 'three';
import { LITE, handOver } from '../../device.js';

const rnd = (n) => { const s = Math.sin(n * 91.7 + 3.1) * 43758.5453; return s - Math.floor(s); }, M = 8; let stone = null; // the picture shows 8 x 8 metres
function material() {
  if (stone) return stone; const S = LITE ? 256 : 512, k = S / M, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = S; g.fillStyle = '#5f5c5a'; g.fillRect(0, 0, S, S);
  for (let i = 0, n = 0; i < 16; i++) { const dark = i % 8 === 0, cuts = [0]; let y = 0.5 + rnd(i) * 0.9; while (y < M - 0.6) { cuts.push(y); y += 0.9 + rnd(i * 17 + y) * 0.7; } const off = rnd(i + 60) * M; // slabs half a metre wide, their joints not in line
    cuts.forEach((a, j) => { const b = cuts[j + 1] ?? M, v = (dark ? 84 : 146) + (rnd(++n) - 0.5) * (dark ? 12 : 22), warm = dark ? 0 : rnd(n + 400) * 9; g.fillStyle = `rgb(${v + warm | 0},${v | 0},${v - (dark ? -4 : 2) | 0})`; for (const o of [0, -M]) g.fillRect(i * 0.5 * k + 1, (a + off + o) * k + 1, 0.5 * k - 1, (b - a) * k - 1); }); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace;
  return (stone = new THREE.MeshStandardMaterial({ map: handOver(t), roughness: 0.78, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
}
const within = (x, z, l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const a = l[i], b = l[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const boxed = (pts) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of pts) { a = Math.min(a, p[0]); b = Math.max(b, p[0]); c = Math.min(c, p[1]); d = Math.max(d, p[1]); } return { pts, a, b, c, d }; }, hit = (q, x, z) => x > q.a && x < q.b && z > q.c && z < q.d && within(x, z, q.pts);
/**
 * Paves the part of `area` (an outline in metres) that lies in the square of this site. `mid`: the strips run outwards from this point, as they do round the tower; without it they run along x.
 * Generator, for build(): the borders are found by trying, so that the paving ends where the lawn, the kerb and the quay begin.
 */
export function* pave(ctx, area, { mid = null, tint = '#ffffff' } = {}) {
  const { wide, tile: t } = ctx, A = boxed(area), ground = wide.layers.find((l) => l.name === 'ground'), T = wide.terrain, s = LITE ? 4 : 2, LONG = LITE ? 4 : 8, far = 190; if (A.b < t.x || A.a > t.x + t.size || A.d < t.z || A.c > t.z + t.size) return;
  const soft = t.areas.filter((a) => /^(grass|pool|water|pitch|wood|sand)$/.test(a.kind)).map((a) => ({ ...boxed(a.pts), green: a.kind === 'grass', wet: a.kind === 'water' })).filter((q) => q.b > A.a && q.a < A.b && q.d > A.c && q.c < A.d), mine = (x, z) => x >= t.x && x < t.x + t.size && z >= t.z && z < t.z + t.size, land = (x, z) => (mine(x, z) ? !T.sea(x, z) || ground.dry(x, z) : !T.sea(x, z));
  // The ground layer paves the first metres from the water, also where the map has a lawn.
  const wet = soft.filter((q) => q.wet), shore = (x, z) => { for (let i = 0; i < 12; i++) { const a = i * 0.5236, u = x + Math.cos(a) * 5.2, v = z + Math.sin(a) * 5.2; if (!land(u, v) || wet.some((q) => hit(q, u, v))) return true; } return false; };
  const ok = (x, z) => hit(A, x, z) && !(t.kerb && mine(x, z) && t.kerb(x, z) < 0.7) && !soft.some((q) => hit(q, x, z) && !(q.green && shore(x, z))) && land(x, z) && land(x + 1.1, z) && land(x - 1.1, z) && land(x, z + 1.1) && land(x, z - 1.1);
  const n = Math.round(t.size / s), at = (i) => Math.min(t.size - 0.01, i * s), y = (x, z) => wide.y(x, z, T.at(x, z)) + 0.05, P = [], U = [], C = new THREE.Color(tint), put = (x, z) => { P.push(x, y(x, z), z); if (mid) { const a = Math.atan2(x - mid[0], z - mid[1]); U.push(a * far / M, Math.hypot(x - mid[0], z - mid[1]) / M); } else U.push(z / M, x / M); };
  const quad = (x0, x1, z0, z1) => { for (const p of [[x0, z0], [x0, z1], [x1, z1], [x0, z0], [x1, z1], [x1, z0]]) put(...p); }; const even = (x, j, e) => { const v = (k) => y(x, t.z + at(k)); return e === j || Math.abs(v(e + 1) - v(e) - v(j + 1) + v(j)) < 0.012; }; // on a slope that bends the pieces stay short
  let prev = null, clock = performance.now(); for (let i = 0; i <= n; i++) {
    const x = t.x + at(i), row = []; for (let j = 0; j <= n; j++) { row.push(ok(x, t.z + at(j))); if (performance.now() - clock > 1.5) { yield; clock = performance.now(); } }
    if (prev) for (let j = 0; j < n; j++) { let e = j; while (e < n && e - j < LONG && prev[e] && row[e] && prev[e + 1] && row[e + 1] && even(t.x + at(i - 1), j, e) && even(x, j, e)) e++; if (e > j) { quad(t.x + at(i - 1), x, t.z + at(j), t.z + at(e)); j = e - 1; continue; } // whole cells in long pieces
      const x0 = t.x + at(i - 1), z0 = t.z + at(j), z1 = t.z + at(j + 1), q = [[x0, z0, prev[j]], [x0, z1, prev[j + 1]], [x, z1, row[j + 1]], [x, z0, row[j]]]; if (!q.some((p) => p[2])) continue; const l = [];
      q.forEach((a, k) => { const b = q[(k + 1) % 4]; if (a[2]) l.push([a[0], a[1]]); if (a[2] !== b[2]) { let u = 0, v = 1; for (let e = 0; e < 6; e++) { const m = (u + v) / 2; if (ok(a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m) === a[2]) u = m; else v = m; } const m = a[2] ? u : v; l.push([a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m]); } });
      for (let k = 1; k + 1 < l.length; k++) for (const p of [l[0], l[k], l[k + 1]]) put(...p); if (performance.now() - clock > 1.5) { yield; clock = performance.now(); } }
    prev = row;
  }
  if (!P.length) return; const m = P.length / 3, N = new Float32Array(m * 3), K = new Float32Array(m * 3); for (let i = 0; i < m; i++) { N[i * 3 + 1] = 1; K[i * 3] = C.r; K[i * 3 + 1] = C.g; K[i * 3 + 2] = C.b; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(K, 3));
  const o = new THREE.Mesh(g, material()); o.receiveShadow = true; o.matrixAutoUpdate = false; o.name = 'stone paving'; ctx.scene.add(o);
}
/** Middle of the tower: the strips of the promenade point at it. */
const TOWER = [-186, 844];
/** The shore between the opera, the tower, the mall and the bridge; every site there lays the piece in its own square. */
const SHORE = [[-345, 925], [-330, 905], [-262, 900], [-240, 872], [-150, 860], [-70, 868], [20, 868], [100, 885], [165, 950], [250, 985], [330, 1050], [330, 1130], [225, 1140], [205, 1085], [150, 1045], [60, 1015], [-40, 1015], [-150, 1062], [-262, 1062], [-345, 1000]];
export const promenade = (ctx) => pave(ctx, SHORE, { mid: TOWER });
