// Which city is being played. One small object that anybody may import: it knows the list of the cities and nothing else of the game, so it can never be part of an import cycle.
//   import { here } from '../cities/here.js';   here.place.id, here.place.map, here.place.look, here.place.streets, here.place.shore, here.place.sites
// `here.place` is the entry in CITIES with the parts of the city's own module on it. main.js calls enter() before it loads the map, and never while a game is running.
// Read it when you need it (in preload, start, build), not at the top of a file: at that moment no city has been chosen yet.
import { CITIES } from './index.js';
import { plainMap } from './plain.js';

/** An entry of CITIES together with its module. What the module leaves out is an empty object, or for `map` the plain default. */
export const dress = (city, mod = {}) => ({ ...city, look: mod.look || {}, streets: mod.streets || {}, shore: mod.shore || {}, sites: mod.sites || [], map: plainMap(city, mod.map), day: mod.day || null });
export const here = { place: dress(CITIES.beirut), loaded: false };
const again = [];
/** For files that keep something between two games (materials, painted pictures, lookup tables): `fn(place)` is called each time another city than the last one is entered. */
export const onCity = (fn) => { again.push(fn); if (here.loaded) fn(here.place); };
/** Fetches a city's module and makes it the present one. */
export async function enter(id) {
  const city = CITIES[id] || CITIES.beirut; if (here.loaded && here.place.id === city.id) return here.place;
  const place = dress(city, await city.load()); here.place = place; here.loaded = true; for (const fn of again) fn(place); return place;
}
