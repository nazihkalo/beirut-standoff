// Ordinary buildings of one square, made by the same grammar as downtown's.
import * as THREE from 'three';
import { tileBuilder } from '../facades.js';
export const layer = {
  name: 'buildings',
  *build(t, wide) {
    const make = tileBuilder({ ...wide.world, buildings: t.buildings, parts: t.parts, roads: t.roads }), g = new THREE.Group();
    for (const b of [...t.buildings.filter((q) => !q.hidden), ...t.parts]) { if (b.custom || b.host?.custom) continue; make.add(b, Math.min(...b.pts.map((p) => wide.terrain.at(p[0], p[1])))); yield; }
    for (const o of make.meshes()) { g.add(o); yield; } return g;
  },
};
