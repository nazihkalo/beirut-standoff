// Renderer, sun, sky, haze and the final image. Game code only calls the methods of View.
//
// One frame: sun shadows (3 levels) -> scene into a multisampled HDR target -> half-size ambient occlusion
// -> bloom -> one last pass that combines them, tone maps and grades.
// Works with any three.js material: shadows and haze are patched into the shared shader chunks below.
import * as THREE from 'three';
import { LITE, asset, handOver } from './device.js';

// ---------- the look, in one place ----------
const EL = 38 * Math.PI / 180, AZ = [-0.77, 0.64]; // sun height matches the sky photo; it stands in the south-west (-x, +z)
export const SUN_DIR = new THREE.Vector3(AZ[0] * Math.cos(EL), Math.sin(EL), AZ[1] * Math.cos(EL)).normalize();
const SUN_COLOR = 0xffe2ba, SUN_POWER = 6.4, SKY_POWER = 1.0, EXPOSURE = 0.64;
const vec = (v) => `vec3(${[v.x, v.y, v.z].map((n) => n.toFixed(5)).join(',')})`;

const HAZE = /* glsl */`
vec3 hazeColor(vec3 dir) { // dir: unit vector from the eye, world space
  float s = max(dot(dir, ${vec(SUN_DIR)}), 0.0);
  return mix(vec3(0.62, 0.92, 1.34), vec3(1.75, 1.60, 1.36), 0.7 * pow(s, 5.0));
}`;

