// Everything seen only in the street standoff: outfits, flags, barricades, armoured vehicles, fire and smoke.
import * as THREE from 'three';
import { makePerson, wear, coverFace } from './actors.js';
import { LITE } from './device.js';

const HEAD = 6, CHEST = 4, F = Math.PI / 2; // F: the front, as a sphere angle
const pick = (a) => a[Math.floor(Math.random() * a.length)];

/** Several coloured shapes as one: [geometry, colour, x, y, z, rx, ry, rz]. */
export function merge(parts) {
  const P = [], N = [], C = [], c = new THREE.Color(), m = new THREE.Matrix4(), e = new THREE.Euler();
  for (const [geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0] of parts) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(m.makeRotationFromEuler(e.set(rx, ry, rz)).setPosition(x, y, z)); c.set(color);
    P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) C.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry(); for (const [k, v] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3)); return g;
}
export const box = (a, b, c) => new THREE.BoxGeometry(a, b, c), tube = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n);
const shell = (r, t0, t1, p0 = 0, p1 = Math.PI * 2) => new THREE.SphereGeometry(1, 22, 12, p0, p1, t0, t1 - t0).scale(...r);

// ---------- people ----------
let M = null;
/** Gives plain coloured shapes a surface: weave and creases on cloth, scuffs on helmets, dust, chipped edges and rain streaks on vehicles. */
function worn(m, kind) {
  if (LITE) return m; // every extra shader makes phones load longer
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP; varying vec3 vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position; vON = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vOP; varying vec3 vON;
float wh(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float wn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(wh(i), wh(i + vec3(1, 0, 0)), f.x), mix(wh(i + vec3(0, 1, 0)), wh(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(wh(i + vec3(0, 0, 1)), wh(i + vec3(1, 0, 1)), f.x), mix(wh(i + vec3(0, 1, 1)), wh(i + 1.), f.x), f.y), f.z); }
float relief(vec3 p) { return ${kind === 'metal' ? 'wn(p * 55.) * .0012 + wn(p * 7.) * .004' : kind === 'cloth' ? '(1. - abs(wn(p * vec3(24., 34., 24.)) * 2. - 1.)) * .003 + wn(p * 11.) * .005 + wn(p * 260.) * .0006' : 'wn(p * 90.) * .0005'}; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float w1 = wn(vOP * ${kind === 'metal' ? '1.7' : '9.'}), w2 = wn(vOP * ${kind === 'metal' ? '9.' : '38.'}), w3 = wn(vOP * ${kind === 'metal' ? '46.' : '150.'}), rub = 0.;
${kind === 'metal' ? `float streak = wn(vec3(vOP.x * 16., vOP.y * 1.1, vOP.z * 16.)), side = 1. - abs(normalize(vON).y), low = 1. - smoothstep(.15, 1.5, vOP.y);
diffuseColor.rgb *= .70 + .38 * w1 + .20 * (w2 - .5); diffuseColor.rgb *= 1. - .34 * side * smoothstep(.52, .85, streak);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.24, .195, .135), clamp(low * (.25 + .9 * w2) * .75 + (1. - side) * .28 * w1, 0., .75)); // road dust
rub = smoothstep(.80, .85, w3 * .55 + w2 * .35 + w1 * .18); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.10, .085, .07), rub * .8); // chipped to primer`
  : `diffuseColor.rgb *= .78 + .30 * w1 + .22 * (w2 - .5) + ${kind === 'cloth' ? '.18' : '.05'} * (w3 - .5); rub = smoothstep(.62, .8, w1 * .5 + w2 * .5) * ${kind === 'hard' ? '1.' : '.3'}; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.17, .15, .125), rub * .35);`}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + (w2 - .5) * .25 + rub * .2, .12, 1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); float h = relief(vOP); vec2 dh = vec2(relief(vOP + dFdx(vOP)) - h, relief(vOP + dFdy(vOP)) - h) * smoothstep(30., 8., length(vViewPosition));
  vec3 r1 = cross(py, normal), r2 = cross(normal, px); float dt = dot(px, r1) * faceDirection; if (abs(dt) > 1e-12) normal = normalize(abs(dt) * normal - sign(dt) * (dh.x * r1 + dh.y * r2)); }`);
  };
  m.customProgramCacheKey = () => 'worn' + kind; return m;
}
export function materials() {
  if (M) return M; const paint = (o) => worn(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, ...o }), o.metalness ? 'metal' : o.roughness > 0.8 ? 'cloth' : 'hard');
  return M = { cloth: paint({ roughness: 0.9 }), hard: paint({ roughness: 0.38 }), metal: paint({ roughness: 0.72, metalness: 0.15 }), clear: new THREE.MeshStandardMaterial({ color: 0xdfe9ee, transparent: true, opacity: 0.24, roughness: 0.08, side: THREE.DoubleSide, depthWrite: false }), wood: new THREE.MeshStandardMaterial({ color: 0x8a6a42, roughness: 0.8 }) };
}
const kept = new Map(); export const once = (key, make) => { if (!kept.has(key)) kept.set(key, make()); return kept.get(key); };
const HOOD = 0xcfd0ce, BLACK = 0x111214, OLIVE = 0x4a4c37;
/** Head and chest pieces, fitted to one body shape. */
function gear(kind, L, color = 0) {
  const d = L.dims, y = d.eye, z = d.eyez - 0.088, up = (g, c, dy = 0, dz = 0) => [g, c, 0, y + dy, z + dz];
  return once(`${kind},${L.name},${color}`, () => merge({
    hood: () => [up(shell([0.112, 0.152, 0.137], 0, 0.62), HOOD, 0.012), up(shell([0.112, 0.152, 0.137], 0.6, 2.7, F + 0.82, Math.PI * 2 - 1.64), HOOD, 0.012), [tube(0.085, 0.13, 0.11, 18), HOOD, 0, y - 0.17, z - 0.012]],
    balaclava: () => [up(shell([0.093, 0.137, 0.12], 0, 1.3), color), up(shell([0.093, 0.137, 0.12], 1.28, 1.78, F + 0.75, Math.PI * 2 - 1.5), color), up(shell([0.093, 0.137, 0.12], 1.74, 2.95), color), [tube(0.066, 0.078, 0.09, 16), color, 0, y - 0.155, z - 0.01]],
    beanie: () => [up(shell([0.094, 0.14, 0.12], 0, 1.18), color, 0.01), [new THREE.TorusGeometry(0.088, 0.012, 6, 22).rotateX(Math.PI / 2).scale(1, 1, 1.28), color, 0, y + 0.058, z]],
    gasmask: () => [up(shell([0.098, 0.142, 0.128], 1.02, 2.62, F - 1.1, 2.2), BLACK), [tube(0.03, 0.03, 0.016, 18), 0x39464c, 0.036, y - 0.004, z + 0.118, F, 0, 0.25], [tube(0.03, 0.03, 0.016, 18), 0x39464c, -0.036, y - 0.004, z + 0.118, F, 0, -0.25], [tube(0.034, 0.038, 0.06, 18), 0x3f4a35, 0, y - 0.086, z + 0.15, F + 0.35], [new THREE.TorusGeometry(0.1, 0.008, 6, 22).scale(0.98, 1.3, 1), BLACK, 0, y, z - 0.005, 0, F]],
    helmet: () => [up(shell([0.122, 0.142, 0.146], 0, 1.42), color, 0.02), [new THREE.TorusGeometry(0.121, 0.007, 6, 26).rotateX(F).scale(1, 1, 1.19), color, 0, y + 0.04, z], [box(0.03, 0.012, 0.03), 0x2c2d22, 0, y + 0.085, z + 0.138]],
    riot: () => [up(shell([0.127, 0.15, 0.15], 0, 1.4), 0x0f1013, 0.018), up(shell([0.127, 0.15, 0.15], 1.38, 2.15, F + 0.95, Math.PI * 2 - 1.9), 0x0f1013, 0.018), [box(0.25, 0.02, 0.03), 0x1a1b1f, 0, y + 0.075, z + 0.13]],
    vest: () => [[tube(0.165, 0.2, 0.4, 18).scale(1, 1, 0.9), color, 0, d.neck - 0.29, 0.0], ...[-0.1, 0, 0.1].map((x) => [box(0.075, 0.12, 0.045), color, x, d.neck - 0.4, 0.18]), [box(0.24, 0.3, 0.09), color, 0, d.neck - 0.27, -0.185]],
    pack: () => [[new THREE.SphereGeometry(1, 14, 10).scale(0.15, 0.2, 0.09), color, 0, d.neck - 0.25, -0.17]],
  }[kind]()));
}
const visor = (L) => once('visor,' + L.name, () => shell([0.135, 0.155, 0.165], 1.05, 2.15, F - 0.95, 1.9).translate(0, L.dims.eye + 0.018, L.dims.eyez - 0.088));
function badge(L, text) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 48; const x = c.getContext('2d'); x.fillStyle = '#e2562c'; x.fillRect(0, 0, 128, 48); x.fillStyle = '#111'; x.font = '800 36px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 64, 26);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const g = new THREE.CylinderGeometry(0.153, 0.153, 0.045, 10, 1, true, Math.PI - 0.42, 0.84).scale(0.84, 1, 1).translate(0, L.dims.eye + 0.055, L.dims.eyez - 0.088); return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, roughness: 0.6 }));
}
function put(p, bone, geo, mat) { const m = wear(p, bone, new THREE.Mesh(geo, mat)); m.castShadow = true; return m; }

const DARK = [0x16171a, 0x1d2026, 0x23262b, 0x2b2f26, 0x20293a, 0x3a3d42], JEANS = [0x15161a, 0x22262e, 0x3d5470, 0x2a3240, 0x55585c], BODIES = ['long', 'long2', 'denim', 'jacket', 'tee', 'tee2', 'white'];
/** kind: 'overall' (white bodysuit), 'plain' (street clothes), 'riot' (police) or 'army'. All invented people. */
export function dress(kind, { masked = false, player = false } = {}) {
  const m = materials(), look = player ? 'long' : kind === 'riot' || kind === 'army' ? pick(['long', 'denim', 'jacket']) : kind === 'overall' ? pick(['long', 'long2', 'denim', 'jacket']) : pick(BODIES);
  const p = makePerson({ look, suit: { overall: 1, plain: 4, riot: 3, army: 2 }[kind], top: pick(DARK), legs: pick(JEANS) }), L = p.rig.look; if (player) p.rig.hero = true;
  const gas = () => put(p, HEAD, gear('gasmask', L), m.hard); p.wear = {};
  if (kind === 'overall') { put(p, HEAD, gear('hood', L), m.cloth); if (Math.random() < 0.55 || player) { p.wear.face = put(p, HEAD, gear('balaclava', L, BLACK), m.cloth); coverFace(p, 1, BLACK); } else coverFace(p, 2, 0x9cc4dc); }
  else if (kind === 'plain') { if (Math.random() < 0.75) { const c = pick([BLACK, 0x1d2026, 0x4a4038]); p.wear.face = put(p, HEAD, gear('balaclava', L, c), m.cloth); coverFace(p, 1, c); } else coverFace(p, 2, 0x9cc4dc); if (Math.random() < 0.5) put(p, HEAD, gear('beanie', L, pick(DARK)), m.cloth); if (Math.random() < 0.3) put(p, CHEST, gear('pack', L, pick([0x8a5a34, 0x24272c, 0x3a4636])), m.cloth); }
  else if (kind === 'riot') { put(p, HEAD, gear('riot', L), m.hard); put(p, HEAD, gear('balaclava', L, BLACK), m.cloth); coverFace(p, 1, BLACK); put(p, CHEST, gear('vest', L, 0x141519), m.cloth); wear(p, HEAD, new THREE.Mesh(visor(L), m.clear)); wear(p, HEAD, badge(L, pick('BCDE'.split('')) + (100 + Math.floor(Math.random() * 380)))); }
  else { put(p, HEAD, gear('helmet', L, OLIVE), m.cloth); put(p, HEAD, gear('balaclava', L, BLACK), m.cloth); coverFace(p, 1, BLACK); put(p, CHEST, gear('vest', L, 0x5a5940), m.cloth); }
  if (masked || player) { p.wear.gas = gas(); if (player) p.wear.gas.visible = masked; }
  return p;
}
export function setMask(p, on) { if (p.wear.gas) p.wear.gas.visible = on; if (p.wear.face) p.wear.face.visible = !on; }

export function makeShield() {
  const g = new THREE.Group(), m = materials(), geo = once('shield', () => new THREE.CylinderGeometry(0.75, 0.75, 1.02, 12, 1, true, -0.38, 0.76).translate(0, 0, -0.75)), rim = once('rim', () => merge([[box(0.03, 1.02, 0.02), 0x2b2f33, 0.275, 0, -0.05], [box(0.03, 1.02, 0.02), 0x2b2f33, -0.275, 0, -0.05], [box(0.3, 0.05, 0.05), 0x1a1c1f, 0, 0.02, -0.05]]));
  g.add(new THREE.Mesh(geo, m.clear), new THREE.Mesh(rim, m.hard)); return g;
}
export function makeBottle() { return new THREE.Mesh(once('bottle', () => merge([[tube(0.035, 0.035, 0.16), 0x2f4a24], [tube(0.014, 0.03, 0.08), 0x2f4a24, 0, 0.12], [box(0.03, 0.05, 0.03), 0xd8cdb8, 0, 0.18]])), materials().hard); }
export function makeCanister() { return new THREE.Mesh(once('can', () => merge([[tube(0.035, 0.035, 0.15), 0x8d9296], [tube(0.036, 0.036, 0.03), 0x3f5f8a, 0, 0.03]])), materials().hard); }

// ---------- flags ----------
const wind = { value: 0 };
export const blow = (t) => { wind.value = t; };
function flagPicture(kind) {
  const c = document.createElement('canvas'); c.width = 384; c.height = 256; const x = c.getContext('2d'); const all = (s) => { x.fillStyle = s; x.fillRect(0, 0, 384, 256); };
  if (kind === 'yellow') { // the movement's colours with an invented wreath: no official emblem, weapon or lettering
    all('#f4dd1c'); x.strokeStyle = x.fillStyle = '#1f8a3b'; x.lineWidth = 9; x.beginPath(); x.arc(192, 122, 66, 0.35, Math.PI - 0.35); x.stroke();
    for (let i = 0; i < 9; i++) for (const s of [1, -1]) { const a = Math.PI / 2 + s * (0.15 + i * 0.27); x.save(); x.translate(192 + Math.cos(a) * 66, 122 + Math.sin(a) * 66); x.rotate(a + s * 0.9); x.beginPath(); x.ellipse(0, 0, 19, 7, 0, 0, 7); x.fill(); x.restore(); }
    x.lineWidth = 7; x.beginPath(); x.arc(192, 118, 27, 0, 7); x.stroke();
  } else if (kind === 'lebanon') { all('#fff'); x.fillStyle = '#d5202b'; x.fillRect(0, 0, 384, 64); x.fillRect(0, 192, 384, 64); x.fillStyle = '#16803a'; for (const [y, w] of [[88, 26], [108, 44], [130, 60], [152, 72]]) { x.beginPath(); x.moveTo(192, y - 20); x.lineTo(192 + w, y + 10); x.lineTo(192 - w, y + 10); x.fill(); } x.fillRect(186, 160, 12, 24); }
  else all('#17171a');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export const makeRocket = () => new THREE.Mesh(once('rocket', () => merge([[tube(0.03, 0.03, 0.34), 0xb3262a], [new THREE.ConeGeometry(0.045, 0.1, 12), 0xf0c93a, 0, 0.22], [tube(0.006, 0.006, 0.5), 0x8a6a42, 0.03, -0.3]])), materials().cloth);
/** The floating arrow over the current goal. */
export function makePointer() { const m = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.62, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: 0xffa234, depthTest: false, transparent: true, opacity: 0.95 })); m.renderOrder = 30; return m; }
/** A flag on a pole, held at the origin. */
export function makeFlag(kind) {
  const g = new THREE.Group(), pole = new THREE.Mesh(once('pole', () => tube(0.014, 0.016, 2.7, 8).translate(0, 0.75, 0)), materials().wood);
  const mat = once('flag,' + kind, () => { const m = new THREE.MeshStandardMaterial({ map: flagPicture(kind), side: THREE.DoubleSide, roughness: 0.85 }); m.onBeforeCompile = (s) => { s.uniforms.wind = wind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float wind;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat k = uv.x, ph = wind * 5.5 + modelMatrix[3].x * 3.0; transformed.z += sin(k * 7.0 - ph) * 0.13 * k + sin(k * 3.0 - ph * 0.6 + uv.y * 2.0) * 0.12 * k; transformed.y -= k * k * 0.16 + sin(k * 5.0 - ph) * 0.03 * k;'); }; m.customProgramCacheKey = () => 'flag'; return m; });
  const cloth = new THREE.Mesh(once('cloth', () => new THREE.PlaneGeometry(1.45, 0.95, 14, 5).translate(0.74, 1.6, 0)), mat); cloth.castShadow = pole.castShadow = true; g.add(pole, cloth); return g;
}

// ---------- barricades ----------
const tyre = () => new THREE.TorusGeometry(0.27, 0.115, 9, 18).scale(1, 1, 0.95);
const TYRE = 0x17171a;
export function makeBarricade(kind) {
  const m = materials(), r = (a) => (Math.random() - 0.5) * a; let mesh;
  if (kind === 'tyres') mesh = new THREE.Mesh(once('tyres' + Math.floor(Math.random() * 4), () => merge([...[[-0.62, 0.11, 0], [0.04, 0.11, 0.1], [0.66, 0.11, -0.05], [-0.3, 0.33, 0.05], [0.36, 0.33, 0], [0.02, 0.55, 0.04]].map(([x, y, z]) => [tyre(), TYRE, x + r(0.1), y, z + r(0.25), F + r(0.25), r(0.2)]), [tyre(), TYRE, 0.9, 0.36, 0.2, 0.25, 0.7]])), m.cloth);
  else if (kind === 'barrel') { mesh = new THREE.Mesh(once('barrel', () => merge([[tube(0.62, 0.66, 1.0, 26), 0xd9a312, 0, 0.5], ...[0.05, 0.5, 0.95].map((y) => [new THREE.TorusGeometry(0.65, 0.025, 6, 28).rotateX(F), 0xb98608, 0, y]), [tube(0.58, 0.58, 0.02, 24), 0x8a5a36, 0, 0.98]])), m.metal); mesh.add(new THREE.Mesh(once('chevron', () => new THREE.CylinderGeometry(0.67, 0.675, 0.26, 12, 1, true, -0.55, 1.1).translate(0, 0.62, 0)), once('chevrons', chevrons))); }
  else mesh = new THREE.Mesh(once('mound', () => { const g = new THREE.SphereGeometry(1, 22, 9, 0, Math.PI * 2, 0, F).scale(1.35, 0.72, 0.95), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const k = 1 + (Math.sin(a.getX(i) * 9) * Math.cos(a.getZ(i) * 11) + Math.sin(a.getX(i) * 23 + a.getZ(i) * 17)) * 0.05; a.setXYZ(i, a.getX(i) * k, a.getY(i) * k, a.getZ(i) * k); } g.computeVertexNormals(); return merge([[g, 0x9a5f38], ...Array.from({ length: 12 }, (_, i) => [box(0.16, 0.12, 0.2), i % 2 ? 0x8f8a80 : 0x7d5236, Math.cos(i * 2.4) * (0.5 + i * 0.05), 0.42 - i * 0.025, Math.sin(i * 2.4) * (0.35 + i * 0.03), i, i * 2])]); }), m.cloth);
  mesh.castShadow = mesh.receiveShadow = true; return mesh;
}
function chevrons() { const c = document.createElement('canvas'); c.width = 128; c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#eee9df'; x.fillRect(0, 0, 128, 32); x.fillStyle = '#c4281c'; for (let i = 0; i < 4; i++) { const a = i * 34 + 4; x.beginPath(); x.moveTo(a, 0); x.lineTo(a + 14, 0); x.lineTo(a + 28, 16); x.lineTo(a + 14, 32); x.lineTo(a, 32); x.lineTo(a + 14, 16); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }); }

// ---------- armoured vehicles ----------
const profile = (pts, w) => { const s = new THREE.Shape(); pts.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y))); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }).translate(0, 0, -w / 2).rotateY(-F); };
const LINKS = () => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#26251f'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#4a463b'; for (let i = 0; i < 4; i++) x.fillRect(i * 16 + 2, 4, 10, 56); x.fillStyle = '#15140f'; for (let i = 0; i < 4; i++) x.fillRect(i * 16 + 12, 0, 3, 64); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; };
/** One closed track: a band around the wheels, textured so it can roll. */
function band(z0, z1, y0, y1, w, x) {
  const r = (y1 - y0) / 2, pts = []; for (let i = 0; i <= 8; i++) { const a = -F + i / 8 * Math.PI; pts.push([z1 - r + Math.cos(a) * r, y0 + r + Math.sin(a) * r]); } for (let i = 0; i <= 8; i++) { const a = F + i / 8 * Math.PI; pts.push([z0 + r + Math.cos(a) * r, y0 + r + Math.sin(a) * r]); } pts.push(pts[0]);
  const P = [], U = [], I = []; let d = 0; pts.forEach(([z, y], i) => { if (i) d += Math.hypot(z - pts[i - 1][0], y - pts[i - 1][1]); P.push(x - w / 2, y, z, x + w / 2, y, z); U.push(d * 1.6, 0, d * 1.6, 1); if (i) { const k = i * 2; I.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/** The small parts that make a vehicle look built: wheel hubs, bolts, hatches, rails, tools, tow gear, lamps, stowage. */
function fittings(tank, W) {
  const A = 0x5c614a, B = 0x4a4e3c, D = 0x1d1e19, TAN = 0x7a6d4c, out = [], both = (f) => { f(1); f(-1); }, n = tank ? 6 : 5, gap = tank ? 0.92 : 0.82, add = (...p) => out.push(p);
  const rod = (x, y, z, L, axis, r = 0.014, c = D) => add(tube(r, r, L, 8), c, x, y, z, axis === 'z' ? F : 0, 0, axis === 'x' ? F : 0);
  both((s) => {
    for (let i = 0; i < n; i++) { const z = (i - (n - 1) / 2) * gap, x = s * (W - 0.03); add(tube(0.325, 0.325, 0.05, 28).rotateZ(F), D, x - s * 0.02, 0.38, z); add(tube(0.25, 0.27, 0.05, 24).rotateZ(F), A, x, 0.38, z); add(tube(0.085, 0.1, 0.09, 16).rotateZ(F), B, x + s * 0.03, 0.38, z); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; add(tube(0.016, 0.016, 0.03, 6).rotateZ(F), D, x + s * 0.03, 0.38 + Math.sin(a) * 0.15, z + Math.cos(a) * 0.15); } }
    const zs = tank ? 2.95 : 2.12; add(new THREE.TorusGeometry(0.27, 0.05, 8, 26).rotateY(F), B, s * (W - 0.05), 0.42, zs); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; add(box(0.08, 0.06, 0.05), D, s * (W - 0.05), 0.42 + Math.sin(a) * 0.33, zs + Math.cos(a) * 0.33, -a); }
    if (tank) {
      for (let i = 0; i < 6; i++) { add(box(0.03, 0.40, 0.86), i % 2 ? A : B, s * 1.81, 0.96, -2.35 + i * 0.9); for (const q of [-0.3, 0.3]) add(tube(0.018, 0.018, 0.02, 6).rotateZ(F), D, s * 1.83, 1.1, -2.35 + i * 0.9 + q); }
      for (const z of [-2.2, -1.1, 0.2]) { add(box(0.52, 0.24, 0.85), z < -2 ? TAN : A, s * 1.42, 1.34, z); add(box(0.54, 0.03, 0.87), B, s * 1.42, 1.47, z); add(box(0.02, 0.09, 0.05), D, s * 1.69, 1.4, z + 0.2); }
      add(tube(0.018, 0.018, 1.7, 8), D, s * 1.0, 1.47, 0.9, F, 0, 0.08); add(tube(0.17, 0.17, 0.95, 20), B, s * 0.75, 1.32, -3.22, 0, 0, F);
    } else {
      for (let i = 0; i < 4; i++) { add(box(0.03, 0.62, 0.86), i % 2 ? B : A, s * 1.365, 1.4, -1.85 + i * 0.9); for (const [y, z] of [[0.24, 0.36], [0.24, -0.36], [-0.24, 0.36], [-0.24, -0.36]]) add(tube(0.02, 0.02, 0.025, 6).rotateZ(F), D, s * 1.385, 1.4 + y, -1.85 + i * 0.9 + z); }
      for (let i = 0; i < 5; i++) { add(box(0.02, 0.26, 0.82), i % 2 ? A : B, s * 1.385, 0.88, -1.85 + i * 0.86); }
      rod(s * 1.28, 1.98, -0.7, 3.0, 'z'); for (const z of [-2.1, -1.2, -0.3, 0.6]) rod(s * 1.28, 1.92, z, 0.12, 'y', 0.012);
      add(box(0.3, 0.2, 0.8), TAN, s * 1.0, 1.98, -1.7, 0, 0.06); add(box(0.32, 0.03, 0.12), D, s * 1.0, 2.0, -1.55); add(tube(0.012, 0.004, 1.9, 6), D, s * 0.95, 2.8, -2.1, -0.06);
      for (const q of [0, 0.09, 0.18]) add(tube(0.035, 0.035, 0.16, 10), D, s * (0.98 - q), 1.62, 1.75, 0.9, s * 0.35);
    }
    const f = tank ? [1.0, 1.24, 2.4] : [0.82, 1.06, 2.4]; add(new THREE.TorusGeometry(0.13, 0.012, 6, 20), D, s * f[0], f[1], f[2] + 0.07); for (const q of [-0.05, 0.05]) rod(s * f[0] + q, f[1], f[2] + 0.075, 0.25, 'y', 0.008);
    const h = tank ? [0.9, 0.78, 3.0] : [0.7, 0.66, 2.36]; add(new THREE.TorusGeometry(0.075, 0.024, 8, 16).rotateY(F), D, s * h[0], h[1], h[2]); add(box(0.09, 0.06, 0.05), 0x8b1713, s * (tank ? 1.2 : 0.9), tank ? 1.2 : 1.62, tank ? -3.24 : -2.42);
  });
  if (tank) { add(tube(0.3, 0.32, 0.07, 24), B, 0, 1.46, 1.25); for (const x of [-0.16, 0, 0.16]) add(box(0.12, 0.07, 0.08), D, x, 1.5, 1.6); add(box(2.0, 0.05, 0.1), D, 0, 1.36, 1.75, -0.25); }
  else {
    add(tube(0.3, 0.32, 0.08, 24), B, -0.55, 1.93, 0.85); for (const x of [-0.75, -0.55, -0.35]) add(box(0.14, 0.08, 0.08), D, x, 1.95, 1.2); add(box(0.62, 0.05, 0.9), B, 0.55, 1.9, -1.15); for (const x of [0.3, 0.42, 0.54, 0.66, 0.78]) add(box(0.05, 0.04, 0.7), D, x, 1.94, -1.15);
    add(box(1.5, 0.05, 0.12), A, 0, 1.45, 2.2, -0.98); rod(-0.55, 1.42, 2.22, 1.1, 'x', 0.02, 0x6a5030); add(box(0.16, 0.12, 0.03), D, -1.02, 1.42, 2.24); add(box(0.5, 0.16, 0.03), 0xd6d2c4, 0, 0.78, 2.45); // a blank number plate
    both((s) => { add(box(0.05, 0.16, 0.09), D, s * 0.8, 0.95, -2.47); add(box(0.05, 0.16, 0.09), D, s * 0.8, 1.42, -2.47); }); add(tube(0.02, 0.02, 0.5, 8), D, 0.45, 1.25, -2.5); add(box(0.5, 0.5, 0.05), A, 0, 1.2, -2.46); add(tube(0.2, 0.2, 0.42, 18), TAN, -0.6, 2.02, -1.95, 0, 0, F);
  }
  return out;
}
/** 'carrier' (tracked, boxy) or 'tank'. Same shape of object as makeCar, so the game can drive it. */
export function makeArmour(kind) {
  const root = new THREE.Group(), seat = new THREE.Group(), m = materials(), tank = kind === 'tank', A = 0x5c614a, B = 0x4e5340, D = 0x23241d, W = tank ? 1.72 : 1.32, len = tank ? 3.3 : 2.45;
  const wheels = Array.from({ length: tank ? 6 : 5 }, (_, i) => [1, -1].map((s) => [tube(0.32, 0.32, 0.16, 18).rotateZ(F), B, s * (W - 0.12), 0.38, (i - (tank ? 2.5 : 2)) * (tank ? 0.92 : 0.82)])).flat();
  const hull = tank ? [[profile([[-3.1, 0.55], [-3.2, 1.2], [-2.9, 1.42], [1.6, 1.42], [3.15, 1.0], [2.7, 0.5]], 2.5), A], ...[1, -1].map((s) => [box(0.72, 0.07, 6.2), A, s * 1.42, 1.18, -0.05]), ...[1, -1].map((s) => [box(0.05, 0.36, 5.4), B, s * 1.77, 0.98, -0.1]), [box(2.1, 0.06, 1.5), B, 0, 1.46, -2.0], ...[-0.9, -0.5, 0, 0.5, 0.9].map((x) => [box(0.05, 0.05, 1.4), D, x, 1.5, -2.0]), ...[1, -1].map((s) => [tube(0.11, 0.11, 0.1), 0xd8d6c8, s * 1.0, 1.24, 2.35, F])]
    : [[profile([[-2.35, 0.5], [-2.4, 1.85], [1.25, 1.85], [2.25, 1.25], [2.4, 0.85], [2.05, 0.45]], 2.1), A], ...[1, -1].map((s) => [box(0.34, 0.95, 3.7), A, s * 1.18, 1.36, -0.5]), ...[1, -1].map((s) => [box(0.05, 0.3, 4.3), B, s * 1.35, 0.86, -0.1]), [box(1.7, 0.7, 0.05), B, 0, 1.2, -2.42], [box(1.9, 0.5, 0.07), B, 0, 1.32, 2.12, -0.98], ...[1, -1].map((s) => [tube(0.1, 0.1, 0.1), 0xd8d6c8, s * 0.82, 1.06, 2.36, F]), [tube(0.38, 0.42, 0.24, 20), B, 0.35, 1.96, 0.5], [box(0.8, 0.12, 0.7), B, -0.5, 1.9, -1.0]];
  const body = new THREE.Mesh(once('hull' + kind, () => merge([...hull, ...wheels, ...fittings(tank, W)])), m.metal); body.castShadow = body.receiveShadow = true; root.add(body, seat);
  const turret = new THREE.Group(); let tm;
  if (tank) { tm = merge([[new THREE.SphereGeometry(1, 22, 10, 0, Math.PI * 2, 0, F).scale(1.22, 0.72, 1.55), A, 0, 0, -0.1], [box(0.9, 0.5, 0.5), B, 0, 0.3, 1.2], [tube(0.085, 0.1, 3.5, 16), A, 0, 0.32, 3.05, F], [tube(0.13, 0.13, 0.5, 16), B, 0, 0.32, 4.2, F], [tube(0.36, 0.4, 0.28, 18), B, -0.45, 0.68, -0.25], [box(1.5, 0.35, 0.6), B, 0, 0.28, -1.6]]); turret.position.set(0, 1.42, 0.15); }
  else { tm = merge([[box(0.5, 0.3, 0.05), B, 0, 0.2, 0.35], ...[-0.18, -0.06, 0.06, 0.18].map((x) => [tube(0.045, 0.045, 0.3), D, x, 0.2, 0.42, 1.0])]); turret.position.set(0.35, 2.06, 0.5); }
  const top = new THREE.Mesh(tm, m.metal); top.castShadow = true; turret.add(top); root.add(turret);
  const map = LINKS(), tm2 = new THREE.MeshStandardMaterial({ map, roughness: 0.85, side: THREE.DoubleSide }); for (const s of [1, -1]) { const t = new THREE.Mesh(band(-len + 0.1, len - 0.15, 0.03, 0.78, tank ? 0.55 : 0.4, s * (W - 0.12)), tm2); t.castShadow = true; root.add(t); }
  return { root, seat, type: kind, armour: true, turret, tall: tank ? 2.5 : 2.2, back: tank ? 3.2 : 1.8, wide: W - 0.95, half: [len + 0.15, W + 0.1], animate(dt, c) { map.offset.x -= c.f * dt * 1.6; } };
}

// ---------- fire and smoke ----------
const MAX = 1000;
/** Soft camera-facing puffs, drawn in one go. heat 1 is flame (adds light), 0 is smoke (covers). */
export class Billows {
  constructor(scene, sun) {
    this.p = Array.from({ length: MAX }, () => ({ t: 0, d: 0 })); this.next = 0; const g = this.geo = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    for (const [k, n] of [['at', 4], ['tint', 4], ['look', 3]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(MAX * n), n).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = 0;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'attribute vec4 at; attribute vec4 tint; attribute vec3 look; varying vec2 u; varying vec4 c; varying vec3 k; void main(){ u = uv; c = tint; k = look; float a = look.x > .5 ? 0. : look.y; bool flame = look.x > .5 && look.x < 1.5; vec2 p = position.xy * at.w * (flame ? vec2(.72, 1.35) : vec2(1.)); p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p; if (flame) p.y += at.w * .5; vec4 m = viewMatrix * vec4(at.xyz, 1.); m.xy += p; gl_Position = projectionMatrix * m; }',
      fragmentShader: `varying vec2 u; varying vec4 c; varying vec3 k;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
