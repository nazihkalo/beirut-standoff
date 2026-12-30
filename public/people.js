// People: skinned bodies in 13 outfits (baked from CC0 parts, see assets/actors/CREDITS.md), posed by blending recorded motion.
import * as THREE from 'three';
import { asset, handOver, LITE, once } from './device.js';
import { grab } from './grab.js';
import { unpack } from './pack.js';
import { SUN_DIR } from './sky.js';
import { robe, ROBES } from './people-robes.js';
import { onCity } from './cities/here.js';
import { streets } from './cities/gulf.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)], damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), clamp = THREE.MathUtils.clamp;
const SKIN = [0xf2e6da, 0xeadac9, 0xdcc6b0, 0xc8ab91], HAIR = [0x2a211c, 0x1d1815, 0x3a2a20, 0x4a382b], WHITE = 0xffffff;
const TOP = [0xd8d4ca, 0x34373c, 0x7f8b93, 0x47586c, 0x66705a, 0x7d4a42, 0xb3a58c, 0x9aa9b5, 0x55525a], JEAN = [WHITE, 0xc4c4c4, 0x9a9a9e, 0xd8cfc0], VEIL = [0x2a2a2e, 0xcfc4b4, 0x66707a, 0x8f776d, 0x9fb0bd, 0x4a544c], GOWN = [0x1b1b1f, 0x26282e, 0x3a3036];
const HAIR_F = [0x2a211c, 0x1d1815, 0x3a2a20, 0x5a4030, 0x6e5138, 0x7a5f45], GREY = [0x6b6864, 0x8d8a85, 0xb0ada8], SKIRT = [WHITE, 0xc9b9a4, 0x8a8f9c];
const PLAIN = 0x9c9c9c, BASE = [PLAIN, PLAIN, 0x8790b4, 0xb09a84, 0x8fa08a, 0xc4c4c8], STRIPE = [0xc9ccd2, 0x6f8fb8, 0xb58f4a, 0xa8505a, 0x7fa08a, 0xe0d8c8];
let bag = []; onCity(() => { bag = []; });
/** Outfits made from the bodies above by colour, headgear and cut. The city's streets.people.outfits adds to them or changes them. from: a look, or robe_ghutra, robe_cap, robe_bare (people-robes.js); gown, scarf, top, legs, hair: colours to draw from; red: checks on the ghutra; suit 4: work clothes in one plain colour. */
export const OUTFITS = {
  kandura: { from: 'robe_ghutra', gown: [0xe9e8e4, 0xe9e8e4, 0xe4e1d8, 0xdfe1e2], scarf: [0xe6e5e1], beard: [0.8, 1, 1.4] }, kandura_red: { from: 'robe_ghutra', gown: [0xe9e8e4, 0xe4e1d8], red: true, beard: [0.8, 1, 1.4] }, kandura_old: { from: 'robe_ghutra', gown: [0xe4e1d8, 0xd9d2c2], scarf: [0xe2e0da], hair: [0x8d8a85, 0xb0ada8], beard: [1.2, 1.6] },
  kandura_cap: { from: 'robe_cap', gown: [0xe9e8e4, 0xd8cdb6, 0xb9b4a8, 0x8e8f8c], scarf: [0xe6e4dd] }, kameez: { from: 'robe_bare', gown: [0x9aa7a8, 0xb7a98d, 0x7c8794, 0x8a7f6c, 0xc9c3b4, 0x6d7a70] },
  worker: { from: 'long', suit: 4, both: [0x24407a, 0x24407a, 0x4a5058, 0x6b7076, 0x39527a] }, worker2: { from: 'tee2', suit: 4, top: [0xc85a14, 0xa9b21c, 0x2d5c86], legs: [0x2a3444, 0x3b4048] },
};
const made = (name) => { const o = { ...OUTFITS[name], ...streets().people.outfits?.[name] }, robes = /^robe_(\w+)/.exec(o.from), base = !robes ? LOOKS[o.from] : LOOKS[o.from] ||= { ...robe(robes[1], LOOKS.white, LOOKS.abaya), name: o.from, robe: robes[1] }; return { L: base, o }; };
/** Every outfit comes up once before any repeats, so neighbours differ. */
const nextLook = () => { if (!bag.length) bag = (streets().people.bag || streets().people.looks).map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((v) => v[1]); return bag.pop(); };
const J_LAYERS = 20, J_NLAYERS = 9; // pictures per file, known beforehand so that everything downloads at once
let D = null, LOOKS = {}, CLIPS = {}, maps = null;

/** Tiling cloth height map: soft folds plus a fine weave. */
function clothMap() {
  const n = 256, d = new Uint8Array(n * n * 4), T = Math.PI * 2 / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x * T, v = y * T, w = Math.sin(u * 2 + 1.3 * Math.sin(v)) * 0.9 + Math.sin(v * 3 + 1.7 * Math.sin(u + 1)) * 0.6, f = Math.pow(0.5 + 0.5 * Math.sin(v * 2 + 1.6 * Math.sin(u) + w), 2) * 0.6 + (0.5 + 0.5 * Math.sin(u * 3 + v + w)) * 0.4;
    const i = (y * n + x) * 4; d[i] = f * 255; d[i + 1] = 128 + 60 * Math.sin(u * 64) * Math.sin(v * 64) + (Math.random() - 0.5) * 60; d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

/** Cut an image of square tiles (4 across) into the layers of an array texture. */
async function layers(url, count, colour) {
  const im = await createImageBitmap(await grab(url, 'blob'), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), n = im.width / 4, c = new OffscreenCanvas(n, n), q = c.getContext('2d', { willReadFrequently: true }), out = new Uint8Array(n * n * 4 * count);
  for (let i = 0; i < count; i++) { q.clearRect(0, 0, n, n); q.drawImage(im, -(i % 4) * n, -Math.floor(i / 4) * n); out.set(q.getImageData(0, 0, n, n).data, i * n * n * 4); }
  const t = new THREE.DataArrayTexture(out, n, n, count); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; if (colour) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; im.close(); return handOver(t);
}

export const preload = once(async () => {
  const at = (f) => new URL(asset('./assets/actors/' + f), import.meta.url), file = LITE ? 'people-s' : 'people'; // phones get lighter bodies, see tools/people/phone.mjs
  const [J, bin, colour, bump] = await Promise.all([grab(at(file + '.json'), 'json'), grab(at(file + '.bin'), 'arrayBuffer'), layers(at('people_c.webp'), J_LAYERS, true), layers(at('people_n.webp'), J_NLAYERS, false)]);
  const arr = ([o, n, t, wide, bytes, kind, span]) => {
    if (t !== 'p') return raw(o, n, t); const a = unpack(new Uint8Array(bin, o, n * bytes), wide, bytes);
    return kind === 's' ? new Int8Array(a.buffer) : kind === 'uv' ? a.map((v) => v / 4095 * 65535 + 0.5) : kind ? Float32Array.from(a, (v, i) => kind[i % 3] + v * span) : a;
  };
  const raw = (o, n, t) => new { f: Float32Array, b: Uint8Array, h: Uint16Array, s: Int8Array, w: Int16Array }[t](bin, o, n), KIND = { position: [3, false], normal: [4, true], uv: [2, true], slot: [4, false], skinIndex: [4, false], skinWeight: [4, true] };
  for (const l of J.looks) {
    const M = [], Q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1); l.skeleton.forEach((b, i) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(b[0], b[1], b[2]), Q.set(b[3], b[4], b[5], b[6]).normalize(), one); if (J.parents[i] >= 0) m.premultiply(M[J.parents[i]]); M.push(m); });
    const A = {}; for (const k in KIND) A[k] = new THREE.BufferAttribute(arr(l.arr[k]), ...KIND[k]);
    LOOKS[l.name] = { ...l, inv: M.map((m) => m.invert()), leg: l.dims.hip / J.legRest, geo: l.lods.map((ix) => { const g = new THREE.BufferGeometry(); for (const k in A) g.setAttribute(k, A[k]); g.setIndex(new THREE.BufferAttribute(arr(ix), 1)); return g; }) };
  }
  for (const k in J.clips) CLIPS[k] = { ...J.clips[k], q: arr(J.clips[k].q), t: arr(J.clips[k].t) };
  maps = { colour, bump, cloth: clothMap() }; D = J;
});

