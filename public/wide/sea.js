// The sea: the water, the rocks and boulders at its edge, the railing of the Corniche, piers and boats, inland water.
// ground.js cuts the land along the mapped coast and draws the wall below it; this file dresses that edge. Pigeon Rocks are a landmark.
import * as THREE from 'three';
import { hash, inRing } from '../world.js';
import { LITE } from '../device.js';
import { onCity } from '../cities/here.js';
import { shore as looks } from '../cities/gulf.js';
import { Shore, distance, QUAY, ROCK, SAND, ARMOUR } from './sea-shore.js';
import { sheet, materials, tick, stone as limestone } from './sea-water.js';
import { Heap, railing, boulder, boats, ships, RAIL_STEP } from './sea-things.js';
import { floors } from './decks.js';

let shore = null, mats = null, geo = null;
const M = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
const crosses = (a, b, c, d) => { const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0; };
let LIME = []; onCity(() => { for (const m of Object.values(mats || {})) m.dispose(); for (const g of Object.values(geo || {})) g.dispose(); mats = geo = null; });

/** Copies of one shape as one draw call. list: [x, y, z, turn, size, tilt, colour] */
function many(g, mat, list, name) {
  if (!list.length) return null; const o = new THREE.InstancedMesh(g, mat, list.length); o.name = name; o.userData.shared = true; // the shape belongs to all squares
  list.forEach((q, i) => { o.setMatrixAt(i, M.compose(P.set(q[0], q[1], q[2]), Q.setFromEuler(E.set(q[5] || 0, q[3], (q[5] || 0) * 0.7)), S.setScalar(q[4]))); if (q[6]) o.setColorAt(i, q[6]); }); o.receiveShadow = true; o.computeBoundingSphere(); return o;
}

/** Natural rock: a ragged skirt from the land down into the water, starting on the flat ground `p.in` metres before the edge. Steeper where the land is high, so that Raouche gets a cliff. */
function skirt(h, p, q, wide) {
  const rows = LITE ? 5 : 11, flat = LITE ? 2 : 4, at = (s, r) => {
    const top = shore.top(s), id = s.s * 31 + r * 7, side = (hash(id + 9) - 0.5) * 1.6;
    if (r < flat) { const o = -s.in * (1 - r / flat), x = s.x + s.nx * o + (r ? s.nz * side : 0), z = s.z + s.nz * o - (r ? s.nx * side : 0), y = Math.max(wide.y(x, z, 1e3), 0.3); return [x, r ? y + 0.04 + 0.55 * hash(id + 5) ** 2 * Math.min(1, s.in / 3) : y - 0.15, z]; }
    const u = (r - flat) / (rows - 1), tall = Math.min(1, top / 14), out = (4 + 7 * wave(s.s / 5)) * (1 - 0.35 * tall) + top * 0.22, end = u === 0 || u === 1;
    const o = Math.pow(u, tall > 0.3 ? 1 : 0.8) * out - 0.4 + (end ? 0 : (hash(id) - 0.5) * (1.5 + tall * 2)), y = (top + 0.9) * (1 - Math.pow(u, tall > 0.3 ? 1.5 : 0.75)) - 0.9 + (u === 1 ? -0.3 : u ? (hash(id + 5) - 0.45) * (0.9 + tall * 1.8) : 0.12);
    return [s.x + s.nx * o + s.nz * side, u ? Math.min(y, top + 0.1) : y, s.z + s.nz * o - s.nx * side];
  };
  let a = at(p, 0), b = at(q, 0); for (let r = 1; r < rows + flat; r++) { const c = at(q, r), d = at(p, r), k = LIME[Math.floor(hash(p.s * 13 + r) * 4)]; h.col = [k.r, k.g, k.b]; h.tri(a, d, b); h.tri(b, d, c); a = d; b = c; }
}
const wave = (x) => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return hash(i * 17 + 3) * (1 - k) + hash(i * 17 + 20) * k; };
/** How far inland the bare rock reaches: up to a promenade, a street, a house or a pool. */
function bare(p, t, wide) {
  if (p.in !== undefined) return; let d = 0; for (; d < 21; d += 1.5) { const x = p.x - p.nx * (d + 1.2), z = p.z - p.nz * (d + 1.2); if (wide.terrain.sea(x, z) && d > 5) break; if (t.shapes.some((a) => x > a[0] - 1 && x < a[1] + 1 && z > a[2] - 1 && z < a[3] + 1 && inRing(x, z, a[4])) || t.lanes.some(([a, b, w]) => distance(x, z, a, b) < w)) break; } p.in = d;
}
function around(t) {
  if (t.shapes) return; const box = (r) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of r) { a = Math.min(a, p[0]); b = Math.max(b, p[0]); c = Math.min(c, p[1]); d = Math.max(d, p[1]); } return [a, b, c, d, r]; };
  t.shapes = [...t.areas.filter((a) => /^(plaza|pool|water|parking|pitch|apron|grass)$/.test(a.kind)), ...t.buildings].map((a) => box(a.pts)); t.lanes = []; for (const r of t.roads) for (let i = 1; i < r.pts.length; i++) t.lanes.push([r.pts[i - 1], r.pts[i], r.width / 2 + 2]);
}

