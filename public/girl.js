// The Matcha Girl: an invented character and a joke about a way of life, not about anybody real. The make-up and clothes are painted in people.js (suit 5).
import * as THREE from 'three';
import { makePerson, wear, reachFor, headPoint, nod } from './people.js';
import { merge, box, tube } from './standoff-models.js';
import { damp } from './play.js';

const CHEST = 4, HEAD = 6, GOLD = 0xd9a441, UP = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), w = new THREE.Vector3(), A = new THREE.Vector3();
const std = (o) => new THREE.MeshStandardMaterial(o), kept = {}, once = (k, f) => (kept[k] ||= f());
const LOOKS = [{ skin: 0xe8c5a6, hair: 0x0d0a09, top: 0x0b0b0c, legs: 0xc3ced6 }, { skin: 0xdcb594, hair: 0x3a2113, top: 0xc9a9a0, legs: 0xcbbfa8 }, { skin: 0xecccb0, hair: 0x6b4320, top: 0x7f8f74, legs: 0xe2ddd2 }];

/** Long waves that fall forward over both shoulders: they hang from the head at the top and lie on the chest below, so they bend with the neck. */
function locks() {
  const parts = [], P = [[0.040, 1.612, 0.040], [0.066, 1.562, 0.046], [0.090, 1.47, 0.055], [0.104, 1.38, 0.085], [0.100, 1.29, 0.128], [0.096, 1.20, 0.158], [0.092, 1.10, 0.150]], N = 44, rnd = (i) => { const f = Math.sin(i * 91.7) * 4375.5; return f - Math.floor(f); };
  for (const s of [1, -1]) for (let i = 0; i < 20; i++) {
    const a = i * 2.4, r = Math.sqrt((i + 0.5) / 20), end = 0.80 + 0.20 * rnd(i), own = rnd(i + 40) * 0.9, c = new THREE.CatmullRomCurve3(P.map(([x, y, z]) => new THREE.Vector3(x, y, z))), at = (t) => { const o = c.getPointAt(t * end), f = Math.min(1, t * 2.2), b = t * 17 + own + (s < 0 ? 0.8 : 0); o.x = s * (o.x + Math.cos(a) * r * (0.004 + 0.028 * f) + Math.sin(b) * 0.011 * f); o.z += Math.sin(a) * r * (0.006 + 0.016 * f) + Math.cos(b) * 0.007 * f; return o; };
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, k) => at(k / 23))), N, 0.0095, 6), p = g.attributes.position, path = g.parameters.path;
    for (let n = 0; n <= N; n++) { const t = n / N, o = path.getPointAt(t), k = Math.sqrt(Math.max(0, 1 - t ** 4)) * (0.8 + 0.4 * rnd(i + 80)); for (let j = 0; j <= 6; j++) { const q = n * 7 + j; p.setXYZ(q, o.x + (p.getX(q) - o.x) * k, o.y + (p.getY(q) - o.y) * k, o.z + (p.getZ(q) - o.z) * k); } } const m = 0.75 + 0.6 * rnd(i + 7); parts.push([g, new THREE.Color(m, m, m)]);
  }
  const g = merge(parts), p = g.attributes.position, I = new Uint16Array(p.count * 4), W = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) { const k = THREE.MathUtils.smoothstep(p.getY(i), 1.36, 1.54); I[i * 4] = HEAD; I[i * 4 + 1] = CHEST; W[i * 4] = k; W[i * 4 + 1] = 1 - k; }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); return g;
}
/** A quilted flap bag on a gold chain. The clasp is a plain knot: no brand's mark. The origin is the top of the chain. */
function bag() {
  const g = new THREE.Group(), c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 128; i++) for (let j = 0; j < 128; j++) { const a = Math.abs(((i + j) % 32) - 16) / 16, b = Math.abs(((i - j + 128) % 32) - 16) / 16, k = Math.round(255 * Math.sqrt(Math.min(1 - a, 1 - b) * 2 * 0.5)); x.fillStyle = `rgb(${k},${k},${k})`; x.fillRect(i, j, 1, 1); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.4, 1.5); const skin = std({ color: 0x101012, roughness: 0.32, bumpMap: t, bumpScale: 2.2 }), gold = std({ color: GOLD, metalness: 0.9, roughness: 0.25 });
  const add = (geo, m, X = 0, Y = 0, Z = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(X, Y, Z); q.castShadow = true; g.add(q); return q; };
  add(new THREE.BoxGeometry(0.215, 0.14, 0.062), skin, 0, -0.27); add(new THREE.BoxGeometry(0.221, 0.088, 0.012), skin, 0, -0.242, 0.036); add(new THREE.TorusKnotGeometry(0.0095, 0.0028, 40, 6), gold, 0, -0.281, 0.046);
  const links = []; for (const s of [1, -1]) for (let i = 0; i < 13; i++) { const k = i / 12; links.push([new THREE.TorusGeometry(0.0082, 0.0024, 5, 10), GOLD, s * (0.098 - 0.080 * k * k), -0.200 + 0.200 * k, 0, 0, i % 2 ? 1.5 : 0, s * 0.35 * k]); } const chain = add(merge(links), std({ vertexColors: true, metalness: 0.9, roughness: 0.25 })); chain.castShadow = false; return g;
}
/** An iced matcha with a lid and a straw. `g.tea` is what is left in it. */
export function matcha() {
  const g = new THREE.Group(), tea = new THREE.Mesh(merge([[tube(0.0345, 0.0315, 0.062, 20), 0x7fa03e, 0, 0.022], [tube(0.0315, 0.0275, 0.045, 20), 0xe9ead2, 0, -0.031], ...[[0.012, 0.045, 0.012], [-0.013, 0.043, 0.006], [0, 0.046, -0.014]].map(([x, y, z]) => [box(0.017, 0.017, 0.017), 0xc4d79b, x, y, z, 0.4, 0.5, 0.2])]), std({ vertexColors: true, roughness: 0.35 }));
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.029, 0.125, 24, 1, true), std({ color: 0xffffff, transparent: true, opacity: 0.26, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false })), lid = new THREE.Mesh(merge([[tube(0.040, 0.040, 0.006, 24), 0xf4f6f4, 0, 0.064], [tube(0.0045, 0.0045, 0.155, 8), 0x2e6b46, 0, 0.082]]), std({ vertexColors: true, roughness: 0.4 }));
  tea.castShadow = true; g.add(tea, cup, lid); g.tea = tea; return g;
}
const nails = (s) => merge([[0.744, 1.247, 0.044], [0.739, 1.252, 0.075], [0.735, 1.258, 0.014], [0.717, 1.271, -0.009]].map(([x, y, z]) => [new THREE.SphereGeometry(1, 10, 8).scale(0.0036, 0.0125, 0.0056), 0xffffff, s * x, y - 0.004, z, 0, 0, s * 0.35]));

