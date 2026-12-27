// What someone needs to get past a closed airport road: a moped, a suitcase, and the entrance to ride to.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { merge, box, tube, once, materials } from './standoff-models.js';
import { clamp, damp } from './play.js';

const F = Math.PI / 2, ball = (a, b, c) => new THREE.SphereGeometry(1, 20, 14).scale(a, b, c), soft = (a, b, c, r = 0.03) => new RoundedBoxGeometry(a, b, c, 2, r);
const solid = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; return m; };

/** A delivery moped with a rack, front towards +z. It leans into bends. Fits the game's cars: `slim` narrows it for collisions, `pose` is how you sit on it. */
export function makeMoped() {
  const m = materials(), RED = 0xc2352a, BLACK = 0x17181a, STEEL = 0x9aa0a3, root = new THREE.Group(), lean = new THREE.Group(), seat = new THREE.Group(), fork = new THREE.Group(); root.add(lean); lean.add(seat, fork); seat.position.set(0, 0.76, -0.3); fork.position.set(0, 0.25, 0.66);
  const body = solid(once('moped', () => merge([
    [ball(0.17, 0.2, 0.46), RED, 0, 0.56, -0.5, 0.12], [ball(0.13, 0.17, 0.3), BLACK, 0, 0.42, -0.35], [soft(0.32, 0.06, 0.54), BLACK, 0, 0.29, 0.1], [ball(0.15, 0.075, 0.42), 0x202022, 0, 0.79, -0.4, 0.06],
    [ball(0.21, 0.37, 0.055), RED, 0, 0.62, 0.41, -0.3], [ball(0.13, 0.1, 0.12), RED, 0, 1.0, 0.31], [ball(0.075, 0.065, 0.04), 0xf2f0dc, 0, 1.0, 0.42], [soft(0.26, 0.3, 0.012, 0.005), 0xe8e4d8, 0, 0.62, 0.475, -0.3], // number board
    [tube(0.03, 0.03, 0.8, 8), BLACK, 0, 0.64, 0.5, -0.36], [tube(0.017, 0.017, 0.64, 8), BLACK, 0, 1.07, 0.27, 0, 0, F], ...[1, -1].map((s) => [tube(0.024, 0.024, 0.13, 10), BLACK, s * 0.27, 1.07, 0.27, 0, 0, F]),
    ...[1, -1].flatMap((s) => [[tube(0.006, 0.006, 0.2, 5), BLACK, s * 0.24, 1.17, 0.27, 0, 0, -s * 0.2], [tube(0.055, 0.055, 0.014, 14), 0x7d868a, s * 0.27, 1.28, 0.27, F]]),
    [box(0.14, 0.06, 0.04), 0xb01216, 0, 0.66, -0.95], [tube(0.05, 0.04, 0.42, 10), STEEL, 0.16, 0.28, -0.6, F - 0.12], ...[1, -1].map((s) => [tube(0.011, 0.011, 0.52, 6), STEEL, s * 0.13, 0.88, -0.8, F]), ...[-1.02, -0.85, -0.68].map((z) => [tube(0.009, 0.009, 0.28, 6), STEEL, 0, 0.88, z, 0, 0, F]), ...[1, -1].map((s) => [tube(0.011, 0.011, 0.26, 6), STEEL, s * 0.13, 0.76, -0.94])])), m.hard); lean.add(body);
  const wheel = once('moped wheel', () => merge([[new THREE.TorusGeometry(0.195, 0.055, 10, 26).rotateY(F), BLACK], [tube(0.05, 0.05, 0.13), STEEL, 0, 0, 0, 0, 0, F], ...[0, 1, 2].map((i) => [box(0.035, 0.36, 0.035), STEEL, 0, 0, 0, i / 3 * Math.PI])])), back = solid(wheel, m.hard), front = solid(wheel, m.hard); back.position.set(0, 0.25, -0.62); lean.add(back); fork.add(front, solid(once('moped guard', () => merge([[ball(0.085, 0.09, 0.25), RED, 0, 0.22, 0, 0.1]])), m.hard));
  return { root, lean, seat, body: lean, type: 'moped', slim: true, pose: 'ride', half: [0.98, 0.42], wide: -0.75, tall: 1.5, back: -1.9, animate(dt, c) { const turn = c.f * dt / 0.25; back.rotation.x += turn; front.rotation.x += turn; fork.rotation.y = damp(fork.rotation.y, c.steer * 0.3, 12, dt); lean.rotation.z = damp(lean.rotation.z, c.mode === 'player' ? clamp(-c.steer * c.f * 0.034, -0.45, 0.45) : 0.12, 8, dt); } };
}

