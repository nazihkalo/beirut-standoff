// Street life: trees, parked cars, lamps, signals, signs, barriers and other street furniture.
// Placement is worked out once from the road geometry; `Field` then draws only what the camera can see, one draw call per kind.
import * as THREE from 'three';
import { buildingAt, hash, inRing, onRoad, WORLD_R, WallGrid } from './world.js';
import { tileOf, TILE } from './kit.js';
import { EXTRA } from './places/beirut.js';
import { hardMaterial, foliageMaterial, signMaterial, carModels, furniture, treeModels, palmTree, cypressTree, SignSheet, frontQuad, pigeonMaterial } from './props-models.js';
import { mirrored } from './wide/props-shapes.js'; // the arm of a signal must reach over the road, on its left
import { asset, handOver, once } from './device.js';
import { stand, clear as unstand } from './ads/standing.js';
import { texture } from './grab.js';
import { pictures } from './pictures.js';

let tex = null;
export const preload = once(async () => {
  const l = pictures(), get = (n) => texture(l, new URL(asset('./assets/props/' + n), import.meta.url).href);
  const [map, alpha] = await Promise.all([get('foliage.webp'), get('foliage-alpha.webp')]);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = alpha.anisotropy = 4; tex = { map: handOver(map), alpha: handOver(alpha) };
});

const PAINT = [0xe9eae8, 0xe9eae8, 0xdfe1e0, 0xf2f2ee, 0xa9adb0, 0xa9adb0, 0x8b9094, 0x14161a, 0x14161a, 0x1c1f24, 0x4a4e53, 0x5d6266, 0x24324f, 0x2b3f6b, 0x6d1d1f, 0x8a8069, 0x37423a];
const LATIN = { 'شارع الأمير بشير': 'Rue Emir Bachir', 'شارع جورج حداد': 'Rue Georges Haddad', 'شارع بشارة الخوري': 'Rue Béchara El Khoury', 'شارع مونو': 'Rue Monnot', 'شارع ويغان': 'Rue Weygand', 'شارع فوش': 'Rue Foch', 'شارع أللنبي': 'Rue Allenby', 'شارع المعرض': 'Rue Maarad', 'شارع المصارف': 'Rue des Banques', 'شارع رياض الصلح': 'Rue Riad El Solh', 'طريق الشام': 'Rue de Damas', 'شارع الجميزة': 'Rue Gemmayzé', 'شارع عبد الحميد كرامي': 'Rue Abdel Hamid Karamé', 'شارع المرفأ': 'Rue du Port', 'شارع طرابلس': 'Rue Trablos', 'شارع هوفلين': 'Rue Huvelin', 'شارع سوريا': 'Rue de Syrie', 'شارع باستور': 'Rue Pasteur', 'شارع سعد زغلول': 'Rue Saad Zaghloul', 'شارع فخر الدين': 'Rue Fakhreddine', 'شارع أحمد الداعوق': 'Rue Ahmad Daouk', 'شارع عمر الداعوق': 'Rue Omar Daouk', 'شارع وادي أبو جميل': 'Rue Wadi Abou Jmil', 'شارع العازرية': 'Rue Azarieh', 'شارع اللعازارية': 'Rue Azarieh', 'شارع بيبلوس': 'Rue Byblos', 'شارع سرسق': 'Rue Sursock', 'شارع الأرجنتين': "Rue d'Argentine", 'شارع الأروغواي': "Rue d'Uruguay", 'جادة شارل الحلو': 'Ave Charles Hélou', 'جادة الرئيس اللواء فؤاد شهاب': 'Ave Fouad Chéhab', 'شارع فرانسوا الحج': 'Rue François El Hajj', 'شارع الكبوشية': 'Rue des Capucins', 'شارع خندق الغميق': 'Rue Khandak El Ghamik', 'شارع مار منصور': 'Rue Saint-Vincent', 'شارع المطران': 'Rue Al Moutran', 'شارع الشيخ محمد الجسر': 'Rue Cheikh M. El Jisr' };

/** Draws many copies of a few models. Copies are sorted into 160 m tiles; only those near and in view are sent to the GPU. */
class Field {
  constructor(scene, heightAt) {
    this.heightAt = heightAt; this.kinds = []; this.group = new THREE.Group(); this.group.name = 'props'; scene.add(this.group);
    this.at = new THREE.Vector3(1e9, 0, 0); this.dir = new THREE.Vector3(); this.fov = 0; this.fr = new THREE.Frustum(); this.pm = new THREE.Matrix4(); this.sp = new THREE.Sphere();
    const before = scene.onBeforeRender; scene.onBeforeRender = (...a) => { before?.apply(scene, a); this.update(a[2]); };
  }
  /** levels: [{ geo, mat, to, shadow }] nearest first. `to` is the distance in metres where that level ends. */
  /** `cast` = { geo, mat, to }: one light stand-in that throws the shadows for all levels and is never drawn itself. */
  kind(levels, items, { radius = 3, y = 1.5, extra, cast } = {}) {
    if (!items.length) return;
    const tiles = new Map(), n = items.length;
    for (const it of items) { const k = tileOf(it.x, it.z); if (!tiles.has(k)) tiles.set(k, { x: (Math.floor(it.x / TILE) + 0.5) * TILE, z: (Math.floor(it.z / TILE) + 0.5) * TILE, items: [] }); tiles.get(k).items.push(it); }
    const E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), c = new THREE.Color();
    for (const it of items) {
      it.m = new THREE.Matrix4().compose(P.set(it.x, it.y ?? this.heightAt(it.x, it.z), it.z), Q.setFromEuler(E.set(it.tilt || 0, it.a || 0, it.roll || 0, 'YXZ')), S.set(it.s || 1, it.sy || it.s || 1, it.sz || it.s || 1)).elements;
      c.setHex(it.c ?? 0xffffff); it.rgb = [c.r, c.g, c.b];
    }
    let from = 0;
    const lv = levels.map((l) => {
      const band = new THREE.InstancedBufferAttribute(new Float32Array([from, l.to]), 2, false, 1e6); // one value for all copies
      const geo = l.geo, start = from; geo.setAttribute('band', band); from = l.to; const m = new THREE.InstancedMesh(geo, l.mat, n); m.frustumCulled = false; m.castShadow = !cast && l.shadow !== false; m.receiveShadow = true; m.count = 0;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
      let ex = null; if (extra) { ex = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); ex.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(extra, ex); }
      this.group.add(m); return { m, ex, to: l.to, lo: start && (start - 4) ** 2, hi: (l.to + 4) ** 2 };
    });
    let shade = null; if (cast) {
      const m = new THREE.InstancedMesh(cast.geo, cast.mat, n); m.frustumCulled = false; m.castShadow = true; m.count = 0; m.name = 'caster'; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.group.add(m);
      const q = shade = { m, n: 0, hi: cast.to * cast.to }; m.onBeforeShadow = () => { m.count = q.n; }; m.onBeforeRender = () => { m.count = 0; };
    }
    this.kinds.push({ shade, tiles: [...tiles.values()], lv, radius, y, extra, far: levels.at(-1).to });
  }
  /** Lower quality: the simpler models start nearer. What is seen from far away (over 200 m) keeps its range. */
  setDetail(D) {
    this.detail = D; this.at.x = 1e9;
    for (const k of this.kinds) { let lo = 0; for (const l of k.lv) { const hi = l.to > 200 ? l.to : l.to * D; l.m.geometry.attributes.band.array.set([lo, hi]); l.m.geometry.attributes.band.needsUpdate = true; l.lo = lo && (lo - 4) ** 2; l.hi = (hi + 4) ** 2; lo = hi; } k.far = lo; }
  }
  update(cam) {
    foliageMaterial.time.value = performance.now() / 1000 % 3600;
    if (!cam?.isPerspectiveCamera) return;
    const e = cam.matrixWorld.elements, x = e[12], y = e[13], z = e[14], d = this.dir;
    const D = this.group.parent?.userData.detail ?? 1; if (D !== this.detail) this.setDetail(D); // render.js sets it with the quality level
    if ((x - this.at.x) ** 2 + (y - this.at.y) ** 2 + (z - this.at.z) ** 2 < 4 && -(d.x * e[8] + d.y * e[9] + d.z * e[10]) > 0.9975 && Math.abs(cam.fov - this.fov) < 3) return;
    const jump = Math.hypot(x - this.at.x, z - this.at.z) > 20; this.at.set(x, y, z); d.set(-e[8], -e[9], -e[10]); this.fov = cam.fov;
    this.fr.setFromProjectionMatrix(this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const sp = this.sp; if (this.scatter?.update(x, y, z, this.fr, jump)) this.at.x = 1e9; // more cells to fill next frame
    for (const k of this.kinds) {
      for (const l of k.lv) l.n = 0; const q = k.shade; if (q) q.n = 0;
      for (const t of k.tiles) {
        const away = Math.hypot(t.x - x, t.z - z); if (away > k.far + 114) continue;
        sp.center.set(t.x, 4, t.z); sp.radius = 130; if (away > 160 && !this.fr.intersectsSphere(sp)) continue;
        for (const it of t.items) {
          const d2 = (it.x - x) ** 2 + (it.z - z) ** 2 + y * y * 0.5; if (d2 > k.lv.at(-1).hi) continue;
          if (d2 > 1600) { sp.center.set(it.x, k.y, it.z); sp.radius = k.radius + 5 + Math.sqrt(d2) * 0.08; if (!this.fr.intersectsSphere(sp)) continue; }
          if (q && d2 < q.hi) q.m.instanceMatrix.array.set(it.m, q.n++ * 16);
          for (const l of k.lv) if (d2 >= l.lo && d2 < l.hi) { const i = l.n++; l.m.instanceMatrix.array.set(it.m, i * 16); l.m.instanceColor.array.set(it.rgb, i * 3); if (l.ex) l.ex.array.set(it.ex, i * 4); } // both levels while they cross-fade
        }
      }
      if (q) { const a = q.m.instanceMatrix; q.m.count = q.n; q.m.visible = q.n > 0; a.clearUpdateRanges(); a.addUpdateRange(0, q.n * 16); a.needsUpdate = true; }
      for (const l of k.lv) {
        l.m.count = l.n; l.m.visible = l.n > 0; if (!l.n) continue;
        for (const [a, s] of [[l.m.instanceMatrix, 16], [l.m.instanceColor, 3], [l.ex, 4]]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, l.n * s); a.needsUpdate = true; }
      }
    }
  }
}

