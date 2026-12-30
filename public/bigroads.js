// What makes a big road look like one: parapets and railings on bridges, central barriers, planted medians, tall lamp masts,
// overhead signs and tunnel mouths. All of it comes from map tags, for any city. The port strip at the end is Beirut only.
// Everything stands between or beside the carriageways, never on them, so the road graph and the traffic are not affected.
import * as THREE from 'three';
import { hash, inRing, WallGrid, WORLD_R } from './world.js';
import { Mesher } from './kit.js';
import { furniture, treeModels, foliageMaterial } from './props-models.js';
import { asset, handOver, once } from './device.js';
import { texture } from './grab.js';
import { pictures } from './pictures.js';

const MAJOR = /^(motorway|trunk|primary|secondary)$/, FAST = /^(motorway|trunk)(_link)?$/, STEP = 2;
const lin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const CONCRETE = lin('#a3a29e'), PALE = lin('#b8b6b0'), DARK = lin('#6f6c66'), STEEL = lin('#9ba0a2'), SOIL = lin('#6b4a35'), BLACK = lin('#0b0b0c'), LAMP = lin('#e9e6d8');

let leaves = null;
export const preload = once(async () => {
  const l = pictures(), get = (n) => texture(l, new URL(asset('./assets/props/' + n), import.meta.url).href);
  const [map, alpha] = await Promise.all([get('foliage.webp'), get('foliage-alpha.webp')]);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = alpha.anisotropy = 4; leaves = { map: handOver(map), alpha: handOver(alpha) };
});

// ---------- geometry ----------
/** Sweeps a convex outline [[across, up], ...] along a ground path. `across` is metres to the right of the direction of travel; `rise(i)` scales heights above 0. */
function sweep(m, path, outline, col, rise = null, caps = true) {
  const n = path.length; if (n < 2) return;
  const cq = outline.reduce((a, p) => a + p[0], 0) / outline.length, cy = outline.reduce((a, p) => a + p[1], 0) / outline.length;
  const dir = (a, b) => { const x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
  const side = path.map((p, i) => { const d = dir(path[Math.max(0, i - 1)], path[Math.min(n - 1, i + 1)]); return [-d[1], d[0]]; });
  const at = (i, k) => { const [q, y] = outline[k], s = side[i]; return [path[i][0] + s[0] * q, rise && y > 0 ? y * rise(i) : y, path[i][1] + s[1] * q]; };
  let run = 0;
  for (let i = 1; i < n; i++) {
    const L = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]), s = side[i], u0 = run / 4, u1 = (run += L) / 4;
    for (let k = 0; k < outline.length; k++) {
      const j = (k + 1) % outline.length, [q0, y0] = outline[k], [q1, y1] = outline[j]; let nq = y1 - y0, ny = q0 - q1; const l = Math.hypot(nq, ny) || 1; nq /= l; ny /= l;
      if (((q0 + q1) / 2 - cq) * nq + ((y0 + y1) / 2 - cy) * ny < 0) { nq = -nq; ny = -ny; }
      if (ny < -0.99 && y0 < 0.05) continue; // underside on the ground
      const N = [s[0] * nq, ny, s[1] * nq], a = at(i - 1, k), b = at(i, k), c = at(i, j), d = at(i - 1, j), v0 = (y0 + q0) / 4, v1 = v0 + l / 4;
      m.tri(a, b, c, N, col, [u0, v0, u1, v0, u1, v1]); m.tri(a, c, d, N, col, [u0, v0, u1, v1, u0, v1]);
    }
  }
  if (caps) for (const [i, sgn] of [[0, 1], [n - 1, -1]]) { const s = side[i], N = [-s[1] * sgn, 0, s[0] * sgn]; for (let k = 2; k < outline.length; k++) m.tri(at(i, 0), at(i, k - 1), at(i, k), N, col); }
}
const slab = (q0, q1, y0, y1) => [[q0, y0], [q1, y0], [q1, y1], [q0, y1]];
/** Upright box with its long side along `a`. */
const post = (m, x, z, dx, dz, len, wid, y0, y1, col) => sweep(m, [[x - dx * len / 2, z - dz * len / 2], [x + dx * len / 2, z + dz * len / 2]], slab(-wid / 2, wid / 2, y0, y1), col);
const JERSEY = [[-0.3, -0.13], [0.3, -0.13], [0.3, 0.08], [0.12, 0.34], [0.08, 0.9], [-0.08, 0.9], [-0.12, 0.34], [-0.3, 0.08]];

