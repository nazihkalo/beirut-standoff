// Landmarks of Manama, list d: La Fontaine in Hoora, a merchant's house of the 19th century that is now an art centre with a restaurant. How a site is written stands at the top of public/wide/landmarks/index.js.
// The plan is in fontaine-plan.js. Forms and colours from photos: plaster the colour of sand, blind arches, a mansion with a balustrade, two round towers with pointed roofs, a timber screen on top of the walls,
// and in the middle the great stone fountain. Heights and the inside of the house are guesses.
import * as THREE from 'three';
import { Arch } from '../../landmarks/arch.js';
import { hash } from '../../world.js';
import { LITE } from '../../device.js';
import { ll, screen, painted, flip, edges, lid } from './landmarks-a-kit.js';
import { BOWL, CUP, JET, POND, pour } from './fontaine-water.js';
import { FRAME, PLOT, GATE, POOL, HOUSE, TOWERS, COURT, PALMS, at, eastWall } from './fontaine-plan.js';

const WALL = '#d9c3a0', PALE = '#e8d9bd', TRIM = '#efe5d0', SHADE = '#bfa680', WOOD = '#5b3b28', DARK = '#54483e', LAWN = '#5e7440', H = 5.4, TALL = 9.6, Q = Math.PI / 2;
const GONE = [9000967148902025, 9000611339263678]; // two houses the map only guessed: this is the garden
const xz = (u, v) => { const p = at(u, v); return [p.x, p.z]; };
const paving = () => painted('fontaine', [256, 256], [4.8, 4.8], (g, w) => { g.fillStyle = '#d5c8b0'; g.fillRect(0, 0, w, w); for (let y = 0; y < 8; y++) for (let x = 0; x < 5; x++) { const k = 200 + (x * 37 + y * 61) % 22; g.fillStyle = `rgb(${k + 8},${k - 4},${k - 26})`; g.fillRect(((x + (y % 2) / 2) * 51.2) % 256 + 1, y * 32 + 1, 49, 30); if (y % 2 && x === 4) g.fillRect(0, y * 32 + 1, 24.6, 30); } }, { roughness: 0.92 });

/** Nothing of the street stands before the gate, in the middle of the court, or with one foot through the wall towards the car park. */
const CLEAR = [...[[25.5, -3], [25.5, 3], [28, 0], [18, -4], [18, 4], [12, -4], [12, 4], [12, 11], [18, 11], [4, 11], [4, -11], [11, -11], [18, -11]].map((q) => [...q, 4]), ...Array.from({ length: 27 }, (_, i) => [-59 + i * 3, 18.8, 2.6])].map(([u, v, r]) => [...xz(u, v), r]);
/** One tree of the square's own kinds, see landmarks-c-culture.js. `broad`: a round leafy one, else a date palm. */
function tree(tile, u, v, broad) { const [x, z] = xz(u, v); for (let k = 0; k < 9; k++) { const d = (k % 2 ? -1 : 1) * (0.4 + k / 2); if ((hash(Math.round(x + d) + 77) > 0.7) === broad) { tile.things.push({ kind: 'tree_row', line: [[x + d, z], [x - d, z]] }); return; } } }
/** Blind arches along a stretch of wall, as in both courts. */
const niches = (x0, x1, gap = 3.1, w = 1.35, h = 2.7) => { const n = Math.max(1, Math.floor((x1 - x0) / gap)), s = (x1 - x0) / n; return Array.from({ length: n }, (_, i) => ({ kind: 'arch', x: x0 + (i + 0.5) * s, y: 0.35, w, h, depth: 0.22, fill: 'plain', fillTint: '#c9bfae', n: 8 })); };

