// Hand-made landmarks outside downtown. Every file in this folder covers one part of town and exports a list of sites:
//   { id: 'pigeon-rocks', name: 'Pigeon Rocks', at: [lat, lon], r: 60, replaces: [osmBuildingIds], preload?(wide), build(A, ctx) }
// build draws with A (an Arch, see ../../landmarks/arch.js). ctx = { wide, tile, scene: THREE.Group, x, z, y, mats, w, buildings: Map(id -> building), wall(a, b, h) }.
// build may also be a generator (*build) and yield between parts: do so when it takes over 2 ms.
// ctx.step((dt) => {}) runs every frame while the site's square is loaded: for the few things that move. Must be cheap.
// far(A, ctx), optional: a lean shape for the view from far away, drawn while the site's square is not loaded; see `far` below.
// clear, optional: [[x, z, r]] in metres, r up to 4: circles where the street puts no trees, pots or parked cars, such as the ground before a gate.
// floors, optional: [{ line: [[x, z], ...], half, y }] or [{ pts, y }], in metres: what people can stand on above water or ground, such as a bridge that build draws itself. See ../decks-floor.js.
// (x, z) is `at` in metres and y the bare ground there. A site is built with the square that contains `at`, and the buildings it replaces must lie in that square or a direct neighbour.
import * as THREE from 'three';
import { Arch } from '../../landmarks/arch.js';
import * as downtown from '../../landmarks/downtown.js';
import { texture } from '../../grab.js';
import { pictures } from '../../pictures.js';
import { asset, handOver } from '../../device.js';
import { onCity } from '../../cities/here.js';
import { clearAir } from '../far-ridge.js';
import { loadTile } from '../data.js';
// Which sites there are says the city: `sites` in public/cities/<id>/landmarks.js.
let thin = new WeakMap(), mats = null, sites = null, replaced = new Map(); onCity(() => { mats = sites = null; thin = new WeakMap(); layer.far = []; }); const moving = new Map(); // group -> functions

/** Downtown's materials need Beirut's pictures. The same set for the other cities: `ctx.mats` has these names everywhere (there is no mural outside Beirut, it is plain there). */
async function plainMaterials() {
  const L = pictures(), get = async (n, srgb) => { const t = await texture(L, asset('assets/downtown/' + n + '.webp')); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return handOver(t); };
  const [ashlar, ashlarN, smooth, smoothN, tiles, tilesN] = await Promise.all(['ashlar', 'smooth', 'tiles'].flatMap((n) => [get(n, true), get(n + '_n', false)])), std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), ns = (k) => new THREE.Vector2(k, k);
  return {
    stone: std({ map: ashlar, normalMap: ashlarN, normalScale: ns(0.8), roughness: 0.88 }), trim: std({ map: smooth, normalMap: smoothN, normalScale: ns(0.5), roughness: 0.8 }), roof: std({ map: tiles, normalMap: tilesN, roughness: 0.85 }), concrete: std({ map: smooth, normalMap: smoothN, roughness: 0.95 }), egg: std({ map: smooth, normalMap: smoothN, normalScale: ns(1.2), roughness: 0.96, side: THREE.DoubleSide }), mural: std({ roughness: 0.92 }),
    glass: std({ color: 0x4e5d66, roughness: 0.14, metalness: 0.65 }), frame: std({ roughness: 0.6 }), dark: std({ color: 0x16130f, roughness: 1 }), iron: std({ color: 0x24211e, roughness: 0.55, metalness: 0.6 }), plain: std({ roughness: 0.9 }), canvas: std({ roughness: 0.85, side: THREE.DoubleSide }), metal: std({ roughness: 0.42, metalness: 0.55 }),
  };
}
/** Materials for far shapes: the same, but in the clear air of the far view. Without it they would drown in the haze that hides the edge of the near world. */
const distant = (m) => { let c = thin.get(m); if (!c) { c = m.clone(); c.onBeforeCompile = (s, r) => { m.onBeforeCompile(s, r); clearAir(s); }; c.customProgramCacheKey = () => 'far ' + m.customProgramCacheKey(); thin.set(m, c); } return c; };
/** Does a far shape stand in for this block of the far view? It only knows the end of the map id, so the place has to fit as well. */
export function standIn(short, x, z) { for (const s of sites || []) if (s.far && s.replaces?.some((id) => id % 32749 === short) && Math.hypot(s.x - x, s.z - z) < 500) return true; return false; }
/** The outlines of a site's houses that lie in squares which are not there yet. */
function* outlines(s, byId, t, wide) {
  if (wide.city.core || !s.replaces?.some((id) => !byId.has(id))) return; let got = null; const near = []; for (let i = t.i - 1; i <= t.i + 1; i++) for (let j = t.j - 1; j <= t.j + 1; j++) { const k = i + '_' + j; if (wide.known.has(k) && !wide.tiles.get(k)?.buildings) near.push(loadTile(wide.city, i, j)); }
  if (!near.length) return; Promise.all(near).then((l) => { got = l; }, () => { got = []; }); while (!got) yield; for (const q of got) for (const b of [...q.buildings, ...q.parts]) if (!byId.has(b.id)) byId.set(b.id, b);
}

