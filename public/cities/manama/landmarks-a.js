// Landmarks of Manama, list a: the old town. How a site is written stands at the top of public/wide/landmarks/index.js.
import { sites as gate } from './landmarks-a-bab.js';
import { sites as faith } from './landmarks-a-faith.js';
import { sites as houses } from './landmarks-a-houses.js';
import { sites as signs } from './landmarks-a-signs.js';
export const sites = [...gate, ...faith, ...houses, ...signs]; // the signs last: the first site of a name is the sight on the map
