// Bahrain World Trade Center: two sails of 240 m, three bridges between them, a wind turbine of 29 m on each.
// Every sail is one leaf-shaped body, blunt towards the other sail and pointed away from it. Its skin is cut by two curves: white panels at the foot, teal glass with white bands above them, blue glass in diamonds from there to the tip.
// Counted and measured on street photos: the white panels end at 45 % of the height, the teal glass at 73 %, the bands between them stand about 18 m apart.
import * as THREE from 'three';
import { curve, sheet, rib, skins, walls, lid, solid } from './landmarks-b-kit.js';

const TOP = 240, out = curve([[0, 60], [10, 58], [60, 45.5], [108, 32], [175, 16.8], [205, 12.4], [225, 9.9], [240, 7.6]]), nose = curve([[0, 2.5], [120, 2.5], [175, 3], [205, 4.6], [225, 6.1], [240, 7.4]]); // metres from the bridge's end to the far and the near edge
const half = curve([[0, 20], [60, 19.4], [108, 17.2], [150, 13.8], [175, 11.4], [200, 8.3], [220, 5], [232, 2.5], [240, 0.12]]), mouth = curve([[0, 8.4], [60, 9.6], [108, 10.4], [150, 10.6], [175, 10.3]]); // half its width; half the width of the balconies at the far end
const HIGH = 175, LOW = 108, w1 = curve([[0, 0.67], [33, 0.6], [58, 0.48], [84, 0.29], [LOW, 0]]), w2 = curve([[0, 0.97], [33, 0.94], [58, 0.88], [84, 0.77], [LOW, 0.62], [140, 0.36], [HIGH, 0]]); // where the white and the teal skin end, as a share of the depth
/** Both sails: middle of the near end, direction away from the other one. Fitted to the outlines on the map. */
const SAILS = [{ g: [589.4, -631.7], d: [0.709, -0.705] }, { g: [572.5, -621.8], d: [-0.919, 0.394] }];
const BRIDGES = [[60, 70], [90, 100], [120, 130]];

