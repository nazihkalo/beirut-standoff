// Landmarks of Dubai, list c: Sheikh Zayed Road, the financial district and the metro. How a site is written stands at the top of public/wide/landmarks/index.js.
// Left out because they lie north of the map's edge (25.222): the World Trade Centre's tower and its metro station.
import { museum } from './landmarks-c-museum.js';
import { towers } from './landmarks-c-towers.js';
import { metro } from './landmarks-c-metro.js';
export const sites = [museum, ...towers, ...metro];
