// Ordinary buildings of one square, made by the same grammar as downtown's and then packed for the graphics chip.
// Close by, a quarter of a square shows everything. Further off it shows a lean copy without ledges, slabs and roof clutter, with equal bays of a floor drawn as one.
import * as THREE from 'three';
import { tileBuilder } from '../facades.js';
import { facadeMaterials, L, hex } from '../facadekit.js';
import { dress } from './far-style.js';
import { LITE } from '../device.js';
import { inRing, hash } from '../world.js';

const NEAR = LITE ? 70 : 125, FINE = LITE ? 40 : 80, SLACK = 12; // metres: full buildings, small clutter, room before switching back
const Half = globalThis.Float16Array || Float32Array, ORDER = [0, 1, 3, 2]; // quarters in a ring, so that neighbours can be drawn in one go

/** Middle height of the ground along an outline. On a slope half of the ground floor is dug in and the other half stands on a bare base wall. */
export function middle(pts, terrain) {
  const H = []; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], m = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 6)); for (let k = 0; k < m; k++) H.push(terrain.at(p[0] + (q[0] - p[0]) * k / m, p[1] + (q[1] - p[1]) * k / m)); });
  H.sort((a, b) => a - b); return H[0] + 0.5 > H.at(-1) ? H[0] : H[H.length >> 1];
}
/** Height of a building's ground floor, for everything that is fixed to its walls. Parts stand on the floor of their whole building. */
export function baseOf(b, wide) { const h = b.host || b; return h.base ??= middle(h.pts, wide.terrain); }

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
  mesh(mat) {
    const g = new THREE.BufferGeometry(), v = this.n * 4, idx = new (v > 65535 ? Uint32Array : Uint16Array)(this.n * 6); for (let q = 0, i = 0; q < v; q += 4) { idx[i++] = q; idx[i++] = q + 1; idx[i++] = q + 2; idx[i++] = q; idx[i++] = q + 2; idx[i++] = q + 3; }
    const put = (name, a, k, norm) => g.setAttribute(name, new THREE.BufferAttribute(a.slice(0, v * k), k, norm)); g.setIndex(new THREE.BufferAttribute(idx, 1)); put('position', this.p, 3, false); put('normal', this.m, 4, true); put('fuv', this.u, 2, false); put('cell', this.k, 4, false); put('tint', this.c, 4, true);
    g.computeBoundingBox(); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
    for (const a of [g.index, ...Object.values(g.attributes)]) a.onUpload(function () { this.array = new this.array.constructor(0); });
    this.p = this.m = this.u = this.k = this.c = null; const o = new THREE.Mesh(g, mat); o.position.set(...this.o); o.receiveShadow = true; o.updateMatrix(); o.matrixAutoUpdate = false; return o;
  }
}

/** The plain lists of a mesh made by the grammar. */
const lists = (o) => { const a = o.geometry.attributes, s = { p: a.position.array, n: a.normal.array, u: a.fuv.array, k: a.cell.array, c: a.tint.array }; s.q = s.p.length / 12; o.geometry.dispose(); return s; };

/** Ledges, slab edges and copings: under two pixels a hundred metres away, and their shadows are lost anyway. Narrow upright pieces are wall and stay. */
function thin(s, q) { const P = s.p, i = q * 12, flat = Math.abs(s.n[i + 1]) > 60; if (!flat) return Math.abs(P[i + 10] - P[i + 1]) < 0.32; return Math.min(Math.hypot(P[i + 3] - P[i], P[i + 5] - P[i + 2]), Math.hypot(P[i + 9] - P[i], P[i + 11] - P[i + 2])) < 0.32 && P[i + 9] !== P[i]; }

