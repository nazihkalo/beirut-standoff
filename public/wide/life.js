// People who stay: outside corner stores and cafes, with small cups of coffee, cigarettes, a water pipe, backgammon and a lot of talk.
// The shops say where the chairs are: t.terraces = [{ x, z, h, kind, seats: [{ x, z, h }], table: [x, z] | null }]. Who sits there is decided in life-rules.js.
// They are ordinary people of the game (game.peds) with a `stay`, so they jump away from cars, and once on their feet they walk on like anyone else.
// The bodies are the cost: only the closest few parties exist at all. What they hold is instanced, one draw call for each kind of thing on the whole map.
import * as THREE from 'three';
import { makePerson, disposePerson } from '../actors.js';
import { streets } from '../cities/gulf.js';
import { bend, grip, headPoint } from '../people.js';
import { LITE } from '../device.js';
import { inRing } from '../world.js';
import { damp, wrap } from '../play.js';
import { byCars, cast, guest, lift, puff, remain, share, speaker } from './life-rules.js';
import { benchesOf, isRail, railing, stops, walkway } from './life-shore.js';

export const CAP = LITE ? 6 : 14, REACH = LITE ? 52 : 62, APPEAR = 44; // people, metres, and how far off a person may appear in plain sight
const HANDS = LITE ? 16 : 28, SMOKE = LITE ? 10 : 18, POOL = LITE ? 4 : 8, SEAT = 0.36, topOf = (t) => t.top ?? (t.kind === 'dekkeneh' || t.kind === 'coffee' ? 0.42 : 0.72); // how far away a cup is still drawn, and smoke; bodies kept for the next party; the seat behind the knees; height of a table: a crate or stool at the corner store
const V = () => new THREE.Vector3(), M4 = THREE.Matrix4, UP = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), ONE = new THREE.Vector3(1, 1, 1);
const mouth = V(), aim = V(), palm = V(), palm2 = V(), way = V(), way2 = V(), a = V(), b = V(), c = V(), out = V(), q1 = new THREE.Quaternion(), e1 = new THREE.Euler(), m1 = new M4(), s1 = V();
const dressed = new Set(); // parties by the sea whose chairs, buckets and carts are near enough to draw
let kit = null, parties = new Set(), on = new Set(), pool = [], next = 0, waking = [], last = null, game = null, clock = 0;

