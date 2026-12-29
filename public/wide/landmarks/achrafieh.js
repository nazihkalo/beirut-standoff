// Achrafieh, Gemmayzeh, Mar Mikhael and Bourj Hammoud. See index.js for what a site is.
// One site per 240 m square, because a site can only count on the buildings of its own square. Outlines come from the map, heights from the terrain.
// Shapes after street photos (Mapillary) where there are any. The palaces on Rue Sursock are not in those photos: their character is right, their details are free.
import { makeFlag } from '../../standoff-models.js';
import { house, within, slim, stairs, passage, core, hip, flight, fence, out, ll, flip, edges, box, lowest, lid, rand } from './achrafieh-kit.js';

const WHITE = '#f3efe4', SAND = '#d8bd86', CREAM = '#e6d6b4';
const site = (id, name, x, z, r, replaces, draw) => ({ id, name, at: ll(x, z), r, replaces, *build(A, ctx) { yield* draw(A, ctx, (n) => ctx.buildings.get(n)); yield; yield* slim(A); } });

/** Paint for stairs: broad diamonds in five colours, as the neighbourhood's painters laid them over the risers. */
const RAINBOW = ['#c8432f', '#e2a02f', '#e9dfc6', '#2f8f8a', '#2d5b95'], diamonds = (k, j) => RAINBOW[Math.floor((Math.abs((k % 12) - 6) + Math.abs(j - 3.5)) / 2) % 5], keys = (k, j) => ((k + (j >> 2)) % 3 ? '#e8e2d2' : ['#3e7f92', '#b9543f', '#d6a63c'][Math.floor(k / 6) % 3]);

/** Sursock Museum: white, two rows of coloured glass, a tall middle, and a flight of steps up to it from either side. */
function* museum(A, ctx, b) {
  const h = yield* house(A, ctx, b, { mat: 'trim', tint: WHITE, trim: '#ffffff', base: 3, floors: [5.6, 5], arch: 'point', glass: true, roof: 'flat', front: [0, 1], aw: 1.7, balcony: false, shutter: null, both: false, lift: 0.3 }); yield;
  A.at(h.main.x, h.y0, h.main.z, h.main.a, () => {
    const H = h.main.L / 2, D = 2.5, L = 3.6, S = 6.2, low = -8; // landing, then one flight to the left and one to the right
    A.box('trim', -L, low, 0, L, 3, D - 0.2, WHITE); A.box('trim', -L, low, 0, L, 0, D, WHITE); A.box('trim', -L, 2.8, 0, L, 3, D, WHITE); A.at(0, 0, D, 0, () => A.wall('trim', -L, L, 0, 3, [{ kind: 'arch', x: 0, y: 0, w: 2, h: 2.5, n: 8, fill: 'dark', depth: 0.15, trim: 0.18, sill: false }], { tint: WHITE }));
    for (const s of [-1, 1]) { flight(A, 'trim', s * (L + S), 0, s * L, 3, 0.05, D, '#c3b8a2', low); for (let i = 0; i < 18; i++) { const u = (i + 0.5) / 18, x = s * (L + (1 - u) * S), y = 3 * Math.ceil(u * 18) / 18; A.box('trim', Math.min(x - s * S / 36, x + s * S / 36) , y - 0.035, 0.05, Math.max(x - s * S / 36, x + s * S / 36), y + 0.012, D + 0.05, '#e4dccb', false); if (i % 2) A.cbox('trim', x, y, D - 0.12, 0.09, 0.85, 0.09, WHITE); } { const p = [[s * (L + S), 0.85], [s * L, 3.85]].sort((q, r) => q[0] - r[0]); A.slab('trim', [p[0], p[1], [p[1][0], p[1][1] + 0.13], [p[0][0], p[0][1] + 0.13]], D - 0.2, D - 0.04, WHITE); } A.cbox('trim', s * (L + S + 0.2), low, D - 0.2, 0.6, 1.9 - low, 0.6, WHITE); }
    A.balustrade(-L, L, 3, D - 0.18, 0.95, WHITE);
    // the raised middle with its three-cornered crown
    A.box('trim', -4.2, h.top - 0.2, -3, 4.2, h.top + 2, 0.12, WHITE, false); A.slab('trim', [[-4.5, h.top + 2], [4.5, h.top + 2], [0, h.top + 3.5]], -3, 0.3, WHITE); for (const s of [-1, 1]) A.pilaster('trim', s * 4, 0.6, 3, h.top + 1.9, 0.16, '#ffffff');
    for (const s of [-1, 1]) A.pilaster('trim', s * (H - 0.4), 0.7, 0, h.top - 0.3, 0.14, '#ffffff');
    const e = h.main, c = [[-L - S - 0.5, 0], [-L - S - 0.5, D], [L + S + 0.5, D], [L + S + 0.5, 0]].map(([x, z]) => out(e, x, z)); for (let i = 0; i < 3; i++) ctx.wall(c[i], c[i + 1], 4);
  });
}

