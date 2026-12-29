// Downtown from afar. The hand-made square is always loaded, but well outside it nobody can see its paving stones: then its buildings, ground and
// street furniture rest, the far view's blocks stand in for the ordinary buildings, and one lean mesh for the hand-made ones. Used by far.js.
import * as THREE from 'three';
import { LITE } from '../device.js';
import { facadeMaterials } from '../facadekit.js';
import { clearAir } from './far-ridge.js';
const AWAY = LITE ? 130 : 240, SLACK = 40, SMALL = 0.12, CELL = LITE ? 1.1 : 0.7; // metres beyond the edge of the square; square metres of the smallest triangle that is kept; metres
const GROUND = /^(pavement|markings|road|bigroads)$/, OTHERS = /^(wide|props|sea|water|ships|tyre marks|far.*)$/;

/** Colour of a material as a whole: its own colour times the middle of its picture. Where the picture is only on the graphics chip: glazed blue for a dome, else stone. */
function shade(m, stone) {
  const c = (m.color || new THREE.Color(1, 1, 1)).clone(), im = m.map?.image, guess = () => c.multiply(new THREE.Color(m.isMeshPhysicalMaterial ? '#6d9fb3' : stone)); if (!m.map) return c; if (!im?.width || im.width < 8) return guess();
  try { const k = document.createElement('canvas'); k.width = k.height = 1; const x = k.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; return d[3] ? c.multiply(new THREE.Color().setRGB(d[0] / 255, d[1] / 255, d[2] / 255, THREE.SRGBColorSpace)) : guess(); } catch { return guess(); }
}
// Out here, not inside: a function made next to the big lists below would keep them alive for good.
function spent() { this.array = new this.array.constructor(0); }
const plainKey = () => 'far downtown';
/** The hand-made buildings in one mesh with plain colours: corners closer than CELL become one, so mouldings and railings vanish while domes and towers stay whole. Null when the corners are only on the graphics chip any more, as on phones. */
function lean(list) {
  const p = [], n = [], c = [], P = [], had = new Map(), done = new Set(), v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), u = new THREE.Vector3(), col = new THREE.Color(), M = new THREE.Matrix4(), tones = new Map(); let gone = false;
  const corner = () => { const k = (Math.round(v.x / CELL) + 8192) * 268435456 + (Math.round(v.z / CELL) + 8192) * 8192 + Math.round(v.y / CELL) + 64; let i = had.get(k); if (i === undefined) { had.set(k, i = P.length / 3); P.push(v.x, v.y, v.z); } return i; };
  for (const o of list) { o.updateMatrixWorld(true); o.traverse((m) => {
    if (!m.isMesh || !m.visible || Array.isArray(m.material) || m.material.transparent || gone) return; const g = m.geometry, Q = g.attributes.position, C = g.attributes.color, I = g.index, N = I ? I.count : Q.count; if (!Q.array.length || (I && !I.array.length)) { gone = true; return; }
    if (!tones.has(m.material)) tones.set(m.material, shade(m.material, o.name === 'al-amin-mosque' ? '#cda765' : '#d9c6a0')); const tone = tones.get(m.material);
    for (let e = 0; e < (m.isInstancedMesh ? m.count : 1); e++) { if (m.isInstancedMesh) { m.getMatrixAt(e, M); M.premultiply(m.matrixWorld); } else M.copy(m.matrixWorld);
      const at = new Int32Array(Q.count).fill(-1), id = (j) => { if (at[j] < 0) { v.fromBufferAttribute(Q, j).applyMatrix4(M); at[j] = corner(); } return at[j]; };
      for (let i = 0; i < N; i += 3) { const j = I ? I.getX(i) : i, x = id(j), y = id(I ? I.getX(i + 1) : i + 1), z = id(I ? I.getX(i + 2) : i + 2); if (x === y || y === z || x === z) continue; const lo = Math.min(x, y, z), hi = Math.max(x, y, z), key = (lo * 131072 + (x + y + z - lo - hi)) * 131072 + hi; if (done.has(key)) continue; done.add(key);
        a.set(P[y * 3] - P[x * 3], P[y * 3 + 1] - P[x * 3 + 1], P[y * 3 + 2] - P[x * 3 + 2]); b.set(P[z * 3] - P[x * 3], P[z * 3 + 1] - P[x * 3 + 1], P[z * 3 + 2] - P[x * 3 + 2]); u.crossVectors(a, b); const s = u.length(); if (s < SMALL * 2) continue; u.divideScalar(s);
        col.copy(tone); if (C && m.material.vertexColors) { col.r *= C.getX(j); col.g *= C.getY(j); col.b *= C.getZ(j); } for (const q of [x, y, z]) { p.push(P[q * 3], P[q * 3 + 1], P[q * 3 + 2]); n.push(u.x * 127, u.y * 127, u.z * 127, 0); c.push(Math.min(255, col.r * 255), Math.min(255, col.g * 255), Math.min(255, col.b * 255), 255); } }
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
