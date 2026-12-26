// Nejmeh Square (Place de l'Etoile): Al-Abed clock tower, the parliament and the arcaded French-mandate blocks round it.
// No usable street photo of the square itself, so the tower follows general knowledge (1930s sandstone, four faces, height 21 m from the map);
// the blocks copy the rebuilt sandstone style seen two streets away in photo 1104302446722333.
import * as THREE from 'three';
import { ringArea } from '../world.js';
import { rectPath } from './arch.js';

const BLOCKS = { 25578628: ['#d9bb84', 'parliament'], 30907191: ['#d8b67c'], 38186591: ['#d4b47e'], 38186590: ['#dcc08e'], 38186589: ['#d9ba86'], 223137121: ['#d6b780'], 223137140: ['#dabd8a'] };
const TRIM = '#e2cda2';

export const nejmeh = {
  build(A, w, { scene }) {
    let any = false;
    for (const [id, [tint, kind]] of Object.entries(BLOCKS)) { const b = w.buildings.find((q) => q.id === +id); if (!b) continue; b.custom = any = true; block(A, b, tint, kind); }
    const t = w.buildings.find((q) => q.id === 484342162); if (t) { t.custom = any = true; clock(A, t, scene); }
    return any;
  },
};

/** storefronts.js repeats the bay widths below (m, e, bw, aw) to hang shop signs inside the arches: change both together.
 * Arcaded ground floor, giant pilasters, balconies with iron rails, deep cornice. */
function block(A, b, tint, kind) {
  const pts = ringArea(b.pts) > 0 ? b.pts.slice().reverse() : b.pts, n = pts.length, FL = 3.7, G = 5.6, floors = kind ? 3 : 3, top = G + floors * FL + 0.5, o = { tint, trim: TRIM, frameTint: '#4b3526' };
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    A.at(p[0], 0, p[1], -Math.atan2(q[1] - p[1], q[0] - p[0]), () => {
      const m = Math.max(1, Math.round((L - 1.2) / 3.9)), e = L > 5 ? 0.6 : 0.1, bw = (L - 2 * e) / m;
      if (bw < 2) { A.wall('stone', 0, L, 0, top, [], o); return; }
      const c = (k) => e + (k + 0.5) * bw, aw = Math.min(2.9, bw - 1.0);
      A.wall('stone', 0, L, 0, G, Array.from({ length: m }, (_, k) => ({ kind: 'arch', x: c(k), y: 0.02, w: aw, h: 4.7, depth: 1.5, fill: 'glass', trim: 0.26, trimOut: 0.07, sill: false, bars: [3, 2], bar: 0.09, n: 12, lite: true })), o);
      A.sweep('trim', [[0, 0], [L, 0]], [[0, G - 0.25], [0.12, G - 0.2], [0.26, G - 0.02], [0.26, G + 0.14], [0, G + 0.2]], TRIM, false);
      for (let f = 0; f < floors; f++) {
        const y = G + f * FL, last = f === floors - 1;
        A.wall('stone', 0, L, y, y + FL + (last ? 0.5 : 0), Array.from({ length: m }, (_, k) => k).flatMap((k) => (k % 2 === (m % 2 ? 1 : 0) || m < 2
          ? [{ kind: last ? 'arch' : 'rect', x: c(k), y: y + 0.32, w: 1.5, h: 2.75, trim: 0.2, bars: [2, 3], lite: true, n: 8 }]
          : [-1, 1].map((s) => ({ kind: last ? 'arch' : 'rect', x: c(k) + s * 0.66, y: y + 0.95, w: 0.95, h: 2.05, trim: 0.15, bars: [2, 2], lite: true, n: 8 })))), o);
        for (let k = 0; k < m; k++) if (k % 2 === (m % 2 ? 1 : 0) || m < 2) {
          const x = c(k), bwid = 1.25; A.box('trim', x - bwid, y + 0.1, 0, x + bwid, y + 0.3, 0.95, TRIM); for (const s of [-1, 1]) A.slabX ? 0 : A.box('trim', x + s * 0.95 - 0.12, y - 0.3, 0, x + s * 0.95 + 0.12, y + 0.1, 0.6, TRIM);
          A.railing(x - bwid, x + bwid, y + 0.3, 0.9, 0.95, 0.3); for (const s of [-1, 1]) A.box('iron', x + s * bwid - 0.02, y + 1.2, 0, x + s * bwid + 0.02, y + 1.25, 0.9, '#fff');
        }
      }
      for (let k = 0; k <= m; k++) { const x = Math.min(L - 0.36, Math.max(0.36, e + k * bw)); A.box('stone', x - 0.34, G + 0.2, 0, x + 0.34, top - 0.1, 0.2, tint, false); A.box('trim', x - 0.42, top - 0.6, 0, x + 0.42, top - 0.1, 0.28, TRIM); }
      if (kind === 'parliament' && L > 40 && i === 0) return;
    });
  });
  A.cornice('trim', pts, top - 0.1, 1.05, 1.0, TRIM, { dentils: 0.6 });
  A.sweep('stone', pts, [[-0.1, top + 0.9], [-0.1, top + 1.9]], tint); A.sweep('trim', pts, [[-0.1, top + 1.9], [0.05, top + 1.9], [0.05, top + 2.08], [-0.5, top + 2.08], [-0.5, top + 0.9]], TRIM);
  const V = pts.map((p) => new THREE.Vector2(p[0], p[1])); for (const t of THREE.ShapeUtils.triangulateShape(V.slice().reverse(), [])) { const R = V.slice().reverse(), [a, c, d] = t.map((k) => [R[k].x, top + 1.1, R[k].y]); A.tri('concrete', a, d, c, '#b5ad9d'); }
}

