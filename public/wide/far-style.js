// Which kind of house stands where, and in which colour. The near buildings and the far blocks both use it.
// Colours: read from 4 to 8 Mapillary street photos per district (the main tones of the walls, grouped by similarity; sky, trees and deep shade left out).
// Shares of each kind of house, how often a balcony is closed in and so on are judged by eye from the same photos. Districts without photos borrow from the nearest one that has.
import { hash } from '../world.js';
import { LOOKS } from '../places/beirut.js';

/** All wall paints. The first three double as the whites of newer buildings (the far view picks them by number). */
export const PAINT = ['#e4e0d2', '#dcd8cb', '#d5d3c0', '#c9c6b8', '#b7b3a6', '#a19d92', '#908c82', '#dedab8', '#beb89d', '#aba592', '#e8dcc0', '#d6c6a4', '#ccba96', '#c0a988', '#d9b070', '#cf9d62', '#e2c088', '#d2ab94', '#dcbba6', '#b0917a', '#9c7a66', '#a9b3a0', '#aab6ba', '#d0c8b7', '#958878', '#7d7368', '#c9b59b', '#b98259'];
/** Paint number -> weight. */
const DISTRICTS = {
  hamra: { at: [[-2080, -20], [-1400, -150], [-2900, 300]], paint: { 0: 2, 2: 3, 3: 4, 4: 4, 5: 3, 6: 2, 7: 2, 11: 2, 23: 2, 19: 1, 20: 1, 18: 1 }, mix: { 'concrete-balconies': 0.58, 'modern-white': 0.27, 'modern-glass': 0.06, 'ottoman-old': 0.06, 'solidere-stone': 0.03 }, sun: 0.42, shut: 0.06, cloth: 0.12, ac: 0.16, cable: 0.35, wear: 0.7, band: ['#8f8a80', '#96665a', '#dcd8cb', '#c9c6b8', '#6d6a64'] },
  verdun: { at: [[-1990, 1150], [-3000, 1200]], paint: { 0: 3, 10: 5, 11: 2, 26: 5, 27: 3, 24: 1 }, mix: { 'concrete-balconies': 0.6, 'modern-white': 0.18, 'modern-glass': 0.1, 'solidere-stone': 0.12 }, sun: 0.14, faces: ['ribbon', 'fins'], shut: 0, cloth: 0.04, closed: 0.5, ac: 0.06, cable: 0.05, wear: 0.35, rust: 0.05, banded: 0.9, band: ['#f0ede3', '#f0ede3', '#ebe5d6', '#7a5a45'] },
  elias: { at: [[-1200, 1257], [-700, 600]], paint: { 2: 2, 3: 4, 4: 5, 5: 5, 6: 3, 7: 1, 24: 2, 17: 1 }, mix: { 'concrete-balconies': 0.88, 'modern-white': 0.05, 'ottoman-old': 0.07 }, sun: 0.4, faces: ['crate', 'louvre', 'louvre', 'fins'], shut: 0.12, cloth: 0.24, ac: 0.18, cable: 0.55, wear: 1.15, rust: 0.4, band: ['#c9c6b8', '#dcd8cb', '#a19d92', '#8f8a80'] },
  tariq: { at: [[-924, 2370], [-650, 1750], [-1500, 3000]], paint: { 0: 2, 7: 1, 10: 5, 11: 4, 12: 3, 8: 2, 23: 3, 4: 1, 14: 1, 18: 1 }, mix: { 'concrete-balconies': 0.9, 'modern-white': 0.05, town: 0.05 }, sun: 0.1, shut: 0.12, cloth: 0.36, ac: 0.24, cable: 0.8, wear: 1, band: ['#d0c8b7', '#b98a70', '#e4e0d2', '#cf9d62'] },
  gemmayzeh: { at: [[900, 60], [1300, -20]], paint: { 7: 3, 8: 2, 10: 3, 11: 2, 14: 2, 16: 2, 17: 2, 18: 2, 0: 1, 21: 1 }, mix: { 'concrete-balconies': 0.42, 'ottoman-old': 0.33, 'solidere-stone': 0.13, 'modern-white': 0.1, 'modern-glass': 0.02 }, sun: 0.12, shut: 0.75, cloth: 0.2, ac: 0.12, cable: 0.7, wear: 0.9, band: ['#dcd8cb', '#b98a70', '#c0a988'] },
  mikhael: { at: [[1894, -190], [2350, 250]], paint: { 7: 4, 8: 4, 9: 2, 10: 2, 11: 2, 13: 2, 19: 2, 20: 2, 17: 1, 21: 1, 22: 1, 14: 1 }, mix: { 'concrete-balconies': 0.62, 'ottoman-old': 0.24, 'solidere-stone': 0.08, 'modern-white': 0.06 }, sun: 0.1, shut: 0.6, cloth: 0.3, ac: 0.2, cable: 0.85, wear: 1.1, band: ['#beb89d', '#a68570', '#dedab8', '#8f8877'] },
  sassine: { at: [[1294, 924], [1500, 1300], [1100, 600]], paint: { 24: 6, 25: 4, 26: 4, 0: 3, 5: 1, 19: 1 }, mix: { 'concrete-balconies': 0.76, 'modern-white': 0.1, 'modern-glass': 0.12, 'ottoman-old': 0.02 }, sun: 0.42, faces: ['punch', 'punch', 'ribbon'], shut: 0.05, cloth: 0.12, ac: 0.14, cable: 0.35, wear: 0.75, rust: 0.12, banded: 0.4, band: ['#dcd8cb', '#6e655b', '#c9b59b'] },
  achrafieh: { at: [[700, 1100], [500, 700]], paint: { 0: 3, 1: 2, 2: 2, 3: 2, 7: 2, 10: 3, 11: 3, 13: 1, 16: 1, 18: 2, 17: 1, 21: 1 }, mix: { 'concrete-balconies': 0.66, 'modern-white': 0.19, 'ottoman-old': 0.1, 'modern-glass': 0.03, 'solidere-stone': 0.02 }, sun: 0.18, shut: 0.35, cloth: 0.18, ac: 0.14, cable: 0.45, wear: 0.7, band: ['#dcd8cb', '#c0a988', '#b98a70'] },
  badaro: { at: [[1016, 2092], [1300, 2700]], paint: { 0: 4, 1: 3, 10: 3, 11: 2, 12: 1, 13: 2, 5: 2, 14: 1, 23: 2, 18: 1 }, mix: { 'concrete-balconies': 0.72, 'modern-white': 0.2, 'solidere-stone': 0.05, 'modern-glass': 0.03 }, sun: 0.36, shut: 0.1, cloth: 0.16, ac: 0.16, cable: 0.3, wear: 0.6, band: ['#8c705a', '#8c705a', '#9b7d62', '#edecde'] },
  bourj: { at: [[3140, 200], [3300, 1100], [2900, -300]], paint: { 14: 4, 15: 3, 16: 4, 18: 3, 17: 3, 19: 1, 0: 3, 10: 3, 12: 2, 8: 1, 21: 1 }, mix: { 'concrete-balconies': 0.88, town: 0.08, 'modern-white': 0.04 }, sun: 0.2, shut: 0.2, cloth: 0.42, ac: 0.3, cable: 1, wear: 1.05, band: ['#d2ab94', '#e4e0d2', '#b98a70', '#d2ab94'] },
  south: { at: [[-200, 4500], [-1800, 5000], [900, 4000], [0, 7500]], paint: { 10: 4, 11: 4, 12: 3, 4: 3, 5: 2, 3: 2, 13: 2, 14: 1, 18: 1, 23: 3 }, mix: { 'concrete-balconies': 0.86, town: 0.1, 'modern-white': 0.04 }, sun: 0.06, shut: 0.1, cloth: 0.38, ac: 0.24, cable: 0.9, wear: 1.05, band: ['#c9c6b8', '#c0a988', '#b98a70'] },
  hills: { at: [[3000, 3300], [2800, 5200], [3600, 2300]], paint: { 0: 3, 10: 3, 11: 3, 3: 2, 7: 2, 13: 1, 16: 1, 23: 2 }, mix: { 'concrete-balconies': 0.8, 'modern-white': 0.12, town: 0.08 }, sun: 0.12, shut: 0.1, cloth: 0.2, ac: 0.16, cable: 0.4, wear: 0.7, band: ['#dcd8cb', '#c0a988'] },
};
for (const d of Object.values(DISTRICTS)) { d.list = Object.entries(d.paint); d.sum = d.list.reduce((a, q) => a + q[1], 0); d.styles = Object.entries(d.mix); }
const SEEDS = Object.values(DISTRICTS).flatMap((d) => d.at.map(([x, z]) => ({ d, x, z })));
/** The district of a spot. `r` (0..1) blurs the borders, so that no street changes its face at a line. */
export function district(x, z, r = 0.5) { const u = x + (r - 0.5) * 260, v = z + ((r * 7.13) % 1 - 0.5) * 260; let best = SEEDS[0], bd = Infinity; for (const s of SEEDS) { const q = (s.x - u) ** 2 + (s.z - v) ** 2; if (q < bd) { bd = q; best = s; } } return best.d; }