// ---------- shader chunks shared by all materials ----------
const C = THREE.ShaderChunk;
if (!C.fog_fragment.includes('hazeColor')) {
  C.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vHaze;\n#endif\n';
  C.fog_vertex = '#ifdef USE_FOG\n vHaze = transpose(mat3(viewMatrix)) * mvPosition.xyz;\n#endif\n';
  C.fog_pars_fragment = `#ifdef USE_FOG\n uniform vec3 fogColor; uniform float fogDensity; varying vec3 vHaze;\n${HAZE}\n#endif\n`;
  C.fog_fragment = `#ifdef USE_FOG
    // Haze lies low and thins out with height (scale 70 m), so rooftops and high viewpoints see far. The last term hides the edge of the map.
    float hazeD = length(vHaze), hazeY = clamp(vHaze.y / 70.0, -6.0, 6.0), hazeF = hazeD / 1150.0;
    float hazeK = hazeD * fogDensity * exp(-max(cameraPosition.y, 0.0) / 70.0) * (abs(hazeY) < 0.01 ? 1.0 : (1.0 - exp(-hazeY)) / hazeY);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, hazeColor(vHaze / max(hazeD, 0.001)), 1.0 - exp(-hazeK - pow(hazeF, 6.0)));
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

// ---------- sky ----------
let skyTex = null;
export async function preload() {
  if (skyTex) return;
  try {
    const t = await new THREE.TextureLoader().loadAsync(asset('assets/light/sky.webp'));
    t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; skyTex = handOver(t);
  } catch { console.warn('sky image missing, using a plain sky'); }
}
const skyMaterial = (env) => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
  uniforms: { map: { value: skyTex }, power: { value: SKY_POWER } },
  defines: { ...(env && { ENV: 1 }), ...(skyTex && { PHOTO: 1 }) },
  vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = 0.0; }', // never clipped by the far plane
  fragmentShader: `uniform sampler2D map; uniform float power; varying vec3 vDir; ${HAZE}
    void main() {
      vec3 d = normalize(vDir), sun = ${vec(SUN_DIR)}; vec2 f = normalize(sun.xz);
      float el = asin(clamp(d.y, -1.0, 1.0)) / 1.5707963;
      float g = max(dot(d, sun), 0.0);
      vec3 c = mix(vec3(0.37, 0.75, 1.30), vec3(0.11, 0.31, 0.78), pow(max(el, 0.0), 0.55)); // clear Mediterranean blue, paler toward the horizon
      c = mix(c, vec3(1.25, 1.35, 1.45), 0.75 * pow(g, 9.0)); // and toward the sun
      #ifdef PHOTO
        float a = atan(dot(d.xz, vec2(-f.y, f.x)), dot(d.xz, f)) / 6.2831853;
        vec3 p = texture2D(map, vec2(0.5 + a, clamp(el, 0.004, 0.999))).rgb; p = p * p * 2.5;
        float l = dot(p, vec3(0.2126, 0.7152, 0.0722)), blue = clamp((p.b / max(p.r, 0.001) - 1.0) * 1.15, 0.0, 1.0);
        #ifdef ENV
          c = mix(l * vec3(1.85, 1.83, 1.80), l * vec3(1.45, 2.65, 4.7), blue); // light on surfaces: the calm average of the photographed sky
          c = mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 0.22) * vec3(1.05, 1.0, 0.95); // photographed shade is hardly blue at all
        #else
          // Clear sky with a few small clouds, as in most Beirut photos. Their shapes come from the photo's side away from the sun, mirrored to the other side.
          vec3 q = texture2D(map, vec2(abs(a) < 0.25 ? 1.0 - a : 0.5 + a, clamp(el, 0.004, 0.999))).rgb; q = q * q * 2.5;
          float w = a * 6.2831853, few = 0.5 + 0.5 * sin(w * 4.0 + el * 9.0) * cos(w * 2.0 - el * 17.0 + 2.0), thin = clamp((q.b / max(q.r, 0.001) - 1.0) * 1.15, 0.0, 1.0);
          float cloud = (1.0 - smoothstep(0.10, 0.55, thin)) * smoothstep(0.42, 0.72, few) * smoothstep(0.02, 0.10, el) * (1.0 - smoothstep(0.50, 0.75, el));
          c = mix(c, vec3(1.45, 1.47, 1.50) * clamp(0.60 + 0.9 * dot(q, vec3(0.2126, 0.7152, 0.0722)), 0.7, 1.25), 0.85 * cloud);
        #endif
      #endif
      #ifdef ENV
        c = min(c * 1.0, vec3(2.8));
        c = mix(c, hazeColor(d), 1.0 - smoothstep(0.0, 0.10, el));
        // A city is not an open field: sunlit walls glow warmly low in the sky, most of all those facing the sun, which stand opposite it.
        float wall = 1.0 - smoothstep(0.02, 0.42, el), facing = max(dot(-d.xz, f), 0.0);
        c = mix(c, vec3(1.08, 0.85, 0.59) * (0.55 + 1.35 * facing), 0.62 * wall);
        c = mix(vec3(0.66, 0.55, 0.42), c, smoothstep(-0.03, 0.02, d.y)); // light bounced up from the ground
      #else
        c = mix(c, hazeColor(d), 1.0 - smoothstep(0.0, 0.11, el));
        c += vec3(1.0, 0.86, 0.66) * (0.30 * pow(g, 60.0) + 40.0 * smoothstep(0.99985, 0.99996, g));
      #endif
      gl_FragColor = vec4(c * power, 1.0);
    }`,
});

// ---------- full-screen passes ----------
const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const pass = (fragmentShader, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, defines, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])) });

const DEPTH = /* glsl */`
uniform sampler2D tDepth; uniform vec2 nearFar, tanHalf;
vec3 rayAt(vec2 uv) { return vec3((uv * 2.0 - 1.0) * tanHalf, -1.0); }
float zAt(vec2 uv) { return nearFar.x * nearFar.y / (nearFar.y - texture2D(tDepth, uv).x * (nearFar.y - nearFar.x)); } // distance along the view axis
// Position of the depth pixel nearest to uv. Using that pixel's own centre keeps slanted walls perfectly flat.
vec3 posAt(vec2 uv) { vec2 s = vec2(textureSize(tDepth, 0)); uv = (floor(uv * s) + 0.5) / s; return rayAt(uv) * zAt(uv); }`;
const AO = /* glsl */`varying vec2 vUv; uniform vec2 texel; ${DEPTH}
void main() {
  vec3 P = posAt(vUv); float z = -P.z; if (z > 160.0) { gl_FragColor = vec4(1.0); return; }
  vec2 ex = vec2(texel.x, 0.0), ey = vec2(0.0, texel.y);
  vec3 r = posAt(vUv + ex) - P, l = P - posAt(vUv - ex), u = posAt(vUv + ey) - P, d = P - posAt(vUv - ey);
  vec3 N = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
  ivec2 px = ivec2(gl_FragCoord.xy) & 3; float phi = float((px.x * 5 + px.y * 7 + (px.x ^ px.y) * 3) & 15) / 16.0, sum = 0.0;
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
  gl_FragColor = vec4(ao, 1.0, 1.0, 1.0);
}`;
const AO_BLUR = /* glsl */`varying vec2 vUv; uniform sampler2D tAO; uniform vec2 texel; ${DEPTH}
void main() { // the noise repeats every 4x4 pixels, so a 4x4 box that stops at depth edges removes it
  float z = zAt(vUv), s = 0.0, w = 0.0;
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) {
    vec2 q = vUv + (vec2(x, y) - 1.5) * texel; float k = max(0.001, 1.0 - abs(zAt(q) - z) / (0.15 + z * 0.03)); s += texture2D(tAO, q).x * k; w += k;
  }
  gl_FragColor = vec4(s / w, 1.0, 1.0, 1.0);
}`;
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
const FINAL = /* glsl */`varying vec2 vUv; uniform sampler2D tex, tAO, tBloom; uniform float exposure; uniform vec2 size;
// ACES filmic curve, fit by Stephen Hill
vec3 film(vec3 c) {
  c = mat3(0.59719, 0.076, 0.0284, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * c;
  c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081);
  return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0);
}
void main() {
  vec3 c = texture2D(tex, vUv).rgb;
  #ifdef USE_AO
    // Occlusion only blocks sky light, so it counts less where the sun shines.
    float ao = texture2D(tAO, vUv).x, lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c *= mix(vec3(1.0), mix(vec3(ao), vec3(1.0), vec3(0.10, 0.06, 0.03) * (1.0 - ao)), mix(1.0, 0.45, smoothstep(0.25, 0.9, lum)));
  #endif
  c += texture2D(tBloom, vUv).rgb * 0.05;
  vec2 v = vUv - 0.5; c *= 1.0 - 0.38 * dot(v, v);
  c = film(c * exposure / 0.6);
  c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  c += 0.55 * c * (1.0 - c) * (1.0 - c) * (c - 0.30); // a little more contrast in the low mids; black, white and highlights stay
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, 1.08);
  c += vec3(-0.003, 0.0, 0.006) * (1.0 - smoothstep(0.0, 0.45, l)) + vec3(0.010, 0.004, -0.008) * smoothstep(0.45, 1.0, l); // cool shade, warm light
  c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0; // hides banding in the sky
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
  { k: 1, cap: 1.5, ao: 10, msaa: 4, street: 1, detail: 1, mid: 1 }, { k: 1, cap: 1.25, ao: 10, msaa: 4, street: 1, detail: 1, mid: 1 },
  { k: 0.85, cap: 1, ao: 6, msaa: 4, street: 1, detail: 0.7, mid: 1 }, // "Medium" in the menu
  { k: 0.75, cap: 0.9, ao: 0, msaa: 4, street: 0, detail: 0.6, mid: 0 }, { k: 0.65, cap: 0.75, ao: 0, msaa: 2, street: 0, detail: 0.5, mid: 0 }]; // the last one is "Low"
