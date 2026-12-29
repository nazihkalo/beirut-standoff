// Shared pieces for the landmarks of the east and the south: old Beirut houses with a triple arch, tiled hip roofs, painted stairs.
import { outline } from '../../landmarks/arch.js';

/** Metres from downtown to [lat, lon], the opposite of world.toLocal. */
export const ll = (x, z) => [33.8953 - z / 111320, 35.506 + x / (111320 * Math.cos(33.8953 * Math.PI / 180))];
const area = (r) => r.reduce((a, p, i) => { const q = r[(i + 1) % r.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0);
export const flip = (r) => (area(r) > 0 ? r.slice().reverse() : r); // outside on the right-hand side of every edge
export const edges = (r) => r.map((p, i) => { const q = r[(i + 1) % r.length], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz) || 1; return { p, q, L, nx: -dz / L, nz: dx / L, x: (p[0] + q[0]) / 2, z: (p[1] + q[1]) / 2, a: -Math.atan2(dz, dx) }; });
/** Smallest turned box around an outline: centre, sizes w and d, and the turn for A.at. */
export function box(p) { let best; for (const e of edges(p)) { const c = Math.cos(e.a), s = -Math.sin(e.a); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const [x, z] of p) { const u = x * c + z * s, v = -x * s + z * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); } const w = u1 - u0, d = v1 - v0; if (!best || w * d < best.w * best.d) { const u = (u0 + u1) / 2, v = (v0 + v1) / 2; best = { w, d, a: e.a, x: u * c - v * s, z: u * s + v * c, fill: Math.abs(area(p)) / 2 / (w * d) }; } } return best; }
export const lowest = (ctx, pts) => Math.min(...pts.map((p) => ctx.wide.terrain.at(p[0], p[1])));
export const rand = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

/** A.at for a drawing that pauses: `fn` is a generator, and the turned frame stays in place while it waits. An Arch belongs to one site, so nobody else draws meanwhile. */
export function* within(A, x, y, z, a, fn) { let m; A.at(x, y, z, a, () => { m = A.m; }); const old = A.m; A.m = m; yield* fn(); A.m = old; }

/** Folds small ornament of several materials into one painted mesh, so that a landmark costs six draw calls and not eleven. */
export function* slim(A) {
  const into = { dark: [0.008, 0.007, 0.005], iron_: [0.018, 0.015, 0.013], plain_: [1, 1, 1], trim_: [1, 1, 1], roof_: [1, 1, 1] }; // the materials' own colours, linear
  for (const [k, c] of Object.entries(into)) { const s = A.b[k]; if (!s) continue; const o = A.buf('frame'); for (let i = 0; i < s.p.length; i++) { o.p.push(s.p[i]); o.n.push(s.n[i]); o.c.push(s.c[i] * c[i % 3]); if (i % 30000 === 29999) yield; } for (const u of s.u) o.u.push(u); delete A.b[k]; yield; }
}

export function hip(A, b, y, rise, over, tint = '#c8623f') {
  const long = b.w >= b.d, W = (long ? b.w : b.d) / 2 + over, D = (long ? b.d : b.w) / 2 + over, r = W - D;
  A.at(b.x, y, b.z, b.a + (long ? 0 : Math.PI / 2), () => {
    A.quad('roof', [-W, 0, D], [W, 0, D], [r, rise, 0], [-r, rise, 0], tint); A.quad('roof', [W, 0, -D], [-W, 0, -D], [-r, rise, 0], [r, rise, 0], tint);
    A.tri('roof', [W, 0, D], [W, 0, -D], [r, rise, 0], tint); A.tri('roof', [-W, 0, -D], [-W, 0, D], [-r, rise, 0], tint);
    A.quad('trim', [-W, 0, -D], [W, 0, -D], [W, 0, D], [-W, 0, D], '#d8cdb8');
  });
}
export const lid = (A, mat, pts, y, tint, holes = []) => { const f = (r) => r.map(([x, z]) => [x, -z]); A.turned(() => A.face(mat, f(pts), holes.map(f), y, tint)); };

