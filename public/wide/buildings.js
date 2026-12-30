// Ordinary buildings of one square, made by the same grammar as downtown's and then packed for the graphics chip.
// Close by, a quarter of a square shows everything. Further off it shows a lean copy without ledges, slabs and roof clutter, with equal bays of a floor drawn as one.
import * as THREE from 'three';
import { tileBuilder } from '../facades.js';
import { facadeMaterials, L } from '../facadekit.js';
import { dress, undress } from './far-style.js';
import { restyle, strips, furnish, railing, lists as added } from './buildings-life.js';
import { LITE } from '../device.js';
import { look } from '../cities/gulf.js';
import { here, onCity } from '../cities/here.js';
import { inRing, hash } from '../world.js';

const NEAR = LITE ? 48 : 95, FINE = LITE ? 30 : 60, SLACK = 12, HIGH = LITE ? 13 : 23; // metres: full buildings, small clutter, room before switching back, and how high up a house small clutter goes
const Half = globalThis.Float16Array || Float32Array, ORDER = [0, 1, 3, 2]; // quarters in a ring, so that neighbours can be drawn in one go

/** Height of the ground floor for an outline on this ground. On a slope it lies near the top of the ground around it, so that no front is buried; downhill a lower storey or a base wall fills the gap (see footing). */
export function middle(pts, terrain) {
  const H = []; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], m = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 6)); for (let k = 0; k < m; k++) H.push(terrain.at(p[0] + (q[0] - p[0]) * k / m, p[1] + (q[1] - p[1]) * k / m)); });
  H.sort((a, b) => a - b); return H[0] + 0.3 > H.at(-1) ? H[0] : Math.min(H[0] + 12, H[Math.floor((H.length - 1) * 0.9)]);
}
/** Height of a building's ground floor, for everything that is fixed to its walls. Parts stand on the floor of their whole building. */
export function baseOf(b, wide) { const h = b.host || b; return h.base ??= middle(h.pts, wide.terrain); }

