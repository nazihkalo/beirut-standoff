// What people have done to their houses since they were built: closed-in balconies, sun curtains, awnings, laundry, air conditioners that drip, shutters,
// cables, patches, water tanks, and entrances with steps, iron doors and bells. Reads the walls, bays and balconies back from the quads the grammar made.
// How often each thing occurs comes from the district (far-style.js) and is judged by eye.
import { L, Quads, hex, mul } from '../facadekit.js';
import { hash, inRing } from '../world.js';
import { LITE } from '../device.js';

const DOORS = new Set([L.slide, L.slideBlind, L.slideCurt]), FLAT = new Set([L.flatWin, L.flatBlind]), OTTO = new Set([L.ottoWin, L.ottoClosed]), WALLS = new Set([L.plaster, L.panel, L.ashlar, L.concrete]);
const UPPER = new Set([...DOORS, ...FLAT, ...OTTO, L.ottoTriple, L.modBig, L.modSlot, L.modWin, L.stoneWin, L.stoneShut, L.stonePair, L.stoneArch, L.stoneClosed]), ENTRY = new Set([L.flatEntry, L.ottoDoor, L.stoneEntry]);
const CLOTH = ['#e8e4d8', '#d8d2c2', '#4e6f5a', '#a8623c', '#5b7488', '#b09a5e', '#8c4438', '#c9b48a', '#6d7f8a'].map(hex), WASH = ['#f0eee8', '#dfe6ec', '#f0eee8', '#33415c', '#8c2f2c', '#c98f9c', '#6f93ad', '#26282c', '#d8c06a', '#5d7a5a'].map(hex), SHUT = ['#5f7d74', '#6b8f8a', '#587a9a', '#7a93a5', '#6f7f5e', '#8a6248', '#a08a6c', '#4f6b5c'].map(hex), IRON = [52, 50, 50];
const GATES = new Set([L.gate, L.modGate, L.stoneGate]), STREET = new Set([...GATES, L.flatPaper, L.flatDoorShop, L.flatShop, L.modDoorShop, L.modShop, L.whitewash]);
const POTS = ['#a66246', '#7a5644', '#cdc8bc', '#5f6266', '#46605a'].map(hex), LEAF = ['#46622f', '#5b7040', '#3c5636', '#74783f'].map(hex), RAILS = ['#dcd9cd', '#7d4f38', '#566a5c', '#8f8f8a', '#8a8069'].map(hex);

/** Paint of a house's balcony rails, and how far the rust has come (0 to 255). Null: black, as the grammar makes them. */
export function railing(b) { const life = (b.host || b).life; if (!life || life.plain) return null; const id = b.id % 1e6, r = hash(id + 91), old = hash(id + 97) < (life.d.rust ?? 0.35); if (!old && r < 0.5) return null; const c = r < 0.45 ? [58, 54, 52] : RAILS[Math.floor(hash(id + 93) * RAILS.length)]; return [...c, old ? 110 + 145 * hash(id + 99) : 20]; }

/** Lists that grow: quads added to a building after the grammar is done with it. */
export function lists(q) { q.pack(); const parts = q.packed, join = (i, T) => { const a = new T(parts.reduce((t, p) => t + p[i].length, 0)); let at = 0; for (const p of parts) { a.set(p[i], at); at += p[i].length; } return a; }; const s = { p: join(0, Float32Array), n: join(1, Int8Array), u: join(2, Float32Array), k: join(3, Float32Array), c: join(4, Uint8Array) }; s.q = s.p.length / 12; q.packed = []; return s; }