/** The head office of the electricity company: fourteen floors on concrete portals, with a deep screen of cells and a stair tower on the sunny side (street photo looking north from 33.8958, 35.5218). */
function* edl(A, ctx, b) {
  const pts = flip(b.pts), B = box(pts), y0 = Math.max(...pts.map((p) => ctx.wide.terrain.at(p[0], p[1]))) + 0.1, low = lowest(ctx, pts) - 0.5, F = 3.1, N = 14, P = 5.5, top = P + F * N, C = '#b9b2a4';
  yield* within(A, B.x, y0, B.z, B.w > B.d ? B.a : B.a + Math.PI / 2, function* () {
    const W = Math.max(B.w, B.d), D = Math.min(B.w, B.d), south = Math.cos(B.w > B.d ? B.a : B.a + Math.PI / 2) >= 0 ? 0 : 2;
    A.box('trim', -W / 2, low - y0, -D / 2, W / 2, 0, D / 2, '#8f897d'); A.box('glass', -W / 2 + 5, 0, -D / 2 + 3, W / 2 - 5, P, D / 2 - 3, '#fff', false);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const x = -W / 2 + 2 + i * (W - 4) / 4; A.box('trim', x - 0.6, 0, s * (D / 2 - 1.4) - 0.9, x + 0.6, P, s * (D / 2 - 1.4) + 0.9, C, false); }
    A.box('trim', -W / 2 + 0.8, 0, -D / 2 + 3.4, W / 2 - 0.8, top, D / 2 - 3.4, '#1d1f22', false); A.box('glass', -W / 2 + 0.25, P, -D / 2 + 1.3, W / 2 - 0.25, top, D / 2 - 1.3, '#fff'); for (let k = 0; k <= N; k++) A.box('trim', -W / 2, P + k * F - 0.22, -D / 2 + (k ? 0.5 : 0), W / 2, P + k * F + 0.22, D / 2 - (k ? 0.5 : 0), C);
    yield; for (const s of [-1, 1]) A.box('trim', s * W / 2 - 0.3, P, -D / 2 + 0.6, s * W / 2 + 0.3, top + 1, D / 2 - 0.6, C);
    A.at(0, 0, 0, south ? Math.PI : 0, () => { const n = Math.round(W / 1.55), z = D / 2; for (let i = 0; i <= n; i++) { const x = -W / 2 + i * W / n; A.box('trim', x - 0.09, P, z - 1, x + 0.09, top + 0.6, z + 0.25, '#c9c2b3', false); } for (let k = 0; k <= N * 2; k++) A.box('trim', -W / 2, P + k * F / 2 - 0.08, z - 0.6, W / 2, P + k * F / 2 + 0.08, z + 0.2, '#c9c2b3'); A.box('glass', W * 0.2 - 2.6, 0, z, W * 0.2 + 2.6, top + 4, z + 2.4, '#fff', false); A.box('trim', W * 0.2 + 0.2, 0, z + 0.2, W * 0.2 + 1.9, top + 6, z + 3, '#a89c88', false); for (let k = 0; k <= N; k++) A.box('trim', W * 0.2 - 2.8, P + k * F - 0.2, z, W * 0.2 + 2.8, P + k * F + 0.35, z + 2.6, '#d3ccbd'); });
    A.at(0, 0, 0, south ? 0 : Math.PI, () => { const n = Math.round(W / 3.1); for (let i = 0; i <= n; i++) { const x = -W / 2 + i * W / n; A.box('trim', x - 0.14, P, D / 2 - 1.3, x + 0.14, top, D / 2 - 0.4, C, false); } });
    A.box('trim', -W / 2, top + 0.2, -D / 2 + 0.5, W / 2, top + 1, D / 2 - 0.5, '#a39c8f'); A.box('trim', -8, top + 1, -4, 4, top + 4.2, 4, C);
  });
}

