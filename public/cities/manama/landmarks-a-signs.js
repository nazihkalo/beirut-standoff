// The small boxes that hang out over the lanes of the souq, one behind the other: street photos of 2019 and 2022. Trades only, no real firms.
// One site per square, all named like the souq itself, so that the map shows one sight. They take no ground: everything hangs above head height.
import * as THREE from 'three';
import { hash } from '../../world.js';
import { ll, painted } from './landmarks-a-kit.js';

const WORDS = [['ذهب', 'GOLD', '#1d1a17', '#e9c04f'], ['ساعات', 'WATCHES', '#f1efe8', '#1b2f6b'], ['أقمشة', 'TEXTILES', '#0f6a63', '#ffffff'], ['خياط', 'TAILOR', '#b3261e', '#ffffff'], ['عطور', 'PERFUMES', '#15324a', '#f0e6cf'], ['مجوهرات', 'JEWELLERS', '#6b1636', '#f3dfa4'], ['صرافة', 'EXCHANGE', '#f4c430', '#17181a'], ['هواتف', 'MOBILES', '#1c5ad0', '#ffffff'],
  ['مطعم', 'RESTAURANT', '#d8371f', '#fff3c8'], ['بهارات', 'SPICES', '#8a3b12', '#fff3d2'], ['عبايات', 'ABAYAS', '#2a1d33', '#e6d6f2'], ['حلاق', 'SALOON', '#ffffff', '#b3261e'], ['نظارات', 'OPTICALS', '#ffffff', '#0d3f8a'], ['هدايا', 'GIFTS', '#e07a1a', '#ffffff'], ['لؤلؤ', 'PEARLS', '#e9e4d6', '#123a56'], ['شاي كرك', 'KARAK TEA', '#c9a227', '#2a1a08']];
/** 16 faces on one small sheet, four by four. */
const sheet = () => painted('hanging', [512, 512], null, (g) => { g.textAlign = 'center'; g.textBaseline = 'middle'; WORDS.forEach(([ar, en, bg, ink], i) => { const x = i % 4 * 128, y = (i >> 2) * 128; g.fillStyle = bg; g.fillRect(x, y, 128, 128); g.strokeStyle = ink; g.lineWidth = 3; g.strokeRect(x + 6, y + 6, 116, 116); g.fillStyle = ink; g.direction = 'rtl'; g.font = 'bold 36px "Geeza Pro", "Noto Sans Arabic", Tahoma, sans-serif'; g.fillText(ar, x + 64, y + 48, 106); g.direction = 'ltr'; g.font = 'bold 19px Arial, sans-serif'; g.fillText(en, x + 64, y + 94, 106); }); }, { roughness: 0.5 });
const uv = (i) => { const e = 2, x = i % 4 * 128, y = (i >> 2) * 128; return [(x + e) / 512, 1 - (y + 128 - e) / 512, (x + 128 - e) / 512, 1 - (y + e) / 512]; };