/** The corners of quad after quad: 0 1 2, 0 2 3, 4 5 6 ... The same for every mesh, so all share one list, two bytes a corner where that is enough. A bigger one replaces it when a mesh needs more. */
const orders = {}; function order(quads) {
  const T = quads * 4 > 65535 ? Uint32Array : Uint16Array, had = orders[T.name]; if (had && had.count >= quads * 6) return had; const n = T === Uint16Array ? 16383 : Math.ceil(quads * 1.3), a = new T(n * 6); for (let q = 0, i = 0; q < n * 4; q += 4) { a[i++] = q; a[i++] = q + 1; a[i++] = q + 2; a[i++] = q; a[i++] = q + 2; a[i++] = q + 3; }
  return (orders[T.name] = new THREE.BufferAttribute(a, 1));
}
const FULL = 32767 / 64; // steps a metre where 16 bits have to do
/** Quads in 32 aligned bytes a corner instead of 39, without a second copy once they are drawn. (Positions stay floats: rounded ones open hairline cracks.) */
class Pack {
  constructor(ox, oy, oz) { this.o = [ox, oy, oz]; this.n = 0; this.room(256); }
  room(q) { const grow = (T, old, k) => { const a = new T(q * 4 * k); if (old) a.set(old); return a; }; this.p = grow(Float32Array, this.p, 3); this.m = grow(Int8Array, this.m, 4); this.u = grow(Half, this.u, 2); this.k = grow(Half, this.k, 4); this.c = grow(Uint8Array, this.c, 4); this.max = q; }
  /** Copies quad q of the plain lists `s`. */
  add(s, q) {
    const t = q * 12; if (!(Math.abs(s.p[t] + s.p[t + 4] + s.p[t + 8] + s.p[t + 9]) < 1e6)) return; // a broken outline must not spoil the whole square
    if (this.n === this.max) this.room(this.max * 2); const [ox, oy, oz] = this.o; let u0 = Infinity, v0 = Infinity; for (let i = 0; i < 4; i++) { u0 = Math.min(u0, s.u[q * 8 + i * 2]); v0 = Math.min(v0, s.u[q * 8 + i * 2 + 1]); } u0 = Math.floor(u0 + 1e-3); v0 = Math.floor(v0 + 1e-3); // surfaces repeat, so whole repeats can go: half floats are exact near zero
    for (let i = 0; i < 4; i++) { const a = q * 4 + i, b = this.n * 4 + i; this.p[b * 3] = s.p[a * 3] - ox; this.p[b * 3 + 1] = s.p[a * 3 + 1] - oy; this.p[b * 3 + 2] = s.p[a * 3 + 2] - oz; for (let k = 0; k < 3; k++) { this.m[b * 4 + k] = s.n[a * 3 + k]; this.k[b * 4 + k] = s.k[a * 3 + k]; } this.u[b * 2] = s.u[a * 2] - u0; this.u[b * 2 + 1] = s.u[a * 2 + 1] - v0; for (let k = 0; k < 4; k++) this.c[b * 4 + k] = s.c[a * 4 + k]; }
    this.n++;
  }
  /** `small`: positions in 16 bits, steps of 2 mm. For loose things only, walls would show cracks. Not where something reaches further than 64 m from the middle. */
  mesh(mat, small = false) {
    const g = new THREE.BufferGeometry(), v = this.n * 4; let mid = [0, 0, 0], at = null;
    if (small) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < v * 3; i++) { const e = i % 3, x = this.p[i]; if (x < lo[e]) lo[e] = x; if (x > hi[e]) hi[e] = x; } mid = lo.map((a, e) => (a + hi[e]) / 2); if (lo.every((a, e) => hi[e] - a < 127)) { at = new Int16Array(v * 4); for (let i = 0; i < v; i++) for (let e = 0; e < 3; e++) at[i * 4 + e] = Math.round((this.p[i * 3 + e] - mid[e]) * FULL); } }
    const put = (name, a, k, norm) => g.setAttribute(name, new THREE.BufferAttribute(a.slice(0, v * k), k, norm)); g.setIndex(order(this.n)); g.setDrawRange(0, this.n * 6); if (at) g.setAttribute('position', new THREE.BufferAttribute(at, 4)); else put('position', this.p, 3, false); put('normal', this.m, 4, true); put('fuv', this.u, 2, false); put('cell', this.k, 4, false); put('tint', this.c, 4, true);
    g.computeBoundingBox(); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
    for (const a of Object.values(g.attributes)) a.onUpload(function () { this.array = new this.array.constructor(0); });
    this.p = this.m = this.u = this.k = this.c = null; const o = new THREE.Mesh(g, mat); o.position.set(...this.o); if (at) { o.position.add(new THREE.Vector3(...mid)); o.scale.setScalar(1 / FULL); } o.userData.all = this.n * 6; o.receiveShadow = true; o.updateMatrix(); o.matrixAutoUpdate = false; return o;
  }
}

/** The plain lists of a mesh made by the grammar. */
const lists = (o) => { const a = o.geometry.attributes, s = { p: a.position.array, n: a.normal.array, u: a.fuv.array, k: a.cell.array, c: a.tint.array }; s.q = s.p.length / 12; o.geometry.dispose(); return s; };

/** Ledges, slab edges and copings: under two pixels a hundred metres away, and their shadows are lost anyway. Narrow upright pieces are wall and stay. */
function thin(s, q) { const P = s.p, i = q * 12, flat = Math.abs(s.n[i + 1]) > 60; if (!flat) return Math.abs(P[i + 10] - P[i + 1]) < 0.32; return Math.min(Math.hypot(P[i + 3] - P[i], P[i + 5] - P[i + 2]), Math.hypot(P[i + 9] - P[i], P[i + 11] - P[i + 2])) < 0.32 && P[i + 9] !== P[i]; }

