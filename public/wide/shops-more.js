// What the list of real businesses leaves out: tidy names, plain trade signs for the many shops nobody has mapped, and Hamra's covered pavement.
import { L } from '../facadekit.js';
import { hash } from '../world.js';
import { LITE } from '../device.js';
import { streets } from '../cities/gulf.js';
import { trade, kindOf, corner as cornerStore, crowded } from './shops-kinds.js';

// ---------- names ----------
const SPLIT = /^(\p{L}{4,}?)(concept ?store|jewelry|jewellery|hairdresser|beauty|boutique|gallery|kitchen|bakery|clothing|fashion)$/iu;
/** Some businesses are listed under their social media name: "papablond_beirut" becomes "Papablond Beirut". Proper names stay as they are. */
export function tidy(name) {
  let n = name.normalize('NFKC').replace(/\s+/g, ' ').trim(); const one = !n.includes(' '), was = n;
  n = n.replace(/[\s,-]*(tel|phone|mob)?\.?:?\s*\+?\d[\d\s/-]{6,}$/i, '').replace(/\.(com|net)\b/gi, '').replace(/^@/, '').replace(/(?:[._-]+|\s+(?=LB$))(lb|leb)$/i, ''); if (one) n = n.replace(/^([\p{L}\d]{4,})(?<!u)lb$/u, '$1');
  n = n.replace(/[_@]+/g, ' ').replace(/(\p{L}{3,})\.(?=\p{L}{3,})/gu, '$1 ').replace(/\s+/g, ' ').trim(); if (n.length < 2) return was;
  const handle = n !== was, small = !/\p{Lu}/u.test(n); if (!handle && !small) return n;
  return n.split(' ').flatMap((w) => { const m = one && SPLIT.exec(w); return m ? [m[1], m[2].replace(/^conceptstore$/i, 'concept Store')] : [w]; }).map((w) => (/^\p{Ll}/u.test(w) ? w[0].toUpperCase() + w.slice(1) : w)).join(' ');
}

// ---------- shops without a name on the map ----------
const SHARE = { primary_link: 0.4, secondary_link: 0.4, tertiary_link: 0.4, primary: 0.55, secondary: 0.6, tertiary: 0.6, trunk: 0.3, pedestrian: 0.4, unclassified: 0.34, residential: 0.2, living_street: 0.2 }, STEP = 5.4, MOST = LITE ? 22 : 48;
/** One street with shops in every house and, in Beirut, a canopy over its pavement: the city's streets.shops.hall. */
const hallOf = (r) => { const h = streets().shops.hall; return !!h && h.test(r.name + ' ' + r.latin); };

