// The finished plan of all bridges, ramps and tunnels, read back from city.pack. Working it out (plan() in decks.js) takes two seconds on a phone and gives the same result every time.
// The file holds what was decided: heights, edges, roofs, walls and piers. Whatever simply follows from that is worked out again here in the same way as in decks.js. Lengths are in millimetres.
// test/city-pack.test.mjs compares every bridge with a fresh plan, so a change there that is not followed here does not go unnoticed.
import { Cells } from './decks-survey.js';
import { DIP } from './ground-field.js';
const HEAD = 5, PIER = [0, 0.22, -0.22, 0.36, -0.36], KINDS = [null, 'tunnel', 'cut', 'rail'], NONE = [];
export const F = { roof: 1, foot: 2, stair: 4, stopA: 8, stopB: 16, face: 32, post: 64, narrow: 128, low: 256, dead: 512 }; // low: a rail on an earth ramp; dead: deep enough to be closed off where it ends

/** What decks.js calls S, from a Reader (city-pack.js) that stands at the bridges. */
export function readDecks(r, wide) {
  const city = wide.city, T = wide.terrain, size = city.tile, nodes = r.n(), line = () => { const l = new Int32Array(nodes); for (let i = 0; i < nodes; i++) l[i] = r.z() + 2 * (l[i - 1] || 0) - (l[i - 2] || 0); return l; }, X = line(), Z = line(), Y = line();
  const spot = Array.from({ length: nodes }, (_, i) => [X[i] / 1000, Z[i] / 1000]), bare = spot.map((p) => T.at(p[0], p[1]) - DIP), stubs = new Set(Array.from({ length: r.n() }, () => city.roads[r.n()])), pieces = new Array(r.n()), full = new Map(), at = new Map(), more = [];
  let fresh = 0, road = 0; const point = () => { const d = r.n(); return d ? fresh - d : fresh++; };
  for (let i = 0; i < pieces.length; i++) {
    const f = r.n(), na = point(), nb = point(); road += r.z(); const R = city.roads[road], foot = !!(f & F.foot), w = foot ? 2.4 : R.width, hw = w / 2, a = spot[na], b = spot[nb], level = r.z(), x = b[0] - a[0], z = b[1] - a[1], len = Math.sqrt(x * x + z * z) || 1e-6, ya = Y[na] / 1000, yb = Y[nb] / 1000, lie = foot ? DIP : 0, ta = bare[na] + lie, tb = bare[nb] + lie; // footbridges count from the pavement, not from the roadway
    let q = full.get(hw); if (!q) full.set(hw, q = [[hw, hw], [hw, hw]]); let e = q; if (f & F.narrow) { q = [0, 1].map(() => [0, 1].map(() => hw - r.n() / 1000)); e = q.map((v) => v.map((u) => u - r.n() / 1000)); }
    const p = pieces[i] = { a, b, na, nb, ya, yb, ta, tb, w, road: R, level, len, dx: x / len, dz: z / len, hw, r: q, e, la: ya - ta, lb: yb - tb, lift: (ya - ta + yb - tb) / 2, roof: !!(f & F.roof), oa: null, ob: null, sides: null, seen: 0 };
    if (foot) { p.foot = true; p.stair = !!(f & F.stair); if (f & F.stopA) p.stopA = true; if (f & F.stopB) p.stopB = true; if (f & F.post) p.post = b; } if (f & F.face) p.face = [r.n(), r.n()];
    const kind = KINDS[r.n()], side = () => { const n = r.n(); if (!n) return NONE; if (n === 1) return [{ k0: 0, k1: 1, capped: false, top: Infinity, kind }]; return Array.from({ length: n - 1 }, () => { const c = r.n(), t = r.n(); return { k0: (c & 3) / 3, k1: (c >> 2 & 3) / 3, capped: !!(c & 16), top: t ? Math.max(ta, tb) + (t % 2 ? -(t + 1) / 2 : t / 2) / 1000 - 100 : Infinity, kind }; }); };
    p.sides = kind ? [side(), side()] : [NONE, NONE]; const pier = r.n(); more.push(f, pier); for (const n of [na, nb]) { const l = at.get(n); if (l) l.push(p); else at.set(n, [p]); }
  }
  // The same steps as place(), edges() and piers() in decks.js, in the same order.
  const out = (p, n) => { const l = at.get(n); let q = null, c = 0; for (const o of l) if (o !== p && o.road === p.road) { q = o; c++; } if (c !== 1) q = l.length === 2 ? l[l[0] === p ? 1 : 0] : null; let x = p.dx, z = p.dz; if (q) { const s = (q.nb === n) === (p.na === n) ? 1 : -1, c = p.dx * q.dx * s + p.dz * q.dz * s; if (c > 0.3) { x += q.dx * s; z += q.dz * s; const m = Math.sqrt(x * x + z * z); x /= m; z /= m; const k = 1 / Math.max(0.6, x * p.dx + z * p.dz); return [-z * k, x * k]; } } return [-z, x]; };
  const cells = new Cells(12), solids = new Cells(16), bySquare = new Map(), solid = (a, b, y0, y1) => solids.add(Math.min(a[0], b[0]) - 1.3, Math.min(a[1], b[1]) - 1.3, Math.max(a[0], b[0]) + 1.3, Math.max(a[1], b[1]) + 1.3, { ax: a[0], az: a[1], bx: b[0], bz: b[1], y0, y1, r: undefined });
  for (const p of pieces) { p.oa = out(p, p.na); p.ob = out(p, p.nb); const m = p.hw + 1.5; cells.add(Math.min(p.a[0], p.b[0]) - m, Math.min(p.a[1], p.b[1]) - m, Math.max(p.a[0], p.b[0]) + m, Math.max(p.a[1], p.b[1]) + m, p); const k = Math.floor((p.a[0] + p.b[0]) / 2 / size) + '_' + Math.floor((p.a[1] + p.b[1]) / 2 / size), l = bySquare.get(k); if (l) l.push(p); else bySquare.set(k, [p]); }
  pieces.forEach((p, i) => {
    const f = more[i * 2], across = (q, o, h) => ({ a: [q[0] - o[0] * h, q[1] - o[1] * h], b: [q[0] + o[0] * h, q[1] + o[1] * h] });
    for (const g of [0, 1]) for (const s of p.sides[g]) {
      const P = (k) => { const h = (p.e[g][0] + (p.e[g][1] - p.e[g][0]) * k + 0.15) * (g ? 1 : -1); return [p.a[0] + (p.b[0] - p.a[0]) * k + (p.oa[0] * (1 - k) + p.ob[0] * k) * h, p.a[1] + (p.b[1] - p.a[1]) * k + (p.oa[1] * (1 - k) + p.ob[1] * k) * h]; };
      s.a = P(s.k0); s.b = P(s.k1); s.ya = p.ya + (p.yb - p.ya) * s.k0; s.yb = p.ya + (p.yb - p.ya) * s.k1; const lo = Math.min(s.ya, s.yb), hi = Math.max(s.ya, s.yb);
      solid(s.a, s.b, f & F.low ? Math.min(p.ta, p.tb) : lo, Math.min(s.top, s.kind === 'rail' ? hi + 0.9 : s.kind === 'cut' ? Math.max(p.ta, p.tb) + 1 : lo + HEAD - 0.4));
    }
    if (p.foot) { for (const [end, q, o] of [[p.stopA, p.a, p.oa], [p.stopB, p.b, p.ob]]) if (end) { const s = across(q, o, p.hw + 0.15); (p.stops ||= []).push(s); solid(s.a, s.b, p.ya, p.ya + 0.9); } if (p.post) solid(p.post, [p.post[0] + 0.02, p.post[1]], p.tb - 0.5, p.tb + 1); return; }
    if (f & F.dead) for (const [n, q, o] of [[p.na, p.a, p.oa], [p.nb, p.b, p.ob]]) if (at.get(n).length === 1) { p.shut = { n, ...across(q, o, p.hw + 0.3) }; solid(p.shut.a, p.shut.b, Math.min(p.ya, p.yb), p.roof ? p.ya + HEAD - 0.4 : Math.max(p.ta, p.tb) + 1); }
  });
  pieces.forEach((p, i) => { const k = more[i * 2 + 1]; if (!k) return; const o = PIER[k - 1] * p.w, x = (p.a[0] + p.b[0]) / 2 - p.dz * o, z = (p.a[1] + p.b[1]) / 2 + p.dx * o; p.pier = { x, z, o }; solids.add(x - 2.5, z - 2.5, x + 2.5, z + 2.5, { ax: x - p.dx * 0.55, az: z - p.dz * 0.55, bx: x + p.dx * 0.55, bz: z + p.dz * 0.55, y0: Math.min(p.ta, p.tb) - 1, y1: (p.ya + p.yb) / 2 - 2, r: 0.75 }); });
  return { wide, pieces, cells, solids, at, bySquare, stubs, roads: null, over: null };
}