function concreteTexture() {
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.fillStyle = '#e4e4e4'; x.fillRect(0, 0, n, n); let s = 3; const r = () => hash(++s);
  for (let i = 0; i < 260; i++) { const X = r() * n, Y = r() * n, R = 12 + r() * 70, v = r() < 0.5 ? 255 : 90; for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { const g = x.createRadialGradient(X + ox, Y + oy, 0, X + ox, Y + oy, R); g.addColorStop(0, `rgba(${v},${v},${v * 0.95 | 0},.09)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); x.fillStyle = g; x.fillRect(X + ox - R, Y + oy - R, 2 * R, 2 * R); } }
  for (let i = 0; i < 90; i++) { const X = r() * n, Y = r() * n, h = 20 + r() * 90; x.fillStyle = `rgba(50,45,38,${0.04 + r() * 0.12})`; x.fillRect(X, Y, 1 + r() * 4, h); x.fillRect(X, Y - n, 1 + r() * 4, h); }
  for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '30,28,25' : '255,255,255'},${r() * 0.16})`; x.fillRect(r() * n, r() * n, 1.5, 1.5); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

// ---------- overhead signs ----------
/** White boards with black Arabic and Latin lettering, five to a texture column. */
class Boards {
  constructor() { this.c = document.createElement('canvas'); this.c.width = 2048; this.c.height = 1280; this.x = this.c.getContext('2d'); this.x.fillStyle = '#e9e9e4'; this.x.fillRect(0, 0, 2048, 1280); this.keys = []; }
  /** cells: [[arabic, latin, arrow angle in degrees or null], ...] shown side by side. Returns [u0, v0, u1, v1], or null when the sheet is full. */
  add(cells, blue) {
    const key = JSON.stringify(cells); let i = this.keys.indexOf(key); if (i < 0) { if (this.keys.length === 10) return null; i = this.keys.push(key) - 1; this.draw(i, cells, blue); }
    const X = (i % 2) / 2, Y = (i >> 1) / 5; return [X, 1 - Y - 0.2, X + 0.5, 1 - Y];
  }
  draw(i, cells, blue) {
    const x = this.x, W = 1024, H = 256, w = W / cells.length; x.save(); x.translate((i % 2) * W, (i >> 1) * H);
    x.fillStyle = blue ? '#0d4d8c' : '#eceae3'; x.fillRect(0, 0, W, H); const ink = blue ? '#fff' : '#17181a'; x.strokeStyle = ink; x.lineWidth = 5; x.strokeRect(8, 8, W - 16, H - 16); x.textAlign = 'center'; x.fillStyle = ink;
    cells.forEach(([ar, la, arrow], k) => {
      const cx = w * (k + 0.5); if (k) x.fillRect(w * k - 2, 8, 4, H - 16);
      const fit = (t, size, f, y) => { x.font = f(size); const tw = x.measureText(t).width; if (tw > w - 60) x.font = f(size * (w - 60) / tw); x.fillText(t, cx, y); };
      if (ar) fit(ar, 78, (s) => `700 ${s}px "Geeza Pro", "Noto Sans Arabic", Tahoma, sans-serif`, 88); if (la) fit(la, 54, (s) => `600 ${s}px "Helvetica Neue", Arial, sans-serif`, ar ? 156 : 120);
      if (arrow !== null) { x.save(); x.translate(cx, 206); x.rotate(arrow * Math.PI / 180); x.beginPath(); for (const p of [[0, -32], [24, -4], [8, -4], [8, 30], [-8, 30], [-8, -4], [-24, -4]]) x.lineTo(...p); x.fill(); x.restore(); }
    });
    x.fillStyle = 'rgba(70,60,45,.07)'; for (let q = 0; q < 26; q++) x.fillRect(hash(i * 40 + q) * W, 0, 2 + hash(q) * 9, H * (0.3 + hash(q + 9) * 0.7)); x.restore();
  }
  mesh(m) { const t = new THREE.CanvasTexture(this.c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const o = m.mesh(new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 })); o.receiveShadow = true; return o; }
}
const inBeirut = (w) => Math.hypot(...w.toLocal(33.8953, 35.5060)) < 2500;
function signFor(w, r, dx, dz) {
  if (!inBeirut(w)) return [[/[\u0600-\u06ff]/.test(r.name) ? r.name : '', r.latin || (/[\u0600-\u06ff]/.test(r.name) ? '' : r.name), 0]];
  if (Math.abs(dx) > Math.abs(dz)) return dx > 0 ? [['الأشرفية', 'Achrafieh', 0], ['طرابلس', 'Tripoli', 45]] : [['المطار', 'Airport', -45], ['الحمرا', 'Hamra', 0]];
  return dz < 0 ? [['وسط بيروت', 'Centre Ville', 0], ['المرفأ', 'Port', 45]] : [['المتحف', 'Musée', 0], ['المطار', 'Airport', 0]];
}

// ---------- main ----------
export function buildBigRoads(scene, w) {
  const group = new THREE.Group(); group.name = 'bigroads'; scene.add(group);
  const drive = w.roads.filter((r) => r.drivable), idx = new WallGrid(), feet = new WallGrid();
  for (const r of w.roads) for (let i = 1; i < r.pts.length; i++) (r.drivable ? idx : feet).add(r.pts[i - 1], r.pts[i], r.width / 2, r);
  const far = (s, x, z) => { const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - s.ax - dx * t, z - s.az - dz * t); };
  /** Metres to the nearest carriageway edge, negative on a road. */
  const clear = (x, z, skip) => { let d = 13; for (const s of idx.near(x - 13, z - 13, x + 13, z + 13)) if (!skip?.(s.owner)) d = Math.min(d, far(s, x, z) - s.h); return d; };
  const footway = (x, z) => { for (const s of feet.near(x - 3, z - 3, x + 3, z + 3)) if (far(s, x, z) < s.h + 0.6) return true; return false; };
  /** Is a road that crosses this direction (not one alongside) within `d` metres? Barriers stop there, also where a bridge passes over it. */
  const crossed = (x, z, dx, dz, d) => { for (const s of idx.near(x - d - 8, z - d - 8, x + d + 8, z + d + 8)) { const sx = s.bx - s.ax, sz = s.bz - s.az, L = Math.hypot(sx, sz) || 1; if (Math.abs(sx * dz - sz * dx) / L > 0.5 && far(s, x, z) < s.h + d) return true; } return false; };
  const solidAt = (x, z, r) => !!w.walls.resolve(x, z, r).hit || w.buildings.some((b) => b.minH < 3 && Math.abs(b.pts[0][0] - x) < 90 && Math.abs(b.pts[0][1] - z) < 90 && inRing(x, z, b.pts));
  const inR = (x, z, more = 45) => Math.hypot(x, z) < WORLD_R + more;

  const tiles = new Map(), T = (x, z) => { const k = Math.floor(x / 600 + 0.5) + ',' + Math.floor(z / 600 + 0.5); if (!tiles.has(k)) tiles.set(k, new Mesher()); return tiles.get(k); };
  const boards = new Boards(), boardMesh = new Mesher(), walls = [], keep = []; // `keep`: areas that other props must leave alone while they are being placed
  const wall = (a, b, h) => walls.push([a, b, h]);
  const masts = [], hedges = [], trees = [], count = { parapet: 0, jersey: 0, hedge: 0, gantries: 0, portals: 0 };
  /** Points every STEP metres along a road: [x, z, dx, dz, metres from its start]. */
  const samples = (pts) => { const out = []; let run = 0; for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az); if (L < 0.05) continue; const dx = (bx - ax) / L, dz = (bz - az) / L, n = Math.max(1, Math.round(L / STEP)); for (let k = i === 1 ? 0 : 1; k <= n; k++) out.push([ax + dx * L * k / n, az + dz * L * k / n, dx, dz, run + L * k / n]); run += L; } return out; };
  const runs = (list, least, f) => { let cur = []; const end = () => { if (cur.length >= least) for (let i = 0; i < cur.length - 1; i += 24) f(cur.slice(i, i + 25)); cur = []; }; for (const q of list) if (q) cur.push(q); else end(); end(); };

  // Central strips: for each half of a divided road, look left (right for left-hand traffic) for the half that runs the other way.
  const pairOf = (r, x, z, dx, dz) => {
    let best = null;
    for (const lr of [1, -1]) {
      const lx = dz * lr, lz = -dx * lr;
      for (const s of idx.near(x - 34, z - 34, x + 34, z + 34)) {
        const o = s.owner; if (o === r || !o.oneway || !MAJOR.test(o.kind)) continue;
        const sx = s.bx - s.ax, sz = s.bz - s.az, L = Math.hypot(sx, sz) || 1; if ((sx * dx + sz * dz) / L > -0.86) continue;
        const den = lx * sz - lz * sx; if (Math.abs(den) < 1e-6) continue;
        const t = ((s.ax - x) * sz - (s.az - z) * sx) / den, u = ((s.ax - x) * lz - (s.az - z) * lx) / den; if (t < 1 || t > 34 || u < -0.001 || u > 1.001) continue;
        const gap = t - r.width / 2 - o.width / 2; if (gap < 20 && (!best || t < best.t)) best = { o, t, gap, lr, x: x + lx * (r.width / 2 + gap / 2), z: z + lz * (r.width / 2 + gap / 2) };
      }
    }
    return best;
  };
  const armsAt = new Map(); for (const r of drive) if (r.kind !== 'service') r.ids.forEach((id, i) => { const q = armsAt.get(id) || { p: r.pts[i], n: 0 }; q.n += (i > 0) + (i < r.pts.length - 1); armsAt.set(id, q); });
  const crossings = [...armsAt.values()].filter((q) => q.p && q.n > 2).map((q) => q.p), atJunction = (x, z, d) => crossings.some((p) => Math.hypot(p[0] - x, p[1] - z) < d);
  const stops = w.places.map((p) => w.graph.nodes[p.node]), opening = (x, z) => stops.some((n) => Math.hypot(n.x - x, n.z - z) < 13); // a gap in the median to turn round at every destination
  for (const r of drive) if (r.oneway && MAJOR.test(r.kind)) {
    const barrier = [], green = [];
    for (const [x, z, dx, dz, at] of samples(r.pts)) {
      const p = inR(x, z) ? pairOf(r, x, z, dx, dz) : null;
      if (!p || p.gap < 0.75 || opening(p.x, p.z) || crossed(p.x, p.z, dx, dz, 6) || r.id > p.o.id) { barrier.push(null); green.push(null); continue; }
      const c = clear(p.x, p.z), ok = c > p.gap / 2 - 0.7 && c > 0.34 && !footway(p.x, p.z) && !solidAt(p.x, p.z, 0.35), hard = p.gap < 1 || r.bridge || p.o.bridge || r.kind === 'motorway';
      barrier.push(ok && hard ? [p.x, p.z] : null); green.push(ok && !hard && c > 0.46 ? [p.x, p.z, Math.min(2.6, Math.max(0.6, c * 2 - (c > 1.3 ? 1.1 : 0.5))), dx, dz, at] : null);
    }
    runs(barrier, 3, (q) => { sweep(T(...q[0]), q, JERSEY, CONCRETE); count.jersey += q.length * STEP; for (let i = 0; i < q.length - 1; i += 2) wall(q[i], q[Math.min(i + 2, q.length - 1)], 0.9); });
    runs(green, 4, (q) => {
      const m = T(...q[0]), wd = Math.min(...q.map((p) => p[2])); sweep(m, q, slab(-wd / 2, wd / 2, -0.13, 0.09), SOIL); for (const s of [1, -1]) sweep(m, q, slab(s * wd / 2, s * (wd / 2 + 0.16), -0.13, 0.17), PALE);
      for (let i = 0; i < q.length - 1; i += 2) { const b = q[Math.min(i + 2, q.length - 1)]; wall(q[i], b, 1); }
      q.forEach(([x, z, , dx, dz, at], i) => {
        const id = Math.abs(Math.round(x * 7 + z * 13)), clump = hash(r.id % 9973 + Math.floor(at / 17)); if (i === q.length - 1) return;
        if (Math.floor(at / 12) !== Math.floor((at - STEP) / 12) && hash(id + 4) < (inBeirut(w) ? 0.1 : 0.5) && !atJunction(x, z, 20)) trees.push({ x, z, a: hash(id) * 6.28, s: 0.78 + hash(id + 1) * 0.35, sy: 0.75 + hash(id + 2) * 0.35, k: hash(id + 3) < 0.6 ? 0 : 1, y: 0 });
        if (clump > 0.12) for (const o of [0.5, 1.5]) hedges.push({ x: x + dx * o, z: z + dz * o, y: 0.02, a: Math.atan2(-dz, dx) + (hash(id + o * 4) - 0.5) * 0.15, s: 1.12, sy: 0.52 + hash(id + 8 + o * 2) * 0.12, sz: Math.max(0.85, wd * 0.8) * (0.9 + hash(id + 5) * 0.2) });
        else if (hash(id + 6) < 0.45) hedges.push({ x, z, y: 0, a: hash(id) * 6, s: 1.25, sy: 0.55 + hash(id + 7) * 0.2, sz: 1.5 });
        if (hash(id + 11) < 0.93) count.hedge += STEP;
      });
    });
    // one tall mast every 36 m in the strip; four heads over the two halves
    let next = 12; const mast = (list) => { let run = 0; for (const q of list) { run += STEP; if (q && run > next) { if (masts.every((m) => Math.hypot(m.x - q[0], m.z - q[1]) > 28)) { const s = samples(r.pts).reduce((a, b) => (Math.hypot(b[0] - q[0], b[1] - q[1]) < Math.hypot(a[0] - q[0], a[1] - q[1]) ? b : a)); masts.push({ x: q[0], z: q[1], y: 0, a: Math.atan2(-s[3], s[2]) }); } next = run + 36; } } };
    if (/^(motorway|trunk|primary)$/.test(r.kind)) { mast(barrier); next = 12; mast(green); }
  }

  // Parapets: a kerb walk, a concrete upstand and three steel rails, along the outside of bridges and fast roads.
  for (const r of drive) if (r.bridge || /^motorway/.test(r.kind)) for (const side of [1, -1]) {
    const S = samples(r.pts), OUT = r.width / 2 + 2.15;
    const list = S.map(([x, z, dx, dz]) => { const px = x - dz * side * OUT, pz = z + dx * side * OUT; if (!inR(x, z) || clear(px, pz) < 0.55 || clear(px, pz) > 2.6 || footway(px, pz) || solidAt(px, pz, 0.45)) return null; const p = pairOf(r, x, z, dx, dz); if (p && p.lr === -side && p.gap < 12) return null; return [px, pz]; });
    runs(list, 4, (q) => {
      const m = T(...q[0]), o = side; count.parapet += q.length * STEP; sweep(m, q, slab(-0.2, 0.2, -0.05, 0.42), PALE);
      const thin = q.filter((_, i) => i % 3 === 0 || i === q.length - 1); for (const y of [0.62, 0.86, 1.1]) sweep(m, thin, slab(-0.05, 0.05, y - 0.055, y + 0.055), STEEL, null, false);
      for (let i = 0; i < q.length; i++) { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; post(m, q[i][0] - dz * 0.02 * o, q[i][1] + dx * 0.02 * o, dx, dz, 0.09, 0.14, 0.4, 1.16, STEEL); }
      for (let i = 0; i < q.length - 1; i += 2) wall(q[i], q[Math.min(i + 2, q.length - 1)], 1.15);
    });
    if (!r.oneway || r.bridge) for (let i = 9; i < S.length; i += 19) { const [x, z, dx, dz] = S[i], px = x - dz * side * (r.width / 2 + 0.5), pz = z + dx * side * (r.width / 2 + 0.5); if (list[i] && side === 1 && masts.every((m) => Math.hypot(m.x - px, m.z - pz) > 24)) masts.push({ x: px, z: pz, y: 0, a: Math.atan2(-dz, dx) }); }
    for (const q of S) if (q[4] % 6 < STEP) { const px = q[0] - q[3] * side * (r.width / 2 + 0.75), pz = q[1] + q[2] * side * (r.width / 2 + 0.75); keep.push([[px, pz], [px + 0.1, pz + 0.1]]); }
  }

  // Slivers between two carriageways are too thin for the usual row of street trees, and big crossings are kept open.
  for (const r of drive) if (MAJOR.test(r.kind)) for (const [x, z, dx, dz] of samples(r.pts)) for (const s of [1, -1]) { const q = r.width / 2 + 0.68, px = x - dz * s * q, pz = z + dx * s * q, c = clear(px, pz); if ((c > 0.2 && c < 0.62) || (/^(primary|trunk)$/.test(r.kind) && atJunction(x, z, 20))) keep.push([[px, pz], [px + 0.1, pz]]); }

  // Rows of loose concrete blocks along the kerb, as in the photos of these streets.
  const blocks = [], blockWalls = [];
  if (inBeirut(w)) {
    const seen = [[33.89709, 35.50333], [33.89517, 35.50168], [33.89603, 35.50224]].map((p) => w.toLocal(...p)), S = new Map(drive.filter((r) => r.width >= 7 && r.kind !== 'service').map((r) => [r, samples(r.pts)]));
    const on = (r, p, d) => S.get(r).some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < d);
    for (const p of seen) for (const [r, list] of S) if (on(r, p, 9) || (r.name && Math.hypot(r.pts[0][0] - p[0], r.pts[0][1] - p[1]) < 260 && [...S.keys()].some((o) => o.name === r.name && on(o, p, 9)))) for (const side of [1, -1]) {
      let last = null; for (const [x, z, dx, dz, at] of list) for (const o of [0, 1]) {
        const X = x + dx * o, Z = z + dz * o; if (last !== null && at + o - last < 2.7 || Math.floor((at + o) / 31) % 4 === 3) continue; // now and then a gap to walk through
        const q = r.width / 2 - 0.3, px = X - dz * side * q, pz = Z + dx * side * q, k = r.width / 2 + 1; if (Math.hypot(px - p[0], pz - p[1]) > 230 || atJunction(X, Z, 11) || opening(X, Z) || clear(X - dz * side * k, Z + dx * side * k) < 0.8 || footway(px, pz) || solidAt(px, pz, 0.5) || blocks.some((b) => Math.hypot(b.x - px, b.z - pz) < 2.4)) continue;
        const id = Math.abs(Math.round(px * 17 + pz * 29)), a = Math.atan2(-dz, dx) + (hash(id) - 0.5) * 0.16; last = at + o;
        blocks.push({ x: px, z: pz, a, s: 0.94 + hash(id + 1) * 0.12, c: [0xffffff, 0xe6e4df, 0xd4d2cd][Math.floor(hash(id + 2) * 3)] });
        blockWalls.push([[px - Math.cos(a) * 0.8, pz + Math.sin(a) * 0.8], [px + Math.cos(a) * 0.8, pz - Math.sin(a) * 0.8], 0.8]); const e = r.width / 2 - 0.72; keep.push([[X - dz * side * e, Z + dx * side * e], [X - dz * side * e + 0.1, Z + dx * side * e]]);
      }
    }
  }

  // Overhead signs.
  const gantries = [];
  const gantry = (r, x, z, dx, dz) => {
    const text = signFor(w, r, dx, dz); if (!text.some((c) => c[0] || c[1])) return false; // unnamed road
    const ends = [1, -1].map((s) => { const q = r.width / 2 + 0.75, px = x - dz * s * q, pz = z + dx * s * q; return { s, px, pz, ok: clear(px, pz) > 0.3 && !solidAt(px, pz, 0.5) && !footway(px, pz) }; }), good = ends.filter((e) => e.ok); if (!good.length) return false;
    const cell = boards.add(text, !inBeirut(w)); if (!cell) return false;
    const m = T(x, z), rx = -dz, rz = dx, h = r.width / 2, W = Math.min(r.width - 0.6, 9.5), H = W / 4, Y = 5.9;
    for (const e of good) { post(m, e.px, e.pz, dx, dz, 0.42, 0.34, -0.12, Y + H * 0.7, STEEL); post(m, e.px, e.pz, dx, dz, 0.9, 0.8, -0.12, 0.35, CONCRETE); wall([e.px - 0.2, e.pz], [e.px + 0.2, e.pz], 3); }
    const s0 = good[0].s, span = good.length > 1 ? [-(h + 0.75), h + 0.75] : [s0 * (h + 0.75), s0 * (h + 0.75) - s0 * (h + 0.75 + W / 2)].sort((a, b) => a - b), A = [x + rx * span[0], z + rz * span[0]], B = [x + rx * span[1], z + rz * span[1]];
    for (const [y, o] of [[Y + H * 0.22, 0.14], [Y + H * 0.7, 0.14]]) sweep(m, [[A[0] + dx * o, A[1] + dz * o], [B[0] + dx * o, B[1] + dz * o]], slab(-0.11, 0.11, y - 0.14, y + 0.14), STEEL);
    const [u0, v0, u1, v1] = cell, f = -0.12, P = (q, y) => [x + rx * q + dx * f, y, z + rz * q + dz * f], N = [-dx, 0, -dz], q = W / 2;
    post(m, x + dx * 0, z + dz * 0, rx, rz, W, 0.16, Y, Y + H, STEEL); // panel body, its back is bare metal
    boardMesh.tri(P(-q, Y), P(q, Y), P(q, Y + H), N, [1, 1, 1], [u0, v0, u1, v0, u1, v1]); boardMesh.tri(P(-q, Y), P(q, Y + H), P(-q, Y + H), N, [1, 1, 1], [u0, v0, u1, v1, u0, v1]);
    gantries.push([x, z, dx, dz]); count.gantries++; return true;
  };
  for (const t of w.tunnels || []) for (const r of drive) if (r.oneway && r.width > 7.2 && Math.hypot(r.pts.at(-1)[0] - t.pts[0][0], r.pts.at(-1)[1] - t.pts[0][1]) < 0.6) { // always one before a tunnel
    const S = samples(r.pts), end = S.at(-1)[4]; for (const back of [26, 32, 20, 40]) { const q = S.findLast((p) => p[4] <= end - back); if (q && gantry(r, ...q)) break; }
  }
  for (const r of drive) if (r.oneway && /^(motorway|trunk)$/.test(r.kind) && r.width > 7.5) for (const [x, z, dx, dz, at] of samples(r.pts)) {
    if (at < 14 || !inR(x, z, 20) || gantries.some((g) => Math.hypot(g[0] - x, g[1] - z) < 175 && g[2] * dx + g[3] * dz > 0.3 || Math.hypot(g[0] - x, g[1] - z) < 30)) continue;
    gantry(r, x, z, dx, dz);
  }

  // Tunnel mouths: where a mapped tunnel leaves a road. The tunnel itself is closed off just inside.
  for (const t of w.tunnels || []) for (const rev of [false, true]) {
    const P = rev ? t.pts.slice().reverse() : t.pts, [x, z] = P[0]; if (!inR(x, z, 70) || t.width < 5) continue;
    const from = drive.find((r) => [r.pts[0], r.pts.at(-1)].some((p) => Math.hypot(p[0] - x, p[1] - z) < 0.6)); if (!from) continue;
    const e = samples(P).find((q) => q[4] >= 5) || samples(P).at(-1), l = Math.hypot(e[0] - x, e[1] - z) || 1, dx = (e[0] - x) / l, dz = (e[1] - z) / l, rx = -dz, rz = dx, wide = t.width / 2 + 0.5, slim = Math.min(wide, from.width / 2 + 0.4), own = (o) => o === from || [o.pts[0], o.pts.at(-1)].some((p) => Math.hypot(p[0] - x, p[1] - z) < 0.6);
    let h = wide, off = 0, deep = 0; const at = (q, s) => [x + rx * (q + off) + dx * s, z + rz * (q + off) + dz * s];
    for ([h, off] of [[wide, 0], [slim, 0], ...[1, -1, 2, -2, 3, -3].map((o) => [slim, o])]) { // make room beside a neighbouring street if need be
      deep = 0; while (deep < 12 && [-h - 0.6, 0, h + 0.6].every((q) => clear(...at(q, deep + 1), own) > 0.3 && !solidAt(...at(q, deep + 1), 0.3))) deep++;
      if (deep >= 6) break;
    }
    if (deep < 3.5) continue; count.portals++;
    const m = T(x, z), top = 4.9, line = (q, a, b) => [at(q, a), at(q, b)];
    for (const s of [1, -1]) { sweep(m, line(s * (h + 0.35), 0.4, deep), slab(-0.35, 0.35, -0.12, top), CONCRETE); wall(at(s * (h + 0.35), 0.4), at(s * (h + 0.35), deep), top); }
    sweep(m, line(0, 0.4, deep), slab(-h - 0.7, h + 0.7, top, top + 1.0), PALE); sweep(m, line(0, 0.15, 0.5), slab(-h - 0.9, h + 0.9, top - 0.1, top + 1.25), PALE); // roof and the beam over the mouth
    sweep(m, line(0, 0.5, deep), slab(-h, h, -0.05, 0.012), DARK); sweep(m, line(0, deep - 0.4, deep), slab(-h, h, 0, top), BLACK); sweep(m, line(0, deep, deep + 0.2), slab(-h - 0.7, h + 0.7, -0.12, top + 1), CONCRETE); wall(at(-h - 0.7, deep + 0.2), at(h + 0.7, deep + 0.2), top); wall(at(-h, 3), at(h, 3), 3);
    for (const s of [1, -1]) { sweep(m, line(s * (h - 0.03), 1.6, deep - 0.4), slab(-0.03, 0.03, 0, top), BLACK); for (let k = 1; k < deep - 1; k += 1.6) { const c = at(s * (h - 0.5), k); post(m, ...c, dx, dz, 0.9, 0.16, top - 0.35, top - 0.25, lin('#ffb14a')); } }
    sweep(m, line(0, 1.6, deep - 0.4), slab(-h, h, top - 0.06, top - 0.02), BLACK);
    for (const s of [1, -1]) { // retaining walls beside the approach, lower the further out
      const S = []; for (let k = 0; k <= 13; k++) { const back = -k * 2.5 + 0.4, c = at(s * (h + 0.35), back); if (clear(...c) < 0.05 || solidAt(...c, 0.3)) break; S.push(c); }
      if (S.length > 2) { sweep(m, S, slab(-0.25, 0.25, -0.12, 1), CONCRETE, (i) => 3.9 - i * 0.24); for (let i = 1; i < S.length; i++) wall(S[i - 1], S[i], 1.6); }
      for (let k = 0; k < S.length * 2.5; k += 1.1) { const c = at(s * (h + 1.6), 0.4 - k), id = Math.abs(Math.round(c[0] * 9 + c[1] * 17)); if (clear(...c) < 1.2 || footway(...c) || solidAt(...c, 0.6)) continue; hedges.push({ x: c[0], z: c[1], y: 0, a: Math.atan2(-dz, dx), s: 1.2, sy: 0.8 + hash(id) * 0.3, sz: 1.5 }); const f = at(s * (h + 3.4), 0.4 - k); if (Math.floor(k / 6) !== Math.floor((k - 1.1) / 6) && clear(...f) > 2 && !footway(...f) && !solidAt(...f, 1)) trees.push({ x: f[0], z: f[1], a: hash(id) * 6.28, s: 1.05, sy: 1 + hash(id + 2) * 0.3, k: 1, y: 0 }); }
    }
    for (let q = -h - 0.4; q <= h + 0.4; q += 1.05) { const c = at(q, deep + 0.45), id = Math.abs(Math.round(c[0] * 9 + c[1] * 17)); if (clear(...at(q, deep + 0.9)) > 0.15) for (const [y, k] of [[0, 0], [1.9, 1], [3.7, 2]]) if (hash(id + k) > k * 0.12) hedges.push({ x: c[0], z: c[1], y, a: Math.atan2(-rz, rx), s: 1.3, sy: 1.15 + hash(id + k + 5) * 0.2, sz: 0.75 }); } // creeper over the closed end
    for (let s = 1; s < deep; s += 1) for (let q = -h; q <= h; q += 1) hedges.push({ x: at(q, s)[0], z: at(q, s)[1], y: top + 0.8, a: Math.atan2(-rz, rx), s: 1.2, sy: 0.55 + hash(Math.round(q * 9 + s * 77)) * 0.3, sz: 1.3 });
  }

  if (inBeirut(w)) portStrip(group, w, { clear, footway, solidAt, wall, idx, T, drive, samples, inR });

  const concrete = new THREE.MeshStandardMaterial({ vertexColors: true, map: concreteTexture(), roughness: 0.86, metalness: 0 });
  for (const m of tiles.values()) { const o = m.mesh(concrete); o.castShadow = o.receiveShadow = true; group.add(o); }
  if (count.gantries) group.add(boards.mesh(boardMesh));

  // Real walls stay. The `keep` marks only hold a place until the other props have been put down.
  const first = !w.bigWalls; w.bigWalls = true;
  for (const m of masts) walls.push([[m.x - 0.15, m.z], [m.x + 0.15, m.z], 4]);
  if (first) for (const [a, b, h] of walls) w.walls.add(a, b, h, { prop: true, pts: [a, b], h, minH: 0, kind: 'barrier' });
  const held = { hold: true }; for (const [a, b] of keep) w.walls.add(a, b, 1, held);
  // No parked cars beside a destination on a one-way street, so there is room to stop and to turn round.
  for (const p of w.places) { const e = w.graph.nodes[p.node]?.adj[0]?.e; if (!e?.road.oneway) continue; const n = w.graph.nodes[p.node], h = e.road.width / 2 + 1, A = w.graph.nodes[e.a], B = w.graph.nodes[e.b], l = Math.hypot(B.x - A.x, B.z - A.z) || 1, dx = (B.x - A.x) / l, dz = (B.z - A.z) / l; for (let k = -14; k <= 14; k += 2) w.walls.add([n.x + dx * k - dz * h, n.z + dz * k + dx * h], [n.x + dx * k + dz * h, n.z + dz * k - dx * h], 1, held); }
  for (const t of trees) w.walls.add([t.x - 0.1, t.z], [t.x + 0.1, t.z], 1, held);
  group.userData.count = Object.assign(count, { masts: masts.length, blocks: blocks.length, hedges: hedges.length, trees: trees.length, walls: walls.length });
  return {
    group,
    plant(field) {
      const G = w.walls; G.segs = G.segs.filter((s) => s.owner !== held); for (const [k, l] of G.map) G.map.set(k, l.filter((s) => s.owner !== held));
      if (first) for (const [a, b, h] of blockWalls) G.add(a, b, h, { prop: true, pts: [a, b], h, minH: 0, kind: 'barrier' });
      if (!field) return;
      for (const k of field.kinds) if (k.lv.length === 2 && k.far === 420 && k.radius === 6 && k.y === 4) for (const t of k.tiles) t.items = t.items.filter((l) => !masts.some((m) => Math.hypot(m.x - l.x, m.z - l.z) < 26)); // ordinary lamps are not needed beside the tall masts
      field.kind([{ geo: blockModel(), mat: concrete, to: 260 }], blocks, { radius: 2, y: 0.5 });
      const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.35 });
      field.kind([{ geo: mastModel(true), mat: metal, to: 110 }, { geo: mastModel(false), mat: metal, to: 700, shadow: false }], masts, { radius: 9, y: 7 });
      if (!leaves) return; const leaf = foliageMaterial(leaves), F = furniture(), models = treeModels();
      field.kind([{ geo: F.hedge, mat: leaf, to: 45 }, { geo: F.hedgeFar, mat: leaf, to: 280, shadow: false }], hedges, { radius: 2 });
      for (const k of [0, 1]) field.kind([{ geo: models[k].near, mat: leaf, to: 45 }, { geo: models[k].mid, mat: leaf, to: 120 }, { geo: models[k].far, mat: leaf, to: 520, shadow: false }], trees.filter((t) => t.k === k), { radius: 4, y: 4 });
    },
  };
}

