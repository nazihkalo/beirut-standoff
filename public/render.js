// Renderer, sun, sky, haze and the final image. Game code only calls the methods of View.
//
// One frame: sun shadows (3 levels) -> scene into a multisampled HDR target -> at half size: shading and light bounced between
// surfaces, sunlight in the air, reflections on wet ground, each steadied over several frames -> bloom -> eye adaptation
// -> one last pass that combines them, tone maps and grades. The alpha of the HDR target says how dry a surface is (see ground.js).
// Works with any three.js material: shadows and haze are patched into the shared shader chunks below.
import * as THREE from 'three';
import { LITE } from './device.js';
import { facadesOver } from './facadekit.js';
import { SUN_DIR, SUN_COLOR, SUN_POWER, SUN_AIR, HAZE, vec, bakeSky, skyMaterial } from './sky.js';

// ---------- the look, in one place (the sun and the sky are in sky.js) ----------
const EXPOSURE = 0.60, KEY = 0.42; // KEY: the average brightness that needs no correction
export { SUN_DIR };

// ---------- shader chunks shared by all materials ----------
const C = THREE.ShaderChunk;
/** The haze of the city that is about to be shown, for every material. */
function haze() { C.fog_pars_fragment = `#ifdef USE_FOG\n uniform vec3 fogColor; uniform float fogDensity; varying vec3 vHaze;\n${HAZE}\n#endif\n`; }
if (!C.fog_fragment.includes('hazeColor')) {
  C.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vHaze;\n#endif\n';
  C.fog_vertex = '#ifdef USE_FOG\n vHaze = transpose(mat3(viewMatrix)) * mvPosition.xyz;\n#endif\n';
  haze();
  C.fog_fragment = `#ifdef USE_FOG
    // Haze lies low and thins out with height (scale 70 m), so rooftops and high viewpoints see far. The last term hides the edge of the map.
    float hazeD = length(vHaze), hazeY = clamp(vHaze.y / 70.0, -6.0, 6.0), hazeF = hazeD / 1150.0;
    float hazeK = hazeD * fogDensity * exp(-max(cameraPosition.y, 0.0) / 70.0) * (abs(hazeY) < 0.01 ? 1.0 : (1.0 - exp(-hazeY)) / hazeY);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, hazeColor(vHaze / max(hazeD, 0.001)), 1.0 - exp(-hazeK - (fogColor.r > 0.9 ? pow(hazeD / 6500.0, 3.0) + hazeD / 24000.0 : pow(hazeF, 6.0)))); // a white fog colour marks the whole city, which has no edge to hide
  #endif\n`;
  // The first three shadowed directional lights are one sun with a near, middle and far shadow map.
  const head = '#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )';
  if (!C.lights_fragment_begin.includes(head)) throw new Error('three.js changed its light shader: update render.js');
  C.lights_fragment_begin = C.lights_fragment_begin.replace(head, `
#if ( NUM_DIR_LIGHT_SHADOWS == 3 ) && defined( RE_Direct )
  getDirectionalLightInfo( directionalLights[ 0 ], directLight );
  #ifdef USE_SHADOWMAP
  if ( receiveShadow && dot( geometryNormal, directLight.direction ) > 0.0 ) {
    vec2 e0 = abs( vDirectionalShadowCoord[ 0 ].xy - 0.5 ), e1 = abs( vDirectionalShadowCoord[ 1 ].xy - 0.5 ), e2 = abs( vDirectionalShadowCoord[ 2 ].xy - 0.5 );
    float k0 = 1.0 - smoothstep( 0.42, 0.49, max( e0.x, e0.y ) ), k1 = 1.0 - smoothstep( 0.42, 0.49, max( e1.x, e1.y ) ), k2 = 1.0 - smoothstep( 0.42, 0.49, max( e2.x, e2.y ) );
    float sunlit = 1.0;
    #define SUN_SHADOW( n ) getShadow( directionalShadowMap[ n ], directionalLightShadows[ n ].shadowMapSize, 1.0, directionalLightShadows[ n ].shadowBias, directionalLightShadows[ n ].shadowRadius, vDirectionalShadowCoord[ n ] )
    if ( k0 < 1.0 && k1 < 1.0 && k2 > 0.0 ) sunlit = mix( 1.0, SUN_SHADOW( 2 ), k2 );
    if ( k0 < 1.0 && k1 > 0.0 ) sunlit = mix( sunlit, SUN_SHADOW( 1 ), k1 );
    if ( k0 > 0.0 ) sunlit = mix( sunlit, SUN_SHADOW( 0 ), k0 );
    directLight.color *= sunlit;
  }
  #endif
  RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#elif ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )`);
}

/** Nothing to fetch: the sky is made on the graphics card. */
export async function preload() {}

// ---------- full-screen passes ----------
const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const pass = (fragmentShader, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, defines, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])) });