/** Writes a plan with a Writer (tools/city/pack.mjs). Throws where the plan holds something that readDecks() could not give back. */
export function writeDecks(w, S) {
  const roads = new Map(S.wide.city.roads.map((r, i) => [r, i])), num = new Map(), X = [], Z = [], Y = [], mm = (v) => Math.round(v * 1000), no = (p, why) => { throw new Error(`bridge on road ${p.road.id}: ${why}`); };
  for (const p of S.pieces) for (const [n, q, y] of [[p.na, p.a, p.ya], [p.nb, p.b, p.yb]]) { let i = num.get(n); if (i === undefined) { num.set(n, i = X.length); X.push(mm(q[0])); Z.push(mm(q[1])); Y.push(mm(y)); } else if (X[i] !== mm(q[0]) || Z[i] !== mm(q[1]) || Math.abs(Y[i] - mm(y)) > 1) no(p, 'its ends do not meet its neighbours'); }
  w.n(X.length); for (const l of [X, Z, Y]) l.forEach((v, i) => w.z(v - 2 * (l[i - 1] || 0) + (l[i - 2] || 0))); w.n(S.stubs.size); for (const r of S.stubs) w.n(roads.get(r)); w.n(S.pieces.length);
  let fresh = 0, road = 0; const point = (n) => { const i = num.get(n); if (i === fresh) { w.n(0); fresh++; } else w.n(fresh - i); };
  for (const p of S.pieces) {
    const kind = KINDS.indexOf(p.sides.flat()[0]?.kind ?? null), narrow = [...p.r.flat(), ...p.e.flat()].some((v) => mm(p.hw - v)), f = { ...p, narrow, low: kind === 3 && p.lift < 2.6, dead: !p.foot && p.lift < -1.5 }; if (p.w !== (p.foot ? 2.4 : p.road.width)) no(p, 'an unusual width'); if (p.post && (p.post[0] !== p.b[0] || p.post[1] !== p.b[1])) no(p, 'a post that is not at its end');
    w.n(Object.keys(F).reduce((t, k) => t + (f[k] ? F[k] : 0), 0)); point(p.na); point(p.nb); const k = roads.get(p.road); w.z(k - road); road = k; w.z(p.level); if (narrow) { for (const v of p.r.flat()) w.n(mm(p.hw - v)); p.e.flat().forEach((v, i) => w.n(Math.max(0, mm(p.r.flat()[i] - v)))); } if (p.face) for (const v of p.face) w.n(v); w.n(kind);
    if (kind) for (const l of p.sides) { if (!l.length) w.n(0); else if (l.length === 1 && l[0].k0 === 0 && l[0].k1 === 1 && !l[0].capped && l[0].top === Infinity) w.n(1); else { w.n(l.length + 1); for (const s of l) { w.n(Math.round(s.k0 * 3) + 4 * Math.round(s.k1 * 3) + (s.capped ? 16 : 0)); const t = s.top === Infinity ? 0 : mm(s.top - Math.max(p.ta, p.tb) + 100); if (t < 0 || (!t && s.top !== Infinity)) no(p, 'a wall that ends 100 m down'); w.n(t * 2); } } }
    const o = p.pier ? PIER.findIndex((v) => Math.abs(v * p.w - p.pier.o) < 1e-6) : -1; if (p.pier && o < 0) no(p, 'a pier in an unusual place'); w.n(o + 1);
  }
}