// ---------- what they hold ----------
const paint = (g, hex) => { g = g.index ? g.toNonIndexed() : g; const k = new THREE.Color(hex), n = g.attributes.position.count, C = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(C, i * 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.deleteAttribute('uv'); return g; };
function join(list) { const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { const all = list.map((q) => q.attributes[k].array), A = new Float32Array(all.reduce((s, q) => s + q.length, 0)); let o = 0; for (const q of all) { A.set(q, o); o += q.length; } g.setAttribute(k, new THREE.BufferAttribute(A, 3)); } return g; }
const box = (w, h, d, x, y, z, hex) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex), tube = (r0, r1, h, n, y, hex, open = false) => paint(new THREE.CylinderGeometry(r0, r1, h, n, 1, open).translate(0, y, 0), hex);
function backgammon() { // an open wooden board: two halves, dark and light points, a few counters
  const L = [box(0.46, 0.02, 0.32, 0, 0.01, 0, 0x5a3418), box(0.205, 0.004, 0.28, -0.108, 0.021, 0, 0xb98f5c), box(0.205, 0.004, 0.28, 0.108, 0.021, 0, 0xb98f5c)], P = [], N = [], C = [], dark = new THREE.Color(0x4a2413), pale = new THREE.Color(0xe6cfa2);
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const x = (i < 6 ? -0.202 : 0.014) + (i % 6) * 0.0345, col = i % 2 === (s > 0 ? 1 : 0) ? dark : pale; P.push(x, 0.0235, s * 0.138, x + 0.03, 0.0235, s * 0.138, x + 0.015, 0.0235, s * 0.028); if (s < 0) P.splice(-9, 9, x + 0.03, 0.0235, -0.138, x, 0.0235, -0.138, x + 0.015, 0.0235, -0.028); for (let k = 0; k < 3; k++) { N.push(0, 1, 0); C.push(...col.toArray()); } }
  const t = new THREE.BufferGeometry(); for (const [k, v] of [['position', P], ['normal', N], ['color', C]]) t.setAttribute(k, new THREE.BufferAttribute(new Float32Array(v), 3)); L.push(t);
  for (const [i, s, n, w] of [[0, 1, 3, 1], [4, 1, 2, 0], [7, 1, 3, 0], [11, 1, 2, 1], [0, -1, 2, 0], [5, -1, 3, 1], [8, -1, 2, 1], [11, -1, 3, 0]]) for (let k = 0; k < n; k++) L.push(paint(new THREE.CylinderGeometry(0.0135, 0.0135, 0.008, 8).translate((i < 6 ? -0.187 : 0.029) + (i % 6) * 0.0345, 0.0275, s * (0.122 - k * 0.028)), w ? 0xf0e8d8 : 0x2a1712));
  return join(L);
}
function nargileh() { const body = paint(new THREE.LatheGeometry([[0.001, 0], [0.085, 0], [0.1, 0.05], [0.085, 0.13], [0.035, 0.2], [0.032, 0.25]].map((p) => new THREE.Vector2(...p)), 10), 0x2c5f6e); return join([body, tube(0.013, 0.016, 0.36, 8, 0.42, 0xb08a45), paint(new THREE.SphereGeometry(0.032, 8, 6).translate(0, 0.36, 0), 0xc39a50), paint(new THREE.SphereGeometry(0.026, 8, 6).translate(0, 0.5, 0), 0xc39a50), tube(0.07, 0.06, 0.008, 10, 0.6, 0xb08a45), tube(0.034, 0.018, 0.055, 8, 0.63, 0x9a4a2c), tube(0.03, 0.03, 0.012, 8, 0.662, 0x3a3634)]); }
/** The hose from the pipe (0) to the hand (z = 1), hanging down in between. Stretched to fit. */
const hose = () => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [0, -0.1, 0.12], [0, -0.32, 0.4], [0, -0.28, 0.72], [0, -0.05, 0.96], [0, 0, 1]].map((p) => new THREE.Vector3(...p))), 14, 0.011, 5), 0x6d1f28);
const fan = () => join([-2, -1, 0, 1, 2].map((i) => paint(new THREE.BoxGeometry(0.056, 0.086, 0.0012).translate(0, 0.05, i * 0.0015).rotateZ(-i * 0.24), i % 2 ? 0xf4f1e8 : 0xe4dfd2)));
const spread = () => join([[0, 0, 0.3], [0.035, 0.02, -0.5], [-0.05, 0.03, 1.1], [-0.02, -0.05, 0.1], [0.13, -0.02, 1.5]].map(([x, z, r], i) => paint(new THREE.BoxGeometry(0.056, 0.0015 + (i === 4) * 0.018, 0.086).rotateY(r).translate(x, 0.002 + i * 0.001, z), i === 4 ? 0x8f2f34 : 0xf4f1e8)));
const rod = () => join([tube(0.004, 0.011, 3.3, 5, 1.65, 0x2b2f33), tube(0.014, 0.014, 0.5, 6, -0.12, 0x7a5a3a), paint(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 8).rotateZ(Math.PI / 2).translate(0, 0.16, -0.05), 0x9aa0a4)]);
const chair = () => join([box(0.46, 0.035, 0.44, 0, 0.425, 0, 0xf2f1ec), box(0.44, 0.06, 0.03, 0, 0.82, -0.25, 0xf2f1ec), ...[-0.16, -0.055, 0.055, 0.16].map((x) => box(0.06, 0.36, 0.022, x, 0.62, -0.235, 0xeae9e3)), ...[-1, 1].flatMap((s) => [box(0.05, 0.03, 0.42, s * 0.24, 0.64, -0.02, 0xf2f1ec), box(0.04, 0.64, 0.04, s * 0.24, 0.32, 0.18, 0xe6e5df), box(0.04, 0.66, 0.04, s * 0.22, 0.33, -0.2, 0xe6e5df)])]);
const bucket = () => join([tube(0.14, 0.11, 0.26, 10, 0.13, 0xe9e7e0, true), tube(0.115, 0.115, 0.01, 10, 0.03, 0x9fb6bf), tube(0.135, 0.135, 0.004, 10, 0.2, 0x5f7f8c)]);
/** A hand cart with a coffee pot, paper cups and rings of kaak on a rail, under a parasol. */
function cart() {
  const wheel = (x) => paint(new THREE.TorusGeometry(0.27, 0.022, 5, 14).rotateY(Math.PI / 2).translate(x, 0.29, 0), 0x25272a), spokes = (x) => [0, 1.05, 2.1].map((a) => paint(new THREE.BoxGeometry(0.012, 0.52, 0.02).rotateX(a).translate(x, 0.29, 0), 0x8d9296)), kaak = (x) => paint(new THREE.TorusGeometry(0.085, 0.024, 5, 9).translate(x, 1.4, 0.2), 0xb9782f), L = [box(1.25, 0.42, 0.62, 0, 0.72, 0, 0x2f6a5a), box(1.33, 0.04, 0.7, 0, 0.95, 0, 0xc9cbc8), box(1.05, 0.2, 0.01, 0, 0.74, 0.316, 0xe8dcc0), box(0.03, 0.03, 0.34, -0.5, 0.86, -0.46, 0x8d9296), box(0.03, 0.03, 0.34, 0.5, 0.86, -0.46, 0x8d9296), box(1.03, 0.03, 0.03, 0, 0.86, -0.62, 0x8d9296), box(0.04, 0.5, 0.04, 0, 0.25, 0.26, 0x8d9296)];
  L.push(wheel(-0.66), wheel(0.66), ...spokes(-0.66), ...spokes(0.66), box(1.2, 0.02, 0.02, 0, 1.49, 0.2, 0x8d9296), box(0.02, 0.55, 0.02, -0.6, 1.22, 0.2, 0x8d9296), box(0.02, 0.55, 0.02, 0.6, 1.22, 0.2, 0x8d9296), ...[-0.45, -0.27, -0.09, 0.09, 0.27, 0.45].map(kaak));
  const at = (g, x, z) => g.translate(x, 0, z); L.push(at(tube(0.05, 0.085, 0.24, 9, 1.09, 0xb98a3c), -0.4, -0.08), at(tube(0.012, 0.03, 0.08, 6, 1.24, 0x8a6428), -0.4, -0.08), at(tube(0.05, 0.075, 0.2, 9, 1.07, 0xc3c7c9), -0.17, -0.1), at(tube(0.034, 0.026, 0.17, 8, 1.05, 0xf4f2ec), 0.1, 0.05), at(tube(0.034, 0.026, 0.14, 8, 1.04, 0xf4f2ec), 0.2, 0.05), box(0.3, 0.12, 0.3, 0.42, 1.03, -0.1, 0xd9c49a), tube(0.018, 0.018, 1.3, 6, 1.6, 0xd8d8d4), paint(new THREE.ConeGeometry(1.0, 0.34, 8, 1, true).translate(0, 2.32, 0), 0xc8452f), paint(new THREE.ConeGeometry(1.0, 0.34, 8, 1, true).scale(-0.995, 1, 0.995).translate(0, 2.315, 0), 0x9c3424)); return join(L);
}
class Kit {
  constructor(scene) {
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }), glow = new THREE.MeshBasicMaterial({ color: 0xffffff }); this.root = new THREE.Group(); this.root.name = 'in their hands'; this.of = {}; scene.add(this.root);
    const add = (k, geo, n, m = mat) => { const o = new THREE.InstancedMesh(geo, m, n); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.setColorAt(0, new THREE.Color(1, 1, 1)); o.count = 0; o.visible = false; o.frustumCulled = false; o.receiveShadow = m === mat; this.root.add(o); this.of[k] = o; };
    add('cup', join([tube(0.027, 0.02, 0.05, 10, 0, 0xffffff), tube(0.0235, 0.0235, 0.002, 10, 0.0252, 0x2a160c)]), CAP); add('cig', join([tube(0.0046, 0.0046, 0.056, 6, 0.012, 0xf4f1ea), tube(0.0047, 0.0047, 0.024, 6, -0.028, 0xc08a4c)]), CAP); add('tip', new THREE.SphereGeometry(0.0058, 6, 5), CAP, glow);
    add('phone', box(0.072, 0.009, 0.148, 0, 0, 0, 0x14161a), CAP); add('board', backgammon(), 4); add('cards', spread(), 4); add('fan', fan(), 8); add('pipe', nargileh(), 6); add('hose', hose(), 6); add('stem', tube(0.008, 0.011, 0.15, 6, 0, 0xb08a45), 6);
    add('rod', rod(), 6); add('line', box(0.004, 0.004, 1, 0, 0, 0.5, 0xdfe6ea), 6); add('chair', chair(), 24); add('bucket', bucket(), 8); add('cart', cart(), 4); if (!LITE) this.of.cart.castShadow = this.of.chair.castShadow = true;
    add('bag', join([box(0.25, 0.27, 0.12, 0, -0.27, 0, 0xffffff), box(0.012, 0.15, 0.012, -0.05, -0.07, 0, 0xffffff), box(0.012, 0.15, 0.012, 0.05, -0.07, 0, 0xffffff)]), 6);
  }
  start() { for (const k in this.of) this.of[k].n = 0; }
  put(k, m, col) { const o = this.of[k]; if (o.n >= o.instanceMatrix.count) return; o.setMatrixAt(o.n, m); o.setColorAt(o.n++, col); }
  end() { for (const k in this.of) { const o = this.of[k]; if (!o.n && !o.count) continue; o.count = o.n; o.visible = o.n > 0; o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true; } }
}
const WHITE = new THREE.Color(1, 1, 1), CUPS = [0xf4f2ec, 0xf4f2ec, 0xe9dfcb, 0xb5452e, 0x3c5f7a].map((h) => new THREE.Color(h)), BAGS = [0xf1efe9, 0x2e5f9a, 0x2f6b45, 0x1f1f22, 0xc9a13b].map((h) => new THREE.Color(h));