export const layer = {
  name: 'landmarks', get sites() { return sites || []; },
  async preload(wide) {
    if (wide.place.id === 'beirut') { await downtown.preload(wide.world); mats = downtown.materials(); } else mats ||= await plainMaterials();
    replaced = new Map(); sites = wide.place.sites.map((s) => { const [x, z] = wide.world.toLocal(...s.at); return { ...s, x, z }; }); for (const s of sites) for (const id of s.replaces || []) replaced.set(id, s); await Promise.all(sites.map((s) => s.preload?.(wide)));
  },
  *build(t, wide) {
    for (const b of t.buildings) if (replaced.has(b.id)) b.custom = true; for (const b of t.parts) if (replaced.has(b.id)) b.custom = true; // some towers are mapped as parts only
    const here = sites.filter((s) => s.x >= t.x && s.x < t.x + t.size && s.z >= t.z && s.z < t.z + t.size); if (!here.length) return null; const g = new THREE.Group(), steps = [];
    for (const s of here) { const A = new Arch(), byId = new Map(); for (const q of wide.tiles.values()) for (const b of [...q.parts || [], ...q.buildings || []]) byId.set(b.id, b); yield* outlines(s, byId, t, wide); const it = s.build(A, { wide, tile: t, scene: g, x: s.x, z: s.z, y: wide.terrain.at(s.x, s.z), mats, w: wide.world, buildings: byId, step: (f) => steps.push(f), wall: (a, b, h, o = { prop: false }) => wide.wall(t, a, b, h, o) }); if (it?.next) yield* it; yield; A.build(g, mats); yield; }
    if (steps.length) moving.set(t.key, steps); return g;
  },
  drop(t) { moving.delete(t.key); },
  /** The far shapes: once for the whole city, a few hundred triangles each. */
  start(wide, scene) {
    this.far = []; for (const s of sites) { if (!s.far) continue; const A = new Arch(), g = new THREE.Group(), T = wide.city.tile; s.far(A, { wide, scene: g, x: s.x, z: s.z, y: wide.terrain.at(s.x, s.z), mats, w: wide.world, distant }); A.build(g, mats);
      g.name = 'far landmark'; g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = false; o.material = Array.isArray(o.material) ? o.material.map(distant) : distant(o.material); } }); scene.add(g); this.far.push({ g, key: Math.floor(s.x / T) + '_' + Math.floor(s.z / T) }); }
  },
  step(dt, wide) { for (const l of moving.values()) for (const f of l) f(dt); if (wide) for (const q of this.far || []) q.g.visible = !wide.tiles.get(q.key)?.objects.get('landmarks')?.parent; },
};
