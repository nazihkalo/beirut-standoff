// Pigeon Rocks (Sakhret el Raouche), grown from their mapped outlines: a solid is described by a distance function (outline, ledges of the
// limestone beds, the undercut the waves made, the arch) and skinned with a grid. That costs some 30 ms, so it is done once, a slice at a time, when the square with the rocks is built.
import * as THREE from 'three';
import { LITE } from '../../device.js';

const BIG = [[-3317.1, 635], [-3310, 636.2], [-3302.5, 632.1], [-3297.7, 633.2], [-3291.5, 640], [-3280.7, 639.8], [-3269.8, 627.9], [-3263.5, 620.5], [-3260, 614.1], [-3275.8, 608.4], [-3286.9, 606.1], [-3302, 597.5], [-3311.9, 594.1], [-3327, 601.4], [-3322, 610.5], [-3316.3, 610.8], [-3312.5, 615.1], [-3310.4, 623.1], [-3318.2, 620], [-3319.9, 624.6]];
const SLIM = [[-3344.7, 554.8], [-3351.4, 561], [-3353.1, 569.5], [-3347, 576.1], [-3339.3, 576.3], [-3325.2, 573.3], [-3312.8, 576.4], [-3306.6, 574.9], [-3292.3, 577.1], [-3286.8, 571.7], [-3285, 569.4], [-3285.6, 567.2], [-3299.9, 562], [-3315.8, 558.8], [-3335.4, 554]];
const LOW = [[-3338.5, 609.5], [-3328.7, 609.3], [-3328.5, 606.5], [-3331.5, 602.1], [-3340, 599.8], [-3344.1, 603.2], [-3345.6, 607.1]];
// The arch goes through the big rock from the cliff side to the open sea, so that from the lookout and the cafes one sees water through it.
// naturalarches.org gives the opening as about 11 m high and wide.
const ARCH = { x: -3297, z: 613.5, dx: -0.88, dz: 0.475, w: 5.8, h: 13.5 };
const mix = (a, b, t) => a + (b - a) * t, clamp = (v) => Math.max(0, Math.min(1, v)), step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

const hash = (i, j, k) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
/** Smooth noise between -1 and 1. */
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k);
  const L = (b, c) => mix(hash(i, b, c), hash(i + 1, b, c), u); return mix(mix(L(j, k), L(j + 1, k), v), mix(L(j, k + 1), L(j + 1, k + 1), v), w) * 2 - 1;
}
/** Distance to an outline, negative inside. */
function edge(ring, x, z) {
  let d = 1e9, inside = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[j], b = ring[i], ex = b[0] - a[0], ez = b[1] - a[1], t = clamp(((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez)); d = Math.min(d, Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t));
    if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside ? -d : d;
}
/** How far the beds stand back at height y: hard layers stick out, soft ones are eaten away. Beds differ in thickness, dip a little towards the sea and fade in places. */
const layer = (x, y, z) => y + (x + 3300) * 0.06 + noise(x / 16, y / 30, z / 16) * 2.2, crisp = (n) => Math.max(-1, Math.min(1, n * 4.5));
const beds = (x, y, z) => { const v = layer(x, y, z), fade = 0.65 + 0.7 * noise(x / 12, y / 10, z / 12); return crisp(noise(0.5, v / 2.1, 0.5)) * 0.8 * fade + crisp(noise(0.5, v / 6.1, 3.5)) * 0.95; };
/** Upright cracks and hollows, so that the walls break into blocks. */
const crags = (x, y, z) => noise(x / 9, y / 26, z / 9) * 1.9 + noise(x / 3.6, y / 13, z / 3.6) * 0.85 + Math.max(0, noise(x / 5, y / 6, z / 5) - 0.45) * 3;
const smax = (a, b, k) => { const h = clamp(0.5 + (a - b) / (2 * k)); return mix(b, a, h) + k * h * (1 - h); };