const pixels = (q) => Math.min(devicePixelRatio * q.k, q.cap);
// Half-width in metres, bias, normal offset, blur in texels, frames between updates.
const CASCADES = [{ r: 27, bias: -0.00003, nb: 0.03, blur: 1.6, every: 1 }, { r: 95, bias: -0.00008, nb: 0.1, blur: 1.4, every: 3 }, { r: 310, bias: -0.0002, nb: 0.3, blur: 1.2, every: 90 }];

export class View {
  constructor(canvas, scene, camera, world) {
    Object.assign(this, { scene, camera, frame: 0, focus: new THREE.Vector3(), w: 1, h: 1, level: 0, autoQuality: true, slow: { n: 0, sum: 0, last: 0, before: 0, wait: 90 } });
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.info.autoReset = false; r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;

    this.suns = CASCADES.map((c, i) => {
      const s = new THREE.DirectionalLight(SUN_COLOR, i ? 0 : SUN_POWER); s.castShadow = true; s.name = 'sun' + i;
      s.shadow.mapSize.setScalar(LITE ? 1024 : 2048); s.shadow.bias = c.bias; s.shadow.normalBias = c.nb; s.shadow.radius = c.blur; s.shadow.autoUpdate = false; s.shadow.needsUpdate = true;
      Object.assign(s.shadow.camera, { left: -c.r, right: c.r, top: c.r, bottom: -c.r, near: 1, far: 900 });
      scene.add(s, s.target); return s;
    });
    this.sun = this.suns[0];
    const look = new THREE.Matrix4().lookAt(SUN_DIR, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)); // axes of the shadow maps
    this.ax = new THREE.Vector3(); this.ay = new THREE.Vector3(); look.extractBasis(this.ax, this.ay, new THREE.Vector3());