/** The low wing of the same head office, towards the port. The photo from the north shows two or three plain floors with the tower rising behind; the rest of its look is not known. */
function* wing(A, ctx, b) {
  const pts = flip(b.pts), y0 = Math.max(...pts.map((p) => ctx.wide.terrain.at(p[0], p[1]))) + 0.1, low = lowest(ctx, pts) - 0.5 - y0, H = 9, C = '#d2c9b6';
  for (const e of edges(pts)) yield* within(A, e.x, y0, e.z, e.a, function* () { yield; const h = e.L / 2, n = Math.floor(e.L / 4.2); A.wall('trim', -h, h, low, 0, [], { tint: '#8f897d' }); A.wall('trim', -h, h, 0, H, [0, 1].flatMap((f) => Array.from({ length: n }, (_, i) => ({ kind: 'rect', x: -h + (i + 0.5) * e.L / n, y: 1.2 + f * 4.3, w: 2.6, h: 1.9, bars: [2, 1], lite: true, frameTint: '#5b564c' }))), { tint: C }); });
  A.at(0, y0, 0, 0, () => { A.sweep('trim', pts, [[0, H], [0.12, H], [0.12, H + 0.9], [-0.25, H + 0.9], [-0.25, H]], '#bdb4a2'); lid(A, 'trim', pts, H + 0.05, '#a39c8f'); core(A, pts, low, H, 0.8); });
}

/** The long, low engine shed beside the station: plain walls, big plank doors, a rusty roof. No picture of it was found. */
function* shed(A, ctx, b) {
  const pts = flip(b.pts), y0 = Math.max(...pts.map((p) => ctx.wide.terrain.at(p[0], p[1]))) + 0.05, low = lowest(ctx, pts) - 0.5 - y0, H = 3.7, S = '#b9a581';
  for (const e of edges(pts)) yield* within(A, e.x, y0, e.z, e.a, function* () { yield; const h = e.L / 2, n = e.L > 12 ? 4 : 1; A.wall('stone', -h, h, low, H, Array.from({ length: n }, (_, i) => ({ kind: 'rect', x: -h + (i + 0.5) * e.L / n, y: 0.02, w: 3, h: 3, fill: 'frame', fillTint: ['#57483a', '#4b4036', '#604d3c'][i % 3], depth: 0.25, sill: false })), { tint: S }); });
  hip(A, box(pts), y0 + H, 1.3, 0.5, '#80604e');
}

