// What lies beyond the mapped streets: a ring of plain city blocks, sea and mountains, so the world never ends in a bare plain.
// Everything here is invented scenery without collisions; it only starts outside the area the player can reach.
import * as THREE from 'three';
import { hash, inRing, WORLD_R } from './world.js';
import { Mesher, rgb } from './kit.js';

const IN = WORLD_R + 52, OUT = 1340; // the camera sees 1400 m
const inBeirut = (w) => w.lat > 33.88 && w.lat < 33.91 && w.lon > 35.48 && w.lon < 35.53;
// Beirut's north shore from west to east [lat, lon], simplified and drawn a little closer than it is, to stay in view.
const COAST = [[33.9000, 35.4700], [33.9010, 35.4790], [33.9022, 35.4880], [33.9010, 35.4935], [33.9010, 35.4978], [33.9042, 35.4984], [33.9046, 35.5062], [33.9024, 35.5068], [33.9020, 35.5200], [33.9034, 35.5290], [33.9030, 35.5420]];
const WALLS = { // same families as the real facades
  beirut: ['#d3c8b0', '#c9c1b1', '#beb39c', '#dedad0', '#d6cfc0', '#e2ddd2', '#cbbfa9', '#d3b27c', '#d8b98c', '#b9b2a4', '#c4a184', '#cda183', '#a99c86', '#bfa988'],
  town: ['#d8cdb8', '#c9b79c', '#b98f78', '#cfd2cc', '#c4a184', '#e0d9cb', '#dedad0', '#b9b2a4'],
};
const FLATS = 0, BANDS = 1, GLASS = 2, PLAIN = 3;

/** Smooth 1D noise, 0..1. */
const wave = (x, s) => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return hash(i * 131 + s) * (1 - k) + hash((i + 1) * 131 + s) * k; };