/** Sides without a street before them are often bare: a thin stand-in neighbour before the middle of such a wall makes the grammar leave it blank. */
function* partyWalls(t) {
  const out = [], segs = []; for (const r of t.roads) if (!r.tunnel && r.kind !== 'service') for (let i = 1; i < r.pts.length; i++) segs.push([r.pts[i - 1], r.pts[i], r.width / 2]);
  for (const b of t.buildings) { if (b.custom || b.hidden || b.stone || b.h < 9 || b.holes.length || b.pts.length > 14) continue; let turn = 0; b.pts.forEach((p, i) => { const q = b.pts[(i + 1) % b.pts.length]; turn += p[0] * q[1] - q[0] * p[1]; }); const k = turn > 0 ? 1 : -1, sides = [];
    b.pts.forEach((p, i) => { const q = b.pts[(i + 1) % b.pts.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 5) return; const u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [u[1] * k, -u[0] * k], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], x = m[0] + n[0] * 5, z = m[1] + n[1] * 5; let d = 99;
      for (const [A, B, w] of segs) { const dx = B[0] - A[0], dz = B[1] - A[1], s = Math.max(0, Math.min(1, ((x - A[0]) * dx + (z - A[1]) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - A[0] - dx * s, z - A[1] - dz * s) - w); } sides.push({ d, u, n, m, i }); });
    sides.sort((p, q) => p.d - q.d); sides.slice(1).forEach((s) => { if (s.d < 7 || hash(b.id % 1e6 + s.i * 71) > 0.6) return; const P = (a, c) => [s.m[0] + s.u[0] * a + s.n[0] * c, s.m[1] + s.u[1] * a + s.n[1] * c]; out.push({ id: 1, pts: [P(-0.9, 0.35), P(0.9, 0.35), P(0.9, 0.9), P(-0.9, 0.9)], h: b.h + 9, minH: 0, kind: 'yes' }); }); yield; }
  return out;
}

/** Balconies closed in with sliding windows, as many households have done: a pane from some parapets up to the slab above. */
function glaze(s, b) {
  if (b.stone || b.h < 10) return s; const add = { p: [], n: [], u: [], k: [], c: [] }, P = s.p, E = b.pts.length; let q2 = 0;
  for (let q = 0; q < s.q; q++) {
    const i = q * 12, h = P[i + 10] - P[i + 1]; if (h < 0.9 || h > 1 || Math.abs(s.n[i + 1]) > 9 || s.k[i] !== L.plaster) continue; const dx = P[i + 3] - P[i], dz = P[i + 5] - P[i + 2], w = Math.hypot(dx, dz); if (w < 2.2) continue;
    const nx = s.n[i] / 127, nz = s.n[i + 2] / 127, mx = P[i] + dx / 2, mz = P[i + 2] + dz / 2; if (inRing(mx, mz, b.pts) || !inRing(mx - nx * 1.7, mz - nz * 1.7, b.pts)) continue; const key = Math.round(P[i] * 3) * 7 + Math.round(P[i + 1]) * 131 + Math.round(P[i + 2] * 3) * 17; if (hash(Math.abs(key)) > 0.24) continue;
    const m = Math.max(1, Math.min(3, Math.floor(w / 2.6))), len = Math.min(w, m * 3), a = (w - len) * hash(Math.abs(key) + 5), y0 = P[i + 10], y1 = y0 + 1.95, X = (t, d) => [P[i] + dx * t / w - nx * d, P[i + 2] + dz * t / w - nz * d];
    const put = (A, B, n, bays, cw) => { add.p.push(A[0], y0, A[1], B[0], y0, B[1], B[0], y1, B[1], A[0], y1, A[1]); add.u.push(0, 0.02, bays, 0.02, bays, 0.98, 0, 0.98); for (let e = 0; e < 4; e++) { add.n.push(n[0] * 127, 0, n[1] * 127); add.k.push(L.slide, cw, 1.95); add.c.push(214, 212, 204, 60 + (Math.abs(key) % 190)); } q2++; };
    put(X(a, 0.03), X(a + len, 0.03), [nx, nz], m, len / m); put(X(a, 1.3), X(a, 0.03), [-dx / w, -dz / w], 1, 1.27); put(X(a + len, 0.03), X(a + len, 1.3), [dx / w, dz / w], 1, 1.27);
  }
  if (!q2) return s; const join = (T, a, b2) => { const o = new T(a.length + b2.length); o.set(a); o.set(b2, a.length); return o; }; return { p: join(Float32Array, s.p, add.p), n: join(Int8Array, s.n, add.n), u: join(Float32Array, s.u, add.u), k: join(Float32Array, s.k, add.k), c: join(Uint8Array, s.c, add.c), q: s.q + q2 };
}

