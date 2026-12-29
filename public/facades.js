// Ordinary buildings, grown from map outlines by a small grammar per style: ground floor, repeated floors, top floor, cornice,
// balconies and rooftop clutter. Buildings marked `custom` are drawn by a landmark module instead.
import * as THREE from 'three';
import { hash, ringArea, inRing, grow } from './world.js';
import { v2, TILE, tileOf } from './kit.js';
import { L, Quads, facadeMaterials, hex, mul } from './facadekit.js';

let LOOKS = {}, MIX = null, EXTRA = {};
const BIG = TILE * 2, FAR = 220; // small detail disappears beyond this
const inJapan = (w) => w.lat > 24 && w.lat < 46 && w.lon > 123 && w.lon < 146;
const inBeirut = (w) => w.lat > 33.8 && w.lat < 33.96 && w.lon > 35.44 && w.lon < 35.6;

// Each style: bay width, floor height, ground floor height, wall colours and the bays to choose from.
const STYLES = {
  'solidere-stone': { bay: 3.3, floor: 3.5, ground: 4.7, wall: 'ashlar', cols: ['#d3b27c', '#cfae78', '#dbbf8f', '#c9a872', '#d8b98c', '#cda183', '#d9c6a0'] },
  'ottoman-old': { bay: 3.1, floor: 3.9, ground: 3.9, wall: 'plaster', cols: ['#d9c39a', '#d8b48c', '#cf9f7c', '#e2d3b4', '#c9b98f'] },
  'concrete-balconies': { bay: 3.7, floor: 3.15, ground: 4, wall: 'plaster', cols: ['#c9c1b1', '#b9b2a4', '#d3c8b0', '#beb39c', '#cbbfa9', '#a9a49a'] },
  'modern-white': { bay: 3.8, floor: 3.4, ground: 4.6, wall: 'panel', cols: ['#dedad0', '#d6cfc0', '#e2ddd2', '#cfc6b4'] },
  'modern-glass': { bay: 3, floor: 3.7, ground: 5, wall: 'panel', cols: ['#c9c9c6', '#b5babc'] },
  construction: { bay: 4.4, floor: 3.4, ground: 4.2, wall: 'concrete', cols: ['#a8a39a', '#9d988e'] },
  derelict: { bay: 3.5, floor: 3.6, ground: 4.6, wall: 'ashlar', cols: ['#b09a74', '#a39274', '#b3a68a'] },
  worship: { bay: 5, floor: 6, ground: 6, wall: 'ashlar', cols: ['#d6ba86'] },
  town: { bay: 3.4, floor: 3.1, ground: 3.5, wall: 'plaster', cols: ['#d8cdb8', '#c9b79c', '#b98f78', '#cfd2cc', '#c4a184', '#e0d9cb'] },
};

// Landmark-size ordinary buildings that need more than a style: window layer, stepped top floors, blank screen panel.
const SPECIAL = {
  478039557: { layer: 'lattice', steps: 3, depth: 3, topCol: '#ebe9e3', topLayer: 'modBig', terrace: true }, // tan screens, white stepped top
  483042237: { layer: 'finWin', col: '#e6e4dd', plain: true, panel: true }, // white punched frame with a huge blank screen
  484930989: { layer: 'bands', plain: true, steps: 2, depth: 3, topCol: '#c3c8c9', topLayer: 'bands', cage: '#c6cbcc' }, // open grey metal lattice
  1436679301: { layer: 'ribbon', plain: true, base: 'glassA', baseCol: '#6b9db8', bands: [[-0.35, 1.35, 0, 0.6]] }, // SEG: cream stone bands, dark ribbon windows, blue glass base
  478033085: { layer: 'modBig', plain: true, bands: [[-0.2, 0.05, 0, 1.45], [0.05, 0.98, 1.31, 1.45]] }, // rounded white balcony bands
};

function pickStyle(b, r, w, centre) {
  if (b.stone) return 'worship';
  if (b.kind === 'construction') return 'construction';
  if (b.ruins || b.kind === 'ruins') return 'derelict';
  if (!inBeirut(w)) return b.h > 45 ? (r < 0.6 ? 'modern-glass' : 'modern-white') : b.h > 16 ? (r < 0.4 ? 'concrete-balconies' : r < 0.75 ? 'modern-white' : 'town') : 'town';
  // Shares of each style were counted from street photos, area by area.
  const [x, z] = b.pts[0], dx = x - centre[0], dz = z - centre[1], area = dz < -430 ? 'waterfront' : dz > 200 ? 'south' : dx > 150 ? 'east' : 'downtown', small = b.area < 420 && b.h < 17;
  if (b.h > 48) return r < 0.3 ? 'modern-glass' : 'modern-white';
  const mix = Object.entries(MIX?.[area] || { 'solidere-stone': 0.4, 'concrete-balconies': 0.4, 'modern-white': 0.2 }).filter(([k]) => STYLES[k] && (k !== 'ottoman-old' || small) && (k !== 'modern-glass' || b.h > 14)); let t = r * mix.reduce((a, [, v]) => a + v, 0);
  for (const [k, v] of mix) if ((t -= v) <= 0) return k;
  return mix[0][0];
}

/** Splits an outline into runs of edges that bend gently, so curved fronts still get whole bays. */
function runs(ring, sign, bare) { // edges listed in `bare` are hidden by another wall and left out
  const gone = new Set([...(bare || [])].map((i) => ring[i] + '|' + ring[(i + 1) % ring.length]).flatMap((k) => [k, k.split('|').reverse().join('|')]));
  let pts = ring.filter((p, i) => Math.hypot(p[0] - ring[(i + 1) % ring.length][0], p[1] - ring[(i + 1) % ring.length][1]) > 0.02);
  if (pts.length < 3) return [];
  if (Math.sign(ringArea(pts)) * sign > 0) pts = [...pts].reverse();
  const E = pts.map((a, i) => { const c = pts[(i + 1) % pts.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); return { a, l, gone: gone.has(a + '|' + c), t: [(c[0] - a[0]) / l, (c[1] - a[1]) / l] }; });
  for (const e of E) e.n = [-e.t[1], e.t[0]];
  const bends = (p, q) => p.gone !== q.gone || p.t[0] * q.t[0] + p.t[1] * q.t[1] < (Math.min(p.l, q.l) < 5 ? 0.9 : 0.985);
  let s = E.findIndex((e, i) => bends(E[(i + E.length - 1) % E.length], e)); if (s < 0) s = 0;
  const out = [];
  for (let k = 0; k < E.length; k++) { const e = E[(s + k) % E.length], prev = E[(s + k + E.length - 1) % E.length]; if (!k || bends(prev, e)) out.push({ e: [], L: 0 }); const q = out[out.length - 1]; e.s = q.L; q.L += e.l; q.e.push(e); }
  return out.filter((q) => !q.e[0].gone);
}

/** Outline moved inwards by d, or null when the shape does not allow it. */
function inset(pts, d, least = 0.4) {
  const n = pts.length, s = Math.sign(ringArea(pts)), out = [];
  for (let i = 0; i < n; i++) {
    const p = pts[(i + n - 1) % n], c = pts[i], q = pts[(i + 1) % n], l1 = Math.hypot(c[0] - p[0], c[1] - p[1]), l2 = Math.hypot(q[0] - c[0], q[1] - c[1]); if (l1 < 0.05 || l2 < 0.05) return null;
    const n1 = [-(c[1] - p[1]) / l1 * s, (c[0] - p[0]) / l1 * s], n2 = [-(q[1] - c[1]) / l2 * s, (q[0] - c[0]) / l2 * s], k = 1 + n1[0] * n2[0] + n1[1] * n2[1]; if (k < 0.25) return null;
    out.push([c[0] + (n1[0] + n2[0]) * d / k, c[1] + (n1[1] + n2[1]) * d / k]);
  }
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], c = out[i], e = out[(i + 1) % n]; if ((b[0] - a[0]) * (e[0] - c[0]) + (b[1] - a[1]) * (e[1] - c[1]) <= 0) return null; }
  return Math.abs(ringArea(out)) > Math.abs(ringArea(pts)) * least && out.every((p) => inRing(p[0], p[1], pts)) ? out : null;
}