// ---------- one person ----------
const thing = (kind) => ({ kind, on: false, M: new M4(), col: WHITE });
/** What someone needs to remember between frames. Made once per body and used again for the next party. */
const memory = () => ({ t: 0, look: 0, lean: 0, wisp: 0, breath: 0, bump: 0, tip: new THREE.Color(), rest: V(), edge: 9, top: 0, tx: 0, tz: 0, things: { cup: thing('cup'), cig: thing('cig'), tip: thing('tip'), phone: thing('phone'), fan: thing('fan'), hose: thing('hose'), stem: thing('stem'), rod: thing('rod'), line: thing('line'), bag: thing('bag'), bag2: thing('bag') } });
/** Remember where a thing is in the world, given its place in the person's space. */
function hold(p, k, at, quat, scale = ONE) { const t = p.life.things[k]; t.on = true; t.M.compose(at, quat, scale).premultiply(p.rig.mesh.matrixWorld); return t; }
/** A hand on the way from its resting place to `to`; k = 0..1. The cup or cigarette goes along. side: -1 right hand, 1 left hand. */
function hand(p, side, from, to, k, o, w) { a.copy(from).lerp(to, k); a.z += 0.1 * k * (1 - k); return grip(p, side < 0 ? 12 : 8, a, o, w); }

