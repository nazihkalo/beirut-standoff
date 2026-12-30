// Models that downtown does not have: umbrella pines, fan palms, rubbish containers, bus shelters, cables, and invented adverts.
import * as THREE from 'three';
import { hash } from '../world.js';
import { hardMaterial, foliageMaterial } from '../props-models.js';
import { LITE, handOver } from '../device.js';
import { streets } from '../cities/gulf.js';

// Downtown is flat, so its shaders measure heights from 0. Out here they must measure from the foot of each thing.
const hilly = (m, name) => { const f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f(s, r); s.vertexShader = s.vertexShader.replace('cameraPosition.y * .7071', '(cameraPosition.y - instanceMatrix[3].y) * .7071'); s.fragmentShader = s.fragmentShader.replace('smoothstep(.55, .0, vAt.y)', 'smoothstep(.55, .0, vLp.y)'); }; m.customProgramCacheKey = () => 'wide ' + name; return m; };
export const hardHere = () => hilly(hardMaterial(), 'hard'), foliageHere = (tex) => hilly(foliageMaterial(tex), 'leaf');

/** Turns a model round so that what stuck out to its right now sticks out to its left. */
export function mirrored(g) {
  const o = g.clone(); for (const k of ['position', 'normal']) { const a = o.attributes[k]; for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i)); }
  for (const a of Object.values(o.attributes)) for (let i = 0; i + 2 < a.count; i += 3) for (let c = 0; c < a.itemSize; c++) { const v = a.getComponent(i + 1, c); a.setComponent(i + 1, c, a.getComponent(i + 2, c)); a.setComponent(i + 2, c, v); }
  return o;
}

// ---------- hard things: colour, [paintable, roughness, metalness] on the vertices, as in ../props-models.js ----------
class Hard {
  constructor() { this.p = []; this.n = []; this.c = []; this.s = []; }
  add(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))); const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(mat[0]), n = g.attributes.position.count; for (const v of g.attributes.position.array) this.p.push(v); for (const v of g.attributes.normal.array) this.n.push(v); for (let i = 0; i < n; i++) { this.c.push(c.r, c.g, c.b); this.s.push(mat[1], mat[2], mat[3]); } return this; }
  box(w, h, l, x, y, z, mat, rx, ry, rz) { return this.add(new THREE.BoxGeometry(w, h, l), mat, x, y, z, rx, ry, rz); }
  cyl(r0, r1, h, x, y, z, mat, seg = 8, rx, rz) { return this.add(new THREE.CylinderGeometry(r1, r0, h, seg), mat, x, y, z, rx, 0, rz); }
  tri(a, b, c, mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); g.computeVertexNormals(); return this.add(g, mat); }
  done() { const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', this.p], ['normal', this.n], ['color', this.c], ['surf', this.s]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); return g; }
}
const GREEN = ['#ffffff', 1, 0.55, 0.05], BLACK = ['#17191a', 0, 0.8, 0], STEEL = ['#8d9193', 0, 0.45, 0.6], WHITE = ['#dfe2df', 0, 0.5, 0.1], IRON = ['#2b2e2f', 0, 0.6, 0.3], WIRE = ['#15161a', 0, 0.85, 0];

