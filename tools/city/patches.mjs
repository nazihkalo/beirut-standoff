// Corrections to the measured ground, which is too coarse for cliffs and does not know what was levelled by hand.
// An entry can have   grid(H, ctx)          change the whole grid before the shore and the streets are shaped
//                     at(x, z, h, toSea, k) a point in game metres, its height so far, its distance to the sea and its place in the grid; returns the new height
//                     last(H, ctx)          after the streets have been pressed in
// ctx (made in bake.mjs) has the grid sizes, land, dist (steps to the sea), each(f), shape(id, type) and line(id) from the raw map.
import { projector, inRing } from '../../public/world.js';
import { HOME } from './area.mjs';
import { blur, smooth } from './terrain.mjs';
const CORE = 720;
export const P = projector(HOME.lat, HOME.lon), at = (lat, lon) => P({ lat, lon });
/** How much of a roof's height the satellite measured. The map's own noise allows anything from 0.3 to 0.6; the known heights in the report fit 0.5. */
export const ROOF_SHARE = 0.5;
/** Highest ground at a distance from the sea: a quay or promenade a few metres up, then free to rise. */
const cliff = new Set(); // grid points where the shore is a rock face instead
export const shore = (d, k) => cliff.has(k) ? (d < 13 ? 5 : 100) : 1.8 + 3.2 * smooth(d / 30) + Math.max(0, d - 30) * 0.45;
/** Highest ground at a distance from the flat hand-made downtown: a gentle start, then 13 in 100. */
export const edge = (d) => d < 60 ? 0.13 * d * d / 120 : 0.13 * (d - 30);

/** Achrafieh, east of downtown. One plain ramp would bury the scarp between Rue Gouraud and Rue Sursock and its public stairs (Saint Nicolas, Vendome, Ghoulam).
 *  So Gouraud, at the foot, climbs slowly, Sursock, at the top, climbs as steeply as a street may, and the ground between them leans from one to the other.
 *  The steeper ramp also serves the streets up to Sassine. Returns the highest ground allowed at a point, `e` being the plain ramp there. */
export const HILL_SLOPE = 0.14;
const lerp = (a, b, t) => a + (b - a) * t, part = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));
const foot = (d) => { const y = d < 120 ? 0.085 * d * d / 240 : 0.085 * (d - 60); return y < 22 ? y : 22 + 8 * (1 - Math.exp((22 - y) / 8)); }, top = (d) => d < 30 ? HILL_SLOPE * d * d / 60 : HILL_SLOPE * (d - 15);
export const onHill = (x, z) => x > CORE + 24 && x < 1900 && z > -95 && z < 1200;
export function hill(x, z, e) {
  if (!onHill(x, z)) return e; const d = Math.max(x, z) - CORE - 24, g = foot(x - CORE - 24), zg = x < 1257 ? lerp(32, 14, part(x, 744, 1257)) : lerp(14, -27, part(x, 1257, 1347)), zs = lerp(203, 227, part(x, 820, 1170));
  let h; if (z < zg) { const p = Math.min(e, g + 3); h = z > zg - 70 ? lerp(g, p, part(z, zg, zg - 70)) : lerp(p, e, smooth((zg - 70 - z) / Math.max(10, 95 + zg - 70))); } // down to Pasteur and the highway, which keep their height
  else h = lerp(g, top(d), part(z, zg + 6, zs - 6)); if (z < zs) return lerp(h, e, smooth((x - 1300) / 150)); // beyond that the measured ground is lower than any limit
  return lerp(e, h, smooth((1200 - z) / 220) * (z < CORE ? 1 : lerp(1, smooth((x - 760) / 300), smooth((z - CORE) / 60)))); }

