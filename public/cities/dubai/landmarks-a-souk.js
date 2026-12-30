// Souk Al Bahar with its bridge, and The Palace hotel: sand coloured Old Town houses with pointed arches, wooden bay windows and towers under wide eaves.
// Outlines from the map, the look after street photos (Mapillary, 2015 to 2024). Which house along the front has which window is not measured.
import { outline } from '../../landmarks/arch.js';
import { promenade } from './landmarks-pave.js';
import { flat, sides, beam, rows, tower, eaves, own_, sign } from './landmarks-a-kit.js';

const fence = (ctx, pts, h = 8) => pts.forEach((p, i) => ctx.wall(p, pts[(i + 1) % pts.length], h));
/** A tall gate block with one pointed arch. through: open to the other side. */
function gate(A, w, h, d, aw, ah, tint, { through = false, frame = '#e9dcbf' } = {}) {
  const o = outline('point', 0, 0, aw, ah, 18), box = [[-w / 2, -2], [w / 2, -2], [w / 2, h], [-w / 2, h]]; A.face('plain', box, [o], 0, tint); A.band('plain', o, 0, through ? -d : -2.4, tint, false); A.surround('plain', { kind: 'point', x: 0, y: 0, w: aw, h: ah, n: 18, sill: false }, 0.6, 0, 0.18, frame);
  if (through) A.at(0, 0, -d, Math.PI, () => { A.face('plain', box, [o], 0, tint); A.surround('plain', { kind: 'point', x: 0, y: 0, w: aw, h: ah, n: 18, sill: false }, 0.6, 0, 0.18, frame); }); else A.face('glass', o, [], -2.4, '#fff');
  A.quad('plain', [w / 2, -2, 0], [w / 2, -2, -d], [w / 2, h, -d], [w / 2, h, 0], tint); A.quad('plain', [-w / 2, -2, -d], [-w / 2, -2, 0], [-w / 2, h, 0], [-w / 2, h, -d], tint); if (!through) A.quad('plain', [w / 2, 0, -d], [-w / 2, 0, -d], [-w / 2, h, -d], [w / 2, h, -d], tint);
  A.box('plain', -w / 2 - 0.3, h, -d - 0.3, w / 2 + 0.3, h + 0.45, 0.3, frame); for (const s of [-1, 1]) A.box('plain_', s * (w / 2 - 0.9) - 0.45, 1.5, 0, s * (w / 2 - 0.9) + 0.45, h - 1.5, 0.12, frame);
}
const COURTS = [[[14.6, 1106.3], [31.2, 1098], [57.7, 1130.7], [54.6, 1140], [33.2, 1151]], [[46.4, 1087.2], [72.8, 1079.5], [94.6, 1101], [81.4, 1124.6], [66.1, 1125.4]]]; // glass roofs over the two halls, simplified

export const souk = {
  id: 'souk-al-bahar', name: 'Souk Al Bahar', at: [25.19492, 55.27672], r: 8, replaces: [1715611],
  *build(A, ctx) {
    const b = ctx.buildings.get(1715611), y = ctx.y, B = new A.constructor(); if (!b) return; const H = 14;
    fence(ctx, b.pts); flat(A, 'plain', b.pts, y + H, '#cfc0a2'); let best = 0, front = 0; sides(A, b.pts, y, (L, i) => { const a = Math.atan2(A.m.elements[8], A.m.elements[10]); if (Math.cos(a - 3.6) > 0.8 && L > best) { best = L; front = i; } }); yield; // the long side that looks across the lake at the tower
    yield* rows(A, B, ctx, b.pts, y, { from: 14, to: 19, seed: 3, gap: (i, L) => (i === front ? [L / 2 - 8, L / 2 + 8] : null) }); let at = null; sides(A, b.pts, y, (L, i) => { if (i === front) at = [A.m.clone(), L]; }); const m = A.m, n = B.m; A.m = B.m = at[0]; A.at(at[1] / 2, 0, 1.2, 0, () => { B.m = A.m; gate(A, 16, 21, 9, 7.6, 14.5, '#d8c6a4', { frame: '#9db3a4' }); sign(B, 0, 0, 18.4, 0.1, 11); }); A.m = m; B.m = n; yield;
    for (const c of COURTS) { sides(A, c, y + H, (L) => A.quad('glass', [0, 0, 0], [L, 0, 0], [L, 1.6, 0], [0, 1.6, 0], '#cfe0e0')); flat(A, 'metal', c, y + H + 1.6, '#a9bcc0'); }
    for (const [x, z, a, w, h, t] of [[-3.5, 1101.5, 0.41, 6.5, 22, '#dfd1b4'], [66, 1065, 0.5, 7, 23.5, '#d8c6a4'], [121, 1096.5, 0.55, 6.5, 21, '#cdb78f'], [30, 1162, 0.38, 6, 20, '#dfd1b4'], [117, 1133, 0.38, 6.5, 21.5, '#d8c6a4']]) { tower(A, B, x, y, z, a, w, h, t); yield; }
    B.build(ctx.scene, own_());
  },
};