/** What nobody sees from the street a house away: ledges, crumbs, and the inner side of balcony walls. */
function small(s, q, b) { if (thin(s, q)) return true; const P = s.p, i = q * 12; if (Math.abs(s.n[i + 1]) > 20) return false; const w = Math.hypot(P[i + 3] - P[i], P[i + 5] - P[i + 2]), h = P[i + 10] - P[i + 1]; if (h > 1.3) return false; return w * h < 0.12 || inRing((P[i] + P[i + 3]) / 2 + s.n[i] / 90, (P[i + 2] + P[i + 5]) / 2 + s.n[i + 2] / 90, b.pts); }

/** Ironwork that takes paint and rust: the grammar's is black. `tint` is the paint, its last number the rust; plain white leaves it as it was. */
let rusty = null; onCity(() => { rusty?.dispose(); rusty = null; }); function railings(iron) {
  if (rusty?.userData.of === iron) return rusty; rusty?.dispose(); rusty = iron.clone(); rusty.userData = { of: iron }; rusty.customProgramCacheKey = () => 'facadeRail' + here.place.id; rusty.onBeforeCompile = (s, r) => { iron.onBeforeCompile(s, r);
    s.fragmentShader = s.fragmentShader.replace('float roughnessFactor =', `if (vTint.r < .99) { float eaten = smoothstep(1. - vTint.w * .85, 1.15 - vTint.w * .85, texture2D(tN, vec2(dot(vWP, fT), vWP.y) * .9).g * .6 + texture2D(tN, vec2(dot(vWP, fT), vWP.y) * .23).r * .55); diffuseColor.rgb = mix(pow(vTint.rgb, vec3(2.2)), mix(vec3(.21, .075, .03), vec3(.09, .035, .02), fine), eaten) * (.75 + .5 * mid); }
      float roughnessFactor =`); }; return rusty;
}

/** Sides without a street before them are often bare: a thin stand-in neighbour before the middle of such a wall makes the grammar leave it blank. */
function* partyWalls(t) {
  const out = [], segs = []; for (const r of t.roads) if (!r.tunnel && r.kind !== 'service') for (let i = 1; i < r.pts.length; i++) segs.push([r.pts[i - 1], r.pts[i], r.width / 2]);
  for (const b of t.buildings) { if (b.custom || b.hidden || b.stone || b.h < 9 || b.h > 30 /* towers have windows all round */ || b.holes.length || b.pts.length > 14) continue; let turn = 0; b.pts.forEach((p, i) => { const q = b.pts[(i + 1) % b.pts.length]; turn += p[0] * q[1] - q[0] * p[1]; }); const k = turn > 0 ? 1 : -1, sides = [];
    b.pts.forEach((p, i) => { const q = b.pts[(i + 1) % b.pts.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 5) return; const u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [u[1] * k, -u[0] * k], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], x = m[0] + n[0] * 5, z = m[1] + n[1] * 5; let d = 99;
      for (const [A, B, w] of segs) { const dx = B[0] - A[0], dz = B[1] - A[1], s = Math.max(0, Math.min(1, ((x - A[0]) * dx + (z - A[1]) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - A[0] - dx * s, z - A[1] - dz * s) - w); } sides.push({ d, u, n, m, i }); });
    sides.sort((p, q) => p.d - q.d); sides.slice(1).forEach((s) => { if (s.d < 7 || hash(b.id % 1e6 + s.i * 71) > 0.6) return; const P = (a, c) => [s.m[0] + s.u[0] * a + s.n[0] * c, s.m[1] + s.u[1] * a + s.n[1] * c]; out.push({ id: 1, pts: [P(-0.9, 0.35), P(0.9, 0.35), P(0.9, 0.9), P(-0.9, 0.9)], h: b.h + 9, minH: 0, kind: 'yes' }); }); yield; }
  return out;
}

