// Burj Khalifa, 828 m. Steps, wings and heights are the building parts of the map, which follow the real setbacks spiralling up; the look is after street photos (Mapillary, 2016 to 2024).
// One facade picture of 5.6 x 6.4 m repeats over the whole tower. The dark plant floors and the difference from pane to pane come from the shader, so a wall is one rectangle however tall it is.
import * as THREE from 'three';
import { promenade } from './landmarks-pave.js';
import { LITE } from '../../device.js';
import { MIDDLE, PIECES } from './landmarks-a-burj-plan.js';

const [MX, MZ] = MIDDLE, TIP = 828, BASE = 15, BAY = 1.4, FLOOR = 3.2, GAP = LITE ? 2.8 : 1.4;
const plan = PIECES.map(([id, h, ...c]) => { let p = []; for (let i = 0; i < c.length; i += 2) p.push([MX + c[i] / 10, MZ + c[i + 1] / 10]); let a = 0; p.forEach((q, i) => { const r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; }); if (a > 0) p = p.reverse(); return { id, h, p }; }); // all run with the outside on the same hand
export const burjIds = [446646206, ...PIECES.map((p) => p[0])];
// Two low houses at the southern foot, in the same dress as the podium: [outline, height].
const ANNEX = [[[[-244, 959.3], [-227.8, 957.5], [-212.7, 954], [-200.3, 951], [-192.2, 947.9], [-186.7, 945.1], [-180.7, 942], [-176.8, 950.1], [-171.9, 958.4], [-165.9, 966.9], [-159.7, 974.4], [-177.4, 976.4], [-196.2, 974.9], [-214.5, 971], [-229.9, 965.8]], 17], [[[-192.2, 947.9], [-186.7, 945.1], [-190.6, 932.7], [-194.5, 938.6]], 7.4], [[[-174.5, 983], [-198.7, 982], [-200, 999.8], [-193.1, 996.5], [-186.5, 992.5], [-180.3, 988]], 25.4]];

// Double floors full of machines, about where they are: metres above the ground, from and to.
const PLANT = [[62, 71], [146, 156], [262, 272], [390, 400], [497, 506], [574, 582], [622, 628]];
let skin = null;
function skins() {
  if (skin) return skin; const W = 256, paint = (f, srgb) => { const c = document.createElement('canvas'); c.width = c.height = W; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  // Four panes across, two floors up: tall glass, a ribbed steel panel at the floor, a bright steel tube between the panes.
  const draw = (g, pane, panel, tube, line) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const x = i * 64, y = j * 128; g.fillStyle = pane; g.fillRect(x, y, 64, 128); g.fillStyle = panel; g.fillRect(x, y + 98, 64, 30); g.fillStyle = line; for (let k = 0; k < 4; k++) g.fillRect(x, y + 101 + k * 7, 64, 2); g.fillRect(x, y + 96, 64, 2); g.fillStyle = tube; g.fillRect(x, y, 5, 128); g.fillRect(x + 59, y, 5, 128); } };
  const map = paint((g) => draw(g, '#a3b1bb', '#c3c9cc', '#f4f6f6', '#8d979d'), true), rm = paint((g) => draw(g, 'rgb(0,36,225)', 'rgb(0,95,215)', 'rgb(0,80,200)', 'rgb(0,120,200)'), false);
  const wall = new THREE.MeshStandardMaterial({ vertexColors: true, map, roughnessMap: rm, metalnessMap: rm, roughness: 1, metalness: 1 }), u = { value: 0 };
  wall.onBeforeCompile = (s) => {
    s.uniforms.uFoot = u; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUp = position.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp; uniform float uFoot; float plant; float pane(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }').replace('#include <map_fragment>', `#include <map_fragment>
      { float h = vUp - uFoot, w = fwidth(h) + .05; plant = 0.; ${PLANT.map(([a, b]) => `plant += smoothstep(${a.toFixed(1)} - w, ${a.toFixed(1)}, h) * (1. - smoothstep(${b.toFixed(1)}, ${b.toFixed(1)} + w, h));`).join(' ')}
      vec2 q = vMapUv * vec2(4., 2.); float near = 1. - smoothstep(.15, .6, max(fwidth(q.x), fwidth(q.y)));
      diffuseColor.rgb *= mix(1., 0.88 + .24 * pane(mod(floor(q), 512.)), near); // no two panes are quite alike
      float slat = mix(.55, step(.45, fract(h * 2.)), 1. - smoothstep(.15, .5, fwidth(h * 2.)));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.17, .163, .15) * (.6 + .8 * slat), plant * .88); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .6, plant);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, .35, plant);');
  };
  wall.customProgramCacheKey = () => 'burj khalifa'; const steel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.85 });
  return (skin = { wall, steel, u });
}

