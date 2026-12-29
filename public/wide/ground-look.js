// Materials of the wide city's ground. They ARE downtown's (public/ground.js): the finished shaders are taken from its meshes and only told
// to read this square's own pictures, to follow slopes, and to know a few more kinds of ground. So both sides of the seam always match.
import * as THREE from 'three';
import { CELL, M, N, sandy, track } from './ground-field.js';

const PAD = 2, T = N - 2 * (M - PAD), HALF = 352, EDGE = 4; // the field picture keeps 2 nodes beyond the square, the mask 4 m
const EXTRA = /* glsl */`
  sC *= mix(vec3(1.0), vec3(1.75,1.58,1.30), wild*open); // the coast's earth is pale limestone dust
  vec3 mx = texture2D(tM, muv + vec2(.5,0.)).rgb; float ow = smoothstep(2.55-aa,2.55+aa,d);
  if (ow*max(mx.r,max(mx.g,mx.b)) > .01) { // red sand, green rock, blue pitch, red+green pool, green+blue concrete apron, red+blue runway
    vec3 mq = mx + rag*.16*vec3(1.0-mx.b); float sa = smoothstep(.45,.55,mq.r), ro = smoothstep(.45,.55,mq.g), bl = smoothstep(.45,.55,mx.b);
    float pool = min(smoothstep(.45,.55,mx.r),smoothstep(.45,.55,mx.g))*(1.0-bl), con = ro*bl*(1.0-sa), run = sa*bl*(1.0-ro), pit = bl*(1.0-sa)*(1.0-ro); sa *= (1.0-ro)*(1.0-bl); ro *= (1.0-bl)*(1.0-pool); float sum = clamp(pool+con+run+pit+sa+ro,0.0,1.0)*ow;
    vec3 c0 = sC, n0 = sN; float r0 = sR; sC = sN = vec3(0.0); sR = 0.0; frame(uRot);
    lay(5.0, 1.9, sa, vec3(.30), .8); if (sa > .01) { float l = dot(sC, vec3(1.0)); sC = mix(sC, vec3(.76,.62,.43)*(.55+.9*z3.g*.5+.35*z5.g+l*.3)*mix(.55,1.0,smoothstep(.05,.5,vW.y+(z3.g-.5)*.2)), sa); sR = mix(sR,.95,sa); }
    if (ro > .01) { lay(7.0, 4.7, ro, vec3(1.35,1.26,1.10), 1.6); float cr = abs(z3.a-.5)+.4*abs(z4.b-.5); sC *= mix(1.0, (.55+.75*z3.r)*(.45+.55*smoothstep(.0,.07,cr)), ro); sR = mix(sR,.92,ro); }
    if (pit > .01) { lay(6.0, 1.2, pit, vec3(.42,.62,.36), .8); sC *= mix(1.0, .94+.12*step(.5,fract(P.x/9.0)), pit); }
    if (con > .01) { lay(7.0, 5.0, con, vec3(.95,.98,1.0), .6); vec2 g = abs(fract(P/7.5)-.5)*7.5; float fa = fwidth(P.x)+fwidth(P.y); sC *= 1.0-con*.45*smoothstep(3.70-fa,3.72,max(g.x,g.y))*(1.0-smoothstep(.4,1.2,fa)); sC *= mix(1.0,.86+.28*h21(floor(P/7.5+.5)),con); }
    if (run > .01) { lay(0.0, 4.4, run, vec3(.80,.82,.86), .9); sC *= mix(1.0,.75+.5*z2.g,run); }
    if (pool > .01) { vec2 g = abs(fract(P/.6)-.5); sC += pool*vec3(.03,.19,.24)*(.85+.3*z3.g)*(1.0-.25*smoothstep(.46,.49,max(g.x,g.y))*(1.0-smoothstep(.1,.4,fwidth(P.x)))); sR = mix(sR,.08,pool); sN *= 1.0-pool; }
    sC = mix(c0, sC, sum); sN = mix(n0, sN, sum); sR = mix(r0, sR, sum);
  }
  float steep = ow*smoothstep(.93,.86,vG.y)*step(.4,vG.y); if (steep > .01) { vec3 c0 = sC; sC = vec3(0.0); lay(7.0, 4.7, 1.0, vec3(1.3,1.2,1.02), 1.0); sC = mix(c0, sC*(.5+.8*z3.r), steep); } // bare rock where the ground is too steep for anything else
`;
// Far from every wall and street the ground is earth, not old concrete, except in yards (white in the mask).
const WILD = `slab -= sett; vec3 my = texture2D(tM, muv + vec2(.5,0.)).rgb; float away = smoothstep(724.0,760.0,max(abs(vW.x),abs(vW.z))); vec4 fd = texture2D(tD, fuv); float wild = smoothstep(11.5,14.0,wallD+rag)*smoothstep(4.5,5.9,d)*(1.0-min(my.r,min(my.g,my.b)))*smoothstep(724.0,760.0,max(abs(vW.x),abs(vW.z))); float verge = away*step(.5,fd.a); walk *= 1.0-verge; wild = max(wild, verge);
  float bed = away*smoothstep(.4,.6,fld.a)*smoothstep(.55-aa,.55+aa,d); walk *= 1.0-bed; slab *= 1.0-bed; sett *= 1.0-bed; path *= 1.0-bed; grass = mix(grass, smoothstep(.44,.56,z2.g*.6+z3.r*.4), bed); wild = max(wild, bed); dirt = max(dirt, wild);` // dividers of avenues are planted, and a motorway has no pavement;
