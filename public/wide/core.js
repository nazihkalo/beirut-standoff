// Downtown from afar. The hand-made square is always loaded, but well outside it nobody can see its paving stones: then its buildings, ground and
// street furniture rest, the far view's blocks stand in for the ordinary buildings, and one lean mesh for the hand-made ones. Used by far.js.
import * as THREE from 'three';
import { LITE } from '../device.js';
import { facadeMaterials } from '../facadekit.js';
import { clearAir } from './far-ridge.js';
const AWAY = LITE ? 130 : 180, SLACK = 40, SMALL = 0.12, CELL = LITE ? 1.1 : 0.7; // metres beyond the edge of the square; square metres of the smallest triangle that is kept; metres
const GROUND = /^(pavement|markings|road|bigroads)$/, OTHERS = /^(wide|props|sea|water|ships|tyre marks|far.*)$/;

/** Colour of a material as a whole: its own colour times the middle of its picture. (The packed picture if there is one: the browser mixes an unpacked one a little differently.) Where the picture is only on the graphics chip: glazed blue for a dome, else stone. */
function shade(m, stone) {
  const c = (m.color || new THREE.Color(1, 1, 1)).clone(), im = m.map?.userData.plain || m.map?.image, guess = () => c.multiply(new THREE.Color(m.isMeshPhysicalMaterial ? '#6d9fb3' : stone)); if (!m.map) return c; if (!im?.width || im.width < 8) return guess();
  try { const k = document.createElement('canvas'); k.width = k.height = 1; const x = k.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; return d[3] ? c.multiply(new THREE.Color().setRGB(d[0] / 255, d[1] / 255, d[2] / 255, THREE.SRGBColorSpace)) : guess(); } catch { return guess(); }
}
// Out here, not inside: a function made next to the big lists below would keep them alive for good.
function spent() { this.array = new this.array.constructor(0); }
const plainKey = () => 'far downtown';
/** Gives equal triples of whole numbers the same number, counting from 0. A Map would need a made-up key for each, and this runs over a million corners while the player waits. */
class Triples {
  constructor() { this.n = 0; this.size = 1 << 16; this.slot = new Int32Array(this.size).fill(-1); this.v = new Int32Array(this.size * 3 >> 1); }
  find(a, b, c) { const m = this.size - 1, v = this.v; let h = Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791); h = (h ^ h >>> 15) & m; for (; ;) { const i = this.slot[h]; if (i < 0 || (v[i * 3] === a && v[i * 3 + 1] === b && v[i * 3 + 2] === c)) { this.free = h; return i; } h = h + 1 & m; } }
  /** For a triple that find() has just missed. */
  add(a, b, c) { const i = this.n++; this.slot[this.free] = i; this.v[i * 3] = a; this.v[i * 3 + 1] = b; this.v[i * 3 + 2] = c; if (this.n * 2 >= this.size) this.grow(); return i; }
  grow() { this.size *= 2; this.slot = new Int32Array(this.size).fill(-1); const v = new Int32Array(this.size * 3 >> 1); v.set(this.v); this.v = v; for (let i = 0; i < this.n; i++) { this.find(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]); this.slot[this.free] = i; } }
}
/** The hand-made buildings in one mesh with plain colours: corners closer than CELL become one, so mouldings and railings vanish while domes and towers stay whole. Null when the corners are only on the graphics chip any more, as on phones. */
function lean(list) {
  const p = [], n = [], c = [], P = [], had = new Triples(), done = new Triples(), col = new THREE.Color(), M = new THREE.Matrix4(), tones = new Map(); let gone = false;
  for (const o of list) { o.updateMatrixWorld(true); o.traverse((m) => {
    if (!m.isMesh || !m.visible || Array.isArray(m.material) || m.material.transparent || gone) return; const g = m.geometry, Q = g.attributes.position, C = m.material.vertexColors ? g.attributes.color : null, I = g.index, N = I ? I.count : Q.count; if (!Q.array.length || (I && !I.array.length)) { gone = true; return; }
    if (!tones.has(m.material)) tones.set(m.material, shade(m.material, o.name === 'al-amin-mosque' ? '#cda765' : '#d9c6a0')); const tone = tones.get(m.material), J = I?.array, at = new Int32Array(Q.count), D = Q.isInterleavedBufferAttribute || Q.normalized ? null : Q.array, S = Q.itemSize;
    for (let e = 0; e < (m.isInstancedMesh ? m.count : 1); e++) { if (m.isInstancedMesh) { m.getMatrixAt(e, M); M.premultiply(m.matrixWorld); } else M.copy(m.matrixWorld);
      const E = M.elements; at.fill(-1);
      const id = (j) => { // the merged corner that corner j of this mesh belongs to
        if (at[j] >= 0) return at[j]; let x, y, z; if (D) { x = D[j * S]; y = D[j * S + 1]; z = D[j * S + 2]; } else { x = Q.getX(j); y = Q.getY(j); z = Q.getZ(j); }
        const X = E[0] * x + E[4] * y + E[8] * z + E[12], Y = E[1] * x + E[5] * y + E[9] * z + E[13], Z = E[2] * x + E[6] * y + E[10] * z + E[14], a = Math.round(X / CELL), b = Math.round(Y / CELL), d = Math.round(Z / CELL); let i = had.find(a, b, d); if (i < 0) { i = had.add(a, b, d); P.push(X, Y, Z); } return (at[j] = i);
      };
      for (let i = 0; i < N; i += 3) { const j = J ? J[i] : i, x = id(j), y = id(J ? J[i + 1] : i + 1), z = id(J ? J[i + 2] : i + 2); if (x === y || y === z || x === z) continue; const lo = Math.min(x, y, z), hi = Math.max(x, y, z), mid = x + y + z - lo - hi; if (done.find(lo, mid, hi) >= 0) continue; done.add(lo, mid, hi);
        const X = x * 3, Y = y * 3, Z = z * 3, ax = P[Y] - P[X], ay = P[Y + 1] - P[X + 1], az = P[Y + 2] - P[X + 2], bx = P[Z] - P[X], by = P[Z + 1] - P[X + 1], bz = P[Z + 2] - P[X + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, s = Math.sqrt(nx * nx + ny * ny + nz * nz); if (s < SMALL * 2) continue;
        col.copy(tone); if (C) { col.r *= C.getX(j); col.g *= C.getY(j); col.b *= C.getZ(j); } const r = Math.min(255, col.r * 255), G = Math.min(255, col.g * 255), B = Math.min(255, col.b * 255), k = 127 / s; for (const q of [X, Y, Z]) { p.push(P[q], P[q + 1], P[q + 2]); n.push(nx * k, ny * k, nz * k, 0); c.push(r, G, B, 255); } }
    }
  }); }
  if (gone || !p.length) return null; const g = new THREE.BufferGeometry(), put = (k, A, s, norm) => g.setAttribute(k, new THREE.BufferAttribute(A, s, norm)); put('position', new Float32Array(p), 3); put('normal', new Int8Array(n), 4, true); put('color', new Uint8Array(c), 4, true); g.computeBoundingSphere(); for (const q of Object.values(g.attributes)) q.onUpload(spent);
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }); m.onBeforeCompile = clearAir; m.customProgramCacheKey = plainKey; const o = new THREE.Mesh(g, m); o.name = 'far downtown'; o.matrixAutoUpdate = false; o.visible = false; return o;
}

