// What is Beirut's alone when its map is baked: known heights, how many floors each quarter has, the hills behind the flat hand-made downtown, and the ground that the measurements get wrong.
import { at, inside } from '../patches.mjs';
import { byTown } from '../heights.mjs';
import { blur, smooth } from '../terrain.mjs';
import { CITIES } from '../../../public/cities/index.js';
const CORE = CITIES.beirut.core;

/** Heights in metres of buildings the map leaves out or has wrong, by OpenStreetMap id. Only put a number here that has a source or was counted on a photo.
 *  Nearly all of Beirut's well-known towers already carry a height in the map, equal to the list at en.wikipedia.org/wiki/List_of_tallest_buildings_in_Lebanon. */
export const heights = {
  476186221: 163.6, // Les Domes de Sursock: skyscrapercenter.com/city/beirut/buildings
  478837911: 106, // Rizk Tower, 27 floors: Wikipedia's list; 126 on the map does not fit 27 floors
  533227632: 104, // Achrafieh Heights, 27 floors: skyscrapercenter.com/building/achrafieh-heights/24133
  483074286: 113, // 3Beirut tower 1, 33 floors: skyscrapercenter.com/building/3beirut-tower-1/31571
  633016577: 25, // the old lighthouse: gpsmycity.com/attractions/old-lighthouse-31068.html
  57732424: 140, // Murr Tower: skyscrapercenter.com (the map says 157)
  39742276: 73, 296913402: 23, 1015152746: 23, // Gefinor Centre: a tower of 20 storeys among blocks of 6
  631766610: 5, 631766611: 5, 631766612: 5, 631766615: 5, // Zaitunay Bay restaurants: one storey below the Corniche, street photos of 2019 show masts over a hedge and no buildings
  // Not measured: guesses kept low, because a guessed tower would hide something everybody knows.
  548157846: 14, 548157848: 14, 548157844: 14, 548157837: 14, // beside the old lighthouse
  548388157: 7, 548388156: 7, 885825884: 7, // beside the Ferris wheel
  885825897: 6, // alone on the bare Dalieh headland, which is known for being open
  795769748: 9, // the low wing in front of the Electricite du Liban tower, estimated from a street photo
  481070317: 5, // the old station's train shed
  875873112: 3.2, 875873113: 3.2, 875873114: 3.2, 875873115: 3.2, 875873116: 3.2, 875873117: 3.2, 875873118: 3.2, // cabins of the bathing club
};
/** The colours and shapes of the game were tuned while corrected heights still counted as guesses. */
export const heightsStayGuesses = true;
/** Street names as the map writes them: Arabic or French. */
export const plainNames = true;
/** Doubles and loose pieces were looked at by hand here. */
export const asMapped = true;