/** Pure layout: decides what stands where. Exported for tests. */
export function planHorizon(w) {
  const beirut = inBeirut(w), city = w.buildings.length > 500, boxes = [], trees = [];
  const coast = beirut ? COAST.map((p) => w.toLocal(...p)) : null;
  const shore = (x) => { for (let i = 1; i < coast.length; i++) if (x <= coast[i][0]) { const [a, b] = [coast[i - 1], coast[i]]; return a[1] + (b[1] - a[1]) * Math.max(0, (x - a[0]) / (b[0] - a[0] || 1)); } return coast.at(-1)[1]; };
  const land = (x, z, gap = 0) => !coast || z > shore(x) + gap;

  // Keep clear of everything that is mapped: buildings, roads and water that reach past the edge.
  const C = 40, taken = new Set(), mark = (x, z, r) => { for (let i = Math.floor((x - r) / C); i <= Math.floor((x + r) / C); i++) for (let j = Math.floor((z - r) / C); j <= Math.floor((z + r) / C); j++) { const k = i + ',' + j; if (!cells.has(k)) cells.set(k, []); cells.get(k).push([x, z, r]); taken.add(k); } }, cells = new Map();
  for (const b of w.buildings) for (let i = 0; i < b.pts.length; i++) { const p = b.pts[i], q = b.pts[(i + 1) % b.pts.length], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 12) || 1; for (let k = 0; k < n; k++) { const x = p[0] + (q[0] - p[0]) * k / n, z = p[1] + (q[1] - p[1]) * k / n; if (Math.hypot(x, z) > IN - 60) mark(x, z, 5); } }
  let cx = 0, sx = 0;
  for (const r of w.roads) for (let i = 1; i < r.pts.length; i++) {
    const p = r.pts[i - 1], q = r.pts[i], X = q[0] - p[0], Z = q[1] - p[1], len = Math.hypot(X, Z); if (len < 0.01) continue;
    if (r.drivable) { const a = Math.atan2(Z, X) * 4; cx += Math.cos(a) * len; sx += Math.sin(a) * len; }
    const n = Math.ceil(len / 8); for (let k = 0; k <= n; k++) { const x = p[0] + X * k / n, z = p[1] + Z * k / n; if (Math.hypot(x, z) > IN - 60 && Math.hypot(x, z) < OUT) mark(x, z, r.width / 2 + 2.5); }
  }
  const water = w.areas.filter((a) => a.kind === 'water' && a.area > 400);
  const free = (x, z, r) => {
    if (Math.hypot(x, z) - r < IN || !land(x, z, r + 14) || water.some((a) => inRing(x, z, a.pts))) return false;
    for (let i = Math.floor((x - r) / C); i <= Math.floor((x + r) / C); i++) for (let j = Math.floor((z - r) / C); j <= Math.floor((z + r) / C); j++) for (const c of cells.get(i + ',' + j) || []) if (Math.hypot(c[0] - x, c[1] - z) < r + c[2]) return false;
    return true;
  };
  const box = (x, y, z, sx_, sy, sz, turn, colour, look) => boxes.push({ x, y, z, w: sx_, h: sy, d: sz, turn, colour, look });

  if (city) {
    const turn = Math.atan2(sx, cx) / 4, cos = Math.cos(turn), sin = Math.sin(turn), BX = 66, BZ = 52, pal = beirut ? WALLS.beirut : WALLS.town;
    const known = w.buildings.filter((b) => b.area > 120 && b.minH < 2).map((b) => b.h).sort((a, b) => a - b), mid = known[known.length >> 1] || 9;
    for (let i = -22; i <= 22; i++) for (let j = -28; j <= 28; j++) {
      const id = (i + 60) * 997 + (j + 60) * 13, u0 = i * BX, v0 = j * BZ, X = u0 * cos - v0 * sin, Z = u0 * sin + v0 * cos, r = Math.hypot(X, Z);
      if (r < IN - 30 || r > OUT) continue;
      const yard = beirut && (Z < -640 || (X > 430 && Z < -330 - 0.1 * (X - 430))); // the port, north of the coast road: sheds and open quays
      const fill = yard ? (X < 260 ? 0.07 : r < 950 ? 0 : 0.2) : 1; // reclaimed land and the port are mostly open ground
      if (hash(id) > 0.93 * fill) continue;
      const near = r < 860, nx = near ? 3 : 2, nz = near ? 2 : 1, W = (BX - 10) / nx, D = (BZ - 9) / nz;
      for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) {
        const s = id * 7 + a * 3 + b, q = hash(s), q2 = hash(s + 5e5), q3 = hash(s + 9e5); if (q3 < 0.05) continue;
        const bw = W * (0.8 + q * 0.18), bd = D * (0.76 + q2 * 0.22), u = u0 + (a + 0.5) * W - BX / 2 + 5, v = v0 + (b + 0.5) * D - BZ / 2 + 4.5, x = u * cos - v * sin, z = u * sin + v * cos;
        if (!free(x, z, Math.min(bw, bd) / 2 + 1)) continue;
        let h = mid * (0.65 + q * 0.75), look = q2 < 0.62 ? BANDS : FLATS, col = pal[Math.floor(q3 * pal.length)];
        if (beirut) {
          if (yard) { h = 6 + q * 5; look = PLAIN; col = q2 < 0.5 ? '#c9c8c2' : '#b7ad98'; }
          else {
            h = 13 + q * 19;
            const tower = Z < -430 ? 0 : X < -560 && Z < 60 ? 0.09 : X > 420 ? 0.035 : 0.02; // hotel strip in the west, Achrafieh in the east
            if (q3 > 1 - tower) { h = 48 + q * 62; look = q2 < 0.35 ? GLASS : q2 < 0.8 ? BANDS : FLATS; col = q2 < 0.35 ? '#a9b3b6' : '#dedad0'; }
          }
        }
        const tall = h > 45, W2 = tall ? Math.min(bw, 24) : bw, D2 = tall ? Math.min(bd, 24) : bd;
        box(x, 0, z, W2, h, D2, turn, col, look);
        if (look !== PLAIN && q2 > 0.55 && r < 1000) box(x + (q - 0.5) * W2 * 0.4, h, z + (q3 - 0.5) * D2 * 0.4, W2 * 0.32, 3.1, D2 * 0.36, turn, col, PLAIN); // stair head and tanks
      }
    }
    if (beirut) { // container cranes, stacks and a ship in the harbour
      for (let k = 0; k < 5; k++) { const x = 620 + k * 95, z = shore(x) + 24, c = k % 2 ? '#8d5548' : '#5d7485'; for (const s of [-1, 1]) { box(x + s * 9, 0, z - 9, 1.6, 46, 1.6, 0, c, PLAIN); box(x + s * 9, 0, z + 12, 1.6, 46, 1.6, 0, c, PLAIN); } box(x, 44, z - 16, 5, 3, 92, 0, c, PLAIN); box(x, 47, z + 4, 2, 17, 2, 0, c, PLAIN); }
      for (let k = 0; k < 46; k++) { const q = hash(k + 71), x = 500 + (k % 23) * 25, z = shore(x) + 55 + (k > 22 ? 14 : 0); if (free(x, z, 8)) box(x, 0, z, 24, 2.6 * (1 + Math.floor(q * 5)), 9, 0, ['#8c3f30', '#35597a', '#b9b5aa', '#9a7436', '#4d6f5a'][Math.floor(q * 97) % 5], PLAIN); }
      const sz = shore(800) - 60; box(800, 0, sz, 170, 13, 24, 0, '#2b3f57', PLAIN); box(785, 13, sz, 130, 13, 22, 0, '#a08a70', PLAIN); box(872, 13, sz, 14, 26, 20, 0, '#e2e0da', PLAIN);
    }
  } else { // open country: a patchwork of fields with hedges, small woods and farmhouses
    const F = 118, crop = ['#6f7a3c', '#8a8548', '#a89a5c', '#5f7036', '#7d6a48', '#768445'];
    for (let i = -12; i <= 12; i++) for (let j = -12; j <= 12; j++) {
      const id = (i + 40) * 911 + (j + 40) * 17, q = hash(id), q2 = hash(id + 77), x = (i + (hash(j + 500) - 0.5) * 0.7) * F, z = j * F, r = Math.hypot(x, z); if (r > OUT || r < IN + 40) continue;
      if (free(x, z, F * 0.5)) box(x, 0, z, F - 7, 0.22, F - 7, 0, crop[Math.floor(q * 6)], PLAIN);
      const n = q2 < 0.25 ? 9 : 4; // a wood, or a few trees along the hedge
      for (let k = 0; k < n && trees.length < 640; k++) { const a = hash(id * 3 + k), b = hash(id * 5 + k), tx = x + (q2 < 0.25 ? (a - 0.5) * 46 : (a - 0.5) * F), tz = z + (q2 < 0.25 ? (b - 0.5) * 46 : F / 2); if (free(tx, tz, 5)) trees.push([tx, tz, 2.6 + b * 3.2]); }
      if (q > 0.8 && free(x + 20, z + 20, 12)) box(x + 20, 0, z + 20, 9 + q2 * 7, 4 + q2 * 3, 8, q2 * 3, WALLS.town[Math.floor(q2 * 8)], FLATS);
    }
  }
  return { boxes, trees, coast, beirut, city };
}

function blockMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, envMapIntensity: 0.9 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aLook; varying vec3 vP, vF, vS; varying vec2 vLook;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vP = position * vS; vF = normal; vLook = aLook;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vP, vF, vS; varying vec2 vLook; float gGlass = 0.0;
      float h21(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.3); return fract(p.x * p.y); }
      float bar(float x, float a, float b, float f) { return smoothstep(a - f, a + f, x) - smoothstep(b - f, b + f, x); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      if (vF.y > 0.5 && vLook.x < 2.5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.34, 0.31), 0.6) * (0.85 + 0.25 * h21(floor(vP.xz / 3.0) + vLook.y));
      else if (vLook.x < 2.5) {
        bool side = abs(vF.x) > 0.5; float wide = side ? vS.z : vS.x, n = max(1.0, floor(wide / 3.5 + 0.5)), rows = max(1.0, floor(vS.y / 3.2));
        vec2 c = vec2((side ? vP.z : vP.x) / wide * n + n * 0.5, vP.y / vS.y * rows), i = floor(c), q = fract(c), f = max(fwidth(c), vec2(1e-4));
        float r = h21(i + vLook.y * 91.0), far = smoothstep(0.3, 0.8, max(f.x, f.y)); vec2 g = min(f, vec2(0.35)) * 0.6;
        vec2 lo = vLook.x > 1.5 ? vec2(0.06, 0.1) : vLook.x > 0.5 ? vec2(0.16, 0.12) : vec2(0.3, 0.26), hi = vLook.x > 1.5 ? vec2(0.94, 0.94) : vLook.x > 0.5 ? vec2(0.84, 0.8) : vec2(0.7, 0.8);
        if (i.y < 0.5) { lo = vec2(0.1, 0.02); hi = vec2(0.9, 0.74); }
        float area = (hi.x - lo.x) * (hi.y - lo.y), win = mix(bar(q.x, lo.x, hi.x, g.x) * bar(q.y, lo.y, hi.y, g.y), area, far);
        vec3 wall = diffuseColor.rgb * (0.94 + 0.1 * h21(vec2(vLook.y * 37.0, floor(vP.y / 3.2)))), pane = r > 0.72 && vLook.x < 1.5 ? wall * 0.55 : vec3(0.05, 0.06, 0.07) + r * 0.05;
        if (vLook.x > 0.5 && vLook.x < 1.5 && i.y > 0.5) { // balcony: pale parapet, then the shade under the slab above
          float open = step(0.3, h21(vec2(i.x, vLook.y * 53.0))), rail = bar(q.y, 0.0, 0.3, g.y), under = bar(q.y, 0.3, 0.95, g.y);
          wall *= mix(1.0, 0.62, open * mix(under, 0.65, far)); win *= 1.0 - open * mix(rail, 0.3, far); wall = mix(wall, diffuseColor.rgb * 1.04, open * rail * (1.0 - far));
        }
        diffuseColor.rgb = mix(wall, pane, win); gGlass = win * (r > 0.72 ? 0.2 : 1.0);
      }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.18, gGlass);');
  };
  return m;
}

