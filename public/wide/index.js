// The city, streamed in 240 m squares: in Beirut around the hand-made downtown, elsewhere from nothing. `wide.place` says which city it is, see cities/README.md.
//
// A LAYER draws one aspect of every square. It lives in its own file and is listed in LAYERS:
//   export const layer = {
//     name: 'props',
//     reach: 1,                              // share of the streaming distance within which this layer is drawn (1 = as far as squares are loaded)
//     async preload(wide) {},                // textures and shared materials, once
//     start(wide, scene) {},                 // optional: things that exist once for the whole city (the sea, the far view)
//     *build(tile, wide) { ... yield; ... return object3dOrNull },   // builds one square in small steps: yield at least every 2 ms of work
//     drop(tile, wide) {},                   // optional: undo whatever build did outside the returned object. Geometry of the returned object is disposed for you.
//     step(dt, wide, game) {},               // optional, every frame. Must be cheap
//   };
// `tile` is what data.js describes, plus tile.group. Use world coordinates (metres from downtown). wide.y(x, z) is the walkable ground, wide.terrain.at(x, z) the bare ground.
// Collisions: wide.wall(tile, a, b, height, owner) adds a wall that disappears with its square. Mark buildings a landmark replaces with b.custom = true in landmarks/index.js.
import * as THREE from 'three';
import { loadPacked, loadTile } from './data.js';
import { Terrain } from './terrain.js';
import { growGraph } from './graph.js';
import { WORLD_R, onRoad } from '../world.js';
import { LITE } from '../device.js';
import { here, enter } from '../cities/here.js';
import { layer as ground } from './ground.js';
import { layer as decks, adopt, floors } from './decks.js';
import { readDecks } from './decks-pack.js';
import { layer as landmarks } from './landmarks/index.js';
import { layer as buildings } from './buildings.js';
import { layer as shops } from './shops.js';
import { layer as life } from './life.js';
import { layer as props } from './props.js';
import { layer as sea } from './sea.js';
import { layer as far } from './far.js';

export const LAYERS = [ground, landmarks, decks, buildings, shops, life, props, sea, far]; // in this order: landmarks first mark the buildings they replace
const REACH = LITE ? 260 : 420, DROP = 160, BUDGET = LITE ? 3 : 4.5; // metres, metres, milliseconds a frame

export class Wide {
  /** `id` as in cities/index.js. */
  static async load(id = here.place.id) { const place = await enter(id), { city, decks } = await loadPacked(place), w = new Wide(city, place); w.packed = decks; return w; }
  constructor(city, place = here.place) { this.city = city; this.place = place; this.terrain = new Terrain(city); this.tiles = new Map(); this.known = new Set(city.tiles); this.jobs = []; this.layers = LAYERS; this.reach = REACH; this.failed = new Map(); this.later = []; this.met = new WeakSet(); }
  /** Joins downtown and the rest into one world. Call before the scenery is built. */
  adopt(world) {
    this.world = world; world.wide = this; const own = new Set(world.roads.map((r) => r.id)), C = this.city.core + 10; this.coreRoads = own;
    // Downtown's ground is a square, but its map is a circle: fill the corners with the city's roads.
    if (this.city.core) for (const r of this.city.roads) if (!own.has(r.id) && !r.tunnel && r.pts.some((p) => Math.abs(p[0]) < C && Math.abs(p[1]) < C)) world.roads.push(r);
    growGraph(world.graph, this.city.roads, own, (x, z) => this.terrain.inside(x, z, 60), this.city.core ? this.city.core + 1 : 0); this.near = []; return this;
  }
  async preload() { if (this.packed) { try { this.bridges = adopt(readDecks(this.packed, this)); } catch (e) { console.warn('bridges from the pack:', e.message); } this.packed = null; } await Promise.all(LAYERS.map((l) => l.preload?.(this))); }
  /** After downtown's scenery exists. */
  start(scene) { this.scene = scene; const g = this.world.graph; if (g.byKey) { g.byKey = null; for (const n of g.nodes) if (n.adj.length) n.adj = n.adj.slice(); } /* the network is finished: its lists are cut to their length and the names of its points are not needed again, 10 MB */ this.root = new THREE.Group(); this.root.name = 'wide'; scene.add(this.root); for (const l of LAYERS) l.start?.(this, scene); }
  /** Works off `later`: city-wide things that may appear while the player already looks at the map or drives. Also while the game is paused. */
  finish() { if (this.dead || !this.later.length) return; const end = performance.now() + BUDGET; while (this.later.length && performance.now() < end) { try { if (this.later[0].next().done) this.later.shift(); } catch (e) { console.error('later:', e); this.later.shift(); } } if (!this.later.length) this.game?.view.wake(); setTimeout(() => this.finish(), this.jobs.length ? 60 : 12); }
  /** Bound to the game once it exists. */
  join(game) { this.finish(); this.game = game; game.wide = this; game.scene.fog?.color.set(0xffffff); } // white: the haze of a city without an edge, see render.js