/** The mapped promenade of the Corniche: its long side towards the sea, in pieces, with openings where a path or stair goes through. */
function* rails(t, wide) {
  const out = [], seen = new Set(); let w = 0; const inTile = (x, z) => x >= t.x && x < t.x + t.size && z >= t.z && z < t.z + t.size, ways = t.roads.filter((r) => r.kind !== 'pedestrian');
  const coast = wide.city.coast[0].reduce((l, b, i, c) => { if (i) { const a = c[i - 1]; if (Math.max(a[0], b[0]) > t.x - 170 && Math.min(a[0], b[0]) < t.x + t.size + 170 && Math.max(a[1], b[1]) > t.z - 170 && Math.min(a[1], b[1]) < t.z + t.size + 170) l.push([a, b]); } return l; }, []), far = (x, z) => coast.reduce((m, [a, b]) => Math.min(m, distance(x, z, a, b)), 1e3);
  const open = (u, v) => ways.some((r) => { for (let s = 1; s < r.pts.length; s++) { const A = r.pts[s - 1], B = r.pts[s]; if (crosses(u, v, A, B) || (r.drivable && !r.tunnel && distance((u[0] + v[0]) / 2, (u[1] + v[1]) / 2, A, B) < r.width / 2 + 0.4)) return true; } return false; });
  const walks = t.areas.filter((a) => a.kind === 'plaza' && looks().corniche.walk(a));
  for (const a of walks) {
    if (seen.has(a.pts)) continue; seen.add(a.pts); const edge = []; // the pieces of its edge in order: 1 looks at the sea, 0 does not, -1 never gets a railing
    for (let i = 0; i < a.pts.length; i++) {
      const p = a.pts[i], q = a.pts[(i + 1) % a.pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 1.5) continue; let nx = (q[1] - p[1]) / L, nz = -(q[0] - p[0]) / L; const mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2; if (inRing(mx + nx * 0.3, mz + nz * 0.3, a.pts)) { nx = -nx; nz = -nz; }
      const n = Math.max(1, Math.round(L / RAIL_STEP)); for (let k = 0; k < n; k++) {
        const u = [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n], v = [p[0] + (q[0] - p[0]) * (k + 1) / n, p[1] + (q[1] - p[1]) * (k + 1) / n], cx = (u[0] + v[0]) / 2, cz = (u[1] + v[1]) / 2; if (cx < t.x - 45 || cx > t.x + t.size + 45 || cz < t.z - 45 || cz > t.z + t.size + 45) { if (edge.at(-1)?.ok !== -1) edge.push({ ok: -1 }); continue; } if (++w % 30 === 0) yield;
        const d0 = far(cx, cz), ok = looks().corniche.none(cx, cz) ? -1 : d0 > 110 || (d0 < 4 ? !wide.terrain.sea(cx + nx * 7, cz + nz * 7) : far(cx + nx * 4, cz + nz * 4) > d0 - 2) ? 0 : 1; // the lookout opposite Pigeon Rocks has its own
        edge.push({ u, v, nx, nz, cx, cz, ok });
      }
    }
    // Where the shore turns, the nearest water lies along the walk and a short stretch fails that test: close it between two that pass, unless a main road is ahead.
    const n = edge.length, first = edge.findIndex((q) => q.ok); if (first < 0) continue;
    for (let i = 1, run = []; i <= n; i++) { const q = edge[(first + i) % n]; if (!q.ok) { run.push(q); continue; } if (q.ok > 0 && run.length && run.length * RAIL_STEP < 40 && edge[(first + i - run.length - 1 + n) % n].ok > 0) { const lie = coastRoads(wide); if (!run.some((r) => { const e = [r.cx + r.nx * 30, r.cz + r.nz * 30]; return lie.some((m) => crosses([r.cx, r.cz], e, m.a, m.b)); })) for (const r of run) r.ok = 1; yield; } run = []; }
    for (const { u, v, nx, nz, cx, cz, ok } of edge) {
      if (ok !== 1 || !inTile(cx, cz)) continue; if (++w % 30 === 0) yield;
      for (const g of [u, v]) { g[0] -= nx * 0.6; g[1] -= nz * 0.6; } // on the walk, also where its edge is the water's edge
      if (!open(u, v)) out.push({ u, v, nx, nz });
    }
  }
  // Where no promenade is mapped, the walk runs beside the coast road: a railing on the side from which no other main road lies before the sea. Only a house that stands on the line takes its place.
  if (t.x < -1480 && t.x + t.size > -3420 && t.z < 2540 && t.z > -1100) {
    const near = coastRoads(wide).filter((q) => Math.max(q.a[0], q.b[0]) > t.x - 440 && Math.min(q.a[0], q.b[0]) < t.x + t.size + 440 && Math.max(q.a[1], q.b[1]) > t.z - 440 && Math.min(q.a[1], q.b[1]) < t.z + t.size + 440), mine = near.filter((q) => !q.road.bridge && Math.max(q.a[0], q.b[0]) > t.x - 20 && Math.min(q.a[0], q.b[0]) < t.x + t.size + 20 && Math.max(q.a[1], q.b[1]) > t.z - 20 && Math.min(q.a[1], q.b[1]) < t.z + t.size + 20);
    const ends = walks.map((a) => a.pts), hits = (x, z) => ends.some((p) => inRing(x, z, p) || p.some((b, i) => distance(x, z, p[(i || p.length) - 1], b) < 9)), house = t.buildings.map((b) => b.pts);
    const ahead = (x, z, nx, nz) => { let d = 2; for (; d < 420 && !wide.terrain.sea(x + nx * d, z + nz * d); d += 5); if (d >= 420) return false; const e = [x + nx * d, z + nz * d], p = [x, z]; return !near.some((q) => crosses(p, e, q.a, q.b) || distance(x, z, q.a, q.b) < q.road.width / 2 + 1); };
    yield;
    for (const side of [-1, 1]) for (const q of mine) { // corners are mitred, so that the pieces of one road meet
      const { a, b, road } = q, o = side * (road.width / 2 + 4.5), at = (p, m) => [p[0] + m[0] * o, p[1] + m[1] * o], A = at(a, q.ma), B = at(b, q.mb), L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(1, Math.round(L / RAIL_STEP)), nx = q.nx * side, nz = q.nz * side; if (L < 0.4) continue;
      for (let k = 0; k < n; k++) {
        const u = [A[0] + (B[0] - A[0]) * k / n, A[1] + (B[1] - A[1]) * k / n], v = [A[0] + (B[0] - A[0]) * (k + 1) / n, A[1] + (B[1] - A[1]) * (k + 1) / n], x = (u[0] + v[0]) / 2, z = (u[1] + v[1]) / 2; if (!inTile(x, z)) continue; if (++w % 2 === 0) yield;
        if (x < -1480 && z < 2540 && !hits(x, z) && !house.some((p) => inRing(x, z, p)) && !looks().corniche.gap(z) && ahead(x, z, nx, nz) && !open(u, v)) out.push({ u, v, nx, nz });
      }
    }
  }
  for (const [a, b] of looks().corniche.joins) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / RAIL_STEP) || 1, at = (k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]; for (let k = 0; k < n; k++) { const u = at(k), v = at(k + 1); if (inTile((u[0] + v[0]) / 2, (u[1] + v[1]) / 2)) out.push({ u, v, nx: -(b[1] - a[1]) / L, nz: (b[0] - a[0]) / L }); } }
  return out;
}
/** Any other city: a railing along the quays themselves, `inset` metres from the water, with openings where a way leads out and none where a house stands on the edge. */
function* walk(t, wide) {
  const R = looks().rail, out = [], houses = t.buildings.map((b) => b.pts), ways = t.roads.filter((r) => !r.tunnel); if (!R || R.style === 'none') return out; let w = 0;
  const box = (x, z) => (b) => x > b[0] && x < b[1] && z > b[2] && z < b[3], free = (x, z) => !(R.skip || []).some(box(x, z)) && (!R.only || R.only.some(box(x, z))), piers = t.things.filter((s) => s.kind === 'pier' && s.line);
  const decks = t.things.filter((s) => s.kind === 'pier' && s.line), jetty = (u, v, m) => decks.some((s) => s.line.some((b, i) => { if (!i) return false; const a = s.line[i - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, U = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return Math.abs((b[0] - a[0]) * (v[0] - u[0]) + (b[1] - a[1]) * (v[1] - u[1])) < 0.6 * L * U && (crosses(u, v, a, b) || distance(m[0], m[1], a, b) < 1.6); })); // a jetty that leads out, not one mapped along the quay
  const over = (r, x, z) => { const y = r.bridge ? wide.on(r, x, z) : undefined; return y !== undefined && y > wide.y(x, z, wide.terrain.at(x, z)) + 1.6; }; // a flyover passes above the walk: the railing runs on below it
  for (const p of shore.in(t)) {
    const q = p.next; if (!q || !(p.kind === QUAY || (R.armour && p.kind === ARMOUR)) || !free(p.x, p.z)) continue; if (++w % 8 === 0) yield; const u = [p.x - p.nx * R.inset, p.z - p.nz * R.inset], v = [q.x - q.nx * R.inset, q.z - q.nz * R.inset], L = Math.hypot(v[0] - u[0], v[1] - u[1]); if (L < 1 || L > 9 || wide.y(u[0], u[1], 1e3) < 0.3) continue;
    const m = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2], e = [m[0] + p.nx * (R.inset + 3), m[1] + p.nz * (R.inset + 3)]; if (houses.some((h) => inRing(m[0], m[1], h)) || floors.by(m[0], m[1], 0.6) || jetty(u, v, m) || ways.some((r) => r.pts.some((b, i) => i && (crosses(u, v, r.pts[i - 1], b) || ((r.drivable || r.bridge) && distance(m[0], m[1], r.pts[i - 1], b) < r.width / 2 + (r.bridge ? 0.6 : 0)))) && !over(r, m[0], m[1])) || piers.some((s) => s.line.some((b, i) => i && crosses(m, e, s.line[i - 1], b)))) continue; out.push({ u, v, nx: p.nx, nz: p.nz });
  }
  return out;
}
/** Height of a jetty: 1 m above the water, and a gangway of up to 8 m where it meets the land. `x, z` on its line. */
function gangway(l, wide) {
  const banks = [], T = wide.terrain; for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L)); let was = T.sea(a[0], a[1]); for (let k = 1; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n, wet = T.sea(x, z); if (wet !== was) banks.push([x, z, Math.max(1, floors.bank(x, z))]); was = wet; } }
  return (x, z) => { let y = 1; for (const [a, b, h] of banks) { const d = Math.hypot(x - a, z - b) / 8; if (d < 1) y = Math.max(y, 1 + (h - 1) * (1 - d)); } return y; };
}
/** Pieces of the main roads near the west shore, each with the direction to its side at both ends. */
let mains = null;
function coastRoads(wide) {
  if (mains) return mains; mains = []; const joint = new Map(), key = (p) => Math.round(p[0] * 5) + ',' + Math.round(p[1] * 5), list = wide.city.roads.filter((r) => r.drivable && !r.tunnel && /^(trunk|primary)(_link)?$/.test(r.kind) && r.pts.some((p) => p[0] > -3600 && p[0] < -1000 && p[1] < 3000));
  for (const road of list) for (let i = 1; i < road.pts.length; i++) { const a = road.pts[i - 1], b = road.pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.1) continue; const q = { a, b, road, nx: -(b[1] - a[1]) / L, nz: (b[0] - a[0]) / L }; mains.push(q); if (!road.kind.endsWith('link')) for (const [k, w] of [[key(a), 'out'], [key(b), 'in']]) { if (!joint.has(k)) joint.set(k, { in: [], out: [] }); joint.get(k)[w].push(q); } }
  const mitre = (q, p, w) => { const o = joint.get(key(p))?.[w === 'in' ? 'out' : 'in']; if (o?.length !== 1 || q.road.kind.endsWith('link')) return [q.nx, q.nz]; const x = q.nx + o[0].nx, z = q.nz + o[0].nz, d = (x * q.nx + z * q.nz); return d < 0.6 ? [q.nx, q.nz] : [x / d, z / d]; };
  for (const q of mains) { q.ma = mitre(q, q.a, 'out'); q.mb = mitre(q, q.b, 'in'); } return mains;
}