/** Runs after the pose of every frame in which they are close enough to see their hands (see animatePerson). */
function busy(p, dt, d) {
  const q = p.life, o = q?.o, party = q?.party; if (!o) return; const r = p.rig, m = r.mesh, D = r.look.dims, sit = o.seat >= 0, table = q.edge < 0.3 && q.top > 0.6, T = q.things, tall = m.scale.y; q.t += dt; m.updateWorldMatrix(true, true);
  for (const k in T) T[k].on = false;
  // Lean on a wall: the whole body tips back, one sole against the wall. At a board, forward.
  if (o.stand === 'lean') { bend(p, 19, 'x', -0.35); bend(p, 20, 'x', 1.5); }
  if (sit) { const w = 0.03 + 0.13 * o.wide * (r.look.name[0] === 'f' ? 0.2 : 1); bend(p, 15, 'y', w); bend(p, 19, 'y', -w); if (table) for (const l of [15, 19]) { const v = 0.22 + 0.3 * o.wide * (l === 15 ? 1 : 0.6); bend(p, l + 1, 'x', v); bend(p, l + 2, 'x', -v * 0.6); } /* feet back under the chair, or they meet under the table */ if (o.act === 'board' || o.act === 'cards') { bend(p, 2, 'x', q.top < 0.6 ? 0.3 : 0.14); bend(p, 6, 'x', 0.26); } }
  const rail = o.stand === 'rail', fwd = rail ? 0.13 : 0; if (rail) { bend(p, 2, 'x', 0.3); bend(p, 6, 'x', -0.12); } // elbows on the railing
  // Eyes on whoever is talking.
  let who = party.talking, face = 0; const other = party.on[who === q.i ? (who + 1) % party.on.length : who]; if (who >= 0 && other && other !== p) face = Math.max(-0.95, Math.min(0.95, wrap(Math.atan2(other.x - p.x, other.z - p.z) - p.h))); q.look = damp(q.look, face, 3.5, dt); bend(p, 6, 'y', q.look * 0.75); bend(p, 5, 'y', q.look * 0.25);
  const act = o.act, t = q.t + o.off, smokes = act === 'smoke' || act === 'both' || act === 'hose', f = smokes ? puff(t, o.every + 2, act === 'hose' ? 1.6 : 1.1) : null, sip = act === 'coffee' || act === 'both' ? lift(t + 5, act === 'both' ? o.every * 2 + 4 : o.every, 1.2) : 0;
  if (f || sip) bend(p, 6, 'x', (f ? f.out * -0.14 - f.up * 0.02 : 0) - sip * 0.1);
  headPoint(p, mouth.set(0, D.eye - 0.069, D.eyez + 0.012));
  const talks = p.stay.mode === 'benchtalk' || p.stay.mode === 'talk', cupSide = act === 'both' ? 1 : -1, busyR = act !== 'talk' && act !== 'fold' && act !== 'bags';
  // Resting places: on the edge of the table, on the thigh, or in front of the chest.
  const thigh = (s, v) => v.set(s * (0.13 + 0.06 * o.wide), 0.645 / tall, table ? Math.min(-0.06, q.edge - 0.1) : -0.02), chest = (s, v) => v.set(s * 0.12, D.neck - 0.36, 0.27);
  if (act === 'coffee' || act === 'both') { // the cup stays level; the palm is beside it, never through it
    if (!sit) c.set(cupSide * 0.1, D.neck - 0.33 - fwd * 0.5, 0.29 + fwd); else if (table) c.set(cupSide * 0.13, q.top + 0.028, Math.min(0.15, q.edge + 0.1)); else c.set(cupSide * 0.13, 0.86 / tall, 0.02);
    b.copy(mouth); b.y -= 0.022; b.z += 0.034; out.copy(c); c.x += cupSide * 0.042; c.z -= 0.02; if (sit && table) c.y += 0.012; b.x += cupSide * 0.045; b.y -= 0.012; b.z -= 0.0; hand(p, cupSide, c, b, sip, palm, way);
    e1.set(-0.55 * sip, 0, 0); aim.set(-cupSide * 0.044, 0.012, 0.012).applyEuler(e1).add(palm); if (sit && table && sip < 0.05) aim.y = Math.max(aim.y, q.top + 0.027); hold(p, 'cup', aim, q1.setFromEuler(e1)).col = CUPS[q.cup];
  }
  if (act === 'smoke' || act === 'both') {
    if (!sit) c.set(-0.2, D.neck - 0.46 + fwd * 0.6, 0.24 + fwd); else if (table) c.set(-0.2, q.top + 0.075, Math.min(0.12, q.edge + 0.06)); else c.set(-0.2, 0.74 / tall, 0.02);
    b.copy(mouth); b.x -= 0.052; b.y -= 0.03; b.z += 0.05; hand(p, -1, c, b, f.up, palm, way);
    out.set(-0.12, -0.05, 0.99).normalize(); aim.copy(way).multiplyScalar(0.55); aim.y += 0.5; aim.x -= 0.25; aim.normalize().lerp(out, f.up).normalize(); a.copy(palm).addScaledVector(way, 0.045); a.y += 0.022; b.copy(mouth).addScaledVector(out, 0.034); a.lerp(b, f.up * f.up); hold(p, 'cig', a, q1.setFromUnitVectors(UP, aim));
    a.addScaledVector(aim, 0.041); const g = 0.5 + f.draw * 2.2 + 0.15 * Math.sin(t * 7); q.tip.setRGB(1.1 * g, 0.26 * g, 0.05 * g); s1.setScalar(0.85 + 0.35 * f.draw); hold(p, 'tip', a, q1, s1).col = q.tip; smoke(p, a, f, dt, d, true);
  }
  if (act === 'hose') { // the pipe stands on the ground beside them: the hand on that side holds the hose, so that it does not cross their legs
    b.copy(party.pipe); m.worldToLocal(b); q.hs = b.x > 0 ? 1 : -1; if (table) c.set(q.hs * 0.2, q.top + 0.07, Math.min(0.1, q.edge + 0.05)); else c.set(q.hs * 0.2, 0.76 / tall, 0.05); b.copy(mouth); b.x += q.hs * 0.03; b.y -= 0.075; b.z += 0.055; hand(p, q.hs, c, b, f.up, palm, way);
    aim.set(-q.hs * 0.15, 0.95, -0.25).lerp(out.set(-q.hs * 0.12, 0.62, -0.78), f.up).normalize(); a.copy(palm); a.x -= q.hs * 0.02; hold(p, 'stem', a, q1.setFromUnitVectors(UP, aim)); a.addScaledVector(aim, -0.07);
    b.copy(party.pipe); m.worldToLocal(b); out.copy(a).sub(b); const L = out.length(); hoseAt(b, out, L); T.hose.M.copy(m1).premultiply(m.matrixWorld); T.hose.on = true; smoke(p, a, f, dt, d, false);
  }
  if (act === 'phone') { bend(p, 5, 'x', 0.08); bend(p, 6, 'x', 0.22); if (!sit) a.set(-0.08, D.neck - 0.34 - fwd * 0.3, 0.27 + fwd); else a.set(-0.09, table ? q.top + 0.1 : 0.82 / tall, 0.09); grip(p, 12, a, palm, way); a.copy(palm).addScaledVector(way, 0.03); a.x += 0.02; a.y += 0.025; hold(p, 'phone', a, q1.setFromEuler(e1.set(0.62, 0, 0))); }
  if (act === 'board' || act === 'cards') { // one plays, then the other
    const k = lift(t + (q.i ? 3.6 : 0) - o.off, 7.2, 0.9, 0.6), far = Math.min(0.24, q.tz), low = q.top < 0.6; c.set(-0.17, q.top + 0.035, Math.min(0.08, q.edge + 0.05)); if (low) c.set(-0.17, 0.66 / tall, -0.02); if (act === 'cards') c.set(-0.09, low ? 0.8 / tall : q.top + 0.07, 0.04); b.set(0.02 + 0.1 * Math.sin(Math.floor(t / 7.2) * 2.4), q.top + 0.055, far); hand(p, -1, c, b, k, palm, way);
    if (act === 'cards') { a.set(0.07, low ? 0.82 / tall : q.top + 0.09, 0.05); grip(p, 8, a, palm2, way2); a.copy(palm2).addScaledVector(way2, 0.035); a.y += 0.02; hold(p, 'fan', a, q1.setFromEuler(e1.set(-0.45, 0, 0))); } else { if (low) thigh(1, a); else a.set(0.19, q.top + 0.035, Math.min(0.06, q.edge + 0.04)); grip(p, 8, a, palm2, way2); }
  }
  if (act === 'bags') for (const s of [-1, 1]) { a.set(s * 0.3, 0.8, 0.03); grip(p, s < 0 ? 12 : 8, a, palm, way); a.copy(palm); a.y -= 0.0; e1.set(0, 1.57 + s * 0.2, 0); hold(p, s < 0 ? 'bag' : 'bag2', a, q1.setFromEuler(e1)).col = BAGS[(q.cup + (s > 0 ? 2 : 0)) % BAGS.length]; }
  if (act === 'fold') { a.set(0.0, D.neck - 0.58, 0.2); grip(p, 12, a, palm, way); a.set(0.0, D.neck - 0.55, 0.235); grip(p, 8, a, palm2, way2); }
  if (act === 'fish') { // the right hand low on the rod, the left ahead of it, and now and then a pull
    const pull = lift(t, o.every * 1.7, 0.4, 0.35) * 0.07, sway = Math.sin(t * 0.7) * 0.012; bend(p, 2, 'x', 0.06); bend(p, 6, 'x', 0.1); a.set(-0.13, 1.0 / tall + pull * 0.3, 0.2); grip(p, 12, a, palm, way); b.copy(palm); a.set(0.03, 1.15 / tall + pull + sway, 0.44); grip(p, 8, a, palm2, way2); aim.copy(palm2).sub(b).normalize(); a.copy(b).addScaledVector(aim, 0.05); hold(p, 'rod', a, q1.setFromUnitVectors(UP, aim));
    if (d < 16) { b.copy(a).addScaledVector(aim, 3.3); out.set(0.2, -(p.root.position.y + 0.1) / tall, b.z + 3.5).sub(b); const L = out.length(); hold(p, 'line', b, q1.setFromUnitVectors(Z, out.divideScalar(L)), s1.set(1, 1, L)); }
  }
  if (rail) for (const s of [-1, 1]) if (s < 0 ? act === 'talk' : act !== 'both') { a.set(s * 0.13, 1.0 / tall, 0.38); grip(p, s < 0 ? 12 : 8, a, palm2, way2); }
  // The free hand rests, unless they are telling a story with it.
  const free = act === 'coffee' || act === 'smoke' || act === 'phone' || act === 'hose' ? 1 : 0;
  const rest = act === 'hose' && q.hs > 0 ? 12 : 8; if (sit && free && !talks) grip(p, rest, thigh(rest === 8 ? 1 : -1, a), palm2, way2); if (sit && act === 'talk' && !talks) { grip(p, 12, thigh(-1, a), palm2, way2); grip(p, 8, thigh(1, a), palm2, way2); }
  if (table && talks && !(act === 'board' || act === 'cards')) { if (act !== 'both' && rest === 8) above(p, 8, q); if (!busyR || rest === 12) above(p, 12, q); } // a story is told over the table, not through it
  if (o.stand && !rail && free && !talks) { chest(1, a); a.y -= 0.24; a.x += 0.1; a.z -= 0.12; grip(p, 8, a, palm2, way2); }
}
/** The hose hangs down and a little forward, clear of their lap. */
function hoseAt(from, dir, L) { c.copy(dir).divideScalar(L || 1); aim.set(0, 0.55, -0.83); aim.addScaledVector(c, -aim.dot(c)).normalize(); s1.crossVectors(aim, c); m1.makeBasis(s1, aim, c); q1.setFromRotationMatrix(m1); s1.set(1, 0.7 * L, L); m1.compose(from, q1, s1); }
function above(p, up, q) { const r = p.rig, m = r.mesh; m.worldToLocal(a.setFromMatrixPosition(r.bones[up + 2].matrixWorld)); m.worldToLocal(b.setFromMatrixPosition(r.bones[up + 1].matrixWorld)); c.copy(a).sub(b).normalize(); a.addScaledVector(c, 0.08); if (a.z > q.edge - 0.05 && a.y < q.top + 0.07) { a.y = q.top + 0.07; grip(p, up, a, palm2, way2); } }