/** 14 m galvanised mast; arms along local z carry two lamp heads each. */
function mastModel(fine) {
  const m = new Mesher(), H = 14, n = fine ? 10 : 4, ring = (y, r) => Array.from({ length: n + 1 }, (_, i) => [Math.cos(i / n * Math.PI * 2) * r, y, Math.sin(i / n * Math.PI * 2) * r]);
  for (const [y0, r0, y1, r1] of fine ? [[-0.1, 0.24, 1.2, 0.2], [1.2, 0.16, H, 0.075]] : [[-0.1, 0.18, H, 0.09]]) { const a = ring(y0, r0), b = ring(y1, r1); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * Math.PI * 2, N = [Math.cos(t), 0, Math.sin(t)]; m.tri(a[i], a[i + 1], b[i + 1], N, STEEL); m.tri(a[i], b[i + 1], b[i], N, STEEL); } }
  for (const s of [1, -1]) {
    sweep(m, [[0, 0], [0, s * 1.5]], slab(-0.045, 0.045, H - 0.12, H - 0.02), STEEL);
    for (const o of [-0.42, 0.42]) { if (fine) sweep(m, [[0, s * 1.2], [o, s * 1.45]], slab(-0.03, 0.03, H - 0.1, H - 0.04), STEEL); sweep(m, [[o, s * 1.35], [o, s * 2.25]], slab(-0.17, 0.17, H - 0.1, H + 0.05), DARK); if (fine) sweep(m, [[o, s * 1.5], [o, s * 2.15]], slab(-0.13, 0.13, H - 0.13, H - 0.09), LAMP); }
  }
  return m.mesh(null).geometry;
}

