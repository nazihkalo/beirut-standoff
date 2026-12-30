// Streets, kerbs, pavements, squares, parks and water.
// Roads sit DIP metres below the pavement. One signed distance field (metres to the kerb, negative on the road) drives the
// geometry, the shading and heightAt(), so kerbs always follow the real outline of all roads together, junctions included.
import * as THREE from 'three';
import { hash, onRoad, WallGrid, WORLD_R } from './world.js';
import { v2 } from './kit.js';
import { EXTRA } from './places/beirut.js';
import { LITE, asset, handOver, once } from './device.js';
import { missing } from './grab.js';

export const DIP = 0.11;
const CELL = 1.5, N = 961, R = 720, CHUNK = 160, MASK = 2048, LAYERS = 8, PX = LITE ? 512 : 1024;
let F = null; // current field: { d: distance to kerb, wall: distance to the nearest wall }
let textures = null;

const bilinear = (a, x, z) => {
  const u = Math.min(N - 1.001, Math.max(0, (x + R) / CELL)), v = Math.min(N - 1.001, Math.max(0, (z + R) / CELL)), i = u | 0, j = v | 0, s = u - i, t = v - j, k = j * N + i;
  return (a[k] * (1 - s) + a[k + 1] * s) * (1 - t) + (a[k + N] * (1 - s) + a[k + N + 1] * s) * t;
};
/** Ground height under a point: 0 on pavements, -DIP on roads, with a short ramp over the kerb. */
export function heightAt(x, z) {
  if (!F || Math.abs(x) > R || Math.abs(z) > R) return 0;
  const k = Math.min(1, Math.max(0, 0.5 - bilinear(F.d, x, z) / 0.5)); return -DIP * k * k * (3 - 2 * k);
}

// ---------- textures ----------
function noiseTexture() { // four tiling noises of rising detail, one per channel
  const n = 256, px = new Uint8Array(n * n * 4), sm = (t) => t * t * (3 - 2 * t);
  [[6, 3], [16, 3], [32, 2], [64, 2]].forEach(([f0, oct], c) => {
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      let v = 0, amp = 0.6, sum = 0;
      for (let o = 0, f = f0; o < oct; o++, f *= 2, amp *= 0.5) {
        const u = x / n * f, w = y / n * f, i = u | 0, j = w | 0, a = sm(u - i), b = sm(w - j), h = (p, q) => hash((p % f) * 374761 + (q % f) * 668265 + c * 91 + o * 7919);
        v += amp * ((h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b); sum += amp;
      }
      px[(y * n + x) * 4 + c] = v / sum * 255;
    }
  });
  const t = new THREE.DataTexture(px, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
export const preload = once(async () => {
  const c = document.createElement('canvas'); c.width = c.height = PX; const x = c.getContext('2d', { willReadFrequently: true });
  const load = async (kind, flat, srgb) => {
    const all = new Uint8Array(PX * PX * 4 * LAYERS), imgs = await Promise.all(Array.from({ length: LAYERS }, (_, i) => new Promise((ok) => { const m = new Image(); m.onload = () => ok(m); m.onerror = () => { missing.add(kind + i); ok(null); }; m.src = asset(`./assets/ground/${kind}${i}.jpg`); })));
    imgs.forEach((m, i) => { if (m) x.drawImage(m, 0, 0, PX, PX); else { x.fillStyle = flat; x.fillRect(0, 0, PX, PX); } all.set(x.getImageData(0, 0, PX, PX).data, i * PX * PX * 4); });
    const t = new THREE.DataArrayTexture(all, PX, PX, LAYERS); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return handOver(t);
  };
  const [color, normal] = await Promise.all([load('c', '#777', true), load('n', '#8080c0', false)]);
  textures = { color, normal, noise: noiseTexture() };
});

// ---------- distance field ----------
function stamp(a, b, reach, f) { // visit grid nodes within `reach` of a segment
  const i0 = Math.max(0, Math.ceil((Math.min(a[0], b[0]) - reach + R) / CELL)), i1 = Math.min(N - 1, Math.floor((Math.max(a[0], b[0]) + reach + R) / CELL));
  const j0 = Math.max(0, Math.ceil((Math.min(a[1], b[1]) - reach + R) / CELL)), j1 = Math.min(N - 1, Math.floor((Math.max(a[1], b[1]) + reach + R) / CELL));
  const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const px = i * CELL - R - a[0], pz = j * CELL - R - a[1], t = Math.max(0, Math.min(1, (px * dx + pz * dz) / L)), ex = px - dx * t, ez = pz - dz * t, q = ex * ex + ez * ez;
    if (q < reach * reach) f(j * N + i, Math.sqrt(q));
  }
}
function canvasMask(size, paint) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#000'; x.fillRect(0, 0, size, size); x.scale(size / (2 * R), size / (2 * R)); x.translate(R, R); x.lineJoin = x.lineCap = 'round'; paint(x);
  return { c, x };
}
const trace = (x, rings, close = true) => { x.beginPath(); for (const r of rings) { r.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); if (close) x.closePath(); } };