export const layer = {
  name: 'sea', casts: false, reach: 1,
  drop(t) { if (t.floors) { for (const f of t.floors) floors.drop(f); t.floors = null; } },
  async preload() { const k = looks(); LIME = k.rock.map((c) => new THREE.Color(c)); mats ||= { ...materials(), lime: limestone(), stone: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }), rock: new THREE.MeshStandardMaterial({ color: k.boulder, roughness: 0.95, flatShading: true }), rail: new THREE.MeshStandardMaterial({ color: k.rail?.colour || '#a9c6d3', roughness: 0.45, metalness: 0.15, side: THREE.DoubleSide, ...(k.rail?.style === 'glass' ? { transparent: true, opacity: 0.45 } : {}) }), paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide }) }; geo ||= { ...railing(k.rail?.style), ...boats(), boulder: boulder() }; },
  start(wide, scene) {
    shore = new Shore(wide); mains = null; if (looks().corniche) coastRoads(wide); scene.add(sheet(shore, wide.city.core));
    const s = ships(), put = (g, list) => { const o = many(g, mats.paint, list, 'ships'); o.userData.shared = false; scene.add(o); };
    const B = looks().boats, all = { box: [], bulk: [] }, add = (k, q) => (all[k] ||= []).push(q); for (const [k, x, z, turn = 0, size = 1] of [...B.ships || [], ...B.at || []]) add(k, [x, 0, z, turn, size]);
    for (const [k, n, x0, x1, z0, z1] of B.open || []) for (let i = 0; i < n; i++) { const x = x1 + (x0 - x1) * hash(i + 3), z = z0 + (z1 - z0) * hash(i + 41); if (looks().corniche || wide.terrain.sea(x, z)) add(k, [x, 0, z, hash(i + 7) * 6.28, 1]); }
    for (const k in all) { const g = s[k] || geo[k]?.clone(); if (g && all[k].length) put(g, all[k]); else g?.dispose(); }
  },
  *build(t, wide) {
    const out = new THREE.Group(), stone = new Heap(), rock = new Heap(), rocks = [], C0 = wide.city.core, core = (x, z) => Math.abs(x) < C0 && Math.abs(z) < C0, moles = t.things.filter((s) => s.kind === 'breakwater' && s.line); let w = 0;
    const heap = (x, z, nx, nz, y, id, wideness) => { const n = LITE ? 2 : 4; for (let k = 0; k < n; k++) { const q = hash(id * 11 + k), r = hash(id * 17 + k + 5), u = (k + q) / n, s = 0.8 + 0.75 * r; rocks.push([x + nx * u * wideness + nz * (r - 0.5) * 4, Math.max(-0.5, y * (1 - u) - 0.25 + 0.5 * q), z + nz * u * wideness - nx * (r - 0.5) * 4, q * 6.28, s, r * 2, C.clone().setScalar(0.72 + 0.45 * hash(id + k * 3))]); } };
    for (const p of shore.in(t)) {
      if (core(p.x, p.z) || !p.next) continue; const kind = p.kind !== SAND && moles.some((s) => s.line.some((b, i) => i && distance(p.x, p.z, s.line[i - 1], b) < 16)) ? ARMOUR : p.kind;
      if (++w % 12 === 0) yield; if (kind === ROCK) { around(t); bare(p, t, wide); bare(p.next, t, wide); skirt(rock, p, p.next, wide); }
      else if (kind === ARMOUR) heap(p.x, p.z, p.nx, p.nz, shore.top(p), p.s, 5.5);
    }
    for (const s of moles) for (let i = 1, id = 0; i < s.line.length; i++) { // a breakwater that stands free in the water has no land under it
      const a = s.line[i - 1], b = s.line[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 3); for (let k = 0; k < n; k++, id++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n; if (x < t.x || x >= t.x + t.size || z < t.z || z >= t.z + t.size || core(x, z) || !wide.terrain.sea(x, z)) continue; const nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; heap(x, z, nx, nz, 1.7, id * 2 + i, 5); heap(x, z, -nx, -nz, 1.7, id * 2 + i + 977, 5); if (id % 20 === 0) yield; }
    }
    yield;
    const K = looks(), foot = K.rail?.foot || ['#b9b0a0', '#c3baa8'], pieces = yield* (K.corniche ? rails : walk)(t, wide), bars = [], posts = [];
    if (pieces.length) { // the walk's edge: stone foot, posts, tubes, and a stone pier now and then
      let last = null; pieces.forEach((q, i) => { const y = (p) => wide.y(p[0], p[1], 1e3), a = [q.u[0], y(q.u), q.u[1]], b = [q.v[0], y(q.v), q.v[1]]; bars.push([a, b, q]); stone.ink(foot[0]).bar(a, b, 0.34, -0.5, 0.14, false); if (i % (K.rail?.piers || 14) === 0) stone.ink(foot[1]).box(a[0], a[1], a[2], 0.5, 1.05, 0.5); if (last && Math.hypot(last.v[0] - q.u[0], last.v[1] - q.u[1]) < 0.2 && last.nx * q.nx + last.nz * q.nz > 0.995) last.v = q.v; else { last && wide.wall(t, last.a, last.v, 1.05, null); last = { a: q.u, v: q.v, nx: q.nx, nz: q.nz }; } const L2 = Math.hypot(last.v[0] - last.a[0], last.v[1] - last.a[1]); if (L2 > 14) { wide.wall(t, last.a, last.v, 1.05, null); last = null; } }); if (last) wide.wall(t, last.a, last.v, 1.05, null); yield;
      const rail = new THREE.InstancedMesh(geo.rail, mats.rail, bars.length), post = new THREE.InstancedMesh(geo.post, mats.rail, bars.length);
      bars.forEach(([a, b, q], i) => { const L = Math.hypot(b[0] - a[0], b[2] - a[2]); X.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); Y.set(0, 1, 0); Z.set(-q.nx, 0, -q.nz); rail.setMatrixAt(i, M.makeBasis(X, Y, Z).setPosition(a[0], a[1], a[2])); post.setMatrixAt(i, M.makeBasis(X.set(X.x / L, 0, X.z / L), Y, Z).setPosition(a[0], a[1], a[2])); });
      for (const o of [rail, post]) { o.userData.shared = true; o.receiveShadow = true; o.name = 'railing'; o.computeBoundingSphere(); out.add(o); } yield;
    }
    // Piers and what is moored at them.
    const list = {}, moor = K.boats.piers; // Zaitunay Bay, the port and the little harbour of Ain el Mreisseh are landmarks and bring their own
    const theirs = K.boats.skip || (() => false);
    for (const [n, s] of t.things.entries()) if (s.kind === 'pier' && s.line) {
      const up = wide.city.core ? null : gangway(s.line, wide), l = s.line, ring = l.length > 3 && Math.hypot(l[0][0] - l.at(-1)[0], l[0][1] - l.at(-1)[1]) < 0.5;
      for (let i = 1; i < l.length; i++) {
        const a = l[i - 1], b = l[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.ceil(L / 5); if (L < 1) continue; const dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L;
        for (let k = 0; k < m; k++) { const x = a[0] + (b[0] - a[0]) * (k + 0.5) / m, z = a[1] + (b[1] - a[1]) * (k + 0.5) / m; if (x < t.x || x >= t.x + t.size || z < t.z || z >= t.z + t.size || theirs(x, z) || !wide.terrain.sea(x, z)) continue; const h = L / m / 2; if (up) (t.floors ||= []).push(floors.add({ line: [[x - dx * h, z - dz * h], [x + dx * h, z + dz * h]], half: 1.2, y: up }));
          stone.ink('#9a8a72').bar([x - dx * h, up ? up(x - dx * h, z - dz * h) - 1 : 0, z - dz * h], [x + dx * h, up ? up(x + dx * h, z + dz * h) - 1 : 0, z + dz * h], 2.4, 0.75, 1.0).ink('#6d6558').box(x, -2, z, 0.35, 2.8, 0.35);
          for (const e of [-1, 1]) { const id = Math.round(x * 7 + z * 13) + e, q = hash(id); let which = null; for (const [k, share] of moor) if (q <= share) { which = k; break; } if (!which) continue; const big = /dhow|yacht/.test(which), r = big ? 8.5 : 5.2; if (big && k % 2) continue; const px = x - dz * e * r, pz = z + dx * e * r; if ((ring && inRing(px, pz, l)) || moles.some((o) => o.line.some((v, n) => n && distance(px, pz, o.line[n - 1], v) < 10)) || !wide.terrain.sea(px, pz) || !wide.terrain.sea(px - dz * e * r * 0.8, pz + dx * e * r * 0.8)) continue; (list[which] ||= []).push([px, 0, pz, Math.atan2(-dz * e, dx * e) + (hash(id + 3) - 0.5) * 0.1, 0.85 + 0.3 * hash(id + 9)]); } }
      } yield;
    }
    if (K.boats.quays?.length) for (const p of shore.in(t)) for (const [k, every, x0, x1, z0, z1, rows = 1] of K.boats.quays) { // side by side along a quay, as the dhows lie in the creek
      if (p.kind !== QUAY || p.s % Math.max(1, Math.round(every / 4)) || p.x < x0 || p.x > x1 || p.z < z0 || p.z > z1) continue; for (let r = 0; r < rows; r++) { const id = p.s * 7 + r, o = 5 + r * 8 + hash(id), x = p.x + p.nx * o, z = p.z + p.nz * o; if (hash(id + 5) < 0.12 || !wide.terrain.sea(x, z) || !wide.terrain.sea(x + p.nx * 5, z + p.nz * 5)) break; (list[k] ||= []).push([x, 0, z, Math.atan2(-p.nz, p.nx) + (hash(id + 2) < 0.5 ? 0 : Math.PI), 0.85 + 0.35 * hash(id + 9)]); }
    }
    for (const k in list) { if (!geo[k]) continue; const o = many(geo[k], mats.paint, list[k], 'boats'); if (o) out.add(o); }
    // Inland water, cut to the square. Harbour basins are part of the sea already, and ground.js paints the swimming pools.
    const wet = []; for (const a of t.areas) {
      if (a.kind !== 'water') continue; const all = [...a.pts, ...a.holes.flat()]; const c = a.pts.reduce((m, p) => [m[0] + p[0] / a.pts.length, m[1] + p[1] / a.pts.length], [0, 0]); if (core(...c) || wide.terrain.sea(...c)) continue;
      for (const f of THREE.ShapeUtils.triangulateShape(a.pts.map((p) => new THREE.Vector2(...p)), a.holes.map((r) => r.map((p) => new THREE.Vector2(...p))))) {
        let r = f.map((i) => all[i]); for (const [ax, s, v] of [[0, 1, t.x], [0, -1, t.x + t.size], [1, 1, t.z], [1, -1, t.z + t.size]]) { const o = []; r.forEach((p, i) => { const q = r[(i + 1) % r.length], A = (p[ax] - v) * s, B = (q[ax] - v) * s; if (A >= 0) o.push(p); if (A * B < 0) { const u = A / (A - B); o.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]); } }); r = o; }
        const y = (p) => wide.terrain.at(p[0], p[1]) - 0.35; for (let i = 2; i < r.length; i++) for (const p of [r[0], r[i - 1], r[i]]) wet.push(p[0], y(p), p[1]);
      }
      yield;
    }
    if (wet.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wet, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(wet.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); const o = new THREE.Mesh(g, mats.pool); o.name = 'inland water'; o.receiveShadow = true; o.onBeforeRender = tick; out.add(o); }
    const b = many(geo.boulder, mats.rock, rocks, 'boulders'); if (b) out.add(b); yield;
    t.shapes = t.lanes = null; if (rock.p.length) { const o = new THREE.Mesh(rock.geometry(), mats.lime); o.name = 'rocks'; o.receiveShadow = true; out.add(o); yield; }
    if (stone.p.length) { const o = new THREE.Mesh(stone.geometry(), mats.stone); o.name = 'shore'; o.receiveShadow = true; out.add(o); }
    return out.children.length ? out : null;
  },
};