const off = (s, p) => { const u = Math.max(0, Math.min(s.l, (p[0] - s.x) * s.dx + (p[1] - s.z) * s.dz)); return Math.hypot(p[0] - s.x - s.dx * u, p[1] - s.z - s.dz * u); };
/** Walls that look at a street: { b, a, t, n, l, s: nearest piece of street, d: metres to its middle }, a at the left end seen from the street. */
export function* streetWalls(C) {
  const { t } = C, out = []; let k = 0;
  for (const b of t.buildings) {
    if (++k % 12 === 0) yield; if (C.none.has(b.id) || b.hidden || b.custom || b.stone || b.landmark || b.minH > 0.5 || b.h < 6 || !/^(yes|commercial|retail|residential|apartments|house|office)$/.test(b.kind)) continue;
    const P = b.pts; let A = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) A += P[j][0] * P[i][1] - P[i][0] * P[j][1];
    for (let i = 0; i < P.length; i++) { let p = P[i], q = P[(i + 1) % P.length]; if (A > 0) [p, q] = [q, p]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 4) continue; const T = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [-T[1], T[0]], x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2, side = (s) => s && Math.abs(s.dx * T[0] + s.dz * T[1]) >= 0.85 && (s.x - x) * n[0] + (s.z - z) * n[1] >= 0, lane = C.lane(x, z), s = side(lane) ? lane : C.nearest(x, z, 16); if (!s || Math.abs(s.dx * T[0] + s.dz * T[1]) < 0.85 || (s.x - x) * n[0] + (s.z - z) * n[1] < 0) continue;
      out.push({ b, a: p, t: T, n, l, s, d: Math.hypot(s.x - x, s.z - z) }); }
  }
  return out;
}
/** Where shops fit on a wall, as [middle, width]: between its corners, the doors up to the flats (buildings-life.js) and the shops we know by name. */
function places(w, named) {
  const no = [], out = [], add = (x, z, r) => { const dx = x - w.a[0], dz = z - w.a[1], s = dx * w.t[0] + dz * w.t[1]; if (Math.abs(dx * w.n[0] + dz * w.n[1]) < 1.5 && s > -r && s < w.l + r) no.push([s - r, s + r]); };
  for (const d of w.b.doors || []) add(d[0], d[1], 1.1); for (const f of named) if (f.at.host === w.b) add(f.at.x, f.at.z, f.at.w / 2 + 0.1); no.push([w.l - 0.3, w.l]); no.sort((a, b) => a[0] - b[0]);
  let from = 0.3; for (const [a, b] of no) { const l = a - from; if (l > 3.2) { const m = Math.max(1, Math.floor(l / STEP)), each = l / m; for (let i = 0; i < m; i++) out.push([from + each * (i + 0.5), Math.min(4.9, each - 0.2)]); } from = Math.max(from, b); }
  return out;
}
export function* unnamed(C, walls, named) {
  const { wide } = C, out = [], busy = Math.min(0.2, named.length / 200), at = [], mx = C.t.x + 120, mz = C.t.z + 120, old = crowded(mx, mz), { share, strip, third } = streets().shops, DEKKENEH = cornerStore(), arm = third && third.at(mx, mz), more = 0.7 + old * 0.6, gap = old > 0.6 ? 62 : 150; // a dekkeneh about every hundred metres in the popular quarters, one in a few streets elsewhere
  const stores = named.filter((f) => kindOf(f) === 'dekkeneh').map((f) => f.at); const hall = (w) => hallOf(w.s.r);
  for (const w of walls) {
    const lane = !w.s.r.drivable, tight = strip?.(mx, mz), base = share[w.s.r.kind] ?? SHARE[w.s.r.kind] ?? (lane ? 0.7 : undefined), p = base && (w.s.r.kind === 'trunk' && strip?.(mx, mz) ? 0.9 : base + Math.max(0, 0.6 - base) * old); if (!p || w.d - (lane ? 0 : w.s.r.width / 2) < (lane ? 0.7 : tight ? 0.35 : 0.6) || w.d - w.s.r.width / 2 > 9) continue; const slots = places(w, named), m = slots.length; if (!m) continue; let last = ''; const main = /primary|secondary|tertiary|pedestrian/.test(w.s.r.kind);
    for (let i = 0; i < m; i++) {
      const [s, wide1] = slots[i], x = w.a[0] + w.t[0] * s, z = w.a[1] + w.t[1] * s, k = Math.abs(Math.round(x * 3) * 31 + Math.round(z * 3)), r = hash(k), end = [w.a[0] + w.t[0] * (s > w.l / 2 ? w.l : 0), w.a[1] + w.t[1] * (s > w.l / 2 ? w.l : 0)], corner = Math.min(s, w.l - s) < 5 && C.segs.some((q) => q.r !== w.s.r && Math.abs(q.dx * w.t[0] + q.dz * w.t[1]) < 0.75 && off(q, end) < q.h + 7); const due = (corner || hash(k + 21) < 0.6) && !stores.some((o) => Math.hypot(o.x - x, o.z - z) < gap); if (r > (hall(w) ? 0.8 : p * more + busy + (corner ? 0.25 : 0) + (due ? 0.35 : 0))) continue;
      if (named.some((f) => Math.hypot(f.at.x - x, f.at.z - z) < f.at.w / 2 + wide1 / 2 - 0.1)) continue; const X = x + w.n[0] * 0.2, Z = z + w.n[1] * 0.2; if (wide.world.walls.cast(X, Z, X + w.n[0] * (tight ? 1.2 : 2.8), Z + w.n[1] * (tight ? 1.2 : 2.8)) < 1) continue;
      const near = (d) => d.key === last || (d.key !== 'shut' && at.some((o) => o.d === d.key && Math.hypot(o.x - x, o.z - z) < 40)); let d = trade(hash(k + 5), old, main, corner); for (let q = 0; q < 4 && near(d); q++) d = trade(hash(k + 9 + q), old, main, false); if (due && DEKKENEH) d = DEKKENEH; if (d.key === last && last !== 'shut') continue; last = d.key; if (last === 'dekkeneh') stores.push({ x, z }); at.push({ d: d.key, x, z });
      const h = hash(k + 3), shut = d.key === 'shut', one = (a, j) => a[Math.floor(hash(k + j) * a.length)] || '', A = one(d.words.filter((q) => /[\u0600-\u06ff]/.test(q)), 11), F = one(d.words.filter((q) => /[a-z]/i.test(q)), 13), name = shut ? one(d.words, 11) : h < 0.35 + old * 0.2 ? A : F, two = shut || (h > 0.2 && h < 0.35) ? '' : (arm && h > 0.3 && third.words[d.key]) || (name === A ? F : A);
      out.push({ rank: hash(k + 7) - (hall(w) ? 1 : 0) - (corner ? 0.3 : 0) - (main ? 0.25 : 0) - (d.key === 'dekkeneh' ? 2 : 0), key: d.key + k, trade: d.key, name, word: two, kind: 'shop', type: '', at: { x, z, nx: w.n[0], nz: w.n[1], w: wide1, host: w.b }, ...(lane && { lane }) });
    }
    yield;
  }
  return out.sort((a, b) => a.rank - b.rank).slice(0, (streets().shops.most && strip?.(mx, mz) ? streets().shops.most * (LITE ? 0.5 : 1) : MOST));
}

