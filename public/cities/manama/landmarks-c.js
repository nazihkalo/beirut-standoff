// Landmarks of Manama, list c: Diplomatic Area, the museum shore, Hoora and Juffair. How a site is written stands at the top of public/wide/landmarks/index.js.
import { site as mosque } from './landmarks-c-mosque.js';
import { sites as shore } from './landmarks-c-shore.js';
import { sites as culture } from './landmarks-c-culture.js';
import { sites as towers } from './landmarks-c-towers.js';
export const sites = [mosque, ...shore, ...culture, ...towers];
