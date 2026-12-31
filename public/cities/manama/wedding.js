// The wedding at La Fontaine: chairs, flowers and guests by the fountain, the ceremony, and the mission that leads there. The words and the timing stand in wedding-rules.js.
// It plugs into the open city where girl-day.js does (`city.day`): index.js exports `day`, city.js calls it. Nothing is made before the player comes near, and then one person a frame.
import * as THREE from 'three';
import { animatePerson, makePerson, wear } from '../../people.js';
import { merge, box, tube } from '../../standoff-models.js';
import { damp, wrap, clamp } from '../../play.js';
import { nearestNode } from '../../world.js';
import { stopAt } from '../../wide/places.js';
import { LITE } from '../../device.js';
import { FRAME, at, local, eastWall } from './fontaine-plan.js';
import { NIGHT, CREAM, PALE, BLUE, blossom, facing, wire, drape, clothSide, clothTop, carpet, chairBack, cakeSide, board, letters } from './wedding-art.js';
import { opening } from './wedding-opening.js';
import { WEDDING, WALK_IN, POST, ON_THE_WAY, STOPS, PARTS, RINGS, COUPLE, DAY, VENUE, ALTAR, APART, ARCH, ENTER, ROWS, CHAIRS, ME, KNEES, WALK, TABLES, CAKE, seats, BEAT, DRUM, TUNE, hertz } from './wedding-rules.js';

const Q = Math.PI / 2, HOUSE = -Q, STREET = Q, IVORY = 0xfbf6ea, WHITE = 0xffffff, LEAF = 0x6d8560, GOLD = 0xc9a24e, FLOWERS = [WHITE, IVORY, PALE, WHITE, BLUE, IVORY, 0x33459a, LEAF, LEAF], LIFT = 0.03; // the paving lies a little above the bare ground
/** Clothes for a party: the women's in one colour each. */
const PARTY = [0x7a2f45, 0x2f5d62, 0xb5838d, 0x4a5a8a, 0x8a6d3b, 0x5f7a5a, 0x93405a], dressed = (look, i) => makePerson(look === 'f_lady' || look === 'f_shirt' ? { look, suit: 4, top: PARTY[i % PARTY.length], legs: PARTY[i % PARTY.length] } : { look });
const LOOKS = ['f_lady', 'suit', 'kandura', 'abaya', 'suit', 'f_bob', 'hijab', 'elder', 'f_lady', 'white', 'kandura_cap', 'f_pony', 'suit', 'abaya', 'f_shirt', 'long', 'f_lady', 'suit'], SEE = 150, r01 = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const ball = (r = 0.07) => new THREE.IcosahedronGeometry(r, r > 0.05 ? 1 : 0), ease = (k) => k * k * (3 - 2 * k);

export class Wedding {
  constructor(city) { this.city = city; this.g = city.g; this.id = 'wedding'; this.scene = null; this.at = null; this.cast = null; this.done = false; this.beat = -1; this.said = null; this.post = null; }
  /** Where the mission leads. Worked out when it is first needed: it takes the roads of the whole city. */
  spots() {
    if (this.at) return this.at; const g = this.g.g, stop = (q, x, z, r) => { const s = stopAt(g, x, z, r, true), node = s < 0 ? nearestNode(g, x, z) : s, n = g.nodes[node]; return { x: n.x, z: n.z, node, name: q }; }, gate = at(28, 0), chair = at(ME[0] - KNEES, ME[1] - 0.7);
    return this.at = { rings: stop(STOPS.rings.name, STOPS.rings.x, STOPS.rings.z, 200), auntie: stop(STOPS.auntie.name, STOPS.auntie.x, STOPS.auntie.z, 200), gate: stop(VENUE, gate.x, gate.z, 70), seat: { x: chair.x, z: chair.z, node: nearestNode(g, gate.x, gate.z), name: VENUE } };
  }
  start() { this.said = null; this.city.start(WEDDING); }
  /** The film begins: the invitation, and then `then`. */
  open(then) { if (this.card) return; this.shown = true; this.card = opening(this.g, () => { this.card = null; then?.(); }); }
  invite() { this.open(() => this.start()); }

  /** Past the errands, straight to the first word of the ceremony: from the friend with the invitation, or through the link /?wedding=now. */
  skip() {
    const g = this.g, me = g.me; if (me.state !== 'foot' || me.down) return g.ui.toast('Get out of the car first'); if (g.dark || this.hop) return; this.city.drop(); this.city.show(null); this.open();
    g.blink(() => { const q = at(ROWS[0] + 0.8, 0, HOUSE); Object.assign(me, { x: q.x, z: q.z, h: q.h, y: 0, vy: 0, speed: 0, gx: undefined, gy: undefined }); g.yaw = q.h; g.focus = null; this.hop = true; });
  }