/** 0 outside the shapes, 1 inside, with a soft border of about `soft` grid steps inwards. */
const inside = (ctx, shapes, soft) => { const { GW, GD, G, x0, z0 } = ctx, m = new Float32Array(GW * GD); for (const { o, holes } of shapes) { const xs = o.map((p) => p[0]), zs = o.map((p) => p[1]), lim = (v, n) => Math.max(0, Math.min(n - 1, v)); for (let j = lim(Math.floor((Math.min(...zs) - z0) / G), GD); j <= lim(Math.ceil((Math.max(...zs) - z0) / G), GD); j++) for (let i = lim(Math.floor((Math.min(...xs) - x0) / G), GW); i <= lim(Math.ceil((Math.max(...xs) - x0) / G), GW); i++) { const x = x0 + i * G, z = z0 + j * G; if (inRing(x, z, o) && !holes.some((h) => inRing(x, z, h))) m[j * GW + i] = 1; } }
  if (!soft) return m; const b = blur(m, GW, GD, soft); for (let k = 0; k < m.length; k++) m[k] *= smooth((b[k] - 0.5) * 2); return m; };

// Heights of the runway ends in feet, from the published runway data (skyvector.com/airport/OLBA; 03/21 also sprinkle.com). [lat, lon, feet]
const RUNWAYS = [[33.7972398, 35.4801414, 47], [33.8277781, 35.5037826, 49], [33.8410534, 35.4786342, 12], [33.8093625, 35.4874387, 48], [33.838354, 35.4869918, 85], [33.8092884, 35.4888587, 36]].map(([lat, lon, ft]) => [...at(lat, lon), ft * 0.3048]);
/** Places on the edge of a bluff whose height is known: [lat, lon, metres, reach]. The satellite's 30 m eye rounds such edges off. */
const KNOWN = [[33.900469, 35.48006, 38, 60], // Lee Observatory (en.wikipedia.org/wiki/Lee_Observatory)
  [33.89, 35.4722, 45, 70]].map(([lat, lon, h, r]) => [...at(lat, lon), h, r]); // Raouche terrace, see below
