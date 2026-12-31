// Street furniture and life of the streamed squares: lamps, trees, parked cars, blocks, signals, cables, billboards.
// Each square only works out WHERE things stand (from the city-wide map in props-town.js and stable noise); props-pools.js draws all squares together, one draw call per model.
import * as THREE from 'three';
import { hash } from '../world.js';
import { LITE } from '../device.js';
import { carModels, furniture, treeModels, palmTree, cypressTree, signMaterial, frontQuad } from '../props-models.js';
import * as decks from './decks.js';
import { Town, Spots, inArea, boxOf, edge, onAirfield } from './props-town.js';
import { Pools, shell } from './props-pools.js';
import { bitShapes, assemble, pick, CRATE, SCOOTER, CHAIR, CLAY, TIN, FUR, GENSET } from './props-bits.js';
import { parkedCar } from '../cars.js';
import { stand, clear as unstand } from '../ads/standing.js';
import { streets } from '../cities/gulf.js';
import { greenKinds, planting, furnish, shade, first } from './props-green.js';
import { climber, hardHere, foliageHere, hardShapes, umbrellaPine, pineAfar, fanPalm, datePalm, adverts, wideCell, tallCell, mirrored } from './props-shapes.js';

const STREET = /^(primary|secondary|tertiary|residential|unclassified|living_street)$/, MAIN = /^(trunk|primary|secondary|tertiary)$/, FAST = /^(motorway|trunk|primary)$/, SMALL = /^(residential|unclassified|living_street)$/;
const QUIET = /mosque|church|cathedral|chapel|shrine|hospital|memorial|monastery/, TREES = ['ficus', 'ficus2', 'olive', 'cypress', 'palm', 'fan', 'pine', 'date', 'ball'], GIRTH = [0.26, 0.28, 0.26, 0.24, 0.44, 0.44, 0.46, 0.5, 0.26];
// The fast roads: motorways, trunk roads and what else the city's `fast` names. Steel guard rails, no parking, no shrubs.
const LINKED = /^(motorway|trunk)(_link)?$/, toAirport = (r) => K.fast(r), swift = (r) => LINKED.test(r.kind) || toAirport(r);
const IVY = [0.85, 1, 0.75], JASMINE = [1.05, 1.35, 0.85], BOUGAIN = [4.6, 0.5, 4.2], BINS = [0x2f4a3c, 0x2f4a3c, 0x4b5052, 0x2b5f93];
const dust = (c, k) => { const a = new THREE.Color(c), b = new THREE.Color(0xb3a386); return a.lerp(b, k).getHex(); };
const near = (p, x, z, r) => Math.hypot(p[0] - x, p[1] - z) < r;
// A phone gets fewer models, as every model costs a draw call: these stand in for the others, [name, width, height]; null leaves the thing out.
const PLAIN = !LITE ? {} : { ficus2: ['ficus', 1, 1], olive: ['ficus', 0.8, 0.7], cypress: ['ficus', 0.42, 1.25], palm: ['fan', 0.95, 0.62], car1: ['car0', 1, 1], car3: ['car2', 1, 1], car5: ['car0', 1, 1], cover: null, lantern: ['lamp', 0.5, 0.5], bollard: null, bench: null, across: null, mesh: null, car4: null };
/** What the city says about its street furniture (`stuff` in cities/<id>/streets.js), and where [x, z, metres round it] something holds. */
let K = null, G = [], strict = false; /* strict: the finer rules about where things may stand, for every city but Beirut */ const among = (l, x, z) => (l || []).some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2]), tangled = (x, z) => among(K.wired, x, z), neat = (x, z) => among(K.neat, x, z), inPort = (x, z) => !!K.barren?.(x, z), shops = (r, x, z) => !!K.packed?.(r, x, z);
/** A kind of tree out of [[name, share], ...]; `was` in a city that names none. */
const sort = (place, id, was) => { const l = K.trees?.[place]; if (!l) return was; let q = hash(id + 77) * l.reduce((a, b) => a + b[1], 0); for (const [n, w] of l) if ((q -= w) <= 0) return TREES.indexOf(n); return 0; };
let town = null, pools = null, cars = null, trunks = null, base = 0;

/** Everything downtown's props already loaded: the leaf pictures. */
const leaves = (scene) => { for (const k of scene.userData.props?.kinds || []) for (const l of k.lv) if (l.m.material.alphaMap) return { map: l.m.material.map, alpha: l.m.material.alphaMap }; return null; };

function models(scene) {
  const hard = hardHere(), F = furniture(), N = hardShapes(), tex = leaves(scene), P = pools;
  if (LITE) return light(P, hard, F, N, tex, scene);
  P.kind('lamp', [{ geo: F.lamp, mat: hard, to: 55, cap: 40, shadow: true }, { geo: F.lampFar, mat: hard, to: 330, cap: 420 }], { radius: 6, y: 4 });
  P.kind('lantern', [{ geo: N.lantern, mat: hard, to: 200, cap: 90, shadow: true }], { radius: 3, y: 2 });
  if (tex) {
    const leaf = foliageHere(tex), t = treeModels(); [t[0], t[1], t[3], cypressTree(), palmTree(), fanPalm(), umbrellaPine(), ...(K.trees ? [datePalm()] : [])].forEach((m, i) => { if (K.trees && !Object.values(K.trees).some((l) => l.some((q) => q[0] === TREES[i])) && !/^(ficus|palm|olive)$/.test(TREES[i])) return; const tall = i > 2;
      const wood = i === 6; // pines stand in hundreds, so they are simplified sooner and once more
      P.kind(TREES[i], [{ geo: m.near, mat: leaf, to: wood ? 20 : 26, cap: wood ? 16 : 30 }, { geo: m.mid, mat: leaf, to: wood ? 50 : 62, cap: wood ? 110 : 160 }, { geo: m.far, mat: leaf, to: wood ? 120 : 400, cap: wood ? 420 : 900 }, ...(wood ? [{ geo: pineAfar(), mat: leaf, to: 400, cap: 1000 }] : [])], { radius: tall ? 6 : 4, y: tall ? 6 : 4, cast: { 1: 'ficus', 2: 'ficus', 5: K.trees ? 0 : 'palm' }[i] || { geo: tall ? m.far : m.mid, mat: leaf, to: wood ? 65 : 80, cap: wood ? 130 : 150 } }); });
    P.kind('shrub', [{ geo: F.shrub, mat: leaf, to: 110, cap: G.length ? 520 : 260 }], { radius: 1.5, y: 0.5 }); greenKinds(P, hard, leaf); P.kind('climber', [{ geo: climber(), mat: leaf, to: 90, cap: 120 }], { radius: 2, y: 1.5 });
  }
  small(P, hard, 1); cars = parked(scene); cars.forEach((m, i) => { const moto = i === 4; P.kind('car' + i, [{ geo: m.near, mat: hard, to: moto ? 15 : 21, cap: 24 }, { geo: m.far, mat: hard, to: moto ? 75 : 230, cap: 520 }], { radius: 3, y: 0.8, cast: moto ? { geo: m.far, mat: hard, to: 24, cap: 60 } : i ? 'car0' : { geo: m.far, mat: hard, to: 60, cap: 160 } }); });
  P.kind('cover', [{ geo: N.cover, mat: hard, to: 160, cap: 60 }], { radius: 3, y: 0.8, cast: 'car0' });
  const one = (name, geo, to, n, o, shadow = true) => P.kind(name, [{ geo, mat: hard, to, cap: n, shadow }], o);
  one('signal', mirrored(F.signal), 150, 60, { radius: 3, y: 3 }); one('pole', F.pole, 170, 160, { radius: 5, y: 4 }); one('line', N.line, 110, 150, { radius: 15, y: 7 }, false); one('across', N.across, 120, 380, { radius: 9, y: 0 }, false);
  one('container', N.container, 120, 60, { radius: 2, y: 0.6 }); one('jersey', F.jersey, 170, 420, { radius: 3, y: 0.4 }, false); one('guard', N.guard, 200, 240, { radius: 3, y: 0.4 }, false); one('garden', F.gardenWall, 200, 260, { radius: 2, y: 1 }); one('mesh', F.wire, 110, 160, { radius: 2, y: 0.7 }, false);
  one('bollard', F.bollard, 55, 200, { radius: 1, y: 0.5 }, false); one('bench', F.bench, 80, 60, { radius: 2, y: 0.5 }, false); one('shelter', N.shelter, 200, 24, { radius: 3, y: 1.2 }); one('board', F.billboard, 420, 50, { radius: 7, y: 6 });
  P.kind('advert', [{ geo: frontQuad(), mat: signMaterial(adverts()), to: 420, cap: 130 }], { radius: 5, y: 1, extra: 'cell' });
}

