// What is Dubai's alone when its map is baked. The fields are explained at the top of ../bake.mjs.
import { at, beaches, level } from '../patches.mjs';
import { byTown } from '../heights.mjs';
import { ROAD } from '../../../public/world.js';

// Sheikh Zayed Road has five to seven lanes each way and one sheet of asphalt over all of them. The usual width of a motorway (14 m) is also the most carriageway() allows, so it is raised here: 1.4 m and 3.4 m a lane, up to seven lanes.
// Only the program that bakes Dubai reads this file, so no other city and nothing in the running game sees it. Every motorway and trunk road here is a one-way half with its lanes mapped; none comes nearer than 2.5 m to a house this way.
ROAD.motorway = [25.2, 1]; ROAD.trunk = [18.4, 1];

/** Heights in metres, or [from, to] for a piece that starts above the ground, by OpenStreetMap id (ways and relations): what the map leaves out or has wrong. Only put a number here that has a source or was counted on a photo. */
export const heights = {
  446646206: 828, // Burj Khalifa: en.wikipedia.org/wiki/List_of_tallest_buildings_in_Dubai. Its mapped pieces reach 828 too and are what one sees
  393391115: 309, // Jumeirah Emirates Towers Hotel: en.wikipedia.org/wiki/List_of_tallest_buildings_in_Dubai. The map gives it the 355 of its sister
  1001192974: [230, 311], 1001192983: [275, 354.6], // Emirates Office Tower: roof at 311 and tip at 354.6, en.wikipedia.org/wiki/Emirates_Office_Tower. The mapped pieces end at 294
  64890199: 333, // Rose Rayhaan: en.wikipedia.org/wiki/List_of_tallest_buildings_in_Dubai (the map: 315)
  238284900: 328, // Al Yaqoub Tower, now AHS Tower: en.wikipedia.org/wiki/List_of_tallest_buildings_in_Dubai (the map: 295)
  1047612082: 356, // Il Primo: en.wikipedia.org/wiki/List_of_tallest_buildings_in_Dubai (the map: 330)
  838984831: 272, // Burj Vista 1: en.wikipedia.org/wiki/List_of_tallest_buildings_in_Dubai (the map: 254.6)
  1047612077: 325, // Grande: the same list (the map: 279)
  1472040113: [25, 220], // Burj Royale, the tower over its podium: the same list (the map: 210)
  1472040132: [30, 260], // Vision Tower, over its podium: the same list (the map: 230)
  1113608191: 60, // Eden House: the map gives it 16 floors and 90 m, which do not go together; its neighbours of as many floors are 55 to 60 m high
  612395873: 32, 951482038: 32, // Coca-Cola Arena: no source for the height. The maker of its front names 15,000 m2 of it, which over some 480 m of wall gives about 32 m (the map: 20)
  1126438864: 279, // The A Tower: the map gives 334 with a point of 55 on top. The point is an open frame of steel, drawn by `point` in public/cities/dubai/look-towers.js
  256973526: 247, // Rolex Tower: en.wikipedia.org/wiki/List_of_tallest_buildings_in_Dubai (the map: 231)
};

// Usual number of floors by part of town: [name, x, z, from, to, share of towers, tower from, tower to]. A building without a mapped height takes the values of the nearest centre.
// These are the character of a district, not measurements. Mappers here give nearly every tower its height, so what is left without one is mostly low: podiums, wings and old blocks between the towers.
const TOWN = [
  ['Satwa', 25.2200, 55.2730, 1, 2, 0, 0, 0], ['Al Badaa', 25.2170, 55.2660, 1, 3, 0, 0, 0], ['Al Wasl', 25.2085, 55.2640, 1, 2, 0, 0, 0], ['City Walk', 25.2075, 55.2620, 4, 6, 0, 0, 0],
  ['Sheikh Zayed Road', 25.2130, 55.2765, 4, 10, 0.06, 15, 24], ['Sheikh Zayed Road south', 25.2060, 55.2710, 3, 8, 0.05, 14, 22], ['Trade Centre', 25.2195, 55.2830, 3, 7, 0, 0, 0], ['DIFC', 25.2110, 55.2800, 4, 9, 0, 0, 0],
  ['Zabeel', 25.2050, 55.2870, 1, 2, 0, 0, 0], ['Downtown', 25.1930, 55.2760, 3, 7, 0, 0, 0], ['Business Bay', 25.1885, 55.2680, 4, 12, 0.08, 16, 26], ['south of the lake', 25.1890, 55.2840, 3, 8, 0.04, 15, 24], ['works by the highway', 25.1985, 55.2650, 1, 3, 0, 0, 0],
].map(([name, lat, lon, ...floors]) => [name, ...at(lat, lon), ...floors]);
const usual = byTown(TOWN, { house: [1, 2], storey: 3.4, light: /^(tent|houseboat|service|transformer_tower|toilets|container|static_caravan|fuel|shelter)$/ });
export const guess = usual;
/** The plot of the Sheikh Rashid Al Maktoum Mosque (area 1359389223) holds three houses mapped only as "building". The big one stands square to the direction of prayer, so it is drawn as the prayer hall; the two small ones get no shops. The heights are guesses. */
const PRAYER = { 1092998642: { building: 'mosque', height: '11' }, 1092998636: { building: 'religious', height: '6' }, 1092998635: { building: 'religious', height: '4' } };
export const retag = (tags, id) => {
  if (PRAYER[id]) return { ...tags, ...PRAYER[id] };
  if (id === 1126438864) { const { 'roof:shape': a, 'roof:height': b, ...rest } = tags; return rest; } // no solid pyramid under the open one
};
/** The footbridge from the Burj Khalifa / Dubai Mall station over the highway, and two stubs in the station: the glass bridge of landmarks-c-metro.js stands there. */
export const gone = new Set([47517411, 700932968, 700932969]);

/** Areas the map has wrong count as nothing, buildings that are not there are left out: ids with a reason each. */
export const skip = new Set([]), drop = new Set([
  1341517731, 1341517736, 1341517739, 1341517742, 1341517743, 1341517744, 1341517745, 1341517746, 1341517747, 1341517748, 1341517750, 1341517751, 1341517752, 1341517978, 1343929273, 1344048770, 1344048772, 1346576992, // tents of a few days' fair round the Emirates Towers
  1346109168, 1346109169, 1346109170, 1346109171, 1346109172, 1346109174, 1346109180, 1346109181, 1346109182, 1346109183, 1346109196, 1346109197, // stands and lounges of another one under The Gate
]);

// The land rises by a few metres from the canal inland. The measurement knows neither the towers nor the lake at Burj Khalifa, so it is older than they are.
export const ground = { reach: 420, share: 0.35, top: 6, low: 2.4 }, steepest = 0.05;
/** The canal and the lake at Burj Khalifa are part of the sea; the small pools stay what they are. */
export const water = { min: 6000, ponds: new Set([]) };
export const patches = [beaches()]; // later ones win. level(id, 'way' or 'relation', metres) evens out a square or a quay
