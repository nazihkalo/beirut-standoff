// Cars: smooth procedural bodies lofted from curves, one shared geometry per body type and driver side.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { onCity } from './cities/here.js';
import { streets } from './cities/gulf.js';

const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
/** Colours of the traffic. The list keeps its place and takes over the city's streets.traffic.colours when one is entered. */
export const CAR_COLORS = [0xe9e9e6, 0xe9e9e6, 0xb4b8bb, 0xb4b8bb, 0x5a5e63, 0x17191c, 0x17191c, 0x1c2d4c, 0x5c1220, 0x8b1a1a, 0xb9a98a, 0xf2a93b];

// ---------- one atlas for everything that is not paint: swatches, lamps, grille, plate ----------
const SW = { black: 0, rubber: 1, chrome: 2, alloy: 3, fabric: 4, dash: 5, under: 6, glassFar: 7, navy: 8, red: 9, lightRed: 10, blue: 11, gloss: 12, liner: 13, leather: 14, disc: 15 };
const RECT = { head: [0, 128, 256, 128], round: [256, 128, 128, 128], tail: [0, 256, 256, 128], grille: [256, 256, 256, 128], bars: [0, 384, 256, 128], plate: [256, 384, 256, 64], taxi: [256, 448, 128, 64], redPlate: [384, 448, 128, 64], plain: [384, 128, 128, 128] };
const SWATCH = [['#141516', .62, 0], ['#17171a', .88, 0], ['#d9dcde', .14, 1], ['#a9adb1', .3, .9], ['#4a4640', .95, 0], ['#26272a', .75, 0], ['#0c0c0d', 1, 0], ['#11171a', .08, .2], ['#16243c', .3, .1], ['#8f1218', .35, 0], ['#d01818', .2, 0], ['#1546d8', .2, 0], ['#08090a', .12, 0], ['#a39d92', .95, 0], ['#6e5238', .6, 0], ['#6d6a68', .4, .9]];
// flat stand-ins for the drawn parts of the atlas, used by light versions
const FLAT = { head: ['#39424a', .08, .2], round: ['#d3d9dc', .1, .5], tail: ['#9d1015', .12, 0], grille: ['#101213', .5, 0], bars: ['#6d7072', .3, .6], plate: ['#d8d8d2', .45, 0], redPlate: ['#a81c1c', .45, 0], taxi: ['#f2c318', .4, 0], plain: ['#cfd3d6', .2, .9] };
let MATS = null; onCity(() => { const { colours } = streets().traffic; CAR_COLORS.splice(0, CAR_COLORS.length, ...colours); if (MATS) { MATS.misc.map.dispose(); MATS.misc.roughnessMap.dispose(); MATS.em.dispose(); MATS.misc.dispose(); MATS = null; } for (const k in paints) { paints[k].dispose(); delete paints[k]; } });
function mats() {
  if (MATS) return MATS;
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); x.scale(2, 2); return [c, x]; };
  const [cc, g] = mk(), [oc, o] = mk(), [ec, e] = mk();
  e.fillStyle = '#000'; e.fillRect(0, 0, 512, 512);
  // colour, roughness, metalness
  const rm = (r, m) => `rgb(0,${Math.round(r * 255)},${Math.round(m * 255)})`;
  SWATCH.forEach(([c, r, m], i) => { const x = i % 8 * 64, y = (i >> 3) * 64; g.fillStyle = c; g.fillRect(x, y, 64, 64); o.fillStyle = rm(r, m); o.fillRect(x, y, 64, 64); });
  const box = (R, c, r, m) => { g.fillStyle = c; g.fillRect(...R); o.fillStyle = rm(r, m); o.fillRect(...R); };
  const lens = (x, y, r, dark) => {
    let q = g.createRadialGradient(x, y, 0, x, y, r); const K = dark ? ['#ffffff', '#aab4bb', '#434b51', '#7d878d', '#c3cace'] : ['#f4f7fa', '#a8b0b6', '#6c757b', '#c4cacd', '#eef1f2']; [0, .35, .6, .86, 1].forEach((t, i) => q.addColorStop(t, K[i]));
    g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#15181a'; g.lineWidth = 3; g.stroke();
    o.fillStyle = rm(.08, .7); o.beginPath(); o.arc(x, y, r, 0, 7); o.fill();
  };
  { // headlamp: clear cover over a dark housing, faceted reflector, one projector, a light bar along the bottom
    box(RECT.head, '#15181a', .05, 0); let q = g.createLinearGradient(0, 128, 0, 256); q.addColorStop(0, '#0d0f11'); q.addColorStop(.5, '#3a4248'); q.addColorStop(1, '#8a959c'); g.fillStyle = q; g.fillRect(6, 134, 244, 116);
    for (let x = 122; x < 246; x += 11) { q = g.createLinearGradient(x, 0, x + 11, 0); q.addColorStop(0, '#59646c'); q.addColorStop(.45, '#e4ebef'); q.addColorStop(1, '#2c3338'); g.fillStyle = q; g.fillRect(x, 150, 11, 58); o.fillStyle = rm(.12, .6); o.fillRect(x, 150, 11, 58); }
    g.fillStyle = '#0b0d0e'; g.beginPath(); g.arc(74, 184, 38, 0, 7); g.fill(); g.strokeStyle = '#aab4ba'; g.lineWidth = 3; g.stroke();
    q = g.createRadialGradient(64, 172, 2, 74, 184, 29); q.addColorStop(0, '#dfeaf2'); q.addColorStop(.25, '#7d929f'); q.addColorStop(.7, '#2b363d'); q.addColorStop(1, '#0f1315'); g.fillStyle = q; g.beginPath(); g.arc(74, 184, 28, 0, 7); g.fill();
    g.strokeStyle = '#f3f8fb'; g.lineWidth = 9; g.lineJoin = 'round'; g.beginPath(); g.moveTo(16, 206); g.lineTo(30, 236); g.lineTo(240, 228); g.stroke(); g.fillStyle = '#c9731c'; g.fillRect(206, 138, 40, 12);
  }
  box(RECT.round, '#c3c8cb', .1, .8); lens(320, 192, 60);
  box(RECT.tail, '#5a080b', .06, 0); g.fillStyle = '#9d1015'; g.fillRect(8, 266, 240, 44); g.fillStyle = '#d8d4cc'; g.fillRect(20, 322, 84, 40); g.fillStyle = '#b3540f'; g.fillRect(116, 322, 52, 40);
  g.strokeStyle = 'rgba(255,120,110,.35)'; g.lineWidth = 2; for (let y = 262; y < 384; y += 9) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  e.fillStyle = '#ff1a10'; e.fillRect(8, 266, 240, 44); e.fillRect(176, 316, 74, 52);
  box(RECT.grille, '#060707', .5, 0); g.strokeStyle = '#3a3d40'; g.lineWidth = 3;
  for (let x = 248; x < 530; x += 16) for (let y = 250; y < 392; y += 14) { g.beginPath(); g.moveTo(x, y + 7); g.lineTo(x + 8, y); g.lineTo(x + 16, y + 7); g.lineTo(x + 8, y + 14); g.closePath(); g.stroke(); }
  g.clearRect(0, 0, 0, 0);
  box(RECT.bars, '#0a0b0b', .4, 0); for (let y = 392; y < 512; y += 17) { g.fillStyle = '#c9cdd0'; g.fillRect(0, y, 256, 6); o.fillStyle = rm(.2, 1); o.fillRect(0, y, 256, 6); }
  const { plate, taxi } = streets().traffic; box(RECT.plate, plate.bg, .45, 0); if (plate.strip) { g.fillStyle = plate.strip; g.fillRect(256, 384, 34, 64); } g.strokeStyle = '#222'; g.lineWidth = 4; g.strokeRect(258, 386, 252, 60);
  box(RECT.redPlate, '#a81c1c', .45, 0); g.strokeStyle = '#eee'; g.lineWidth = 4; g.strokeRect(387, 451, 122, 58);
  box(RECT.taxi, taxi.sign[0], .4, 0); g.fillStyle = taxi.sign[1]; g.font = taxi.sign[2].length > 5 ? 'bold 27px Arial' : 'bold 44px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(taxi.sign[2], 320, 482, 122);
  box(RECT.plain, '#cfd3d6', .2, .9);
  const T = (c, s) => { const t = new THREE.CanvasTexture(c); if (s) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.flipY = false; return t; };
  const map = T(cc, 1), orm = T(oc), em = T(ec, 1);
  return MATS = { em,
    misc: new THREE.MeshStandardMaterial({ map, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1 }),
    hull: new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x0a1012, transparent: true, opacity: 0.5, roughness: 0.03, metalness: 0, ior: 1.6, specularIntensity: 1, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false }),
    tail: () => new THREE.MeshPhysicalMaterial({ map, roughness: 0.12, clearcoat: 1, emissive: 0xffffff, emissiveMap: em, emissiveIntensity: 0.12 }),
    paint: (c) => paints[c] ||= dirty(new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.38, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.025, side: THREE.FrontSide })),
    /** Two colours: a roof and pillars of their own above the doors. */
    twoTone: (c, roof, check = roof) => paints[c + '/' + roof + '/' + check] ||= roofed(new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.2, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.025, side: THREE.FrontSide }), roof, check),
  };
}
const paints = {};
const dirty = (m) => {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vDirt; varying vec3 vPos;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDirt = uv.x; vPos = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying float vDirt; varying vec3 vPos;
      float dh(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float dn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(dh(i),dh(i+vec3(1,0,0)),f.x),mix(dh(i+vec3(0,1,0)),dh(i+vec3(1,1,0)),f.x),f.y),mix(mix(dh(i+vec3(0,0,1)),dh(i+vec3(1,0,1)),f.x),mix(dh(i+vec3(0,1,1)),dh(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat dd = clamp(vDirt * (.55 + .9 * (dn(vPos * vec3(9., 7., 5.)) * .6 + dn(vPos * 38.) * .4)), 0., 1.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.25, .22, .18), dd * .30); { float fl = dh(floor(vPos * 900.)); diffuseColor.rgb *= 1. + (fl - .5) * .22 * smoothstep(7., 1.5, length(vViewPosition)); } // dust, and the flakes in metallic paint')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .95, dd * .7);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - dd;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= 1. - dd * .6;');
  };
  return m;
};
const roofed = (m, roof, check) => { dirty(m); const base = m.onBeforeCompile, top = { value: new THREE.Color(roof) }, two = { value: new THREE.Color(check) }; /* `check`: the roof is a chessboard of both */ m.onBeforeCompile = (s) => { base(s); s.uniforms.roof = top; s.uniforms.roof2 = two; s.fragmentShader = s.fragmentShader.replace('varying float vDirt;', 'uniform vec3 roof, roof2; varying float vDirt;').replace('float dd = clamp(', 'diffuseColor.rgb = mix(diffuseColor.rgb, vPos.y > 1.36 && mod(floor(vPos.x / 0.17 + 0.5) + floor(vPos.z / 0.17), 2.0) > 0.5 ? roof2 : roof, smoothstep(1.085, 1.09, vPos.y));\nfloat dd = clamp('); }; m.customProgramCacheKey = () => 'taxi roof'; return m; };
// Lebanese patrol car: black, a white band with a red line under it, POLICE 999, 112 and a round badge.
// The markings are one picture (upper half: left side, lower half: right side), laid on by position, so they cross the door gaps cleanly.
const Z = 2.45, Y0 = 0.42, YH = 0.6, LW = 1792; let markings = null;
function liveryMap() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 512; const x = c.getContext('2d'), k = LW / (2 * Z), ky = 256 / YH, red = '#c4161c';
  const badge = (r) => { // our own simple badge, not the real force's emblem
    x.fillStyle = '#f4f6f8'; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.fillStyle = '#1d3f8f'; x.beginPath(); x.arc(0, 0, r * 0.91, 0, 7); x.fill(); x.strokeStyle = '#f4f6f8'; x.lineWidth = r * 0.05; x.beginPath(); x.arc(0, 0, r * 0.68, 0, 7); x.stroke();
    x.fillStyle = '#f4f6f8'; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832; x.beginPath(); x.arc(Math.cos(a) * r * 0.795, Math.sin(a) * r * 0.795, r * 0.045, 0, 7); x.fill(); }
    x.beginPath(); x.moveTo(0, -r * 0.52); x.lineTo(r * 0.44, -r * 0.24); x.lineTo(-r * 0.44, -r * 0.24); x.fill(); for (const q of [-0.32, -0.08, 0.16]) x.fillRect(q * r, -r * 0.18, r * 0.16, r * 0.42); x.fillRect(-r * 0.44, r * 0.3, r * 0.88, r * 0.13);
  };
  for (const right of [0, 1]) { // seen from outside, the car's nose is on the left of the upper row and on the right of the lower one
    const X = (z) => (right ? z + Z : Z - z) * k, Y = (y) => right * 256 + (Y0 + YH - y) * ky, band = (a, b, col) => { x.fillStyle = col; x.beginPath(); const P = [[-Z, 0.01], [-1.2, 0.012], [0.6, 0], [1.5, -0.03], [Z, -0.075]]; P.forEach(([z, d], i) => x[i ? 'lineTo' : 'moveTo'](X(z), Y(a + d))); [...P].reverse().forEach(([z, d]) => x.lineTo(X(z), Y(b + d))); x.fill(); };
    x.save(); x.beginPath(); x.rect(0, right * 256, LW, 256); x.clip(); band(0.655, 0.845, '#eef0ee'); band(0.61, 0.65, red);
    x.fillStyle = red; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${0.125 * ky}px Arial, sans-serif`; x.fillText('POLICE 999', X(-0.86), Y(0.755)); x.fillText('112', X(0.98), Y(0.735));
    x.translate(X(0.24), Y(0.735)); badge(0.165 * ky); x.restore();
  }
  x.translate(LW + 128, 128); badge(120); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const police = {};
function livery(hinge) {
  const key = hinge ? hinge.x.toFixed(2) : 'body'; if (police[key]) return police[key]; markings ||= { value: liveryMap() };
  const m = dirty(new THREE.MeshPhysicalMaterial({ color: 0x0b0c0e, metalness: 0.12, roughness: 0.5, clearcoat: 1, clearcoatRoughness: 0.03 })), base = m.onBeforeCompile, at = { value: hinge ? hinge.clone() : new THREE.Vector3() };
  m.customProgramCacheKey = () => 'police';
  m.onBeforeCompile = (s) => {
    base(s); s.uniforms.marks = markings; s.uniforms.at = at;
    s.vertexShader = s.vertexShader.replace('varying vec3 vPos;', 'varying vec3 vPos; varying vec3 vOn;').replace('vPos = position;', 'vPos = position; vOn = normal;');
    s.fragmentShader = s.fragmentShader.replace('varying float vDirt;', 'varying float vDirt; varying vec3 vOn; uniform sampler2D marks; uniform vec3 at;')
      .replace('float dd =', `vec3 cp = vPos + at, on = normalize(vOn); float rt = step(cp.x, 0.), py = (cp.y - ${Y0}) / ${YH};
        vec2 mu = vec2((rt > .5 ? cp.z + ${Z} : ${Z} - cp.z) / ${2 * Z} * ${LW / 2048}, .5 * clamp(py, .01, .99) + (rt > .5 ? 0. : .5));
        vec2 hd = vec2(cp.x, cp.z - 1.5) / .5 + .5; vec4 side = texture2D(marks, mu), hood = texture2D(marks, vec2(${LW / 2048} + (1. - hd.x) * .125, .5 + hd.y * .5));
        float up = smoothstep(.62, .72, on.y); vec4 mk = side * (1. - up) * smoothstep(-.8, -.7, on.z) * step(0., py) * step(py, 1.) + hood * up * step(abs(hd.x - .5), .5) * step(abs(hd.y - .5), .5);
        diffuseColor.rgb = mix(diffuseColor.rgb, mk.rgb / max(mk.a, .001), mk.a);
        float dd =`);
  };
  return police[key] = m;
}
const swUV = (n) => { const i = SW[n]; return [(i % 8 * 64 + 32) / 512, ((i >> 3) * 64 + 32) / 512]; };

// ---------- geometry buffers ----------
class Buf {
  constructor() { this.p = []; this.n = []; this.u = []; this.i = []; }
  v(p, n, u) { this.p.push(...p); this.n.push(...n); this.u.push(...u); return this.p.length / 3 - 1; }
  add(geo, m, uvf) {
    const b = this.p.length / 3, P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, a = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m), flip = m.determinant() < 0;
    for (let i = 0; i < P.count; i++) { a.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(a.x, a.y, a.z); a.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(a.x, a.y, a.z); this.u.push(...uvf(U ? U.getX(i) : 0, U ? U.getY(i) : 0)); }
    const I = geo.index, n = I ? I.count : P.count; for (let i = 0; i < n; i += 3) { const t = [0, 1, 2].map((k) => b + (I ? I.getX(i + k) : i + k)); if (flip) t.reverse(); this.i.push(...t); }
  }
}
const toGeo = (bufs) => {
  bufs = bufs.filter((b) => b && b.i.length); const g = new THREE.BufferGeometry(), nv = bufs.reduce((s, b) => s + b.p.length / 3, 0), ni = bufs.reduce((s, b) => s + b.i.length, 0);
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = new Uint32Array(ni); let o = 0, q = 0;
  for (const b of bufs) { P.set(b.p, o * 3); N.set(b.n, o * 3); U.set(b.u, o * 2); for (const i of b.i) I[q++] = i + o; o += b.p.length / 3; }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); return g;
};
/** Smooth curve through [z, value] points (monotone cubic, so no overshoot). */
const curve = (pts) => {
  const p = [...pts].sort((a, b) => a[0] - b[0]), n = p.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
  return (z) => { if (z <= p[0][0]) return p[0][1]; if (z >= p[n - 1][0]) return p[n - 1][1]; let i = 0; while (z > p[i + 1][0]) i++; const h = p[i + 1][0] - p[i][0], t = (z - p[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * p[i + 1][1] + (t3 - t2) * h * m[i + 1]; };
};

// ---------- body types (metres; +z is forward) ----------
const TYPES = {
  sedan: { F: 2.26, B: -2.26, wz: [1.38, -1.36], R: 0.335, AR: 0.385, sill: 0.2, H: 1.47, wg: 0.61, gl: [1.02, 0.2, -1.08, -1.72], zB: -0.36, zD: 0.8, cw: 0.16, nose: 0.14, tailc: 0.1, spokes: 5,
    ys: [[-2.26, 0.86], [-1.7, 0.95], [0, 0.92], [0.9, 0.89], [1.6, 0.845], [2.05, 0.785], [2.26, 0.735]], yd: [[-2.26, 0.96], [-1.7, 1.03], [0.0, 1.0], [1.0, 1.0], [1.65, 0.93], [2.05, 0.875], [2.26, 0.82]],
    w: [[-2.26, 0.78], [-1.8, 0.875], [-1.2, 0.905], [0, 0.9], [1.2, 0.905], [1.8, 0.885], [2.26, 0.8]] },
  hatch: { F: 2.02, B: -1.98, wz: [1.26, -1.24], R: 0.315, AR: 0.36, sill: 0.2, H: 1.5, wg: 0.6, gl: [0.98, 0.2, -1.62, -1.86], zB: -0.36, zD: 0.78, cw: 0.34, nose: 0.14, tailc: 0.1, spokes: 7,
    ys: [[-1.98, 0.9], [-1.5, 0.98], [0, 0.94], [0.9, 0.9], [1.5, 0.86], [2.02, 0.74]], yd: [[-1.98, 0.98], [-1.5, 1.04], [0, 1.0], [1.0, 1.02], [1.5, 0.96], [2.02, 0.84]],
    w: [[-1.98, 0.78], [-1.5, 0.865], [0, 0.875], [1.2, 0.875], [1.65, 0.85], [2.02, 0.77]] },
  suv: { F: 2.32, B: -2.28, wz: [1.42, -1.4], R: 0.375, AR: 0.43, sill: 0.28, H: 1.74, wg: 0.66, gl: [1.08, 0.42, -1.98, -2.14], zB: -0.36, zD: 0.86, cw: 0.13, quarter: 1, nose: 0.12, tailc: 0.08, spokes: 6, clad: 1, rails: 1, up: 0.12,
    ys: [[-2.28, 0.98], [-1.6, 1.09], [0, 1.06], [1, 1.04], [1.8, 1.0], [2.32, 0.92]], yd: [[-2.28, 1.08], [-1.6, 1.15], [0, 1.12], [1.05, 1.16], [1.8, 1.12], [2.32, 1.05]],
    w: [[-2.28, 0.85], [-1.8, 0.92], [0, 0.93], [1.4, 0.93], [1.9, 0.915], [2.32, 0.85]] },
  taxi: { F: 2.3, B: -2.34, wz: [1.42, -1.38], R: 0.325, AR: 0.365, sill: 0.22, H: 1.46, wg: 0.62, gl: [0.98, 0.36, -1.06, -1.5], zB: -0.36, zD: 0.78, cw: 0.13, nose: 0.05, tailc: 0.05, spokes: 0, old: 1, crisp: 1,
    ys: [[-2.34, 0.88], [-1.8, 0.92], [0, 0.92], [1, 0.91], [1.8, 0.87], [2.3, 0.82]], yd: [[-2.34, 0.95], [-1.8, 0.99], [0, 0.98], [1.0, 0.99], [1.8, 0.94], [2.3, 0.87]],
    w: [[-2.34, 0.82], [-1.8, 0.88], [0, 0.89], [1.4, 0.885], [2.3, 0.83]] },
  van: { F: 2.36, B: -2.36, wz: [1.56, -1.42], R: 0.335, AR: 0.39, sill: 0.24, H: 2.0, wg: 0.83, gl: [1.84, 1.02, -2.29, -2.325], zB: -0.36, zD: 1.1, cw: 0.04, nose: 0.13, tailc: 0.03, spokes: 0, up: 0.16, panel: 1, flush: 1,
    ys: [[-2.36, 1.14], [-1.6, 1.15], [0, 1.15], [1, 1.14], [1.7, 1.08], [2.1, 1.02], [2.36, 0.95]], yd: [[-2.36, 1.2], [0, 1.2], [1.6, 1.21], [1.85, 1.2], [2.1, 1.13], [2.36, 1.03]],
    w: [[-2.36, 0.9], [-2.0, 0.925], [0, 0.93], [1.5, 0.925], [1.95, 0.905], [2.36, 0.84]] },
};
TYPES.cab = { ...TYPES.sedan, cab: 1 }; // the taxi of today: a saloon with a sign on its roof
// Two more for the Gulf, see VANS below. `as`: what jobs and other players take it for
TYPES.minibus = { ...TYPES.van, bus: 1, as: 'van' };
TYPES.pickup = { ...TYPES.suv, F: 2.45, B: -2.75, wz: [1.55, -1.7], gl: [1.12, 0.46, -1.42, -1.54], rails: 0, quarter: 0, bed: 1, as: 'suv',
  ys: [[-2.75, 1.04], [-1.6, 1.05], [0, 1.05], [1, 1.04], [1.9, 1.0], [2.45, 0.92]], yd: [[-2.75, 1.07], [-1.6, 1.09], [0, 1.1], [1.1, 1.15], [1.9, 1.12], [2.45, 1.05]],
  w: [[-2.75, 0.88], [-2.3, 0.915], [0, 0.92], [1.5, 0.925], [2.0, 0.91], [2.45, 0.84]] };
// a long American saloon on plain black steel wheels, like the patrol cars in Beirut
TYPES.police = { F: 2.4, B: -2.4, wz: [1.5, -1.44], R: 0.35, AR: 0.395, sill: 0.2, H: 1.47, wg: 0.62, gl: [0.98, 0.18, -1.2, -1.86], zB: -0.36, zD: 0.8, cw: 0.2, nose: 0.1, tailc: 0.08, spokes: 0, steel: 1, cop: 1,
  ys: [[-2.4, 0.9], [-1.7, 0.98], [0, 0.94], [0.9, 0.92], [1.6, 0.885], [2.1, 0.83], [2.4, 0.77]], yd: [[-2.4, 1.0], [-1.7, 1.05], [0, 1.02], [1.0, 1.03], [1.65, 0.98], [2.1, 0.92], [2.4, 0.86]],
  w: [[-2.4, 0.84], [-1.9, 0.92], [-1.2, 0.945], [0, 0.93], [1.2, 0.94], [1.9, 0.92], [2.4, 0.85]] };

const WHEELS = {}, BODIES = {};

/** Everything for one body type. side = +1 when the driver sits on +x. low = 1 far version, 'mid' and 'tiny' = one-piece versions for parked cars. */
function build(name, side, low) {
  const mid = low === 'mid', tiny = low === 'tiny', T = TYPES[name], soft = (f) => (z) => (f(z - 0.14) + 2 * f(z - 0.07) + 3 * f(z) + 2 * f(z + 0.07) + f(z + 0.14)) / 9, ys = soft(curve(T.ys)), yd = soft(curve(T.yd)), W = soft(curve(T.w)), wy = T.R, RND = T.crisp ? 0.06 : 0.075;
  const B = {}; for (const k of ['b', 'd', 'o', 'e']) B[k] = { paint: new Buf(), misc: new Buf(), glass: new Buf(), tail: new Buf() };
  const RW = T.crisp ? 0.1 : T.flush ? 0.15 : 0.22, wideInset = (z) => { const t = Math.min(1, Math.max(0, z - (T.F - RW), T.B + RW - z) / RW); return RW * (1 - Math.sqrt(1 - t * t)); };
  const endInset = (z) => { const f = Math.max(0, z - (T.F - RND)), r = Math.max(0, T.B + RND - z), t = Math.min(1, Math.max(f, r) / RND); return RND * (1 - Math.sqrt(1 - t * t)); };
  const bend = (x, y, z) => { // plan-view curve and rake of both ends
    const f = smooth(T.F - 0.75, T.F, z), r = smooth(T.B + 0.55, T.B, z), q = Math.pow(Math.abs(x) / 0.85, 2.4);
    if (f) z -= f * (T.nose * q + (T.crisp ? 0.02 : 0.05) * Math.pow(Math.max(0, y - 0.52 - (T.up || 0)) / 0.3, 1.6) + 0.05 * Math.pow(Math.max(0, 0.42 - y) / 0.22, 2));
    if (r) z += r * (T.tailc * q + 0.05 * Math.pow(Math.max(0, y - 0.62) / 0.35, 1.5) + 0.07 * Math.pow(Math.max(0, 0.42 - y) / 0.22, 2));
    return z;
  };
  const RS = T.crisp ? 0.04 : 0.07, rsAt = T.flush ? (z) => lerp(0.012, 0.09, smooth(T.gl[0] - 0.45, T.gl[0], z)) : () => RS, IN = T.flush ? 0.008 : 0.03, wheelD = (z, y) => Math.min(...T.wz.map((c) => Math.hypot(z - c, y - wy)));
  const S = (z, v) => {
    const e = endInset(z), w = W(z) - wideInset(z), s = ys(z) - e, d = yd(z) - e * 0.8, y0 = T.sill + e;
    if (v <= 1) {
      const y = lerp(y0, s, v), k = v < 0.62 ? 0.055 * ((0.62 - v) / 0.62) ** 2 : IN * ((v - 0.62) / 0.38) ** 2, RS = rsAt(z);
      let x = w - k + (T.crisp || T.flush ? 0 : 0.012 * smooth(0.73, 0.785, v) - 0.012 * smooth(0.785, 1, v) - 0.016 * Math.exp(-(((v - 0.36) / 0.13) ** 2)) * smooth(1.0, 0.7, z) * smooth(-1.0, -0.7, z));
      const dd = wheelD(z, y) - T.AR; x += (T.crisp ? 0.012 : 0.022) * Math.exp(-((Math.max(0, dd) / 0.07) ** 2));
      return [x, y, bend(x, y, z)];
    }
    const q = v - 1, xs = w - IN, rh = 0.5 * (d - s); let x, y;
    if (q < 0.3) { const a = q / 0.3 * Math.PI / 2; x = xs - RS * (1 - Math.cos(a)); y = s + rh * Math.sin(a); } else { const k = (q - 0.3) / 0.7; x = (xs - RS) * (1 - k); y = s + rh + (d - s - rh) * (1 - (1 - k) ** 2); }
    if (z > 0.9 && !T.crisp) y += 0.012 * Math.exp(-(((x - 0.5) / 0.08) ** 2)) * smooth(0.9, 1.3, z) * smooth(T.F - 0.1, T.F - 0.4, z);
    return [x, y, bend(x, y, z)];
  };
  const deckY = (z, x) => { const w = W(z) - IN - rsAt(z), s = ys(z), d = yd(z), rh = 0.5 * (d - s), k = 1 - clamp(x / w, 0, 1); return s + rh + (d - s - rh) * (1 - (1 - k) ** 2); };
  const tris = []; // for draping lamps, plates and trim onto the painted surface

  /** Smooth surface over a grid; cat(i, j) sorts each cell into [group, buffer, swatch] or null. Emits x > 0 and its mirror. */
  const grid = (P, cat, o = {}) => {
    const ni = P.length, nj = P[0].length, N = P.map((r) => r.map(() => [0, 0, 0])), F = []; let sum = 0;
    for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) for (const [a, b, c] of [[[i, j], [i + 1, j], [i + 1, j + 1]], [[i, j], [i + 1, j + 1], [i, j + 1]]]) {
      const A = P[a[0]][a[1]], D = P[b[0]][b[1]], C = P[c[0]][c[1]], u = [D[0] - A[0], D[1] - A[1], D[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n); if (l < 1e-9) continue;
      for (const q of [a, b, c]) for (let k = 0; k < 3; k++) N[q[0]][q[1]][k] += n[k];
      sum += n[0] * (A[0] - (o.c?.[0] ?? 0)) + n[1] * (A[1] - (o.c?.[1] ?? 0.6)) + n[2] * (A[2] - (o.c?.[2] ?? 0)) * 0.3;
      F.push([i, j, a, b, c]);
    }
    const sg = (sum < 0 ? -1 : 1) * (o.inward ? -1 : 1);
    // corners that share a position (arch edge, pole) share a normal
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const n = N[i][j]; if (Math.abs(P[i][j][0]) < 1e-5) n[0] = 0; const l = Math.hypot(...n); if (l > 1e-9) for (let k = 0; k < 3; k++) n[k] *= sg / l; else n._ = 1; }
    for (let i = 0; i < ni; i++) for (let j = nj - 1; j >= 0; j--) if (N[i][j]._) N[i][j] = N[i][Math.min(nj - 1, j + 1)];
    if (o.nrm) for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const n = o.nrm(i, j); if (n) N[i][j] = n; }
    for (const s of o.only ? [o.only] : [1, -1]) {
      const map = new Map();
      for (const [i, j, a, b, c] of F) {
        const k = cat(i, j, s); if (!k) continue; const [grp, bk, sw] = k, buf = B[grp][bk], uv = sw ? swUV(sw) : [0, 0];
        const id = (q) => { const key = grp + bk + (sw || '') + '|' + q[0] + '|' + q[1]; let r = map.get(key); if (r === undefined) { const p = P[q[0]][q[1]], n = N[q[0]][q[1]], off = o.off || 0; r = buf.v([s * (p[0] + n[0] * off), p[1] + n[1] * off, p[2] + n[2] * off], [s * n[0], n[1], n[2]], uv); map.set(key, r); } return r; };
        const t = [id(a), id(b), id(c)]; if (s * sg < 0) t.reverse(); buf.i.push(...t);
        if (s === 1 && o.drape) tris.push([P[a[0]][a[1]], P[b[0]][b[1]], P[c[0]][c[1]]]);
      }
    }
  };
  const addG = (geo, sw, x, y, z, o = {}) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), new THREE.Vector3(...(o.s || [1, 1, 1]))); const uv = sw ? swUV(sw) : [0, 0]; B[o.g || 'b'][o.b || (sw ? 'misc' : 'paint')].add(geo, m, () => uv); };
  const rbox = (w, h, d, r = 0.02, s = 1) => new RoundedBoxGeometry(w, h, d, Math.max(1, s - 1), Math.min(r, w / 2.01, h / 2.01, d / 2.01));

  // ----- lower body -----
  const LN = 0.0035, zs = new Set(), dA = mid ? 9 : low ? 7 : 18, lines = [T.zD, T.zB, -1.0];
  const [c0, c1, r1, r0] = T.gl, hoodF = T.F - (T.crisp ? 0.09 : 0.3), hoodB = c0 - 0.02, bootB = T.B + (T.crisp ? 0.1 : 0.16), bootF = r0 + 0.02;
  for (let z = T.B + RND, n = Math.round((T.F - T.B) / (tiny ? 1.3 : mid ? 0.5 : low ? 0.32 : 0.12)), i = 0; i <= n; i++) zs.add(lerp(T.B + RND, T.F - RND, i / n));
  for (let i = 0, n = tiny ? 1 : low ? 2 : 6; i <= n; i++) { const a = i / n * Math.PI / 2; zs.add(T.F - RND + RND * Math.sin(a)); zs.add(T.B + RND - RND * Math.sin(a)); if (!tiny) { zs.add(T.F - RW + RW * Math.sin(a)); zs.add(T.B + RW - RW * Math.sin(a)); } }
  if (!tiny) for (const c of T.wz) { for (let i = 0; i <= dA; i++) zs.add(c + T.AR * Math.cos(i / dA * Math.PI)); zs.add(c + T.AR + 0.001); zs.add(c - T.AR - 0.001); }
  const allLines = mid ? lines : low ? [] : [...lines, hoodF, hoodB, bootB, bootF];
  for (const l of allLines) { for (const z of [...zs]) if (Math.abs(z - l) < 0.03 && wheelD(z, wy) > T.AR + 0.002) zs.delete(z); zs.add(l - LN); zs.add(l + LN); if (!low) { zs.add(l - LN - 0.007); zs.add(l + LN + 0.007); } }
  const Z = [...zs].sort((a, b) => a - b).filter((z, i, a) => !i || z - a[i - 1] > 1e-5);
  const vD = 0.13, V = tiny ? [0, 0.12, 0.6, 1, 1.3, 2] : mid ? [0, 0.1, 0.35, 0.62, 0.8, 1, 1.15, 1.3, 1.65, 2] : low ? [0, 0.12, 0.35, 0.62, 0.85, 1, 1.15, 1.3, 1.65, 2] : [0, 0.05, 0.1, vD - 0.006, vD + 0.006, 0.22, 0.36, 0.44, 0.53, 0.62, 0.7, 0.74, 0.765, 0.79, 0.86, 0.94, 1, 1.075, 1.15, 1.225, 1.3, 1.345, 1.355, 1.45, 1.55, 1.7, 1.85, 2];
  const archY = (z) => { const c = tiny ? undefined : T.wz.find((q) => Math.abs(z - q) <= T.AR + 1e-6); return c === undefined ? -1 : wy + Math.sqrt(Math.max(0, T.AR ** 2 - (z - c) ** 2)); };
  const vMin = (z) => { const e = endInset(z), a = archY(z); return a < 0 ? 0 : (a - T.sill - e) / (ys(z) - T.sill - 2 * e); };
  const capN = tiny ? 1 : mid ? 3 : low ? 3 : 7, P = [], info = [];
  const cap = (z) => { for (let k = 1; k <= capN; k++) { P.push(V.map((v) => { const p = S(z, v), x = p[0] * (1 - k / capN); return [x, p[1], bend(x, p[1], z)]; })); info.push(z); } };
  { const z = Z[0]; for (let k = capN; k >= 1; k--) { P.push(V.map((v) => { const p = S(z, v), x = p[0] * (1 - k / capN); return [x, p[1], bend(x, p[1], z)]; })); info.push(z); } }
  for (const z of Z) { const m = vMin(z); P.push(V.map((v) => S(z, Math.max(v, m)))); info.push(z); }
  cap(Z[Z.length - 1]);
  const isLine = (z, l) => Math.abs(z - l) < LN * 0.9, lowV = T.clad ? 0.21 : T.crisp ? 0.05 : 0.1;
  const gTopOut = (z) => z < c0 - 0.2 && z > r0 + 0.12;
  const bodyCat = (i, j, s) => {
    const z = (info[i] + info[i + 1]) / 2, v = (V[j] + V[j + 1]) / 2, onCap = i < capN || i >= P.length - 1 - capN, y = (P[i][j][1] + P[i + 1][j + 1][1]) / 2;
    if (v > 1) {
      if (!tiny && gTopOut(z) && v > (T.flush ? 1.2 : 1.35)) return low || (z < 0.5 && z > Math.max(-1.42, r1 - 0.3)) ? null : ['b', 'misc', 'dash'];
      if (!onCap && !low) { if ((isLine(z, hoodF) || isLine(z, hoodB) && !T.panel) && v > 1.35 || (isLine(z, bootB) && r0 > T.B + 0.35 && v > 1.35)) return ['b', 'misc', 'under']; if (j === V.indexOf(1.345) && ((z < hoodF && z > hoodB) || (z > bootB && z < bootF))) return ['b', 'misc', 'under']; }
      return ['b', 'paint'];
    }
    if (v < lowV) return ['b', 'misc', 'black'];
    if (T.clad && low === 1 && !onCap && wheelD(z, y) < T.AR + 0.05) return ['b', 'misc', 'black'];
    if ((T.clad || !T.crisp) && onCap && v < (T.clad ? 0.3 : 0.17)) return ['b', 'misc', 'black'];
    if (!low && !onCap && v > vD - 0.006) {
      if (lines.some((l) => isLine(z, l)) && !(T.panel && isLine(z, -1.0) )) return [isLine(z, T.zB) && s === side ? 'd' : 'b', 'misc', 'under'];
      if (z > lines[2] && z < T.zD && v < vD + 0.006) return ['b', 'misc', 'under'];
      const g = s === side && z > T.zB && z < T.zD ? 'd' : 'b';
      return [g, 'paint'];
    }
    if (mid && !onCap && v > lowV && lines.some((l) => isLine(z, l)) && !(T.panel && isLine(z, -1.0))) return ['b', 'misc', 'under'];
    return ['b', 'paint'];
  };
  const nrm = (i, j) => {
    const z = info[i], e = 0.012; if (i < capN || i >= P.length - capN || z > T.F - RW - 0.02 || z < T.B + RW + 0.02) return null; const v = tiny ? V[j] : Math.max(V[j], vMin(z)); if (V[j] > 1.99) return null;
    const a = S(z + e, v), b = S(z - e, v), c = S(z, v + e), d = S(z, v - e), u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], w = [c[0] - d[0], c[1] - d[1], c[2] - d[2]], n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    let l = Math.hypot(...n); if (n[0] + n[1] * 0.6 < 0) l = -l; const m = n.map((q) => q / l);
    if (!low && v < 1) for (const q of lines) if (Math.abs(Math.abs(z - q) - LN) < 1e-4) { m[2] += z > q ? -0.55 : 0.55; const k = Math.hypot(...m); for (let t = 0; t < 3; t++) m[t] /= k; }
    return m;
  };
  grid(P, bodyCat, { drape: 1, nrm });

  // ----- greenhouse -----
  const zm = (c1 + r1) / 2, railY = T.H - 0.075, L = (c0 - r0) / 2, bow = T.crisp ? 0.09 : 0.15, rbow = T.crisp ? 0.06 : 0.1;
  const wgB = (z) => Math.min(W(z), W(0)) - IN - (T.flush ? 0.004 : RS * 0.75), wgT = T.wg;
  const plan = (z) => 1 - (T.flush ? 0 : 0.09) * Math.max(0, Math.abs(z - zm) / L - 0.15) ** 2;
  const cols = [], C = (seg, t, k) => cols.push({ seg, t, k });
  const nf = tiny ? 1 : low ? 2 : 8, trim = 0.045;
  for (let i = 0; i < nf; i++) C('F', i / nf * (1 - trim), 'g'); C('F', 1 - trim, 't');
  for (let i = 0, n = tiny ? 1 : low ? 2 : 4; i < n; i++) C('CF', i / n, 'p');
  if (T.flush && !tiny) { C('S0', 0, 't'); C('S0', 0.12, 'q'); C('S0', 0.88, 'b'); }
  const ns = tiny ? 1 : low ? 2 : 6; C('S1', 0, 't'); for (let i = 0; i < ns; i++) C('S1', lerp(trim, 1 - trim, i / ns), 'g'); C('S1', 1 - trim, 'B');
  if (T.flush) { C('S2', 0, 'L'); C('S2', 0.012, 'p'); if (T.bus) { C('S2', 0.1, 'h'); C('S2', 0.9, 'p'); } else { C('S2', 0.35, 'p'); C('S2', 0.7, 'p'); } C('S2', 0.988, 'L'); C('Q', 0, 'p'); C('Q', 0.5, 'p'); }
  else { C('S2', 0, 'b'); for (let i = 0; i < ns; i++) C('S2', lerp(0.05, 1 - trim, i / ns), 'h'); C('S2', 1 - trim, 't'); }
  if (T.quarter && !tiny) { C('Q', 0, 'p'); C('Q', 0.12, 't'); for (let i = 0; i < (low ? 1 : 3); i++) C('Q', lerp(0.17, 0.95, i / 3), 'h'); C('Q', 0.95, 't'); }
  for (let i = 0, n = tiny ? 1 : low ? 2 : 6; i < n; i++) C('CR', i / n, 'p');
  if (T.flush) { C('R', 0, 'p'); C('R', 0.4, 'p'); C('R', 0.994, 'L'); } else { C('R', 0, 't'); for (let i = 0; i < nf; i++) C('R', lerp(trim, 1, i / nf), 'h'); } C('R', 1, 'end');
  if (mid || tiny) for (let i = cols.length - 1; i >= 0; i--) if (cols[i].k === 't' || (tiny && (cols[i].k === 'B' || cols[i].k === 'b'))) cols.splice(i, 1);
  const H = low ? [0, 1] : [0, 0.05, 0.35, 0.65, 0.93, 1], Q = tiny ? [1] : low ? [0.12, 0.45, 1] : [0.04, 0.1, 0.2, 0.4, 0.7, 1];
  const atH = (c, h) => {
    const zf = lerp(c0, c1, h), zr = lerp(r0, r1, h), hw = (z) => lerp(wgB(z), wgT, h * (0.85 + 0.15 * h)) * plan(lerp(z, z * 0.98, h));
    const fA = zf - bow - 0.1, rA = zr + rbow + T.cw, fw = hw(zf) - (T.crisp ? 0.05 : 0.07), rw = hw(zr) - (T.crisp ? 0.05 : 0.07); let x, z, t = c.t;
    const sideP = (q) => [hw(q), q], qEnd = T.bus ? rA + 0.12 : T.flush ? -1.0 : T.quarter ? lerp(-1.0, rA, 0.12) : rA, s1 = T.flush ? Math.min(T.zD, fA - 0.03) : fA;
    if (c.seg === 'F') { x = fw * t; z = zf - bow * t * t; }
    else if (c.seg === 'CF') { const a = [fw, zf - bow], e = sideP(fA), m = [hw(fA) - 0.006, zf - bow - 0.025]; x = (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * m[0] + t * t * e[0]; z = (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * m[1] + t * t * e[1]; }
    else if (c.seg === 'S1') [x, z] = sideP(lerp(s1, T.zB, t)); else if (c.seg === 'S0') [x, z] = sideP(lerp(fA, s1, t)); else if (c.seg === 'S2') [x, z] = sideP(lerp(T.zB, qEnd, t)); else if (c.seg === 'Q') [x, z] = sideP(lerp(qEnd, rA, t));
    else if (c.seg === 'CR') { const a = sideP(rA), e = [rw, zr + rbow], m = [hw(zr + rbow), zr + rbow + 0.02]; x = (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * m[0] + t * t * e[0]; z = (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * m[1] + t * t * e[1]; }
    else { x = rw * (1 - t); z = zr + rbow * (1 - t) ** 2; }
    const yb = deckY(z, x) - 0.012, yt = railY - 0.05 * ((z - zm) / (L)) ** 2; // slight outward swell of the side glass
    x += (T.flush ? 0.03 : 0.012) * Math.sin(Math.PI * h) * (c.seg[0] === 'S' || c.seg === 'Q' ? 1 : 0);
    return [x, lerp(yb, yt, h), z];
  };
  const G = [...H.map((h) => cols.map((c) => atH(c, h))), ...Q.map((q) => cols.map((c) => { const p = atH(c, 1), a = [0, 0, clamp(p[2], r1 + 0.5, c1 - 0.45)]; return [lerp(p[0], a[0], q), p[1] + 0.075 * (1 - (1 - q) ** 2.6), lerp(p[2], a[2], q)]; }))];
  const nh = H.length;
  const ghCat = (inner) => (i, j, s) => {
    const c = cols[j], drv = !low && s === side && c.seg === 'S1';
    if (i >= nh - 1) return inner ? ['b', 'misc', 'liner'] : ['b', 'paint'];
    if (c.k === 'L') return inner ? ['b', 'misc', 'liner'] : ['b', low ? 'paint' : 'misc', low ? undefined : 'under'];
    const pil = c.k === 'p' || c.k === 'b', edge = !low && (i === 0 || i === nh - 2), g = drv ? 'd' : 'b';
    if (low) return pil ? [g, 'paint'] : [g, 'misc', 'glassFar'];
    if (pil && c.k === 'p') return inner ? [g, 'misc', 'liner'] : [g, 'paint'];
    if (c.k === 't' || c.k === 'b' || c.k === 'B' || edge) return [g, 'misc', inner ? 'dash' : (T.old && edge) || (name === 'sedan' && i === 0) ? 'chrome' : 'gloss'];
    return inner ? null : [g, 'glass'];
  };
  grid(G, ghCat(false), { c: [0, 1, zm] });
  if (!low) grid(G, ghCat(true), { c: [0, 1, zm], inward: 1, off: 0.022 });

  // ----- drape helpers -----
  let pool = tris;
  const cast = (dir, a, b) => { // z-rays use (x, y); x-rays use (z, y)
    const I = dir === 'x' ? [2, 1, 0] : [0, 1, 2], sg = dir === 'back' ? -1 : 1; let best = null; if (dir !== 'x') a = Math.abs(a);
    for (const t of pool) {
      const [A, D, E] = t, x1 = A[I[0]] - a, y1 = A[1] - b, x2 = D[I[0]] - a, y2 = D[1] - b, x3 = E[I[0]] - a, y3 = E[1] - b;
      const c1_ = x1 * y2 - x2 * y1, c2_ = x2 * y3 - x3 * y2, c3_ = x3 * y1 - x1 * y3; if (!((c1_ >= -1e-9 && c2_ >= -1e-9 && c3_ >= -1e-9) || (c1_ <= 1e-9 && c2_ <= 1e-9 && c3_ <= 1e-9))) continue;
      const w = c1_ + c2_ + c3_; if (Math.abs(w) < 1e-12) continue; const d = (E[I[2]] * c1_ + A[I[2]] * c2_ + D[I[2]] * c3_) / w; if (best === null || d * sg > best * sg) best = d;
    }
    return best;
  };
  /** A rounded panel laid on the body. a, b = centre (x or z, y); n = squareness; f(lx, ly) reshapes it. */
  const patch = (dir, a, b, hw, hh, rect, o = {}) => {
    if (tiny ? rect !== 'head' && rect !== 'tail' && !(rect === 'grille' && o.n > 3.4) : low && !o.far && !(mid && hw >= 0.2 && hw < 0.7 && hh > 0.03)) return; const seg = tiny ? 4 : mid ? 10 : low ? 8 : rect === 'head' || rect === 'tail' ? 40 : hw < 0.12 ? 18 : 26, rings = mid ? (rect === 'head' ? [0, 0.5, 0.94, 1] : [0, 0.92, 1]) : low ? [0, 1] : hw < 0.12 ? [0, 0.92, 1] : rect === 'head' || rect === 'tail' ? [0, 0.35, 0.6, 0.8, 0.95, 1] : [0, 0.6, 0.94, 1], n = o.n || 4, sg = dir === 'back' ? -1 : 1, off = o.off ?? 0.007, last = {};
    const R = typeof rect === 'string' && RECT[rect], ax = dir === 'x' ? 2 : 0, pa = dir === 'x' ? a : Math.abs(a), my = hh * 1.6 + Math.abs(o.skew || 0) + 0.03; pool = tris.filter((t) => Math.min(t[0][ax], t[1][ax], t[2][ax]) < pa + hw + 0.03 && Math.max(t[0][ax], t[1][ax], t[2][ax]) > (dir === 'x' ? pa - hw - 0.03 : a === 0 ? -1 : pa - hw - 0.03) && Math.min(t[0][1], t[1][1], t[2][1]) < b + my && Math.max(t[0][1], t[1][1], t[2][1]) > b - my);
    const uvOf = (lx, ly) => R ? [(R[0] + (lx * (o.fx || 1) * 0.47 + 0.5) * R[2]) / 512, (R[1] + (0.5 - ly * 0.47) * R[3]) / 512] : swUV(rect);
    const PP = rings.map((r) => Array.from({ length: seg + 1 }, (_, k) => {
      const th = (k + (tiny ? 0.5 : 0)) / seg * Math.PI * 2, c = Math.cos(th), s = Math.sin(th), m = 1 / Math.pow(Math.abs(c) ** n + Math.abs(s) ** n, 1 / n), lx = c * m * r, ly = s * m * r;
      const u = a + lx * hw, y = b + ly * hh * (1 + (o.taper || 0) * lx) + (o.skew || 0) * lx; let d = cast(dir, u, y); if (d === null) d = last[k] ?? last.any ?? 0; last[k] = d; last.any ??= d;
      const e = 0.01, dx = cast(dir, u + (lx > 0 ? -e : e), y), dy = cast(dir, u, y + (ly > 0 ? -e : e)), steep = low ? 1 : Math.min(3.5, Math.hypot(1, dx === null ? 0 : (dx - d) / e, dy === null ? 0 : (dy - d) / e));
      const lift = steep * (tiny ? 0.035 : mid ? (r === 1 ? -0.004 : off + (rect === 'head' ? 0.022 : 0.014)) : r === 1 ? -0.004 : r > 0.9 ? off : off * 1.25); return { l: [lx, ly], p: dir === 'x' ? [d + lift, y, u] : [u, y, d + sg * lift] };
    }));
    for (const s of o.both === false ? [1] : [1, -1]) {
      const NN = PP.map((r) => r.map(() => new THREE.Vector3())), t = [], V3 = (q) => new THREE.Vector3(s * q[0], q[1], q[2]);
      for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < seg; k++) for (const q of [[[i, k], [i + 1, k], [i + 1, k + 1]], [[i, k], [i + 1, k + 1], [i, k + 1]]]) {
        const [A, D, E] = q.map(([x, y]) => V3(PP[x][y].p)), nn = D.sub(A).cross(E.sub(A)), want = dir === 'x' ? nn.x * s : nn.z * sg; if (nn.lengthSq() < 1e-16) continue; const fl = want < 0; if (fl) { nn.negate(); q.reverse(); }
        for (const [x, y] of q) { NN[x][y].add(nn); if (y === 0) NN[x][seg].add(nn); if (y === seg) NN[x][0].add(nn); } t.push(q);
      }
      const buf = B[o.door && s === side && !low ? 'd' : o.g || 'b'][o.b || 'misc'], base = buf.p.length / 3; PP.forEach((r, i) => r.forEach((q, k) => { const nn = NN[i][k]; if (nn.lengthSq() < 1e-16) nn.set(dir === 'x' ? s : 0, 0, dir === 'x' ? 0 : sg); nn.normalize(); buf.v([s * q.p[0], q.p[1], q.p[2]], [nn.x, nn.y, nn.z], uvOf(q.l[0], q.l[1])); }));
      for (const q of t) buf.i.push(...q.map(([x, y]) => base + x * (seg + 1) + y));
    }
  };
  const up = T.up || 0, F = 'front', K = 'back';
  if (T.old) {
    patch(F, 0, 0.66, 0.24, 0.155, 'bars', { both: false, far: 1, n: 8, off: 0.03 }); patch(F, 0, 0.66, 0.262, 0.175, 'chrome', { both: false, n: 8, off: 0.018 });
    patch(F, 0.51, 0.665, 0.235, 0.125, 'chrome', { n: 7, off: 0.008 }); patch(F, 0.4, 0.665, 0.1, 0.1, 'round', { n: 2, off: 0.022, far: 1 }); patch(F, 0.615, 0.665, 0.1, 0.1, 'round', { n: 2, off: 0.022, far: 1 });
    patch(K, 0.62, 0.7, 0.19, 0.095, 'tail', { n: 8, b: 'tail', far: 1, off: 0.012 }); patch(K, 0, 0.7, 0.26, 0.055, 'redPlate', { both: false, n: 10 });
    pool = tris; if (!tiny) for (const [dir, zE] of [[F, T.F], [K, T.B]]) { // chrome bumper wrapping round the corners
      const pts = []; for (let i = 0; i <= 14; i++) { const x = i / 14 * 0.8; pts.push([x, cast(dir, x, 0.46) ?? zE]); } const sg = Math.sign(zE); for (let i = 1; i <= 6; i++) pts.push([W(zE - sg * i * 0.07) + 0.012, pts[14][1] - sg * (0.03 + i * 0.06)]);
      const prof = [[0, 0.075], [0.05, 0.07], [0.065, 0.04], [0.065, 0.012], [0.075, 0], [0.065, -0.012], [0.065, -0.04], [0.05, -0.07], [0, -0.075]];
      grid(pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; let nx = -(b[1] - a[1]) * sg, nz = (b[0] - a[0]) * sg; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; if (i === 0) nx = 0; return prof.map(([o, y]) => [p[0] + Math.max(0, nx) * o, 0.45 + y, p[1] + nz * o]); }), (i, j) => ['b', 'misc', j === 3 || j === 4 ? 'black' : 'chrome'], { c: [0, 0.45, 0] });
    }
    patch(F, 0, 0.45, 0.2, 0.05, 'redPlate', { both: false, n: 10, off: 0.085 });
    for (const z of [1.92, 0.3, -0.7, -1.95]) patch('x', z, 0.6, z > 1 || z < -1 ? 0.13 : 0.45, 0.016, 'chrome', { n: 8, off: 0.01, g: 'b' });
  } else {
    const hy = 0.655 + up * (T.panel ? 1.2 : 1.9), hx = 0.6;
    if (T.panel) patch(F, 0.655, 0.86, 0.125, 0.125, 'head', { n: 4, taper: 0.25, skew: 0.02, off: 0.01, far: 1, fx: -1 }); else patch(F, hx, hy + 0.035, 0.205, 0.05, 'head', { n: 3.4, taper: 0.38, skew: 0.032, off: 0.013, far: 1, fx: -1 });
    if (T.panel) { patch(F, 0, 0.86, 0.46, 0.06, 'grille', { both: false, n: 7, off: 0.012, far: 1 }); patch(F, 0, 0.86, 0.46, 0.008, 'chrome', { both: false, n: 5, off: 0.02 }); patch(F, 0, 0.58, 0.8, 0.055, 'black', { both: false, n: 8, off: 0.012 }); }
    else if (T.clad) { patch(F, 0, hy - 0.02, 0.37, 0.125, 'chrome', { both: false, n: 5, taper: 0 }); patch(F, 0, hy - 0.02, 0.35, 0.108, 'grille', { both: false, n: 5, off: 0.014, far: 1 }); patch(F, 0, hy - 0.02, 0.35, 0.014, 'chrome', { both: false, n: 5, off: 0.022 }); }
    else { patch(F, 0, hy - 0.015, 0.35, 0.082, 'chrome', { both: false, n: 5 }); patch(F, 0, hy - 0.015, 0.338, 0.071, 'grille', { both: false, n: 5, off: 0.014, far: 1 }); patch(F, 0, hy - 0.015, 0.338, 0.006, 'chrome', { both: false, n: 5, off: 0.022 }); }
    patch(F, 0, 0.365 + up * 0.7, 0.42, 0.07, 'grille', { both: false, n: 4, off: 0.01, far: 1 }); patch(F, 0.64, 0.38 + up * 0.7, 0.11, 0.045, 'black', { n: 4, skew: 0.012, taper: 0.4 }); if (!T.clad) patch(F, 0.645, 0.385 + up * 0.7, 0.07, 0.011, 'chrome', { n: 4, off: 0.017, skew: 0.012 });
    patch(F, 0, T.panel ? 0.58 : 0.505 + up, 0.26, 0.055, 'plate', { both: false, n: 12, off: 0.014 });
    if (T.panel || name === 'hatch' || T.clad) patch(K, T.panel ? 0.81 : 0.63, T.panel ? 0.86 : 0.8 + up, T.panel ? 0.06 : 0.15, T.panel ? 0.2 : 0.1, 'tail', { n: 4, b: 'tail', far: 1, off: 0.012, taper: 0.2 }); else patch(K, 0.59, 0.77, 0.205, 0.075, 'tail', { n: 3.4, b: 'tail', far: 1, off: 0.012, taper: 0.3, skew: 0.015 });
    patch(K, 0, 0.72 + up, 0.26, 0.055, 'plate', { both: false, n: 12, off: 0.012 }); patch(K, 0, 0.79 + up, 0.3, 0.012, 'chrome', { both: false, n: 5, off: 0.014 });
    patch(K, 0, 0.36 + up * 0.7, 0.55, 0.05, 'black', { both: false, n: 5 }); patch(K, 0.62, 0.42 + up * 0.7, 0.08, 0.02, 'red', { n: 4 });
  }
  if (T.panel) { // mouldings, sliding-door rail, rear doors
    patch('x', 0.37, 0.62, 0.6, 0.045, 'black', { n: 14, off: 0.016, door: 1, far: 1 }); patch('x', -0.68, 0.62, 0.27, 0.045, 'black', { n: 10, off: 0.016, far: 1 }); patch('x', -2.02, 0.62, 0.19, 0.045, 'black', { n: 10, off: 0.016 });
    if (!low) {
      patch('x', -1.6, 1.09, 0.56, 0.014, 'under', { n: 10, off: 0.006 }); patch('x', -1.6, 1.112, 0.56, 0.006, 'gloss', { n: 10, off: 0.012 });
      patch(K, 0, 0.8, 0.0035, 0.42, 'under', { both: false, n: 10, off: 0.003 }); patch(K, 0.1, 1.03, 0.05, 0.018, 'black', { n: 5, off: 0.02 });
      for (const s of [1, -1]) for (const y of [0.55, 1.0, 1.55]) addG(rbox(0.022, 0.08, 0.035, 0.008), 'black', s * (y > 1.2 ? 0.852 : 0.872), y, T.B + 0.075);
    }
  }
  const archTrim = (n, prof) => { if (T.clad) for (const c of T.wz) { // plastic arch trims
    const at = (a, r, o) => { const z = c + r * Math.cos(a), y = wy + r * Math.sin(a), e = endInset(z), v = clamp((y - T.sill - e) / (ys(z) - T.sill - 2 * e), 0, 0.98), p = S(z, v); return [p[0] + o, Math.max(y, T.sill + 0.02), bend(p[0], y, z)]; };
    grid(Array.from({ length: n }, (_, i) => { const a = lerp(-0.25, Math.PI + 0.25, i / (n - 1)); return prof.map(([r, o]) => at(a, r, o)); }), () => ['b', 'misc', 'black'], { c: [0, wy, c] });
  } };
  if (low === 1) { // closed solid shape that casts the car's shadow, slightly inside the skin
    const h = build(name, 1, 'tiny'), b = new Buf(), id = () => [0, 0], M = (x, y, z, w = 1, hh = 1) => new THREE.Matrix4().makeScale(w, hh, 1).setPosition(x, y, z);
    b.add(h, M(0, 0.012, 0, 0.965, 0.975), id); b.add(new THREE.BoxGeometry(1.6, 0.2, T.F - T.B - 0.35), M(0, T.sill + 0.12, 0), id);
    for (const c of T.wz) for (const s of [1, -1]) b.add(new THREE.CylinderGeometry(T.R - 0.012, T.R - 0.012, 0.19, 18).rotateZ(Math.PI / 2), M(s * (W(c) - 0.115), T.R, c), id);
    B.hull = toGeo([b]);
  }
  if (mid || tiny) { // parked cars: everything in one shape
    for (const c of T.wz) for (const s of [1, -1]) {
      const n = tiny ? 6 : 14, x = s * (W(c) - (tiny ? 0.085 : 0.115)), ry = s * Math.PI / 2, disc = (r, sw, o) => addG(new THREE.CircleGeometry(r, n), sw, x + s * o, T.R, c, { ry });
      addG(new THREE.CylinderGeometry(T.R, T.R, 0.2, n, 1, true).rotateZ(Math.PI / 2), 'rubber', x, T.R, c); if (!tiny) { disc(T.R, 'rubber', 0.1); addG(new THREE.CircleGeometry(T.R - 0.05, 10), 'under', x - s * 0.13, T.R + 0.1, c, { ry }); } if (tiny) { disc(T.R * 0.7, 'alloy', 0.1); continue; } disc(T.R * 0.68, 'under', 0.102); disc(T.R * 0.2, 'alloy', 0.108);
      addG(new THREE.RingGeometry(T.R * 0.62, T.R * 0.72, 14), 'alloy', x + s * 0.106, T.R, c, { ry });
      for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283 + 0.3; addG(new THREE.PlaneGeometry(T.R * 0.17, T.R * 0.52).translate(0, T.R * 0.38, 0).rotateZ(a), 'alloy', x + s * 0.107, T.R, c, { ry }); }
    }
    if (mid) {
      archTrim(10, [[T.AR - 0.004, -0.02], [T.AR + 0.006, 0.02], [T.AR + 0.055, 0.016]]); addG(new THREE.BoxGeometry(1.45, 0.1, T.F - T.B - 0.7), 'under', 0, T.sill + 0.06, 0);
      for (const s of [1, -1]) { const x = S(T.zD - 0.12, 1)[0], y = ys(T.zD) + 0.1; addG(new RoundedBoxGeometry(0.2, 0.13, 0.1, 1, 0.045), null, s * (x + 0.11), y, T.zD - 0.1, { ry: s * 0.18 }); for (const z of T.panel ? [T.zB + 0.14] : [T.zB + 0.14, -0.86]) addG(new THREE.BoxGeometry(0.03, 0.028, 0.18), null, s * (S(z, 0.84)[0] + 0.012), lerp(T.sill, ys(z), 0.84), z); if (T.rails) addG(new THREE.BoxGeometry(0.035, 0.03, 1.7), 'alloy', s * (T.wg - 0.06), T.H + 0.02, zm); }
    }
    return onePiece([[B.b.paint, 1], [B.b.misc, 0], [B.b.tail, 0]], up, T.panel);
  }
  if (low) { // baked wheels, underside
    for (const c of T.wz) for (const s of [1, -1]) { const x = s * (W(c) - 0.12); addG(new THREE.CylinderGeometry(T.R, T.R, 0.22, 14).rotateZ(Math.PI / 2), 'rubber', x, T.R, c); addG(new THREE.CylinderGeometry(T.R * 0.64, T.R * 0.64, 0.235, 10).rotateZ(Math.PI / 2), T.steel ? 'black' : 'alloy', x, T.R, c); }
    addG(new THREE.BoxGeometry(1.5, 0.3, T.F - T.B - 0.5), 'under', 0, 0.42, 0);
    if (T.cop) addG(new THREE.BoxGeometry(1.1, 0.05, 0.24), 'black', 0, T.H + 0.035, -0.1);
    return { paint: toGeo([B.b.paint]), misc: toGeo([B.b.misc]), tail: toGeo([B.b.tail]), hull: B.hull };
  }

  archTrim(25, [[T.AR - 0.004, -0.03], [T.AR - 0.004, 0.012], [T.AR + 0.008, 0.02], [T.AR + 0.045, 0.02], [T.AR + 0.06, 0.012], [T.AR + 0.062, -0.01]]);
  // ----- wheel wells and floor -----
  for (const c of T.wz) {
    const n = 20, x0 = [], in_ = [], RR = T.AR;
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI, z = c + RR * Math.cos(a), x = S(z, clamp(vMin(z), 0, 0.98))[0]; x0.push([x - 0.002, wy + RR * Math.sin(a), bend(x, 0.5, z)]); in_.push([x - 0.36, wy + RR * Math.sin(a), z]); }
    grid([x0, x0.map((p, i) => [p[0] - 0.03, p[1], p[2]]), in_, in_.map((p) => [p[0], wy, c])], () => ['b', 'misc', 'under'], { c: [0.7, wy, c], inward: 1 });
  }
  addG(new THREE.BoxGeometry(1.62, 0.04, T.wz[0] - T.wz[1] - 2 * T.AR - 0.02), 'under', 0, T.sill + 0.03, (T.wz[0] + T.wz[1]) / 2);
  addG(new THREE.BoxGeometry(1.0, 0.04, T.F - T.B - 0.4), 'under', 0, T.sill + 0.05, 0);

  // ----- cabin -----
  const seatY = 0.53 + up, q = seatY + 0.07;  // q = hip height
  const zi = Z.filter((z) => z > Math.max(r1, T.wz[1] + 0.1) && z < T.zD + 0.12), inP = zi.map((z) => [0, 0.3, 0.62, 0.95, 1, 1.3].map((v) => { const p = S(z, v); return [p[0] - (v > 1 ? 0.02 : 0.075), Math.max(p[1] - (v >= 1 ? 0.004 : 0), 0.24), z]; }));
  const inCat = (g) => (i, j, s) => { const z = (zi[i] + zi[i + 1]) / 2, d = s === side && z > T.zB && z < T.zD; return d === (g === 'e') ? [g, 'misc', j === 1 ? 'fabric' : 'dash'] : null; };
  grid(inP, inCat('b'), { c: [0, 0.6, 0], inward: 1 }); grid(inP, inCat('e'), { c: [0, 0.6, 0], inward: 1 });
  { // door jamb: the cut edges of door and body
    const vs = [0.13, 0.3, 0.5, 0.7, 0.85, 1, 1.15, 1.3]; for (const z of [T.zB, T.zD]) for (const g of ['e', 'o']) { const e = z + (g === 'e' ? (z === T.zB ? 1 : -1) * 0.002 : 0); grid([vs.map((v) => { const p = S(e, v); return [p[0] - 0.001, p[1], e]; }), vs.map((v) => { const p = S(e, v); return [p[0] - (v > 1 ? 0.03 : 0.08), p[1], e]; })], (i, j, s) => (s === side ? [g, 'misc', 'black'] : null), { c: [0.8, 0.6, z + ((z === T.zB) === (g === 'e') ? 1 : -1)] }); }
    addG(new THREE.BoxGeometry(0.1, 0.05, T.zD - T.zB), 'black', side * (S(0, 0.1)[0] - 0.055), T.sill + 0.05, (T.zD + T.zB) / 2);
  }
  const belt = ys(0.8), cloth = T.old ? 'leather' : 'fabric';
  addG(rbox(1.5, 0.2, 0.42, 0.07, 3), 'dash', 0, belt - 0.03, 0.66); addG(new THREE.BoxGeometry(1.5, 0.6, 0.03), 'dash', 0, belt - 0.35, 0.86); addG(rbox(0.36, 0.1, 0.2, 0.04, 3), 'dash', side * 0.36, belt + 0.07, 0.56);
  addG(rbox(0.24, 0.14, 0.012, 0.005), 'gloss', 0, belt + 0.09, 0.45, { rx: -0.15 }); addG(rbox(0.2, 0.2, 1.1, 0.05), 'dash', 0, seatY - 0.12, 0.05); addG(new THREE.CylinderGeometry(0.01, 0.012, 0.14, 8), 'chrome', 0, seatY + 0.04, 0.2, { rx: 0.2 }); addG(new THREE.SphereGeometry(0.026, 10, 8), 'black', 0, seatY + 0.12, 0.215);
  for (const s of [1, -1]) {
    addG(rbox(0.5, 0.15, 0.52, 0.06, 3), cloth, s * 0.36, q - 0.19, -0.2); addG(rbox(0.49, 0.62, 0.13, 0.06, 3), cloth, s * 0.36, q + 0.13, -0.56, { rx: -0.2 }); addG(rbox(0.27, 0.17, 0.1, 0.045, 3), cloth, s * 0.36, q + 0.52, -0.645, { rx: -0.12 });
    for (const k of [0.07, -0.07]) addG(new THREE.CylinderGeometry(0.007, 0.007, 0.16, 6), 'chrome', s * 0.36 + k, q + 0.42, -0.63);
  }
  if (!T.panel) { addG(rbox(1.28, 0.16, 0.48, 0.06, 3), cloth, 0, q - 0.16, -1.12); addG(rbox(1.28, 0.58, 0.13, 0.06, 3), cloth, 0, q + 0.12, -1.38, { rx: -0.25 }); } else addG(new THREE.BoxGeometry(1.62, 1.5, 0.03), 'liner', 0, 1.08, -0.72), addG(new THREE.BoxGeometry(1.6, 0.05, 0.9), 'dash', 0, belt + 0.02, 1.2);
  // steering wheel: rim centre (side*0.36, seatY + 0.4, 0.2)
  const sw = new THREE.Vector3(side * 0.36, seatY + 0.4, 0.2), sr = -0.42;
  addG(new THREE.TorusGeometry(0.18, 0.015, 8, 28), 'black', sw.x, sw.y, sw.z, { rx: sr }); addG(rbox(0.12, 0.1, 0.04, 0.02), 'black', sw.x, sw.y, sw.z + 0.005, { rx: sr });
  addG(rbox(0.34, 0.03, 0.015, 0.006), 'black', sw.x, sw.y, sw.z, { rx: sr }); addG(rbox(0.03, 0.17, 0.015, 0.006), 'black', sw.x, sw.y - 0.08, sw.z - 0.035, { rx: sr }); addG(new THREE.CylinderGeometry(0.03, 0.035, 0.32, 8), 'dash', sw.x, sw.y - 0.07, sw.z + 0.16, { rx: Math.PI / 2 + 0.42 });
  addG(rbox(0.22, 0.06, 0.02, 0.01), 'black', 0, T.H - 0.17, c1 - 0.02 + 0.09);

  pool = tris;
  // ----- mirrors, handles, wipers, extras -----
  for (const s of [1, -1]) {
    const g = s === side ? 'd' : 'b', x = S(T.zD - 0.12, 1)[0], y = ys(T.zD) + 0.1;
    addG(rbox(0.2, 0.13, T.old ? 0.05 : 0.1, 0.048, 4), T.old ? 'chrome' : null, s * (x + 0.11), y, T.zD - 0.1, { g, ry: s * 0.18 }); addG(rbox(0.172, 0.104, 0.012, 0.03, 3), 'chrome', s * (x + 0.11) - s * (T.old ? 0.005 : 0.009), y, T.zD - 0.1 - (T.old ? 0.024 : 0.049), { g, ry: s * 0.18 }); addG(rbox(0.12, 0.03, 0.06, 0.012), 'black', s * (x + 0.02), y - 0.055, T.zD - 0.09, { g });
    for (const z of T.panel ? [T.zB + 0.14, T.zB - 0.16] : [T.zB + 0.14, -0.86]) { const hy = lerp(T.sill, ys(z), 0.84), hx = cast('x', z, hy); addG(rbox(0.026, 0.028, 0.18, 0.012, 3), T.old ? 'chrome' : null, s * (hx + 0.02), hy, z, { g: z > T.zB ? g : 'b' }); addG(new THREE.SphereGeometry(0.05, 12, 8), 'under', s * (hx - 0.004), hy, z, { g: z > T.zB ? g : 'b', s: [0.15, 0.55, 1.1] }); }
    addG(rbox(0.02, 0.012, 0.52, 0.004), 'black', s * 0.34 - 0.06, deckY(c0 - 0.03, 0.3) + 0.022, c0 + 0.005 - 0.05, { ry: Math.PI / 2 - 0.1 });
    if (T.rails) { addG(rbox(0.035, 0.03, 1.7, 0.014, 3), 'alloy', s * (T.wg - 0.06), T.H + 0.02, zm); for (const z of [0.75, -0.75]) addG(rbox(0.03, 0.06, 0.08, 0.01), 'black', s * (T.wg - 0.06), T.H - 0.01, zm + z); }
  }
  addG(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 14).rotateX(Math.PI / 2), 'chrome', -0.52, T.sill + 0.035, T.B + 0.2); if (!T.old && !T.panel) { addG(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 14).rotateX(Math.PI / 2), 'chrome', 0.52, T.sill + 0.035, T.B + 0.2); }
  if (T.old || T.cab) { addG(rbox(0.38, 0.13, 0.13, 0.03), 'gloss', 0, T.H + 0.06, -0.15); for (const s of [1, -1]) { const m = new THREE.Matrix4().makeRotationY(s > 0 ? 0 : Math.PI).setPosition(0, T.H + 0.065, -0.15 + s * 0.067), R = RECT.taxi; B.b.misc.add(new THREE.PlaneGeometry(0.34, 0.1), m, (u, v) => [(R[0] + u * R[2]) / 512, (R[1] + (1 - v) * R[3]) / 512]); } }
  if (T.bed) { const z = (T.gl[3] + T.B) / 2 - 0.02, l = T.gl[3] - T.B - 0.26; addG(rbox(1.5, 0.03, l, 0.01), 'black', 0, 1.085, z); addG(rbox(1.62, 0.06, 0.05, 0.02), null, 0, 1.12, T.B + 0.12); for (const s of [1, -1]) addG(rbox(0.07, 0.07, l, 0.02), null, s * 0.79, 1.1, z); }
  if (T.cop) { addG(rbox(1.14, 0.05, 0.28, 0.02), 'black', 0, T.H + 0.035, -0.1); addG(rbox(0.2, 0.09, 0.24, 0.02), 'alloy', 0, T.H + 0.09, -0.1); addG(rbox(0.05, 0.25, 0.04, 0.015), 'black', 0.3, 0.72, T.F + 0.03); addG(rbox(0.05, 0.25, 0.04, 0.015), 'black', -0.3, 0.72, T.F + 0.03); addG(rbox(0.9, 0.05, 0.05, 0.02), 'black', 0, 0.8, T.F + 0.05); addG(rbox(0.9, 0.05, 0.05, 0.02), 'black', 0, 0.64, T.F + 0.05); }

  const grub = (g) => { // road dirt: low on the sides, thrown up behind the wheels, light dust on the tail
    const P = g.attributes.position, U = g.attributes.uv;
    for (let i = 0; i < P.count; i++) { const y = P.getY(i), z = P.getZ(i); let d = 0.95 * smooth(0.7, 0.24, y); for (const c of T.wz) { const k = c - T.AR - z; d += 0.75 * smooth(-0.05, 0.02, k) * smooth(0.6, 0, k) * smooth(0.85, 0.4, y); } d += 0.35 * smooth(T.B + 0.35, T.B, z) * smooth(1.0, 0.4, y); U.setXY(i, Math.min(1, d), 0); }
  };
  const hinge = new THREE.Vector3(side * (S(T.zD, 0.6)[0] - 0.03), 0, T.zD), g3 = (bk, gs) => { const g = toGeo(gs.map((k) => B[k][bk])); if (bk === 'paint') grub(g); return g; };

  const shift = (g) => g.translate(-hinge.x, 0, -hinge.z);
  return { closed: { paint: g3('paint', ['b', 'd', 'e']), misc: g3('misc', ['b', 'd', 'e']), glass: g3('glass', ['b', 'd']) }, open: { paint: g3('paint', ['b']), misc: g3('misc', ['b', 'o']), glass: g3('glass', ['b']) }, door: { paint: shift(g3('paint', ['d'])), misc: shift(g3('misc', ['d', 'e'])), glass: shift(g3('glass', ['d'])) }, tail: g3('tail', ['b']), hinge, seatY, x: T.wz.map((z) => W(z) - 0.115) };
}

/** Merge buffers into the vertex format of the street-furniture material: colour + surf (paintable, roughness, metalness). */
function onePiece(list, up, van) {
  const P = [], N = [], C = [], F = [], col = new THREE.Color();
  for (const [b, paint] of list) for (const i of b.i) {
    const u = b.u[i * 2] * 512, v = b.u[i * 2 + 1] * 512; let m = ['#ffffff', 0.15, 0.1];
    if (!paint) m = v < 128 ? SWATCH[(v >> 6) * 8 + (u >> 6)] : FLAT[Object.keys(RECT).find((k) => { const [x, y, w, h] = RECT[k]; return u >= x && u < x + w && v >= y && v < y + h; }) || 'grille'];
    if (m === FLAT.head && Math.abs(u - 128) < 75) m = ['#6b767d', .08, .4];
    if (m === SWATCH[SW.glassFar]) col.setRGB(up, van ? 1 : 0, 1), m = ['', 0.03, 0]; else col.set(m[0]); P.push(b.p[i * 3], b.p[i * 3 + 1], b.p[i * 3 + 2]); N.push(b.n[i * 3], b.n[i * 3 + 1], b.n[i * 3 + 2]); C.push(col.r, col.g, col.b); F.push(paint, m[1], m[2]);
  }
  const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', P], ['normal', N], ['color', C], ['surf', F]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); return g;
}
/** Light one-piece versions of the bodies for parked cars (built on demand, no textures needed). */
export const parkedCar = (name) => { const T = TYPES[name]; return { near: build(name, 1, 'mid'), far: build(name, 1, 'tiny'), len: T.F - T.B, wid: Math.max(...T.w.map((w) => w[1])) * 2 }; };

/** One wheel, outer face towards +x. */
function wheelGeo(R, spokes, old, steel) {
  const key = R + '|' + spokes + (steel ? 's' : ''); if (WHEELS[key]) return WHEELS[key];
  const b = new Buf(), M = (x = 0, y = 0, z = 0, rx = 0, s = [1, 1, 1]) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, 0)), new THREE.Vector3(...s)), put = (g, sw, m) => { const uv = swUV(sw); b.add(g, m || M(), () => uv); };
  const lathe = (pts, n = 32) => new THREE.LatheGeometry(pts.map(([r, x]) => new THREE.Vector2(r, x)), n).rotateZ(-Math.PI / 2); // (radius, x)
  const r = R * (old ? 0.6 : 0.7), w = 0.105;
  put(lathe([[r - 0.01, -w + 0.01], [r + 0.02, -w], [R - 0.035, -w - 0.005], [R - 0.012, -w + 0.012], [R, -w + 0.035], [R, -0.02], [R - 0.007, -0.014], [R - 0.007, 0.014], [R, 0.02], [R, w - 0.035], [R - 0.012, w - 0.012], [R - 0.035, w + 0.005], [r + 0.02, w], [r - 0.01, w - 0.01]]), 'rubber');
  put(lathe([[r - 0.02, -w + 0.02], [r - 0.03, 0.03], [r - 0.012, w - 0.02], [r + 0.004, w - 0.004], [r + 0.004, w + 0.002], [r - 0.012, w + 0.001]]), steel ? 'gloss' : old ? 'chrome' : 'alloy');
  put(new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.012, 28).rotateZ(Math.PI / 2), 'disc', M(0.0)); put(new THREE.CylinderGeometry(r, r, 0.01, 24).rotateZ(Math.PI / 2), 'under', M(-0.05));
  if (spokes) {
    for (let i = 0; i < spokes; i++) for (const d of spokes === 5 ? [-0.11, 0.11] : [0]) { const L = r - 0.03, g = new RoundedBoxGeometry(0.03, L, spokes === 5 ? 0.034 : 0.05, 1, 0.01); g.translate(0, L / 2 + 0.02, 0); const P = g.attributes.position; for (let k = 0; k < P.count; k++) { const t = P.getY(k) / r; P.setX(k, P.getX(k) + w - 0.045 + 0.028 * t * t); P.setZ(k, P.getZ(k) * (0.8 + 0.5 * t)); } g.computeVertexNormals(); put(g, 'alloy', M(0, 0, 0, i / spokes * Math.PI * 2 + d)); }
    put(lathe([[0.062, w - 0.07], [0.06, w - 0.02], [0.04, w - 0.012], [0, w - 0.01]], 20), 'alloy'); put(lathe([[0.03, w - 0.013], [0.024, w - 0.006], [0, w - 0.005]], 16), 'black');
    for (let i = 0; i < 5; i++) put(new THREE.CylinderGeometry(0.008, 0.008, 0.014, 6).rotateZ(Math.PI / 2), 'black', M(w - 0.02, Math.cos(i * 1.2566 + 0.6) * 0.047, Math.sin(i * 1.2566 + 0.6) * 0.047));
  } else { put(lathe([[r - 0.008, w - 0.03], [r * 0.82, w - 0.012], [r * 0.7, w - 0.028], [r * 0.5, w - 0.02], [r * 0.45, w - 0.002], [r * 0.2, w + 0.01], [0, w + 0.012]], 32), steel ? 'gloss' : old ? 'chrome' : 'alloy'); if (steel) put(lathe([[r * 0.34, w], [r * 0.33, w + 0.02], [r * 0.22, w + 0.034], [0, w + 0.038]], 24), 'chrome'); for (let i = 0; i < 12; i++) put(new THREE.SphereGeometry(0.013, 8, 6), 'black', M(w - 0.021, Math.cos(i * 0.5236) * r * 0.72, Math.sin(i * 0.5236) * r * 0.72, i * 0.5236, [0.3, 0.8, 1.4])); }
  return WHEELS[key] = toGeo([b]);
}
const body = (n, s) => BODIES[n + s] ||= build(n, s, false), far = (n) => BODIES[n + 'far'] ||= build(n, 1, 1);
const BAR = {}, barMat = {};

/** Which of the vans of a city with today's taxis are something else, up to these draws: streets.traffic.vans. */
const VANS = [['pickup', 0.45], ['minibus', 0.8]], vans = () => { const { vans: v, taxi } = streets().traffic; return v || (taxi.modern ? VANS : []); };
export async function preload() { mats(); const { modern } = streets().traffic.taxi; for (const n of Object.keys(TYPES)) { if (n === (modern ? 'taxi' : 'cab') || (TYPES[n].as && !vans().some(([v]) => v === n))) continue; body(n, 1); far(n); await new Promise((r) => setTimeout(r)); } }

const pickType = (color) => { if (color === 0xf2a93b) return 'sedan'; const r = Math.random(), t = streets().traffic.mix.find(([, upTo]) => r < upTo)?.[0] || 'van', v = t === 'van' && vans(); if (!v?.length) return t; const q = Math.random(); return v.find(([, upTo]) => q < upTo)?.[0] || t; };

/** side = +1 when the driver sits on +x. type is optional (sedan, hatch, suv, taxi, van, police). */
export function makeCar(color, side = 1, cop = false, type) {
  const M = mats(), name = type || (cop ? 'police' : pickType(color)), { taxi } = streets().traffic, shape = name === 'taxi' && taxi.modern ? 'cab' : name, T = TYPES[shape], G = body(shape, side), low = far(shape), livery2 = name === 'taxi' && (!type || taxi.modern) && taxi.liveries[Math.floor(Math.random() * taxi.liveries.length)];
  const cops = name === 'police', paint = cops ? livery() : livery2 ? (livery2[1] ? M.twoTone(...livery2) : M.paint(livery2[0])) : M.paint(T.as && !type ? 0xf1f1ed : color), tail = M.tail();
  const me = (g, m, par, cast) => { const q = new THREE.Mesh(g, m); q.castShadow = cast; q.receiveShadow = m !== M.glass; par.add(q); return q; };
  const root = new THREE.Group(), lod = new THREE.LOD(), near = new THREE.Group(), body_ = new THREE.Group(); root.add(lod); near.add(body_);
  const parts = [me(G.closed.paint, paint, body_, false), me(G.closed.misc, M.misc, body_, false), me(G.closed.glass, M.glass, body_, false)]; parts[2].renderOrder = 2;
  me(G.tail, tail, body_, false);
  const door = new THREE.Group(); door.position.copy(G.hinge); door.visible = false; body_.add(door); me(G.door.paint, cops ? livery(G.hinge) : paint, door, false); me(G.door.misc, M.misc, door, false); me(G.door.glass, M.glass, door, false).renderOrder = 2;
  const wheels = new THREE.InstancedMesh(wheelGeo(T.R, T.spokes, T.old, T.steel), M.misc, 4); wheels.receiveShadow = true; wheels.instanceMatrix.setUsage(THREE.DynamicDrawUsage); near.add(wheels);
  const at = [[G.x[0], T.wz[0]], [-G.x[0], T.wz[0]], [G.x[1], T.wz[1]], [-G.x[1], T.wz[1]]];
  let bar = null;
  if (cop || name === 'police') {
    const g = BAR.g ||= new RoundedBoxGeometry(0.44, 0.09, 0.25, 2, 0.02), mk = (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.15, clearcoat: 1, emissive: c, emissiveIntensity: 0.1 });
    bar = [0xd0140c, 0x0f3fd8].map((c, i) => { const q = me(g, mk(c), root, false); /* on the root, so the lights still flash far away */ q.position.set(i ? -0.33 : 0.33, T.H + 0.09, -0.1); return q; });
  }
  const seat = new THREE.Group(); seat.position.set(side * 0.36, G.seatY, -0.3); body_.add(seat); // driver's root goes here, 0.38 lower
  const farG = new THREE.Group(); me(low.paint, paint, farG, false); me(low.misc, M.misc, farG, false); me(low.tail, tail, farG, false);
  me(low.hull, M.hull, root, true).receiveShadow = false;
  lod.addLevel(near, 0); lod.addLevel(farG, 32, 0.05);
  const m = { root, body: body_, door, wheels, at, R: T.R, G, parts, tail, bar, seat, side, type: T.as || name, shape: T.as && name, isOpen: false, open: 0, roll: 0, pitch: 0, spin: 0, steerA: 0, heave: 0 };
  setWheels(m); return m;
}
const _m = new THREE.Matrix4(), _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
function setWheels(m) {
  m.at.forEach(([x, z], i) => { const out = x > 0; _e.set(out ? m.spin : -m.spin, (i < 2 ? m.steerA : 0) + (out ? 0 : Math.PI), 0, 'YXZ'); m.wheels.setMatrixAt(i, _m.compose(_p.set(x, m.R, z), _q.setFromEuler(_e), _s)); });
  m.wheels.instanceMatrix.needsUpdate = true;
}

export function animateCar(m, dt, { speed, steer, lateral, accel, brake, open, t }) {
  m.spin = (m.spin + speed / m.R * dt) % (Math.PI * 2); m.steerA = damp(m.steerA, steer * 0.55, 14, dt);
  if (Math.abs(speed) > 0.01 || Math.abs(m.steerA - (m.lastA ?? 9)) > 0.001) { setWheels(m); m.lastA = m.steerA; }
  m.roll = damp(m.roll, clamp(lateral * 0.008, -0.06, 0.06), 7, dt); m.pitch = damp(m.pitch, clamp(-accel * 0.0035, -0.04, 0.04), 6, dt);
  const v = Math.min(1, Math.abs(speed) / 12); m.body.rotation.set(m.pitch + Math.sin(t * 9.1) * 0.0012 * v, 0, m.roll + Math.sin(t * 7.3) * 0.0016 * v); m.body.position.y = v * (Math.sin(t * 13) * 0.004 + Math.sin(t * 21.7) * 0.002);
  m.open = damp(m.open, open, 10, dt); const isOpen = m.open > 0.008;
  if (isOpen !== m.isOpen) { m.isOpen = isOpen; const g = isOpen ? m.G.open : m.G.closed; m.parts[0].geometry = g.paint; m.parts[1].geometry = g.misc; m.parts[2].geometry = g.glass; m.door.visible = isOpen; }
  m.door.rotation.y = -1.15 * m.side * m.open;
  m.tail.emissiveIntensity = damp(m.tail.emissiveIntensity, brake ? 2.6 : 0.12, 25, dt);
  if (m.bar) { const k = t * 9, a = k % 4 < 2 && k % 1 < 0.6, b = k % 4 >= 2 && k % 1 < 0.6; m.bar[0].material.emissiveIntensity = a ? 5 : 0.1; m.bar[1].material.emissiveIntensity = b ? 6 : 0.1; }
}
/** Free a removed car's own materials (shared geometry stays). */
export function disposeCar(m) { m.tail.dispose(); m.bar?.forEach((b) => b.material.dispose()); m.wheels.dispose(); }