const PANES = ['#b5382f', '#2f6ea8', '#e0b23c', '#3d8a57', '#dfe7e4'];
/** Coloured fanlight in the head of an arch. */
function fanlight(A, o, z) { const p = outline(o.kind, o.x, o.y, o.w - 0.1, o.h - 0.05, o.n), c = [o.x, o.y + o.h - o.w * (o.kind === 'point' ? 0.78 : 0.5)]; for (let i = 2; i + 1 < p.length; i++) if (p[i][1] >= c[1] - 0.05 || p[i + 1][1] >= c[1] - 0.05) A.tri('frame', [c[0], c[1], z], [p[i][0], p[i][1], z], [p[i + 1][0], p[i + 1][1], z], PANES[i % 4]); for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const v = c[1] - 0.6 - k * 0.62, l = o.x + (s > 0 ? 0.06 : -0.3) * o.w, r = l + 0.24 * o.w; A.quad('frame', [l, v, z + 0.005], [r, v, z + 0.005], [r, v + 0.42, z + 0.005], [l, v + 0.42, z + 0.005], PANES[(k + (s > 0 ? 2 : 0)) % 5]); } }

/**
 * An old Beirut house on a mapped outline: blank base down to the lowest ground, a ground floor, upper floors, and in the middle of each long front the triple arch with its balcony.
 * o: tint, trim, shutter, mat, front [nx, nz] (the side with the door), base (height of the ground floor), floors [heights], arch 'point' | 'arch', glass (coloured), roof 'tile' | 'flat', both (triple arch on the back too), shops
 */