function sail(B, { g, d }, y0, near) {
  const l = [-d[1], d[0]], K = near ? 1 : 0.4, n = (k) => Math.max(1, Math.round(k * K));
  // A point of the skin: height, angle (0: far end, pi: near end, negative: the other side), metres in front of the skin.
  const flat = (y, a, o = 0) => { const u0 = nose(y), r = (out(y) - u0) / 2, b = half(y), c = Math.cos(a), s = Math.sin(a), q = Math.hypot(b * c, r * s) || 1; return [u0 + r + c * r + o * b * c / q, s * b + o * r * s / q]; };
  const P = (y, a, o) => { const [u, v] = flat(y, a, o); return [g[0] + d[0] * u + l[0] * v, y0 + y, g[1] + d[1] * u + l[1] * v]; }, away = (y, a) => { const p = P(y, a, 0), q = P(y, a, 1); return [q[0] - p[0], 0.001, q[2] - p[2]]; };
  const edge = (y) => Math.asin(Math.min(0.97, mouth(Math.min(y, HIGH)) / half(y))), cut = (w, y) => { const e = (1 - Math.cos(edge(y))) / 2; return Math.acos(1 - 2 * (e + (1 - e) * Math.max(0, Math.min(1, w(y))))); }, a1 = (y) => (y >= LOW ? edge(y) : cut(w1, y)), a2 = (y) => (y >= HIGH ? edge(y) : cut(w2, y));
  /** Metres along the skin from angle a to the near end. */
  const along = (y, a) => { let s = 0, p = flat(y, Math.PI); for (let k = 1; k <= 6; k++) { const q = flat(y, Math.PI + (a - Math.PI) * k / 6); s += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; } return s; };
  const skin = (mat, ya, yb, from, to, o, ns, nt, uw, uh, tint) => sheet(B, mat, (s, t) => { const y = ya + (yb - ya) * t; return P(y, from(y) + (to(y) - from(y)) * s, o); }, ns, nt, (s, t) => { const y = ya + (yb - ya) * t; return [along(y, from(y) + (to(y) - from(y)) * s) / uw, y / uh]; }, P((ya + yb) / 2, 0, -half((ya + yb) / 2) - 4), tint);
  const pi = () => Math.PI, mid = P(60, 0, -20);
  for (const s of [1, -1]) {
    const S = (f) => (y) => s * f(y);
    skin(near ? 'sail' : 'white', 0, LOW, S(edge), S(a1), 0.9, n(8), n(14), 6, 8.4, near ? '#fff' : '#cfd6d8');
    skin(near ? 'teal' : 'diagrid', 0, HIGH, S(a1), S(a2), 0, n(6), n(16), 6, 8.4, near ? '#fff' : '#6f9a90');
    skin('diagrid', 0, HIGH, S(a2), S(pi), 0, n(7), n(14), 5.2, 7.4);
    if (near) for (let y = 22; y < HIGH - 8; y += 18) skin('white', y, y + 2.3, S(a1), S(a2), 0.5, 6, 1, 1, 1, '#eef0ee');
    const M = near ? 22 : 8, L = near ? 14 : 5, ys = Array.from({ length: M + 1 }, (_, i) => HIGH * i / M), yl = Array.from({ length: L + 1 }, (_, i) => LOW * i / L);
    rib(B, 'white', ys.map((y) => P(y, s * edge(y))), (i) => away(ys[i], s * edge(ys[i])), 2, 1.5, '#f1f2ef'); rib(B, 'white', ys.map((y) => P(y, s * a2(y))), (i) => away(ys[i], s * a2(ys[i])), 2, 1.1, '#f1f2ef');
    if (near) rib(B, 'white', yl.map((y) => P(y, s * a1(y))), (i) => away(yl[i], s * a1(yl[i])), 0.9, 1.2, '#dfe3e3');
  }
  // The far end: balconies between the two white edges, glass above them.
  const E = (s) => (y) => s * edge(y); skin(near ? 'deck' : 'diagrid', 0, 142, E(-1), E(1), -0.8, n(6), n(14), 6, 4.2, near ? '#fff' : '#7d8f9c'); skin('diagrid', 142, HIGH, E(-1), E(1), -0.4, n(6), n(4), 5.2, 7.4);
  if (near) for (let k = 0, y = 4.2; y < 142; k++, y += 4.2) { const big = k % 4 === 3, h = big ? 1.7 : 0.7, o = big ? 0.9 : 0.5, A = (t) => P(y, edge(y) * t, o), I = (t) => P(y, edge(y) * t, -1); for (let i = 0; i < 4; i++) { const a = i / 2 - 1, b = a + 0.5, p = A(a), q = A(b), r = I(b), m = I(a), u = (v) => [v[0], v[1] + h, v[2]]; B.quad('white', p, q, u(q), u(p), '#e9ecea'); B.quad('white', q, p, u(p), u(q), '#e9ecea'); B.quad('white', u(p), u(q), u(r), u(m), '#d9dcda'); } }
  // The tip, with its dark slot of louvres.
  const all = (s) => (y) => s * Math.PI; sheet(B, 'diagrid', (s, t) => P(HIGH + (TOP - HIGH) * t, all(2 * s - 1)()), near ? 20 : 10, near ? 12 : 6, (s, t) => { const y = HIGH + (TOP - HIGH) * t; return [(2 * s - 1) * along(y, 0) / 5.2, y / 7.4]; }, P(190, 0, -9));
  if (near) for (const s of [1, -1]) sheet(B, 'steel', (a, t) => P(187 + 3 * t, s * (0.75 + 1.1 * a), 0.25), 5, 1, () => [0, 0], mid, '#2c3338');
}
/** One turbine blade upwards from the hub, and the hub itself. Three of them make a rotor. */
function rotor(B) { for (let k = 0; k < 3; k++) { const a = k * 2.0944, c = Math.cos(a), s = Math.sin(a), R = (x, y, z) => [x * c - y * s, x * s + y * c, z]; const S = [[0.8, 0.5, 0.35], [3.2, 1.15, 0.22], [8, 0.75, 0.13], [14.3, 0.16, 0.04]]; for (let i = 0; i < 3; i++) { const [y, w, t] = S[i], [y2, w2, t2] = S[i + 1]; const q = [[-w * 0.35, t], [w * 0.65, 0], [-w * 0.35, -t]], r = [[-w2 * 0.35, t2], [w2 * 0.65, 0], [-w2 * 0.35, -t2]]; for (let j = 0; j < 3; j++) { const m = (j + 1) % 3; B.quad('white', R(q[m][0], y, q[m][1]), R(q[j][0], y, q[j][1]), R(r[j][0], y2, r[j][1]), R(r[m][0], y2, r[m][1]), '#f4f5f3'); } } }
  const N = 8, c = (i, r, z) => [Math.cos(i / N * 6.2832) * r, Math.sin(i / N * 6.2832) * r, z]; for (let i = 0; i < N; i++) for (const [r, z, r2, z2] of [[1, -0.8, 1, 0.6], [1, 0.6, 0.45, 1.5]]) B.quad('white', c(i, r, z), c(i + 1, r, z), c(i + 1, r2, z2), c(i, r2, z2), '#eceeec'); }