/** Years of rain and soot: walls darken in uneven upright streaks below the roof and near the ground, each house more or less. Only changes corner colours. */
function weather(s, b) {
  const base = b.minH, H = b.h - base, old = 0.12 + 0.3 * hash(b.id % 1e6 + 83); if (b.stone || H < 4) return s; let lo = Infinity; for (let i = 1; i < s.p.length; i += 3) lo = Math.min(lo, s.p[i]);
  for (let v = 0; v < s.p.length / 3; v++) { if (Math.abs(s.n[v * 3 + 1]) > 60 || s.k[v * 3] === L.slide && s.c[v * 4] === 214) continue; const y = (s.p[v * 3 + 1] - lo) / H, a = Math.round(s.p[v * 3] * 1.3), c = Math.round(s.p[v * 3 + 2] * 1.3), r = hash(Math.abs(a * 73 + c * 179)), k = 1 - old * r * (0.35 + 0.65 * y * y) - (y < 0.03 ? 0.1 : 0); for (let e = 0; e < 3; e++) s.c[v * 4 + e] *= k; }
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

/** A bare wall from the lowest ground along each side up to the ground floor, so that nothing floats on a slope. */
function footing(b, y, wide) {
  const s = { p: [], n: [], u: [], k: [], c: [], q: 0 }, col = hex('#8d877b'); let turn = 0; b.pts.forEach((p, i) => { const q = b.pts[(i + 1) % b.pts.length]; turn += p[0] * q[1] - q[0] * p[1]; }); const ring = turn > 0 ? [...b.pts].reverse() : b.pts;
  const ground = (x, z) => Math.min(wide.terrain.at(x, z), wide.y(x, z));
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 0.05) return; let low = y; const m = Math.ceil(l / 5); for (let k = 0; k <= m; k++) low = Math.min(low, ground(p[0] + (q[0] - p[0]) * k / m, p[1] + (q[1] - p[1]) * k / m)); low -= 0.45;
    const nx = -(q[1] - p[1]) / l * 127, nz = (q[0] - p[0]) / l * 127, h = (y - low) / 3.5; s.p.push(p[0], low, p[1], q[0], low, q[1], q[0], y, q[1], p[0], y, p[1]); for (let k = 0; k < 4; k++) { s.n.push(nx, 0, nz); s.k.push(L.concrete, 3.5, 3.5); s.c.push(...col, 255); } s.u.push(0, 0, l / 3.5, 0, l / 3.5, h, 0, h); s.q++; });
  return s;
}

/** Shows or hides a mesh. One that the graphics chip does not have yet is drawn with nothing in it, which sends it there, so that its copy in memory can go (see onUpload above). */
function show(m, want) { m.userData.want = want; const sent = !m.geometry.index.array.length; m.visible = want || !sent; m.frustumCulled = sent; m.geometry.setDrawRange(0, want ? Infinity : 0); }

const nothing = () => {}, sentNow = function () { this.onAfterRender = nothing; show(this, this.userData.want); };