  // ---------- the ground ----------
  /** Height to stand on. `from` is the height you are at now, so that a bridge and the street below it can share a spot. */
  y(x, z, from) { const d = decks.at?.(x, z, from), f = floors.size ? floors.at(x, z, from ?? (this.terrain.sea(x, z) ? 1e3 : this.terrain.at(x, z))) : null; if (f !== null) return Math.max(f, d ?? (this.terrain.sea(x, z) ? f : ground.at(x, z, this))) || 1e-6; if (d !== undefined && d !== null) return d; return this.terrain.inCore(x, z) ? this.coreY(x, z) : ground.at(x, z, this); }
  /** On a deck or in a tunnel, out of reach of the street's walls? */
  aloft(x, z, y) { return decks.away(x, z, y); }
  /** Height of this very road at a spot, or undefined where it lies on the ground. */
  on(road, x, z) { return decks.on(road, x, z) ?? undefined; }
  coreY(x, z) { return this.coreHeight ? this.coreHeight(x, z) : 0; }
  tileAt(x, z) { const T = this.city.tile; return this.tiles.get(Math.floor(x / T) + '_' + Math.floor(z / T)); }
  /** Where nobody can go: the sea and the edge of the map. */
  closed(x, z) { return !this.terrain.inside(x, z, 40) || (!this.terrain.inCore(x, z, 60) && this.terrain.sea(x, z) && !ground.dry(x, z) && !decks.at?.(x, z) && !floors.by(x, z, 0)); }