// `paving_stones` are small flat setts worn smooth; only `sett` keeps the big rounded ones.
const PAVERS = `float pv = step(.5, texture2D(tD, fuv).b)*smoothstep(724.0,760.0,max(abs(vW.x),abs(vW.z))); lay(1.0, 2.1, cob*(1.0-pv), vec3(.46,.50,.58), 1.2); lay(1.0, 1.0, cob*pv, vec3(.46,.49,.53), .3); sC = mix(sC, vec3(.150,.149,.144)+(sC-vec3(.12))*.30, cob*pv);`;
let src = null; const spare = [];
const swap = (s, list) => { for (const [a, b] of list) { if (!s.includes(a)) console.warn('ground.js changed, the wide city misses:', a); s = s.replace(a, () => b); } return s; };

/** Finds downtown's materials in the finished scene. Returns its field, so that kerbs can meet at the seam. */
export function borrow(scene) {
  const get = (n) => { let m = null; scene.traverse((o) => { if (!m && o.name === n && o.material?.onBeforeCompile) m = o.material; }); return m; }, top = get('pavement'), road = get('road'), marks = get('markings');
  const s = { uniforms: {}, vertexShader: '', fragmentShader: '' }; top.onBeforeCompile(s); const u = s.uniforms, r = u.uRot.value, px = u.tF.value.image.data;
  src = { top, road, marks }; spare.length = 0; return { turn: Math.atan2(r.y, r.x), core: px?.length ? { d: (k) => THREE.DataUtils.fromHalfFloat(px[k * 4]) } : null };
}
export const marksMaterial = () => src.marks;

