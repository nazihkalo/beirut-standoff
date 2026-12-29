// Mount Lebanon and the coast beyond the map. The crest line follows the real summits (rounded positions and heights); the spurs and valleys between are invented.
// It is drawn at a twelfth of its size around the camera, right after the sky, so everything else covers it, yet it stands exactly where the mountains stand.
import * as THREE from 'three';
import { SUN_DIR, SUN_COLOR, SUN_POWER } from '../sky.js';
import { hash } from '../world.js';

const K = 12, TALL = 1.35 /* a wide lens makes mountains look small: a little help */, LAT = 33.8953, LON = 35.506, at = (lat, lon) => [(lon - LON) * 92300, -(lat - LAT) * 110900];
// Crest from north to south: Makmel, Mnaitra, Sannine, Knaisse, the Damascus road pass, Barouk, Niha.
const CREST = [[34.30, 36.12, 3050], [34.12, 35.93, 2700], [33.95, 35.87, 2620], [33.86, 35.81, 2080], [33.81, 35.77, 1560], [33.70, 35.70, 1940], [33.58, 35.65, 1800], [33.45, 35.60, 1200]].map(([a, b, h]) => [...at(a, b), h]);
const SHORE = [[34.25, 35.655], [34.12, 35.645], [34.0, 35.645], [33.975, 35.615], [33.94, 35.59], [33.915, 35.582], [33.90, 35.56], [33.86, 35.50], [33.79, 35.475], [33.73, 35.45], [33.56, 35.38], [33.45, 35.30]].map((p) => at(...p));
const along = (line, z, k) => { if (z <= line[0][1]) return line[0][k]; for (let i = 1; i < line.length; i++) if (z <= line[i][1]) { const a = line[i - 1], b = line[i], t = (z - a[1]) / (b[1] - a[1]), s = k ? t * t * (3 - 2 * t) : t; return a[k] + (b[k] - a[k]) * s; } return line.at(-1)[k]; };
const noise = (x, z, s) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), q = (a, b) => hash((i + a) * 7919 + (j + b) * 104729 + s); return (q(0, 0) * (1 - u) + q(1, 0) * u) * (1 - v) + (q(0, 1) * (1 - u) + q(1, 1) * u) * v; };
const ridged = (x, z, s) => 1 - Math.abs(noise(x, z, s) * 2 - 1);
const ease = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
export function height(x, z) {
  const x0 = along(SHORE, z, 0), x1 = along(CREST, z, 0), top = along(CREST, z, 2), t = (x - x0) / (x1 - x0); if (t <= 0) return Math.max(-60, (x - x0) / 30); // under the sea: cut away along the zero line
  const body = t < 1 ? Math.pow(t, 0.82) : Math.max(0.35, 1 - (t - 1) * 2.2), rough = Math.min(1, t * 5), u = x + noise(x / 5000, z / 5000, 41) * 3500, v = z + noise(x / 5000, z / 5000, 57) * 3500, spur = ridged(u / 8200, v / 5600, 3) * 0.5 + ridged(u / 3100, v / 2700, 11) * 0.32 + noise(u / 1300, v / 1300, 23) * 0.18;
  return Math.min((x - x0) / 30, 12) + top * body * (1 - rough * 0.55 * (1 - spur) * (1.25 - 0.75 * Math.min(1, t))) * (0.3 + 0.7 * ease((x - 3800) / 6500)); // the hills right behind the last mapped streets are low
}