function buildField(w, cobbled, mask, turn) {
  const n = N * N, d = new Float32Array(n).fill(6), wall = new Float32Array(n).fill(14), main = new Float32Array(n).fill(9), lot = new Float32Array(n).fill(9), tarD = new Float32Array(n).fill(6), setD = new Float32Array(n).fill(6), mid = new Float32Array(n).fill(9), kind = new Uint8Array(n * 2), near = new Float32Array(n).fill(45), dir = new Uint8Array(n * 4);
  const main4 = turn * 4; for (let k = 0; k < n; k++) { dir[k * 4] = 127.5 + 127 * Math.cos(turn); dir[k * 4 + 1] = 127.5 + 127 * Math.sin(turn); }
  for (const s of w.walls.segs) if (Math.abs(s.ax) < R + 14 && Math.abs(s.az) < R + 14) stamp([s.ax, s.az], [s.bx, s.bz], 14, (k, q) => { if (q < wall[k]) wall[k] = q; });
  const small = mask.x.getImageData(0, 0, MASK, MASK).data, green = (k) => { const X = Math.min(MASK - 1, Math.round((k % N) * CELL / (2 * R) * MASK)), Y = Math.min(MASK - 1, Math.round(Math.floor(k / N) * CELL / (2 * R) * MASK)), o = (Y * MASK + X) * 4; return small[o] > 120 || small[o + 1] > 120; };
  for (const r of w.roads) if (r.drivable) for (let i = 1; i < r.pts.length; i++) {
    const h = r.width / 2, sv = r.kind === 'service', cob = cobbled(r), X = r.pts[i][0] - r.pts[i - 1][0], Z = r.pts[i][1] - r.pts[i - 1][1];
    if (!sv && Math.hypot(X, Z) > 1) { // paving turns with the nearest street; right angles look the same, so only the angle within 90 degrees counts
      let a = Math.atan2(Z, X) * 4 - main4; a = Math.atan2(Math.sin(a), Math.cos(a)) / 4; a = Math.abs(a) < 0.03 ? turn : turn + a; const c = 127.5 + 127 * Math.cos(a), q0 = 127.5 + 127 * Math.sin(a);
      stamp(r.pts[i - 1], r.pts[i], 40, (k, q) => { if (q - h < near[k]) { near[k] = q - h; dir[k * 4] = c; dir[k * 4 + 1] = q0; } });
    }
    stamp(r.pts[i - 1], r.pts[i], h + 9, (k, q) => {
      const e = q - h, own = cob ? setD : tarD; if (e < own[k]) own[k] = e; if (q < mid[k]) mid[k] = q;
      if (e < d[k]) d[k] = e; if (!sv && e < main[k]) main[k] = e; if (sv && e - 5.4 < lot[k]) lot[k] = e - 5.4;
    });
  }
  // Streets tight against walls still leave a narrow pavement, as long as a car lane remains.
  for (let k = 0; k < n; k++) if (d[k] < 1) d[k] = Math.max(d[k], Math.min(1.5 - wall[k], mid[k] - 2.4));
  // Service lanes in the open are car parks: widen them into bays, but keep clear of walls, streets and lawns.
  for (let k = 0; k < n; k++) if (lot[k] < 9) { const e = Math.max(lot[k], 3.6 - wall[k], 2.6 - main[k], green(k) ? 3 : -9); if (lot[k] < 0.5 && main[k] > 1.5) kind[k * 2 + 1] = 255; if (e < d[k]) d[k] = e; }
  for (let k = 0; k < n; k++) kind[k * 2] = 255 * Math.min(1, Math.max(0, 0.5 + (tarD[k] - Math.max(0, setD[k])) * 0.25)); // asphalt wins where both meet
  // Pavement must be about 2 m wide somewhere near: thin slivers and needle points become road. Strips along walls stay.
  const trim = (T, D) => {
    const cut = [];
    for (let j = 4; j < N - 4; j++) for (let i = 4; i < N - 4; i++) {
      const k = j * N + i; if (D[k] <= -0.3 || D[k] >= T || wall[k] < 2.4) continue; let keep = false;
      for (let b = -2; b <= 2 && !keep; b++) for (let a = -2; a <= 2; a++) if (a * a + b * b <= 3.2 && D[k + b * N + a] >= T) { keep = true; break; }
      if (!keep) cut.push(k);
    }
    for (const k of cut) D[k] = Math.min(-0.5, -Math.abs(D[k]));
  };
  trim(1, d);
  // A light blur rounds the corners; straight kerbs do not move.
  const t = new Float32Array(n);
  for (let p = 0; p < 5; p++) {
    if (p === 4) trim(0.6, d);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i; t[k] = (d[k - (i > 0)] + 2 * d[k] + d[k + (i < N - 1)]) / 4; }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i; d[k] = (t[k - (j > 0 ? N : 0)] + 2 * t[k] + t[k + (j < N - 1 ? N : 0)]) / 4; }
  }
  const px = new Float32Array(n * 4);
  for (let k = 0; k < n; k++) { px[k * 4] = d[k]; px[k * 4 + 1] = wall[k]; px[k * 4 + 2] = kind[k * 2] / 255; px[k * 4 + 3] = kind[k * 2 + 1] / 255; }
  const half = new Uint16Array(px.length); for (let i = 0; i < px.length; i++) half[i] = THREE.DataUtils.toHalfFloat(px[i]);
  const tex = new THREE.DataTexture(half, N, N, THREE.RGBAFormat, THREE.HalfFloatType); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  const dt = new THREE.DataTexture(dir, N, N); dt.magFilter = dt.minFilter = THREE.NearestFilter; dt.needsUpdate = true;
  return { d, wall, kind, tex, dir: dt };
}

