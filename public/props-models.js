// Shapes and materials for street life. Hard objects share one material: colour, paintability, roughness and metalness live on the vertices.
import * as THREE from 'three';
import { hash } from './world.js';
import { parkedCar } from './cars.js';
import { LITE } from './device.js';

// ---------- materials ----------
// `band` = where this level of detail starts and ends, in metres. Neighbouring levels swap through complementary dots over 4 m,
// and anything right in front of the lens dissolves.
const FADE_V = /* glsl */`
        #ifdef USE_INSTANCING
          vLens = (instanceMatrix * vec4(transformed, 1.)).xyz - cameraPosition;
          { float far = length(vec3(cameraPosition.x - instanceMatrix[3].x, cameraPosition.y * .7071, cameraPosition.z - instanceMatrix[3].z));
            vFade = vec2(band.x > 0. ? 1. - clamp((far - band.x + 2.) / 4., 0., 1.) : 0., 1. - clamp((far - band.y + 2.) / 4., 0., 1.)); }
        #endif`;
// Close up, only what stands in the middle of the view goes away, over 0.4 m; at the sides things stay until they touch the lens.
// The four-sample edges give in-between steps, so the dots are finer than a pixel.
const FADE_F = (a, b) => `float nearK = 1.; { float dots = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); if (dots < vFade.x || dots >= vFade.y) discard;
        float off = abs(vViewPosition.x) / max(.05, vViewPosition.z), lens = mix(${b}, ${a}, smoothstep(.3, .6, off)); nearK = smoothstep(lens, lens + .4, max(length(vLens.xz), abs(vLens.y) - 2.6)); if (nearK < .999) { nearK = clamp(nearK + (dots - .5) * .25, 0., 1.); if (nearK < .1) discard; } }`;
const fades = (s, a, b) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 band; varying vec2 vFade; varying vec3 vLens;').replace('#include <project_vertex>', '#include <project_vertex>' + FADE_V); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vFade; varying vec3 vLens;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + FADE_F(a, b)); };

export function hardMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, side: THREE.DoubleSide, alphaToCoverage: true });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 surf; varying vec3 vSurf; varying vec3 vAt; varying vec3 vLp; varying vec3 vLd;')
      .replace('#include <color_vertex>', `#include <color_vertex>
        #ifdef USE_INSTANCING_COLOR
          vColor.rgb = color.rgb * mix(vec3(1.0), instanceColor.rgb, surf.x);
        #endif
        vSurf = surf; vAt = position; vLp = position; vLd = position - cameraPosition;
        #ifdef USE_INSTANCING
          vAt += instanceMatrix[3].xyz; { mat3 im = mat3(instanceMatrix); vLd = transpose(im) * ((instanceMatrix * vec4(position, 1.)).xyz - cameraPosition); }
        #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vSurf; varying vec3 vAt; varying vec3 vLp; varying vec3 vLd;
      // Car glass (roughness under .05): look through it to seats and headrests. Colour carries seat height and van yes/no.
      float slab(vec2 p, vec2 c, vec2 h, float r){ vec2 q = abs(p - c) - h + r; return smoothstep(.012, -.012, length(max(q, 0.)) - r); }
      vec3 cabin(vec3 p, vec3 d, float up, float van){
        vec3 col = vec3(.012, .013, .014); float best = 1e3;
        float tf = d.y < -.001 ? (.62 + up - p.y) / d.y : 1e3; if (tf > 0.) { vec3 q = p + d * tf; col = mix(vec3(.018), vec3(.035, .034, .032), step(.03, abs(q.z + .85)) * step(abs(abs(q.x) - .36), .27)); best = tf; }
        for (int k = 0; k < 2; k++) { if (k == 1 && van > .5) break; float z0 = k == 0 ? -.55 : -1.36, t = (z0 - p.z) / d.z; if (t <= 0. || t > best) continue; vec3 q = p + d * t; float x = abs(q.x);
          float m = k == 0 ? max(slab(vec2(x, q.y), vec2(.36, .82 + up), vec2(.25, .27), .1), slab(vec2(x, q.y), vec2(.36, 1.17 + up), vec2(.13, .075), .05)) : slab(vec2(x, q.y), vec2(0., .78 + up), vec2(.66, .27), .1);
          if (m > .01) { col = mix(col, vec3(.05, .048, .045) * (.65 + .5 * smoothstep(.6, 1.25, q.y - up)), m); best = t; } }
        return col; }
      float h3(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float grime = n3(vAt * 3.1) * .6 + n3(vAt * 13.) * .4; diffuseColor.rgb *= 1. - .28 * vSurf.y * grime; // rough things look dirtier
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.30,.27,.22), .22 * smoothstep(.55, .0, vAt.y) * (1. - vSurf.x * .4));`)
      .replace('grime; // rough things look dirtier', 'grime; if (vSurf.y < .05) diffuseColor.rgb = cabin(vLp, normalize(vLd), vColor.r, vColor.g);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vSurf.y < .05 ? .05 : clamp(vSurf.y + (grime - .5) * .12, .04, 1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.z;');
    fades(s, '.25', '1.1');
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a = nearK;');
  };
  return m;
}

export function foliageMaterial({ map, alpha }) {
  const m = new THREE.MeshStandardMaterial({ map, color: new THREE.Color(1.14, 1.2, 1.06), alphaMap: alpha, alphaTest: 0.42, vertexColors: true, side: THREE.DoubleSide, roughness: 0.72, metalness: 0 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = foliageMaterial.time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; attribute float sway;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float ph = instanceMatrix[3].x * .21 + instanceMatrix[3].z * .17;
          float gust = .6 + .4 * sin(uTime * .37 + ph * .5);
          transformed.xz += vec2(sin(uTime * 1.25 + ph), cos(uTime * 1.02 + ph * 1.3)) * .045 * gust * sway;
          transformed += vec3(sin(uTime * 3.1 + position.y * 2.3 + position.x * 3.), sin(uTime * 2.7 + position.z * 3.1), cos(uTime * 3.4 + position.x * 2.7)) * .018 * gust * sway;
        #endif`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n{ vec2 lean = texture2D(alphaMap, vAlphaMapUv).rb - .5; normal = normalize(normalize(vNormal) + vec3(lean * 1.5, 0.)); } nonPerturbedNormal = normal;') // crown normals, same from both sides
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
          reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.05, 1.1, .5) * directionalLights[0].color * .13 * saturate(.35 - dot(normal, directionalLights[0].direction)); // sun glowing through the leaves
        #endif`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor *= .5; material.specularColorBlended *= .5; material.specularF90 = .12;')
      .replace('#include <alphamap_fragment>', `#include <alphamap_fragment>
        { vec2 dx = dFdx(vAlphaMapUv) * vec2(${LITE ? '1024., 512.' : '2048., 1024.'}), dy = dFdy(vAlphaMapUv) * vec2(${LITE ? '1024., 512.' : '2048., 1024.'}); diffuseColor.a *= nearK; diffuseColor.a *= 1. + .2 * max(0., .5 * log2(max(dot(dx, dx), dot(dy, dy)))); } // keep far leaves from thinning out`);
    fades(s, '.3', '1.5');
  };
  return m;
}
foliageMaterial.time = { value: 0 };

/** Pigeons peck about, and flutter up when the camera comes close. */
export function pigeonMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = foliageMaterial.time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; attribute float part;').replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float ph = fract(instanceMatrix[3].x * 3.71 + instanceMatrix[3].z * 5.13) * 6.283, away = distance(cameraPosition.xz, instanceMatrix[3].xz);
        float fly = smoothstep(8.5 + sin(ph) * 1.5, 4.0, away), peck = smoothstep(.55, .95, sin(uTime * 2.2 + ph * 3.) * sin(uTime * .7 + ph));
        if (part > .5 && part < 1.5) { transformed.y -= .1 * peck * (1. - fly); transformed.z += .04 * peck + .012 * sin(uTime * 7. + ph); }
        if (part > 1.5) { transformed.x *= mix(.22, 1., step(.02, fly)); transformed.y += step(.02, fly) * abs(position.x) * sin(uTime * 34. + ph) * .9; }
        transformed.z += fly * 5. + sin(uTime * .4 + ph) * .12; transformed.y += fly * (3.4 + sin(ph * 2.)); transformed.x += fly * sin(ph) * 2.5;
      #endif`);
  };
  return m;
}

