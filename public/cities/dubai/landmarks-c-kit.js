// Shared by the landmarks along Sheikh Zayed Road: positions, facades that repeat a small painted picture, simple solids.
// A facade is one rectangle with a picture of one bay and one floor on it. The kit's own texture coordinates are metres along the wall and metres of height, so a picture only has to know how large it is.
import * as THREE from 'three';
import { handOver, LITE } from '../../device.js';
import { outward, grow, roof, beam, low, toLine } from '../../wide/landmarks/port-kit.js';
export { outward, grow, roof, beam, low, toLine, LITE };

const LAT = 25.2048, LON = 55.276, KZ = 111320, KX = KZ * Math.cos(LAT * Math.PI / 180);
/** Metres from the city's home back to [lat, lon], which is how a site says where it is. */
export const geo = (x, z) => [LAT - z / KZ, LON + x / KX];
export const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

// ---------- pictures ----------
/** One bay: `w` by `h` metres. draw(r) with r(x, y, w, h, colour, glass 0..1) in shares of the picture, y from the top. The second small picture says what shines. */
function skin(w, h, draw, { size = 128, rough = 0.62, metal = 0.75 } = {}) {
  const make = (n, fill) => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.fillStyle = fill; x.fillRect(0, 0, n, n); return x; }, a = make(size, '#fff'), b = make(size, 'rgb(0,160,40)');
  const tex = (x, srgb) => { const t = new THREE.CanvasTexture(x.canvas); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / w, 1 / h); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return handOver(t); };
  draw((x, y, u, v, c, glass = 0) => { a.fillStyle = c; a.fillRect(x * size, y * size, u * size, v * size); b.fillStyle = `rgb(0,${Math.round(255 * (rough - (rough - 0.1) * glass))},${Math.round(255 * (0.12 + (metal - 0.12) * glass))})`; b.fillRect(x * size, y * size, u * size, v * size); }, a, b, size);
  const shine = tex(b, false); return new THREE.MeshStandardMaterial({ map: tex(a, true), roughnessMap: shine, metalnessMap: shine, roughness: 1, metalness: 1, vertexColors: true });
}
/** Flowing strokes like brush writing, without a single letter: they mean nothing and repeat. For the Museum of the Future. */
function strokes(r, a, b, S) {
  r(0, 0, 1, 1, '#c3c7cb', 0.72); for (const [x, ink] of [[a, 'rgba(120,126,132,.5)'], [b, 'rgba(0,110,150,.6)']]) { x.fillStyle = ink; for (let i = 0; i < 8; i++) { x.fillRect(i * S / 8, 0, 1, S); x.fillRect(0, i * S / 8, S, 1); } }
  const line = (pts, wide) => { // a ribbon that is broad in one direction and thin in the other, as a flat pen makes it
    const n = 26, L = [], R = [], at = (t) => { const u = 1 - t, [p, q, s, e] = pts; return [0, 1].map((k) => u * u * u * p[k] + 3 * u * u * t * q[k] + 3 * u * t * t * s[k] + t * t * t * e[k]); };
    for (let i = 0; i <= n; i++) { const t = i / n, p = at(t), q = at(Math.min(1, t + 0.01)), o = at(Math.max(0, t - 0.01)), dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1, an = Math.atan2(dy, dx), w = wide * (0.32 + 0.68 * Math.abs(Math.sin(an - 0.6))) * Math.min(1, 0.25 + 5 * t, 0.12 + 4 * (1 - t)); L.push([p[0] - dy / l * w, p[1] + dx / l * w]); R.push([p[0] + dy / l * w, p[1] - dx / l * w]); }
    return [...L, ...R.reverse()];
  };
  const fill = (pts) => { for (const [x, ink] of [[a, '#101317'], [b, 'rgb(0,30,120)']]) { x.fillStyle = ink; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { x.beginPath(); pts.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0] + ox, p[1] + oy)); x.fill(); } } };
  const dot = (x, y, d) => fill([[x, y - d], [x + d, y], [x, y + d], [x - d, y]]);
  const N = 4, c = S / N; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { // large signs first, each a quarter of the picture
    const k = i * 7 + j * 13, h1 = hash(k + 1), h2 = hash(k + 2), h3 = hash(k + 3), x = (i + 0.3 + h1 * 0.4 + (j % 2) * 0.45) * c, y = (j + 0.35 + h2 * 0.3) * c, s = c * (0.5 + h3 * 0.26), m = h2 > 0.5 ? 1 : -1, w = S / 40, kind = (i + j * 2) % 5;
    if (kind === 0) { fill(line([[x - s * 0.9, y - s * 0.35], [x - s * 0.8, y + s * 0.8], [x + s * 0.8, y + s * 0.8], [x + s * 0.85, y - s * 0.55]], w)); dot(x, y - s * 0.2, w * 1.25); } // a bowl with a point in it
    else if (kind === 1) { fill(line([[x - s * 1.1, y + s * 0.35 * m], [x - s * 0.3, y - s * 1.1 * m], [x + s * 0.3, y + s * 1.1 * m], [x + s * 1.1, y - s * 0.4 * m]], w * 0.9)); dot(x + s * 0.45, y - s * 0.75, w); dot(x + s * 0.45 + w * 2.3, y - s * 0.75, w); }
    else if (kind === 2) { for (const q of [0, 0.42]) fill(line([[x + s * q, y - s * 0.95], [x + s * (q + 0.1), y - s * 0.3], [x + s * (q - 0.04), y + s * 0.3], [x + s * (q + 0.02), y + s * 0.7]], w * 0.85)); fill(line([[x + s * 0.44, y + s * 0.6], [x + s * 0.2, y + s * 1.05], [x - s * 0.6, y + s * 0.95], [x - s * 0.95, y + s * 0.4]], w * 0.95)); }
    else if (kind === 3) { fill(line([[x - s * 0.1, y + s * 0.15], [x - s * 1.05, y - s * 0.7], [x + s * 1.05, y - s * 0.95], [x + s * 0.15, y + s * 0.25]], w * 0.95)); fill(line([[x + s * 0.18, y + s * 0.12], [x - s * 0.1, y + s * 0.95], [x - s * 0.8, y + s * 0.85], [x - s * 1.15, y + s * 0.45]], w)); }
    else { fill(line([[x + s, y - s * 0.65], [x + s * 0.1, y - s * 0.75], [x - s * 1.4, y - s * 0.1], [x + s * 0.55, y + s * 0.85]], w)); dot(x + s * 0.15, y + s * 0.05, w * 1.1); }
  }
  for (let i = 0; i < 46; i++) { const x = hash(i + 50) * S, y = hash(i + 150) * S, s = S * (0.022 + 0.03 * hash(i + 250)), t = hash(i + 350) * 6.28, p = (u, v) => [x + (Math.cos(t) * u - Math.sin(t) * v) * s, y + (Math.sin(t) * u + Math.cos(t) * v) * s]; if (i % 5 === 0) dot(x, y, S / 60); else fill(line([p(-1, 0.3), p(-0.3, -0.9), p(0.3, 0.9), p(1, -0.3)], S / 105)); } // small ones in the gaps
}
/** Names in plain letters, Arabic above English as on the road: one picture for all of them. [key, Arabic, English, ground, ink] */
const NAMES = [['emirates', 'أبراج الإمارات', 'Emirates Towers', '#eef0f1', '#2b3a48'], ['financial', 'المركز المالي', 'Financial Centre', '#eef0f1', '#2b3a48'], ['mall', 'برج خليفة / دبي مول', 'Burj Khalifa / Dubai Mall', '#eef0f1', '#2b3a48'], ['museum', 'متحف المستقبل', 'MUSEUM OF THE FUTURE', '#dcd9d2', '#3a3f44'], ['gevora', 'فندق جيفورا', 'GEVORA HOTEL', '#2c2a26', '#e2cc98'], ['rose', '', 'ROSE RAYHAAN BY ROTANA', '#c8cbcc', '#3d4247'], ['dusit', '', 'DUSIT THANI DUBAI', '#50565c', '#efe6cf'], ['gate', '', 'THE GATE', '#c6c3bb', '#4a4640']];
function names() {
  const S = LITE ? 256 : 512, c = document.createElement('canvas'), x = c.getContext('2d'), h = S / 8; c.width = c.height = S; x.textAlign = 'center'; x.textBaseline = 'middle';
  NAMES.forEach(([, ar, en, bg, ink], i) => { const put = (t, y, size, rtl) => { x.direction = rtl ? 'rtl' : 'ltr'; x.font = `600 ${size}px "Helvetica Neue", Arial, sans-serif`; x.fillText(t, S / 2, y, S * 0.94); }; x.fillStyle = bg; x.fillRect(0, i * h, S, h); x.fillStyle = ink; if (ar) { put(ar, (i + 0.32) * h, h * 0.48, true); put(en, (i + 0.76) * h, h * 0.34); } else put(en, (i + 0.52) * h, h * 0.6); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: handOver(t), roughness: 0.65, vertexColors: true });
}
/** A name board `w` metres wide (an eighth as high) with its middle at x, y, z, looking towards (nx, nz). */
export function board(A, key, x, y, z, nx, nz, w) { const i = NAMES.findIndex((n) => n[0] === key), a = w / 2, b = w / 16; A.at(x, y, z, Math.atan2(nx, nz), () => { A.quad('cNames_', [-a, -b, 0], [a, -b, 0], [a, b, 0], [-a, b, 0], '#fff', null, [[0, 1 - (i + 0.98) / 8], [1, 1 - (i + 0.98) / 8], [1, 1 - (i + 0.02) / 8], [0, 1 - (i + 0.02) / 8]]); A.box('plain_', -a - 0.1, -b - 0.1, -0.25, a + 0.1, b + 0.1, -0.02, '#7a7d80'); }); }
let own = null;
/** Adds the pictures of this road to the usual materials. Painted once, all of them together weigh about 2 MB. */
export function skins(mats) {
  if (!own) {
    const g = 1, fr = 0; own = {
      cNames: names(),
      cScript: skin(1, 1, strokes, { size: LITE ? 256 : 512, rough: 0.55, metal: 0.8 }),
      cPane: skin(3, 3.8, (r) => { r(0, 0, 1, 1, '#c3ccd3', g); r(0, 0, 1, 0.05, '#8d969d', fr); r(0, 0, 0.035, 1, '#8d969d', fr); r(0.035, 0.66, 0.965, 0.34, '#a9b3bb', 0.9); }), // smooth curtain wall
      cBand: skin(6, 3.9, (r) => { r(0, 0, 1, 1, '#7f9cc0', g); r(0, 0, 1, 0.44, '#dfe3e6', 0.35); r(0, 0.42, 1, 0.03, '#8d959c', fr); r(0, 0, 0.015, 0.44, '#b8bec3', 0.2); }), // white panels and strips of window
      cHatch: skin(3.6, 3.6, (r) => { r(0, 0, 1, 1, '#b4babf', 0.12); r(0.08, 0.08, 0.84, 0.84, '#5a7690', g); r(0.08, 0.08, 0.84, 0.035, '#2f3b46', fr); r(0.08, 0.66, 0.84, 0.26, '#4b6379', 0.9); }), // blue grey glass under a thin silver net
      cPunch: skin(4, 3.9, (r) => { r(0, 0, 1, 1, '#ffffff', fr); r(0.2, 0.24, 0.6, 0.56, '#4a5058', g); r(0.485, 0.24, 0.03, 0.56, '#cfc8bb', fr); r(0.2, 0.24, 0.6, 0.05, '#23262a', fr); r(0.16, 0.8, 0.68, 0.05, '#eae4d8', fr); }), // windows in a stone wall
      cRib: skin(3.6, 3.8, (r) => { r(0, 0, 1, 1, '#6f8294', g); r(0, 0, 1, 0.1, '#aab6c0', 0.3); r(0, 0, 0.13, 1, '#eef0f1', 0.2); r(0.5, 0, 0.05, 1, '#c2cad1', 0.2); }), // white ribs over glass
      cShade: skin(3, 3.6, (r) => { r(0, 0, 1, 1, '#2e3032', 0.8); for (let i = 0; i < 4; i++) r(0, i / 4, 1, 0.12, '#9b8c7a', 0.1); r(0, 0, 0.05, 1, '#857a6c', fr); }), // bronze blinds
      cLawn: skin(1, 1, (r) => { r(0, 0, 1, 1, '#d8dccb', fr); for (let i = 0; i < 260; i++) { const v = 170 + 85 * hash(i + 3), w = 0.008 + 0.02 * hash(i + 700); r(hash(i + 20) * (1 - w), hash(i + 400) * 0.93, w, 0.03 + 0.04 * hash(i + 900), `rgb(${v * 0.96 | 0},${v | 0},${v * 0.8 | 0})`, fr); } }, { rough: 1 }), // cut grass
      cGranite: skin(4.4, 4, (r) => { r(0, 0, 1, 1, '#b9b4aa', fr); r(0.12, 0.2, 0.76, 0.68, '#4d6468', g); r(0.49, 0.2, 0.03, 0.68, '#9aa3a5', fr); r(0.12, 0.42, 0.76, 0.03, '#9aa3a5', fr); r(0, 0, 0.008, 1, '#8f8b83', fr); }),
      cLouvre: skin(6, 1.2, (r) => { r(0, 0, 1, 1, '#2a2e31', 0.6); r(0, 0, 1, 0.5, '#858a8c', 0.3); r(0, 0.5, 1, 0.12, '#0e0f10', fr); }),
      cShell: skin(3, 1.6, (r) => { r(0, 0, 1, 1, '#ffffff', 0.55); r(0, 0, 1, 0.05, '#b9b0a0', fr); r(0, 0, 0.02, 1, '#cfc6b5', fr); }, { rough: 0.6, metal: 0.8 }), // gold plates
    };
  }
  return Object.assign(mats, own);
}