/** Small ground detail near the camera only: 8 m cells, made the first time they come within reach. `fill(i, j, add)` calls add(kind, x, y, z, turn, size, colour). */
class Scatter {
  constructor(group, kinds, fill, reach = 40) {
    this.cells = new Map(); this.fill = fill; this.reach = reach; this.sp = new THREE.Sphere();
    this.kinds = kinds.map(({ geo, mat, cap, to = reach }) => {
      geo.setAttribute('band', new THREE.InstancedBufferAttribute(new Float32Array([0, to - 4]), 2, false, 1e6));
      const m = new THREE.InstancedMesh(geo, mat, cap); m.frustumCulled = false; m.receiveShadow = true; m.count = 0; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); group.add(m); return { m, cap, to };
    });
  }
  make(i, j) {
    const out = this.kinds.map(() => [[], []]), c = new THREE.Color();
    this.fill(i, j, (k, x, y, z, a, s, hex, sy = s, lift = 1) => { const C = Math.cos(a) * s, S = Math.sin(a) * s; out[k][0].push(C, 0, -S, 0, 0, sy, 0, 0, S, 0, C, 0, x, y, z, 1); c.setHex(hex).multiplyScalar(lift); out[k][1].push(c.r, c.g, c.b); });
    return out.map(([m, c]) => [new Float32Array(m), new Float32Array(c)]);
  }
  update(x, y, z, fr, jump) {
    const R = this.reach, t0 = performance.now(); let more = false; for (const k of this.kinds) k.n = 0;
    if (y < 30) for (let i = Math.floor((x - R) / 8); i <= Math.floor((x + R) / 8); i++) for (let j = Math.floor((z - R) / 8); j <= Math.floor((z + R) / 8); j++) {
      const cx = i * 8 + 4, cz = j * 8 + 4, d = Math.hypot(cx - x, cz - z); if (d > R + 4) continue;
      const key = i * 10007 + j; let cell = this.cells.get(key);
      if (!cell) { if (!jump && performance.now() - t0 > 2.5) { more = true; continue; } this.cells.set(key, cell = this.make(i, j)); }
      this.sp.center.set(cx, 0.3, cz); this.sp.radius = 9; if (d > 12 && !fr.intersectsSphere(this.sp)) continue;
      cell.forEach(([m, c], q) => { const k = this.kinds[q], n = m.length / 16; if (!n || k.n + n > k.cap || d > k.to + 4) return; k.m.instanceMatrix.array.set(m, k.n * 16); k.m.instanceColor.array.set(c, k.n * 3); k.n += n; });
    }
    if (this.cells.size > 1500) this.cells.clear();
    for (const { m, n } of this.kinds) { m.count = n; m.visible = n > 0; for (const [a, s] of [[m.instanceMatrix, 16], [m.instanceColor, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * s); a.needsUpdate = true; } }
    return more;
  }
}

/** Distance from a point to every road segment close by. */
function roadIndex(roads) {
  const g = new WallGrid();
  for (const r of roads) for (let i = 1; i < r.pts.length; i++) g.add(r.pts[i - 1], r.pts[i], r.width, r);
  const dist = (s, x, z) => { const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - s.ax - dx * t, z - s.az - dz * t); };
  return { near: (x, z, R) => [...g.near(x - R, z - R, x + R, z + R)].map((s) => ({ r: s.owner, d: dist(s, x, z) })).filter((q) => q.d < R) };
}

/** Keeps things from standing inside each other. */
class Spots {
  constructor() { this.m = new Map(); }
  free(x, z, r) { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of this.m.get((Math.floor(x / 8) + i) + ',' + (Math.floor(z / 8) + j)) || []) if (Math.hypot(q[0] - x, q[1] - z) < q[2] + r) return false; return true; }
  take(x, z, r) { const k = Math.floor(x / 8) + ',' + Math.floor(z / 8); if (this.m.has(k)) this.m.get(k).push([x, z, r]); else this.m.set(k, [[x, z, r]]); }
}