const SHAPES = {
  // Steep on every side, a broad humped top, higher towards the open sea.
  big: { ring: BIG, top: 60, ledge: (y) => (y < 3.4 ? 2.6 * (1 - step(1.2, 3.4, y)) : 0) - 1.4 * step(5, 16, y) * (1 - step(30, 46, y)) + 4.2 * step(34, 60, y), crown: (x, z, d) => 60 - 11 * (1 - step(0, 15, -d)) - 0.12 * Math.max(0, x + 3296) - 2.4 * noise(x / 11, 9, z / 11), arch: true },
  // The slim one: seen end-on from the Corniche it is a tall blade.
  slim: { ring: SLIM, top: 40, ledge: (y) => (y < 3.2 ? 2.2 * (1 - step(1, 3.2, y)) : 0) - 0.8 * step(4, 11, y) * (1 - step(16, 28, y)) + 4.6 * step(12, 40, y), crown: (x, z, d) => 41 - 9 * (1 - step(0, 8, -d)) - 0.24 * Math.abs(x + 3316) - 2 * noise(x / 8, 4, z / 8) },
  low: { ring: LOW, top: 8, ledge: (y) => (y < 2 ? 0.8 * (1 - y / 2) : 0) + 0.25 * Math.max(0, y), crown: (x, z) => 6.5 + 1.8 * noise(x / 5, 2, z / 5) },
};
function archGap(x, y, z) {
  const qx = x - ARCH.x, qz = z - ARCH.z, u = qx * ARCH.dx + qz * ARCH.dz, v = -qx * ARCH.dz + qz * ARCH.dx + noise(u / 9, y / 9, 7) * 1.1, f = Math.min(1.4, (u / 22) ** 2), w = ARCH.w + 0.9 * f, h = ARCH.h + 1.2 * f, s = h * 0.42; // upright below, closing to a blunt point above
  return y < s ? Math.abs(v) - w * (0.88 + 0.12 * clamp(y / 6)) : y >= h ? Math.hypot(v, y - h) : Math.abs(v) - w * Math.pow(1 - (y - s) / (h - s), 0.62);
}

