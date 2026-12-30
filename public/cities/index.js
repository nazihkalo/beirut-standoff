// The cities of the game. Everything that differs from one city to the next hangs off this list; the engine (public/wide, main.js, game.js ...) must not know any city by name.
//   home   origin of the game world: x = metres east, z = metres SOUTH of this point
//   core   half the side of a flat hand-made centre that is always loaded (Beirut only). 0: the whole city streams in squares
//   data   folder with the baked map (tools/city/bake.mjs --city <id>)      pack   the same in one squeezed file
//   box    the mapped area, for the tools      sides  (not on Mishwar)  has the standoff, the factions and the war for the corners. Beirut only: other cities are for exploring, driving and jobs
//   load   the city's own module, fetched only when that city is played. Its fields are described in public/cities/README.md
import { SITE } from '../site.js';
export const CITIES = {
  beirut: { id: 'beirut', name: 'Beirut', arabic: 'بيروت', country: 'lb', home: { lat: 33.8953, lon: 35.506 }, core: 720, data: 'places/city/', pack: 'wide/city.pack', box: { s: 33.803, n: 33.912, w: 35.464, e: 35.552 }, sides: SITE.standoff, load: () => import('./beirut/index.js') },
  dubai: { id: 'dubai', name: 'Dubai', arabic: 'دبي', country: 'ae', home: { lat: 25.2048, lon: 55.276 }, core: 0, data: 'places/dubai/', pack: 'places/dubai/city.pack', box: { s: 25.187, n: 25.222, w: 55.262, e: 55.29 }, sides: false, load: () => import('./dubai/index.js') },
  manama: { id: 'manama', name: 'Manama', arabic: 'المنامة', country: 'bh', home: { lat: 26.234, lon: 50.5756 }, core: 0, data: 'places/manama/', pack: 'places/manama/city.pack', box: { s: 26.213, n: 26.246, w: 50.565, e: 50.602 }, sides: false, load: () => import('./manama/index.js') },
  kuwait: { id: 'kuwait', name: 'Kuwait City', arabic: 'مدينة الكويت', country: 'kw', home: { lat: 29.3759, lon: 47.9775 }, core: 0, data: 'places/kuwait/', pack: 'places/kuwait/city.pack', box: { s: 29.362, n: 29.392, w: 47.962, e: 48.006 }, sides: false, load: () => import('./kuwait/index.js') },
};
/** The cities this site shows, in its order. */
export const SHOWN = SITE.cities.map((id) => CITIES[id]);
/** The city in the address (?city=dubai), else the first one of this site. */
export const cityId = (search = globalThis.location?.search || '') => { const id = new URLSearchParams(search).get('city'); return SITE.cities.includes(id) ? id : SITE.cities[0]; };