const PUFF = { vx: 0, vy: 0, vz: 0, t: 1, r: 0.86, g: 0.88, b: 0.9, a: 0.1, size: 0.02, grow: 6, drag: 1.2 };
/** A thread of smoke from the tip, and a small cloud when they breathe out. `at` is the tip, in the person's space. */
function smoke(p, at, f, dt, d, tip) {
  if (d > SMOKE || !game) return; const q = p.life, m = p.rig.mesh, r = () => (Math.random() - 0.5) * 0.1;
  if (tip && !LITE && (q.wisp += dt * 5) > 1) { q.wisp = 0; b.copy(at).applyMatrix4(m.matrixWorld); PUFF.vx = r() * 0.3 + 0.03; PUFF.vy = 0.2; PUFF.vz = r() * 0.3; PUFF.t = 1.5; PUFF.a = 0.13; PUFF.size = 0.012; PUFF.grow = 5; PUFF.drag = 0.4; game.fx.emit(b.x, b.y, b.z, PUFF); }
  if (f.out && (q.breath += dt * (LITE ? 9 : 20)) > 1) { q.breath = 0; b.copy(mouth).applyMatrix4(m.matrixWorld); a.set(0, 0.12, 1).transformDirection(m.matrixWorld); PUFF.vx = a.x * 0.8 + r(); PUFF.vy = 0.12 + r(); PUFF.vz = a.z * 0.8 + r(); PUFF.t = 1.4; PUFF.a = tip ? 0.07 : 0.1; PUFF.size = 0.045; PUFF.grow = tip ? 5 : 8; PUFF.drag = 1.7; game.fx.emit(b.x, b.y, b.z, PUFF); }
}