const HOTEL = 126601134;
/** A post nobody drives through, at x, z in the frame that is set now. */
const post = (ctx, A, x, z, r) => { const m = A.m.elements, P = (u, v) => [m[0] * u + m[8] * v + m[12], m[2] * u + m[10] * v + m[14]]; ctx.wall(P(x - r, z - r), P(x + r, z + r), 5); ctx.wall(P(x - r, z + r), P(x + r, z - r), 5); };
/** The narrow way over the water from Burj Park to the hotel's side of the lake (way 203079380). The map gives only the line; that it is a plain low deck on stone piers is our guess. */
function footbridge(A, W) {
  const P = [-167.5, 1273.6], Q = [-118.9, 1343.8], L = Math.hypot(Q[0] - P[0], Q[1] - P[1]), y = Math.max(W.y(...P, 1e3), W.y(...Q, 1e3)) + 0.04, n = 8, H = 1.6;
  A.at(P[0], y, P[1], -Math.atan2(Q[1] - P[1], Q[0] - P[0]), () => {
    A.box('plain', 0, -0.55, -H, L, -0.02, H, '#cdbb98'); A.quad('concrete', [0, 0, H], [L, 0, H], [L, 0, -H], [0, 0, -H], '#a99b86'); for (let k = 1; k < n; k++) A.box('plain', k * L / n - 0.6, -6, -H + 0.2, k * L / n + 0.6, -0.5, H - 0.2, '#d8c6a4', false);
    for (const s of [-1, 1]) { const z = s * (H - 0.12); beam(A, 'metal_', [0, 1.05, z], [L, 1.05, z], 0.09, '#3b3f42'); for (const h of [0.2, 0.45, 0.7]) beam(A, 'metal_', [0, h, z], [L, h, z], 0.035, '#3b3f42'); for (let x = 0; x <= L; x += L / 32) A.box('metal_', x - 0.04, 0, z - 0.04, x + 0.04, 1.05, z + 0.04, '#3b3f42', false); }
  });
}
export const palace = {
  id: 'palace-downtown', name: 'The Palace Downtown', at: [25.19366, 55.27566], r: 8, replaces: [HOTEL], floors: [{ line: [[-167.5, 1273.6], [-118.9, 1343.8]], half: 1.5 }],
  *build(A, ctx) {
    const W = ctx.wide, b = ctx.buildings.get(HOTEL), y = ctx.y, B = new A.constructor(); if (!b) return;
    fence(ctx, b.pts); flat(A, 'plain', b.pts, y + 13, '#cfc0a2'); yield; yield* rows(A, B, ctx, b.pts, y, { from: 14, to: 18.5, long: 7.5, wide: 11, seed: 11 });
    for (const [x, z, a, w, h, t] of [[-41, 1132, 0.2, 7, 20, '#dfd1b4'], [-38, 1165, 0.2, 7, 21.5, '#d8c6a4'], [-34, 1196, 0.3, 7.5, 23, '#d8c6a4'], [-3, 1210, 0.35, 7, 22, '#dfd1b4'], [-22, 1245, 0.35, 8, 24, '#d2bd98'], [-3, 1281, 0.6, 7.5, 23, '#d8c6a4'], [-68, 1296, 0.1, 7, 21.5, '#dfd1b4'], [-59, 1345, 0.1, 7, 22, '#d8c6a4']]) { tower(A, B, x, y, z, a, w, h, t); yield; }
    footbridge(A, W); yield;
    // The drop-off: a wooden roof on stone posts before the arches that look at the roundabout with its little fountain.
    const ux = 0.936, uz = 0.35; // outwards from the front, towards the roundabout
    A.at(-7.2 + ux * 4.2, y, 1251 + uz * 4.2, Math.atan2(ux, uz), () => { B.m = A.m; for (const [x, z] of [[-9, 3.2], [-3, -3], [3, 3.2], [9, 3.2]]) { /* clear of the drive, which runs under the roof */ post(ctx, A, x, z, 0.5); A.cbox('plain', x, 0, z, 0.9, 5.2, 0.9, '#d8c6a4'); A.cbox('plain', x, 5.2, z, 1.2, 0.35, 1.2, '#eadbbb'); } A.at(0, 0, 0, 0, () => eaves(A, 19.5, 6.6, 5.6, 1.4)); sign(B, 2, 0, 5.45, 4.75, 5); }); B.m = A.m; yield;
    // The gate over the way to the pool: the road runs through its arch, five smaller arches stand beside it.
    A.at(31.4, y, 1274, Math.atan2(2.5, 18.2), () => { gate(A, 15, 14, 5, 8.4, 10.5, '#d8c6a4', { through: true }); A.at(7.5, 0, -1.4, 0, () => { const holes = [0, 1, 2].map((i) => outline('point', 1.9 + i * 3.6, 0, 2.7, 5.6, 10)); for (const [z, t] of [[0, 0], [-1.6, Math.PI]]) A.at(t ? 11 : 0, 0, z, t, () => A.face('plain', [[0, -2], [11, -2], [11, 7], [0, 7]], holes.map((h) => h.map((p) => [t ? 11 - p[0] : p[0], p[1]])), 0, '#d8c6a4')); for (const h of holes) A.band('plain', h, 0, -1.6, '#cdb78f', false); A.box('plain', 0, 7, -1.8, 11.2, 7.4, 0.2, '#eadbbb'); }); });
    const e = [2.5 / 18.4, 18.2 / 18.4], side = [e[1], -e[0]]; for (const s of [-1, 1]) { const c = [31.4 + side[0] * s * 5.9, 1274 + side[1] * s * 5.9]; ctx.wall([c[0], c[1]], [c[0] - e[0] * 5, c[1] - e[1] * 5], 6); }
    B.build(ctx.scene, own_());
  },
};

