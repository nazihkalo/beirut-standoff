// Life along the sea: where the walk beside the railing runs, and who stops there. The railing belongs to sea.js, which leaves it as walls 1.05 m high that nobody owns.
// Pure: no drawing, everything is handed in, so test/life.test.mjs can check it.
import { hash } from '../world.js';
import { streets } from '../cities/gulf.js';
const pick = (l, h) => l[Math.floor(h * l.length) % l.length];
/** Nobody else's: a wall of the railing. */
export const isRail = (s) => s.h === 1.05 && !s.owner;

/** The pieces of the railing, each with the direction to the sea: { a, b, nx, nz, L }. Pieces without water near by are left out. */
export function railing(walls, sea) {
  const out = [];
  for (const s of walls) {
    if (!isRail(s)) continue; const dx = s.bx - s.ax, dz = s.bz - s.az, L = Math.hypot(dx, dz); if (L < 0.8) continue; const nx = -dz / L, nz = dx / L, x = (s.ax + s.bx) / 2, z = (s.az + s.bz) / 2;
    for (let d = 2; d < 110; d += 3) { const l = sea(x + nx * d, z + nz * d), r = sea(x - nx * d, z - nz * d); if (l === r) { if (l) break; continue; } const k = l ? 1 : -1; out.push({ a: [s.ax, s.az], b: [s.bx, s.bz], nx: nx * k, nz: nz * k, L }); break; }
  }
  return out;
}
/** The line people walk along, as stretches of points about 2.9 m from the railing. `free(x, z)` says where a walker fits, `open(p, q)` whether the way between two points is clear. */
export function walkway(rails, free, open, from = [2.9, 2.3, 3.8, 1.7]) {
  const out = []; let run = null, last = null;
  const at = (p, q) => { for (const d of from) { const x = p[0] - q.nx * d, z = p[1] - q.nz * d; if (free(x, z)) return { x, z }; } return null; };
  for (const q of rails) {
    let ends = [q.a, q.b]; if (last && Math.hypot(last[0] - q.b[0], last[1] - q.b[1]) < Math.hypot(last[0] - q.a[0], last[1] - q.a[1])) ends = [q.b, q.a];
    if (!last || Math.hypot(last[0] - ends[0][0], last[1] - ends[0][1]) > 6) run = null;
    for (const e of ends) { const p = at(e, q); if (!p) { run = null; continue; } const o = run?.at(-1); if (o && Math.hypot(o.x - p.x, o.z - p.z) < 3) continue; if (o && !open(o, p)) run = null; if (!run) out.push(run = []); run.push(p); }
    last = ends[1];
  }
  return out.filter((r) => r.length > 1);
}