const key = (p) => Math.round(p[0] * 10) + ',' + Math.round(p[1] * 10);
/** Which piece lies on the other side of each edge. */
const beside = (list) => { const m = new Map(); for (const q of list) q.p.forEach((a, i) => { m.set(key(a) + ' ' + key(q.p[(i + 1) % q.p.length]), q.h); }); return m; };
/** For far away: every second corner is left out where only two walls meet, the same in both pieces that share it. */
function lean() {
  const near = new Map(), add = (a, b) => { (near.get(a) || near.set(a, new Set()).get(a)).add(b); }; for (const { p } of plan) p.forEach((a, i) => { const b = p[(i + 1) % p.length]; add(key(a), key(b)); add(key(b), key(a)); });
  const out = new Set(); for (const { p } of plan) for (const a of p) { const k = key(a), n = near.get(k); if (n.size === 2 && ![...n].some((v) => out.has(v))) out.add(k); }
  return plan.map((q) => { const p = q.p.filter((a) => !out.has(key(a))); return { ...q, p: p.length > 2 ? p : q.p }; });
}
/** The walls of all pieces: each edge from the roof beside it up to its own. */
function* tower(put, roofs, y0, list, far) {
  const over = beside(list), low = y0 - 2;
  for (const { h, p } of list) {
    const n = p.length, nor = p.map((a, i) => { const b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }); let run = 0;
    const round = (i, j) => { const a = nor[i], b = nor[(j + n) % n]; if (a[0] * b[0] + a[1] * b[1] < 0.6) return [a[0], 0, a[1]]; const x = a[0] + b[0], z = a[1] + b[1], l = Math.hypot(x, z); return [x / l, 0, z / l]; };
    for (let i = 0; i < n; i++) {
      const a = p[i], b = p[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), d0 = run; run += L; const side = over.get(key(b) + ' ' + key(a)) ?? -1; if (side >= h || (h <= BASE && !far)) continue;
      const lo = side < 0 ? low : y0 + side, hi = y0 + h + (h > BASE ? 1.5 : 0), u0 = d0 / BAY / 4, u1 = run / BAY / 4, v0 = (lo - y0) / FLOOR / 2, v1 = (hi - y0) / FLOOR / 2, na = round(i, i - 1), nb = round(i, i + 1), [nx, nz] = nor[i];
      put.quad('wall', [a[0], lo, a[1]], [b[0], lo, b[1]], [b[0], hi, b[1]], [a[0], hi, a[1]], '#fff', [na, nb, nb, na], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]); if (far) continue;
      put.quad('steel_', [b[0], hi - 1.5, b[1]], [a[0], hi - 1.5, a[1]], [a[0], hi, a[1]], [b[0], hi, b[1]], '#aeb6ba'); // the wall runs on past the terrace as its parapet
      for (let d = Math.ceil(d0 / GAP) * GAP; d < run; d += GAP) { // steel fins: every one stands in front of a tube of the picture
        const t = (d - d0) / L, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, tx = (b[0] - a[0]) / L * 0.1, tz = (b[1] - a[1]) / L * 0.1, e = [x + nx * 0.34, z + nz * 0.34];
        put.quad('steel_', [x - tx, lo, z - tz], [e[0], lo, e[1]], [e[0], hi, e[1]], [x - tx, hi, z - tz], '#e4e8ea'); put.quad('steel_', [e[0], lo, e[1]], [x + tx, lo, z + tz], [x + tx, hi, z + tz], [e[0], hi, e[1]], '#e4e8ea');
      }
    }
    if (!far || h <= 160) roofs.turned(() => roofs.face(far ? 'plain' : 'concrete', p.map((q) => [q[0], -q[1]]), [], y0 + h, h <= BASE ? '#c9c7c0' : '#b9b7b0')); yield;
  }
  // The pinnacle: a steel tube, stepped twice, that ends in a point.
  put.at(-187.2, 0, 844.4, 0, () => put.lathe('steel', [[2.3, 735], [2.3, 772], [1.9, 773], [1.8, 796], [1.25, 797], [1.1, 820], [0.35, 821.5], [0.12, TIP]].map(([r, h]) => [r, y0 + h]), far ? 6 : 14, '#dfe4e6'));
}
/** The podium and the two houses: glass behind steel blades. Round the outside only. */
function* podium(A, ctx, y0) {
  const edges = [], over = beside(plan), low = ANNEX.map(([p, h]) => { let a = 0; p.forEach((q, i) => { const r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; }); const o = a > 0 ? p.slice().reverse() : p; A.turned(() => A.face('concrete', o.map((q) => [q[0], -q[1]]), [], y0 + h, '#c9c7c0')); return { h, p: o }; });
  for (const { h, p } of [...plan.filter((q) => q.h <= BASE), ...low]) for (let i = 0; i < p.length; i++) { const top = y0 + h;
    const a = p[i], b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (over.has(key(b) + ' ' + key(a)) || L < 0.2) continue; ctx.wall(a, b, h);
    A.at(a[0], 0, a[1], -Math.atan2(b[1] - a[1], b[0] - a[0]), () => {
      A.quad('glass', [0, y0 - 2, 0], [L, y0 - 2, 0], [L, top, 0], [0, top, 0], '#c3d2dc'); A.box('metal_', 0, y0 - 0.5, 0, L, y0 + 0.45, 0.12, '#8d9395', false);
      const m = Math.max(1, Math.round(L / 2.8)); for (let k = 0; k < m; k++) A.box('metal_', k * L / m - 0.05, y0, 0, k * L / m + 0.05, top, 0.2, '#d4d9db', false);
          }); edges.push([a, b, h]); yield;
  }
  for (const { line, h, closed } of chains(edges)) { plate(A, line, y0 + 4.2, 0.45, 1.5, '#e9ecec', 'metal', closed); plate(A, line, y0 + h - 0.3, 1, 1.1, '#e9ecec', 'metal', closed); for (let q = 5; q < h - 0.6; q += 0.95) plate(A, line, y0 + q, 0.16, 0.7, '#dfe3e4', 'metal', closed); yield; }
}
/** Edges [from, to, height] joined to lines, so that what runs along them turns the corners properly. */
function chains(edges) {
  const next = new Map(edges.map((e) => [key(e[0]) + e[2], e])), ends = new Set(edges.map((e) => key(e[1]) + e[2])), used = new Set(), out = [];
  for (const e of [...edges.filter((q) => !ends.has(key(q[0]) + q[2])), ...edges]) { if (used.has(e)) continue; const line = [e[0]]; let q = e; while (q && !used.has(q)) { used.add(q); line.push(q[1]); q = next.get(key(q[1]) + q[2]); } const closed = line.length > 3 && key(line[0]) === key(line.at(-1)); if (closed) line.pop(); out.push({ line, h: e[2], closed }); }
  return out;
}
/** A plate that follows a line of wall, `out` metres deep and h thick. */
export const plate = (A, line, y, h, out, tint, mat = 'metal', closed = false) => A.sweep(mat, line, [[0, y], [out, y], [out, y + h], [0, y + h]], tint, closed);
/** The same in front of one straight wall, in its frame. */
export function blade(A, L, y, h, out, tint, mat = 'metal') { A.quad(mat, [0, y, out], [L, y, out], [L, y + h, out], [0, y + h, out], tint); A.quad(mat, [0, y + h, out], [L, y + h, out], [L, y + h, 0], [0, y + h, 0], tint); A.quad(mat, [0, y, 0], [L, y, 0], [L, y, out], [0, y, out], tint); }

export const burj = {
  id: 'burj-khalifa', name: 'Burj Khalifa', at: [25.197215, 55.27415], r: 62, replaces: [...burjIds, 47515357, 524929735, 524929736, 1094649646],
  *build(A, ctx) { const s = skins(), B = new A.constructor(), y = ctx.y; s.u.value = y; yield* tower(B, A, y, plan, false); yield* podium(A, ctx, y); yield; B.build(ctx.scene, s); yield* promenade(ctx); },
  far(A, ctx) { const s = skins(), B = new A.constructor(), y = ctx.y; s.u.value = y; for (const _ of tower(B, A, y, lean(), true)); B.build(ctx.scene, s, { noShadow: ['wall', 'steel'] }); },
};