export function hardShapes() {
  const f = {}; let b = new Hard(); for (const [w, y, x] of [[0.09, 0.72, 0.05], [0.14, 0.6, 0.0], [0.09, 0.48, 0.05]]) b.box(0.05, w, 4.02, x, y, 0, STEEL); for (const z of [-1, 1]) b.box(0.1, 0.8, 0.06, -0.07, 0.36, z, STEEL); f.guard = b.done(); // four metres of steel guard rail along z
  b = new Hard(); // rubbish container on wheels, open towards +z
  b.box(1.36, 0.78, 0.86, 0, 0.66, 0, GREEN).box(1.44, 0.07, 0.95, 0, 1.06, 0, GREEN).box(1.4, 0.05, 0.6, 0, 1.17, -0.16, ['#d8d8d8', 1, 0.5, 0.05], 0.2).box(1.2, 0.02, 0.2, 0, 1.1, 0.33, BLACK).box(1.5, 0.05, 0.05, 0, 0.9, 0.46, GREEN); for (const x of [-0.52, 0.52]) for (const z of [-0.3, 0.3]) b.cyl(0.1, 0.1, 0.06, x, 0.1, z, BLACK, 10, 0, Math.PI / 2).box(0.05, 0.14, 0.1, x, 0.22, z, STEEL); for (const s of [-0.71, 0.71]) b.box(0.06, 0.12, 0.3, s, 0.84, 0, STEEL); f.container = b.done();
  b = new Hard(); for (const x of [-1.75, 1.75]) for (const z of [-0.55, 0.55]) b.box(0.08, 2.4, 0.08, x, 1.2, z, STEEL); // bus shelter, open towards +z
  b.box(3.9, 0.1, 1.6, 0, 2.45, 0.08, STEEL).box(3.7, 0.03, 1.4, 0, 2.38, 0.08, WHITE).box(3.42, 1.6, 0.02, 0, 1.35, -0.56, ['#8fa3a5', 0, 0.12, 0.2]).box(3.5, 0.05, 0.05, 0, 0.5, -0.55, STEEL).box(2.3, 0.05, 0.36, -0.3, 0.46, -0.28, STEEL); for (const x of [-1.2, 0.6]) b.box(0.06, 0.44, 0.3, x, 0.22, -0.28, STEEL); b.box(0.12, 2.05, 1.16, 1.75, 1.3, 0, IRON); f.shelter = b.done();
  b = new Hard().cyl(0.09, 0.05, 4.6, 0, 2.3, 0, IRON, 8).cyl(0.17, 0.12, 0.5, 0, 0.25, 0, IRON, 8).box(0.95, 0.05, 0.05, -0.42, 4.55, 0, IRON).box(0.5, 0.035, 0.035, -0.22, 4.33, 0, IRON, 0, 0, -0.9).cyl(0.17, 0.05, 0.2, -0.85, 4.42, 0, IRON, 10).cyl(0.12, 0.15, 0.08, -0.85, 4.3, 0, ['#ecebe2', 0, 0.2, 0], 10); f.lantern = b.done(); // promenade lamp
  // A car under a cloth: hood, roof and boot are only just to be guessed, and the hem hangs a hand above the ground.
  b = new Hard(); const CLOTH = ['#ffffff', 1, 0.92, 0], ribs = [[-2.32, 0.55, 0.7], [-2.2, 0.98, 0.84], [-1.45, 1.08, 0.88], [-0.95, 1.42, 0.86], [0.15, 1.46, 0.86], [0.95, 1.02, 0.88], [1.95, 0.9, 0.84], [2.24, 0.5, 0.7]].map(([z, h, w], i) => [[-w - 0.06, 0.17 + 0.05 * Math.sin(i * 2.1)], [-w - 0.02, 0.62], [-w * 0.93, h * 0.8], [-w * 0.66, h], [w * 0.66, h], [w * 0.93, h * 0.8], [w + 0.02, 0.62], [w + 0.06, 0.17 + 0.05 * Math.cos(i * 1.7)]].map(([x, y]) => [x + 0.02 * Math.sin(i * 5 + y * 9), y, z]));
  for (let i = 1; i < ribs.length; i++) for (let j = 1; j < 8; j++) { const p = ribs[i - 1][j - 1], q = ribs[i - 1][j], r = ribs[i][j], s = ribs[i][j - 1]; b.tri(p, s, r, CLOTH).tri(p, r, q, CLOTH); } for (const r of [ribs[0], ribs.at(-1)]) for (let j = 2; j < 8; j++) b.tri(r[0], r[j - 1], r[j], CLOTH); f.cover = b.done();
  // Cables. The length (z, -0.5 to 0.5) stretches to fit; everything else is in metres.
  const wires = (list, n = 6) => { const q = new Hard(), T = 0.014; for (const [x, y, sag, x2 = x, y2 = y] of list) { const P = (t) => [x + (x2 - x) * t, y + (y2 - y) * t - sag * 4 * t * (1 - t), t - 0.5]; for (let i = 0; i < n; i++) { const A = P(i / n), B = P((i + 1) / n); for (const [u, v] of [[T, 0], [0, T]]) { const a = [A[0] - u, A[1] - v, A[2]], c = [B[0] + u, B[1] + v, B[2]]; q.tri(a, [B[0] - u, B[1] - v, B[2]], c, WIRE).tri(a, c, [A[0] + u, A[1] + v, A[2]], WIRE); } } } const g = q.done(), N = g.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, 1, 0); return g; };
  f.line = wires([[-0.7, 7.62, 0.5], [0, 7.62, 0.62], [0.7, 7.62, 0.45], [0.1, 6.5, 0.95], [-0.1, 6.3, 1.25]]);
  f.across = wires([[0, 0, 0.35], [0.12, 0.1, 0.6, -0.3, -0.15], [-0.1, 0.02, 0.5, 0.25, 0.3], [-0.5, 0.3, 0.42, 0.1, 0.1]]); // generator subscriptions, house to house
  return f;
}