// ---------- surface shader ----------
const HEAD = /* glsl */`
uniform sampler2DArray tC, tN; uniform sampler2D tF, tD, tM, tZ; uniform vec2 uRot; uniform float uUrban; varying vec3 vW, vG;
vec2 P, gX, gY, uR; vec3 sC, sN; float sR, wet = 0.0;
vec2 rot(vec2 p){ return vec2(p.x*uR.x+p.y*uR.y, p.y*uR.x-p.x*uR.y); }
void frame(vec2 r){ uR = r; P = rot(vW.xz); gX = rot(dFdx(vW.xz)); gY = rot(dFdy(vW.xz)); }
void lay(float L, float size, float w, vec3 tint, float bump){
  if (w < 0.004) return; vec2 u = P/size;
  sC += w*tint*textureGrad(tC, vec3(u,L), gX/size, gY/size).rgb;
  vec3 q = textureGrad(tN, vec3(u,L), gX/size, gY/size).rgb; vec2 b = vec2(q.r*2.0-1.0, 1.0-q.g*2.0)*bump*w; sN.xy += vec2(b.x*uR.x-b.y*uR.y, b.y*uR.x+b.x*uR.y); sR += w*q.b;
}
float h21(vec2 p){ p = fract(p*vec2(.1031,.1030)); p += dot(p, p.yx+33.33); return fract((p.x+p.y)*p.x); }
`;
const COMMON = /* glsl */`
  frame(uRot); sC = sN = vec3(0.0); sR = 0.0;
  vec2 fuv = (vW.xz + ${R.toFixed(1)})/${(CELL * N).toFixed(1)} + ${(0.5 / N).toFixed(8)}; vec4 fld = texture2D(tF, fuv); float d = fld.r, wallD = fld.g;
  vec4 z1 = texture2D(tZ, P/173.0), z2 = texture2D(tZ, P/31.0+.37), z3 = texture2D(tZ, P/7.3+.11); float aa = fwidth(d)+.01; vec2 street = normalize(texture2D(tD, fuv).rg*2.0-1.0);
`;
const ROAD_SURF = COMMON + /* glsl */`
  float cob = smoothstep(.4,.6,fld.b), lot = fld.a, e = -d, old = smoothstep(.42,.62,z1.r*.6+z2.r*.4);
  float mixA = smoothstep(.5,.68,z2.g*.6+z1.g*.4);
  lay(0.0, 3.4, (1.0-cob)*mixA, vec3(.98,1.0,1.1), 1.0); lay(7.0, 5.3, (1.0-cob)*(1.0-mixA), vec3(.55,.56,.57), 1.0);
  frame(street); lay(1.0, 2.1, cob, vec3(.46,.50,.58), 1.2); frame(uRot);
  float A = 1.0-cob;
  sC *= mix(1.0, mix(.80,1.35,old), A) * (.62+.48*z2.b) * (.8+.4*z1.b);
  sC *= mix(vec3(1.0), vec3(1.04,1.0,1.02), A); // measured against street photos: neutral mid grey, as in the rest of the city
  // repaired trenches and patches with a tar seam
  vec2 g = P/vec2(9.0,5.5), id = floor(g), f = fract(g); float h = h21(id+3.0);
  if (h > .80) { vec2 c = vec2(.5)+.12*(vec2(h21(id+7.0),h21(id+9.0))-.5), s = vec2(.16+.2*h21(id+1.0),.14+.24*h21(id+2.0)); vec2 q = (abs(f-c)-s)*vec2(9.0,5.5); float b = max(q.x,q.y)+(z3.g-.5)*.16;
    float in_ = A*(1.0-smoothstep(-.02,.03,b)), seam = A*(1.0-smoothstep(.02,.07,abs(b))); sC *= mix(1.0, h>.9?.62:1.28, in_); sC *= 1.0-.55*seam; sR = mix(sR,.7,seam); }
  // cracks where the surface is old
  float ck = abs(z2.a-.5)+.6*abs(z3.b-.5)*.25; float crack = A*old*(1.0-smoothstep(.006,.02+aa*.04,ck))*smoothstep(.45,.6,z1.g); sC *= 1.0-.6*crack;
  // polished, darker wheel tracks measured from the kerb, oil down the lane middle
  float lane = mod(e-.35, 3.3), tr = exp(-pow((lane-.75)/.33,2.0))+exp(-pow((lane-2.35)/.33,2.0)); tr *= A*(1.0-lot)*smoothstep(.3,.9,e)*(.4+.9*z2.b);
  sC *= 1.0-.26*tr; sR -= .13*tr;
  float oil = A*exp(-pow((lane-1.55)/.3,2.0))*smoothstep(.5,.75,z2.a)*.4 + lot*smoothstep(.66,.82,z3.r)*.45; sC *= 1.0-oil*.6; sR -= oil*.25;
  // gutter: grit and damp against the kerb
  float gut = 1.0-smoothstep(.0,.55,e+(z3.g-.5)*.35); sC = mix(sC, vec3(.115,.10,.08)*(.7+.6*z3.b), gut*.6); sC *= mix(.62,1.0,smoothstep(0.0,.28,e));
  sC = mix(sC, sC*vec3(1.14,1.10,1.02)+.006, smoothstep(.5,.75,z1.a)*.5);
  // it rained this morning: water stands along the kerbs and in the worn tracks, with damp asphalt around it
  float dip = z2.a*.50+z3.a*.26+z1.b*.24 + .10*exp(-pow((e-.45)/.5,2.0)) + .035*tr - .05*cob, dry = smoothstep(430., 690., max(abs(vW.x), abs(vW.z))), damp = smoothstep(.54,.66,dip)*(1.0-dry); wet = smoothstep(.640,.665,dip)*(1.0-smoothstep(.35,.65,dry+z3.a*.3-.15)); // the rest of the city has dried: no hard line where downtown ends
  sC *= 1.0-.36*damp-.24*wet; sR = mix(sR, .50, damp*.75); sR = mix(sR, .05, wet); sN *= 1.0-.97*wet;
`;
const TOP_SURF = COMMON + /* glsl */`
  vec3 mk = texture2D(tM, (vW.xz+${R.toFixed(1)})/${(2 * R).toFixed(1)}).rgb; float inside = step(max(abs(vW.x),abs(vW.z)),${R.toFixed(1)}); mk *= inside; d = mix(6.0,d,inside); wallD = mix(14.0,wallD,inside);
  vec4 z4 = texture2D(tZ, P/2.3+.21), z5 = texture2D(tZ, P/.61+.43); float rag = (z4.g-.5)*.9+(z5.b-.5)*.35; // breaks up every natural edge
  float wb = (z3.g-.5)*2.4+(z2.g-.5)*4.0+rag*1.6, ma = fwidth(mk.g)+.02, mr = fwidth(mk.r)+.02;
  float walk = (1.0-smoothstep(2.55-aa,2.55+aa,d)) * uUrban + (1.0-uUrban)*(1.0-smoothstep(1.7,1.75,d));
  float slab = smoothstep(.8-mr,.8+mr,mk.r)*(1.0-walk), path = smoothstep(.45-mr,.45+mr,mk.r)*(1.0-walk)-slab;
  float grass = smoothstep(.5-ma,.5+ma,mk.g)*(1.0-walk)*(1.0-slab-path), dirt = smoothstep(.45,.55,mk.b+rag*.3*step(.02,mk.b)), sett = slab*smoothstep(.45,.55,mk.b); slab -= sett;
  float rest = max(0.0,(1.0-walk)*(1.0-grass)*(1.0-slab-sett-path)), paved = rest*uUrban*(1.0-dirt)*(1.0-smoothstep(11.0,11.5,wallD+wb*.6)), open = rest-paved;
  // bare city ground is mostly old concrete; earth shows on building plots and where the concrete has gone
  float n1 = z2.g*.55+z1.g*.45, crumb = smoothstep(-.02,.03, n1-.635+rag*.14+(z5.g-.5)*.05), plot = smoothstep(-.02,.03, n1-.50+rag*.16+(z5.g-.5)*.06), yard = open*uUrban*(1.0-mix(crumb,plot,dirt)); open -= yard;
  float red = smoothstep(.45,.55,fld.b), camD = length(vW-cameraPosition);
  // earth creeps over the back of pavements that border bare plots
  float creep = walk*uUrban*dirt*smoothstep(-.12,.10,d-2.42+rag*1.1); walk -= creep; open += creep;
  frame(street);
  lay(3.0, 1.9, walk*red, vec3(.80,1.75,2.15), 1.0);
  lay(4.0, 2.6, walk*(1.0-red)+paved+path, vec3(1.10,1.31,1.52), 1.0);
  lay(2.0, 3.2, slab, vec3(1.75,2.25,3.1), 1.0); lay(1.0, 2.1, sett, vec3(.62,.66,.72), 1.0);
  if (yard > .003) { // poured concrete in 6 m panels, some patched, joints dark, weeds in them
    lay(7.0, 3.3, yard, vec3(1.0,1.06,1.10), .8);
    vec2 g = P/6.0, id = floor(g), f = (.5-abs(fract(g)-.5))*6.0; float h = h21(id+5.0), j = min(f.x,f.y)+(z5.g-.5)*.05, ja = fwidth(P.x)+fwidth(P.y);
    sC *= mix(1.0, (.82+.34*h)*(h>.86?.62:1.0), yard); sC *= 1.0-yard*.55*(1.0-smoothstep(.015,.04+ja*.5,j))*(1.0-smoothstep(.2,.8,ja));
    float ck = abs(z2.a-.5)+.15*abs(z3.b-.5), cr = (1.0-smoothstep(.005,.018+aa*.04,ck))*smoothstep(.45,.6,z1.r); sC *= 1.0-.5*yard*cr;
    sC = mix(sC, vec3(.10,.115,.045)*(.6+.8*z5.g), yard*.8*smoothstep(.52,.62,z4.g*.6+z3.b*.4)*(1.0-smoothstep(.02,.10,j+(z5.r-.5)*.1)));
    sC *= 1.0-yard*.30*smoothstep(.55,.72,z3.r*.6+z4.a*.4); sR = mix(sR,.8,yard);
  }
  frame(uRot);
  if (open > .003) { // trodden earth, loose stones and dry grass, each with a ragged border
    float n2 = z2.a*.5+z3.r*.5, rim = 1.0-smoothstep(2.6,5.0,d+rag*2.0);
    // two families of wandering vehicle tracks
    vec2 w1 = vec2(P.x+7.0*sin(P.y/21.0)+2.5*sin(P.y/8.3), P.y+6.0*sin(P.x/26.0+1.0)+2.0*sin(P.x/9.1)); vec2 tk = abs(abs(mod(w1+vec2(11.0,29.0),vec2(41.0,57.0))-vec2(20.5,28.5))-.78);
    float tm = min(tk.x,tk.y), rut = (1.0-smoothstep(.10,.26+rag*.12,tm))*smoothstep(.36,.52,z2.r+.2*z3.g)*uUrban, worn = (1.0-smoothstep(.7,2.0,tm))*uUrban;
    float gr = smoothstep(-.05,.07, z2.g*.5+z1.g*.2+z3.a*.3-mix(.36,.545,uUrban)+rag*.22+(z5.g-.5)*.16+rim*.11-worn*.12);
    float stones = (1.0-gr)*smoothstep(-.06,.08, n2-.52+rag*.20+(z5.r-.5)*.2), soil = 1.0-gr-stones, straw = smoothstep(.35,.65,z3.g*.5+z2.b*.5)*uUrban;
    lay(5.0, 3.1, open*soil, vec3(1.02,1.0,1.04), 1.0);
    lay(5.0, 1.15, open*stones*.55, vec3(1.25,1.22,1.30), 2.2); lay(0.0, .85, open*stones*.45, vec3(3.0,2.75,2.5), 1.8);
    lay(6.0, 1.35, open*gr, mix(vec3(.36,.62,.40),vec3(.66,.80,.74),straw), 2.4);
    sC *= mix(vec3(1.0), vec3(.90,.88,.85)*(.62+.76*z4.b)*(.80+.40*z5.a), .85*open);
    sC *= 1.0-open*gr*.38*smoothstep(.45,.62,z5.g)*(1.0-smoothstep(15.0,45.0,camD)); // gaps between blades
    float lum = dot(sC,vec3(.3,.55,.15)); sC = mix(sC, vec3(1.08,1.0,.88)*lum, uUrban*open*mix(.62,.3,gr)); // city dust is grey
    sC = mix(sC, mix(vec3(.205,.19,.165),vec3(.125,.13,.075),gr)*(.8+.4*z3.b), open*uUrban*.65*smoothstep(35.0,140.0,camD)); // no repeating grain far away
    // stones scattered in the near field, each with a lit and a shaded side
    vec2 cp = P/.19, ci = floor(cp), cf = fract(cp)-.5; float ch = h21(ci), cs = step(.90-.12*stones,ch)*(1.0-smoothstep(9.0,20.0,camD))*open*(1.0-gr*.8);
    vec2 cq = cf-(vec2(h21(ci+3.1),h21(ci+7.7))-.5)*.5; float cr = .12+.16*h21(ci+5.3), cl = length(cq*vec2(1.0,1.0+.6*h21(ci+1.7))), peb = cs*(1.0-smoothstep(cr*.8,cr,cl)), csh = cs*(1.0-smoothstep(cr*.9,cr*1.7,length(cq-vec2(.05,-.05))));
    sC *= 1.0-.45*csh*(1.0-peb); sC = mix(sC, vec3(.40,.37,.32)*(.55+.8*h21(ci+9.0)), peb*.9); sN.xy += peb*cq/cr*.9;
    float tread = .5+.5*sin((tk.x<tk.y?P.y:P.x)*38.0); sC *= 1.0-open*rut*(.42+.22*tread*(1.0-smoothstep(4.0,14.0,camD)));
    // puddle stains: damp middle, pale dried rim
    float pd = z2.a*.6+z3.a*.4+rag*.05-gr*.1, puddle = open*uUrban*smoothstep(.62,.66,pd+rut*.05), pr = open*uUrban*smoothstep(.585,.62,pd)*(1.0-puddle); sC *= 1.0-.42*puddle; sC = mix(sC, vec3(.40,.35,.27), pr*.28); sR = mix(sR,.42,puddle); sN *= 1.0-.75*puddle;
    // gentle bumps in the ground itself
    float e0 = z3.g+.35*z4.g; vec2 rel = vec2(texture2D(tZ,(P+vec2(.12,0.))/7.3+.11).g+.35*texture2D(tZ,(P+vec2(.12,0.))/2.3+.21).g, texture2D(tZ,(P+vec2(0.,.12))/7.3+.11).g+.35*texture2D(tZ,(P+vec2(0.,.12))/2.3+.21).g)-e0; rel = clamp(rel*3.2,-.35,.35)*open*(1.0-puddle); sN.xy -= vec2(rel.x*uR.x-rel.y*uR.y, rel.y*uR.x+rel.x*uR.y);
  }
  lay(6.0, 2.3, grass, mix(vec3(.40,.80,.50),vec3(.42,.58,.42),z2.r), 1.4);
  sC *= (.84+.32*z2.b)*(.82+.36*z1.r);
  // stains on paving, dirt gathering where walls meet the ground, stone edging round lawns
  float hard = walk+paved+slab+sett+path; sC *= 1.0-hard*(.13*smoothstep(.5,.8,z3.r)+.14*smoothstep(.45,.75,z1.a));
  sC *= mix(1.0,mix(.55,1.0,smoothstep(0.0,1.1,wallD+(z3.g-.5)*.4)),uUrban);
  // every change of paving gets a flush stone band
  float gm = mk.g*(1.0-smoothstep(.4,.5,mk.r)), redge = fwidth(mk.r)/(length(gX)+length(gY)+1e-5);
  float edge = smoothstep(2.55,2.56,d)*max(max(smoothstep(.12,.16,gm)*(1.0-smoothstep(.5,.54,gm)), smoothstep(.68,.71,mk.r)*(1.0-smoothstep(.9,.93,mk.r))*step(.02,redge)), smoothstep(.2,.24,mk.b)*(1.0-smoothstep(.72,.76,mk.b))*step(.8,mk.r))*uUrban;
  edge = max(edge, uUrban*(1.0-dirt*(1.0-step(.4,mk.r)))*(1.0-smoothstep(.13,.13+aa,abs(d-2.68)))); edge *= 1.0-creep;
  // kerb stones along the road
  float kb = 1.0-smoothstep(.30-aa,.30+aa,d); vec3 stone = vec3(.37,.35,.31)*(.72+.5*z3.b)*(.8+.4*z2.b);
  float side = 1.0-smoothstep(.4,.6,vG.y); 
  sC = mix(sC, stone, max(max(kb,edge),side)); sN *= 1.0-.8*max(kb,edge); sR = mix(sR,.82,max(kb,edge));
  sC *= 1.0-.5*(1.0-smoothstep(.0,.03+aa,abs(d-.31)))*(1.0-side);
  if (max(kb,side) > .01) { // joints every metre; some stretches carry worn black and white paint
    vec2 gd = vec2(texture2D(tF,fuv+vec2(.0006,0.)).r-texture2D(tF,fuv-vec2(.0006,0.)).r, texture2D(tF,fuv+vec2(0.,.0006)).r-texture2D(tF,fuv-vec2(0.,.0006)).r), tg = rot(vec2(-gd.y,gd.x));
    float al = abs(tg.x)>abs(tg.y)?P.x:P.y, fa = fwidth(al)+.004, m = max(kb,side); if (fa > .5) fa = .5;
    float firm = smoothstep(.70,.88,length(gd)/1.73); /* off at tips, where the field folds */ float jt = firm*(1.0-smoothstep(.006,.006+fa,abs(fract(al+.5)-.5)))*(1.0-smoothstep(.03,.12,fa)); sC *= 1.0-.6*jt*m;
    float pt = firm*m*(1.0-red)*uUrban*smoothstep(.55,.59,z1.a)*(1.0-.85*smoothstep(.5,.66,z3.a*.5+z3.r*.5)); vec3 bw = mix(vec3(.05), vec3(.52,.51,.47), smoothstep(-fa,fa,abs(fract(al*.5)-.5)-.25)); sC = mix(sC, bw, pt*(1.0-smoothstep(.2,.5,fa)));
    sC *= mix(1.0, mix(.45,1.0,smoothstep(-.11,-.03,vW.y)), side); sN *= 1.0-side;
  }
`;
function surface(field, mask, turn, urban, body) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tC: { value: textures.color }, tN: { value: textures.normal }, tZ: { value: textures.noise }, tF: { value: field.tex }, tD: { value: field.dir }, tM: { value: mask }, uRot: { value: new THREE.Vector2(Math.cos(turn), Math.sin(turn)) }, uUrban: { value: urban ? 1 : 0 } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW, vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position; vG = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD)
      .replace('#include <map_fragment>', body + '\ndiffuseColor.rgb = max(sC, vec3(.004));')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(clamp(sR, .28, 1.0), .05, wet);')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a = 1.0 - wet;') // tells render.js where to look for reflections
      .replace('#include <normal_fragment_maps>', 'if (vG.y > .5) { normal = normalize((viewMatrix*vec4(sN.x,1.0,sN.y,0.0)).xyz); }');
  };
  m.customProgramCacheKey = () => 'ground' + body.length;
  return m;
}

