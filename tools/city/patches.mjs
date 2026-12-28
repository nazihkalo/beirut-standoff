// Corrections to the measured ground, which is too coarse for cliffs and does not know what was levelled by hand.
// Each entry has at(x, z, h, toSea): it receives a point in game metres, the height found so far and the distance to the sea, and returns the new height.
import { projector, inRing } from '../../public/world.js';
import { HOME } from './area.mjs';
export const P = projector(HOME.lat, HOME.lon), at = (lat, lon) => P({ lat, lon });
export const PATCHES = [];
