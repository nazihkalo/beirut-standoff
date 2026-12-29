// Which kind of house stands where. Shares and colours are judged by eye from street photos: painted concrete with balconies nearly everywhere,
// cut stone and old houses with triple arches mainly in Gemmayzeh and Mar Mikhael. The near buildings and the far blocks both use it.
import { hash } from '../world.js';
import { LOOKS } from '../places/beirut.js';

/** Painted concrete and render: whites, greys, beiges, then the less common pinks, ochres, greens and blues. */
export const PAINT = ['#dcd8cd', '#e3dfd6', '#cfc8b9', '#d6ccb6', '#c9bda2', '#b5b2aa', '#a19f98', '#c2beb4', '#cbb796', '#d2ab9a', '#dcbfb0', '#cda86c', '#bd9560', '#b6bca6', '#b2bcc1', '#a48d76'];
const LIKELY = [0, 0, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 5, 5, 6, 7, 7, 8, 8, 9, 10, 11, 12, 13, 14, 15];
export const paintOf = (r) => LIKELY[Math.floor(r * LIKELY.length)];
const zone = (x, z) => (x > 650 && x < 2350 && z > -550 && z < 330 ? 'gemmayzeh' : x > 2600 ? 'east' : z > 1750 ? 'south' : x < -650 ? 'west' : 'achrafieh');
const MIX = {
  gemmayzeh: [['concrete-balconies', 0.38], ['ottoman-old', 0.27], ['solidere-stone', 0.2], ['modern-white', 0.12], ['modern-glass', 0.03]],
  achrafieh: [['concrete-balconies', 0.6], ['modern-white', 0.2], ['ottoman-old', 0.12], ['modern-glass', 0.05], ['solidere-stone', 0.03]],
  west: [['concrete-balconies', 0.74], ['modern-white', 0.15], ['ottoman-old', 0.05], ['modern-glass', 0.05], ['solidere-stone', 0.01]],
  south: [['concrete-balconies', 0.84], ['modern-white', 0.09], ['town', 0.06], ['modern-glass', 0.01]],
  east: [['concrete-balconies', 0.85], ['town', 0.1], ['modern-white', 0.05]],
};
export function styleOf(id, x, z, h, area) {
  const r = hash(id + 41); if (h > 48) return r < 0.25 ? 'modern-glass' : r < 0.65 ? 'modern-white' : 'concrete-balconies';
  const mix = MIX[zone(x, z)].filter(([k]) => (k !== 'ottoman-old' || (area < 420 && h < 17)) && (k !== 'modern-glass' || h > 18) && (k !== 'solidere-stone' || h < 32)); let t = r * mix.reduce((a, q) => a + q[1], 0); for (const [k, v] of mix) if ((t -= v) <= 0) return k; return mix[0][0];
}
/** Tells the grammar what to build. Looks taken from photos, places of worship and building sites keep theirs; nothing else becomes a ruin by chance. */
export function dress(b) {
  if (b.stone || b.kind === 'construction' || LOOKS[b.id]?.style) return; const [x, z] = b.pts[0], style = styleOf(b.id, x, z, b.h, b.area), look = { ...LOOKS[b.id], style };
  if (!b.colour && !look.colour && /concrete|town/.test(style)) look.colour = PAINT[paintOf(hash(b.id + 57))]; LOOKS[b.id] = look;
}