/** Bays and balconies of a building, read from its quads. */
function survey(s, b) {
  const bays = [], slabs = [], blank = [], rows = new Map(); let col = null, plain = 0;
  for (let q = 0; q < s.q; q++) {
    const i = q * 12, P = s.p, lay = s.k[i]; if (Math.abs(s.n[i + 1]) > 9) continue; const dx = P[i + 3] - P[i], dz = P[i + 5] - P[i + 2], w = Math.hypot(dx, dz), h = P[i + 10] - P[i + 1]; if (w < 0.5 || h < 0.1) continue;
    const o = { q, lay, w, h, x: P[i], y: P[i + 1], z: P[i + 2], t: [dx / w, dz / w], n: [s.n[i] / 127, s.n[i + 2] / 127] };
    if (UPPER.has(lay) || ENTRY.has(lay)) { bays.push(o); if (!col && UPPER.has(lay)) col = [s.c[q * 16], s.c[q * 16 + 1], s.c[q * 16 + 2]]; continue; }
    if (lay === L.concrete && Math.abs(h - 0.2) < 0.02 && w > 1 && !inRing(P[i] + dx / 2, P[i + 2] + dz / 2, b.pts)) { slabs.push(o); continue; }
    if (WALLS.has(lay)) { if (w * h > plain) { plain = w * h; if (!bays.length) col = [s.c[q * 16], s.c[q * 16 + 1], s.c[q * 16 + 2]]; } if (w > 4 && h > 2.4 && inRing(P[i] + dx / 2 - o.n[0] * 0.3, P[i + 2] + dz / 2 - o.n[1] * 0.3, b.pts)) { if (h > 6) blank.push({ ...o, all: [q] }); else { const k = Math.round(o.x * 4) + ',' + Math.round(o.z * 4) + ',' + Math.round(w * 4), v = rows.get(k); if (v) { const top = Math.max(v.y + v.h, o.y + h); v.y = Math.min(v.y, o.y); v.h = top - v.y; v.all.push(q); } else rows.set(k, { ...o, all: [q] }); } } }
  }
  for (const v of rows.values()) if (v.h > 6 && v.h < v.all.length * 5) blank.push(v); // a bare wall drawn floor by floor
  return { bays, slabs, blank, col: col || [200, 192, 176] };
}

/** Steps up to a door: how many, how deep each, and the ground they stand on. Null when there is no need for any; `n` 0 when they do not fit between the wall and the kerb. */
function stairs(o, wide, kerb) {
  const [a, z] = o.lay === L.ottoDoor ? [0.33, 0.67] : o.lay === L.stoneEntry ? [0.3, 0.7] : [0.29, 0.71], s0 = o.w * a - 0.25, s1 = o.w * z + 0.25, at = (s, e) => [o.x + o.t[0] * s + o.n[0] * e, o.z + o.t[1] * s + o.n[1] * e], rise = o.y - wide.y(...at(o.w / 2, 0.5)); if (rise < 0.1) return null;
  const room = kerb ? Math.min(1.5, kerb(...at(s0, 0.1)), kerb(...at(o.w / 2, 0.1)), kerb(...at(s1, 0.1))) : 1.5, n = Math.min(LITE ? 3 : 7, Math.ceil(rise / 0.18)), run = n > 1 ? Math.min(0.29, (room - 0.32) / (n - 1)) : 0.29; if (rise > 1.2 || room < 0.32 || run < 0.2) return { n: 0 };
  const deep = 0.32 + run * (n - 1), low = Math.min(...[[s0, 0], [s1, 0], [s0, deep], [s1, deep]].map(([s, e]) => wide.y(...at(s, e)))); return { n, run, s0, s1, step: rise / n, low: low - 0.12 };
}