const SIZE = [[4.52, 1.81], [4, 1.75], [4.6, 1.86], [4.72, 1.86], [1.75, 0.6], [4.64, 1.78]]; // length and width of each, as in ../cars.js
/** Bodies of parked cars. Downtown built them a moment ago: its first four kinds with these ranges are the saloon, the hatchback, the SUV and the van. Their numbers are used again, under a shell of our own; only what is missing is built. The last one is the old saloon that half the town still drives. */
const parked = (scene) => {
  const l = (scene.userData.props?.kinds || []).filter((k) => k.lv.length === 3 && k.lv[0].to === 62 && k.lv[1].to === 120 && k.lv[2].to === 330), ours = l.length === 4 ? l.map((k, i) => ({ near: shell(k.lv[0].m.geometry), far: shell(k.lv[1].m.geometry), len: SIZE[i][0], wid: SIZE[i][1] })) : null;
  if (ours && LITE) return [...ours, ...SIZE.slice(4).map(([len, wid]) => ({ len, wid }))]; // a phone draws only two of them
  const moto = ours && (scene.userData.props.kinds.find((k) => k.lv.length === 2 && k.lv[0].to === 45 && k.lv[1].to === 120)); return ours && moto ? [...ours, { near: shell(moto.lv[0].m.geometry), far: shell(moto.lv[1].m.geometry), len: SIZE[4][0], wid: SIZE[4][1] }, parkedCar('taxi')] : [...carModels(), parkedCar('taxi')];
};
/** The parts of everything in props-bits.js. */
const small = (P, hard, k) => { for (const [kind, geo] of bitShapes()) P.kind(kind, [{ geo, mat: hard, to: 60 + 60 * k, cap: Math.round((kind === 'bit box' ? 2600 : 900) * k), shadow: k === 1 && kind === 'bit box' }], { radius: 1.5, y: 1, small: true }); };
/** The models of a phone: few kinds, two levels at most, and only trees and cars close by throw shadows. */
function light(P, hard, F, N, tex, scene) {
  const one = (name, geo, to, n, o) => P.kind(name, [{ geo, mat: hard, to, cap: n }], o);
  if (tex) {
    const leaf = foliageHere(tex), t = treeModels(), tree = (name, m, last, tall) => P.kind(name, [{ geo: m.mid, mat: leaf, to: 36, cap: 60 }, { geo: last, mat: leaf, to: 230, cap: 420 }], { radius: tall ? 6 : 4, y: tall ? 6 : 4, cast: { geo: last, mat: leaf, to: 40, cap: 50 } });
    tree('ficus', t[0], t[0].far, false); const f = fanPalm(), p = umbrellaPine(); tree('fan', f, f.far, true); if (K.trees) { const d = datePalm(); tree('date', d, d.far, true); } else tree('pine', p, p.far, true); P.kind('shrub', [{ geo: F.shrub, mat: leaf, to: 90, cap: 110 }], { radius: 1.5, y: 0.5 }); greenKinds(P, hard, leaf); P.kind('climber', [{ geo: climber(), mat: leaf, to: 45, cap: 30 }], { radius: 2, y: 1.5 });
  }
  small(P, hard, 0.5); cars = parked(scene); for (const i of [0, 2]) P.kind('car' + i, [{ geo: cars[i].near, mat: hard, to: 13, cap: 10 }, { geo: cars[i].far, mat: hard, to: 150, cap: 190 }], { radius: 3, y: 0.8 });
  one('lamp', F.lampFar, 200, 160, { radius: 6, y: 4 }); one('signal', mirrored(F.signal), 110, 24, { radius: 3, y: 3 }); one('pole', F.pole, 120, 70, { radius: 5, y: 4 }); one('line', N.line, 90, 60, { radius: 15, y: 7 }); one('container', N.container, 90, 24, { radius: 2, y: 0.6 }); one('jersey', F.jersey, 130, 160, { radius: 3, y: 0.4 }); one('guard', N.guard, 110, 80, { radius: 3, y: 0.4 }); one('garden', F.gardenWall, 130, 110, { radius: 2, y: 1 });
  one('shelter', N.shelter, 130, 10, { radius: 3, y: 1.2 }); one('board', F.billboard, 250, 24, { radius: 7, y: 6 }); P.kind('advert', [{ geo: frontQuad(), mat: signMaterial(adverts()), to: 250, cap: 50 }], { radius: 5, y: 1, extra: 'cell' });
}

/** Where traffic drives, seen from the kerb: parked cars keep out of it. Metres outside the edge of the road, so usually below 0. */
const parkOff = (r) => Math.max(-1.02, (r.oneway ? 0 : Math.max(1.05, Math.min(2.6, r.width / 4))) + 2.02 - r.width / 2);
const square = (x, z, a, len, wid) => { const s = Math.sin(a), c = Math.cos(a), L = len / 2, W = wid / 2; return [[-W, -L], [W, -L], [W, L], [-W, L]].map(([u, v]) => [x + c * u + s * v, z - s * u + c * v]); };