// ---------- parties ----------
function body(look) {
  let i = pool.findIndex((p) => p.rig.outfit === look); if (i < 0 && pool.length >= POOL) i = -2; if (i >= 0) return pool.splice(i, 1)[0]; if (i === -2) disposePerson(pool.shift());
  return Object.assign({ ...makePerson({ look }) }, { y: 0, vy: 0 });
}
/** Where somebody can stand by a wall: as near as possible to the middle of the terrace, clear of chairs, the road and other people. */
function place(party, wide, off, spots, door = false) {
  const t = party.t, W = wide.world.walls, nx = Math.sin(t.h), nz = Math.cos(t.h), k = W.cast(t.x + nx * 0.3, t.z + nz * 0.3, t.x - nx * 3.7, t.z - nz * 3.7, 2.2, true); if (k === 1) return null; const back = 0.3 - k * 4;
  const shift = t.door && door ? (t.door[0] - t.x) * nz - (t.door[1] - t.z) * nx : 0;
  for (const s0 of spots) {
    const s = s0 + shift, x = t.x + nx * (back + off) + nz * s, z = t.z + nz * (back + off) - nx * s; if (game.road(x, z) || W.resolve(x, z, 0.24).hit || byCars(W, game.cars, x, z, 0.6) || Math.abs(wide.y(x, z) - wide.y(x + nx * 0.4, z + nz * 0.4)) > 0.16) continue;
    if (W.cast(x, z, x - nx * (off + 0.35), z - nz * (off + 0.35), 2.2, true) === 1) continue; // no wall behind: a gap between two houses
    if (party.goods?.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + 0.35) || (t.seats || []).some((q) => Math.hypot(q.x - x, q.z - z) < 0.8) || (t.table && Math.hypot(t.table[0] - x, t.table[1] - z) < 0.85) || party.on.some((o) => Math.hypot(o.x - x, o.z - z) < 0.85)) continue; return { x, z, h: t.h };
  }
  return null;
}
/** The side of a parked car that looks at the terrace, to lean on. Parked cars are walls 1.4 m high and as long as a car. */
function byCar(party, wide) {
  const t = party.t, W = wide.world.walls;
  for (const s of W.near(t.x - 6, t.z - 6, t.x + 6, t.z + 6)) {
    const L = Math.hypot(s.bx - s.ax, s.bz - s.az); if (s.h !== 1.4 || L < 3.6 || L > 5.2) continue; const mx = (s.ax + s.bx) / 2, mz = (s.az + s.bz) / 2, d = Math.hypot(mx - t.x, mz - t.z); if (d < 1.4 || d > 5) continue;
    let nx = -(s.bz - s.az) / L, nz = (s.bx - s.ax) / L; const k = Math.sign(nx * (t.x - mx) + nz * (t.z - mz)); nx *= k; nz *= k; const x = mx + nx * 0.3, z = mz + nz * 0.3, h = Math.atan2(nx, nz); // the far side of the same car would put them inside it
    if (W.resolve(x, z, 0.24).hit || game.road(x, z) || Math.abs(wrap(h - Math.atan2(t.x - x, t.z - z))) > 0.8 || (t.seats || []).some((q) => Math.hypot(q.x - x, q.z - z) < 0.9) || party.on.some((o) => Math.hypot(o.x - x, o.z - z) < 0.9)) continue; return { x, z, h, car: true };
  }
  return null;
}
function seatOne(party, o, i, wide) {
  const g = game, t = party.t; let x, z, h, up = 0, mode = 'bench';
  if (o.seat >= 0) { const s = t.seats[o.seat]; h = s.h; x = s.x + Math.sin(h) * SEAT; z = s.z + Math.cos(h) * SEAT; up = (s.y ?? wide.y(s.x, s.z)) - wide.y(x, z); if (Math.abs(up) > 0.25 || byCars(g.world.walls, g.cars, x, z, 0.3)) return; }
  else if (o.at) { ({ x, z, h } = o.at); mode = 'stand'; }
  else {
    const keeper = party.on.find((p) => p.life?.o.stand === 'keeper'); let at = null; mode = 'stand';
    if (o.stand === 'bags' && keeper) { for (const v of [0.1, -0.7, 0.8, 1.2, -1.2]) { const s = keeper.h + v; at = { x: keeper.x + Math.sin(s) * 0.95, z: keeper.z + Math.cos(s) * 0.95 }; at.h = Math.atan2(keeper.x - at.x, keeper.z - at.z); if (g.road(at.x, at.z) || g.world.walls.resolve(at.x, at.z, 0.3).hit || byCars(g.world.walls, g.cars, at.x, at.z, 0.6) || (t.seats || []).some((q) => Math.hypot(q.x - at.x, q.z - at.z) < 0.75) || (t.table && Math.hypot(t.table[0] - at.x, t.table[1] - at.z) < 0.8)) at = null; else break; } }
    if (!at && o.stand === 'bags') { at = place(party, wide, 1.1, [1.9, -1.9, 2.5, -2.5]); if (at) at.h = Math.atan2(t.x - at.x, t.z - at.z); }
    else if (!at) at = (o.stand === 'lean' && o.wide > 0.4 && byCar(party, wide)) || place(party, wide, o.stand === 'lean' ? 0.42 : 0.62, o.stand === 'keeper' ? [0, 0.7, -0.7, 1.3, -1.3, 1.9, -1.9, 2.5, -2.5] : [1.6, -1.6, 2.2, -2.2, 2.8, -2.8, 3.4, -3.4], o.stand === 'keeper');
    if (!at) return; ({ x, z, h } = at);
  }
  const p = body(o.look); g.scene.add(p.root); g.peds.push(p); g.spawnPed(p, { x, z }); const q = p.life ||= memory(); Object.assign(q, { o, party, i: party.on.length, t: 0, look: 0, cup: Math.floor(o.off) % 5, bump: 0 });
  const m = p.rig.mesh; m.rotation.x = o.stand === 'lean' ? -0.11 : o.stand === 'back' ? -0.19 : 0; q.sole = o.stand === 'lean'; p.rig.first = true; q.edge = 9;
  if (o.seat >= 0 && t.table) { const dx = t.table[0] - x, dz = t.table[1] - z; q.tx = dx * Math.cos(h) - dz * Math.sin(h); q.tz = dx * Math.sin(h) + dz * Math.cos(h); if (Math.abs(q.tx) < 0.45) q.edge = q.tz - (t.half ?? 0.33); q.top = (topOf(t) + wide.y(t.table[0], t.table[1]) - wide.y(x, z) - up) / m.scale.y; }
  Object.assign(p, { fear: 0, h, gy: undefined, lost: 0, keep: true, stay: guest(party, p, h, mode, up) }); p.stay.act = busy; party.on.push(p); p.root.visible = true;
}
/** Up to `n` more people come to a party, in the order of its cast. A place that turns out to be taken is passed over. */
function grow(party, n, wide) {
  if (!party.on) { party.on = []; party.clock = party.seed; party.left = party.cast.slice(); on.add(party); party.empty = 0; party.game = null; party.talking = -1; }
  while (n > 0 && party.left.length) { const o = party.left.shift(), had = party.on.length; if (o.act === 'hose') pipeFor(party, o, wide); seatOne(party, o, had, wide); if (party.on.length > had) n--; }
  if (!party.on.length) { party.on = null; on.delete(party); party.empty = clock + 20; return; } laid(party, wide);
}
/** Somebody out of sight goes home, to be needed elsewhere. */
function shrink(party) { const p = party.on.pop(); party.left.unshift(p.life.o); p.life.o = p.life.party = null; away(p); if (!party.on.length) { party.on = null; on.delete(party); } }
/** The board or the cards lie on the table once the players are there. */
function laid(party, wide) { const t = party.t, play = party.on.filter((p) => p.life.o.act === 'board' || p.life.o.act === 'cards'); if (party.game || !t.table || !play.length || (play[0].life.o.act === 'cards' && play.length < 2)) return; party.game = play[0].life.o.act; party.M.compose(a.set(t.table[0], wide.y(t.table[0], t.table[1]) + topOf(t) + 0.001, t.table[1]), q1.setFromAxisAngle(UP, t.seats[play[0].life.o.seat].h), ONE); }
/** One square's part of the walk along the sea, looked at once its railing, benches and trees stand. */
function shore(t, wide, g) {
  if (!t.walls.some(isRail)) return; const W = wide.world.walls, sea = (x, z) => wide.terrain.sea(x, z), rails = railing(t.walls, sea), free = (x, z, r = 0.6) => !g.road(x, z) && !W.resolve(x, z, r).hit && !sea(x, z), open = (p, q) => W.cast(p.x, p.z, q.x, q.z) === 1 && !g.road((p.x + q.x) / 2, (p.z + q.z) / 2);
  if (!g.crowd.shores?.has(t.key)) g.crowd.strand(t.key, walkway(rails, free, open));
  for (const q of stops(rails, LITE ? [] : benchesOf(t.walls), free, streets().whole ? null : (x, z) => t.buildings.some((b) => !b.minH && inRing(x, z, b.pts)))) {
    const party = make(q, t); t.life.push(party); parties.add(party); party.things = q.things.map((o) => ({ kind: o.kind, M: new M4().compose(V().set(o.x, wide.y(o.x, o.z), o.z), new THREE.Quaternion().setFromAxisAngle(UP, o.h), ONE) }));
    for (const o of q.things) if (o.kind === 'cart') { const c = Math.cos(o.h), n = Math.sin(o.h), pts = [[-0.7, -0.4], [0.7, -0.4], [0.7, 0.4], [-0.7, 0.4]].map(([u, v]) => [o.x + c * u + n * v, o.z - n * u + c * v]), owner = { prop: true, pts, h: 1.1, minH: 0, kind: 'prop' }; pts.forEach((p, i) => wide.wall(t, p, pts[(i + 1) % 4], 1.1, owner)); }
  }
}
const make = (q, t) => { const list = cast(q); return { born: clock, t: q, cast: list, left: list, things: null, x: q.x, z: q.z, d: 0, on: null, seed: (Math.abs(q.x * 3 + q.z) % 97), clock: 0, talking: -1, since: 0, who: [], pipe: V(), P: new M4(), M: new M4(), game: null, hasPipe: false, goods: t.goods }; };
/** The water pipe stands at the smoker's right knee, or the left if something is there. */
function pipeFor(party, o, wide) {
  const t = party.t; if (t.pipe) { party.pipe.set(t.pipe[0], wide.y(t.pipe[0], t.pipe[1]) + 0.56, t.pipe[1]); return; } // the shop has drawn it
  const s = t.seats[o.seat], n = [Math.sin(s.h), Math.cos(s.h)]; let x, z; for (const [r, f] of [[0.48, 0.18], [0.5, -0.1], [-0.5, 0.18], [0.62, 0.3]]) { x = s.x - n[1] * r + n[0] * f; z = s.z + n[0] * r + n[1] * f; if (!t.seats.some((q) => q !== s && Math.hypot(q.x - x, q.z - z) < 0.42) && !(t.table && Math.max(Math.abs(t.table[0] - x), Math.abs(t.table[1] - z)) < 0.42)) break; }
  const y = wide.y(x, z); party.P.makeTranslation(x, y, z); party.pipe.set(x, y + 0.56, z); party.hasPipe = true;
}
function away(p) { const g = game, i = g.peds.indexOf(p); if (i >= 0) g.peds.splice(i, 1); g.scene.remove(p.root); for (const q of g.bubbles) if (q.who === p) q.t = 0; p.stay = null; p.keep = false; p.rig.mesh.rotation.x = 0; if (pool.length < POOL) pool.push(p); else disposePerson(p); }
function sleep(party) { remain(party, up); for (const p of party.on || []) { p.life.o = p.life.party = null; away(p); } party.on = null; on.delete(party); }
/** Someone got up: from now on they are a walker, and their cup stays behind. */
function up(p) { const q = p.life; if (!q?.o) return; q.o = null; q.party = null; p.keep = false; p.rig.mesh.rotation.x = 0; }