function material(kind, u) {
  const from = src[kind], m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  m.onBeforeCompile = (s, r) => {
    from.onBeforeCompile(s, r); Object.assign(s.uniforms, u);
    s.fragmentShader = swap(s.fragmentShader, [['uniform float uUrban;', 'uniform float uUrban; uniform vec2 uO;'],
      ['(vW.xz + 720.0)/1441.5', `(vW.xz - uO + ${(PAD * CELL).toFixed(1)})/${(T * CELL).toFixed(1)}`], [(0.5 / 961).toFixed(8), (0.5 / T).toFixed(8)],
      ['vec4(sN.x,1.0,sN.y,0.0)', 'vec4(normalize(vG)+vec3(sN.x,0.0,sN.y),0.0)'],
      ...(kind === 'road' ? [['wet = smoothstep(.640,.665,dip);', 'float lie = smoothstep(.9975,.9996,normalize(vG).y); float away = smoothstep(724.0,760.0,max(abs(vW.x),abs(vW.z))); lie *= 1.0-away; wet = lie*smoothstep(.640,.665,dip); damp *= (.4+.6*lie)*(1.0-.92*away);'], ['lay(1.0, 2.1, cob, vec3(.46,.50,.58), 1.2);', PAVERS]] // water runs off slopes, and only downtown it has just rained
        : [['texture2D(tM, (vW.xz+720.0)/1440.0)', 'texture2D(tM, muv)'], ['step(max(abs(vW.x),abs(vW.z)),720.0)', '1.0'], ['vec3 mk =', `vec2 muv = (vW.xz-uO+${EDGE.toFixed(1)})/${(240 + 2 * EDGE).toFixed(1)}*vec2(.5,1.); vec3 mk =`],
          ['slab -= sett;', WILD], ['float red = smoothstep(.45,.55,fld.b)', 'float red = smoothstep(.45,.55,fld.b)*(1.0-away)'], ['edge *= 1.0-creep;', 'edge *= (1.0-creep)*(1.0-bed);'], ['mix(crumb,plot,dirt))', 'mix(crumb,plot,dirt))*(1.0-wild)'], ['float kb = 1.0-smoothstep(', EXTRA + '  float kb = 1.0-smoothstep('], ['smoothstep(-.11,-.03,vW.y)', 'smoothstep(0.,.73,vG.y*4.0)']])]);
    if (kind === 'top') s.fragmentShader = s.fragmentShader.replaceAll('vec2(.0006,0.)', 'vec2(.0035,0.)').replaceAll('vec2(0.,.0006)', 'vec2(0.,.0035)');
  };
  m.customProgramCacheKey = () => 'wide ground ' + kind; if (kind === 'road') { m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 2; } return m;
}
/** Pictures and materials of one square. Used again for the next square, so that driving around allocates and compiles nothing. */
export function takeSlot() {
  const old = spare.pop(); if (old) return old; const tex = (data, w, h, type, filter) => { const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, type); t.magFilter = t.minFilter = filter; return t; };
  const o = { field: new Uint16Array(T * T * 4), dir: new Uint8Array(N * N * 4), dirT: new Uint8Array(T * T * 4), mask: new Uint8Array(HALF * 2 * HALF * 4), origin: new THREE.Vector2() };
  o.tF = tex(o.field, T, T, THREE.HalfFloatType, THREE.LinearFilter); o.tD = tex(o.dirT, T, T, THREE.UnsignedByteType, THREE.NearestFilter); o.tM = tex(o.mask, HALF * 2, HALF, THREE.UnsignedByteType, THREE.LinearFilter);
  const u = { tF: { value: o.tF }, tD: { value: o.tD }, tM: { value: o.tM }, uO: { value: o.origin } }; o.top = material('top', u); o.road = material('road', u); return o;
}
export const giveSlot = (o) => { spare.push(o); };

/** Copies the finished numbers into the slot's pictures. */
export function* fill(o, f, t) {
  const h = THREE.DataUtils.toHalfFloat, a = M - PAD; o.origin.set(t.x, t.z);
  for (let j = 0, q = 0; j < T; j++) { for (let i = 0; i < T; i++, q += 4) { const k = (j + a) * N + i + a; o.field[q] = h(f.d[k]); o.field[q + 1] = h(f.wall[k]); o.field[q + 2] = h(f.kind[k] / 255); o.field[q + 3] = f.open[k] ? 15360 : 0; for (let c = 0; c < 4; c++) o.dirT[q + c] = o.dir[k * 4 + c]; } if (j % 40 === 39) yield; }
  o.tF.needsUpdate = o.tD.needsUpdate = o.tM.needsUpdate = true;
}

