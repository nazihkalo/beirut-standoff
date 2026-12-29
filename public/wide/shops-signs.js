// Blue street name plates on house corners, and the overhead signs of the big roads.
import { L, mul } from '../facadekit.js';
import { isArabic, DOWN, UP } from './shops-ink.js';
import { baseOf } from './buildings.js';

const WHITE = [232, 234, 230], BLUE = [24, 66, 142];

// ---------- street name plates ----------
/** What a plate says. Streets that are only numbered carry the number of their sector first: 16-14 is street 14 of sector 16. */
export function plateText(r) {
  const n = r.name && r.name !== 'undefined' ? r.name.trim() : '', ar = isArabic(n) ? n : '', la = (r.latin && r.latin !== 'undefined' ? r.latin : isArabic(n) ? '' : n).trim(), m = /(?:^|\s)(\d{1,2})-(\d{1,3})\b/.exec(n + ' ' + la);
  return ar || la ? { ar: ar || (m && /^(rue|street)/i.test(la) ? `شارع ${m[1]}-${m[2]}` : ''), la, sector: m ? m[1] : '' } : null;
}
export function* namePlates(C, fronts, low) {
  const { t, wide, q, ink, paint } = C, white = paint('#f6f7f3'), nodes = new Map();
  for (const r of t.roads) { if (r.tunnel || r.bridge) continue; r.ids.forEach((id, i) => { const p = r.pts[i]; if (p[0] < t.x - 25 || p[1] < t.z - 25 || p[0] > t.x + t.size + 25 || p[1] > t.z + t.size + 25) return; let j = nodes.get(id); if (!j) nodes.set(id, j = { x: p[0], z: p[1], arms: [] });
    for (const k of [i - 1, i + 1]) { const o = r.pts[k]; if (!o) continue; const l = Math.hypot(o[0] - p[0], o[1] - p[1]); if (l > 0.5) j.arms.push({ r, dx: (o[0] - p[0]) / l, dz: (o[1] - p[1]) / l }); } }); }
  yield; const cells = new Map(), key = (x, z) => Math.floor(x / 30) + ',' + Math.floor(z / 30); let count = 0;
  for (const b of t.buildings) { // house corners, by 30 m squares
    if (b.hidden || b.custom || b.stone || b.minH > 0.5 || b.h < 4.5 || b.kind === 'roof') continue; let A = 0; const P = b.pts; for (let i = 0, j = P.length - 1; i < P.length; j = i++) A += P[j][0] * P[i][1] - P[i][0] * P[j][1];
    for (let i = 0; i < P.length; i++) { const a = P[i], c = P[(i + 1) % P.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l < 2.2) continue; const dx = (c[0] - a[0]) / l, dz = (c[1] - a[1]) / l, s = A > 0 ? 1 : -1, n = [dz * s, -dx * s]; for (const [p, d] of [[a, 1], [c, -1]]) { const k = key(p[0], p[1]); if (!cells.has(k)) cells.set(k, []); cells.get(k).push({ x: p[0], z: p[1], dx: dx * d, dz: dz * d, n, b }); } }
    if (++count % 25 === 0) yield;
  }
  const done = [], shopAt = (x, z, n) => fronts.find((f) => f.signTop && f.at.nx * n[0] + f.at.nz * n[1] > 0.9 && Math.hypot(f.at.x - x, f.at.z - z) < f.signHalf + 0.6);
  for (const j of nodes.values()) {
    if (j.arms.length < 3 || wide.terrain.inCore(j.x, j.z)) continue; const seen = new Set();
    for (const a of j.arms) {
      if (/^motorway/.test(a.r.kind)) continue; const text = plateText(a.r); if (!text) continue; const id = text.ar + '|' + text.la; if (seen.has(id) || done.some((d) => d.id === id && Math.hypot(d.x - j.x, d.z - j.z) < 45)) continue;
      let best = null, score = 34; const w = a.r.width / 2;
      for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const c of cells.get(key(j.x + u * 30, j.z + v * 30)) || []) {
        if (c.dx * a.dx + c.dz * a.dz < 0.88) continue; const rx = c.x - j.x, rz = c.z - j.z, along = rx * a.dx + rz * a.dz, side = rx * a.dz - rz * a.dx, off = Math.abs(side); // the wall runs away from the crossing, beside the street, and looks at it
        if (along < 0.5 || along > 26 || off > w + 10 || off < w * 0.6 || (c.n[0] * a.dz - c.n[1] * a.dx) * Math.sign(side) > -0.8) continue; let s = along + (off - w) * 1.2; if (s < score) { const x = c.x + c.dx * 0.95 + c.n[0] * 0.2, z = c.z + c.dz * 0.95 + c.n[1] * 0.2; if (shopAt(x, z, c.n)) s += 9; /* better a corner without a shop board */ if (s >= score) continue; const to = off - 0.4; if (wide.world.walls.cast(x, z, x + c.n[0] * to, z + c.n[1] * to) < 1) continue; score = s; best = c; }
      }
      if (!best) continue; seen.add(id); done.push({ id, x: j.x, z: j.z }); const c = best, x = c.x + c.dx * 0.95, z = c.z + c.dz * 0.95; if (x < t.x - 30 || x > t.x + t.size + 30) continue;
      let y = C.y(x + c.n[0] * 0.5, z + c.n[1] * 0.5) + 2.75; const shop = shopAt(x, z, c.n); if (shop) y = Math.max(y, shop.signTop + 0.32);
      if (!low.has(c.b)) low.set(c.b, baseOf(c.b, wide)); if (y + 0.4 > low.get(c.b) + c.b.h) continue; plate(C, [x, z], c.n, y, text, white);
    }
    if (seen.size) yield;
  }
}
function plate({ q, ink }, o, n, y, { ar, la, sector }, white) {
  const T = [n[1], -n[0]], W = 0.44, H = sector ? 0.31 : 0.25, D = 0.09, at = (v) => [o[0] + n[0] * (D + 0.022), y + v, o[1] + n[1] * (D + 0.022)];
  q.box(o, T, n, -W, W, y - H, y + H, 0, D, L.metal, WHITE); q.box(o, T, n, -W + 0.022, W - 0.022, y - H + 0.022, y + H - 0.022, D, D + 0.012, L.metal, BLUE);
  const up = sector ? 0.06 : 0; if (ar && la) { ink.put(ar, at(0.11 + up), n, 0.27, 0.8, white); ink.put(la, at(-0.1 + up), n, 0.2, 0.8, white); } else ink.put(ar || la, at(up), n, 0.28, 0.8, white);
  if (sector) ink.put(`Secteur ${sector} قطاع`, at(-0.225), n, 0.13, 0.8, white);
}

