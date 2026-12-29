// What bridges and tunnels look like: asphalt with lane lines, concrete parapets with a rail, girders and piers, retaining walls, tunnel mouths with lamps.
import * as THREE from 'three';
import { DIP } from './ground-field.js';
import { Cells } from './decks-survey.js';

const HEAD = 5, SLAB = 1.1, WALL = 0.32, CONCRETE = [0.5, 0.485, 0.455], PALE = [0.62, 0.6, 0.56], DARK = [0.2, 0.19, 0.175], TILE = [0.42, 0.4, 0.35], ROAD = [0.1, 0.1, 0.102], INSIDE = [0.05, 0.048, 0.045], LINE = [0.62, 0.62, 0.58], STEEL = [0.32, 0.34, 0.35], GLOW = [2.2, 1.58, 0.79];
let M = null;
export async function preload() {
  if (M || !globalThis.document) return; const n = 256, pic = (base, spots, dark) => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, n, n); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 60; i++) { const x = r() * n, y = r() * n, R = 10 + r() * 50, v = r() < 0.5 ? 255 : 60; for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, R); q.addColorStop(0, `rgba(${v},${v},${v},.08)`); q.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = q; g.fillRect(x + ox - R, y + oy - R, 2 * R, 2 * R); } }
    for (let i = 0; i < spots; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '20,20,20' : '255,255,255'},${r() * dark})`; g.fillRect(r() * n, r() * n, 1.3, 1.3); } if (dark < 0.2) for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(50,45,38,${0.03 + r() * 0.1})`; g.fillRect(r() * n, r() * n, 1 + r() * 3, 15 + r() * 70); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const asphalt = pic('#dcdcdc', 9000, 0.4);
  M = { body: new THREE.MeshStandardMaterial({ vertexColors: true, map: pic('#e6e6e6', 2500, 0.15), roughness: 0.9 }), line: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }) };
  // Asphalt and concrete are one mesh: the asphalt is the only thing darker than 0.12, and takes the other picture.
  M.body.onBeforeCompile = (sh) => { sh.uniforms.asphalt = { value: asphalt }; sh.fragmentShader = sh.fragmentShader.replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\nuniform sampler2D asphalt;').replace('#include <map_fragment>', 'vec4 concrete = texture2D(map, vMapUv), tar = texture2D(asphalt, vMapUv);\n  diffuseColor *= vColor.r < 0.12 ? tar : concrete;'); }; M.body.customProgramCacheKey = () => 'deck-body';
  M.line.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  if (vColor.r > 1.0) totalEmissiveRadiance += vColor.rgb;'); }; M.line.customProgramCacheKey = () => 'deck-lines'; // the lamps are in the same mesh as the lane lines, which saves a draw call: whatever is brighter than white glows
}

/** Collects four-cornered faces, seen from the side their corners run counter-clockwise on. */
class Faces {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; }
  quad(a, b, c, d, col, scale = 4) {
    const x = (c[0] - a[0]), y = c[1] - a[1], z = c[2] - a[2], X = d[0] - b[0], Y = d[1] - b[1], Z = d[2] - b[2]; let nx = y * Z - z * Y, ny = z * X - x * Z, nz = x * Y - y * X; const l = Math.hypot(nx, ny, nz); if (l < 1e-6) return; nx /= l; ny /= l; nz /= l; const flat = Math.abs(ny) > 0.7, h = Math.hypot(nx, nz) || 1, tx = nz / h, tz = -nx / h;
    for (const q of [a, b, c, a, c, d]) { this.p.push(q[0], q[1], q[2]); this.n.push(nx, ny, nz); this.c.push(col[0], col[1], col[2]); if (flat) this.u.push(q[0] / scale, q[2] / scale); else this.u.push((q[0] * tx + q[2] * tz) / scale, q[1] / scale); }
  }
  mesh(mat, cast) { if (!this.p.length) return null; const g = new THREE.BufferGeometry(); for (const [k, v, s] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['uv', this.u, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); const o = new THREE.Mesh(g, mat); o.castShadow = cast; o.receiveShadow = true; o.matrixAutoUpdate = false; return o; }
}
const smooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