export function* house(A, ctx, b, o = {}) {
  const { tint = '#d9c49a', trim = '#efe6d2', shutter = '#5f7f73', mat = 'stone', base = 3.8, floors = [4.4, 4.2], arch = 'point', glass = false, roof = 'tile', front = [0, 1], shops = false, n = 3, aw = 1.35 } = o;
  const pts = flip(b.pts), es = edges(pts), score = (e) => (e.nx * front[0] + e.nz * front[1]) * Math.min(e.L, 20), main = es.slice().sort((p, q) => score(q) - score(p))[0], far = o.both && es.filter((e) => e !== main && e.L > 11).sort((p, q) => score(p) - score(q))[0];
  const y0 = ctx.wide.terrain.at(main.x + main.nx, main.z + main.nz) + (o.lift || 0.05), low = lowest(ctx, pts) - 0.6 - y0, top = base + floors.reduce((a, q) => a + q, 0), opt = { tint, trim, frameTint: '#f1ece0' };
  for (const e of es) yield* within(A, e.x, y0, e.z, e.a, function* () {
    const H = e.L / 2, rich = e === main || e === far, cw = rich && e.L > 9 ? n * (aw + 0.28) + 0.5 : 0, side = H - cw / 2, m = e.L < 3 ? 0 : cw ? Math.max(1, Math.floor(side / 2.7)) : Math.max(1, Math.floor(e.L / 3.6));
    const xs = []; if (cw) for (const s of [-1, 1]) for (let i = 0; i < m; i++) xs.push(s * (cw / 2 + (i + 0.5) * side / m)); else for (let i = 0; i < m; i++) xs.push(-H + (i + 0.5) * e.L / m);
    if (low < 0) A.wall(mat, -H, H, low, 0, [], { tint });
    // ground floor: wide arches with shutters where there are shops, small windows elsewhere
    const g = rich ? (shops ? Array.from({ length: Math.max(1, Math.floor(e.L / 4.2)) }, () => 0).map((_, i, r) => ({ kind: 'arch', x: -H + (i + 0.5) * e.L / r.length, y: 0.05, w: 2.5, h: base - 0.8, n: 8, fill: o.open || i % 3 === 0 ? 'glass' : 'frame', fillTint: o.open ? '#fff' : ['#4c5a55', '#6d4038', '#51616e'][(i + b.id) % 3], bars: [3, 3], lite: true, trim: 0.18, sill: false })) : [{ kind: 'arch', x: 0, y: 0.05, w: 1.7, h: Math.min(3, base - 0.5), n: 8, fill: 'frame', fillTint: '#5a4636', trim: 0.2, sill: false }, ...xs.map((x) => ({ kind: 'rect', x, y: 1, w: 1, h: Math.min(1.7, base - 1.5), trim: 0.12, bars: [2, 2], lite: true }))]) : xs.map((x) => ({ kind: 'rect', x, y: 1.3, w: 0.95, h: Math.min(1.4, base - 1.9), bars: null }));
    A.wall(mat, -H, H, 0, base, base < 1.6 ? [] : g, opt); let y = base; yield;
    for (const [k, fh] of floors.entries()) {
      const hh = Math.min(fh - 1.35, 2.5), ops = xs.map((x) => (glass && rich ? { kind: arch, x, y: y + 0.55, w: 1.15, h: fh - 1.35, n: 8, trim: 0.16, bars: [2, 3], lite: true } : { kind: 'rect', x, y: y + 0.55, w: 1.05, h: hh, trim: rich ? 0.14 : 0.1, bars: rich ? [2, 3] : null, lite: true, sillOut: rich ? 0.16 : 0, ped: rich && o.ped && !k ? 'tri' : undefined }));
      const tri = cw ? Array.from({ length: n }, (_, i) => ({ kind: arch, x: (i - (n - 1) / 2) * (aw + 0.28), y: y + 0.12, w: aw, h: fh - (i === (n - 1) / 2 ? 0.75 : 0.95), n: 10, trim: 0.12, trimOut: 0.07, sill: false, bars: [2, 4], lite: true, depth: 0.45 })) : [];
      A.wall(mat, -H, H, y, y + fh, [...ops, ...tri], opt); if (rich) yield;
      if (glass && rich) for (const q of [...ops, ...tri]) fanlight(A, q, -(q.depth ?? 0.35) + 0.09);
      if (shutter && !(glass && rich)) for (const q of ops) for (const s of [-1, 1]) A.box('plain_', q.x + s * 1.02 - 0.27, q.y, 0.03, q.x + s * 1.02 + 0.27, q.y + q.h, 0.1, shutter, false);
      if (cw) { for (let i = 0; i <= n; i++) A.column((i - n / 2) * (aw + 0.28), 0.03, y + 0.12, y + fh - 1.7, 0.1, trim, { n: 6, cap: '' });
        const bw = cw / 2 + 0.5, D = 1.15; if (o.balcony !== false) { A.box('trim', -bw, y - 0.16, 0, bw, y + 0.04, D, trim); for (let i = 0; i < 4; i++) A.box('trim', -bw + 0.3 + i * (2 * bw - 0.75) / 3, y - 0.6, 0, -bw + 0.45 + i * (2 * bw - 0.75) / 3, y - 0.16, 0.7, trim); A.railing(-bw + 0.05, bw - 0.05, y + 0.04, D - 0.08, 0.95, 0.28); for (const s of [-1, 1]) A.at(s * (bw - 0.06), 0, D / 2, Math.PI / 2, () => A.railing(-D / 2 + 0.05, D / 2, y + 0.04, 0, 0.95, 0.28)); } }
      y += fh; yield;
    }
  });
  for (let y = base, k = 0; k < floors.length; y += floors[k++]) A.at(0, y0, 0, 0, () => A.sweep('trim', pts, [[0, y - 0.12], [0.1, y - 0.1], [0.1, y + 0.08], [0, y + 0.12]], trim)); yield;
  const B = box(pts); A.at(0, y0, 0, 0, () => { A.cornice('trim', pts, top - 0.3, 0.45, roof === 'tile' ? 0.4 : 0.55, trim); lid(A, 'trim', pts, top + 0.12, '#b9ae9c'); if (roof === 'tile') { const k = B.fill > 0.86 ? 1 : 0.8; hip(A, { ...B, w: B.w * k, d: B.d * k }, top + 0.15, Math.min(B.w, B.d) * k * 0.24, k === 1 ? 0.55 : 0, o.tile); } else A.sweep('trim', pts, [[0, top + 0.1], [0, top + 0.95], [-0.25, top + 0.95], [-0.25, top + 0.1]], trim); });
  return { y0, top, main, pts, B };
}

