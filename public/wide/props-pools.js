// Draws many copies of a few models over all loaded squares: one draw call per model and level of detail for the whole city.
// The same idea as Field in ../props.js, but squares can come and go, and hills are allowed.
import * as THREE from 'three';
const E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), M = new THREE.Matrix4();

/** The same shape once more without its numbers: position, colours and the rest are shared, on the graphics card too. */
export const shell = (g) => { const o = new THREE.BufferGeometry(); o.setIndex(g.index); for (const k in g.attributes) if (!g.attributes[k].isInstancedBufferAttribute) o.setAttribute(k, g.attributes[k]); o.boundingSphere = g.boundingSphere; return o; };

export class Pools {
  constructor(scene, size) {
    this.size = size; this.kinds = new Map(); this.shades = []; this.squares = []; this.group = new THREE.Group(); this.group.name = 'wide props'; scene.add(this.group);
    this.at = new THREE.Vector3(1e9, 0, 0); this.dir = new THREE.Vector3(); this.fov = 0; this.fr = new THREE.Frustum(); this.pm = new THREE.Matrix4(); this.sp = new THREE.Sphere(); this.detail = 1;
    const before = scene.onBeforeRender; scene.onBeforeRender = (...a) => { before?.apply(scene, a); this.update(a[2]); };
  }
  /** levels: [{ geo, mat, to, cap, shadow }] nearest first, at least one; `to` is where a level ends, `cap` the most copies drawn at once. `cast`: a light stand-in { geo, mat, to, cap } that only throws shadows, or the name of an earlier kind whose stand-in it shares. `small`: hundreds of little parts, kept in order of how far they can be seen. */
  kind(name, levels, { radius = 3, y = 1.5, extra = null, cast = null, small = false } = {}) {
    let from = 0; const make = (l, a, b) => {
      const geo = l.geo, m = new THREE.InstancedMesh(geo, l.mat, l.cap); geo.setAttribute('band', new THREE.InstancedBufferAttribute(new Float32Array([a, b]), 2, false, 1e6)); m.frustumCulled = false; m.count = 0; m.visible = false; m.receiveShadow = true; m.name = 'wide ' + name;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (!geo.boundingSphere) geo.computeBoundingSphere(); if (geo.boundingSphere.radius > 0.5) m.layers.enable(1); if (geo.boundingSphere.radius > 1.7) m.layers.enable(2); this.group.add(m); return m;
    };
    const lv = levels.map((l) => { const m = make(l, from, l.to), a = from; from = l.to; m.castShadow = !cast && !!l.shadow; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(l.cap * 3).fill(1), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); let ex = null; if (extra) { ex = new THREE.InstancedBufferAttribute(new Float32Array(l.cap * 4), 4); ex.setUsage(THREE.DynamicDrawUsage); l.geo.setAttribute(extra, ex); } return { m, ex, cap: l.cap, to: l.to, lo: a && (a - 4) ** 2, hi: (l.to + 4) ** 2, n: 0 }; });
    let shade = null; if (typeof cast === 'string') shade = this.kinds.get(cast)?.shade || null; else if (cast) { const m = make({ ...cast, geo: shell(cast.geo) }, 0, 1e4), q = shade = { m, n: 0, cap: cast.cap, hi: cast.to ** 2 }; m.castShadow = true; m.receiveShadow = false; m.onBeforeShadow = () => { m.count = q.n; }; m.onBeforeRender = () => { m.count = 0; }; this.shades.push(shade); }
    this.kinds.set(name, { lv, shade, radius, y, extra, small, far: from });
  }
  /** Packs the things of one square: Map(kind -> [{ x, y, z, a, tilt, roll, s, sy, sz, c, ex, lim } or { m: sixteen numbers }]). */
  put(key, x, z, lists) {
    const q = { key, x: x + this.size / 2, z: z + this.size / 2, away: 0, sets: new Map() };
    for (const [name, list] of lists) {
      const k = this.kinds.get(name); if (!k || !list.length) continue; if (k.small) list.sort((a, b) => b.lim - a.lim); const n = list.length, set = { n, m: new Float32Array(n * 16), c: new Float32Array(n * 3), ex: k.extra ? new Float32Array(n * 4) : null, lim: list.some((o) => o.lim) ? new Float32Array(n) : null };
      list.forEach((o, i) => {
        if (o.m) set.m.set(o.m, i * 16); else set.m.set(M.compose(P.set(o.x, o.y, o.z), Q.setFromEuler(E.set(o.tilt || 0, o.a || 0, o.roll || 0, 'YXZ')), S.set(o.s || 1, o.sy || o.s || 1, o.sz || o.s || 1)).elements, i * 16);
        if (o.rgb) C.setRGB(...o.rgb); else C.setHex(o.c ?? 0xffffff); set.c[i * 3] = C.r; set.c[i * 3 + 1] = C.g; set.c[i * 3 + 2] = C.b; if (set.ex) set.ex.set(o.ex, i * 4); if (set.lim) set.lim[i] = o.lim || 1e4; // nobody sees it from further away than this
      }); q.sets.set(name, set);
    }
    this.squares.push(q); this.at.x = 1e9;
  }
  take(key) { const i = this.squares.findIndex((q) => q.key === key); if (i >= 0) { this.squares.splice(i, 1); this.at.x = 1e9; } }
  setDetail(D) {
    this.detail = D; for (const k of this.kinds.values()) { let lo = 0; for (const l of k.lv) { const hi = l.to > 200 ? l.to : l.to * D, b = l.m.geometry.attributes.band; b.array[0] = lo; b.array[1] = hi; b.needsUpdate = true; l.lo = lo && (lo - 4) ** 2; l.hi = (hi + 4) ** 2; lo = hi; } k.far = lo; }
  }
  update(cam) {
    if (!cam?.isPerspectiveCamera) return; const e = cam.matrixWorld.elements, x = e[12], y = e[13], z = e[14], d = this.dir, D = this.group.parent?.userData.detail ?? 1; if (D !== this.detail) { this.setDetail(D); this.at.x = 1e9; }
    if ((x - this.at.x) ** 2 + (y - this.at.y) ** 2 + (z - this.at.z) ** 2 < 4 && -(d.x * e[8] + d.y * e[9] + d.z * e[10]) > 0.9975 && Math.abs(cam.fov - this.fov) < 3) return;
    this.at.set(x, y, z); d.set(-e[8], -e[9], -e[10]); this.fov = cam.fov; this.fr.setFromProjectionMatrix(this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const sp = this.sp, fr = this.fr, half = this.size / 2;
    for (const q of this.squares) q.away = Math.hypot(Math.max(0, Math.abs(q.x - x) - half), Math.max(0, Math.abs(q.z - z) - half)); this.squares.sort(near); // nearest first, so that a full pool leaves out the far ones
    for (const q of this.shades) q.n = 0;
    for (const [name, k] of this.kinds) {
      for (const l of k.lv) l.n = 0; const q = k.shade, last = k.lv[k.lv.length - 1].hi;
      for (const t of this.squares) {
        if (t.away > k.far + 4) break; const set = t.sets.get(name); if (!set) continue; const m = set.m;
        for (let i = 0, o = 0; i < set.n; i++, o += 16) {
          if (k.small && set.lim[i] < t.away) break; const X = m[o + 12], Y = m[o + 13], Z = m[o + 14], d2 = (X - x) ** 2 + (Z - z) ** 2 + (Y - y) ** 2 * 0.5; if (d2 > last) continue; let f = 1; if (set.lim && d2 > (set.lim[i] * 0.85) ** 2) { f = (set.lim[i] - Math.sqrt(d2)) / (set.lim[i] * 0.15); if (f <= 0) continue; } // shrinks away instead of blinking out
          if (d2 > 1600) { sp.center.set(X, Y + k.y, Z); sp.radius = k.radius + 5 + Math.sqrt(d2) * 0.08; if (!fr.intersectsSphere(sp)) continue; }
          if (q && d2 < q.hi && q.n < q.cap) copy(q.m.instanceMatrix.array, q.n++ * 16, m, o, 16);
          for (const l of k.lv) if (d2 >= l.lo && d2 < l.hi && l.n < l.cap) { const n = l.n++; copy(l.m.instanceMatrix.array, n * 16, m, o, 16); if (f < 1) { const a = l.m.instanceMatrix.array; for (let v = 0; v < 11; v++) a[n * 16 + v] *= f; } copy(l.m.instanceColor.array, n * 3, set.c, i * 3, 3); if (l.ex) copy(l.ex.array, n * 4, set.ex, i * 4, 4); }
        }
      }
      for (const l of k.lv) { l.m.count = l.n; l.m.visible = l.n > 0; if (!l.n) continue; send(l.m.instanceMatrix, l.n * 16); send(l.m.instanceColor, l.n * 3); if (l.ex) send(l.ex, l.n * 4); }
    }
    for (const q of this.shades) { q.m.count = q.n; q.m.visible = q.n > 0; if (q.n) send(q.m.instanceMatrix, q.n * 16); }
  }
}
const near = (a, b) => a.away - b.away, copy = (to, i, from, j, n) => { for (let k = 0; k < n; k++) to[i + k] = from[j + k]; }, send = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, n); a.needsUpdate = true; };
