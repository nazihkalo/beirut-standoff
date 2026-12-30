// Muhammad al-Amin Mosque, Beirut (OSM way 201251194), modelled from the map outline and street photos.
// Everything below is in metres around the centre of the main dome: x east, y up, z south.
import * as THREE from 'three';
import { asset, handOver } from '../device.js';
import { texture } from '../grab.js';
import { pictures } from '../pictures.js';

const ID = 201251194, CENTRE = [33.8952123, 35.506054], DIR = 'assets/mosque/';
// Corners of the ground-level outline, anticlockwise seen from above: north-west first, then south, east, north.
const P = [[-27.4, -40.1], [-37, 26.1], [-13.9, 25.2], [-13.1, 27.1], [-8.5, 25.4], [20.7, 25], [23.5, 13.2], [27.6, 11.6], [25.3, 5.4], [32.2, -26.5]];
// The prayer hall is turned towards Mecca: its own axes, u to the east-north-east and v to the south-south-east.
const TURN = Math.atan2(0.36, 0.933), HALL = 21.7;
const H = 18, STRING = 14.9, FLOOR = 1.7; // cornice, moulding under the inscription, porch floor
const SPOT = { tent: [-47, 18.4], booth: [-45.6, 28.6] }; // small things in front of the west corner
const tex = {};

export async function preload(w) {
  if (!w.buildings.some((b) => b.id === ID)) return;
  const L = pictures(), load = async (k, colour, wrap = true) => {
    const t = tex[k] = handOver(await texture(L, asset(DIR + k + '.jpg'))); if (colour) t.colorSpace = THREE.SRGBColorSpace;
    if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  };
  await Promise.all([load('stone', 1), load('stone_n'), load('stone_r'), load('frieze', 1), load('frieze_n'), load('atlas', 1, false), load('script', 1, false), load('atlas_r', 0, false), load('dome', 1), load('dome_n')]);
}

// ---------- geometry builder ----------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
class Geo {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.m = new THREE.Matrix4(); this.shade = 1; this.tint = [1, 1, 1]; this.v = new THREE.Vector3(); this.k = 0; }
  /** Local frame: `a` is the origin, x runs towards `b`, z points outwards. */
  along(a, b, y = 0) { const h = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); this.m.makeRotationY(h).setPosition(a[0], y, a[1]); return Math.hypot(b[0] - a[0], b[1] - a[1]); }
  at(x = 0, y = 0, z = 0, turn = 0) { this.m.makeRotationY(turn).setPosition(x, y, z); return this; }
  vert(p, n, uv, s = 1) {
    this.v.set(...p).applyMatrix4(this.m); this.p.push(this.v.x, this.v.y, this.v.z);
    this.v.set(...n).transformDirection(this.m); this.n.push(this.v.x, this.v.y, this.v.z);
    const k = this.shade * s; this.u.push(uv[0], uv[1]); this.c.push(k * this.tint[0], k * this.tint[1], k * this.tint[2]); return this.k++;
  }
  /** Flat polygon, anticlockwise from outside. Texture in metres (4 m tile) unless uvs are given. `s` = shade per corner. */
  poly(pts, uvs, s) {
    let n = [0, 0, 0]; for (let i = 1; i + 1 < pts.length; i++) { const q = cross(sub(pts[i], pts[0]), sub(pts[i + 1], pts[0])); n = [n[0] + q[0], n[1] + q[1], n[2] + q[2]]; }
    n = norm(n); const flat = Math.abs(n[1]) > 0.75, t = flat ? [1, 0, 0] : norm([n[2], 0, -n[0]]);
    const id = pts.map((p, i) => this.vert(p, n, uvs ? uvs[i] : flat ? [p[0] / 4, p[2] / 4] : [(p[0] * t[0] + p[2] * t[2]) / 4, p[1] / 4], s ? s[i] ?? 1 : 1));
    for (let i = 1; i + 1 < id.length; i++) this.i.push(id[0], id[i], id[i + 1]);
  }
  rect(x0, x1, y0, y1, z, uv, s) { this.poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], uv && [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]], s); }
  box(x0, x1, y0, y1, z0, z1, { back = false, bottom = true } = {}) {
    this.rect(x0, x1, y0, y1, z1);
    this.poly([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]]); this.poly([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]]);
    this.poly([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]]);
    if (bottom) this.poly([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]]);
    if (back) this.poly([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]]);
  }
  /** Wall with a pointed-arch hole centred on cx, plus the sides of the opening going back to `depth`. */
  archWall(x0, x1, y0, y1, cx, sill, A, z, depth, shadeIn = 0.8) {
    const a = A.map(([x, y]) => [x + cx, y]), l = a[0], r = a[a.length - 1];
    if (l[0] > x0) this.rect(x0, l[0], y0, y1, z); if (x1 > r[0]) this.rect(r[0], x1, y0, y1, z); if (sill > y0) this.rect(l[0], r[0], y0, sill, z);
    for (let i = 0; i + 1 < a.length; i++) this.poly([[a[i][0], a[i][1], z], [a[i + 1][0], a[i + 1][1], z], [a[i + 1][0], y1, z], [a[i][0], y1, z]]);
    if (depth === undefined) return;
    const o = [[l[0], sill], ...a, [r[0], sill]]; let len = 0;
    for (let i = 0; i + 1 < o.length; i++) {
      const p = o[i], q = o[i + 1], d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < 1e-4) continue;
      const curved = i > 0 && i + 2 < o.length, uv = curved ? [[z / 4, len / 4], [depth / 4, len / 4], [depth / 4, (len + d) / 4], [z / 4, (len + d) / 4]] : undefined;
      this.poly([[p[0], p[1], z], [p[0], p[1], depth], [q[0], q[1], depth], [q[0], q[1], z]], uv, [1, shadeIn, shadeIn, 1]); len += d;
    }
    if (sill > y0) this.poly([[l[0], sill, z], [r[0], sill, z], [r[0], sill, depth], [l[0], sill, depth]], undefined, [1, 1, shadeIn, shadeIn]);
  }
  /** Moulding that follows a line in the xy plane. profile = [[outwards, z], ...] from the inside edge to the outside edge. */
  moulding(line, cx, profile) {
    const nrm = line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]; });
    const q = (i, j) => [cx + line[i][0] + nrm[i][0] * profile[j][0], line[i][1] + nrm[i][1] * profile[j][0], profile[j][1]];
    for (let i = 0; i + 1 < line.length; i++) for (let j = 0; j + 1 < profile.length; j++) this.poly([q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)]);
  }
  /** Profile [[out, y], ...] (bottom to top) swept around a polygon of [x, z], with mitred corners. */
  sweep(pts, profile, closed = true, skip) {
    const n = pts.length, off = pts.map((p, i) => {
      const a = closed || i ? pts[(i + n - 1) % n] : null, b = closed || i < n - 1 ? pts[(i + 1) % n] : null, f = (s, t) => { const d = Math.hypot(t[0] - s[0], t[1] - s[1]); return [-(t[1] - s[1]) / d, (t[0] - s[0]) / d]; };
      const u = a ? f(a, p) : f(p, b), v = b ? f(p, b) : u, k = 1 + u[0] * v[0] + u[1] * v[1]; return [(u[0] + v[0]) / Math.max(k, 0.4), (u[1] + v[1]) / Math.max(k, 0.4)];
    });
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      if (skip?.(i)) continue; const e = (i + 1) % n, q = (k, j) => [pts[k][0] + off[k][0] * profile[j][0], profile[j][1], pts[k][1] + off[k][1] * profile[j][0]];
      for (let j = 0; j + 1 < profile.length; j++) this.poly([q(i, j), q(e, j), q(e, j + 1), q(i, j + 1)]);
    }
  }
  /** Solid of revolution with smooth normals. profile = [[r, y], ...] bottom to top; a break in smoothness wherever a point repeats. */
  lathe(profile, seg = 48, { shape = () => 1, a0 = 0, a1 = Math.PI * 2, uv, sharp = false, shade } = {}) {
    const V = profile.map(([r, y]) => Array.from({ length: seg + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / seg, k = r * shape(a); return [Math.sin(a) * k, y, Math.cos(a) * k]; }));
    let vlen = 0;
    for (let j = 0; j + 1 < V.length; j++) {
      const [r0, y0] = profile[j], [r1, y1] = profile[j + 1], d = Math.hypot(r1 - r0, y1 - y0); if (d < 1e-5) continue;
      const slope = (q) => { const a = profile[q - 1], b = profile[q], c = profile[q + 1], s = [0, 0]; for (const [m, n] of [[a, b], [b, c]]) if (m && n) { const l = Math.hypot(n[0] - m[0], n[1] - m[1]); if (l > 1e-5) { s[0] += (n[1] - m[1]) / l; s[1] -= (n[0] - m[0]) / l; } } return norm([s[0], s[1], 0]); };
      const hard = [(y1 - y0) / d, -(r1 - r0) / d], sm = sharp ? [hard, hard] : [slope(j), slope(j + 1)], ids = [];
      for (const [q, e] of [[j, 0], [j + 1, 1]]) for (let i = 0; i <= seg; i++) {
        const p = V[q][i], l = V[q][Math.max(0, i - 1)], n = V[q][Math.min(seg, i + 1)], a = a0 + (a1 - a0) * i / seg;
        let t = norm([n[0] - l[0], 0, n[2] - l[2]]); if (profile[q][0] < 0.01) t = [Math.cos(a), 0, -Math.sin(a)];
        const nn = norm([-t[2] * sm[e][0], sm[e][1], t[0] * sm[e][0]]);
        ids.push(this.vert(p, nn, uv ? uv(i / seg, e ? vlen + d : vlen) : [a * Math.max(r0, r1) / 4, p[1] / 4], shade ? shade[q] ?? 1 : 1));
      }
      vlen += d;
      for (let i = 0; i < seg; i++) { const a = ids[i], b = ids[i + 1], c = ids[seg + 1 + i], e = ids[seg + 2 + i]; if (r0 > 1e-4) this.i.push(a, b, e); if (r1 > 1e-4) this.i.push(a, e, c); }
    }
  }
  build() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g;
  }
}
/** Pointed arch from the left springing point over the top to the right one: a steep two-centred arch pressed down, which keeps a sharp tip. */
function arch(hw, spring, rise0, n = 9) {
  const rise = Math.max(rise0, hw * 1.85), k = rise0 / rise, c = (rise * rise - hw * hw) / (2 * hw), r = hw + c, t = Math.atan2(rise, c), l = [];
  for (let i = 0; i <= n; i++) l.push([c - r * Math.cos(t * i / n), spring + k * r * Math.sin(t * i / n)]);
  l[n][0] = 0; return [...l, ...l.slice(0, n).reverse().map(([x, y]) => [-x, y])];
}
// Places in the picture sheet, as [u0, v0, u1, v1].
const cell = (x, y, w, h) => [x / 2048, 1 - (y + h) / 2048, (x + w) / 2048, 1 - y / 2048];
const PIC = { upper: cell(0, 0, 1024, 912), lower: cell(1024, 0, 620, 1100), panelA: [0, 0.5, 1, 1], panelB: [0, 0, 1, 0.5], lattice: cell(1026, 1102, 380, 508), round: cell(1408, 1100, 256, 256), door: cell(1666, 1102, 380, 816), rail: cell(2, 1538, 508, 252) };