class Builder {
  constructor(w) {
    this.w = w; this.tiles = new Map(); this.big = new Map(); this.grid = new Map(); this.centre = w.toLocal ? w.toLocal(33.8953, 35.5060) : [0, 0];
    for (const b of w.buildings) { if (b.lot || b.minH > 0.5 || b.kind === 'roof') continue; const xs = b.pts.map((p) => p[0]), zs = b.pts.map((p) => p[1]); b._box = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
      for (let i = Math.floor(b._box[0] / 40); i <= Math.floor(b._box[1] / 40); i++) for (let j = Math.floor(b._box[2] / 40); j <= Math.floor(b._box[3] / 40); j++) { const k = i + ',' + j; this.grid.has(k) ? this.grid.get(k).push(b) : this.grid.set(k, [b]); } }
  }
  at(x, z, not) { return this.grid.get(Math.floor(x / 40) + ',' + Math.floor(z / 40))?.find((b) => b !== not && x >= b._box[0] && x <= b._box[1] && z >= b._box[2] && z <= b._box[3] && inRing(x, z, b.pts)); }
  tile(x, z) { const k = tileOf(x, z), big = Math.floor(x / BIG) + ',' + Math.floor(z / BIG); if (!this.big.has(big)) this.big.set(big, new Quads()); if (!this.tiles.has(k)) this.tiles.set(k, { base: this.big.get(big), fine: new Quads(), iron: new Quads(), x: (Math.floor(x / TILE) + 0.5) * TILE, z: (Math.floor(z / TILE) + 0.5) * TILE }); return this.tiles.get(k); }

  /** A strip along a run from s0 to s1, following its bends. */
  strip(q, run, s0, s1, y0, y1, u, layer, cw, ch, col) {
    for (const e of run.e) {
      const a = Math.max(s0, e.s), b = Math.min(s1, e.s + e.l); if (b - a < 0.004) continue;
      const P = (s, y) => [e.a[0] + e.t[0] * (s - e.s), y, e.a[1] + e.t[1] * (s - e.s)], U = (s) => u[0] + (u[2] - u[0]) * (s - s0) / (s1 - s0);
      q.quad(P(a, y0), P(b, y0), P(b, y1), P(a, y1), [e.n[0], 0, e.n[1]], [U(a), u[1], U(b), u[3]], layer, cw, ch, col);
    }
  }
  plain(q, run, s0, s1, y0, y1, layer, col, m = 3.5) { if (y1 - y0 > 0.01 && s1 - s0 > 0.004) this.strip(q, run, s0, s1, y0, y1, [s0 / m, y0 / m, s1 / m, y1 / m], layer, m, m, col); }
  /** A ledge, slab or cornice along a run. */
  ledge(q, run, s0, s1, y0, y1, d0, d1, layer, col, o) {
    for (const e of run.e) { const a = Math.max(s0, e.s), b = Math.min(s1, e.s + e.l); if (b - a > 0.01) q.box(e.a, e.t, e.n, a - e.s - (a === e.s && s0 < 0 ? -s0 : 0), b - e.s + (b === e.s + e.l && s1 > run.L ? s1 - run.L : 0), y0, y1, d0, d1, layer, col, o); }
  }
  rail(T, run, s0, s1, y, out, kind, col) { // front and two sides
    const e = run.e.find((q) => (s0 + s1) / 2 <= q.s + q.l) || run.e[0], P = (s, h, d) => [e.a[0] + e.t[0] * (s - e.s) + e.n[0] * d, h, e.a[1] + e.t[1] * (s - e.s) + e.n[1] * d], h = kind === 'solid' ? 0.95 : 1.05;
    if (kind === 'solid' || kind === 'pane') { const l = kind === 'pane' ? L.pane : L.plaster, q = kind === 'pane' ? T.fine : T.base, k = 0.08;
      q.box(e.a, e.t, e.n, s0 - e.s, s1 - e.s, y, y + h, out - k, out, l, col, { back: true, bottom: false, m: 1.2 }); for (const s of [s0, s1 - k]) q.box(e.a, e.t, e.n, s - e.s, s - e.s + k, y, y + h, 0, out - k, l, col, { bottom: false, m: 1.2 }); return; }
    const lay = kind === 'ornate' ? L.ironOrnate : L.ironPlain, W = [255, 255, 255];
    for (const [a, da, b, db] of [[s0, out, s1, out], [s0, 0.02, s0, out], [s1, out, s1, 0.02]]) { const A = P(a, y, da), B = P(b, y, db), C = P(b, y + h, db), D = P(a, y + h, da), len = Math.hypot(B[0] - A[0], B[2] - A[2]) / 1.7, n = [(B[2] - A[2]) / -len / 1.7, 0, (B[0] - A[0]) / len / 1.7];
      T.iron.quad(A, B, C, D, n, [0, 0, len, 1], lay, 1.7, 1.05, W); T.iron.quad(B, A, D, C, [-n[0], 0, -n[2]], [len, 0, 0, 1], lay, 1.7, 1.05, W); }
  }