// Part numbers in the data: 0 skin, 1 tinted top, 2 trousers or skirt, 3 shoes, 4 hair and brows, 5 top as drawn, 6 eyes, 7 scarf, 8 gown, 9 lashes, 10 hat, 11 visor
function makeMaterial(look, pal, body) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide }), d = look.dims;
  const U = { pal: { value: pal.map((h) => new THREE.Color(h)) }, dims: { value: new THREE.Vector4(d.eye, d.eyez, d.neck, d.hip) }, bumpLayer: { value: look.nlayer }, wrist: { value: d.wrist }, ...(look.robe && { robe: { value: body.robe } }), skirt: { value: look.name === 'f_shirt' || look.name === 'f_lady' ? 1 : 0 }, face: { value: new THREE.Vector4(...body.face) }, build: { value: new THREE.Vector2(...body.build) }, beard: { value: body.beard }, suit: { value: body.suit || 0 }, cover: { value: 0 }, coverC: { value: new THREE.Color(0x111214) }, cloth: { value: maps.cloth }, colours: { value: maps.colour }, bumps: { value: maps.bump } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 slot; uniform vec4 dims; uniform vec4 face; uniform vec2 build; uniform float suit; varying vec4 vSlot; varying vec3 vR; varying vec3 vRN; varying vec2 vU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nif (suit > 0.5 && suit < 1.5 && (slot.x == 1.0 || slot.x == 2.0 || slot.x == 5.0)) transformed += objectNormal * 0.016; // overalls hang loose\nif (slot.x < 0.5 && position.y > dims.x + 0.02) { vec3 c = position - vec3(0.0, dims.x + 0.02, dims.y - 0.085); transformed -= normalize(c) * 0.016 * smoothstep(0.02, 0.075, c.y - 0.3 * c.z); } /* scalp sits well under the hair */\nif (slot.x < 0.5) transformed -= normalize(normal) * 0.013 * slot.w / 255.0; /* skin tucked under cloth */\n{ vec3 h = position - vec3(0.0, dims.x, dims.y); float up = smoothstep(dims.z - 0.01, dims.z + 0.07, position.y), low = 1.0 - smoothstep(-0.09, 0.0, h.y), nose = exp(-pow(h.x / 0.017, 2.0) - pow((h.y + 0.035) / 0.026, 2.0)) * step(0.0, h.z + 0.02);\ntransformed.x *= 1.0 + up * (face.x + face.y * low); transformed.y += up * face.z * min(h.y + 0.01, 0.0); transformed.z += nose * face.w;\nfloat trunk = (1.0 - up) * (1.0 - smoothstep(0.2, 0.3, abs(position.x))) * smoothstep(0.25, 0.7, position.y); transformed.xz += normal.xz * trunk * build.x; transformed.z += max(normal.z, 0.0) * trunk * build.y * exp(-pow((position.y - dims.w - 0.13) / 0.14, 2.0)); }\nif (suit > 4.5) { // the Matcha Girl, see girl.js: a doll\'s proportions, bigger eyes, fuller lips, a sleeveless top and wide jeans\n  float ax = abs(position.x), sx = sign(position.x); vec3 h = position - vec3(0.0, dims.x, dims.y);\n  if (position.y > dims.z + 0.02) {\n    vec2 e = vec2(ax - 0.0285, h.y); float k = exp(-dot(e, e) / 0.00042) * step(-0.03, h.z); transformed.x += sx * e.x * 0.16 * k; transformed.y += e.y * 0.13 * k;\n    vec2 l = vec2(h.x, h.y + 0.060); float m = exp(-pow(l.x / 0.021, 2.0) - pow(l.y / 0.0115, 2.0)) * step(-0.02, h.z); transformed.y += l.y * 0.42 * m; transformed.z += 0.0038 * m;\n    if (slot.x < 0.5) { transformed.x *= 1.0 - 0.26 * exp(-pow(h.x / 0.017, 2.0) - pow((h.y + 0.033) / 0.02, 2.0)) * step(0.0, h.z + 0.02); }\n  }\n  if (slot.x == 4.0 && slot.y < 9.5) { float f = smoothstep(0.0, -0.22, h.y); transformed.x += (sin(position.y * 46.0 + position.x * 12.0) * 0.012 + sx * 0.012) * f; transformed.z += cos(position.y * 46.0 + position.x * 20.0) * 0.012 * f; transformed.x *= 1.0 + 0.10 * smoothstep(0.04, 0.10, h.y); transformed.y -= 0.18 * max(h.y - 0.09, 0.0); }\n  if (ax < 0.24 && position.y < dims.z && position.y > dims.w - 0.05) { float w = exp(-pow((position.y - dims.w - 0.15) / 0.10, 2.0)); transformed.x *= 1.0 - 0.20 * w; transformed.z = mix(transformed.z, 0.02, 0.17 * w); }\n  if (ax > 0.17 && position.y > dims.z - 0.25) transformed -= normalize(normal) * (slot.x == 1.0 ? 0.0 : 0.005 * smoothstep(0.27, 0.38, ax) * (1.0 - smoothstep(0.55, 0.62, ax))); if (slot.x == 1.0 && ax > 0.150 && position.y > dims.z - 0.24) { vec2 c = vec2(dims.z - 0.093, 0.017), q = transformed.yz - c; float n = length(q), m = mix(0.105, 0.0385, smoothstep(0.150, 0.235, ax)); if (n > m) transformed.yz = c + q * m / n; }\n  if (slot.x == 2.0) { float f = smoothstep(dims.w - 0.06, 0.58, position.y), g = smoothstep(0.60, 0.12, position.y); vec2 c = vec2(sx * 0.104, 0.017), q = transformed.xz - c; float n = max(length(q), 0.001); transformed.xz = c + mix(q, q / n * vec2(0.092 + 0.010 * g, 0.098 + 0.020 * g), f); transformed.y -= 0.045 * g; }\n}\nvSlot = slot; vR = position; vRN = normal; vU = uv;').replace('#include <uv_vertex>', '#include <uv_vertex>').replace('#include <common>', '#include <common>');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vSlot; varying vec3 vR; varying vec3 vRN; varying vec2 vU; uniform vec3 pal[12]; uniform vec4 dims; uniform float bumpLayer; uniform float wrist; uniform float skirt; uniform float beard; uniform float suit; uniform float cover; uniform vec3 coverC; uniform sampler2D cloth; uniform sampler2DArray colours; uniform sampler2DArray bumps;
vec2 clothUv() { vec3 n = abs(vRN); return n.y > n.x && n.y > n.z ? vR.xz : n.x > n.z ? vR.zy : vR.xy; }
float fold(vec2 u) { float a = texture2D(cloth, u * vec2(2.1, 1.5) + 0.07).r, b = texture2D(cloth, u.yx * vec2(3.1, 4.7) + 0.31).r; a = 1.0 - abs(a * 2.0 - 1.0); b = 1.0 - abs(b * 2.0 - 1.0); return a * a * 0.010 + b * b * 0.0035 + texture2D(cloth, u * 16.0).g * 0.00025; }
float crease(vec3 p, vec3 w) { return fold(p.zy) * w.x + fold(p.xz) * w.y + fold(p.xy) * w.z; } // blended from three sides, so there are no seams
float clothH(vec2 u, float gown) { return texture2D(cloth, u * mix(vec2(3.4), vec2(6.0, 0.7), gown)).r * mix(0.012, 0.022, gown) + texture2D(cloth, u * 14.0).g * 0.0005; }`)
      .replace('#include <map_fragment>', `int S = int(vSlot.x + 0.5); vec4 tx = texture(colours, vec3(vU, floor(vSlot.y + 0.5))); vec3 col = tx.rgb; float rough = 0.92;
if (S == 0) { float grain = texture2D(cloth, clothUv() * 26.0).g; col *= pal[0] * (0.94 + 0.12 * grain); float b = smoothstep(0.05, 0.95, vSlot.z / 255.0) * min(beard, 1.0); col = mix(col, pal[4] * 0.5 + col * 0.16, min(b * (0.35 + 0.5 * grain + 0.3 * max(beard - 1.0, 0.0)), 0.9)); rough = mix(0.5 + 0.22 * grain, 0.85, b); if (skirt > 0.5 && abs(vR.x) < 0.3 && vR.y > 0.56 && vR.y < dims.w + 0.05) discard; }
if (S == 0 && cover > 0.5 && vR.y > dims.z - 0.01) { // a balaclava (1) or paper mask (2) is dyed onto the face, so it fits every nose
  vec3 h = vR - vec3(0.0, dims.x, dims.y); bool on = cover < 1.5 ? !(abs(h.y + 0.002) < 0.019 && h.z > -0.055 && abs(h.x) < 0.056) : h.y < -0.022 + 0.25 * abs(h.x) && h.y > -0.118 && h.z > -0.085;
  if (on) { float t = texture2D(cloth, clothUv() * 20.0).g; col = coverC * (0.75 + 0.5 * t) * (cover > 1.5 ? 0.92 + 0.08 * sin(h.y * 520.0) : 1.0); rough = 0.93; } }
else if (S == 1) col *= pal[1] * 2.6;
else if (S == 2) col *= pal[2];
else if (S == 3) { if (skirt < 0.5 && vR.y > 0.115) discard; col *= mix(1.0, 0.3, smoothstep(0.03, 0.16, tx.r - tx.b)); rough = 0.6; }
else if (S == 4) { if (tx.a < 0.3) discard; col = pal[4] * (0.4 + 2.4 * sqrt(dot(tx.rgb, vec3(0.33)))); rough = 0.9; if (vSlot.y > 9.5) col = mix(pal[0] * vec3(0.32, 0.17, 0.1), col, smoothstep(0.35, 1.0, tx.a) * 0.8); }
else if (S == 5) col = mix(tx.rgb * mix(pal[6] * 3.0, vec3(1.0), smoothstep(0.06, 0.2, tx.g)), pal[5] * tx.r * 1.5, smoothstep(0.02, 0.14, tx.r - tx.g));
else if (S == 6) { col = mix(vec3(dot(col, vec3(0.3, 0.6, 0.1))), col, 0.45) * 0.85; rough = 0.12; }
else if (S == 9) { if (tx.a < 0.45) discard; col = vec3(0.012); }
else if (S == 7) { vec2 f = vec2(vR.x / 0.063, (vR.y - dims.x + 0.017) / 0.082); if (vR.z > dims.y - 0.075 && dot(f, f) < 1.0) discard; float e = vR.y - dims.z + 0.05 + 0.5 * clamp(vR.z - 0.01, 0.0, 0.13) - 1.4 * max(0.0, abs(vR.x) - 0.09); if (e < 0.0 || abs(vR.x) > 0.17) discard; col = pal[7] * (1.0 - 0.3 * (1.0 - smoothstep(0.0, 0.003, abs(e - 0.012)))); }
else if (S >= 8) { if (S == 8 && abs(vR.x) > wrist - 0.012) discard; col = pal[S]; if (S > 9) rough = S == 11 ? 0.35 : 0.85; }
if (suit > 4.5) { // the Matcha Girl's make-up and clothes, painted on
  vec3 h = vR - vec3(0.0, dims.x, dims.y); float ax = abs(vR.x), up = vR.y - dims.w;
  if (S == 1 && ((ax > 0.150 && vR.y > dims.z - 0.30) || (vR.y > dims.z - 0.105 && !(ax > 0.092 && ax < 0.122)))) { S = 0; col = texture(colours, vec3(0.657, 0.19, floor(vSlot.y + 0.5) * 0.0 + 3.0)).rgb * pal[0]; rough = 0.55; }
  if (S == 0) { rough = 0.5; if (vR.y > dims.z + 0.01 && h.z > -0.075) {
    float lid = exp(-pow((ax - 0.030) / 0.016, 2.0) - pow((h.y - 0.0085) / 0.0055, 2.0)); col = mix(col, vec3(0.16, 0.075, 0.045), 0.72 * lid);
    float t = clamp((ax - 0.012) / 0.034, 0.0, 1.4), line = 0.0022 + 0.0034 * sin(min(t, 1.0) * 2.6) + 0.012 * max(t - 0.85, 0.0); col = mix(col, vec3(0.006), (1.0 - smoothstep(0.0009, 0.0021, abs(h.y - line))) * step(0.013, ax) * (1.0 - smoothstep(0.050, 0.054, ax)));
    float b = clamp((ax - 0.010) / 0.046, 0.0, 1.0), arch = 0.0120 + 0.0080 * sin(b * 2.35), thick = mix(0.0036, 0.0011, b * b); col = mix(col, vec3(0.012, 0.008, 0.006), 0.93 * (1.0 - smoothstep(thick * 0.75, thick * 1.25, abs(h.y - arch))) * smoothstep(0.009, 0.013, ax) * (1.0 - smoothstep(0.055, 0.058, ax)));
    col = mix(col, vec3(0.66, 0.20, 0.17), 0.30 * exp(-pow((ax - 0.050) / 0.017, 2.0) - pow((h.y + 0.030 - 0.35 * (ax - 0.050)) / 0.012, 2.0))); col *= 1.0 - 0.30 * exp(-pow((h.y + 0.052 - 0.55 * (ax - 0.055)) / 0.010, 2.0)) * smoothstep(0.035, 0.055, ax);
    col *= 1.0 + 0.22 * exp(-pow(vR.x / 0.0045, 2.0)) * smoothstep(-0.040, -0.030, h.y) * (1.0 - smoothstep(0.012, 0.03, h.y));
    float x = clamp(ax / 0.0245, 0.0, 1.0), q = sqrt(1.0 - x * x), hi = -0.0575 + 0.0072 * q * (1.0 - 0.22 * exp(-pow(ax / 0.0035, 2.0))), lo = -0.0575 - 0.0135 * q, lip = smoothstep(lo - 0.0008, lo + 0.0008, h.y) * (1.0 - smoothstep(hi - 0.0008, hi + 0.0008, h.y)) * step(ax, 0.0245);
    float rim = 1.0 - smoothstep(0.0006, 0.0030, min(h.y - lo, hi - h.y)); vec3 tint = mix(vec3(0.50, 0.12, 0.11), vec3(0.24, 0.07, 0.06), max(rim, 1.0 - smoothstep(0.0003, 0.0014, abs(h.y + 0.0585)))); col = mix(col, tint, 0.92 * lip); rough = mix(rough, 0.16, lip); } }
  else if (S == 4) { if (vSlot.y > 9.5) discard; col = pal[4] * (0.35 + 1.9 * sqrt(dot(tx.rgb, vec3(0.33)))); rough = 0.5; }
  else if (S == 3) { col = vec3(0.82) * (0.8 + 0.2 * tx.g); rough = 0.5; }
  else if (S == 1 || S == 2) { float n = texture2D(cloth, clothUv() * 14.0).g, hem = 0.128 - 0.022 * exp(-pow(vR.x / 0.05, 2.0)) * step(0.0, vRN.z); vec3 jean = pal[2] * (0.90 + 0.16 * n) * (1.0 - 0.25 * exp(-pow((ax - 0.102) / 0.004, 2.0)) * step(up, -0.1) * 0.0);
    if (S == 2 || up < 0.083) { col = jean; rough = 0.9; if (S == 1 && vRN.z > 0.0) col *= 1.0 - 0.30 * exp(-pow(vR.x / 0.003, 2.0)); }
    else if (up < 0.112) { col = vec3(0.23, 0.095, 0.035) * (0.85 + 0.3 * n); rough = 0.45; if (vRN.z > 0.2 && ax < 0.021) { col = ax > 0.014 || abs(up - 0.0975) > 0.0085 ? vec3(0.75, 0.50, 0.16) : col; rough = 0.25; } }
    else if (up < hem) { S = 0; col = texture(colours, vec3(0.657, 0.19, 3.0)).rgb * pal[0]; rough = 0.55; }
    else { col = pal[1] * (0.85 + 0.3 * n); rough = 0.72; float seam = min(abs(ax - 0.062), abs(ax - 0.004)); if (vRN.z > 0.0) { col *= 1.0 - 0.45 * (1.0 - smoothstep(0.0006, 0.0018, abs(ax - 0.062))); vec2 u = vec2(vR.x, mod(up, 0.034) - 0.017); if (length(u) < 0.0048) { col = pal[1] * 3.0 + 0.03; rough = 0.2; } } } }
}
if (suit > 0.5 && suit < 4.5 && (S == 1 || S == 2 || S == 5)) { // 1 white overalls, 2 army camouflage, 3 riot police, 4 plain clothes in pal[1] and pal[2]
  vec2 u = clothUv(); float lum = 0.75 + 0.5 * texture2D(cloth, u * 3.0).r, a = texture2D(cloth, u * 1.9 + 0.13).r, b = texture2D(cloth, u.yx * 2.7 + 0.41).r;
  bool top = vR.y > dims.w + 0.02; vec3 c = top ? pal[1] : pal[2];
  if (suit < 1.5) { // white overalls after a day at burning barricades: a zip, an elastic waist, soot on the forearms, grey knees and hems
    float n1 = texture2D(cloth, u * 1.3 + 0.2).r, n2 = texture2D(cloth, u * 5.1).r; c = vec3(0.60, 0.61, 0.60);
    c *= abs(vR.x) < 0.005 && vR.z > 0.0 && top ? 0.55 : 1.0; c *= 1.0 - 0.28 * exp(-pow((vR.y - dims.w - 0.05) / 0.012, 2.0)) * (0.6 + 0.4 * sin(vR.x * 420.0));
    float soot = 0.75 * smoothstep(0.30, 0.62, abs(vR.x)) * smoothstep(0.25, 0.75, n1 + 0.25 * n2) + 0.60 * (1.0 - smoothstep(0.06, 0.42, vR.y)) * (0.4 + 0.8 * n1) + 0.45 * exp(-pow((vR.y - 0.5) / 0.09, 2.0)) * step(0.0, vRN.z) * n1 + 0.30 * smoothstep(0.55, 0.9, n1 * 0.7 + n2 * 0.4);
    c = mix(c, vec3(0.115, 0.098, 0.080), clamp(soot, 0.0, 0.8)); }
  else if (suit < 2.5) c = a > 0.52 ? vec3(0.105, 0.115, 0.06) : b > 0.55 ? vec3(0.13, 0.085, 0.045) : a + b > 0.62 ? vec3(0.24, 0.215, 0.13) : vec3(0.165, 0.17, 0.095);
  else if (suit < 3.5) { vec2 q = floor(u * 70.0) / 70.0; float d = texture2D(cloth, q * 2.3).r + 0.35 * fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5); c = d > 0.72 ? vec3(0.035, 0.045, 0.07) : d > 0.45 ? vec3(0.09, 0.11, 0.155) : vec3(0.17, 0.195, 0.245); }
  if (suit < 1.5) lum = 0.94 + 0.12 * (lum - 0.75); col = c * lum; rough = suit < 1.5 ? 0.70 : 0.93; }
