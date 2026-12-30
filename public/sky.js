// The sky: a low winter-afternoon sun, haze, and cumulus clouds that are marched once at load and kept as a picture.
import * as THREE from 'three';
import { LITE } from './device.js';

const EL = 25 * Math.PI / 180, AZ = [-0.77, 0.64]; // a December afternoon in Beirut: the sun stands low in the south-west (-x, +z)
export const SUN_DIR = new THREE.Vector3(AZ[0] * Math.cos(EL), Math.sin(EL), AZ[1] * Math.cos(EL)).normalize();
export const SUN_COLOR = new THREE.Color(1.0, 0.76, 0.50); export let SUN_POWER = 7.6, SUN_AIR = 1; // SUN_AIR: share of the dust and sea air that catches the sunlight, see AIR in render.js
const AIR = [0.60, 0.80, 1.10], GLOW = [1.60, 1.27, 0.96], CLOUD = [1.95, 1.58, 1.18]; let air = AIR, glow = GLOW, clouds = 1; // haze away from the sun and towards it, and how much of the cloud cover there is
export const vec = (v) => `vec3(${(v.isColor ? [v.r, v.g, v.b] : [v.x, v.y, v.z]).map((n) => n.toFixed(5)).join(',')})`;

/** Shader text with the sun and the haze in it. It is another one after setLight(), so put it into a shader inside a function, never into a constant at the top of a file. */
export let HAZE = '';
const rgb = (a, k = null) => `vec3(${a.map((n, i) => (k ? n * k[i] : n).toFixed(5)).join(',')})`;
const haze = () => /* glsl */`
vec3 hazeColor(vec3 dir) { // dir: unit vector from the eye, world space
  float s = max(dot(dir, ${vec(SUN_DIR)}), 0.0);
  return mix(${rgb(air)}, ${rgb(glow)}, 0.75 * pow(s, 6.0));
}`;
/** The light of a city, `map.light` in cities/README.md; nothing: that of Beirut. Before a View is made, never during a game. */
export function setLight(l = null) {
  const el = (l?.height ?? 25) * Math.PI / 180, a = (l?.from ?? 0) * Math.PI / 180, [x, z] = l?.from === undefined ? AZ : [Math.sin(a), -Math.cos(a)];
  SUN_DIR.set(x * Math.cos(el), Math.sin(el), z * Math.cos(el)).normalize(); SUN_COLOR.setRGB(...(l?.colour || [1.0, 0.76, 0.50])); SUN_POWER = l?.power ?? 7.6; air = l?.haze || AIR; glow = l?.glow || GLOW; clouds = Math.max(0, l?.clouds ?? 1); SUN_AIR = Math.max(0, l ? l.air ?? 0.25 : 1); HAZE = haze();
}
setLight();
const CLEAR = () => /* glsl */`
vec3 clearSky(vec3 d) {
  float el = asin(clamp(d.y, -1.0, 1.0)) / 1.5707963, g = max(dot(d, ${vec(SUN_DIR)}), 0.0);
  vec3 c = mix(vec3(0.46, 0.72, 1.08), vec3(0.07, 0.21, 0.60), pow(max(el, 0.0), 0.5));
  c = mix(c, ${rgb([1.75, 1.42, 1.05], glow.map((v, i) => v / GLOW[i]))}, 0.65 * pow(g, 7.0));
  return mix(c, hazeColor(d), 1.0 - smoothstep(0.0, 0.16, el));
}`;
// The picture is stored by angle from the sun (across) and the square root of the height above the horizon (up), which gives the low sky the most pixels.
const BAKE = () => /* glsl */`varying vec2 vUv; ${HAZE} ${CLEAR()}
float h3(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + 1.0), f.x), f.y), f.z); }
float fbm(vec3 p, int n) { float s = 0.0, a = 0.5; for (int i = 0; i < n; i++) { s += a * n3(p); p = p * 2.07 + 11.3; a *= 0.5; } return s; }
const float LOW = 1.25, TOP = 2.35; // kilometres
float dens(vec3 p, int n) {
  float h = (p.y - LOW) / (TOP - LOW); if (h < 0.0 || h > 1.0) return 0.0;
  float cover = smoothstep(0.50, 0.72, fbm(vec3(p.xz * 0.33 + 4.2, 1.7), 3) * 1.12 - ${(0.24 * (1 - clouds)).toFixed(5)});
  float shape = fbm(p * vec3(2.3, 2.7, 2.3) + 9.0, n) * 1.10, round_ = smoothstep(0.0, 0.10, h) * (1.0 - smoothstep(0.25 + 0.6 * cover, 1.0, h));
  return clamp((cover * round_ * 1.15 + shape - 1.02) * 7.0, 0.0, 1.0);
}
void main() {
  float el = vUv.y * vUv.y * 1.5707963, a = (vUv.x - 0.5) * 6.2831853; vec3 sun = ${vec(SUN_DIR)}; vec2 f = normalize(sun.xz);
  vec2 dir = f * cos(a) + vec2(-f.y, f.x) * sin(a); vec3 d = vec3(dir.x * cos(el), sin(el), dir.y * cos(el));
  vec3 c = clearSky(d);
  float cirrus = smoothstep(0.50, 0.85, fbm(vec3(d.xz / (d.y + 0.12) * vec2(1.1, 3.2), 5.0), 5) * 1.12) * smoothstep(0.05, 0.3, d.y); c = mix(c, vec3(1.35, 1.24, 1.12), ${(0.30 * clouds).toFixed(5)} * cirrus);
  if (d.y > ${clouds ? '0.02' : '2.0 /* no clouds at all */'}) {
    float t0 = LOW / d.y, t1 = min(TOP / d.y, t0 + 9.0), dt = (t1 - t0) / float(STEPS), T = 1.0, cosA = dot(d, sun); vec3 L = vec3(0.0);
    float phase = mix(0.9, 2.6, pow(max(cosA, 0.0), 6.0)), t = t0 + dt * h3(vec3(gl_FragCoord.xy, 3.0));
    for (int i = 0; i < STEPS; i++) {
      vec3 p = d * t; float q = dens(p, 7);
      if (q > 0.01) {
        float sh = 0.0; for (int j = 1; j < 6; j++) sh += dens(p + sun * 0.085 * float(j) * float(j) * 0.55, 4) * 0.085 * float(j);
        float lit = exp(-sh * 7.0) * 0.85 + exp(-sh * 1.6) * 0.28, k = exp(-q * dt * 11.0), h = (p.y - LOW) / (TOP - LOW);
        vec3 e = ${rgb(CLOUD, [SUN_COLOR.r / 1.0, SUN_COLOR.g / 0.76, SUN_COLOR.b / 0.50])} * lit * phase * 0.72 + mix(vec3(0.30, 0.36, 0.47), vec3(0.50, 0.62, 0.82), h);
        L += T * (1.0 - k) * e; T *= k; if (T < 0.02) break;
      }
      t += dt;
    }
    float far = smoothstep(${clouds < 1 ? `${(0.03 + 0.18 * (1 - clouds)).toFixed(4)}, ${(0.20 + 0.18 * (1 - clouds)).toFixed(4)}` /* few clouds: none low down, where only their torn edges show */ : '0.03, 0.20'}, d.y); c = mix(c, c * T + L, far * (1.0 - smoothstep(14.0, 40.0, t0) * 0.6));
  }
  gl_FragColor = vec4(min(c, vec3(6.0)), 1.0);
}`;