/** For phones: call right after the hand-made buildings are up and before their corners go to the graphics chip. Without this call the mosque itself stays. */
const kept = new WeakMap(), handMade = (o) => o.name === 'al-amin-mosque' || o.name === 'downtown';
export function remember(scene) { if (!LITE) return; const m = lean(scene.children.filter(handMade)); if (m) kept.set(scene, m); }

/** Box round an object, from the spheres kept for culling: on phones the corners themselves are only on the graphics chip any more. */
const ball = new THREE.Sphere(), one = new THREE.Box3();
function extent(o, box) {
  box.makeEmpty(); o.updateMatrixWorld(true); o.traverse((m) => { if (!m.isMesh) return; const g = m.geometry; if (!g.boundingSphere && g.attributes.position.array.length) g.computeBoundingSphere(); if (!g.boundingSphere) return; ball.copy(g.boundingSphere).applyMatrix4(m.matrixWorld); if (ball.radius >= 0) box.union(ball.getBoundingBox(one)); });
}

export class Core {
  /** Remembers what downtown is made of. Sky, lights, water, traffic and the city around are none of our business. */
  constructor(wide, scene) {
    const [solid, iron] = facadeMaterials(), C = wide.city.core + 400, box = new THREE.Box3(), made = []; this.C = wide.city.core; this.parts = []; this.on = null; this.scene = scene;
    for (const o of scene.children) {
      if (o.isLight || OTHERS.test(o.name) || o.isInstancedMesh || o.isSprite || o.isPoints || o.isCamera) continue; let odd = false, any = false; o.traverse((q) => { if (q.isMesh) { any = true; if (q.frustumCulled === false) odd = true; } }); if (odd || !any) continue;
      if (GROUND.test(o.name) || o.isLOD || o.material === solid || o.material === iron) { this.parts.push(o); continue; } extent(o, box); if (box.isEmpty() || box.min.x < -C || box.min.z < -C || box.max.x > C || box.max.z > C) continue; this.parts.push(o); made.push(o);
    }
    this.stand = kept.get(scene) || lean(made); if (this.stand) scene.add(this.stand); else { const m = made.find((o) => o.name === 'al-amin-mosque'); if (m) { this.parts.splice(this.parts.indexOf(m), 1); this.mosque = m; this.casts = []; m.traverse((q) => { if (q.castShadow) this.casts.push(q); }); } } // phones keep the mosque itself, without shadows
  }
  /** Shop windows and their signs are put up after the layers start: plain unnamed meshes standing at the middle of the map. */
  late() {
    this.known ||= new Set(this.parts); for (const o of this.scene.children) if (o.isMesh && !o.name && !o.isInstancedMesh && o.visible && o.frustumCulled && o.material.isMeshStandardMaterial && !this.known.has(o) && !o.position.x && !o.position.z) {
      const b = o.geometry.boundingSphere; if (!b || !(b.radius > 0) || Math.hypot(b.center.x, b.center.z) > this.C * 1.5 || b.radius > this.C * 1.5) continue; this.known.add(o); this.parts.push(o); if (this.on === false) { o.visible = false; o.userData.resting = true; } }
  }
  /** True while downtown is drawn in full. Says so only by distance on the ground, so nothing changes for anyone inside. */
  step(e) {
    const away = Math.hypot(Math.max(0, Math.abs(e.x) - this.C), Math.max(0, Math.abs(e.z) - this.C)), on = away < AWAY + (this.on === false ? 0 : SLACK); if (!on) this.late(); if (on === this.on) return on; this.on = on;
    for (const o of this.parts) if (on) { if (o.userData.resting) { o.visible = true; o.userData.resting = false; } } else if (o.visible) { o.visible = false; o.userData.resting = true; }
    if (this.stand) this.stand.visible = !on; if (this.casts) for (const m of this.casts) m.castShadow = on; return on;
  }
}
