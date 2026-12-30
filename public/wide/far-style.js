// Which kind of house stands where, and in which colour. The near buildings and the far blocks both use it.
// The districts with their paints and shares are the city's: public/cities/<id>/look.js.
import { hash } from '../world.js';
import { look } from '../cities/gulf.js';

/** All wall paints. The first three double as the whites of newer buildings (the far view picks them by number). */
export const PAINT = ['#e4e0d2', '#dcd8cb', '#d5d3c0', '#c9c6b8', '#b7b3a6', '#a19d92', '#908c82', '#dedab8', '#beb89d', '#aba592', '#e8dcc0', '#d6c6a4', '#ccba96', '#c0a988', '#d9b070', '#cf9d62', '#e2c088', '#d2ab94', '#dcbba6', '#b0917a', '#9c7a66', '#a9b3a0', '#aab6ba', '#d0c8b7', '#958878', '#7d7368', '#c9b59b', '#b98259'];
/** What the present city says (cities/<id>/look.js), made ready to be asked a hundred thousand times. */
let own = null, seeds = [], from = null, tall = new Map(); // tall: high houses with a look of their own, by the end of the map id, which is all the far view knows
function town() {
  const k = look(); if (from === k) return k; from = k; own = Object.values(k.districts); for (const d of own) { d.list = Object.entries(d.paint || {}); d.sum = d.list.reduce((a, q) => a + q[1], 0); d.styles = Object.entries(d.mix); }
  tall = new Map(); if (k.styles) for (const id in k.houses) tall.set(id % 32749, { ...k.houses[id] });
  seeds = own.flatMap((d) => d.at.map(([x, z]) => ({ d, x, z }))); return k;
}
/** The district of a spot. `r` (0..1) blurs the borders, so that no street changes its face at a line. */
export function district(x, z, r = 0.5) { town(); const u = x + (r - 0.5) * 260, v = z + ((r * 7.13) % 1 - 0.5) * 260; let best = seeds[0], bd = Infinity; for (const s of seeds) { const q = (s.x - u) ** 2 + (s.z - v) ** 2; if (q < bd) { bd = q; best = s; } } return best.d; }

const rgb = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, close = new Map();
/** The far view only knows the paints of PAINT: the nearest one to any other colour. */
const nearest = (c) => { if (close.has(c)) return close.get(c); const a = rgb(c); let best = 0, bd = Infinity; PAINT.forEach((q, i) => { const b = rgb(q), d = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2; if (d < bd) { bd = d; best = i; } }); close.set(c, best); return best; };
function pick(r, x, z) { const d = district(x, z, (r * 31.7) % 1); let t = r * d.sum; for (const [k, w] of d.list) if ((t -= w) <= 0) return k; return d.list[0]?.[0] ?? '0'; }
/** Number of the paint for a house at x, z; r is hash(id + 57). */
export function paintOf(r, x = 1294, z = 924) { const k = pick(r, x, z); return k[0] === '#' ? nearest(k) : +k; }
/** The number of the paint `look.houses` gives a tower, if it does. */
export const ownPaint = (id, h) => { const c = town() && h > 40 && tall.get(id)?.colour; return c ? nearest(c) : undefined; };
/** The city's own kind of house for this spot and size. */
function kindOf(id, x, z, h, area) {
  const k = town(), r = hash(id + 41), S = k.styles || {}; if (k.high && h > 48) return k.high.find(([to]) => r < to)?.[1] || k.high.at(-1)[1];
  const mix = district(x, z, hash(id + 43)).styles.filter(([n]) => { const s = S[n]; if (s) return h >= (s.high?.[0] ?? 0) && h < (s.high?.[1] ?? 1e4) && area >= (s.area?.[0] ?? 0) && area < (s.area?.[1] ?? 1e9); return (n !== 'ottoman-old' || (area < 420 && h < 17)) && (n !== 'modern-glass' || h > 18) && (n !== 'solidere-stone' || h < 32); });
  if (!mix.length) return (k.else || []).find(([to]) => h < to)?.[1] || 'concrete-balconies'; let t = r * mix.reduce((a, q) => a + q[1], 0); for (const [n, v] of mix) if ((t -= v) <= 0) return n; return mix[0][0];
}
/** The same in the words of the far view (far.js): it draws glass, white, old stone and painted houses. */
export function styleOf(id, x, z, h, area) { const n = (town(), h > 40 && tall.get(id)?.style) || kindOf(id, x, z, h, area), s = look().styles?.[n]; return s ? (s.far === 'glass' ? 'modern-glass' : s.far === 'white' ? 'modern-white' : 'concrete-balconies') : n; }
const before = new Map();
/** Tells the grammar what to build, and returns what buildings-life.js needs to know. Looks taken from photos, places of worship and building sites keep theirs; nothing else becomes a ruin by chance. */
export function dress(b) {
  const k = town(), LOOKS = k.houses, [x, z] = b.pts[0], r = hash(b.id % 1e6 + 43), d = district(x, z, hash(b.id + 43)), known = LOOKS[b.id], S = k.styles || {}, life = b.life = { d, r, plain: !!(b.stone || b.kind === 'construction' || known?.style) }; if (b.stone || b.kind === 'construction' || (known?.style && !S[known.style])) return;
  const id = b.id % 32749 /* the far view knows no more of the number: with the full one a house would change its colour when its square loads */, high = k.styles ? (b.parts || []).reduce((m, q) => Math.max(m, q.h), b.h) : b.h /* a tower drawn in parts: the parts wear the style of the whole */, style = life.style = known?.style || kindOf(id, x, z, high, b.area), look = { ...known, style }; if (!before.has(b.id)) before.set(b.id, known);
  if (S[style]) { // drawn by buildings-gulf.js, which adds its own wear and machines
    life.plain = true; if (S[style].wear !== undefined) life.d = { ...d, wear: S[style].wear }; if (!look.colour) { const own = S[style].cols; look.colour = b.colour && !S[style].tinted ? b.colour : own && (S[style].tinted || !d.list.length) ? own[Math.floor(hash(id + 57) * own.length)] : paint(pick(hash(id + 57), x, z)); } LOOKS[b.id] = look; return;
  }
  if (!b.colour && !look.colour) look.colour = style === 'modern-white' ? PAINT[id % 3] : style === 'solidere-stone' ? ['#c9ab78', '#cdb68a'][id % 2] : style === 'ottoman-old' ? k.old[Math.floor(r * k.old.length)] : /concrete|town/.test(style) ? paint(pick(hash(id + 57), x, z)) : undefined;
  // The sunshade fronts of the 1950s to 70s: no balconies, but fins, ribbons and screens before the windows.
  if (/concrete|modern-white/.test(style) && b.h > 12 && b.h < 48 && hash(b.id % 1e6 + 61) < d.sun) { const f = d.faces || ['fins', 'ribbon', 'fins', 'crate']; life.face = f[Math.floor(hash(b.id % 1e6 + 67) * f.length)]; look.balconies = false; }
  LOOKS[b.id] = look;
}
const paint = (k) => (k[0] === '#' ? k : PAINT[+k]);
/** Forgets a house whose square has gone, so that nothing grows on a long drive. */
export function undress(b) { if (!before.has(b.id)) return; const LOOKS = town().houses, was = before.get(b.id); if (was) LOOKS[b.id] = was; else delete LOOKS[b.id]; before.delete(b.id); }