// ---------- trees ----------
const CELL = { ficusA: [0, 0], ficusB: [1, 0], olive: [3, 0], cypress: [0, 1], palm: [1, 1], bark: [2, 1], palmBark: [3, 1] }, uvIn = (c, u, v) => [(CELL[c][0] + 0.006 + u * 0.988) / 4, 1 - (CELL[c][1] + 0.006 + (1 - v) * 0.988) / 2];
class Leafy {
  constructor(seed) { this.p = []; this.n = []; this.u = []; this.c = []; this.s = []; this.i = []; this.k = seed * 1000; this.tint = [1, 1, 1]; }
  r(a = 0, b = 1) { return a + hash(++this.k) * (b - a); }
  vert(p, n, uv, c, s) { this.p.push(p[0], p[1], p[2]); this.n.push(n.x, n.y, n.z); this.u.push(uv[0], uv[1]); this.c.push(c * this.tint[0], c * this.tint[1], c * this.tint[2]); this.s.push(s); return this.p.length / 3 - 1; }
  tube(pts, r0, r1, cell, sides, shade) {
    let row = null; pts.forEach((p, i) => { const r = r0 + (r1 - r0) * i / (pts.length - 1), now = [], d = new THREE.Vector3(...pts[Math.min(i + 1, pts.length - 1)]).sub(new THREE.Vector3(...pts[Math.max(0, i - 1)])).normalize(), x = new THREE.Vector3(0.31, 0, 0.95).cross(d).normalize(), z = d.clone().cross(x); for (let k = 0; k <= sides; k++) { const a = k / sides * 6.2832, n = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(z, Math.sin(a)); now.push(this.vert([p[0] + n.x * r, p[1] + n.y * r, p[2] + n.z * r], n, uvIn(cell, k / sides * 0.6, i % 2), shade, 0)); } if (row) for (let k = 0; k < sides; k++) this.i.push(row[k], now[k], now[k + 1], row[k], now[k + 1], row[k + 1]); row = now; });
  }
  card(at, face, size, cell, normal, shade, roll, tall = 1) {
    const x = new THREE.Vector3().crossVectors(Math.abs(face.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), face).normalize(), y = new THREE.Vector3().crossVectors(face, x), c = Math.cos(roll), s = Math.sin(roll), X = x.clone().multiplyScalar(c).addScaledVector(y, s).multiplyScalar(size / 2), Y = y.clone().multiplyScalar(c).addScaledVector(x, -s).multiplyScalar(size * tall / 2), id = [];
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = at.clone().addScaledVector(X, a).addScaledVector(Y, b); id.push(this.vert([p.x, p.y, p.z], normal, uvIn(cell, (a + 1) / 2, (b + 1) / 2), shade, 0.8)); } this.i.push(id[0], id[1], id[2], id[0], id[2], id[3]);
  }
  /** One palm leaf bending outwards from the top of the trunk. */
  frond(top, a, lift, droop, len, wide, seg, shade) {
    let [x, y, z] = top, prev = null; const ca = Math.cos(a), sa = Math.sin(a); for (let s = 0; s <= seg; s++) { const q = s / seg, e = lift - droop * q * 1.25; if (s) { x += ca * Math.cos(e) * len / seg; z += sa * Math.cos(e) * len / seg; y += Math.sin(e) * len / seg; } const w = wide / 2 * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, q + 0.15))), N = new THREE.Vector3(ca * (0.35 - Math.sin(e) * 0.5), 0.9, sa * (0.35 - Math.sin(e) * 0.5)).normalize(), now = []; for (const [k, dy] of [[-1, -0.14], [0, 0], [1, -0.14]]) now.push(this.vert([x - sa * w * k, y + dy * w * 2, z + ca * w * k], N, uvIn('palm', 0.5 + k * 0.42, 0.02 + q * 0.97), shade * (0.7 + 0.3 * q), 0.5 + q)); if (prev) for (let k = 0; k < 2; k++) this.i.push(prev[k], now[k], now[k + 1], prev[k], now[k + 1], prev[k + 1]); prev = now; }
  }
  done() { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3], ['sway', this.s, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(this.i); return g; }
}
const levels = (f) => ({ near: f(0), mid: f(1), far: f(2) });
/** A pine beyond 120 m: a trunk and a flat, dense cap of a dozen cards. Whole woods of them are in view at once. */
export const pineAfar = () => stonePine(3);