function clock(A, t, scene) {
  const c = t.pts.reduce((s, p) => [s[0] + p[0] / t.pts.length, s[1] + p[1] / t.pts.length], [0, 0]), S = '#d9bd8a', o = { tint: S, trim: TRIM }, sq = (r) => rectPath(-r, -r, r, r), corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  A.at(c[0], 0, c[1], 0, () => {
    A.lathe('trim', [[5.2, 0], [5.2, 0.16], [4.6, 0.17], [4.6, 0.33], [4.0, 0.34], [4.0, 0.5], [0, 0.5]], 8, '#cdbb98', { phase: Math.PI / 8, smooth: false });
    A.cbox('trim', 0, 0.5, 0, 4.6, 0.5, 4.6, TRIM); A.sweep('trim', sq(2.15), [[0.1, 1.0], [0, 1.2]], TRIM);
    // plinth stage with a door and inscription panels, then a slimmer shaft with chamfer strips
    A.sides(4.3, 4.3, (_, i) => { A.wall('stone', -2.15, 2.15, 1, 5.4, [i === 0 ? { kind: 'point', x: 0, y: 1.02, w: 1.2, h: 2.9, fill: 'plain', fillTint: '#46301f', trim: 0.2, sill: false } : { kind: 'rect', x: 0, y: 2.1, w: 2.1, h: 2.0, fill: 'trim', fillTint: '#e6dbc0', depth: 0.12, trim: 0.14 }], o); for (const s of [-1, 1]) A.box('stone', s * 1.85 - 0.3, 1, 0, s * 1.85 + 0.3, 5.4, 0.14, S, false); });
    A.cornice('trim', sq(2.2), 5.3, 0.75, 0.45, TRIM, { dentils: 0.34 });
    A.sides(3.4, 3.4, () => {
      A.wall('stone', -1.7, 1.7, 5.9, 13.2, [{ kind: 'point', x: 0, y: 7.0, w: 0.95, h: 4.9, trim: 0.16, bars: [2, 6], bar: 0.05, n: 8 }], o);
      for (const s of [-1, 1]) { A.box('stone', s * 1.42 - 0.28, 5.9, 0, s * 1.42 + 0.28, 13.2, 0.14, S, false); }
      for (let k = 0; k < 7; k++) { const x = -1.5 + k * 0.5; A.box('trim', x - 0.1, 12.3, 0, x + 0.1, 12.75, 0.35, TRIM); A.box('trim', x - 0.1, 12.75, 0, x + 0.1, 13.2, 0.72, TRIM); }
    });
    A.cbox('trim', 0, 13.2, 0, 5.1, 0.24, 5.1, TRIM); A.sides(4.95, 4.95, (l) => A.balustrade(-l / 2, l / 2, 13.44, -0.1, 0.9, TRIM, 0.27)); for (const [x, z] of corners) A.cbox('trim', x * 2.37, 13.44, z * 2.37, 0.34, 1.1, 0.34, TRIM);
    A.sides(3.0, 3.0, () => {
      A.wall('stone', -1.5, 1.5, 13.4, 18.6, [{ kind: 'rect', x: 0, y: 13.5, w: 0.8, h: 1.75, fill: 'dark', trim: 0.1, sill: false }], o); for (const s of [-1, 1]) A.box('stone', s * 1.28 - 0.24, 13.4, 0, s * 1.28 + 0.24, 18.6, 0.12, S, false);
      const y = 17.0, R = 1.02, T = 36, ring = (r0, r1, z, mat, tint) => { for (let k = 0; k < T; k++) { const a = k / T * 6.2832, b = (k + 1) / T * 6.2832, P = (r, q) => [Math.cos(q) * r, y + Math.sin(q) * r, z]; if (r0 > 0) A.quad(mat, P(r0, a), P(r1, a), P(r1, b), P(r0, b), tint); else A.tri(mat, [0, y, z], P(r1, a), P(r1, b), tint); } };
      ring(0, R, 0.1, 'frame', '#f3efe2'); ring(R, R + 0.16, 0.2, 'metal', '#3a2c1c'); for (let k = 0; k < T; k++) { const a = k / T * 6.2832, b = (k + 1) / T * 6.2832, q = R + 0.16; A.quad('metal', [Math.cos(b) * q, y + Math.sin(b) * q, 0], [Math.cos(b) * q, y + Math.sin(b) * q, 0.2], [Math.cos(a) * q, y + Math.sin(a) * q, 0.2], [Math.cos(a) * q, y + Math.sin(a) * q, 0], '#3a2c1c'); }
      const hand = (a, r0, r1, wd, z) => { const s = Math.sin(a), k = Math.cos(a), h = wd / 2; A.quad('plain', [s * r0 - k * h, y + k * r0 + s * h, z], [s * r0 + k * h, y + k * r0 - s * h, z], [s * r1 + k * h * 0.7, y + k * r1 - s * h * 0.7, z], [s * r1 - k * h * 0.7, y + k * r1 + s * h * 0.7, z], '#15120f'); };
      for (let k = 0; k < 12; k++) hand(k * Math.PI / 6, k % 3 ? 0.84 : 0.76, 0.96, k % 3 ? 0.05 : 0.09, 0.115); hand((4 + 35 / 60) * Math.PI / 6, -0.12, 0.55, 0.1, 0.125); hand(35 * Math.PI / 30, -0.15, 0.84, 0.065, 0.13);
    });
    A.cornice('trim', sq(1.55), 18.5, 0.8, 0.6, TRIM, { dentils: 0.3 });
    A.sides(2.2, 2.2, () => A.wall('stone', -1.1, 1.1, 19.2, 20.4, [], o)); A.cornice('trim', sq(1.1), 20.2, 0.35, 0.25, TRIM); A.lathe('trim', [[1.9, 20.5], [0.12, 21.6]], 4, TRIM, { phase: Math.PI / 4, smooth: false }); A.lathe('metal', [[0.05, 21.5], [0.05, 22.6], [0, 23]], 6, '#3a2c1c');
  });
}
