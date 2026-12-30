// The Kuwait Towers (Malene Bjørn, opened 1979). Heights: 187 m with two spheres, 147 m with one, 113 m a needle that only carries lamps.
// Sphere sizes and the places of the spheres are measured from photos against those heights and agree with the outlines in the map. About 41,000 enamelled steel discs in eight shades of blue, green and grey cover the spheres: here each sphere is a net of
// small triangles, and one small periodic picture lays the rows of discs along their edges, so that all rows meet without a seam and hardly any memory is used.
import * as THREE from 'three';
import { beam, flat, sides } from '../../wide/landmarks/raouche-kit.js';
import { hash as chance } from './landmarks-b-kit.js';
import { along0, inside, kerbOf, lay, many, plant } from './landmarks-ground.js';

const MAIN = [2492.5, -1533.5], SECOND = [2447.3, -1539.9], THIRD = [2460.9, -1509]; // middle of the outlines in the map, metres from home
const IVORY = '#f1eddd', STEEL = '#a59a8c', TEAL = '#86a3b0', N = 4, CELLS = 4;

// ---------- the skin ----------
/** Steps over a picture of the skew lattice: (u, v) runs along two sides of a triangle, so a point is a·u + b·v with 60 degrees between a and b. */
function picture(size, cells, fn) {
  const col = new Uint8Array(size * size * 4), nor = new Uint8Array(size * size * 4), o = { c: [0, 0, 0], n: [0, 0] };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { fn((x + 0.5) / size * cells, (y + 0.5) / size * cells, o); const i = (y * size + x) * 4, l = Math.hypot(o.n[0], o.n[1], 1); for (let k = 0; k < 3; k++) col[i + k] = o.c[k]; col[i + 3] = nor[i + 3] = 255; nor[i] = 127.5 + 127.5 * o.n[0] / l; nor[i + 1] = 127.5 + 127.5 * o.n[1] / l; nor[i + 2] = 127.5 + 127.5 / l; }
  const tex = (d, srgb) => { const t = new THREE.DataTexture(d, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  return [tex(col, true), tex(nor, false)];
}
const rgb = (h) => [h >> 16, h >> 8 & 255, h & 255], hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
let mat = null; // made once, kept for good
function skin() {
  if (mat) return mat;
  const light = [0xbccad6, 0x9fb7ca, 0xb2bfc8].map(rgb), deep = [0x567c98, 0x46688a, 0x6a929b, 0x7a8a99, 0x5f8fa9].map(rgb), gap = rgb(0x4c585c);
  const [map, normalMap] = picture(512, CELLS, (u, v, o) => {
    const a = u * N, b = v * N; let i = 0, j = 0, d = 9; for (let p = Math.floor(a); p <= Math.floor(a) + 1; p++) for (let q = Math.floor(b); q <= Math.floor(b) + 1; q++) { const x = a - p, y = b - q, e = x * x + y * y + x * y; if (e < d) { d = e; i = p; j = q; } }
    const M = N * CELLS; i %= M; j %= M; const e = Math.sqrt(d);
    if (e > 0.47) { o.c = gap; o.n[0] = o.n[1] = 0; return; }
    const edge = j % N === 0 ? 0 : i % N === 0 ? 1 : (i + j) % N === 0 ? 2 : -1; o.c = edge >= 0 ? light[edge] : deep[Math.floor(hash(i, j) * 5)];
    const x = a - (Math.round(a - i) === 0 ? i : i + M), y = b - (Math.round(b - j) === 0 ? j : j + M), k = 0.55 + 1.6 * Math.max(0, e - 0.36) * 6; o.n[0] = k * (2 * x + y) / 2; o.n[1] = k * (2 * y + x) / 2; // slightly domed, turned down at the rim
  });
  const [panes] = picture(128, 2, (u, v, o) => { const a = u % 1, b = v % 1, e = Math.min(a, 1 - a, b, 1 - b, Math.abs(a + b - 1)); o.c = e < 0.075 ? [128, 130, 134] : rgb([0x4a5580, 0x3d5673, 0x56608c, 0x44688a][Math.floor(u) * 2 + Math.floor(v)]); });
  mat = { discs: new THREE.MeshStandardMaterial({ map, normalMap, normalScale: new THREE.Vector2(0.8, 0.8), vertexColors: true, roughness: 0.36, metalness: 0.08 }), panes: new THREE.MeshStandardMaterial({ map: panes, vertexColors: true, roughness: 0.16, metalness: 0.6 }) }; return mat;
}
/** A sphere of radius R in triangles with f pieces to an edge. top, low: radius of the shaft where it leaves: there the skin is drawn out to a short neck. glass(y): is a triangle at this height above the middle a window? */
function ball(R, f, top, low, neck, glass) {
  const T = (1 + Math.sqrt(5)) / 2, V = [[-1, T, 0], [1, T, 0], [-1, -T, 0], [1, -T, 0], [0, -1, T], [0, 1, T], [0, -1, -T], [0, 1, -T], [T, 0, -1], [T, 0, 1], [-T, 0, -1], [-T, 0, 1]].map((v) => new THREE.Vector3(...v).normalize());
  const F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const out = [0, 1].map(() => ({ p: [], n: [], u: [], c: [] })), v = new THREE.Vector3(), tint = new THREE.Color();
  const at = (A, B, C, i, j) => { v.copy(A).multiplyScalar(f - i - j).addScaledVector(B, i).addScaledVector(C, j).normalize(); const r = Math.hypot(v.x, v.z), s = v.y > 0 ? top : low, w = s + neck; let q = r * R, y = v.y * R; if (q < w) { const k = Math.max(0, (w - q) / w); q = Math.max(q, s * 0.97); y += Math.sign(y) * neck * k * k * 1.7; } const g = r > 1e-6 ? q / r : 0; return [v.x * g, y, v.z * g, v.x, v.y, v.z]; };
  const put = (P, uv) => { const y = (P[0][1] + P[1][1] + P[2][1]) / 3, o = out[glass?.(y) ? 1 : 0]; P.forEach((p, k) => { o.p.push(p[0], p[1], p[2]); o.n.push(p[3], p[4], p[5]); o.u.push(uv[k][0] / CELLS, uv[k][1] / CELLS); const h = p[1] / R; tint.set(0xffffff).lerp(new THREE.Color(0xe6dcc4), Math.max(0, h - 0.45) * 0.9); /* dust on the upper side */ o.c.push(tint.r, tint.g, tint.b); }); };
  for (const [a, b, c] of F) for (let i = 0; i < f; i++) for (let j = 0; i + j < f; j++) { const A = V[a], B = V[b], C = V[c]; put([at(A, B, C, i, j), at(A, B, C, i + 1, j), at(A, B, C, i, j + 1)], [[i, j], [i + 1, j], [i, j + 1]]); if (i + j < f - 1) put([at(A, B, C, i + 1, j), at(A, B, C, i + 1, j + 1), at(A, B, C, i, j + 1)], [[i + 1, j], [i + 1, j + 1], [i, j + 1]]); }
  return out.map((o) => { if (!o.p.length) return null; const g = new THREE.BufferGeometry(); for (const [k, n, s] of [['position', 'p', 3], ['normal', 'n', 3], ['uv', 'u', 2], ['color', 'c', 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(o[n], s)); return g; });
}
function hang(ctx, gs, x, y, z) { const M = skin(); gs.forEach((g, i) => { if (!g) return; const m = new THREE.Mesh(g, i ? M.panes : M.discs); m.position.set(x - 0, y, z); m.castShadow = m.receiveShadow = true; ctx.scene.add(m); }); }
/** Steel cables that stand off the skin, from the shaft down (or up) to the sphere: they carry the cradle for cleaning. */
function stays(A, r, y, R, cy, up, n = 12) { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, c = Math.cos(a), s = Math.sin(a), q = R * 0.86, h = Math.sqrt(R * R - q * q); beam(A, 'metal_', [c * r, y, s * r], [c * q, cy + (up ? h : -h), s * q], 0.05, '#8d8f8c'); } }

const LOWER = { y: 74.4, R: 15.7 }, UPPER = { y: 123.8, R: 9.4 }, WATER = { y: 71, R: 13.4 }, DECK = 80;
const SHAFTS = { // [radius, height]
  main: [[[9, -1], [8.6, 1.5], [7.9, 6], [7.2, 13], [6.4, 26], [5.7, 42], [5.35, 58.5]], [[4.3, 89], [4.05, 97], [3.7, 114.8]], [[2.15, 132.6], [1.75, 144], [1.05, 164.5]], [[0.92, 164.5], [0.5, 176], [0.06, 187]]],
  second: [[[6.8, -1], [6.3, 1.5], [5.7, 6], [5.1, 13], [4.6, 26], [4.15, 42], [3.95, 57.6]], [[2.5, 83.6], [2.1, 98], [1.25, 121.5]], [[1.1, 121.5], [0.6, 134], [0.06, 147]]],
  third: [[[3.4, -1], [3.1, 2], [2.75, 8], [2.3, 26], [1.85, 48], [1.35, 73.5]], [[1.18, 73.5], [0.62, 94], [0.05, 113]]] };
const shaft = (A, parts, n, s) => parts.forEach((p, i) => { const steel = i === parts.length - 1; A.lathe(steel ? 'metal' : 'trim', p, steel ? Math.max(6, n >> 1) : n, steel ? STEEL : IVORY); });

// ---------- the garden inside the loop road: lawns, a paved terrace with a ring of date palms, white stone balls at its edge ----------
const LOOP = [[2406.4, -1490.6], [2402.4, -1504.2], [2407.6, -1520.2], [2414.1, -1556.2], [2420.8, -1569.3], [2435.5, -1582.5], [2448.7, -1589.2], [2460.3, -1592], [2475.6, -1591.5], [2490.9, -1584.7], [2506.4, -1572.3], [2515.4, -1559.5], [2516.9, -1549.9], [2512.8, -1521.6], [2507.4, -1504.8], [2497.6, -1495.9], [2484.7, -1490.8], [2467.5, -1488.2], [2441.1, -1480.5], [2422.1, -1469.2]];
const PATHS = [[[2472, -1531.5], [2466.9, -1535.1], [2457, -1537.5]], [[2475, -1523.3], [2458.3, -1518.5], [2408.4, -1522.6]], [[2467.5, -1488.2], [2480.9, -1517.2]], [[2408.4, -1522.6], [2422.5, -1518.4], [2436.8, -1506], [2447.3, -1497.6], [2467.5, -1488.2]]]; // both from the map
const near = (x, z, l, close) => { let d = 1e9; for (let i = 0; i + (close ? 0 : 1) < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length], u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v))); d = Math.min(d, Math.hypot(x - a[0] - u * t, z - a[1] - v * t)); } return d; };
const within = (x, z, l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const a = l[i], b = l[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const off = (x, z, p) => Math.hypot(x - p[0], z - p[1]);
/** How far inside the lawn (above 0) or the terrace a spot is. The borders are where these are 0. */
const kerb = (x, z) => (within(x, z, LOOP) ? 1 : -1) * near(x, z, LOOP, true) - 6.5;
const lawn = (x, z) => Math.min(kerb(x, z), off(x, z, MAIN) - 23, off(x, z, SECOND) - 9.5, off(x, z, THIRD) - 5.5, ...PATHS.map((p) => near(x, z, p) - 1.7), Math.hypot(x - 2435, z + 1494) - 7);
const terrace = (x, z) => Math.min(kerb(x, z), 22.9 - off(x, z, MAIN));
function* garden(A, ctx) {
  const T = ctx.wide.terrain, s = 2.6; let n = 0;
  for (const [f, tint, up] of [[lawn, '#73844f', 0.07], [terrace, '#b0907f', 0.05]]) for (let x = 2400; x < 2520; x += s) for (let z = -1596; z < -1466; z += s) {
    const q = [[x, z], [x, z + s], [x + s, z + s], [x + s, z]].map((p) => [...p, f(...p)]); if (q.every((p) => p[2] <= 0)) continue; if (++n % 60 === 0) yield;
    const P = []; q.forEach((a, i) => { const b = q[(i + 1) % 4]; if (a[2] > 0) P.push(a); if ((a[2] > 0) !== (b[2] > 0)) { const t = a[2] / (a[2] - b[2]); P.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } });
    const V = P.map(([u, v]) => [u, T.at(u, v) + up, v]); for (let i = 1; i + 1 < V.length; i++) A.tri('concrete_', V[0], V[i], V[i + 1], tint);
  }
  const balls = (p, r, k) => { for (let i = 0; i < k; i++) { const a = i / k * 6.2832, x = p[0] + Math.cos(a) * r, z = p[1] + Math.sin(a) * r; if (terrace(x, z) > 0.1) A.at(x, T.at(x, z), z, 0, () => A.lathe('trim', [[0.12, 0], [0.34, 0.2], [0.34, 0.45], [0.14, 0.66], [0, 0.68]], 7, '#efece2')); } }; balls(MAIN, 22.4, 56); yield;
  // The palms are planted by the street layer, which comes after this one and reads the same list.
  if (!ctx.tile.garden) { ctx.tile.garden = true; const plant = (x, z) => ctx.tile.trees.push([x, z]); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.2832, x = MAIN[0] + Math.cos(a) * 23.8, z = MAIN[1] + Math.sin(a) * 23.8; if (kerb(x, z) > 0.4) plant(x, z); } for (const [x, z] of [[2428, -1534], [2431, -1552], [2440, -1562], [2456, -1572], [2470, -1578], [2484, -1571], [2462, -1560], [2425, -1498], [2470, -1500], [2492, -1505], [2442, -1512]]) if (lawn(x, z) > 1) plant(x, z); }
}

// ---------- round the loop road, up to the path along the shore: a pink pavement with white balls at the kerb and palms, behind it a hedge and lawns with trees clipped to balls. Kinds of things from street photos; which one stands where is made up ----------
const AROUND = [[2404, -1444], [2446, -1444], [2470, -1424], [2527, -1478], [2583, -1534], [2576, -1576], [2567, -1598], [2547, -1619], [2526, -1629], [2500, -1631], [2474, -1625], [2453, -1613], [2436, -1598], [2425, -1591], [2404, -1586]], WALKS = [[[2438.5, -1479.7], [2447.6, -1426.3]], [[2441.4, -1466.5], [2478.1, -1469.6], [2515.3, -1472.8], [2531.3, -1469.3]], [[2463.3, -1442.6], [2478.1, -1469.6]], [[2488, -1448], [2478, -1469.6]], [[2511.4, -1526.8], [2546.8, -1542.7]], [[2536, -1545], [2583, -1562]]];
function* around(A, ctx) {
  const T = ctx.wide.terrain, k = kerbOf(ctx.tile), box = [2402, -1640, 2592, -1441], f = (x, z) => { const d = inside(x, z, AROUND); return d < 0 ? -1 : within(x, z, LOOP) ? -1 : Math.min(d, k(x, z)); }, walk = (x, z) => Math.min(...WALKS.map((p) => near(x, z, p))), grass = (x, z) => Math.min(f(x, z) - 3.6, walk(x, z) - 1.7);
  yield* lay(A, T, box, 2.5, (x, z) => Math.min(f(x, z) - 0.3, 3.7 - k(x, z)), '#bd8f80', 0.05); yield* lay(A, T, box, 4, grass, '#73844f', 0.07);
  const on = (l, up, s) => l.map(([x, z, a], i) => [x, T.at(x, z) + up, z, s ? 0 : a, s ? 0.85 + (i * 7 % 5) * 0.08 : 1]), M = ctx.mats;
  const white = yield* along0(box, (x, z) => f(x, z) - 0.7, 3), hedge = (yield* along0(box, (x, z) => grass(x, z) - 0.8, 3.2, 0.8)).filter(([x, z]) => k(x, z) < 4.9), palms = yield* along0(box, (x, z) => f(x, z) - 2.4, 9), round = []; for (let x = box[0] + 4; x < box[2]; x += 9.5) { for (let z = box[1] + 4; z < box[3]; z += 9.5) { const u = x + (chance(x + z * 3.1) - 0.5) * 4, v = z + (chance(x * 1.7 + z) - 0.5) * 4; if (grass(u, v) > 1.9 && inside(u, v, AROUND) > 3) round.push([u, v, 0]); } yield; }
  things ||= { ball: new THREE.SphereGeometry(0.36, 8, 6).translate(0, 0.3, 0), hedge: new THREE.BoxGeometry(1.1, 1.3, 4.2).translate(0, 0.35, 0), crown: new THREE.IcosahedronGeometry(1.45, 1).translate(0, 2.9, 0), trunk: new THREE.CylinderGeometry(0.09, 0.13, 2, 5, 1, true).translate(0, 0.8, 0), white: new THREE.MeshStandardMaterial({ color: '#efece2', roughness: 0.7 }), green: new THREE.MeshStandardMaterial({ color: '#4d6a33', roughness: 1 }), bark: new THREE.MeshStandardMaterial({ color: '#75604a', roughness: 1 }) };
  many(ctx, things.ball, things.white, on(white, 0), false); many(ctx, things.hedge, things.green, on(hedge.map(([x, z, a]) => [x, z, a + 1.5708]), 0)); yield; many(ctx, things.crown, things.green, on(round, 0, true)); many(ctx, things.trunk, things.bark, on(round, 0, true), false); for (const [x, z] of round) for (let i = 0; i < 4; i++) { const a = i * 1.5708, b = a + 1.5708; ctx.wall([x + Math.cos(a) * 0.2, z + Math.sin(a) * 0.2], [x + Math.cos(b) * 0.2, z + Math.sin(b) * 0.2], 2); }
  plant(ctx, 'towers', palms.map(([x, z]) => [x, z]));
}
let things = null;

function* build(A, ctx) {
  const T = ctx.wide.terrain, ground = (p) => T.at(...p), wall = ([x, z], r) => { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, b = (i + 1) / 12 * 6.2832; ctx.wall([x + Math.cos(a) * r, z + Math.sin(a) * r], [x + Math.cos(b) * r, z + Math.sin(b) * r], 30); } };
  const [M, S, L] = [MAIN, SECOND, THIRD], ym = ground(M), ys = ground(S), yl = ground(L);
  // ---- main tower
  A.at(M[0], ym, M[1], 0, () => {
    shaft(A, SHAFTS.main, 32);
    // The skirt round the foot: a round hall, half sunk in the terrace, with a mosaic-blue band. Its outline is the one in the map.
    A.lathe('trim', [[17, -1], [17, 0.9], [16.6, 1]], 36, '#d8cfba', { smooth: false }); A.lathe('glass', [[16.2, 1], [16.2, 3.3]], 36, '#fff', { smooth: false }); A.lathe('trim', [[16.2, 3.3], [17.3, 3.3], [17.3, 4.1], [16.4, 4.3], [7.6, 5.4]], 36, IVORY, { smooth: false });
    for (let i = 0; i < 36; i++) { const a = i / 36 * 6.2832; A.at(Math.cos(a) * 16.4, 0, Math.sin(a) * 16.4, -a, () => A.box('trim', -0.15, 1, -0.2, 0.35, 3.3, 0.2, IVORY, false)); }
    // windows of the restaurant under the deck, posts in front
    const r = (y) => Math.sqrt(LOWER.R ** 2 - (y - LOWER.y) ** 2) + 0.12; A.lathe('glass', [76.6, 77.6, 78.6, DECK - 0.4].map((y) => [r(y), y]), 40, '#5d6670'); A.lathe('trim', [[r(76.3) + 0.15, 76.2], [r(76.6) + 0.35, 76.65], [r(76.6), 76.7]], 40, '#b7b2a6');
    for (let i = 0; i < 80; i++) { const a = i / 80 * 6.2832; A.at(Math.cos(a) * r(78), 0, Math.sin(a) * r(78), -a, () => { const l = [76.6, 78, DECK - 0.4].map((y) => [r(y) - r(78) + 0.1, y]); for (const q of [0, 1]) A.quad('frame', [l[q][0], l[q][1], 0.07], [l[q][0], l[q][1], -0.07], [l[q + 1][0], l[q + 1][1], -0.07], [l[q + 1][0], l[q + 1][1], 0.07], '#77706a'); }); }
    // the round deck that stands out from the sphere like a brim
    A.lathe('metal', [[14.6, DECK - 0.5], [17.6, DECK - 0.35], [18.1, DECK - 0.15], [18.3, DECK + 0.25], [18.1, DECK + 0.6], [17.6, DECK + 0.65], [14.3, DECK + 0.55]], 56, '#8f8480');
    for (let i = 0; i < 56; i++) { const a = i / 56 * 6.2832; A.at(0, 0, 0, -a, () => { A.quad('metal_', [14.9, DECK - 0.5, 0.1], [17.7, DECK - 0.5, 0.1], [17.7, DECK - 0.5, -0.1], [14.9, DECK - 0.5, -0.1], '#4f4a4c'); A.quad('metal_', [14.9, DECK - 1.1, 0], [17.7, DECK - 0.5, 0], [17.7, DECK - 0.35, 0], [14.9, DECK - 0.35, 0], '#5a5456'); }); }
    stays(A, 5.75, 55, LOWER.R + 0.1, LOWER.y, false, 16); stays(A, 4.45, 93, LOWER.R + 0.1, LOWER.y, true, 16);
    A.lathe('trim', [[4.25, 92.6], [4.6, 92.8], [4.6, 93.2], [4.2, 93.4]], 24, '#d8d2c2'); A.lathe('trim', [[5.5, 54.6], [5.9, 54.8], [5.9, 55.2], [5.45, 55.4]], 28, '#d8d2c2');
    // upper sphere: a dark row of openings where the glass ends, and the cradle that hangs below it
    const u = (y) => Math.sqrt(UPPER.R ** 2 - (y - UPPER.y) ** 2) + 0.06; A.lathe('dark', [[u(121.1), 121.1], [u(121.8), 121.8]], 36, '#fff'); A.lathe('metal', [[u(120.9), 120.9], [u(121.1) + 0.16, 121], [u(121.1), 121.12]], 36, '#9a9c98'); A.lathe('metal', [[u(121.8), 121.8], [u(121.8) + 0.16, 121.9], [u(122), 122.02]], 36, '#9a9c98');
    A.at(0, 0, 0, 0.6, () => { A.cbox('metal', 6.4, 114.6, 0, 1.6, 1.1, 2.6, '#55585c'); beam(A, 'metal_', [6.6, 115.6, 0], [9.1, 120.2, 0], 0.12, '#55585c'); });
    // red lamps for aircraft
    for (const [q, y] of [[2.35, 133.5], [4.55, 93.6], [5.55, 50]]) for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.5; A.cbox('plain_', Math.cos(a) * q, y, Math.sin(a) * q, 0.35, 0.4, 0.35, '#c8281e'); }
  }); yield;
  hang(ctx, ball(LOWER.R, 11, 4.3, 5.4, 2.6), M[0], ym + LOWER.y, M[1]); yield; hang(ctx, ball(UPPER.R, 7, 2.2, 3.75, 1.2, (y) => y > -2.2), M[0], ym + UPPER.y, M[1]); yield;
  // ---- second tower: nothing but water in its sphere
  A.at(S[0], ys, S[1], 0, () => { shaft(A, SHAFTS.second, 28); stays(A, 4.3, 53.6, WATER.R + 0.1, WATER.y, false, 14); A.lathe('trim', [[4, 53.2], [4.35, 53.4], [4.35, 53.8], [3.98, 54]], 24, '#d8d2c2'); for (const [q, y] of [[2.7, 84.6], [4.3, 50]]) for (let i = 0; i < 4; i++) { const a = i * 1.5708; A.cbox('plain_', Math.cos(a) * q, y, Math.sin(a) * q, 0.35, 0.4, 0.35, '#c8281e'); } }); yield;
  hang(ctx, ball(WATER.R, 10, 2.55, 3.95, 2.2), S[0], ys + WATER.y, S[1]); yield;
  // ---- the needle
  A.at(L[0], yl, L[1], 0, () => { shaft(A, SHAFTS.third, 22); A.lathe('metal', [[1.36, 73.3], [1.55, 73.4], [1.55, 73.75], [1.2, 73.8]], 14, '#8b857b'); });
  // doors in the feet of the two smaller towers
  for (const [p, r, y] of [[S, 6.2, ys], [L, 3.05, yl]]) A.at(p[0], y, p[1], Math.atan2(L[0] - S[0], L[1] - S[1]), () => { A.box('trim', -0.9, -0.5, r - 1, 0.9, 2.6, r + 0.3, '#d8d2c2'); A.quad('iron', [-0.6, 0.1, r + 0.32], [0.6, 0.1, r + 0.32], [0.6, 2.3, r + 0.32], [-0.6, 2.3, r + 0.32], '#8a9296'); });
  yield; yield* garden(A, ctx); yield* around(A, ctx);
  { // the ticket office at the gate
    const b = ctx.buildings.get(295611983); if (b) { const y = T.at(...b.pts[0]); sides(A, b.pts, y, (q) => { A.quad('trim', [0, -0.3, 0], [q, -0.3, 0], [q, 3.1, 0], [0, 3.1, 0], IVORY); A.box('trim', -0.5, 3.1, -0.4, q + 0.5, 3.5, 0.6, '#d8cfba'); A.quad('glass', [q * 0.2, 1, 0.04], [q * 0.8, 1, 0.04], [q * 0.8, 2.5, 0.04], [q * 0.2, 2.5, 0.04], '#fff'); }); flat(A, 'trim', b.pts, y + 3.45, '#d8cfba'); b.pts.forEach((p, i) => ctx.wall(p, b.pts[(i + 1) % b.pts.length], 3)); }
  }
  wall(M, 17); wall(S, 6.4); wall(L, 3.2);
}
/** From far away: the same outlines with few triangles. */
function far(A, ctx) {
  const lean = (p) => (p.length > 4 ? p.filter((_, i) => i !== 2 && i !== 4) : p) /* the short pieces keep their last point, or the tower has gaps */, arc = (y, R, n, a = -1.35, b = 1.35) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [Math.cos(t) * R, y + Math.sin(t) * R]; }), up = (p, y0) => p.map(([r, y]) => [r, y + y0]);
  const one = (p, parts, balls) => A.at(p[0], ctx.wide.terrain.at(...p), p[1], 0, () => { parts.forEach((q, i) => { const steel = i === parts.length - 1; A.lathe('trim', lean(q), steel ? 5 : 10, steel ? '#8f867b' : IVORY); }); balls(); });
  one(MAIN, SHAFTS.main, () => { A.lathe('metal', arc(LOWER.y, LOWER.R, 8), 18, TEAL); A.lathe('metal', [[14.6, DECK - 0.5], [18.3, DECK], [14.3, DECK + 0.6]], 18, '#77706e'); A.lathe('metal', arc(UPPER.y, UPPER.R, 3, -1.15, -0.25), 14, TEAL); A.lathe('metal', arc(UPPER.y, UPPER.R, 5, -0.25, 1.33), 14, '#5d6a8c'); });
  one(SECOND, SHAFTS.second, () => A.lathe('metal', arc(WATER.y, WATER.R, 8), 16, TEAL)); one(THIRD, SHAFTS.third, () => {});
}
const LL = (x, z) => [29.3759 - z / 111320, 47.9775 + x / (111320 * Math.cos(29.3759 * Math.PI / 180))];
export const towers = { id: 'kuwait-towers', name: 'Kuwait Towers', at: LL(...MAIN), r: 23, replaces: [295611982, 1471548079, 1471548078, 1471548080, 1471548081, 1471548082, 295611984, 1476369192, 1476369193, 295611985, 295611983], preload: skin, build, far };
