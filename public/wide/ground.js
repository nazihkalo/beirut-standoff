// Streets, kerbs, pavements and open ground of one square. The rules are downtown's (public/ground.js), laid on the slopes of the real city.
//   ground-field.js  how far every spot is from a kerb, a wall and the water     ground-mesh.js   the surfaces, cut from those numbers
//   ground-look.js   downtown's materials, reading this square's pictures        ground-marks.js  paint, covers, dropped kerbs, parking bays
// Roads marked `bridge` or `tunnel` are left out: decks.js draws them. Left on every tile for other layers: bays [x, z, heading], crossings [x, z], kerb(x, z) (metres to the road, negative on it),
// median(x, z) (on the planted divider of an avenue: metres to its kerb, else 0) and motorway(x, z) (the nearest road is a motorway: no pavement, no parking).
import * as THREE from 'three';
import { Town, Field, DIP } from './ground-field.js';
import { borrow, takeSlot, giveSlot, paint, fill, marksMaterial } from './ground-look.js';
import { meshes, FROM } from './ground-mesh.js';
import { marks } from './ground-marks.js';
import { walls } from './ground-walls.js';
import { layer as decks } from './decks.js';

let town = null, look = null, next = 0; const eye = { x: NaN, y: 0, z: 0 }; const fields = new Map(), num = (x, z) => (Math.floor(x / 240) + 500) * 1000 + Math.floor(z / 240) + 500; // a number, because at() must not make garbage
/** Shows the version of a square's surfaces that suits its distance. One already shown keeps on for another 15 m, so that nothing flickers at the limit. */
function suit(t, g) {
  const dx = Math.max(t.x - eye.x, 0, eye.x - t.x - t.size), dz = Math.max(t.z - eye.z, 0, eye.z - t.z - t.size), y = eye.y - 6 - (t.high || 0), d = Math.sqrt(dx * dx + dz * dz + (y > 0 ? y * y : 0)), was = t.level ?? 0; let l = d > FROM[2] ? 2 : d > FROM[1] ? 1 : 0; if (l > was && d < FROM[was + 1] + 15) l = was;
  if (l === t.level) return; t.level = l; for (const m of g.children) if (m.userData.level !== undefined) m.visible = m.userData.level === l;
}
export const layer = {
  name: 'ground', casts: false,
  start(wide, scene) { fields.clear(); eye.x = NaN; town = new Town(wide); town.on = decks.on; look = borrow(scene); },
  /** Height of the walkable surface outside downtown: exactly what is drawn, with a half metre ramp over each kerb so that nobody jumps. */
  at(x, z) {
    if (!town) return 0; const y = town.height(x, z), f = fields.get(num(x, z)); if (!f) return y;
    const k = Math.min(1, Math.max(0, 0.5 - f.read(f.d, x, z) / 0.5)); return y - DIP * k * k * (3 - 2 * k) + (f.extra ? f.read(f.extra, x, z) : 0);
  },
  /** Ground to stand on where the map says sea: the lower beach, and streets on made land. Up to a hand's depth of water counts. */
  dry(x, z) { const f = fields.get(num(x, z)); return !!f?.water && f.read(f.water, x, z) > 0.4 && this.at(x, z) > -0.25; },
  *build(t, wide) {
    if (t.core) return null; const s = t.ground = takeSlot(), f = new Field(t), g = new THREE.Group(), core = look.core && Math.abs(t.x + 120) < 960 && Math.abs(t.z + 120) < 960 ? look.core : null; yield;
    const segs = [...town.roads.near(t.x - 4, t.z - 4, t.x + t.size + 4, t.z + t.size + 4)], green = yield* paint(s, t, segs, town.coast.near(t.x - 40, t.z - 40, t.x + t.size + 40, t.z + t.size + 40)); yield* f.build(t, town, green, look.turn, s.dir, core); yield* fill(s, f, t);
    for (const m of yield* meshes(t, f, town, s)) g.add(m); t.high = town.height(t.x + 120, t.z + 120); if (eye.x === eye.x) suit(t, g); yield;
    const m = yield* marks(t, f, f.extra ? (x, z) => town.height(x, z) + f.read(f.extra, x, z) : (x, z) => town.height(x, z), marksMaterial()); if (m) g.add(m); const w = yield* walls(t, f, town, wide); if (w) g.add(w);
    f.tmp = f.raw = f.wall = f.kind = f.open = f.segs = null; t.kerb = (x, z) => f.sd(x, z); t.median = (x, z) => (f.flag(f.median, x, z) ? Math.max(0, f.sd(x, z)) : 0); t.motorway = (x, z) => !!f.flag(f.fast, x, z); fields.set(num(t.x + 1, t.z + 1), f); return g;
  },
  step(dt, wide, game) {
    if ((next -= dt) > 0) return; next = 0.2; const c = game.view.camera.position; eye.x = c.x; eye.y = c.y; eye.z = c.z; for (const t of wide.tiles.values()) { const g = t.objects.get('ground'); if (g) suit(t, g); }
  },
  drop(t) { if (t.ground) { giveSlot(t.ground); t.ground = null; } fields.delete(num(t.x + 1, t.z + 1)); },
};