// ---------- solids ----------
/** The outer faces of an outline: fn(length, edge number, p, q) in the wall frame, x along the wall and z out. */
export function round(A, pts, fn) { const r = outward(pts); r.forEach((p, i) => { const q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L > 0.05) A.at(p[0], 0, p[1], Math.atan2(p[1] - q[1], q[0] - p[0]), () => fn(L, i, p, q)); }); }
export const pane = (A, m, x0, x1, y0, y1, z, tint) => A.quad(m, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], tint);
/** An upright solid with one picture round it and a flat roof (cap null: open). */
export function shaft(A, m, pts, y0, y1, tint, cap = '#a7a9a8') { round(A, pts, (L) => pane(A, m, 0, L, y0, y1, 0, tint)); if (cap) roof(A, 'plain', pts, y1, cap); }
/** A solid that narrows (or widens) from one outline to another with as many corners. */
export function taper(A, m, p, y0, q, y1, tint, cap = null) { const a = outward(p), b = outward(q), n = a.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; A.quad(m, [a[i][0], y0, a[i][1]], [a[j][0], y0, a[j][1]], [b[j][0], y1, b[j][1]], [b[i][0], y1, b[i][1]], tint); } if (cap) roof(A, 'plain', b, y1, cap); }
/** The same to a point. */
export function peak(A, m, pts, y0, x, y1, z, tint) { const r = outward(pts); r.forEach((p, i) => { const q = r[(i + 1) % r.length]; A.tri(m, [p[0], y0, p[1]], [q[0], y0, q[1]], [x, y1, z], tint); }); }
export const square = (w, d = w, x = 0, z = 0) => [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]];
/** A square with its corners cut off by c. */
export const cut = (w, c) => { const h = w / 2; return [[-h + c, -h], [h - c, -h], [h, -h + c], [h, h - c], [h - c, h], [-h + c, h], [-h, h - c], [-h, -h + c]]; };
/** Takes away the collision walls of houses that are not there, or whose shape we do better. Squares that come later are looked at once a second. */
export function clear(ctx, ids) {
  const { wide, step } = ctx, gone = new Set(ids), seen = new WeakSet(); let wait = 0; const look = () => { for (const t of wide.tiles.values()) { if (!t.buildings || seen.has(t)) continue; seen.add(t); const out = t.walls.filter((s) => gone.has(s.owner?.id)); if (out.length) { t.walls = t.walls.filter((s) => !gone.has(s.owner?.id)); wide.world.walls.drop(out); } } };
  look(); step((dt) => { if ((wait += dt) > 1) { wait = 0; look(); } });
}
/** A thin needle. */
export const needle = (A, x, y0, z, y1, r, tint = '#d5d9dc', n = 6) => A.at(x, 0, z, 0, () => A.lathe('metal', [[r, y0], [r * 0.7, (y0 + y1) / 2], [0.05, y1]], n, tint));
/** The same smooth skin, but into the kit's own lists, so that several of them become one mesh. */
export function net(A, mat, G, uv, tint = '#ffffff') {
  const n = G.length, m = G[0].length, N = G.map((r, i) => r.map((_, j) => { const a = G[Math.max(0, i - 1)][j], b = G[Math.min(n - 1, i + 1)][j], c = r[Math.max(0, j - 1)], d = r[Math.min(m - 1, j + 1)], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...q) || 1; return q.map((k) => k / l); }));
  for (let i = 0; i + 1 < n; i++) for (let j = 0; j + 1 < m; j++) A.quad(mat, G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1], tint, [N[i][j], N[i + 1][j], N[i + 1][j + 1], N[i][j + 1]], [uv(i, j), uv(i + 1, j), uv(i + 1, j + 1), uv(i, j + 1)]);
}
/** For the far view, and for phones: flat colours share one material, so a tower costs three draw calls. */
export function thrifty(A) { const as = { metal: 'plain', metal_: 'plain', plain_: 'plain', trim_: 'plain', glass: 'plain', iron_: 'plain', dark: 'plain' }, buf = A.buf; A.buf = function (m) { return buf.call(this, as[m] || m); }; return A; }
/** A mesh of our own from rows of points: grid[i][j] = [x, y, z], uv(i, j), smooth all over. `flip`: the other side is the outer one. `round`: closed both ways, so the seams are smoothed as well. */
export function sheet(scene, material, grid, uv, { flip = false, round = false, shadow = true } = {}) {
  const n = grid.length, m = grid[0].length, p = [], t = [], ix = []; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { p.push(...grid[i][j]); t.push(...uv(i, j)); } const c = new Float32Array(n * m * 3).fill(1);
  for (let i = 0; i + 1 < n; i++) for (let j = 0; j + 1 < m; j++) { const a = i * m + j, b = a + m, q = flip ? [a, b, a + 1, a + 1, b, b + 1] : [a, a + 1, b, b, a + 1, b + 1]; ix.push(...q); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals();
  if (round) { const q = g.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3(), join = (u, v) => { a.fromBufferAttribute(q, u).add(b.fromBufferAttribute(q, v)).normalize(); q.setXYZ(u, a.x, a.y, a.z); q.setXYZ(v, a.x, a.y, a.z); }; for (let i = 0; i < n; i++) join(i * m, i * m + m - 1); for (let j = 0; j < m; j++) join(j, (n - 1) * m + j); }
  const o = new THREE.Mesh(g, material); o.castShadow = shadow; o.receiveShadow = true; o.matrixAutoUpdate = false; scene.add(o); return o;
}