diffuseColor.rgb *= col;`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
float sheen = S == 4 ? 0.22 : S == 1 || S == 2 || S == 5 || S == 7 || S == 8 ? 0.45 : 1.0; material.specularColor *= sheen; material.specularColorBlended *= sheen; material.specularF90 *= sheen; // hair and cloth trap light`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{ float nv = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), nl = 1.0;
#if NUM_DIR_LIGHTS > 0
  nl = clamp(dot(normal, directionalLights[0].direction), 0.0, 1.0);
#endif
 
  if (S == 0) { reflectedLight.directDiffuse *= mix(vec3(1.0), vec3(1.55, 0.94, 0.78), pow(1.0 - nl, 3.0)); reflectedLight.indirectDiffuse *= vec3(1.10, 0.99, 0.94); } // light that has been through skin comes out red
  else if (S != 6 && S != 9 && S != 4) reflectedLight.indirectDiffuse *= 1.0 + 0.7 * nv * nv * nv; } // the fuzz on cloth catches light at grazing angles`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rough;')
      .replace('#include <normal_fragment_maps>', `vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
if ((S == 1 || S == 2 || S == 5) && suit < 4.5) { vec2 ux = dFdx(vU), uy = dFdy(vU); vec3 a = cross(py, normal), b = cross(normal, px), T = a * ux.x + b * uy.x, B = a * ux.y + b * uy.y; float sc = max(dot(T, T), dot(B, B)); sc = sc == 0.0 ? 0.0 : inversesqrt(sc);
  vec3 n = texture(bumps, vec3(vU, bumpLayer)).xyz * 2.0 - 1.0; n.xy *= vec2(1.25, -1.25); normal = normalize(T * sc * n.x + B * sc * n.y + normal * n.z); }
if (suit > 0.5 && (S == 1 || S == 2 || S == 5)) { // creases of a thin overall, or the lighter ones of a uniform
  vec3 w = pow(abs(normalize(vRN)), vec3(3.0)); w /= w.x + w.y + w.z; float k = (suit < 1.5 ? 0.60 : suit > 4.5 ? (S == 1 ? 0.08 : 0.17) : 0.35) * smoothstep(26.0, 6.0, length(vViewPosition)), h = crease(vR, w); vec2 dh = k * vec2(crease(vR + dFdx(vR), w) - h, crease(vR + dFdy(vR), w) - h);
  vec3 r1 = cross(py, normal), r2 = cross(normal, px); float dt = dot(px, r1) * faceDirection; if (abs(dt) > 1e-12) normal = normalize(abs(dt) * normal - sign(dt) * (dh.x * r1 + dh.y * r2)); }
if (S == 7 || S == 8 || S == 0) { vec2 u = clothUv() * (S == 0 ? 9.0 : 1.0); float g = S == 8 ? 1.0 : 0.0, k = S == 0 ? (suit > 4.5 ? 0.0 : 0.03) : S == 8 && abs(vR.x) > 0.19 ? 0.3 : 1.0, h = clothH(u, g); vec2 dh = k * vec2(clothH(u + dFdx(u), g) - h, clothH(u + dFdy(u), g) - h);
  vec3 r1 = cross(py, normal), r2 = cross(normal, px); float dt = dot(px, r1) * faceDirection; if (abs(dt) > 1e-12) normal = normalize(abs(dt) * normal - sign(dt) * (dh.x * r1 + dh.y * r2)); }`);
  };
  const base = m.onBeforeCompile; if (look.robe) m.onBeforeCompile = (s) => { base(s); s.vertexShader = s.vertexShader.replace('uniform float suit;', 'uniform float suit; uniform float robe;').replace('vSlot = slot;', ROBES.vertex + '\nvSlot = slot;'); s.fragmentShader = s.fragmentShader.replace('uniform float suit;', 'uniform float suit; uniform float robe;').replace('else if (S == 7)', 'else ' + ROBES.scarf + 'if (S == 7)'); };
  m.customProgramCacheKey = () => (look.robe ? 'person17 robe' : 'person17'); m.userData.U = U; return m;
}