/** Things that count from afar too: new colours and faces on the quads that are there. Changes `s`. */
export function restyle(s, b, wide, kerb) {
  const life = (b.host || b).life; if (!life || life.plain) return null; const { d } = life, id = b.id % 1e6, { bays, slabs, blank, col } = survey(s, b), band = hash(id + 11) < (d.banded ?? 0.62) && /concrete/.test(life.style) ? hex(d.band[Math.floor(hash(id + 13) * d.band.length)]) : null;
  const paint = (q, c) => { for (let e = 0; e < 4; e++) for (let k = 0; k < 3; k++) s.c[(q * 4 + e) * 4 + k] = c[k]; };
  if (band && slabs.length) for (let q = 0; q < s.q; q++) { const i = q * 12, lay = s.k[i]; if ((lay !== L.plaster && lay !== L.concrete) || Math.abs(s.n[i + 1]) > 60) continue; const x = (s.p[i] + s.p[i + 6]) / 2 - s.n[i] / 1800, z = (s.p[i + 2] + s.p[i + 8]) / 2 - s.n[i + 2] / 1800; if (!inRing(x, z, b.pts)) paint(q, band); } // balcony fronts in the second colour
  // Shop windows and garages belong at the pavement. Where the ground floor lies a good step above it, the flats begin there.
  for (let q = 0; q < s.q; q++) { const i = q * 12; if (!STREET.has(s.k[i])) continue; const y = wide.y((s.p[i] + s.p[i + 3]) / 2 + s.n[i] / 254, (s.p[i + 2] + s.p[i + 5]) / 2 + s.n[i + 2] / 254); if (s.p[i + 1] - y > (GATES.has(s.k[i]) ? 0.6 : 1.3)) for (let e = 0; e < 4; e++) { s.k[i + e * 3] = life.style === 'modern-white' ? L.modBig : hash(id + q) < 0.65 ? L.flatWin : L.flatBlind; s.c[(q * 4 + e) * 4 + 3] = 20 + 230 * hash(id + q * 3); } }
  if (/ribbon|punch|louvre/.test(life.face)) { const lay = life.face === 'punch' ? L.modWin : life.face === 'louvre' ? L.finWin : hash(id + 5) < 0.6 ? L.ribbon : L.finWin; for (const o of bays) if (UPPER.has(o.lay)) for (let e = 0; e < 4; e++) s.k[o.q * 12 + e * 3] = lay; }
  else if (/concrete|town/.test(life.style)) for (const o of bays) { const f = Math.round(o.y / o.h), flat = Math.round((o.x + o.z) / 9), r = hash(id + f * 31 + flat * 7); if (UPPER.has(o.lay) && r < 0.09 * d.wear) paint(o.q, mul(r < 0.045 ? CLOTH[1] : hex(d.band[f % d.band.length]), 0.96)); } // this owner painted, the others did not
  for (const o of blank) if (hash(Math.abs(Math.round(o.x * 3 + o.z * 5)) + id) < 0.34 * d.wear) { const g = 0.86 + 0.2 * hash(id + o.q); for (const q of o.all) { for (let e = 0; e < 4; e++) s.k[q * 12 + e * 3] = L.concrete; paint(q, [178 * g, 172 * g, 160 * g]); } } // never rendered: bare cement towards the neighbour
  // Where a known shop stands before a door, the wall is closed too: the shop wins.
  const wall = (o) => { for (let e = 0; e < 4; e++) { s.k[o.q * 12 + e * 3] = L.plaster; s.k[o.q * 12 + e * 3 + 1] = s.k[o.q * 12 + e * 3 + 2] = 3.5; } };
  // Too far above the pavement for steps, or in a lane without one, a door is no use: the wall is closed there and the door goes down to the street (see entrance).
  for (const o of bays) if (ENTRY.has(o.lay)) { const x = o.x + o.t[0] * o.w / 2 + o.n[0] * 0.5, z = o.z + o.t[1] * o.w / 2 + o.n[1] * 0.5, y = wide.y(x, z); if ((b.host || b).shops?.some((f) => Math.hypot(f.at.x - x, f.at.z - z) < f.at.w / 2 + 1.1)) { wall(o); o.lay = -1; } else if (o.w > 1.6) { o.steps = stairs(o, wide, kerb); if (o.steps && !o.steps.n) { o.low = y; wall(o); } } }
  return { bays, slabs, blank, col, band };
}

/** Cuts long blank walls into upright strips, so that rain can streak them (see weather() in buildings.js). */
export function strips(s) {
  const cut = []; let extra = 0; for (let q = 0; q < s.q; q++) { const i = q * 12, w = Math.hypot(s.p[i + 3] - s.p[i], s.p[i + 5] - s.p[i + 2]); let n = 1; if (WALLS.has(s.k[i]) && Math.abs(s.n[i + 1]) < 9 && w > 3 && s.p[i + 10] - s.p[i + 1] > 5) n = Math.min(LITE ? 3 : 5, Math.round(w / 2)); cut.push(n); extra += n - 1; }
  if (!extra) return s; const Q = s.q + extra, o = { p: new Float32Array(Q * 12), n: new Int8Array(Q * 12), u: new Float32Array(Q * 8), k: new Float32Array(Q * 12), c: new Uint8Array(Q * 16), q: 0 };
  for (let q = 0; q < s.q; q++) for (let j = 0; j < cut[q]; j++) { const a = j / cut[q], z = (j + 1) / cut[q], T = o.q++; o.n.set(s.n.subarray(q * 12, q * 12 + 12), T * 12); o.k.set(s.k.subarray(q * 12, q * 12 + 12), T * 12); o.c.set(s.c.subarray(q * 16, q * 16 + 16), T * 16); if (cut[q] < 2) { o.p.set(s.p.subarray(q * 12, q * 12 + 12), T * 12); o.u.set(s.u.subarray(q * 8, q * 8 + 8), T * 8); continue; }
    for (const [to, from, on, f] of [[0, 0, 1, a], [1, 0, 1, z], [2, 3, 2, z], [3, 3, 2, a]]) { for (let k = 0; k < 3; k++) { const A = s.p[q * 12 + from * 3 + k], B = s.p[q * 12 + on * 3 + k]; o.p[T * 12 + to * 3 + k] = A + (B - A) * f; } for (let k = 0; k < 2; k++) { const A = s.u[q * 8 + from * 2 + k], B = s.u[q * 8 + on * 2 + k]; o.u[T * 8 + to * 2 + k] = A + (B - A) * f; } } }
  return o;
}