export function signMaterial(map) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.32, metalness: 0 });
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 cell;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = cell.xy + uv * cell.zw;'); };
  return m;
}
export const frontQuad = () => new THREE.PlaneGeometry(1, 1);

// ---------- hard shapes ----------
class Build {
  constructor() { this.p = []; this.n = []; this.c = []; this.s = []; }
  /** mat: [colour, paint 0/1, roughness, metalness] */
  add(geo, mat, move) {
    if (move) geo.applyMatrix4(move); const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(mat[0]);
    this.p.push(...g.attributes.position.array); this.n.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) { this.c.push(c.r, c.g, c.b); this.s.push(mat[1], mat[2], mat[3]); }
    return this;
  }
  box(w, h, l, x, y, z, mat, rx = 0, ry = 0, rz = 0) { return this.add(new THREE.BoxGeometry(w, h, l), mat, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))); }
  cyl(r0, r1, h, x, y, z, mat, seg = 10, rx = 0, rz = 0, open = false) { return this.add(new THREE.CylinderGeometry(r1, r0, h, seg, 1, open), mat, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), new THREE.Vector3(1, 1, 1))); }
  tube(pts, r, mat, seg = 24, sides = 6) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, sides), mat); }
  /** Two triangles, a-b-c-d in order round the edge. */
  quad(a, b, c, d, mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.computeVertexNormals(); return this.add(g, mat); }
  /** Smooth skin through rows of points. matAt(row, col) picks the material of each patch. */
  loft(rows, matAt) {
    const R = rows.length, C = rows[0].length, g = new THREE.BufferGeometry(), idx = []; g.setAttribute('position', new THREE.Float32BufferAttribute(rows.flat(2), 3));
    for (let i = 0; i + 1 < R; i++) for (let j = 0; j + 1 < C; j++) { const a = i * C + j; idx.push(a, a + C, a + C + 1, a, a + C + 1, a + 1); }
    g.setIndex(idx); g.computeVertexNormals(); const q = g.toNonIndexed(), P = q.attributes.position.array, N = q.attributes.normal.array;
    this.p.push(...P); this.n.push(...N); const col = new THREE.Color();
    for (let i = 0; i + 1 < R; i++) for (let j = 0; j + 1 < C; j++) { const m = matAt(i, j); col.set(m[0]); for (let k = 0; k < 6; k++) { this.c.push(col.r, col.g, col.b); this.s.push(m[1], m[2], m[3]); } }
    return this;
  }
  done() {
    const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', this.p], ['normal', this.n], ['color', this.c], ['surf', this.s]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3));
    return g;
  }
}
const STEEL = ['#8d9193', 0, 0.42, 0.75], GALV = ['#8f9598', 0, 0.5, 0.55], DARK = ['#22272a', 0, 0.5, 0.4], CONC = ['#ffffff', 1, 0.95, 0], STONE = ['#b9ab90', 0, 0.92, 0], WOOD = ['#6b4a2e', 0, 0.75, 0], RUBBER = ['#121314', 0, 0.9, 0], CAST = ['#2b2e2f', 0, 0.75, 0.3];