/** Skins one rock: { p, n, c, u, i } typed arrays, in world metres. */
function* skin(S, cell) {
  const xs = S.ring.map((q) => q[0]), zs = S.ring.map((q) => q[1]), pad = 4, x0 = Math.min(...xs) - pad, z0 = Math.min(...zs) - pad, y0 = -4, nx = Math.ceil((Math.max(...xs) + pad - x0) / cell) + 1, nz = Math.ceil((Math.max(...zs) + pad - z0) / cell) + 1, ny = Math.ceil((S.top + 5 - y0) / cell) + 1;
  const F = (x, y, z, d = edge(S.ring, x, z)) => {
    let f = d + S.ledge(y) + beds(x, y, z) * step(-1, 5, y) + crags(x, y, z); f = smax(f, (y - S.crown(x, z, d)) * 0.8, 3); if (S.arch) f = Math.max(f, -archGap(x, y, z)); return f;
  };
  const D = new Float32Array(nx * ny * nz), at = (i, j, k) => (k * nx + i) * ny + j;
  for (let k = 0; k < nz; k++) { yield; for (let i = 0; i < nx; i++) { const x = x0 + i * cell, z = z0 + k * cell, d = edge(S.ring, x, z); for (let j = 0; j < ny; j++) D[at(i, j, k)] = d > 4.5 || d < -9 && !S.arch && y0 + j * cell < S.top * 0.5 ? d : F(x, y0 + j * cell, z, d); } }
  const P = [], N = [], C = [], U = [], I = [], id = new Int32Array(nx * ny * nz).fill(-1), col = new THREE.Color(), tint = (h) => col.set(h).clone(), pale = tint('#eee6d2'), warm = tint('#cfae7c'), grey = tint('#97907f'), wet = tint('#5d574a'), green = tint('#6d7a43'), dry = tint('#9a9258');
  for (let k = 0; k + 1 < nz; k++) for (let i = 0; i + 1 < nx; i++) for (let j = 0; j + 1 < ny; j++) { if (!j && i % 8 === 0) yield;
    let sx = 0, sy = 0, sz = 0, n = 0; const v = (a, b, c) => D[at(i + a, j + b, k + c)], s0 = v(0, 0, 0) < 0;
    if (s0 === v(1, 0, 0) < 0 && s0 === v(0, 1, 0) < 0 && s0 === v(0, 0, 1) < 0 && s0 === v(1, 1, 0) < 0 && s0 === v(1, 0, 1) < 0 && s0 === v(0, 1, 1) < 0 && s0 === v(1, 1, 1) < 0) continue;
    for (let e = 0; e < 12; e++) { const ax = e >> 2, b = e & 1, c = e >> 1 & 1, p = ax === 0 ? [0, b, c] : ax === 1 ? [b, 0, c] : [b, c, 0], q = p.slice(); q[ax] = 1; const g = v(...p), h = v(...q); if (g < 0 === h < 0) continue; const t = g / (g - h); sx += p[0] + (q[0] - p[0]) * t; sy += p[1] + (q[1] - p[1]) * t; sz += p[2] + (q[2] - p[2]) * t; n++; }
    const x = x0 + (i + sx / n) * cell, y = y0 + (j + sy / n) * cell, z = z0 + (k + sz / n) * cell, e = 0.5, thin = (a, b, c) => F(a, b, c) + noise(0.5, layer(a, b, c) / 0.75, 8.5) * 0.7 + noise(a / 1.3, b / 1.7, c / 1.3) * 0.25, o = thin(x, y, z); id[at(i, j, k)] = P.length / 3; P.push(x, y, z);
    let gx = thin(x + e, y, z) - o, gy = thin(x, y + e, z) - o, gz = thin(x, y, z + e) - o; const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; N.push(gx, gy, gz);
    // Colour by bed, with rust-coloured streaks running down, dark and wet near the water, scrub on what lies flat on top.
    const bed = beds(x, y, z), streak = noise(x / 3, y / 17, z / 3), open = clamp(F(x + gx * 3.5, y + gy * 3.5, z + gz * 3.5) / 3), top = S.top > 20 ? step(0.55, 0.85, gy) * step(S.top * 0.55, S.top * 0.72, y) : 0;
    col.copy(pale).lerp(grey, clamp(bed * 0.35 + 0.2 + noise(0.5, layer(x, y, z) / 0.9, 8.5) * 0.5)).lerp(warm, clamp(streak * 1.1 - 0.02) * 0.7).lerp(wet, 1 - step(0.8, 3.6, y + streak * 0.6)); if (top) col.lerp(noise(x / 4, 1, z / 4) > 0.1 ? green : dry, top * 0.85); col.multiplyScalar(0.34 + 0.58 * open);
    C.push(col.r, col.g, col.b); const side = Math.abs(gx) > Math.abs(gz); U.push(...(gy > 0.75 ? [x / 7, z / 7] : [(side ? z : x) / 7, y / 7]));
  }
  for (let k = 1; k + 1 < nz; k++) for (let i = 1; i + 1 < nx; i++) for (let j = 1; j + 1 < ny; j++) {
    const s = D[at(i, j, k)] < 0, Q = (a, b, c, d, flip) => { a = id[a]; b = id[b]; c = id[c]; d = id[d]; if (flip) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d); };
    if (s !== D[at(i + 1, j, k)] < 0) Q(at(i, j - 1, k - 1), at(i, j, k - 1), at(i, j, k), at(i, j - 1, k), !s);
    if (s !== D[at(i, j + 1, k)] < 0) Q(at(i - 1, j, k - 1), at(i - 1, j, k), at(i, j, k), at(i, j, k - 1), !s);
    if (s !== D[at(i, j, k + 1)] < 0) Q(at(i - 1, j - 1, k), at(i, j - 1, k), at(i, j, k), at(i - 1, j, k), !s);
  }
  if (S.top > 20) scrub(S, P, N, C, U, I);
  return { p: new Float32Array(P), n: new Float32Array(N), c: new Float32Array(C), u: new Float32Array(U), i: new Uint32Array(I) };
}
/** Bushes on the flat top, as small lumps in the same mesh. */
function scrub(S, P, N, C, U, I) {
  const n = P.length / 3, spots = []; for (let v = 0; v < n; v++) if (N[v * 3 + 1] > 0.8 && P[v * 3 + 1] > S.top * 0.74 && hash(v, 5, 9) < 0.17) spots.push(v);
  const ball = new THREE.IcosahedronGeometry(1, 0), q = ball.attributes.position, c = new THREE.Color();
  for (const v of spots) { const r = 0.6 + hash(v, 1, 2) * 1.1, b = P.length / 3; c.set(hash(v, 3, 4) > 0.4 ? '#5f6f3a' : '#857f4b').multiplyScalar(0.8 + 0.4 * hash(v, 7, 1)); for (let a = 0; a < q.count; a++) { const w = r * (0.85 + 0.3 * hash(Math.round(q.getX(a) * 9), Math.round(q.getY(a) * 9), v)); P.push(P[v * 3] + q.getX(a) * w, P[v * 3 + 1] + 0.2 + q.getY(a) * w * 0.7, P[v * 3 + 2] + q.getZ(a) * w); N.push(q.getX(a), q.getY(a), q.getZ(a)); C.push(c.r, c.g, c.b); U.push(q.getX(a), q.getZ(a)); I.push(b + a); } }
}

let made = null;
export function* shapeRocks() { if (made) return; const out = []; for (const k of Object.keys(SHAPES)) out.push(yield* skin(SHAPES[k], LITE ? 2.1 : 1.3)); made = out; }
/** One mesh for all three rocks. */
export function rocks(material) {
  const n = made.reduce((a, r) => a + r.p.length, 0), g = new THREE.BufferGeometry(), join = (k, s) => { const o = new Float32Array(n / 3 * s); let at = 0; for (const r of made) { o.set(r[k], at); at += r[k].length; } return new THREE.BufferAttribute(o, s); };
  g.setAttribute('position', join('p', 3)); g.setAttribute('normal', join('n', 3)); g.setAttribute('color', join('c', 3)); g.setAttribute('uv', join('u', 2));
  const ix = new Uint32Array(made.reduce((a, r) => a + r.i.length, 0)); let at = 0, base = 0; for (const r of made) { for (let i = 0; i < r.i.length; i++) ix[at++] = r.i[i] + base; base += r.p.length / 3; } g.setIndex(new THREE.BufferAttribute(ix, 1));
  const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'pigeon rocks'; return m;
}