float fb(vec2 p){ return n(p) * .55 + n(p * 2.1 + 7.) * .3 + n(p * 4.3 + 3.) * .15; }
void main(){ vec2 q = u * 2. - 1.; float s = k.y * 13.;
  if (k.x > 1.5) { float r = length(q), a = (exp(-r * r * 9.) + smoothstep(.22, .0, r) * 2.) * smoothstep(1., .6, r) * c.a; gl_FragColor = vec4(c.rgb * a * 2.4 + vec3(smoothstep(.16, .0, r)) * c.a * 1.5, min(1., a) * .55); }
  else if (k.x > .5) { float y = u.y, w = pow(1. - y, .8) * .8 * smoothstep(-.05, .22, y) + .03; float f = fb(vec2(q.x * 2.6 + s, y * 3.4 - k.z * 4.2 + s)); float x = abs(q.x + (f - .5) * 2. * (.25 + y)); float a = smoothstep(w, w * .25, x) * smoothstep(.95, .4, y + (f - .5) * 1.3) * smoothstep(.0, .12, y) * c.a; if (a < .01) discard; vec3 hot = mix(vec3(1., .16, .02), vec3(1., .72, .26), smoothstep(.15, .85, a * (1.15 - y))); gl_FragColor = vec4(hot * a * 2.1, a * .35); }
  else { float r = length(q), f = fb(q * 1.7 + s + k.z * .12); float a = smoothstep(1., .25, r + (f - .5) * .95) * c.a; if (a < .004) discard; float l = .7 + .45 * (q.y * .5 + .5) * f * 1.6; gl_FragColor = vec4(c.rgb * l * a, a); }
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 18; scene.add(this.mesh);
  }
  add(x, y, z, o) { const p = this.p[this.next = (this.next + 1) % MAX]; Object.assign(p, { x, y, z, vx: 0, vy: 1, vz: 0, t: 1, size: 1, grow: 1, r: 0.05, g: 0.05, b: 0.055, a: 0.5, heat: 0, seed: Math.random() * 6.3, drag: 0.4, fall: 0 }, o); p.life = p.t; }
  /** A firework going off: a flash, a ball of falling coloured stars and a little smoke. */
  burst(x, y, z, [r, g, b]) {
    this.add(x, y, z, { heat: 2, r: r + 0.4, g: g + 0.4, b: b + 0.4, t: 0.28, vy: 0, size: 5, grow: 1, a: 1 }); for (let i = 0; i < 3; i++) this.add(x, y, z, { t: 1.6, vx: (Math.random() - 0.5) * 2, vy: 0.5, vz: (Math.random() - 0.5) * 2, r: 0.4, g: 0.4, b: 0.42, size: 1, grow: 2.2, a: 0.3 });
    for (let i = 0; i < 70; i++) { const a = Math.random() * 6.283, c = Math.random() * 2 - 1, s = Math.sqrt(1 - c * c), v = 7 + Math.random() * 6; this.add(x, y, z, { heat: 2, r, g, b, t: 0.7 + Math.random() * 0.7, vx: Math.cos(a) * s * v, vy: c * v + 1.5, vz: Math.sin(a) * s * v, size: 0.6, grow: -0.4, a: 1, drag: 1.7, fall: 5 }); }
  }
  /** A burning thing of roughly this width: flames, and thick black smoke when it is rubber. */
  burn(x, y, z, w, dt, black = 1, far = 0) {
    const thin = far > 70 ? 0.4 : 1, R = () => (Math.random() - 0.5) * w; if (Math.random() < dt * 17 * w * thin) this.add(x + R(), y + 0.3 + Math.random() * 0.25, z + R() * 0.7, { heat: 1, t: 0.4 + Math.random() * 0.4, vx: 0.3, vy: 0.8 + Math.random() * 1.1, size: 0.55 + Math.random() ** 2 * 1.0, grow: 0.4, a: 0.95 });
    if (black && Math.random() < dt * 3.4 * black * thin) this.add(x + R() * 0.6, y + 1.2, z + R() * 0.6, { t: 5 + Math.random() * 3.5, vx: 0.55 + Math.random() * 0.4, vy: 1.5 + Math.random() * 0.9, vz: 0.25 + Math.random() * 0.3, size: 1.0, grow: 4.6, a: 0.6, drag: 0.12 });
  }
  gas(x, y, z, r, dt) { if (Math.random() < dt * 9) { const a = Math.random() * 6.3; this.add(x + Math.cos(a) * r * 0.35, y + 0.5, z + Math.sin(a) * r * 0.35, { t: 3.5 + Math.random() * 2, vx: Math.cos(a) * 0.9 + 0.2, vy: 0.22, vz: Math.sin(a) * 0.9, size: 1.3, grow: 2.6, r: 0.72, g: 0.73, b: 0.72, a: 0.4, drag: 0.5 }); } }
  step(dt, cam) {
    const live = []; for (const p of this.p) { if (p.t <= 0) continue; p.t -= dt; if (p.t <= 0) continue; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vz *= d; p.vy = p.vy * d - p.fall * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.d = (p.x - cam.x) ** 2 + (p.y - cam.y) ** 2 + (p.z - cam.z) ** 2; live.push(p); }
    live.sort((a, b) => b.d - a.d); const { at, tint, look } = this.geo.attributes; live.forEach((p, i) => { const k = 1 - p.t / p.life, s = p.size * (1 + k * p.grow), near = Math.min(1, Math.max(0, (Math.sqrt(p.d) - s * 0.35) / 1.5)); at.setXYZW(i, p.x, p.y, p.z, s); tint.setXYZW(i, p.r, p.g, p.b, p.a * Math.min(1, k * 7) * (p.heat ? 1 - k * k : (1 - k) ** 0.8) * near); look.setXYZ(i, p.heat, p.seed, p.life - p.t); });
    this.geo.instanceCount = live.length; at.needsUpdate = tint.needsUpdate = look.needsUpdate = true; this.mesh.visible = live.length > 0;
  }
}