/** Two metres of climber, along x, hanging from about two metres: ivy, jasmine or bougainvillea, by the colour it is given. */
export const climber = () => { const L = new Leafy(77), n = 46; for (let i = 0; i < n; i++) { const top = i < 16, x = L.r(-1, 1), y = top ? L.r(1.9, 2.3) : 2 - L.r(0, 1) * L.r(0.3, 1) * (1.1 + 0.7 * Math.sin(x * 4 + 1)), out = new THREE.Vector3(L.r(-0.4, 0.4), top ? 0.8 : 0.2, 1).normalize(); L.card(new THREE.Vector3(x, y, top ? L.r(-0.2, 0.25) : L.r(0.02, 0.16)), new THREE.Vector3(L.r(-0.5, 0.5), L.r(-0.2, 0.7), 1).normalize(), L.r(0.42, 0.72), i % 2 ? 'ficusA' : 'ficusB', out, L.r(0.75, 1.1), L.r(0, 6.28)); } return L.done(); };
/** Stone pine: a bare, slightly bent trunk, limbs that open like the ribs of an umbrella, and a flat, dense roof of needles. */
export const umbrellaPine = () => levels(stonePine);
function stonePine(l) {
  const L = new Leafy(41), F = [0.35, 6.6, 0.1], R = 3.7, base = 8.6; L.tube([[0, -0.3, 0], [0.05, 2.4, 0.04], [0.28, 4.8, 0.02], F], 0.2, 0.14, 'bark', [8, 5, 3, 3][l], 0.8);
  const ribs = [10, 6, 3, 0][l]; for (let i = 0; i < ribs; i++) { const a = i / ribs * 6.28 + L.r(-0.2, 0.2), r = R * L.r(0.5, 0.8); L.tube([[F[0], F[1] - 0.1, F[2]], [F[0] + Math.cos(a) * r * 0.42, 7.9, F[2] + Math.sin(a) * r * 0.42], [F[0] + Math.cos(a) * r, base + 0.45, F[2] + Math.sin(a) * r]], 0.1, 0.035, 'bark', l ? 3 : 4, 0.65); }
  const n = [430, 130, 40, 13][l], size = [0.82, 1.55, 2.75, 4.5][l]; for (let i = 0; i < n; i++) { const q = Math.sqrt((i + 0.5) / n), a = i * 2.39996 + L.r(-0.2, 0.2), edge = R * (1 + 0.1 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 7)), top = L.r() < 0.72, dome = 1.55 * Math.sqrt(Math.max(0, 1 - q * q)), y = base + (top ? dome * L.r(0.75, 1) + 0.25 : dome * L.r(0, 0.3)), out = new THREE.Vector3(Math.cos(a) * q * 0.8, top ? 0.9 : -0.25, Math.sin(a) * q * 0.8).normalize();
    L.card(new THREE.Vector3(F[0] + Math.cos(a) * q * edge, y, F[2] + Math.sin(a) * q * edge), out.clone().add(new THREE.Vector3(L.r(-0.55, 0.55), L.r(0, 0.4), L.r(-0.55, 0.55))).normalize(), size * L.r(0.8, 1.2), i % 3 ? 'cypress' : 'ficusB', out, (top ? 0.92 : 0.5) * L.r(0.82, 1.1), L.r(0, 6.28)); }
  return L.done();
}
/** Tall fan palm of the Corniche: a thin trunk of 11 m, a small round head and a skirt of dead leaves. */
export const fanPalm = () => levels((l) => {
  const L = new Leafy(52), H = 11, n = [9, 5, 3][l], top = [0.45, H, 0.15]; L.tint = [0.95, 0.95, 0.95]; L.tube(Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return [0.45 * t * t, -0.3 + (H + 0.3) * t, 0.15 * t]; }), 0.31, 0.2, 'bark', [9, 6, 4][l], 1.0);
  const live = [46, 26, 13][l], dead = [46, 20, 8][l], seg = [4, 2, 2][l]; L.tint = [1.1, 1.05, 0.85]; for (let i = 0; i < live; i++) { const t = i / live; L.frond([top[0], top[1] + 0.3 * (1 - t), top[2]], i * 2.39996, 1.4 - t * 2.1, 0.45 + t * 0.35, L.r(1.35, 1.7), l === 2 ? 1.6 : 1.15, seg, 0.8 + 0.3 * (1 - t)); }
  L.tint = [2.3, 1.35, 0.75]; for (let i = 0; i < dead; i++) L.frond([top[0], top[1] - 0.05 - hash(i) * 1.5, top[2]], i * 2.39996 + 1, -0.75 - hash(i + 9) * 0.6, 0.55, L.r(1.0, 2.1), l === 2 ? 1.1 : 0.75, 2, 0.62); return L.done();
});