/** Straight flight in the local frame: from (x0, y0) up to (x1, y1), between depths z0 and z1. */
export function flight(A, mat, x0, y0, x1, y1, z0, z1, tint, foot = -2) { const n = Math.max(1, Math.round(Math.abs(y1 - y0) / 0.17)); for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n; A.box(mat, Math.min(a, b), foot, z0, Math.max(a, b), y0 + (y1 - y0) * (i + 1) / n, z1, tint, false); } }

/** Public stairs along a street line. Every tread sits on the walkable ground, so people can walk up whatever the hill turns out to be. paint(k, u) gives the colour of a riser strip. */
export function* stairs(A, ctx, line, width, paint, tint = '#b7ad9b') {
  const T = (x, z) => ctx.wide.y(x, z), W = width / 2; let k = 0; // the drawn and walked ground, which lies a little off the bare terrain
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, nx = -uz, nz = ux;
    const at = (s, v) => [a[0] + ux * s + nx * v, a[1] + uz * s + nz * v], h = (s) => Math.max(T(...at(s, 0)), T(...at(s, -W)), T(...at(s, W))), P = (s, v, y) => { const q = at(s, v); return [q[0], y, q[1]]; };
    const cuts = [0]; for (let s = 0.12, g = h(0), m = 0; s < L - 0.12; s += 0.12) { const q = h(s); if (Math.abs(q - g) > 0.14 || s - cuts.at(-1) > 1.15) { cuts.push(s); g = q; } if (++m % 60 === 0) yield; } cuts.push(L); // a new step for every 15 cm of climb, however steep, and on flat stretches one every metre or so
    const g3 = (s) => [-W, 0, W].map((v) => T(...at(s, v))); let was = null; for (let c = 1; c < cuts.length; c++, k++) {
      const s0 = cuts[c - 1], s1 = cuts[c], G = [g3(s0), g3((s0 + s1) / 2), g3(s1)], [l, m, r] = [0, 1, 2].map((q) => Math.max(G[0][q], G[1][q], G[2][q])), d = 0.04 + Math.max(0, m - (l + r) / 2), gl = l + d, gr = r + d; // just above the ground along the whole step, leaning with the hill so that feet do not sink in
      const Y = (v, a = gl, b = gr) => a + (b - a) * (v + W) / width; if (!was) was = [gl - 0.15, gr - 0.15];
      A.quad('trim', P(s0, -W, gl), P(s0, W, gr), P(s1, W, gr), P(s1, -W, gl), tint); for (const v of [-1, 1]) { const g = v < 0 ? gl : gr, q = [P(s0, v * W, g), P(s0, v * W, g - 2.5), P(s1, v * W, g - 2.5), P(s1, v * W, g)]; A.quad('trim', ...(v < 0 ? q : q.reverse()), tint); }
      const n = 8, rise = (gl + gr - was[0] - was[1]) / 2, up = rise >= 0, e = Math.min(Math.abs(rise) < 0.06 ? 0.34 : 0.08, (s1 - s0) / 2), t = up ? s0 : s0 - e, now = [gl, gr], lo = up ? was : now, hi = up ? now : was; // the paint: the riser, and a strip along the edge of the step
      for (let j = 0; j < n; j++) { const v0 = -W + j * width / n, v1 = v0 + width / n, q = [P(s0, v0, Y(v0, ...lo)), P(s0, v1, Y(v1, ...lo)), P(s0, v1, Y(v1, ...hi)), P(s0, v0, Y(v0, ...hi))], col = paint(k, j), a0 = Y(v0, ...hi) + 0.006, a1 = Y(v1, ...hi) + 0.006; if (Math.abs(rise) > 0.005) A.quad('frame', ...(up ? q : q.reverse()), col); if (up || c > 1) A.quad('frame', P(t, v0, a0), P(t, v1, a1), P(t + e, v1, a1), P(t + e, v0, a0), col); }
      was = now; if (c % 12 === 0) yield;
    }
  }
}