export const layer = {
  name: 'life', casts: false,
  start(wide, scene) { for (const p of pool) disposePerson(p); kit = new Kit(scene); dressed.clear(); parties = new Set(); on = new Set(); pool = []; waking = []; last = null; game = null; },
  *build(t, wide) {
    t.life = []; for (const q of t.terraces || []) { const party = make(q, t); if (!party.cast.length) continue; t.life.push(party); parties.add(party); }
    for (const s of t.spots || []) if (!s.off && (t.terraces || []).some((q) => Math.abs(q.x - s.x) < 3 && Math.abs(q.z - s.z) < 3)) { s.off = true; if (s.on) wide.game?.crowd.clear(s); } return null; // the passing crowd leaves these places to them
  },
  drop(t) { for (const q of t.life || []) { if (q.on) sleep(q); parties.delete(q); dressed.delete(q); } t.life = null; waking = waking.filter((w) => parties.has(w[0])); },
  step(dt, wide, g) {
    if (!kit) return; game = g; const m = g.car || g.me; clock += dt;
    if ((next -= dt) < 0) { // four times a second: who is near enough to be here at all
      next = 0.25; const jump = !last || Math.hypot(m.x - last.x, m.z - last.z) > 40, list = []; last = { x: m.x, z: m.z };
      for (const t of wide.tiles.values()) if (!t.shored && t.life && t.done.has('sea')) { t.shored = true; g.paves?.clear(); /* worked out before the barriers and trees stood */ shore(t, wide, g); if (!jump) break; }
      for (const q of parties) { q.d = Math.hypot(q.x - m.x, q.z - m.z); if (q.things) { if (q.d < (LITE ? 70 : 120)) dressed.add(q); else dressed.delete(q); } if (g.standoff || q.d > REACH + 10 || (!q.on && q.empty > clock)) continue; list.push({ d: q.d, n: q.on ? q.on.length + q.left.length : q.cast.length, on: !!q.on, seen: g.onScreen(q), q }); }
      const want = share(list, CAP, REACH), near = new Set(list.map((w) => w.q)), keep = new Map(); let used = 0; for (const [w, n] of want) keep.set(w.q, n);
      for (const q of on) if (!keep.has(q) && (jump || !near.has(q) || !g.onScreen(q))) sleep(q); else used += q.on.length;
      waking = []; for (const [w, n] of want) { // who comes: far off, behind the player, or all at once after a jump across the city or with a square that has only just been built
        const q = w.q; let more = n - (q.on ? q.on.length : 0); if (more <= 0 || (q.on && !q.left.length) || !(jump || w.d > APPEAR || !w.seen || clock - q.born < 1)) continue;
        if (used + more > CAP) for (const o of [...on].sort((x, y) => y.d - x.d)) while (used + more > CAP && o !== q && o.on && o.on.length > (keep.get(o) || 0) && (jump || !g.onScreen(o))) { shrink(o); used--; }
        more = Math.min(more, CAP - used); if (more <= 0) continue; used += more; waking.push([q, more]);
      }
      if (jump) for (const [q, n] of waking.splice(0)) grow(q, n, wide);
    }
    if (waking.length) { const [q, n] = waking.shift(); if (q.d > APPEAR || !g.onScreen(q) || clock - q.born < 2) grow(q, n, wide); } // one party a frame
    kit.start(); for (const q of on) this.party(q, dt, g); for (const q of dressed) for (const o of q.things) kit.put(o.kind, o.M, WHITE); kit.end();
  },
  party(q, dt, g) {
    q.clock += dt; if (remain(q, up)) q.on.forEach((p, i) => { p.life.i = i; });
    if (!q.on.length) { q.empty = clock + 60; q.on = null; on.delete(q); return; } // the chairs stay empty for a minute
    const was = q.talking; q.talking = speaker(q.clock, q.on.length, Math.round(q.seed));
    for (const p of q.on) {
      const l = p.life, d = p.rig.view.d; p.rig.mesh.castShadow = !LITE && d < 26; if (was !== q.talking) p.stay.mode = l.o.stand === 'rail' || l.o.stand === 'fish' ? 'stand' : l.o.seat >= 0 ? (l.i === q.talking ? 'benchtalk' : 'bench') : l.i === q.talking && l.o.act !== 'fold' && l.o.act !== 'bags' ? 'talk' : 'stand';
      if (d < HANDS) for (const k in l.things) { const t = l.things[k]; if (t.on) kit.put(t.kind, t.M, t.col); }
      if (g.me.state === 'foot' && !p.y && (l.bump -= dt) < 0) { const e = Math.hypot(g.me.x - p.x, g.me.z - p.z); if (e < 0.62) { l.bump = 7; if (g.me.speed > 4.5) p.fear = 3; else { const said = streets().people.bumped; g.say(p, said[Math.floor(Math.random() * said.length)]); } } }
    }
    if (q.d < HANDS + 6) { if (q.game) kit.put(q.game, q.M, WHITE); } if (q.hasPipe && q.on.some((p) => p.life.o?.act === 'hose')) kit.put('pipe', q.P, WHITE);
  },
  /** For measuring. */
  info() { let n = 0; for (const q of on) n += q.on.length; return { parties: parties.size, on: on.size, people: n, spare: pool.length, calls: Object.values(kit.of).filter((o) => o.visible).length }; },
};