  building(b) {
    const w = this.w, look = LOOKS[b.id] || LOOKS[b.host?.id] || {}, id = b.host?.id || b.id, r = hash(id), r2 = hash(id + 7), r3 = hash(id + 19);
    const name = b.stone ? 'worship' : STYLES[look.style] ? look.style : pickStyle(b.host || b, r, w, this.centre), st = STYLES[name], part = b.kind === 'part', T = this.tile(...b.pts[0]);
    const shaped = /^(dome|onion|cone|pyramidal|round)$/.test(b.roof?.shape) && !b.holes.length, pitched = /^(gabled|hipped|half-hipped|gambrel|mansard)$/.test(b.roof?.shape);
    const full = b.h, // world.js has already chosen between map and photo height, for the collision walls too
      top = shaped ? b.h - b.roof.rise : full, y0 = b.minH, H = top - y0;
    const sp = (!part && SPECIAL[b.id]) || null, raw = hex(sp?.col || look.colour || b.colour || st.cols[Math.floor(r2 * st.cols.length)]), grey = raw[0] * 0.3 + raw[1] * 0.59 + raw[2] * 0.11, col = Math.max(...raw) - Math.min(...raw) > 85 ? raw.map((v) => v * 0.68 + grey * 0.32) : name === 'solidere-stone' ? [raw[0] * (0.99 + r3 * 0.07), raw[1] * (0.97 + r * 0.05), raw[2] * (0.8 + r2 * 0.2)] : raw, strong = Math.max(...col) - Math.min(...col) > 105 || Math.max(...col) < 150, trim = strong && /stone|ottoman/.test(name) ? [214, 198, 166] : mul(col, name === 'solidere-stone' ? 1.1 : 1.05), wall = L[st.wall];
    if (b.kind === 'roof' || H < 0.3) { this.canopy(T, b, col); return; }
    if (b.solid && !b.stone && !inBeirut(this.w)) { this.monument(T, b, top, y0, shaped); return; }
    if (/^(temple|shrine)$/.test(b.kind) && inJapan(this.w) && !b.holes.length) { this.temple(T, b, y0, H, r2); return; }
    const smallRoof = !b.holes.length && !part && (name === 'ottoman-old' || (name === 'town' && b.area < 260 && b.h < 10) || pitched);
    // Floors: whole numbers, aligned to the building height.
    const gf = y0 > 1 || (part && y0 > 0.1) ? 0 : H < 5.6 ? H : Math.min(st.ground, H * 0.6), parapet = smallRoof || shaped || H < 5 ? 0 : 0.95;
    const floors = Math.max(H - gf - parapet > 1.8 ? 1 : 0, look.floors && !part && (H - gf - parapet) / (look.floors - 1) > 2.7 && (H - gf - parapet) / (look.floors - 1) < 4.7 ? look.floors - 1 : Math.round((H - gf - parapet) / st.floor)), fh = floors ? (H - gf - parapet) / floors : 0;
    const c = { b, T, st, name, col, trim, wall, r, r2, r3, gf, floors, fh, y0, top, parapet, look, part, sp, bay: st.bay * (name === 'solidere-stone' ? 0.86 + hash(id + 31) * 0.42 : 1), balc: sp?.plain ? false : look.balconies === undefined ? true : !!look.balconies && look.balconies !== 'none' };
    // Upper floor set back from the street, as on most rebuilt blocks.
    let back = null; const set = !part && !b.holes.length && !smallRoof && floors >= 4 && b.area > 260 && /solidere|white|concrete/.test(name) && (sp ? sp.steps : r3 < 0.62 && !/red tile roof/.test(look.notes || '')) ? sp?.steps || 1 : 0;
    if (set) back = inset(b.pts, sp?.depth || 2.4);
    const body = back ? floors - set : floors, yb = y0 + gf + body * fh + (back ? 0.95 : parapet);
    for (const [ring, sign] of [[b.pts, 1], ...b.holes.map((h) => [h, -1])]) for (const run of runs(ring, sign, ring === b.pts ? b.bare : null)) this.wall(c, run, body, y0, yb, gf, true);
    if (back) for (const run of runs(back, 1)) this.wall({ ...c, balc: false, attic: true, ...(sp?.topCol ? { col: hex(sp.topCol), trim: hex(sp.topCol), wall: L.plaster } : {}) }, run, set, y0 + gf + body * fh, top, 0, true);
    if (back && sp?.terrace) for (const run of runs(back, 1)) for (let f = 1; f < set; f++) this.ledge(T.base, run, -1.5, run.L + 1.5, y0 + gf + (body + f) * fh - 0.2, y0 + gf + (body + f) * fh + 0.12, 0, 1.5, L.plaster, hex(sp.topCol)); // terraces of the stepped top
    if (sp?.panel) { const run = runs(b.pts, 1).sort((a, z) => z.L - a.L)[0]; if (run) { const e = run.e.reduce((a, z) => (z.l > a.l ? z : a)), k = Math.min(9, e.l * 0.26), m = e.l * 0.42; T.base.box(e.a, e.t, e.n, m - k, m + k, 5.5, Math.min(top - 6, 23), 0.02, 0.5, L.metal, [206, 209, 210], { m: 9 }); } }
    if (sp?.bands) for (let f = 0; f <= body; f++) for (const [a, z, d0, d1] of sp.bands) this.band(T.base, b.pts, y0 + gf + f * fh + a, Math.min(y0 + gf + f * fh + z, top + 0.1), d0, d1, L.panel, col);
    if (sp?.cage) this.cage(T, b.pts, y0 + gf, fh, body, hex(sp.cage));
    if (!part && /scaffold/.test(look.notes || '') && name === 'construction') this.cage(T, b.pts, y0, 2, Math.floor((top - y0) / 2), [128, 120, 108], true);
    if (shaped) { this.crown(b, top, T.base, hex(b.roofColour || (b.stone ? '#6f9fb5' : '#a8764f'))); return; }
    if (smallRoof && this.pitched(b, full, T, hex(b.roofColour || (r2 < 0.5 ? '#b5613f' : '#a9563a')), col, pitched ? Math.max(1, b.roof.rise) : 0)) return;
    if (!part && !b.holes.length && /red tile roof/.test(look.notes || '') && this.skirt(T, b.pts, yb + 0.05, hex(r2 < 0.5 ? '#b85f3b' : '#ad5535'), col)) { if (/turret/.test(look.notes)) this.turret(c, top - parapet, true); return; }
    const roofCol = b.roofColour ? hex(b.roofColour) : mul([176, 170, 158], 0.8 + r2 * 0.35);
    this.roof(T, b.pts, b.holes, yb - (back ? 0.9 : parapet), roofCol);
    if (back) this.roof(T, back, [], top - parapet, roofCol);
    const note = look.notes || '';
    if (!part && b.id !== 223137115 /* Le Gray: landmarks/legray.js draws its turret */ && /turret|curved corner/.test(note)) this.turret(c, back ? yb - 0.9 : top - parapet, /red tile/.test(note));
    if (!part && /pergola|lattice/.test(note)) this.pergola(T, back || inset(b.pts, 1.5) || b.pts, top + 0.05);
    if (!part || b.area > 250) this.clutter(c, back || b.pts, b.holes, top - parapet);
  }
  roof(T, pts, holes, y, col) { const all = [...pts, ...holes.flat()]; for (const f of THREE.ShapeUtils.triangulateShape(v2(pts), holes.map(v2))) { let [a, b, c] = f.map((i) => [all[i][0], y, all[i][1]]); if ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < 0) [b, c] = [c, b];
    T.base.quad(a, b, c, a, [0, 1, 0], [0, 0, 0, 0], L.roof, 4, 4, col); const u = T.base.u, k = u.length - 8; [a, b, c, a].forEach((p, i) => { u[k + i * 2] = p[0] / 4; u[k + i * 2 + 1] = -p[2] / 4; }); } }
  /** Columns, statues' plinths, shafts and thin towers: bare stone, never windows. */
  monument(T, b, top, y0, shaped) {
    const q = T.base, col = hex(b.colour || '#b9b2a2'), tall = top - y0 > b.wide * 2.5 && y0 < 0.5; for (const [ring, s] of [[b.pts, 1], ...b.holes.map((h) => [h, -1])]) for (const run of runs(ring, s, s > 0 ? b.bare : null)) this.plain(q, run, 0, run.L, y0, top, L.ashlar, col);
    if (tall) { const k = Math.min(0.5, b.wide * 0.12), h = Math.min(3, (top - y0) * 0.12); this.band(q, b.pts, y0, y0 + h, 0, k, L.ashlar, col); this.band(q, b.pts, y0 + h, y0 + h + 0.25, 0, k + 0.12, L.plaster, mul(col, 1.05)); }
    if (shaped) this.crown(b, top, q, hex(b.roofColour || '#8b8f8c')); else { this.roof(T, b.pts, b.holes, top, mul(col, 0.95)); if (top - y0 > 4) this.band(q, b.pts, top - 0.45, top + 0.02, 0, Math.min(0.35, b.wide * 0.08), L.plaster, mul(col, 1.05)); }
  }
  /** Japanese temple halls: low timber walls under a big, dark, gently curved roof with deep eaves. */
  temple(T, b, y0, H, r2) {
    const q = T.base, col = hex(b.colour || ['#8f3a2b', '#6d4c38', '#a4452f'][Math.floor(r2 * 3)]), tile = hex(b.roofColour || '#474d50'), e = y0 + Math.max(2.8, Math.min(9, H * 0.45)), rise = Math.min(Math.max(1.5, H - (e - y0)), b.wide * 0.45), out = Math.min(2.2, b.wide * 0.14);
    for (const run of runs(b.pts, 1, b.bare)) { const n = Math.max(1, Math.round(run.L / 2.7)), g = run.L / n; this.plain(q, run, 0, run.L, y0, y0 + 0.5, L.concrete, [150, 146, 138]);
      for (let i = 0; i < n; i++) this.strip(q, run, i * g, i * g + g, y0 + 0.5, e, [0, 0, 1, 1], i % 2 || n < 2 ? L.finWin : L.plaster, g, e - y0 - 0.5, i % 2 || n < 2 ? col : [226, 219, 204]); for (let i = 0; i <= n; i++) this.ledge(q, run, Math.max(0, i * g - 0.14), Math.min(run.L, i * g + 0.14), y0, e, 0, 0.12, L.plaster, col, { bottom: false }); }
    const ring = Math.sign(ringArea(b.pts)) > 0 ? [...b.pts].reverse() : b.pts, n = ring.length; let low = grow(ring, out), y = e - 0.15;
    ring.forEach((p, i) => { const j = (i + 1) % n; q.flat([low[j][0], y, low[j][1]], [low[i][0], y, low[i][1]], [p[0], e, p[1]], [ring[j][0], e, ring[j][1]], L.plaster, mul(col, 0.6)); });
    this.band(q, low, y, y + 0.22, -0.02, 0, L.plaster, mul(tile, 0.8));
    y += 0.2; for (const [d, h] of [[0.06, 0.16], [0.2, 0.5], [0.34, 0.86], [0.42, 1]]) { const up = inset(ring, b.wide * d, 0.01); if (!up) break; const y2 = e + rise * h; ring.forEach((_, i) => { const j = (i + 1) % n; q.flat([low[i][0], y, low[i][1]], [low[j][0], y, low[j][1]], [up[j][0], y2, up[j][1]], [up[i][0], y2, up[i][1]], L.tiles, tile, 2.2); }); low = up; y = y2; }
    this.roof(T, low, [], y, tile);
  }
  /** A band all the way round, from d0 to d1 in front of the wall, closed at the corners. */
  band(q, pts, y0, y1, d0, d1, layer, col) {
    const p = Math.sign(ringArea(pts)) > 0 ? [...pts].reverse() : pts, A = grow(p, d0), Z = grow(p, d1); let s = 0;
    Z.forEach((a, i) => { const j = (i + 1) % p.length, b = Z[j], c = A[i], d = A[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.02) return; const n = [-(b[1] - a[1]) / l, 0, (b[0] - a[0]) / l], m = 3.5;
      q.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], n, [s / m, 0, (s + l) / m, (y1 - y0) / m], layer, m, m, col); s += l;
      q.flat([a[0], y1, a[1]], [b[0], y1, b[1]], [d[0], y1, d[1]], [c[0], y1, c[1]], L.concrete, col); q.flat([b[0], y0, b[1]], [a[0], y0, a[1]], [c[0], y0, c[1]], [d[0], y0, d[1]], L.concrete, mul(col, 0.85));
      if (d0 > 0.05) q.quad([d[0], y0, d[1]], [c[0], y0, c[1]], [c[0], y1, c[1]], [d[0], y1, d[1]], [-n[0], 0, -n[2]], [0, 0, l / m, (y1 - y0) / m], layer, m, m, col); });
  }
  /** Thin metal posts and rails standing in front of a wall: sunshade lattice, or scaffolding with planks. */
  cage(T, pts, y, step, rows, col, scaffold) {
    const q = scaffold ? T.fine : T.base, w = scaffold ? 0.03 : 0.06, d = scaffold ? 1.1 : 0.95;
    for (const run of runs(pts, 1)) for (const e of run.e) { if (e.l < 2) continue; const n = Math.max(1, Math.round(e.l / (scaffold ? 2.6 : 2.9))), o = { back: true };
      for (let i = 0; i <= n; i++) { const s = Math.min(e.l - w, Math.max(w, e.l * i / n)); q.box(e.a, e.t, e.n, s - w, s + w, y, y + step * rows, d - w * 2, d, L.metal, col, o); }
      for (let f = 0; f <= rows; f++) { const h = y + f * step; if (scaffold) { q.box(e.a, e.t, e.n, 0, e.l, h + 1, h + 1.05, d - 0.05, d, L.metal, col, o); if (f) q.box(e.a, e.t, e.n, 0, e.l, h - 0.05, h, 0.35, d, L.concrete, [132, 112, 84], o); } else for (const k of [0, 0.34, 0.68]) if (f < rows || !k) q.box(e.a, e.t, e.n, 0, e.l, h + k * step, h + k * step + 0.1, d - 0.3, d, L.metal, col, o); } }
  }
  /** Tiled skirt roof for outlines that are not simple boxes. */
  skirt(T, pts, y, tile, wallCol) {
    for (const d of [4.5, 3, 1.8]) { const top = inset(pts, d); if (!top) continue; const s = Math.sign(ringArea(pts)) > 0, eave = grow(pts, 0.45), h = d * 0.5, n = pts.length;
      eave.forEach((a, i) => { const j = (i + 1) % n, [p, r] = s ? [j, i] : [i, j], A = [eave[p][0], y, eave[p][1]], B = [eave[r][0], y, eave[r][1]], C = [top[r][0], y + h, top[r][1]], D = [top[p][0], y + h, top[p][1]]; T.base.flat(A, B, C, D, L.tiles, tile, 2.2); T.base.flat(B, A, [pts[p][0], y, pts[p][1]], [pts[r][0], y, pts[r][1]], L.plaster, mul(wallCol, 0.7)); });
      this.roof(T, top, [], y + h, mul(tile, 0.95)); return true; }
    return false;
  }
  canopy(T, b, col) { for (const run of runs(b.pts, 1)) this.plain(T.base, run, 0, run.L, Math.max(b.minH, b.h - 0.4), b.h, L.concrete, col); this.roof(T, b.pts, b.holes, b.h, [150, 146, 138]); }

  wall(c, run, floors, y0, yt, gf, main) {
    const { T, st, name, col, trim, wall, b, r, r2, r3, fh } = c, q = T.base, len = run.L, straight = run.e.length === 1;
    const mid = run.e[run.e.length >> 1], mx = mid.a[0] + mid.t[0] * mid.l / 2, mz = mid.a[1] + mid.t[1] * mid.l / 2, probe = (d) => this.at(mx + mid.n[0] * d, mz + mid.n[1] * d, b.host || b);
    const beside = probe(0.6), blind = beside ? beside.h : 0; // a wall shared with a neighbour has no windows
    const para = yt - (y0 + gf + floors * fh);
    // inside face of the parapet
    if (para > 0.4) for (const e of run.e) { const A = [e.a[0] - e.n[0] * 0.18, 0, e.a[1] - e.n[1] * 0.18], B = [A[0] + e.t[0] * e.l, 0, A[2] + e.t[1] * e.l], u = yt - Math.min(0.95, para), P = (p, y) => [p[0], y, p[2]]; q.flat(P(B, u), P(A, u), P(A, yt), P(B, yt), wall, mul(col, 0.85), 3.5); }
    if (len < 1.5 || yt - y0 < 2.3 || (b.stone && yt - y0 > len * 4) || blind >= yt - 1) { this.plain(q, run, 0, len, y0, yt, wall, col); if (len < 1.5) this.trims(c, run, y0, yt, gf, floors, para); return; }
    const pier = len > 9 ? 0.75 : len > 5 ? 0.45 : 0.15, n = Math.max(1, Math.round((len - 2 * pier) / c.bay)), bw = (len - 2 * pier) / n, y1 = y0 + gf;
    // piers at the corners: no window is ever cut by one
    this.plain(q, run, 0, pier, y0, yt, gf && name === 'solidere-stone' ? L.ashlar : wall, col); this.plain(q, run, len - pier, len, y0, yt, wall, col);
    if (gf) this.ground(c, run, pier, n, bw, y0, y1, blind);
    const layerAt = this.pattern(c, n), sym = (i) => Math.min(i, n - 1 - i);
    for (let f = 0; f < floors; f++) {
      const y = y1 + f * fh; if (y < blind - 1) { this.plain(q, run, pier, len - pier, y, y + fh, wall, col); continue; }
      for (let i = 0; i < n; i++) { const s = pier + i * bw; this.strip(q, run, s, s + bw, y, y + fh, [0, 0, 1, 1], layerAt(i, sym(i), f, floors), bw, fh, [...(name === 'modern-glass' || name === 'construction' ? col : mul(col, 0.97 + hash(i * 7 + f * 31 + c.r * 1e4) * 0.05)), 255 * hash(b.id % 1e5 + i * 37 + f * 113)]); }
    }
    this.plain(q, run, pier, len - pier, y1 + floors * fh, yt, wall, col);
    this.trims(c, run, y0, yt, gf, floors, para);
    const reach = name === 'solidere-stone' || name === 'ottoman-old' ? 0.75 : 1.35, clear = !probe(reach + 1.2) && !blind;
    if (c.balc && clear && floors && len > 3.6) this.balconies(c, run, pier, n, bw, y1, floors, reach, layerAt);
    if (!blind && floors) this.gear(c, run, pier, n, bw, y1, floors);
  }
  pattern(c, n) {
    const { name, r, r2, r3 } = c, note = c.look.notes || '', id = (c.b.host || c.b).id, rand = (i, f) => hash(id % 1e6 + i * 13 + f * 101);
    if (c.sp?.layer) return () => (c.attic ? L[c.sp.topLayer] : L[c.sp.layer]);
    if (name === 'solidere-stone') { if (/triple arch/i.test(note)) return (i, s, f) => (s % 2 === 0 && f ? L.ottoTriple : L.stoneArch); const grid = note ? /square|punched|slab|office/.test(note) : r3 > 0.8, A = /shutter/.test(note) ? L.stoneShut : [L.stoneWin, L.stoneShut, L.stonePair, L.stoneArch][Math.floor(r2 * 4)], B2 = [L.stonePair, L.stoneArch, L.stoneWin][Math.floor(r3 * 6) % 3], D = r < 0.4 ? L.stoneArch : L.stoneDoor;
      if (c.attic) return () => (grid ? L.stoneGrid : L.stoneAttic); if (grid) return () => L.stoneGrid;
      return (i, s, f, F) => (r3 < 0.5 && s % 4 === 2 ? B2 : f === F - 1 && F > 3 && r2 > 0.5 ? L.stoneAttic : f === 0 && r > 0.55 ? L.stoneArch : this.isDoor(c, s, n) ? D === L.stoneArch && f ? L.stoneDoor : D : A === L.stoneShut && rand(i, f) < 0.2 ? L.stoneWin : A === L.stoneShut && rand(i, f) < 0.42 ? L.stoneClosed : A); }
    if (name === 'ottoman-old') return (i, s, f) => (n > 1 && Math.abs(i - (n - 1) / 2) < 0.6 ? L.ottoTriple : rand(i, f) < 0.25 ? L.ottoClosed : L.ottoWin);
    if (name === 'concrete-balconies' || name === 'town') { const flat = name === 'town'; return (i, s, f) => { const q = rand(i, f), open = !flat && (r3 < 0.55 || s % 3 !== 2); return open ? (q < 0.45 ? L.slide : q < 0.72 ? L.slideBlind : L.slideCurt) : q < 0.65 ? L.flatWin : L.flatBlind; }; }
    if (name === 'modern-white') return (i, s, f) => (c.attic ? L.modBig : /louvre/.test(note) ? L.modSlot : /square windows/.test(note) ? L.modWin : /grid/.test(note) || r3 < 0.4 ? L.modBig : [L.modBig, L.modSlot, L.modWin][(s + (r3 > 0.7 ? f : 0)) % 3]);
    if (name === 'modern-glass') return (i, s, f) => (rand(i, f) < 0.7 ? L.glassA : L.glassB);
    if (name === 'construction') return (i, s, f, F) => (!/scaffold/.test(note) && r < 0.55 && f < F - 1 ? L.net : L.openFloor);
    if (name === 'derelict') return () => L.ruin;
    return () => L.worship;
  }
  isDoor(c, s, n) { const k = c.r > 0.66 ? 2 : c.r > 0.3 ? 3 : 4; return n < 3 ? s === 0 : s % k === (c.r2 < 0.5 ? 1 : 0); }

  ground(c, run, pier, n, bw, y0, y1, blind) {
    const { T, st, name, col, wall, b, r, r2 } = c, q = T.base, gh = y1 - y0, len = run.L;
    if (blind > 1) { this.plain(q, run, pier, len - pier, y0, y1, wall, col); return; }
    // Real shops cut their own opening into this floor (storefronts.js fills it); normal bays share what is left.
    const holes = [];
    for (const f of this.fronts(b)) for (const e of run.e) { const dx = f.at.x - e.a[0], dz = f.at.z - e.a[1], s = dx * e.t[0] + dz * e.t[1], d = dx * e.n[0] + dz * e.n[1]; if (Math.abs(d) < 0.15 && s > 0 && s < e.l && f.at.nx * e.n[0] + f.at.nz * e.n[1] > 0.9) {
      const h = f.at.w / 2, top = Math.min(3.0, gh - 0.95); if (s - h < 0.02 || s + h > e.l - 0.02 || top < 1.9) continue; f.at.hole = top; f.at.floor = gh; f.at.wall = col; f.at.style = name; holes.push([e.s + s - h, e.s + s + h, y0 + top]); } }
    holes.sort((a, z) => a[0] - z[0]);
    const pick = (i, k) => { const v = hash(b.id % 1e6 + i * 17 + 3), mid = i === k >> 1;
      if (y1 - y0 < 2.9) return wall; if (c.sp?.base) return L[c.sp.base];
      switch (name) {
        case 'solidere-stone': return /arcade/.test(c.look.notes) || r < 0.5 ? (r2 < 0.3 ? L.arcadeP : L.arcade) : mid && k > 2 ? L.stoneEntry : v < 0.3 ? L.stoneDoorShop : v < 0.46 ? L.stoneGate : L.stoneShop;
        case 'ottoman-old': return mid ? L.ottoDoor : L.ottoWin;
        case 'concrete-balconies': return mid ? L.flatEntry : v < 0.34 ? L.gate : v < 0.44 ? L.flatPaper : v < 0.66 ? L.flatDoorShop : v < 0.92 ? L.flatShop : L.concrete;
        case 'town': return mid ? L.flatEntry : r > 0.6 ? (v < 0.5 ? L.flatDoorShop : L.flatShop) : L.flatWin;
        case 'modern-white': case 'modern-glass': return mid ? L.flatEntry : v < 0.3 ? L.modDoorShop : v < 0.42 ? L.modGate : v < 0.5 ? L.whitewash : v < 0.88 ? L.modShop : L.panel;
        case 'construction': return L.openFloor; case 'derelict': return v < 0.5 ? L.arcade : L.ruin; default: return L.worship; } };
    const fill = (s0, s1) => { const l = s1 - s0; if (l < 0.02) return; const k = Math.floor(l / (st.bay * 0.72)); if (!k) { this.plain(q, run, s0, s1, y0, y1, wall, col); return; }
      const m = Math.max(1, Math.min(k, Math.round(l / st.bay))), g = l / m; for (let i = 0; i < m; i++) { const lay = pick(i, m); if (lay === wall || lay === L.concrete || lay === L.panel) this.plain(q, run, s0 + i * g, s0 + i * g + g, y0, y1, lay, col); else this.strip(q, run, s0 + i * g, s0 + i * g + g, y0, y1, [0, 0, 1, 1], lay, g, gh, [...(c.sp?.baseCol ? hex(c.sp.baseCol) : col), 255 * hash(b.id % 1e5 + i * 29 + Math.round(s0) * 7)]); } };
    let s = pier; for (const [a, z, t] of holes) { if (a > s) fill(s, a); this.plain(q, run, a, z, t, y1, wall, col); s = Math.max(s, z); if (a < pier || z > len - pier) c.cut = true; } if (s < len - pier) fill(s, len - pier);
  }
  fronts(b) { if (!this._f) { this._f = new Map(); for (const f of this.w.fronts || []) { const k = f.at.host; this._f.has(k) ? this._f.get(k).push(f) : this._f.set(k, [f]); } } return this._f.get(b.host || b) || []; }

  trims(c, run, y0, yt, gf, floors, para) {
    const { T, name, trim, col, r, fh } = c, len = run.L, E = 0.012, q = T.base;
    if (name === 'solidere-stone' || name === 'worship') {
      const y = yt - Math.max(para, 0.4), rows = yt - y0 > 5; if (rows) { this.ledge(q, run, -0.45, len + 0.45, y - 0.18, y + 0.14, 0, 0.45, L.plaster, trim); this.ledge(q, run, -0.24, len + 0.24, y - 0.42, y - 0.18, 0, 0.24, L.plaster, mul(trim, 0.96)); }
      if (gf && floors > 0 && name !== 'worship') this.ledge(q, run, -0.2, len + 0.2, y0 + gf - 0.16, y0 + gf + 0.1, 0, 0.2, L.plaster, trim);
      if (floors > 3 && c.r3 < 0.8) this.ledge(T.fine, run, -0.14, len + 0.14, y0 + gf + (floors - 1) * fh - 0.1, y0 + gf + (floors - 1) * fh + 0.06, 0, 0.14, L.plaster, trim);
      if (rows && gf && floors > 1 && len > 8 && c.r3 > 0.45 && c.r3 < 0.72 && name !== 'worship') { const pr = len > 9 ? 0.75 : 0.45, k = Math.max(1, Math.round((len - 2 * pr) / c.bay)), step = k > 7 ? 2 : 1; for (let i = 0; i <= k; i += step) { const s = pr + (len - 2 * pr) * i / k; this.ledge(q, run, s - 0.24, s + 0.24, y0 + gf + 0.1, y - 0.42, 0, 0.13, L.plaster, trim, { bottom: false }); } }
      if (rows && len > 6 && c.r > 0.3) for (let s = 0.6; s < len - 0.3; s += 0.9) this.ledge(T.fine, run, s, s + 0.2, y - 0.62, y - 0.42, 0, 0.3, L.plaster, trim);
    } else if (name === 'ottoman-old') { this.ledge(q, run, -0.12, len + 0.12, yt - 0.2, yt - E, 0, 0.12, L.plaster, trim); if (floors) this.ledge(q, run, -0.08, len + 0.08, y0 + gf - 0.1, y0 + gf + 0.06, 0, 0.08, L.plaster, trim); }
    else if (name === 'modern-white') { for (let f = 0; f <= floors; f++) if (gf || f) this.ledge(q, run, -0.07, len + 0.07, y0 + gf + f * fh - 0.16, y0 + gf + f * fh + 0.1, 0, 0.07, L.plaster, trim, { bottom: false }); }
    else if (name === 'construction') for (let f = 0; f <= floors; f++) this.ledge(q, run, -0.3, len + 0.3, y0 + gf + f * fh - 0.14, y0 + gf + f * fh + 0.12, 0, 0.3, L.concrete, col);
    else if (name !== 'modern-glass' && para > 0.4) this.ledge(q, run, -0.1, len + 0.1, yt - 0.12, yt + 0.02, 0, 0.1, L.concrete, mul(trim, 0.9), {});
    if (para > 0.4) this.ledge(q, run, 0.05, len + 0.05, yt, yt + 0.09, -0.24, 0.05, L.plaster, trim, { back: true, bottom: false }); // coping
  }

  balconies(c, run, pier, n, bw, y1, floors, reach, layerAt) {
    const { T, name, r, r2, r3, trim, col, fh } = c, stone = name === 'solidere-stone', len = run.L, hi = floors - 1; if (/glass|construction|worship|town/.test(name)) return;
    const curved = run.e.length > 1, kind = stone || name === 'ottoman-old' ? 'ornate' : name === 'derelict' ? 'plain' : name === 'modern-white' ? (r2 < 0.6 ? 'pane' : 'plain') : r2 < 0.45 ? 'solid' : 'plain';
    const place = (s0, s1, y, d) => { // one balcony, cut where the wall bends
      for (const e of run.e) { const a = Math.max(s0, e.s + (curved ? 0.02 : 0)), z = Math.min(s1, e.s + e.l); if (z - a < 0.5) continue; const w = [e.a[0] + e.t[0] * ((a + z) / 2 - e.s) + e.n[0] * (d + 0.4), e.a[1] + e.t[1] * ((a + z) / 2 - e.s) + e.n[1] * (d + 0.4)]; if (this.at(w[0], w[1], c.b.host || c.b)) continue;
        T.base.box(e.a, e.t, e.n, a - e.s, z - e.s, y - 0.17, y + 0.03, 0, d, L.concrete, stone ? trim : mul(trim, 0.97)); this.rail(T, { e: [e] }, a + 0.04, z - 0.04, y + 0.03, d - 0.04, kind, kind === 'pane' ? [255, 255, 255] : r3 > 0.6 ? mul(col, 1.12) : trim);
        if (stone) for (const s of [a + 0.25, z - 0.45]) T.fine.box(e.a, e.t, e.n, s - e.s, s - e.s + 0.2, y - 0.62, y - 0.17, 0, d * 0.7, L.plaster, trim); } };
    for (let f = 0; f <= hi; f++) { const y = y1 + f * fh;
      if (stone || name === 'derelict') { for (let i = 0; i < n; i++) { const l = layerAt(i, Math.min(i, n - 1 - i), f, floors); if (l === L.stoneDoor || (l === L.ruin && hash(i + f * 9 + c.b.id % 999) < 0.3)) place(pier + (i + 0.14) * bw, pier + (i + 0.86) * bw, y, reach); } }
      else if (name === 'ottoman-old') { if (n > 1) place(pier + (n >> 1) * bw - (n % 2 ? 0 : bw * 0.5), pier + ((n >> 1) + 1) * bw - (n % 2 ? 0 : bw * 0.5), y, 0.95); }
      else if (r3 < 0.55 && len > 6) place(0.1, len - 0.1, y, reach); // continuous along the front
      else for (let i = 0; i < n; i += 3) { const e = Math.min(n, i + 2); if (e - i === 2 || n < 3) place(pier + i * bw + 0.1, pier + e * bw - 0.1, y, reach); }
    }
    if (name === 'concrete-balconies') for (let f = 0; f <= hi; f++) for (let i = 0; i < n; i++) if (hash(c.b.id % 1e5 + i * 5 + f * 77) < 0.12 && (r3 < 0.55 || i % 3 < 2) && !curved) { // cloth sun curtains
      const e = run.e[0], a = pier + i * bw + 0.3, z = a + bw - 0.6, y = y1 + f * fh, d = reach - 0.02, P = (s, h, o) => [e.a[0] + e.t[0] * s + e.n[0] * o, h, e.a[1] + e.t[1] * s + e.n[1] * o], fc = hex(['#4e6f5a', '#a8623c', '#5b7488', '#b09a5e'][Math.floor(r * 4)]);
      T.fine.flat(P(a, y + 1.1, d + 0.05), P(z, y + 1.1, d + 0.05), P(z, y + fh - 0.2, d - 0.05), P(a, y + fh - 0.2, d - 0.05), L.fabric, fc, 2.4); T.fine.flat(P(z, y + 1.1, d + 0.03), P(a, y + 1.1, d + 0.03), P(a, y + fh - 0.2, d - 0.07), P(z, y + fh - 0.2, d - 0.07), L.fabric, mul(fc, 0.8), 2.4); }
  }
  gear(c, run, pier, n, bw, y1, floors) { // air conditioners and drain pipes
    const { T, name, r, fh } = c, much = name === 'concrete-balconies' ? 0.2 : name === 'town' ? 0.06 : name === 'ottoman-old' ? 0.12 : name === 'derelict' ? 0.05 : 0; if (!much) return;
    for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) if (hash(c.b.id % 1e5 + i * 11 + f * 53) < much) { const s = pier + i * bw - 0.38, e = run.e.find((q) => s > q.s + 0.1 && s + 0.85 < q.s + q.l - 0.1); if (!e) continue; const y = y1 + f * fh + fh * 0.62; T.fine.box(e.a, e.t, e.n, s - e.s, s - e.s + 0.82, y, y + 0.56, 0.04, 0.36, L.metal, [214, 211, 202], { front: L.ac }); }
    const e = run.e[0]; if (e.l > 5) T.fine.box(e.a, e.t, e.n, 0.18, 0.29, 0, y1 + floors * fh, 0.01, 0.12, L.metal, mul(c.col, 0.8), { bottom: false });
  }

  /** Round corner tower with a dome or tiled cone, on the corner closest to a street. */
  turret(c, y, tiled) {
    const { b, T, col, trim } = c, q = T.base, n = b.pts.length, s = Math.sign(ringArea(b.pts)); let best = null, bd = Infinity;
    const cx = b.pts.reduce((a, p) => a + p[0], 0) / n, cz = b.pts.reduce((a, p) => a + p[1], 0) / n;
    b.pts.forEach((p, i) => { const a = b.pts[(i + n - 1) % n], z = b.pts[(i + 1) % n], u = [p[0] - a[0], p[1] - a[1]], v = [z[0] - p[0], z[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v); if ((u[0] * v[1] - u[1] * v[0]) * s < 0.1 * lu * lv) return;
      let d = 0; for (const r of this.w.roads) if (r.kind !== 'service') { let m = Infinity; for (const k of r.pts) m = Math.min(m, Math.hypot(k[0] - p[0], k[1] - p[1])); d -= Math.max(0, 1 - m / 45); } // the corner with most street around it
      if (d < bd) { bd = d; const l = Math.hypot(cx - p[0], cz - p[1]); best = [p[0] + (cx - p[0]) / l * 3.9, p[1] + (cz - p[1]) / l * 3.9]; } });
    if (!best) return; const N = 12, R = 3, P = (i, r, h) => [best[0] + Math.sin(i / N * 6.28319) * r, h, best[1] + Math.cos(i / N * 6.28319) * r], y2 = y + 4.4;
    for (let i = 0; i < N; i++) { const A = P(i, R, y), B = P(i + 1, R, y), m = P(i + 0.5, 1, 0); if (i % 2) q.quad(A, B, P(i + 1, R, y2), P(i, R, y2), [m[0] - best[0], 0, m[2] - best[1]], [0.18, 0, 0.82, 1], L.stoneArch, 2.4, 4.4, col); else q.flat(A, B, P(i + 1, R, y2), P(i, R, y2), L.ashlar, col);
      for (const [h0, h1, r] of [[y2 - 0.1, y2 + 0.3, R + 0.35], [y + 0.9, y + 1.1, R + 0.14]]) { q.flat(P(i, r, h0), P(i + 1, r, h0), P(i + 1, r, h1), P(i, r, h1), L.plaster, trim); q.flat(P(i, r, h1), P(i + 1, r, h1), P(i + 1, R - 0.4, h1), P(i, R - 0.4, h1), L.plaster, trim); q.flat(P(i + 1, r, h0), P(i, r, h0), P(i, R - 0.1, h0), P(i + 1, R - 0.1, h0), L.plaster, mul(trim, 0.8)); }
      const steps = tiled ? 1 : 6, at = (k) => (tiled ? [R * 1.1 * (1 - k), 2.4 * k] : [R * Math.cos(k / 6 * 1.5708), 2.7 * Math.sin(k / 6 * 1.5708)]), roof = tiled ? [176, 92, 62] : [168, 160, 142]; for (let k = 0; k < steps; k++) { const [r0, h0] = at(k), [r1, h1] = at(k + 1), Y = y2 + 0.3; if (r1 > 0.05) q.flat(P(i, r0, Y + h0), P(i + 1, r0, Y + h0), P(i + 1, r1, Y + h1), P(i, r1, Y + h1), L.metal, roof); else q.tri(P(i, r0, Y + h0), P(i + 1, r0, Y + h0), [best[0], Y + h1, best[1]], tiled ? L.tiles : L.metal, roof, 2.2); } }
  }
  /** Open lattice frame round the edge of a roof. */
  pergola(T, pts, y) {
    const col = [226, 222, 212], q = T.base; for (const run of runs(pts, 1)) for (const e of run.e) { if (e.l < 2) continue; const n = Math.max(1, Math.round(e.l / 3.6)), o = { back: true };
      for (let i = 0; i <= n; i++) { const s = Math.min(e.l - 0.3, Math.max(0, i * e.l / n - 0.15)); q.box(e.a, e.t, e.n, s, s + 0.28, y, y + 3, -0.6, -0.32, L.plaster, col, o); q.box(e.a, e.t, e.n, s, s + 0.16, y + 3, y + 3.22, -3.2, 0, L.plaster, col, o); }
      for (const d of [-0.6, -2.9]) q.box(e.a, e.t, e.n, 0, e.l, y + 2.78, y + 3, d, d + 0.28, L.plaster, col, o); }
  }
  clutter(c, pts, holes, y) {
    const { T, name, r, r2, b } = c, id = b.id % 1e6; if (b.area < 60 || b.stone || b.landmark) return;
    let best = 0, t = [1, 0]; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > best) { best = l; t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; } }); const n = [-t[1], t[0]];
    const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]), X0 = Math.min(...xs), X1 = Math.max(...xs), Z0 = Math.min(...zs), Z1 = Math.max(...zs), used = [];
    const spot = (k, rad) => { for (let j = 0; j < 14; j++) { const x = X0 + (X1 - X0) * hash(id + k * 31 + j * 7), z = Z0 + (Z1 - Z0) * hash(id + k * 57 + j * 13 + 5); if (used.some((u) => Math.hypot(u[0] - x, u[1] - z) < u[2] + rad)) continue; let ok = !holes.some((h) => inRing(x, z, h)); for (let a = 0; a < 8 && ok; a++) { const px = x + Math.cos(a * 0.785) * (rad + 0.4), pz = z + Math.sin(a * 0.785) * (rad + 0.4); ok = inRing(px, pz, pts) && !holes.some((h) => inRing(px, pz, h)); } if (ok) { used.push([x, z, rad]); return [x, z]; } } return null; };
    const solid = c.col, q = T.base;
    if (b.area > 110 && b.h > 7 && name !== 'construction') { const p = spot(1, 2.6); if (p) { const o = [p[0] - n[0] * 1.6, p[1] - n[1] * 1.6]; q.box(o, t, n, -2.1, 2.1, y, y + 2.7, 0, 3.2, L.plaster, mul(solid, 0.95), { back: true, bottom: false }); q.box(o, t, n, -2.3, 2.3, y + 2.7, y + 2.85, -0.2, 3.4, L.concrete, [170, 166, 156], { back: true }); q.box(o, t, n, -0.45, 0.45, y, y + 2.05, 3.2, 3.23, L.metal, [92, 88, 82], { bottom: false }); } }
    const old = /concrete|ottoman|derelict/.test(name), many = Math.min(old ? 7 : name === 'solidere-stone' ? 3 : 4, Math.floor(b.area / 90) + 1);
    for (let k = 0; k < many; k++) {
      const p = spot(k + 3, 0.9); if (!p) continue; const v = hash(id + k * 91);
      if (old && v < 0.62) this.tank(T.fine, p, y, v < 0.4 ? [222, 222, 216] : v < 0.5 ? [44, 62, 92] : [52, 52, 54]);
      else if (v < 0.85) for (let j = 0; j < 2; j++) q.box([p[0] + t[0] * j * 1.2, p[1] + t[1] * j * 1.2], t, n, -0.5, 0.5, y, y + 1.15, -0.5, 0.45, L.metal, [190, 189, 182], { front: L.ac, back: true, bottom: false });
      else this.dish(T.fine, p, y);
      if (old) { const s = spot(k + 40, 0.6); if (s) this.dish(T.fine, s, y); }
    }
  }
  tank(q, p, y, col) { const R = 0.62, N = 10, h0 = y + 0.8, h1 = h0 + 1.25; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832, P = (t, h, r = R) => [p[0] + Math.sin(t) * r, h, p[1] + Math.cos(t) * r]; q.flat(P(a, h0), P(b, h0), P(b, h1), P(a, h1), L.metal, i % 2 ? col : mul(col, 0.96), 2); q.flat(P(a, h1), P(b, h1), P(b, h1 + 0.24, 0.16), P(a, h1 + 0.24, 0.16), L.metal, col, 2); }
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) q.box([p[0] + x * 0.42, p[1] + z * 0.42], [1, 0], [0, 1], -0.04, 0.04, y, h0, -0.04, 0.04, L.metal, [110, 84, 66], { back: true, bottom: false }); q.box(p, [1, 0], [0, 1], -0.55, 0.55, h0 - 0.06, h0, -0.55, 0.55, L.metal, [110, 84, 66], { back: true }); }
  dish(q, p, y) { q.box(p, [1, 0], [0, 1], -0.03, 0.03, y, y + 0.9, -0.03, 0.03, L.metal, [120, 120, 118], { back: true, bottom: false }); const N = 8, d = [-0.55, 0.62, 0.56], u = [0.72, 0, 0.7], v = [-0.43, -0.79, 0.44], c = [p[0], y + 1.05, p[1]]; // all dishes face south-east-ish, to the same satellite
    const P = (a) => [0, 1, 2].map((k) => c[k] + (u[k] * Math.cos(a) + v[k] * Math.sin(a)) * 0.48 + d[k] * 0.14); for (let i = 0; i < N; i++) { const a = P(i / N * 6.2832), b = P((i + 1) / N * 6.2832); q.tri(c, a, b, L.metal, [205, 204, 198]); q.tri(c, b, a, L.metal, [150, 150, 146]); } }

  /** Domes, onion domes, cones and pyramids: shrink the outline toward its centre, level by level. */
  crown(b, base, q, col) {
    const c = b.pts.reduce((a, p) => [a[0] + p[0] / b.pts.length, a[1] + p[1] / b.pts.length], [0, 0]), { shape, rise } = b.roof, one = shape === 'cone' || shape === 'pyramidal', steps = one ? 1 : 10;
    const at = (k) => { const t = k / steps; return one ? [1 - t, t] : shape === 'onion' ? [Math.max(0, Math.cos(t * Math.PI / 2) * (1 + 0.55 * Math.sin(t * Math.PI))), t] : [Math.cos(t * Math.PI / 2), Math.sin(t * Math.PI / 2)]; };
    let ring = Math.sign(ringArea(b.pts)) > 0 ? [...b.pts].reverse() : b.pts; if (!one && ring.length < 12) ring = ring.flatMap((p, i) => { const z = ring[(i + 1) % ring.length]; return [p, [(p[0] + z[0]) / 2, (p[1] + z[1]) / 2]]; });
    for (let k = 0; k < steps; k++) { const [s0, h0] = at(k), [s1, h1] = at(k + 1), P = (p, s, y) => [c[0] + (p[0] - c[0]) * s, base + y * rise, c[1] + (p[1] - c[1]) * s];
      ring.forEach((a, i) => { const z = ring[(i + 1) % ring.length]; if (s1 > 0.001) q.flat(P(a, s0, h0), P(z, s0, h0), P(z, s1, h1), P(a, s1, h1), L.metal, col); else q.tri(P(a, s0, h0), P(z, s0, h0), P(a, 0, h1), L.metal, col); }); }
  }
  /** Tiled roof along the long side of small, boxy buildings. */
  pitched(b, y, T, tile, wallCol, asked) {
    let best = 0, ax = 1, az = 0; b.pts.forEach((p, i) => { const q = b.pts[(i + 1) % b.pts.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > best) { best = l; ax = (q[0] - p[0]) / l; az = (q[1] - p[1]) / l; } });
    let a0 = Infinity, a1 = -Infinity, c0 = Infinity, c1 = -Infinity; for (const [x, z] of b.pts) { const a = x * ax + z * az, c = -x * az + z * ax; a0 = Math.min(a0, a); a1 = Math.max(a1, a); c0 = Math.min(c0, c); c1 = Math.max(c1, c); }
    const fit = b.area / ((a1 - a0) * (c1 - c0)); if (fit < (asked ? 0.6 : 0.78)) return false;
    if (a1 - a0 < c1 - c0) { [ax, az] = [-az, ax]; [a0, a1, c0, c1] = [c0, c1, -a1, -a0]; }
    const narrow = asked && fit < 0.86, o = narrow ? 0 : 0.45; if (narrow) { const k = (c1 - c0) * 0.24, g = (a1 - a0) * 0.1; c0 += k; c1 -= k; a0 += g; a1 -= g; } /* cross-shaped plan: the roof covers the nave only */ a0 -= o; a1 += o; c0 -= o; c1 += o; const W = c1 - c0, rise = asked || Math.min(W * 0.3, 3.6), m = (c0 + c1) / 2, ins = asked ? 0 : Math.min(W / 2, (a1 - a0) / 2 - 0.1), q = T.base, e = y + 0.02;
    const P = (a, c, h) => [a * ax - c * az, h, a * az + c * ax], E = [P(a0, c0, e), P(a1, c0, e), P(a1, c1, e), P(a0, c1, e)], R = [P(a0 + ins, m, e + rise), P(a1 - ins, m, e + rise)];
    q.flat(E[3], E[2], E[1], E[0], L.plaster, mul(wallCol, 0.7)); // soffit
    const slope = (a, b2, r2, r1, col) => { q.flat(a, b2, r2, r1, L.tiles, col, 2.2); const u = q.u, k = u.length - 8, f = [b2[0] - a[0], b2[1] - a[1], b2[2] - a[2]], l = Math.hypot(...f), up = Math.hypot(rise, W / 2) / 2.2; [a, b2, r2, r1].forEach((p, i) => { u[k + i * 2] = ((p[0] - a[0]) * f[0] + (p[1] - a[1]) * f[1] + (p[2] - a[2]) * f[2]) / l / 2.2; u[k + i * 2 + 1] = i > 1 ? up : 0; }); };
    slope(E[1], E[0], R[0], R[1], tile); slope(E[3], E[2], R[1], R[0], tile);
    if (ins) { q.tri(E[0], E[3], R[0], L.tiles, tile, 2.2); q.tri(E[2], E[1], R[1], L.tiles, tile, 2.2); } else { q.tri(E[0], E[3], R[0], L.plaster, wallCol); q.tri(E[2], E[1], R[1], L.plaster, wallCol); }
    return !narrow;
  }
}