/** Mar Mikhael station: a stone house with a tiled roof, and a steam engine with two wagons rusting on the rails behind it. */
function* station(A, ctx, b) {
  const h = yield* house(A, ctx, b, { tint: '#cdb285', base: 4.2, floors: [4], arch: 'arch', front: [0, 1], roof: 'tile', shutter: '#5a6b5e', balcony: false }), B = h.B, T = ctx.wide.terrain, R = '#7a4630', R2 = '#5b382a', K = '#33302d';
  A.at(B.x, 0, B.z, B.a + (B.w > B.d ? 0 : Math.PI / 2), () => {
    const c = Math.cos(B.a), s = -Math.sin(B.a), side = c >= 0 ? -1 : 1, off = Math.min(B.w, B.d) / 2 + 4.2, z = side * off, at = [B.x + z * -s, B.z + z * c], y = T.at(...at) + 0.05; // behind the house, away from the street
    A.at(0, y, z, 0, () => {
      for (const q of [-0.72, 0.72]) A.box('frame', -17, 0.1, q - 0.04, 17, 0.24, q + 0.04, '#6b4a38'); for (let x = -16.8; x < 17; x += 0.75) A.box('frame', x - 0.12, 0, -1.2, x + 0.12, 0.1, 1.2, '#4a3a2c');
      const wheel = (x, r) => { for (const q of [-0.78, 0.78]) A.at(x, 0.24 + r, q, 0, () => { const o = Array.from({ length: 12 }, (_, i) => [Math.cos(i / 6 * Math.PI) * r, Math.sin(i / 6 * Math.PI) * r]); A.slab('plain', o, -0.06, 0.06, R2); A.at(0, 0, 0, Math.PI, () => A.face('plain', o, [], 0.07, R2)); }); };
      // engine: boiler, smokebox, chimney, dome, cab, side tanks
      for (const x of [9, 10.6, 12.2]) wheel(x, 0.55); wheel(14.3, 0.35); A.box('plain', 7.2, 0.95, -1.1, 15.4, 1.2, 1.1, K); A.at(8.8, 2.1, 0, 0, () => { const m = A.m.clone(); A.m.multiply(A.m.clone().makeRotationZ(-Math.PI / 2)); A.lathe('plain', [[0, -0.2], [0.78, -0.2], [0.78, 4.6], [0.86, 4.6], [0.86, 6], [0, 6]], 14, R); A.m.copy(m); });
      A.at(14.2, 0, 0, 0, () => A.lathe('plain', [[0.2, 2.8], [0.2, 3.7], [0.3, 3.75], [0.3, 3.95]], 10, K)); A.at(11.6, 0, 0, 0, () => A.lathe('plain', [[0.34, 2.75], [0.34, 3.2], [0, 3.45]], 10, R2)); for (const q of [-1, 1]) A.box('plain', 9.2, 1.2, q * 1.2 - 0.25, 12.4, 2.4, q * 1.2 + 0.25, R);
      A.box('plain', 7.2, 1.2, -1.25, 9, 2.3, 1.25, R); for (const x of [7.3, 8.9]) for (const q of [-1.15, 1.15]) A.box('plain', x - 0.08, 2.3, q - 0.08, x + 0.08, 3.4, q + 0.08, R2); A.box('plain', 7, 3.4, -1.4, 9.2, 3.55, 1.4, R2); A.box('plain', 15.4, 0.8, -1.2, 15.6, 1.2, 1.2, '#8b2f22');
      for (const x0 of [-0.6, -9.6]) { for (const x of [x0, x0 + 4.6]) wheel(x, 0.42); A.box('plain', x0 - 1.4, 0.95, -1.2, x0 + 6, 1.15, 1.2, K); A.box('plain', x0 - 1.3, 1.15, -1.2, x0 + 5.9, x0 < -5 ? 2 : 3.3, 1.2, x0 < -5 ? R2 : '#80503a'); if (x0 > -5) { A.box('plain', x0 - 1.45, 3.3, -1.35, x0 + 6.05, 3.42, 1.35, R2); for (const q of [-1, 1]) A.box('frame', x0 + 1.4, 1.3, q * 1.22 - 0.03, x0 + 3.2, 3.1, q * 1.22 + 0.03, '#45291f'); } }
      const p = [[-11.2, -1.4], [15.7, -1.4], [15.7, 1.4], [-11.2, 1.4]].map(([u, v]) => [at[0] + u * c - v * s, at[1] + u * s + v * c]); fence(ctx, p, 3);
    });
  });
}

/** Sama Beirut: a slab of blue glass and white floor edges, fifty storeys over its podium. The map has one outline for both, so the tower's place on it is a guess. */
function* sama(A, ctx, b) {
  const pts = flip(b.pts), low = lowest(ctx, pts) - 0.5, y0 = Math.max(...pts.map((p) => ctx.wide.terrain.at(p[0], p[1]))), base = 13, H = b.h, W = '#eef0ee';
  for (const e of edges(pts)) yield* within(A, e.x, y0, e.z, e.a, function* () { yield; const h = e.L / 2; A.box('glass', -h, low - y0, -0.4, h, base, -0.1, '#a9cdf0', false); for (let y = Math.ceil((low - y0) / 4.3) * 4.3; y < base + 1; y += 4.3) A.box('trim', -h, y - 0.25, -0.5, h, y + 0.25, 0.05, W); for (let x = -h; x <= h + 0.1; x += Math.max(4, e.L / Math.max(1, Math.round(e.L / 5)))) A.box('trim', x - 0.2, low - y0, -0.5, x + 0.2, base, 0.02, W, false); });
  lid(A, 'trim', pts, y0 + base + 0.1, '#b9b4aa');
  const long = edges(pts).sort((p, q) => q.L - p.L)[0]; yield; A.at(long.x, y0, long.z, long.a, () => A.at(8, 0, -15.5, 0, () => { // it stands behind the long side
    const X = 17, Z = 11, F = 3.7, n = Math.floor((H - base) / F), B = '#a9cdf0'; A.box('trim', -X + 1, base - 1, -Z + 1, X - 1, H - 0.5, Z - 1, '#1d2a38', false); A.box('glass', -X + 0.35, base, -Z + 0.35, X - 0.35, H, Z - 0.35, B, false);
    for (let k = 0; k <= n; k++) { const y = base + k * F, side = Math.floor(k / 9) % 2 ? 1 : -1; A.box('trim', -X, y - 0.28, -Z, X, y + 0.28, Z, W); if (k < n) for (const f of [-1, 1]) A.box('trim', side * X - (side > 0 ? 5 : 0), y, f * Z - 0.3, side * X + (side > 0 ? 0 : 5), y + F, f * Z + 0.3, W, false); } // white only in the floor edges and in one strip that changes sides every nine floors
    for (let x = -X + 2.6; x < X - 1; x += 2.6) for (const f of [-1, 1]) A.box('frame', x - 0.05, base, f * (Z - 0.3) - 0.06, x + 0.05, H, f * (Z - 0.3) + 0.06, '#51677c', false);
    A.box('glass', -X + 3, H, -Z + 2, X - 6, H + 4.5, Z - 2, B); A.box('trim', -X + 3, H + 4.5, -Z + 2, X - 6, H + 5, Z - 2, W); A.box('trim', -X + 6, H + 5, -4, -2, H + 8, 4, W);
  }));
  const c = A.b.glass.c; for (let q = 0; q < c.length; q += 3) { c[q] = 0.8; c[q + 1] = 1.8; c[q + 2] = 3.4; } // the shared glass is nearly black: this building's is clearly blue
}