/** Years of rain and soot: walls darken in uneven upright streaks below the roof and near the ground, each house more or less. Only changes corner colours. */
function weather(s, b) {
  const base = b.minH, H = b.h - base, wear = (b.host || b).life?.d.wear ?? 0.6, old = (0.12 + 0.34 * hash(b.id % 1e6 + 83)) * wear; if (b.stone || H < 4) return s; let lo = Infinity; for (let i = 1; i < s.p.length; i += 3) lo = Math.min(lo, s.p[i]);
  for (let v = 0; v < s.p.length / 3; v++) { if (Math.abs(s.n[v * 3 + 1]) > 60) continue; const y = (s.p[v * 3 + 1] - lo) / H, a = Math.round(s.p[v * 3] * 1.3), c = Math.round(s.p[v * 3 + 2] * 1.3), r = hash(Math.abs(a * 73 + c * 179)), k = 1 - old * r * (0.35 + 0.65 * y * y) - (y < 0.03 ? 0.1 : 0); for (let e = 0; e < 3; e++) s.c[v * 4 + e] *= k; }
  return s;
}

/** Which quads of a building are seen from afar, with rows of equal bays joined. Changes nothing in `s`. */
function lean(s, b) {
  const out = { p: [], n: [], u: [], k: [], c: [], q: 0 }, P = s.p, E = b.pts.length; let last = null;
  for (let q = 0; q < s.q; q++) {
    const i = q * 12, ny = s.n[i + 1], ax = P[i + 3] - P[i], ay = P[i + 4] - P[i + 1], az = P[i + 5] - P[i + 2], bx = P[i + 6] - P[i], by = P[i + 7] - P[i + 1], bz = P[i + 8] - P[i + 2], area = Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx), w = Math.hypot(ax, ay, az), h = area / (w || 1);
    if (area < 1.2 || w < 0.4) continue;
    if (Math.abs(ny) > 90) { if (ny < 0 || Math.min(w, h) < 1.6) continue; } // slabs, copings and undersides
    else if (Math.abs(ny) < 20) {
      if (h < 0.7) continue; const x = (P[i] + P[i + 6]) / 2, z = (P[i + 2] + P[i + 8]) / 2, fx = s.n[i] / 127, fz = s.n[i + 2] / 127;
      if (!inRing(x - fx * 0.2, z - fz * 0.2, b.pts)) { // it hangs in front of the wall: only broad parapets of balconies count, and only their outside
        if (w < 2.2 || h > 1.2) { if (h < 1.6) continue; } let near = 9, side = 0; for (let e = 0; e < E; e++) { const A = b.pts[e], B = b.pts[(e + 1) % E], dx = B[0] - A[0], dz = B[1] - A[1], t = Math.max(0, Math.min(1, ((x - A[0]) * dx + (z - A[1]) * dz) / (dx * dx + dz * dz || 1))), rx = x - A[0] - dx * t, rz = z - A[1] - dz * t, d = Math.hypot(rx, rz); if (d < near) { near = d; side = rx * fx + rz * fz; } }
        if (near > 0.3 && side < 0) continue; }
    }
    // Joins the next bay of the same floor.
    const c = last; if (c && Math.abs(ny) < 20 && s.k[i] === c.lay && Math.abs(P[i] - c.x) < 0.01 && Math.abs(P[i + 1] - c.y) < 0.01 && Math.abs(P[i + 2] - c.z) < 0.01 && Math.abs(P[i + 7] - c.top) < 0.01 && Math.abs(s.n[i] - c.nx) < 2 && Math.abs(s.n[i + 2] - c.nz) < 2 && Math.abs(s.k[i + 1] - c.wide) < 0.05) {
      const a = c.at, wide = s.u[q * 8 + 2] - s.u[q * 8]; for (const k of [3, 4, 5, 6, 7, 8]) out.p[a * 12 + k] = P[i + k]; out.u[a * 8 + 2] += wide; out.u[a * 8 + 4] += wide; Object.assign(c, { x: P[i + 3], y: P[i + 4], z: P[i + 5] }); continue; }
    for (let k = 0; k < 12; k++) { out.p.push(P[i + k]); out.n.push(s.n[i + k]); out.k.push(s.k[i + k]); } for (let k = 0; k < 8; k++) out.u.push(s.u[q * 8 + k]); for (let k = 0; k < 16; k++) out.c.push(s.c[q * 16 + k]);
    last = { at: out.q++, lay: s.k[i], wide: s.k[i + 1], x: P[i + 3], y: P[i + 4], z: P[i + 5], top: P[i + 7], nx: s.n[i], nz: s.n[i + 2] };
  }
  return out;
}