/** Hamra's pavement lies under the first floors: one long concrete canopy per house. Shops beneath get `cover`, its depth. */
export function* covered(C, walls, shops) {
  const { canopy } = streets().shops; if (!canopy) return; for (const w of walls) {
    if (!canopy.test(w.s.r.name + w.s.r.latin) || w.l < 5) continue; const { q } = C, P = (s, d) => [w.a[0] + w.t[0] * s + w.n[0] * d, w.a[1] + w.t[1] * s + w.n[1] * d];
    const free = Math.min(...[0.05, 0.5, 0.95].map((k) => C.clear(...P(w.l * k, 0.1)))), D = Math.min(2.2, free - 0.7); if (D < 1) continue; const probe = P(w.l / 2, 0.2), end = P(w.l / 2, D + 0.6); if (C.wide.world.walls.cast(...probe, ...end) < 1) continue;
    const y0 = C.y(...P(0.3, 0.8)) + 3.2, y1 = C.y(...P(w.l - 0.3, 0.8)) + 3.2, H = 0.36, col = [198, 192, 180], V = (s, y, d) => { const p = P(s, d); return [p[0], y, p[1]]; }, l = w.l;
    q.flat(V(0, y0, D), V(l, y1, D), V(l, y1 + H, D), V(0, y0 + H, D), L.concrete, col); q.flat(V(0, y0 + H, D), V(l, y1 + H, D), V(l, y1 + H, 0), V(0, y0 + H, 0), L.concrete, col); q.flat(V(0, y0, 0), V(l, y1, 0), V(l, y1, D), V(0, y0, D), L.concrete, [168, 162, 152]);
    q.flat(V(0, y0, 0), V(0, y0, D), V(0, y0 + H, D), V(0, y0 + H, 0), L.concrete, col); q.flat(V(l, y1, D), V(l, y1, 0), V(l, y1 + H, 0), V(l, y1 + H, D), L.concrete, col);
    const from = q.c.length; for (let s = 1.5; s < l - 1; s += 3) { const y = y0 + (y1 - y0) * s / l - 0.025; q.flat(V(s - 0.16, y, D * 0.5 - 0.16), V(s + 0.16, y, D * 0.5 - 0.16), V(s + 0.16, y, D * 0.5 + 0.16), V(s - 0.16, y, D * 0.5 + 0.16), L.lamp, [255, 246, 226]); } C.glow(q, from);
    for (const f of shops) { const dx = f.at.x - w.a[0], dz = f.at.z - w.a[1], s = dx * w.t[0] + dz * w.t[1]; if (Math.abs(dx * w.n[0] + dz * w.n[1]) < 0.6 && s > 0 && s < l) f.cover = { depth: D, y: y0 + (y1 - y0) * s / l }; } yield;
  }
}
