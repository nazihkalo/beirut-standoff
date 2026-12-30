// Planting and street furniture that a city asks for by district: clipped hedges, shrubs, flower beds, dense round trees and palms along dividers, verges and on open ground (`streets.green`);
// striped posts, railings, benches, kiosks and roofs over car parks (`posts`, `rails`, `seats`, `kiosks`, `shades` in `streets.stuff`). A city that names none of them gets no model, no call and no metre of it.
// Everything is instanced: a kind is one or two draw calls for the whole city. The fields are described in .cache/repair/ground.md.
import { hash } from '../world.js';
import { LITE } from '../device.js';
import { streets } from '../cities/gulf.js';
import { hedgePiece, roundTree, postShape, railShape, shadeShape, wallShape } from './props-shapes.js';
import { inArea } from './props-town.js';

const within = (e, x, z) => (!e.at && !e.box) || (e.at || []).some((q) => (q[0] - x) ** 2 + (q[1] - z) ** 2 < q[2] * q[2]) || (!!e.box && x > e.box[0] && x < e.box[1] && z > e.box[2] && z < e.box[3]);
const on = (e, r) => (!e.roads || e.roads.test(r.kind)) && (!e.names || e.names.test((r.latin || '') + ' ' + (r.name || ''))), hex = (c) => (typeof c === 'string' ? parseInt(c.slice(1), 16) : c);
/** The first entry of a list that holds here. */
export const first = (list, x, z, r = null) => (list || []).find((e) => within(e, x, z) && (!r || on(e, r)));
const FLAT = /^(pitch|pool|water|parking|sand|rock|yard|dirt|cemetery|apron)$/;

/** Registers only the models this city uses. */
export function greenKinds(P, hard, leaf) {
  const K = streets().stuff, G = streets().green || [], one = (name, geo, to, cap, o, shadow = false) => P.kind(name, [{ geo, mat: hard, to: LITE ? to * 0.6 : to, cap: LITE ? cap >> 1 : cap, shadow: shadow && !LITE }], o);
  if (leaf && G.some((e) => e.hedge)) P.kind('hedge', LITE ? [{ geo: hedgePiece(1), mat: leaf, to: 170, cap: 260 }] : [{ geo: hedgePiece(0), mat: leaf, to: 34, cap: 120 }, { geo: hedgePiece(1), mat: leaf, to: 280, cap: 1100 }], { radius: 2, y: 0.6 });
  if (leaf && (G.some((e) => e.trees?.some((q) => q[0] === 'ball')) || Object.values(K.trees || {}).some((l) => l.some((q) => q[0] === 'ball')))) { const l = [0, 1, 2].map(roundTree); P.kind('ball', LITE ? [{ geo: l[1], mat: leaf, to: 30, cap: 30 }, { geo: l[2], mat: leaf, to: 200, cap: 240 }] : [{ geo: l[0], mat: leaf, to: 24, cap: 24 }, { geo: l[1], mat: leaf, to: 70, cap: 110 }, { geo: l[2], mat: leaf, to: 340, cap: 700 }], { radius: 2.5, y: 2.5, cast: LITE ? null : 'ficus' }); }
  if (K.posts?.length) one('stripe', postShape(...(K.posts[0].colours || ['#e2b21a', '#17181a']).map(String)), 90, 420, { radius: 1, y: 0.5 });
  if (K.rails?.length || K.fence) one('rail', railShape(K.rails?.[0]?.style || K.fence?.style || 'bars'), 170, 620, { radius: 2, y: 0.6 });
  if (K.wall) one('own wall', wallShape(K.wall), 220, 320, { radius: 2, y: 1 });
  if (K.shades?.length) one('shade', shadeShape(), 300, 520, { radius: 3.5, y: 2 }, true);
}

