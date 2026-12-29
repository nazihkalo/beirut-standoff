// Hand-made landmarks outside downtown. Every file in this folder covers one part of town and exports a list of sites:
//   { id: 'pigeon-rocks', name: 'Pigeon Rocks', at: [lat, lon], r: 60, replaces: [osmBuildingIds], preload?(wide), build(A, ctx) }
// build draws with A (an Arch, see ../../landmarks/arch.js). ctx = { wide, tile, scene: THREE.Group, x, z, y, mats, w, buildings: Map(id -> building), wall(a, b, h) }.
// build may also be a generator (*build) and yield between parts: do so when it takes over 2 ms.
// ctx.step((dt) => {}) runs every frame while the site's square is loaded: for the few things that move. Must be cheap.
// (x, z) is `at` in metres and y the bare ground there. A site is built with the square that contains `at`, and the buildings it replaces must lie in that square or a direct neighbour.
import * as THREE from 'three';
import { Arch } from '../../landmarks/arch.js';
import { materials, preload } from '../../landmarks/downtown.js';
import { sites as raouche } from './raouche.js';
import { sites as hamra } from './hamra.js';
import { sites as achrafieh } from './achrafieh.js';
import { sites as port } from './port.js';
import { sites as south } from './south.js';
import { sites as airport } from './airport.js';
const FILES = [raouche, hamra, achrafieh, port, south, airport];
let mats = null, sites = null, replaced = new Map(); const moving = new Map(); // group -> functions
export const layer = {
  name: 'landmarks', get sites() { return sites || []; },
  async preload(wide) { await preload(wide.world); mats = materials(); sites = FILES.flat().map((s) => { const [x, z] = wide.world.toLocal(...s.at); return { ...s, x, z }; }); for (const s of sites) for (const id of s.replaces || []) replaced.set(id, s); await Promise.all(sites.map((s) => s.preload?.(wide))); },
  *build(t, wide) {
    for (const b of t.buildings) if (replaced.has(b.id)) b.custom = true;
    const here = sites.filter((s) => s.x >= t.x && s.x < t.x + t.size && s.z >= t.z && s.z < t.z + t.size); if (!here.length) return null; const g = new THREE.Group(), steps = [];
    for (const s of here) { const A = new Arch(), byId = new Map(); for (const q of wide.tiles.values()) for (const b of q.buildings || []) byId.set(b.id, b); const it = s.build(A, { wide, tile: t, scene: g, x: s.x, z: s.z, y: wide.terrain.at(s.x, s.z), mats, w: wide.world, buildings: byId, step: (f) => steps.push(f), wall: (a, b, h, o = { prop: false }) => wide.wall(t, a, b, h, o) }); if (it?.next) yield* it; yield; A.build(g, mats); yield; }
    if (steps.length) moving.set(t.key, steps); return g;
  },
  drop(t) { moving.delete(t.key); },
  step(dt) { for (const l of moving.values()) for (const f of l) f(dt); },
};