/** A closed fence of collision walls around points. */
export const fence = (ctx, pts, h) => pts.forEach((p, i) => ctx.wall(p, pts[(i + 1) % pts.length], h));
/** Local (x, z) of a frame at e, in world metres. */
export const out = (e, x, z) => [e.x + x * Math.cos(e.a) + z * Math.sin(e.a), e.z - x * Math.sin(e.a) + z * Math.cos(e.a)];
/** A hidden dark box inside a building, `d` metres behind each face (or d(edge)): panes throw no shadow, so without it the sun would shine straight through. */
export function core(A, pts, y0, y1, d) {
  const L = edges(pts).map((e) => { const o = typeof d === 'function' ? d(e) : d; return [e.nx, e.nz, e.nx * (e.p[0] - e.nx * o) + e.nz * (e.p[1] - e.nz * o), [e.p[0] - e.nx * o, e.p[1] - e.nz * o]]; });
  const r = L.map((b, i) => { const a = L[(i + L.length - 1) % L.length], k = a[0] * b[1] - a[1] * b[0]; return Math.abs(k) < 0.05 ? b[3] : [(a[2] * b[1] - a[1] * b[2]) / k, (a[0] * b[2] - a[2] * b[0]) / k]; });
  A.sweep('trim', r, [[0, y0], [0, y1]], '#1d1f22'); lid(A, 'trim', r, y1, '#1d1f22');
}