export const layer = {
  name: 'props', reach: 1,
  start(wide, scene) { K = streets().stuff; G = streets().green || []; strict = !streets().whole; town = new Town(wide); pools = new Pools(scene, wide.city.tile); models(scene); trunks = null; },
  drop(t) { pools.take(t.key); unstand(t.key); t.trunks = null; },
  /** The camera steps round thin things close by: give it those of the squares around the player. */
  step(dt, wide, game) {
    if ((this.next = (this.next || 0) - dt) > 0) return; this.next = 0.5; if (trunks !== game.trunks) { trunks = game.trunks; base = trunks.length; } trunks.length = base; const { x, z } = game.car || game.me;
    for (const t of wide.tiles.values()) if (t.trunks && Math.abs(t.x + 120 - x) < 180 && Math.abs(t.z + 120 - z) < 180) for (const q of t.trunks) if (Math.abs(q.x - x) < 45 && Math.abs(q.z - z) < 45) trunks.push(q);
  },
  *build(t, wide) {
    if (t.core) return null;
    let clock = performance.now(); const late = () => performance.now() - clock > 1.5, lists = new Map(), used = new Spots(), T = town, solid = [], poles = (t.trunks = []);
    const plane = [0, 60, 120, 180, 240].some((a) => [0, 60, 120, 180, 240].some((b) => onAirfield(t.x + a, t.z + b, 45))); // touches the airfield at all
    const add = (kind, o) => { const as = PLAIN[kind]; if (as === null) return o; if (as) { kind = as[0]; o.sy = (o.sy || o.s || 1) * as[2]; o.sz = (o.sz || o.s || 1) * as[1]; o.s = (o.s || 1) * as[1]; } if (o.y === undefined && !o.m) o.y = gy(o.x, o.z); const l = lists.get(kind); if (l) l.push(o); else lists.set(kind, [o]); return o; }, floor = (x, z) => wide.y(x, z, wide.terrain.at(x, z)) || 0;
    const gy = (x, z) => { // just over the border the neighbour may or may not be loaded: go on from our own edge, so that nothing depends on it
      const X = Math.min(t.x + t.size - 0.01, Math.max(t.x, x)), Z = Math.min(t.z + t.size - 0.01, Math.max(t.z, z)); return X === x && Z === z ? floor(x, z) : floor(X, Z) + wide.terrain.at(x, z) - wide.terrain.at(X, Z);
    };
    const mine = (x, z) => x >= t.x && x < t.x + t.size && z >= t.z && z < t.z + t.size, air = (x, z) => (plane && onAirfield(x, z)) || aprons.some((a) => { const b = boxOf(a); return x > b[0] - 12 && z > b[1] - 12 && x < b[2] + 12 && z < b[3] + 12 && (inArea(x, z, a) || edge(x, z, a.pts) < 12); }), aprons = t.areas.filter((a) => a.kind === 'apron'), block = (x, z, a, len, wid, h) => solid.push([square(x, z, a, len, wid), h]);
    const doors = t.fronts.map((f) => f.at), atDoor = (x, z, r) => doors.some((d) => Math.abs(d.x - x) < 6 && Math.abs(d.z - z) < 6 && Math.hypot(d.x + d.nx * 1.3 - x, d.z + d.nz * 1.3 - z) < r);
    // Walls that landmarks and bridges of this square have put up. Ordinary houses are in the city-wide map.
    const extra = t.walls.filter((s) => !s.owner?.pts || s.owner.prop !== undefined), hitsExtra = (x, z, r) => extra.some((s) => { if ((x < s.ax - r && x < s.bx - r) || (x > s.ax + r && x > s.bx + r) || (z < s.az - r && z < s.bz - r) || (z > s.az + r && z > s.bz + r)) return false; const dx = s.bx - s.ax, dz = s.bz - s.az, q = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - s.ax - dx * q, z - s.az - dz * q) < r; });
    const sites = (wide.layers.find((l) => l.name === 'landmarks')?.sites || []).filter((s) => Math.abs(s.x - t.x - 120) < 260 && Math.abs(s.z - t.z - 120) < 260), atSite = (x, z, k = 0.8) => sites.some((s) => Math.hypot(s.x - x, s.z - z) < (s.r || 20) * k);
    const quiet = t.buildings.filter((b) => QUIET.test(b.kind)), calm = (x, z, R) => quiet.some((b) => Math.hypot(b.pts[0][0] - x, b.pts[0][1] - z) < R + Math.sqrt(b.area)) || atSite(x, z, 1.2) || among(K.still, x, z);
    // What the ground layer has drawn here: rounded corners and car parks reach further than the plain width of a road, and zebras stay free.
    const paved = (x, z) => (!t.kerb || t.kerb(x, z) > 0.22) && !decks.open(x, z, 0.4), zebra = (x, z, r, more) => (t.crossings || []).some((q) => Math.abs(q[0] - x) < 14 && Math.abs(q[1] - z) < 14 && Math.hypot(q[0] - x, q[1] - z) < r.width / 2 + more);
    const open = (x, z, r) => paved(x, z) &&  T.road(x, z) > r * 0.5 && !T.house(x, z, r) && !T.sea(x, z) && !hitsExtra(x, z, r);
    /** One small thing from props-bits.js. `see` is how far away it can still be made out. */
    const put = (kind, x, z, a, c = 0, see = 55, o = {}) => { assemble(kind, { x, z, y: gy(x, z), a, c, ...o }, add, LITE ? see * 0.6 : see); };
    for (const s of sites) for (const q of s.clear || []) used.take(...q); // room a landmark asks for, see landmarks/index.js
    for (const q of t.terraces || []) { for (const c of q.seats || []) used.take(c.x, c.z, 0.55); if (q.table) used.take(...q.table, 0.6); } // where people sit
    for (const d of doors) for (let w = d.w / 2 - 0.4, s = -w; s <= w; s += 0.8) used.take(d.x + d.nz * s + d.nx * 0.75, d.z - d.nx * s + d.nz * 0.75, 0.5); // and where the shops put out their goods
    /** Room to walk past, between a wall (or the goods of a shop) and what stands on the kerb. */
    const strip = (x, z, r = 1.5) => !T.house(x, z, r) && !doors.some((d) => { const a = x - d.x, b = z - d.z, out = a * d.nx + b * d.nz; return out > 0 && out < r + 1.1 && Math.abs(a * d.nz - b * d.nx) < d.w / 2 + 0.6; });
    const rush = (x, z) => !!t.motorway?.(x, z); // along a motorway: no parking, nothing that belongs on a pavement
    // Where a road runs on a ramp or in a cutting, its kerbs are not on the ground. How far off, in metres (0 on the ground):
    const lift = (r, x, z) => { const h = wide.on?.(r, x, z); return h === undefined ? 0 : h - wide.terrain.at(x, z); };
    const roads = t.roads.filter((r) => r.drivable && !r.tunnel && !r.bridge && !wide.coreRoads.has(r.id));

    /** Visits fixed places every `step` metres along both kerbs. They are counted from the start of the road, so squares agree on them. */
    const kerbs = function* (pick, step, off, f, first = step / 2, sides = [1, -1], from0 = roads) {
      for (const r of from0) {
        if (!pick(r)) continue; let run = 0; const o = typeof off === 'function' ? off(r) : off;
        for (let i = 1; i < r.pts.length; i++) {
          const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], L = Math.hypot(bx - ax, bz - az); if (L < 0.01) continue; const from = run; run += L;
          if (Math.max(ax, bx) < t.x - 20 || Math.min(ax, bx) > t.x + t.size + 20 || Math.max(az, bz) < t.z - 20 || Math.min(az, bz) > t.z + t.size + 20) continue;
          const dx = (bx - ax) / L, dz = (bz - az) / L; for (let n = Math.max(0, Math.ceil((from - first) / step)), s; (s = first + n * step - from) < L; n++) for (const side of sides) {
            const q = side * (r.width / 2 + o), x = ax + dx * s - dz * q, z = az + dz * s + dx * q; if (mine(x, z) && !air(x, z) && (from0 !== roads || Math.abs(lift(r, ax + dx * s, az + dz * s)) < 0.6)) f({ x, z, dx, dz, a: Math.atan2(dx, dz), side, r, n, id: r.id % 1e6 * 31 + n * 7 + side, left: Math.min(s, L - s) }); if (late()) { yield; clock = performance.now(); }
          }
        }
      }
    };
    // Everywhere but in Beirut: what stands on asphalt, water or a path is left out.
    const pools_ = strict ? t.areas.filter((a) => /^(water|pool)$/.test(a.kind)) : [], wet = (x, z) => T.sea(x, z) || pools_.some((a) => inArea(x, z, a)), kerbAt = (x, z) => (t.kerb ? t.kerb(Math.min(t.x + t.size - 0.01, Math.max(t.x, x)), Math.min(t.z + t.size - 0.01, Math.max(t.z, z))) : 1);
    const islet = (x, z) => { let n = 0; for (let k = 0; k < 16; k++) if (kerbAt(x + 4 * Math.cos(k * 0.3927), z + 4 * Math.sin(k * 0.3927)) < 0) n++; return n > 13; }; // a scrap of pavement in the middle of a junction
    const rocks = t.areas.filter((a) => a.kind === 'rock'), bare = (x, z) => inPort(x, z) || air(x, z) || among(K.scrub, x, z) || rocks.some((a) => inArea(x, z, a));
    const plant = (kind, x, z, id, k = 1, lim = 0) => {
      if (bare(x, z) || (strict && islet(x, z))) return; if (kind === 5) { if (hash(id + 51) < 0.2) kind = 4; else k *= hash(id + 52) < 0.42 ? 0.66 : 1.02; } if (K.trees && kind === 6) kind = 0; if (kind === 7) k *= 0.8 + 0.35 * hash(id + 53); // fan palms of two ages, with a date palm now and then
      const wild = kind > 4 ? 0.22 : 0.4, s = k * (1 - wild / 2 + hash(id + 9) * wild); add(TREES[kind], { x, z, lim, a: hash(id + 5) * 6.28, tilt: (hash(id + 18) - 0.5) * 0.1, roll: (hash(id + 27) - 0.5) * 0.1, s, sy: k * (1 - wild / 2 + hash(id + 21) * wild), sz: s, c: new THREE.Color().setHSL(0.11 + hash(id + 2) * 0.2, 0.12 + hash(id + 3) * 0.2, 0.66 + hash(id + 4) * 0.27).getHex() });
      used.take(x, z, 0.7); poles.push({ x, z }); block(x, z, 0, GIRTH[kind], GIRTH[kind], 1.4);
    };

    // ---------- traffic lights ----------
    for (const q of t.things) if (q.kind === 'signals' && q.at && mine(...q.at)) {
      T.road(...q.at); const s = T.last; if (!s) continue; const L = Math.hypot(s.bx - s.ax, s.bz - s.az) || 1, j = T.nearJoint(...q.at); let dx = (s.bx - s.ax) / L, dz = (s.bz - s.az) / L; if (!s.r.oneway && j && (j.x - q.at[0]) * dx + (j.z - q.at[1]) * dz < 0) { dx = -dx; dz = -dz; }
      for (const [back, o] of [[0, 0.7], [3, 0.7], [6, 0.7], [9, 0.7], [12, 0.8]]) { const w = s.hw + o, x = q.at[0] - dx * back - dz * w, z = q.at[1] - dz * back + dx * w; if (!paved(x, z) || T.road(x, z) < 0.3 || T.house(x, z, 0.35) || !used.free(x, z, 0.5)) continue; add('signal', { x, z, a: Math.atan2(-dx, -dz) }); used.take(x, z, 0.5); poles.push({ x, z }); block(x, z, 0, 0.24, 0.24, 1.4); break; }
    }

    // ---------- electricity poles, their lines, and cables from house to house ----------
    const PS = 27, wired = (r) => K.wires && r.width >= 5.3 && ((SMALL.test(r.kind) && r.width < 9 && hash(r.id % 977) < 0.6) || ((SMALL.test(r.kind) || r.kind === 'tertiary') && r.width < 12 && tangled(...r.pts[0]) && hash(r.id % 977) < 0.92)), poleSide = (r) => (hash(r.id % 883) < 0.5 ? 1 : -1), okPole = (x, z) => (!mine(x, z) || paved(x, z)) && T.road(x, z) > 0.3 && !T.house(x, z, 0.4) && !T.joint(x, z, 1.5) && !T.sea(x, z);
    const spotOn = (r, s, o) => { for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s <= L && L > 0.01) { const dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L; return { x: a[0] + dx * s - dz * o, z: a[1] + dz * s + dx * o, a: Math.atan2(dx, dz) }; } s -= L; } return null; };
    const cable = (kind, p, q) => { const dx = q.x - p.x, dz = q.z - p.z, L = Math.hypot(dx, dz) || 1; add(kind, { m: [dz / L, 0, -dx / L, 0, 0, 1, 0, 0, dx, q.y - p.y, dz, 0, (p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2, 1] }); };
    yield* kerbs(wired, PS, 0.5, ({ x, z, a, side, r, n }) => {
      if (side !== poleSide(r) || !okPole(x, z) || zebra(x, z, r, 1.6)) return; const y = gy(x, z); add('pole', { x, z, y, a, c: 0xffffff }); used.take(x, z, 0.4); poles.push({ x, z }); block(x, z, a, 0.3, 0.3, 1.4);
      const q = spotOn(r, 8 + (n + 1) * PS, side * (r.width / 2 + 0.5)); if (q && okPole(q.x, q.z)) cable('line', { x, z, y }, { x: q.x, z: q.z, y: gy(q.x, q.z) });
    }, 8);
    yield* kerbs((r) => K.wires && (SMALL.test(r.kind) || r.kind === 'tertiary' || (r.kind === 'secondary' && tangled(...r.pts[0]))), 19, 0, ({ x, z, dx, dz, r, id }) => {
      if (LITE) return; const o = r.width / 2, X = x + dz * o, Z = z - dx * o, thick = tangled(X, Z); if (hash(id + 71) > (thick ? 0.92 : 0.5) || atSite(X, Z)) return;
      for (let b = 0; b < (thick ? 3 : 1); b++) { // from the middle outwards to a wall on each side, or else to the head of a pole; in the old quarters several cables run together
        if (b && hash(id + 80 + b) < 0.3) continue; const turn = (hash(id + 72 + b * 6) - 0.5) * (thick ? 2 : 0.9), ends = [];
        for (const s of [1, -1]) {
          const ux = s * (-dz + dx * turn), uz = s * (dx + dz * turn); let e = null; for (let d = o; d < 13; d += 0.5) if (T.house(X + ux * d, Z + uz * d, 0.3)) { if (T.high > 7) { e = { x: X + ux * (d + 0.2), z: Z + uz * (d + 0.2) }; e.y = gy(e.x, e.z) + Math.min(T.high - 1.2, thick ? 5.4 + hash(id + 73 + s + b * 6) * 4.4 : 5.6 + hash(id + 73 + s) * 6.5); } break; }
          if (!e && thick) { const p = (lists.get('pole') || []).find((q) => { const u = (q.x - X) * -dz * s + (q.z - Z) * dx * s; return u > o * 0.6 && u < 13 && Math.hypot(q.x - X, q.z - Z) < 15; }); if (p) e = { x: p.x, z: p.z, y: p.y + 7.3 }; }
          if (e) ends.push(e);
        }
        if (ends.length === 2) for (let c = 0, m = thick ? 1 + Math.floor(hash(id + 90 + b) * 3.4) : 1; c < m; c++) { const w = c * 0.16, up = c * 0.13; cable('across', { x: ends[0].x + dx * w, z: ends[0].z + dz * w, y: ends[0].y - up }, { x: ends[1].x - dx * w * 0.6, z: ends[1].z - dz * w * 0.6, y: ends[1].y - up * 0.5 }); }
      }
    }, 9, [1]);

    // ---------- the seaside: lanterns, benches and tall palms of the promenade (its railing belongs to sea.js) ----------
    const seaward = ({ x, z, dx, dz, side }) => T.toSea(x, z, -dz * side, dx * side, 60) < 1e9, shoreline = (x, z) => T.toSea(x, z, 0, -1, 45) < 1e9 || T.toSea(x, z, -1, 0, 45) < 1e9 || T.toSea(x, z, 0, 1, 45) < 1e9 || T.toSea(x, z, 1, 0, 45) < 1e9;
    yield* kerbs((r) => MAIN.test(r.kind), 11, 3.6, (p) => {
      const { x, z, dx, dz, a, side, n } = p; if (!(FAST.test(p.r.kind) || t.areas.some((q) => q.kind === 'plaza' && inArea(x, z, q))) || rocks.some((q) => inArea(x, z, q)) || Math.abs(gy(x, z) - gy(x + dz * side * 3.4, z - dx * side * 3.4)) > 0.5 || !seaward(p) || !open(x, z, 1.1) || !used.free(x, z, 1) || T.sea(x - dz * side * 3, z + dx * side * 3) || T.road(x, z) < 2 || atSite(x, z, 0.5)) return;
      if (LITE && n % 2 === 0) return; if (n % 2) { add('lantern', { x, z, a: Math.atan2(-dx * side, -dz * side) }); used.take(x, z, 0.4); poles.push({ x, z }); block(x, z, 0, 0.24, 0.24, 1.4); } else { add('bench', { x, z, a: a - Math.PI / 2 * side }); used.take(x, z, 1); block(x, z, a, 1.8, 0.5, 0.8); }
    }, 7);
    yield* kerbs((r) => MAIN.test(r.kind), 10.5, 0.8, (p) => {
      const { x, z, id } = p; if (hash(id + 40) < 0.15 || !paved(x, z) || zebra(x, z, p.r, 1.8) || T.road(x, z) < 0.5 || !seaward(p) || T.joint(x, z, 4) || T.house(x, z, 1) || !used.free(x, z, 0.9) || atDoor(x, z, 1.5)) return; plant(sort('sea', id, hash(id + 41) < 0.82 ? 5 : 4), x, z, id, hash(id + 41) < 0.82 || K.trees ? 1 : 0.8);
    }, 4);

    // ---------- between the two halves of a divided road ----------
    yield* kerbs((r) => r.oneway && /^(motorway|trunk|primary|secondary)$/.test(r.kind), 4.05, 0, ({ x, z, dx, dz, a, r, n, id }) => {
      let gap = 0; for (let d = 0.6; d < 14; d += 0.5) if (T.road(x + dz * d, z - dx * d, r) < 0) { gap = d; break; } const o = T.last?.r; if (!gap || !o?.oneway || o.id < r.id || !/^(motorway|trunk|primary|secondary)$/.test(o.kind) || T.joint(x, z, 7)) return;
      const X = x + dz * gap / 2, Z = z - dx * gap / 2; if (!mine(X, Z) || T.road(X, Z) < 0.32) return;
      if (strict && !/^motorway/.test(r.kind) && ![-2, 0, 2].every((s) => t.median?.(X + dx * s, Z + dz * s) > 0.05 || kerbAt(X + dx * s, Z + dz * s) > 0.3)) return; // the divider has ended: no loose blocks on the junction
      if (gap >= 1 && t.median?.(X, Z) >= 0.35 && G.some((e) => e.where === 'median' && first([e], X, Z, r))) return; // planted by props-green.js
      if (gap < 3.2 || r.kind === 'motorway') { if (K.divider !== 'none' && used.free(X, Z, 0.4)) { add('jersey', { x: X, z: Z, a, sz: 2.05, tilt: -Math.atan2(gy(X + dx * 2, Z + dz * 2) - gy(X - dx * 2, Z - dz * 2), 4), c: hash(id >> 3) < 0.12 ? 0xc9c3b4 : 0xa8a39a, s: 1 }); block(X, Z, a, 4, 0.5, 0.9); used.take(X, Z, 0.8); } }
      else if (t.median ? t.median(X, Z) < 0.45 : !paved(X, Z)) return; // only in a kerbed median: nothing grows from bare asphalt
      else if (n % 3 === 0) { if (used.free(X, Z, 0.8)) plant(sort('median', r.id % 991, hash(r.id % 991) < 0.6 ? 5 : 0), X, Z, id, 0.95); } else if (!bare(X, Z) && !toAirport(r) && !/^motorway/.test(r.kind) && !/^motorway/.test(o.kind)) add('shrub', { x: X, z: Z, a: hash(id) * 6.28, s: 1 + hash(id + 1) * 0.9, ...(K.flowers && hash(r.id % 907 + (n >> 4)) < K.flowers.share ? { sy: 0.45, rgb: pick(K.flowers.colours, hash(r.id % 907 + (n >> 4) * 3)) } : {}) });
    }, 2, [-1]);

    // ---------- what the city asks for by district ----------
    const tools = { t, T, K, G, kerbs, add, put, plant, used, open, paved, zebra, mine, block, gy, atDoor, bare, strip, atSite, kinds: TREES, hits: hitsExtra, golf: () => false, pause: function* () { if (late()) { yield; clock = performance.now(); } } };

    // ---------- lamps ----------
    const litter = []; // where small bins are
    yield* kerbs((r) => r.kind !== 'service', 31, (r) => (swift(r) ? 1.35 : 0.75), ({ x, z, dx, dz, side, r, n, id }) => {
      if (r.width < 9 ? side === poleSide(r) || (SMALL.test(r.kind) && hash(id + 3) < 0.25) : (n + (side > 0 ? 0 : 1)) % 2) return; if (T.road(x, z) < 0.35 || T.house(x, z, 0.4) || hitsExtra(x, z, 0.5) || !used.free(x, z, 0.5) || T.joint(x, z, 0.5) || !paved(x, z) || zebra(x, z, r, 1.6) || atDoor(x, z, 1.1)) return;
      used.take(x, z, 0.5); const s = r.width < 9 ? 0.78 : r.width >= 13 ? K.lampTall : 1; const face = Math.atan2(-dx * side, -dz * side); add('lamp', { x, z, a: face, s }); poles.push({ x, z }); block(x, z, 0, 0.24, 0.24, 1.4);
      const thick = tangled(x, z); if (hash(id + 60) < (thick ? 0.18 : 0.26 * K.bins) && !rush(x, z)) { put('strapped', x, z, Math.atan2(dx, dz), pick(BINS, hash(r.id % 911)), 50); litter.push([x, z]); }
      if (thick && !LITE && hash(id + 61) < 0.6) { // in the old quarters every lamp post carries cables as well
        put('knot', x, z, hash(id) * 6.28, 0, 75); const turn = (hash(id + 62) - 0.5) * 1.6, top = gy(x, z) + 5.9; for (const k of [1, -1]) { const ux = -dz * side * k + dx * turn, uz = dx * side * k + dz * turn; for (let d = 0.8; d < 13; d += 0.5) if (T.house(x + ux * d, z + uz * d, 0.3)) { if (T.high > 7) { const X = x + ux * (d + 0.2), Z = z + uz * (d + 0.2); cable('across', { x, z, y: top }, { x: X, z: Z, y: gy(X, Z) + 5 + hash(id + 63 + k) * 3.4 }); } break; } }
      } // the long arm reaches over the road
    }, 14);

    // On bridges and ramps they stand in the parapet, on both edges, so they need no wall of their own. Not where a ramp joins, nor under another deck.
    yield* kerbs((r) => MAIN.test(r.kind) || /^motorway/.test(r.kind) || /_link$/.test(r.kind), 31, 0.15, ({ x, z, dx, dz, side, r, n }) => {
      const q = side * (r.width / 2 + 0.15), y = wide.on?.(r, x + dz * q, z - dx * q); if (y === undefined || y - wide.terrain.at(x, z) < 0.6 || (r.width < 9 && side === poleSide(r)) || (r.width < 14 && r.width >= 9 && (n + (side > 0 ? 0 : 1)) % 2)) return;
      if (T.crossed(x, z, r, (o) => wide.on(o, x, z) ?? wide.terrain.at(x, z), y - 1.5, y + 9.5) || T.house(x, z, 0.6) || Math.abs(wide.y(x, z, y) - y) > 0.3) return; add('lamp', { x, z, y, a: Math.atan2(-dx * side, -dz * side), s: r.width < 9 ? 0.78 : 1 });
    }, 14, [1, -1], t.roads.filter((r) => r.drivable && !r.tunnel && !wide.coreRoads.has(r.id)));

    if (strict) { yield* furnish(tools); if (G.length) yield* planting(tools); }

    // ---------- bus shelters and billboards ----------
    const alone = (kind, x, z, r) => !(lists.get(kind) || []).some((o) => Math.hypot(o.x - x, o.z - z) < r); // parallel lanes must not each bring their own
    yield* kerbs((r) => /^(primary|secondary|trunk)$/.test(r.kind), 330, 1.7, ({ x, z, dx, dz, a, side, id }) => {
      const face = a + Math.PI / 2 * side; if (hash(id + 5) < 0.3 || ![-2, 0, 2].every((o) => open(x + dx * o, z + dz * o, 1.1) && used.free(x + dx * o, z + dz * o, 0.8)) || T.joint(x, z, 9) || rush(x, z) || calm(x, z, 40) || atDoor(x, z, 3) || !alone('shelter', x, z, 60)) return;
      add('shelter', { x, z, a: face }); if (used.free(x + dx * 2.9, z + dz * 2.9, 0.3) && T.road(x + dx * 2.9, z + dz * 2.9) > 0.5) put('stop', x + dx * 2.9, z + dz * 2.9, a, 0, 90); for (const o of [-1.6, 0, 1.6]) used.take(x + dx * o, z + dz * o, 1.1); const y = gy(x, z), c = Math.cos(face), s = Math.sin(face); solid.push([square(x - s * 0.56, z - c * 0.56, face + Math.PI / 2, 3.6, 0.1), 2.3], [square(x + c * 1.75, z - s * 1.75, face, 1.2, 0.14), 2.3]);
      const faces = [1, -1].map((k) => ({ x: x + c * (1.75 + k * 0.07), z: z - s * (1.75 + k * 0.07), y: y + 1.32, a: face + k * Math.PI / 2, s: 1.04, sy: 1.8, ex: tallCell(id + k) })); for (const f of faces) add('advert', f); stand(t.key, 'street', x + c * 1.75, z - s * 1.75, faces);
    }, 120);
    yield* kerbs((r) => (FAST.test(r.kind) || r.kind === 'secondary') && r.width >= 8, 95, 4.2, ({ x, z, a, side, r, id }) => {
      if (hash(id + 6) < (FAST.test(r.kind) ? 0.15 : 0.5) || !paved(x, z) || T.road(x, z) < 1 || T.house(x, z, 4.4) || T.sea(x, z) || hitsExtra(x, z, 3) || !used.free(x, z, 1.4) || calm(x, z, 60) || (strict && (kerbAt(x, z) < 0.8 || among(K.noAdverts, x, z) || sites.some((s) => Math.hypot(s.x - x, s.z - z) < (s.r || 20) + 45))) || !alone('board', x, z, 48) || T.toSea(x, z, 0, -1) < 1e9 || T.toSea(x, z, -1, 0) < 1e9) return; // never between the street and the sea
      const h = a + (side > 0 ? Math.PI + 0.25 : -0.25), y = gy(x, z); used.take(x, z, 1.5); add('board', { x, z, y, a: h }); block(x, z, h, 0.6, 0.6, 1.4); const faces = [0, Math.PI].map((k) => ({ x: x + Math.sin(h + k) * 0.2, z: z + Math.cos(h + k) * 0.2, y: y + 8.5, a: h + k, s: 7.7, sy: 3.85, ex: wideCell(id + (k ? 1 : 0)) })); for (const f of faces) add('advert', f); stand(t.key, 'big', x, z, faces);
    }, 40);

    /** A climber against a wall that faces a. */
    const climb = (x, z, a, id, w = 1, h = 1) => { if (T.road(x, z) < 0.4 || T.house(x + Math.sin(a) * 0.12, z + Math.cos(a) * 0.12, 0)) return; const c = hash(id + 30), y = gy(x, z); add('climber', { x, z, y, a, s: w, sy: h, sz: 1, rgb: c < 0.42 ? IVY : c < 0.62 ? JASMINE : BOUGAIN }); if (c >= 0.62) add('climber', { x: x - Math.sin(a) * 0.05, z: z - Math.cos(a) * 0.05, y: y - 0.12, a, s: w * 0.9, sy: h * 0.96, sz: 1, rgb: IVY }); };

    // ---------- mapped walls, fences, blocks and bollards ----------
    for (const q of t.things) {
      const kind = /^barrier:(wall|fence|yes|jersey_barrier|bollard)$/.exec(q.kind)?.[1]; if (!kind || !q.line) continue; const step = kind === 'fence' || kind === 'yes' ? 2.4 : 2;
      for (let i = 1; i < q.line.length; i++) { const [ax, az] = q.line[i - 1], [bx, bz] = q.line[i], L = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.round(L / step)), a = Math.atan2(bx - ax, bz - az); for (let k = 0; k < m; k++) {
        const u = (k + 0.5) / m, x = ax + (bx - ax) * u, z = az + (bz - az) * u; if (!mine(x, z) || T.road(x, z) < 0.3 || T.house(x, z, 0.1) || T.path(x, z, 0.9) || hitsExtra(x, z, 0.3) || (strict && (kerbAt(x, z) < -0.6 || wet(x, z)))) continue; const l = L / m, slope = Math.atan2(gy(bx, bz) - gy(ax, az), L);
        if (kind === 'wall' && K.wall && (!K.wall.at || first([K.wall], x, z))) add('own wall', { x, z, a: a - Math.PI / 2, s: l, sy: 1, sz: 1, roll: slope }); else if (K.fence && (kind === 'fence' || kind === 'yes') && (!K.fence.at || first([K.fence], x, z))) add('rail', { x, z, a, tilt: -slope, s: 1, sy: K.fence.high || 1.1, sz: l / 2, c: typeof K.fence.colour === 'string' ? parseInt(K.fence.colour.slice(1), 16) : K.fence.colour ?? 0xf2f2ee });
        else if (kind === 'wall') { add('garden', { x, z, a: a - Math.PI / 2, s: l, sy: 0.9, sz: 1, roll: slope }); const id = Math.abs(Math.round(q.line[0][0] * 3 + i * 7)) + k; if (hash(id >> 2) < 0.22 && !atSite(x, z)) for (const e of hash(id) < 0.5 ? [1] : [1, -1]) climb(x + Math.cos(a) * 0.2 * e, z - Math.sin(a) * 0.2 * e, a + Math.PI / 2 * e, id >> 2, l / 2, 0.92); } else if (kind === 'bollard') { if (LITE) continue; add('bollard', { x, z, a }); } else if (kind === 'jersey_barrier') add('jersey', { x, z, a, tilt: -slope }); else if (LITE) add('garden', { x, z, a: a - Math.PI / 2, s: l, sy: 0.6, sz: 1, roll: slope }); else add('mesh', { x, z, a, tilt: -slope });
        used.take(x, z, l / 2); if (kind === 'bollard') block(x, z, a, 0.12, 0.12, 0.8); else block(x, z, a, l, 0.25, kind === 'jersey_barrier' ? 0.9 : 1.8);
      } if (late()) { yield; clock = performance.now(); } }
    }

    // ---------- the wall side of Bliss street, along the university: a row of tall cypresses behind close-set bollards ----------
    const bliss = (r) => !!K.cypresses?.test(r.latin || ''), campus = ({ dx, side }) => dx * side < 0; // the campus is north of it
    yield* kerbs(bliss, 1.5, 0.42, (p) => { const { x, z, a } = p; if (LITE || !campus(p) || !paved(x, z) || zebra(x, z, p.r, 0.6) || T.road(x, z) < 0.3 || T.joint(x, z, 1.5) || T.path(x, z, 0.3) || T.house(x, z, 0.4) || !used.free(x, z, 0.3)) return; add('bollard', { x, z, a }); used.take(x, z, 0.2); block(x, z, a, 0.12, 0.12, 0.8); });
    yield* kerbs(bliss, 4.6, 3, (p) => { const { x, z, dx, dz, side, id } = p; if (!campus(p) || hash(id + 40) < 0.12) return; for (const o of [0.8, 0, -0.9]) { const X = x - dz * side * o, Z = z + dx * side * o; if (mine(X, Z) && open(X, Z, 0.55) && used.free(X, Z, 0.6) && !T.path(X, Z, 0.4) && !atDoor(X, Z, 1.5)) { plant(3, X, Z, id, 1.3); return; } } });

    // ---------- steel guard rails along the fast roads ----------
    yield* kerbs((r) => K.guards && swift(r) && !K.noGuard?.(r, t), 4, 0.42, ({ x, z, dx, dz, a, side, r, n, id }) => { // not on the Corniche
      if ((side > 0 && shops(r, x, z)) || hash(Math.floor(n / 14) * 31 + r.id % 991 + side) < 0.25 || ![-2, 0, 2].every((o) => paved(x + dx * o, z + dz * o) && T.road(x + dx * o, z + dz * o) > 0.25) || T.joint(x, z, 7) || T.house(x, z, LINKED.test(r.kind) ? 0.5 : 4.9) || T.path(x, z, 1.2) || (side < 0 && r.oneway && [1.5, 3, 4.5, 6, 7.5, 9].some((d) => T.road(x + dz * d, z - dx * d, r) < 0)) /* the concrete blocks of the median are there */ || atDoor(x, z, 3) || zebra(x, z, r, 3) || hitsExtra(x, z, 0.5) || !used.free(x, z, 0.35)) return;
      add('guard', { x, z, a: a + (side > 0 ? 0 : Math.PI), tilt: -Math.atan2(gy(x + dx * 2, z + dz * 2) - gy(x - dx * 2, z - dz * 2), 4) * side }); block(x, z, a, 4, 0.2, 0.8); for (const o of [-1.6, 0, 1.6]) used.take(x + dx * o, z + dz * o, 0.25);
    }, 2);

    // ---------- street trees ----------
    yield* kerbs((r) => STREET.test(r.kind) || r.kind === 'trunk', 9, (r) => (swift(r) ? 1.9 : 0.75), ({ x, z, dx, dz, a, r, side, id, left }) => {
      const main = MAIN.test(r.kind); if (hash(r.id % 9973 + side * 5) > (main ? 0.8 : 0.38) || hash(id + 40) < 0.17) return; const gone = hash(id + 40) < 0.25, j = (hash(id + 44) - 0.5) * Math.min(3, left), X = x + dx * j, Z = z + dz * j;
      if (T.road(X, Z) < 0.4 || !paved(X, Z) || zebra(X, Z, r, 2.2) || T.joint(X, Z, 4.5) || T.house(X, Z, 1.25) || T.sea(X, Z) || hitsExtra(X, Z, 1.2) || !used.free(X, Z, 0.8) || atDoor(X, Z, 1.6) || !mine(X, Z)) return;
      const lifts = hash(id + 46) < 0.12 && T.road(X, Z) > 0.7; if (!rush(X, Z) && !bare(X, Z) && (gone || !lifts)) { // its square of soil; some have lost their tree, and some of those were filled in
        const k = T.road(X, Z) < 0.62 ? 0.7 : 1, u = 0.5, tilt = Math.atan2(gy(X - dx * u, Z - dz * u) - gy(X + dx * u, Z + dz * u), 1), roll = Math.atan2(gy(X + dz * u, Z - dx * u) - gy(X - dz * u, Z + dx * u), 1); put(gone && hash(id + 47) < 0.45 ? 'pitShut' : hash(r.id % 953) < 0.65 ? 'pit' : 'pitSteel', X, Z, a, 0, 45, { s: k, tilt, roll }); used.take(X, Z, 0.6);
      }
      if (gone) return;
      const v = hash(r.id % 997), kind = K.trees ? sort(main ? 'main' : 'street', r.id % 997, 0) : r.kind === 'trunk' || (r.kind === 'primary' && v < 0.4) ? 5 : hash(id + 45) < 0.06 ? 4 : v < 0.55 ? 0 : 1; plant(kind, X, Z, id, kind > 3 ? 0.95 : T.house(X, Z, 2.4) ? 0.72 : 0.95); if (kind < 2 && lifts) put('roots', X, Z, a, 0, 45);
    }, 5);

    // ---------- rubbish containers: a pair about every hundred metres where people live close together, mostly by a corner ----------
    const dense = t.buildings.length > 45, apart = dense ? 88 : 170, heaps = [], onPavement = (x, z, f) => open(x, z, 0.9) && T.road(x, z) > 0.6 && used.free(x, z, f) && strip(x, z, 1.3), onRoad = (x, z, r) => { const d = T.road(x, z); return T.last?.r === r && d > -0.7 && used.free(x, z, 0.8) && !zebra(x, z, r, 3.4) && !T.house(x, z, 0.75) && !decks.open(x, z, 0.4); };
    const bins = function* (step, corner, gap, first) { for (const road of [false, true]) yield* kerbs((r) => STREET.test(r.kind) && !toAirport(r) && (road ? parkOff(r) < -0.2 && (r.width >= 8 || (r.oneway && r.width >= 6)) : r.width >= 5.3), step, road ? -0.42 : 0.72, ({ x, z, dx, dz, a, side, r, id }) => { // on the pavement if that is wide enough, else in the place of a parked car
      if (heaps.some((q) => Math.hypot(q.x - x, q.z - z) < (q.r === (r.latin || r.id) ? gap : gap * 0.5)) || (corner && !T.joint(x, z, 16)) || T.joint(x, z, road ? 6 : 3) || rush(x, z) || (road ? !onRoad(x, z, r) : !onPavement(x, z, 0.9)) || atDoor(x, z, 2.4) || calm(x, z, 12)) return; const face = a + Math.PI / 2 * side, col = hash(id % 7919 + 6) < 0.62 ? 0x2c6b43 : 0x6f7678; heaps.push({ x, z, r: r.latin || r.id });
      const one = (X, Z, k) => { add('container', { x: X, z: Z, a: face + (hash(k) - 0.5) * (road ? 0.12 : 0.22), c: dust(col, hash(k + 1) * 0.3) }); used.take(X, Z, 0.9); block(X, Z, a, 1.4, 0.9, 1.1); if (hash(k + 2) < 0.24) put('spill', X, Z, face, 0, 75); }; one(x, z, id);
      let e = 1; { const X = x + dx * 1.62, Z = z + dz * 1.62; if (hash(id + 4) < 0.85 && mine(X, Z) && (road ? onRoad(X, Z, r) : onPavement(X, Z, 0.7))) { one(X, Z, id + 11); e = 2.6; } } // they mostly come in pairs
      const clear = (X, Z) => mine(X, Z) && T.road(X, Z) > (road ? -0.95 : 0.45) && !T.house(X, Z, 0.5) && used.free(X, Z, 0.35), b = [x + dx * (e + 0.35), z + dz * (e + 0.35)], c = [x - dx * 1.25, z - dz * 1.25];
      if (hash(id + 5) < 0.6 && clear(...b)) { put('bags', ...b, face + hash(id) - 0.5, 0, 65); used.take(...b, 0.5); } if (hash(id + 6) < 0.4 && clear(...c)) { put(hash(id) < 0.5 ? 'carton' : 'flat', ...c, face + hash(id + 1) - 0.5, 0, 55); used.take(...c, 0.5); }
      for (const [k, o] of [[0.45, e + 1.5], [0.2, -2.3]]) { const X = x + dx * o, Z = z + dz * o; if (hash(id + 21 + o * 3) < k && clear(X, Z)) put(hash(id + 22 + o) < 0.5 ? 'cat' : 'asleep', X, Z, hash(id + 23 + o) * 6.28, pick(FUR, hash(id + 24 + o)), 30); }
    }, first); };
    if (K.rubbish) { yield* bins(4, true, apart, 2); yield* bins(17, false, apart + 14, 8); }

    // ---------- parked cars, bumper to bumper ----------
    let parked = 0; const most = LITE ? 100 : 220, park = (x, z, h, id, k) => {
      const m = cars[k]; if (Math.abs(gy(x, z) - (gy(x + Math.sin(h) * 1.9, z + Math.cos(h) * 1.9) + gy(x - Math.sin(h) * 1.9, z - Math.cos(h) * 1.9)) / 2) > 0.3) return; const c = Math.cos(h) * 0.75, s = Math.sin(h) * 0.75, l = gy(x + c, z - s), r = gy(x - c, z + s), f = gy(x + Math.sin(h) * 1.35, z + Math.cos(h) * 1.35), b = gy(x - Math.sin(h) * 1.35, z - Math.cos(h) * 1.35); if (Math.abs((l + r + f + b) / 4 - gy(x, z)) > 0.3) return;
      if (LITE && k === 4) return; const under = !LITE && k < 3 && hash(id + 35) < 0.02, worn = hash(id + 36) < (tangled(x, z) ? 0.4 : K.dusty) ? 0.25 + hash(id + 37) * 0.35 : 0, paint = under ? pick([0xb9bcbc, 0x9aa3a8, 0xcfc6b0, 0x5d7486], hash(id + 38)) : k === 5 ? pick(K.oldPaint, hash(id + 17)) : K.paint[Math.floor(hash(id + 17) * (k === 3 ? 4 : K.paint.length))];
      add(under ? 'cover' : 'car' + k, { x, z, lim: hash(id + 33) < 0.5 ? 95 + hash(id + 34) * 90 : 0, y: (l + r + f + b) / 4, a: h, tilt: Math.atan2(b - f, 2.7), roll: Math.atan2(l - r, 1.5), c: worn ? dust(paint, worn) : paint }); block(x, z, h, m.len, m.wid, 1.4); parked++;
    }, body = (x, z, h, r) => [-1.5, 0, 1.5].every((o) => { const X = x + Math.sin(h) * o, Z = z + Math.cos(h) * o; return !T.house(X, Z, r) && used.free(X, Z, 0.9) && !hitsExtra(X, Z, 1.1) && !(strict && (wet(X, Z) || T.across(X, Z, Math.sin(h), Math.cos(h), 1.3))); }), hold = (x, z, h) => { for (const o of [-1.5, 0, 1.5]) used.take(x + Math.sin(h) * o, z + Math.cos(h) * o, 0.85); };
    yield* kerbs((r) => STREET.test(r.kind) && !toAirport(r) && (r.width >= 8 || (r.oneway && r.width >= 6)), 5, parkOff, ({ x, z, dx, dz, a, side, r, n, id, left }) => {
      if (strict && (K.noPark?.(r, side, x, z) || kerbAt(x - dz * side * 2.1, z + dx * side * 2.1) < 0.05 || kerbAt(x - dz * side * 3.2, z + dx * side * 3.2) < -0.3)) return; // the road goes on beyond this kerb: another lane, or the other half of the street
      if (r.oneway && r.width < 6.6 && side !== poleSide(r)) return; // on one side only, or nobody gets through
      if (parked >= most || left < 1.6 || hash(Math.floor(n / 6) * 77 + r.id % 9973 + side) < (r.kind === 'primary' ? 0.6 : r.kind === 'secondary' ? 0.4 : 0.1) ) return; const empty = hash(id) < (LITE ? 0.5 : 0.18), t0 = hash(id + 91), rough = tangled(x, z), smart = neat(x, z), k = K.parked ? K.parked.findIndex((v) => t0 < v) : t0 < (rough ? 0.2 : 0.27) ? 0 : t0 < (rough ? 0.42 : 0.5) ? 1 : t0 < (rough ? 0.62 : smart ? 0.86 : 0.76) ? 2 : t0 < (rough ? 0.72 : 0.9) ? 3 : t0 < (rough ? 0.82 : 0.95) ? 4 : 5; if (empty && hash(id + 92) > 0.6) return;
      if (T.joint(x, z, 6) || rush(x, z) || zebra(x, z, r, 3.4) || T.sea(x, z) || ![-2.3, 0, 2.3].every((o) => T.road(x + dx * o, z + dz * o, r) > 1.1)) return; const out = r.width / 2 + parkOff(r); for (const o of [-2, 2]) { if (Math.abs(T.road(x + dx * o, z + dz * o) - (out - r.width / 2)) > 0.6) return; } // stands along this road and on no other
      const h = a + (side < 0 && !r.oneway ? Math.PI : 0) + (hash(id + 7) - 0.5) * 0.05; if (!body(x, z, h, r.oneway ? 1.05 : 1.7)) return;
      if (empty) { if (!K.saved) return; // somebody keeps this place free
        if (!doors.some((d) => Math.hypot(d.x - x, d.z - z) < 8) && (hash(id + 90) > (rough ? 0.55 : 0.25) || !T.house(x - dz * side * 4, z + dx * side * 4, 1.5))) return; const X = x - dz * side * 0.35, Z = z + dx * side * 0.35, f = a + Math.PI / 2 * side, v = hash(id + 93), c = hash(id + 94); hold(x, z, h);
        if (v < 0.16) { add('jersey', { x: X, z: Z, a, c: 0xb3231c }); block(X, Z, a, 1.95, 0.55, 0.9); } else for (const o of v < 0.3 ? [0] : [-0.8, 0.8]) { const kind = v < 0.3 ? 'chained' : v < 0.52 ? 'chair' : v < 0.68 ? 'crates' : v < 0.86 ? 'tyre' : 'bucket'; put(kind, X + dx * o, Z + dz * o, f + (hash(id + o * 9) - 0.5) * 0.7, kind === 'chair' ? pick(CHAIR, c) : kind === 'chained' ? 0xb8a22e : pick(CRATE, c)); }
        return;
      }
      hold(x, z, h); if (!LITE && hash(id + 95) < (rough ? 0.014 : 0.005) * K.lorries && !T.house(x, z, 2)) { put('lorry', x, z, h, pick([0xe4e4de, 0x2c5f8c, 0xb9a14a, 0x8d9193], hash(id + 96)), 110); block(x, z, h, 4.7, 1.8, 2); return; }
      const lean = !LITE && k !== 4 && r.width < 11 && hash(id + 97) < (rough ? 0.2 : 0.09) * K.untidy && [-2, 0, 2].every((o) => { const X = x - dz * side * 0.75 + dx * o, Z = z + dx * side * 0.75 + dz * o; return !T.house(X, Z, 2.1) && used.free(X - dz * side * 0.7, Z + dx * side * 0.7, 0.35) && !zebra(X, Z, r, 4); }); if (lean) { const X = x - dz * side * 0.75, Z = z + dx * side * 0.75; if (mine(X, Z)) { x = X; z = Z; } } // two wheels on the pavement
      if (k === 4) { for (const o of [-1.7, -0.6, 0.5, 1.6]) if (hash(id + o * 8) < 0.75) { const X = x + dx * o, Z = z + dz * o, f = a + Math.PI / 2 * side + 0.25 + (hash(id + o * 9) - 0.5) * 0.2, was = parked; park(X, Z, f, id + Math.round(o * 10), 4); if (!LITE && parked > was && hash(id + 98) < 0.45) put('carrier', X, Z, f, pick(SCOOTER, hash(id + 99)), 50); } } else park(x + dx * (hash(id + 8) - 0.5) * 0.3, z + dz * (hash(id + 8) - 0.5) * 0.3, h, id, k);
    }, 2.5);
    yield* kerbs((r) => shops(r, t.x + 120, t.z + 120), 5, -0.15, ({ x, z, dx, dz, a, side, r, id }) => {
      if (side < 0 || parked >= most || !shops(r, x, z) || hash(id) < (LITE ? 0.45 : 0.12) || T.joint(x, z, 5) || zebra(x, z, r, 3.4) || !body(x, z, a, 1.1) || ![-2.2, 2.2].every((o) => { const d = T.road(x + dx * o, z + dz * o); return T.last?.r === r && d > -0.6; })) return; const v = hash(id + 91), k = v < 0.24 ? 0 : v < 0.46 ? 1 : v < 0.7 ? 2 : v < 0.82 || K.parked ? 3 : 5; hold(x, z, a); park(x, z, a + (hash(id + 7) - 0.5) * 0.08, id, k);
    }, 2.5);
    const bays = t.bays || [], take = strict ? Math.min(K.bays ?? 0.68, (most - parked) / Math.max(1, bays.length)) : 0; // elsewhere than in Beirut a big car park fills evenly, not from one end
    for (const [x, z, a] of bays) { // painted bays
      if (strict && K.shades?.length && mine(x, z) && !wet(x, z) && !T.across(x, z, Math.sin(a), Math.cos(a), 1)) shade(tools, x, z, a);
      if (parked >= most) break; const id = Math.abs(Math.round(x * 11 + z * 17)), v = hash(id + 91); if ((strict ? hash(id) >= take : hash(id) < 0.32) || !mine(x, z) || air(x, z) || rush(x, z) || !body(x, z, a, 1.05) || ![-2.2, 0, 2.2].every((o) => T.road(x + Math.sin(a) * o, z + Math.cos(a) * o) > -1.05 || T.last?.r.kind === 'service')) continue;
      hold(x, z, a); park(x, z, a + (hash(id + 6) < 0.5 ? Math.PI : 0) + (hash(id + 7) - 0.5) * 0.06, id, K.parked ? K.parked.findIndex((q) => v * 0.9 < q) : v < 0.36 ? 0 : v < 0.64 ? 1 : v < 0.94 ? 2 : 3); if (late()) { yield; clock = performance.now(); }
    }
    for (const a of t.bays ? [] : t.areas) {
      if (a.kind !== 'parking' || parked >= most) continue; let big = 0, th = 0; a.pts.forEach((p, i) => { const q = a.pts[(i + 1) % a.pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L > big) { big = L; th = Math.atan2(q[0] - p[0], q[1] - p[1]); } }); if (big < 8) continue;
      const s = Math.sin(th), c = Math.cos(th), [ox, oz] = a.pts[0], R = Math.ceil(Math.max(...a.pts.map((p) => Math.hypot(p[0] - ox, p[1] - oz)))), full = 0.45 + hash(Math.round(big * 7)) * 0.45; // rows along the longest side: two rows nose to nose, then a lane
      for (let row = -Math.ceil(R / 8.2) * 2; row * 8.2 < R * 2 && parked < most; row++) for (let u = -R; u < R && parked < most; u += 2.7) { const v = (row >> 1) * 16.4 + (row & 1 ? 5 : 0) + 2.7, x = ox + s * u + c * v, z = oz + c * u - s * v; if (late()) { yield; clock = performance.now(); } if (!mine(x, z) || air(x, z)) continue; const h = th + Math.PI / 2, fx = Math.sin(h), fz = Math.cos(h), id = Math.abs(Math.round(x * 11 + z * 17));
        if (hash(id) > full || ![-2.3, 0, 2.3].every((o) => inArea(x + fx * o, z + fz * o, a) && T.road(x + fx * o, z + fz * o) > 0.5) || !body(x, z, h, 1.05)) continue; const k = hash(id + 91); hold(x, z, h); park(x, z, h + (hash(id + 6) < 0.5 ? Math.PI : 0) + (hash(id + 7) - 0.5) * 0.06, id, k < 0.36 ? 0 : k < 0.64 ? 1 : k < 0.94 ? 2 : 3); }
    }

    // ---------- blocks and bollards on the pavement ----------
    yield* kerbs((r) => MAIN.test(r.kind), 2.15, 0.45, ({ x, z, dx, dz, a, side, r, n, id }) => {
      const h = hash(Math.floor(n / 6) * 19 + r.id % 991 + side * 3), tidy = neat(x, z); if (h > (tidy ? 0.34 : 0.2) || h < K.noBlocks || n % 6 === 5 || rush(x, z) || !paved(x, z) || zebra(x, z, r, 1.8) || T.road(x, z) < 0.3 || T.joint(x, z, 3) || T.house(x, z, 0.8) || hitsExtra(x, z, 0.8) || atDoor(x, z, 1.7)) return;
      if (h < 0.045 && used.free(x, z, 0.75)) { add('jersey', { x, z, a: a + (hash(id) - 0.5) * 0.1, c: hash(Math.floor(n / 6) * 23 + r.id % 991) < 0.3 ? 0xb3231c : 0xa8a39a }); used.take(x, z, 0.85); block(x, z, a, 1.95, 0.55, 0.9); } else if (h >= 0.2 && h < 0.34) { // planters of concrete
        const X = x - dz * side * 0.12, Z = z + dx * side * 0.12; if (n % 2 || !used.free(X, Z, 0.7) || !strip(X, Z, 1.7) || T.road(X, Z) < 0.45) return; put('planter', X, Z, a + Math.PI / 2 * side, 0, 80); used.take(X, Z, 0.6); block(X, Z, a, 0.9, 0.72, 0.6);
        if (hash(id + 3) < 0.85) { const y = gy(X, Z) + 0.5; add('shrub', { x: X, z: Z, y, a: hash(id) * 6.28, s: 0.55 + hash(id + 1) * 0.25, rgb: hash(id + 5) < 0.15 ? BOUGAIN : IVY }); }
      } else if (!LITE && h >= 0.045 && h < 0.2 && used.free(x, z, 0.3)) { const w = hash(id + 13); if (w < 0.07) return; add('bollard', { x, z, a, tilt: w < 0.13 ? 0.45 * (hash(id + 14) - 0.3) : 0, roll: w < 0.17 ? 0.5 * (hash(id + 15) - 0.5) : 0, sy: w > 0.17 && w < 0.2 ? 0.45 : 1 }); /* now and then one is gone, bent or broken off */ used.take(x, z, 0.2); block(x, z, a, 0.12, 0.12, 0.8); }
    });

    // ---------- small bins on posts, where people shop ----------
    yield* kerbs((r) => STREET.test(r.kind) && !swift(r), 13, 0.42, ({ x, z, a, side, r, id }) => {
      if (hash(id + 64) < 0.3 || !doors.some((d) => Math.abs(d.x - x) < 14 && Math.abs(d.z - z) < 14) || rush(x, z) || !paved(x, z) || T.road(x, z) < 0.25 || T.joint(x, z, 1.5) || T.house(x, z, 1.1) || zebra(x, z, r, 1.5) || atDoor(x, z, 1.3) || !used.free(x, z, 0.35) || litter.some((q) => Math.hypot(q[0] - x, q[1] - z) < 38)) return;
      put('bin', x, z, a - Math.PI / 2 * side, pick(BINS, hash(r.id % 911)), 55); litter.push([x, z]); used.take(x, z, 0.35); poles.push({ x, z }); block(x, z, 0, 0.3, 0.3, 1.1);
    }, 6);

    // ---------- parking meters, generators in their cages, water tanks ----------
    yield* kerbs((r) => STREET.test(r.kind) && r.width >= 7.5 && !swift(r), 15, 0.4, ({ x, z, dx, dz, a, side, r, id }) => {
      if (!neat(x, z) || hash(r.id % 769 + side) < 0.4 || hash(id + 8) < 0.2 || !paved(x, z) || T.road(x, z) < 0.25 || T.joint(x, z, 5) || !strip(x, z, 1.3) || zebra(x, z, r, 2) || !used.free(x, z, 0.35)) return; put('meter', x, z, a - Math.PI / 2 * side, 0, 45); used.take(x, z, 0.3); poles.push({ x, z }); block(x, z, 0, 0.12, 0.12, 1.3);
    }, 9);
    yield* kerbs((r) => SMALL.test(r.kind) || r.kind === 'tertiary', 71, 0, ({ x, z, dx, dz, a, side, r, id }) => {
      if (!K.generators || hash(id + 9) > (tangled(x, z) ? 0.75 : 0.22) || calm(x, z, 30) || rush(x, z) || T.joint(x, z, 9)) return; for (const o of [1.6, 2.6, 3.8, 5.2, 6.8]) { const X = x - dz * side * o, Z = z + dx * side * o; if (!mine(X, Z) || !t.kerb || t.kerb(X, Z) < 0.9 || ![-1.1, 0, 1.1].every((e) => { const u = X + dx * e, v = Z + dz * e; return T.road(u, v) > 0.8 && !T.house(u, v, 0.75) && used.free(u, v, 0.8) && !T.path(u, v, 0.7) && !hitsExtra(u, v, 0.8); }) || doors.some((q) => Math.hypot(q.x - X, q.z - Z) < 3 + (q.w || 3) / 2) || (o < 3 && !strip(X, Z, 1.9))) continue;
        const f = a + Math.PI / 2 * side; for (const e of [-1, 0, 1]) used.take(X + dx * e, Z + dz * e, 0.8); if (hash(id + 10) < 0.72) { put('generator', X, Z, f, pick(GENSET, hash(id + 11)), 95); block(X, Z, a, 2.4, 1.15, 2); } else for (const e of [-0.6, 0.6]) { put('tank', X + dx * e, Z + dz * e, f, hash(id + 12) < 0.5 ? 0x2b5f93 : 0x1b1d1f, 85); block(X + dx * e, Z + dz * e, a, 1, 1, 1.5); } break; }
    }, 29);

    // ---------- at the doors of shops and houses: pots, cartons, crates, climbers ----------
    for (const [n, f] of t.fronts.entries()) {
      const d = f.at, id = Math.abs(Math.round(d.x * 13 + d.z * 7)) + n; if (late()) { yield; clock = performance.now(); } if (!mine(d.x, d.z) || d.host?.landmark) continue; const tx = -d.nz, tz = d.nx, a = Math.atan2(d.nx, d.nz), w = Math.min(6, d.w || 3) / 2;
      const at = (s, out) => [d.x + tx * s + d.nx * out, d.z + tz * s + d.nz * out], ok = (p, r) => mine(...p) && paved(...p) && T.road(...p) > 1.5 && used.free(...p, r) && !T.house(...p, 0.12), v = hash(id + 1);
      if (v < 0.3) for (const s of v < 0.12 ? [-1, 1] : [v < 0.2 ? 1 : -1]) { const p = at(s * (w + 0.3), 0.34); if (!ok(p, 0.25)) continue; const old = tangled(...p) && hash(id + 2) < 0.6, y = gy(...p); put(old ? 'tin' : 'pot', ...p, a, pick(old ? TIN : CLAY, hash(id + 3)), 45); used.take(...p, 0.25); add('shrub', { x: p[0], z: p[1], y: y + 0.34, a: hash(id + s) * 6.28, s: 0.34 + hash(id + 4) * 0.16, sy: 0.4 + hash(id + 5) * 0.55, rgb: hash(id + 6) < 0.14 ? BOUGAIN : IVY, lim: 50 }); }
      else if (v < 0.5 && K.cartons) { const p = at((v < 0.4 ? 1 : -1) * (w + 0.4), 0.4); if (ok(p, 0.4)) { put(v < 0.36 ? 'carton' : v < 0.42 ? 'flat' : 'crates', ...p, a + (hash(id + 2) - 0.5) * 0.4, pick(CRATE, hash(id + 3)), 50); used.take(...p, 0.4); } }
    }

    // ---------- trees in parks, woods, yards and cemeteries ----------
    const golf = t.areas.find((a) => /golf/i.test(a.name)); // greens and fairways are laid out freely by landmarks/airport.js, but hardly within 9 m of the edge of the course
    const onGolf = (x, z) => t.greens ? t.greens.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2]) : golf && inArea(x, z, golf) && edge(x, z, golf.pts) > 9;
    const grow = (x, z, r) => open(x, z, r) && used.free(x, z, r) && !T.path(x, z) && !atDoor(x, z, 2) && !atSite(x, z, 0.6);
    for (const [x, z] of t.trees) { if (late()) { yield; clock = performance.now(); } if (!mine(x, z) || !grow(x, z, 0.9) || onGolf(x, z)) continue; const id = Math.abs(Math.round(x * 7 + z * 13)), v = hash(id + 77); plant(K.trees ? sort(shoreline(x, z) ? 'sea' : 'park', id, 0) : T.boulevard(x, z) && shoreline(x, z) ? 5 : v < 0.55 ? Math.floor(v * 3.6) : v < 0.68 ? 2 : v < 0.8 ? 3 : v < 0.9 ? 4 : 6, x, z, id); }
    for (const q of t.things) if (q.kind === 'tree_row' && q.line) for (let i = 1; i < q.line.length; i++) { const [ax, az] = q.line[i - 1], [bx, bz] = q.line[i], m = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 7)); for (let k = 0; k < m; k++) { if (late()) { yield; clock = performance.now(); } const x = ax + (bx - ax) * (k + 0.5) / m, z = az + (bz - az) * (k + 0.5) / m; if (mine(x, z) && grow(x, z, 0.8) && !onGolf(x, z)) plant(sort('row', Math.round(q.line[0][0]), Math.floor(hash(Math.round(q.line[0][0])) * 2)), x, z, Math.abs(Math.round(x * 7 + z * 13))); } }
    for (const [kind, step, share] of [['wood', 6.6, 0.88], ['grass', 12, 0.5], ['yard', 11, 0.45], ['cemetery', 13, 0.5]]) {
      const areas = t.areas.filter((a) => a.kind === kind); if (!areas.length) continue; const all = kind === 'grass' ? t.areas.filter((a) => /^(pitch|pool|water|parking|plaza|sand|rock)$/.test(a.kind)) : [];
      for (let i = Math.floor(t.x / step); i * step < t.x + t.size; i++) for (let j = Math.floor(t.z / step); j * step < t.z + t.size; j++) {
        const id = Math.abs(i * 7919 + j * 104729 + step * 10 | 0), x = (i + 0.1 + hash(id) * 0.8) * step, z = (j + 0.1 + hash(id + 1) * 0.8) * step; if (late()) { yield; clock = performance.now(); } if (hash(id + 2) > share * K.planted || !mine(x, z)) continue;
        const a = areas.find((q) => inArea(x, z, q)); if (!a || all.some((q) => inArea(x, z, q)) || !grow(x, z, kind === 'yard' ? 1.7 : 1.3) || shoreline(x, z) || onGolf(x, z)) continue; const v = hash(id + 77);
        plant(K.trees ? sort(kind === 'yard' ? 'yard' : 'park', id, 0) : kind === 'cemetery' ? 3 : kind === 'wood' ? (v < 0.82 ? 6 : v < 0.92 ? 3 : 0) : kind === 'yard' ? (v < 0.45 ? 0 : v < 0.62 ? 2 : v < 0.78 ? 3 : v < 0.9 ? 4 : 1) : v < 0.36 ? 6 : v < 0.62 ? 1 : v < 0.75 ? 2 : v < 0.85 ? 3 : v < 0.93 ? 4 : 0, x, z, id, 1, hash(id + 35) < 0.55 ? 115 + hash(id + 36) * 130 : 0); // in a wood, half of them are not missed from afar
      }
    }

    // Low scrub on bare rock and on the Dalieh headland.
    if (rocks.length || (K.scrub || []).some((q) => near(q, t.x + 120, t.z + 120, q[2] * 2))) for (let i = Math.floor(t.x / 7); i * 7 < t.x + t.size; i++) for (let j = Math.floor(t.z / 7); j * 7 < t.z + t.size; j++) {
      const id = Math.abs(i * 7919 + j * 104729 + 3), x = (i + hash(id)) * 7, z = (j + hash(id + 1)) * 7; if (late()) { yield; clock = performance.now(); }
      if (hash(id + 2) < 0.6 || !mine(x, z) || inPort(x, z) || !(among(K.scrub, x, z) || rocks.some((a) => inArea(x, z, a))) || !open(x, z, 1) || T.path(x, z) || atSite(x, z, 0.6)) continue; add('shrub', { x, z, y: gy(x, z) - 0.06, a: hash(id + 3) * 6.28, s: 0.6 + hash(id + 4) * 0.7, sy: 0.4 + hash(id + 5) * 0.4, c: [0xc9cf9a, 0xd9c890, 0xb8bd8c][Math.floor(hash(id + 6) * 3)] });
    }

    yield; for (const [ring, h] of solid) { const owner = { prop: true, pts: ring, h, minH: 0, kind: 'prop' }; for (let i = 0; i < ring.length; i++) wide.wall(t, ring[i], ring[(i + 1) % ring.length], h, owner); if (late()) { yield; clock = performance.now(); } }
    yield; pools.put(t.key, t.x, t.z, lists); t.propCounts = Object.fromEntries([...lists].map(([k, l]) => [k, l.length])); return null;
  },
  get pools() { return pools; }, get town() { return town; },
};