const DEPTH = /* glsl */`
uniform sampler2D tDepth; uniform vec2 nearFar, tanHalf;
vec3 rayAt(vec2 uv) { return vec3((uv * 2.0 - 1.0) * tanHalf, -1.0); }
float zAt(vec2 uv) { return nearFar.x * nearFar.y / (nearFar.y - texture2D(tDepth, uv).x * (nearFar.y - nearFar.x)); } // distance along the view axis
// Position of the depth pixel nearest to uv. Using that pixel's own centre keeps slanted walls perfectly flat.
vec3 posAt(vec2 uv) { vec2 s = vec2(textureSize(tDepth, 0)); uv = (floor(uv * s) + 0.5) / s; return rayAt(uv) * zAt(uv); }`;
const AO = /* glsl */`varying vec2 vUv; uniform vec2 texel; uniform sampler2D tColor; uniform float tick; ${DEPTH}
void main() {
  vec3 P = posAt(vUv); float z = -P.z; if (z > 160.0) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
  vec2 ex = vec2(texel.x, 0.0), ey = vec2(0.0, texel.y);
  vec3 r = posAt(vUv + ex) - P, l = P - posAt(vUv - ex), u = posAt(vUv + ey) - P, d = P - posAt(vUv - ey);
  vec3 N = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
  ivec2 px = ivec2(gl_FragCoord.xy) & 3; float phi = fract(float((px.x * 5 + px.y * 7 + (px.x ^ px.y) * 3) & 15) / 16.0 + tick), sum = 0.0;
  float R = 1.5 + z * 0.03; vec2 scale = R / (z * tanHalf * 2.0); scale *= min(1.0, 0.25 / scale.y);
  for (int i = 0; i < SAMPLES; i++) {
    float k = (float(i) + phi) / float(SAMPLES), a = (float(i) * 2.39996 + phi * 6.28318); k = 0.03 + k * k;
    vec2 q = vUv + vec2(cos(a), sin(a)) * scale * k; vec3 v = posAt(q) - P; float vv = dot(v, v);
    sum += max(0.0, dot(v, N) / (sqrt(vv) + 0.02) - 0.10 - z * 0.001) * max(0.0, 1.0 - vv / (R * R));
  }
  float ao = clamp(1.0 - 4.2 * sum / float(SAMPLES), 0.0, 1.0);
  if (z < 40.0) { // contact shading: a tight second ring under feet, tyres, posts and kerbs
    float r2 = 0.32, near = 0.0; scale = r2 / (z * tanHalf * 2.0);
    for (int i = 0; i < 6; i++) {
      float k = (float(i) + phi) / 6.0, a = float(i) * 2.39996 + phi * 6.28318 + 1.0;
      vec3 v = posAt(vUv + vec2(cos(a), sin(a)) * scale * (0.1 + 0.9 * k)) - P; float vv = dot(v, v);
      near += max(0.0, dot(v, N) / (sqrt(vv) + 0.01) - 0.12 - z * 0.004) * max(0.0, 1.0 - vv / (r2 * r2 * 1.5));
    }
    ao *= 1.0 - min(0.65, 3.0 * near / 6.0) * (1.0 - smoothstep(22.0, 40.0, z));
  } ao = mix(ao, 1.0, smoothstep(90.0, 160.0, z));
  vec3 gi = vec3(0.0);
  #ifdef BOUNCE
    // One bounce of light: what nearby surfaces send to this one. Fires light the road, sunlit walls warm the shade.
    float R2 = 3.5 + z * 0.06; scale = R2 / (z * tanHalf * 2.0); scale *= min(1.0, 0.45 / scale.y);
    for (int i = 0; i < BOUNCE; i++) {
      float k = (float(i) + phi) / float(BOUNCE), a = float(i) * 2.39996 + phi * 6.28318 + 2.0; vec2 q = vUv + vec2(cos(a), sin(a)) * scale * (0.04 + 0.96 * k * k);
      if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) continue;
      vec3 v = posAt(q) - P; float vv = dot(v, v), face = max(0.0, dot(v, N) / (sqrt(vv) + 0.05) - 0.05);
      gi += min(texture2D(tColor, q).rgb, vec3(7.0)) * face * k / (1.0 + vv / (R2 * R2) * 3.0);
    }
    gi *= 3.2 / float(BOUNCE) * (1.0 - smoothstep(90.0, 160.0, z));
  #endif
  gl_FragColor = vec4(gi, ao);
}`;
const AO_BLUR = /* glsl */`varying vec2 vUv; uniform sampler2D tAO; uniform vec2 texel; ${DEPTH}
void main() { // the noise repeats every 4x4 pixels, so a 4x4 box that stops at depth edges removes it
  float z = zAt(vUv), w = 0.0; vec4 s = vec4(0.0);
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) {
    vec2 q = vUv + (vec2(x, y) - 1.5) * texel; float k = max(0.001, 1.0 - abs(zAt(q) - z) / (0.15 + z * 0.03)); s += texture2D(tAO, q) * k; w += k;
  }
  gl_FragColor = s / w;
}`;
// Blends this frame's noisy result with the last ones, following the camera. Old values are held to the range of their new neighbours, so nothing trails.
const STEADY = /* glsl */`varying vec2 vUv; uniform sampler2D tNew, tOld; uniform mat4 back; uniform vec2 texel; uniform float keep; ${DEPTH}
void main() {
  vec4 c = texture2D(tNew, vUv), lo = c, hi = c, m = c;
  for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) if (x != 0 || y != 0) { vec4 q = texture2D(tNew, vUv + vec2(x, y) * texel); lo = min(lo, q); hi = max(hi, q); m += q; }
  vec4 room = (hi - lo) * 0.35 + 0.01, p = back * vec4(posAt(vUv), 1.0); vec2 u = p.xy / p.w * 0.5 + 0.5;
  float ok = p.w > 0.0 && u.x > 0.0 && u.y > 0.0 && u.x < 1.0 && u.y < 1.0 ? keep : 0.0;
  gl_FragColor = mix(mix(c, m / 9.0, 0.35), clamp(texture2D(tOld, u), lo - room, hi + room), ok);
}`;
// Sunlight caught by dust, sea air and smoke: a march from the eye through the shadow maps. rgb: light added, a: how much of the picture still comes through.
const dust = (n) => (n * SUN_AIR ? String(+(n * SUN_AIR).toFixed(8)) : '0.0'); // `map.light.air` of the city
const AIR = () => /* glsl */`varying vec2 vUv; uniform highp sampler2DShadow s0, s1, s2; uniform mat4 m0, m1, m2, eye; uniform float tick; ${DEPTH}
float lit(vec3 w) {
  vec3 c = (m0 * vec4(w, 1.0)).xyz; if (max(abs(c.x - 0.5), abs(c.y - 0.5)) < 0.49) return texture(s0, c - vec3(0.0, 0.0, 0.0002));
  c = (m1 * vec4(w, 1.0)).xyz; if (max(abs(c.x - 0.5), abs(c.y - 0.5)) < 0.49) return texture(s1, c - vec3(0.0, 0.0, 0.0004));
  c = (m2 * vec4(w, 1.0)).xyz; if (max(abs(c.x - 0.5), abs(c.y - 0.5)) < 0.49) return texture(s2, c - vec3(0.0, 0.0, 0.0008)); return 1.0;
}
void main() {
  vec3 r = rayAt(vUv); float z = min(zAt(vUv), 260.0), len = length(r) * z; vec3 o = eye[3].xyz, d = normalize(mat3(eye) * r);
  float phi = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + tick), g = 0.72, mu = dot(d, ${vec(SUN_DIR)}), ph = 0.10 + 0.9 * (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mu, 1.5) * 0.13, T = 1.0, sum = 0.0, was = 0.0;
  for (int i = 0; i < MARCH; i++) {
    float k = (float(i) + phi) / float(MARCH), t = len * k * k, dt = len * (2.0 * k) / float(MARCH); vec3 w = o + d * t;
    float a = (${dust(0.0016)} * exp(-max(w.y, 0.0) / 25.0) + ${dust(0.00035)}) * dt, e = exp(-a); sum += T * (1.0 - e) * lit(w); T *= e;
  }
  gl_FragColor = vec4(${vec(SUN_COLOR)} * ${(SUN_POWER * 0.62).toFixed(2)} * ph * sum, T);
}`;
// Mirror images on wet ground, found by following the reflected ray across the picture. a: how sure we are.
const MIRROR = /* glsl */`varying vec2 vUv; uniform sampler2D tColor; uniform mat4 eye, proj; uniform vec3 up; uniform float tick; ${DEPTH}
void main() {
  gl_FragColor = vec4(0.0); float wet = 1.0 - texture2D(tColor, vUv).a; if (wet < 0.03) return;
  vec3 P = posAt(vUv); float y = dot(eye * vec4(P, 1.0), vec4(0.0, 1.0, 0.0, 0.0)), z = -P.z; if (y > 0.3 || y < -0.5 || z > 90.0) return;
  float phi = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + tick); vec3 V = normalize(P), D = reflect(V, up), last = P; float s = 0.12 + z * 0.01, t = s * phi + 0.02; P += up * 0.02;
  for (int i = 0; i < 36; i++) {
    vec3 q = P + D * t; vec4 c = proj * vec4(q, 1.0); vec2 u = c.xy / c.w * 0.5 + 0.5; if (c.w <= 0.0 || u.x < 0.0 || u.x > 1.0 || u.y > 1.0 || u.y < 0.0) return;
    float gap = -q.z - zAt(u);
    if (gap > 0.0 && gap < s * 1.6 + 0.25) {
      vec3 a = last, b = q; for (int j = 0; j < 5; j++) { vec3 m = (a + b) * 0.5; c = proj * vec4(m, 1.0); u = c.xy / c.w * 0.5 + 0.5; if (-m.z > zAt(u)) b = m; else a = m; }
      vec2 e = smoothstep(vec2(0.0), vec2(0.08), u) * smoothstep(vec2(0.0), vec2(0.08), 1.0 - u); gl_FragColor = vec4(min(texture2D(tColor, u).rgb, vec3(9.0)), e.x * e.y); return;
    }
    last = q; t += s; s *= 1.16;
  }
}`;
const METER = /* glsl */`uniform sampler2D tex, tOld; uniform float rate;
void main() { float s = 0.0, n = 0.0; for (int y = 0; y < 9; y++) for (int x = 0; x < 12; x++) { vec2 u = (vec2(x, y) + 0.5) / vec2(12.0, 9.0), c = u - 0.5; float w = 1.0 - 1.1 * dot(c, c) * 2.0; s += log(0.02 + min(dot(texture2D(tex, u).rgb, vec3(0.2126, 0.7152, 0.0722)), 4.0)) * w; n += w; }
  gl_FragColor = vec4(mix(texelFetch(tOld, ivec2(0), 0).r, exp(s / n), rate)); }`;
