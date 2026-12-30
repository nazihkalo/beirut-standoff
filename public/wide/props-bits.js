// Small things of the pavement, put together from three shapes: a box, a cylinder and a knotted ball. All of them, of every sort, are drawn in three calls.
// Each part is [shape, x, y, z, width, height, depth, colour, turn x, y, z], in metres. +z faces the road, y counts from the ground. Colour 0 takes the colour of the thing itself.
import * as THREE from 'three';

const IRON = 0x2b2e2f, STEEL = 0x8d9193, GALV = 0x9aa0a2, CONC = 0xa8a39a, CARD = 0xa98457, BLACK = 0x17191b, WOOD = 0x7a5534, WHITE = 0xe4e4de, RUST = 0x7a4a2e, BLUE = 0x2b5f93, B = 'bit box', C = 'bit cyl', O = 'bit ball';
const SETS = {
  /** Little bin on its own post. */
  bin: [[C, 0, 0.55, 0, 0.05, 1.1, 0.05, IRON], [C, 0, 0.72, 0.17, 0.32, 0.46, 0.32, 0], [C, 0, 0.96, 0.17, 0.35, 0.04, 0.35, IRON], [C, 0, 0.982, 0.17, 0.24, 0.01, 0.24, 0x050505]],
  /** The same, strapped to a lamp post that already stands there. */
  strapped: [[C, 0, 1.0, 0.24, 0.32, 0.46, 0.32, 0], [C, 0, 1.24, 0.24, 0.35, 0.04, 0.35, IRON], [C, 0, 1.262, 0.24, 0.24, 0.01, 0.24, 0x050505], [B, 0, 1.0, 0.05, 0.2, 0.05, 0.2, STEEL]],
  bags: [[O, 0, 0.23, 0, 0.6, 0.5, 0.55, BLACK], [O, 0.48, 0.2, 0.12, 0.5, 0.42, 0.5, BLACK, 0, 1, 0], [O, 0.18, 0.18, 0.42, 0.46, 0.38, 0.42, 0x274a70, 0, 2, 0], [O, 0.3, 0.5, 0.14, 0.44, 0.38, 0.44, 0x1f2224, 0.2, 3, 0]],
  /** What does not fit into a container any more: bags on top of it, bags in front, a crushed carton. */
  spill: [[O, -0.35, 1.28, 0.12, 0.62, 0.46, 0.55, BLACK], [O, 0.2, 1.3, 0.05, 0.6, 0.5, 0.6, 0x24282a, 0, 1, 0], [O, 0.48, 1.2, 0.3, 0.42, 0.36, 0.4, 0xc9cbc6, 0, 2, 0], [O, -0.05, 1.56, 0, 0.46, 0.38, 0.46, 0x274a70, 0, 2, 0], [B, 0.1, 1.24, 0.42, 0.5, 0.04, 0.36, CARD, 0.7, 0.3, 0.1]],
  carton: [[B, 0, 0.17, 0, 0.55, 0.34, 0.4, CARD], [B, 0.05, 0.47, 0.02, 0.46, 0.26, 0.36, 0xb8935f, 0, 0.2, 0], [B, 0.45, 0.32, -0.12, 0.05, 0.66, 0.72, 0x9b7850, 0, 0.1, -0.16], [B, 0.52, 0.3, -0.1, 0.03, 0.6, 0.66, 0xb08c5c, 0, 0.06, -0.2], [B, -0.42, 0.06, 0.05, 0.34, 0.12, 0.4, 0xb8935f, 0, 0.5, 0]],
  /** Flattened cartons, tied up. */
  flat: [[B, 0, 0.14, 0, 0.85, 0.28, 0.6, CARD], [B, 0.03, 0.3, 0.02, 0.76, 0.05, 0.54, 0xbd9a68, 0, 0.12, 0], [B, 0, 0.16, 0, 0.04, 0.33, 0.62, WHITE]],
  crates: [[B, 0, 0.14, 0, 0.42, 0.26, 0.32, 0], [B, 0.01, 0.42, 0.01, 0.42, 0.26, 0.32, 0, 0, 0.09, 0], [B, 0, 0.7, 0, 0.42, 0.26, 0.32, 0x2f6b45, 0, -0.1, 0], [B, 0, 0.835, 0, 0.36, 0.01, 0.26, 0x14100c, 0, -0.1, 0]],
  chair: [[B, 0, 0.44, 0, 0.42, 0.04, 0.42, 0], [B, 0, 0.7, -0.2, 0.42, 0.42, 0.03, 0, -0.14, 0, 0], ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => [B, x * 0.18, 0.22, z * 0.18, 0.04, 0.44, 0.04, 0])],
  tyre: [[C, 0, 0.1, 0, 0.62, 0.2, 0.62, 0x121314], [C, 0, 0.12, 0, 0.36, 0.19, 0.36, CONC], [C, 0, 0.62, 0, 0.05, 1.0, 0.05, RUST], [C, 0, 0.95, 0, 0.055, 0.16, 0.055, 0xb3231c]],
  bucket: [[C, 0, 0.17, 0, 0.32, 0.34, 0.32, 0], [C, 0, 0.345, 0, 0.27, 0.02, 0.27, CONC], [C, 0.02, 0.68, 0, 0.04, 0.72, 0.04, STEEL, 0, 0, -0.05]],
  chained: [[C, -0.95, 0.42, 0, 0.09, 0.84, 0.09, 0], [C, 0.95, 0.42, 0, 0.09, 0.84, 0.09, 0], [B, -0.62, 0.62, 0, 0.64, 0.05, 0.05, IRON, 0, 0, -0.42], [B, 0, 0.49, 0, 0.68, 0.05, 0.05, IRON], [B, 0.62, 0.62, 0, 0.64, 0.05, 0.05, IRON, 0, 0, 0.42]],
  planter: [[B, 0, 0.25, 0, 0.9, 0.5, 0.72, CONC], [B, 0, 0.5, 0, 0.98, 0.09, 0.8, 0xb5b0a6], [B, 0, 0.55, 0, 0.8, 0.02, 0.62, 0x33271d]],
  meter: [[C, 0, 0.55, 0, 0.06, 1.1, 0.06, GALV], [B, 0, 1.24, 0, 0.2, 0.34, 0.15, 0x3a4348], [B, 0, 1.3, 0.078, 0.13, 0.09, 0.01, 0xa9c2b0], [C, 0, 1.41, 0, 0.2, 0.15, 0.2, 0x3a4348, 1.571, 0, 0]],
  pot: [[C, 0, 0.18, 0, 0.36, 0.36, 0.36, 0], [C, 0, 0.36, 0, 0.42, 0.07, 0.42, 0], [C, 0, 0.392, 0, 0.34, 0.01, 0.34, 0x2c2119]],
  /** A tin that once held oil or olives, now holding a plant. */
  tin: [[B, 0, 0.18, 0, 0.26, 0.36, 0.26, 0], [B, 0, 0.365, 0, 0.23, 0.01, 0.23, 0x2c2119]],
  /** Neighbourhood generator in its cage, with the exhaust pipe going up. */
  generator: [[B, 0, 0.1, 0, 2.3, 0.2, 1.1, CONC], [B, -0.1, 0.8, 0, 1.75, 1.15, 0.8, 0], [B, -0.1, 0.85, 0.405, 0.8, 0.6, 0.02, 0x23282a], [B, 0.86, 0.75, 0, 0.14, 0.9, 0.7, 0x23282a], [C, -0.7, 2.3, -0.2, 0.13, 2.1, 0.13, RUST], [C, -0.7, 3.38, -0.12, 0.13, 0.3, 0.13, RUST, 0.9, 0, 0], ...[-1.12, -0.37, 0.37, 1.12].flatMap((x) => [-0.53, 0.53].map((z) => [B, x, 1.0, z, 0.045, 1.7, 0.045, IRON])), ...[0.45, 0.8, 1.15, 1.5, 1.85].flatMap((y) => [-0.53, 0.53].map((z) => [B, 0, y, z, 2.28, 0.025, 0.02, IRON])), [B, 0, 1.88, 0, 2.4, 0.04, 1.2, 0x7d8486]],
  tank: [[C, 0, 0.75, 0, 1.0, 1.3, 1.0, 0], [C, 0, 1.43, 0, 0.4, 0.09, 0.4, 0], [B, 0, 0.05, 0, 1.0, 0.1, 1.0, CONC]],
  /** Small lorry that brings water: cab in front (+z), tank behind. */
  lorry: [[B, 0, 1.12, 1.6, 1.72, 1.3, 1.2, 0], [B, 0, 1.42, 2.205, 1.5, 0.55, 0.02, 0x10161a], [B, 0, 1.45, 1.75, 1.74, 0.45, 0.62, 0x10161a], [B, 0, 0.62, 2.22, 1.74, 0.24, 0.1, IRON], [B, -0.66, 0.86, 2.21, 0.26, 0.17, 0.02, WHITE], [B, 0.66, 0.86, 2.21, 0.26, 0.17, 0.02, WHITE], [B, 0, 0.55, -0.2, 0.8, 0.16, 4.3, IRON], [B, 0, 0.72, -0.72, 1.8, 0.1, 2.9, 0x59605f], [C, 0, 1.4, -0.72, 1.3, 2.7, 1.4, BLUE, 1.571, 0, 0], [C, 0, 2.14, -0.7, 0.5, 0.12, 0.5, IRON], [B, 0, 1.4, -0.1, 1.5, 0.05, 0.06, STEEL], [B, 0, 0.9, -2.2, 0.5, 0.4, 0.3, 0xa03a22], [B, -0.7, 0.72, -2.2, 0.2, 0.12, 0.03, 0xa30f12], [B, 0.7, 0.72, -2.2, 0.2, 0.12, 0.03, 0xa30f12], ...[[-0.72, 1.45], [0.72, 1.45], [-0.76, -1.35], [0.76, -1.35]].map(([x, z]) => [C, x, 0.35, z, 0.7, 0.22, 0.7, 0x121314, 0, 0, 1.571])],
  /** Box on the back of a delivery scooter (which faces +z). */
  carrier: [[B, 0, 1.0, -0.86, 0.44, 0.42, 0.42, 0], [B, 0, 1.22, -0.86, 0.46, 0.03, 0.44, BLACK]],
  cat: [[O, 0, 0.17, 0, 0.15, 0.17, 0.4, 0], [O, 0, 0.29, 0.21, 0.13, 0.12, 0.13, 0], [B, -0.035, 0.36, 0.21, 0.03, 0.05, 0.02, 0, 0, 0, 0.3], [B, 0.035, 0.36, 0.21, 0.03, 0.05, 0.02, 0, 0, 0, -0.3], [C, 0.03, 0.24, -0.26, 0.028, 0.28, 0.028, 0, -0.7, 0, 0.2], ...[[-0.04, 0.13], [0.04, 0.13], [-0.04, -0.12], [0.04, -0.12]].map(([x, z]) => [C, x, 0.06, z, 0.035, 0.13, 0.035, 0])],
  /** The same animal curled up. */
  asleep: [[O, 0, 0.08, 0, 0.34, 0.17, 0.27, 0], [O, 0.13, 0.1, 0.07, 0.13, 0.11, 0.12, 0], [C, 0.02, 0.05, 0.15, 0.03, 0.28, 0.03, 0, 0, 0, 1.571]],
  /** Paving lifted by the roots of a big ficus. */
  roots: [[O, 0, 0.02, 0, 1.15, 0.2, 1.05, 0x6a5b48], [B, 0.72, 0.07, 0.1, 0.42, 0.06, 0.42, 0xa09a8e, 0, 0.2, 0.26], [B, -0.7, 0.08, -0.12, 0.42, 0.06, 0.42, 0xa7a195, 0.08, -0.1, -0.3], [B, -0.55, 0.06, 0.42, 0.4, 0.06, 0.4, 0x98928a, -0.22, 0.6, -0.1], [B, 0.5, 0.05, -0.5, 0.4, 0.06, 0.36, 0xa39d92, 0.24, 0.3, 0.1]],
  /** Square of soil round a street tree, with a low edge of stone or of rusty steel; and one that was filled with concrete. */
  pit: [[B, 0, -0.02, 0, 0.96, 0.08, 0.96, 0x46382a], ...[-1, 1].flatMap((k) => [[B, k * 0.51, 0, 0, 0.09, 0.12, 1.11, CONC], [B, 0, 0, k * 0.51, 0.93, 0.12, 0.09, CONC]])],
  pitSteel: [[B, 0, -0.02, 0, 0.96, 0.08, 0.96, 0x4a3b2b], ...[-1, 1].flatMap((k) => [[B, k * 0.51, 0, 0, 0.03, 0.14, 1.11, RUST], [B, 0, 0, k * 0.51, 0.93, 0.14, 0.03, RUST]])],
  pitShut: [[B, 0, -0.07, 0, 1.05, 0.17, 1.05, 0x8f8a80]],
  /** Knot of cables and a meter box high on a pole. */
  knot: [[C, 0, 5.9, 0, 0.5, 0.12, 0.5, 0x1d1e21, 0.25, 0, 0.12], [C, 0.02, 5.75, 0.03, 0.4, 0.09, 0.44, BLACK, -0.3, 0, 0.2], [B, 0.17, 5.1, 0, 0.26, 0.4, 0.18, 0x737a7c], [B, 0.05, 5.45, 0.08, 0.05, 0.7, 0.05, BLACK, 0.1, 0, 0.3]],
  /** Small kiosk of one room: counter and hatch in front (+z), shelves of colour, a flat roof that reaches over the counter. */
  kiosk: [[B, 0, 0.06, 0, 2.7, 0.12, 2.1, CONC], [B, 0, 0.6, 0, 2.6, 1.0, 2, 0], [B, 0, 1.75, -0.95, 2.6, 1.4, 0.1, 0], [B, -1.25, 1.75, 0, 0.1, 1.4, 2, 0], [B, 1.25, 1.75, 0, 0.1, 1.4, 2, 0], [B, 0, 1.12, 1.05, 2.5, 0.06, 0.5, STEEL], [B, 0, 2.52, 0.2, 2.9, 0.16, 2.7, 0], [B, 0, 2.3, 1.02, 2.5, 0.3, 0.06, BLUE], [B, 0, 1.6, -0.85, 2.3, 0.05, 0.3, WHITE], [B, -0.6, 1.76, -0.84, 0.9, 0.26, 0.2, 0xc8402c], [B, 0.55, 1.78, -0.84, 0.9, 0.3, 0.2, 0xd9a42a], [B, -0.4, 1.3, -0.84, 1.3, 0.3, 0.2, 0x3b7f56], [B, 0.8, 1.32, 0.9, 0.5, 0.36, 0.3, 0xe4e4de]],
  /** Bus stop without a name: a pole with a blue plate and a white one below. */
  stop: [[C, 0, 1.35, 0, 0.06, 2.7, 0.06, GALV], [B, 0.24, 2.45, 0, 0.46, 0.46, 0.03, 0x1d4f94], [B, 0.24, 2.46, 0, 0.26, 0.2, 0.036, WHITE], [B, 0.24, 2.08, 0, 0.46, 0.2, 0.03, WHITE]],
};