export function* draw(list, S, wide) {
  const body = new Faces(), line = new Faces(), T = wide.terrain; let end = performance.now() + 1.6;
  for (const p of list) {
    if (performance.now() > end) { yield; end = performance.now() + 1.6; }
    const side = (k, o) => { const q = k ? p.b : p.a, n = k ? p.ob : p.oa; return [q[0] + n[0] * o, q[1] + n[1] * o]; }, base = (k) => (k ? p.yb : p.ya), lean = (k) => 1 - smooth(Math.abs(k ? p.lb : p.la) / 1.2);
    const V = (k, o, up = 0) => { const [x, z] = side(k, o), l = lean(k), q = k ? p.b : p.a; return [x, base(k) + up + (l ? (T.at(x, z) - T.at(q[0], q[1])) * l : 0), z]; }, low = Math.abs(p.lift) < 1.2, E = (k, g, more = 0) => (p.e[g > 0 ? 1 : 0][k] + more) * g, F = (k, f) => (f ? E(k, Math.sign(f), 0.02) * Math.abs(f) : 0), h = p.hw + 0.02, asphalt = p.foot ? PALE : p.roof ? INSIDE : ROAD, thick = p.foot ? 0.45 : SLAB;
    if (p.stair) steps(body, p, h); else for (const [o0, o1] of low ? [[-1, -0.5], [-0.5, 0], [0, 0.5], [0.5, 1]] : [[-1, 1]]) body.quad(V(0, F(0, o0)), V(0, F(0, o1)), V(1, F(1, o1)), V(1, F(1, o0)), asphalt, 3);
    paint(line, p, V, E);
    if (p.lift > 0.35) { // the girder below, or an earth ramp between walls while there is no room to pass
      const deep = p.lift < 2.6, B = (k, o) => { const [x, z] = side(k, o); return [x, deep ? Math.min(T.at(x, z), base(k)) - 0.6 : base(k) - thick, z]; };
      for (const g of [1, -1]) { const u = deep ? 1 : 0.72, a0 = V(0, E(0, g, WALL), -0.05), b0 = V(1, E(1, g, WALL), -0.05), a1 = B(0, E(0, g, WALL) * u), b1 = B(1, E(1, g, WALL) * u); if (g > 0) body.quad(a1, b1, b0, a0, CONCRETE); else body.quad(b1, a1, a0, b0, CONCRETE); }
      if (!deep) { const o = (k, g) => E(k, g, WALL) * 0.72; body.quad(B(0, o(0, 1)), B(0, o(0, -1)), B(1, o(1, -1)), B(1, o(1, 1)), mix(CONCRETE, DARK, 0.5)); }
      for (const [k, n] of [[0, p.na], [1, p.nb]]) { const q = S.at.get(n).find((q) => q !== p && q.road === p.road) || (S.at.get(n).length === 2 && S.at.get(n).find((q) => q !== p)); if (q && q.lift > 0.35 && (q.lift < 2.6) === deep) continue; const o = k ? 1 : -1, y = T.at(...side(k, 0)) - 0.6, A = V(k, E(k, -o, WALL), -0.05), C = V(k, E(k, o, WALL), -0.05); body.quad([C[0], y, C[2]], [A[0], y, A[2]], A, C, CONCRETE); } // the abutment, where the earth ends
    }
    for (const [i, l] of p.sides.entries()) if (!(p.face?.[i] > 1 && p.lift > 0)) for (const r of l) edge(body, p, r, i ? 1 : -1); // where a house leaves no room for a parapet its own wall is the edge
    if (p.roof) {
      const C = (k, o) => { const [x, z] = side(k, o), t = T.at(x, z); return [x, Math.min(base(k) + HEAD, t - 0.3), z]; }; body.quad(C(0, E(0, 1, 0.3)), C(0, E(0, -1, 0.3)), C(1, E(1, -1, 0.3)), C(1, E(1, 1, 0.3)), DARK);
      for (const [k, n] of [[0, p.na], [1, p.nb]]) { const q = S.at.get(n).filter((q) => q !== p); if (!q.length || q.some((v) => v.roof)) continue; mouth(body, p, k, C, T, side, E); }
      p.lamps ??= Math.floor((p.a[0] + p.a[1]) / 9) !== Math.floor((p.b[0] + p.b[1]) / 9); if (p.lamps) for (const g of [1, -1]) { const o = (Math.min(...p.e[g > 0 ? 1 : 0]) - 0.7) * g, at = (s, d) => { const x = (p.a[0] + p.b[0]) / 2 - p.dz * (o + d) + p.dx * s, z = (p.a[1] + p.b[1]) / 2 + p.dx * (o + d) + p.dz * s; return [x, Math.min((p.ya + p.yb) / 2 + HEAD, T.at(x, z) - 0.3) - 0.12, z]; }; line.quad(at(-0.8, 0.14), at(-0.8, -0.14), at(0.8, -0.14), at(0.8, 0.14), GLOW); }
    }
    if (p.stops) for (const { a, b } of p.stops) for (const [u, v] of [[a, b], [b, a]]) body.quad([u[0], p.ya - 0.1, u[1]], [v[0], p.ya - 0.1, v[1]], [v[0], p.ya + 0.95, v[1]], [u[0], p.ya + 0.95, u[1]], PALE);
    if (p.post) box(body, p.post[0], p.post[1], p, 0.07, 0.07, T.at(...p.post) - 0.1, T.at(...p.post) + 0.9, STEEL);
    if (p.shut) { const [a, b] = [p.shut.a, p.shut.b], y = p.shut.n === p.na ? p.ya : p.yb, top = p.roof ? y + HEAD : Math.max(p.ta, p.tb) + 1; for (const [u, v] of [[a, b], [b, a]]) body.quad([u[0], y - 0.2, u[1]], [v[0], y - 0.2, v[1]], [v[0], top, v[1]], [u[0], top, u[1]], PALE); }
    if (p.pier) { const { x, z, o } = p.pier, y = (p.ya + p.yb) / 2 - thick, w = Math.min(p.hw - Math.abs(o), 4) * 0.8; box(body, x, z, p, 0.55, 0.9, T.at(x, z) - 1, y - 0.8, CONCRETE); box(body, x, z, p, 0.7, w, y - 0.8, y + 0.02, CONCRETE); }
  }
  yield; const g = new THREE.Group(); for (const [f, m, cast] of [[body, M.body, true], [line, M.line, false]]) { const o = f.mesh(m, cast); if (o) { o.name = 'decks'; g.add(o); } } return g;
}
/** A flight of steps: treads and risers from one end of a piece to the other. */
function steps(f, p, h) {
  const n = Math.max(1, Math.round(Math.abs(p.yb - p.ya) / 0.17)), up = p.yb > p.ya; for (let i = 0; i < n; i++) {
    const P = (k, o, y) => [p.a[0] + p.dx * p.len * k - p.dz * o, y, p.a[1] + p.dz * p.len * k + p.dx * o], k0 = i / n, k1 = (i + 1) / n, y = p.ya + (p.yb - p.ya) * (up ? k1 : k0), y0 = y - Math.abs(p.yb - p.ya) / n; f.quad(P(k0, -h, y), P(k0, h, y), P(k1, h, y), P(k1, -h, y), PALE); if (up) f.quad(P(k0, h, y0), P(k0, -h, y0), P(k0, -h, y), P(k0, h, y), CONCRETE); else f.quad(P(k1, -h, y0), P(k1, h, y0), P(k1, h, y), P(k1, -h, y), CONCRETE);
  }
}
/** Upright box along a piece: half length, half width, bottom, top. */
function box(f, x, z, p, hl, hw, y0, y1, col) {
  const q = [[-hl, -hw], [-hl, hw], [hl, hw], [hl, -hw]].map(([l, w]) => [x + p.dx * l - p.dz * w, z + p.dz * l + p.dx * w]); for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; f.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], col); }
  f.quad(...[0, 3, 2, 1].map((i) => [q[i][0], y0, q[i][1]]), DARK);
}
/** The wall or parapet along one side. `g` is 1 on the right of the piece, -1 on the left. */
function edge(f, p, r, g) {
  const nx = -p.dz * g, nz = p.dx * g, A = (d, y) => [r.a[0] + nx * d, y, r.a[1] + nz * d], B = (d, y) => [r.b[0] + nx * d, y, r.b[1] + nz * d], put = (a, b, c, d, col) => (g > 0 ? f.quad(b, a, d, c, col) : f.quad(a, b, c, d, col)), ta = p.ta + (p.tb - p.ta) * r.k0, tb = p.ta + (p.tb - p.ta) * r.k1, foot = -0.25;
  if (r.kind === 'tunnel') { const ca = Math.min(r.ya + HEAD, Math.max(r.top, r.ya + 1.6)), cb = Math.min(r.yb + HEAD, Math.max(r.top, r.yb + 1.6)); put(A(0, r.ya + foot), B(0, r.yb + foot), B(0, r.yb + 1.6), A(0, r.ya + 1.6), TILE); put(A(0, r.ya + 1.6), B(0, r.yb + 1.6), B(0, cb), A(0, ca), DARK); return; }
  if (r.kind === 'cut' && r.capped) { put(A(0, r.ya + foot), B(0, r.yb + foot), B(0, Math.max(r.top, r.yb + 0.4)), A(0, Math.max(r.top, r.ya + 0.4)), CONCRETE); return; }
  const cut = r.kind === 'cut', top = 0.85, ya = cut ? ta + DIP + top : r.ya + 0.62, yb = cut ? tb + DIP + top : r.yb + 0.62, d = WALL;
  put(A(0, r.ya + foot), B(0, r.yb + foot), B(0, yb), A(0, ya), cut ? CONCRETE : PALE); put(B(d, cut ? tb - 0.5 : r.yb - 0.1), A(d, cut ? ta - 0.5 : r.ya - 0.1), A(d, ya), B(d, yb), cut ? PALE : CONCRETE); put(A(0, ya), B(0, yb), B(d, yb), A(d, ya), PALE);
  if (!cut) { const m = d / 2; for (const h of [0.86, 1.08]) { put(A(m - 0.04, r.ya + h), B(m - 0.04, r.yb + h), B(m - 0.04, r.yb + h + 0.07), A(m - 0.04, r.ya + h + 0.07), STEEL); put(B(m + 0.04, r.yb + h), A(m + 0.04, r.ya + h), A(m + 0.04, r.ya + h + 0.07), B(m + 0.04, r.yb + h + 0.07), STEEL); } for (const e of [-0.05, 0.05]) { const q = [r.a[0] + nx * m, r.a[1] + nz * m]; put([q[0] - p.dx * 0.05, r.ya + 0.6, q[1] - p.dz * 0.05].map((v, i) => v + (i === 1 ? 0 : [nx, 0, nz][i] * e)), [q[0] + p.dx * 0.05, r.ya + 0.6, q[1] + p.dz * 0.05].map((v, i) => v + (i === 1 ? 0 : [nx, 0, nz][i] * e)), [q[0] + p.dx * 0.05, r.ya + 1.12, q[1] + p.dz * 0.05].map((v, i) => v + (i === 1 ? 0 : [nx, 0, nz][i] * e)), [q[0] - p.dx * 0.05, r.ya + 1.12, q[1] - p.dz * 0.05].map((v, i) => v + (i === 1 ? 0 : [nx, 0, nz][i] * e)), STEEL); } }
}
/** The beam over a tunnel mouth, up to a parapet on the street above. */
function mouth(f, p, k, C, T, side, E) {
  const s = k ? 1 : -1, P = (o, d, y) => { const [x, z] = side(k, o); return [x + p.dx * d * s, y ?? 0, z + p.dz * d * s]; }, y0 = C(k, 0)[1] - 0.25, t = T.at(...side(k, 0)) + 0.85, a = E(k, -s, 0.5), b = E(k, s, 0.5);
  f.quad(P(b, 0.35, y0), P(a, 0.35, y0), P(a, 0.35, t), P(b, 0.35, t), PALE); f.quad(P(a, -0.1, y0), P(b, -0.1, y0), P(b, -0.1, t), P(a, -0.1, t), PALE); f.quad(P(b, 0.35, t), P(a, 0.35, t), P(a, -0.1, t), P(b, -0.1, t), PALE); f.quad(P(a, 0.35, y0), P(b, 0.35, y0), P(b, -0.1, y0), P(a, -0.1, y0), DARK);
}
/** Edge lines, and dashes between the lanes. */
function paint(f, p, V, E) {
  if (p.w < 6.5 || p.len < 2) return; const one = p.road.oneway, room = Math.min(p.e[0][0] + p.e[1][0], p.e[0][1] + p.e[1][1]), lanes = Math.min(Math.max(one ? 1 : 2, p.road.lanes || Math.round(p.w / 3.7)), Math.max(1, Math.floor(room / 2.4))), strip = (at, w) => f.quad(V(0, at(0) - w, 0.012), V(0, at(0) + w, 0.012), V(1, at(1) + w, 0.012), V(1, at(1) - w, 0.012), p.roof ? mix(LINE, DARK, 0.5) : LINE);
  for (const g of [-1, 1]) if (p.sides[g > 0 ? 1 : 0].length) strip((k) => E(k, g, -0.45), 0.07); if (Math.floor((p.a[0] * p.dx + p.a[1] * p.dz) / 6) % 2) return; for (let i = 1; i < lanes; i++) strip((k) => E(k, -1, -0.45) + (E(k, 1, -0.45) - E(k, -1, -0.45)) * i / lanes, 0.06);
}

