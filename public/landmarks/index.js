// Hand-made landmarks, found by OpenStreetMap id so they work from any nearby address.
import * as mosque from './mosque.js';
import * as downtown from './downtown.js';
const all = [mosque, downtown];
export async function preload(w) { await Promise.all(all.map((m) => m.preload(w))); }
export function buildLandmarks(scene, w) { for (const m of all) m.build(scene, w); }