let cv = null;
const trace = (x, rings, close = true) => { x.beginPath(); for (const r of rings) { r.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); if (close) x.closePath(); } };
/** Paints what kind of ground lies where. Left half: downtown's colours (red paving, green lawn, blue earth). Right half: the kinds in EXTRA. */
export function* paint(o, t, segs, coast) {
  if (!cv) { cv = document.createElement('canvas'); cv.width = HALF * 2; cv.height = HALF; } const x = cv.getContext('2d', { willReadFrequently: true }), k = HALF / (240 + 2 * EDGE), side = (q) => { x.restore(); x.save(); x.beginPath(); x.rect(q * HALF, 0, HALF, HALF); x.clip(); x.translate(q * HALF, 0); x.scale(k, k); x.translate(EDGE - t.x, EDGE - t.z); x.lineJoin = x.lineCap = 'round'; };
  x.save(); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.fillRect(0, 0, HALF * 2, HALF); side(0);
  // The map has one 'yard' the size of the whole municipality; aprons come from the aeroway lines below.
  const A = t.areas.filter((a) => a.kind !== 'water' && a.kind !== 'apron' && !(a.kind === 'yard' && a.name === 'Beirut')), L = { plaza: '#f00', dirt: '#00f', cemetery: '#00f', grass: '#0f0', wood: '#0f0' }, X = { sand: '#f00', rock: '#0f0', pitch: '#00f', pool: '#ff0', yard: '#fff', parking: '#fff' };
  for (const a of A) { x.fillStyle = L[a.kind] || '#000'; trace(x, [a.pts, ...a.holes]); x.fill('evenodd'); if (a.kind === 'pool') { x.strokeStyle = '#f00'; x.lineWidth = 5; x.stroke(); } }
  const lines = t.things.filter((s) => s.line && s.kind.startsWith('aeroway:')), foot = new Set(segs.map((s) => s.owner).filter((r) => !r.drivable)); x.strokeStyle = '#f00'; x.lineWidth = 9; for (const a of t.areas) if (a.kind === 'water' && a.pts.length < 60) { trace(x, [a.pts, ...a.holes]); x.stroke(); }
  x.globalCompositeOperation = 'lighten'; x.strokeStyle = '#a00000'; for (const r of foot) { x.lineWidth = r.width; trace(x, [r.pts], false); x.stroke(); } x.globalCompositeOperation = 'source-over'; side(1);
  x.strokeStyle = '#f00'; x.lineWidth = 64; for (const s of coast) if (sandy((s.ax + s.bx) / 2, (s.az + s.bz) / 2)) { trace(x, [[[s.ax, s.az], [s.bx, s.bz]]], false); x.stroke(); } // the lower beach
  for (const a of A) { x.fillStyle = track(a) ? X.sand : X[a.kind] || '#000'; trace(x, [a.pts, ...a.holes]); x.fill('evenodd'); }
  for (const s of lines) if (/apron|helipad/.test(s.kind)) { x.fillStyle = '#0ff'; trace(x, [s.line]); x.fill(); } // closed outlines
  for (const s of lines) if (/taxiway|runway/.test(s.kind)) { x.lineCap = 'butt'; x.strokeStyle = '#f0f'; x.lineWidth = s.width || (/runway/.test(s.kind) ? 45 : 20); trace(x, [s.line], false); x.stroke(); }
  x.restore(); x.setTransform(1, 0, 0, 1, 0, 0); yield; o.mask.set(x.getImageData(0, 0, HALF * 2, HALF).data); yield;
  return (X0, Z0) => { const i = Math.max(0, Math.min(HALF - 1, Math.round((X0 - t.x + EDGE) * k))), j = Math.max(0, Math.min(HALF - 1, Math.round((Z0 - t.z + EDGE) * k))), q = (j * HALF * 2 + i) * 4; return o.mask[q] > 120 || o.mask[q + 1] > 120; };
}