export function furniture() {
  const f = {}; let b;
  // Tall tapered pole with a long curved arm over the road and a short one behind.
  const lamp = (seg, fine) => { b = new Build(); b.cyl(0.115, 0.06, 8.2, 0, 4.1, 0, GALV, seg); if (fine) { b.cyl(0.17, 0.15, 0.9, 0, 0.45, 0, GALV, seg).box(0.42, 0.04, 0.42, 0, 0.02, 0, GALV); b.box(0.1, 0.32, 0.012, 0, 1.0, 0.118, DARK); }
    b.tube([[0.75, 8.33, 0], [0.3, 8.2, 0], [0, 8.12, 0], [-0.7, 8.28, 0], [-1.7, 8.5, 0]], 0.04, GALV, fine ? 14 : 5, fine ? 6 : 3);
    const head = (x, y, s, r) => { b.add(new THREE.SphereGeometry(1, fine ? 14 : 6, fine ? 8 : 4), GALV, new THREE.Matrix4().compose(new THREE.Vector3(x, y, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, r)), new THREE.Vector3(0.42 * s, 0.075 * s, 0.17 * s))); if (fine) b.box(0.5 * s, 0.02, 0.2 * s, x, y - 0.06 * s, 0, ['#e9ecec', 0, 0.12, 0], 0, 0, r); };
    head(-2.05, 8.56, 1, -0.12); head(0.98, 8.37, 0.62, 0.1); return b.done(); };
  f.lamp = lamp(12, true); f.lampFar = lamp(4, false);
  // Signal: black heads with three lenses. It faces +z (the traffic coming in).
  b = new Build().cyl(0.075, 0.06, 3.5, 0, 1.75, 0, DARK, 10).cyl(0.13, 0.12, 0.35, 0, 0.17, 0, DARK, 10);
  const lens = (x, y, z, s) => { b.box(0.32 * s, 0.95 * s, 0.2 * s, x, y, z, ['#15181a', 0, 0.55, 0]); ['#c81d16', '#5a3f0c', '#0d4a2a'].forEach((c, i) => { b.cyl(0.1 * s, 0.1 * s, 0.02, x, y + (0.29 - i * 0.29) * s, z + 0.105 * s, [c, 0, 0.18, 0], 14, Math.PI / 2); b.add(new THREE.CylinderGeometry(0.12 * s, 0.12 * s, 0.18 * s, 10, 1, true, Math.PI / 2, Math.PI), ['#15181a', 0, 0.6, 0], new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(x, y + (0.29 - i * 0.29) * s, z + 0.17 * s)); }); };
  lens(0, 3.05, 0.17, 1); lens(0, 1.75, 0.12, 0.6); b.tube([[0, 3.45, 0], [0.4, 4.9, 0], [1.6, 5.35, 0], [2.9, 5.4, 0]], 0.05, DARK, 14, 6); lens(2.8, 5.0, 0.1, 1); f.signal = b.done();
  f.signPost = new Build().cyl(0.03, 0.03, 2.85, 0, 1.42, 0, GALV, 8).cyl(0.045, 0.045, 0.03, 0, 2.86, 0, GALV, 8).done();
  // Crowd-control rail, 2.2 m long along x.
  b = new Build().tube([[-1.08, 0.18, 0], [-1.08, 0.95, 0], [-0.98, 1.08, 0], [0, 1.08, 0], [0.98, 1.08, 0], [1.08, 0.95, 0], [1.08, 0.18, 0]], 0.02, STEEL, 28, 5).cyl(0.018, 0.018, 2.14, 0, 0.22, 0, STEEL, 5, 0, Math.PI / 2);
  for (let i = 0; i < 17; i++) b.cyl(0.008, 0.008, 0.86, -0.96 + i * 0.12, 0.65, 0, STEEL, 4, 0, 0, true);
  for (const x of [-0.85, 0.85]) b.box(0.05, 0.025, 0.62, x, 0.02, 0, STEEL).box(0.03, 0.2, 0.03, x, 0.12, 0, STEEL); f.rail = b.done();
  // Jersey block, 1.95 m long along z.
  const prof = [[-0.29, 0], [-0.29, 0.1], [-0.17, 0.32], [-0.1, 0.83], [-0.07, 0.86], [0.07, 0.86], [0.1, 0.83], [0.17, 0.32], [0.29, 0.1], [0.29, 0]]; b = new Build();
  for (let i = 0; i + 1 < prof.length; i++) { const [p, q] = [prof[i], prof[i + 1]]; b.quad([p[0], p[1], -0.97], [p[0], p[1], 0.97], [q[0], q[1], 0.97], [q[0], q[1], -0.97], CONC); }
  for (const z of [-0.97, 0.97]) for (let i = 0; i < 4; i++) { const j = prof.length - 1 - i; b.quad([...prof[i], z], [...prof[j], z], [...prof[j - 1], z], [...prof[i + 1], z], CONC); }
  b.box(0.6, 0.09, 0.42, 0, 0.045, 0, ['#0c0c0c', 0, 1, 0]); f.jersey = b.done();
  b = new Build().box(1.35, 1.0, 1.35, 0, 0.5, 0, ['#4d443b', 0, 0.6, 0.2]).box(1.7, 0.1, 1.7, 0, 2.36, 0, ['#3b342d', 0, 0.6, 0.2]); // guard booth
  for (const x of [-0.64, 0.64]) for (const z of [-0.64, 0.64]) b.box(0.08, 1.4, 0.08, x, 1.65, z, ['#3b342d', 0, 0.6, 0.2]);
  for (const s of [-0.63, 0.63]) b.box(0.02, 1.25, 1.2, s, 1.62, 0, ['#1b2226', 0, 0.08, 0]).box(1.2, 1.25, 0.02, 0, 1.62, s, ['#1b2226', 0, 0.08, 0]); f.booth = b.done();
  b = new Build().box(1.36, 2.3, 0.2, 0, 1.4, 0, ['#8b8f90', 0, 0.35, 0.6]).box(1.0, 0.28, 0.16, 0, 0.14, 0, ['#4b5052', 0, 0.5, 0.5]); f.panel = b.done();
  b = new Build().cyl(0.24, 0.2, 6.7, 0, 3.35, 0, GALV, 12).box(8, 4.1, 0.34, 0, 8.5, 0, ['#3d4346', 0, 0.55, 0.5]).box(8, 0.06, 0.8, 0, 6.42, 0.3, GALV);
  for (const x of [-2.6, 0, 2.6]) for (const z of [-1, 1]) b.box(0.05, 0.05, 0.9, x, 6.38, z * 0.6, DARK).box(0.3, 0.12, 0.16, x, 6.42, z * 1.05, DARK); f.billboard = b.done();
  // Tree pit with an iron grille.
  b = new Build().box(1.15, 0.012, 1.15, 0, 0.012, 0, ['#2a211a', 0, 1, 0]); for (let i = 0; i < 9; i++) if (i !== 4) b.box(1.1, 0.012, 0.045, 0, 0.022, -0.5 + i * 0.125, CAST); for (const s of [-0.56, 0.56]) b.box(0.05, 0.016, 1.16, s, 0.024, 0, CAST).box(1.16, 0.016, 0.05, 0, 0.024, s, CAST); f.pit = b.done();
  f.bollard = new Build().cyl(0.055, 0.055, 0.78, 0, 0.39, 0, CAST, 10).add(new THREE.SphereGeometry(0.056, 10, 5, 0, 6.3, 0, 1.6), CAST, new THREE.Matrix4().setPosition(0, 0.78, 0)).cyl(0.058, 0.058, 0.05, 0, 0.66, 0, STEEL, 10, 0, 0, true).done();
  b = new Build().cyl(0.045, 0.04, 0.9, 0, 0.45, 0, CAST, 8).add(new THREE.SphereGeometry(0.065, 10, 7), CAST, new THREE.Matrix4().setPosition(0, 0.94, 0)); // post plus the chain to the next one
  for (let i = 0; i < 12; i++) { const y = (t) => 0.82 - 0.3 * 4 * t * (1 - t) * 0.8, t = (i + 0.5) / 12, d = (y((i + 1) / 12) - y(i / 12)) / (1.9 / 12); b.box(i % 2 ? 0.035 : 0.014, i % 2 ? 0.014 : 0.035, 0.17, 0, y(t), t * 1.9, CAST, -Math.atan(d)); } f.chain = b.done();
  b = new Build(); for (let i = 0; i < 4; i++) b.box(1.75, 0.035, 0.095, 0, 0.45, -0.18 + i * 0.115, WOOD); for (let i = 0; i < 3; i++) b.box(1.75, 0.095, 0.03, 0, 0.6 + i * 0.12, -0.27 - i * 0.03, WOOD, -0.22); // faces +z
  for (const x of [-0.72, 0.72]) b.box(0.05, 0.45, 0.05, x, 0.22, 0.16, CAST).box(0.05, 0.92, 0.05, x, 0.45, -0.28, CAST, -0.12).box(0.05, 0.04, 0.5, x, 0.42, -0.04, CAST).box(0.05, 0.03, 0.42, x, 0.65, -0.05, CAST); f.bench = b.done();
  f.bin = new Build().cyl(0.23, 0.26, 0.75, 0, 0.45, 0, ['#2f4a3c', 0, 0.55, 0.2], 14).cyl(0.275, 0.275, 0.05, 0, 0.84, 0, CAST, 14).cyl(0.2, 0.2, 0.01, 0, 0.872, 0, ['#050505', 0, 1, 0], 12).cyl(0.05, 0.05, 0.1, 0, 0.05, 0, CAST, 6).done();
  f.planter = new Build().box(1.1, 0.62, 1.1, 0, 0.31, 0, STONE).box(1.2, 0.1, 1.2, 0, 0.66, 0, STONE).box(0.98, 0.02, 0.98, 0, 0.715, 0, ['#33271d', 0, 1, 0]).done();
  // Electricity pole with a crossarm, insulators and a small transformer box. Cables run along z.
  b = new Build().cyl(0.15, 0.09, 8.2, 0, 4.1, 0, ['#8a8378', 0, 0.9, 0], 8).box(1.7, 0.09, 0.09, 0, 7.45, 0, GALV).box(0.3, 0.42, 0.22, 0.2, 5.6, 0, ['#737a7c', 0, 0.6, 0.3]); for (const x of [-0.7, 0, 0.7]) b.cyl(0.035, 0.045, 0.14, x, 7.55, 0, ['#5a3a2a', 0, 0.3, 0], 6); f.pole = b.done();
  // One metre of site hoarding (stretched to fit), ribbed sheet with a rail behind; and one metre of old garden wall.
  b = new Build(); const SHEET = ['#ffffff', 1, 0.55, 0.15]; for (let i = 0; i < 8; i++) { const x = -0.5 + i / 8, w = 1 / 8; b.quad([x, 0.05, 0], [x + w * 0.5, 0.05, 0], [x + w * 0.5, 2.4, 0], [x, 2.4, 0], SHEET).quad([x + w * 0.5, 0.05, 0], [x + w * 0.62, 0.05, 0.03], [x + w * 0.62, 2.4, 0.03], [x + w * 0.5, 2.4, 0], SHEET).quad([x + w * 0.62, 0.05, 0.03], [x + w * 0.88, 0.05, 0.03], [x + w * 0.88, 2.4, 0.03], [x + w * 0.62, 2.4, 0.03], SHEET).quad([x + w * 0.88, 0.05, 0.03], [x + w, 0.05, 0], [x + w, 2.4, 0], [x + w * 0.88, 2.4, 0.03], SHEET); }
  b.box(1, 0.05, 0.07, 0, 2.42, 0.01, GALV).box(1, 0.06, 0.05, 0, 0.5, -0.05, GALV).box(1, 0.06, 0.05, 0, 1.9, -0.05, GALV).box(0.03, 2.4, 0.06, 0.48, 1.2, -0.07, GALV).box(0.2, 0.22, 0.45, 0.4, 0.11, -0.05, ['#a8a39a', 0, 0.95, 0]); f.hoarding = b.done();
  b = new Build(); for (let r = 0; r < 6; r++) for (let i = 0; i < 2; i++) { const t = hash(r * 7 + i + 5) * 0.12; b.box(0.49, 0.315, 0.3 + t * 0.2, -0.25 + i * 0.5 + (r % 2) * 0.001, 0.16 + r * 0.322, 0, [new THREE.Color('#b7a27c').multiplyScalar(0.9 + t * 1.6), 0, 0.95, 0]); } b.box(1, 1.93, 0.27, 0, 0.965, 0, ['#8f7d5e', 0, 1, 0]).box(1, 0.12, 0.42, 0, 1.99, 0, STONE); f.gardenWall = b.done();
  // Tower crane, 42 m to the jib. Lattice drawn with thin bars.
  b = new Build(); const YEL = ['#d9a21b', 0, 0.55, 0.15], bar = (p, q, t) => { const P = new THREE.Vector3(...p), D = new THREE.Vector3(...q).sub(P), L = D.length(); b.add(new THREE.BoxGeometry(t, L, t), YEL, new THREE.Matrix4().compose(P.addScaledVector(D, 0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize()), new THREE.Vector3(1, 1, 1))); };
  for (const [x, z] of [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]]) bar([x, 0, z], [x, 42, z], 0.16);
  for (let y = 0, i = 0; y < 42; y += 2.1, i++) for (const [p, q] of [[[-0.8, -0.8], [0.8, -0.8]], [[0.8, -0.8], [0.8, 0.8]], [[0.8, 0.8], [-0.8, 0.8]], [[-0.8, 0.8], [-0.8, -0.8]]]) { const [u, v] = i % 2 ? [q, p] : [p, q]; bar([u[0], y, u[1]], [v[0], y + 2.1, v[1]], 0.08); }
  for (const z of [-0.6, 0.6]) bar([-13, 42, z], [38, 42, z], 0.13); bar([0, 43.3, 0], [38, 43, 0], 0.12); for (let x = -12; x < 38; x += 2) for (const z of [-0.6, 0.6]) bar([x, 42, z], [x + 1, x < 0 ? 42 : 43.2, 0], 0.06);
  bar([0, 42, 0], [0, 49, 0], 0.3); bar([0, 49, 0], [24, 43.2, 0], 0.06); bar([0, 49, 0], [-12, 42, 0], 0.06); bar([20, 42, 0], [20, 24, 0], 0.04); b.box(2.6, 2.4, 1.5, -11.6, 41.2, 0, CONC).box(1.4, 1.9, 1.3, 1.6, 41, 1.3, ['#d8dcdc', 0, 0.3, 0]).box(4, 1.1, 4, 0, 0.5, 0, CONC); f.crane = b.done();
  // Bare concrete frame of a new building with a lift core and starter bars.
  b = new Build(); for (let k = 0; k < 4; k++) { b.box(10, 0.28, 10, 0, k * 3.3 + 3.2, 0, CONC); for (const x of [-4.4, 0, 4.4]) for (const z of [-4.4, 0, 4.4]) if (x || z) b.box(0.45, 3.1, 0.45, x, k * 3.3 + 1.6, z, CONC); }
  b.box(2.8, 16.5, 2.8, 0, 8.25, 0, ['#99958c', 0, 0.95, 0]); for (const x of [-4.4, 0, 4.4]) for (const z of [-4.4, 4.4]) for (const d of [-0.15, 0.15]) b.box(0.03, 1.2, 0.03, x + d, 13.9, z, ['#6d3f28', 0, 0.9, 0.2]); f.frame = b.done();
  // Tall mast with a ring of floodlights, as on the big square.
  b = new Build().cyl(0.27, 0.11, 24, 0, 12, 0, GALV, 10).cyl(0.42, 0.42, 0.06, 0, 0.03, 0, GALV, 10).box(0.16, 0.6, 0.03, 0, 1.1, 0.26, DARK).add(new THREE.TorusGeometry(0.75, 0.05, 5, 16), GALV, new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 23.6, 0));
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, c = Math.cos(a), n = Math.sin(a); if (i < 4) b.box(1.5, 0.05, 0.05, 0, 23.6, 0, GALV, 0, a / 2, 0); b.box(0.42, 0.34, 0.2, c * 1.0, 23.5, n * 1.0, DARK, 0, Math.PI / 2 - a, 0).box(0.36, 0.28, 0.02, c * 1.11, 23.47, n * 1.11, ['#e4e8e8', 0, 0.1, 0], 0, Math.PI / 2 - a, 0); } f.mast = b.done();
  // Cafe: round table with cups and three chairs, with or without a parasol (cloth takes the instance colour).
  const RATTAN = ['#8a6a45', 0, 0.8, 0], CLOTH = ['#ffffff', 1, 0.85, 0], CHINA = ['#eceae4', 0, 0.25, 0], cafe = (shade) => { b = new Build().cyl(0.36, 0.36, 0.03, 0, 0.73, 0, ['#d9d2c4', 0, 0.35, 0], 18).cyl(0.03, 0.03, 0.7, 0, 0.36, 0, CAST, 8).cyl(0.22, 0.2, 0.03, 0, 0.02, 0, CAST, 12);
    b.cyl(0.035, 0.042, 0.06, 0.16, 0.78, 0.05, CHINA, 10).cyl(0.075, 0.075, 0.01, 0.16, 0.75, 0.05, CHINA, 10).cyl(0.035, 0.042, 0.06, -0.12, 0.78, -0.13, CHINA, 10).cyl(0.075, 0.075, 0.01, -0.12, 0.75, -0.13, CHINA, 10).cyl(0.03, 0.03, 0.2, -0.08, 0.85, 0.15, ['#2f6b45', 0, 0.12, 0], 8).cyl(0.012, 0.012, 0.08, -0.08, 0.98, 0.15, ['#2f6b45', 0, 0.12, 0], 6).box(0.14, 0.012, 0.2, 0.05, 0.752, -0.2, ['#f3efe4', 0, 0.8, 0], 0, 0.4);
    [[0.5, 0.72], [2.7, 0.8], [4.5, 0.92]].forEach(([a, r]) => { const M = new THREE.Matrix4().makeRotationY(-a + Math.PI / 2 + (r - 0.8)).setPosition(Math.cos(a) * r, 0, Math.sin(a) * r), part = (g, m) => b.add(g, m, M); part(new THREE.BoxGeometry(0.42, 0.04, 0.42).translate(0, 0.45, 0), RATTAN); part(new THREE.BoxGeometry(0.42, 0.4, 0.035).translate(0, 0.72, 0.2), RATTAN); for (const x of [-0.18, 0.18]) for (const z of [-0.18, 0.18]) part(new THREE.CylinderGeometry(0.013, 0.013, z > 0 ? 0.92 : 0.45, 5).translate(x, z > 0 ? 0.46 : 0.225, z), CAST); });
    if (shade) { b.cyl(0.024, 0.024, 2.95, 0, 1.475, 0, ['#d8d3c6', 0, 0.5, 0], 8); for (let i = 0; i < 8; i++) { const p = i / 8 * 6.283, q = (i + 1) / 8 * 6.283, R = 1.35, A = [Math.cos(p) * R, 2.5, Math.sin(p) * R], B = [Math.cos(q) * R, 2.5, Math.sin(q) * R]; b.quad([0, 3.0, 0], [0, 3.0, 0], B, A, CLOTH).quad(A, B, [B[0], 2.34, B[2]], [A[0], 2.34, A[2]], CLOTH); } } return b.done(); };
  f.cafe = cafe(false); f.cafeShade = cafe(true);
  // News kiosk, open towards +z.
  b = new Build().box(2.3, 0.08, 1.7, 0, 0.04, 0, STONE).box(2.2, 2.4, 0.07, 0, 1.28, -0.75, CLOTH).box(0.07, 2.4, 1.5, -1.07, 1.28, 0, CLOTH).box(0.07, 2.4, 1.5, 1.07, 1.28, 0, CLOTH).box(2.2, 0.95, 0.07, 0, 0.55, 0.72, CLOTH).box(2.3, 0.06, 0.5, 0, 1.05, 0.72, WOOD).box(2.6, 0.12, 2.1, 0, 2.52, 0.1, DARK).box(2.5, 0.03, 0.9, 0, 2.28, 1.15, CLOTH, 0.32).box(2.08, 0.32, 0.05, 0, 2.3, 0.72, ['#e8e2d2', 0, 0.6, 0]);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) b.box(0.19, 0.26, 0.05, -0.9 + i * 0.225, 1.25 + r * 0.33, -0.66, [['#b33a2e', '#2d6a8f', '#e2b23c', '#f0ece0', '#3d7d55', '#c9762f'][Math.floor(hash(r * 9 + i + 3) * 6)], 0, 0.6, 0]); for (let i = 0; i < 7; i++) b.box(0.24, 0.03 + hash(i) * 0.1, 0.32, -0.9 + i * 0.3, 1.12, 0.72, ['#e7e3d6', 0, 0.8, 0]); f.kiosk = b.done();
  f.post = new Build().box(0.46, 0.95, 0.38, 0, 0.95, 0, ['#e3b21c', 0, 0.4, 0.1]).cyl(0.23, 0.23, 0.38, 0, 1.42, 0, ['#e3b21c', 0, 0.4, 0.1], 14, Math.PI / 2).box(0.3, 0.035, 0.02, 0, 1.32, 0.19, DARK).box(0.3, 0.2, 0.012, 0, 1.0, 0.193, ['#1f3f7a', 0, 0.4, 0]).cyl(0.05, 0.05, 0.5, 0, 0.25, 0, CAST, 8).box(0.36, 0.03, 0.3, 0, 0.015, 0, CAST).done();
  // Knotted rubbish bags and a carton.
  b = new Build(); for (const [x, z, r] of [[0, 0, 0.27], [0.4, 0.12, 0.23], [0.13, 0.36, 0.2]]) { const g = new THREE.SphereGeometry(r, 9, 7), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const k = 1 + 0.16 * Math.sin(P.getX(i) * 31 + P.getZ(i) * 23) * Math.cos(P.getY(i) * 27); P.setXYZ(i, P.getX(i) * k, P.getY(i) * 0.8 * k, P.getZ(i) * k); } g.computeVertexNormals(); b.add(g, ['#17191b', 0, 0.35, 0], new THREE.Matrix4().makeTranslation(x, r * 0.72, z)).cyl(0.035, 0.05, 0.09, x, r * 1.5, z, ['#17191b', 0, 0.4, 0], 6); } b.box(0.4, 0.26, 0.3, -0.42, 0.13, 0.2, ['#a07c52', 0, 0.95, 0], 0, 0.5); f.bags = b.done();
  // Heap of gravel, heap of broken blocks, low block wall and wire fence (2.4 m along z).
  const heap = (R, H, col, seg) => { const g = new THREE.CircleGeometry(R, seg, 0, Math.PI * 2), rows = [], n = 18; for (let i = 0; i <= 7; i++) { const t = i / 7, row = []; for (let k = 0; k <= n; k++) { const a = -k / n * 6.2832, j = 1 + 0.2 * Math.sin(a * 3 + 1) + 0.08 * Math.sin(a * 7 + i); row.push([Math.cos(a) * R * t * j, H * (0.5 + 0.5 * Math.cos(t * 3.1416)) * (0.9 + 0.1 * Math.cos(t * 9)) * (1 + 0.08 * Math.sin(a * 5 + i * 2)) - (i === 7 ? 0.05 : 0), Math.sin(a) * R * t * j]); } rows.push(row); } g.dispose(); b.loft(rows, () => col); };
  b = new Build(); heap(2.3, 1.15, ['#a39c8e', 0, 1, 0]); for (let i = 0; i < 26; i++) { const a = hash(i + 50) * 6.28, r = 1.7 + hash(i + 90) * 1.2; b.add(new THREE.IcosahedronGeometry(0.05 + hash(i + 7) * 0.08, 0), ['#96907f', 0, 1, 0], new THREE.Matrix4().makeTranslation(Math.cos(a) * r, 0.04, Math.sin(a) * r)); } f.gravel = b.done();
  b = new Build(); heap(1.7, 0.55, ['#8d8373', 0, 1, 0]); for (let i = 0; i < 34; i++) { const a = hash(i + 150) * 6.28, r = hash(i + 190) * 1.9, s = 0.14 + hash(i + 17) * 0.34; b.box(s * 1.5, s * 0.6, s, Math.cos(a) * r, 0.55 * Math.max(0, 1 - r / 1.7) + s * 0.2, Math.sin(a) * r, [['#a8a39a', '#bcae92', '#9a5a41', '#8c8a84'][i % 4], 0, 1, 0], hash(i) * 0.9 - 0.4, a * 2, hash(i + 2) * 0.9 - 0.4); } for (let i = 0; i < 4; i++) b.box(0.025, 0.025, 1.6, -0.5 + i * 0.3, 0.6 + i * 0.05, 0.1 * i, ['#6d3f28', 0, 0.9, 0.3], 0.3, i * 0.7); f.rubble = b.done();
  b = new Build(); for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) if (r < 2 || hash(i + 61) > 0.25) b.box(0.18, 0.192, 0.388, (hash(r * 6 + i) - 0.5) * 0.016, 0.1 + r * 0.2, -1 + i * 0.4 + (r % 2 ? 0 : 0.0), [new THREE.Color('#9d988c').multiplyScalar(0.85 + hash(r * 6 + i + 4) * 0.35), 0, 1, 0]); f.lowWall = b.done();
  b = new Build(); for (const z of [-1.2, 0]) b.cyl(0.028, 0.028, 1.5, 0, 0.72, z, GALV, 6); for (let i = 0; i < 4; i++) b.box(0.012, 0.012, 2.4, 0, 0.3 + i * 0.36, 0, GALV); for (let i = 0; i < 16; i++) b.box(0.006, 1.15, 0.006, 0, 0.86, -1.12 + i * 0.15, GALV); f.wire = b.done();
  // Loose stones and litter for the ground close to the player.
  b = new Build(); { const g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 0.8 + 0.28 * Math.sin(x * 4.1 + z * 2.3) * Math.cos(y * 3.7 + 1); P.setXYZ(i, x * k, y * k * 0.62 + 0.25, z * k * 0.85); } g.computeVertexNormals(); b.add(g, ['#ffffff', 1, 1, 0]); } f.stone = b.done();
  b = new Build().quad([-0.1, 0.012, -0.07], [0.0, 0.045, -0.08], [0.02, 0.02, 0.08], [-0.09, 0.05, 0.06], CLOTH).quad([0.0, 0.045, -0.08], [0.1, 0.01, -0.05], [0.11, 0.03, 0.07], [0.02, 0.02, 0.08], CLOTH).cyl(0.032, 0.032, 0.12, 0.3, 0.032, 0.12, ['#b8bec2', 0, 0.3, 0.7], 8, 0, Math.PI / 2 + 0.01).quad([0.25, 0.01, -0.3], [0.33, 0.014, -0.28], [0.31, 0.02, -0.2], [0.24, 0.01, -0.22], ['#c9b48a', 0, 0.9, 0]); f.litter = b.done();
  f.tuft = tuft(); f.lawn = lawn(); f.pigeon = pigeon();
  f.hedge = hedge(60, 0.62); f.hedgeFar = hedge(14, 1.25);
  f.shrub = foliageBall();
  return f;
}