// Usual number of floors by part of town: [name, x, z, from, to, share of towers, tower from, tower to]. A building takes the values of the nearest centre.
// These are the character of a district, not measurements: they follow the few buildings with mapped floors, what is known of each quarter and its age.
export const TOWN = [
  ['Hamra', -2216, -20, 7, 10, 0.03, 12, 17], ['Koraytem', -2622, 483, 7, 11, 0.09, 13, 20], ['Manara', -3050, 0, 7, 11, 0.1, 13, 21], ['Raouche', -2934, 879, 8, 12, 0.16, 14, 24], ['Bliss', -2450, -350, 6, 10, 0.03, 12, 16], ['AUB', -2226, -640, 3, 5, 0, 0, 0],
  ['Clemenceau', -1579, -307, 6, 10, 0.08, 13, 21], ['Ain Mreisseh', -1534, -574, 6, 11, 0.12, 14, 24], ['Sanayeh', -1488, 378, 7, 10, 0.05, 13, 19], ['Qantari', -1100, -200, 5, 10, 0.12, 15, 26], ['Zarif', -1053, 238, 6, 9, 0.03, 12, 16], ['Snoubra', -2117, 431, 7, 11, 0.06, 13, 20],
  ['Verdun', -2100, 1000, 8, 12, 0.16, 14, 24], ['Aicha Bakkar', -1700, 598, 7, 10, 0.03, 12, 16], ['Tallet Khayat', -1762, 1465, 8, 12, 0.12, 14, 21], ['Unesco', -2240, 1826, 8, 12, 0.12, 14, 23], ['Mar Elias', -1434, 1250, 7, 10, 0.05, 12, 17], ['Wata', -1133, 1762, 6, 9, 0.02, 12, 15], ['Musaytbeh', -836, 1008, 6, 9, 0.03, 12, 16], ['Zokak el Blat', -790, 300, 4, 8, 0.03, 12, 18],
  ['Basta', -200, 1000, 5, 8, 0.01, 11, 14], ['Burj Abi Haidar', -580, 1375, 6, 9, 0.02, 11, 15], ['Mazraa', -300, 1800, 7, 10, 0.03, 12, 17], ['Ras el Nabaa', 294, 1490, 6, 9, 0.02, 12, 15], ['Tariq el Jdideh', -200, 2500, 7, 10, 0.02, 12, 15], ['Sabra', -650, 2900, 3, 6, 0, 0, 0], ['Shatila', -500, 3500, 3, 6, 0, 0, 0],
  ['Monot', 300, 760, 4, 7, 0.05, 14, 22], ['Sodeco', 650, 900, 5, 9, 0.12, 14, 24], ['Sursock', 1000, 270, 4, 8, 0.1, 14, 24], ['Gemmayzeh', 700, -90, 3, 6, 0.01, 11, 15], ['Mar Mikhael', 1771, -174, 3, 6, 0.02, 12, 18], ['Sassine', 1373, 889, 6, 10, 0.15, 14, 25], ['Rmeil', 1575, 300, 5, 8, 0.04, 12, 18], ['Geitawi', 2191, 200, 4, 7, 0.02, 12, 16], ['Syoufi', 1915, 1094, 6, 9, 0.08, 13, 20], ['Nasra', 750, 1350, 6, 9, 0.06, 13, 20], ['Adlieh', 1300, 1900, 5, 9, 0.05, 13, 22], ['Badaro', 928, 2300, 6, 9, 0.05, 12, 17], ['Karantina', 2300, -650, 1, 3, 0, 0, 0], ['Port', 1400, -700, 1, 3, 0, 0, 0],
  ['Bourj Hammoud', 3050, 716, 4, 6, 0.01, 9, 12], ['Nabaa', 3300, 1100, 4, 6, 0.01, 8, 10], ['Dora', 4050, 200, 5, 8, 0.04, 11, 15], ['Sin el Fil', 2928, 1942, 6, 9, 0.05, 12, 17], ['Dekwaneh', 3756, 1658, 6, 9, 0.02, 11, 15], ['Horsh Tabet', 2850, 2800, 6, 9, 0.08, 13, 20], ['Tall al Zaatar', 3988, 2955, 5, 8, 0.01, 10, 13], ['Bauchrieh works', 4150, 1000, 3, 6, 0, 0, 0],
  ['Furn el Chebbak', 1505, 2700, 6, 9, 0.03, 11, 15], ['Chiyah', 1107, 3349, 6, 9, 0.02, 11, 13], ['Ghobeiry', 150, 3900, 7, 10, 0.02, 11, 13], ['Haret Hreik', 443, 4798, 8, 10, 0.02, 11, 13], ['Burj el Brajneh', -200, 5900, 6, 9, 0.01, 10, 12], ['the camp', -650, 5500, 2, 5, 0, 0, 0], ['Mreijeh', 900, 6000, 7, 10, 0.01, 11, 12], ['Laylaki', 619, 6951, 7, 10, 0.01, 11, 12], ['Hay el Sullom', 489, 8111, 5, 8, 0, 0, 0], ['Hadath', 2300, 6500, 5, 8, 0.02, 9, 11],
  ['Jnah', -2034, 3000, 7, 11, 0.12, 12, 18], ['Bir Hassan', -1539, 3795, 7, 10, 0.06, 12, 16], ['Jnah shore', -2150, 4100, 2, 4, 0, 0, 0], ['Ouzai', -2050, 5100, 2, 4, 0, 0, 0], ['Ouzai south', -1950, 6100, 2, 4, 0, 0, 0], ['airport', -1500, 7200, 1, 3, 0, 0, 0], ['airport south', -1300, 9000, 1, 3, 0, 0, 0],
  ['Hazmieh', 2901, 4586, 4, 7, 0.04, 9, 13], ['Baabda', 3564, 6874, 3, 6, 0, 0, 0], ['Yarze', 4139, 5500, 2, 4, 0, 0, 0], ['Choueifat', 937, 9200, 3, 6, 0, 0, 0], ['Choueifat works', -100, 9300, 2, 5, 0, 0, 0], ['Kfarshima', 2730, 9084, 3, 6, 0, 0, 0], ['Bsaba', 3600, 9500, 2, 4, 0, 0, 0],
];
/** Hardly any height is mapped. Beirut is a city of apartment blocks, so the floors follow the part of town and the footprint. */
export const guess = byTown(TOWN);

/** Areas the map has wrong: they count as nothing. */
export const skip = new Set([1381450907 /* scrub that covers whole quarters */, 5466662 /* the whole city, tagged as a harbour by mistake */]);

// The open sea lies to the west and north, beyond the edge of the map too.
export const beyond = (dx, dz) => dx < 0 || dz < 0;
// Pigeon Rocks have a coastline of their own, but they are built by hand (landmarks/raouche-rocks.js) and stand in open water, or no light would fall through the arch.
export const openWater = [7041296];

/** How much of a roof's height the satellite measured. The map's own noise allows anything from 0.3 to 0.6; the known heights in the report fit 0.5. */
export const roofShare = 0.5;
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

// Heights of the runway ends in feet, from the published runway data (skyvector.com/airport/OLBA; 03/21 also sprinkle.com). [lat, lon, feet]
const RUNWAYS = [[33.7972398, 35.4801414, 47], [33.8277781, 35.5037826, 49], [33.8410534, 35.4786342, 12], [33.8093625, 35.4874387, 48], [33.838354, 35.4869918, 85], [33.8092884, 35.4888587, 36]].map(([lat, lon, ft]) => [...at(lat, lon), ft * 0.3048]);
/** Places on the edge of a bluff whose height is known: [lat, lon, metres, reach]. The satellite's 30 m eye rounds such edges off. */
const KNOWN = [[33.900469, 35.48006, 38, 60], // Lee Observatory (en.wikipedia.org/wiki/Lee_Observatory)
  [33.89, 35.4722, 45, 70]].map(([lat, lon, h, r]) => [...at(lat, lon), h, r]); // Raouche terrace, see below
let sand, port;
export const patches = [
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