/** The arcaded blocks round the clock tower are a landmark module's work; this only fills their arches with shops (bays as in landmarks/nejmeh.js). */
function arcadeShops(B, w) {
  for (const id of [25578628, 30907191, 38186591, 38186590, 38186589, 223137121, 223137140]) {
    const b = w.buildings.find((q) => q.id === id && q.custom); if (!b) continue; const T = B.tile(...b.pts[0]);
    for (const [k, e] of runs(b.pts, 1).flatMap((r) => r.e).entries()) { const m = Math.max(1, Math.round((e.l - 1.2) / 3.9)), g = e.l > 5 ? 0.6 : 0.1, bw = (e.l - 2 * g) / m; if (bw < 2) continue; const a = Math.min(2.9, bw - 1) / 2;
      for (let i = 0; i < m; i++) { const v = hash(id % 1e5 + i * 23 + k * 71), s = g + (i + 0.5) * bw, P = (x, y) => [e.a[0] + e.t[0] * (s + x) - e.n[0] * 1.36, y, e.a[1] + e.t[1] * (s + x) - e.n[1] * 1.36];
        T.base.quad(P(-a, 0.02), P(a, 0.02), P(a, 3.3), P(-a, 3.3), [e.n[0], 0, e.n[1]], [0.045, 0.02, 0.955, 0.85], v < 0.45 ? L.modDoorShop : v < 0.58 ? L.modGate : L.modShop, a * 2.2, 3.95, [70, 56, 44, 255 * hash(i * 31 + k * 7 + id % 997)]);
        const pane = (x, w, y, h, d, uv, j) => { const Q = (u, v) => [e.a[0] + e.t[0] * (s + x + u) - e.n[0] * d, v, e.a[1] + e.t[1] * (s + x + u) - e.n[1] * d]; T.base.quad(Q(-w / 2, y), Q(w / 2, y), Q(w / 2, y + h), Q(-w / 2, y + h), [e.n[0], 0, e.n[1]], uv, L.clearWin, w, h, [255, 255, 255, 255 * hash(id % 991 + i * 41 + k * 17 + j * 131)]); };
        pane(0, a * 2, 3.3, 1.45, 1.47, [0.3, 0.3, 0.7, 0.7], 0);
        for (let f = 0; f < 3; f++) { const y = 5.6 + f * 3.7; if (i % 2 === (m % 2 ? 1 : 0) || m < 2) pane(0, 1.5, y + 0.32, 2.75, 0.33, [0, 0, 1, 1], f + 1); else for (const x of [-0.66, 0.66]) pane(x, 0.95, y + 0.95, 2.05, 0.33, [0, 0, 1, 1], f * 2 + (x > 0) + 9); } } }
  }
}