/** Rows of small hanging brackets (muqarnas) along x0..x1 on a wall at z, growing outwards as they rise. */
function brackets(g, x0, x1, y0, y1, z, out, rows, n) {
  const h = (y1 - y0) / rows, w = (x1 - x0) / n;
  for (let r = 0; r < rows; r++) {
    const a = z + out * r / rows, b = z + out * (r + 1) / rows, y = y0 + r * h, m = r % 2 ? n + 1 : n;
    g.shade = 0.72 + 0.28 * r / rows;
    g.rect(x0, x1, y, y + h, a); // back of the row
    for (let i = 0; i < m; i++) {
      const l = Math.max(x0, x0 + (i - (r % 2 ? 0.5 : 0)) * w), e = Math.min(x1, x0 + (i + (r % 2 ? 0.5 : 1)) * w), c = (l + e) / 2, t = y + h * 0.72;
      g.shade = 0.95; g.rect(l, e, t, y + h, b); g.poly([[c, y, a + 0.01], [e, t, b], [l, t, b]]); g.shade = 0.6; g.poly([[l, t, a], [c, y, a], [l, t, b]]); g.poly([[c, y, a], [e, t, a], [e, t, b]]);
      g.shade = 1;
    }
    g.poly([[x0, y + h, b], [x1, y + h, b], [x1, y + h, a], [x0, y + h, a]]);
    g.poly([[x1, y + h * 0.72, b], [x1, y + h * 0.72, a], [x1, y + h, a], [x1, y + h, b]]); g.poly([[x0, y + h * 0.72, a], [x0, y + h * 0.72, b], [x0, y + h, b], [x0, y + h, a]]);
  }
}
/** Ring of the same brackets around a minaret. */
function bracketRing(g, r0, r1, y0, y1, rows, n) {
  const h = (y1 - y0) / rows, P3 = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
  for (let k = 0; k < rows; k++) {
    const a0 = r0 + (r1 - r0) * k / rows, b0 = r0 + (r1 - r0) * (k + 1) / rows, y = y0 + k * h, t = y + h * 0.7;
    g.shade = 0.62; g.lathe([[a0, y], [a0, y + h]], n, { sharp: true });
    for (let i = 0; i < n; i++) {
      const s = Math.PI * 2 / n, l = (i + (k % 2) / 2) * s, e = l + s, c = l + s / 2;
      g.shade = 0.95; g.poly([P3(c, a0, y), P3(e, b0, t), P3(l, b0, t)]); g.poly([P3(l, b0, t), P3(e, b0, t), P3(e, b0, y + h), P3(l, b0, y + h)]);
      g.shade = 0.55; g.poly([P3(l, a0, t), P3(c, a0, y), P3(l, b0, t)]); g.poly([P3(c, a0, y), P3(e, a0, t), P3(e, b0, t)]);
    }
    g.shade = 0.9; g.lathe([[b0, y + h], [a0, y + h]], n, { sharp: true });
  }
  g.shade = 1;
}
/** Slim round column with a bulb at both ends. */
const colonnette = (g, x, z, y0, y1, r) => { const m = g.m.clone(); g.m.multiply(new THREE.Matrix4().makeTranslation(x, 0, z)); g.lathe([[r * 1.7, y0], [r * 1.7, y0 + 0.12], [r * 0.7, y0 + 0.24], [r * 1.5, y0 + 0.42], [r, y0 + 0.62], [r, y1 - 0.62], [r * 1.5, y1 - 0.42], [r * 0.7, y1 - 0.24], [r * 1.7, y1 - 0.12], [r * 1.7, y1]], 8); g.m.copy(m); };

const BAY = 5.6, HW = 2.1, HB = BAY / 2;
const TOP = arch(HW, 11.25, 2.65, 10), TOPWIN = arch(1.6, 11.2, 1.95, 9), LOW = arch(1.5, 5.9, 1.55, 9);
const ARCHIVOLT = [[0, 0], [0.02, 0.1], [0.12, 0.13], [0.26, 0.13], [0.3, 0.06], [0.4, 0.06], [0.42, 0]];

