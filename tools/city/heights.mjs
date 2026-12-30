// How high a building is that the map gives no height for. The numbers of each city are in cities/<id>.mjs: `heights` for what is known, `guess` for the rest.
import { hash } from '../../public/world.js';

/** The part of town a point belongs to. The border wanders by some 50 m from house to house, so that no line shows. */
export function district(TOWN, x, z, id = 0) { const px = x + (hash(id + 3) - 0.5) * 100, pz = z + (hash(id + 7) - 0.5) * 100; let best = null, d = Infinity; for (const t of TOWN) { const q = (t[1] - px) ** 2 + (t[2] - pz) ** 2; if (q < d) { d = q; best = t; } } return best; }

/** A guess(tags, area, id, at) for a city whose floors follow the part of town and the footprint. TOWN: [name, x, z, from, to, share of towers, tower from, tower to], floors. A building takes the values of the nearest centre.
 *  An outline that only the satellite saw (tags.added) never becomes a tower: the map would hardly have missed one. */
export const byTown = (TOWN, { house = [1, 3], storey = 3.15, light = null } = {}) => function guess(t, area, id, [x, z]) {
  if (light?.test(t.building) || light?.test(t.amenity) || light?.test(t.man_made)) return 4 + hash(id); // tents, pavilions, technical rooms
  if (light && (t.building === 'parking' || t.amenity === 'parking')) return Math.min(5, Math.max(2, Math.round(area / 1500))) * 3.2; if (light && /^(train_station|transportation)$/.test(t.building)) return 14;
  const r = hash(id), r2 = hash(id + 11), r5 = hash(id + 5), k = t.building, [, , , lo, hi, share, tlo, thi] = district(TOWN, x, z, id), between = (a, b, q) => a + Math.floor(q * (b - a + 1)), low = hi <= 4;
  if (/^(garage|garages|shed|roof|carport|hut|kiosk|greenhouse|guardhouse)$/.test(k)) return 3; if (/^(industrial|warehouse|hangar)$/.test(k)) return 6 + r * 4;
  if (/^(mosque|church|cathedral|basilica|chapel)$/.test(k) || /^(place_of_worship)$/.test(t.amenity)) return 8 + Math.min(9, Math.sqrt(area) * 0.22); if (/^(grandstand|sports_hall)$/.test(k)) return 9 + r * 3;
  if (/^(school|kindergarten)$/.test(k) || t.amenity === 'school') return between(3, 5, r) * 3.5 + 1; if (/^(hospital|university)$/.test(k) || t.amenity === 'hospital') return (area < 120 ? between(1, 3, r) : between(4, 7, r)) * 3.6 + 1; if (/^(house|detached|villa)$/.test(k)) return between(...house, r) * 3.2 + 1;
  if (area < 40) return 3.2; if (area < 90) return Math.min(between(1, 3, r), hi) * 3.1 + 1; // sheds, guard rooms, the last old houses
  if (low && area > 500) return 5.5 + r * 4.5; // halls and workshops
  if (area > 4000) return (hi >= 7 ? 9 : 6) + r * 8; if (area > 1800) return between(Math.min(3, lo), Math.max(3, lo), r) * 3.4 + 1.5; // malls, depots, offices
  if (share && !t.added && area > 280 && area < 1500 && r2 < share * 1.4) return between(tlo, thi, r5) * 3.3 + 3;
  let f = between(lo, hi, r); if (area < 160) f = Math.max(2, f - (hi > 6 ? 3 : 1)); return f * storey + 1.6;
};