export async function preload(w) { ({ LOOKS = {}, MIX = null, EXTRA = {} } = inBeirut(w) ? await import('./places/beirut.js').catch(() => ({})) : {}); facadeMaterials(); }

/** For one square of the wide city: add(building, groundHeight) and then meshes(). */
export function tileBuilder(w) {
  const B = new Builder(w), [solid, iron] = facadeMaterials();
  return {
    add(b, y) { const T = B.tile(...b.pts[0]), all = [T.base, T.fine, T.iron], from = all.map((q) => { q.pack(); return q.packed.length; }); B.building(b); all.forEach((q, n) => { q.pack(); for (const part of q.packed.slice(from[n])) for (let i = 1; i < part[0].length; i += 3) part[0][i] += y; }); },
    *meshes() {
      for (const q of B.big.values()) if (!q.empty) { const m = q.mesh(solid); m.castShadow = m.receiveShadow = true; yield m; }
      for (const t of B.tiles.values()) { if (t.fine.empty && t.iron.empty) continue; const near = new THREE.Group(); if (!t.fine.empty) { const m = t.fine.mesh(solid); m.receiveShadow = true; near.add(m); } if (!t.iron.empty) { const m = t.iron.mesh(iron); m.receiveShadow = true; near.add(m); } const lod = new THREE.LOD(); lod.position.set(t.x, 0, t.z); near.position.set(-t.x, 0, -t.z); lod.addLevel(near, 0); lod.addLevel(new THREE.Object3D(), FAR); yield lod; }
    },
  };
}