/** From the ground up to the ground floor, so that nothing floats on a slope: a bare base wall, and where a whole storey fits, a lower floor with garages, shops and windows. */
function footing(b, y, wide, col) {
  const s = { p: [], n: [], u: [], k: [], c: [], q: 0 }, wall = [col[0] * 0.86, col[1] * 0.85, col[2] * 0.83]; let turn = 0; b.pts.forEach((p, i) => { const q = b.pts[(i + 1) % b.pts.length]; turn += p[0] * q[1] - q[0] * p[1]; }); const ring = turn > 0 ? [...b.pts].reverse() : b.pts;
  const ground = (x, z) => Math.min(wide.terrain.at(x, z), wide.y(x, z));
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 0.05) return; const t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], nx = -t[1] * 127, nz = t[0] * 127, m = Math.max(1, Math.round(l / 3.9)), w = l / m, G = Array.from({ length: m + 1 }, (_, k) => ground(p[0] + t[0] * w * k, p[1] + t[1] * w * k));
    const put = (a, z, y0, y1, uv, lay, cw, ch, c, look = 255) => { s.p.push(p[0] + t[0] * a, y0, p[1] + t[1] * a, p[0] + t[0] * z, y0, p[1] + t[1] * z, p[0] + t[0] * z, y1, p[1] + t[1] * z, p[0] + t[0] * a, y1, p[1] + t[1] * a); for (let k = 0; k < 4; k++) { s.n.push(nx, 0, nz); s.k.push(lay, cw, ch); s.c.push(c[0], c[1], c[2], look); } s.u.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]); s.q++; }, bare = (a, z, y0, y1) => { if (y1 - y0 > 0.02) put(a, z, y0, y1, [a / 3.5, 0, z / 3.5, (y1 - y0) / 3.5], L.concrete, 3.5, 3.5, wall); };
    const F = 3.1; if (l < 5 || y - Math.min(...G) < F) { bare(0, l, Math.min(...G) - 0.45, y); return; }
    for (let k = 0; k < m; k++) { const hi = Math.max(G[k], G[k + 1]), lo = Math.min(G[k], G[k + 1]) - 0.45, n = b.stone ? 0 : Math.floor((y - hi + 0.25) / F); if (w < 2.4 || n < 1) { bare(k * w, k * w + w, lo, y); continue; } for (let f = 0; f < n; f++) { const r = hash(b.id % 1e5 + k * 17 + f * 71 + i * 7), last = f === n - 1; put(k * w, k * w + w, y - (f + 1) * F, y - f * F, [0, 0, 1, 1], last ? (r < 0.4 ? L.gate : r < 0.55 ? L.flatDoorShop : r < 0.72 ? L.flatWin : L.concrete) : r < 0.6 ? L.flatWin : L.flatBlind, w, F, wall, 1 + 250 * r); } bare(k * w, k * w + w, lo, y - n * F); } });
  return s;
}

/** Are the balconies of this house walled (true) or railed? A walled one has a parapet just above the edge of its slab. */
function isSolid(s, look) { const o = look.slabs[0]; if (!o) return false; for (let q = 0; q < s.q; q++) { const i = q * 12; if (s.k[i] === L.plaster && Math.abs(s.p[i + 1] - o.y - 0.2) < 0.02 && Math.abs(s.p[i + 10] - s.p[i + 1] - 0.95) < 0.02) return true; } return false; }