/** The wall round the plot: smooth outside, blind arches inside, the timber screen on top and the gate towards the avenue. */
function outer(A, T, ctx, y) {
  const wall = (p, q, h, o) => ctx.wall(xz(...p), xz(...q), h, o), P = flip(PLOT);
  for (const e of edges(P)) {
    const east = Math.abs(e.nx) > 0.9 && e.nx > 0, L = e.L / 2; A.at(e.x, y, e.z, e.a, () => {
      T.m = A.m; const g = east ? (e.p[1] - GATE.v) / (e.p[1] - e.q[1]) * e.L - L : null, hole = east ? [{ kind: 'arch', x: g, y: 0, w: GATE.half * 2, h: GATE.h, depth: 0.6, fill: 'none', trim: 0.35, trimOut: 0.14, sill: false, n: 14 }] : [];
      A.wall('plain', -L, L, 0, H, hole, { tint: WALL, trim: TRIM, trimMat: 'plain' }); A.box('plain', -L, H, -0.68, L, H + 0.2, 0.08, TRIM); A.box('plain', -L, 0, 0, east ? g - 2.4 : L, 0.55, 0.1, SHADE, false); if (east) A.box('plain', g + 2.4, 0, 0, L, 0.55, 0.1, SHADE, false);
      for (const z of [-0.26, -0.34]) { const s = z === -0.26 ? 1 : -1, a = [-L, H + 0.2, z], b = [L, H + 0.2, z], c = [L, H + 1.35, z], d = [-L, H + 1.35, z]; T.quad('screen', ...(s > 0 ? [a, b, c, d] : [b, a, d, c]), '#fff'); }
      for (let x = -L; x <= L + 0.01; x += e.L / Math.round(e.L / 3)) A.box('plain_', x - 0.07, H + 0.2, -0.4, x + 0.07, H + 1.45, -0.2, WOOD, false); A.box('plain_', -L, H + 1.35, -0.38, L, H + 1.47, -0.22, WOOD);
      if (east) { // a lintel with the name, a lantern on each side
        A.box('plain', g - 2.75, H - 0.55, 0, g + 2.75, H + 1.25, 0.26, PALE); A.box('plain', g - 2.95, H + 1.25, -0.7, g + 2.95, H + 1.5, 0.4, TRIM); const m = painted('fontaine name', [512, 128], null, (c) => { c.fillStyle = '#e8d9bd'; c.fillRect(0, 0, 512, 128); c.fillStyle = '#4a3423'; c.textAlign = 'center'; c.font = 'italic 62px Georgia, serif'; c.fillText('La Fontaine', 256, 62); c.font = '34px "Geeza Pro", "Noto Sans Arabic", Tahoma, sans-serif'; c.direction = 'rtl'; c.fillText('لا فونتين', 256, 110); });
        T.mats.name = m; T.quad('name', [g - 2.6, H - 0.4, 0.275], [g + 2.6, H - 0.4, 0.275], [g + 2.6, H + 0.9, 0.275], [g - 2.6, H + 0.9, 0.275], '#fff', null, [[0, 0], [1, 0], [1, 1], [0, 1]]);
        for (const s of [-1, 1]) { A.box('plain_', g + s * 2.75 - 0.05, 2.6, 0.1, g + s * 2.75 + 0.05, 2.7, 0.42, DARK); T.box('bulb', g + s * 2.75 - 0.12, 2.15, 0.3, g + s * 2.75 + 0.12, 2.55, 0.54, '#fff'); }
      }
    });
    A.at(e.x - e.nx * 0.6, y, e.z - e.nz * 0.6, e.a + Math.PI, () => { if (!east) return A.wall('plain', -L + 0.6, L - 0.6, 0, H, niches(-L + 1, L - 1), { tint: PALE }); const g = -((e.p[1] - GATE.v) / (e.p[1] - e.q[1]) * e.L - L); A.wall('plain', -L + 0.6, L - 0.6, 0, H, [...niches(-L + 1, g - 3), { kind: 'arch', x: g, y: 0, w: GATE.half * 2, h: GATE.h, fill: 'none', depth: 0.01, n: 14 }, ...niches(g + 3, L - 1)], { tint: PALE }); });
  }
  const [a, b, c, d] = PLOT, g0 = [eastWall(-GATE.half), -GATE.half], g1 = [eastWall(GATE.half), GATE.half], inn = (p, du, dv) => [p[0] + du, p[1] + dv];
  for (const [p, q] of [[a, b], [b, g0], [g1, c], [c, d], [d, a], [inn(a, 0.6, 0.6), inn(b, -0.8, 0.6)], [inn(b, -0.8, 0.6), inn(g0, -0.6, 0)], [inn(g1, -0.6, 0), inn(c, -0.5, -0.6)], [inn(c, -0.5, -0.6), inn(d, 0.6, -0.6)], [inn(d, 0.6, -0.6), inn(a, 0.6, 0.6)], [g0, inn(g0, -0.6, 0)], [g1, inn(g1, -0.6, 0)]]) wall(p, q, H);
}