/** A hard suitcase standing on its wheels: origin on the ground, handle up. */
export function makeSuitcase(color = 0x1f8f8a) {
  const m = materials(), g = new THREE.Group(), DARK = 0x1b1d20;
  const shell = solid(once('case' + color, () => { const c = new THREE.Color(color), deep = c.clone().multiplyScalar(0.72).getHex(); return merge([[soft(0.42, 0.6, 0.24, 0.05), color, 0, 0.36], ...[-0.14, -0.07, 0, 0.07, 0.14].flatMap((x) => [1, -1].map((s) => [box(0.012, 0.46, 0.012), deep, x, 0.36, s * 0.12])), [box(0.426, 0.52, 0.014), DARK, 0, 0.36], [soft(0.16, 0.025, 0.03, 0.01), DARK, 0, 0.675], ...[1, -1].flatMap((x) => [1, -1].map((z) => [tube(0.028, 0.028, 0.03, 10), DARK, x * 0.16, 0.028, z * 0.08, 0, 0, F])), [box(0.09, 0.13, 0.004), 0xf3efe2, 0.1, 0.52, 0.127, 0, 0, 0.2], [box(0.11, 0.07, 0.004), 0xd8402f, -0.1, 0.24, 0.127, 0, 0, -0.15]]); }), m.hard);
  const handle = solid(once('case handle', () => merge([...[1, -1].map((s) => [tube(0.008, 0.008, 0.4, 6), 0xb5babd, s * 0.07, 0.86, -0.08]), [soft(0.19, 0.03, 0.035, 0.012), DARK, 0, 1.06, -0.08]])), m.hard); g.add(shell, handle); g.handle = handle; return g;
}

/** Steel crowd barriers in two lines. `spots`: [{ x, z, h }] with h along the line. */
export function makeBarriers(spots, y) {
  const geo = once('barrier', () => merge([...[0.18, 1.06].map((h) => [tube(0.02, 0.02, 2.2, 6), 0xa9b0b3, 0, h, 0, F]), ...[-1.1, 1.1].map((z) => [tube(0.02, 0.02, 0.9, 6), 0xa9b0b3, 0, 0.62, z]), ...Array.from({ length: 11 }, (_, i) => [tube(0.008, 0.008, 0.88, 4), 0xa9b0b3, 0, 0.62, -0.92 + i * 0.184]), ...[-0.8, 0.8].map((z) => [box(0.6, 0.03, 0.04), 0x8b9295, 0, 0.02, z])]));
  const all = new THREE.InstancedMesh(geo, materials().metal, spots.length), m = new THREE.Matrix4(); spots.forEach((q, i) => all.setMatrixAt(i, m.makeRotationY(q.h).setPosition(q.x, y(q.x, q.z), q.z))); all.castShadow = true; all.receiveShadow = true; all.computeBoundingSphere(); return all;
}

function boards() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 192; const x = c.getContext('2d'); x.fillStyle = '#12395c'; x.fillRect(0, 0, 2048, 192); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'center';
  x.font = '700 104px "Geeza Pro", "Noto Sans Arabic", Tahoma, sans-serif'; x.fillText('مطار بيروت الدولي', 1430, 100); x.font = '600 96px "Helvetica Neue", Arial, sans-serif'; x.fillText('Beirut Airport', 620, 102);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** The way into the airport: a glass front under a deep canopy. Faces -z. The real terminal stands further south, past the edge of the map. */
export const ENTRANCE = { wide: 34, deep: 10, high: 8.6 };
export function makeEntrance() {
  const { wide: W, deep: D, high: H } = ENTRANCE, m = materials(), g = new THREE.Group(), PALE = 0xd9d5ca, STEEL = 0x767d80, n = 12, step = (W - 2) / n;
  g.add(solid(merge([
    [box(W, H, D - 0.6), PALE, 0, H / 2, D / 2 + 0.3], [box(W + 0.8, 0.5, D + 0.6), 0xc3beb1, 0, H + 0.2, D / 2], [box(W + 3, 0.45, 7.4), 0xe7e4db, 0, 5.3, -3.2], [box(W + 3, 0.12, 7.5), STEEL, 0, 5.02, -3.2], [box(W + 4, 0.14, 8), 0xb9b4a8, 0, 0.07, -3.4],
    ...[-1, -0.6, -0.2, 0.2, 0.6, 1].map((k) => [tube(0.24, 0.24, 5, 16), 0xcfcabd, k * (W / 2 - 0.6), 2.5, -5.9]), ...Array.from({ length: n + 1 }, (_, i) => [box(0.12, 4.6, 0.16), STEEL, (i - n / 2) * step, 2.44, -0.06]), [box(W - 2, 0.14, 0.18), STEEL, 0, 2.7, -0.06], [box(W - 2, 0.14, 0.18), STEEL, 0, 4.75, -0.06],
    ...[-1, 1].flatMap((s) => [[tube(0.09, 0.09, 0.95, 10), 0xd6a21c, s * 4, 0.55, -6.9], [tube(0.09, 0.09, 0.95, 10), 0xd6a21c, s * 8, 0.55, -6.9], [tube(0.09, 0.09, 0.95, 10), 0xd6a21c, s * 12, 0.55, -6.9]])]), m.metal));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(W - 2, 4.6).rotateY(Math.PI), new THREE.MeshStandardMaterial({ color: 0x35505c, roughness: 0.08, metalness: 0.5, emissive: 0xffd9a0, emissiveIntensity: 0.12 })); glass.position.set(0, 2.44, -0.02); g.add(glass);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(20, 1.875).rotateY(Math.PI), new THREE.MeshStandardMaterial({ map: boards(), roughness: 0.5 })); sign.position.set(0, 6.9, -0.03); g.add(sign); return g;
}