/** Seen by the two wider shadow maps only (layers 1 and 2, see sortCasters in render.js), never drawn: plain boxes a hand inside the walls. The lean copy as a caster took ten times the triangles. */
const SHADE = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
function* shade(list, x, y, z) {
  const p = [], idx = []; let k = 0; for (const { b, base } of list) { if (++k % 12 === 0) yield;
    const ring = [...b.pts], n = ring.length; let turn = 0; ring.forEach((a, i) => { const q = ring[(i + 1) % n]; turn += a[0] * q[1] - q[0] * a[1]; }); if (turn < 0) ring.reverse(); // now every inside lies to the left of its walls
    const at = p.length / 3, top = base + b.h - (b.roof?.rise || 0), low = base + b.minH - (b.minH < 1 ? 3 : 0), pts = ring.map((a, i) => { const o = ring[(i + n - 1) % n], q = ring[(i + 1) % n], dx = q[0] - o[0], dz = q[1] - o[1], l = Math.hypot(dx, dz) || 1; return new THREE.Vector2(a[0] - dz / l * 0.2, a[1] + dx / l * 0.2); });
    for (const h of [low, top]) for (const a of pts) p.push(a.x - x, h - y, a.y - z); for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(at + i, at + j, at + n + j, at + i, at + n + j, at + n + i); } for (const f of THREE.ShapeUtils.triangulateShape(pts, [])) idx.push(at + n + f[0], at + n + f[1], at + n + f[2]); }
  yield; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setIndex(idx); g.computeBoundingSphere(); const m = new THREE.Mesh(g, SHADE); m.position.set(x, y, z); m.updateMatrix(); m.matrixAutoUpdate = false; m.castShadow = true; m.layers.set(1); m.layers.enable(2); return m;
}
/** Houses in full detail stay out of the widest shadow map, where their boxes do. */
const notFar = function (k) { if (k !== 2) this.mask |= 1 << k; };

/** Shows or hides a mesh. One that the graphics chip does not have yet is drawn with nothing in it, which sends it there, so that its copy in memory can go (see onUpload above). */
function show(m, want) { m.userData.want = want; const sent = !m.geometry.attributes.position.array.length; m.visible = want || !sent; m.frustumCulled = sent; m.geometry.setDrawRange(0, want ? m.userData.all : 0); }

const nothing = () => {}, sentNow = function () { this.onAfterRender = nothing; show(this, this.userData.want); };