/** Date palm as the cities plant it: a straight trunk trimmed all the way up, rough from the cut leaf stalks, and a full round crown; bunches of dates under it. */
export const datePalm = () => levels((l) => {
  const L = new Leafy(63), H = 6.4, n = [12, 6, 3][l], top = [0.1, H, 0.05]; L.tint = [0.7, 0.68, 0.66]; const at = (t) => [0.1 * t * t, -0.3 + (H + 0.3) * t, 0.05 * t]; if (l) L.tube(Array.from({ length: n }, (_, i) => at(i / (n - 1))), 0.3, 0.25, 'palmBark', [0, 6, 4][l], 1); else for (let i = 0; i < n; i++) L.tube([at(i / n), at((i + 0.96) / n)], 0.255, 0.32, 'palmBark', 9, 0.85 + 0.25 * hash(i)); // each ring of cut stalks stands out over the one below
  L.tint = [0.8, 0.7, 0.55]; L.tube([[0.1, H - 0.7, 0.05], [0.1, H + 0.15, 0.05]], 0.3, 0.46, 'palmBark', [9, 6, 4][l], 0.9);
  const live = [74, 36, 17][l], seg = [6, 4, 2][l]; L.tint = [0.86, 0.98, 0.92]; for (let i = 0; i < live; i++) { const t = i / live; L.frond([top[0], top[1] + 0.25 * (1 - t), top[2]], i * 2.39996, 1.42 - t * 1.75, 0.85 + t * 0.55, L.r(3.0, 3.9) * (0.82 + 0.18 * Math.sin(t * 3.14)), l === 2 ? 1.35 : 0.85, seg, 0.78 + 0.32 * (1 - t)); }
  if (l < 2) { L.tint = [1.9, 1.05, 0.35]; for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3; L.card(new THREE.Vector3(top[0] + Math.cos(a) * 0.62, top[1] - 0.45, top[2] + Math.sin(a) * 0.62), new THREE.Vector3(Math.cos(a), 0.1, Math.sin(a)), 0.7, 'cypress', new THREE.Vector3(Math.cos(a), 0.3, Math.sin(a)).normalize(), 0.7, 0, 1.2); } }
  return L.done();
});

