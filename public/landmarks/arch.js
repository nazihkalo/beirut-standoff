// A small kit for classical masonry: walls with real openings, mouldings, columns, balustrades.
// Local frame of a wall: x along the wall (left to right seen from outside), y up, z out toward the viewer.
import * as THREE from 'three';

const col = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const cache = new Map(), rgbOf = (h) => { let c = cache.get(h); if (!c) cache.set(h, c = col(h)); return c; };
const SCALE = { stone: 4, trim: 2, roof: 2, concrete: 4 };

/** A material name ending in '_' is the same material on small ornament that casts no shadow. */
const fine = (m) => (m.endsWith('_') ? m : m + '_'), base = (m) => (m.endsWith('_') ? m.slice(0, -1) : m);

/** Outline of an opening, counter-clockwise from bottom left. Same point count for one kind, so outlines can be stitched. */
export function outline(kind, cx, y, w, h, n = 10) {
  const r = w / 2, p = [[cx - r, y], [cx + r, y]];
  if (kind === 'rect') return [...p, [cx + r, y + h], [cx - r, y + h]];
  if (kind === 'point') { // two-centred pointed arch
    const R = w * 0.8, rise = Math.sqrt(R * R - (R - r) ** 2), a = Math.acos((R - r) / R), sp = y + h - rise, m = n >> 1;
    for (let i = 0; i <= m; i++) { const t = a * i / m; p.push([cx + r - R + Math.cos(t) * R, sp + Math.sin(t) * R]); }
    for (let i = m - 1; i >= 0; i--) { const t = a * i / m; p.push([cx - r + R - Math.cos(t) * R, sp + Math.sin(t) * R]); }
    return p;
  }
  for (let i = 0; i <= n; i++) { const t = Math.PI * i / n; p.push([cx + Math.cos(t) * r, y + h - r + Math.sin(t) * r]); }
  return p;
}
export const rectPath = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

