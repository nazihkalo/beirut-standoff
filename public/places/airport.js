// What makes the airport road look like itself: the Sea Highway bridge over it, the sign to the airport, and planes that leave without you.
import * as THREE from 'three';
import { Mesher, rgb } from '../kit.js';

const TOP = 6.4, RAMP = 85, STEP = 6, DECK = rgb('#8f8d88'), SIDE = rgb('#b4b1aa'), ROAD = rgb('#4b4c4e'), PIER = rgb('#a5a29b'), LINE = rgb('#d9d7cf');
const ease = (k) => { const t = Math.max(0, Math.min(1, k)); return t * t * (3 - 2 * t); };

/** Takes the highway bridges out of the map, so they are not painted flat across the road below. Returns their outlines as mapped. */
export function liftBridges(osm) {
  const up = osm.elements.filter((e) => e.tags?.highway === 'motorway' && e.tags.bridge === 'yes' && e.geometry), ids = new Set(up.map((e) => e.id));
  return { osm: { ...osm, elements: osm.elements.filter((e) => !ids.has(e.id)) }, bridges: up.map((e) => e.geometry) };
}

/** Points every few metres along a line, with height: the bridge climbs at both ends. */
export function deckPath(pts) {
  const out = []; let run = 0, left = 0; const total = pts.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az); if (L < 0.01) continue;
    for (; left < L; left += STEP) { const d = run + left; out.push({ x: ax + (bx - ax) * left / L, z: az + (bz - az) * left / L, dx: (bx - ax) / L, dz: (bz - az) / L, y: TOP * ease(Math.min(d, total - d) / RAMP) }); }
    left -= L; run += L;
  }
  return out;
}

/** The raised highway. Its ramps and piers are solid; people and cars pass under the middle. */
export function buildBridges(scene, w, road) {
  const m = new Mesher(), W = 5.6, wall = (a, b, h) => w.walls.add(a, b, h, { prop: true });
  for (const line of w.bridges || []) {
    const p = deckPath(line), at = (q, u, y) => [q.x - q.dz * u, y, q.z + q.dx * u], quad = (a, b, c, d, N, col) => { m.tri(a, b, c, N, col); m.tri(a, c, d, N, col); };
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i], solid = Math.min(a.y, b.y) < 3.2, low = (q) => (solid ? -0.1 : q.y - 1), up = [0, 1, 0];
      quad(at(a, -W, a.y + 0.02), at(b, -W, b.y + 0.02), at(b, W, b.y + 0.02), at(a, W, a.y + 0.02), up, ROAD); if (i % 2) quad(at(a, -0.08, a.y + 0.05), at(b, -0.08, b.y + 0.05), at(b, 0.08, b.y + 0.05), at(a, 0.08, a.y + 0.05), up, LINE);
      if (!solid) quad(at(a, -W, a.y - 1), at(b, -W, b.y - 1), at(b, W, b.y - 1), at(a, W, a.y - 1), [0, -1, 0], DECK);
      for (const s of [1, -1]) {
        const o = [-a.dz * s, 0, a.dx * s], e = W + 0.35; quad(at(a, e * s, low(a)), at(b, e * s, low(b)), at(b, e * s, b.y + 0.95), at(a, e * s, a.y + 0.95), o, SIDE);
        quad(at(a, W * s, a.y), at(b, W * s, b.y), at(b, W * s, b.y + 0.95), at(a, W * s, a.y + 0.95), [-o[0], 0, -o[2]], SIDE); quad(at(a, W * s, a.y + 0.95), at(b, W * s, b.y + 0.95), at(b, e * s, b.y + 0.95), at(a, e * s, a.y + 0.95), up, SIDE);
        if (solid) { const A = at(a, e * s, 0), B = at(b, e * s, 0); if (!road(A[0], A[2]) || a.y > 1) wall([A[0], A[2]], [B[0], B[2]], a.y + 0.9); }
      }
      if (!solid && i % 4 === 0) for (const u of [-3.4, 3.4]) { // round piers, but never on the road below
        const c = at(a, u, 0); if (road(c[0], c[2])) continue; const n = 10, R = 0.62, ring = Array.from({ length: n + 1 }, (_, k) => [Math.cos(k / n * Math.PI * 2), Math.sin(k / n * Math.PI * 2)]);
        for (let k = 0; k < n; k++) { const [x0, z0] = ring[k], [x1, z1] = ring[k + 1], P = (x, z, y) => [c[0] + x * R, y, c[2] + z * R]; quad(P(x0, z0, 0), P(x1, z1, 0), P(x1, z1, a.y - 1), P(x0, z0, a.y - 1), [(x0 + x1) / 2, 0, (z0 + z1) / 2], PIER); }
        wall([c[0] - R, c[2] - R], [c[0] + R, c[2] + R], a.y); wall([c[0] - R, c[2] + R], [c[0] + R, c[2] - R], a.y);
      }
    }
  }
  if (!m.p.length) return; const o = m.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 })); o.castShadow = o.receiveShadow = true; o.name = 'highway bridge'; scene.add(o);
}

