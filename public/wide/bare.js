// A city without a hand-made middle: the empty world it starts as, and its stage. Beirut never comes here.
// The layers of the wide city borrow downtown's finished materials (ground-look.js: pavement, road, paint; props.js: the leaves of the trees). So a tiny piece of that
// world is made in passing, with one tree and nothing else, handed to the layers when they start, and thrown away before anybody has seen it.
import * as THREE from 'three';
import * as render from '../render.js';
import * as facades from '../facades.js';
import * as ground from '../ground.js';
import * as props from '../props.js';
import * as actors from '../actors.js';
import { WallGrid, projector } from '../world.js';
import { starts, stopAt } from './places.js';

/** The same shape as parseWorld() gives, with nothing in it. wide.adopt() then brings the streets. */
export function emptyWorld(place) {
  const P = projector(place.home.lat, place.home.lon);
  return { bare: true, lat: place.home.lat, lon: place.home.lon, toLocal: (lat, lon) => P({ lat, lon }), osmShops: [], buildings: [], parts: [], roads: [], tunnels: [], areas: [], trees: [], fronts: [], walls: new WallGrid(), graph: { byKey: new Map(), nodes: [], edges: [], main: [] }, home: null, spawn: 0, places: [], place: { id: place.id, name: place.name, lat: place.home.lat, lon: place.home.lon, country: place.country } };
}
/** Once the streets are known: the game begins at the city's first starting place. */
export function settleIn(world) {
  const g = world.graph; if (g.main.length < 10) throw new Error('There are not enough mapped roads here to play.'); const s = starts(g)[0]; world.spawn = s ? s.node : stopAt(g, 0, 0, 400); if (world.spawn < 0) world.spawn = g.main[0];
  for (const n of g.nodes) n.inner = false; return world;
}
/** What scenery.preload() does, without downtown's landmarks. */
export async function preload(world) { await Promise.all([render, facades, ground, props, actors].map((m) => m.preload?.(world))); await world.wide.preload(); }

/** The direction most streets of the city run in, for the paving stones. Right angles look the same, so only the angle within 90 degrees counts. */
function grid(roads) { let c = 0, s = 0; for (const r of roads) if (r.drivable) for (let i = 1; i < r.pts.length; i++) { const X = r.pts[i][0] - r.pts[i - 1][0], Z = r.pts[i][1] - r.pts[i - 1][1], a = Math.atan2(Z, X) * 4, L = Math.hypot(X, Z); c += Math.cos(a) * L; s += Math.sin(a) * L; } return Math.atan2(s, c) / 4; }

export async function buildBare(scene, world, rest = () => {}) {
  const had = new Set(scene.children), before = scene.onBeforeRender, empty = { ...world, wide: world.wide, buildings: [], roads: [], areas: [], trees: [[300, 300]], places: [], fronts: [], walls: new WallGrid(), graph: { nodes: [{ x: 0, z: 0, adj: [] }], edges: [], main: [0] }, spawn: 0 };
  const g = ground.buildGround(scene, empty), turn = grid(world.wide.city.roads); await rest();
  for (const n of ['pavement', 'road']) { // the layers read their own pictures of the ground, so the empty ones are given up again
    const m = scene.children.find((o) => o.name === n)?.material; if (!m) continue; const own = m.onBeforeCompile, s = { uniforms: {}, vertexShader: '', fragmentShader: '' }; own(s);
    for (const k of ['tF', 'tD', 'tM']) { const t = s.uniforms[k]?.value, im = t?.image; if (im?.data) im.data = null; else if (im?.getContext) im.width = im.height = 1; }
    m.onBeforeCompile = (q, r) => { own(q, r); q.uniforms.uRot = { value: new THREE.Vector2(Math.cos(turn), Math.sin(turn)) }; };
  }
  props.buildProps(scene, empty, g); scene.onBeforeRender = before; const made = scene.children.filter((o) => !had.has(o)); await rest();
  world.wide.start(scene); for (const o of made) { scene.remove(o); o.traverse((q) => { q.geometry?.dispose(); if (q.isInstancedMesh) q.dispose(); }); }
  Object.assign(scene.userData, { props: null, planters: [], trunks: [] }); await rest();
}