// ---------- parked cars: front towards +z ----------
const GLASS = ['#0c1114', 0, 0.06, 0], PAINT = ['#ffffff', 1, 0.24, 0.12], TRIM = ['#17191b', 0, 0.6, 0.1], CHROME = ['#c9cdd0', 0, 0.18, 0.9], LAMP = ['#dfe6e8', 0, 0.08, 0.1], TAIL = ['#a30f12', 0, 0.12, 0], RIM = ['#a9adb0', 0, 0.3, 0.8];
function scooter(fine) {
  const b = new Build(), n = fine ? 16 : 7, M = (sx, sy, sz, x, y, z, rx = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, 0)), new THREE.Vector3(sx, sy, sz)), ball = (m, mat) => b.add(new THREE.SphereGeometry(1, n, fine ? 10 : 5), mat, m);
  for (const z of [-0.62, 0.64]) b.add(new THREE.TorusGeometry(0.195, 0.055, fine ? 8 : 4, n), RUBBER, new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(0, 0.25, z)).cyl(0.145, 0.145, 0.04, 0, 0.25, z, ['#3a3d3f', 0, 0.45, 0.6], n, 0, Math.PI / 2).cyl(0.05, 0.05, 0.13, 0, 0.25, z, RIM, 8, 0, Math.PI / 2);
  ball(M(0.17, 0.2, 0.46, 0, 0.56, -0.5, 0.12), PAINT); ball(M(0.13, 0.17, 0.3, 0, 0.42, -0.35), TRIM); b.box(0.3, 0.06, 0.52, 0, 0.29, 0.1, TRIM); ball(M(0.14, 0.075, 0.4, 0, 0.79, -0.42, 0.06), ['#19191a', 0, 0.65, 0]);
  ball(M(0.2, 0.37, 0.055, 0, 0.6, 0.41, -0.3), PAINT); ball(M(0.085, 0.09, 0.25, 0, 0.47, 0.64, 0.1), PAINT); ball(M(0.13, 0.1, 0.11, 0, 1.0, 0.31), PAINT); ball(M(0.075, 0.065, 0.04, 0, 1.0, 0.41), LAMP);
  b.cyl(0.03, 0.03, 0.8, 0, 0.62, 0.48, TRIM, 6, -0.36).cyl(0.017, 0.017, 0.62, 0, 1.06, 0.27, TRIM, 6, 0, Math.PI / 2).box(0.14, 0.06, 0.05, 0, 0.66, -0.94, TAIL).box(0.13, 0.02, 0.24, 0, 0.44, -0.86, TRIM, 0.5);
  if (fine) for (const s of [-1, 1]) b.cyl(0.006, 0.006, 0.2, s * 0.24, 1.16, 0.27, TRIM, 4, 0, -s * 0.2).cyl(0.055, 0.055, 0.012, s * 0.27, 1.27, 0.27, TRIM, 10, Math.PI / 2).cyl(0.045, 0.045, 0.014, s * 0.27, 1.27, 0.268, ['#7d868a', 0, 0.05, 0.9], 10, Math.PI / 2);
  b.cyl(0.05, 0.04, 0.4, 0.16, 0.28, -0.62, ['#5c6063', 0, 0.35, 0.8], 8, Math.PI / 2 - 0.12); return b.done();
}
/** Parked cars share the bodies of the traffic in cars.js. */
export const carModels = () => [...['sedan', 'hatch', 'suv', 'van'].map(parkedCar), { near: scooter(true), far: scooter(false), len: 1.75, wid: 0.6 }];