const DOWN = /* glsl */`varying vec2 vUv; uniform sampler2D tex; uniform vec2 texel; uniform float cut;
void main() {
  vec3 c = vec3(0.0); for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) c += min(texture2D(tex, vUv + (vec2(x, y) - 0.5) * 2.0 * texel).rgb, vec3(12.0)) * 0.25;
  float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * (cut > 0.0 ? max(0.0, l - cut) / max(l, 0.001) : 1.0), 1.0);
}`;
const UP = /* glsl */`varying vec2 vUv; uniform sampler2D tex, base; uniform vec2 texel;
void main() {
  vec3 c = vec3(0.0); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) c += texture2D(tex, vUv + vec2(x, y) * texel).rgb * float((2 - abs(x)) * (2 - abs(y))) / 16.0;
  gl_FragColor = vec4(texture2D(base, vUv).rgb + c, 1.0);
}`;
const FINAL = /* glsl */`varying vec2 vUv; uniform sampler2D tex, tAO, tAir, tMirror, tBloom, tMeter; uniform float exposure, tick; uniform vec2 size, small; uniform vec3 up; ${DEPTH}
// ACES filmic curve, fit by Stephen Hill
vec3 film(vec3 c) {
  c = mat3(0.59719, 0.076, 0.0284, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * c;
  c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081);
  return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0);
}
void main() {
  vec4 full = texture2D(tex, vUv); vec3 c = full.rgb; vec2 px = 1.0 / size;
  #ifdef USE_AO
    // The half-size pictures, read without bleeding over the edges of things.
    float z = zAt(vUv), n = 0.0; vec4 near = vec4(0.0), air = vec4(0.0), glass = vec4(0.0); vec2 at = vUv * small - 0.5, f = fract(at); at = (floor(at) + 0.5) / small;
    for (int i = 0; i < 4; i++) { vec2 o = vec2(i & 1, i >> 1), q = at + o / small, b = mix(1.0 - f, f, o); float k = (b.x * b.y + 0.001) * max(0.002, 1.0 - abs(zAt(q) - z) / (0.1 + z * 0.04));
      near += texture2D(tAO, q) * k; n += k;
      #ifdef USE_AIR
        air += texture2D(tAir, q) * k; glass += texture2D(tMirror, q) * k;
      #endif
    } near /= n; air /= n; glass /= n;
    #ifdef USE_AIR
      if (full.a < 0.98) { float cosV = clamp(dot(-normalize(rayAt(vUv)), up), 0.0, 1.0), F = 0.02 + 0.98 * pow(1.0 - cosV, 5.0), w = clamp((1.0 - full.a) * 1.02, 0.0, 1.0) * glass.a; c = c * (1.0 - w * clamp(F * 4.0, 0.0, 0.92)) + glass.rgb / max(glass.a, 0.05) * F * w; }
    #endif
    // Occlusion only blocks sky light, so it counts less where the sun shines.
    float ao = near.a, lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
    vec3 base = c / (lum + 0.12); // about the colour of the surface itself
    c *= mix(vec3(1.0), mix(vec3(ao), vec3(1.0), vec3(0.10, 0.06, 0.03) * (1.0 - ao)), mix(1.0, 0.45, smoothstep(0.35, 1.3, lum)));
    c += near.rgb * base * 0.22 * step(z, 160.0);
    #ifdef USE_AIR
      c = c * air.a + air.rgb;
    #endif
  #endif
  { vec3 a = texture2D(tex, vUv + vec2(px.x, 0.0)).rgb, b = texture2D(tex, vUv - vec2(px.x, 0.0)).rgb, e = texture2D(tex, vUv + vec2(0.0, px.y)).rgb, g = texture2D(tex, vUv - vec2(0.0, px.y)).rgb, d = full.rgb - (a + b + e + g) * 0.25; c += clamp(d, -0.12 * full.rgb, 0.12 * full.rgb); } // crisp, never ringing
  c += texture2D(tBloom, vUv).rgb * 0.06;
  vec2 v = vUv - 0.5; c *= 1.0 - 0.38 * dot(v, v);
  #ifdef USE_AO
    c *= clamp(pow(KEY / max(texelFetch(tMeter, ivec2(0), 0).r, 0.01), 0.45), 0.70, 1.32); // the eye adapts, but not all the way
  #endif
  c = film(c * exposure / 0.6);
  c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  c += 0.55 * c * (1.0 - c) * (1.0 - c) * (c - 0.30); // a little more contrast in the low mids; black, white and highlights stay
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, 1.08);
  c += vec3(-0.003, 0.0, 0.006) * (1.0 - smoothstep(0.0, 0.45, l)) + vec3(0.010, 0.004, -0.008) * smoothstep(0.45, 1.0, l); // cool shade, warm light
  c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0; // hides banding in the sky
  c += (fract(sin(dot(gl_FragCoord.xy + tick * 97.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.016 * (1.0 - l); // a trace of film grain
  gl_FragColor = vec4(c, 1.0);
}`;