/** In a lane: shops on both sides and at most 14 m between the walls. `lanes`: the pieces of street in and round this square. */
function* hang(ctx, near) {
  const t = ctx.tile, pos = [], nor = [], tex = [], col = [], quad = (p, n, u, c) => { for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...p[k]); nor.push(...n); tex.push(u[k === 1 || k === 2 ? 2 : 0], u[k > 1 ? 3 : 1]); col.push(c, c, c); } };
  const lanes = []; for (const r of t.roads) if (!r.tunnel && !r.bridge && r.width < 11 && !/motorway|trunk|_link/.test(r.kind)) for (let i = 1; i < r.pts.length; i++) lanes.push([r.pts[i - 1], r.pts[i], r.drivable ? r.width / 2 : 0.8]);
  let n = 0; for (const b of t.buildings) { if (b.hidden || b.stone || b.landmark || b.minH > 0.5 || b.h < 6.5 || b.kind === 'roof' || b.kind === 'school') continue; yield; let A = 0; const P = b.pts; for (let i = 0; i < P.length; i++) { const q = P[(i + 1) % P.length]; A += P[i][0] * q[1] - q[0] * P[i][1]; }
    for (let i = 0; i < P.length && n < 90; i++) {
      let p = P[i], q = P[(i + 1) % P.length]; if (A > 0) [p, q] = [q, p]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 3.5) continue; const T = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], N = [-T[1], T[0]];
      for (let s = 1 + hash(b.id % 1e6 + i) * 3; s < l - 0.6; s += 4.5 + hash(b.id % 1e6 + i * 7 + s | 0) * 4) {
        const x = p[0] + T[0] * s, z = p[1] + T[1] * s, h = hash(Math.abs(x * 13 + z * 31 | 0)); if (h > 0.85 || !near(x, z)) continue;
        // the wall looks at a lane, and the board ends before the wheels
        let gap = 99; for (const [a, c, w] of lanes) { const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz) || 1, u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (L * L))), ex = a[0] + dx * u - x, ez = a[1] + dz * u - z, d = Math.hypot(ex, ez); if (d < 9 && Math.abs(dx * T[0] + dz * T[1]) / L > 0.9 && ex * N[0] + ez * N[1] > d * 0.8) gap = Math.min(gap, d - w); } if (gap > 4.5) continue;
        const W = 0.75 + h * 0.5, H = W * (0.8 + hash(n + 5) * 0.5), y = ctx.wide.terrain.at(x, z) + 3.3 + hash(n + 9) * Math.min(2, b.h - 5.6), o = 0.25, D = 0.07, at = (u, v, w) => [x + N[0] * u + T[0] * w, y + v, z + N[1] * u + T[1] * w], u = uv(Math.floor(hash(n * 3 + (b.id % 997)) * 16)); n++;
        quad([at(o + W, 0, D), at(o, 0, D), at(o, H, D), at(o + W, H, D)], [T[0], 0, T[1]], u, 1); quad([at(o, 0, -D), at(o + W, 0, -D), at(o + W, H, -D), at(o, H, -D)], [-T[0], 0, -T[1]], u, 1); // each side is read from where one stands
        const dark = [u[0], u[1], u[0], u[1]]; quad([at(o + W, 0, -D), at(o + W, 0, D), at(o + W, H, D), at(o + W, H, -D)], [N[0], 0, N[1]], dark, 0.6); quad([at(o, 0, -D), at(o + W, 0, -D), at(o + W, 0, D), at(o, 0, D)], [0, -1, 0], dark, 0.5); quad([at(0, H * 0.5, 0.02), at(o, H * 0.5, 0.02), at(o, H * 0.5 + 0.05, 0.02), at(0, H * 0.5 + 0.05, 0.02)], [T[0], 0, T[1]], dark, 0.3);
      }
    } }
  if (n < 12) return; const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', tex, 2], ['color', col, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); const m = sheet(); m.side = THREE.DoubleSide; const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.name = 'hanging signs'; ctx.scene.add(mesh);
}

/** [x, z, metres]: the lanes behind the gate, the gold and cloth lanes, the vegetable end. */
const LANES = [[40, 160, 215], [-130, 300, 130], [260, 235, 150]], T = 240, near = (x, z) => LANES.some(([a, b, r]) => (a - x) ** 2 + (b - z) ** 2 < r * r), squares = [];
for (let i = -2; i < 3; i++) for (let j = -1; j < 2; j++) if (LANES.some(([a, b, r]) => (Math.max(i * T, Math.min(a, i * T + T)) - a) ** 2 + (Math.max(j * T, Math.min(b, j * T + T)) - b) ** 2 < r * r)) squares.push([i, j]);
export const sites = squares.map(([i, j]) => ({ id: `souq-signs-${i}-${j}`, name: 'Manama Souq', at: ll(i * T + 120, j * T + 120), r: 0, replaces: [], build: (A, ctx) => hang(ctx, near) }));