export const layer = {
  name: 'buildings', near: new Set(),
  *build(t, wide) {
    for (const b of t.buildings) dress(b); yield; const blind = yield* partyWalls(t), make = tileBuilder({ ...wide.world, buildings: [...t.buildings, ...blind], parts: t.parts, roads: t.roads }), [solid, iron] = facadeMaterials(), g = new THREE.Group(), half_ = t.size / 2, cx = t.x + half_, cz = t.z + half_, oy = wide.terrain.at(cx, cz), pack = () => new Pack(cx, oy, cz);
    const parts = Array.from({ length: 4 }, () => ({ base: pack(), fine: pack(), iron: pack(), far: [] })), all = pack(), copy = function* (s, to, trim) { for (let q = 0; q < s.q; q++) { (trim && thin(s, q) ? trim : to).add(s, q); if (q % 700 === 699) yield; } };
    for (const b of [...t.buildings.filter((q) => !q.hidden), ...t.parts]) {
      if (b.custom || b.host?.custom) continue; const y = baseOf(b, wide), [x, z] = b.pts[0], part = parts[(x > cx ? 1 : 0) + (z > cz ? 2 : 0)];
      make.add(b, y); yield; const made = [...make.meshes()]; // emptied after every building, so we know which walls are whose
      for (const o of made) {
        if (o.isMesh) { const s = weather(glaze(lists(o), b), b); yield* copy(s, part.base, part.fine); part.far.push(lean(s, b)); yield; }
        else for (const m of o.levels[0].object.children) yield* copy(lists(m), m.material === iron ? part.iron : part.fine);
      }
      if (b.minH < 1 && b.kind !== 'roof') { const s = footing(b, y, wide); yield* copy(s, part.base); part.far.push(s); } yield;
    }
    const quarters = []; for (const n of ORDER) {
      const { base, fine, iron: rails, far } = parts[n], from = all.n; for (const s of far) yield* copy(s, all);
      const q = { x: t.x + (n & 1) * half_, z: t.z + (n >> 1) * half_, start: from * 6, count: (all.n - from) * 6, close: [], tiny: [], isClose: false, isTiny: false }, keep = (list, m) => { list.push(m); g.add(m); m.onAfterRender = sentNow; show(m, false); };
      if (base.n) { const m = base.mesh(solid); m.castShadow = true; keep(q.close, m); yield; if (rails.n) keep(q.close, rails.mesh(iron)); } if (fine.n) { yield; keep(q.tiny, fine.mesh(solid)); } quarters.push(q); yield;
    }
    if (!all.n) return g; const o = all.mesh([solid]); o.castShadow = true; g.add(o); o.onAfterRender = sentNow; show(o, true); o.geometry.addGroup(0, all.n * 6, 0); g.userData = { quarters, lean: o, size: half_ }; this.near.add(g); this.next = 0; return g;
  },
  drop(t) { const g = t.objects.get('buildings'); if (g) this.near.delete(g); },
  step(dt, wide, game) {
    if ((this.next = (this.next || 0) - dt) > 0) return; this.next = 0.15; const e = game.camera.position;
    for (const g of this.near) {
      const { quarters, lean: o, size } = g.userData; let changed = false; for (const m of g.children) show(m, m.userData.want); // the loading screen (View.warm) puts back flags from before the first drawing
      for (const q of quarters) {
        const d = Math.hypot(Math.max(q.x - e.x, 0, e.x - q.x - size), Math.max(q.z - e.z, 0, e.z - q.z - size), Math.max(0, e.y - o.position.y - 40)), close = q.close.length > 0 && d < NEAR + (q.isClose ? SLACK : 0), tiny = d < FINE + (q.isTiny ? SLACK : 0);
        if (close !== q.isClose) { q.isClose = close; for (const m of q.close) show(m, close); changed = true; } if (tiny !== q.isTiny) { q.isTiny = tiny; for (const m of q.tiny) show(m, tiny); }
      }
      if (!changed) continue; const G = o.geometry; G.clearGroups(); let from = -1, to = -1; // the lean copy leaves out the quarters that are shown in full
      for (const q of quarters) { if (q.isClose || !q.count) continue; if (q.start === to) to += q.count; else { if (to > from) G.addGroup(from, to - from, 0); from = q.start; to = from + q.count; } } if (to > from) G.addGroup(from, to - from, 0); show(o, G.groups.length > 0);
    }
  },
};