// Blends one mip level of one face of the street cube into the environment map.
const STREET = /* glsl */`varying vec2 vUv; uniform samplerCube tex; uniform int face; uniform float lod, mixK;
void main() {
  vec2 p = vUv * 2.0 - 1.0; float s = p.x, t = p.y;
  vec3 d = face == 0 ? vec3(1.0, -t, -s) : face == 1 ? vec3(-1.0, -t, s) : face == 2 ? vec3(s, 1.0, t) : face == 3 ? vec3(s, -1.0, -t) : face == 4 ? vec3(s, -t, 1.0) : vec3(-s, -t, -1.0);
  gl_FragColor = vec4(min(textureLod(tex, d, lod).rgb, vec3(5.0)), mixK);
}`;

/** From best to fastest. */
const LEVELS = LITE ? [ // phones: no ambient shading or street reflections, and never more than `max` pixels
  { k: 1, cap: 1.5, max: 1.1e6, ao: 0, msaa: 4, street: 0, detail: 0.6, mid: 0 }, { k: 1, cap: 1.25, max: 8e5, ao: 0, msaa: 4, street: 0, detail: 0.55, mid: 0 },
  { k: 1, cap: 1, max: 6e5, ao: 0, msaa: 2, street: 0, detail: 0.5, mid: 0 }, { k: 0.8, cap: 0.8, max: 4e5, ao: 0, msaa: 2, street: 0, detail: 0.45, mid: 0 }] : [ // k and cap set the pixels, detail shortens the switch distances of props, mid is the middle shadow map
  { k: 1, cap: 2, ao: 10, bounce: 14, air: 20, msaa: 4, street: 1, detail: 1.3, mid: 1 }, { k: 1, cap: 1.5, max: 3.2e6, ao: 10, bounce: 10, air: 14, msaa: 4, street: 1, detail: 1, mid: 1 },
  { k: 0.85, cap: 1, ao: 6, bounce: 6, air: 10, msaa: 4, street: 1, detail: 0.7, mid: 1 }, // "Medium" in the menu
  { k: 0.75, cap: 0.9, ao: 0, msaa: 4, street: 0, detail: 0.6, mid: 0 }, { k: 0.65, cap: 0.75, ao: 0, msaa: 2, street: 0, detail: 0.5, mid: 0 }]; // the last one is "Low"
