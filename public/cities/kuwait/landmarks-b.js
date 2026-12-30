// Landmarks of Kuwait City, list b: the middle of the old town. How a site is written stands at the top of public/wide/landmarks/index.js.
import { site as mosque } from './landmarks-b-mosque.js';
import { mosques } from './landmarks-b-mosques.js';
import { grounds, site as seif } from './landmarks-b-seif.js';
import { north, south } from './landmarks-b-souq.js';
import { central, tower } from './landmarks-b-towers.js';
import { bourse, library, safat, school } from './landmarks-b-town.js';
export const sites = [mosque, seif, grounds, north, south, school, bourse, tower, safat, central, library, ...mosques];