// ---------- opening the ground ----------
/** Takes the ground away where a deck lies in it (an underpass, or a bridge that is still level with the street). Works on whatever the ground layer has drawn for this square. */
export function* openGround(t, S) {
  const from = t.objects.get('ground'); if (!from) return; const cells = new Cells(8), seen = new Set(), holes = []; for (const p of S.cells.near(t.x, t.z, t.x + t.size, t.z + t.size)) {
    if (seen.has(p) || p.foot || p.roof || p.lift > 1.2) continue; seen.add(p); const m = p.lift < -0.35 ? 0.3 : 0.02, e = (g, k) => (p.e[g][k] + m) * (g ? 1 : -1), q = [[p.a, p.oa, e(0, 0)], [p.a, p.oa, e(1, 0)], [p.b, p.ob, e(1, 1)], [p.b, p.ob, e(0, 1)]].map(([c, n, o]) => [c[0] + n[0] * o, c[1] + n[1] * o]), x = q.map((v) => v[0]), z = q.map((v) => v[1]), h = { q, x0: Math.min(...x), x1: Math.max(...x), z0: Math.min(...z), z1: Math.max(...z) }; holes.push(h); cells.add(h.x0, h.z0, h.x1, h.z1, h);
  }
  if (!holes.length) return; const list = []; from.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.geometry?.attributes.position) list.push(o); }); for (const o of list) { yield; yield* cutHoles(o, cells); }
}
function* cutHoles(o, cells) {
  const g = o.geometry, pos = g.attributes.position, index = g.index, n = index ? index.count : pos.count, names = Object.keys(g.attributes), keep = [], added = Object.fromEntries(names.map((k) => [k, []])); let extra = 0, touched = false, end = performance.now() + 1.6;
  const read = (i) => ({ i, x: pos.getX(i), z: pos.getZ(i), v: null }), full = (q) => { if (q.v) return q.v; const v = {}; for (const k of names) { const a = g.attributes[k], l = []; for (let c = 0; c < a.itemSize; c++) l.push(a.getComponent(q.i, c)); v[k] = l; } return (q.v = v); }, between = (a, b, k) => { const u = full(a), w = full(b), v = {}; for (const m of names) v[m] = u[m].map((c, i) => c + (w[m][i] - c) * k); return { i: -1, x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, v }; };
  const put = (q) => { if (q.i >= 0) return q.i; for (const m of names) added[m].push(...q.v[m]); q.i = pos.count + extra++; return q.i; };
  for (let k = 0; k < n; k += 3) {
    if (k % 900 === 0 && performance.now() > end) { yield; end = performance.now() + 1.6; }
    const [i, j, l] = index ? [index.getX(k), index.getX(k + 1), index.getX(k + 2)] : [k, k + 1, k + 2], ax = pos.getX(i), az = pos.getZ(i), bx = pos.getX(j), bz = pos.getZ(j), cx = pos.getX(l), cz = pos.getZ(l), x0 = Math.min(ax, bx, cx), x1 = Math.max(ax, bx, cx), z0 = Math.min(az, bz, cz), z1 = Math.max(az, bz, cz); let near = null;
    if (x1 - x0 < 8 && z1 - z0 < 8) { for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { const c = cells.at(x, z); if (c) for (const h of c) if (h.x0 < x1 && h.x1 > x0 && h.z0 < z1 && h.z1 > z0) (near ||= new Set()).add(h); } } else for (const h of cells.near(x0, z0, x1, z1)) if (h.x0 < x1 && h.x1 > x0 && h.z0 < z1 && h.z1 > z0) (near ||= new Set()).add(h);
    if (!near) { keep.push(i, j, l); continue; }
    let polys = [[read(i), read(j), read(l)]]; for (const h of near) { const next = []; for (const poly of polys) minus(poly, h.q, next, between); polys = next; if (!polys.length) break; }
    touched = true; for (const q of polys) for (let m = 1; m + 1 < q.length; m++) keep.push(put(q[0]), put(q[m]), put(q[m + 1]));
  }
  if (!touched) return; const N = pos.count + extra; for (const m of names) { const a = g.attributes[m], A = new a.array.constructor(N * a.itemSize); for (let i = 0; i < pos.count; i++) for (let c = 0; c < a.itemSize; c++) A[i * a.itemSize + c] = a.isInterleavedBufferAttribute ? a.getComponent(i, c) : a.array[i * a.itemSize + c]; const b = new THREE.BufferAttribute(A, a.itemSize, a.normalized); added[m].forEach((v, i) => b.setComponent(pos.count + Math.floor(i / a.itemSize), i % a.itemSize, v)); g.setAttribute(m, b); }
  g.setIndex(new THREE.BufferAttribute(N > 65535 ? new Uint32Array(keep) : new Uint16Array(keep), 1));
}
/** The parts of a polygon outside a four-cornered hole. */
export function minus(poly, q, out, between) {
  const turn = Math.sign((q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0])) || 1; let rest = poly; const cut = [];
  for (let e = 0; e < 4 && rest.length > 2; e++) { const a = q[e], b = q[(e + 1) % 4], d = rest.map((v) => ((b[0] - a[0]) * (v.z - a[1]) - (b[1] - a[1]) * (v.x - a[0])) * turn), inn = [], off = []; rest.forEach((v, i) => { const j = (i + 1) % rest.length, w = rest[j]; if (d[i] >= 0) inn.push(v); if (d[i] <= 0) off.push(v); if (d[i] * d[j] < 0) { const m = between(v, w, d[i] / (d[i] - d[j])); inn.push(m); off.push(m); } }); if (off.length > 2 && d.some((v) => v < -1e-9)) cut.push(off); rest = d.some((v) => v > 1e-9) ? inn : []; }
  if (rest.length < 3) { out.push(poly); return; } out.push(...cut);
}