// ---------- overhead signs ----------
// Where the big roads lead. Places far away are the points where their road leaves the map. [Arabic, Latin, long distance (green) or district (blue), reach in metres, x, z, ...more x, z]
const PLACES = [
  ['المطار', 'Airport', 1, 450, -1250, 7700], ['وسط المدينة', 'Centre Ville', 1, 280, 0, 0], ['طرابلس', 'Tripoli', 1, 140, 4383, 133], ['صيدا', 'Saida', 1, 160, -2460, 11480, -2161, 10900], ['دمشق', 'Damascus', 1, 380, 4200, 5150],
  ['الحمرا', 'Hamra', 0, 240, -2216, -20], ['الروشة', 'Raouche', 0, 240, -2934, 879], ['فردان', 'Verdun', 0, 200, -2153, 1061], ['الكولا', 'Cola', 0, 200, -945, 2157], ['الأشرفية', 'Achrafieh', 0, 260, 1350, 900], ['المتحف', 'Musée', 0, 200, 830, 1818],
  ['المرفأ', 'Port', 0, 220, 950, -330], ['الدورة', 'Dora', 0, 260, 4000, 230], ['الجناح', 'Jnah', 0, 260, -2034, 3295], ['الأوزاعي', 'Ouzai', 0, 260, -2072, 5100], ['الحازمية', 'Hazmieh', 0, 300, 2901, 4586],
];
const PACE = { motorway: 22, trunk: 16, primary: 12, secondary: 10, tertiary: 7.5 }, pace = (k) => PACE[k] || (/^(motorway|trunk)_link$/.test(k) ? 11 : /_link$/.test(k) ? 8 : 0);
const plans = new WeakMap();

