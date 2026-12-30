// One sheet of water to the horizon at y = 0. Colour, foam and where it stops come from the picture made in sea-shore.js.
import * as THREE from 'three';
import { LITE } from '../device.js';
import { SUN_DIR, vec } from '../sky.js';
import { here } from '../cities/here.js';
import { shore as looks, look } from '../cities/gulf.js';

const time = { value: 0 }, tick = () => { time.value = performance.now() / 1000 % 3600; };
/** Soft noise that repeats every 128 points: red and green are slopes, blue is the height itself. */
function noise() {
  const N = 128, h = new Float32Array(N * N), px = new Uint8Array(N * N * 4); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (const [n, amp] of [[8, 1], [16, 0.6], [32, 0.34], [64, 0.18]]) { const g = Array.from({ length: n * n }, r), f = (t) => t * t * (3 - 2 * t); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i / N * n, v = j / N * n, a = u | 0, b = v | 0, x = f(u - a), y = f(v - b), G = (p, q) => g[(q % n) * n + p % n]; h[j * N + i] += amp * ((G(a, b) * (1 - x) + G(a + 1, b) * x) * (1 - y) + (G(a, b + 1) * (1 - x) + G(a + 1, b + 1) * x) * y); } }
  const at = (i, j) => h[((j + N) % N) * N + (i + N) % N]; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = (j * N + i) * 4, c = (v) => Math.max(0, Math.min(255, Math.round(v))); px[k] = c(128 + (at(i + 1, j) - at(i - 1, j)) * 260); px[k + 1] = c(128 + (at(i, j + 1) - at(i, j - 1)) * 260); px[k + 2] = c(at(i, j) / 2.12 * 255); px[k + 3] = 255; }
  const t = new THREE.DataTexture(px, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
const HEAD = /* glsl */`#include <common>
  varying vec3 vW; uniform sampler2D tN; uniform float uT; float gFoam = 0.0, gLand = 0.0; vec3 gN = vec3(0.0, 1.0, 0.0);
  vec2 slope(vec2 p) { return (texture2D(tN, p / 97.0 + uT * vec2(.0065, .004)).rg + texture2D(tN, p.yx / 31.0 - uT * vec2(.011, -.007)).rg + .7 * texture2D(tN, p / 9.0 + uT * vec2(.03, .021)).rg) / 1.35 - 1.0; }`;
const RIPPLE = (k) => `{ vec2 sl = slope(vW.xz) * ${k}; gN = normalize(vec3(-sl.x, 1.0, -sl.y)); normal = normalize((viewMatrix * vec4(gN, 0.0)).xyz); }`;
// The city's environment picture shows the street the player stands in, which has no place on the open sea: mirror the plain sky instead.
// Elsewhere than in Beirut the horizon has the colour of the city's own haze, and only `water.mirror` of the sky is seen: from eye level small waves show much of the water itself.
const SKY = () => (here.place.core ? CALM() : /* glsl */`{ vec3 V = normalize(vW - cameraPosition), R = reflect(V, gN), up = normalize(vec3(R.x, abs(R.y) + .04, R.z)); float flat_ = 1.0 - clamp(dot(-V, gN), 0.0, 1.0), F = (.02 + .98 * pow(flat_, 5.0)) * ${(looks().water.mirror ?? 0.55).toFixed(3)} * (1.0 - gFoam) * (1.0 - gLand);
  vec3 sky = vec3(.60, .76, .95);
  #ifdef USE_FOG
    sky = hazeColor(up);
  #endif
  sky = mix(sky, vec3(.09, .24, .62), sqrt(up.y)); float body = 1.0 - ${(looks().water.dim ?? 0.75).toFixed(3)} * flat_ * flat_ * (1.0 - gLand) * (1.0 - gFoam); // seen at a low angle, little of the light in the water comes out again
  outgoingLight = (outgoingLight * (1.0 - F) + diffuseColor.rgb * vec3(.42, .55, .72) * (1.0 - .6 * gLand)) * body + sky * F; }
  #include <opaque_fragment>`);
const CALM = () => /* glsl */`{ vec3 V = normalize(vW - cameraPosition), R = reflect(V, gN); float el = clamp(abs(R.y), 0.0, 1.0), sun = max(dot(normalize(vec3(R.x, el, R.z)), ${vec(SUN_DIR)}), 0.0), F = (.02 + .98 * pow(1.0 - clamp(dot(-V, gN), 0.0, 1.0), 5.0)) * (1.0 - .35 * smoothstep(100.0, 1500.0, length(vViewPosition))) * (1.0 - gFoam);
  vec3 sky = mix(vec3(.50, .74, 1.06), vec3(.09, .24, .62), sqrt(el)); sky = mix(sky, vec3(1.6, 1.3, .98), .6 * pow(sun, 7.0)); outgoingLight = outgoingLight * (1.0 - F) + diffuseColor.rgb * vec3(.42, .55, .72) + sky * F; }
  #include <opaque_fragment>`;
const hook = (m, tN, key, more) => // three.js would share one shader between all of these without the key
  { m.onBeforeCompile = (s) => { s.uniforms.uT = time; s.uniforms.tN = { value: tN }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;'); more(s); }; m.customProgramCacheKey = () => key; return m; };

export let tN = null;
export function materials() {
  tN ||= noise();
  return { pool: hook(new THREE.MeshStandardMaterial({ color: looks().water.pool, roughness: 0.12, envMapIntensity: 0, side: THREE.DoubleSide }), tN, 'pool', (s) => { s.fragmentShader = s.fragmentShader.replace('#include <common>', HEAD).replace('#include <normal_fragment_maps>', RIPPLE('0.05')).replace('#include <opaque_fragment>', SKY()); }) };
}
/** Limestone: the grain, pits and stains that the triangles are too coarse for. */
export const stone = () => hook(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }), tN, 'stone', (s) => {
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform sampler2D tN; vec3 gR;')
    .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 a = vW.xz + vW.y * vec2(.7, .45); vec4 n1 = texture2D(tN, a / 11.0), n2 = texture2D(tN, a.yx / 2.7), n3 = texture2D(tN, vec2((vW.x + vW.z) / 60.0, vW.y / 7.0)); gR = vec3(n2.rg + n1.rg - 1.0, 0.0);
      diffuseColor.rgb *= (.62 + .5 * n1.b + .34 * n2.b) * (.86 + .28 * n3.b) * mix(.5, 1.0, smoothstep(.15, 1.1, vW.y + n1.b * .6)); // dark and wet at the waterline`)
    .replace('#include <normal_fragment_maps>', `normal = normalize(normal + (viewMatrix * vec4(gR.x, 0.0, gR.y, 0.0)).xyz * 0.75);`);
});
export { tick };

/**
 * What lies beyond the map, for cities without a hand-made centre: a picture of the distance to the shore (128 = the edge, 2 steps a metre, less than that is land). The map takes its middle half, and the
 * outer quarters reach to the horizon, ever coarser. Each side goes on as most of its edge is, or as `water.beyond` says: { n: 'sea', e: 'sea', s: 'land', w: 'land' }.
 */
const N = 256, FAR = 800;
export function beyond(c, q, sides = {}) {
  const px = new Uint8Array(N * N), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), bit = (i, j) => { const k = j * c.sw + i; return c.seaBits[k >> 3] >> (k & 7) & 1; };
  const strip = (n, f) => { const a = [0]; for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < 8; k++) s += f(i, k); a.push(a[i] + s / 8); } return (at, r) => { const i = at / c.sea, lo = Math.floor(clamp(i - r / c.sea, 0, n - 1)), hi = Math.ceil(clamp(i + r / c.sea, lo + 1, n)); return (a[hi] - a[lo]) / (hi - lo); }; }; // share of sea along one side, 48 m deep
  const S = { n: strip(c.sw, (i, k) => bit(i, k)), s: strip(c.sw, (i, k) => bit(i, c.sd - 1 - k)), w: strip(c.sd, (j, k) => bit(k, j)), e: strip(c.sd, (j, k) => bit(c.sw - 1 - k, j)) };
  const out = (n) => { const t = (n + 0.5) / N; return t < 0.25 ? [0, -FAR * (1 - 4 * t) / (4 * t)] : t > 0.75 ? [1, FAR * (4 * t - 3) / (4 - 4 * t)] : [t * 2 - 0.5, 0]; }; // where on the map, metres beyond it
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const [u, x] = out(i), [v, z] = out(j), X = Math.abs(x), Z = Math.abs(z), far = Math.hypot(x, z), near = q.px[(clamp(Math.floor(v * q.H), 0, q.H - 1) * q.W + clamp(Math.floor(u * q.W), 0, q.W - 1)) * 2] - 128; let d = near;
    if (far) { const side = (k, at) => (sides[k] ? (sides[k] === 'sea' ? 1 : 0) : S[k](at, 60 + far * 0.6)), a = X && side(x < 0 ? 'w' : 'e', v * q.h), b = Z && side(z < 0 ? 'n' : 's', u * q.w), k = X / (X + Z), m = k * k * (3 - 2 * k), t = Math.min(1, far / 250); d = near + (clamp(((a * m + b * (1 - m)) * 2 - 1) * 240, -127, 127) - near) * t * t * (3 - 2 * t); }
    px[j * N + i] = clamp(Math.round(128 + d), 0, 255);
  }
  return px;
}
const picture = (px, w, h, format) => { const t = new THREE.DataTexture(px, w, h, format); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };

export function sheet(shore, core) {
  const q = shore.map(), w = looks().water, rgb = (a) => `vec3(${a.map((n) => n.toFixed(4))})`, tD = new THREE.DataTexture(q.px, q.W, q.H, THREE.RGFormat); tD.minFilter = tD.magFilter = THREE.LinearFilter; tD.unpackAlignment = 1; tD.needsUpdate = true;
  const own = !here.place.core, v2 = (a, b) => `vec2(${a.toFixed(1)}, ${b.toFixed(1)})`, tB = own && picture(beyond(shore.wide.city, q, w.beyond), N, N, THREE.RedFormat), hex = (c) => rgb(new THREE.Color(c).toArray());
  const OUT = !own ? '' : `
        vec2 out2 = max(max(${v2(q.x0, q.z0)} - vW.xz, vW.xz - ${v2(q.x0 + q.w, q.z0 + q.h)}), 0.0); // metres beyond the map
        if (out2.x + out2.y > 0.0) {
          vec2 e = out2 / (out2 + ${FAR.toFixed(1)}) * .25, m = clamp((vW.xz - ${v2(q.x0, q.z0)}) / ${v2(q.w, q.h)}, 0.0, 1.0) * .5 + .25; q = vec2(texture2D(tB, m + sign(m - .5) * e).r, .5);
          gLand = 1.0 - smoothstep(-2.0, 1.0, q.r * 127.5 - 64.0);
        }`;
  const others = (own && w.others) || [], KINDS = others.map((o) => `{ vec2 b = max(${v2(o.box[0], o.box[2])} - vW.xz, vW.xz - ${v2(o.box[1], o.box[3])}); float k = 1.0 - smoothstep(-15.0, 15.0, max(b.x, b.y)); cDeep = mix(cDeep, ${hex(o.deep || w.deep)}, k); cShallow = mix(cShallow, ${rgb(o.shallow || w.shallow)}, k); }`).join('\n        ');
  const g = new THREE.PlaneGeometry(34000, 34000, 8, 8).rotateX(-Math.PI / 2).translate(w.middle[0], 0, w.middle[1]), m = hook(new THREE.MeshStandardMaterial({ color: w.deep, roughness: 0.16, envMapIntensity: 0 }), tN, 'sea ' + here.place.id, (s) => {
    s.uniforms.tD = { value: tD }; if (own) s.uniforms.tB = { value: tB };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', HEAD + '\nuniform sampler2D tD;' + (own ? ' uniform sampler2D tB;' : ''))
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (max(abs(vW.x), abs(vW.z)) < ${core.toFixed(1)}) discard; // downtown draws its own basins
        vec2 q = texture2D(tD, (vW.xz - vec2(${q.x0.toFixed(1)}, ${q.z0.toFixed(1)})) / vec2(${q.w.toFixed(1)}, ${q.h.toFixed(1)})).rg;${OUT} float sand = smoothstep(.55, .95, q.g), open = smoothstep(.1, .35, q.g), d = q.r * 127.5 - 64.0;
        if (d < -6.0 * max(sand, open)${own ? ' && gLand <= 0.0' : ''}) discard; d -= 15.0 * sand; // sand runs on a little beyond the mapped line
        float n = texture2D(tN, vW.xz / 23.0 + uT * .004).b, big = texture2D(tN, vW.xz / 260.0).b;
        float deep = 1.0 - exp(-max(d, 0.0) / mix(${w.clear[0].toFixed(1)}, ${w.clear[1].toFixed(1)}, sand)); // clear green-blue over the shallows${here.place.core ? '' : '\n        deep = mix(deep, 1.0, smoothstep(24.0, 46.0, d)); // the map of the shore ends 60 m out: without this wide shallows would stop at a jagged line'}
        ${own ? `vec3 cDeep = diffuseColor.rgb, cShallow = ${rgb(w.shallow)};\n        ${KINDS}\n        diffuseColor.rgb = mix(mix(cShallow, ${rgb(w.sandy)}, sand), cDeep * (.82 + .36 * big), deep);` : `diffuseColor.rgb = mix(mix(${rgb(w.shallow)}, ${rgb(w.sandy)}, sand), diffuseColor.rgb * (.82 + .36 * big), deep);`}
        float far = smoothstep(250.0, 900.0, length(vViewPosition)), swell = sin(d * .55 + uT * .55 + n * 7.0), wash = 1.0 - smoothstep(0.6, mix(3.2, 6.5, sand) + 1.6 * swell, d + (n - .5) * 4.0);
        float crest = smoothstep(.80, 1.0, sin(d * .30 + uT * .42 + n * 5.0)) * (1.0 - smoothstep(9.0, 34.0, d)) * smoothstep(.42, .62, n) * open;
        gFoam = clamp(wash * mix(.12, .8, open) + crest * .55, 0.0, 1.0) * ${w.surf.toFixed(3)} * (1.0 - .6 * far) * smoothstep(.22, .5, texture2D(tN, vW.xz / 5.0 - uT * .012).b + .25 * wash);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.80, .84, .84), gFoam);${own ? `\n        diffuseColor.rgb = mix(diffuseColor.rgb, ${hex(look().far?.land || '#b9a888')} * (.8 + .4 * big), gLand); gFoam *= 1.0 - gLand;` : ''}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(.13, .34, smoothstep(60.0, 1500.0, length(vViewPosition))), .9, gFoam);' + (own ? ' roughnessFactor = mix(roughnessFactor, 1.0, gLand);' : '')) // small waves far away turn into roughness
      .replace('#include <normal_fragment_maps>', RIPPLE(`(${w.waves.toFixed(3)} * (1.0 - .55 * smoothstep(40.0, 900.0, length(vViewPosition))))`)).replace('#include <opaque_fragment>', SKY());
  });
  const o = new THREE.Mesh(g, m); o.name = 'sea'; o.receiveShadow = !LITE; o.renderOrder = 1; o.matrixAutoUpdate = false; o.frustumCulled = false; o.onBeforeRender = tick; return o; // drawn after the city, which hides most of it
}