/** The three shapes, one metre in size. */
export function bitShapes() {
  const paint = (g) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, s = new Float32Array(n * 3); for (let i = 0; i < n; i++) { s[i * 3] = 1; s[i * 3 + 1] = 0.75; } g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute('surf', new THREE.BufferAttribute(s, 3)); return g; };
  const ball = new THREE.SphereGeometry(0.5, 7, 5), p = ball.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 + 0.12 * Math.sin(p.getX(i) * 15 + p.getZ(i) * 11); p.setXYZ(i, p.getX(i) * k, y > 0.4 ? y + 0.06 : y, p.getZ(i) * k); } ball.computeVertexNormals();
  return [[B, paint(new THREE.BoxGeometry(1, 1, 1))], [C, paint(new THREE.CylinderGeometry(0.5, 0.5, 1, 9))], [O, paint(ball)]];
}
const E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), M = new THREE.Matrix4(), W = new THREE.Matrix4(), ready = new Map();
const partsOf = (name) => { let l = ready.get(name); if (!l) ready.set(name, l = SETS[name].map(([k, x, y, z, w, h, d, c, rx = 0, ry = 0, rz = 0]) => ({ k, c, m: new THREE.Matrix4().compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(w, h, d)) }))); return l; };
/** Puts one thing together at { x, y, z, a, tilt, roll, s, c } and hands its parts to add(kind, part). */
export function assemble(name, o, add, lim) {
  W.compose(P.set(o.x, o.y, o.z), Q.setFromEuler(E.set(o.tilt || 0, o.a || 0, o.roll || 0, 'YXZ')), S.setScalar(o.s || 1)); for (const p of partsOf(name)) add(p.k, { m: M.multiplyMatrices(W, p.m).toArray(), c: p.c || o.c || 0xffffff, lim });
}
export const pick = (list, h) => list[Math.floor(h * list.length) % list.length], CRATE = [0xb3392c, 0x2c5f8c, 0x2f6b45, 0xd0a02c, 0x1f2224], SCOOTER = [0xb3231c, 0xd9772a, 0x2f7a4a, 0x1f2224, 0xe4e4de, 0x2b5f93], CHAIR = [0xe4e4de, 0xe4e4de, 0x7a5534, 0x2c5f8c, 0x9c2f27], CLAY = [0xa45a3a, 0xa45a3a, 0xd8d2c4, 0x3f5e66, 0x8a4630], TIN = [0xc9a53a, 0x8d9193, 0x9c2f27, 0x3b6b4c], FUR = [0xc9803c, 0x3a3835, 0x8c8478, 0xe0d9cb, 0x5d5246], GENSET = [0xd9b23a, 0x3f7a55, 0xb9bdb8, 0x2f5f8f, 0xc7c2b2];