    this.dome = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), skyMaterial(false));
    this.dome.renderOrder = -10; this.dome.frustumCulled = false; scene.add(this.dome);
    scene.fog = new THREE.FogExp2(0x9fb6d0, 0.0005); // colour and falloff come from the patched chunks above
    const envScene = new THREE.Scene(), ball = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), skyMaterial(true)); envScene.add(ball);
    const pm = new THREE.PMREMGenerator(r); this.env = pm.fromScene(envScene, 0, 0.1, 100); scene.environment = this.env.texture;
    pm.dispose(); ball.geometry.dispose(); ball.material.dispose();
    // The street around the player, photographed one face at a time, replaces the sharp levels of that map. Rough surfaces keep the calm sky light.
    this.cube = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.cubeCam = new THREE.CubeCamera(1.1, 260, this.cube); this.cubeCam.layers.set(1); this.street = pass(STREET, { tex: this.cube.texture, face: 0, lod: 0, mixK: 1 });
    Object.assign(this.street, { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, transparent: true }); this.shot = null; this.shotStep = -1; this.sorted = new WeakSet();

    // Post-processing.
    const depth = { tDepth: null, nearFar: new THREE.Vector2(), tanHalf: new THREE.Vector2() }, v2 = () => new THREE.Vector2();
    this.ao = pass(AO, { ...depth, texel: v2() }, { SAMPLES: 10 }); this.aoBlur = pass(AO_BLUR, { ...depth, tAO: null, texel: v2() });
    this.down = pass(DOWN, { tex: null, texel: v2(), cut: 0 }); this.up = pass(UP, { tex: null, base: null, texel: v2() });
    this.final = pass(FINAL, { tex: null, tAO: null, tBloom: null, exposure: EXPOSURE, size: v2() }, { USE_AO: 1 });
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.quad = new THREE.Mesh(tri, this.final); this.quad.frustumCulled = false; this.quadCam = new THREE.Camera();
    this.targets = [];
  }

  /** (x, z) is what the player looks at. Call after moving the camera. */
  follow(x, z) { this.focus.set(x, 0, z); }

  /** Centres each shadow map in front of the camera, moving in whole texels so that shadow edges do not swim. */
  placeSuns() {
    const cam = this.camera, e = cam.matrixWorld.elements, L = Math.hypot(e[8], e[10]) || 1, fx = -e[8] / L, fz = -e[10] / L, high = cam.position.y > 14;
    this.suns.forEach((s, i) => {
      if (i === 1 && !LEVELS[this.level].mid) { // parked far away, so the shader falls through to the coarse map; the light itself stays, or every shader would compile again
        if (s.a !== 1e6) { s.a = s.b = 1e6; s.target.position.set(1e5, 0, 1e5); s.position.copy(s.target.position).addScaledVector(SUN_DIR, 450); s.shadow.needsUpdate = true; } return;
      }
      const c = CASCADES[i], ahead = c.r * 0.66, x = high ? this.focus.x : cam.position.x + fx * ahead, z = high ? this.focus.z : cam.position.z + fz * ahead;
      const step = 2 * c.r / s.shadow.mapSize.x * (i === 2 ? 64 : i ? 24 : 1), p = (a) => Math.round((x * a.x + z * a.z) / step) * step, a = p(this.ax), b = p(this.ay);
      // Buildings hardly change, so the coarse maps redraw only after some movement or now and then, and never both in one frame.
      const moved = a !== s.a || b !== s.b; if (!moved && (this.frame + i) % c.every) return;
      if (i === 2 && this.suns[1].shadow.needsUpdate && s.a !== undefined && Math.abs(a - s.a) + Math.abs(b - s.b) < 60) return;
      s.a = a; s.b = b; s.target.position.set(0, 0, 0).addScaledVector(this.ax, a).addScaledVector(this.ay, b);
      // Slide along the light so that the target lies on the ground; this does not change the picture, only the depth range.
      s.target.position.addScaledVector(SUN_DIR, -s.target.position.y / SUN_DIR.y);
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
    const p = this.camera.position; if (!LEVELS[this.level].street || p.y > 14) return;
    const far = this.shot ? Math.hypot(p.x - this.shot.x, p.z - this.shot.z) : 1e9, FADE = 12;
    if (far > 60) { this.shot = p.clone(); for (let i = 0; i < 6; i++) this.shootFace(i); this.blendStreet(1); this.shotStep = -1; return; } // first frame, or a jump across town
    if (this.shotStep < 0) { if (far < 7) return; this.shot = p.clone(); this.shotStep = 0; }
    if (this.frame % 4) return; const n = this.shotStep++;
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
    this.shot = null; this.redraw(); this.render(); this.slow.wait = 90;
    const gl = r.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); // wait until the graphics card has really done it all, still behind the loading screen
  }
  /** Makes all three shadow maps redraw with the next frame. */
  redraw() { for (const s of this.suns) s.a = undefined; }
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
    const q = LEVELS[this.level], r = this.renderer; r.setPixelRatio(Math.min(pixels(q), Math.sqrt((q.max || 1e9) / (this.w * this.h)))); r.setSize(this.w, this.h, false);
    const { x: W, y: H } = r.getDrawingBufferSize(new THREE.Vector2()), half = [Math.max(1, W >> 1), Math.max(1, H >> 1)];
    for (const t of this.targets) t.dispose();
    const rt = (w, h, o = {}) => { const t = new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { type: THREE.HalfFloatType, depthBuffer: false, ...o }); this.targets.push(t); return t; };
    this.targets = [];
    this.hdr = rt(W, H, { samples: q.msaa, depthBuffer: true, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) });
    this.aoA = this.aoB = null; if (q.ao) { const o = { type: THREE.UnsignedByteType, format: THREE.RedFormat }; this.aoA = rt(...half, o); this.aoB = rt(...half, o); }
    this.mips = [2, 3, 4, 5, 6].map((k) => rt(W >> k, H >> k)); this.ups = [2, 3, 4, 5].map((k) => rt(W >> k, H >> k));
    this.scene.userData.detail = q.detail; this.suns[0].shadow.camera.layers.set(q.mid ? 0 : 1); // low levels: no shadows from objects under half a metre
    if (q.ao && this.ao.defines.SAMPLES !== q.ao) { this.ao.defines.SAMPLES = q.ao; this.ao.needsUpdate = true; }
    if (!!q.ao !== !!this.final.defines.USE_AO) { if (q.ao) this.final.defines.USE_AO = 1; else delete this.final.defines.USE_AO; this.final.needsUpdate = true; }
  }
  run(mat, target, set) { for (const k in set) mat.uniforms[k].value = set[k]; this.quad.material = mat; this.renderer.setRenderTarget(target); this.renderer.render(this.quad, this.quadCam); }

  render(dt = 0) {
    const r = this.renderer, cam = this.camera; if (!this.hdr) this.allocate();
    this.measure(); r.info.reset(); if (!(this.frame++ % 120)) this.sortCasters();
    cam.updateMatrixWorld(); this.placeSuns(); this.reflect(); this.dome.position.copy(cam.position);
    r.setRenderTarget(this.hdr); r.render(this.scene, cam);
    r.shadowMap.autoUpdate = false;
    if (this.aoA) {
      const th = Math.tan(cam.fov * Math.PI / 360) / cam.zoom, texel = new THREE.Vector2(1 / this.aoA.width, 1 / this.aoA.height);
      const d = { tDepth: this.hdr.depthTexture, nearFar: new THREE.Vector2(cam.near, cam.far), tanHalf: new THREE.Vector2(th * cam.aspect, th), texel };
      this.run(this.ao, this.aoA, d); this.run(this.aoBlur, this.aoB, { ...d, tAO: this.aoA.texture });
    }
    const px = (t) => new THREE.Vector2(1 / t.width, 1 / t.height), M = this.mips, U = this.ups;
    M.forEach((m, i) => { const src = i ? M[i - 1] : this.hdr; this.run(this.down, m, { tex: src.texture, texel: px(src), cut: i ? 0 : 1.1 }); });
    for (let i = U.length - 1; i >= 0; i--) { const src = i === U.length - 1 ? M[i + 1] : U[i + 1]; this.run(this.up, U[i], { tex: src.texture, base: M[i].texture, texel: px(src) }); }
    this.run(this.final, null, { tex: this.hdr.texture, tAO: this.aoB?.texture || null, tBloom: U[0].texture });
    r.shadowMap.autoUpdate = true;
  }

  /** Steps quality down, one way only, when real frames stay slow. Never up, so the picture cannot flicker between levels. */
  measure() {
    const s = this.slow, now = performance.now(), ms = now - s.last; s.last = now;
    if (!this.autoQuality || ms > 250 || ms < 1) return; // hidden tab, loading, or two renders in one frame
    if (s.wait > 0) { s.wait--; return; }
    s.sum += ms; if (++s.n < 60) return;
    const avg = s.sum / s.n; s.n = s.sum = 0;
    const helped = !s.before || avg < s.before * 0.93; if (helped) { s.before = avg; s.from = this.level; } // the last level that was worth it
    if (avg <= 21) { if (helped) s.before = 0; return; }
    const same = (a, b) => pixels(a) === pixels(b) && a.ao === b.ao && a.detail === b.detail && a.mid === b.mid; // on a 1x screen the first levels are equal
    let next = this.level + 1; while (next < LEVELS.length && same(LEVELS[next], LEVELS[this.level])) next++;
    if (next < LEVELS.length) { s.wait = 30; this.setQuality(next); }
    else if (!helped) { this.autoQuality = false; this.setQuality(s.from); } // nothing gained since then: the graphics card is not the limit
  }

  dispose() {
    for (const t of this.targets) t.dispose(); this.env.dispose(); this.cube.dispose(); this.street.dispose(); for (const s of this.suns) s.dispose();
    for (const m of [this.ao, this.aoBlur, this.down, this.up, this.final]) m.dispose(); this.quad.geometry.dispose(); this.renderer.dispose();
  }
}