/** A stepped street of plain stone, from wall to wall: short flights of three 15 cm steps with long landings between them. People walk on the smooth ground just under it, so no tread may lie far above that. */
export function* passage(A, ctx, line, max = 6.4) {
  const G = (x, z) => ctx.wide.y(x, z), road = ctx.tile.kerb, near = [...ctx.buildings.values()].filter((b) => b.pts.some((p) => Math.hypot(p[0] - ctx.x, p[1] - ctx.z) < 130)), TREAD = ['#bcb09a', '#b3a791', '#c3b8a3'], RISER = '#857b69', NOSE = '#d9d0be';
  const free = (x, z, dx, dz) => { let r = max; for (const b of near) for (let i = 0; i < b.pts.length; i++) { const p = b.pts[i], q = b.pts[(i + 1) % b.pts.length], ex = q[0] - p[0], ez = q[1] - p[1], d = dx * ez - dz * ex; if (Math.abs(d) < 1e-9) continue; const u = ((p[0] - x) * ez - (p[1] - z) * ex) / d, v = ((p[0] - x) * dz - (p[1] - z) * dx) / d; if (u > 0 && u < r && v >= 0 && v <= 1) r = u; } if (road) for (let u = 0; u < r; u += 0.4) if (road(x + dx * u, z + dz * u) < 0.3) return u - 0.4; return r; };
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, nx = -uz, nz = ux, at = (s, v) => [a[0] + ux * s + nx * v, a[1] + uz * s + nz * v], g = (s, v) => G(...at(s, v)), P = (s, v, y) => { const q = at(s, v); return [q[0], y, q[1]]; };
    // cross sections every half metre: how far it is to the wall on either side
    const n = Math.ceil(L / 0.5), S = []; for (let k = 0; k <= n; k++) { const s = Math.min(L - 0.02, 0.02 + k * L / n), c = at(s, 0); S.push([s, -free(c[0], c[1], -nx, -nz), free(c[0], c[1], nx, nz)]); if (k % 4 === 3) yield; }
    const wide = (s) => S[Math.min(n, Math.max(0, Math.round(s / L * n)))];
    // landings: a new one for every 45 cm of climb, each at the height of its highest ground
    const cut = [0]; let y = g(0, 0); for (let s = 0.25; s < L - 1.2; s += 0.25) if (Math.abs(g(s, 0) - y) > 0.44 && s - cut.at(-1) > 1.6) { cut.push(s); y = g(s, 0); } cut.push(L); yield;
    const lev = []; for (let k = 1; k < cut.length; k++) { const s0 = cut[k - 1], s1 = cut[k], m = (s0 + s1) / 2, w = wide(m), lean = (g(m, w[2]) - g(m, w[1])) / Math.max(1, w[2] - w[1]); let h = -1e9; for (let s = s0; s <= s1 + 0.01; s += (s1 - s0) / 6) for (const v of [w[1], w[1] / 2, 0, w[2] / 2, w[2]]) h = Math.max(h, g(s, v) - lean * v); lev.push([h + 0.03, lean]); yield; }
    const piece = (s0, s1, h, lean, tint) => { const p = wide(s0 + 0.01), q = wide(s1 - 0.01), l = Math.max(p[1], q[1]), r = Math.min(p[2], q[2]); if (r - l < 1.5) return null; const Y = (v) => h + lean * v; A.quad('trim', P(s0, l, Y(l)), P(s0, r, Y(r)), P(s1, r, Y(r)), P(s1, l, Y(l)), tint); for (const v of [l, r]) { const o = [P(s0, v, Y(v)), P(s0, v, Y(v) - 1.5), P(s1, v, Y(v) - 1.5), P(s1, v, Y(v))]; A.quad('trim', ...(v === l ? o : o.reverse()), RISER); } return [l, r]; };
    const face = (s, up, h, h0, lean, w) => { if (!w) return; const [l, r] = w, q = [P(s, l, h0 + lean * l), P(s, r, h0 + lean * r), P(s, r, h + lean * r), P(s, l, h + lean * l)]; A.quad('trim', ...(up ? q : q.reverse()), RISER); const t = up ? s : s - 0.07; A.quad('trim', P(t, l, h + lean * l + 0.006), P(t, r, h + lean * r + 0.006), P(t + 0.07, r, h + lean * r + 0.006), P(t + 0.07, l, h + lean * l + 0.006), NOSE); };
    let h = lev[0][0] - 0.15; for (let k = 0; k < lev.length; k++) {
      const [h1, lean] = lev[k], d = h1 - h, up = d > 0, m = Math.max(1, Math.round(Math.abs(d) / 0.15)), go = 0.4, s0 = cut[k], s1 = cut[k + 1]; let s = s0;
      for (let j = 1; j <= m; j++) { const e = j < m ? Math.min(s + go, s1) : s, y1 = h + d * j / m; const w = j < m ? piece(s, e, y1, lean, TREAD[j % 3]) : null; face(s, up, up ? y1 : y1 - d / m, up ? y1 - d / m - 0.02 : y1 - 0.02, lean, w || piece(s, Math.min(s + 0.3, s1), h1, lean, TREAD[0])); s = e; }
      for (let q = 0, c = Math.max(1, Math.ceil((s1 - s) / 0.9)); q < c; q++) piece(s + (s1 - s) * q / c, s + (s1 - s) * (q + 1) / c, h1, lean, TREAD[(q * 7 + k) % 3]); h = h1; yield;
    }
  }
}

/** A low kerb round a traffic island or bed, following the ground. */
export function kerb(A, ctx, pts, h, w, tint) { const r = flip(pts), y = (p) => ctx.wide.y(p[0], p[1]); for (const e of edges(r)) { const n = Math.max(1, Math.ceil(e.L / 3)); for (let i = 0; i < n; i++) { const P = (u, d) => [e.p[0] + (e.q[0] - e.p[0]) * u - e.nx * d, e.p[1] + (e.q[1] - e.p[1]) * u - e.nz * d], a = P(i / n, 0), b = P((i + 1) / n, 0), c = P((i + 1) / n, w), d = P(i / n, w), ya = y(a), yb = y(b), V = (q, t) => [q[0], t, q[1]]; A.quad('trim', V(a, ya - 0.4), V(b, yb - 0.4), V(b, yb + h), V(a, ya + h), tint); A.quad('trim', V(a, ya + h), V(b, yb + h), V(c, yb + h), V(d, ya + h), tint); A.quad('trim', V(c, yb - 0.4), V(d, ya - 0.4), V(d, ya + h), V(c, yb + h), tint); } } }