const PHONE = new THREE.BoxGeometry(0.072, 0.012, 0.148), PHONE_MAT = new THREE.MeshStandardMaterial({ color: 0x0c0d10, roughness: 0.25 });
/** A person facing +z. Everything private lives in `rig` because the game copies its own fields onto the object. `look` picks an outfit. */
export function makePerson(o = {}) {
  const name = o.look || (o.cap ? 'cop' : o.shirt === 0xe4572e || o.hero ? 'hero' : nextLook()), { L, o: worn } = LOOKS[name] ? { L: LOOKS[name], o: null } : made(OUTFITS[name] ? name : 'tee'), root = new THREE.Group(), hero = name === 'hero', cop = name === 'cop';
  const pal = Array(12).fill(WHITE); pal[0] = hero ? 0xe6d2bf : pick(SKIN); pal[1] = cop ? 0x66717f : pick(TOP); pal[2] = cop ? 0x3b4250 : hero ? 0xb8b8bc : name === 'f_shirt' || name === 'f_lady' ? pick(SKIRT) : pick(JEAN); pal[7] = pick(name === 'abaya' ? VEIL.filter((h) => h !== 0xcfc4b4) : VEIL); pal[8] = name === 'abaya' ? pick(GOWN) : pick(TOP); pal[10] = 0x1a2230; pal[11] = 0x0d0e11;
  pal[4] = hero ? 0x211a16 : name === 'elder' ? pick(GREY) : name === 'long2' ? pick([...GREY, 0x2a211c]) : pick(name[0] === 'f' ? HAIR_F : HAIR); pal[5] = hero ? 0x8e99a6 : pick(STRIPE); pal[6] = hero ? PLAIN : pick(BASE); if (name === 'suit') pal[2] = pal[6] === PLAIN ? WHITE : pal[6];
  const r = (a) => (Math.random() * 2 - 1) * a, body = hero || cop ? { face: [0, 0, 0, 0], build: [0, 0], beard: hero ? 0.95 : 0.35 } : { face: [r(0.045), r(0.07), r(0.09), r(0.005)], build: [r(0.012) + 0.003, Math.max(0, r(0.07))], beard: pick([0, 0.25, 0.5, 0.8, 1, 1.6]) };
  if (o.suit) { body.suit = o.suit; if (o.suit === 5) { body.face = [-0.02, -0.10, -0.05, -0.004]; body.build = [0, 0]; pal[0] = o.skin; pal[4] = o.hair; } if (o.top !== undefined) pal[1] = o.top; if (o.legs !== undefined) pal[2] = o.legs; }
  if (worn) { // an outfit from the list above, or the city's own
    if (worn.suit) body.suit = worn.suit; if (worn.both) pal[1] = pal[2] = pick(worn.both); if (worn.top) pal[1] = pick(worn.top); if (worn.legs) pal[2] = pick(worn.legs); if (worn.gown) pal[8] = pick(worn.gown); if (worn.scarf) pal[7] = pick(worn.scarf); if (worn.hair) pal[4] = pick(worn.hair); if (worn.beard) body.beard = pick(worn.beard); if (worn.skin) pal[0] = pick(worn.skin);
    if (L.robe) { body.robe = L.robe === 'cap' ? 3 : worn.red ? 2 : 1; body.build = [0, 0]; }
  }
  // Nobody reads the angles of a bone (bone.rotation), and three.js would work them out again after every turn: that is switched off.
  const mat = makeMaterial(L, pal, body), bones = L.skeleton.map((b) => { const n = new THREE.Bone(); n.position.set(b[0], b[1], b[2]); n.quaternion.set(b[3], b[4], b[5], b[6]); n.quaternion._onChange(() => {}); return n; }); D.parents.forEach((p, i) => { if (p >= 0) bones[p].add(bones[i]); });
  const mesh = new THREE.SkinnedMesh(L.geo[0], mat), view = { d: 0 }; mesh.add(bones[0]); mesh.bind(new THREE.Skeleton(bones, L.inv), new THREE.Matrix4());
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.35); mesh.castShadow = mesh.receiveShadow = true;
  const e = new THREE.Vector3(); mesh.onBeforeRender = (r, s, cam) => { view.d = e.setFromMatrixPosition(mesh.matrixWorld).distanceTo(cam.position); };
  if (!hero && !cop) { const h = 0.945 + Math.random() * 0.115, g = h * (0.96 + Math.random() * 0.09); mesh.scale.set(g, h, g); }
  if (o.suit === 5) mesh.scale.set(0.97, 1.075, 0.97);
  root.add(mesh);
  const p = { root, rig: { mesh, bones, look: L, outfit: name, hero, view, phase: Math.random(), t: Math.random() * 9, w: { idle: 1 }, wait: 0, size: mesh.scale.y * L.leg, clock: {}, turn: 0, first: true, x: NaN, z: NaN, real: 0, phone: null } };
  animatePerson(p, 0, { speed: hero ? 0 : 1.4, treadmill: true }); p.rig.first = true; return p; // never show the bind pose, even far away
}

