// Tyre smoke, dust, sparks, skid marks and the waypoint column. One draw call each.
import * as THREE from 'three';

const N = 420, SKIDS = 900;
export class Effects {
  constructor(scene) {
    this.scene = scene; this.p = Array.from({ length: N }, () => ({ t: 0 })); this.next = 0;
    const g = this.geo = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['tint', 4], ['size', 1]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(N * n), n).setUsage(THREE.DynamicDrawUsage));
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { px: { value: 500 } },
      vertexShader: 'attribute vec4 tint; attribute float size; uniform float px; varying vec4 c; void main(){ c = tint; vec4 m = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * m; gl_PointSize = size <= 0. ? 0. : clamp(size * px / max(.1,-m.z), 1., 220.); }',
      fragmentShader: 'varying vec4 c; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = c.a * (1. - smoothstep(.15, 1., d)); if (a < .004) discard; gl_FragColor = vec4(c.rgb, a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
    this.points.frustumCulled = false; this.points.renderOrder = 20; this.points.visible = false; scene.add(this.points);
    const s = this.skids = new THREE.BufferGeometry(); this.si = 0; s.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SKIDS * 18), 3)); s.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(SKIDS * 18).map((_, i) => +(i % 3 === 1)), 3));
    this.marks = new THREE.Mesh(s, new THREE.MeshBasicMaterial({ color: 0x0b0b0c, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); this.marks.frustumCulled = false; this.marks.renderOrder = 3; this.marks.visible = false; scene.add(this.marks);
  }
  emit(x, y, z, o) { const p = this.p[this.next = (this.next + 1) % N]; Object.assign(p, { x, y, z, vx: 0, vy: 0, vz: 0, t: 1, life: 1, r: 1, g: 1, b: 1, a: 0.4, size: 0.5, grow: 1, fall: 0, drag: 1.5 }, o); p.life = p.t; p.floor = Math.min(0, y) - 0.1; }
  smoke(x, y, z, k = 1) { this.emit(x + (Math.random() - 0.5) * 0.3, y + 0.15, z + (Math.random() - 0.5) * 0.3, { vx: (Math.random() - 0.5) * 1.2, vy: 0.5 + Math.random() * 0.7, vz: (Math.random() - 0.5) * 1.2, t: 0.9 + Math.random() * 0.7, r: 0.62, g: 0.62, b: 0.64, a: 0.26 * k, size: 0.6, grow: 2.6 }); }
  dust(x, y, z, n) { for (let i = 0; i < n; i++) this.emit(x + Math.random() - 0.5, y + 0.3, z + Math.random() - 0.5, { vx: (Math.random() - 0.5) * 4, vy: 0.5 + Math.random() * 1.6, vz: (Math.random() - 0.5) * 4, t: 0.6 + Math.random() * 0.6, r: 0.5, g: 0.45, b: 0.38, a: 0.32, size: 0.5, grow: 2 }); }
  sparks(x, y, z, n, vx = 0, vz = 0) { for (let i = 0; i < n; i++) this.emit(x, y + 0.45, z, { vx: vx * 0.3 + (Math.random() - 0.5) * 9, vy: 1 + Math.random() * 4, vz: vz * 0.3 + (Math.random() - 0.5) * 9, t: 0.25 + Math.random() * 0.4, r: 3, g: 1.6, b: 0.5, a: 1, size: 0.07, grow: 0, fall: 14, drag: 0.4 }); }
  confetti(x, y, z) { for (let i = 0; i < 46; i++) { const a = Math.random() * 6.3, gold = i % 3; this.emit(x, y + 0.6, z, { vx: Math.cos(a) * (2 + Math.random() * 4), vy: 4 + Math.random() * 4, vz: Math.sin(a) * (2 + Math.random() * 4), t: 0.9 + Math.random() * 0.7, r: gold ? 1.2 : 0.9, g: gold ? 0.6 : 0.9, b: gold ? 0.12 : 0.85, a: 0.95, size: 0.13, grow: 0, fall: 9 }); } }
  /** One strip of rubber from the last wheel position to this one. */
  skid(a, b, ground) {
    const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz); if (L < 0.02 || L > 2) return; const w = 0.1 / L, nx = -dz * w, nz = dx * w, A = this.skids.attributes.position, q = this.si++ % SKIDS;
    [[a, 1], [a, -1], [b, 1], [a, -1], [b, -1], [b, 1]].forEach(([p, s], i) => A.setXYZ(q * 6 + i, p.x + nx * s, ground(p) + 0.03, p.z + nz * s)); A.needsUpdate = true; this.marks.visible = true;
  }
  step(dt, camera, height) {
    this.points.material.uniforms.px.value = height / (2 * Math.tan(camera.fov * Math.PI / 360));
    const { position: P, tint: T, size: S } = this.geo.attributes; let any = false;
    this.p.forEach((p, i) => {
      if (p.t <= 0) { S.array[i] = 0; return; } any = true; p.t -= dt; const k = Math.max(0, p.t / p.life), d = Math.exp(-p.drag * dt); p.vx *= d; p.vz *= d; p.vy = (p.vy - p.fall * dt) * (p.fall ? 1 : d); p.x += p.vx * dt; p.y = Math.max(p.floor, p.y + p.vy * dt); p.z += p.vz * dt;
      P.setXYZ(i, p.x, p.y, p.z); T.setXYZW(i, p.r, p.g, p.b, p.a * Math.min(1, k * 1.6)); S.array[i] = p.size * (1 + (1 - k) * p.grow);
    });
    this.points.visible = any; if (any) P.needsUpdate = T.needsUpdate = S.needsUpdate = true;
  }
}