// ---------- pavement and kerb geometry ----------
function pavement(scene, field, mat) {
  const D = field.d, at = (i) => i * CELL - R;
  for (let cj = 0; cj < N - 1; cj += CHUNK) for (let ci = 0; ci < N - 1; ci += CHUNK) {
    const p = [], nn = [], tri = (a, b, c) => { p.push(a[0], 0, a[1], b[0], 0, b[1], c[0], 0, c[1]); for (let k = 0; k < 3; k++) nn.push(0, 1, 0); };
    const rect = (x0, z0, x1, z1) => { tri([x0, z0], [x0, z1], [x1, z1]); tri([x0, z0], [x1, z1], [x1, z0]); };
    let runs = new Map(); // spans of whole cells, grown downwards while the next row matches
    const flush = (r) => rect(at(r.i0), at(r.j0), at(r.i1), at(r.j1));
    for (let j = cj; j < cj + CHUNK; j++) {
      const next = new Map(); let start = -1;
      const close = (i) => { if (start < 0) return; const key = start + '_' + i, r = runs.get(key); if (r) { r.j1 = j + 1; runs.delete(key); next.set(key, r); } else next.set(key, { i0: start, i1: i, j0: j, j1: j + 1 }); start = -1; };
      for (let i = ci; i < ci + CHUNK; i++) {
        const k = j * N + i, v = [D[k], D[k + N], D[k + N + 1], D[k + 1]], up = v.filter((q) => q > 0).length;
        if (up === 4) { if (start < 0) start = i; continue; }
        close(i); if (!up) continue;
        const c = [[at(i), at(j)], [at(i), at(j + 1)], [at(i + 1), at(j + 1)], [at(i + 1), at(j)]], poly = [], cut = [];
        for (let q = 0; q < 4; q++) {
          const r = (q + 1) % 4; if (v[q] > 0) poly.push(c[q]);
          if ((v[q] > 0) !== (v[r] > 0)) { const t = v[q] / (v[q] - v[r]), e = [c[q][0] + (c[r][0] - c[q][0]) * t, c[q][1] + (c[r][1] - c[q][1]) * t]; poly.push(e); cut.push([e, v[q] > 0]); }
        }
        for (let q = 2; q < poly.length; q++) tri(poly[0], poly[q - 1], poly[q]);
        for (let q = 0; q < cut.length; q++) if (cut[q][1]) { // leaving the pavement here, back on it at the next cut
          const a = cut[q][0], b = cut[(q + 1) % cut.length][0], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 1e-4) continue;
          p.push(a[0], 0, a[1], a[0], -DIP, a[1], b[0], -DIP, b[1], a[0], 0, a[1], b[0], -DIP, b[1], b[0], 0, b[1]);
          const g = (x, z) => { const X = bilinear(D, x + 0.7, z) - bilinear(D, x - 0.7, z), Z = bilinear(D, x, z + 0.7) - bilinear(D, x, z - 0.7), l = Math.hypot(X, Z) || 1; return [-X / l, 0, -Z / l]; }, A = g(...a), B = g(...b);
          nn.push(...A, ...A, ...B, ...A, ...B, ...B);
        }
      }
      close(ci + CHUNK); for (const r of runs.values()) flush(r); runs = next;
    }
    for (const r of runs.values()) flush(r);
    if (!p.length) continue;
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3));
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.name = 'pavement'; scene.add(m);
  }
}
function plane(x0, z0, x1, z1, y) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([x0, y, z0, x0, y, z1, x1, y, z1, x0, y, z0, x1, y, z1, x1, y, z0], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); return g;
}