/** Clear winter air for things that are drawn beyond the streets: the haze of render.js, without the wall that hides everything after 1.1 km. */
export function clearAir(s) { s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', THREE.ShaderChunk.fog_fragment.replace('pow(hazeF, 6.0)', '(pow(hazeD / 6500.0, 3.0) + hazeD / 24000.0)')); }

export function buildRidge(scene) {
  const X0 = -13000, X1 = 60000, Z0 = -46000, Z1 = 46000, xs = [], zs = []; for (let x = X0; x < X1; x += 300 + Math.max(0, x) * 0.014) xs.push(x); for (let z = Z0; z < Z1; z += 300 + Math.abs(z - 3000) * 0.016) zs.push(z);
  const W = xs.length, H = zs.length, h = new Float32Array(W * H), p = new Float32Array(W * H * 3), c = new Float32Array(W * H * 3), idx = [], n = new THREE.Vector3(), col = new THREE.Color(), wood = new THREE.Color('#5a6340'), rock = new THREE.Color('#a3957c'), snow = new THREE.Color('#f2f4f8');
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) h[j * W + i] = height(xs[i], zs[j]);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, l = Math.max(0, i - 1), r = Math.min(W - 1, i + 1), u = Math.max(0, j - 1), d = Math.min(H - 1, j + 1); n.set((h[j * W + l] - h[j * W + r]) / (xs[r] - xs[l]), 1, (h[u * W + i] - h[d * W + i]) / (zs[d] - zs[u])).normalize();
    const y = h[k], q = hash(k * 31 + 7), S = THREE.MathUtils.smoothstep; col.copy(wood).lerp(rock, S(y, 700, 1700) * 0.8 + q * 0.2); col.lerp(snow, S(y + (q - 0.5) * 300, 1950, 2350) * 0.9); // snow lies on the high ground in December
    const sun = Math.max(0, n.dot(SUN_DIR)) * SUN_POWER / Math.PI; p.set([xs[i] / K, y * TALL / K, zs[j] / K], k * 3); c.set([col.r * (SUN_COLOR.r * sun * 0.75 + 0.36), col.g * (SUN_COLOR.g * sun * 0.75 + 0.5), col.b * (SUN_COLOR.b * sun * 0.75 + 0.8)], k * 3);
  }
  for (let i = W - 2; i >= 0; i--) for (let j = 0; j < H - 1; j++) { const a = j * W + i, b = a + 1, e = a + W, f = e + 1; if (Math.max(h[a], h[b], h[e], h[f]) > 0) idx.push(b, a, f, f, a, e); } // from the far side towards the city: later pieces cover earlier ones
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(idx);
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => { // Metn and Aley are built over up to a thousand metres: pale patches
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvP = position * ${K}.0;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP; float h21(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.3); return fract(p.x * p.y); }
      float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + 1.0), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      if (vP.y < 0.0) discard;
      { float t = soft(vP.xz / 1400.0) * 0.6 + soft(vP.xz / 420.0) * 0.4, dense = smoothstep(0.38, 0.62, t) * (1.0 - smoothstep(700.0, 1500.0, vP.y)), house = dense * smoothstep(0.35, 0.75, soft(vP.xz / 90.0) * 0.6 + soft(vP.xz / 37.0) * 0.4); diffuseColor.rgb *= 0.75 + 0.5 * soft(vP.xz / 230.0); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.80, 0.62), house * 0.5); }`).replace('#include <fog_fragment>', `#ifdef USE_FOG
    float D = length(vHaze) * ${K}.0, up = max(vHaze.y * ${K}.0, 0.0); gl_FragColor.rgb = mix(gl_FragColor.rgb, hazeColor(normalize(vHaze)), 1.0 - exp(-D / 15000.0 - 0.5 * exp(-up / 300.0)));
  #endif`); }; m.customProgramCacheKey = () => 'far ridge';
  const o = new THREE.Mesh(g, m); o.name = 'far ridge'; o.renderOrder = -9; o.frustumCulled = false; o.matrixAutoUpdate = false;
  o.onBeforeRender = (r, s, cam) => { const e = cam.matrixWorld.elements, f = 1 - 1 / K; o.matrixWorld.makeTranslation(e[12] * f, e[13] * f, e[14] * f); o.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, o.matrixWorld); };
  scene.add(o); return o;
}