/** Everything that is added: `big` is seen from far away too, `fine` only close by, `iron` is see-through ironwork. */
export function* furnish(b, look, wide, floorY) {
  const big = new Quads(), fine = new Quads(), iron = new Quads(), life = (b.host || b).life; if (!look || !life) return { big, fine, iron }; const { d, face, style } = life, { bays, slabs, blank, col, band } = look, id = b.id % 1e6, old = style === 'ottoman-old', less = LITE ? 0.6 : 1;
  const at = (o, s, y, e) => [o.x + o.t[0] * s + o.n[0] * e, y, o.z + o.t[1] * s + o.n[1] * e], origin = (o) => [o.x, o.z], N = (o) => [o.n[0], 0, o.n[1]], key = (o, k) => hash(Math.abs(Math.round(o.x * 4) * 7 + Math.round(o.z * 4) * 13 + Math.round(o.y * 2) * 131 + k * 977) % 1e7);
  const card = (q, o, s0, s1, y0, y1, e, lay, c, uv = [0, 0, 1, 1], w = s1 - s0, h = y1 - y0) => q.quad(at(o, s0, y0, e), at(o, s1, y0, e), at(o, s1, y1, e), at(o, s0, y1, e), N(o), uv, lay, w, h, c);
  /** Darker at the top and gone at the bottom, as dirty water leaves it. */
  const streak = (o, s, y, w, len, e, c, k) => { card(fine, o, s - w / 2, s + w / 2, y - len, y, e, L.plaster, c, [s / 3, 0, (s + w) / 3, len / 3], 3, 3); const C = fine.c, n = C.length - 8; for (let i = 0; i < 8; i++) if (i % 4 < 3) C[n + i] *= k; };
  const floors = bays.filter((o) => UPPER.has(o.lay)), fh = floors[0]?.h || 3.2;
  // --- fins and egg-crates of the modernist fronts ---
  if (face === 'fins' || face === 'crate') { const c = band || mul(col, 1.05), out = face === 'fins' ? 0.55 : 0.8, cols = new Map(); for (const o of floors) { const k = Math.round(o.x * 5) + ',' + Math.round(o.z * 5) + ',' + Math.round(o.n[0] * 9), v = cols.get(k); if (v) { v.lo = Math.min(v.lo, o.y); v.hi = Math.max(v.hi, o.y + o.h); } else cols.set(k, { o, lo: o.y, hi: o.y + o.h }); if (face === 'crate') { big.box(origin(o), o.t, o.n, 0, o.w, o.y - 0.1, o.y + 0.08, 0, out, L.plaster, c); } }
    for (const { o, lo, hi } of cols.values()) { if (hi - lo < fh * 1.5) continue; for (const s of face === 'fins' && o.w > 2.6 ? [0, o.w / 2] : [0]) big.box(origin(o), o.t, o.n, s - 0.08, s + 0.08, lo - 0.1, hi, 0.02, out, L.plaster, c); } yield; }
  // --- balconies, one owner every seven metres or so ---
  const solid = slabs.length && look.solid; let count = 0; const slabAt = (x, y, z) => Math.round(x * 2) + ',' + Math.round(y) + ',' + Math.round(z * 2), all = new Set(slabs.flatMap((o) => [slabAt(o.x, o.y, o.z), slabAt(o.x, o.y + 0.5, o.z), slabAt(o.x, o.y - 0.5, o.z)]));
  for (const o of slabs) {
    const deep = /stone|ottoman/.test(style) ? 0.75 : 1.35, flats = Math.max(1, Math.round(o.w / 7)), fw = o.w / flats, y = o.y + 0.17, top = y + fh - 0.2, rail = solid ? 0.98 : 1.08; if (deep < 1) continue; const roofed = all.has(slabAt(o.x, o.y + fh, o.z)); // curtains and glass need something to hang from
   
    for (let f = 0; f < flats; f++) {
      const r = key(o, f), s0 = f * fw + 0.08, s1 = (f + 1) * fw - 0.08, r2 = key(o, f + 50), shut = roofed ? d.closed ?? 0.06 + d.wear * 0.11 : 0, cloth = roofed ? d.cloth : 0; if (s1 - s0 < 1.6) continue;
      if (r < shut) { // closed in with sliding windows, on the parapet or on panels behind the rail
        const m = Math.max(1, Math.round((s1 - s0) / 2.7)), y0 = y + (solid ? 0.95 : 0.9), tint = [...(r2 < 0.5 ? [216, 214, 206] : [150, 120, 92]), 40 + r2 * 200]; if (d.closed && r2 < 0.75) card(big, o, s0, s1, y0, top, -0.1, L.glassA, [140, 176, 186, 60 + r2 * 200], [0, 0, m, 1], (s1 - s0) / m, top - y0); else card(big, o, s0, s1, y0, top, -0.1, L.slide, tint, [0, 0.03, m, 0.97], (s1 - s0) / m, top - y0); if (!solid) card(big, o, s0, s1, y + 0.03, y0, -0.1, L.panel, r2 < 0.5 ? [196, 194, 186] : mul(col, 0.95), [0, 0, (s1 - s0) / 3.5, 0.26], 3.5, 3.5);
        big.flat(at(o, s0, y, -deep), at(o, s0, y, -0.1), at(o, s0, top, -0.1), at(o, s0, top, -deep), L.panel, tint, 3.5); big.flat(at(o, s1, y, -0.1), at(o, s1, y, -deep), at(o, s1, top, -deep), at(o, s1, top, -0.1), L.panel, tint, 3.5);
      } else if (r < shut + cloth * 0.7) { // sun curtains on a wire, half drawn, in stripes or one colour
        const c = CLOTH[Math.floor(r2 * CLOTH.length)], half = r2 * 7 % 1, a = s0 + (half < 0.4 ? 0 : (s1 - s0) * 0.35 * half), z = Math.min(s1, a + (s1 - s0) * (0.45 + 0.5 * half)), y0 = y + (half < 0.5 ? rail + 0.02 : 0.55), folds = LITE ? 1 : Math.min(3, Math.max(2, Math.round((z - a) / 1.1))), lay = r2 * 13 % 1 < 0.45 ? L.fabric : L.plaster;
        for (let k = 0; k < folds; k++) { const u = a + (z - a) * k / folds, v = a + (z - a) * (k + 1) / folds, e0 = k % 2 ? 0.1 : 0.03, e1 = k % 2 ? 0.03 : 0.1, t = LITE ? 0.06 : 0, cc = mul(c, k % 2 ? 0.93 : 1); fine.flat(at(o, u, y0, e0 + t), at(o, v, y0, e1 + t), at(o, v, top, e1 - 0.03 + t), at(o, u, top, e0 - 0.03 + t), lay, cc, 1.8); fine.flat(at(o, v, y0, e1 + t - 0.01), at(o, u, y0, e0 + t - 0.01), at(o, u, top, e0 - 0.04 + t), at(o, v, top, e1 - 0.04 + t), lay, mul(cc, 0.8), 1.8); }
      } else if (r < shut + cloth) { // a striped awning let down from the slab above
        const c = CLOTH[2 + Math.floor(r2 * 5)], y1 = top - 0.02, y0 = y1 - 0.55, e = 0.85; fine.flat(at(o, s0, y0, e), at(o, s1, y0, e), at(o, s1, y1, 0), at(o, s0, y1, 0), L.fabric, c, 2.4); fine.flat(at(o, s1, y0, e), at(o, s0, y0, e), at(o, s0, y1, 0), at(o, s1, y1, 0), L.fabric, mul(c, 0.65), 2.4); fine.flat(at(o, s0, y0 - 0.22, e), at(o, s1, y0 - 0.22, e), at(o, s1, y0, e), at(o, s0, y0, e), L.fabric, c, 2.4);
      } else if (r < shut + cloth + d.cloth * 0.75) { // laundry on the outside of the rail
        const n = 2 + Math.floor(r2 * (LITE ? 3 : 5)); let s = s0 + 0.2; for (let k = 0; k < n && s < s1 - 0.6; k++) { const v = key(o, f * 9 + k + 80), w = 0.35 + v * 0.75, len = 0.45 + (v * 17 % 1) * 0.55, c = WASH[Math.floor((v * 31 % 1) * WASH.length)], yt = y + rail + 0.05; card(fine, o, s, Math.min(s1, s + w), yt - len, yt, 0.05 + k % 2 * 0.02, L.plaster, c); fine.flat(at(o, s + w, yt - len, 0.04), at(o, s, yt - len, 0.04), at(o, s, yt, 0.04), at(o, s + w, yt, 0.04), L.plaster, mul(c, 0.75)); s += w + 0.07; }
      } else if (r > 0.95) dish(fine, at(o, s1 - 0.5, y + rail + 0.15, 0.1)); else if (r > 0.915) { const m = Math.min(s1, s0 + 0.8 + r2 * 2.2), pot = POTS[Math.floor(r2 * 37 % 1 * POTS.length)], leaf = LEAF[Math.floor(r2 * 53 % 1 * LEAF.length)], tall = 0.1 + (r2 * 71 % 1) * 0.4; fine.box(origin(o), o.t, o.n, s0 + 0.2, m, y + 0.62, y + 0.84, 0.02, 0.24, L.plaster, pot); fine.box(origin(o), o.t, o.n, s0 + 0.25, m - 0.05, y + 0.84, y + 0.84 + tall, 0.0, 0.28, L.roof, leaf, { back: true }); }
      if (solid) for (let k = 0; k < (LITE ? 1 : 3); k++) { const v = key(o, f * 5 + k + 200); if (v < 0.75 * d.wear) streak(o, s0 + (s1 - s0) * (v * 11 % 1), y + 0.94, 0.07 + v * 0.22, 0.5 + v * 0.55, 0.012, band || col, 0.62 + v * 0.2); }
      if (++count % 6 === 0) yield;
    }
  }
  yield;
  // --- windows: shutters, bars, air conditioners ---
  const shutter = SHUT[Math.floor(hash(id + 21) * SHUT.length)], shuts = hash(id + 23) < (old ? 1 : d.shut), base = floors.reduce((a, o) => Math.min(a, o.y), Infinity);
  for (const [n, o] of bays.entries()) {
    if (n % 24 === 23) yield; if (o.lay < 0) continue; if (ENTRY.has(o.lay)) { entrance(o); continue; } if (/ribbon|louvre/.test(face)) continue; const r = key(o, 3), y = (v) => o.y + o.h * v, u = (v) => o.w * v;
    if (shuts && FLAT.has(o.lay) && r < 0.9) for (const [a, z] of r < 0.2 ? [[0.268, 0.5], [0.5, 0.732]] : [[0.05, 0.255], [0.745, 0.95]]) card(fine, o, u(a), u(z), y(0.29), y(0.69), 0.045, L.panel, shutter, [0.02, 0, 0.31, 2.5], 1.2, 0.7);
    if (OTTO.has(o.lay) && !LITE) for (const [a, z] of o.lay === L.ottoClosed ? [[0.36, 0.497], [0.503, 0.64]] : [[0.195, 0.334], [0.666, 0.805]]) card(fine, o, u(a), u(z), y(0.222), y(0.764), 0.04, L.panel, shutter, [0.02, 0, 0.31, 3.5], 1.2, 0.7);
    if (FLAT.has(o.lay) && o.y < base + 1 && hash(id + 29) < 0.4 * d.wear) card(iron, o, u(0.25), u(0.75), y(0.28), y(0.7), 0.06, L.ironPlain, [255, 255, 255], [0, 0, 1, 1], 1.7, 1.05);
    if (!old && !/glass/.test(style) && r > 1 - d.ac * 0.8 * less && o.w > 2.2) { const s = 0.06, yy = y(face ? 0.05 : 0.06), e = face ? 0.1 : 0; if (FLAT.has(o.lay) || face) { fine.box(origin(o), o.t, o.n, s + 0.3, s + 1.1, yy, yy + 0.55, 0.05 + e, 0.36 + e, L.metal, r > 0.97 ? [186, 170, 146] : [214, 211, 202], { front: L.ac }); if (!LITE) { const len = Math.min(o.h * (0.5 + 1.6 * key(o, 9)), yy - base); if (len > 0.4) { streak(o, s + 0.95, yy, 0.1 + 0.14 * r, len, 0.014, col, 0.66); card(fine, o, s + 0.38, s + 0.42, yy - Math.min(len, o.h * 0.9), yy, 0.03, L.metal, [226, 224, 216]); } } } }
  }
  yield;
  // --- bare side walls: patches of new cement, and pipes ---
  for (const o of blank) { const m = Math.min(LITE ? 1 : 4, Math.round(o.w * o.h / 90 * d.wear)); for (let k = 0; k < m; k++) { const v = key(o, k + 300), w = 0.8 + v * 2.2, h = 0.7 + (v * 13 % 1) * 2.4, s = (o.w - w) * (v * 29 % 1), y = o.y + 1 + (o.h - h - 2) * (v * 47 % 1); if (s < 0 || y < o.y) continue; const c = mul([184, 178, 166], 0.88 + v * 0.2), j = w * 0.16 * v; fine.flat(at(o, s, y, 0.012), at(o, s + w - j, y + j, 0.012), at(o, s + w, y + h, 0.012), at(o, s + j, y + h - j, 0.012), L.concrete, c); }
    if (o.w > 5) for (let k = 0; k < (LITE ? 1 : 2); k++) { const v = key(o, k + 400), s = 0.6 + (o.w - 1.2) * v; if (v < 0.7) fine.box(origin(o), o.t, o.n, s, s + 0.11, o.y, o.y + o.h - 0.5, 0.01, 0.13, L.metal, v < 0.35 ? [150, 146, 138] : [204, 200, 190], { bottom: false }); } }
  // Two sides out of three have the small windows of bathrooms and stairs, with an air conditioner here and there. The rest stay bare, as many do.
  for (const o of blank) if ((key(o, 700) < 0.7 || o.w > 24) && o.w > 5) { const cols = o.w > 24 ? Math.min(8, Math.round(o.w / (LITE ? 14 : 9))) : o.w > 13 && key(o, 701) < 0.6 ? 2 : 1, up = Math.min(12, Math.floor((o.h - 1.5) / fh)); for (let c = 0; c < cols; c++) { const s = o.w * ((c + 0.3 + 0.4 * key(o, 702 + c)) / cols), w = 0.6 + 0.5 * key(o, 704 + c), shut = key(o, 706 + c); for (let f = 0; f < up; f++) { const y = o.y + f * fh + 1.35, v = key(o, 710 + c * 20 + f); if (v < 0.12) continue; card(big, o, s - w / 2, s + w / 2, y, y + 0.85, 0.02, v < 0.3 ? L.flatBlind : L.flatWin, [...mul(col, 0.95), 20 + 230 * v], [0.27, 0.3, 0.73, 0.69], w / 0.46, 0.85 / 0.39); if (v > 0.72 && shut < 0.7 && s + 1.6 < o.w) fine.box(origin(o), o.t, o.n, s + 0.75, s + 1.5, y - 0.1, y + 0.42, 0.04, 0.34, L.metal, [208, 205, 196], { front: L.ac }); } } }
  // --- cables along the front at the first floor, and drops to the street ---
  if (hash(id + 31) < d.cable && !/glass/.test(style)) { const row = floors.filter((o) => o.y < base + 0.5); for (const o of row) for (let k = 0; k < (LITE ? 1 : 2); k++) { const e = 0.05 + k * 0.03, y0 = o.y - 0.28 - k * 0.07 - 0.1 * hash(Math.round(o.x) & 1023), y1 = y0 + 0.02, sag = 0.05 + 0.12 * key(o, k + 60); for (const [a, z, p, q] of [[0, o.w / 2, y0, y0 - sag], [o.w / 2, o.w, y0 - sag, y0]]) fine.quad(at(o, a, p, e), at(o, z, q, e), at(o, z, q + 0.035, e), at(o, a, p + 0.035, e), N(o), [0, 0, 1, 1], L.metal, 1, 1, IRON); if (!k && key(o, 66) < 0.16) { fine.box(origin(o), o.t, o.n, 0.1, 0.38, y1 - 1.1, y1 - 0.7, 0.02, 0.14, L.metal, [176, 174, 166], { bottom: false }); card(fine, o, 0.2, 0.24, y1 - 0.7, y1, 0.05, L.metal, IRON); } } }
  // --- a few very old houses still show the marks of the war: small pits, never more ---
  if (old && hash(id + 37) < 0.12 && d.wear > 0.6) for (let k = 0; k < (LITE ? 8 : 26); k++) { const o = floors[Math.floor(hash(id + k * 3) * floors.length)]; if (!o) break; const v = key(o, k + 500), s = o.w * (v < 0.5 ? v * 0.3 : 0.85 + (v - 0.5) * 0.3), y = o.y + o.h * (v * 23 % 1), a = 0.03 + 0.05 * (v * 41 % 1); fine.flat(at(o, s - a, y, 0.012), at(o, s, y - a, 0.012), at(o, s + a * 1.2, y, 0.012), at(o, s, y + a * 0.9, 0.012), L.concrete, mul(col, 0.62)); }
  // --- the roof line: square tanks, which show against the sky ---
  if (b.h > 9 && b.area > 90 && !old && b.kind !== 'part' && !/glass/.test(style)) { const cx = b.pts.reduce((a, p) => a + p[0], 0) / b.pts.length, cz = b.pts.reduce((a, p) => a + p[1], 0) / b.pts.length, n = Math.min(LITE ? 2 : 4, 1 + Math.floor(b.area / 170)), y = floorY + b.h - 0.95; let placed = 0; for (let k = 0; k < 9 && placed < n; k++) { const p = b.pts[Math.floor(hash(id + k * 17) * b.pts.length)], m = 0.42 + 0.3 * hash(id + k * 5), x = p[0] + (cx - p[0]) * m, z = p[1] + (cz - p[1]) * m; if (![[1.2, 1.2], [-1.2, 1.2], [1.2, -1.2], [-1.2, -1.2]].every(([u, v]) => inRing(x + u, z + v, b.pts))) continue; const v = hash(id + k * 23), a = 0.75 + v * 0.25; big.box([x, z], floors[0]?.t || [1, 0], floors[0]?.n || [0, 1], -a, a, y + 1, y + 2.35 + v * 0.3, -0.75, 0.75, L.metal, v < 0.55 ? [206, 206, 200] : v < 0.8 ? [176, 178, 176] : [74, 84, 104], { back: true }); if (!LITE) for (const c of [-a, a - 0.08]) fine.box([x, z], floors[0]?.t || [1, 0], floors[0]?.n || [0, 1], c, c + 0.08, y, y + 1, -0.7, 0.7, L.metal, [112, 88, 70], { back: true, bottom: false }); placed++; } }
  return { big, fine, iron };

  /** The way up to the flats: steps from the pavement, an iron door, a little roof, bells and a number. */
  function entrance(o) {
    if (o.low !== undefined) { if (o.y > floorY + 0.5) return; o = { ...o, y: o.low, h: Math.min(o.h, 3.3), low: undefined, steps: null }; card(big, o, 0, o.w, o.y, o.y + o.h, 0.03, o.lay, [...col, 90]); }
    const w = o.w, h = o.h, [a, z] = o.lay === L.ottoDoor ? [0.33, 0.67] : o.lay === L.stoneEntry ? [0.3, 0.7] : [0.29, 0.71], top = o.y + h * 0.77, r = key(o, 1), mid = at(o, w / 2, 0, 0.5); if (w < 1.6 || o.y > floorY + 0.5) return;
    ((b.host || b).doors ||= []).push([mid[0], mid[2]]); // for shops.js: no shop in front of a house door
    if (r < 0.75) card(iron, o, w * a, w * z, o.y + 0.02, o.y + h * 0.6, o.lay === L.flatEntry ? -0.12 : -0.08, r < 0.5 ? L.ironOrnate : L.ironPlain, [255, 255, 255], [0, 0, 1, 2], 1.7, 1.05);
    if (o.low === undefined && o.steps?.n) for (let k = 0, q = o.steps; k < q.n; k++) fine.box(origin(o), o.t, o.n, q.s0, q.s1, q.low, o.y - k * q.step - 0.01, 0, 0.32 + k * q.run, L.concrete, [186, 180, 168], { bottom: false });
    if (r > 0.3 && !old) { fine.box(origin(o), o.t, o.n, w * a - 0.3, w * z + 0.3, top, top + 0.12, 0, 0.75, L.concrete, band || mul(col, 0.95)); }
    const s = w * z + 0.22; if (s + 0.3 > w) return; fine.box(origin(o), o.t, o.n, s, s + 0.17, o.y + 1.25, o.y + 1.6, 0.0, 0.05, L.metal, [150, 150, 146], { bottom: false }); if (!LITE) { for (let k = 0; k < 4; k++) card(fine, o, s + 0.03, s + 0.14, o.y + 1.29 + k * 0.07, o.y + 1.325 + k * 0.07, 0.056, L.metal, k === 3 ? [36, 38, 40] : [226, 224, 214]); card(fine, o, s - 0.02, s + 0.2, o.y + 1.85, o.y + 2.0, 0.02, L.metal, [38, 72, 128]); }
  }
}
function dish(q, c) { const d = [-0.55, 0.62, 0.56], u = [0.72, 0, 0.7], v = [-0.43, -0.79, 0.44], N = 6, P = (i) => [0, 1, 2].map((k) => c[k] + (u[k] * Math.cos(i / N * 6.2832) + v[k] * Math.sin(i / N * 6.2832)) * 0.42 + d[k] * 0.1); for (let i = 0; i < N; i += 2) { q.flat(c, P(i), P(i + 1), P(i + 2), L.metal, [205, 204, 198]); q.flat(P(i + 2), P(i + 1), P(i), c, L.metal, [150, 150, 146]); } }