let sand, port;
export const PATCHES = [
  { // The airport: levelled ground. Only the very wide shape of the measurement is kept, tilted so that the runway ends are right.
    grid(H, ctx) { const m = inside(ctx, ctx.shape(13271009, 'relation'), 5), { land, GW, GD } = ctx, a = new Float32Array(H.length), b = new Float32Array(H.length); for (let k = 0; k < H.length; k++) if (land[k] && m[k]) { a[k] = Math.max(2.5, H[k]); b[k] = 1; } const A = blur(a, GW, GD, 16), B = blur(b, GW, GD, 16), wide = (x, z) => { const k = Math.max(0, Math.min(GD - 1, Math.round((z - ctx.z0) / ctx.G))) * GW + Math.max(0, Math.min(GW - 1, Math.round((x - ctx.x0) / ctx.G))); return B[k] > 0.02 ? A[k] / B[k] : 3; };
      const off = RUNWAYS.map(([x, z, h]) => [x, z, h - wide(x, z)]); ctx.each((k, x, z) => { if (!m[k]) return; let s = 0, w = 1 / 1100 ** 2; for (const [px, pz, d] of off) { const u = 1 / ((x - px) ** 2 + (z - pz) ** 2 + 60 ** 2); s += u * d; w += u; } H[k] += m[k] * (Math.max(2.5, wide(x, z) + s / w) - H[k]); }); },
  },
  { // Raouche: the plateau ends in a rock face opposite Pigeon Rocks. The measurement blurs it into a slope, so the plateau is carried on to the edge.
    // Known: a terrace at 45 m 100 m east of the rock, 52 m on the cliff west of Rue Jinnah's top (Ras Beirut IV and I in Copeland and Wescombe's list, en.wikipedia.org/wiki/Ras_Beirut).
    grid(H, ctx) { const { dist, land, GW } = ctx, [, n] = at(33.8925, 35.47), [e, s] = at(33.8893, 35.4760), S = H.slice(); ctx.each((k, x, z) => { if (!land[k] || z < n - 60 || z > s + 60 || x > e || dist[k] > 9) return; const w = smooth((z - n + 60) / 90) * smooth((s + 60 - z) / 90); if (w > 0.3) cliff.add(k); let top = H[k]; for (let b = -6; b <= 6; b++) for (let a = 0; a <= 8; a++) if (land[k + b * GW + a]) top = Math.max(top, S[k + b * GW + a] - 0.2 * ctx.G * Math.hypot(a, b)); H[k] += w * (top - H[k]); }); },
  },
  { grid(H, ctx) { const S = H.slice(), { GW, G, x0, z0 } = ctx; for (const [x, z, h, r] of KNOWN) { const d = h - S[Math.round((z - z0) / G) * GW + Math.round((x - x0) / G)]; ctx.each((k, px, pz) => { const q = (px - x) ** 2 + (pz - z) ** 2; if (q < 9 * r * r) H[k] += d * Math.exp(-q / r / r); }); } } },
  { // Dalieh: a rock terrace about 15 m above the sea (Minet ed Dhalia, same list) that slopes down to the marina and drops to the water.
    grid(H, ctx) { const m = inside(ctx, ctx.shape(47582148, 'way'), 2); ctx.each((k) => { if (!m[k] || !ctx.land[k]) return; const d = ctx.dist[k] * ctx.G; cliff.add(k); H[k] = Math.max(H[k], m[k] * (6 + 9 * smooth((d - 12) / 70))); }); },
  },
  { // Sand runs into the water.
    grid(H, ctx) { sand = inside(ctx, [[12927174, 'relation'], [13270775, 'relation'], [13270778, 'relation'], [5037204, 'way'], [194484544, 'way'], [194484548, 'way'], [486030700, 'way'], [530888504, 'way']].flatMap(([i, t]) => ctx.shape(i, t)), 0); },
    at: (x, z, h, d, k) => sand[k] ? Math.min(h, 0.3 + 0.055 * d) : h,
  },
  { // The port is a quay: about 2.5 m above the water everywhere.
    grid(H, ctx) { port = inside(ctx, ctx.shape(12927915, 'relation'), 2); },
    at: (x, z, h, d, k) => port[k] ? h + (2.5 - h) * port[k] : h,
  },
  { // The new waterfront north of downtown is a levelled landfill; the satellite saw heaps on it.
    at: (x, z, h) => z < -700 && x > -520 && x < 760 ? Math.min(h, 3.2) : h,
  },
  { // The Beirut River: a walled channel through the city, dry most of the year. Its bed falls steadily to the sea, about 5 m under the streets beside it.
    last(H, ctx) { const { GW, GD, G, x0, z0, near, core } = ctx, S = blur(H, GW, GD, 3), m = inside(ctx, ctx.shape(8148126, 'relation'), 0), line = [26705216, 26705211, 480588602, 480587400, 26705197, 655014535, 480989960, 480991281, 26705195, 481059827].flatMap((id) => ctx.line(id)), pts = []; let low = 1e9;
      for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); for (let q = 0; q < n; q++) { const x = a[0] + (b[0] - a[0]) * q / n, z = a[1] + (b[1] - a[1]) * q / n, gi = Math.round((x - x0) / G), gj = Math.round((z - z0) / G); if (gi < 0 || gj < 0 || gi >= GW || gj >= GD) continue; low = Math.min(low, S[gj * GW + gi] - 4.5); pts.push([x, z, Math.max(-1.5, low), gi, gj]); } }
      const best = new Map(); for (const [x, z, y, gi, gj] of pts) for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const i = gi + a, j = gj + b, k = j * GW + i; if (i < 0 || j < 0 || i >= GW || j >= GD) continue; const d = Math.hypot(x0 + i * G - x, z0 + j * G - z); if ((m[k] || d < 9) && !(near[k] > 50 && d > 9) && !core[k] && (!best.has(k) || best.get(k)[0] > d)) best.set(k, [d, y]); }
      for (const [k, [, y]] of best) if (ctx.land[k]) H[k] = Math.min(H[k], y); },
  },
];