function board() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 320; const x = c.getContext('2d'); x.fillStyle = '#0d4d8c'; x.fillRect(0, 0, 1024, 320); x.strokeStyle = '#fff'; x.lineWidth = 7; x.strokeRect(12, 12, 1000, 296); x.fillStyle = '#fff'; x.textAlign = 'center';
  x.font = '700 92px "Geeza Pro", "Noto Sans Arabic", Tahoma, sans-serif'; x.fillText('مطار بيروت الدولي', 428, 138); x.font = '600 72px "Helvetica Neue", Arial, sans-serif'; x.fillText('Beirut Airport', 428, 246);
  x.save(); x.translate(918, 160); x.beginPath(); for (const p of [[0, -96], [62, -26], [22, -26], [22, 92], [-22, 92], [-22, -26], [-62, -26]]) x.lineTo(...p); x.fill(); x.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** A plain white airliner, about 38 m long, nose along +z. */
function jet() {
  const g = new THREE.Group(), white = new THREE.MeshStandardMaterial({ color: '#eef0f1', roughness: 0.45, fog: false }), tail = new THREE.MeshStandardMaterial({ color: '#2f7f86', roughness: 0.5, side: THREE.DoubleSide, fog: false }), grey = new THREE.MeshStandardMaterial({ color: '#9aa1a6', roughness: 0.5, side: THREE.DoubleSide, fog: false });
  const body = new THREE.LatheGeometry([[0, -19], [0.5, -18], [1.5, -11], [2, -6], [2, 13], [1.7, 16], [1, 18.2], [0, 19]].map((p) => new THREE.Vector2(...p)), 16).rotateX(Math.PI / 2); g.add(new THREE.Mesh(body, white));
  const plate = (pts, mat, up) => { const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))), q = new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: false }); if (up) q.rotateY(-Math.PI / 2); else q.rotateX(Math.PI / 2); g.add(new THREE.Mesh(q, mat)); };
  for (const s of [1, -1]) { plate([[0, 4.5], [s * 17, -4.5], [s * 17, -6.5], [0, -2.5]], grey); plate([[0, -13], [s * 6.5, -17], [s * 6.5, -18.4], [0, -16.6]], grey); const e = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.85, 4, 12).rotateX(Math.PI / 2), white); e.position.set(s * 5.8, -1.5, 3); g.add(e); }
  plate([[-12, 1.2], [-17.2, 8.2], [-19.4, 8.2], [-17.6, 0.6]], tail, true); return g;
}

/** Things that belong to the closed street itself: the sign over the road, and the planes. */
export class AirportRoad {
  constructor(s) {
    const g = this.g = s.g, steel = new THREE.MeshStandardMaterial({ color: '#8d9396', roughness: 0.5, metalness: 0.4 }), sign = new THREE.Group(), half = s.half + 0.9, at = s.world(4, 0);
    for (const u of [-half, half]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.32, 7.6, 0.32), steel); m.position.set(u, 3.8, 0); sign.add(m); const q = s.world(4, u); g.world.walls.add([q.x - 0.2, q.z - 0.2], [q.x + 0.2, q.z + 0.2], 7, { prop: true }); }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(half * 2 + 0.6, 0.4, 0.3), steel); beam.position.y = 7.4; sign.add(beam); const face = new THREE.Mesh(new THREE.PlaneGeometry(8, 2.5), new THREE.MeshStandardMaterial({ map: board(), roughness: 0.6 })), back = new THREE.Mesh(new THREE.BoxGeometry(8, 2.5, 0.12), steel);
    face.position.set(0, 6.6, -0.26); face.rotation.y = Math.PI; back.position.set(0, 6.6, -0.18); sign.add(back, face); sign.position.set(at.x, 0, at.z); sign.rotation.y = s.h; sign.traverse((o) => { o.castShadow = o !== face; }); g.scene.add(sign);
    this.jet = jet(); this.jet.visible = false; g.scene.add(this.jet); this.next = 7; this.t = -1; this.told = false;
  }
  /** Every 50 seconds or so one climbs away over the western runway. */
  step(dt) {
    const j = this.jet; if (this.t < 0) { if ((this.next -= dt) < 0) { this.t = 0; this.next = 45 + Math.random() * 20; j.visible = true; } return; }
    this.t += dt; const k = this.t / 17, z = 620 - k * 1500; j.position.set(-230 + k * 130, 26 + 190 * k ** 1.35, z); j.rotation.set(-0.2, Math.PI - 0.08, 0, 'YXZ');
    const a = this.g.audio, d = j.position.distanceTo(this.g.camera.position); if (a.ctx && this.t > (this.ear || 0)) { this.ear = this.t + 0.5; a.hiss('lowpass', 520, 0.6, 0, 1.1, Math.min(0.4, 60 / d)); a.hiss('bandpass', 1500, 0.8, 0, 0.9, Math.min(0.12, 16 / d)); }
    if (k > 1) { this.t = -1; this.ear = 0; j.visible = false; }
  }
}