// ---------- for streets.green and the street furniture of streets.stuff: see props-green.js ----------
/** Two metres of clipped hedge along z, one metre high and wide: a dark, dense body, near by with leaves all over it. */
export const hedgePiece = (l) => {
  const L = new Leafy(91); const face = (P, n, q) => { L.tint = [0.42 * q, 0.86 * q, 0.2 * q]; const id = P.map((p, i) => L.vert(p, n, uvIn('bark', [0.1, 0.9, 0.9, 0.1][i], [0.1, 0.1, 0.9, 0.9][i]), p[1] > 0.5 ? 1 : 0.5, 0)); L.i.push(id[0], id[1], id[2], id[0], id[2], id[3]); }, w = l ? 0.5 : 0.44, h = l ? 1 : 0.95, V = (x, y, z) => new THREE.Vector3(x, y, z);
  face([[w, 0, 1], [w, 0, -1], [w, h, -1], [w, h, 1]], V(1, 0.25, 0), 1); face([[-w, 0, -1], [-w, 0, 1], [-w, h, 1], [-w, h, -1]], V(-1, 0.25, 0), 1); face([[-w, h, 1], [w, h, 1], [w, h, -1], [-w, h, -1]], V(0, 1, 0), 1.25); face([[-w, 0, 1], [w, 0, 1], [w, h, 1], [-w, h, 1]], V(0, 0.25, 1), 1); face([[w, 0, -1], [-w, 0, -1], [-w, h, -1], [w, h, -1]], V(0, 0.25, -1), 1);
  L.tint = [1, 1, 1]; for (let i = 0, n = l ? 0 : 64; i < n; i++) { const k = i % 5, s = k < 2 ? 1 : -1, y = L.r(0.12, 0.92), z = L.r(-1, 1), at = k === 4 ? V(L.r(-0.4, 0.4), 0.96, z) : V(s * 0.45, y, z), n1 = k === 4 ? V(0, 1, 0) : V(s, 0.3, 0).normalize(); L.card(at, n1.clone().add(V(L.r(-0.3, 0.3), L.r(-0.2, 0.3), L.r(-0.3, 0.3))).normalize(), 0.42, i % 2 ? 'ficusA' : 'ficusB', n1, (0.55 + 0.45 * at.y) * L.r(0.85, 1.1), L.r(0, 6.28)); } return L.done();
};
/** A tree clipped to a dense ball on a short trunk, 4.6 m high. */
export const roundTree = (l) => {
  const L = new Leafy(95), Y = 3.1, R = 1.5, core = new THREE.IcosahedronGeometry(l === 2 ? R : R * 0.84, l === 2 ? 1 : 1), P = core.attributes.position; L.tube([[0, -0.2, 0], [0.05, 1, 0.02], [0, 2, 0]], 0.13, 0.1, 'bark', [7, 5, 3][l], 0.8);
  L.tint = l === 2 ? [0.5, 0.98, 0.26] : [0.34, 0.7, 0.17]; for (let i = 0; i < P.count; i++) { const p = new THREE.Vector3().fromBufferAttribute(P, i), n = p.clone().normalize(), k = 1 + 0.07 * Math.sin(p.x * 5 + p.y * 3) + 0.05 * Math.sin(p.z * 7); L.i.push(L.vert([p.x * k, Y + p.y * k * 0.95, p.z * k], n, uvIn('bark', 0.5 + n.x * 0.4, 0.5 + n.z * 0.4), 0.72 + 0.3 * n.y, 0.3)); }
  L.tint = [1, 1, 1]; for (let i = 0, n = [190, 70, 0][l]; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, q = Math.sqrt(1 - y * y), a = i * 2.39996, d = new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q); L.card(d.clone().multiplyScalar(R * L.r(0.86, 0.98)).add(new THREE.Vector3(0, Y, 0)), d.clone().add(new THREE.Vector3(L.r(-0.4, 0.4), L.r(-0.3, 0.4), L.r(-0.4, 0.4))).normalize(), [0.62, 1][l], i % 2 ? 'ficusA' : 'ficusB', d, (0.8 + 0.25 * y) * L.r(0.85, 1.1), L.r(0, 6.28)); } return L.done();
};
/** A post against parking, 0.95 m, in bands of two colours. */
export const postShape = (a, b) => { const p = new Hard(); for (let i = 0; i < 5; i++) p.cyl(0.055, 0.055, 0.19, 0, 0.095 + i * 0.19, 0, [i % 2 ? b : a, 0, 0.5, 0], 8); return p.cyl(0.058, 0.02, 0.04, 0, 0.97, 0, [a, 0, 0.5, 0], 8).done(); };
/** Two metres of railing along z, in the colour of the entry: `arch` upright bars that meet in pointed arches, `bars` plain uprights, `tubes` two pipes, `wall` a low parapet. */
export const railShape = (style) => {
  const p = new Hard(), W = ['#ffffff', 1, 0.45, 0.05]; if (style === 'wall') return p.box(0.22, 0.8, 2.01, 0, 0.4, 0, W).box(0.32, 0.1, 2.01, 0, 0.85, 0, W).done();
  p.box(0.07, 1.12, 0.07, 0, 0.56, -1, W); if (style === 'tubes') { for (const y of [0.5, 1]) p.box(0.055, 0.055, 2, 0, y, 0, W); return p.done(); } p.box(0.045, 0.045, 2, 0, 0.16, 0, W).box(0.045, 0.05, 2, 0, 1.05, 0, W); const n = 8; for (let i = 0; i < n; i++) p.box(0.022, 0.88, 0.022, 0, 0.6, -0.875 + i * 0.25, W);
  if (style === 'arch') for (let i = 0; i < n; i++) for (const s of [-1, 1]) p.box(0.02, 0.17, 0.022, 0, 0.97, -1 + (i + 0.5) * 0.25 - s * 0.031, W, s * 0.72); return p.done();
};
/** Roof of cloth over one parking place, on a steel arm from behind it. The car faces +z. */
export const shadeShape = () => {
  const p = new Hard(), C = ['#ffffff', 1, 0.9, 0], S = ['#c9ccca', 0, 0.5, 0.4], rows = [[-2.5, 2.35], [-0.9, 2.72], [0.9, 2.78], [2.6, 2.5]]; for (let i = 1; i < rows.length; i++) { const [z0, y0] = rows[i - 1], [z1, y1] = rows[i]; p.tri([-1.31, y0, z0], [1.31, y1, z1], [1.31, y0, z0], C).tri([-1.31, y0, z0], [-1.31, y1, z1], [1.31, y1, z1], C); }
  return p.box(0.12, 2.6, 0.12, 0, 1.3, 2.55, S).box(0.08, 0.1, 5, 0, 2.62, 0.05, S, -0.02).box(2.62, 0.06, 0.06, 0, 2.34, -2.5, S).box(2.62, 0.06, 0.06, 0, 2.49, 2.6, S).done();
};
/** One metre of the city's own garden wall along x (`stuff.wall`): colour, cap, high, a lattice panel, balls on the piers. */
export const wallShape = ({ colour = '#e6dcc4', cap = '#efe8d6', high = 1.9, lattice = null, balls = false }) => {
  const p = new Hard(), M = [colour, 0, 0.95, 0], C = [cap, 0, 0.9, 0], low = lattice ? high * 0.5 : high; p.box(1, low, 0.24, 0, low / 2, 0, M); if (lattice) { p.box(0.16, high, 0.28, -0.42, high / 2, 0, M).box(0.84, high * 0.42, 0.03, 0.08, low + high * 0.23, 0, ['#3a352c', 0, 0.9, 0]); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) p.box(0.03, high * 0.5, 0.07, -0.23 + i * 0.21, low + high * 0.23, 0, [lattice, 0, 0.45, 0.3], 0, 0, s * 0.42); }
  p.box(1, 0.1, 0.36, 0, high + 0.05, 0, C); if (balls) p.add(new THREE.SphereGeometry(0.12, 8, 6), C, -0.42, high + 0.21, 0); return p.done();
};