/** `ground` may give marked parking bays [x, z, heading] and heightAt(x, z), because streets lie a little below the pavement. */
export function buildProps(scene, w, { bays = [], crossings = [], heightAt = () => 0 } = {}) {
  const field = new Field(scene, heightAt), hard = hardMaterial(), F = furniture(), warm = Math.abs(w.lat ?? 34) < 40;
  const drivable = w.roads.filter((r) => r.drivable), near = roadIndex(drivable), tarmac = onRoad(w.roads), kept = (x, z) => (w.clear || []).some((c) => x > c[0] && x < c[1] && z > c[2] && z < c[3]), blocked = (x, z) => tarmac(x, z) || kept(x, z), used = new Spots(), walls = w.walls;
  const wet = w.areas.filter((a) => a.kind === 'water'), inWater = (x, z) => wet.some((a) => inRing(x, z, a.pts) && !a.holes.some((h) => inRing(x, z, h)));
  const inBuilding = buildingAt(w.buildings);
  const roomy = (x, z, r) => !walls.resolve(x, z, r).hit && !inBuilding(x, z);
  const doors = (w.fronts || []).map((f) => f.at).filter(Boolean), atDoor = (x, z, r) => doors.some((a) => Math.hypot(a.x + a.nx * 1.5 - x, a.z + a.nz * 1.5 - z) < r);
  const spawn = w.graph.nodes[w.spawn], solid = []; // low walls added at the end
  const box = (x, z, h, len, wid) => { const s = Math.sin(h), c = Math.cos(h), L = len / 2, W = wid / 2; return [[-W, -L], [W, -L], [W, L], [-W, L]].map(([a, b]) => [x + c * a + s * b, z - s * a + c * b]); };

  // What the ground looks like away from streets and houses; follows the same rules as the ground painter.
  const spot = (la, lo) => { const [x, z] = w.toLocal(la, lo); return Math.hypot(x, z) < 1500 ? [x, z] : null; }, square = spot(33.89606, 35.50712), etoile = spot(33.89655, 35.50445);
  const segDist = (x, z, a, b) => { const ex = b[0] - a[0], ez = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez || 1))); return Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t); };
  // Beirut: Martyrs' Square and the streets beside the mosque are treeless; crowd barriers line the mosque's east kerb.
  const kerbA = square && spot(33.89576, 35.50670), kerbB = square && spot(33.89496, 35.50642), eastKerb = (x, z, r) => !!square && /بشارة/.test(r?.name || '') && segDist(x, z, kerbA, kerbB) < 16;
  const treeless = (x, z, r) => !!square && !/الأمير بشير/.test(r?.name || '') && (Math.hypot(x - square[0], z - square[1]) < 130 || segDist(x, z, kerbA, kerbB) < 32);
  const houses = new WallGrid(), walks = roadIndex(w.roads.filter((r) => !r.drivable)), rough = w.areas.map((a) => ({ a, x0: Math.min(...a.pts.map((p) => p[0])), x1: Math.max(...a.pts.map((p) => p[0])), z0: Math.min(...a.pts.map((p) => p[1])), z1: Math.max(...a.pts.map((p) => p[1])) })).reverse();
  for (const s of walls.segs) if (!s.owner?.prop) houses.add([s.ax, s.az], [s.bx, s.bz], 0, s.owner);
  const home = w.lat > 33.8 && w.lat < 33.96 && w.lon > 35.44 && w.lon < 35.6, areaAt = (x, z) => rough.find((q) => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1 && inRing(x, z, q.a.pts) && !q.a.holes.some((h) => inRing(x, z, h)))?.a.kind;
  // Beirut's unmapped ground really is empty lots. Elsewhere it may be a square nobody drew, so only mapped car parks and dirt get cars, heaps and fences.
  const isLot = (x, z) => home || /^(parking|dirt)$/.test(areaAt(x, z) || '');
  const groundAt = (x, z) => { // 'bare', 'green' or null
    if (Math.hypot(x, z) > WORLD_R + 30 || kept(x, z) || (etoile && Math.hypot(x - etoile[0], z - etoile[1]) < 137)) return null;
    if (near.near(x, z, 13).some(({ r, d }) => d < r.width / 2 + (r.kind === 'service' ? 6 : 2.8)) || walks.near(x, z, 5).some(({ r, d }) => d < r.width / 2 + 0.4)) return null;
    const on = areaAt(x, z);
    if (square && on !== 'parking' && on !== 'dirt' && Math.hypot(x - square[0] - 30, z - square[1] - 25) < 106) return null; if (on === 'water' || on === 'cemetery' || on === 'plaza' || on === 'pitch' || inBuilding(x, z)) return null; if (on === 'grass' || on === 'wood') return 'green';
    for (const s of houses.near(x - 40, z - 40, x + 40, z + 40)) { const d = segDist(x, z, [s.ax, s.az], [s.bx, s.bz]), b = s.owner?.host || s.owner; if (d < (on && on !== 'parking' ? 1 : b?.landmark && b.area > 500 ? Math.max(12.5, Math.min(40, Math.sqrt(b.area) * 0.64)) : 12.5)) return null; }
    return 'bare';
  };

  // Coarse map of the bare ground: 10 m cells joined into lots, so that edges, big car parks and tyre marks can be told apart.
  const LOT = 10, LN = Math.ceil(WORLD_R / LOT), bare = new Map(), lotKey = (i, j) => (i + 500) * 1000 + j + 500, lotAt = (x, z) => bare.get(lotKey(Math.round(x / LOT), Math.round(z / LOT))), openLots = [];
  for (let i = -LN; i <= LN; i++) for (let j = -LN; j <= LN; j++) if (Math.hypot(i, j) <= LN && isLot(i * LOT, j * LOT) && groundAt(i * LOT, j * LOT) === 'bare') bare.set(lotKey(i, j), { i, j, lot: null });
  for (const c of bare.values()) if (!c.lot) { const lot = c.lot = { cells: [c] }; for (let n = 0; n < lot.cells.length; n++) { const q = lot.cells[n]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const o = bare.get(lotKey(q.i + a, q.j + b)); if (o && !o.lot) { o.lot = lot; lot.cells.push(o); } } } openLots.push(lot); }
  for (const c of bare.values()) { let n = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (bare.has(lotKey(c.i + a, c.j + b))) n++; c.edge = n < 9; }
  openLots.sort((a, b) => b.cells.length - a.cells.length);

  // Empty plots: a fence round the outline, with a building site or a garden inside. First, so that nothing else is put in the way.
  for (const [x, z] of crossings) { // both ends of every zebra stay open
    let best = null, bd = 12; for (const { r, d } of near.near(x, z, 6)) if (d < bd) { bd = d; best = r; } if (!best) continue;
    let ux = 0, uz = 1, sd = 1e9; for (let i = 1; i < best.pts.length; i++) { const a = best.pts[i - 1], b = best.pts[i], d = segDist(x, z, a, b), L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < sd && L > 0.01) { sd = d; ux = (b[0] - a[0]) / L; uz = (b[1] - a[1]) / L; } }
    for (const s of [-1, 1]) for (const k of [-1, 1.2]) for (const o of [-1.1, 1.1]) { const q = s * (best.width / 2 + k); used.take(x - uz * q + ux * o, z + ux * q + uz * o, 1.7); }
  }
  const mosque = scene.getObjectByName('al-amin-mosque'); if (mosque) for (const [x, z, r] of [[-47, 18.4, 4], [-45.6, 28.6, 2.2], [-50, 26.5, 2.5], [-54, 26.7, 2.5]]) used.take(mosque.position.x + x, mosque.position.z + z, r); // its tent, booth and flags
  const fence = [], hedge = [], gardenWall = [], cranes = [], frames = [], greens = [], letters = [];
  for (const b of w.buildings) {
    if (!b.lot) continue;
    const note = EXTRA.notes?.[b.id] || '', kind = /hedge/.test(note) ? 'hedge' : /garden|overgrown/.test(note) ? 'wall' : 'site', list = { hedge, wall: gardenWall, site: fence }[kind], tallOne = /One Independence/.test(note), high = tallOne ? 4.5 : kind === 'wall' ? 2.1 : kind === 'hedge' ? 1.9 : 2.4;
    const c = /black/.test(note) ? 0x1b1d20 : /red/.test(note) ? 0x9c2a22 : /painted/.test(note) ? 0x3f7f86 : [0xb9bec0, 0x5b7f92, 0x6f8a6a][Math.floor(hash(b.id) * 3)], owner = { prop: true, pts: b.pts, h: high, minH: 0, kind: 'fence' };
    b.pts.forEach((p, i) => {
      const q = b.pts[(i + 1) % b.pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / 2.4)), at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      for (let k = 0; k < n; k++) { const [x, z] = at((k + 0.5) / n); if (blocked(x, z)) continue; const a = Math.atan2(-(q[1] - p[1]), q[0] - p[0]), out = inRing(x + Math.sin(a) * 0.3, z + Math.cos(a) * 0.3, b.pts) ? Math.PI : 0; list.push({ x, z, y: 0, a: a + out, s: L / n, sy: tallOne ? 4.5 / 2.45 : 1, sz: 1, c: kind === 'site' ? c : 0xffffff }); if (!w.propWalls) walls.add(at(k / n), at((k + 1) / n), high, owner); }
    });
    if (tallOne) b.pts.forEach((p, i) => { // stencilled name on the long sides
      const q = b.pts[(i + 1) % b.pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 20) return; let a = Math.atan2(-(q[1] - p[1]), q[0] - p[0]); const x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2;
      if (inRing(x + Math.sin(a) * 0.3, z + Math.cos(a) * 0.3, b.pts)) a += Math.PI; letters.push({ x: x + Math.sin(a) * 0.07, z: z + Math.cos(a) * 0.07, y: 2.5, a, s: Math.min(L * 0.8, 24), sy: Math.min(L * 0.8, 24) / 8 });
    });
    const xs = b.pts.map((p) => p[0]), zs = b.pts.map((p) => p[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), X = Math.max(...xs) - x0, Z = Math.max(...zs) - z0, inside = [];
    for (let i = 0; i < 400 && inside.length < 60; i++) { const x = x0 + hash(b.id % 1e6 + i * 2) * X, z = z0 + hash(b.id % 1e6 + i * 2 + 1) * Z; if (inRing(x, z, b.pts) && [0, 1, 2, 3].every((k) => inRing(x + [3, -3, 0, 0][k], z + [0, 0, 3, -3][k], b.pts)) && inside.every((q) => Math.hypot(q[0] - x, q[1] - z) > 5)) inside.push([x, z]); }
    if (kind !== 'site') greens.push(...inside.slice(0, Math.ceil(b.area / 45)).map((p) => [...p, /tall/.test(note) ? 1.35 : 1.05]));
    else if (inside.length) { const m = inside.reduce((a, q) => (Math.hypot(q[0] - x0 - X / 2, q[1] - z0 - Z / 2) < Math.hypot(a[0] - x0 - X / 2, a[1] - z0 - Z / 2) ? q : a)); if (/crane|cores/.test(note)) cranes.push({ x: m[0], z: m[1], y: 0, a: hash(b.id) * 6.28 }); if (/core|crane/.test(note)) for (const q of inside.filter((q) => Math.hypot(q[0] - m[0], q[1] - m[1]) > 9).slice(0, 2)) if ([[7, 0], [-7, 0], [0, 7], [0, -7]].every(([a, c]) => inRing(q[0] + a, q[1] + c, b.pts))) { frames.push({ x: q[0], z: q[1], y: 0, a: hash(b.id + 3) * 1.5 }); break; } }
  }
  field.kind([{ geo: F.hoarding, mat: hard, to: 300 }], fence, { radius: 2 });
  field.kind([{ geo: F.gardenWall, mat: hard, to: 300 }], gardenWall, { radius: 2 });
  field.kind([{ geo: F.crane, mat: hard, to: 900 }], cranes, { radius: 45, y: 25 });
  field.kind([{ geo: F.frame, mat: hard, to: 500 }], frames, { radius: 12, y: 6 });

  // Junctions: road ends that meet. Close ones count as one crossing.
  const arms = new Map();
  for (const r of drivable) r.ids.forEach((id, i) => { const p = r.pts[i]; if (!p) return; const q = arms.get(id) || { x: p[0], z: p[1], arms: [] }; for (const j of [i - 1, i + 1]) if (r.pts[j]) { const L = Math.hypot(r.pts[j][0] - p[0], r.pts[j][1] - p[1]) || 1; q.arms.push({ r, dx: (r.pts[j][0] - p[0]) / L, dz: (r.pts[j][1] - p[1]) / L, L, into: j === i - 1 }); } arms.set(id, q); });
  const junctions = [...arms.values()].filter((q) => q.arms.length > 2 && Math.hypot(q.x, q.z) < WORLD_R + 30), jg = new Spots(); for (const j of junctions) jg.take(j.x, j.z, 0);
  const farFromJunction = (x, z, d) => { for (const j of junctions) if (Math.abs(j.x - x) < d && Math.abs(j.z - z) < d && Math.hypot(j.x - x, j.z - z) < d) return false; return true; };

  /** Walks both kerbs of the roads that pass `pick`, calling f({x, z, a, side, d, r, n}) every `step` metres. `off` = metres outside the road edge. */
  const kerbs = (roads, pick, step, off, f, start = step / 2) => {
    for (const r of roads) {
      if (!pick(r)) continue;
      for (const side of [1, -1]) {
        let run = start, n = 0;
        for (let i = 1; i < r.pts.length; i++) {
          const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], L = Math.hypot(bx - ax, bz - az); if (L < 0.01) continue;
          const dx = (bx - ax) / L, dz = (bz - az) / L, q = side * (r.width / 2 + (typeof off === 'function' ? off(r, side) : off));
          for (; run < L; run += step) { const x = ax + dx * run - dz * q, z = az + dz * run + dx * q; n++; if (Math.hypot(x, z) < WORLD_R + 20) f({ x, z, dx, dz, a: Math.atan2(dx, dz), side, r, n, id: r.id % 1e6 * 31 + n * 7 + side }); }
          run -= L;
        }
      }
    }
  };
  const jitter = (id, k) => (hash(id * 13 + 5) - 0.5) * k;
  const big = /^(primary|secondary|tertiary|trunk)$/, street = /^(primary|secondary|tertiary|residential|unclassified|living_street)$/;

  // ---------- traffic lights and name signs ----------
  const lights = [], posts = [], names = [], sheet = new SignSheet(home), done = [];
  for (const j of junctions.sort((a, b) => b.arms.reduce((s, q) => s + q.r.width, 0) - a.arms.reduce((s, q) => s + q.r.width, 0))) {
    const main = j.arms.filter((q) => big.test(q.r.kind)), first = !done.some((d) => Math.hypot(d.x - j.x, d.z - j.z) < 38);
    if (first && main.length >= 3) {
      done.push(j);
      for (const q of j.arms) {
        if (q.r.oneway && !q.into || q.L < 9) continue;
        const o = q.r.width / 2 + 0.7, X = j.x + q.dx * 8.5 + q.dz * o, Z = j.z + q.dz * 8.5 - q.dx * o; // right-hand kerb of traffic coming in
        if (blocked(X, Z) || !roomy(X, Z, 0.4) || !used.free(X, Z, 0.4)) continue;
        used.take(X, Z, 0.5); lights.push({ x: X, z: Z, a: Math.atan2(q.dx, q.dz) });
      }
    }
    const seen = new Set();
    for (const q of j.arms) {
      if (!q.r.name || seen.has(q.r.name) || q.L < 6 || q.r.kind.startsWith('motorway')) continue; seen.add(q.r.name);
      for (const s of [1, -1]) {
        const o = q.r.width / 2 + 0.6, X = j.x + q.dx * 7 - q.dz * o * s, Z = j.z + q.dz * 7 + q.dx * o * s;
        if (blocked(X, Z) || !roomy(X, Z, 0.4) || !used.free(X, Z, 0.35) || posts.some((p) => p.name === q.r.name && Math.hypot(p.x - X, p.z - Z) < 60)) continue;
        const uv = sheet.name(q.r.name, LATIN[q.r.name] || q.r.latin); if (!uv) break;
        const a = Math.atan2(-q.dz, q.dx); used.take(X, Z, 0.35); posts.push({ x: X, z: Z, name: q.r.name });
        for (const t of [0, Math.PI]) names.push({ x: X + Math.sin(a + t) * 0.055, z: Z + Math.cos(a + t) * 0.055, y: 2.55, a: a + t, ex: uv, s: 0.95, sy: 0.42 }); break;
      }
    }
  }
  field.kind([{ geo: mirrored(F.signal), mat: hard, to: 150 }], lights, { radius: 3 });
  field.kind([{ geo: F.signPost, mat: hard, to: 90, shadow: false }], posts, { radius: 2 });

  // ---------- lamps ----------
  const lampItems = [];
  kerbs(drivable, (r) => r.kind !== 'service', 30, 0.75, ({ x, z, dx, dz, side, r, n, id }) => {
    if (r.width < 9 ? side === 1 : (n + (side > 0 ? 0 : 1)) % 2) return;
    if (blocked(x, z) || !roomy(x, z, 0.5) || !used.free(x, z, 0.5) || !lampItems.every((l) => Math.hypot(l.x - x, l.z - z) > 17)) return;
    used.take(x, z, 0.5); lampItems.push({ x, z, a: Math.atan2(-dx * side, -dz * side), s: r.width < 9 ? 0.78 : 1 }); // the long arm reaches over the road
  }, 14);
  field.kind([{ geo: F.lamp, mat: hard, to: 70 }, { geo: F.lampFar, mat: hard, to: 420, shadow: false }], lampItems, { radius: 6, y: 4 });

  // ---------- trees ----------
  const species = [[], [], [], [], [], []]; // three round-crowned street trees, olive, cypress, palm
  const plant = (x, z, kind, id, k = 1) => { species[kind].push({ x, z, a: hash(id + 5) * 6.28, tilt: jitter(id + 13, 0.11), roll: jitter(id + 14, 0.11), s: k * (0.78 + hash(id + 9) * 0.46), sy: k * (0.8 + hash(id + 21) * 0.5), sz: k * (0.78 + hash(id + 10) * 0.46), c: new THREE.Color().setHSL(0.11 + hash(id + 2) * 0.2, 0.12 + hash(id + 3) * 0.2, 0.66 + hash(id + 4) * 0.27).getHex() }); used.take(x, z, 0.7); };
  const pits = [];
  const STEP = 1.5, next = new Map(), row = ({ x, z, a, r, side, n, id }) => {
    const keep = r.kind === 'residential' || r.kind === 'unclassified' ? 0.42 : 0.9;
    if (hash(r.id % 9973 + side * 5) > keep || hash(id + 40) < 0.4) return;
    if (blocked(x, z) || !farFromJunction(x, z, 8.5) || !roomy(x, z, 1.25) || !used.free(x, z, 0.75) || atDoor(x, z, 1.5) || inWater(x, z) || Math.hypot(x - spawn.x, z - spawn.z) < 7 || treeless(x, z, r)) return;
    const key = r.id * 4 + side, run = n * STEP; if (run < (next.get(key) || 0)) return; next.set(key, run + 9 + hash(id + 60) * 5 + (hash(id + 61) < 0.12 ? 9 : 0));
    const palm = warm && (r.kind === 'trunk' || (r.kind === 'primary' && hash(r.id % 997) < 0.35));
    // crowns shrink where a facade stands close
    const tight = !roomy(x, z, 2.4); plant(x, z, palm ? 5 : Math.min(2, Math.floor(hash(r.id % 9973 + Math.floor(n / 40)) * 1.6 + hash(id + 31) * 1.6)), id, palm ? 1 : tight ? 0.8 : 1);
    pits.push({ x, z, a }); solid.push([box(x, z, a, 0.26, 0.26), 1.4]);
  };
  kerbs(drivable, (r) => street.test(r.kind) , STEP, 0.68, row);
  const loose = w.trees.filter(([x, z]) => Math.hypot(x, z) < WORLD_R + 40).map((p) => [...p, 0]); let seed = 1;
  for (const a of w.areas) {
    if (a.kind !== 'wood' && a.kind !== 'grass') continue;
    const xs = a.pts.map((p) => p[0]), zs = a.pts.map((p) => p[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), X = Math.max(...xs) - x0, Z = Math.max(...zs) - z0;
    for (let i = 0, want = Math.min(180, a.area / (a.kind === 'wood' ? 60 : 230)); i < want && loose.length < 1500; i++) {
      const x = x0 + hash(++seed) * X, z = z0 + hash(++seed) * Z; if (Math.hypot(x, z) < WORLD_R + 40 && inRing(x, z, a.pts) && !a.holes.some((h) => inRing(x, z, h))) loose.push([x, z, 1]);
    }
  }
  for (const [x, z, kind, k] of w.planted || []) plant(x, z, kind, Math.abs(Math.round(x * 7 + z * 13)), k); hedge.push(...(w.hedges || [])); // set by the landmark modules
  for (const [x, z, k] of greens) { const id = Math.abs(Math.round(x * 7 + z * 13)); plant(x, z, Math.floor(hash(id + 77) * 3), id, k); }
  for (const [x, z, made] of loose) {
    if ((made && treeless(x, z)) || blocked(x, z) || !used.free(x, z, 1.4) || !roomy(x, z, 1.5)) continue; const id = Math.abs(Math.round(x * 7 + z * 13)), t = hash(id + 77);
    plant(x, z, !warm ? Math.floor(t * 3) : t < 0.5 ? Math.floor(t * 6) : t < 0.7 ? 3 : t < 0.84 ? 4 : 5, id, 1.08);
  }
  const leaf = tex && foliageMaterial(tex);
  if (leaf) [...treeModels(), cypressTree(), palmTree()].forEach((t, k) => field.kind([{ geo: t.near, mat: leaf, to: 52 }, { geo: t.mid, mat: leaf, to: 130 }, { geo: t.far, mat: leaf, to: 520, shadow: false }], species[k], { radius: k === 5 ? 6 : 4, y: k > 3 ? 6 : 4, cast: { geo: k > 3 ? t.far : t.mid, mat: leaf, to: 120 } }));
  if (leaf) field.kind([{ geo: F.hedge, mat: leaf, to: 60 }, { geo: F.hedgeFar, mat: leaf, to: 260, shadow: false }], hedge, { radius: 2 });
  field.kind([{ geo: F.pit, mat: hard, to: 60, shadow: false }], pits, { radius: 1, y: 0 });

  // ---------- parked cars ----------
  const models = carModels(), cars = models.map(() => []), parked = [];
  // Traffic keeps to the middle of one-way streets, and to a lane up to 3 m from the centre elsewhere. Cars only stand outside that.
  const inner = 3 + 0.95 + 0.15;
  const parkOff = (r, side) => (r.oneway && side === -1 && r.width < 10 ? -1.02 : Math.max(-1.02, inner + 0.92 - r.width / 2));
  const put = (x, z, h, id, k, a, side) => {
    const one = (x, z, h, i) => {
      const c = Math.cos(h) * 0.75, s = Math.sin(h) * 0.75, l = heightAt(x + c, z - s), r = heightAt(x - c, z + s); // two wheels up on the kerb
      cars[k].push({ x, z, a: h, y: (l + r) / 2, roll: Math.atan2(l - r, 1.5), c: PAINT[Math.floor(hash(i + 17) * (k === 3 ? 4 : PAINT.length))] });
      parked.push({ x, z, h, len: models[k].len, wid: models[k].wid }); solid.push([box(x, z, h, models[k].len, models[k].wid), 1.4]);
    };
    if (k === 4) for (const o of [-1.5, -0.5, 0.5, 1.5]) { if (hash(id + o * 8) > 0.25) one(x + Math.sin(a) * o, z + Math.cos(a) * o, a + Math.PI / 2 * side + 0.25 + jitter(id + o * 9, 0.2), id + o * 10 | 0); } else one(x, z, h, id);
    for (const o of [-1.5, 0, 1.5]) used.take(x + Math.sin(h) * o, z + Math.cos(h) * o, 0.85);
  };
  kerbs(drivable, (r) => street.test(r.kind) && r.width >= 8, 0.9, parkOff, ({ x, z, a, side, r, n, id }) => {
    if (r.width < 10 && !(r.oneway && side === -1)) return; // no room beside both lanes and people walking
    if (hash(Math.floor(n / 26) * 77 + r.id % 9973 + side) < (big.test(r.kind) ? 0.3 : 0.14) || hash(id) < 0.5) return; // gaps
    if (Math.hypot(x, z) > WORLD_R || Math.hypot(x - spawn.x, z - spawn.z) < 14 || !farFromJunction(x, z, 7 + r.width * 0.8)) return;
    if (![-1.5, 0, 1.5].every((o) => used.free(x + Math.sin(a) * o, z + Math.cos(a) * o, 0.85))) return;
    if (near.near(x, z, 8).some(({ r: o, d }) => d < (o.oneway && o.width < 10 ? o.width / 2 - 1.06 : Math.max(o.width / 2 - 1.06, inner + 0.88)) - 0.04)) return;
    const t = hash(id + 91), k = t < 0.3 ? 0 : t < 0.55 ? 1 : t < 0.83 ? 2 : t < 0.93 ? 3 : 4, h = a + (side === -1 && !r.oneway ? Math.PI : 0) + jitter(id, 0.05);
    if (!roomy(x, z, 1.05) || !roomy(x + Math.sin(h) * 1.6, z + Math.cos(h) * 1.6, 1) || !roomy(x - Math.sin(h) * 1.6, z - Math.cos(h) * 1.6, 1) || inWater(x, z)) return;
    put(x, z, h, id, k, a, side);
  }, 4);
  for (const [x, z, h] of bays) { // marked bays in car parks and along wide streets
    const id = Math.abs(Math.round(x * 11 + z * 17)), t = hash(id + 91), k = t < 0.36 ? 0 : t < 0.64 ? 1 : t < 0.93 ? 2 : 3;
    if (hash(id) < 0.3 || Math.hypot(x, z) > WORLD_R || Math.hypot(x - spawn.x, z - spawn.z) < 14 || ![-1.5, 0, 1.5].every((o) => used.free(x + Math.sin(h) * o, z + Math.cos(h) * o, 0.85)) || !roomy(x, z, 1.05)) continue;
    if (near.near(x, z, 8).some(({ r: o, d }) => o.kind !== 'service' && d < Math.max(o.width / 2 - 1.06, o.oneway ? 0 : inner + 0.88) - 0.04)) continue;
    put(x, z, h + (hash(id + 6) < 0.5 ? Math.PI : 0) + jitter(id, 0.06), id, k, h, 1);
  }
  // The biggest bare lots serve as informal car parks: loose double rows with gaps, a clear lane between them, and tyre marks.
  const marks = { p: [], c: [] }, track = (x, z, h, id) => { // two worn wheel lines along a gentle curve
    const turn = (hash(id) - 0.5) * 0.09, n = 10 + Math.floor(hash(id + 1) * 12); let prev = null;
    for (let i = 0; i <= n; i++) {
      if (lotAt(x, z) === undefined) break; const a = 0.5 * Math.sin(Math.PI * i / n) * (0.6 + 0.4 * hash(id + i)), row = [-0.86, -0.64, 0.64, 0.86].map((o) => [x + Math.cos(h) * o, z - Math.sin(h) * o]);
      if (prev) for (const k of [0, 2]) { const A = prev.row[k], B = prev.row[k + 1], C = row[k + 1], D = row[k]; for (const [q, al] of [[A, prev.a], [D, a], [B, prev.a], [B, prev.a], [D, a], [C, a]]) { marks.p.push(q[0], 0.008, q[1]); marks.c.push(1, 1, 1, al); } }
      prev = { row, a }; h += turn; x += Math.sin(h) * 1.7; z += Math.cos(h) * 1.7;
    }
  };
  let informal = 0;
  openLots.slice(0, 40).forEach((lot, L) => {
    const cells = lot.cells; if (cells.length < 9) return; const m = cells[Math.floor(cells.length / 2)], by = near.near(m.i * LOT, m.j * LOT, 90).sort((a, b) => a.d - b.d)[0]?.r, th = by ? Math.atan2(by.pts[1][0] - by.pts[0][0], by.pts[1][1] - by.pts[0][1]) : 0, s = Math.sin(th), c = Math.cos(th);
    for (let t = 0; t < Math.min(9, cells.length / 5); t++) { const q = cells[Math.floor(hash(L * 31 + t) * cells.length)]; track(q.i * LOT, q.j * LOT, th + (hash(L * 37 + t) < 0.5 ? 0 : Math.PI / 2) + (hash(L * 41 + t) - 0.5), L * 100 + t); }
    if (cells.length < 26) return; let n = 0;
    const us = cells.map((q) => q.i * LOT * s + q.j * LOT * c), vs = cells.map((q) => q.i * LOT * c - q.j * LOT * s), u0 = Math.min(...us) - 5, u1 = Math.max(...us) + 5, v0 = Math.min(...vs) - 5, v1 = Math.max(...vs) + 5;
    for (let v = v0, row = 0; v < v1 && n < 60 && informal < 340; v += row++ % 2 ? 11.8 : 5.3) for (let u = u0, k = 0; u < u1 && n < 60; u += 2.75, k++) {
      const id = L * 9973 + row * 211 + k; if (hash(L * 53 + (row >> 1) * 7 + Math.floor(u / 24)) > 0.55 || hash(id) < 0.24) continue;
      const w1 = v + jitter(id + 1, 0.5), x = u * s + w1 * c, z = u * c - w1 * s, h = th + Math.PI / 2 + jitter(id + 2, 0.09) + (hash(id + 3) < 0.5 ? Math.PI : 0), fx = Math.sin(h), fz = Math.cos(h);
      if (!lotAt(x, z) || !isLot(x + fx * 2.4, z + fz * 2.4) || !isLot(x - fx * 2.4, z - fz * 2.4) || groundAt(x + fx * 2, z + fz * 2) !== 'bare' || groundAt(x - fx * 2, z - fz * 2) !== 'bare' || !roomy(x + fx * 1.4, z + fz * 1.4, 1.1) || !roomy(x - fx * 1.4, z - fz * 1.4, 1.1) || Math.hypot(x - spawn.x, z - spawn.z) < 14 || ![-1.5, 0, 1.5].every((o) => used.free(x + fx * o, z + fz * o, 0.85))) continue;
      const t = hash(id + 91); put(x, z, h, id, t < 0.4 ? 0 : t < 0.68 ? 1 : t < 0.94 ? 2 : 3, h, 1); n++; informal++; if (hash(id + 5) < 0.12) track(x + fx * 3, z + fz * 3, h, id);
    }
  });
  if (marks.p.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(marks.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(marks.p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(marks.c, 4));
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x40382c, vertexColors: true, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); m.receiveShadow = true; m.renderOrder = 2; m.name = 'tyre marks'; scene.add(m); }
  models.forEach((m, k) => field.kind([{ geo: m.near, mat: hard, to: k === 4 ? 45 : 62 }, { geo: m.far, mat: hard, to: 120, shadow: k !== 4 }, ...(k === 4 ? [] : [{ geo: m.far.clone(), mat: hard, to: 330, shadow: false }])], cars[k], { radius: 3, y: 0.8, cast: { geo: m.far, mat: hard, to: k === 4 ? 45 : 110 } }));

  // ---------- barriers and blocks beside big places of worship ----------
  const rails = [], blocks = [], booths = [], shrines = w.buildings.filter((b) => b.landmark && b.area > 500 && /mosque|church|cathedral/.test(b.kind));
  const byShrine = (x, z, R) => shrines.some((b) => b.pts.some((p, i) => { const q = b.pts[(i + 1) % b.pts.length], ex = q[0] - p[0], ez = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * ex + (z - p[1]) * ez) / (ex * ex + ez * ez || 1))); return Math.hypot(x - p[0] - ex * t, z - p[1] - ez * t) < R; }));
  kerbs(drivable, (r) => street.test(r.kind) && r.width >= 8, 2.25, 2.35, ({ x, z, a, side, r, n, id }) => {
    if (!byShrine(x, z, 14) || hash(Math.floor(n / 5) * 7 + r.id % 997 + side) < 0.45 || n % 5 === 4) return;
    if (blocked(x, z) || !roomy(x, z, 1.15) || !used.free(x, z, 1)) return;
    if (n % 35 === 0 && booths.length < 6 && roomy(x, z, 1.5)) { booths.push({ x, z, a: a - Math.PI / 2 * side }); used.take(x, z, 1.3); solid.push([box(x, z, a, 1.5, 1.5), 2.4]); return; }
    rails.push({ x, z, a: a + Math.PI / 2 + jitter(id, 0.16) }); used.take(x, z, 0.9);
  });
  kerbs(drivable, (r) => !!square && /بشارة/.test(r.name), 2.22, 0.5, ({ x, z, a, side, r, id }) => {
    if (!eastKerb(x, z, r) || blocked(x, z) || near.near(x, z, 8).some((q) => q.d < q.r.width / 2 + 0.3) || !byShrine(x, z, 30) || !used.free(x, z, 0.3)) return;
    rails.push({ x, z, a: a + Math.PI / 2 + jitter(id, 0.08) }); for (const o of [-0.7, 0.7]) used.take(x + Math.sin(a) * o, z + Math.cos(a) * o, 0.3); solid.push([box(x, z, a, 2.2, 0.1), 1]);
  });
  kerbs(drivable, (r) => big.test(r.kind), 2.15, 0.42, ({ x, z, a, side, r, n, id }) => {
    if (hash(Math.floor(n / 5) * 19 + r.id % 991 + side * 3) > (byShrine(x, z, 60) ? 0.3 : 0.06) || n % 5 === 4 || !farFromJunction(x, z, 9)) return;
    if (blocked(x, z) || !roomy(x, z, 0.9) || !used.free(x, z, 0.8) || atDoor(x, z, 2)) return;
    const red = hash(Math.floor(n / 5) * 23 + r.id % 991) < 0.35;
    blocks.push({ x, z, a: a + jitter(id, 0.12), c: red ? 0xb3231c : 0xa8a39a }); used.take(x, z, 0.9); solid.push([box(x, z, a, 1.95, 0.55), 0.9]);
  });
  const masts = []; if (square) for (const [ox, oz] of [[24, -34], [14, 38], [32, -4], [24, 66]]) { // floodlight masts on the big square
    for (let k = 0; k < 60; k++) { const q = Math.sqrt(k) * 2, x = square[0] + ox + Math.cos(k * 2.4) * q, z = square[1] + oz + Math.sin(k * 2.4) * q; if (blocked(x, z) || !roomy(x, z, 1) || !used.free(x, z, 1.2) || bays.some((b) => Math.hypot(b[0] - x, b[1] - z) < 2.6)) continue; used.take(x, z, 0.8); masts.push({ x, z, a: k }); solid.push([box(x, z, 0, 0.6, 0.6), 1.4]); break; }
  }
  field.kind([{ geo: F.mast, mat: hard, to: 700 }], masts, { radius: 13, y: 12 });
  field.kind([{ geo: F.rail, mat: hard, to: 90 }], rails, { radius: 2 });
  field.kind([{ geo: F.jersey, mat: hard, to: 170 }], blocks, { radius: 2 });
  field.kind([{ geo: F.booth, mat: hard, to: 220 }], booths, { radius: 2 });

  // ---------- advertising panels and billboards ----------
  const panels = [], boards = [], art = letters.map((l) => ({ ...l, ex: sheet.lettering() })); unstand('core');
  const hang = (kind, x, z, faces) => { art.push(...faces); stand('core', kind, x, z, faces); };
  kerbs(drivable, (r) => big.test(r.kind), 47, 1.9, ({ x, z, a, side, id }) => {
    if (hash(id + 3) < 0.35 || blocked(x, z) || !roomy(x, z, 0.8) || !used.free(x, z, 0.9) || atDoor(x, z, 3)) return;
    used.take(x, z, 1); panels.push({ x, z, a }); solid.push([box(x, z, a + Math.PI / 2, 1.4, 0.24), 2]);
    hang('street', x, z, [0, Math.PI].map((t) => ({ x: x + Math.sin(a + t) * 0.112, z: z + Math.cos(a + t) * 0.112, y: 1.42, a: a + t, s: 1.16, sy: 1.95, ex: sheet.poster(id + (t ? 1 : 0)) })));
  }, 21);
  kerbs(drivable, (r) => /^(motorway|trunk|primary)$/.test(r.kind), 130, 5, ({ x, z, a, side, id }) => {
    if (blocked(x, z) || !roomy(x, z, 3) || !used.free(x, z, 1.5) || near.near(x, z, 9).some((q) => q.d < q.r.width / 2 + 1.5) || byShrine(x, z, 130)) return; // never in front of the big monuments
    const h = a + (side > 0 ? Math.PI + 0.25 : -0.25); used.take(x, z, 1.5); boards.push({ x, z, a: h }); solid.push([box(x, z, h, 0.6, 0.6), 1.4]);
    hang('big', x, z, [0, Math.PI].map((t) => ({ x: x + Math.sin(h + t) * 0.2, z: z + Math.cos(h + t) * 0.2, y: 8.5, a: h + t, s: 7.6, sy: 3.7, ex: sheet.wide(id + (t ? 1 : 0)) })));
  }, 60);
  field.kind([{ geo: F.panel, mat: hard, to: 190 }], panels, { radius: 2 });
  field.kind([{ geo: F.billboard, mat: hard, to: 420 }], boards, { radius: 7, y: 6 });

  // ---------- small furniture ----------
  const bollards = [], chains = [], benches = [], bins = [], planters = [], poles = [];
  kerbs(drivable, (r) => street.test(r.kind) && r.width >= 8, 1.9, 0.34, ({ x, z, a, r, side, n, id }) => {
    const h = hash(Math.floor(n / 9) * 41 + r.id % 983 + side); if (h > 0.34 || !farFromJunction(x, z, 9.5) || blocked(x, z) || !roomy(x, z, 0.5) || !used.free(x, z, 0.3)) return;
    if (h < 0.12) chains.push({ x, z, a }); else bollards.push({ x, z, a });
  });
  kerbs(drivable, (r) => big.test(r.kind), 23, 1.75, ({ x, z, a, side, id }) => {
    if (blocked(x, z) || !roomy(x, z, 1) || !used.free(x, z, 1) || atDoor(x, z, 2.5)) return; used.take(x, z, 1);
    if (hash(id) < 0.5) { benches.push({ x, z, a: a - Math.PI / 2 * side }); solid.push([box(x, z, a, 1.8, 0.5), 0.8]); } else bins.push({ x, z, a: a - Math.PI / 2 * side });
  }, 9);
  kerbs(w.roads, (r) => r.kind === 'pedestrian', 8.5, -1.1, ({ x, z, a, side, id }) => {
    if (blocked.call(null, x, z) || !roomy(x, z, 0.9) || !used.free(x, z, 1) || atDoor(x, z, 2.2) || inWater(x, z)) return; const t = hash(id + 8); used.take(x, z, 1);
    if (t < 0.45) { planters.push({ x, z, a, k: hash(id) }); solid.push([box(x, z, a, 1.1, 1.1), 0.9]); }
    else if (t < 0.6) { benches.push({ x, z, a: a - Math.PI / 2 * side }); solid.push([box(x, z, a, 1.8, 0.5), 0.8]); } else if (t < 0.68) bins.push({ x, z, a });
  });
  // ---------- cafes, kiosks, post boxes, rubbish, pigeons ----------
  const tables = [], shaded = [], kiosks = [], letterboxes = [], bags = [], birds = [], clear = (x, z, r) => !near.near(x, z, 12).some((q) => q.d < q.r.width / 2 + 2.25 + r) && !blocked(x, z) && roomy(x, z, r) && used.free(x, z, r) && !inWater(x, z);
  const eat = (w.fronts || []).filter((f) => f.kind === 'food' && f.at), share = Math.min(1, 110 / (eat.length || 1)); // dense centres do not put a terrace at every door
  for (const f of eat) {
    if (hash(Math.abs(Math.round(f.at.x * 5 + f.at.z * 11))) > share) continue; const { at } = f, id = Math.abs(Math.round(at.x * 13 + at.z * 7)), cloth = [0xf1ece0, 0x8d2f27, 0x2e5a46, 0xd9c08c, 0x2f4a66][Math.floor(hash(id) * 5)], roomyFront = clear(at.x + at.nx * 5, at.z + at.nz * 5, 1);
    for (const s of [-1.75, 1.75, ...(roomyFront ? [-4.6, 4.6] : [])]) for (const out of roomyFront ? [1.75, 4.6] : [1.6]) {
      const x = at.x + at.nx * out + at.nz * s, z = at.z + at.nz * out - at.nx * s; if (hash(id + s * 9 + out * 5) < 0.12 || !clear(x, z, roomyFront ? 1.05 : 0.95) || doors.some((d) => d !== at && Math.hypot(d.x + d.nx * 1.3 - x, d.z + d.nz * 1.3 - z) < 1.7)) continue;
      used.take(x, z, 1.05); (roomyFront && hash(id + s + out) < 0.75 ? shaded : tables).push({ x, z, a: hash(id + s * 3 + out) * 6.28, c: cloth }); solid.push([box(x, z, 0, 0.7, 0.7), 0.8]);
    }
  }
  kerbs(w.roads, (r) => r.kind === 'pedestrian' || big.test(r.kind), 61, (r) => (r.kind === 'pedestrian' ? -1.6 : 3.7), ({ x, z, a, side, r, id }) => {
    if (kiosks.length > 13 || kiosks.some((k) => Math.hypot(k.x - x, k.z - z) < 90) || !clear(x, z, 1.5) || atDoor(x, z, 4) || (square && treeless(x, z) && hash(id) < 0.6)) return; used.take(x, z, 1.6); const h = a - Math.PI / 2 * side;
    kiosks.push({ x, z, a: h, c: [0x2f5d50, 0x27466b, 0x7c2c27, 0xd8cfb8][Math.floor(hash(id + 1) * 4)] }); solid.push([box(x, z, h, 1.7, 2.3), 2.5]);
  }, 20);
  kerbs(drivable, (r) => street.test(r.kind) && r.kind !== 'residential', 97, 0.75, ({ x, z, a, side }) => { if (blocked(x, z) || !roomy(x, z, 0.7) || !used.free(x, z, 0.5) || atDoor(x, z, 2) || !farFromJunction(x, z, 9)) return; used.take(x, z, 0.5); letterboxes.push({ x, z, a: a - Math.PI / 2 * side + Math.PI, s: 0.86 }); solid.push([box(x, z, a, 0.4, 0.4), 1.4]); }, 33);
  for (const b of bins) { const id = Math.abs(Math.round(b.x * 11 + b.z * 5)); if (hash(id) < 0.4) bags.push({ x: b.x + Math.sin(b.a + 1.57) * 0.62, z: b.z + Math.cos(b.a + 1.57) * 0.62, a: hash(id + 1) * 6.28, s: 0.8 + hash(id + 2) * 0.35 }); }
  const flock = (cx, cz, id) => { for (let i = 0; i < 11; i++) { const q = Math.sqrt(hash(id + i * 3)) * 3.2, t = hash(id + i * 3 + 1) * 6.28, x = cx + Math.cos(t) * q, z = cz + Math.sin(t) * q; if (!blocked(x, z) && roomy(x, z, 0.3)) birds.push({ x, z, a: hash(id + i * 3 + 2) * 6.28, s: 0.95 + hash(id + i) * 0.2, c: [0xffffff, 0xffffff, 0xd8d0c8, 0xf4f4f4][i % 4] }); } }; let flocks = 0;
  kerbs(w.roads, (r) => r.kind === 'pedestrian', 45, -2.6, ({ x, z, side, id }) => { if (side > 0 && flocks < 26 && hash(id + 70) < 0.5 && roomy(x, z, 2) && !blocked(x, z)) { flocks++; flock(x, z, id); } }, 15);
  if (square) for (const [ox, oz] of [[6, 12], [-9, 7], [3, -14]]) flock(square[0] + ox, square[1] + oz, 900 + ox * 7);
  field.kind([{ geo: F.cafe, mat: hard, to: 70 }], tables, { radius: 1.5, y: 0.5 }); field.kind([{ geo: F.cafeShade, mat: hard, to: 120 }], shaded, { radius: 2, y: 1 });
  field.kind([{ geo: F.kiosk, mat: hard, to: 200 }], kiosks, { radius: 2 }); field.kind([{ geo: F.post, mat: hard, to: 90, shadow: false }], letterboxes, { radius: 1 }); field.kind([{ geo: F.bags, mat: hard, to: 60, shadow: false }], bags, { radius: 1, y: 0.3 });
  field.kind([{ geo: F.pigeon, mat: pigeonMaterial(), to: 60, shadow: false }], birds, { radius: 6, y: 1 });

  // ---------- empty ground: edges, heaps, weeds, stones and litter ----------
  const lowWalls = [], wires2 = [], gravel = [], rubble = [];
  kerbs(drivable, (r) => r.kind !== 'service' && !r.kind.startsWith('motorway'), 2.4, 3.15, ({ x, z, dx, dz, a, side, r, n }) => {
    const h = hash(Math.floor(n / 11) * 61 + r.id % 977 + side * 2); if (h > 0.7 || n % 11 === 10 || !isLot(x - dz * side * 1.6, z + dx * side * 1.6) || groundAt(x - dz * side * 1.6, z + dx * side * 1.6) !== 'bare' || blocked(x, z) || !roomy(x, z, 1.1) || !used.free(x, z, 0.8) || byShrine(x, z, 45) || !farFromJunction(x, z, 9)) return;
    used.take(x, z, 0.9); (h < 0.34 ? lowWalls : wires2).push({ x, z, a }); solid.push([box(x, z, a, 2.4, 0.16), h < 0.34 ? 0.6 : 1.4]);
  });
  for (let i = -20; i <= 20; i++) for (let j = -20; j <= 20; j++) { const id = (i + 40) * 131 + j + 40, x = (i + hash(id)) * 27, z = (j + hash(id + 9000)) * 27; if (hash(id + 500) < 0.35 || !isLot(x, z) || groundAt(x, z) !== 'bare' || !roomy(x, z, 2.6) || !used.free(x, z, 2.4)) continue; used.take(x, z, 2); const heap = hash(id + 700) < 0.42 ? gravel : rubble; heap.push({ x, z, a: hash(id + 3) * 6.28, s: 0.7 + hash(id + 4) * 0.6 }); if (hash(id + 701) < 0.5) for (const k of [1, 2]) { const a = hash(id + 710 + k) * 6.28, X = x + Math.cos(a) * 3.1, Z = z + Math.sin(a) * 3.1; if (isLot(X, Z) && groundAt(X, Z) === 'bare' && roomy(X, Z, 1.6) && used.free(X, Z, 0.4)) { used.take(X, Z, 1.2); heap.push({ x: X, z: Z, a, s: 0.35 + hash(id + 720 + k) * 0.3 }); } } solid.push([box(x, z, 0, 2.6, 2.6), 0.9]); }
  field.kind([{ geo: F.lowWall, mat: hard, to: 170 }], lowWalls, { radius: 2, y: 0.4 }); field.kind([{ geo: F.wire, mat: hard, to: 110, shadow: false }], wires2, { radius: 2, y: 0.7 });
  field.kind([{ geo: F.gravel, mat: hard, to: 200 }], gravel, { radius: 3, y: 0.5 }); field.kind([{ geo: F.rubble, mat: hard, to: 200 }], rubble, { radius: 3, y: 0.5 });
  if (leaf) field.scatter = new Scatter(field.group, [{ geo: F.tuft, mat: leaf, cap: 5200 }, { geo: F.shrub.clone(), mat: leaf, cap: 260 }, { geo: F.stone, mat: hard, cap: 1400 }, { geo: F.litter, mat: hard, cap: 260 }, { geo: F.lawn, mat: leaf, cap: 7000, to: 21 }], (i, j, add) => {
    let q = (i + 500) * 4099 + (j + 500) * 7; const r = () => hash(++q), X = i * 8, Z = j * 8, lush = hash((i >> 1) * 97 + (j >> 1) * 57 + 7000), DRY = [0xd9d6c4, 0xc4bda0, 0xa9b184, 0x8fa06c, 0x7f9660], SOIL = [0x8f877a, 0xa39a88, 0x7d7568, 0xb5a98f, 0x94604a];
    const mid = groundAt(X + 4, Z + 4), side = !(lotAt(X + 4, Z + 4)?.edge === false);
    if (mid === 'green' || groundAt(X + 1, Z + 1) === 'green' || groundAt(X + 7, Z + 7) === 'green') for (let k = 0; k < 190; k++) { const x = X + r() * 8, z = Z + r() * 8, s = 0.26 + r() * 0.2; if (mid === 'green' ? !blocked(x, z) : groundAt(x, z) === 'green') add(4, x, -0.01, z, r() * 6.28, s, [0x8aa85a, 0x92ac60, 0x9aac60][Math.floor(r() * 3)], 0.06 + r() * 0.045, 2.1); }
    for (let c = 0, C = side ? 4 + Math.floor(lush * 7) : lush > 0.7 ? 1 : 0; c < C; c++) {
      const cx = X + r() * 8, cz = Z + r() * 8, g = groundAt(cx, cz); if (!g || (g === 'bare' && !isLot(cx, cz))) continue; if (g === 'green') continue; const n = 5 + Math.floor(r() * 9), R = 0.4 + r() * 1.5;
      for (let k = 0; k < n; k++) { const a = r() * 6.28, d = Math.sqrt(r()) * R, s = 0.35 + r() * r() * 1.1; add(0, cx + Math.cos(a) * d, 0, cz + Math.sin(a) * d, r() * 6.28, s, DRY[Math.floor(r() * 5)]); }
      if (r() < 0.16) add(1, cx, -0.05, cz, r() * 6.28, 0.5 + r() * 0.6, [0xc9cf9a, 0xffffff, 0xd9c890][Math.floor(r() * 3)]);
      for (let k = 0; k < 3; k++) add(2, cx + (r() - 0.5) * 5, -0.01, cz + (r() - 0.5) * 5, r() * 6.28, 0.025 + r() ** 4 * 0.2, SOIL[Math.floor(r() * 5)]);
      if (r() < 0.14) add(3, cx + r(), 0, cz + r(), r() * 6.28, 1, [0xf2f0ea, 0xb8c8d8, 0xd45a48, 0xe8d9a0][Math.floor(r() * 4)]);
    }
    if (r() < 0.22) { const x = X + r() * 8, z = Z + r() * 8; if (!inBuilding(x, z) && !inWater(x, z) && Math.abs(heightAt(x, z)) !== 0.05) add(3, x, heightAt(x, z), z, r() * 6.28, 0.8, [0xf2f0ea, 0xd8d4c8, 0xc9b48a][Math.floor(r() * 3)]); }
  });
  field.kind([{ geo: F.bollard, mat: hard, to: 75, shadow: false }], bollards, { radius: 1, y: 0.5 });
  field.kind([{ geo: F.chain, mat: hard, to: 75, shadow: false }], chains, { radius: 2, y: 0.5 });
  field.kind([{ geo: F.bench, mat: hard, to: 90 }], benches, { radius: 2, y: 0.5 });
  field.kind([{ geo: F.bin, mat: hard, to: 80, shadow: false }], bins, { radius: 1, y: 0.5 });
  field.kind([{ geo: F.planter, mat: hard, to: 110 }], planters, { radius: 1.5, y: 0.7 });
  if (leaf) field.kind([{ geo: F.shrub, mat: leaf, to: 110, shadow: false }], planters.map((p) => ({ x: p.x, z: p.z, y: 0.72, a: p.k * 6, s: 0.85 + p.k * 0.3 })), { radius: 1.5, y: 1 });

  // ---------- overhead cables on small streets outside the centre ----------
  if (warm) {
    const wires = [], core = shrines[0]?.pts[0] || [0, 0]; let last = null;
    kerbs(drivable, (r) => r.kind === 'residential' && r.width < 9 && hash(r.id % 977) < 0.75, 24, 1.05, ({ x, z, a, side, r, n }) => {
      if (side !== (hash(r.id % 883) < 0.5 ? 1 : -1)) return;
      if (Math.hypot(x - core[0], z - core[1]) < 230 || blocked(x, z) || !roomy(x, z, 0.3) || !used.free(x, z, 0.3)) { last = null; return; }
      used.take(x, z, 0.4); const p = { x, z, a, r }; poles.push(p);
      if (last?.r === r && Math.hypot(last.x - x, last.z - z) < 30) wires.push([last, p]); last = p;
    }, 6);
    field.kind([{ geo: F.pole, mat: hard, to: 260 }], poles, { radius: 5, y: 4 });
    if (wires.length) {
      const pos = [], nor = [], T = 0.016;
      for (const [p, q] of wires) for (const [side, y, sag] of [[-0.7, 7.62, 0.5], [0, 7.62, 0.62], [0.7, 7.62, 0.45], [0.1, 6.5, 0.95], [-0.1, 6.3, 1.25]]) {
        const at = (t) => { const a = p.a, b = q.a, ox = Math.cos(a) * (1 - t) + Math.cos(b) * t, oz = -Math.sin(a) * (1 - t) - Math.sin(b) * t; return [p.x + (q.x - p.x) * t + ox * side, y - sag * 4 * t * (1 - t), p.z + (q.z - p.z) * t + oz * side]; };
        for (let i = 0; i < 7; i++) { const A = at(i / 7), B = at((i + 1) / 7); for (const [ux, uy, uz] of [[0, T, 0], [Math.cos(p.a) * T, 0, -Math.sin(p.a) * T]]) { pos.push(A[0] - ux, A[1] - uy, A[2] - uz, B[0] - ux, B[1] - uy, B[2] - uz, B[0] + ux, B[1] + uy, B[2] + uz, A[0] - ux, A[1] - uy, A[2] - uz, B[0] + ux, B[1] + uy, B[2] + uz, A[0] + ux, A[1] + uy, A[2] + uz); for (let k = 0; k < 6; k++) nor.push(0, 1, 0); } }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      field.group.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.8, side: THREE.DoubleSide })));
    }
  }
  const signs = signMaterial(sheet.texture()); field.kind([{ geo: frontQuad(), mat: signs, to: 95, shadow: false }], names, { radius: 1, y: 2.5, extra: 'cell' }); field.kind([{ geo: frontQuad(), mat: signs, to: 420, shadow: false }], art, { radius: 5, y: 4, extra: 'cell' });

  if (!w.propWalls) { w.propWalls = true; for (const [ring, h] of solid) walls.addRing(ring, h, { prop: true, pts: ring, h, minH: 0, kind: 'prop' }); }
  field.counts = { parked: parked.length, trees: species.map((s) => s.length), lamps: lampItems.length, lights: lights.length, names: posts.length, rails: rails.length, blocks: blocks.length, panels: panels.length, boards: boards.length, bollards: bollards.length, chains: chains.length, benches: benches.length, planters: planters.length, fence: fence.length, hedge: hedge.length, wall: gardenWall.length, cranes: cranes.length, frames: frames.length, poles: poles.length, cafe: tables.length, shaded: shaded.length, kiosks: kiosks.length, letterboxes: letterboxes.length, bags: bags.length, birds: birds.length, lowWalls: lowWalls.length, wire: wires2.length, gravel: gravel.length, rubble: rubble.length, masts: masts.length };
  scene.userData.props = field; Object.assign(scene.userData, { planters, trunks: [...species.flat(), ...lampItems, ...poles, ...posts, ...lights].map((t) => ({ x: t.x, z: t.z })) }); // for the game: corners to stand at, and thin things the camera steps round
  // Places to sit, for the people: h is the way the sitter faces (sin h, cos h), y the height of the seat.
  const seats = []; for (const t of [...tables, ...shaded]) for (const [a, r] of [[0.5, 0.72], [2.7, 0.8], [4.5, 0.92]]) { const c = Math.cos(t.a), s = Math.sin(t.a), X = Math.cos(a) * r, Z = Math.sin(a) * r; seats.push({ x: t.x + X * c + Z * s, z: t.z - X * s + Z * c, y: heightAt(t.x, t.z) + 0.47, h: t.a - a + Math.PI / 2 + (r - 0.8) + Math.PI, kind: 'chair' }); }
  for (const b of benches) for (const o of [-0.42, 0.42]) seats.push({ x: b.x + Math.cos(b.a) * o, z: b.z - Math.sin(b.a) * o, y: heightAt(b.x, b.z) + 0.45, h: b.a, kind: 'bench' });
  for (const p of planters) for (let k = 0; k < 4; k++) { const h = p.a + k * Math.PI / 2, x = p.x + Math.sin(h) * 0.5, z = p.z + Math.cos(h) * 0.5; if (!blocked(p.x + Math.sin(h) * 1.2, p.z + Math.cos(h) * 1.2)) seats.push({ x, z, y: heightAt(p.x, p.z) + 0.71, h, kind: 'planter' }); }
  w.seats = seats; field.counts.seats = seats.length; field.counts.informal = informal; field.counts.lots = openLots.slice(0, 6).map((l) => l.cells.length);
  return { parked, seats, trees: species.flat().map((t) => [t.x, t.z]) };
}