export class Arch {
  constructor() { this.b = {}; this.m = new THREE.Matrix4(); this.v = new THREE.Vector3(); }
  /** Run `fn` with the frame moved to (x,y,z) and turned by `a` around y. */
  at(x, y, z, a, fn) { const old = this.m; this.m = old.clone().multiply(new THREE.Matrix4().makeRotationY(a).setPosition(x, y, z)); fn(this); this.m = old; }
  /** The four outer faces of a box w (x) by d (z) centred on the frame. fn(face width, side index). */
  sides(w, d, fn, which = [0, 1, 2, 3]) { for (const i of which) this.at([0, w / 2, 0, -w / 2][i], 0, [d / 2, 0, -d / 2, 0][i], i * Math.PI / 2, () => fn(i % 2 ? d : w, i)); }
  buf(mat) { return this.b[mat] ||= { p: [], n: [], c: [], u: [] }; }
  /** Triangle, counter-clockwise from outside. Optional smooth normals and own uv. */
  tri(mat, a, b, c, tint = '#fff', ns = null, uv = null) {
    const o = this.buf(mat), v = this.v, P = [a, b, c].map((q) => { v.set(q[0], q[1], q[2]).applyMatrix4(this.m); return [v.x, v.y, v.z]; });
    const [A, B, C] = P, ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], wx = C[0] - A[0], wy = C[1] - A[1], wz = C[2] - A[2];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.hypot(nx, ny, nz); if (l < 1e-9) return; nx /= l; ny /= l; nz /= l;
    const t = rgbOf(tint), s = SCALE[base(mat)] || 1, flat = Math.abs(ny) > 0.8, h = Math.hypot(nx, nz) || 1, tx = nz / h, tz = -nx / h;
    for (let i = 0; i < 3; i++) {
      const q = P[i]; o.p.push(q[0], q[1], q[2]); o.c.push(t[0], t[1], t[2]);
      if (ns) { v.set(...ns[i]).transformDirection(this.m); o.n.push(v.x, v.y, v.z); } else o.n.push(nx, ny, nz);
      if (uv) o.u.push(uv[i][0], uv[i][1]); else if (flat) o.u.push(q[0] / s, q[2] / s); else o.u.push((q[0] * tx + q[2] * tz) / s, q[1] / s);
    }
  }
  quad(mat, a, b, c, d, tint, ns, uv) { this.tri(mat, a, b, c, tint, ns && [ns[0], ns[1], ns[2]], uv && [uv[0], uv[1], uv[2]]); this.tri(mat, a, c, d, tint, ns && [ns[0], ns[2], ns[3]], uv && [uv[0], uv[2], uv[3]]); }
  box(mat, x0, y0, z0, x1, y1, z1, tint, bottom = true) {
    this.quad(mat, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], tint); this.quad(mat, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], tint);
    this.quad(mat, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], tint); this.quad(mat, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], tint);
    this.quad(mat, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], tint); if (bottom) this.quad(mat, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], tint);
  }
  cbox(mat, cx, y0, cz, w, h, d, tint) { this.box(mat, cx - w / 2, y0, cz - d / 2, cx + w / 2, y0 + h, cz + d / 2, tint); }
  /** Flat face in the xy plane with holes. */
  face(mat, out, holes, z, tint) {
    const V = (r) => r.map((p) => new THREE.Vector2(p[0], p[1])), o = V(out), hs = holes.map(V);
    if (THREE.ShapeUtils.area(o) < 0) o.reverse(); hs.forEach((h) => { if (THREE.ShapeUtils.area(h) > 0) h.reverse(); });
    const all = [...o, ...hs.flat()]; for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(o, hs)) this.tri(mat, [all[i].x, all[i].y, z], [all[j].x, all[j].y, z], [all[k].x, all[k].y, z], tint);
  }
  /** Run `fn` with the xy plane laid flat: x stays, y points to -z, and z points up. For floors and roofs. */
  turned(fn) { const m = this.m.clone(); this.m.multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)); fn(); this.m.copy(m); }
  /** Edge band of an outline between two depths: `inward` for the reveal of an opening. */
  band(mat, pts, z0, z1, tint, inward) { for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], q = [[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]]; if (inward) q.reverse(); this.quad(mat, ...q, tint); } }
  /** Raised solid from an outline in the xy plane. */
  slab(mat, pts, z0, z1, tint) { this.face(mat, pts, [], z1, tint); this.band(mat, pts, z1, z0, tint, true); }
  /** Moulded frame around an opening. */
  surround(mat, o, t, z, out, tint) {
    mat = fine(mat);
    const a = outline(o.kind, o.x, o.y, o.w, o.h, o.n), b = outline(o.kind, o.x, o.y - (o.sill === false ? 0 : t), o.w + 2 * t, o.h + (o.sill === false ? t : 2 * t), o.n);
    for (let i = 0; i < a.length; i++) { const j = (i + 1) % a.length; if (o.sill === false && i === 0) continue; this.quad(mat, [b[i][0], b[i][1], z + out], [b[j][0], b[j][1], z + out], [a[j][0], a[j][1], z + out], [a[i][0], a[i][1], z + out], tint); }
    this.band(mat, b, z + out, z, tint, true); this.band(mat, a, z + out, z, tint, false);
  }
  /**
   * Wall with real openings. Each opening {kind,x,y,w,h, depth, fill:'glass'|'dark'|'none'|material, trim, bars:[nx,ny], ped:'tri'|'arc'|'flat', balcony}
   */
  wall(mat, x0, x1, y0, y1, ops, { tint = '#fff', trim = '#fff', z = 0, trimMat = 'trim', depth = 0.35, frame = 'frame', frameTint = '#e9e4d8' } = {}) {
    const holes = ops.map((o) => outline(o.kind, o.x, o.y, o.w, o.h, o.n));
    this.face(mat, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], holes, z, tint);
    ops.forEach((o, i) => {
      const d = o.depth ?? depth, H = holes[i], fill = o.fill ?? 'glass', zb = z - d;
      this.band(o.trimReveal ? trimMat : mat, H, z, zb, o.trimReveal ? trim : tint, false);
      if (fill !== 'none') this.face(fill, H, [], zb, o.fillTint || '#fff');
      if (fill === 'glass' && o.bars !== null) {
        const [nx, ny] = o.bars || [2, 3], b = o.bar || 0.06, top = o.y + o.h, L = o.x - o.w / 2, spring = o.kind === 'rect' ? top : o.kind === 'point' ? top - o.w * 0.75 : top - o.w / 2, ft = o.frameTint || frameTint;
        const bx = o.lite ? (x0, y0, z0, x1, y1, z1, t) => this.quad(frame, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], t) : (...q) => this.box(frame, ...q);
        const edge = (x) => (o.kind === 'rect' ? top : spring + Math.sqrt(Math.max(0, (o.w / 2) ** 2 - (x - o.x) ** 2)) * (o.kind === 'point' ? 1.45 : 1));
        for (let k = 0; k <= nx; k++) { const x = Math.min(L + o.w - b, Math.max(L + b, L + o.w * k / nx)); bx(x - b / 2, o.y, zb, x + b / 2, edge(x), zb + 0.08, ft, false); }
        for (let k = 0; k <= ny; k++) { const y = o.y + (spring - o.y) * k / ny + (k ? -b / 2 : b / 2); bx(L, y - b / 2, zb, L + o.w, y + b / 2, zb + 0.07, ft); }
        if (o.fan) for (let k = 1; k < o.fan; k++) { const t = Math.PI * k / o.fan, r = o.w / 2, c = Math.cos(t), s = Math.sin(t), q = b / 2; this.quad(frame, [o.x + s * q, spring - c * q, zb + 0.06], [o.x + c * r + s * q, spring + s * r - c * q, zb + 0.06], [o.x + c * r - s * q, spring + s * r + c * q, zb + 0.06], [o.x - s * q, spring + c * q, zb + 0.06], ft); }
      }
      if (o.trim) this.surround(trimMat, o, o.trim, z, o.trimOut || 0.1, trim);
      const wd = o.w + 2 * (o.trim || 0) + 0.3, yt = o.y + o.h + (o.trim || 0);
      if (o.ped) { // small pediment on a flat hood
        this.box(trimMat, o.x - wd / 2, yt, z, o.x + wd / 2, yt + 0.18, z + 0.28, trim);
        if (o.ped !== 'flat') { const hh = wd * 0.2, pts = o.ped === 'tri' ? [[o.x - wd / 2, yt + 0.18], [o.x + wd / 2, yt + 0.18], [o.x, yt + 0.18 + hh]] : Array.from({ length: 9 }, (_, k) => [o.x + Math.cos(Math.PI * k / 8) * wd / 2, yt + 0.18 + Math.sin(Math.PI * k / 8) * hh * 0.85]); this.slab(trimMat, pts, z, z + 0.24, trim); }
      }
      if (o.sillOut) this.box(trimMat, o.x - wd / 2, o.y - (o.trim || 0) - 0.16, z, o.x + wd / 2, o.y - (o.trim || 0), z + o.sillOut, trim);
    });
  }
  /** Surface of revolution around the frame's y axis. profile = [[r, y], ...] from bottom to top. */
  lathe(mat, profile, n, tint, { phase = 0, smooth = true, uv = null } = {}) {
    const P = profile, cs = Array.from({ length: n + 1 }, (_, i) => [Math.cos(phase + i / n * 2 * Math.PI), Math.sin(phase + i / n * 2 * Math.PI)]), s = SCALE[base(mat)] || 1;
    for (let k = 0; k + 1 < P.length; k++) {
      const [r0, y0] = P[k], [r1, y1] = P[k + 1], dr = r1 - r0, dy = y1 - y0, l = Math.hypot(dr, dy); if (l < 1e-6) continue;
      const slope = (m) => { const q = P[m], e = P[m + 1]; if (!q || !e) return null; const a = e[0] - q[0], b = e[1] - q[1], c = Math.hypot(a, b) || 1; return [b / c, -a / c]; };
      const own = slope(k), mix = (o) => { if (!o || o[0] * own[0] + o[1] * own[1] < 0.75) return own; const a = o[0] + own[0], b = o[1] + own[1], c = Math.hypot(a, b); return [a / c, b / c]; };
      const na = mix(slope(k - 1)), nb = mix(slope(k + 1)), rr = Math.max(r0, r1);
      for (let i = 0; i < n; i++) {
        const a = cs[i], b = cs[i + 1], A = [a[0] * r0, y0, a[1] * r0], B = [b[0] * r0, y0, b[1] * r0], C = [b[0] * r1, y1, b[1] * r1], D = [a[0] * r1, y1, a[1] * r1];
        const N = (c, q) => [c[0] * q[0], q[1], c[1] * q[0]], u0 = i / n * 2 * Math.PI * rr / s, u1 = (i + 1) / n * 2 * Math.PI * rr / s;
        this.quad(mat, B, A, D, C, tint, smooth ? [N(b, na), N(a, na), N(a, nb), N(b, nb)] : null, smooth && Math.abs(dy) > 0.3 * Math.abs(dr) ? [[u1, y0 / s], [u0, y0 / s], [u0, y1 / s], [u1, y1 / s]] : null);
      }
    }
  }
  /** Moulding swept round a path of [x,z] points with mitred corners. profile = [[out, y], ...] from bottom to top. */
  sweep(mat, path, profile, tint, closed = true) {
    let a = 0; const n = path.length; for (let i = 0; i < n; i++) { const p = path[i], q = path[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; }
    const pts = closed && a > 0 ? path.slice().reverse() : path; // now runs with the outside on its right-hand (+z for +x) side
    const nor = (p, q) => { const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; };
    const off = pts.map((p, i) => {
      const e0 = closed || i > 0 ? nor(pts[(i + n - 1) % n], p) : null, e1 = closed || i < n - 1 ? nor(p, pts[(i + 1) % n]) : null, A = e0 || e1, B = e1 || e0;
      const k = 1 / Math.max(0.35, 1 + A[0] * B[0] + A[1] * B[1]); return [(A[0] + B[0]) * k, (A[1] + B[1]) * k];
    });
    for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k + 1 < profile.length; k++) {
      const j = (i + 1) % n, [o0, y0] = profile[k], [o1, y1] = profile[k + 1], at = (m, o, y) => [pts[m][0] + off[m][0] * o, y, pts[m][1] + off[m][1] * o];
      this.quad(mat, at(i, o0, y0), at(j, o0, y0), at(j, o1, y1), at(i, o1, y1), tint);
    }
  }
  cornice(mat, path, y, h, out, tint, { dentils = 0, closed = true, top = true } = {}) {
    this.sweep(mat, path, [[0, y], [out * 0.18, y], [out * 0.18, y + h * 0.3], [out * 0.3, y + h * 0.36], [out * 0.3, y + h * 0.58], [out * 0.82, y + h * 0.62], [out * 0.82, y + h * 0.8], [out, y + h * 0.9], [out, y + h], [top ? -0.3 : 0, y + h]], tint, closed);
    if (dentils) { // path must be counter-clockwise or clockwise consistently; both sides handled by testing the sweep's own direction
      let a = 0; const n = path.length; for (let i = 0; i < n; i++) { const p = path[i], q = path[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; }
      const pts = closed && a > 0 ? path.slice().reverse() : path;
      for (let i = 0; i < (closed ? n : n - 1); i++) { const p = pts[i], q = pts[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.max(1, Math.floor(L / dentils)); this.at(p[0], 0, p[1], -Math.atan2(q[1] - p[1], q[0] - p[0]), () => { for (let k = 0; k < m; k++) { const x = (k + 0.5) * L / m; const u = x - dentils * 0.27, v = x + dentils * 0.27, b = y + h * 0.38, t = y + h * 0.6, i = out * 0.3, o = out * 0.66, D = fine(mat); this.quad(D, [u, b, o], [v, b, o], [v, t, o], [u, t, o], tint); this.quad(D, [v, b, o], [v, b, i], [v, t, i], [v, t, o], tint); this.quad(D, [u, b, i], [u, b, o], [u, t, o], [u, t, i], tint); this.quad(D, [u, b, i], [v, b, i], [v, b, o], [u, b, o], tint); } }); }
    }
  }
  column(x, z, y0, y1, r, tint, { mat = 'trim', n = 14, cap = 'ionic' } = {}) {
    this.at(x, 0, z, 0, () => {
      this.cbox(mat, 0, y0, 0, r * 2.7, r * 0.45, r * 2.7, tint); const b = y0 + r * 0.45, c = y1 - r * 1.1;
      this.lathe(mat, [[r * 1.32, b], [r * 1.38, b + r * 0.18], [r * 1.3, b + r * 0.32], [r * 1.1, b + r * 0.42], [r * 1.18, b + r * 0.56], [r * 1.02, b + r * 0.68], [r, b + (c - b) * 0.33], [r * 0.86, c], [r * 0.98, c + r * 0.12], [r * 0.88, c + r * 0.2], [r * 0.9, c + r * 0.4], [r * 1.2, c + r * 0.75]], n, tint);
      if (cap === 'ionic') for (const s of [-1, 1]) this.scroll(fine(mat), s * r * 1.05, c + r * 0.55, r, tint);
      this.cbox(mat, 0, c + r * 0.75, 0, r * 2.5, r * 0.35, r * 2.4, tint);
    });
  }
  scroll(mat, x, y, r, tint) { const R = r * 0.42, n = 10; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, p = [x + Math.cos(a) * R, y + Math.sin(a) * R], q = [x + Math.cos(b) * R, y + Math.sin(b) * R], z = r * 1.12; this.quad(mat, [p[0], p[1], z], [p[0], p[1], -z], [q[0], q[1], -z], [q[0], q[1], z], tint); this.tri(mat, [x, y, z * 1.06], [p[0], p[1], z], [q[0], q[1], z], tint); this.tri(mat, [x, y, -z * 1.06], [q[0], q[1], -z], [p[0], p[1], -z], tint); } }
  pilaster(mat, x, w, y0, y1, out, tint, z = 0) {
    this.box(mat, x - w / 2, y0, z, x + w / 2, y1, z + out, tint, false); const g = w * 0.09;
    this.box('trim', x - w / 2 - g, y0, z, x + w / 2 + g, y0 + w * 0.45, z + out + g, tint, false); this.box('trim', x - w / 2 - g * 0.6, y1 - w * 0.5, z, x + w / 2 + g * 0.6, y1 - w * 0.42, z + out + g * 0.6, tint); this.box('trim', x - w / 2 - g, y1 - w * 0.2, z, x + w / 2 + g, y1, z + out + g, tint);
  }
  balustrade(x0, x1, y, z, h, tint, step = 0.46) {
    this.box('trim', x0, y, z - 0.12, x1, y + 0.12, z + 0.12, tint); this.box('trim', x0, y + h - 0.12, z - 0.14, x1, y + h, z + 0.14, tint);
    const n = Math.max(1, Math.round((x1 - x0) / step / 1.35)), H = h - 0.24;
    for (let i = 0; i < n; i++) this.at(x0 + (i + 0.5) * (x1 - x0) / n, y + 0.12, z, 0, () => this.lathe('trim_', [[0.05, 0], [0.095, H * 0.3], [0.045, H * 0.72], [0.06, H]], 5, tint));
  }
  railing(x0, x1, y, z, h, step = 0.2, tint = '#fff') { const n = Math.max(1, Math.round((x1 - x0) / step)); this.box('iron_', x0, y + h - 0.05, z - 0.03, x1, y + h, z + 0.03, tint); this.box('iron_', x0, y + 0.08, z - 0.02, x1, y + 0.12, z + 0.02, tint); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, e = 0.016, a = [x - e, z + e], b = [x + e, z + e], c = [x, z - e]; for (const [p, q] of [[a, b], [b, c], [c, a]]) this.quad('iron_', [p[0], y, p[1]], [q[0], y, q[1]], [q[0], y + h, q[1]], [p[0], y + h, p[1]], tint); } }
  cross(x, y, z, h, tint = '#fff', mat = 'iron') { const t = h * 0.075; this.cbox(mat, x, y, z, t, h, t, tint); this.cbox(mat, x, y + h * 0.62, z, h * 0.56, t, t, tint); }
  tris() { return Object.values(this.b).reduce((a, b) => a + b.p.length / 9, 0); }
  build(scene, mats, { noShadow = [] } = {}) {
    for (const [k, b] of Object.entries(this.b)) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
      const m = new THREE.Mesh(g, mats[base(k)]); m.castShadow = !k.endsWith('_') && k !== 'glass' && k !== 'frame' && !noShadow.includes(k); m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = "downtown"; scene.add(m);
    }
  }
}