/** ABC: long sandstone walls with few openings, a glass roof, and the three letters. Sassine Square's tall flag stands on its own island. */
function* abc(A, ctx, b) {
  const pts = flip(b.pts), low = lowest(ctx, pts) - 0.5, y0 = pts.reduce((a, p) => a + ctx.wide.terrain.at(p[0], p[1]), 0) / pts.length, top = 12, es = edges(pts), S = '#d9c6a0';
  for (const e of es) yield* within(A, e.x, 0, e.z, e.a, function* () { yield;
    const h = e.L / 2, g = ctx.wide.terrain.at(e.x + e.nx, e.z + e.nz), n = Math.floor(e.L / 9), Y = y0 + top; A.wall('stone', -h, h, low, Y, e.L > 12 && Y - g > 7 ? Array.from({ length: n }, (_, i) => ({ kind: 'rect', x: -h + (i + 0.5) * e.L / n, y: g + 0.6, w: 5.4, h: 3.6, depth: 0.4, bars: [4, 1], frameTint: '#40403e' })) : [], { tint: S });
    for (let y = Y - 1.4; y > g + 3; y -= 4.2) A.box('trim', -h, y, 0, h, y + 0.3, 0.16, '#efe3c8');
    if (e.L > 40) A.at(0, Y - 5.6, 0.1, 0, () => { const t = 0.55, d = 0.3, bar = (p) => A.slab('frame', p, 0, d, '#2a2a2c'), r = (x0, y0, x1, y1) => bar([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]); bar([[-5.2, 0], [-4.6, 0], [-3.3, 3], [-3.9, 3]]); bar([[-2, 0], [-1.4, 0], [-3.3, 3], [-3.9, 3]].reverse()); r(-4.4, 0.9, -2.2, 1.3); r(-0.9, 0, -0.9 + t, 3); for (const y of [0, 1.25, 2.5]) r(-0.4, y, 1.1, y + 0.5); r(0.9, 0.2, 1.45, 1.4); r(0.9, 1.6, 1.45, 2.8); r(2.4, 0.3, 2.95, 2.7); for (const y of [0, 2.5]) r(2.7, y, 4.7, y + 0.5); });
  });
  A.at(0, y0, 0, 0, () => { A.sweep('trim', pts, [[0, top], [0, top + 1], [-0.4, top + 1], [-0.4, top]], S); lid(A, 'trim', pts, top + 0.05, '#aaa293'); });
  const B = box(pts); A.at(B.x, y0 + top, B.z + 20, B.a, () => { A.at(0, 0, 0, 0, () => { const w = 26, d = 12; A.box('trim', -w, 0, -d, w, 1.2, d, '#d8d2c4'); for (const s of [0, Math.PI]) A.at(0, 0, 0, s, () => { A.quad('glass', [-w, 1.2, d], [w, 1.2, d], [w, 6, 0], [-w, 6, 0], '#fff'); A.tri('glass', [w, 1.2, d], [w, 1.2, -d], [w, 6, 0], '#fff'); for (let x = -w; x <= w; x += 4) A.quad('frame', [x - 0.1, 1.25, d], [x + 0.1, 1.25, d], [x + 0.1, 6.06, 0], [x - 0.1, 6.06, 0], '#e8e4da'); }); }); });
  const fx = 1360, fz = 879, y = ctx.wide.terrain.at(fx, fz), f = makeFlag('lebanon'); A.at(fx, y, fz, 0, () => { A.lathe('trim', [[2.2, -0.6], [2.2, 0.55], [1.8, 0.6], [0, 0.6]], 16, '#cfc6b2'); A.lathe('frame', [[0.2, 0.6], [0.11, 25]], 8, '#e6e6e2'); });
  f.traverse((o) => { o.userData.shared = true; }); f.scale.setScalar(4.5); f.position.set(fx, y + 17, fz); f.rotation.y = 0.5; ctx.scene.add(f); fence(ctx, [[-1.8, -1.8], [1.8, -1.8], [1.8, 1.8], [-1.8, 1.8]].map(([a, c]) => [fx + a, fz + c]), 1);
}