function blocks(scene, boxes) {
  const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0); g.setIndex([...g.index.array].filter((_, i) => i < 18 || i >= 24)); g.clearGroups(); // no underside
  const mat = blockMaterial(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), Z = new THREE.Vector3(), C = new THREE.Color();
  for (let quarter = 0; quarter < 4; quarter++) { // four sectors, so those behind the camera are skipped
    const list = boxes.filter((b) => Math.floor((Math.atan2(b.z, b.x) / Math.PI + 1) * 2) % 4 === quarter); if (!list.length) continue;
    const geo = g.clone(), look = new Float32Array(list.length * 2), mesh = new THREE.InstancedMesh(geo, mat, list.length); mesh.name = 'horizon';
    list.forEach((b, i) => { mesh.setMatrixAt(i, M.compose(P.set(b.x, b.y, b.z), Q.setFromAxisAngle(UP, -b.turn), Z.set(b.w, b.h, b.d))); mesh.setColorAt(i, C.set(b.colour)); look[i * 2] = b.look; look[i * 2 + 1] = hash(i * 31 + quarter); });
    geo.setAttribute('aLook', new THREE.InstancedBufferAttribute(look, 2)); mesh.computeBoundingSphere(); scene.add(mesh);
  }
}

function sea(scene, coast) {
  const p = [], N = -3000; for (let i = 1; i < coast.length; i++) { const [a, b] = [coast[i - 1], coast[i]]; p.push(a[0], 0, a[1], b[0], 0, b[1], b[0], 0, N, a[0], 0, a[1], b[0], 0, N, a[0], 0, N); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  const time = { value: 0 }, m = new THREE.MeshStandardMaterial({ color: 0x0d3a50, roughness: 0.22, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -40 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float uT;')
      .replace('#include <normal_fragment_maps>', `vec2 q = vW.xz; float d = length(vViewPosition), calm = 1.0 / (1.0 + d * 0.004);
        vec2 sl = vec2(cos(q.x * .31 + q.y * .12 + uT) + .7 * cos(q.x * .83 - q.y * .47 + uT * 1.7), cos(q.y * .37 - q.x * .09 + uT * 1.1) + .7 * cos(q.y * .91 + q.x * .52 + uT * 1.9));
        normal = normalize((viewMatrix * vec4(sl.x * .07 * calm, 1.0, sl.y * .07 * calm, 0.0)).xyz);`);
  };
  const mesh = new THREE.Mesh(g, m); mesh.position.y = 0.12; mesh.name = 'sea'; mesh.onBeforeRender = () => { time.value = performance.now() / 1000 % 3600; }; scene.add(mesh);
}

/** Layered ridges drawn right after the sky, so everything else covers them. They stay at a fixed distance from the camera. */
function ridges(scene, beirut) {
  // Layer: distance, highest angle in degrees, colour (radiance, before haze), how jagged, noise seed.
  const layers = beirut ? [[1330, 8.2, [0.20, 0.27, 0.40], 1, 5], [1000, 6, [0.13, 0.19, 0.24], 1.7, 47], [760, 3.2, [0.12, 0.16, 0.13], 2.6, 91]]
    : [[1280, 4.6, [0.16, 0.24, 0.30], 1, 5], [900, 3, [0.10, 0.17, 0.09], 1.8, 47]];
  const q = new Mesher(), N = 180;
  for (const [R, top, col, jag, seed] of layers) {
    const at = (i) => { // compass bearing: 0 north, 90 east
      const b = i / N * 360, a = b * Math.PI / 180, env = beirut ? THREE.MathUtils.smoothstep(b, 28, 78) * (1 - 0.62 * THREE.MathUtils.smoothstep(b, 135, 200)) * (1 - THREE.MathUtils.smoothstep(b, 185, 232)) : 0.75;
      const loop = Math.min(1, i / 8, (N - i) / 8), n = (wave(b / 26 * jag, seed) * 0.52 + wave(b / 9 * jag, seed + 7) * 0.3 + wave(b / 3.4 * jag, seed + 13) * 0.18) * loop + 0.5 * (1 - loop);
      return [Math.sin(a) * R, Math.tan(top * env * (0.5 + 0.62 * n) * Math.PI / 180) * R, -Math.cos(a) * R, n];
    };
    for (let i = 0; i < N; i++) {
      const a = at(i), b = at(i + 1); if (a[1] < 0.5 && b[1] < 0.5) continue;
      const lit = 1 + (a[1] - b[1]) / R * 9, c = col.map((v) => v * Math.max(0.75, Math.min(1.3, lit))), A = [a[0], -40, a[2]], B = [b[0], -40, b[2]], n = [-a[0] / R, 0, -a[2] / R];
      q.tri(A, B, [b[0], b[1], b[2]], n, c); q.tri(A, [b[0], b[1], b[2]], [a[0], a[1], a[2]], n, c);
    }
  }
  const mesh = q.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
  mesh.renderOrder = -9; mesh.frustumCulled = false; mesh.name = 'ridges';
  mesh.onBeforeRender = (r, s, cam) => { mesh.position.set(cam.position.x, 0, cam.position.z); mesh.updateMatrixWorld(); mesh.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, mesh.matrixWorld); };
  scene.add(mesh);
}

export function buildHorizon(scene, w) {
  const plan = planHorizon(w);
  blocks(scene, plan.boxes); ridges(scene, plan.beirut); if (plan.coast) sea(scene, plan.coast);
  if (plan.trees.length) {
    const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; // a lumpy crown that reaches the ground, like a hedge tree
    for (let i = 0; i < p.count; i++) { const k = 0.78 + 0.42 * hash(Math.round(p.getX(i) * 50) * 7 + Math.round(p.getY(i) * 50) * 131 + Math.round(p.getZ(i) * 50) * 977); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
    g.computeVertexNormals();
    const t = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0x5c7038, roughness: 1, envMapIntensity: 0.7 }), plan.trees.length), M = new THREE.Matrix4(), C = new THREE.Color(), E = new THREE.Euler();
    plan.trees.forEach(([x, z, r], i) => { const q = hash(i + 33); t.setMatrixAt(i, M.makeRotationFromEuler(E.set(0, q * 6, 0)).scale(new THREE.Vector3(r * (0.8 + q * 0.5), r * 1.15, r)).setPosition(x, r * 0.8, z)); t.setColorAt(i, C.setScalar(0.75 + q * 0.6)); }); t.computeBoundingSphere(); scene.add(t);
  }
}