/** Who stops by the sea, as parties for life.js: two at the railing, somebody fishing, friends on chairs they brought, people on a bench, a cart with coffee and kaak. Always the same for the same railing. */
export function stops(rails, benches, free, inside = null) {
  const { shoreMen: MEN, shoreWomen, cart } = streets().people, ALL = [...MEN, ...shoreWomen], out = []; let way = 40, carts = 60;
  const person = (s, n, act, more) => ({ seat: -1, stand: null, act, look: pick(ALL, hash(s + n * 7.7)), every: 7 + hash(s + n * 3.1) * 8, off: hash(s + n * 5.3) * 20, wide: hash(s + n * 9.1), ...more }), talk = (h) => pick(['talk', 'phone', 'coffee', 'talk', 'smoke', 'talk'], h);
  for (const q of rails) {
    way += q.L; carts += q.L; if (q.L < 3) continue; const x = (q.a[0] + q.b[0]) / 2, z = (q.a[1] + q.b[1]) / 2, s = Math.abs(Math.round(x * 13.7) * 31 + Math.round(z * 7.3)) % 1000003, tx = (q.b[0] - q.a[0]) / q.L, tz = (q.b[1] - q.a[1]) / q.L, sea = Math.atan2(q.nx, q.nz), r = hash(s + 1);
    const at = (along, back, h = sea) => ({ x: x + tx * along - q.nx * back, z: z + tz * along - q.nz * back, h }), P = at(0, 1), party = { x: P.x, z: P.z, h: sea, kind: 'shore', shore: true, table: null, seats: [], people: [], things: [] };
    if (cart && carts > 170) { // the cart stands back from the railing, its owner behind it, a customer in front
      const c = [6.4, 5.4, 4.6].map((d) => at(0, d)).find((p) => free(p.x, p.z, 1.3));
      if (c) { carts = 0; way = 0; party.x = c.x; party.z = c.z; party.things.push({ kind: 'cart', ...c, h: sea + Math.PI }); const b = Number(((c.x - x) * -q.nx + (c.z - z) * -q.nz).toFixed(2)); party.people.push(person(s, 1, 'fold', { stand: 'cart', at: at(0.1, b - 1, sea + Math.PI), look: pick(MEN, r) }), person(s, 2, 'coffee', { stand: 'cart', at: at(-0.35, b + 0.95) }), person(s, 3, 'talk', { stand: 'cart', at: at(0.5, b + 1, sea - 0.25) })); out.push(party); continue; }
    }
    if (way < 11) continue;
    if (r < 0.46) { // at the railing: looking out to sea, or with their back to it
      way = 0; const n = hash(s + 2) < 0.7 ? 2 : 1, back = hash(s + 3) < 0.35; for (let i = 0; i < n; i++) { const b = back && i === 0; party.people.push(person(s, i + 1, talk(hash(s + 11 + i)), { stand: b ? 'back' : 'rail', at: at((i - (n - 1) / 2) * 0.85, b ? 0.52 : 0.45, b ? sea + Math.PI : sea) })); }
    } else if (r < 0.66) { // a rod over the railing, a bucket at their feet, sometimes a second rod
      way = 0; const n = hash(s + 2) < 0.35 ? 2 : 1; for (let i = 0; i < n; i++) { party.people.push(person(s, i + 1, 'fish', { look: pick(MEN, hash(s + 5 + i)), stand: 'fish', at: at((i - (n - 1) / 2) * 2.4, 0.62) })); } party.things.push({ kind: 'bucket', ...at(n > 1 ? 0 : 0.6, 0.55) });
    } else if (r < 0.84) { // plastic chairs from home, turned to each other and to the sea
      const n = 2 + (hash(s + 2) < 0.5); if (![-1, 0, 1].every((k) => { const p = at(k, 1.7); return free(p.x, p.z, 0.6); })) continue; way = 0; const pipe = hash(s + 4) < 0.4;
      for (let i = 0; i < n; i++) { const k = (i - (n - 1) / 2), c = at(k * 1.05, 1.7 + Math.abs(k) * -0.25, sea - k * 0.45 * Math.sign(tx * q.nz - tz * q.nx)); party.seats.push(c); party.things.push({ kind: 'chair', ...c }); party.people.push(person(s, i + 1, i === 0 && pipe ? 'hose' : pick(['coffee', 'talk', 'both', 'phone', 'coffee'], hash(s + 20 + i)), { seat: i })); }
    } else continue;
    if (inside && party.people.some((p) => p.at && inside(p.at.x, p.at.z))) continue;
    out.push(party);
  }
  // Benches that look at the sea: every second one is taken.
  for (const b of benches) {
    let q = null, d = 16; for (const o of rails) { const v = Math.hypot((o.a[0] + o.b[0]) / 2 - b.x, (o.a[1] + o.b[1]) / 2 - b.z); if (v < d) { d = v; q = o; } } if (!q) continue; const s = Math.abs(Math.round(b.x * 11.3) * 17 + Math.round(b.z * 5.9)) % 1000003; if (hash(s) < 0.4) continue;
    const h = b.nx * q.nx + b.nz * q.nz > 0 ? Math.atan2(b.nx, b.nz) : Math.atan2(-b.nx, -b.nz), n = hash(s + 1) < 0.65 ? 2 : 1, party = { x: b.x, z: b.z, h, kind: 'shore', shore: true, table: null, seats: [], people: [], things: [] };
    for (let i = 0; i < n; i++) { const k = n > 1 ? (i - 0.5) * 0.84 : 0.3; party.seats.push({ x: b.x + Math.cos(h) * k, z: b.z - Math.sin(h) * k, h }); party.people.push(person(s, i + 1, talk(hash(s + 11 + i)), { seat: i })); } out.push(party);
  }
  return out;
}
/** Benches among the walls that props.js left: rings 1.8 by 0.5 m, 0.8 m high. */
export function benchesOf(walls) {
  const out = [], seen = new Set(); for (const s of walls) { const o = s.owner; if (s.h !== 0.8 || !o?.prop || seen.has(o) || o.pts?.length !== 4) continue; seen.add(o); const L = Math.hypot(s.bx - s.ax, s.bz - s.az), p = o.pts, e = [0, 1].map((i) => [p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]]), l = e.map((v) => Math.hypot(v[0], v[1])), k = l[0] > l[1] ? 0 : 1; if (L > 1.9 || Math.abs(l[k] - 1.8) > 0.05 || Math.abs(l[1 - k] - 0.5) > 0.05) continue; out.push({ x: (p[0][0] + p[2][0]) / 2, z: (p[0][1] + p[2][1]) / 2, nx: -e[k][1] / l[k], nz: e[k][0] / l[k] }); }
  return out;
}