/** Bourj Hammoud: the web of black cables over its shopping streets, from house to house. */
function* cables(A, ctx, name) {
  const T = ctx.wide.terrain, t = ctx.tile; let k = 0;
  for (const r of t.roads) if (name.test(r.latin)) for (let i = 1; i < r.pts.length; i++) {
    const [a, b] = [r.pts[i - 1], r.pts[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    for (let s = 3; s < L; s += 6, k++) { const c = [a[0] + ux * s, a[1] + uz * s]; if (k % 12 === 11) yield; if (c[0] < t.x || c[0] >= t.x + t.size || c[1] < t.z || c[1] >= t.z + t.size) continue; const W = r.width / 2 + 2.2, y = T.at(...c) + 7 + rand(k) * 4; for (let m = 0; m < 3; m++) { const d = (rand(k * 7 + m) - 0.5) * 16, y1 = y + rand(k + m) * 1.6, y2 = y + rand(k * 3 + m) * 1.6, sag = 0.5 + rand(k + m * 5) * 0.9; let p = null; for (let j = 0; j <= 6; j++) { const u = j / 6, v = -W + 2 * W * u, q = [c[0] - uz * v + ux * d * u, y1 + (y2 - y1) * u - sag * 4 * u * (1 - u), c[1] + ux * v + uz * d * u]; if (p) for (const f of [0, 1]) { const o = [[...p], [...q], [q[0], q[1] + 0.05, q[2]], [p[0], p[1] + 0.05, p[2]]]; A.quad('frame', ...(f ? o.reverse() : o), '#1b1a19'); } p = q; } } }
  }
}

const G = (o) => ({ base: 4.2, floors: [4.5, 4.2], shops: true, ...o });
export const sites = [
  site('sursock-museum', 'Sursock Museum', 950, 262, 45, [478623062, 478645971], function* (A, ctx, b) { if (b(478623062)) yield* museum(A, ctx, b(478623062)); if (b(478645971)) yield* house(A, ctx, b(478645971), { tint: '#e9d9b8', base: 3.4, floors: [5, 4.4], front: [0, 1], both: true, ped: true, aw: 1.6 }); }),
  site('saint-nicolas-stairs', 'Saint Nicolas Stairs', 870, 110, 110, [478645974, 483736942, 632864690, 892090357, 579388111], function* (A, ctx, b) {
    yield* passage(A, ctx, [[864.3, 36], [868.8, 91], [869.4, 97]]); yield* passage(A, ctx, [[870.3, 104], [870.8, 110], [878, 199]]); // plain stone: paint is only told of the stairs further east
    const H = [[478645974, { tint: '#efe2c6', base: 3.6, floors: [5, 4.6], front: [0, 1], both: true, ped: true, aw: 1.6, n: 3, shops: false }], [483736942, { tint: '#dcbc85', front: [0, -1] }], [632864690, { tint: '#e8dfcb', floors: [4.4], front: [0, 1], shutter: '#3f7f86' }], [892090357, { tint: '#d9b7a0', front: [1, 0], shutter: '#54715d' }], [579388111, { tint: '#e3cf9d', front: [1, 0], arch: 'arch', shutter: '#6f7f8a' }]];
    for (const [id, o] of H) if (b(id)) yield* house(A, ctx, b(id), G(o));
  }),
  site('cochrane-palace', 'Sursock Palace', 1066, 177, 40, [476186446], function* (A, ctx, b) { const q = b(476186446); if (q) yield* house(A, ctx, q, { tint: '#ecdcb8', base: 4.4, floors: [5.6, 5], front: [0, 1], both: true, ped: true, aw: 1.9 }); }),
  site('gemmayzeh-east', 'Rue Gouraud', 1000, 30, 60, [475883857, 478650548, 475883856, 476185261], function* (A, ctx, b) { for (const [id, o] of [[475883857, { tint: '#d5b27a', front: [0, 1] }], [475883856, { tint: '#e5d3b6', front: [0, 1], shutter: '#417d74', arch: 'arch' }], [476185261, { tint: '#dfbc9c', floors: [4.4], front: [0, 1] }], [478650548, { tint: '#e9e2d0', front: [0, -1], shutter: '#64798a' }]]) if (b(id)) yield* house(A, ctx, b(id), G(o)); }),
  site('bustros-palace', 'Tueni-Bustros Palace', 1006.5, 525.6, 35, [478813908], function* (A, ctx, b) { const q = b(478813908); if (q) yield* house(A, ctx, q, { tint: '#e8cfa4', base: 4, floors: [5, 4.6], front: [0, 1], both: true, ped: true, aw: 1.6 }); }),
  // The sandstone house of the photo looking 145 degrees from 33.89558, 35.52070, with its triple arches and small pediments
  site('gholam-stairs', 'Gholam Stairs', 1350, -20, 70, [477691069, 478835085], function* (A, ctx, b) { yield* stairs(A, ctx, [[1347.5, -24], [1356, -3], [1363, 13]], 2.6, keys); if (b(477691069)) yield* house(A, ctx, b(477691069), G({ tint: SAND, trim: '#ddc596', front: [-0.4, -1], ped: true, shutter: '#9a5a3c' })); if (b(478835085)) yield* house(A, ctx, b(478835085), G({ tint: CREAM, front: [0.3, 1], arch: 'arch' })); }),
  site('geara-stairs', 'Geara (Vendome) Stairs', 1374, 28, 30, [], (A, ctx) => stairs(A, ctx, [[1372, 22.5], [1378, 40]], 2.6, diamonds)),
  site('mar-mikhael-stairs', 'Mar Mikhael Stairs', 1676, -70, 60, [], function* (A, ctx) { yield* stairs(A, ctx, [[1667.5, -98], [1677, -67], [1683, -49], [1685.5, -41.5]], 3, diamonds); }),
  site('edl-wing', 'Électricité du Liban', 1430, -138, 40, [795769748], function* (A, ctx, b) { if (b(795769748)) yield* wing(A, ctx, b(795769748)); }),
  site('edl', 'Électricité du Liban', 1444, -114, 60, [476185257, 891984520], function* (A, ctx, b) { if (b(476185257)) yield* edl(A, ctx, b(476185257)); if (b(891984520)) yield* house(A, ctx, b(891984520), G({ mat: 'trim', tint: '#dda544', trim: '#ecc676', front: [0, -1], arch: 'point', shutter: null })); }),
  site('mar-mikhael-station', 'Mar Mikhael Station', 2089, -317, 40, [481070316, 481070317], function* (A, ctx, b) { if (b(481070317)) yield* shed(A, ctx, b(481070317)); if (b(481070316)) yield* station(A, ctx, b(481070316)); }),
  site('abc-sassine', 'ABC Achrafieh', 1268, 725, 120, [31294450], function* (A, ctx, b) { if (b(31294450)) yield* abc(A, ctx, b(31294450)); }),
  site('sama-beirut', 'Sama Beirut', 362, 909, 45, [794915037], function* (A, ctx, b) { if (b(794915037)) yield* sama(A, ctx, b(794915037)); }),
  site('arax', 'Rue Arax', 3060, 150, 130, [], (A, ctx) => cables(A, ctx, /Arax/)), site('arax-south', 'Rue Arax', 3044, 270, 60, [], (A, ctx) => cables(A, ctx, /Arax/)),
  site('armenia-bourj-hammoud', 'Armenia Street', 2560, -110, 130, [], (A, ctx) => cables(A, ctx, /Armenia/)),
];