function* build(ctx, near) {
  const y0 = ctx.y, G = SAILS.map((s) => s.g); if (near) for (const s of SAILS) { skins(ctx.scene, (B) => sail(B, s, y0, true)); yield; }
  // The gap runs from the sea (north-north-west) to the city. The rotors stand on its sea side, facing the wind.
  const c = [(G[0][0] + G[1][0]) / 2, (G[0][1] + G[1][1]) / 2], e = [G[0][0] - G[1][0], G[0][1] - G[1][1]], L = Math.hypot(...e), ax = [e[0] / L, e[1] / L], w = [ax[1], -ax[0]], at = (a, b, y) => [c[0] + ax[0] * a + w[0] * b, y0 + y, c[1] + ax[1] * a + w[1] * b], turn = Math.atan2(w[0], w[1]);
  skins(ctx.scene, (B) => {
    if (!near) for (const s of SAILS) sail(B, s, y0, false);
    for (const [a] of BRIDGES) { const y = a + 3, H = L / 2 + 4.2; // a shallow V towards the wind, wing-shaped in section
      for (const s of [1, -1]) { const p = (t, dz, dy) => at(s * H * (1 - t), 3.2 * t + dz, y + dy), S = near ? [[-2.6, 0.2], [0, 1.7], [2.6, 0.3], [0, -1.3]] : [[-2.2, 0], [0, 1.6], [2.2, 0], [0, -1.4]]; for (let k = 0; k < 4; k++) { const [z1, h1] = S[k], [z2, h2] = S[(k + 1) % 4], q = [p(0, z1, h1), p(1, z1, h1), p(1, z2, h2), p(0, z2, h2)]; if (s > 0) q.reverse(); B.quad('white', ...q, '#dfe3e3'); } }
      B.at(...at(0, 6, y + 0.6), turn, () => { B.box('white', -1.1, -1.2, -5, 1.1, 1.2, 2.2, '#eceeec'); });
    }
    if (!near) for (const [a] of BRIDGES) B.at(...at(0, 9.2, a + 3.6), turn, () => rotor(B));
  });
  if (!near) return; yield;
  const g = new THREE.Group(); skins(g, (B) => rotor(B)); const spin = BRIDGES.map(([a], i) => { const r = i ? g.clone() : g; r.position.set(...at(0, 9.2, a + 3.6)); r.rotation.set(0, turn, i * 0.7); ctx.scene.add(r); return r; });
  ctx.step((dt) => { for (let i = 0; i < 3; i++) spin[i].rotation.z = (spin[i].rotation.z - dt * (0.62 + i * 0.07)) % 6.28319; }); // slow, and each a little different
}
/** The low building the sails stand on: sand-coloured panels, a canopy between the sails on the city side. */
function podium(A, ctx) {
  const pts = ctx.buildings.get(275949355)?.pts; if (!pts) return; skins(ctx.scene, (B) => { walls(B, 'slab', pts, ctx.y - 1, ctx.y + 9.2, 8, 8, '#f3ead8'); lid(B, 'white', pts, ctx.y + 9.2, '#d9d3c4'); walls(B, 'white', pts, ctx.y + 9.2, ctx.y + 10.2, 4, 4, '#ece6d8'); }); solid(ctx, pts, 14);
}
export const wtc = { id: 'bahrain-wtc', name: 'Bahrain World Trade Center', at: [26.2397, 50.5814], r: 62, replaces: [275949355, 1472237505, 1472237506, 1472237507, 1472237508, 1472237509],
  *build(A, ctx) { yield* build(ctx, true); yield; podium(A, ctx); }, far(A, ctx) { for (const _ of build(ctx, false)); } };