const BONES = 23, acc = new Float32Array(BONES * 4), pel = [0, 0, 0], qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3(), vt = new THREE.Vector3(), ex = new THREE.Vector3(1, 0, 0), vh = new THREE.Vector3(), ey = new THREE.Vector3(0, 1, 0), ez = new THREE.Vector3(0, 0, 1);
/** Add clip pose at loop position u (0..1), weighted. */
function addClip(c, u, w) {
  const f = (u - Math.floor(u)) * c.n, i = Math.floor(f) % c.n, j = (i + 1) % c.n, k = f - Math.floor(f), Q = c.q, a = i * BONES * 4, b = j * BONES * 4;
  for (let n = 0; n < BONES * 4; n += 4) {
    const x0 = Q[a + n], y0 = Q[a + n + 1], z0 = Q[a + n + 2], w0 = Q[a + n + 3], s = x0 * Q[b + n] + y0 * Q[b + n + 1] + z0 * Q[b + n + 2] + w0 * Q[b + n + 3] < 0 ? -k : k, x = x0 * (1 - k) + Q[b + n] * s, y = y0 * (1 - k) + Q[b + n + 1] * s, z = z0 * (1 - k) + Q[b + n + 2] * s, v = w0 * (1 - k) + Q[b + n + 3] * s;
    const g = acc[n] * x + acc[n + 1] * y + acc[n + 2] * z + acc[n + 3] * v < 0 ? -w : w; acc[n] += x * g; acc[n + 1] += y * g; acc[n + 2] += z * g; acc[n + 3] += v * g;
  }
  for (let n = 0; n < 3; n++) pel[n] += (c.t[i * 3 + n] * (1 - k) + c.t[j * 3 + n] * k) * w;
}
// Where bones are, worked out from their turns alone. Asking three.js instead refreshes the matrices of the whole body for every single turn; the sums are the same, so are the results.
const LINK = Array.from({ length: BONES + 1 }, () => new Float64Array(16)), ARM = [new Float64Array(16), new Float64Array(16)], qc = new THREE.Quaternion(), qd = new THREE.Quaternion();
/** Where bone b is, given where its parent is (M). Bones have no size of their own. */
function on(M, b, O) {
  const { x, y, z, w } = b.quaternion, p = b.position, x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
  const a = 1 - (yy + zz), b1 = xy + wz, c = xz - wy, d = xy - wz, e = 1 - (xx + zz), f = yz + wx, g = xz + wy, h = yz - wx, k = 1 - (xx + yy), px = p.x, py = p.y, pz = p.z;
  for (let i = 0; i < 3; i++) { const r = M[i], s = M[i + 4], t = M[i + 8]; O[i] = r * a + s * b1 + t * c; O[i + 4] = r * d + s * e + t * f; O[i + 8] = r * g + s * h + t * k; O[i + 12] = r * px + s * py + t * pz + M[i + 12]; }
  return O;
}
/** Where a bone is in the world. The matrix of the mesh must be up to date; the next call overwrites the answer. */
function place(b, mesh, k = 0) { return b === mesh ? mesh.matrixWorld.elements : on(place(b.parent, mesh, k + 1), b, LINK[k]); }
/** The turn in a matrix, as Matrix4.decompose finds it: also where a body that is wider than tall leaves it a little skewed. */
function turnOf(M, q) {
  const i = 1 / Math.sqrt(M[0] * M[0] + M[1] * M[1] + M[2] * M[2]), j = 1 / Math.sqrt(M[4] * M[4] + M[5] * M[5] + M[6] * M[6]), k = 1 / Math.sqrt(M[8] * M[8] + M[9] * M[9] + M[10] * M[10]);
  const a = M[0] * i, b = M[1] * i, c = M[2] * i, d = M[4] * j, e = M[5] * j, f = M[6] * j, g = M[8] * k, h = M[9] * k, l = M[10] * k, t = a + e + l;
  if (t > 0) { const s = 0.5 / Math.sqrt(t + 1); return q.set((f - h) * s, (g - c) * s, (b - d) * s, 0.25 / s); }
  if (a > e && a > l) { const s = 2 * Math.sqrt(1 + a - e - l); return q.set(0.25 * s, (d + b) / s, (g + c) / s, (f - h) / s); }
  if (e > l) { const s = 2 * Math.sqrt(1 + e - a - l); return q.set((d + b) / s, 0.25 * s, (h + f) / s, (g - c) / s); }
  const s = 2 * Math.sqrt(1 + l - a - e); return q.set((g + c) / s, (h + f) / s, 0.25 * s, (b - d) / s);
}
/** Rotate a bone about an axis given in the person's space. */
function spin(bone, axis, a, mesh) { if (Math.abs(a) < 1e-3) return; turnOf(place(bone.parent, mesh), qa); turnOf(mesh.matrixWorld.elements, qb); qa.premultiply(qb.invert()).invert(); vt.copy(axis).applyQuaternion(qa); bone.quaternion.premultiply(qb.setFromAxisAngle(vt, a)); }
/** Tips the head forward (or back, below zero). */
export function nod(p, a) { p.rig.mesh.updateWorldMatrix(true, true); spin(p.rig.bones[6], ex, a, p.rig.mesh); p.rig.bones[6].updateWorldMatrix(false, true); }
/** Where a point of the upright head is now, in person space. Changes and returns v. */
export function headPoint(p, v) { const r = p.rig; return r.mesh.worldToLocal(v.applyMatrix4(r.look.inv[6]).applyMatrix4(r.bones[6].matrixWorld)); }
/** Moves a hand (12 right, 8 left) part of the way to a point, so that the palm and not the wrist lands on it. Returns where the palm is. */
export function reachFor(p, up, goal, w) {
  const r = p.rig, m = r.mesh, L = (b, o) => m.worldToLocal(o.setFromMatrixPosition(r.bones[b].matrixWorld)), palm = new THREE.Vector3(), arm = new THREE.Vector3(), to = new THREE.Vector3();
  const now = () => { L(up + 2, palm); arm.copy(palm).sub(L(up + 1, to)).normalize(); return palm.addScaledVector(arm, 0.08); };
  to.copy(now()).lerp(goal, w); const at = to.clone(); for (let i = 0; i < 3; i++) { now(); reachTo(r, up, to.copy(at).addScaledVector(arm, -0.08)); r.bones[up].updateWorldMatrix(false, true); } return now();
}
/** Two-bone reach: put the wrist at `goal` (person space). */
function reachTo(rig, up, goal) {
  const u = rig.bones[up], l = rig.bones[up + 1], h = rig.bones[up + 2].position, m = rig.mesh; goal = m.localToWorld(goal);
  const P = place(u.parent, m), [U, L] = ARM; turnOf(P, qd).invert(); on(P, u, U); on(U, l, L);
  for (let k = 0; k < 12; k++) { // elbow, shoulder, elbow, ...
    const low = !(k & 1), B = low ? L : U; va.set(B[12], B[13], B[14]); vb.set(L[0] * h.x + L[4] * h.y + L[8] * h.z + L[12], L[1] * h.x + L[5] * h.y + L[9] * h.z + L[13], L[2] * h.x + L[6] * h.y + L[10] * h.z + L[14]).sub(va).normalize(); vc.copy(goal).sub(va).normalize(); qa.setFromUnitVectors(vb, vc);
    turnOf(B, qb).premultiply(qa); if (low) l.quaternion.copy(qb.premultiply(turnOf(U, qc).invert())); else { u.quaternion.copy(qb.premultiply(qd)); on(P, u, U); } on(U, l, L);
  }
}