// ---------- painted markings, manholes, drains ----------
function atlas() { // 4x2 tiles of 256 px: paint, straight arrow, turn arrow, manhole / drain, square cover, stain, -
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'), T = (i, f) => { x.save(); x.translate((i % 4) * 256, (i >> 2) * 256); f(); x.restore(); };
  x.fillStyle = '#fff'; T(0, () => x.fillRect(0, 0, 256, 256));
  T(1, () => { x.beginPath(); for (const p of [[128, 8], [190, 110], [146, 110], [146, 248], [110, 248], [110, 110], [66, 110]]) x.lineTo(...p); x.fill(); });
  T(2, () => { x.beginPath(); for (const p of [[250, 90], [170, 20], [170, 68], [90, 68], [90, 248], [126, 248], [126, 112], [170, 112], [170, 160]]) x.lineTo(...p); x.fill(); });
  T(3, () => { x.fillStyle = '#4b4842'; x.beginPath(); x.arc(128, 128, 122, 0, 7); x.fill(); x.fillStyle = '#26241f'; x.beginPath(); x.arc(128, 128, 104, 0, 7); x.fill(); x.save(); x.clip(); x.fillStyle = '#4d463c'; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) if ((i + j) % 2) x.fillRect(i * 16 + 2, j * 16 + 2, 12, 12); x.restore(); });
  T(4, () => { x.fillStyle = '#3a3833'; x.fillRect(6, 6, 244, 244); x.fillStyle = '#080807'; for (let i = 0; i < 9; i++) x.fillRect(22 + i * 24, 24, 13, 208); });
  T(5, () => { x.fillStyle = '#5a564e'; x.fillRect(6, 6, 244, 244); x.fillStyle = '#3f3b35'; x.fillRect(20, 20, 216, 216); x.fillStyle = '#504a41'; for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) x.fillRect(26 + i * 21, 26 + j * 21, 9, 15); });
  T(6, () => { const g = x.createRadialGradient(128, 128, 10, 128, 128, 120); g.addColorStop(0, 'rgba(10,9,8,.75)'); g.addColorStop(0.5, 'rgba(12,11,10,.4)'); g.addColorStop(1, 'rgba(12,11,10,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); });
  T(7, () => { x.fillStyle = '#b9b0a0'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#a99c84'; x.fillRect(0, 0, 256, 140); for (let i = 0; i < 24; i++) for (let j = 0; j < 9; j++) { x.fillStyle = '#6f6551'; x.beginPath(); x.arc(i * 10.7 + 6, j * 15 + 11, 4.2, 0, 7); x.fill(); x.fillStyle = '#d0c4a8'; x.beginPath(); x.arc(i * 10.7 + 5, j * 15 + 9.5, 3.2, 0, 7); x.fill(); } x.fillStyle = '#6b6457'; x.fillRect(0, 138, 256, 4); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function decals(scene, w, field, cobbled) {
  const p = [], uv = [], col = [], WHITE = [0.62, 0.61, 0.57], YELLOW = [0.66, 0.47, 0.1], METAL = [1, 1, 1], sd = (x, z) => bilinear(field.d, x, z);
  /** Quad centred at c, `a` along (ux, uz), `b` across. */
  const quad = (cx, cz, ux, uz, a, b, tile, c = WHITE, y = -DIP) => {
    const ax = ux * a / 2, az = uz * a / 2, bx = -uz * b / 2, bz = ux * b / 2, u0 = (tile % 4) / 4 + 0.004, u1 = u0 + 0.242, v1 = 1 - (tile >> 2) / 2 - 0.006, v0 = v1 - 0.488;
    const A = [cx + ax - bx, cz + az - bz, u0, v1], B = [cx + ax + bx, cz + az + bz, u1, v1], C = [cx - ax + bx, cz - az + bz, u1, v0], D = [cx - ax - bx, cz - az - bz, u0, v0];
    for (const q of [A, C, B, A, D, C]) { p.push(q[0], y + 0.004, q[1]); uv.push(q[2], q[3]); col.push(...c); }
  };
  const idx = new WallGrid(); for (const r of w.roads) if (r.drivable) for (let i = 1; i < r.pts.length; i++) idx.add(r.pts[i - 1], r.pts[i], r.width / 2, r);
  const crossed = (x, z, ux, uz, own, pad) => { // is another road, not in line with this one, under this point?
    for (const s of idx.near(x - 9, z - 9, x + 9, z + 9)) {
      if (s.owner === own) continue; const dx = s.bx - s.ax, dz = s.bz - s.az, L = Math.hypot(dx, dz) || 1; if (Math.abs(ux * dz - uz * dx) / L < 0.3) continue;
      const t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (L * L))); if (Math.hypot(x - s.ax - dx * t, z - s.az - dz * t) < s.h + pad) return true;
    } return false;
  };
  const lane = (x, z, own) => { for (const s of idx.near(x - 6, z - 6, x + 6, z + 6)) { if (s.owner === own) continue; const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - s.ax - dx * t, z - s.az - dz * t) < s.h + 2.3) return true; } return false; };
  const kerbs = (x, z, ux, uz, h) => [1, -1].every((s) => sd(x - uz * s * (h + 0.8), z + ux * s * (h + 0.8)) > 0.25 && sd(x - uz * s * (h - 0.7), z + ux * s * (h - 0.7)) < -0.2);
  const zones = [], busy = (x, z, r) => zones.some((q) => Math.hypot(q[0] - x, q[1] - z) < r), inR = (x, z) => Math.hypot(x, z) < WORLD_R + 60;
  const ramp = (x, z, ux, uz, h, side) => { // a sloped lip from the road up to the kerb, then a strip of studded paving
    let q = h - 1.5; while (q < h + 3 && sd(x - uz * q * side, z + ux * q * side) < 0) q += 0.05; if (q >= h + 3) return;
    const pt = (s, o, y, t) => [x + ux * s - uz * side * (q + o), y, z + uz * s + ux * side * (q + o), s < 0 ? 0.754 : 0.996, 0.006 + 0.488 * t];
    const A = pt(-1.5, -0.55, -DIP + 0.006, 0), B = pt(1.5, -0.55, -DIP + 0.006, 0), C = pt(1.5, 0.02, 0.006, 0.45), D = pt(-1.5, 0.02, 0.006, 0.45), E = pt(1.5, 0.95, 0.006, 1), G = pt(-1.5, 0.95, 0.006, 1);
    for (const v of side > 0 ? [A, D, C, A, C, B, D, G, E, D, E, C] : [A, C, D, A, B, C, D, E, G, D, C, E]) { p.push(v[0], v[1], v[2]); uv.push(v[3], v[4]); col.push(1, 1, 1); }
  };
  const zebra = (x, z, ux, uz, h) => { const n = Math.max(3, Math.floor((2 * h - 0.7) / 1.0)); for (let i = 0; i < n; i++) { const q = (i - (n - 1) / 2) * 1.0; quad(x - uz * q, z + ux * q, ux, uz, 3, 0.5, 0); } ramp(x, z, ux, uz, h, 1); ramp(x, z, ux, uz, h, -1); zones.push([x, z]); };
  const quiet = /service|motorway|trunk|_link/;

  // Junction arms: stop line, crossing and arrows at the first place where both kerbs are back.
  const nodes = new Map();
  for (const r of w.roads) if (r.drivable && r.kind !== 'service') r.ids.forEach((id, i) => { if (!nodes.has(id)) nodes.set(id, []); if (i > 0) nodes.get(id).push([r, i, -1]); if (i < r.pts.length - 1) nodes.get(id).push([r, i, 1]); });
  for (const arms of nodes.values()) if (arms.length >= 3) for (const [r, i0, dir] of arms) {
    if (quiet.test(r.kind) || cobbled(r) || !inR(...r.pts[i0])) continue;
    const h = r.width / 2; let gone = 0;
    for (let i = i0; r.pts[i + dir] && gone < 26; i += dir) {
      const a = r.pts[i], b = r.pts[i + dir], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; let done = false;
      for (let t = 0; t < L && gone + t < 26; t += 0.5) {
        const X = (s) => a[0] + ux * (t + s), Z = (s) => a[1] + uz * (t + s); if (L - t < 6.5) break;
        if (![0, 1.7, 3.2].every((s) => kerbs(X(s), Z(s), ux, uz, h)) || crossed(X(0), Z(0), ux, uz, r, 0.6)) continue;
        done = true; if (busy(X(1.7), Z(1.7), 13)) break; zebra(X(1.7), Z(1.7), ux, uz, h);
        const out = r.oneway && dir > 0; if (out) break; // traffic only leaves here
        const lanes = r.oneway ? Math.max(1, Math.round(r.width / 3.5)) : 1, half = r.oneway ? r.width - 0.9 : h - 0.6, off = r.oneway ? 0 : h / 2; // travel is towards the junction: -u; its right side is (uz, -ux)
        if (hash(r.id + i0) < 0.8) quad(X(4.4) + uz * off, Z(4.4) - ux * off, ux, uz, 0.4, half, 0);
        if (L - t > 13 && hash(r.id + i0 * 7) < 0.55 && !crossed(X(9), Z(9), ux, uz, r, 0.5)) for (let k = 0; k < lanes; k++) { const q = r.oneway ? (k - (lanes - 1) / 2) * r.width / lanes : off; quad(X(8.6) + uz * q, Z(8.6) - ux * q, -ux, -uz, 3.4, 1.5, lanes > 1 && k === lanes - 1 ? 2 : 1); }
        break;
      }
      if (done) break; gone += L;
    }
  }
  // Crossings where a mapped footpath meets a street between junctions.
  for (const f of w.roads) if (!f.drivable && f.width < 7) for (let i = 1; i < f.pts.length; i++) {
    const [a, b] = [f.pts[i - 1], f.pts[i]], rx = b[0] - a[0], rz = b[1] - a[1];
    for (const s of idx.near(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]))) {
      const r = s.owner; if (quiet.test(r.kind) || cobbled(r)) continue;
      const sx = s.bx - s.ax, sz = s.bz - s.az, den = rx * sz - rz * sx, L = Math.hypot(sx, sz); if (Math.abs(den) < 1e-6 || L < 0.1) continue;
      const t = ((s.ax - a[0]) * sz - (s.az - a[1]) * sx) / den, u = ((s.ax - a[0]) * rz - (s.az - a[1]) * rx) / den; if (t < -0.02 || t > 1.02 || u < -0.02 || u > 1.02) continue;
      const x = a[0] + rx * t, z = a[1] + rz * t, ux = sx / L, uz = sz / L;
      if (inR(x, z) && !busy(x, z, 14) && [-1.7, 0, 1.7].every((q) => kerbs(x + ux * q, z + uz * q, ux, uz, s.h))) zebra(x, z, ux, uz, s.h);
    }
  }
  // Lane and edge lines, parking bays, covers and drains along every street.
  const bays = [], rows = []; let seed = 5;
  for (const r of w.roads) if (r.drivable && r.kind === 'service') for (let i = 1; i < r.pts.length; i++) { const [a, b] = [r.pts[i - 1], r.pts[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > 9 && (inR(...a) || inR(...b))) for (const side of [1, -1]) rows.push([L, r, a, b, side]); }
  rows.sort((p, q) => q[0] - p[0]); // long rows first; a shorter one that would run into them is left out
  for (const [L, r, a, b, side] of rows) {
    const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, h = r.width / 2, at = (s, q) => [a[0] + ux * s - uz * q, a[1] + uz * s + ux * q], taken = bays.length; let run = [];
    const end = () => { if (run.length >= 3) for (let k = 0; k <= run.length; k++) { const s = k < run.length ? run[k] : run[k - 1] + 2.6; quad(...at(s, side * (h + 2.5)), -uz, ux, 4.8, 0.11, 0); if (k < run.length) bays.push([...at(s + 1.3, side * (h + 2.5)), Math.atan2(-uz * side, ux * side)]); } run = []; };
    for (let s = 1.6; s + 2.6 < L - 1; s += 2.6) {
      const c = at(s + 1.3, side * (h + 2.5)), ok = (q, e) => sd(...at(s + e, side * q)) < -0.25;
      let free = [0, 1.3, 2.6].every((e) => ok(h + 4.8, e) && ok(h + 0.4, e)) && !crossed(...c, ux, uz, r, 3) && !lane(...c, r);
      for (let k = 0; free && k < taken; k++) if (Math.hypot(bays[k][0] - c[0], bays[k][1] - c[1]) < 5.4) free = false;
      if (free) run.push(s); else end();
    }
    end();
  }
  for (const r of w.roads) if (r.drivable) {
    const h = r.width / 2, sv = r.kind === 'service', cob = cobbled(r), big = /motorway|trunk|primary|secondary/.test(r.kind), lanes = r.oneway && r.width > 9.5 ? Math.round(r.width / 3.6) : 0; let run = 0;
    for (let i = 1; i < r.pts.length; i++) {
      const [a, b] = [r.pts[i - 1], r.pts[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.5) continue;
      const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, at = (s, q) => [a[0] + ux * s - uz * q, a[1] + uz * s + ux * q];
      if (!inR(...a) && !inR(...b)) { run += L; continue; }
      if (!sv && !cob) {
        const lines = lanes ? Array.from({ length: lanes - 1 }, (_, k) => [(k + 1) * r.width / lanes - h, WHITE]) : r.oneway || r.width < 7.5 ? [] : [[0, big ? YELLOW : WHITE]];
        for (let s = (7 - run % 7) % 7; s + 2.6 < L; s += 7) for (const [q, c] of lines) { const m = at(s + 1.3, q); if (!busy(...m, 6.5) && sd(...at(s + 1.3, q)) < -1.2 && !crossed(...at(s, q), ux, uz, r, 1.5) && !crossed(...at(s + 2.6, q), ux, uz, r, 1.5)) quad(...m, ux, uz, 2.6, 0.13, 0, c); }
        if (big || r.kind === 'tertiary') for (let s = 0; s < L; s += 3) for (const side of [1, -1]) { const len = Math.min(3, L - s), m = at(s + len / 2, side * (h - 0.42)), o = sd(...at(s + len / 2, side * (h + 0.6))); if (o > 0.2 && sd(...m) < -0.15 && !busy(...m, 6.5 + h) && !crossed(...m, ux, uz, r, 2)) quad(...m, ux, uz, len, 0.12, 0); }
      }
      for (let s = 6 + hash(++seed) * 14; s < L; s += 16 + hash(++seed) * 24) { const q = (hash(++seed) - 0.5) * h, m = at(s, q); if (sd(...m) > -0.6 || busy(...m, 9)) continue; const k = hash(++seed); quad(...m, ux, uz, k < 0.65 ? 0.72 : 0.8, k < 0.65 ? 0.72 : 0.8, k < 0.65 ? 3 : 5, METAL); }
      for (let s = 9 + hash(++seed) * 10; s < L; s += 27) for (const side of [1, -1]) { const m = at(s, side * (h - 0.27)), o = sd(...at(s, side * (h + 0.4))); if (o > 0.2 && o < 0.6 && !busy(...m, 9)) quad(...m, -uz, ux, 0.42, 0.75, 4, METAL); }
    }
    run = 0;
  }
  for (const b of bays) if (hash(++seed) < 0.6) quad(b[0], b[1], Math.cos(b[2]), Math.sin(b[2]), 1.6 + hash(++seed), 1.2, 6, METAL);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  const m = new THREE.MeshStandardMaterial({ map: atlas(), vertexColors: true, transparent: true, depthWrite: false, roughness: 0.72, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  m.onBeforeCompile = (s) => { // paint wears through in patches and along the wheel tracks; metal covers stay whole
    s.uniforms.tZ = { value: textures.noise };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform sampler2D tZ;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      float metal = step(.98, vColor.r); vec4 a = texture2D(tZ, vW.xz/2.7), b = texture2D(tZ, vW.xz/37.0); float worn = a.a*.45+a.b*.25+b.g*.45;
      diffuseColor.a *= mix(.90*(1.0-.92*smoothstep(.58,.76,worn)), 1.0, metal); diffuseColor.rgb *= mix(.72+.4*a.g, .55, metal);`);
  };
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.renderOrder = 2; mesh.name = 'markings'; scene.add(mesh);
  return { bays, crossings: zones };
}

function water(scene, areas) {
  const p = [];
  for (const a of areas) { const all = [...a.pts, ...a.holes.flat()]; for (const f of THREE.ShapeUtils.triangulateShape(v2(a.pts), a.holes.map(v2))) { const [A, B, C] = f.map((i) => all[i]), cw = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) > 0; for (const q of cw ? [A, C, B] : [A, B, C]) p.push(q[0], 0.015, q[1]); } }
  if (!p.length) return;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  const m = new THREE.MeshStandardMaterial({ color: 0x0c3a44, roughness: 0.09, metalness: 0, envMapIntensity: 1.3, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), time = { value: 0 };
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = time; s.uniforms.tZ = { value: textures.noise };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; uniform sampler2D tZ; uniform float uT; float wv(vec2 p){ return texture2D(tZ,p/41.0+uT*.006).r+.5*texture2D(tZ,p/17.0-uT*.011).g+.22*texture2D(tZ,p/7.0+uT*vec2(.02,-.013)).b; }`)
      .replace('#include <normal_fragment_maps>', 'float w0 = wv(vW.xz); vec2 dw = vec2(wv(vW.xz+vec2(.3,0.))-w0, wv(vW.xz+vec2(0.,.3))-w0); normal = normalize((viewMatrix*vec4(-dw.x*2.6,1.0,-dw.y*2.6,0.0)).xyz);');
  };
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.name = 'water'; mesh.onBeforeRender = () => { time.value = performance.now() / 1000 % 3600; }; scene.add(mesh);
}

/** Returns where street lamps stand [x, z, angle], marked parking bays [x, z, heading], zebra crossings [x, z], and heightAt. */
export function buildGround(scene, w) {
  const urban = w.buildings.length > 500, near = (la, lo) => { const [x, z] = w.toLocal(la, lo); return Math.hypot(x, z) < 1500 ? [x, z] : null; };
  const etoile = near(33.89655, 35.50445), martyrs = near(33.89606, 35.50712); // only used when they are part of this map
  const cobbled = (r) => /sett|cobble|paving_stones/.test(r.surface || '') || (!!etoile && /^(residential|living_street|unclassified|service)$/.test(r.kind) && r.pts.every((p) => Math.hypot(p[0] - etoile[0], p[1] - etoile[1]) < 230));
  const mask = canvasMask(MASK, (x) => { // red = stone paving, green = lawn, blue = bare earth or sand
    x.strokeStyle = x.fillStyle = '#f00';
    if (urban) for (const b of w.buildings) if (b.landmark && !b.lot && b.area > 500) { trace(x, [b.pts]); x.lineWidth = Math.min(80, Math.sqrt(b.area) * 1.25); x.stroke(); x.fill(); }
    if (etoile) { x.fillStyle = '#f0f'; x.beginPath(); x.arc(etoile[0], etoile[1], 135, 0, 7); x.fill(); x.fillStyle = '#f00'; }
    if (martyrs) { x.fillStyle = '#a00000'; x.beginPath(); x.arc(martyrs[0] + 30, martyrs[1] + 25, 105, 0, 7); x.fill(); x.fillStyle = '#f00'; } // plain grey paving on both sides of the square
    if (martyrs) { x.beginPath(); x.arc(martyrs[0], martyrs[1], 34, 0, 7); x.fill(); }
    for (const a of w.areas) { if (a.kind === 'water') continue; x.fillStyle = a.kind === 'plaza' ? '#f00' : /^(sand|dirt|cemetery)$/.test(a.kind) ? '#00f' : a.kind === 'parking' ? '#000' : '#0f0'; trace(x, [a.pts, ...a.holes]); x.fill('evenodd'); }
    for (const b of w.buildings) if (b.lot) { x.fillStyle = /garden|overgrown/.test(EXTRA.notes[b.id] || '') ? '#0f0' : '#00f'; trace(x, [b.pts]); x.fill(); } // nothing stands here in reality
    x.strokeStyle = '#f00'; x.lineWidth = 9; for (const a of w.areas) if (a.kind === 'water') { trace(x, [a.pts, ...a.holes]); x.stroke(); } // quays
    for (const r of w.roads) if (!r.drivable) { trace(x, [r.pts], false); x.globalCompositeOperation = 'lighten'; x.strokeStyle = r.width > 5 && etoile && Math.hypot(r.pts[0][0] - etoile[0], r.pts[0][1] - etoile[1]) < 260 ? '#f0f' : '#a00000'; x.lineWidth = r.width; x.stroke(); }
  });
  // Paving follows the main direction of the street grid.
  let cx = 0, sx = 0; for (const r of w.roads) if (r.drivable) for (let i = 1; i < r.pts.length; i++) { const X = r.pts[i][0] - r.pts[i - 1][0], Z = r.pts[i][1] - r.pts[i - 1][1], L = Math.hypot(X, Z), a = Math.atan2(Z, X) * 4; cx += Math.cos(a) * L; sx += Math.sin(a) * L; }
  const turn = Math.atan2(sx, cx) / 4;
  const field = F = buildField(w, cobbled, mask, turn);
  const mt = new THREE.CanvasTexture(mask.c); mt.flipY = false; mt.generateMipmaps = false; mt.minFilter = THREE.LinearFilter; handOver(mt);

  const top = surface(field, mt, turn, urban, TOP_SURF), road = surface(field, mt, turn, urban, ROAD_SURF); road.polygonOffset = true; road.polygonOffsetFactor = 1; road.polygonOffsetUnits = 2;
  pavement(scene, field, top);
  const S = 4000; if (!w.wide) for (const b of [[-S, -S, S, -R], [-S, R, S, S], [-S, -R, -R, R], [R, -R, S, R]]) scene.add(new THREE.Mesh(plane(...b, 0), top));
  const tar = new THREE.Mesh(plane(-R, -R, R, R, -DIP), road); tar.receiveShadow = true; tar.renderOrder = 1; tar.name = 'road'; scene.add(tar);
  const { bays, crossings } = decals(scene, w, field, cobbled);
  water(scene, w.areas.filter((a) => a.kind === 'water'));

  const lamps = [], blocked = onRoad(w.roads);
  for (const r of w.roads) {
    if (!r.drivable || r.kind === 'service') continue;
    let next = 12;
    for (let i = 1; i < r.pts.length; i++) {
      const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], L = Math.hypot(bx - ax, bz - az); if (L < 0.01) continue;
      const dx = (bx - ax) / L, dz = (bz - az) / L;
      for (; next < L; next += 38) {
        const side = lamps.length % 2 ? 1 : -1, q = side * (r.width / 2 + 1), x = ax + dx * next - dz * q, z = az + dz * next + dx * q;
        if (Math.hypot(x, z) < WORLD_R && !blocked(x, z) && bilinear(field.d, x, z) > 0.4) lamps.push([x, z, Math.atan2(dz * side, -dx * side)]);
      }
      next -= L;
    }
  }
  return { lamps, bays, crossings, heightAt };
}