/** Pictures drawn after the game stops: enough for the wide shadow map (every 90 frames), a new street reflection (72) and everything that is steadied over several frames. */
const SETTLE = 90;
/** Then one turn in 15, until about half a minute has passed. A graphics chip that has slept needs three or four times as long for its first pictures, and most pauses are short. */
const DOZE = 15, SLEEP = 1800;
/** Where Automatic starts, and as far up as it goes. On computers the level above it is "Ultra", which has to be chosen. */
export const BEST = LITE ? 0 : 1;
const pixels = (q) => Math.min(devicePixelRatio * q.k, q.cap);
// Half-width in metres, bias, normal offset, blur in texels, frames between updates.
const CASCADES = [{ r: 27, bias: -0.00003, nb: 0.03, blur: 1.6, every: 1 }, { r: 95, bias: -0.00008, nb: 0.1, blur: 1.4, every: 3 }, { r: 310, bias: -0.0002, nb: 0.3, blur: 1.2, every: 90 }];

export class View {
  constructor(canvas, scene, camera, world) {
    haze(); this.spread = !!world?.wide && !world.wide.city.core; this.rest = 0; // a city of towers: never two extra views of it (a coarse shadow map, a face of the street reflections) in one frame, see placeSuns and reflect
    Object.assign(this, { scene, camera, frame: 0, still: 0, focus: new THREE.Vector3(), w: 1, h: 1, level: BEST, autoQuality: true, slow: { list: [], good: 0, bad: 0, fails: {}, last: 0, before: 0, wait: 120 } });
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.info.autoReset = false; r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;

    this.suns = CASCADES.map((c, i) => {
      const s = new THREE.DirectionalLight(SUN_COLOR, i ? 0 : SUN_POWER); s.castShadow = true; s.name = 'sun' + i;
      s.shadow.mapSize.setScalar(LITE ? 1024 : 2048); s.shadow.bias = c.bias; s.shadow.normalBias = c.nb; s.shadow.radius = c.blur; s.shadow.autoUpdate = false; s.shadow.needsUpdate = true;
      Object.assign(s.shadow.camera, { left: -c.r, right: c.r, top: c.r, bottom: -c.r, near: 1, far: 900 });
      s.layers.enable(1); scene.add(s, s.target); return s; // layer 1: the street reflections are sunlit too
    });
    this.sun = this.suns[0];
    const look = new THREE.Matrix4().lookAt(SUN_DIR, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)); // axes of the shadow maps
    this.ax = new THREE.Vector3(); this.ay = new THREE.Vector3(); look.extractBasis(this.ax, this.ay, new THREE.Vector3());