/** Precast road block, 1.7 m long, with sloping ends. */
function blockModel() {
  const m = new Mesher(), C = lin('#9b9a96'), L = [[-0.85, 0.85, 0.33, 0], [-0.85, 0.85, 0.33, 0.26], [-0.6, 0.6, 0.12, 0.74]], ring = L.map(([a, b, q, y]) => [[a, y, -q], [b, y, -q], [b, y, q], [a, y, q]]);
  const quad = (a, b, c, d, N) => { m.tri(a, b, c, N, C, [0.1, a[1] / 3, 0.5, b[1] / 3, 0.5, c[1] / 3]); m.tri(a, c, d, N, C, [0.1, a[1] / 3, 0.5, c[1] / 3, 0.1, d[1] / 3]); };
  for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, N = [[0, 0.35 * k, -1], [1, 0.5 * k, 0], [0, 0.35 * k, 1], [-1, 0.5 * k, 0]][i], l = Math.hypot(...N); quad(ring[k][i], ring[k][j], ring[k + 1][j], ring[k + 1][i], N.map((v) => v / l)); }
  quad(...ring[2], [0, 1, 0]); return m.mesh(null).geometry;
}

// ---------- the port strip in Beirut ----------
function blastTexture() { // eight panels: red and white blocks, and an original cedar on white
  const P = 256, c = document.createElement('canvas'); c.width = P * 8; c.height = 512; const x = c.getContext('2d'); let s = 40; const r = () => hash(++s);
  x.fillStyle = '#e6e2d8'; x.fillRect(0, 0, c.width, 512);
  const cedar = (cx, y, k) => { x.fillStyle = '#1f6b3c'; x.fillRect(cx - 5 * k, y + 52 * k, 10 * k, 26 * k); [[20, 0], [36, 17], [50, 35], [62, 53]].forEach(([w, dy]) => { x.beginPath(); x.moveTo(cx - w * k, y + dy * k + 6 * k); for (let i = 0; i <= 8; i++) x.lineTo(cx - w * k + i / 8 * 2 * w * k, y + dy * k + (i % 2 ? 11 : 5) * k); x.quadraticCurveTo(cx + w * 0.4 * k, y + (dy - 9) * k, cx, y + (dy - 13) * k); x.quadraticCurveTo(cx - w * 0.4 * k, y + (dy - 9) * k, cx - w * k, y + dy * k + 6 * k); x.fill(); }); };
  for (let i = 0; i < 8; i++) {
    const X = i * P; x.fillStyle = '#b3202a';
    if (i % 4 === 0) { x.fillRect(X, 70, P, 130); x.fillRect(X, 330, P, 130); } else if (i % 4 === 2) x.fillRect(X, 200, P, 130); else if (i === 1 || i === 5) cedar(X + P / 2, 190, 1.35);
    x.fillStyle = 'rgba(40,36,30,.5)'; x.fillRect(X, 0, 3, 512); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(X + 3, 0, 3, 512);
    x.fillStyle = 'rgba(60,55,48,.8)'; for (const q of [0.25, 0.75]) x.fillRect(X + P * q - 6, 36, 12, 12);
  }
  for (let i = 0; i < 620; i++) { x.fillStyle = `rgba(${r() < 0.3 ? '226,222,210' : '70,58,44'},${r() * 0.2})`; x.fillRect(r() * c.width, r() < 0.5 ? 0 : r() * 400, 2 + r() * 8, 30 + r() * 180); }
  const g = x.createLinearGradient(0, 380, 0, 512); g.addColorStop(0, 'rgba(95,78,58,0)'); g.addColorStop(1, 'rgba(95,78,58,.5)'); x.fillStyle = g; x.fillRect(0, 380, c.width, 132);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

function portStrip(group, w, { clear, footway, solidAt, wall, drive, samples, T }) {
  // Blast wall north of the sea road, from the old port gate to the first basin.
  const [x0] = w.toLocal(33.9, 35.5066), [x1] = w.toLocal(33.9, 35.50955), m = new Mesher(), W = [1, 1, 1], H = 3; let n = 0;
  for (const r of drive) if (r.kind === 'trunk' && r.oneway && r.pts.at(-1)[0] < r.pts[0][0]) {
    let last = null; const low = [];
    for (const [x, z, dx, dz] of samples(r.pts)) {
      const q = r.width / 2 + 5, px = x - dz * q, pz = z + dx * q, ok = px > x0 && px < x1 && clear(px, pz) > 3 && !footway(px, pz) && !solidAt(px, pz, 0.6);
      if (px >= x1 && px < x1 + 260 && clear(px, pz) > 1.5 && !footway(px, pz) && !solidAt(px, pz, 0.6)) low.push([px, pz]); else low.push(null);
      if (!ok) { last = null; continue; } if (!last) { last = [px, pz]; continue; }
      const L = Math.hypot(px - last[0], pz - last[1]); if (L < 1.45) continue;
      const a = last, b = [px, pz], ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, u0 = n / 8, u1 = ++n / 8, g = 0.02; last = b;
      for (const [o, N] of [[-0.12, [uz, 0, -ux]], [0.12, [-uz, 0, ux]]]) { const A = [a[0] + ux * g - uz * o, a[1] + uz * g + ux * o], B = [b[0] - ux * g - uz * o, b[1] - uz * g + ux * o]; m.tri([A[0], 0, A[1]], [B[0], 0, B[1]], [B[0], H, B[1]], N, W, [u0, 0, u1, 0, u1, 1]); m.tri([A[0], 0, A[1]], [B[0], H, B[1]], [A[0], H, A[1]], N, W, [u0, 0, u1, 1, u0, 1]); }
      sweep(T(...a), [a, b], slab(-0.13, 0.13, H - 0.02, H + 0.02), PALE); sweep(T(...a), [a, b], [[-0.55, -0.02], [0.55, -0.02], [0.13, 0.4], [-0.13, 0.4]], PALE); wall(a, b, H);
    }
    // further east only grey road barriers and an open fence, with the port yard behind
    for (let i = 1; i < low.length; i++) { const a = low[i - 1], b = low[i]; if (!a || !b) continue; const M = T(...a), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, off = (p) => [p[0] - dz * 0.9, p[1] + dx * 0.9]; if (i % 9) sweep(M, [[a[0] + dx * 0.04, a[1] + dz * 0.04], [b[0] - dx * 0.04, b[1] - dz * 0.04]], JERSEY, CONCRETE); wall(a, b, 0.9); post(M, ...off(a), dx, dz, 0.07, 0.07, 0, 2.3, STEEL); for (const y of [0.25, 1.2, 2.2]) sweep(M, [off(a), off(b)], slab(-0.02, 0.02, y, y + 0.045), STEEL, null, false); for (let k = 1; k < 8; k++) post(M, a[0] - dz * 0.9 + dx * l * k / 8, a[1] + dx * 0.9 + dz * l * k / 8, dx, dz, 0.018, 0.018, 0.25, 2.2, STEEL); }
  }
  if (n) { const o = m.mesh(new THREE.MeshStandardMaterial({ map: blastTexture(), roughness: 0.85 })); o.castShadow = o.receiveShadow = true; o.name = 'blast wall'; group.add(o); }

  // The grain silos on the skyline, outside the playable area. horizon.js adds the cranes, containers and ship.
  const p = new Mesher(), at = (la, lo) => w.toLocal(la, lo), box = (x, z, a, len, wid, y0, y1, col) => post(p, x, z, Math.cos(a), Math.sin(a), len, wid, y0, y1, col);
  const [sx, sz] = at(33.9014, 35.5185), CREAM = lin('#d8d2c2'), a0 = 0.16; // grain silos: three rows of fourteen
  const cyl = (x, z, r, y0, y1, col) => { for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, b = (i + 1) / 10 * Math.PI * 2, N = [Math.cos((a + b) / 2), 0, Math.sin((a + b) / 2)], A = [x + Math.cos(a) * r, z + Math.sin(a) * r], B = [x + Math.cos(b) * r, z + Math.sin(b) * r]; p.tri([A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], N, col); p.tri([A[0], y0, A[1]], [B[0], y1, B[1]], [A[0], y1, A[1]], N, col); p.tri([x, y1, z], [A[0], y1, A[1]], [B[0], y1, B[1]], [0, 1, 0], col); } };
  for (let i = 0; i < 14; i++) for (let j = 0; j < 3; j++) { const u = (i - 6.5) * 8.6, v = (j - 1) * 8.6; cyl(sx + Math.cos(a0) * u - Math.sin(a0) * v, sz + Math.sin(a0) * u + Math.cos(a0) * v, 4.4, 0, 48, CREAM); }
  box(sx, sz, a0, 122, 12, 48, 53, CREAM); box(sx + Math.cos(a0) * 66, sz + Math.sin(a0) * 66, a0, 12, 24, 0, 62, CREAM);
  const o = p.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })); o.name = 'silos'; o.receiveShadow = false; if (!w.wide) group.add(o); // the whole city has its own, as they stand today (wide/landmarks/port.js)
}