/** The mansion: an arcade towards the great court with a gallery on top, arched windows with shutters, a balustrade round the roof and the wind tower. */
function* house(A, T, ctx, y) {
  const [u0, v0, u1, v1] = HOUSE, D = 3.2, w = u1 - u0, d = v1 - v0;
  A.at((u0 + u1) / 2, y, (v0 + v1) / 2, 0, () => {
    A.sides(w, d, (L, side) => {
      T.m = A.m; const n = Math.round(L / 3.8), s = L / n, X = (i) => -L / 2 + (i + 0.5) * s, front = side === 1, up = [];
      for (let i = 0; i < n; i++) up.push({ kind: 'arch', x: X(i), y: 5.6, w: 1.25, h: 2.6, fill: 'glass', bars: [2, 3], frameTint: WOOD, trim: 0.16, sillOut: 0.2, n: 8 });
      const low = front ? [] : Array.from({ length: n }, (_, i) => ({ kind: 'arch', x: X(i), y: i % 3 === 1 ? 0 : 0.9, w: i % 3 === 1 ? 1.7 : 1.2, h: i % 3 === 1 ? 3.1 : 2.3, fill: i % 3 === 1 ? 'plain' : 'glass', fillTint: WOOD, bars: [2, 2], frameTint: WOOD, trim: 0.16, sill: i % 3 !== 1, n: 8 }));
      const back = front ? Array.from({ length: n }, (_, i) => ({ kind: 'arch', x: X(i), y: 0, w: 1.7, h: 3.1, fill: i % 2 ? 'glass' : 'plain', fillTint: WOOD, bars: [2, 3], frameTint: WOOD, n: 8 })) : [];
      A.wall('plain', -L / 2, L / 2, 0, TALL, [...low, ...back, ...up], { tint: WALL, trim: TRIM, trimMat: 'plain' });
      for (let i = 0; i < n; i++) for (const q of [-1, 1]) A.box('plain_', X(i) + q * 1.05 - 0.3, 5.7, 0, X(i) + q * 1.05 + 0.3, 7.9, 0.09, WOOD, false); // open shutters
      A.box('plain', -L / 2 - 0.12, 4.6, 0, L / 2 + 0.12, 4.9, 0.16, TRIM); A.balustrade(-L / 2, L / 2, TALL + 0.35, -0.15, 1.05, TRIM, LITE ? 0.7 : 0.42);
      if (front) { // the portico and the gallery over it
        const N = 6, S = L / N; for (let i = 0; i <= N; i++) A.column(-L / 2 + 0.35 + i * (L - 0.7) / N, D - 0.35, 0, 4.1, 0.24, TRIM, { mat: 'plain', n: 10, cap: '' });
        A.at(0, 0, D - 0.12, 0, () => A.wall('plain', -L / 2, L / 2, 2.4, 4.6, Array.from({ length: N }, (_, i) => ({ kind: 'arch', x: -L / 2 + (i + 0.5) * S, y: 2.4, w: S - 0.75, h: 1.75, fill: 'none', depth: 0.46, sill: false, n: 12 })), { tint: PALE }));
        A.at(0, 0, D - 0.58, Math.PI, () => A.wall('plain', -L / 2, L / 2, 2.4, 4.6, Array.from({ length: N }, (_, i) => ({ kind: 'arch', x: -L / 2 + (i + 0.5) * S, y: 2.4, w: S - 0.75, h: 1.75, fill: 'none', depth: 0.01, n: 12 })), { tint: SHADE }));
        A.box('plain', -L / 2 - 0.1, 4.6, 0, L / 2 + 0.1, 4.9, D + 0.1, TRIM); A.balustrade(-L / 2, L / 2, 4.9, D - 0.2, 1, TRIM, LITE ? 0.7 : 0.42);
      }
    });
    A.cornice('plain', [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], TALL - 0.1, 0.45, 0.4, TRIM); A.quad('plain', [-w / 2, TALL, d / 2], [w / 2, TALL, d / 2], [w / 2, TALL, -d / 2], [-w / 2, TALL, -d / 2], '#cbb995');
    A.at(-w / 2 + 6, TALL, 3, 0, () => { A.sides(3.6, 3.6, () => { A.wall('plain', -1.8, 1.8, 0, 5.4, [-1.05, 0, 1.05].map((x) => ({ kind: 'arch', x, y: 1.9, w: 0.62, h: 2.7, fill: 'dark', depth: 0.4, n: 8 })), { tint: WALL }); A.box('plain', -1.95, 5.1, 0, 1.95, 5.45, 0.16, TRIM); }); A.quad('plain', [-1.8, 5.4, 1.8], [1.8, 5.4, 1.8], [1.8, 5.4, -1.8], [-1.8, 5.4, -1.8], '#cbb995'); }); // catches the wind for the rooms below
  });
  const r = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; r.forEach((p, i) => ctx.wall(xz(...p), xz(...r[(i + 1) % 4]), TALL)); for (let i = 0; i <= 6; i++) post(ctx, u1 + D - 0.35, v0 + 0.35 + i * (d - 0.7) / 6, 0.32); yield;
}
const post = (ctx, u, v, r, h = 3) => { const q = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([a, b]) => [u + a, v + b]); q.forEach((p, i) => ctx.wall(xz(...p), xz(...q[(i + 1) % 4]), h)); };
const round = (ctx, u, v, r, h, n = 14) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2; ctx.wall(xz(u + Math.cos(a) * r, v + Math.sin(a) * r), xz(u + Math.cos(b) * r, v + Math.sin(b) * r), h); } };