/** Number of the paint for a house at x, z; r is hash(id + 57). */
export function paintOf(r, x = 1294, z = 924) { const d = district(x, z, (r * 31.7) % 1); let t = r * d.sum; for (const [k, w] of d.list) if ((t -= w) <= 0) return +k; return +d.list[0][0]; }
export function styleOf(id, x, z, h, area) {
  const r = hash(id + 41); if (h > 48) return r < 0.2 ? 'modern-glass' : r < 0.55 ? 'modern-white' : 'concrete-balconies';
  const mix = district(x, z, hash(id + 43)).styles.filter(([k]) => (k !== 'ottoman-old' || (area < 420 && h < 17)) && (k !== 'modern-glass' || h > 18) && (k !== 'solidere-stone' || h < 32)); let t = r * mix.reduce((a, q) => a + q[1], 0); for (const [k, v] of mix) if ((t -= v) <= 0) return k; return mix[0][0];
}
const OLD = ['#dfcfa8', '#d9b98c', '#cfa07e', '#e2d3b4', '#c9b98f', '#d6b8a4', '#c8bfa6'], before = new Map();
/** Tells the grammar what to build, and returns what buildings-life.js needs to know. Looks taken from photos, places of worship and building sites keep theirs; nothing else becomes a ruin by chance. */
export function dress(b) {
  const [x, z] = b.pts[0], r = hash(b.id % 1e6 + 43), d = district(x, z, hash(b.id + 43)), known = LOOKS[b.id], life = b.life = { d, r, plain: !!(b.stone || b.kind === 'construction' || known?.style) }; if (b.stone || b.kind === 'construction' || known?.style) return;
  const id = b.id % 32749 /* the far view knows no more of the number: with the full one a house would change its colour when its square loads */, style = life.style = styleOf(id, x, z, b.h, b.area), look = { ...known, style }; if (!before.has(b.id)) before.set(b.id, known);
  if (!b.colour && !look.colour) look.colour = style === 'modern-white' ? PAINT[id % 3] : style === 'solidere-stone' ? ['#c9ab78', '#cdb68a'][id % 2] : style === 'ottoman-old' ? OLD[Math.floor(r * OLD.length)] : /concrete|town/.test(style) ? PAINT[paintOf(hash(id + 57), x, z)] : undefined;
  // The sunshade fronts of the 1950s to 70s: no balconies, but fins, ribbons and screens before the windows.
  if (/concrete|modern-white/.test(style) && b.h > 12 && b.h < 48 && hash(b.id % 1e6 + 61) < d.sun) { const f = d.faces || ['fins', 'ribbon', 'fins', 'crate']; life.face = f[Math.floor(hash(b.id % 1e6 + 67) * f.length)]; look.balconies = false; }
  LOOKS[b.id] = look;
}
/** Forgets a house whose square has gone, so that nothing grows on a long drive. */
export function undress(b) { if (!before.has(b.id)) return; const was = before.get(b.id); if (was) LOOKS[b.id] = was; else delete LOOKS[b.id]; before.delete(b.id); }
