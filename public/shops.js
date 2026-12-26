// Chooses a real wall for every real business. Pure functions, no rendering.
import { WallGrid, inRing, projector, WORLD_R } from './world.js';

const FOOD = /restaurant|cafe|coffee|bar$|pub$|eatery|bakery|fast_food|ice_cream|food_court|biergarten|juice|dessert|pastry|confectionery|nightclub/;
const STYLE = /fashion|apparel|cloth|shoe|jewel|boutique|beauty|cosmetic|hair|salon|barber|perfum|bag|watch|tailor|optic/;
const SERVICE = /bank|pharmacy|chemist|gym|fitness|cinema|movie_theater|hotel|hostel|art_gallery|gallery|bureau_de_change|laundry|dry_cleaning|spa$|post_office|car_rental|travel/;
const NOT_A_STORE = /atm|vending|event_or_party|parking|food_truck|online|wholesale|mall$|shopping_cent|vacant/;

/** Which kind of storefront a business gets, or null when it has none (offices, schools, clinics, embassies...). */
export function frontKind(type, group) {
  const t = type || '';
  if (NOT_A_STORE.test(t)) return null;
  return FOOD.test(t) || group === 'food_and_drink' ? 'food' : STYLE.test(t) ? 'style' : SERVICE.test(t) ? 'service' : group === 'shopping' ? 'shop' : null;
}

const plain = (s) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
/** The same business in two lists: same name, or one name starting with the other. */
export function sameName(a, b) {
  const p = plain(a), q = plain(b), [s, l] = p.length < q.length ? [p, q] : [q, p];
  return s === l || (s.length >= 4 && l.startsWith(s));
}

/** OpenStreetMap first (hand-mapped positions), then the open business list, most certain first, without repeats. */
export function mergeShops(osm, listed, lat, lon) {
  const P = projector(lat, lon), out = [];
  const add = (s) => { if (s.kind && Math.hypot(s.x, s.z) < WORLD_R && !out.some((o) => Math.hypot(o.x - s.x, o.z - s.z) < 120 && sameName(o.name, s.name))) out.push(s); };
  for (const s of osm) add({ name: s.name, x: s.x, z: s.z, kind: frontKind(s.type, s.shop ? 'shopping' : null), source: 'osm' });
  for (const s of [...listed].sort((a, b) => b.confidence - a.confidence)) { const [x, z] = P(s); add({ name: s.name, x, z, kind: frontKind(s.type, s.group), source: 'overture' }); }
  return out;
}

const WIDTH = 5.2, REACH = 32; // storefront width; how far a business may move from its map point to reach a street wall

/** Gives each shop a free stretch of ground-floor wall that faces open ground, preferring its own building and the street side. */
export function placeShops(w, shops) {
  const streets = new WallGrid(), solid = w.buildings.filter((b) => !b.lot && b.minH < 3 && b.kind !== 'roof').map((b) => {
    const xs = b.pts.map((p) => p[0]), zs = b.pts.map((p) => p[1]); return { b, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
  });
  for (const r of w.roads) if (r.kind !== 'service' && r.width >= 5) for (let i = 1; i < r.pts.length; i++) streets.add(r.pts[i - 1], r.pts[i], 0, r);
  const within = (x, z) => solid.find((s) => x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1 && inRing(x, z, s.b.pts) && !s.b.holes.some((h) => inRing(x, z, h)))?.b;
  const toStreet = (x, z, nx, nz) => { // distance to the closest street in front of the wall
    let best = 40;
    for (const s of streets.near(x - 30, z - 30, x + 30, z + 30)) {
      const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1)));
      const px = s.ax + dx * t - x, pz = s.az + dz * t - z, d = Math.hypot(px, pz); if (d < best && px * nx + pz * nz > d * 0.3) best = d;
    }
    return best;
  };
  const memo = new Map(), slots = (s) => { // usable storefront spots along one wall
    if (memo.has(s)) return memo.get(s);
    const list = [], b = s.owner, L = Math.hypot(s.bx - s.ax, s.bz - s.az), host = b.host || b; memo.set(s, list);
    if (L < 3.4 || s.h < 3 || b.minH > 0.5 || b.stone || host.stone) return list;
    const n = Math.max(1, Math.floor(L / WIDTH)), dx = (s.bx - s.ax) / L, dz = (s.bz - s.az) / L;
    let nx = -dz, nz = dx; const mx = (s.ax + s.bx) / 2, mz = (s.az + s.bz) / 2;
    if (inRing(mx + nx * 0.2, mz + nz * 0.2, b.pts)) { nx = -nx; nz = -nz; }
    for (let i = 0; i < n; i++) {
      const d = L * (i + 0.5) / n, x = s.ax + dx * d, z = s.az + dz * d;
      if (within(x + nx * 0.4, z + nz * 0.4) || w.walls.cast(x + nx * 0.15, z + nz * 0.15, x + nx * 2.6, z + nz * 2.6) < 1) continue;
      list.push({ x, z, nx, nz, w: Math.min(WIDTH, L / n) - 0.35, host, h: s.h, street: toStreet(x, z, nx, nz), used: false });
    }
    return list;
  };
  const fronts = [];
  for (const shop of shops) {
    const own = within(shop.x, shop.z); let best = null, score = REACH + 22;
    for (const s of w.walls.near(shop.x - REACH, shop.z - REACH, shop.x + REACH, shop.z + REACH)) for (const q of slots(s)) {
      if (q.used) continue;
      const d = Math.hypot(q.x - shop.x, q.z - shop.z); if (d > REACH) continue;
      const v = d + q.street * 0.6 + (own && q.host !== own ? 12 : 0); if (v < score) { score = v; best = q; }
    }
    if (!best) continue;
    best.used = true; fronts.push({ ...shop, at: best });
  }
  return fronts;
}