/** The great fountain, as it stands on the couple's invitation: a round pool with a double rim, a foot like a ribbed urn, a wide shallow bowl and a small one on top. The water is in fontaine-water.js. */
function fountain(A, W, ctx, y) {
  const n = LITE ? 28 : 48, ST = '#a08a6e', DK = '#8a745a', B = BOWL.y, C = CUP.y;
  A.at(0, y, 0, 0, () => {
    A.lathe('plain', [[POOL, 0], [POOL + 0.05, 0.42], [POOL + 0.12, 0.5], [POOL + 0.12, 0.6], [POOL - 0.42, 0.6], [POOL - 0.42, 0.1]], n, '#c3a98a'); A.lathe('plain', [[POOL - 0.42, 0.12], [0.01, 0.12]], n, '#2f4a5c');
    A.lathe('plain', [[1.25, 0.1], [1.25, 0.6], [1.12, 0.68], [0.7, 0.72], [0.7, 0.95], [0.46, 1.08], [0.6, 1.25], [0.86, 1.6], [0.95, 1.95], [0.86, 2.25], [0.55, 2.5], [0.46, 2.6], [0.74, 2.7], [0.78, 2.8]], n, ST); for (let i = 0; i < 14; i++) A.at(0, 0, 0, i * Math.PI / 7, () => { for (const [r0, y0, r1, y1] of [[0.5, 1.14, 0.84, 1.55], [0.84, 1.55, 0.95, 1.95], [0.95, 1.95, 0.84, 2.26], [0.84, 2.26, 0.56, 2.48]]) A.quad('plain_', [-0.045, y0, r0 + 0.025], [0.045, y0, r0 + 0.025], [0.045, y1, r1 + 0.025], [-0.045, y1, r1 + 0.025], DK); });
    A.lathe('plain', [[0.78, 2.78], [1.7, 2.88], [2.5, 3.04], [BOWL.r - 0.05, B - 0.06], [BOWL.r, B], [BOWL.r - 0.04, B + 0.06], [BOWL.r - 0.2, B + 0.03], [2.4, B - 0.1], [0.3, B - 0.16]], n, ST);
    A.lathe('plain', [[0.42, B - 0.1], [0.3, B + 0.16], [0.22, B + 0.4], [0.3, B + 0.6], [0.2, B + 0.72], [0.6, C - 0.2], [CUP.r - 0.04, C - 0.05], [CUP.r, C], [CUP.r - 0.08, C + 0.03], [0.1, C - 0.08], [0.09, C + 0.3], [0.05, JET.y]], LITE ? 16 : 26, ST);
  });
  W.at(0, y, 0, 0, () => { W.lathe('water', [[POOL - 0.42, POND], [1.24, POND]], n, '#ffffff'); W.lathe('water', [[BOWL.r - 0.08, B], [0.3, B]], n, '#ffffff'); W.lathe('water', [[CUP.r - 0.04, C + 0.02], [0.05, C + 0.02]], 18, '#ffffff'); }); round(ctx, 0, 0, POOL + 0.12, 0.9);
  const p = at(0, 0); ctx.step(pour(ctx.scene, { x: p.x, y, z: p.z }));
}