// ---------- plants ----------
const CELL = { ficusA: [0, 0], ficusB: [1, 0], grass: [2, 0], olive: [3, 0], cypress: [0, 1], palm: [1, 1], bark: [2, 1], palmBark: [3, 1] };
const uvIn = (cell, u, v) => [(CELL[cell][0] + 0.006 + u * 0.988) / 4, 1 - (CELL[cell][1] + 0.006 + (1 - v) * 0.988) / 2];
class Leafy {
  constructor(seed) { this.p = []; this.n = []; this.u = []; this.c = []; this.s = []; this.i = []; this.k = seed * 1000; }
  r(a = 0, b = 1) { return a + hash(++this.k) * (b - a); }
  vert(p, n, uv, c, s) { this.p.push(...p); this.n.push(n.x, n.y, n.z); this.u.push(...uv); this.c.push(c, c, c); this.s.push(s); return this.p.length / 3 - 1; }
  tube(pts, r0, r1, cell, sides, shade = 1) {
    const P = pts.map((p) => new THREE.Vector3(...p)); let row = null, up = new THREE.Vector3(0.31, 0, 0.95), V = 0;
    P.forEach((p, i) => {
      const d = P[Math.min(i + 1, P.length - 1)].clone().sub(P[Math.max(0, i - 1)]).normalize(), x = new THREE.Vector3().crossVectors(up, d).normalize(), z = new THREE.Vector3().crossVectors(d, x), r = r0 + (r1 - r0) * i / (P.length - 1), now = [];
      for (let k = 0; k <= sides; k++) { const a = k / sides * 6.2832, n = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(z, Math.sin(a)); now.push(this.vert([p.x + n.x * r, p.y + n.y * r, p.z + n.z * r], n, uvIn(cell, k / sides * 0.6, V % 2 ? 1 : 0), shade, Math.max(0, p.y - 1.5) * 0.12)); }
      if (row) for (let k = 0; k < sides; k++) this.i.push(row[k], now[k], now[k + 1], row[k], now[k + 1], row[k + 1]); row = now; V++;
    });
  }
  card(at, facing, size, cell, normal, shade, roll, tall = 1) {
    const x = new THREE.Vector3().crossVectors(Math.abs(facing.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), facing).normalize(), y = new THREE.Vector3().crossVectors(facing, x), c = Math.cos(roll), s = Math.sin(roll);
    const X = x.clone().multiplyScalar(c).addScaledVector(y, s).multiplyScalar(size / 2), Y = y.clone().multiplyScalar(c).addScaledVector(x, -s).multiplyScalar(size * tall / 2), id = [];
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = at.clone().addScaledVector(X, a).addScaledVector(Y, b), n = normal.clone().addScaledVector(X, a * 0.3 / size).addScaledVector(Y, b * 0.3 / size).normalize(); id.push(this.vert([p.x, p.y, p.z], n, uvIn(cell, (a + 1) / 2, (b + 1) / 2), shade, 1)); }
    this.i.push(id[0], id[1], id[2], id[0], id[2], id[3]);
  }
  done() { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3], ['sway', this.s, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(this.i); return g; }
}
const dirOf = (L) => { const y = L.r(-0.75, 1), a = L.r(0, 6.2832), q = Math.sqrt(1 - y * y); return new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q); };