// The bridge from the mall to the souk: three low arches of the same stone. It runs level with both banks.
const P = [155.8, 1020.9], Q = [110.6, 1074.8], HALF = 8.2; // at the mall's end it reaches 4 m on to the slanted quay, or a wedge of water would stay open beside it
export const bridge = {
  id: 'souk-al-bahar-bridge', name: 'Souk Al Bahar Bridge', at: [25.195413, 55.27731], r: 5, floors: [{ line: [P, Q], half: HALF - 0.4, y: 2.56 }],
  *build(A, ctx) {
    const W = ctx.wide, ya = W.y(P[0], P[1], 1e3), yb = W.y(Q[0], Q[1], 1e3), y = Math.max(ya, yb) + 0.01, L = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
    A.at(P[0], 0, P[1], -Math.atan2(Q[1] - P[1], Q[0] - P[0]), () => {
      const span = L / 3, holes = [0, 1, 2].map((i) => { const c = (i + 0.5) * span, r = span * 0.42, o = [[c - r, -2.5], [c + r, -2.5]]; for (let k = 0; k <= 12; k++) { const t = Math.PI * k / 12; o.push([c + Math.cos(t) * r, -0.5 + Math.sin(t) * (y - 0.35)]); } return o; }), wall = [[0, -2.6], [L, -2.6], [L, y + 1.05], [0, y + 1.05]];
      A.at(0, 0, HALF, 0, () => { A.face('plain', wall, holes, 0, '#d8c6a4'); A.box('plain', 0, y - 0.05, 0, L, y + 0.2, 0.2, '#eadbbb'); }); A.at(L, 0, -HALF, Math.PI, () => { A.face('plain', wall, holes.map((h) => h.map((p) => [L - p[0], p[1]])), 0, '#d8c6a4'); A.box('plain', 0, y - 0.05, 0, L, y + 0.2, 0.2, '#eadbbb'); }); for (const h of holes) A.band('plain', h, HALF, -HALF, '#bda780', false);
      A.quad('concrete', [0, y, HALF], [L, y, HALF], [L, y, -HALF], [0, y, -HALF], '#a99b86'); A.quad('concrete', [0, y + 0.015, 1.2], [L, y + 0.015, 1.2], [L, y + 0.015, -1.2], [0, y + 0.015, -1.2], '#8d8071');
      for (const s of [-1, 1]) { const z = s * (HALF - 0.2); A.quad('plain', ...(s > 0 ? [[L, y, z - 0.2], [0, y, z - 0.2], [0, y + 1.05, z - 0.2], [L, y + 1.05, z - 0.2]] : [[0, y, z + 0.2], [L, y, z + 0.2], [L, y + 1.05, z + 0.2], [0, y + 1.05, z + 0.2]]), '#dfd1b4'); A.box('plain', 0, y + 1.05, z - 0.3, L, y + 1.22, z + 0.3, '#eadbbb'); for (let i = 0; i <= 6; i++) { const x = i * (L - 1) / 6 + 0.5; A.cbox('plain', x, y, z, 1, 1.7, 1, '#d8c6a4'); A.cbox('plain', x, y + 1.7, z, 1.2, 0.18, 1.2, '#eadbbb'); if (i % 2 === 0) { A.cbox('plain', x, y + 1.88, z, 0.14, 2.4, 0.14, '#24211e'); A.lathe('plain_', [[0.12, y + 4.3], [0.3, y + 4.6], [0.26, y + 5], [0.05, y + 5.25]], 6, '#f6e8c4'); } } }
    }); yield; yield* promenade(ctx);
  },
};