/** Marches the clouds once. Returns the picture; dispose it with the view. */
export function bakeSky(renderer) {
  const W = LITE ? 1024 : 3072, H = LITE ? 384 : 1024, t = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false }); t.texture.wrapS = THREE.RepeatWrapping; t.scissorTest = true;
  const m = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: BAKE(), defines: { STEPS: LITE ? 22 : 44 }, depthTest: false, depthWrite: false });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), cam = new THREE.Camera(); q.frustumCulled = false; const auto = renderer.autoClear; renderer.autoClear = false;
  for (let i = 0; i < 16; i++) { t.scissor.set(Math.floor(W * i / 16), 0, Math.ceil(W / 16) + 1, H); renderer.setRenderTarget(t); renderer.render(q, cam); renderer.getContext().flush(); } // in strips, so that no single draw is long enough to upset a slow graphics card
  renderer.setRenderTarget(null); renderer.autoClear = auto; q.geometry.dispose(); m.dispose(); return t;
}

/** env: the version that lights surfaces, without the sun itself, which has its own light. */
export const skyMaterial = (map, env) => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: { map: { value: map } }, defines: env ? { ENV: 1 } : {},
  vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = 0.0; }', // never clipped by the far plane
  fragmentShader: `uniform sampler2D map; varying vec3 vDir; ${HAZE}
    void main() {
      vec3 d = normalize(vDir), sun = ${vec(SUN_DIR)}; vec2 f = normalize(sun.xz); float el = asin(clamp(d.y, -1.0, 1.0)) / 1.5707963, g = max(dot(d, sun), 0.0);
      float a = atan(dot(d.xz, vec2(-f.y, f.x)), dot(d.xz, f)) / 6.2831853; vec3 c = texture2D(map, vec2(0.5 + a, sqrt(clamp(el, 0.00001, 0.998)))).rgb;
      #ifdef ENV
        c = min(c, vec3(2.8)); c = mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 0.30) * vec3(1.10, 1.04, 0.98);
        // A city is not an open field: sunlit walls glow warmly low in the sky, most of all those facing the sun, which stand opposite it.
        float wall = 1.0 - smoothstep(0.02, 0.42, el), facing = max(dot(-d.xz, f), 0.0);
        c = mix(c, vec3(1.12, 0.82, 0.55) * (0.50 + 1.25 * facing), 0.55 * wall);
        c = mix(vec3(0.58, 0.46, 0.34), c, smoothstep(-0.03, 0.02, d.y)); // light bounced up from the ground
      #else
        c = mix(hazeColor(d), c, smoothstep(-0.002, 0.03, el));
        c += vec3(1.0, 0.72, 0.42) * (0.55 * pow(g, 90.0) + 1.6 * pow(g, 900.0) + 60.0 * smoothstep(0.99985, 0.99996, g));
      #endif
      gl_FragColor = vec4(c, 1.0);
    }`,
});