/** Street tree: a leaning trunk that forks into rising limbs, with loose, uneven bunches of leaf sprays at their ends and sky between them. */
function broadleaf(seed, cells, { fork = 2.2, top = 7, wide = 2.1, bark = 1, density = 1, lobes: count = 13, lean: bow = 0.35, open = 1 }, level) {
  const L = new Leafy(seed), tall = top - fork, la = L.r(0, 6.28), lean = [Math.cos(la) * bow, Math.sin(la) * bow], C = new THREE.Vector3(lean[0] * 1.6, fork + tall * 0.52, lean[1] * 1.6), lobes = [];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1), a = i * 2.39996 + L.r(-0.5, 0.5), h = 0.2 + 0.72 * t + L.r(-0.06, 0.06), R = wide * Math.sqrt(Math.max(0.05, 1 - ((h - 0.45) / 0.62) ** 2)) * L.r(0.5, 0.86);
    lobes.push({ c: new THREE.Vector3(C.x + Math.cos(a) * R, fork + h * tall, C.z + Math.sin(a) * R), r: wide * L.r(0.27, 0.42) });
  }
  const sides = [8, 5, 3][level], F = [lean[0], fork, lean[1]];
  L.tube([[0, -0.15, 0], [lean[0] * 0.25, fork * 0.5, lean[1] * 0.25], F], 0.15, 0.1, 'bark', sides, bark * 0.85);
  const limbs = level === 0 ? [0, 1, 2, 3, 4, 6, 8, 10] : level === 1 ? [1, 3, 6, 9] : [];
  for (const i of limbs) { const e = lobes[i % count].c, k = 0.45; L.tube([[F[0], fork - 0.1, F[2]], [F[0] + (e.x - F[0]) * 0.38, fork + (e.y - fork) * k + 0.1, F[2] + (e.z - F[2]) * 0.38], [e.x, e.y, e.z]], 0.07, 0.016, 'bark', level ? 3 : 4, bark * 0.7); }
  const n = Math.round([455, 135, 36][level] * density), size = [0.74, 1.3, 2.2][level];
  for (let i = 0; i < n; i++) {
    const lobe = lobes[i % count], d = dirOf(L); d.y = d.y * 0.8 + 0.12; const at = lobe.c.clone().addScaledVector(d, lobe.r * open * Math.cbrt(L.r(0.12, 1.15)));
    const out = at.clone().sub(C); out.y *= wide * 2 / tall; const k = Math.min(1, out.length() / wide), n1 = out.normalize().lerp(d, 0.45).add(new THREE.Vector3(0, 0.3, 0)).normalize(), f = n1.clone().add(new THREE.Vector3(L.r(-1, 1), L.r(-0.4, 1), L.r(-1, 1)).multiplyScalar(0.9)).normalize();
    L.card(at, f, size * L.r(0.75, 1.25), cells[i % cells.length], n1, (0.55 + 0.45 * k) * (0.8 + 0.2 * (at.y - fork) / tall) * L.r(0.82, 1.14), L.r(0, 6.28));
  }
  return L.done();
}
const levels = (f) => ({ near: f(0), mid: f(1), far: f(2) });
export const treeModels = () => [
  levels((l) => broadleaf(11, ['ficusA', 'ficusB'], { top: 7.2, wide: 2.0 }, l)), levels((l) => broadleaf(22, ['ficusA', 'ficusA', 'ficusB'], { top: 8.6, wide: 2.35, fork: 2.5, bark: 0.85, density: 1.12, lobes: 16, lean: 0.55 }, l)),
  levels((l) => broadleaf(35, ['ficusB', 'ficusA'], { top: 6.3, wide: 2.3, fork: 1.95, lobes: 11, lean: 0.2, density: 0.95, open: 1.12 }, l)), levels((l) => broadleaf(4, ['olive'], { top: 4.6, fork: 1.2, wide: 1.7, bark: 1.1, density: 0.85, lobes: 9, lean: 0.3 }, l)),
];
function lawn() { const L = new Leafy(77), up = new THREE.Vector3(0, 1, 0); for (let i = 0; i < 5; i++) { const a = L.r(0, 6.28); L.card(new THREE.Vector3(L.r(-1.1, 1.1), 0.46, L.r(-1.1, 1.1)), new THREE.Vector3(Math.cos(a), 0.05, Math.sin(a)).normalize(), 1, 'grass', up, L.r(0.92, 1.05), 0); } const g = L.done(), s = g.attributes.sway; for (let i = 0; i < s.count; i++) s.setX(i, 0); return g; }
function tuft() { const L = new Leafy(31), up = new THREE.Vector3(0, 1, 0); for (let i = 0; i < 4; i++) { const a = i * 0.8 + L.r(-0.2, 0.2), h = L.r(0.3, 0.42); L.card(new THREE.Vector3(L.r(-0.12, 0.12), h / 2 - 0.02, L.r(-0.12, 0.12)), new THREE.Vector3(Math.cos(a), 0.12, Math.sin(a)).normalize(), h, 'grass', up, L.r(0.85, 1.1), 0); } const g = L.done(), s = g.attributes.sway, p = g.attributes.position; for (let i = 0; i < s.count; i++) s.setX(i, Math.max(0, p.getY(i)) * 1.6); return g; }
function pigeon() {
  const b = new Build(), part = [], grey = ['#9aa0a8', 0, 0.7, 0], dark = ['#4a4f58', 0, 0.7, 0], put = (g, m, M, k) => { const n = b.p.length / 3; b.add(g, m, M); while (part.length < b.p.length / 3) part.push(k); return n; }, S = (sx, sy, sz, x, y, z, r = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(r, 0, 0)), new THREE.Vector3(sx, sy, sz)), ball = () => new THREE.SphereGeometry(1, 8, 6);
  put(ball(), grey, S(0.055, 0.055, 0.115, 0, 0.13, 0, -0.25), 0); put(new THREE.BoxGeometry(0.06, 0.012, 0.13), dark, S(1, 1, 1, 0, 0.115, -0.15, -0.12), 0); put(ball(), ['#3f6b5d', 0, 0.35, 0.3], S(0.034, 0.058, 0.036, 0, 0.19, 0.08, 0.3), 1); put(ball(), ['#565d68', 0, 0.6, 0], S(0.028, 0.028, 0.032, 0, 0.245, 0.1), 1); put(new THREE.ConeGeometry(0.008, 0.03, 5), dark, S(1, 1, 1, 0, 0.24, 0.14, Math.PI / 2), 1);
  for (const s of [-1, 1]) { put(new THREE.BoxGeometry(0.2, 0.008, 0.11).translate(s * 0.13, 0, 0), ['#b4b9bf', 0, 0.7, 0], S(1, 1, 1, 0, 0.16, -0.02), 2); put(new THREE.BoxGeometry(0.008, 0.07, 0.008), ['#b0564a', 0, 0.6, 0], S(1, 1, 1, s * 0.022, 0.04, 0.01), 0); }
  const g = b.done(); g.setAttribute('part', new THREE.Float32BufferAttribute(part, 1)); return g;
}
function hedge(n, size) { const L = new Leafy(17); for (let i = 0; i < n; i++) { const t = i % 5, y = L.r(0.2, 1.75), side = t < 2 ? 1 : -1, x = L.r(-0.5, 0.5), nrm = t === 4 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0.35, side).normalize(), at = t === 4 ? new THREE.Vector3(x, 1.75, L.r(-0.35, 0.35)) : new THREE.Vector3(x, y, side * L.r(0.2, 0.42)); L.card(at, nrm.clone().add(new THREE.Vector3(L.r(-0.5, 0.5), L.r(-0.3, 0.3), L.r(-0.3, 0.3))).normalize(), size, i % 2 ? 'ficusA' : 'ficusB', nrm, (0.6 + 0.35 * at.y / 1.8) * L.r(0.85, 1.1), L.r(0, 6.28)); } return L.done(); }
function foliageBall() { const L = new Leafy(9), C = new THREE.Vector3(0, 0.05, 0); for (let i = 0; i < 46; i++) { const d = dirOf(L); d.y = Math.abs(d.y); const at = C.clone().addScaledVector(d, 0.42 * Math.cbrt(L.r(0.3, 1))); L.card(at, d.clone().add(new THREE.Vector3(L.r(-0.6, 0.6), L.r(-0.4, 0.6), L.r(-0.6, 0.6))).normalize(), 0.55, i % 2 ? 'ficusA' : 'ficusB', d, L.r(0.6, 1.05) * (0.7 + 0.3 * d.y), L.r(0, 6.28)); } return L.done(); }
export const cypressTree = () => levels((l) => {
  const L = new Leafy(6), H = 9.5; L.tube([[0, -0.1, 0], [0, 1.5, 0], [0, 7, 0]], 0.13, 0.03, 'bark', [7, 4, 3][l], 0.8);
  const n = [230, 74, 22][l], size = [1.0, 1.7, 2.7][l];
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, y = 0.5 + t * (H - 0.9), R = 0.82 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.86)), 0.75) + 0.05, a = i * 2.4 + L.r(0, 0.5), out = new THREE.Vector3(Math.cos(a), 0.18, Math.sin(a)).normalize(), k = L.r(0.55, 1); L.card(new THREE.Vector3(Math.cos(a) * R * k, y, Math.sin(a) * R * k), out.clone().add(new THREE.Vector3(L.r(-0.5, 0.5), 0, L.r(-0.5, 0.5))).normalize(), size * (0.6 + 0.5 * R), 'cypress', out, (0.5 + 0.5 * k) * L.r(0.85, 1.1), L.r(-0.22, 0.22), 1.55); }
  return L.done();
});
export const palmTree = () => levels((l) => {
  const L = new Leafy(8), H = 8.2, top = [0.35, H, 0.1]; L.tube(Array.from({ length: [9, 5, 3][l] }, (_, i, a) => { const t = i / ([9, 5, 3][l] - 1); return [0.35 * t * t, -0.1 + (H + 0.1) * t, 0.1 * t]; }), 0.23, 0.17, 'palmBark', [10, 6, 4][l], 0.95);
  const fronds = [38, 24, 12][l], seg = [6, 3, 2][l];
  for (let i = 0; i < fronds; i++) {
    const t = i / fronds, a = i * 2.39996, lift = 1.35 - t * 1.95, len = L.r(2.7, 3.3) * (0.8 + 0.2 * Math.sin(t * 3.14)), wide = l === 2 ? 1.5 : 0.95, droop = 0.9 + t * 0.6, dead = t > 0.9; let x = top[0], y = top[1] + (1 - t) * 0.35, z = top[2], prev = null;
    for (let s = 0; s <= seg; s++) {
      const q = s / seg, e = lift - droop * q * 1.25, ca = Math.cos(a), sa = Math.sin(a); if (s) { x += ca * Math.cos(e) * len / seg; z += sa * Math.cos(e) * len / seg; y += Math.sin(e) * len / seg; }
      const w = wide / 2 * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, q + 0.2))), N = new THREE.Vector3(ca * 0.35 - Math.sin(e) * ca * 0.5, 0.9, sa * 0.35 - Math.sin(e) * sa * 0.5).normalize(), sh = (dead ? 0.55 : 0.75 + 0.3 * (1 - t)) * (0.7 + 0.3 * q), now = [];
      for (const [k, dy] of [[-1, -0.22], [0, 0], [1, -0.22]]) now.push(L.vert([x - sa * w * k, y + dy * w * 2, z + ca * w * k], N.clone().add(new THREE.Vector3(-sa * k * 0.35, 0, ca * k * 0.35)).normalize(), uvIn('palm', 0.5 + k * 0.42, 0.02 + q * 0.97), sh, 0.6 + q * 1.8));
      if (prev) for (let k = 0; k < 2; k++) L.i.push(prev[k], now[k], now[k + 1], prev[k], now[k + 1], prev[k + 1]); prev = now;
    }
  }
  return L.done();
});