/**
 * Pose for this frame. Steps are timed by ground really covered, so feet do not slide and a blocked person stands still.
 * mode: 'move' (idle to sprint by speed), 'jump', 'panic', 'reach', 'sit' (hands on a wheel), and for people at rest
 * 'stand', 'phone' (reads a phone), 'talk' (gestures; face two people at each other about 1.1 m apart), 'bench', 'benchtalk' (seat 0.45 m high, root on the ground under the knees).
 * With `later` (a Set) the pose waits there until the picture is made, see posePeople. Not for someone whose bones are read or turned further before that.
 */
/** The recorded clips hunch the upper back on these bodies. Degrees added to spine bones 2, 3, 4, the neck (5) and the head (6), per clip, for an upright back and level eyes. */
const UPRIGHT = { idle: [1, 1, -22, 21, -1], talk: [0, 2, -22, 21, -1], walk: [-2, 4, -23, 22, -6], jog: [-2, -6, -32, 29, 2], sprint: [-9, -2, -32, 25, 8], jump: [4, 0, -31, 17, -12] };
/** Lies someone down: k is 0 standing to 1 flat on their back. */
export function layDown(p, k) { p.root.rotation.order = 'YXZ'; p.root.rotation.x = -Math.PI / 2 * k; p.root.position.y += 0.13 * k; }
/** A body for across the street: corners closer than 5 cm become one, about a quarter of the lightest model. Made the first time an outfit is seen from afar. */
function tiny(L) {
  if (L.tiny) return L.tiny; const from = L.geo.at(-1), ix = from.index.array, P = from.attributes.position.array, S = from.attributes.slot.array, N = S.length / 4, w = from.attributes.position.array.length / N, C = 0.05, seen = new Map(), as = new Int32Array(N).fill(-1), out = [];
  const one = (i) => { if (as[i] >= 0) return as[i]; const k = Math.round(P[i * w] / C) + 64 + 128 * (Math.round(P[i * w + 1] / C) + 16 + 128 * (Math.round(P[i * w + 2] / C) + 64 + 128 * S[i * 4])); if (!seen.has(k)) seen.set(k, i); return as[i] = seen.get(k); };
  for (let i = 0; i < ix.length; i += 3) { const a = one(ix[i]), b = one(ix[i + 1]), c = one(ix[i + 2]); if (a !== b && b !== c && a !== c) out.push(a, b, c); }
  const g = new THREE.BufferGeometry(); for (const k in from.attributes) g.setAttribute(k, from.attributes[k]); g.setIndex(new THREE.BufferAttribute(new (N > 65535 ? Uint32Array : Uint16Array)(out), 1)); return L.tiny = g;
}
const REST = { down: 'idle', stand: 'idle', phone: 'idle', talk: 'talk', bench: 'bench', benchtalk: 'benchtalk', sit: 'sit', ride: 'sit', jump: 'jump', reach: 'reach' };
export const POSES = Object.keys(REST);
export function animatePerson(p, dt, how = {}) { const r = p.rig; r.wait += dt; r.how = how.later && !p.stay?.act ? how : null; if (r.how) how.later.add(p); else pose(p, how, r.view.d, 0); }
const lens = new THREE.Frustum(), eye = new THREE.Vector3(), vp = new THREE.Matrix4(), REACH = 3.5, SHADE = 12;
/** Could this person, what they carry, or their shadow be in the picture? Shadows run up to 12 m along the sun's rays, which is far below their feet. */
function inSight(at, d) {
  for (const { normal: n, constant: c } of lens.planes) { const a = n.x * at.x + n.y * (at.y + 1.2) + n.z * at.z + c; if (a < -REACH && (d > 50 || a - SHADE * n.dot(SUN_DIR) < -REACH)) return false; } return true;
}
/** Poses those who wait, once per picture and from where it is taken: however fast the camera turns, whoever comes into sight is up to date. The others only keep up roughly. */
export function posePeople(waiting, cam) {
  lens.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); eye.setFromMatrixPosition(cam.matrixWorld);
  for (const p of waiting) {
    const r = p.rig; if (!r.how || !p.root.parent) { waiting.delete(p); continue; } // posed at once since then, or gone
    const d = r.view.d = eye.distanceTo(p.root.position); if (pose(p, r.how, d, p.root.visible && inSight(p.root.position, d) ? 0 : d < 30 ? 0.12 : 0.4)) waiting.delete(p);
  }
}
/** Returns false if it is too early for a new pose. */
function pose(p, { speed = 0, mode = 'move', turn = 0, treadmill = false, hold = null }, d, least) {
  const r = p.rig, L = r.look, rest = REST[mode]; let dt = r.wait; r.mesh.geometry = d > 40 && !r.hero ? tiny(L) : L.geo.at(r.hero ? (d > 25 ? -2 : -3) : d > 24 ? -1 : d > 9 ? -2 : -3) || L.geo[0]; r.mesh.castShadow = d < 50;
  if (!r.first && dt < Math.max(least, d > 60 ? 0.12 : d > 22 ? (rest ? 0.08 : 0.04) : p.stay?.act && (LITE || d > 8) ? 0.03 : 0)) return false; r.wait = 0; r.t += dt;
  if (!treadmill && !rest && dt > 0) { const x = p.root.position.x, z = p.root.position.z, v = Math.hypot(x - r.x, z - r.z) / dt; r.x = x; r.z = z; if (v < 30) r.real = damp(r.real, v, 25, dt); speed = Math.min(speed, r.real * 1.05); }
  const T = {}, W = CLIPS.walk, J = CLIPS.jog, S = CLIPS.sprint, v = speed / r.size, WV = 1.9;
  if (rest) T[rest] = 1;
  else if (v < 0.35) { T.walk = v / 0.35; T.idle = 1 - T.walk; }
  else if (v < WV) T.walk = 1; else if (v < 3.6) { T.jog = (v - WV) / (3.6 - WV); T.walk = 1 - T.jog; } else if (v < 6) T.jog = 1; else { T.sprint = Math.min(1, (v - 6) / 2.6); T.jog = 1 - T.sprint; }
  let sum = 0; for (const k in CLIPS) { const w = r.first ? T[k] || 0 : damp(r.w[k] || 0, T[k] || 0, mode === 'move' ? 11 : 14, dt); r.w[k] = w < 0.004 ? 0 : w; sum += r.w[k]; } r.first = false;
  const g = (r.w.walk || 0) + (r.w.jog || 0) + (r.w.sprint || 0), stride = g ? ((r.w.walk || 0) * W.v * W.dur + (r.w.jog || 0) * J.v * J.dur + (r.w.sprint || 0) * S.v * S.dur) / g : 1; r.phase = (r.phase + v * dt / stride) % 1;
  acc.fill(0); pel.fill(0);
  for (const k in CLIPS) if (r.w[k]) { const c = CLIPS[k]; if (mode === 'reach' && k === 'reach') r.clock.reach = Math.min(0.42, (r.clock.reach ?? 0.12) + dt / c.dur * 1.6); else if (k === 'reach') r.clock.reach = undefined; addClip(c, k === 'walk' || k === 'jog' || k === 'sprint' ? r.phase + c.ph - W.ph : k === 'reach' ? r.clock.reach ?? 0.42 : r.t / c.dur, r.w[k] / sum); }
  for (let i = 1; i < BONES; i++) r.bones[i].quaternion.set(acc[i * 4], acc[i * 4 + 1], acc[i * 4 + 2], acc[i * 4 + 3]).normalize();
  const b = L.skeleton[1], A = D.pelvisRest, sit = (r.w.sit || 0) / sum; r.bones[1].position.set((pel[0] - A[0]) * L.leg + b[0], (pel[1] - A[1]) * L.leg + b[1], (pel[2] - A[2]) * L.leg + b[2]);
  r.bones[0].position.set(0, -0.135 * sit, 0.24 * sit);
  if (d < 70) { r.mesh.updateWorldMatrix(true, false); for (let i = 0; i < 5; i++) { let a = 0; for (const k in UPRIGHT) if (r.w[k]) a += UPRIGHT[k][i] * r.w[k] / sum; spin(r.bones[i + 2], ex, a / 57.3, r.mesh); }
    if (mode === 'down') { spin(r.bones[8], ez, 0.75, r.mesh); spin(r.bones[12], ez, -1.1, r.mesh); spin(r.bones[15], ez, 0.22, r.mesh); spin(r.bones[19], ex, -0.75, r.mesh); spin(r.bones[20], ex, 1.25, r.mesh); spin(r.bones[6], ey, 0.6, r.mesh); return true; } } // limp, on the ground
  const ph = mode === 'phone' && d < 25; if (r.phone) r.phone.visible = ph;
  if (hold && d < 45) { if (hold.r) reachTo(r, 12, vh.set(...hold.r)); if (hold.l) reachTo(r, 8, vh.set(...hold.l)); } // hands on something: { r, l } in the person's space
  if (d > 30) return true;
  r.turn = damp(r.turn, turn, 9, dt); const still = ((r.w.idle || 0) + (r.w.bench || 0)) / sum;
  spin(r.bones[6], ey, (ph ? 0.15 : 0.55) * Math.sin(r.t * 0.55) * Math.sin(r.t * 0.23 + 1) * still + r.turn * 0.35, r.mesh);
  if (!sit && !ph) spin(r.bones[6], ex, -0.13, r.mesh); // eyes on the street, not the ground
  if (mode === 'ride') { for (const l of [15, 19]) { spin(r.bones[l], ex, 0.12 * sit, r.mesh); spin(r.bones[l + 1], ex, 0.1 * sit, r.mesh); } } // a moped: upright, feet flat on the floorboard
  else if (sit) for (const l of [15, 19]) { spin(r.bones[l], ex, -0.16 * sit, r.mesh); spin(r.bones[l + 1], ex, -0.95 * sit, r.mesh); spin(r.bones[l + 2], ex, 0.5 * sit, r.mesh); } // legs out towards the pedals: a car floor is higher than a chair's
  if (sit) { spin(r.bones[2], ex, -0.16 * sit, r.mesh); spin(r.bones[4], ex, -0.06 * sit, r.mesh); spin(r.bones[6], ex, 0.2 * sit, r.mesh); }
  if (mode === 'ride' && d < 25) for (const s of [1, -1]) reachTo(r, s > 0 ? 8 : 12, vh.set(s * 0.33, 0.77, 0.53));
  if (mode === 'sit' && d < 25) for (const s of [1, -1]) { const a = s * 1.25 - r.turn * 0.9; reachTo(r, s > 0 ? 8 : 12, new THREE.Vector3(Math.sin(a) * 0.19, 0.87 + Math.cos(a) * 0.17, 0.47 + Math.cos(a) * -0.07)); }
  if (mode === 'bench' && d < 25 && !p.stay?.act) for (const s of [1, -1]) reachTo(r, s > 0 ? 8 : 12, vh.set(s * 0.15, 0.665 * r.mesh.scale.y, -0.03));
  if (ph) {
    if (!r.phone) { r.phone = new THREE.Mesh(PHONE, PHONE_MAT); r.mesh.add(r.phone); }
    const y = L.dims.neck - 0.24, z = 0.33; spin(r.bones[5], ex, 0.2, r.mesh); spin(r.bones[6], ex, 0.28, r.mesh); reachTo(r, 12, vh.set(-0.09, y - 0.07, z - 0.06)); r.phone.position.set(-0.035, y + 0.01, z + 0.02); r.phone.rotation.set(-0.75, 0, 0);
  }
  p.stay?.act?.(p, dt, d); // what their hands are busy with, see wide/life.js
  return true;
}
const g1 = new THREE.Vector3(), g2 = new THREE.Vector3(), g3 = new THREE.Vector3(), g4 = new THREE.Vector3(), g5 = new THREE.Vector3(), g6 = new THREE.Vector3(), qw = new THREE.Quaternion(), qp = new THREE.Quaternion();
/** Turns a bone by a rotation given in world space. Trusts the matrices of its parents, which makes it far cheaper than spin. */
function twist(b, q) { b.parent.matrixWorld.decompose(g5, qp, g6); b.quaternion.premultiply(qp).premultiply(q).premultiply(qp.invert()); b.updateWorldMatrix(false, true); }
/** Puts a palm (12 right, 8 left) on a point in person space, as reachFor does, but worked out directly and without making anything: for many people at once. The palm goes into `out`, the way the fingers point into `way`. The person's matrices must be up to date. */
export function grip(p, up, goal, out, way = g2) {
  const r = p.rig, m = r.mesh, u = r.bones[up], f = r.bones[up + 1], h = r.bones[up + 2];
  for (let i = 0; i < 3; i++) {
    m.worldToLocal(out.setFromMatrixPosition(h.matrixWorld)); m.worldToLocal(g1.setFromMatrixPosition(f.matrixWorld)); way.copy(out).sub(g1).normalize(); if (i === 2) break;
    m.localToWorld(g3.copy(goal).addScaledVector(way, -0.08)); const S = va.setFromMatrixPosition(u.matrixWorld), E = vb.setFromMatrixPosition(f.matrixWorld), H = vc.setFromMatrixPosition(h.matrixWorld);
    // First open or close the elbow until the hand is as far from the shoulder as the goal, then swing the whole arm.
    const l1 = S.distanceTo(E), l2 = E.distanceTo(H), far = clamp(S.distanceTo(g3), Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.004), is = g1.copy(S).sub(E).angleTo(g4.copy(H).sub(E)), want = Math.acos(clamp((l1 * l1 + l2 * l2 - far * far) / (2 * l1 * l2), -1, 1)); g1.cross(g4); if (g1.lengthSq() < 1e-8) g1.copy(ex).transformDirection(m.matrixWorld); g1.normalize();
    twist(f, qw.setFromAxisAngle(g1, want - is)); H.setFromMatrixPosition(h.matrixWorld).sub(S).normalize(); twist(u, qw.setFromUnitVectors(H, g3.sub(S).normalize()));
  }
  return out.addScaledVector(way, 0.08);
}
/** Turns one bone about an axis of the person's space ('x' nods, 'y' turns, 'z' tilts). Call after animatePerson has posed them. */
export function bend(p, bone, axis, a) { if (Math.abs(a) > 1e-3) twist(p.rig.bones[bone], qw.setFromAxisAngle(g1.copy(axis === 'x' ? ex : axis === 'y' ? ey : ez).transformDirection(p.rig.mesh.matrixWorld), a)); }

/** Fix a shape to a bone. It is drawn in the person's standing space: feet at 0, facing +z. */
export function wear(p, bone, obj) { obj.matrixAutoUpdate = false; obj.matrix.copy(p.rig.look.inv[bone]); p.rig.bones[bone].add(obj); return obj; }

/** Covers the lower face with cloth: 1 balaclava, 2 paper mask, 0 nothing. */
export function coverFace(p, kind, color) { const U = p.rig.mesh.material.userData.U; U.cover.value = kind; if (color !== undefined) U.coverC.value.set(color); }

/** Free what one person owns; shared shapes and textures stay. */
export function disposePerson(p) { p.rig.mesh.material.dispose(); p.rig.mesh.skeleton.dispose(); }