export const layer = {
  name: 'buildings', near: new Set(),
  *build(t, wide) {
    for (const b of t.buildings) { b.doors = b.shops = null; dress(b); } for (const f of t.fronts) if (f.at.host) (f.at.host.shops ||= []).push(f); yield; const blind = look().bareSides ? yield* partyWalls(t) : [], make = tileBuilder({ ...wide.world, buildings: [...t.buildings, ...blind], parts: t.parts, roads: t.roads }), [solid, iron] = facadeMaterials(), g = new THREE.Group(), half_ = t.size / 2, cx = t.x + half_, cz = t.z + half_, oy = wide.terrain.at(cx, cz), pack = () => new Pack(cx, oy, cz);
    const parts = Array.from({ length: 4 }, () => ({ base: pack(), fine: pack(), iron: pack(), far: [] })), all = pack(), boxes = [], copy = function* (s, to, trim, b, top = Infinity) { for (let q = 0; q < s.q; q++) { if (q % 250 === 249) yield; const into = trim && small(s, q, b) ? trim : to; if ((into === trim || !trim) && s.p[q * 12 + 1] > top) continue; into.add(s, q); } };
    for (const b of [...t.buildings.filter((q) => !q.hidden), ...t.parts]) {
      if (b.custom || b.host?.custom) continue; const y = baseOf(b, wide), [x, z] = b.pts[0], part = parts[(x > cx ? 1 : 0) + (z > cz ? 2 : 0)];
      if (b.kind !== 'roof') boxes.push({ b, base: y }); const top = y + HIGH, paint = railing(b); make.add(b, y); yield; const made = [...make.meshes()]; let look = null; // emptied after every building, so we know which walls are whose
      for (const o of made) {
        if (o.isMesh) { let s = lists(o); look = restyle(s, b, wide, t.kerb); if (look) look.solid = isSolid(s, look); yield; s = strips(s); yield; s = weather(s, b); yield; yield* copy(s, part.base, part.fine, b, top); part.far.push(lean(s, b)); yield; }
        else for (const m of o.levels[0].object.children) { const s = lists(m); if (m.material !== iron) { yield* copy(s, part.fine, null, b, top); continue; } if (paint) for (let i = 0; i < s.c.length; i++) s.c[i] = paint[i % 4]; yield* copy(s, part.iron); }
      }
      if (look) { const more = yield* furnish(b, look, wide, y); yield; if (!more.big.empty) { const s = weather(added(more.big), b); yield* copy(s, part.base); part.far.push(lean(s, b)); } yield; if (!more.fine.empty) yield* copy(added(more.fine), part.fine, null, b, top); if (!more.iron.empty) yield* copy(added(more.iron), part.iron); yield; }
      if (b.minH < 1 && b.kind !== 'roof') { const s = footing(b, y, wide, look?.col || [170, 163, 150]); yield* copy(s, part.base); part.far.push(s); } yield;
    }
    const quarters = []; for (const n of ORDER) {
      const { base, fine, iron: rails, far } = parts[n], from = all.n; for (const s of far) yield* copy(s, all);
      const q = { x: t.x + (n & 1) * half_, z: t.z + (n >> 1) * half_, start: from * 6, count: (all.n - from) * 6, close: [], tiny: [], isClose: false, isTiny: false }, keep = (list, m) => { list.push(m); g.add(m); m.onAfterRender = sentNow; show(m, false); };
      if (base.n) { const m = base.mesh(solid); m.castShadow = true; m.layers.enable = notFar; keep(q.close, m); yield; if (rails.n) keep(q.close, rails.mesh(railings(iron), true)); } if (fine.n) { yield; keep(q.tiny, fine.mesh(solid, true)); } quarters.push(q); yield;
    }
    if (!all.n) return g; const o = all.mesh([solid]); g.add(o); yield; const box = yield* shade(boxes, cx, oy, cz); o.onAfterRender = sentNow; show(o, true); o.geometry.addGroup(0, all.n * 6, 0); g.userData = { quarters, lean: o, size: half_ }; g.add(box); this.near.add(g); this.next = 0; return g;
  },
  drop(t) { for (const b of t.buildings) undress(b); const g = t.objects.get('buildings'); if (g) this.near.delete(g); },
  step(dt, wide, game) {
    if ((this.next = (this.next || 0) - dt) > 0) return; this.next = 0.15; const e = game.camera.position;
    for (const g of this.near) {
      const { quarters, lean: o, size } = g.userData; let changed = false; for (const m of g.children) if (m.userData.all) show(m, m.userData.want); // the loading screen (View.warm) puts back flags from before the first drawing
      for (const q of quarters) {
        const d = Math.hypot(Math.max(q.x - e.x, 0, e.x - q.x - size), Math.max(q.z - e.z, 0, e.z - q.z - size), Math.max(0, e.y - o.position.y - 40)), close = q.close.length > 0 && d < NEAR + (q.isClose ? SLACK : 0), tiny = d < FINE + (q.isTiny ? SLACK : 0);
        if (close !== q.isClose) { q.isClose = close; for (const m of q.close) show(m, close); changed = true; } if (tiny !== q.isTiny) { q.isTiny = tiny; for (const m of q.tiny) show(m, tiny); }
      }
      if (!changed) continue; const G = o.geometry; G.clearGroups(); let from = -1, to = -1; // the lean copy leaves out the quarters that are shown in full
      for (const q of quarters) { if (q.isClose || !q.count) continue; if (q.start === to) to += q.count; else { if (to > from) G.addGroup(from, to - from, 0); from = q.start; to = from + q.count; } } if (to > from) G.addGroup(from, to - from, 0); show(o, G.groups.length > 0);
    }
  },
};