/** Everything below stands on ground that is free of asphalt, houses, footpaths and doors. `c` holds the tools of props.js. */
export function* planting(c) {
  const { t, T, K, G, kerbs, add, put, plant, used, open, paved, zebra, mine, block, gy, atDoor, bare, strip, atSite, kinds, pause } = c, flat = t.areas.filter((a) => FLAT.test(a.kind)), noGo = (x, z) => flat.some((a) => inArea(x, z, a)); let trees = 0, small = 0; const mostTrees = LITE ? 60 : 150, mostSmall = LITE ? 90 : 420;
  const free = (x, z, r) => mine(x, z) && !bare(x, z) && open(x, z, r) && !T.path(x, z, 0.35) && used.free(x, z, r) && !atSite(x, z, 0.5) && !atDoor(x, z, 2.2);
  const bush = (x, z, id, e, flower) => { if (small++ > mostSmall) return; const f = e.colours || K.flowers?.colours; add('shrub', { x, z, y: gy(x, z) - 0.04, a: hash(id) * 6.28, lim: LITE ? 70 : 120, ...(flower && f ? { s: 0.75 + hash(id + 1) * 0.5, sy: 0.42, rgb: f[Math.floor(hash(Math.floor(id / 9)) * f.length)] } : { s: 0.9 + hash(id + 1) * 0.8, sy: 0.7 + hash(id + 2) * 0.6 }) }); };
  const hedge = (x, z, a, tilt, e, id) => { const h = e.high || 0.9, w = e.thick || 0.7; add('hedge', { x, z, a, tilt, s: w, sy: h * (0.96 + 0.08 * hash(id)), sz: 1, c: hash(id >> 4) < 0.5 ? 0xffffff : 0xe6efdc }); used.take(x, z, 0.9); if (h > 0.7) block(x, z, a, 2, w * 0.8, h); };
  const tilt = (x, z, dx, dz) => -Math.atan2(gy(x + dx, z + dz) - gy(x - dx, z - dz), 2), tree = (e, x, z, id, row) => { if (trees >= mostTrees) return; let q = hash(id + 77) * e.trees.reduce((s, v) => s + v[1], 0), kind = e.trees[0][0]; if (e.mixed || !row) for (const [n, w] of e.trees) if ((q -= w) <= 0) { kind = n; break; } trees++; plant(Math.max(0, kinds.indexOf(kind)), x, z, id, e.size || 1); };

  // ---------- dividers ----------
  if (G.some((e) => e.where === 'median')) {
    const across = (x, z, dx, dz, r) => { let gap = 0; for (let d = 0.4; d < 16; d += 0.4) if (T.road(x + dz * d, z - dx * d, r) < 0) { gap = d; break; } const o = T.last?.r; return gap && o?.oneway && o.id > r.id && /^(motorway|trunk|primary|secondary|tertiary)$/.test(o.kind) ? gap : 0; };
    yield* kerbs((r) => r.oneway && /^(motorway|trunk|primary|secondary|tertiary)$/.test(r.kind) && G.some((e) => e.where === 'median' && on(e, r)), 2, 0, ({ x, z, dx, dz, a, r, n, id }) => {
      const e = G.find((q) => q.where === 'median' && within(q, x, z) && on(q, r)); if (!e) return; const gap = across(x, z, dx, dz, r); if (gap < 1) return; const X = x + dz * gap / 2, Z = z - dx * gap / 2, deep = (u, v) => t.median(u, v); if (!mine(X, Z) || deep(X, Z) < 0.35 || deep(X + dx * 1.6, Z + dz * 1.6) < 0.25 || deep(X - dx * 1.6, Z - dz * 1.6) < 0.25 || T.path(X, Z, 0.8) || T.joint(X, Z, 5) || atSite(X, Z, 0.5) || c.hits(X, Z, 0.8)) return;
      const rows = gap > 5.5 ? [-(gap / 2 - 1.5), gap / 2 - 1.5] : [0], every = Math.max(1, Math.round((e.every || 8) / 2));
      if (e.trees && n % every === 0 && used.free(X, Z, 0.8)) tree(e, X, Z, id, true);
      if (e.hedge) { for (const o of rows) { const u = X + dz * o, v = Z - dx * o; if (hash(Math.floor(n / 7) * 13 + (r.id % 991)) < e.hedge && mine(u, v)) { const h = e.high || 0.9; add('hedge', { x: u, z: v, a, tilt: tilt(u, v, dx, dz), s: e.thick || 0.7, sy: h * (0.96 + 0.08 * hash(id)), sz: 1, c: hash(id >> 4) < 0.5 ? 0xffffff : 0xe6efdc }); if (h > 0.7) block(u, v, a, 2, 0.5, h); } } }
      if (!e.hedge || gap > 5.5) for (let k = 0; k < (gap > 4 ? 2 : 1); k++) { const o = gap > 4 ? (hash(id + k * 5 + 60) - 0.5) * (gap - (e.hedge ? 5 : 2.4)) : 0, s = (hash(id + k * 5 + 61) - 0.5) * 1.6, u = X + dz * o + dx * s, v = Z - dx * o + dz * s, h = hash(id + k * 5 + 62), fl = e.flowers || 0, sh = e.shrubs || 0; if (mine(u, v) && deep(u, v) > 0.6 && h < fl + sh) bush(u, v, r.id % 907 * 9 + (n >> 4) * 9 + n % 9, e, h < fl); }
      used.take(X, Z, 0.9);
    }, 1, [-1]);
  }
  // ---------- along the streets, behind the pavement ----------
  const verge = G.filter((e) => e.where === 'verge'), beside = (e, x, z, r) => first(verge, x, z, r) === e && T.road(x, z) > 1 && !noGo(x, z) && !T.joint(x, z, 5) && !zebra(x, z, r, 2.5);
  for (const e of verge) { const pick = (r) => r.kind !== 'service' && !/_link$/.test(r.kind) && on(e, r), quick = (r) => /^(motorway|trunk)/.test(r.kind), off = e.off ?? 0;
    if (e.hedge) yield* kerbs(pick, 2, (r) => (quick(r) ? 2.2 : 3.1) + off, ({ x, z, dx, dz, a, side, r, n, id }) => { if (hash(Math.floor(n / 9) * 13 + r.id % 991 + side * 3) < e.hedge && beside(e, x, z, r) && [-1, 0, 1].every((o) => free(x + dx * o * 0.99, z + dz * o * 0.99, o ? 0.1 : 0.55) || !mine(x + dx * o, z + dz * o)) && strip(x, z, 1.4)) hedge(x, z, a, tilt(x, z, dx, dz), e, id); }, 1);
    if (e.trees) for (let row = 0; row < (e.rows || 1); row++) yield* kerbs(pick, e.every || 9, (r) => (quick(r) ? 4 : 4.6) + off + row * (e.apart || 5), ({ x, z, r, id }) => { if (beside(e, x, z, r) && free(x, z, 1.2) && !T.house(x, z, 2)) tree(e, x, z, id + row * 7, true); }, (e.every || 9) / 2 * (row % 2 ? 2 : 1));
    if (e.shrubs || e.flowers) yield* kerbs(pick, 1.7, (r) => (quick(r) ? 3 : 3.9) + off, ({ x, z, dx, dz, side, r, n, id }) => { const h = hash(id + 62), fl = e.flowers || 0, o = (hash(id + 63) - 0.5) * 1.2, X = x - dz * side * o, Z = z + dx * side * o; if (h < fl + (e.shrubs || 0) && beside(e, X, Z, r) && free(X, Z, 0.35)) bush(X, Z, r.id % 907 * 9 + (n >> 4) * 9 + n % 9, e, h < fl); }, 1);
  }
  // ---------- open ground: groups of trees and shrubs on a loose grid ----------
  for (const [q, e] of G.entries()) if (e.where === 'open' || e.where === 'park') {
    const step = e.every || 10, park = e.where === 'park', lawns = park ? t.areas.filter((a) => /^(grass|wood)$/.test(a.kind)) : null; if (park && !lawns.length) continue;
    for (let i = Math.floor(t.x / step); i * step < t.x + t.size; i++) for (let j = Math.floor(t.z / step); j * step < t.z + t.size; j++) {
      yield* pause(); const id = Math.abs(i * 7919 + j * 104729 + q * 31 + 11), x = (i + 0.15 + hash(id) * 0.7) * step, z = (j + 0.15 + hash(id + 1) * 0.7) * step; if (!within(e, x, z) || !mine(x, z) || T.road(x, z) < 4.6 || hash(id + 2) > (e.share ?? 0.8) || (park ? !lawns.some((a) => inArea(x, z, a)) : noGo(x, z) || t.areas.some((a) => a.kind === 'plaza' && inArea(x, z, a))) || c.golf(x, z)) continue;
      if (e.trees && free(x, z, 1.5) && !T.house(x, z, 3)) tree(e, x, z, id, false); const fl = e.flowers || 0, sh = e.shrubs || 0; if (hash(id + 5) < fl + sh) for (let k = 0; k < 5; k++) { const a = k * 1.26 + hash(id + 6), d = 1.3 + hash(id + 7 + k) * 1.2, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (free(X, Z, 0.4)) bush(X, Z, id * 9 + k, e, hash(id + 5) < fl); }
    }
  }
}
/** Posts, railings, benches and kiosks along the kerb. Before the trees, because these stand in unbroken rows. */
export function* furnish(c) {
  const { t, T, K, kerbs, add, put, used, open, paved, zebra, mine, block, atDoor, strip, atSite, gy } = c;
  for (const e of K.rails || []) yield* kerbs((r) => r.kind !== 'service' && on(e, r), 2, e.off ?? 0.45, ({ x, z, dx, dz, a, side, r, n }) => {
    if (!within(e, x, z) || (e.side === 'median' ? !(t.median?.(x, z) > 0.15) : e.side === 'both' ? false : t.median?.(x, z) > 0) || hash(Math.floor(n / 12) * 17 + r.id % 991 + side) > (e.share ?? 1) || ![-1, 0, 1].every((o) => paved(x + dx * o, z + dz * o) && T.road(x + dx * o, z + dz * o) > 0.25) || T.joint(x, z, 4) || zebra(x, z, r, 2) || T.path(x, z, 1) || T.house(x, z, 0.6) || atDoor(x, z, 2) || !used.free(x, z, 0.3) || c.hits(x, z, 0.5)) return;
    add('rail', { x, z, a, sy: e.high || 1, sz: 1, s: 1, tilt: -Math.atan2(gy(x + dx, z + dz) - gy(x - dx, z - dz), 2), c: hex(e.colour ?? 0xf2f2ee) }); block(x, z, a, 2, 0.14, 1); for (const o of [-0.7, 0, 0.7]) used.take(x + dx * o, z + dz * o, 0.2);
  }, 1);
  for (const e of K.posts || []) yield* kerbs((r) => r.kind !== 'service' && on(e, r), e.every || 2, e.off ?? 0.42, ({ x, z, dx, dz, a, side, r, n }) => {
    if (!within(e, x, z) || hash(Math.floor(n / 8) * 17 + r.id % 991 + side * 3) > (e.share ?? 0.8) || !paved(x, z) || t.median?.(x, z) > 0 || T.road(x, z) < 0.25 || T.joint(x, z, 1.5) || zebra(x, z, r, 0.4) || T.path(x, z, 0.5) || T.house(x, z, 0.7) || atDoor(x, z, 1.1) || !used.free(x, z, 0.25) || c.hits(x, z, 0.5)) return;
    add('stripe', { x, z, a }); used.take(x, z, 0.2); block(x, z, a, 0.14, 0.14, 0.9);
  }, 1);
  for (const e of K.seats || []) yield* kerbs((r) => r.kind !== 'service' && on(e, r), e.every || 16, e.off ?? 1.9, ({ x, z, dx, dz, a, side, id }) => {
    if (LITE || !within(e, x, z) || hash(id + 31) > (e.share ?? 0.8) || ![-0.9, 0.9].every((o) => open(x + dx * o, z + dz * o, 0.6)) || !strip(x, z, 1.5) || !used.free(x, z, 1) || T.path(x, z, 0.4) || T.joint(x, z, 4) || atDoor(x, z, 2)) return; add('bench', { x, z, a: a + (e.turned ? -1 : 1) * Math.PI / 2 * side }); used.take(x, z, 1); block(x, z, a, 1.8, 0.5, 0.8);
  }, 5);
  const stand = (x, z, a, col) => { put('kiosk', x, z, a, hex(col ?? 0xf0ede4), 170); used.take(x, z, 2); block(x, z, a, 2.1, 2.7, 2.6); };
  for (const e of K.kiosks || []) { if (e.x !== undefined) { if (mine(e.x, e.z)) stand(e.x, e.z, (e.turn || 0) * Math.PI / 180, e.colour); continue; }
    yield* kerbs((r) => r.kind !== 'service' && on(e, r), e.every || 90, e.off ?? 3.6, ({ x, z, dx, dz, a, side, id }) => { if (within(e, x, z) && hash(id + 33) < (e.share ?? 0.7) && open(x, z, 1.7) && T.road(x, z) > 2 && !T.path(x, z, 1.4) && !T.joint(x, z, 7) && used.free(x, z, 1.9) && !atSite(x, z, 0.8) && !atDoor(x, z, 5)) stand(x, z, a + Math.PI / 2 * side, e.colours?.[Math.floor(hash(id + 34) * e.colours.length)] ?? e.colour); }, 20);
  }
}
/** A cloth roof over a painted bay. Whole rows get one or none. */
export function shade(c, x, z, a) {
  const e = first(c.K.shades, x, z); if (!e) return; const s = Math.sin(a), q = Math.cos(a), row = Math.round((x * s + z * q) / 5) * 7 + Math.round((x * q - z * s) / 26) * 131; if (hash(Math.abs(row) + 9) > (e.share ?? 0.7) || c.T.house(x, z, 2.7) || !c.used.free(x + s * 2.9, z + q * 2.9, 0.4)) return;
  c.add('shade', { x, z, a, c: hex(e.colours?.[Math.abs(row) % e.colours.length] ?? e.colour ?? 0xe8dfc8) }); c.block(x + s * 2.55, z + q * 2.55, a, 0.2, 0.2, 2.4);
}