// ---------- invented adverts: nothing here is a real company, person or cause ----------
const W = 512, H = 256, SW = 1024, SH = 1456;
export const wideCell = (id) => { const i = Math.floor(hash(id + 2) * 8); return [(i % 2 * W + 1) / SW, 1 - (Math.floor(i / 2) * H + H - 1) / SH, (W - 2) / SW, (H - 2) / SH]; };
export const tallCell = (id) => { const i = Math.floor(hash(id + 1) * 4); return [(i * 256 + 1) / SW, 1 - (1024 + 431) / SH, 254 / SW, 430 / SH]; };
export function adverts() {
  const wide = streets().stuff.adverts;
  const k = LITE ? 0.5 : 1, c = document.createElement('canvas'); c.width = SW * k; c.height = SH * k; const x = c.getContext('2d'); x.scale(k, k); x.textAlign = 'center'; x.textBaseline = 'middle';
  const text = (t, X, Y, size, col, most) => { const font = /[\u0600-\u06ff]/.test(t) ? '"Geeza Pro", "Noto Naskh Arabic", "Segoe UI", sans-serif' : '"Avenir Next", "Helvetica Neue", "Segoe UI", sans-serif'; do x.font = `700 ${size}px ${font}`; while (x.measureText(t).width > most && --size > 10); x.fillStyle = col; x.fillText(t, X, Y); }, disc = (X, Y, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); };
  const badge = (kind, X, Y, r, ink, paper) => {
    if (kind === 'sun') { disc(X, Y, r * 0.62, ink); x.strokeStyle = ink; x.lineWidth = r * 0.12; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; x.beginPath(); x.moveTo(X + Math.cos(a) * r * 0.76, Y + Math.sin(a) * r * 0.76); x.lineTo(X + Math.cos(a) * r, Y + Math.sin(a) * r); x.stroke(); } }
    else if (kind === 'moon') { disc(X, Y, r * 0.8, ink); disc(X + r * 0.36, Y - r * 0.2, r * 0.68, paper); }
    else if (kind === 'cup') { x.fillStyle = ink; x.beginPath(); x.moveTo(X - r * 0.7, Y - r * 0.3); x.quadraticCurveTo(X - r * 0.5, Y + r * 0.8, X, Y + r * 0.8); x.quadraticCurveTo(X + r * 0.5, Y + r * 0.8, X + r * 0.7, Y - r * 0.3); x.fill(); x.strokeStyle = ink; x.lineWidth = r * 0.12; x.beginPath(); x.arc(X + r * 0.72, Y + r * 0.1, r * 0.26, -1.5, 1.7); x.stroke(); for (const d of [-0.25, 0.1]) { x.beginPath(); x.moveTo(X + d * r, Y - r * 0.45); x.quadraticCurveTo(X + (d + 0.2) * r, Y - r * 0.7, X + d * r, Y - r); x.stroke(); } }
    else if (kind === 'wave') { x.strokeStyle = ink; x.lineWidth = r * 0.16; for (let i = 0; i < 3; i++) { x.beginPath(); for (let q = 0; q <= 20; q++) x.lineTo(X - r + q / 10 * r, Y - r * 0.5 + i * r * 0.5 + Math.sin(q * 0.7) * r * 0.16); x.stroke(); } }
    else if (kind === 'leaf') { x.fillStyle = ink; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { x.beginPath(); x.ellipse(X + s * r * 0.38, Y - r * 0.6 + i * r * 0.55, r * 0.4, r * 0.15, -s * 0.6, 0, 7); x.fill(); } x.fillRect(X - r * 0.04, Y - r * 0.9, r * 0.08, r * 1.8); }
    else { x.fillStyle = ink; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(X, Y - r + i * r * 0.36); x.lineTo(X - r * (0.35 + i * 0.17), Y - r * 0.5 + i * r * 0.4); x.lineTo(X + r * (0.35 + i * 0.17), Y - r * 0.5 + i * r * 0.4); x.fill(); } x.fillRect(X - r * 0.07, Y + r * 0.6, r * 0.14, r * 0.35); } };
  const paint = (X, Y, w, h, [a, b, ar, la, ink, kind]) => { x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); const g = x.createLinearGradient(X, Y, X + w * 0.4, Y + h); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(X, Y, w, h); if (w > h) { badge(kind, X + 100, Y + h / 2, 66, ink, a); text(ar, X + 335, Y + 100, 58, ink, 310); text(la, X + 335, Y + 176, 26, ink, 310); } else { badge(kind, X + w / 2, Y + 150, 82, ink, a); text(ar, X + w / 2, Y + 312, 46, ink, w - 30); text(la, X + w / 2, Y + 374, 20, ink, w - 30); } x.restore(); };
  wide.forEach((q, i) => paint(i % 2 * W, Math.floor(i / 2) * H, W, H, q)); [0, 2, 5, 4].forEach((q, i) => paint(i * 256, 1024, 256, 432, wide[q]));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return handOver(t);
}