/** One bay of the outer wall: tall arch, glazed top, tile panel, barred window below. Returns the three pieces to repeat. */
function bay() {
  const s = new Geo(), a = new Geo(), iron = new Geo();
  s.archWall(-HB, HB, 10.75, STRING, 0, 10.75, TOP, 0, -1.2, 0.62); s.moulding(TOP, 0, ARCHIVOLT);
  for (const k of [-1, 1]) { // piers with their brackets
    const x0 = k < 0 ? -HB : HW, x1 = k < 0 ? -HW : HB, e = k < 0 ? -HW : HW;
    s.rect(x0, x1, 0, 9.15, 0, undefined, [0.82, 0.82, 1, 1]); s.rect(x0, x1, 9.15, 10.75, 0);
    s.box(x0, x1, 8.98, 9.15, 0, 0.09); brackets(s, x0 + (k < 0 ? 0 : -0.06), x1 + (k < 0 ? 0.06 : 0), 9.2, 10.5, 0.03, 0.3, 3, 2); s.box(x0 - (k > 0 ? 0.1 : 0), x1 + (k < 0 ? 0.1 : 0), 10.5, 10.75, 0, 0.42);
    const side = (y0, y1, z) => (k < 0 ? s.poly([[e, y0, 0], [e, y0, z], [e, y1, z], [e, y1, 0]], undefined, [1, 0.7, 0.7, 1]) : s.poly([[e, y0, z], [e, y0, 0], [e, y1, 0], [e, y1, z]], undefined, [0.7, 1, 1, 0.7]));
    side(0, 10.3, -0.55); side(10.3, 10.75, -1.2);
    colonnette(s, e + k * 0.16, 0.02, 1, 8.95, 0.1);
    s.box(x0 - (k > 0 ? 0.08 : 0), x1 + (k < 0 ? 0.08 : 0), 0, 0.95, 0, 0.16, { bottom: false }); s.box(x0 - (k > 0 ? 0.04 : 0), x1 + (k < 0 ? 0.04 : 0), 0.95, 1.1, 0, 0.1, { bottom: false });
  }
  // lower wall, set back
  s.archWall(-HW, HW, 0, 10.3, 0, 1.45, LOW, -0.55, -1.05, 0.6); s.moulding(LOW, 0, [[0, -0.55], [0.03, -0.47], [0.16, -0.47], [0.2, -0.55]]);
  s.poly([[-HW, 10.3, -0.55], [HW, 10.3, -0.55], [HW, 10.3, -1.2], [-HW, 10.3, -1.2]]); s.box(-HW, HW, 10.12, 10.3, -0.55, -0.42); s.box(-HW, HW, 8.62, 8.78, -0.55, -0.44); s.box(-1.75, 1.75, 1.25, 1.45, -0.55, -0.36);
  s.box(-HW, HW, 0, 0.7, -0.55, -0.42, { bottom: false });
  for (const [x0, x1, y0, y1] of [[-1.86, -1.78, 1.1, 8.3], [1.78, 1.86, 1.1, 8.3], [-1.86, 1.86, 8.3, 8.38]]) s.box(x0, x1, y0, y1, -0.55, -0.5);
  s.at(0, 0, 0); const save = s.m.clone(); s.m.makeTranslation(0, 7.88, -0.55).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)); s.lathe([[0.24, 0], [0.24, 0.07], [0.17, 0.1], [0.12, 0.05], [0, 0.09]], 14); s.m.copy(save);
  // upper window wall
  s.shade = 0.86; s.archWall(-HW, HW, 10.3, STRING, 0, 10.3, TOPWIN, -1.2, -1.42, 0.6); s.shade = 1;
  a.rect(-1.62, 1.62, 10.3, 13.17, -1.4, PIC.upper); a.rect(-1.5, 1.5, 1.45, 7.47, -1.03, PIC.lower);
  iron.tint = [0.035, 0.035, 0.038]; // the grille stands in front of the lower window
  for (let i = 0; i <= 14; i++) { const x = -1.42 + 2.84 * i / 14; iron.box(x - 0.014, x + 0.014, 1.45, 5.35, -0.79, -0.76, { bottom: false }); iron.poly([[x - 0.045, 5.35, -0.76], [x + 0.045, 5.35, -0.76], [x, 5.6, -0.76]]); }
  for (let i = 0; i <= 9; i++) { const y = 1.62 + i * 0.4; iron.box(-1.5, 1.5, y, y + 0.045, -0.8, -0.745); }
  for (let i = 0; i < 10; i++) for (let j = 0; j < 14; j++) { const x = -1.42 + 2.84 * (j + 0.5) / 14, y = 1.64 + i * 0.4; iron.poly([[x - 0.05, y, -0.74], [x, y - 0.05, -0.74], [x + 0.05, y, -0.74], [x, y + 0.07, -0.74]]); }
  return { s, a, iron };
}

/** Everything of one minaret except the gilded top. */
function minaret() {
  const g = new Geo(), gold = new Geo(), w = 2.5;
  for (let k = 0; k < 4; k++) {
    g.at(0, 0, 0, k * Math.PI / 2);
    // panelled square tower
    const fr = (x0, x1, y0, y1) => { const d = w - 0.12; g.rect(x0, x1, y0, y1, d, undefined, [0.9, 0.9, 0.9, 0.9]); g.poly([[x0, y0, w], [x1, y0, w], [x1, y0, d], [x0, y0, d]]); g.shade = 0.7; g.poly([[x0, y1, d], [x1, y1, d], [x1, y1, w], [x0, y1, w]]); g.poly([[x0, y0, w], [x0, y0, d], [x0, y1, d], [x0, y1, w]]); g.poly([[x1, y0, d], [x1, y0, w], [x1, y1, w], [x1, y1, d]]); g.shade = 1; };
    const ys = [0, 1.6, 9.2, 10.2, 14.6, 15.6, 17.4, 18.4, 21, 22]; g.rect(-w, -1.6, 0, 22, w); g.rect(1.6, w, 0, 22, w);
    for (let i = 0; i + 1 < ys.length; i++) if (i % 2) fr(-1.6, 1.6, ys[i], ys[i + 1]); else g.rect(-1.6, 1.6, ys[i], ys[i + 1], w);
    // square to octagon
    const c = 2.36 * Math.tan(Math.PI / 8), y0 = 22.35, y1 = 26.4; g.poly([[-w, y0, w], [w, y0, w], [c, y1, 2.36], [-c, y1, 2.36]]); g.poly([[w, y0, w], [2.36, y1, c], [c, y1, 2.36]]);
  }
  g.at(); const sq = [[-w, -w], [-w, w], [w, w], [w, -w]];
  g.sweep(sq, [[0, 0], [0.2, 0], [0.2, 0.9], [0.08, 1.1], [0, 1.1]]); g.sweep(sq, [[0, 21.75], [0.1, 21.8], [0.22, 22.05], [0.26, 22.05], [0.26, 22.3], [0, 22.35]]);
  // shafts: eight faces, each with three round ribs
  const oct = (a) => { const t = ((a + Math.PI / 8) % (Math.PI / 4) + Math.PI / 4) % (Math.PI / 4) - Math.PI / 8; return 1 / Math.cos(t); };
  const ribs = (a) => { const f = ((a / (Math.PI / 4)) * 3 + 100.5) % 1; return oct(a) * (0.955 + 0.05 * Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2))); };
  const shaft = (r, y0, y1) => {
    g.lathe([[r * 1.03, y0], [r * 1.03, y0 + 0.9]], 32, { shape: oct }); g.lathe([[r * 1.03, y0 + 0.9], [r * 0.97, y0 + 1.05]], 32, { shape: oct });
    g.lathe([[r, y0 + 0.95], [r, y1 - 0.75]], 120, { shape: ribs, shade: [0.95, 1] });
    g.lathe([[r * 0.97, y1 - 0.9], [r * 1.03, y1 - 0.75], [r * 1.03, y1]], 32, { shape: oct });
  };
  const ring = (r, y) => g.lathe([[r - 0.12, y - 0.16], [r + 0.1, y - 0.1], [r + 0.16, y], [r + 0.1, y + 0.1], [r - 0.12, y + 0.16]], 40);
  ring(2.45, 26.45); shaft(2.2, 26.5, 41); ring(2.25, 41); g.lathe([[2.12, 41], [2.12, 41.6]], 32, { shape: oct });
  const balcony = (r0, r1, y, n) => { // y = level of the walkway
    bracketRing(g, r0, r1, y - 1.5, y - 0.1, 3, n); g.lathe([[r1, y - 0.1], [r1 + 0.12, y - 0.05], [r1 + 0.12, y + 0.08], [r1, y + 0.1], [r0 - 0.6, y + 0.1]], n);
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2, w2 = r1 * Math.sin(Math.PI / 16); g.at(0, 0, 0, a);
      g.box(w2 - 0.07, w2 + 0.07, y + 0.08, y + 1.28, r1 - 0.12, r1 + 0.05, { back: true, bottom: false });
      g.box(-w2, w2, y + 0.98, y + 1.1, r1 - 0.08, r1 + 0.03, { back: true }); g.box(-w2, w2, y + 0.1, y + 0.24, r1 - 0.07, r1 + 0.02, { back: true, bottom: false });
      for (let j = -2; j <= 2; j++) { const x = j * w2 / 2.6; g.box(x - 0.045, x + 0.045, y + 0.2, y + 1, r1 - 0.055, r1 + 0.005, { back: true, bottom: false }); }
    }
    g.at();
  };
  balcony(2.12, 3, 43.05, 24); shaft(1.72, 43.1, 50.1); ring(1.76, 50.1); g.lathe([[1.66, 50.1], [1.66, 50.6]], 32, { shape: oct }); balcony(1.66, 2.4, 52, 20); shaft(1.34, 52.1, 59.2); ring(1.4, 59.2);
  g.lathe([[1.42, 59.3], [1.3, 59.5], [0.3, 67]], 32, { shape: oct });
  finial(gold, 66.95, 5.05, 0.3); return { s: g, gold };
}
/** Gilded stack of balls with an open crescent. */
function finial(g, y, h, r) {
  const p = [[r * 1.15, 0], [r * 1.15, 0.04], [r * 0.5, 0.09]]; let t = 0.1;
  for (const [k, d] of [[1, 0.13], [0.8, 0.12], [0.62, 0.1], [0.46, 0.08]]) { for (let i = 0; i <= 6; i++) { const a = Math.PI * i / 6; p.push([r * 0.16 + r * 0.8 * k * Math.sin(a), t + d * (1 - Math.cos(a)) / 2]); } t += d + 0.035; }
  p.push([r * 0.12, t], [r * 0.1, 0.82]); g.lathe(p.map(([a, b]) => [a, y + b * h]), 16);
  const R = h * 0.09, n = 22, c = y + h * 0.82 + R; // crescent, open at the top
  const q = (i, s) => { const a = -Math.PI / 2 + (i / n * 2 - 1) * 2.75, w = 0.32 * R * Math.cos((i / n * 2 - 1) * Math.PI / 2) + 0.02; return [Math.cos(a) * (R - s * w * 0.5), c + Math.sin(a) * (R - s * w * 0.5)]; };
  for (let i = 0; i < n; i++) { const a = q(i, -1), b = q(i + 1, -1), d = q(i + 1, 1), e = q(i, 1), z = 0.05 * R + 0.02; g.poly([[...a, z], [...b, z], [...d, z], [...e, z]]); g.poly([[...e, -z], [...d, -z], [...b, -z], [...a, -z]]); g.poly([[...b, z], [...a, z], [...a, -z], [...b, -z]]); g.poly([[...e, z], [...d, z], [...d, -z], [...e, -z]]); }
}