/** Works out once, a little at a time, where signs stand and what they say: the shortest drive to every place, from every fork of the big roads. */
function* plan(wide, out) {
  const g = wide.world.graph, N = g.nodes, ok = (a) => !a.e.road.oneway || a.fwd, none = [], big = [], costs = [];
  for (const n of N) { const l = n.adj.filter((a) => pace(a.e.road.kind)); big.push(l.length ? l : none); if (big.length % 8000 === 0) yield; }
  for (const [, , , reach, ...at] of PLACES) { // backwards from the place
    const D = new Float32Array(N.length).fill(Infinity), heap = [], push = (d, i) => { let k = heap.length; heap.push([d, i]); while (k) { const p = k - 1 >> 1; if (heap[p][0] <= d) break; heap[k] = heap[p]; k = p; } heap[k] = [d, i]; };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= last[0]) break; heap[k] = heap[c]; k = c; } heap[k] = last; } return top; };
    for (let i = 0; i < N.length; i++) if (big[i].length) for (let k = 0; k < at.length; k += 2) if (Math.abs(N[i].x - at[k]) < reach && Math.hypot(N[i].x - at[k], N[i].z - at[k + 1]) < reach) { D[i] = 0; push(0, i); break; }
    let n = 0; while (heap.length) { const [d, i] = pop(); if (d > D[i]) continue; for (const a of big[i]) { if (a.e.road.oneway && a.fwd) continue; const c = Math.fround(d + a.e.len / pace(a.e.road.kind)); if (c < D[a.to]) { D[a.to] = c; push(c, a.to); } } if (++n % 1500 === 0) yield; }
    costs.push(D); yield;
  }
  const dir = (i, j) => { const x = N[j].x - N[i].x, z = N[j].z - N[i].z, l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
  /** Follows a road from i by way of j for some metres, as straight as it goes. Returns the direction from i to there. */
  const follow = (i, j, most) => { let a = i, b = j, run = Math.hypot(N[j].x - N[i].x, N[j].z - N[i].z); while (run < most) { const d = dir(a, b); let best = null, dot = 0.5; for (const e of big[b]) if (e.to !== a && ok(e)) { const q = dir(b, e.to), v = q[0] * d[0] + q[1] * d[1]; if (v > dot) { dot = v; best = e; } } if (!best) break; run += best.e.len; a = b; b = best.to; } return dir(i, b); };
  const found = []; for (let i = 0; i < N.length; i++) {
    if (i % 1500 === 0) yield; if (big[i].length < 3) continue; const n = N[i]; if (wide.terrain.inCore(n.x, n.z)) continue;
    for (const into of big[i]) { // `into` leads back to where the driver comes from
      const r = into.e.road; if (!/^(motorway|trunk|primary)$/.test(r.kind) || (r.oneway && into.fwd)) continue; const d = dir(into.to, i);
      const ways = big[i].filter((a) => a.to !== into.to && ok(a)).map((a) => { const w = follow(i, a.to, 45); return { a, turn: Math.atan2(w[1] * d[0] - w[0] * d[1], w[0] * d[0] + w[1] * d[1]) }; }).filter((w) => Math.abs(w.turn) < 2); if (ways.length < 2) continue;
      for (const w of ways) w.to = []; PLACES.forEach((p, k) => { let best = null, c = Infinity; for (const w of ways) { const v = costs[k][w.a.to] + w.a.e.len / pace(w.a.e.road.kind); if (v < c) { c = v; best = w; } } let away = Infinity, ahead = 0; for (let q = 4; q < p.length; q += 2) { const x = p[q] - n.x, z = p[q + 1] - n.z, l = Math.hypot(x, z); if (l < away) { away = l; ahead = (x * d[0] + z * d[1]) / l; } } if (best && away > 500 && ahead > -0.25 && c < 20 + away / 7) best.to.push({ k, c, away }); });
      const good = ways.filter((w) => w.to.length); if (good.length < 2 && !(good.length && good[0].to.length > 1)) continue;
      // Back along the road to where the sign stands, not beyond another fork.
      let a = i, b = into.to, run = Math.hypot(N[b].x - n.x, N[b].z - n.z); while (run < 55) { const h = dir(b, a); if (big[b].filter((e) => e.to !== a && ok(e) && dir(b, e.to)[0] * h[0] + dir(b, e.to)[1] * h[1] > -0.5).length) break; const e = big[b].find((q) => q.to !== a && (!q.e.road.oneway || !q.fwd) && /^(motorway|trunk|primary)$/.test(q.e.road.kind) && dir(q.to, b)[0] * h[0] + dir(q.to, b)[1] * h[1] > 0.8); if (!e) break; run += e.e.len; a = b; b = e.to; }
      const h = dir(b, a), e = big[b].find((q) => q.to === a), road = e.e.road; if (run < 18 || road.bridge || road.tunnel) continue; const u = Math.min(3, e.e.len * 0.3); found.push({ x: N[b].x + h[0] * u, z: N[b].z + h[1] * u, dx: h[0], dz: h[1], w: road.width, two: !road.oneway, good, value: pace(road.kind) + good.length * 4 });
    }
  }
  yield; const all = new Map(); let m = 0; for (const e of g.edges) { if (++m % 6000 === 0) yield; const n = N[e.a], k = Math.floor(n.x / 40) + ',' + Math.floor(n.z / 40); if (!all.has(k)) all.set(k, []); all.get(k).push(e); }
  yield; const gap = (x, z, bridges) => { let d = 20; for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const e of all.get((Math.floor(x / 40) + u) + ',' + (Math.floor(z / 40) + v)) || []) { if (bridges && !e.road.bridge) continue; const a = N[e.a], b = N[e.b], X = b.x - a.x, Z = b.z - a.z, s = Math.max(0, Math.min(1, ((x - a.x) * X + (z - a.z) * Z) / (X * X + Z * Z || 1))); d = Math.min(d, Math.hypot(x - a.x - X * s, z - a.z - Z * s) - e.road.width / 2); } return d; };
  found.sort((a, b) => b.value - a.value); let n = 0; for (const s of found) {
    if (++n % 40 === 0) yield; if (out.some((o) => { const d = Math.hypot(o.x - s.x, o.z - s.z); return d < 45 || (d < 230 && o.dx * s.dx + o.dz * s.dz > 0.6); }) || gap(s.x, s.z, true) < 9) continue;
    s.ends = [1, -1].map((k) => { const q = s.w / 2 + 0.8, x = s.x - s.dz * k * q, z = s.z + s.dx * k * q; return { k, x, z, ok: gap(x, z) > 0.35 }; }).filter((e) => e.ok); if (!s.ends.length) continue;
    // At most three boards, one for each way first, then a second place for the way straight on. Far places are worth more on big roads.
    const main = s.good.reduce((a, b) => (Math.abs(b.turn) < Math.abs(a.turn) ? b : a)), pick = (w) => w.to.sort((a, b) => (PLACES[a.k][2] ? 0.55 : 1) * a.c - (PLACES[b.k][2] ? 0.55 : 1) * b.c), cells = []; for (const w of [main, ...s.good.filter((q) => q !== main)].slice(0, 3)) cells.push({ p: pick(w)[0].k, turn: w.turn, straight: w === main && Math.abs(w.turn) < 0.6 }); if (cells.length < 3 && main.to[1]) cells.push({ p: main.to[1].k, turn: main.turn, straight: Math.abs(main.turn) < 0.6 });
    s.cells = cells.sort((a, b) => a.turn - b.turn); s.good = null; out.push(s);
  }
}
export function* roadSigns(C) {
  const { t, wide, q, ink, paint } = C; let p = plans.get(wide); if (!p) { p = { out: [] }; p.run = plan(wide, p.out); plans.set(wide, p); }
  while (!p.done) { if (p.run.next().done) p.done = true; yield; } // several squares may take turns at this
  const steel = [146, 150, 152], white = paint('#ffffff');
  for (const s of p.out) {
    if (s.x < t.x || s.z < t.z || s.x >= t.x + t.size || s.z >= t.z + t.size) continue; const ends = s.ends.filter((e) => !C.solid(e.x, e.z, 0.5)); if (!ends.length) continue;
    const n = [-s.dx, -s.dz], T = [n[1], -n[0]], o = [s.x, s.z], y = C.y(s.x, s.z), m = s.cells.length, w = Math.min(3.5, (s.w + 1.2) / m), h = w * 0.52, Y = y + 5.7, half = s.w / 2 + 0.8; // T points to the driver's right
    for (const e of ends) { const gy = C.y(e.x, e.z); q.box([e.x, e.z], T, n, -0.15, 0.15, gy - 0.4, Y + h * 0.85, -0.15, 0.15, L.metal, steel, { back: true, bottom: false }); q.box([e.x, e.z], T, n, -0.35, 0.35, gy - 0.4, gy + 0.25, -0.35, 0.35, L.concrete, [176, 172, 164], { back: true, bottom: false }); wide.wall(t, [e.x - 0.2, e.z], [e.x + 0.2, e.z], 3); }
    const a = ends.length > 1 ? -half : Math.min(ends[0].k * half, -m * w / 2), b = ends.length > 1 ? half : Math.max(ends[0].k * half, m * w / 2); for (const v of [0.25, 0.75]) q.box(o, T, n, a, b, Y + h * v - 0.09, Y + h * v + 0.09, -0.12, 0.06, L.metal, steel, { back: true });
    s.cells.forEach((c, i) => { const [ar, la, far] = PLACES[c.p], x0 = (i - m / 2) * w + 0.04, x1 = x0 + w - 0.08, mid = (x0 + x1) / 2, bg = far ? [22, 116, 84] : [28, 84, 168], at = (v) => [o[0] + T[0] * mid + n[0] * 0.17, Y + h * v, o[1] + T[1] * mid + n[1] * 0.17];
      q.box(o, T, n, x0, x1, Y, Y + h, 0.07, 0.14, L.metal, WHITE, { back: true }); q.box(o, T, n, x0 + 0.05, x1 - 0.05, Y + 0.05, Y + h - 0.05, 0.14, 0.15, L.metal, bg);
      ink.put(ar, at(0.78), n, h * 0.38, w - 0.4, white); ink.put(la, at(0.5), n, h * 0.29, w - 0.4, white); const k = Math.abs(c.turn); ink.put(c.straight ? DOWN : UP, at(0.2), n, h * 0.36, w, white, undefined, c.straight ? 0 : Math.sign(c.turn) * (k > 1.15 ? Math.PI / 2 : Math.PI / 4)); });
    yield;
  }
}
/** For checking: every sign with what it says. */
export const signList = (wide) => (plans.get(wide)?.out || []).map((s) => ({ x: Math.round(s.x), z: Math.round(s.z), to: [Math.round(s.dx * 10) / 10, Math.round(s.dz * 10) / 10], says: s.cells.map((c) => PLACES[c.p][1] + ' ' + (c.straight ? 'ahead' : Math.round(c.turn * 57))) }));