  // ---------- squares ----------
  wall(tile, a, b, h, owner = null) { tile.walls.push(this.world.walls.add(a, b, h, owner)); }
  away(k, x, z) { const T = this.city.tile, [i, j] = k.split('_').map(Number), dx = Math.max(i * T - x, 0, x - (i + 1) * T), dz = Math.max(j * T - z, 0, z - (j + 1) * T); return Math.hypot(dx, dz); }
  plan(x, z) {
    const T = this.city.tile, R = this.reach, ci = Math.floor(x / T), cj = Math.floor(z / T), n = Math.ceil(R / T), want = [];
    for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) { const k = i + '_' + j; if (this.known.has(k) && !this.tiles.has(k)) { const d = this.away(k, x, z); if (d < R && !(this.failed.get(k) > performance.now())) want.push([d, k, i, j]); } }
    want.sort((a, b) => a[0] - b[0]); for (const [, k, i, j] of want.slice(0, 6)) this.open(k, i, j);
    for (const [k, t] of this.tiles) if (this.away(k, x, z) > R + DROP) this.close(k, t);
    this.jobs.sort((a, b) => this.away(a.tile.key, x, z) - this.away(b.tile.key, x, z) || a.n - b.n);
  }
  async open(k, i, j) {
    const t = { key: k, state: 'loading', walls: [], done: new Set(), objects: new Map() }; this.tiles.set(k, t);
    try { Object.assign(t, await loadTile(this.city, i, j)); } catch (e) { console.warn('square', k, e.message); this.tiles.delete(k); this.failed.set(k, performance.now() + 5000); return; }
    if (this.tiles.get(k) !== t || this.dead) return; const w = this.world; t.state = 'building'; t.group = new THREE.Group(); t.group.name = 'tile ' + k; this.root.add(t.group); t.core = this.terrain.inCore(t.x + t.size / 2, t.z + t.size / 2);
    t.newRoads = t.roads.filter((r) => !this.coreRoads.has(r.id));
    LAYERS.forEach((l, n) => { if (l.build) this.jobs.push({ tile: t, l, n, it: null }); });
    for (const b of [...t.buildings.filter((q) => !q.hidden), ...t.parts]) if (b.minH < 3 && b.kind !== 'roof') for (const r of [b.pts, ...b.holes]) for (let q = 0; q < r.length; q++) this.wall(t, r[q], r[(q + 1) % r.length], b.h, b);
    w.buildings.push(...t.buildings); this.game?.tileIn?.(t);
  }
  close(k, t) {
    this.tiles.delete(k); this.jobs = this.jobs.filter((q) => q.tile !== t); if (t.state === 'loading') return; for (const l of LAYERS) if (t.done.has(l.name) || t.begun === l.name) l.drop?.(t, this);
    this.world.walls.drop(t.walls); const gone = new Set(t.buildings); this.world.buildings = this.world.buildings.filter((b) => !gone.has(b)); this.game?.tileOut?.(t);
    this.root.remove(t.group); if (t.held) { for (const o of t.held) t.group.add(o); t.held.clear(); } t.group.traverse((o) => { if (o.userData.all) o.geometry.index = null; /* all buildings share it */ if (!o.userData.shared) o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); // materials are shared by all squares
  }
  /** Puts a finished part of a square into the world. A material the graphics chip has not met yet is prepared beside the game first: met on the road it would stop the picture for a tenth of a second. */
  async show(t, o, casts) {
    const fresh = []; o.traverse((m) => { for (const q of [].concat(m.material || [])) if (!this.met.has(q)) { this.met.add(q); fresh.push(q); } }); const view = this.game?.view;
    if (fresh.length && view?.hdr && view.warmed) {
      t.wait = (t.wait || 0) + 1; (t.held ||= new Set()).add(o); const r = view.renderer, was = r.getRenderTarget();
      try { r.setRenderTarget(view.hdr); const ready = r.compileAsync(o, view.camera, view.scene); r.setRenderTarget(was); await Promise.race([ready, new Promise((d) => setTimeout(d, 1500))]); } catch (e) { r.setRenderTarget(was); console.warn('materials:', e.message); }
      t.wait--; if (!t.held.delete(o) || this.dead || this.tiles.get(t.key) !== t) return; if (!t.wait && !this.jobs.some((q) => q.tile === t)) t.state = 'ready';
    }
    t.group.add(o); view?.wake(); if (casts) this.changed = true;
  }
  /** Does up to `ms` of building work. */
  work(ms) {
    const end = performance.now() + ms; while (this.jobs.length && performance.now() < end) {
      const q = this.jobs[0], t = q.tile; try { q.it ||= q.l.build(t, this); t.begun = q.l.name; const r = q.it.next(); if (!r.done) continue; if (r.value) { t.objects.set(q.l.name, r.value); this.show(t, r.value, q.l.casts !== false); } } catch (e) { console.error(`layer ${q.l.name}, square ${t.key}:`, e); }
      this.jobs.splice(this.jobs.indexOf(q), 1); t.done.add(q.l.name); if (!t.wait && !this.jobs.some((o) => o.tile === t)) t.state = 'ready';
    }
    return this.jobs.length;
  }
  /** Is everything within r metres there? */
  ready(x, z, r = 200) { const T = this.city.tile, a = (v) => Math.floor(v / T); for (let i = a(x - r); i <= a(x + r); i++) for (let j = a(z - r); j <= a(z + r); j++) { const k = i + '_' + j; if (this.known.has(k) && this.tiles.get(k)?.state !== 'ready' && this.away(k, x, z) < r) return false; } return true; }
  /** Waits until the surroundings stand, for the loading screen and after a jump across town. */
  async settle(x, z, r = 260, rest = () => new Promise((d) => setTimeout(d)), most = 30000) { const end = performance.now() + most; while (!this.ready(x, z, r) && !this.dead && performance.now() < end) { this.plan(x, z); this.work(40); await rest(); } this.around(x, z, true); }
  /** The same one frame at a time, while a blink keeps the screen black. Returns how much is still to be built: 0 means that everything left is on its way over the network. */
  rush(x, z) { this.plan(x, z); this.around(x, z); const left = this.work(80); this.worked = performance.now(); return left; }
  /** Roads and road pieces close to the player, so that traffic does not have to search the whole city. */
  around(x, z, now) {
    if (!now && this.at && Math.hypot(this.at.x - x, this.at.z - z) < 50) return; this.at = { x, z }; const g = this.world.graph; if (!g.cells) { g.cells = new Map(); for (const e of g.edges) { const a = g.nodes[e.a], k = Math.floor(a.x / 100) + ',' + Math.floor(a.z / 100); if (!g.cells.has(k)) g.cells.set(k, []); g.cells.get(k).push(e); } }
    const out = [], ci = Math.floor(x / 100), cj = Math.floor(z / 100); for (let i = ci - 3; i <= ci + 3; i++) for (let j = cj - 3; j <= cj + 3; j++) out.push(...(g.cells.get(i + ',' + j) || [])); g.local = out.length ? out : g.edges;
    const set = new Set(); for (const t of this.tiles.values()) for (const r of t.roads || []) set.add(r); this.near = [...set];
  }
  step(dt, game) {
    const m = game.car || game.me, vx = game.car?.vx || 0, vz = game.car?.vz || 0, x = m.x + vx * 2.5, z = m.z + vz * 2.5; // look a little ahead of a fast car
    if ((this.next = (this.next || 0) - dt) < 0) { this.next = 0.3; this.plan(x, z); this.around(m.x, m.z); }
    if (performance.now() - (this.worked || 0) > 7) { this.work(this.ready(m.x, m.z, 60) ? BUDGET : 24); this.worked = performance.now(); } // several game steps may share one frame
    for (const l of LAYERS) l.step?.(dt, this, game);
  }
  dispose() { this.dead = true; for (const [k, t] of this.tiles) this.close(k, t); }
}
export { WORLD_R, onRoad };