  // ---------- what stands there ----------
  build() {
    const g = this.g, P = [], put = (geo, c, u, y, v, rx, ry, rz) => P.push([geo, c, u, y, v, rx, ry, rz]), kinds = [0, 1, 2].map((i) => blossom(1, [5, 5, 6][i]));
    const bloom = (r, i, u, y, v, du, dy, dv) => { const c = FLOWERS[i % FLOWERS.length]; put((c === LEAF ? blossom(r * 1.25, 3) : kinds[i % 3].clone().scale(r, r, r)), c, u, y, v, ...facing(du, dy, dv), r01(i) * 6.28); }; // every flower looks away from the middle of its bunch
    const bunch = (u, y, v, n, r, seed) => { put(ball(r * (r < 0.08 ? 0.55 : 0.8)), 0x4c6247, u, y, v); for (let i = 0; i < n; i++) { const a = i * 2.39996, h = 1 - 2 * (i + 0.5) / n, d = Math.sqrt(1 - h * h), k = r * (0.9 + 0.25 * r01(seed + i)); bloom(r * (0.3 + 0.16 * r01(seed + i + 90)), i + Math.floor(seed), u + Math.cos(a) * d * k, y + h * k * 0.85, v + Math.sin(a) * d * k, Math.cos(a) * d, h + 0.15, Math.sin(a) * d); } };
    for (const u of ROWS) for (const w of CHAIRS) for (const v of [w, -w]) { put(box(0.42, 0.04, 0.42), NIGHT, u, 0.45, v); put(box(0.035, 0.44, 0.42), NIGHT, u + 0.2, 0.74, v); for (const a of [-0.18, 0.19]) for (const b of [-0.18, 0.18]) put(tube(0.014, 0.014, 0.45, 5), GOLD, u + a, 0.225, v + b); if (w === CHAIRS[0]) bunch(u + 0.14, 0.86, v - Math.sign(v) * 0.24, LITE ? 9 : 22, 0.1, Math.abs(u * 7 + v) | 0); }
    for (let i = 0; i < (LITE ? 60 : 170); i++) put(box(0.05, 0.008, 0.035), [WHITE, PALE, IVORY][i % 3], ALTAR + r01(i) * (ENTER - ALTAR), 0.02, (i % 2 ? 1 : -1) * (0.55 + r01(i + 300) * 0.34), 0, r01(i + 600) * 6.28); // petals along both edges
    // The arch: gold, covered in white and blue, thicker at the top and on one side. A moon hangs in it, and stars on threads at its sides.
    const n = LITE ? 130 : 400; for (const v of [-1.35, 1.35]) { put(tube(0.035, 0.035, 2.05, 8), GOLD, ARCH, 1.02, v); bunch(ARCH, 0.2, v, LITE ? 22 : 48, 0.25, v > 0 ? 90 : 40); } put(new THREE.TorusGeometry(1.35, 0.035, 8, 28, Math.PI), GOLD, ARCH, 2.05, 0, 0, Q); put(new THREE.TorusGeometry(1.35, 0.085, 6, 24, Math.PI), 0x4c6247, ARCH, 2.05, 0, 0, Q);
    for (let i = 0; i < n; i++) { const t = r01(i + 7), a = t * Math.PI, k = 0.1 + 0.07 * Math.sin(a) + 0.05 * t, b = r01(i + 177) * 6.28, x = Math.cos(b), q = Math.sin(b); bloom(0.05 + r01(i + 77) * 0.045, i, ARCH + x * k, 2.05 + Math.sin(a) * (1.35 + q * k), Math.cos(a) * (1.35 + q * k), x, Math.sin(a) * q, Math.cos(a) * q); }
    for (let i = 0; i < n / 2; i++) { const b = r01(i + 2) * 6.28, s = i % 2 ? 1 : -1, k = 0.06 + r01(i + 4) * 0.07; bloom(0.045 + r01(i + 1) * 0.04, i, ARCH + Math.cos(b) * k, 0.35 + r01(i + 3) * 1.75, s * 1.35 + Math.sin(b) * k, Math.cos(b), 0.2, Math.sin(b)); }
    const L = [], hang = (kind, r, u, y, v, top, turn = 0) => { L.push([wire(kind, r), WHITE, u, y, v, 0, STREET + turn], [tube(0.005, 0.005, top - y - r, 4), WHITE, u, (top + y + r) / 2, v]); }; hang('moon', 0.27, ARCH, 2.75, 0, 3.32); for (const s of [-1, 1]) [[0.42, 2.7], [0.68, 2.3], [0.93, 2.62], [1.1, 1.85]].forEach(([v, y], i) => hang('star', 0.075 + (i % 2) * 0.02, ARCH, y - (s > 0 ? 0.12 : 0), v * s, 2.05 + Math.sqrt(1.27 ** 2 - v * v), i * 0.3 - 0.4));
    // Under the strings of lights over the court, see lights() in landmarks-d.js: the sky of the invitation, with its moon at the top on the right.
    const cord = (u, v) => { const u1 = eastWall(v) - 0.7, t = (u + 14) / (u1 + 14); return 8.8 - 2.3 * t - 4.4 * t * (1 - t) - 0.12; }; hang('moon', 0.85, 1.5, cord(1.5, -4) - 1.35, -4, cord(1.5, -4)); for (let i = 0; i < (LITE ? 14 : 26); i++) { const v = i % 2 ? 4 : -4, u = -7 + (i >> 1) * (LITE ? 4.6 : 2.4) + r01(i + 50) * 1.2; if (v < 0 && Math.abs(u - 1.5) < 1.5 || u > eastWall(v) - 2) continue; const top = cord(u, v), r = 0.15 + r01(i + 70) * 0.13; hang('star', r, u, top - 0.4 - r01(i + 60) * 1.3, v, top, r01(i + 80) - 0.5); }
    put(tube(0.012, 0.012, 1.32, 6), 0x24221f, ALTAR - 0.72, 0.66, 0.26); put(tube(0.13, 0.15, 0.025, 16), 0x24221f, ALTAR - 0.72, 0.012, 0.26); put(new THREE.SphereGeometry(0.035, 10, 8), 0x24221f, ALTAR - 0.7, 1.35, 0.24);
    TABLES.forEach(([u, v], i) => { put(tube(0.07, 0.05, 0.26, 12), GOLD, u, 0.89, v); bunch(u, 1.12, v, LITE ? 20 : 42, 0.19, i * 7 + 5); for (let k = 0; k < 6; k++) { const a = k * 1.047, x = Math.cos(a), z = Math.sin(a); put(tube(0.135, 0.12, 0.014, 18), IVORY, u + x * 0.62, 0.772, v + z * 0.62); put(tube(0.09, 0.09, 0.004, 14), WHITE, u + x * 0.62, 0.781, v + z * 0.62); put(box(0.06, 0.006, 0.1), NIGHT, u + x * 0.62, 0.786, v + z * 0.62, 0, -a); put(tube(0.022, 0.018, 0.09, 8), 0xffdf9a, u + Math.cos(a + 0.5) * 0.36, 0.81, v + Math.sin(a + 0.5) * 0.36); } });
    const paper = (map, more = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.85, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.12, ...more }), set = this.set = new THREE.Group(), at4 = (geo, mat, spots, cast) => { const m = new THREE.InstancedMesh(geo, mat, spots.length), o = new THREE.Object3D(); spots.forEach(([x, y, z, ry = 0, s = 1, sy = 1], i) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.set(s, sy, s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = !!cast; m.receiveShadow = true; m.computeBoundingSphere(); set.add(m); return m; };
    const spots = [...TABLES.map(([u, v]) => [u, 0, v, Math.sign(v) * 0.4]), [CAKE[0], 0, CAKE[1], -0.6, 0.72, 0.8 / 0.76]], R = 0.85; at4(drape(R, 0.76), paper(clothSide(), { side: THREE.DoubleSide }), spots, true); at4(new THREE.CircleGeometry(R, 40).rotateX(-Q), paper(clothTop()), spots.map(([x, , z, a, s, q = 1]) => [x, 0.761 * q, z, a, s]));
    at4(new THREE.PlaneGeometry(0.42, 0.44), paper(chairBack()), ROWS.flatMap((u) => CHAIRS.flatMap((w) => [w, -w].map((v) => [u + 0.219, 0.74, v, STREET])))); const long = ENTER - ALTAR + 0.6; at4(new THREE.PlaneGeometry(1.5, long).rotateX(-Q), paper(carpet()), [[(ENTER + ALTAR) / 2, 0.012, 0, STREET]]);
    { const [u, v] = CAKE, sides = paper(cakeSide()), turn = STREET - 0.9; let y = 0.8; [[0.38, 0.27, 2], [0.28, 0.24, 2], [0.19, 0.2, 1], [0.11, 0.15, 1]].forEach(([r, h, times], i) => { put(tube(r, r, h, 32), 0xfbf6ec, u, y + h / 2, v); put(tube(r + 0.008, r + 0.008, 0.022, 32), NIGHT, u, y + 0.011, v); if (i < 2) { const t = sides.clone(); t.map = t.emissiveMap = sides.map.clone(); t.map.repeat.x = times; at4(new THREE.CylinderGeometry(r + 0.003, r + 0.003, h - 0.03, 40, 1, true), t, [[u, y + h / 2 + 0.012, v, turn + (times - 1) * Math.PI / 2]]); } bunch(u + Math.cos(i * 2.2 - 0.6) * r * 0.86, y + h + 0.01, v + Math.sin(i * 2.2 - 0.6) * r * 0.86, 12, 0.052, i * 5); y += h; }); put(tube(0.005, 0.005, 0.14, 5), GOLD, u, y + 0.05, v); put(wire('moon', 0.1, 0.009), GOLD, u, y + 0.2, v, 0, turn); put(wire('star', 0.035, 0.005), GOLD, u + 0.02, y + 0.2, v - 0.045, 0, turn); }
    const solid = this.solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }), mesh = new THREE.Mesh(merge(P), solid); mesh.castShadow = mesh.receiveShadow = true; set.add(mesh, new THREE.Mesh(merge(L), new THREE.MeshStandardMaterial({ color: CREAM, roughness: 0.6, emissive: CREAM, emissiveIntensity: 0.75 })), this.board()); set.position.set(FRAME.x, g.y(FRAME.x, FRAME.z) + LIFT, FRAME.z); set.rotation.y = FRAME.a; g.scene.add(set);
  }
  /** Their invitation, on an easel inside the gate. */
  board() {
    const map = board(), root = new THREE.Group(), W = 0.98, H = W * 1010 / 720, face = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map, roughness: 0.8, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.15 })), legs = new THREE.Mesh(merge([[box(W + 0.05, H + 0.05, 0.025), GOLD, 0, 1.22, -0.02, -0.12], ...[-0.4, 0.4].map((a) => [tube(0.018, 0.018, 1.85, 6), GOLD, a, 0.9, -0.05, -0.12]), [tube(0.018, 0.018, 1.75, 6), GOLD, 0, 0.82, -0.38, 0.3]]), this.solid);
    face.position.set(0, 1.22, 0.0); face.rotation.x = -0.12; root.add(legs, face); root.position.set(19.6, 0, -2.3); root.rotation.y = STREET - 0.35; legs.castShadow = true; return root;
  }

  // ---------- who is there ----------
  /** Everybody who still has to come, one function each. */
  roll() {
    const free = seats(), n = LITE ? 8 : 20, out = [() => this.join('taymour', this.groom(), ALTAR, APART, STREET), () => this.join('lama', this.bride(), ENTER, 0, HOUSE), () => this.join('host', this.colour(makePerson({ look: 'suit' }), { 6: 0x5b6470, 2: 0x5b6470 }), ALTAR - 1.15, 0, STREET), () => this.join('auntie', dressed('f_lady', 0), ME[0] - KNEES, CHAIRS[1], HOUSE, { chair: true })];
    let k = 0; for (const [u, v] of free) { if (u === ME[0] && v === CHAIRS[1]) continue; if (k >= n || (u !== ME[0] && r01(u * 3 + v) < 0.2)) continue; const i = k; out.push(() => this.join('guest', dressed(LOOKS[i % LOOKS.length], i + 1), u - KNEES, v, HOUSE, { chair: true })); k++; }
    if (!LITE) for (const s of [-1, 1]) out.push(() => this.join('drummer', this.drummer(), 18.3, s * 2, HOUSE)); return out;
  }
  join(id, p, u, v, turn, more = {}) { Object.assign(p, { id, u, v, turn, y: LIFT, seed: r01(u * 13 + v * 7) * 9, home: { u, v, turn }, ...more }); this.cast.push(p); this[id] ||= p; this.g.scene.add(p.root); this.set3(p); return p; }
  set3(p) { const q = at(p.u, p.v, p.turn); p.x = q.x; p.z = q.z; p.h = q.h; p.root.position.set(p.x, this.set.position.y, p.z); p.root.rotation.set(0, p.h, 0); }
  colour(p, by) { const v = p.rig.mesh.material.userData.U.pal.value; for (const k in by) v[k].set(by[k]); return p; }
  groom() { const p = this.colour(makePerson({ look: 'suit' }), { 6: 0x17181c, 2: 0x17181c, 4: 0x1b1512 }); const y = p.rig.look.dims.neck - 0.17, m = new THREE.Mesh(merge([[blossom(0.026), WHITE, 0, 0, 0.006], [blossom(0.018), BLUE, 0.016, -0.018, 0.002], [blossom(0.02, 3), LEAF, -0.006, -0.026, 0]]), this.solid); m.position.set(0.085, y, 0.135); const o = new THREE.Group(); o.add(m); wear(p, 4, o); return p; }
  /** Her dress, veil and flowers are shapes of their own, worn over an ordinary outfit in ivory. */
  bride() {
    const p = this.colour(makePerson({ look: 'f_tee', suit: 4, top: 0xfdf9f0, legs: 0xfdf9f0 }), { 4: 0x2a1a12 }), d = p.rig.look.dims, hip = d.hip, silk = new THREE.MeshStandardMaterial({ color: 0xfdf9f0, roughness: 0.55, side: THREE.DoubleSide }), tulle = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide });
    const rows = [[0.15, hip + 0.2], [0.155, hip + 0.14], [0.19, hip], [0.25, hip * 0.8], [0.34, hip * 0.5], [0.45, hip * 0.2], [0.53, 0.03], [0.54, 0.015]], skirt = new THREE.LatheGeometry(rows.map((q) => new THREE.Vector2(...q)), 48), a = skirt.attributes.position;
    for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), t = clamp(1 - y / hip, 0, 1), w = 1 + Math.sin(Math.atan2(x, z) * 11) * 0.05 * t; a.setX(i, x * w); a.setZ(i, (z * w) * (z < 0 ? 1 + 0.75 * t * t : 0.82 + 0.18 * t)); } skirt.computeVertexNormals(); const gown = new THREE.Mesh(skirt, silk); gown.castShadow = true; wear(p, 1, gown); // a short train behind
    const veil = new THREE.BufferGeometry(), V = [], I = [], N = 18, M = 9, top = d.eye + 0.105; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const t = j / M, b = (i / N - 0.5) * (2.5 - t * 0.5), r = 0.105 + 0.1 * Math.sqrt(t) + 0.2 * t * t, f = 1 + Math.sin(i * 2.1) * 0.05 * t; V.push(Math.sin(b) * r * f, top - 1.25 * t + 0.03 * (1 - (i / N * 2 - 1) ** 2) * (1 - t), -Math.cos(b) * r * f + 0.01); if (j < M && i < N) { const q = j * (N + 1) + i; I.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2); } }
    veil.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); veil.setIndex(I); veil.computeVertexNormals(); const tull = new THREE.Mesh(veil, tulle); tull.renderOrder = 5; wear(p, 4, tull);
    const crown = new THREE.Mesh(merge(Array.from({ length: 9 }, (_, i) => { const b = (i - 4) * 0.3; return [blossom(0.024), i % 3 === 1 ? PALE : WHITE, Math.sin(b) * 0.078, top + 0.012 - (1 - Math.cos(b)) * 0.06, d.eyez - 0.066, -0.5, b * 0.7]; })), this.solid); wear(p, 6, crown);
    const F = []; for (let i = 0; i < 40; i++) { const b = r01(i + 5) * 6.28, h = r01(i + 25), r = Math.sqrt(1 - h * h) * 0.1; F.push([blossom(0.036, i % 5 === 4 ? 3 : 5), [WHITE, PALE, IVORY, BLUE, LEAF][i % 5], Math.cos(b) * r, h * 0.07 + (i % 5 === 4 ? -0.01 : 0.012), Math.sin(b) * r, ...facing(Math.cos(b) * r, h * 0.09 + 0.02, Math.sin(b) * r), i]); } F.push([ball(0.075), 0x5b7053, 0, -0.012, 0]); F.push([tube(0.018, 0.012, 0.15, 8), LEAF, 0, -0.09, -0.01]); const bq = p.bouquet = new THREE.Mesh(merge(F), this.solid); bq.position.set(0, hip + 0.2, 0.31); bq.rotation.x = 0.5; const o = new THREE.Group(); o.add(bq); wear(p, 1, o); p.hip = hip; return p;
  }
  drummer() { const p = makePerson({ look: 'kandura' }), y = p.rig.look.dims.hip + 0.2, m = new THREE.Mesh(merge([[tube(0.2, 0.2, 0.34, 18), NIGHT, 0, y, 0.3, 0, 0, Q], [tube(0.205, 0.205, 0.03, 18), GOLD, 0.17, y, 0.3, 0, 0, Q], [tube(0.205, 0.205, 0.03, 18), GOLD, -0.17, y, 0.3, 0, 0, Q], [tube(0.196, 0.196, 0.35, 18), 0xe9dfc9, 0, y, 0.3, 0, 0, Q]]), this.solid); m.castShadow = true; p.drum = y; wear(p, 1, m); return p; }

  // ---------- the ceremony ----------
  play(id, goal) {
    const g = this.g, me = g.me, r = this.city.run; if (this.scene || !this.cast) return; r.label = 'You are at the wedding'; g.ui.objective(r); if (this.todo?.length) for (const f of this.todo.splice(0)) f(); g.iqos.stop(); this.done = false; for (const p of this.cast) Object.assign(p, p.home, { stands: false, dance: 0 }); if (this.lama) this.lama.bouquet.visible = true;
    const [u, v] = local(me.x, me.z); if (r.job === WALK_IN && !this.shown) g.ui.moment('begin', 'The wedding of', COUPLE, `${VENUE} · ${DAY}`, 3600); this.shown = false; this.scene = { goal, i: 0, t: 0, all: 0, heard: 0, me: { u, v, turn: me.h - FRAME.a, sit: false } }; me.speed = me.moved = me.vy = me.y = 0; g.keys.delete('Space'); g.run.target = null; this.beat = -1; this.mark(null);
  }
  get part() { return this.scene && PARTS[this.scene.i]; }
  who(id) { return id === 'me' ? this.g.me : id === 'guest' ? this.cast.filter((p) => p.id === 'guest')[2] || this.guest || this.host : this[id]; }
  cancel() { const s = this.scene; if (!s) return; this.scene = null; this.city.last = null; const g = this.g, me = g.me, q = at(ME[0] - 0.9, 0.35, HOUSE); Object.assign(me, { x: q.x, z: q.z, h: q.h }); g.yaw = q.h; g.focus = null; if (this.city.panel?.choice) this.city.show(null); }
  end() { this.cancel(); this.done = true; this.city.advance(); }
  /** Keys that would walk somebody out of the ceremony do nothing. */
  press(code) { return !!this.scene && !/^(Digit|KeyM|KeyF)/.test(code); }
  ask() { const s = this.scene, c = this.city; s.asked = true; c.show({ at: null, choice: true, ...RINGS, options: RINGS.options.map((o) => ({ label: o.label, note: '', run: () => { c.show(null); this.g.say(this.g.me, o.say); this.next(); } })) }); }
  next() { const s = this.scene; s.i++; s.t = 0; s.heard = 0; if (s.i >= PARTS.length) return this.end(); const id = this.part.id; if (id === 'kiss') s.kissed = false; if (id === 'party') this.g.ui.moment('begin', 'Just married', COUPLE, `${DAY} · ${VENUE}`, 6500); }
  /** Holds the player in the chair, and walks them to the couple with the rings. */
  hold(dt) {
    const g = this.g, me = g.me, s = this.scene, P = this.part, m = s.me; s.t += dt; s.all += dt; const id = P.id;
    for (; s.heard < P.lines.length && s.t > P.lines[s.heard][0]; s.heard++) { const [, who, text] = P.lines[s.heard], p = this.who(who); if (p) { p.talk = 1.8; g.say(p, text); } }
    if (P.ask && !s.asked && s.t > P.s) this.ask(); else if (!P.ask && s.t > P.s) this.next(); if (!this.scene) return void this.pose(me, dt, 'stand');
    const goto = (u, v, pace) => { const d = Math.hypot(u - m.u, v - m.v), k = Math.min(1, pace * dt / (d || 1)); if (d > 0.02) { m.turn += wrap(Math.atan2(u - m.u, v - m.v) - m.turn) * (1 - Math.exp(-9 * dt)); m.u += (u - m.u) * k; m.v += (v - m.v) * k; return true; } return false; }, face = (turn) => { m.turn += wrap(turn - m.turn) * (1 - Math.exp(-7 * dt)); };
    const mine = ME[0] - KNEES; let mode = 'bench', walks = false; if (id === 'bring') { walks = s.t < 2.9 ? s.t > 0.4 && goto(ALTAR + 0.95, 0.05, 1.7) : goto(mine, ME[1], 1.7); mode = 'stand'; if (!walks && s.t < 2.9) face(HOUSE); if (!walks && s.t > 3) { face(HOUSE); mode = 'bench'; } }
    else if (id === 'wait') { walks = goto(mine, ME[1], 1.9); if (!walks) face(HOUSE); } else if (id === 'aisle') { mode = 'stand'; const b = this.lama; face(b ? Math.atan2(b.u - m.u, b.v - m.v) : HOUSE); } else if (id === 'party' || id === 'kiss') { mode = 'stand'; face(HOUSE); } else face(HOUSE);
    const q = at(m.u, m.v, m.turn); me.x = me.px = q.x; me.z = me.pz = q.z; me.h = q.h; me.speed = me.moved = 0; const clap = (id === 'kiss' && s.t > 1.6) || id === 'party'; this.pose(me, dt, walks ? 'move' : mode, walks ? 1.7 : 0, clap ? this.clap(g.t * 1.02) : id === 'bring' && s.t > 1.5 && s.t < 2.9 ? { r: [-0.1, 1.1, 0.42] } : null);
  }
  pose(me, dt, mode, speed = 0, hold = null) { me.root.position.set(me.x, this.g.footY(me, dt) + LIFT, me.z); me.root.rotation.set(0, me.h, 0); animatePerson(me, dt, { mode, speed, hold }); }
  clap(t) { const d = 0.035 + 0.1 * Math.abs(Math.sin(t * 8)); return { r: [-d, 1.2, 0.3], l: [d, 1.2, 0.3] }; }

  /** Everybody but the player, every frame while somebody is close enough to see them. */
  act(dt) {
    const g = this.g, s = this.scene, id = s ? this.part.id : this.done ? 'after' : 'before', t = s ? s.t : g.t, L = this.lama, T = this.taymour, k = 1 - Math.exp(-5 * dt), turnTo = (p, a) => { p.turn += wrap(a - p.turn) * k; }, order = PARTS.findIndex((p) => p.id === id), close = g.near(at(12, 0), 75), over = id === 'after' || id === 'party';
    if (!L || !T) return; const gap = id === 'kiss' && t > 1.2 ? 0.165 : over && t > 0 ? 0.3 : APART; let walking = false;
    if (id === 'before' || id === 'wait') { L.u = ENTER; L.v = 0; L.turn = HOUSE; } else if (id === 'aisle') { L.u = Math.max(ALTAR, ENTER - Math.max(0, t - 0.4) * WALK); L.v = L.u < ALTAR + 1.4 ? -APART * ease(1 - (L.u - ALTAR) / 1.4) : 0; walking = L.u > ALTAR; if (!walking) turnTo(L, 0); }
    if (id === 'before' || id === 'wait' || id === 'aisle') { T.u = ALTAR; T.v = APART; turnTo(T, id === 'aisle' && !walking && t > 2 ? Math.PI : STREET); } else if (over) { // their first dance: slowly round a point in front of the arch
      this.waltz = (this.waltz || 0) + dt * 0.55; const a = this.waltz, cu = damp(this.cu ?? ALTAR, ALTAR + 0.9, 1, dt); this.cu = cu; L.u = cu + Math.sin(a) * gap * -1; L.v = Math.cos(a) * gap * -1; T.u = cu + Math.sin(a) * gap; T.v = Math.cos(a) * gap; L.turn = a; T.turn = a + Math.PI;
    } else { this.cu = ALTAR; this.waltz = 0; L.u = T.u = ALTAR; L.v = damp(L.v, -gap, 3.5, dt); T.v = damp(T.v, gap, 3.5, dt); turnTo(L, 0); turnTo(T, Math.PI); }
    const hands = order >= 2 || over; L.bouquet.visible = !hands || id === 'welcome'; const mid = Math.max(0.17, (Math.abs(L.v - T.v) + (over ? gap * 2 - Math.abs(L.v - T.v) : 0)) / 2 - 0.03), join = hands && id !== 'welcome' ? { r: [-0.13, 1.08, mid], l: [0.13, 1.08, mid] } : null, hug = { r: [-0.2, 1.22, 0.34], l: [0.2, 1.22, 0.34] };
    for (const p of this.cast) {
      p.root.visible = close || g.near(p, 110); if (!p.root.visible) continue; let mode = p.chair ? 'bench' : 'stand', speed = 0, hold = null, up = 0; p.talk = Math.max(0, (p.talk || 0) - dt);
      if (p === L) { mode = walking ? 'move' : 'stand'; speed = walking ? WALK : 0; hold = join ? (id === 'kiss' && t > 1.2 ? hug : join) : { r: [-0.05, L.hip + 0.16, 0.27], l: [0.05, L.hip + 0.16, 0.27] }; } else if (p === T) hold = join && (id === 'kiss' && t > 1.2 ? { r: [-0.17, 1.02, 0.3], l: [0.17, 1.02, 0.3] } : join);
      else if (p.id === 'host') { hold = p.talk > 0 ? { r: [-0.3, 1.15 + Math.sin(g.t * 5) * 0.06, 0.32] } : null; if (over) hold = this.clap(g.t); else if (id === 'kiss') { p.v = damp(p.v, -0.9, 2, dt); } if (over) p.v = damp(p.v, -1.3, 2, dt); }
      else if (p.id === 'drummer') { const on = this.playing, b = g.t * Math.PI / (BEAT * 2); hold = { r: [-0.22 - (on ? 0.09 * Math.abs(Math.sin(b)) : 0), p.drum + 0.02, 0.32], l: [0.22 + (on ? 0.09 * Math.abs(Math.cos(b)) : 0), p.drum + 0.02, 0.32] }; if (on) up = Math.abs(Math.sin(b / 2)) * 0.03; turnTo(p, HOUSE + (p.v > 0 ? 0.15 : -0.15)); }
      else { // guests: they rise for the bride, and nobody sits down again after the kiss
        const rise = id === 'aisle' ? t > 0.5 + p.seed * 0.12 : id === 'kiss' ? t > 1.4 + p.seed * 0.1 : over; if (rise) { mode = 'stand'; turnTo(p, id === 'aisle' ? Math.atan2(L.u - p.u, L.v - p.v) : Math.atan2(ALTAR - p.u, -p.v)); } else turnTo(p, HOUSE);
        if (rise && id !== 'aisle') { const b = g.t * 5.5 + p.seed, kind = Math.floor(p.seed * 7) % 3; if (over && kind === 1) { hold = { r: [-0.34, 1.62 + Math.sin(b) * 0.12, 0.12], l: [0.34, 1.62 + Math.cos(b) * 0.12, 0.12] }; up = Math.abs(Math.sin(b)) * 0.05; } else if (over && kind === 2) { hold = { r: [-0.36, 1.28 + Math.sin(b) * 0.1, 0.24], l: [0.3, 1.0, 0.2] }; p.turn += Math.sin(b / 2) * 0.012; up = Math.abs(Math.sin(b)) * 0.035; } else hold = this.clap(g.t + p.seed * 0.02); }
      }
      this.set3(p); if (up) p.root.position.y += up; animatePerson(p, dt, { mode, speed, hold });
    }
    if (s && id === 'kiss' && t > 2 && !s.kissed) { s.kissed = true; g.audio.win(); this.trill(); for (const [u, v] of [[ALTAR, 0], [ALTAR + 1, 1.4], [ALTAR + 1, -1.4]]) { const q = at(u, v); g.fx.confetti(q.x, this.set.position.y + 1.4, q.z); } }
    if ((s && (id === 'kiss' && t > 2 || id === 'party')) && (this.petal = (this.petal || 0) - dt) < 0) { this.petal = LITE ? 0.09 : 0.04; const q = at(ALTAR + (Math.random() - 0.35) * 4, (Math.random() - 0.5) * 4), w = Math.random(); g.fx.emit(q.x, this.set.position.y + 3.6, q.z, { vx: (Math.random() - 0.5) * 0.8, vy: -0.3, vz: (Math.random() - 0.5) * 0.8, t: 3.6, r: 0.7 + w * 0.3, g: 0.77 + w * 0.2, b: 0.95, a: 0.95, size: 0.075, grow: 0, fall: 0.5, drag: 0.9 }); }
    this.music(dt, id === 'aisle' || id === 'party' || (id === 'kiss' && t > 2.4) || (id === 'after' && g.near(at(12, 0), 45)), id === 'aisle' ? 1 : 1.12);
  }
  /** Drum and tune, a beat at a time, so that they stop when the scene does. Far away and between the parts there is only the fountain. */
  music(dt, on, pace) {
    this.playing = on; if (!on || !this.g.audio.ctx) { this.clock = 0; this.beat = -1; return; } if ((this.clock = (this.clock || 0) - dt * pace) > 0) return; this.clock = Math.max(-0.1, this.clock) + BEAT; const a = this.g.audio, i = this.beat = this.beat + 1, d = DRUM[i % 8], n = TUNE[i % TUNE.length], far = this.scene ? 1 : clamp(1.2 - Math.hypot(this.g.me.x - FRAME.x, this.g.me.z - FRAME.z) / 45, 0, 0.6);
    if (d === 'D') a.tone(118, 0, 0.26, 'sine', 0.3 * far, a.sfx, 62); if (d === 'T') { a.hiss('bandpass', 2600, 1.4, 0, 0.07, 0.16 * far); a.tone(420, 0, 0.06, 'triangle', 0.07 * far, a.sfx, 300); } if (!n || i < 8) return; const f = hertz(n); a.tone(f, 0, 0.42, 'triangle', 0.085 * far); a.tone(f * 2, 0.012, 0.3, 'sine', 0.03 * far); if (i % 8 === 0) a.tone(f / 2, 0, 0.9, 'sine', 0.05 * far);
  }
  /** The sound of the fountain: a rush, and a lighter one over it. A quarter of a second behind, so that it fades out by itself when the game stops calling. */
  splash(near) {
    const a = this.g.audio, c = a.ctx; if (!c || !near && !this.rush) return; this.rush ||= [['lowpass', 900, 0.4, 0.05], ['bandpass', 3200, 0.5, 0.055]].map(([type, f, q, k]) => ({ g: a.loop(type, f, q, a.sfx).gain, k })); if (c.currentTime < (this.ear || 0)) return; this.ear = c.currentTime + 0.12;
    const far = clamp(1.15 - Math.hypot(this.g.camera.position.x - FRAME.x, this.g.camera.position.z - FRAME.z) / 34, 0, 1); for (const s of this.rush) { s.g.cancelScheduledValues(c.currentTime); s.g.setTargetAtTime(s.k * far * far, c.currentTime, 0.1); s.g.setTargetAtTime(0, c.currentTime + 0.4, 0.15); }
  }
  /** The happy trill that every aunt can do. */
  trill() { const a = this.g.audio; for (const [t0, f] of [[0.3, 980], [1.5, 1120], [1.9, 900]]) for (let i = 0; i < 16; i++) a.tone(i % 2 ? f : f * 1.16, t0 + i * 0.055, 0.06, 'sine', 0.045 * Math.sin((i + 1) / 17 * Math.PI)); }

  // ---------- the camera, cut like a small film ----------
  /** The lens is ours while the scene runs. */
  get filming() { return !!this.scene && !!this.set; }
  view() { return { turn: 0, near: 1, k: 0 }; }
  shoot(cam) {
    const s = this.scene; if (!s || !this.set) return; const id = this.part.id, t = s.t, L = this.lama, tall = cam.aspect < 0.8, slow = Math.min(1, t / (this.part.s || 6)); let eye, to, fov = 46;
    if (id === 'wait') { eye = [16.8 - slow * 0.8, 2.4 - slow * 0.8, 2.75 - slow * 0.25]; to = [7, 0, 2.05]; fov = 55; }
    else if (id === 'aisle' && L.u > 15.2) { eye = [10.1, -0.75, 1.62]; to = [L.u, 0, 1.25]; fov = 42 - 8 * slow; } else if (id === 'aisle') { eye = [Math.max(L.u + 3.3, 13.4), 0.05, 2.05]; to = [ALTAR - 0.8, 0, 1.45]; fov = 48; }
    else if (id === 'rings') { eye = [10.4, -0.9, 1.7]; to = [ME[0], ME[1] - 0.1, 1.0]; } else if (id === 'bring') { eye = [13.9, -1.0 - slow * 0.3, 2.1]; to = [ALTAR, 0.1, 1.3]; }
    else if (id === 'him' && t > 2.6) { eye = [ALTAR + 1.15, -0.85, 1.62]; to = [ALTAR, APART, 1.5]; fov = 34; } else if (id === 'her' && t > 2.6) { eye = [ALTAR + 1.15, 0.85, 1.6]; to = [ALTAR, -APART, 1.44]; fov = 34; }
    else if (id === 'kiss') { eye = [12.1 - ease(slow) * 0.9, 0.15, 1.62]; to = [ALTAR, 0, 1.52]; fov = 44; } else if (id === 'party') { const a = -0.35 + ease(slow) * 0.5; eye = [ALTAR + 7.6 * Math.cos(a), 7.6 * Math.sin(a), 3.1 + slow * 1.3]; to = [6.6, 0, 2.2]; fov = 56; } else { eye = [12 - slow * 0.5, 0.25, 1.68]; to = [ALTAR - 0.4, 0, 1.5]; fov = 44; }
    const y = this.set.position.y, a = at(eye[0], eye[1]), b = at(to[0], to[1]); if (tall) fov = Math.min(80, fov * 1.45); cam.position.set(a.x, y + eye[2], a.z); cam.lookAt(b.x, y + to[2], b.z); if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); } this.g.me.root.visible = true;
  }

  // ---------- every frame ----------
  /** The ring by the chairs: walk up to it and the ceremony begins, with or without the mission. */
  mark(kind) {
    const c = this.city; if ((this.post?.is || null) === kind) return; if (this.post) { c.posts = c.posts.filter((p) => p !== this.post); if (c.panel?.at === this.post) c.show(null); c.unmark(this.post); this.post = null; } if (!kind) return;
    const q = at(18, 4.6), o = POST[kind]; this.post = { x: q.x, z: q.z, h: q.h, node: this.spots().seat.node, id: 'wedding', kind: 'event', self: true, is: kind, name: o.name, note: 'You are invited', colour: PALE, event: { id: 'wedding', name: o.name, yes: o.yes, text: o.text, job: WALK_IN } }; c.posts.push(this.post); c.mark(this.post); if (kind === 'again') c.shut = this.post;
  }
  step(dt) {
    document.body.classList.toggle('filming', !!this.scene); // the map and the keys step aside, see style.css
    const g = this.g, me = g.me, c = this.city, run = c.run, mid = at(12, 0), near = g.near(mid, SEE);
    if (run?.job.id === 'wedding' && this.said !== run.i) { this.said = run.i; const l = ON_THE_WAY[run.i]; if (l) g.ui.line(...l); }
    if (near) this.type ||= letters().then(() => { this.lettered = true; }); if (near && !this.cast && this.lettered && g.world.wide.ready(mid.x, mid.z, 60)) { this.build(); this.cast = []; this.todo = this.roll(); } if (!this.cast) return; this.set.visible = g.near(mid, 260); if (near && this.todo.length) this.todo.shift()();
    this.splash(near); if (near) this.act(dt); else { for (const p of this.cast) p.root.visible = false; this.playing = false; }
    if (this.hop && this.lama && !g.dark && !this.card) { this.hop = false; this.city.start(WALK_IN); } // only once the opening is over, or the first words would be spoken in the dark
    if (this.scene && (g.arrest || me.down || me.state !== 'foot')) this.cancel(); this.mark(near && !run && !this.scene && !this.hop ? this.done ? 'again' : 'first' : null);
    if (near && me.state === 'foot' && !this.scene) { let [u, v] = local(me.x, me.z); const u0 = u, v0 = v, out = (a, b, r) => { const d = Math.hypot(u - a, v - b); if (d < r && d > 0.01) { u = a + (u - a) / d * r; v = b + (v - b) / d * r; } }; // nobody walks through chairs, tables or the couple
      const [a, b, w0, w1] = [ROWS[0] - 0.75, ROWS.at(-1) + 0.55, CHAIRS[0] - 0.6, CHAIRS.at(-1) + 0.55], w = Math.abs(v); if (u > a && u < b && w > w0 && w < w1) { const s = Math.sign(v) || 1, gaps = [u - a, b - u, w - w0, w1 - w], i = gaps.indexOf(Math.min(...gaps)); if (i === 0) u = a; if (i === 1) u = b; if (i === 2) v = s * w0; if (i === 3) v = s * w1; }
      out(ALTAR - 0.2, 0, 1.25); out(ARCH, 1.35, 0.5); out(ARCH, -1.35, 0.5); out(...CAKE, 0.95); out(19.6, -2.3, 0.7); for (const q of TABLES) out(...q, 1.2); if (!this.done) out(this.lama?.u ?? ENTER, 0, 0.8); if (u !== u0 || v !== v0) { const q = at(u, v); me.x = q.x; me.z = q.z; } }
  }
}
export const day = (city) => new Wedding(city);