/** Large soft stains, rain streaks and street dust, so the repeating stone picture never shows as a pattern. */
function weather(mat) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.stains = { value: tex.stone_r };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 spot = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        spot = instanceMatrix * spot;
      #endif
      vSpot = spot.xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot; uniform sampler2D stains;').replace('#include <color_fragment>', `#include <color_fragment>
      vec2 sp = vec2(vSpot.x * 0.8 + vSpot.z, vSpot.y + (vSpot.x - vSpot.z) * 0.3);
      float big = texture2D(stains, sp / 61.0, 3.0).g + texture2D(stains, sp.yx / 27.0, 3.0).g - 1.6;
      float run = texture2D(stains, vec2(sp.x / 9.0, vSpot.y / 160.0), 1.0).g - 0.8;
      float fine = texture2D(stains, sp / 3.1).g - 0.8, blot = texture2D(stains, sp / 9.0, 1.0).g - 0.8;
      float edge = 0.75 + blot * 5.0 + run * 5.0; // ragged top of the splash zone
      float splash = (1.0 - smoothstep(edge - 0.5, edge + 0.6, vSpot.y)) * 0.5 + (1.0 - smoothstep(0.0, 0.2, vSpot.y)) * 0.35;
      float under = (1.0 - smoothstep(0.0, 2.2, 17.4 - vSpot.y)) * step(vSpot.y, 17.4) + (1.0 - smoothstep(0.0, 1.3, 14.8 - vSpot.y)) * step(vSpot.y, 14.8);
      float soot = clamp(under * (0.10 + run * 4.0 + blot * 1.6), 0.0, 0.34); // rain streaks below the mouldings
      diffuseColor.rgb *= clamp(1.02 + big * 0.45 + run * 0.25 + fine * 0.12, 0.84, 1.1);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.10, 0.088, 0.07), clamp(splash * (1.0 + fine * 2.0) + soot, 0.0, 0.62));`);
  };
  mat.customProgramCacheKey = () => 'mosque-stone';
}

export function build(scene, w) {
  const b = w.buildings.find((q) => q.id === ID); if (!b || !tex.stone) return;
  b.custom = true;
  const std = (o) => new THREE.MeshStandardMaterial(o), ns = (k) => new THREE.Vector2(k, k);
  const M = {
    stone: std({ map: tex.stone, normalMap: tex.stone_n, normalScale: ns(0.7), roughnessMap: tex.stone_r, roughness: 1, vertexColors: true }),
    frieze: std({ map: tex.frieze, normalMap: tex.frieze_n, normalScale: ns(1.3), roughness: 0.85 }),
    atlas: std({ map: tex.atlas, roughnessMap: tex.atlas_r, roughness: 1, vertexColors: true }),
    script: std({ map: tex.script, roughness: 0.34, vertexColors: true }),
    dome: new THREE.MeshPhysicalMaterial({ map: tex.dome, normalMap: tex.dome_n, normalScale: ns(0.2), roughness: 0.55, metalness: 0, clearcoat: 0.22, clearcoatRoughness: 0.4, vertexColors: true }),
    gold: std({ color: '#d9a441', metalness: 1, roughness: 0.32, vertexColors: true }),
    plain: std({ roughness: 0.6, vertexColors: true }),
  };
  weather(M.stone); weather(M.frieze);
  const root = new THREE.Group(); root.name = 'al-amin-mosque'; const [ox, oz] = w.toLocal(...CENTRE); root.position.set(ox, 0, oz); scene.add(root);
  const add = (geo, mat, list) => {
    const g = geo.build(), m = list ? new THREE.InstancedMesh(g, mat, list.length) : new THREE.Mesh(g, mat);
    list?.forEach((q, i) => m.setMatrixAt(i, q)); m.castShadow = m.receiveShadow = true; if (list) m.computeBoundingSphere(); root.add(m); return m;
  };
  const S = new Geo(), F = new Geo(), A = new Geo(), D = new Geo(), G = new Geo(), X = new Geo(), T = new Geo(), bays = [];
  const local = (u, v) => [u * Math.cos(TURN) + v * Math.sin(TURN), -u * Math.sin(TURN) + v * Math.cos(TURN)]; // hall axes -> x, z

  const roundPic = (g, x, y, r, z) => { const n = 16, c = Array.from({ length: n + 1 }, (_, i) => [-Math.cos(i / n * Math.PI * 2) * r, y + Math.sin(i / n * Math.PI * 2) * r]), q = PIC.round, ring = c.slice(0, n).reverse(); A.m.copy(g.m); A.poly(ring.map(([a, e]) => [a + x, e, z + 0.03]), ring.map(([a, e]) => [q[0] + (a / r + 1) / 2 * (q[2] - q[0]), q[1] + ((e - y) / r + 1) / 2 * (q[3] - q[1])])); g.moulding(c, x, [[-0.02, z], [-0.02, z + 0.09], [0.1, z + 0.09], [0.1, z]]); };
  // ----- outer walls -----
  const place = (e, x) => { const s = new Geo(); s.along(P[e], P[(e + 1) % P.length]); return s.m.multiply(new THREE.Matrix4().makeTranslation(x, 0, 0)); };
  const lengths = P.map((p, i) => Math.hypot(P[(i + 1) % P.length][0] - p[0], P[(i + 1) % P.length][1] - p[1]));
  const cornice = [[0, 17.35], [0.1, 17.4], [0.1, 17.5], [0.28, 17.68], [0.34, 17.68], [0.34, H], [-0.45, H], [-0.45, 17.2]];
  const string = [[0, STRING - 0.08], [0.1, STRING - 0.03], [0.1, STRING + 0.07], [0, STRING + 0.13]];
  const tower = (e) => e === 2 || e === 3 || e === 6 || e === 7; // sides of the two minarets that stand in the wall
  S.at(); for (const line of [[P[8], P[9], P[0], P[1], P[2]], [P[4], P[5], P[6]]]) { S.sweep(line, cornice, false); S.sweep(line, string, false); }
  P.forEach((p, e) => {
    if (tower(e)) return; const L = S.along(p, P[(e + 1) % P.length]);
    S.rect(0, L, STRING, 15.95, 0); S.rect(0, L, 17.3, 17.4, 0); F.along(p, P[(e + 1) % P.length]);
    const rep = Math.max(1, Math.round(L / 9.4)); F.rect(0.45, L - 0.45, 15.95, 17.3, -0.05, [0, 0, rep, 1]);
    S.rect(0, 0.45, 15.95, 17.3, 0); S.rect(L - 0.45, L, 15.95, 17.3, 0); S.shade = 0.7; S.poly([[0.45, 17.3, -0.05], [L - 0.45, 17.3, -0.05], [L - 0.45, 17.3, 0], [0.45, 17.3, 0]]); S.shade = 1; S.poly([[0.45, 15.95, 0], [L - 0.45, 15.95, 0], [L - 0.45, 15.95, -0.05], [0.45, 15.95, -0.05]]);
  });
  for (const e of [0, 1, 4]) { // sides made of repeated bays
    const L = lengths[e], n = Math.floor((L - 0.5) / 5.35), wide = Math.min(BAY * 1.04, (L - 0.5) / n), m = (L - n * wide) / 2; S.along(P[e], P[e + 1]);
    for (const [x0, x1] of [[0, m], [L - m, L]]) { S.rect(x0, x1, 0, STRING, 0, undefined, [0.82, 0.82, 1, 1]); S.box(x0, x1, 0, 0.95, 0, 0.16, { bottom: false }); }
    for (let i = 0; i < n; i++) bays.push(place(e, m + wide * (i + 0.5)).scale(new THREE.Vector3(wide / BAY, 1, 1)));
  }
  { // short east wall south of the minaret: one great arched window over a tall panel
    const L = S.along(P[5], P[6]), c = L * 0.46, up = arch(2.1, 9.6, 2.5, 10); A.along(P[5], P[6]);
    S.archWall(0, L, 0, STRING, c, 7.9, up, 0, -0.7, 0.62); S.moulding(up, c, ARCHIVOLT); A.rect(c - 2.1, c + 2.1, 7.9, 12.1, -0.68, PIC.upper);
    S.box(c - 2.5, c + 2.5, 7.62, 7.9, 0, 0.22); S.box(0, L, 0, 0.95, 0, 0.16, { bottom: false });
    for (const [x0, x1, y0, y1] of [[c - 2.25, c - 2.1, 1.1, 7.6], [c + 2.1, c + 2.25, 1.1, 7.6], [0.7, 0.8, 1.1, 14.2], [L - 0.8, L - 0.7, 1.1, 14.2], [0.7, L - 0.7, 14.2, 14.3]]) S.box(x0, x1, y0, y1, 0, 0.08);
  }
  { // glazed doors under that window
    const L = S.along(P[5], P[6]), c = L * 0.46, q = PIC.lower, k = q[1] + (q[3] - q[1]) * 0.68; A.along(P[5], P[6]); A.rect(c - 2.1, c + 2.1, 0.5, 7.5, 0.02, [q[0], q[1], q[2], k]); S.box(c - 2.4, c + 2.4, 0, 0.5, 0, 0.3, { bottom: false });
  }
  // ----- open porch in the north-east corner -----
  let s2; // where the small dome over the north block stands, in hall axes
  const pitch = 5.9, PA = arch(2.25, 10.35, 2.95, 12), thick = 1.35;
  const arcade = (e, x0, n, L0, L1, floor = FLOOR) => {
    S.along(P[e], P[(e + 1) % P.length]); A.along(P[e], P[(e + 1) % P.length]);
    for (let i = 0; i < n; i++) {
      const c = x0 + pitch * (i + 0.5), l = i ? c - pitch / 2 : L0, r = i < n - 1 ? c + pitch / 2 : L1;
      S.archWall(l, r, 10.35, STRING, c, 10.35, PA, 0, -thick, 0.5); S.moulding(PA, c, ARCHIVOLT);
      // inner face of the arcade wall
      const base = S.m.clone(); S.m.multiply(new THREE.Matrix4().makeTranslation(c, 0, -thick).multiply(new THREE.Matrix4().makeRotationY(Math.PI))); S.shade = 0.45; S.archWall(c - r, c - l, 10.35, STRING, 0, 10.35, PA, 0); S.shade = 1; S.m.copy(base);
    }
    for (let i = 0; i <= n; i++) { // piers
      const c = x0 + pitch * i, l = i ? c - 0.7 : L0, r = i < n ? c + 0.7 : L1, z0 = -thick;
      S.box(l + 0.05, r - 0.05, floor, 8.6, z0 + 0.05, -0.05, { back: true, bottom: false }); S.box(l - 0.08, r + 0.08, floor, floor + 0.55, z0 - 0.08, 0.08, { back: true, bottom: false }); S.box(l - 0.02, r + 0.02, floor + 0.55, floor + 0.72, z0 - 0.02, 0.02, { back: true, bottom: false });
      S.box(l - 0.03, r + 0.03, 8.45, 8.62, z0 - 0.03, 0.03, { back: true });
      const base = S.m.clone(), mid = (l + r) / 2, hw = (r - l) / 2;
      for (const [k, half, dep] of [[0, hw, thick / 2], [1, thick / 2, hw], [2, hw, thick / 2], [3, thick / 2, hw]]) {
        S.m.copy(base).multiply(new THREE.Matrix4().makeTranslation(mid, 0, -thick / 2)).multiply(new THREE.Matrix4().makeRotationY(k * Math.PI / 2)); brackets(S, -half, half, 8.62, 10.05, dep - 0.06, 0.22, 3, Math.max(2, Math.round(half * 4)));
      }
      S.m.copy(base); S.box(l - 0.22, r + 0.22, 10.05, 10.35, z0 - 0.2, 0.2, { back: true });
      for (const [x, z] of [[l + 0.05, -0.05], [r - 0.05, -0.05], [l + 0.05, z0 + 0.05], [r - 0.05, z0 + 0.05]]) colonnette(S, x, z, floor + 0.72, 8.45, 0.085);
    }
  };
  const eL = lengths[8], nL = lengths[9], eM = (eL - 5 * pitch) / 2;
  arcade(8, eM, 5, 0, eL); arcade(9, eM, 3, 0, eM + 3 * pitch + 0.7);
  // West of the porch, from panoramas 178748694129320 and 375930333790108: a plain taller block with a small dome, then a lower open arcade.
  const N1 = eM + 3 * pitch + 0.7, N2 = 33.4, TALL = 22.5;
  {
    const L = S.along(P[9], P[0]), low = 0.3, deep = -5.4, end = L - 1.7; S.rect(N1, N2, 0, STRING, 0, undefined, [0.82, 0.82, 1, 1]); S.box(N1, N2, 0, 0.95, 0, 0.16, { bottom: false }); S.poly([[N1, 0, -thick], [N1, 0, 0], [N1, STRING, 0], [N1, STRING, -thick]]);
    arcade(9, N2 + 0.55, 3, N2, 52.35, low); arcade(9, 53.25, 1, 52.35, L, low);
    S.along(P[9], P[0]); S.rect(N2, L, -0.05, low, 0.1); S.poly([[N2, low, 0.1], [L, low, 0.1], [L, low, 0], [N2, low, 0]]);
    S.poly([[N2, low, 0], [end, low, 0], [end, low, deep], [N2, low, deep]], undefined, [0.85, 0.85, 0.5, 0.5]);
    S.shade = 0.42; S.rect(N2, end, low, STRING, deep); S.poly([[N2, STRING - 0.4, deep], [end, STRING - 0.4, deep], [end, STRING - 0.4, -thick], [N2, STRING - 0.4, -thick]]);
    S.poly([[N2, low, 0], [N2, low, deep], [N2, STRING, deep], [N2, STRING, 0]]); S.poly([[end, low, deep], [end, low, 0], [end, STRING, 0], [end, STRING, deep]]);
    for (let q = N2 + 0.55; q < end; q += pitch) S.box(q - 0.35, q + 0.35, low, STRING - 0.4, deep, deep + 0.25, { bottom: false }); S.shade = 1;
    const at = (x, z) => { const [dx, dz] = [(P[0][0] - P[9][0]) / L, (P[0][1] - P[9][1]) / L]; return [P[9][0] + dx * x - dz * z, P[9][1] + dz * x + dx * z]; };
    const top = [at(N1 + 0.4, -0.02), at(N2, -0.02), at(N2, -11), at(N1 + 0.4, -8)]; S.at();
    S.sweep(top, [[0, 17.4], [0, TALL - 0.65], [0.1, TALL - 0.6], [0.1, TALL - 0.5], [0.28, TALL - 0.32], [0.34, TALL - 0.32], [0.34, TALL], [-0.45, TALL], [-0.45, TALL - 0.8]]); S.poly(top.map(([x, z]) => [x, TALL - 0.7, z]));
    S.along(P[9], P[0]); A.along(P[9], P[0]); A.shade = 0.35; A.rect(N1 + 1.5, N1 + 2.5, 19.6, 20.6, 0.01, PIC.lattice); A.shade = 1; for (const [x0, x1, y0, y1] of [[N1 + 1.38, N1 + 2.62, 20.6, 20.72], [N1 + 1.38, N1 + 2.62, 19.45, 19.6], [N1 + 1.38, N1 + 1.5, 19.6, 20.6], [N1 + 2.5, N1 + 2.62, 19.6, 20.6]]) S.box(x0, x1, y0, y1, -0.02, 0.08);
    const [tx, tz] = at(N2 - 2.45, -2.45); s2 = [tx * Math.cos(TURN) - tz * Math.sin(TURN), tx * Math.sin(TURN) + tz * Math.cos(TURN)];
  }
    { // porch floor, ceiling and the hall wall behind it with its doors
    const pts = [P[8], P[9], [P[9][0] + (P[0][0] - P[9][0]) * 0.36, P[9][1] + (P[0][1] - P[9][1]) * 0.36], local(HALL, -20.7)];
    S.at(); S.tint = [1.12, 1.16, 1.2]; S.poly(pts.map(([x, z]) => [x, FLOOR, z]), undefined, [0.6, 0.85, 0.7, 0.45]); S.tint = [1, 1, 1]; S.shade = 0.4; S.poly([...pts].reverse().map(([x, z]) => [x, STRING - 0.4, z])); S.shade = 1;
    const a = local(HALL, 14), z = local(HALL, -20.7), L = S.along(a, z); S.shade = 0.42; A.shade = 0.5; A.along(a, z); // little daylight gets in here
    // stone portal: stepped frame, corner columns, a tall blind arch with brackets and a rosette over the door
    const hood = arch(1.55, FLOOR + 6.1, 1.75, 8), hoodLine = [[-1.55, FLOOR + 5.3], ...hood, [1.55, FLOOR + 5.3]];
    const portal = (c) => {
      const y1 = FLOOR + 9.1, sh = S.shade; S.shade = 0.56;
      for (const k of [-1, 1]) { const a = k < 0 ? c - 2.6 : c + 2.1, b = a + 0.5; S.box(a, b, FLOOR, y1, 0, 0.34); S.box(a - 0.08, b + 0.08, FLOOR, FLOOR + 0.6, 0, 0.44); const q = k < 0 ? c - 2.1 : c + 1.8; S.box(q, q + 0.3, FLOOR, y1 - 0.4, 0, 0.2); colonnette(S, k < 0 ? c - 1.72 : c + 1.72, 0.12, FLOOR, FLOOR + 5.1, 0.09); S.box(k < 0 ? c - 1.86 : c + 1.56, k < 0 ? c - 1.56 : c + 1.86, FLOOR + 5.1, FLOOR + 5.32, 0, 0.3); }
      S.box(c - 2.6, c + 2.6, y1 - 0.45, y1, 0, 0.36); brackets(S, c - 2.6, c + 2.6, y1, y1 + 0.6, 0.3, 0.24, 2, 14); S.box(c - 2.75, c + 2.75, y1 + 0.6, y1 + 0.85, 0, 0.62);
      S.shade = 0.56; S.moulding(hoodLine, c, [[-0.14, 0], [-0.12, 0.16], [0.06, 0.2], [0.14, 0.12], [0.26, 0.12], [0.26, 0]]);
      S.shade = 0.5; S.box(c - 1.5, c + 1.5, FLOOR + 4.95, FLOOR + 5.12, 0, 0.14); roundPic(S, c, FLOOR + 6.35, 0.62, 0.01); S.shade = sh;
    };
    const door = arch(1.35, 3.6, 0.9, 6).map(([x, y]) => [x, y + FLOOR]), ds = [L * 0.33, L * 0.53, L * 0.73]; let x = 0;
    ds.forEach((c, i) => { const e = i < 2 ? (c + ds[i + 1]) / 2 : L; S.archWall(x, e, FLOOR, STRING, c, FLOOR, door, 0, -0.6, 0.6); S.moulding(door, c, ARCHIVOLT); A.rect(c - 1.35, c + 1.35, FLOOR, FLOOR + 4.55, -0.58, PIC.door); portal(c); S.poly([[c - 1.35, FLOOR, 0.02], [c + 1.35, FLOOR, 0.02], [c + 1.35, FLOOR, -0.62], [c - 1.35, FLOOR, -0.62]]); x = e; });
    for (let q = 2; q < L - 0.5; q += 2.4) S.box(q - 0.22, q + 0.22, STRING - 0.95, STRING - 0.4, 0, Math.max(0.3, Math.min(q / (L - 7.5), (L - q) / 7.5) * 17.9 - 1.8)); // ceiling beams, up to the arcade
    S.box(L - 5.6, L - 0.02, FLOOR, STRING - 0.4, 0, 0.3, { bottom: false }); // foot of the minaret, seen from inside
    S.box(0, L, STRING - 1, STRING - 0.4, 0, 0.18); S.shade = 0.42; S.along(z, pts[2]); S.rect(0, Math.hypot(pts[2][0] - z[0], pts[2][1] - z[1]), FLOOR, STRING, 0); S.shade = A.shade = 1;
    A.along(P[9], P[0]); A.rect(eM + 2 * pitch + 0.8, eM + 3 * pitch - 0.7, FLOOR, FLOOR + 1.05, -0.5, [PIC.rail[0], PIC.rail[1], PIC.rail[2], PIC.rail[3]]); S.along(P[9], P[0]); S.box(eM + 2 * pitch + 0.7, eM + 3 * pitch - 0.7, FLOOR + 1.05, FLOOR + 1.2, -0.62, -0.44);
  }
  { // steps, wrapping the porch corner
    const n = 10, rise = FLOOR / n, run = 0.3, W = eM + 3 * pitch + 0.7, q = [P[9][0] + (P[0][0] - P[9][0]) * W / nL, P[9][1] + (P[0][1] - P[9][1]) * W / nL], a = [P[8][0] - (P[9][0] - P[8][0]) * 0.02, P[8][1] - (P[9][1] - P[8][1]) * 0.02], line = [a, P[9], q];
    S.at(); S.tint = [1.1, 1.13, 1.16]; const prof = []; for (let i = 0; i < n; i++) { const o = (n - 1 - i) * run; prof.push([o + 0.02, i * rise + (i ? 0 : -0.05)], [o + 0.02, (i + 1) * rise]); } prof.push([-0.5, FLOOR]); S.sweep(line, prof, false);
    for (const [p0, p1, end] of [[P[8], P[9], -0.35], [P[9], P[0], W]]) { S.along(p0, p1); const o = (n - 1) * run + 0.25; S.box(end - 0.25, end + 0.25, 0, 0.5, 0.05, o, { bottom: false }); S.box(end - 0.25, end + 0.25, 0.5, FLOOR + 0.25, 0.05, o * 0.5, { bottom: false }); }
    S.tint = [1, 1, 1]; S.along(P[8], P[9]); S.box(-1.3, 0.4, 0, FLOOR + 0.02, -1.4, 0.03, { bottom: false }); S.box(-1.3, 0.4, FLOOR, STRING, -1.2, -0.1, { bottom: false });
    // the player stops at the foot of the steps
    const out = (o) => { const d = (s, t) => { const l = Math.hypot(t[0] - s[0], t[1] - s[1]); return [-(t[1] - s[1]) / l, (t[0] - s[0]) / l]; }, n1 = d(P[8], P[9]), n2 = d(P[9], P[0]), k = 1 + n1[0] * n2[0] + n1[1] * n2[1]; return [[a[0], a[1]], [a[0] + n1[0] * o, a[1] + n1[1] * o], [P[9][0] + (n1[0] + n2[0]) / k * o, P[9][1] + (n1[1] + n2[1]) / k * o], [q[0] + n2[0] * o, q[1] + n2[1] * o], q]; }, r = out(n * run).map(([x, z]) => [x + ox, z + oz]);
    for (let i = 0; i + 1 < r.length; i++) w.walls.add(r[i], r[i + 1], 1.7, b);
  }

  // ----- prayer hall above the roof line -----
  const hall = [[-HALL, -20.7], [-HALL, 20.7], [HALL, 20.7], [HALL, -20.7]], H2 = 20;
  S.at(); S.tint = [0.95, 1.0, 1.06]; S.poly([...P].map(([x, z]) => [x, 17.4, z])); S.tint = [1, 1, 1]; // lower roof
  root.updateMatrixWorld(); const hallFrame = new THREE.Matrix4().makeRotationY(TURN);
  const inHall = (g, turn = 0, x = 0, z = 0) => { g.m.copy(hallFrame).multiply(new THREE.Matrix4().makeTranslation(x, 0, z)).multiply(new THREE.Matrix4().makeRotationY(turn)); return g; };
  const block = hall.map(([u, v]) => [u * 0.985, v * 0.985]);
  inHall(S); S.sweep(block, [[0, 17.2], [0, 19.4], [0.1, 19.45], [0.22, 19.65], [0.22, H2], [-0.4, H2], [-0.4, 19.6]]); S.poly(block.map(([u, v]) => [u, 19.6, v]));
  // Base of the dome: stepped corners around four great arches.
  const oct = (h, c) => [[-h, -h + c], [-h, h - c], [-h + c, h], [h - c, h], [h, h - c], [h, -h + c], [h - c, -h], [-h + c, -h]];
  const tier = (h, c, y0, y1) => { S.sweep(oct(h, c), [[0, y0], [0, y1 - 0.35], [0.1, y1 - 0.3], [0.1, y1 - 0.06], [-0.05, y1]]); S.poly(oct(h, c).map(([u, v]) => [u, y1, v])); };
  tier(12.0, 1.2, 19.5, 24.4); tier(12.0, 3.4, 24.4, 26.6); tier(11.95, 5.0, 26.6, 28.4);
  for (const k of [-1, 1]) for (const [d, y0, y1] of [[14.6, 19.5, 21.6], [13.3, 19.5, 23.2]]) { // stepped buttresses beside the east and west arches
    inHall(S, k > 0 ? Math.PI / 2 : -Math.PI / 2); for (const j of [-1, 1]) S.box(j > 0 ? 9.6 : -d, j > 0 ? d : -9.6, y0, y1, 0, 12.35, { bottom: false });
  }
  const archPic = (g, x, y, hw, h, z, pic) => { // arched pierced window with a raised stone frame
    const r = hw * 1.25, q = arch(hw, y + h - r, r, 5), all = [[-hw, y], [hw, y], ...[...q].reverse()], U = (px, py) => [pic[0] + (px + hw) / (2 * hw) * (pic[2] - pic[0]), pic[1] + (py - y) / h * (pic[3] - pic[1])];
    A.m.copy(g.m); A.poly(all.map(([px, py]) => [px + x, py, z + 0.03]), all.map(([px, py]) => U(px, py)));
    g.moulding([[-hw, y], ...q, [hw, y]], x, [[-0.02, z], [-0.02, z + 0.1], [0.13, z + 0.1], [0.13, z]]); g.box(x - hw - 0.15, x + hw + 0.15, y - 0.12, y, z, z + 0.14);
  };
  for (const turn of [Math.PI / 2, -Math.PI / 2]) { // east and west: arched wall full of windows
    inHall(S, turn); const z = 12.2, half = (r, n = 28) => Array.from({ length: n + 1 }, (_, i) => [-Math.cos(i / n * Math.PI) * r, 19.6 + Math.sin(i / n * Math.PI) * r]);
    S.poly(half(8.5).reverse().map(([x, y]) => [x, y, z])); S.moulding(half(8.5), 0, [[-0.25, z], [-0.25, z + 0.12], [0, z + 0.24], [0.55, z + 0.24], [0.6, z + 0.12], [0.95, z + 0.12], [0.95, 11.9]]);
    for (const x of [-1.5, 0, 1.5]) archPic(S, x, 23.1, 0.5, x ? 2 : 2.4, z, PIC.lattice);
    for (const x of [-3.1, 3.1]) archPic(S, x, 23.1, 0.45, 1.4, z, PIC.lattice);
    for (const x of [-4.6, -3, -1.4, 1.4, 3, 4.6]) archPic(S, x, 20.5, 0.48, 1.6, z, PIC.lattice);
    for (const [x, y] of [[-3, 25.35], [3, 25.35], [-1.15, 26.3], [1.15, 26.3]]) roundPic(S, x, y, 0.45, z);
  }
  // Main drum with a window ring between little buttresses.
  const drum = (x, z, r, y0, y1, n, dome, hw, over) => {
    inHall(S, 0, x, z); S.lathe([[r + 0.25, y0 - 0.5], [r + 0.25, y0], [r + 0.4, y0 + 0.08], [r + 0.4, y0 + 0.24], [r, y0 + 0.34]], 72, { sharp: true }); S.lathe([[r, y0 + 0.3], [r, y1]], 72);
    S.lathe([[r, y1], [r + over * 0.5, y1 + 0.08], [r + over, y1 + 0.3], [r + over, y1 + 0.5], [dome - 0.3, y1 + 0.62]], 72, { sharp: true });
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2; inHall(S, a, x, z); archPic(S, 0, y0 + (r > 5 ? 0.62 : 0.46), hw, Math.max(0.78, y1 - y0 - 0.95), r, PIC.lattice);
      inHall(S, a + Math.PI / n, x, z); const bw = Math.max(0.16, r * Math.PI / n - hw - 0.32); S.box(-bw, bw, y0 + 0.3, y1 + 0.02, r - 0.3, r + over * 0.8); S.box(-bw * 0.9, bw * 0.9, y1 + 0.45, y1 + 0.95, dome - 0.25, r + over * 0.75, { back: true });
    }
  };
  // Domes: pointed a little, with raised ribs.
  const domeShape = (x, z, r, y0, y1, sectors, fin) => {
    inHall(D, 0, x, z); const n = 28, p = [], h = y1 - y0; for (let i = 0; i <= n; i++) { const t = i / n * Math.PI / 2; p.push([r * Math.cos(t) ** 0.96, y0 + h * Math.sin(t)]); } p[n][0] = 0.02;
    D.lathe(p, 96, { uv: (a, l) => [a * sectors / 4, l / (r > 5 ? 8 : 4)], shade: p.map((_, i) => 0.8 + 0.2 * Math.min(1, i / 4)) });
    for (let i = 0; i < sectors; i++) { // ribs
      inHall(D, i / sectors * Math.PI * 2, x, z); const rw = r * 0.005 + 0.012; D.shade = 0.96;
      for (let j = 0; j < n - 2; j++) { const [r0, a] = p[j], [r1, c] = p[j + 1], w0 = rw * (0.35 + 0.65 * r0 / r), w1 = rw * (0.35 + 0.65 * r1 / r), o = rw * 0.55; D.poly([[-w0, a, r0 - 0.01], [0, a + 0.01, r0 + o], [0, c + 0.01, r1 + o], [-w1, c, r1 - 0.01]]); D.poly([[0, a + 0.01, r0 + o], [w0, a, r0 - 0.01], [w1, c, r1 - 0.01], [0, c + 0.01, r1 + o]]); }
      D.shade = 1;
    }
    inHall(G, 0, x, z); const f = r * 0.085; G.lathe([[f * 2, y1 - h * 0.018], [f * 1.5, y1 + f * 0.5], [f * 0.7, y1 + f * 1.1], [f * 0.5, y1 + f * 1.4]], 20); finial(G, y1 + f * 1.2, fin, f * 0.55);
  };
  drum(0, 0, 11.7, 28.5, 31.4, 28, 10.4, 0.62, 0.55); domeShape(0, 0, 10.4, 32, 42, 32, 5.4);
  for (const k of [-1, 1]) { drum(0, k * 12.2, 8.5, 21.6, 24.1, 22, 7.9, 0.5, 0.4); inHall(S, 0, 0, k * 12.2); S.lathe([[9.1, 19.5], [9.1, 21.2]], 48); S.lathe([[9.1, 21.2], [8.7, 21.35]], 48, { sharp: true }); domeShape(0, k * 12.2, 7.9, 24.7, 30, 24, 2.6); }
  for (const k of [-1, 1]) { drum(k * 16.1, 0, 3.3, 19.9, 21.2, 12, 3.0, 0.34, 0.22); domeShape(k * 16.1, 0, 3.0, 21.8, 24.2, 16, 1.7); }

  inHall(S, 0, s2[0], s2[1]); S.lathe([[2.3, TALL - 0.8], [2.3, TALL + 0.35], [2.42, TALL + 0.4], [2.42, TALL + 0.55], [2.1, TALL + 0.62]], 8, { sharp: true }); domeShape(s2[0], s2[1], 2.15, TALL + 0.55, TALL + 2.75, 16, 0.8);

  // ----- fence and gate beside the cathedral -----
  X.tint = [0.03, 0.03, 0.033]; const f0 = [-61, 27], f1 = [-48, 26.3], fl = X.along(f0, f1), post = (x) => { const t = X.tint; X.tint = [0.72, 0.7, 0.64]; X.box(x - 0.3, x + 0.3, 0, 0.5, -0.3, 0.3, { back: true }); X.box(x - 0.22, x + 0.22, 0.5, 3.2, -0.22, 0.22, { back: true }); X.box(x - 0.32, x + 0.32, 3.2, 3.42, -0.32, 0.32, { back: true }); const m = X.m.clone(); X.m.multiply(new THREE.Matrix4().makeTranslation(x, 0, 0)); X.lathe(Array.from({ length: 9 }, (_, i) => [0.2 * Math.sin(Math.PI * i / 8) + 0.03, 3.42 + 0.46 * (1 - Math.cos(Math.PI * i / 8)) / 2]), 12); X.m.copy(m); X.tint = t; };
  for (let x = 0.4; x < fl - 0.35; x += 0.17) { X.box(x - 0.014, x + 0.014, 0.12, 3, -0.014, 0.014, { back: true, bottom: false }); X.poly([[x - 0.04, 3, 0], [x + 0.04, 3, 0], [x, 3.22, 0]]); X.poly([[x + 0.04, 3, 0], [x - 0.04, 3, 0], [x, 3.22, 0]]); }
  for (const y of [0.12, 1, 1.9, 2.75]) X.box(0, fl, y, y + 0.05, -0.02, 0.02, { back: true }); for (const x of [0, fl / 2, fl]) post(x);
  w.walls.add([f0[0] + ox, f0[1] + oz], [f1[0] + ox, f1[1] + oz], 3, b);

  { // white tent, guard booth and flags as they stand by the west corner
    const box = (x0, x1, y0, y1, z0, z1, t) => { X.tint = t; X.box(x0, x1, y0, y1, z0, z1, { back: true }); }, white = [0.74, 0.73, 0.69], dark = [0.05, 0.045, 0.04], steel = [0.3, 0.3, 0.3];
    const solid = (x, z, h, tall) => { const q = [[-h, -h], [h, -h], [h, h], [-h, h]].map(([a, e]) => [x + a + ox, z + e + oz]); w.walls.addRing(q, tall, b); };
    const [tx0, tz0] = SPOT.tent, r = 2.5; X.at(tx0, 0, tz0, 0.13);
    for (const [a, e] of [[-r, -r], [r, -r], [r, r], [-r, r]]) { box(a - 0.05, a + 0.05, 0, 2.6, e - 0.05, e + 0.05, white); box(a - 0.17, a + 0.17, 0, 0.05, e - 0.17, e + 0.17, steel); }
    const n = 8, roof = (t) => { const k = 1 - t; return [(r + 0.12) * (0.07 + 0.93 * k), 2.6 + 1.75 * (0.35 * t + 0.65 * t * t)]; }; // sagging peak
    for (let side = 0; side < 4; side++) {
      X.at(tx0, 0, tz0, 0.13 + side * Math.PI / 2); X.tint = white;
      for (let i = 0; i < n; i++) { const [a, y0] = roof(i / n), [c, y1] = roof((i + 1) / n); X.poly([[-a, y0, a], [a, y0, a], [c, y1, c], [-c, y1, c]]); X.shade = 0.62; X.poly([[-c, y1 - 0.02, c], [c, y1 - 0.02, c], [a, y0 - 0.02, a], [-a, y0 - 0.02, a]]); X.shade = 1; }
      const e = r + 0.12, m = 14; for (let i = 0; i < m; i++) { const x0 = -e + 2 * e * i / m, x1 = x0 + 2 * e / m, c = (x0 + x1) / 2, f = [[x0, 2.6, e], [x0, 2.36, e], [c, 2.26, e], [x1, 2.36, e], [x1, 2.6, e]]; X.poly(f); X.shade = 0.7; X.poly([...f].reverse().map(([x, y, z]) => [x, y, z - 0.01])); X.shade = 1; }
    }
    const [bx, bz] = SPOT.booth; X.at(bx, 0, bz, 0.13); const g = 0.75;
    box(-g, g, 0, 0.12, -g, g, steel); for (const [x0, x1, z0, z1] of [[-g, g, g - 0.05, g], [-g, g, -g, -g + 0.05], [-g, -g + 0.05, -g, g], [g - 0.05, g, -g, g]]) box(x0, x1, 0.12, 1.05, z0, z1, [0.1, 0.085, 0.07]);
    for (const [x, z] of [[-g, -g], [g, -g], [g, g], [-g, g]]) box(x - 0.05, x + 0.05, 0.12, 2.35, z - 0.05, z + 0.05, [0.09, 0.075, 0.06]);
    for (const turn of [0, 1, 2, 3]) { X.at(bx, 0, bz, 0.13 + turn * Math.PI / 2); box(-0.03, 0.03, 1.05, 2.35, g - 0.05, g, [0.09, 0.075, 0.06]); X.tint = [0.035, 0.045, 0.05]; X.rect(-g, g, 1.05, 2.35, g - 0.04); }
    X.at(bx, 0, bz, 0.13); box(-g - 0.3, g + 0.3, 2.35, 2.5, -g - 0.3, g + 0.3, [0.12, 0.1, 0.085]);
    solid(bx, bz, 0.8, 2.5);
    // flags leaning out from the gate fence: Lebanon, the Vatican (the cathedral is next door) and plain white
    const fa = Math.atan2(-(f1[1] - f0[1]), f1[0] - f0[0]), RED = [0.55, 0.02, 0.03], WHITE = [0.8, 0.8, 0.78], YEL = [0.8, 0.58, 0.05], GREEN = [0.02, 0.2, 0.07];
    const flags = [[RED, WHITE, RED], [YEL, WHITE], [WHITE], [RED, WHITE, RED]];
    flags.forEach((bands, i) => {
      X.at(f0[0] + (f1[0] - f0[0]) * (0.7 + i * 0.075), 0, f0[1] + (f1[1] - f0[1]) * (0.7 + i * 0.075), fa); const lean = (i - 1.5) * 0.16, P2 = (t, s, d) => [lean * (1 + t) + s, 2.6 + t * 1.7, 0.08 + d]; // t up the pole, s across the cloth
      X.tint = [0.5, 0.5, 0.48]; const p0 = P2(0, 0, 0), p1 = P2(1.08, 0, 0), o = 0.018; for (const [a, e] of [[[-o, 0], [o, 0]], [[o, 0], [0, -o * 1.7]], [[0, -o * 1.7], [-o, 0]]]) X.poly([[p0[0] + a[0], p0[1], p0[2] + a[1] + o], [p0[0] + e[0], p0[1], p0[2] + e[1] + o], [p1[0] + e[0], p1[1], p1[2] + e[1] + o], [p1[0] + a[0], p1[1], p1[2] + a[1] + o]]);
      const nx = 9, fall = (s) => 0.95 * s * s * 0.55 + 0.1 * s, at = (s, v) => { const q = P2(1.05, 0, 0), len = 1.15; return [q[0] + s * len * 0.62 + 0.012, q[1] - fall(s) - v * 0.78 * (1 - 0.12 * s), q[2] + 0.09 * Math.sin(s * 9 + i * 1.7 + v * 1.4) * s]; };
      const vertical = bands.length === 2, strip = (c, s0, s1, v0, v1, z = 0) => { X.tint = c; for (let k = 0; k < nx; k++) { const a = s0 + (s1 - s0) * k / nx, e = s0 + (s1 - s0) * (k + 1) / nx, f = [at(a, v1), at(e, v1), at(e, v0), at(a, v0)]; for (const q of f) q[2] += z; X.poly(f); X.poly([...f].reverse().map(([x, y, zz]) => [x, y, zz - 2 * z - 0.004])); } };
      if (vertical) { strip(bands[0], 0, 0.5, 0, 1); strip(bands[1], 0.5, 1, 0, 1); } else if (bands.length === 1) strip(bands[0], 0, 1, 0, 1); else { strip(RED, 0, 1, 0, 0.25); strip(WHITE, 0, 1, 0.25, 0.75); strip(RED, 0, 1, 0.75, 1); for (const [v0, v1, h] of [[0.3, 0.4, 0.05], [0.4, 0.5, 0.1], [0.5, 0.6, 0.14], [0.6, 0.7, 0.03]]) strip(GREEN, 0.5 - h, 0.5 + h, v0, v1, 0.006); }
    });
  }

  // ----- put it together -----
  const one = bay(), tower4 = minaret(), at = [[-19.4, -18.2], [-19.4, 18.1], [19.1, 18.25], [19.3, -18.1]].map(([u, v]) => { const [x, z] = local(u, v); return new THREE.Matrix4().makeRotationY(TURN).setPosition(x, 0, z); });
  bays.forEach((m, i) => { T.m.copy(m); T.rect(-1.86, 1.86, 8.86, 10.02, -0.49, i % 2 ? PIC.panelB : PIC.panelA); });
  add(one.s, M.stone, bays); const flat = [add(one.a, M.atlas, bays)]; add(one.iron, M.plain, bays).castShadow = false; add(tower4.s, M.stone, at); add(tower4.gold, M.gold, at);
  add(S, M.stone); flat.push(add(F, M.frieze)); add(A, M.atlas); add(D, M.dome); flat.push(add(T, M.script), add(G, M.gold));
  for (const m of flat) m.castShadow = false; // flat pictures and small ornament
  add(X, M.plain);
}
