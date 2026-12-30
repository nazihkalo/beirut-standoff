// The houses of the Gulf: curtain-wall towers, banded offices, beige flats, the concrete blocks of the 1970s, low sand-coloured houses, wind towers, sheds.
// What each kind looks like is data (`styles` in public/cities/gulf.js and in a city's look.js); this file only knows how to put it together. Called by facades.js for one building.
// A front of a tower is ONE quad for as many floors as look the same, however tall: the bays repeat in the picture (facadekit.js, gf...), so 800 metres cost no more than 20 and nothing shimmers.
import { L, hex, mul } from '../facadekit.js';
import { hash, ringArea } from '../world.js';
import { look as cityLook } from '../cities/gulf.js';

const pick = (a, r) => a[Math.min(a.length - 1, Math.floor(r * a.length))], WHITE = [226, 226, 220], RED = [255, 44, 30];

export function drawGulf(B, { runs, inset }, b, T, st, name, look, col, top, y0) {
  const own = b.host || b, id = own.id % 1e6, part = b.kind === 'part', H = top - y0, q = T.base, low = !!st.low, r = hash(id + 3), r2 = hash(id + 17), r3 = hash(id + 29), ac = (st.ac || 0) * (own.life?.d.ac ?? 1), set = { ...st, ...look };
  const frame = st.tinted ? hex(set.frame || '#c5cacc') : col, wall = st.tinted ? L.metal : L[set.wall || (name === 'gulf-concrete' ? 'concrete' : 'plaster')], lay = (n) => L[n] ?? L.gfGrid;
  let crown = part ? 'plain' : typeof set.crown === 'string' || typeof set.crown === 'function' ? set.crown : pick(set.crown || ['plain'], hash(id + 31)); if (H < 45 && /step|mast|fins/.test(crown)) crown = 'plain';
  const gf = y0 > 1 ? 0 : low ? Math.min(H, st.ground) : H < 6 ? H : Math.min(st.ground, H * 0.55), para = H < 3 ? 0 : low ? 0.8 : crown === 'screen' ? Math.min(9, 2 + H * 0.045) : 1.2, body = H - gf - para;
  const floors = body < 1.8 ? 0 : set.floors > 1 && !part && body / (set.floors - 1) > 2.6 && body / (set.floors - 1) < 6 ? set.floors - 1 : Math.max(1, Math.round(body / st.floor)), fh = floors ? body / floors : 0, yf = (f) => y0 + gf + f * fh;
  const main = lay(set.layer || pick(set.faces, r)), other = set.second && !set.layer ? lay(set.second) : null, tone = (k) => [...(st.tinted ? col : mul(col, 0.98 + 0.04 * hash(id + k))), 1 + 253 * hash(id + k * 7 + 5)];
  const inside = Math.sign(ringArea(b.pts)) < 0 ? 1 : -1, big = !low && b.area > 260;

  // Setbacks: [share of the floors, metres in], from the bottom up.
  const steps = part || b.holes.length || !floors ? [] : set.steps || (crown === 'step' ? [[0.8 + 0.12 * r2, 2.6], ...(H > 120 ? [[0.95, 2.6]] : [])] : []), parts = [{ ring: b.pts, f0: 0, f1: floors }];
  for (const [share, d] of steps) { const last = parts.at(-1), f = Math.round(share * floors), ring = f > last.f0 && f < floors && inset(last.ring, d); if (!ring) continue; last.f1 = f; parts.push({ ring, f0: f, f1: floors }); }

  parts.forEach((s, n) => { const end = n === parts.length - 1, up = end ? para : 1; for (const [ring, sign] of [[s.ring, 1], ...(n ? [] : b.holes.map((h) => [h, -1]))]) for (const [k, run] of runs(ring, sign, !n && ring === b.pts ? b.bare : null).entries()) front(run, s, n, k, up, end); B.roof(T, s.ring, n ? [] : b.holes, yf(s.f1), hex(b.roofColour || pick(cityLook().roof || ['#c9c2b3'], r3))); });
  if (typeof crown === 'function') crown(kit()); else if (crown === 'mast') mast();
  if (part && b.area < 250) return;
  const ring = parts.at(-1).ring, y = yf(floors), lift = big && !b.holes.length && H > 20 ? inset(ring, Math.min(7, 2.5 + b.wide * 0.08 || 4), 0.12) : null;
  if (lift) { const h = Math.min(6, 2.6 + H * 0.02); for (const run of runs(lift, 1)) { const m = Math.max(1, Math.round(run.L / 3)); B.strip(q, run, 0, run.L, y, y + h, [0, 0, m, 1], L.gfPlant, run.L / m, h, [...mul(frame, 0.9), 200]); } B.roof(T, lift, [], y + h, [150, 148, 142]); }
  else if (!low || b.area > 140) B.clutter({ T, name: 'modern-white', r, r2, b, col: frame }, ring, b.holes, y);
  if (low || name === 'gulf-concrete') roofThings(ring, y);
  if (st.wind && !part && hash(id + 41) < st.wind) windTower(ring, y);
  if (set.light && H > set.light) lights(ring);

  /** One straight or gently bent front of one storey group. */
  function front(run, s, n, k, up, end) {
    const len = run.L, mid = run.e[run.e.length >> 1], mx = mid.a[0] + mid.t[0] * mid.l / 2 + mid.n[0] * 0.6, mz = mid.a[1] + mid.t[1] * mid.l / 2 + mid.n[1] * 0.6, blind = n ? 0 : B.at(mx, mz, own)?.h || 0, bottom = n ? yf(s.f0) : y0, y1 = yf(s.f0), y2 = yf(s.f1), yt = y2 + up;
    if (up > 0.4) for (const e of run.e) { const A = [e.a[0] - e.n[0] * 0.2, e.a[1] - e.n[1] * 0.2], Z = [A[0] + e.t[0] * e.l, A[1] + e.t[1] * e.l]; q.flat([Z[0], y2, Z[1]], [A[0], y2, A[1]], [A[0], yt, A[1]], [Z[0], yt, Z[1]], st.tinted ? L.metal : wall, mul(frame, 0.85), 3.5); }
    if (len < 1.2 || yt - bottom < 2.2 || blind >= yt - 1) { if (st.tinted && len >= 0.3 && blind < yt - 1) { B.strip(q, run, 0, len, bottom, yt, [0, 0, 1, Math.max(1, Math.round((yt - bottom) / st.floor))], main, len, st.floor, tone(k)); return; } B.plain(q, run, 0, len, bottom, yt, wall, frame); return; }
    const pier = st.tinted ? 0 : len > 9 ? 0.6 : len > 5 ? 0.4 : 0.15, m = Math.max(1, Math.round((len - 2 * pier) / st.bay)), bw = (len - 2 * pier) / m, arcade = !n && gf > 3.5 && colonnade();
    if (pier) { B.plain(q, run, 0, pier, arcade ? y1 : bottom, yt, wall, frame); B.plain(q, run, len - pier, len, arcade ? y1 : bottom, yt, wall, frame); }
    if (!n && gf) low ? rooms(run, pier, m, bw, y0, y0 + gf, k, 0, blind) : arcade ? columns(run, pier, m, bw, k) : B.ground({ T, st, name: st.shops || 'modern-white', col: st.tinted ? frame : col, wall, b, r, r2, look: {}, gulf: (at) => door(run, at) }, run, pier, m, bw, y0, y0 + gf, blind);
    let f = s.f0; const shut = blind > 1 ? Math.min(s.f1, Math.max(0, Math.ceil((blind - y0 - gf) / (fh || 1)))) : 0; if (shut > f) { B.plain(q, run, pier, len - pier, yf(f), yf(shut), wall, frame); f = shut; }
    if (low) for (; f < s.f1; f++) rooms(run, pier, m, bw, yf(f), yf(f + 1), k, f + 1, blind);
    else while (f < s.f1) { // as many equal floors as there are at once, then a floor of machines
      const stop = set.plant ? Math.min(s.f1, (Math.floor(f / set.plant) + 1) * set.plant) : s.f1, machines = stop < s.f1 && stop - f > 1 ? 1 : 0, c = stop - f - machines;
      if (other && m > 4) { const g = Math.max(1, Math.round(m / 3)), h = m - 2 * g; band(run, pier, bw, 0, g, f, c, main, k); band(run, pier, bw, g, h, f, c, other, k + 3); band(run, pier, bw, g + h, g, f, c, main, k + 6); } else band(run, pier, bw, 0, m, f, c, other && r2 < 0.5 ? other : main, k); f += c;
      if (machines) { B.strip(q, run, pier, len - pier, yf(f), yf(f + 1), [0, 0, m, 1], L.gfPlant, bw, fh, [...mul(frame, 0.86), 200]); f++; }
    }
    // the parapet, or a screen of the same glass before the machines on the roof
    if (st.tinted) { const v = Math.max(1, Math.round(up / (fh || st.floor))); B.strip(q, run, 0, len, y2, yt, [0, 0, m, up < 2 ? up / (fh || 4) : v], end && crown === 'screen' ? main : L.metal, bw, up < 2 ? fh || 4 : up / v, end && crown === 'screen' ? tone(k) : [...frame, 200]); } else B.plain(q, run, pier, len - pier, y2, yt, wall, frame);
    B.ledge(q, run, 0.04, len + 0.04, yt, yt + 0.1, -0.24, st.tinted ? 0.1 : 0.06, st.tinted ? L.metal : L.plaster, mul(frame, 1.06), { back: true, bottom: false });
    if (st.tinted && gf && !n) B.ledge(q, run, -0.12, len + 0.12, y1 - 0.35, y1 + 0.25, 0, 0.3, L.metal, frame);
    if (crown === 'fins' && end) for (let i = 0; i <= m; i += 2) B.ledge(q, run, Math.max(0, pier + i * bw - 0.12), Math.min(len, pier + i * bw + 0.12), y1, yt + 3.5, 0, 0.55, L.metal, frame, { back: true });
    if (name === 'gulf-concrete' || set.like === 'gulf-concrete') { if (hash(id + 43) < (set.fins || 0)) for (let i = 0; i <= m; i++) B.ledge(q, run, Math.max(0, pier + i * bw - 0.13), Math.min(len, pier + i * bw + 0.13), y1, y2 + 0.4, 0, 0.75, L.concrete, mul(col, 1.05), { bottom: true }); else if (s.f1 < 16) for (let g = s.f0; g <= s.f1; g++) if (yf(g) > blind) B.ledge(q, run, -0.05, len + 0.05, yf(g) - 0.14, yf(g) + 0.1, 0, r2 < 0.5 ? 0.6 : 0.16, L.concrete, mul(col, 1.04)); }
    if (ac && !low) for (let g = s.f0; g < Math.min(s.f1, 6); g++) for (let i = 0; i < m; i++) if (yf(g) > blind && hash(id + i * 11 + g * 53 + k * 7) < ac) cooler(run, pier + i * bw + bw * 0.5, yf(g) + 0.12);
  }
  function band(run, pier, bw, i, n, f, c, layer, k) { if (n > 0 && c > 0) B.strip(q, run, pier + i * bw, pier + (i + n) * bw, yf(f), yf(f + c), [0, 0, n, c], layer, bw, fh, tone(k)); }

  /** A storey of a low house: mostly wall, a few small windows, and downstairs a gate. */
  function rooms(run, pier, m, bw, a, z, k, f, blind) {
    if (z - 1 < blind) { B.plain(q, run, pier, run.L - pier, a, z, wall, col); return; } const gate = !f && run.L > 6 && hash(id + k * 3) < 0.55 ? Math.floor(hash(id + k * 19) * m) : -1; let from = 0; const bare = (to) => { if (to > from) B.plain(q, run, pier + from * bw, pier + to * bw, a, z, wall, col); };
    for (let i = 0; i < m; i++) { const v = hash(id + i * 37 + f * 101 + k * 13), l = z - a < 2.6 ? 0 : i === gate ? L.gfGate : v < (f ? 0.72 : 0.42) ? main : 0; if (!l) continue; bare(i); from = i + 1; B.strip(q, run, pier + i * bw, pier + (i + 1) * bw, a, z, [0, 0, 1, 1], l, bw, z - a, [...col, 1 + 253 * v]); if (i === gate) door(run, pier + (i + 0.5) * bw); else if (hash(id + i * 7 + f * 31 + k) < ac) cooler(run, pier + (i + 0.5) * bw - 0.4, a + (z - a) * 0.36 - 0.6); }
    bare(m);
  }
  /** An air conditioner under a window. */
  function cooler(run, s, y) { const e = run.e.find((o) => s > o.s + 0.1 && s + 0.8 < o.s + o.l - 0.1); if (e) T.fine.box(e.a, e.t, e.n, s - e.s, s - e.s + 0.78, y, y + 0.52, 0.02, 0.42, L.metal, [212, 209, 200], { front: L.ac }); }
  /** For shops.js: no shop before a house door. */
  function door(run, s) { const e = run.e.find((o) => s <= o.s + o.l) || run.e.at(-1); (own.doors ||= []).push([e.a[0] + e.t[0] * (s - e.s) + e.n[0] * 0.5, e.a[1] + e.t[1] * (s - e.s) + e.n[1] * 0.5]); }

  /** Shops set back behind columns, as the blocks of the 1960s and 70s have them. Not where a known shop needs the wall. */
  function colonnade() { if (B._gulf?.b === b) return B._gulf.ring; const ring = !part && set.arcade && !b.holes.length && hash(id + 53) < set.arcade && floors > 1 && !B.fronts(b).length && !b.bare?.size && !(Array.isArray(b.bare) && b.bare.length) && !own.shops?.length ? inset(b.pts, 2.6, 0.3) : null; B._gulf = { b, ring }; if (ring) { const n = ring.length; ring.forEach((p, i) => { const j = (i + 1) % n, [u, v] = inside > 0 ? [i, j] : [j, i]; q.flat([b.pts[v][0], y0 + gf, b.pts[v][1]], [b.pts[u][0], y0 + gf, b.pts[u][1]], [ring[u][0], y0 + gf, ring[u][1]], [ring[v][0], y0 + gf, ring[v][1]], L.plaster, mul(col, 0.7)); });
    for (const run of runs(ring, 1)) { const pier = run.L > 5 ? 0.4 : 0.1, m = Math.max(1, Math.round((run.L - 2 * pier) / st.bay)); if (run.L < 1.5) { B.plain(q, run, 0, run.L, y0, y0 + gf, wall, col); continue; } B.plain(q, run, 0, pier, y0, y0 + gf, wall, col); B.plain(q, run, run.L - pier, run.L, y0, y0 + gf, wall, col); B.ground({ T, st, name: st.shops || 'modern-white', col, wall, b, r, r2, look: {}, gulf: (at) => door(run, at) }, run, pier, m, (run.L - 2 * pier) / m, y0, y0 + gf, 0); } } return ring; }
  function columns(run, pier, m, bw) { B.plain(q, run, 0, run.L, y0 + gf - 0.55, y0 + gf, wall, mul(col, 1.02)); for (let i = 0; i <= m; i++) { const s = Math.min(run.L - 0.3, Math.max(0.3, pier + i * bw)); B.ledge(q, run, s - 0.27, s + 0.27, y0, y0 + gf, -0.55, 0, wall, mul(col, 1.02), { back: true, bottom: false }); } }

  function mast() { const p = middle(), h = Math.max(14, H * 0.16), y = yf(floors); for (const [w, a, z] of [[1.1, 0, 0.45], [0.6, 0.45, 0.75], [0.25, 0.75, 1]]) q.box(p, [1, 0], [0, 1], -w, w, y + h * a, y + h * z, -w, w, L.metal, WHITE, { back: true, bottom: false }); lamp(p[0], y + h, p[1]); }
  function middle() { const p = parts.at(-1).ring; return [p.reduce((a, v) => a + v[0], 0) / p.length, p.reduce((a, v) => a + v[1], 0) / p.length]; }
  function lamp(x, y, z) { q.box([x, z], [1, 0], [0, 1], -0.35, 0.35, y, y + 0.8, -0.35, 0.35, L.metal, RED, { back: true }); }
  /** Red lights that warn aircraft: on the outermost corners of the roof. */
  function lights(ring) { const c = middle(); for (const [a, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { let best = null, far = -Infinity; for (const p of ring) { const d = p[0] * a + p[1] * z; if (d > far) { far = d; best = p; } } lamp(best[0] + (c[0] - best[0]) * 0.04, top, best[1] + (c[1] - best[1]) * 0.04); } }
  /** White water tanks and dishes on the roofs of the older houses. */
  function roofThings(ring, y) { const c = middle(), n = Math.min(4, 1 + Math.floor(b.area / 150)); for (let k = 0; k < n; k++) { const p = ring[Math.floor(hash(id + k * 23) * ring.length)], m = 0.35 + 0.3 * hash(id + k * 5), at = [p[0] + (c[0] - p[0]) * m, p[1] + (c[1] - p[1]) * m]; if (!B.at(at[0], at[1], null) && !part) continue; if (hash(id + k * 41) < 0.7) B.tank(T.fine, at, y, WHITE); else B.dish(T.fine, at, y); } }
  /** The old wind tower: open on all four sides, with the ends of its poles sticking out. */
  function windTower(ring, y) {
    const c = middle(), i = Math.floor(r3 * ring.length), p = ring[i], z = ring[(i + 1) % ring.length], l = Math.hypot(z[0] - p[0], z[1] - p[1]) || 1, t = [(z[0] - p[0]) / l, (z[1] - p[1]) / l], n = [-t[1], t[0]], R = 1.6, d = Math.hypot(c[0] - p[0], c[1] - p[1]) || 1, o = [p[0] + (c[0] - p[0]) / d * 3, p[1] + (c[1] - p[1]) / d * 3], h = 6.2, P = (u, v, e) => [o[0] + t[0] * u + n[0] * v, e, o[1] + t[1] * u + n[1] * v], turn = [[-R, R, R, R], [R, R, R, -R], [R, -R, -R, -R], [-R, -R, -R, R]];
    if (d < 4) return; for (const [a, e, g, f] of turn) { q.flat(P(a, e, y), P(g, f, y), P(g, f, y + 2.2), P(a, e, y + 2.2), wall, col, 3.5); const w = [(e + f) / 2 / R, (a + g) / 2 / R]; q.quad(P(a, e, y + 2.2), P(g, f, y + 2.2), P(g, f, y + h), P(a, e, y + h), [t[0] * w[1] + n[0] * w[0], 0, t[1] * w[1] + n[1] * w[0]], [0, 0, 1, 1], L.gfWind, 2 * R, h - 2.2, [...col, 90]); }
    q.box(o, t, n, -R - 0.15, R + 0.15, y + h, y + h + 0.5, -R - 0.15, R + 0.15, wall, mul(col, 1.05), { back: true }); for (const e of [2.6, 4.2, 5.7]) for (const s of [-0.9, 0, 0.9]) { T.fine.box(o, t, n, s - 0.05, s + 0.05, y + e, y + e + 0.1, -R - 0.55, R + 0.55, L.metal, [96, 70, 46], { back: true }); T.fine.box(o, t, n, -R - 0.55, R + 0.55, y + e + 0.12, y + e + 0.22, s - 0.05, s + 0.05, L.metal, [96, 70, 46], { back: true }); }
  }
  /** What a crown of a city's own gets. */
  function kit() { return { B, T, q, L, hex, mul, b, ring: parts.at(-1).ring, runs: (ring) => runs(ring, 1), inset, y: yf(floors), top, col, frame, middle: middle(), lamp, H, bay: st.bay, floor: fh, layer: main, tone, r }; }
}