    this.skyMap = bakeSky(r); this.dome = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), skyMaterial(this.skyMap.texture, false));
    this.dome.renderOrder = -10; this.dome.frustumCulled = false; scene.add(this.dome);
    scene.fog = new THREE.FogExp2(0x9fb6d0, 0.0005); // colour and falloff come from the patched chunks above
    const envScene = new THREE.Scene(), ball = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), skyMaterial(this.skyMap.texture, true)); envScene.add(ball);
    const pm = new THREE.PMREMGenerator(r); this.env = pm.fromScene(envScene, 0, 0.1, 100); scene.environment = this.env.texture;
    pm.dispose(); ball.geometry.dispose(); ball.material.dispose();
    // The street around the player, photographed one face at a time, replaces the sharp levels of that map. Rough surfaces keep the calm sky light.
    this.cube = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.cubeCam = new THREE.CubeCamera(1.1, 260, this.cube); this.cubeCam.layers.set(1); this.street = pass(STREET, { tex: this.cube.texture, face: 0, lod: 0, mixK: 1 });
    Object.assign(this.street, { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, transparent: true }); this.shot = null; this.shotStep = -1; this.sorted = new WeakSet();

    // Post-processing.
    const depth = { tDepth: null, nearFar: new THREE.Vector2(), tanHalf: new THREE.Vector2() }, v2 = () => new THREE.Vector2();
    this.ao = pass(AO, { ...depth, texel: v2(), tColor: null, tick: 0 }, { SAMPLES: 10, BOUNCE: 14 }); this.aoBlur = pass(AO_BLUR, { ...depth, tAO: null, texel: v2() });
    this.down = pass(DOWN, { tex: null, texel: v2(), cut: 0 }); this.up = pass(UP, { tex: null, base: null, texel: v2() });
    const m4 = () => new THREE.Matrix4(), up = this.up3 = new THREE.Vector3(0, 1, 0);
    this.steady = pass(STEADY, { ...depth, tNew: null, tOld: null, back: m4(), texel: v2(), keep: 0 });
    this.air = pass(AIR(), { ...depth, s0: null, s1: null, s2: null, m0: m4(), m1: m4(), m2: m4(), eye: m4(), tick: 0 }, { MARCH: 20 });
    this.mirror = pass(MIRROR, { ...depth, tColor: null, eye: m4(), proj: m4(), up, tick: 0 });
    this.meter = pass(METER, { tex: null, tOld: null, rate: 1 }); this.eyes = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false }));
    this.back = m4(); this.wasVP = m4(); this.fresh = true;
    this.final = pass(FINAL, { ...depth, tex: null, tAO: null, tAir: null, tMirror: null, tMeter: null, tBloom: null, exposure: EXPOSURE, size: v2(), small: v2(), up, tick: 0 }, { USE_AO: 1, USE_AIR: 1, KEY });
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.quad = new THREE.Mesh(tri, this.final); this.quad.frustumCulled = false; this.quadCam = new THREE.Camera();
    this.targets = [];
  }

  /** (x, z) is what the player looks at. Call after moving the camera. */
  follow(x, z, y = 0) { this.focus.set(x, y, z); this.wake(); }
  /** Something in the picture is new: the next pictures have to be drawn, also while the game is paused. */
  wake() { this.still = 0; }
  /** One turn of the game loop. Behind a dialog nothing moves, so after SETTLE more pictures the last one stays on the screen, renewed now and then at first. */
  beat(paused, dt) {
    if (!paused) this.wake();
    const n = this.still++;
    if (n < SETTLE || (n < SLEEP && n % DOZE === 0)) this.render(dt); else this.slow.last = 0; // a rest is no slow frame, see measure()
  }

  /** Centres each shadow map in front of the camera, moving in whole texels so that shadow edges do not swim. */
  placeSuns() {
    const cam = this.camera, e = cam.matrixWorld.elements, L = Math.hypot(e[8], e[10]) || 1, fx = -e[8] / L, fz = -e[10] / L, y = this.focus.y, high = cam.position.y > y + 14;
    this.suns.forEach((s, i) => {
      if (i === 1 && !LEVELS[this.level].mid) { // parked far away, so the shader falls through to the coarse map; the light itself stays, or every shader would compile again
        if (s.a !== 1e6) { s.a = s.b = 1e6; s.target.position.set(1e5, 0, 1e5); s.position.copy(s.target.position).addScaledVector(SUN_DIR, 450); s.shadow.needsUpdate = true; } return;
      }
      const c = CASCADES[i], ahead = c.r * 0.66, x = high ? this.focus.x : cam.position.x + fx * ahead, z = high ? this.focus.z : cam.position.z + fz * ahead;
      const step = 2 * c.r / s.shadow.mapSize.x * (i === 2 ? 64 : i ? 24 : 1), p = (a) => Math.round((x * a.x + y * a.y + z * a.z) / step) * step, a = p(this.ax), b = p(this.ay);
      // Buildings hardly change, so the coarse maps redraw only after some movement or now and then, and never both in one frame.
      const moved = a !== s.a || b !== s.b; if (!moved && (this.frame + i) % c.every) return;
      if (i === 2 && this.suns[1].shadow.needsUpdate && s.a !== undefined && Math.abs(a - s.a) + Math.abs(b - s.b) < 60) return;
      if (LITE && s.a !== undefined && Math.abs(a - s.a) + Math.abs(b - s.b) < 60) { // a phone never draws two shadow maps in one frame: the close one leaves a single frame to the wide one
        if (i === 0 && this.turn) return; if (i === 2 && !this.turn) { this.turn = true; return; } } if (i === 2) this.turn = false;
      if (this.spread && i === 2 && s.a !== undefined && this.suns[1].shadow.needsUpdate) { this.suns[1].shadow.needsUpdate = false; this.suns[1].a = undefined; } // the middle map keeps its old picture for one more frame
      s.a = a; s.b = b; s.target.position.set(0, 0, 0).addScaledVector(this.ax, a).addScaledVector(this.ay, b);
      // Slide along the light so that the target lies on the ground; this does not change the picture, only the depth range.
      s.target.position.addScaledVector(SUN_DIR, (y - s.target.position.y) / SUN_DIR.y);
      s.position.copy(s.target.position).addScaledVector(SUN_DIR, 450); s.shadow.needsUpdate = true;
    });
  }

  // ---------- street reflections ----------
  shootFace(i) {
    const r = this.renderer, cc = this.cubeCam; if (cc.coordinateSystem !== r.coordinateSystem) { cc.coordinateSystem = r.coordinateSystem; cc.updateCoordinateSystem(); }
    cc.position.copy(this.shot); cc.updateMatrixWorld(true); this.dome.position.copy(this.shot);
    const c = cc.children[i]; if (i === 3) { c.near = Math.max(0.2, this.shot.y - 0.6); c.updateProjectionMatrix(); } // looking down: skip whoever stands here, keep the ground
    const auto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; this.cube.texture.mipmapsAutoUpdate = i === 5;
    r.setRenderTarget(this.cube, i); r.render(this.scene, cc.children[i]); r.shadowMap.autoUpdate = auto;
  }
  blendStreet(k) {
    const r = this.renderer, u = this.street.uniforms; r.autoClear = false; u.mixK.value = k; this.quad.material = this.street;
    for (let m = 0; m < 3; m++) for (let f = 0; f < 6; f++) { this.env.viewport.set(0, 0, 256 >> m, 256 >> m); u.face.value = f; u.lod.value = m; r.setRenderTarget(this.env, f, m); r.render(this.quad, this.quadCam); }
    r.autoClear = true;
  }
  /** One face every 4th frame, then a soft blend, then rest until the player has moved on. */
  reflect() {
    const p = this.camera.position; if (!LEVELS[this.level].street || p.y > this.focus.y + 14) return;
    const far = this.shot ? Math.hypot(p.x - this.shot.x, p.z - this.shot.z) : 1e9, FADE = 12;
    if (far > (this.spread && this.shot ? 200 : 60)) { this.shot = p.clone(); for (let i = 0; i < 6; i++) this.shootFace(i); this.blendStreet(1); this.shotStep = -1; return; } // first frame, or a jump across town
    if (this.shotStep < 0) { if (far < 7) return; this.shot = p.clone(); this.shotStep = 0; }
    if (this.spread) { if (++this.rest < 4 || (this.shotStep < 6 && this.rest < 16 && (this.suns[1].shadow.needsUpdate || this.suns[2].shadow.needsUpdate))) return; this.rest = 0; } else if (this.frame % 4) return; const n = this.shotStep++;
    if (n < 6) this.shootFace(n); else if (n < 6 + FADE) this.blendStreet(1 / (6 + FADE - n)); else this.shotStep = -1;
  }
  /** Compiles every shader and uploads every texture behind the loading screen, so nothing stutters at first sight. */
  async warm() {
    const r = this.renderer, cam = this.camera, rest = () => new Promise((d) => setTimeout(d)); if (!this.hdr) this.allocate(); this.sortCasters(); // rest: lets the loading bar move
    r.setRenderTarget(this.hdr); await r.compileAsync(this.scene, cam); r.setRenderTarget(null);
    // Drawing everything once, hidden detail levels included, also builds the shadow shaders and uploads the geometry.
    const maps = new Set(), back = []; this.scene.traverse((o) => { for (const m of [].concat(o.material || [])) for (const t of Object.values(m)) if (t?.isTexture && t.image) maps.add(t); });
    let t0 = performance.now(); for (const t of maps) { r.initTexture(t); if (performance.now() - t0 > 40) { await rest(); t0 = performance.now(); } }
    this.scene.traverse((o) => {
      back.push([o, o.visible, o.frustumCulled, o.layers.mask, o.autoUpdate]); o.visible = true; if (o.isLOD) o.autoUpdate = false; // or it hides its other levels again
      if (o.isMesh) o.layers.enable(1); o.frustumCulled = false;
    });
    try { // the six reflection faces see other lights and layers than the player does, so they need their own turn
      this.shot = cam.position.clone(); this.shotStep = -1; this.redraw(); this.render(); await rest();
      if (LEVELS.some((q) => q.street)) for (let i = 0; i < 6; i++) { this.shootFace(i); await rest(); } // phones never show street reflections, and this doubles the shaders to prepare
    } finally { for (const [o, v, f, l, u] of back) { if (o.isLOD) o.autoUpdate = u; o.layers.mask = l; o.visible = v; o.frustumCulled = f; } }
    this.shot = null; this.redraw(); this.render(); this.slow.wait = 120;
    const gl = r.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); // wait until the graphics card has really done it all, still behind the loading screen
    this.warmed = true;
  }
  /** Makes all three shadow maps redraw with the next frame. */
  redraw() { for (const s of this.suns) s.a = undefined; }
  /** The next picture shows a place that was built unseen: its shadows, and eyes that are already used to its light. */
  arrive() { this.sortCasters(); this.redraw(); this.fresh = true; this.slow.last = 0; } // the black before it was no slow frame, see measure()
  /** Small things cast no shadow into the coarser maps, where they would be under a pixel or two. */
  sortCasters() {
    const small = new THREE.Vector3(); this.scene.traverse((o) => {
      if (!o.isMesh || !o.geometry || this.sorted.has(o) || (o.isInstancedMesh && !o.count)) return; this.sorted.add(o); if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      let k = 1; if (o.isInstancedMesh && o.count) { const e = o.instanceMatrix.array; k = Math.hypot(e[0], e[1], e[2]) || 1; } else k = o.getWorldScale(small).x;
      const R = o.geometry.boundingSphere.radius * k; if (R > 0.5) o.layers.enable(1); if (R > 1.7) o.layers.enable(2);
    });
    this.suns[1].shadow.camera.layers.set(1); this.suns[2].shadow.camera.layers.set(2);
  }

  resize(w, h) { this.w = w; this.h = h; this.allocate(); }
  setQuality(level) { this.level = Math.max(0, Math.min(LEVELS.length - 1, level)); this.allocate(); }
  allocate() {
    this.wake(); // a new size or quality empties the canvas
    const q = LEVELS[this.level], r = this.renderer; r.setPixelRatio(Math.min(pixels(q), Math.sqrt((q.max || 1e9) / (this.w * this.h)))); r.setSize(this.w, this.h, false);
    const { x: W, y: H } = r.getDrawingBufferSize(new THREE.Vector2()), half = [Math.max(1, W >> 1), Math.max(1, H >> 1)];
    for (const t of this.targets) t.dispose();
    const rt = (w, h, o = {}) => { const t = new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { type: THREE.HalfFloatType, depthBuffer: false, ...o }); this.targets.push(t); return t; };
    this.targets = [];
    this.hdr = rt(W, H, { samples: q.msaa, depthBuffer: true, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) });
    this.aoA = this.aoB = null; this.pairs = {}; this.fresh = true; if (q.ao) { this.aoA = rt(...half); this.aoB = rt(...half); for (const k of q.air ? ['near', 'air', 'mirror'] : ['near']) this.pairs[k] = [rt(...half), rt(...half)]; }
    this.mips = [2, 3, 4, 5, 6].map((k) => rt(W >> k, H >> k)); this.ups = [2, 3, 4, 5].map((k) => rt(W >> k, H >> k));
    this.scene.userData.detail = q.detail; this.suns[0].shadow.camera.layers.set(q.mid ? 0 : 1); // low levels: no shadows from objects under half a metre
    const define = (m, want) => { let changed = false; for (const k in want) if (m.defines[k] !== want[k]) { changed = true; if (want[k]) m.defines[k] = want[k]; else delete m.defines[k]; } if (changed) m.needsUpdate = true; };
    if (q.ao) define(this.ao, { SAMPLES: q.ao, BOUNCE: q.bounce || undefined }); if (q.air) define(this.air, { MARCH: q.air }); define(this.final, { USE_AO: q.ao ? 1 : undefined, USE_AIR: q.air ? 1 : undefined });
  }
  run(mat, target, set) { for (const k in set) mat.uniforms[k].value = set[k]; this.quad.material = mat; this.renderer.setRenderTarget(target); this.renderer.render(this.quad, this.quadCam); }

  render(dt = 0) {
    const r = this.renderer, cam = this.camera; if (!this.hdr) this.allocate();
    this.measure(); r.info.reset(); if (!(this.frame++ % 120)) this.sortCasters();
    cam.updateMatrixWorld(); this.placeSuns(); this.reflect(); this.dome.position.copy(cam.position);
    r.setRenderTarget(this.hdr); r.render(this.scene, cam);
    r.shadowMap.autoUpdate = false;
    const half = this.aoA, set = {}, tick = this.frame * 0.61803 % 1;
    if (half) {
      const th = Math.tan(cam.fov * Math.PI / 360) / cam.zoom, texel = new THREE.Vector2(1 / half.width, 1 / half.height), odd = this.frame & 1, color = this.hdr.texture, eye = cam.matrixWorld;
      const d = { tDepth: this.hdr.depthTexture, nearFar: new THREE.Vector2(cam.near, cam.far), tanHalf: new THREE.Vector2(th * cam.aspect, th) }; this.up3.set(0, 1, 0).transformDirection(cam.matrixWorldInverse);
      this.back.multiplyMatrices(this.wasVP, eye); // from this camera's space to where the last frame drew it
      const steady = (k, keep) => { const p = this.pairs[k], out = p[odd]; this.run(this.steady, out, { ...d, tNew: this.aoB.texture, tOld: p[1 - odd].texture, back: this.back, texel, keep: this.fresh ? 0 : keep }); return out.texture; };
      this.run(this.ao, half, { ...d, texel, tColor: color, tick }); this.run(this.aoBlur, this.aoB, { ...d, texel, tAO: half.texture }); set.tAO = steady('near', 0.88);
      if (this.pairs.air) {
        const S = this.suns.map((s) => s.shadow); this.run(this.air, this.aoB, { ...d, s0: S[0].map.depthTexture, s1: S[1].map.depthTexture, s2: S[2].map.depthTexture, m0: S[0].matrix, m1: S[1].matrix, m2: S[2].matrix, eye, tick }); set.tAir = steady('air', 0.92);
        this.run(this.mirror, this.aoB, { ...d, tColor: color, eye, proj: cam.projectionMatrix, tick }); set.tMirror = steady('mirror', 0.8);
      }
      this.run(this.meter, this.eyes[odd], { tex: color, tOld: this.eyes[1 - odd].texture, rate: this.fresh ? 1 : 0.025 }); set.tMeter = this.eyes[odd].texture;
      Object.assign(set, d, { small: new THREE.Vector2(half.width, half.height) }); this.wasVP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.fresh = false;
    }
    const px = (t) => new THREE.Vector2(1 / t.width, 1 / t.height), M = this.mips, U = this.ups;
    M.forEach((m, i) => { const src = i ? M[i - 1] : this.hdr; this.run(this.down, m, { tex: src.texture, texel: px(src), cut: i ? 0 : 1.1 }); });
    for (let i = U.length - 1; i >= 0; i--) { const src = i === U.length - 1 ? M[i + 1] : U[i + 1]; this.run(this.up, U[i], { tex: src.texture, base: M[i].texture, texel: px(src) }); }
    this.run(this.final, null, { ...set, tex: this.hdr.texture, tBloom: U[0].texture, size: new THREE.Vector2(this.hdr.width, this.hdr.height), tick });
    r.shadowMap.autoUpdate = true;
  }

  /**
   * Steps quality down when frames stay slow, and carefully back up when they have been smooth for a while.
   * It judges the middle frame of a second, so a few long ones (loading, a new shader) do not count. A level that failed twice is not tried again.
   */
  measure() {
    const s = this.slow, now = performance.now(), ms = now - s.last; s.last = now;
    if (!this.autoQuality || !document.hasFocus?.() || ms > 250 || ms < 1) return; // hidden tab, loading, or two renders in one frame
    if (s.wait > 0) { s.wait--; return; }
    s.list.push(ms); if (s.list.length < 60) return;
    const mid = s.list.sort((a, b) => a - b)[30]; s.list = [];
    const same = (a, b) => pixels(a) === pixels(b) && a.ao === b.ao && a.air === b.air && a.detail === b.detail && a.mid === b.mid; // on a 1x screen some levels are equal
    if (mid > 21) {
      s.good = 0; if (++s.bad < 2) return; s.bad = 0; s.fails[this.level] = (s.fails[this.level] || 0) + 1;
      if (s.before && mid > s.before * 0.93) { this.autoQuality = false; this.setQuality(s.from); return; } // the last step gained nothing: the graphics card is not the limit
      let next = this.level + 1; while (next < LEVELS.length && same(LEVELS[next], LEVELS[this.level])) next++;
      if (next < LEVELS.length) { s.before = mid; s.from = this.level; s.wait = 60; this.setQuality(next); }
    } else {
      s.bad = 0; s.before = 0; const up = this.level - 1;
      if (up >= BEST && (s.fails[up] || 0) < 2 && ++s.good >= 10) { s.good = 0; s.wait = 60; this.setQuality(up); }
    }
  }

  dispose() {
    facadesOver(); for (const t of this.targets) t.dispose(); for (const t of this.eyes) t.dispose(); this.skyMap.dispose(); this.env.dispose(); this.cube.dispose(); this.street.dispose(); for (const s of this.suns) s.dispose();
    for (const m of [this.ao, this.aoBlur, this.steady, this.air, this.mirror, this.meter, this.dome.material, this.down, this.up, this.final]) m.dispose(); this.quad.geometry.dispose(); this.renderer.dispose(); this.renderer.forceContextLoss(); /* or the browser keeps about 1 GB of graphics memory for every game played */
  }
}