export function buildFacades(scene, w) {
  const B = new Builder(w), [solid, iron] = facadeMaterials();
  for (const b of [...w.buildings.filter((q) => !q.hidden), ...w.parts].filter((q) => !q.custom && !q.host?.custom)) B.building(b);
  if (inBeirut(w)) arcadeShops(B, w);
  for (const t of w.wide ? [] : EXTRA.skyline || []) { // tall towers beyond the edge of the map, seen from the streets
    const [x, z] = w.toLocal(t.lat, t.lon), k = t.width / 2, id = 9e8 + Math.round(t.height); LOOKS[id] = { ...t, floors: Math.round(t.height / 3.4) };
    B.building({ id, pts: [[x - k, z - k], [x + k, z - k], [x + k, z + k], [x - k, z + k]], holes: [], area: t.width ** 2, h: t.height, minH: 0, kind: 'yes', name: '', parts: [], roof: { shape: 'flat', rise: 0 } });
  }
  for (const q of B.big.values()) if (!q.empty) { const m = q.mesh(solid); m.castShadow = m.receiveShadow = true; scene.add(m); }
  for (const t of B.tiles.values()) {
    if (t.fine.empty && t.iron.empty) continue;
    const near = new THREE.Group(); if (!t.fine.empty) { const m = t.fine.mesh(solid); m.receiveShadow = true; near.add(m); } if (!t.iron.empty) { const m = t.iron.mesh(iron); m.receiveShadow = true; near.add(m); }
    const lod = new THREE.LOD(); lod.position.set(t.x, 0, t.z); near.position.set(-t.x, 0, -t.z); lod.addLevel(near, 0); lod.addLevel(new THREE.Object3D(), FAR); scene.add(lod);
  }
}