// ---------- enamel street signs and invented adverts ----------
export class SignSheet {
  /** `local`: draw Beirut's blue plates and posters; elsewhere plain green plates and wordless-of-place ads. */
  constructor(local = true) { this.local = local; this.S = 2048; this.c = document.createElement('canvas'); this.c.width = this.c.height = this.S; this.x = this.c.getContext('2d'); this.x.fillStyle = '#777'; this.x.fillRect(0, 0, this.S, this.S); this.seen = new Map(); this.posters(); }
  cell(x, y, w, h) { const S = this.S, e = 1; return [(x + e) / S, 1 - (y + h - e) / S, (w - 2 * e) / S, (h - 2 * e) / S]; }
  /** Blue enamel plate: Arabic name over a Latin one when we have it. Returns its place on the sheet, or null when full. */
  name(text, latin) {
    if (this.seen.has(text)) return this.seen.get(text); const n = this.seen.size; if (n >= 96) return null;
    const W = 256, H = 113, X = n % 8 * W, Y = Math.floor(n / 8) * H, x = this.x, arabic = /[\u0600-\u06ff]/.test(text), fit = (t, size, y, font) => { do { x.font = `700 ${size}px ${font}`; size -= 1; } while (size > 13 && x.measureText(t).width > W - 30); x.fillText(t, X + W / 2, y); };
    x.fillStyle = '#e9ece9'; x.fillRect(X, Y, W, H); x.fillStyle = this.local ? '#123f86' : '#1d5c45'; x.beginPath(); x.roundRect(X + 5, Y + 5, W - 10, H - 10, 9); x.fill(); x.fillStyle = '#f4f5f0'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const A = '"Geeza Pro", "Noto Naskh Arabic", "Segoe UI", sans-serif', E = '"Avenir Next", "Helvetica Neue", "Segoe UI", sans-serif';
    if (arabic && latin) { fit(text, 36, Y + H * 0.36, A); x.fillRect(X + 40, Y + H * 0.6, W - 80, 1.5); fit(latin, 25, Y + H * 0.77, E); } else fit(text, 38, Y + H / 2 + 2, arabic ? A : E);
    const uv = this.cell(X, Y, W, H); this.seen.set(text, uv); return uv;
  }
  poster(id) { return this.cell(Math.floor(hash(id + 1) * 5) * 256, 1450, 256, 430); }
  wide(id) { const i = Math.floor(hash(id + 2) * 3); return i < 2 ? this.cell(1280, 1450 + i * 215, 430, 210) : this.cell(1716, 1450, 330, 161); }
  lettering() { return this.cell(0, 1884, 1280, 160); }
  posters() {
    const x = this.x, Y = 1450, grad = (X, y, w, h, a, b) => { const g = x.createLinearGradient(X, y, X + w * 0.3, y + h); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(X, y, w, h); };
    const plain = { 'بحر': 'SEA', 'BAHR  FESTIVAL': 'MUSIC  FESTIVAL', 'أسرع': 'FASTER', 'أرزنا': 'GROW', 'PLANT  A  CEDAR': 'PLANT  A  TREE', 'CORNICHE RESIDENCES': 'PARKSIDE RESIDENCES', 'شقق على البحر': 'NEW HOMES', "MAN'OUSHE": 'FRESH PIZZA', 'كل يوم': 'EVERY DAY', 'BEIRUT': 'CITY', 'LAYL': 'NOIR', 'قهوة': 'COFFEE', 'AHWET  EL  HAY': 'CORNER  CAFE' }, words = (t, X, y, size, col, font = 'Avenir Next', w = 800) => { if (!this.local && plain[t]) { t = plain[t]; if (font === 'Geeza Pro') font = 'Avenir Next'; } if (!this.local && /[\u0600-\u06ff]/.test(t)) return; /* Arabic without a plain version is left out */ x.font = `${w} ${size}px "${font}", "Segoe UI", sans-serif`; x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText(t, X, y); }, disc = (X, y, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(X, y, r, 0, 7); x.fill(); };
    const clip = (X, y, w, h, f) => { x.save(); x.beginPath(); x.rect(X, y, w, h); x.clip(); f(); x.restore(); };
    if (this.local) { x.fillStyle = '#15171a'; x.fillRect(0, 1884, 1280, 160); x.font = '900 104px "Stencil", "Stencil Std", "Impact", "Arial Black", sans-serif'; x.fillStyle = '#e9e7e0'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ONE INDEPENDENCE SQUARE', 640, 1966, 1220); x.fillStyle = '#15171a'; for (let i = 0; i < 46; i++) if (i !== 10 && i !== 11) x.fillRect(34 + i * 26.6, 1890, 3.4, 150); } // stencil bridges
    clip(0, Y, 256, 430, () => { grad(0, Y, 256, 430, '#0f5f73', '#0a2c3d'); disc(128, Y + 170, 74, '#f0b23a'); x.fillStyle = '#e8e2d0'; for (let i = 0; i < 4; i++) { x.beginPath(); x.ellipse(60 + i * 45, Y + 262 + i % 2 * 9, 58, 14, 0, 0, 7); x.globalAlpha = 0.35; x.fill(); } x.globalAlpha = 1; words('بحر', 128, Y + 336, 62, '#fff', 'Geeza Pro'); words('BAHR  FESTIVAL', 128, Y + 380, 20, '#f0d9a8'); });
    clip(256, Y, 256, 430, () => { grad(256, Y, 256, 430, '#f1e6d2', '#dcc39a'); x.fillStyle = '#5a2f1c'; x.beginPath(); x.ellipse(384, Y + 178, 74, 24, 0, 0, 7); x.fill(); x.fillStyle = '#faf6ec'; x.beginPath(); x.moveTo(312, Y + 178); x.quadraticCurveTo(326, Y + 268, 384, Y + 270); x.quadraticCurveTo(442, Y + 268, 456, Y + 178); x.fill(); x.fillStyle = '#4a2413'; x.beginPath(); x.ellipse(384, Y + 180, 62, 16, 0, 0, 7); x.fill(); words('قهوة', 384, Y + 344, 56, '#5a2f1c', 'Geeza Pro'); words('AHWET  EL  HAY', 384, Y + 384, 19, '#7d4a2c'); });
    clip(512, Y, 256, 430, () => { grad(512, Y, 256, 430, '#16181f', '#3a2f47'); x.strokeStyle = '#d6b36a'; x.lineWidth = 5; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(640, Y + 190, 30 + i * 17, 0.4 + i * 0.5, 4.6 + i * 0.5); x.stroke(); } words('LAYL', 640, Y + 352, 54, '#f3e9d6', 'Didot', 400); words('PARFUM', 640, Y + 384, 16, '#d6b36a'); });
    clip(768, Y, 256, 430, () => { grad(768, Y, 256, 430, '#e6502f', '#b3242b'); x.fillStyle = '#ffd9a0'; for (let i = 0; i < 7; i++) x.fillRect(792 + i * 31, Y + 240 - hash(i + 3) * 150, 20, 400); x.fillStyle = '#7d1420'; x.fillRect(768, Y + 268, 256, 170); words('5G', 896, Y + 350, 78, '#fff'); words('أسرع', 896, Y + 402, 36, '#ffd9a0', 'Geeza Pro'); });
    clip(1024, Y, 256, 430, () => { grad(1024, Y, 256, 430, '#d9e6df', '#7fb09a'); x.fillStyle = '#1f5a45'; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(1152, Y + 60 + i * 38); x.lineTo(1086 - i * 9, Y + 128 + i * 42); x.lineTo(1218 + i * 9, Y + 128 + i * 42); x.fill(); } words('أرزنا', 1152, Y + 352, 52, '#143c2e', 'Geeza Pro'); words('PLANT  A  CEDAR', 1152, Y + 390, 18, '#143c2e'); });
    clip(1280, Y, 430, 210, () => { grad(1280, Y, 430, 210, '#123a63', '#2f86b5'); disc(1620, Y + 70, 40, '#f6c65a'); x.fillStyle = '#e9e4d4'; for (let i = 0; i < 10; i++) x.fillRect(1290 + i * 42, Y + 160 - hash(i + 31) * 62, 34, 100); words('CORNICHE RESIDENCES', 1440, Y + 56, 23, '#fff'); words('شقق على البحر', 1440, Y + 94, 28, '#fff', 'Geeza Pro'); });
    clip(1280, Y + 215, 430, 210, () => { grad(1280, Y + 215, 430, 210, '#f4c430', '#ec8a22'); disc(1370, Y + 320, 66, '#c2321f'); disc(1370, Y + 320, 46, '#f2e2bd'); disc(1352, Y + 306, 12, '#4f8a3a'); disc(1386, Y + 330, 13, '#c2321f'); words("MAN'OUSHE", 1560, Y + 316, 40, '#7a1f12'); words('كل يوم', 1560, Y + 366, 38, '#7a1f12', 'Geeza Pro'); });
    clip(1716, Y, 330, 161, () => { grad(1716, Y, 330, 161, '#7a1f45', '#d1495b'); words('BEIRUT', 1881, Y + 74, 54, '#fff', 'Didot', 700); words('SUMMER NIGHTS', 1881, Y + 116, 24, '#ffd9b8'); });
  }
  texture() { const t = new THREE.CanvasTexture(this.c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
}