/** She is one of three looks: 0 the player, 1 and 2 her friends. */
export function makeGirl(n = 0) {
  const L = LOOKS[n], p = makePerson({ look: 'f_tee', suit: 5, ...L }), put = (bone, geo, mat) => { const m = wear(p, bone, new THREE.Mesh(geo, mat)); m.castShadow = true; return m; }, gold = once('gold', () => std({ vertexColors: true, metalness: 0.9, roughness: 0.25 })), d = p.rig.look.dims;
  const hair = new THREE.SkinnedMesh(once('locks', locks), std({ color: L.hair, vertexColors: true, roughness: 0.6 })); hair.bind(p.rig.mesh.skeleton, new THREE.Matrix4()); hair.frustumCulled = false; hair.castShadow = true; p.rig.mesh.add(hair); const polish = std({ color: [0xb3122c, 0xf0c4c8, 0xe9e4de][n], roughness: 0.12 }); put(10, once('nl', () => nails(1)), polish); put(14, once('nr', () => nails(-1)), polish);
  const ring = (x, r = 0.026) => [new THREE.TorusGeometry(r, 0.0022, 6, 24).rotateY(Math.PI / 2).scale(1, 1.05, 1.25), GOLD, x, 1.309, 0.022]; put(9, once('bl', () => merge([ring(0.585), ring(0.596), ring(0.606)])), gold); put(13, once('br', () => merge([ring(-0.590), ring(-0.602)])), gold);
  put(HEAD, once('hoops', () => merge([1, -1].map((s) => [new THREE.TorusGeometry(0.017, 0.0020, 6, 24).rotateY(1.2), GOLD, s * 0.083, d.eye - 0.055, d.eyez - 0.075]))), gold);
  p.wear = {}; const girl = { n, cup: matcha(), bag: bag(), sip: 0, next: 3 + Math.random() * 6 }; p.rig.mesh.add(girl.cup, girl.bag); p.girl = girl; return p;
}
/** After the walk is posed: the bag in the crook of one arm, the cup in the other hand, and a sip now and then. `busy` leaves the arms alone. */
export function poseGirl(p, dt, { busy = false, still = true, arms = null, sat = false, talk = 0 } = {}) {
  const G = p.girl, d = p.rig.look.dims, mesh = p.rig.mesh; G.cup.visible = G.bag.visible = !busy; if (busy) return; mesh.updateWorldMatrix(true, true);
  G.bag.visible = !arms && !sat; G.cup.visible = !arms; if (arms) { reachFor(p, 12, v.set(-arms[0], arms[1], arms[2]), 1); reachFor(p, 8, v.set(arms[0], arms[1], arms[2]), 1); return; }
  if ((G.next -= dt) < 0) { G.next = still ? 7 + Math.random() * 6 : 14; G.sips = 1.7; } G.sips = Math.max(0, (G.sips || 0) - dt); G.sip = damp(G.sip, G.sips > 0.35 && G.cup.tea.visible ? 1 : 0, 6, dt); const k = G.sip * G.sip * (3 - 2 * G.sip);
  nod(p, 0.10 * k); headPoint(p, v.set(0, d.eye - 0.060, d.eyez + 0.010)); A.set(-0.10, 0.97, -0.20).lerp(UP, 1 - k).normalize(); v.addScaledVector(A, -0.156); headPoint(p, w.set(0, d.eye, d.eyez)); const low = Math.min(0, w.y - d.eye), fwd = low < -0.15 ? w.z - d.eyez : 0; w.set(-0.135, d.neck - 0.19 + low, 0.27 + fwd).lerp(v, k); const at = w.clone(); // where the cup should be
  const palm = reachFor(p, 12, v.copy(at).add(A.clone().multiplyScalar(-0.012)).add({ x: -0.028, y: 0, z: -0.018 }), 1); G.cup.position.copy(palm).add({ x: 0.028, y: 0.012, z: 0.018 }); G.cup.quaternion.setFromUnitVectors(UP, A);
  G.t = (G.t || 0) + dt; G.talk = damp(G.talk || 0, talk, 5, dt); const wave = G.talk * (0.10 + 0.06 * Math.sin(G.t * 7)); reachFor(p, 8, v.set(0.21 + wave * 0.6, d.neck - (sat ? 0.42 : 0.20) + low + wave * (sat ? 2.2 : 1), 0.30 + fwd), 1); if (sat) return; mesh.updateWorldMatrix(true, true); const el = mesh.worldToLocal(v.setFromMatrixPosition(p.rig.bones[9].matrixWorld)), wr = mesh.worldToLocal(w.setFromMatrixPosition(p.rig.bones[10].matrixWorld)); G.bag.position.copy(el).lerp(wr, 0.42).add({ x: 0, y: 0.028, z: 0 }); G.swing = damp(G.swing || 0, still ? 0 : 0.10, 3, dt); G.bag.rotation.set(Math.sin(G.t * 6) * G.swing, 1.15, 0);
}