/** Ground ring plus a soft column that fades upward. Reads well against bright stone. */
export function makeBeacon(color = 0xff8c1e) {
  const rgb = [color >> 16, color >> 8 & 255, color & 255].join();
  const g = new THREE.Group(), c = document.createElement('canvas'); c.width = 4; c.height = 128; const x = c.getContext('2d'), l = x.createLinearGradient(0, 0, 0, 128); l.addColorStop(0, `rgba(${rgb},0)`); l.addColorStop(0.55, `rgba(${rgb},.08)`); l.addColorStop(1, `rgba(${rgb},.5)`); x.fillStyle = l; x.fillRect(0, 0, 4, 128);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const basic = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, ...o });
  const flat = (a, b, n = 64, s = 0, e = Math.PI * 2) => new THREE.RingGeometry(a, b, n, 1, s, e).rotateX(-Math.PI / 2);
  const ring = new THREE.Mesh(flat(4.6, 5), basic({ color, opacity: 0.95 })), pulse = new THREE.Mesh(flat(4.4, 4.6), basic({ color: 0xffffff, opacity: 0.6 })), col = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 4.8, 5, 48, 1, true), basic({ map }));
  ring.position.y = 0.12; pulse.position.y = 0.13; col.position.y = 2.6; g.add(ring, pulse, col); g.traverse((o) => { o.renderOrder = 15; });
  g.tick = (t) => { const k = t * 0.7 % 1; pulse.scale.setScalar(1 - k * 0.85); pulse.material.opacity = 0.7 * (1 - k); col.material.opacity = 0.8 + Math.sin(t * 3) * 0.15; };
  return g;
}

/** A lost postcard to pick up. */
export function makeCard() {
  const c = document.createElement('canvas'); c.width = 192; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#fbf6ea'; x.fillRect(0, 0, 192, 128); const l = x.createLinearGradient(0, 10, 0, 118); l.addColorStop(0, '#5fa8d6'); l.addColorStop(0.55, '#f6d9a8'); l.addColorStop(0.56, '#2f7fa3'); l.addColorStop(1, '#1f5d80'); x.fillStyle = l; x.fillRect(9, 9, 174, 110); x.fillStyle = '#fff'; x.beginPath(); x.arc(140, 42, 13, 0, 7); x.fill(); x.font = '700 24px Georgia'; x.fillText('Greetings', 20, 106);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.5), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })); m.castShadow = true; const back = new THREE.Mesh(m.geometry, m.material); back.rotation.y = Math.PI; m.add(back); // same picture both ways round, never mirrored
  const r = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false })); r.position.y = 0.06; const g = new THREE.Group(); m.position.y = 1; g.add(m, r); g.card = m; return g;
}

/** Barriers with red and white boards wherever a road leaves the playable area. Two draw calls in all. */
export function makeRoadworks(roads, R, ground) {
  const at = [];
  for (const r of roads) if (r.kind !== 'service' || r.drivable) for (let i = 1; i < r.pts.length; i++) {
    const [a, b] = [r.pts[i - 1], r.pts[i]], da = Math.hypot(...a), db = Math.hypot(...b); if ((da < R) === (db < R)) continue;
    let lo = 0, hi = 1; for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; if ((Math.hypot(a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m) < R) === (da < R)) lo = m; else hi = m; }
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = a[0] + (b[0] - a[0]) * lo, z = a[1] + (b[1] - a[1]) * lo, cross = Math.max(0.45, Math.abs((b[0] - a[0]) * x + (b[1] - a[1]) * z) / L / R), n = Math.max(2, Math.ceil((r.width / cross + 1) / 2.1)), A = Math.atan2(x, z);
    for (let k = 0; k < n; k++) { const w = Math.round((A * R) / 2.1 + k - (n - 1) / 2) * 2.1 / R, px = Math.sin(w) * R, pz = Math.cos(w) * R; if (!at.some((q) => Math.hypot(q[0] - px, q[1] - pz) < 1.9)) at.push([px, pz, w]); } // fixed slots, so roads that meet here share one unbroken line
  }
  const c = document.createElement('canvas'); c.width = 128; c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#eceae4'; x.fillRect(0, 0, 128, 32); x.fillStyle = '#b5241c'; for (let i = -1; i < 5; i++) { x.beginPath(); x.moveTo(i * 32, 32); x.lineTo(i * 32 + 16, 32); x.lineTo(i * 32 + 40, 0); x.lineTo(i * 32 + 24, 0); x.fill(); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const g = new THREE.Group(), M = new THREE.Matrix4(), put = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, at.length); at.forEach(([px, pz, h], i) => m.setMatrixAt(i, M.makeRotationY(h).setPosition(px, ground(px, pz), pz))); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); };
  if (!at.length) return g;
  put(new THREE.BoxGeometry(1.95, 0.42, 0.05).translate(0, 0.98, 0), new THREE.MeshStandardMaterial({ map, roughness: 0.55 }));
  put(new THREE.BoxGeometry(2, 0.72, 0.42).translate(0, 0.36, 0), new THREE.MeshStandardMaterial({ color: 0xa9a59b, roughness: 0.95 })); return g;
}