/** Strings of bulbs from the gallery over the great court to the outer walls. */
function lights(A, T, y) {
  const line = (a, b, sag) => { const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.round(L / (LITE ? 1.6 : 0.9)); let last = null; for (let i = 0; i <= n; i++) { const t = i / n, p = [a[0] + (b[0] - a[0]) * t, y + a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; if (last) for (const e of [0.012, -0.012]) A.quad('plain_', [last[0], last[1] - e, last[2]], [p[0], p[1] - e, p[2]], [p[0], p[1] + e, p[2]], [last[0], last[1] + e, last[2]], '#2a241f'); if (i && i < n) T.cbox('bulb', p[0], p[1] - 0.12, p[2], 0.09, 0.12, 0.09, '#fff'); last = p; } };
  for (const v of [-13, -8.5, 8.5, 13]) line([-14, 8.6, Math.max(-5, Math.min(16, v))], [eastWall(v) - 0.7, 6.4, v], 1.5); for (const v of [-4, 4]) line([-14, 8.8, v], [eastWall(v) - 0.7, 6.5, v], 1.1);
}

export const fontaine = {
  id: 'la-fontaine', name: 'La Fontaine', at: ll(FRAME.x, FRAME.z), r: 15, clear: CLEAR, replaces: GONE, type: 'arts_centre',
  *build(A, ctx) {
    const y = ctx.y + 0.03, T = new Arch(), W = new Arch(), gone = ctx.tile.walls.filter((s) => GONE.includes(s.owner?.id)); T.mats = {}; ctx.wide.world.walls.drop(gone); ctx.tile.walls = ctx.tile.walls.filter((s) => !gone.includes(s)); // nobody may bump into a house that is not there
    const base = A.m, turned = new THREE.Matrix4().makeRotationY(FRAME.a).setPosition(FRAME.x, 0, FRAME.z); for (const q of [A, T, W]) q.m = turned.clone();
    lid(T, 'paving', PLOT, y, '#fff'); for (const r of [[[-59.4, -4.5], [-45, -4.5], [-45, 18.2], [-59.4, 18.2]], [[-38.5, -16.2], [-15.5, -16.2], [-15.5, -13.2], [-38.5, -13.2]], [[-10, 14.6], [17.2, 14.6], [16.4, 18.2], [-10, 18.2]], [[-6.5, -16.2], [25.6, -16.2], [24.8, -13.4], [-6.5, -13.4]]]) { lid(A, 'plain', r, y + 0.03, LAWN); A.sweep('plain', r, [[0.12, y], [0.12, y + 0.14], [0, y + 0.14], [0, y]], TRIM); } yield;
    outer(A, T, ctx, y); yield; yield* house(A, T, ctx, y); fountain(A, W, ctx, y); yield;
    for (const [u, v, r, h, cone] of TOWERS) { A.at(u, y, v, 0, () => { A.lathe('plain', [[r * 1.06, 0], [r * 1.06, 0.6], [r, 0.75], [r, h - 0.5], [r * 1.12, h - 0.3], [r * 1.12, h]], 20, WALL); A.lathe('plain', [[r * 1.28, h - 0.05], [r * 0.6, h + cone * 0.5], [0.02, h + cone]], 20, '#8d7a63'); A.lathe('plain_', [[r * 1.12, h - 0.02], [r * 1.28, h - 0.05]], 20, DARK); for (let i = 0; i < 5; i++) A.at(0, 0, 0, i * 1.2566 + 0.3, () => A.box('plain_', -0.2, h * 0.55, r - 0.05, 0.2, h * 0.55 + 1.1, r + 0.02, '#2b231d', false)); }); round(ctx, u, v, r * 1.06, h, 10); } yield;
    // The two palms of the invitation, each in a round bed with a stone rim and tufts of grass.
    for (const [u, v] of PALMS) { A.at(u, y, v, 0, () => { A.lathe('plain', [[1.15, 0], [1.15, 0.34], [0.95, 0.34], [0.95, 0.2]], 20, TRIM); A.lathe('plain', [[0.96, 0.22], [0.01, 0.26]], 20, LAWN); for (let i = 0; i < (LITE ? 14 : 34); i++) { const a = i * 2.4, r = 0.45 + 0.42 * hash(i), l = 0.3 + 0.35 * hash(i + 9), x = Math.cos(a) * r, z = Math.sin(a) * r, X = x * (1 + 0.5 * l), Z = z * (1 + 0.5 * l), s = 0.05; for (const q of [s, -s]) A.quad('plain_', [x - Math.sin(a) * q, 0.22, z + Math.cos(a) * q], [x + Math.sin(a) * q, 0.22, z - Math.cos(a) * q], [X, 0.22 + l, Z], [X, 0.22 + l, Z], i % 3 ? '#6f8a4c' : '#87a05c'); } }); round(ctx, u, v, 1.15, 0.5, 8); }
    // The small court: a wall with a door, six low columns, and the basin shaped like a new moon.
    const w = COURT.wall, dv = COURT.door, V0 = -16.2, V1 = HOUSE[1], half = (V1 - V0) / 2, door = { kind: 'arch', x: dv - (V0 + V1) / 2, y: 0, w: 1.9, h: 3, fill: 'none', depth: 0.4, trim: 0.18, trimOut: 0.06, sill: false, n: 10 };
    A.at(w, y, (V0 + V1) / 2, -Q, () => A.wall('plain', -half, half, 0, H, [door], { tint: PALE, trim: TRIM, trimMat: 'plain' })); A.at(w + 0.4, y, (V0 + V1) / 2, Q, () => A.wall('plain', -half, half, 0, H, [{ ...door, x: -door.x, depth: 0.01, trim: 0.18 }], { tint: PALE, trim: TRIM, trimMat: 'plain' })); A.box('plain', w - 0.06, y + H, V0, w + 0.46, y + H + 0.18, V1, TRIM);
    for (const u of [w, w + 0.4]) { ctx.wall(xz(u, V0), xz(u, dv - 0.95), H); ctx.wall(xz(u, dv + 0.95), xz(u, V1), H); } for (const q of [-0.95, 0.95]) ctx.wall(xz(w, dv + q), xz(w + 0.4, dv + q), H);
    for (const [u, v, h] of [[-56.5, -13.6, 1.9], [-56.8, -8, 1.3], [-46.5, -14, 2.2], [-44.6, -8.4, 1.5], [-51.5, -14.6, 1.2], [-49.6, -6.4, 1.8]]) { A.at(u, y, v, 0, () => A.lathe('plain', [[0.26, 0], [0.24, h], [0.01, h]], 12, TRIM)); post(ctx, u, v, 0.25, h); }
    const [bu, bv] = COURT.basin, moon = []; for (let i = 0; i <= 14; i++) { const a = 0.35 + i / 14 * 2.44; moon.push([bu + Math.cos(a) * 2.3, bv + Math.sin(a) * 2.3 - 1]); } for (let i = 14; i >= 0; i--) { const a = 0.35 + i / 14 * 2.44; moon.push([bu + Math.cos(a) * 2.16, bv + Math.sin(a) * 1.15 - 0.62]); } lid(A, 'plain', moon, y + 0.03, '#4a4038'); lid(W, 'water', moon, y + 0.05, '#ffffff'); A.sweep('plain', moon, [[0.14, y], [0.14, y + 0.16], [0, y + 0.16], [0, y + 0.02]], SHADE);
    T.m = turned.clone(); lights(A, T, y); yield;
    T.mats = { ...T.mats, screen: screen(), paving: paving(), bulb: painted('fontaine bulb', [4, 4], null, (g) => { g.fillStyle = '#ffe2a6'; g.fillRect(0, 0, 4, 4); }, { emissive: 0xffb860, emissiveIntensity: 3.2 }) }; T.build(ctx.scene, T.mats, { noShadow: ['bulb', 'paving', 'name'] });
    W.build(ctx.scene, { water: painted('fontaine water', [4, 4], null, (g) => { g.fillStyle = '#2d5468'; g.fillRect(0, 0, 4, 4); }, { roughness: 0.06, metalness: 0.25, transparent: true, opacity: 0.86 }) }, { noShadow: ['water'] }); A.m = base;
    if (!ctx.tile.things.fontaine) { ctx.tile.things.fontaine = true; for (const [u, v, b] of [[-46.4, 2, 1], [-46.6, 9, 0], [-46.4, 15, 1], [-35, -14.7, 1], [-27, -14.7, 0], [-19, -14.7, 1], [3, -14.9, 0], [11, -14.9, 1], [19.5, -14.9, 0], [-7, 15.1, 0], [1.5, 15.1, 1], [10, 15.1, 0]]) tree(ctx.tile, u, v, !!b); for (const [u, v] of PALMS) tree(ctx.tile, u, v, false); }
  },
  /** From far away: the house and the wall, so that the two guessed houses do not stand there either. */
  far(A, ctx) { const [u0, v0, u1, v1] = HOUSE; A.at(FRAME.x, ctx.y, FRAME.z, FRAME.a, () => { A.box('plain', u0, 0, v0, u1, TALL + 1, v1, WALL, false); A.box('plain', -60, 0, -16.8, 24, H, -16.2, WALL, false); A.box('plain', -60, 0, 18.2, 18, H, 18.8, WALL, false); }); },
};
export const sites = [fontaine];
