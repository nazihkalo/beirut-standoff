/** Heights in metres of buildings the map leaves out or has wrong, by OpenStreetMap id. Only put a number here that has a source or was counted on a photo.
 *  Nearly all of Beirut's well-known towers already carry a height in the map, equal to the list at en.wikipedia.org/wiki/List_of_tallest_buildings_in_Lebanon. */
export const HEIGHTS = {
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
import { hash } from '../../public/world.js';

// Usual number of floors by part of town: [name, x, z, from, to, share of towers, tower from, tower to]. A building takes the values of the nearest centre.
// These are the character of a district, not measurements: they follow the few buildings with mapped floors, what is known of each quarter and its age.
const TOWN = [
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
/** The part of town a point belongs to. The border wanders by some 50 m from house to house, so that no line shows. */
export function district(x, z, id = 0) { const px = x + (hash(id + 3) - 0.5) * 100, pz = z + (hash(id + 7) - 0.5) * 100; let best = null, d = Infinity; for (const t of TOWN) { const q = (t[1] - px) ** 2 + (t[2] - pz) ** 2; if (q < d) { d = q; best = t; } } return best; }

/** Hardly any height is mapped. Beirut is a city of apartment blocks, so the floors follow the part of town and the footprint. */
export function guess(t, area, id, [x, z]) {
  const r = hash(id), r2 = hash(id + 11), r5 = hash(id + 5), k = t.building, [, , , lo, hi, share, tlo, thi] = district(x, z, id), between = (a, b, q) => a + Math.floor(q * (b - a + 1)), low = hi <= 4;
  if (/^(garage|garages|shed|roof|carport|hut|kiosk|greenhouse|guardhouse)$/.test(k)) return 3; if (/^(industrial|warehouse|hangar)$/.test(k)) return 6 + r * 4;
  if (/^(mosque|church|cathedral|basilica|chapel)$/.test(k) || /^(place_of_worship)$/.test(t.amenity)) return 8 + Math.min(9, Math.sqrt(area) * 0.22); if (/^(grandstand|sports_hall)$/.test(k)) return 9 + r * 3;
  if (/^(school|kindergarten)$/.test(k) || t.amenity === 'school') return between(3, 5, r) * 3.5 + 1; if (/^(hospital|university)$/.test(k) || t.amenity === 'hospital') return (area < 120 ? between(1, 3, r) : between(4, 7, r)) * 3.6 + 1; if (/^(house|detached|villa)$/.test(k)) return between(1, 3, r) * 3.2 + 1;
  if (area < 40) return 3.2; if (area < 90) return Math.min(between(1, 3, r), hi) * 3.1 + 1; // sheds, guard rooms, the last old houses
  if (low && area > 500) return 5.5 + r * 4.5; // halls and workshops
  if (area > 4000) return (hi >= 7 ? 9 : 6) + r * 8; if (area > 1800) return between(Math.min(3, lo), Math.max(3, lo), r) * 3.4 + 1.5; // malls, depots, offices
  if (share && area > 280 && area < 1500 && r2 < share * 1.4) return between(tlo, thi, r5) * 3.3 + 3;
  let f = between(lo, hi, r); if (area < 160) f = Math.max(2, f - (hi > 6 ? 3 : 1)); return f * 3.15 + 1.6;
}
