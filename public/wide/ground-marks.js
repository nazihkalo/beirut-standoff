// Paint, covers, drains and dropped kerbs of one square: downtown's rules (decals() in public/ground.js), laid on the slope.
// Every mark is worked out from its road alone and drawn by the square its middle lies in, so lines run on across borders.
import * as THREE from 'three';
import { hash, WallGrid } from '../world.js';
import { streets } from '../cities/gulf.js';
import { DIP, cobbled, track } from './ground-field.js';

const fine = () => !streets().whole; // Beirut's paint stays as it is
let WHITE = null, MIDDLE = null, EDGE = null; const METAL = [1, 1, 1], CEMENT = [0.29, 0.277, 0.25], TAR = [0.055, 0.054, 0.052], RUBBER = [0.03, 0.03, 0.032], LIFT = 0.012, quiet = /service|motorway|trunk|_link/;

export function* marks(t, f, ht, mat) {
  const K = streets().marks; WHITE = K.white; MIDDLE = K.middle; EDGE = K.edge;
  const p = [], uv = [], col = [], T = t.size, sd = (x, z) => f.sd(x, z), mine = (x, z) => x >= t.x && x < t.x + T && z >= t.z && z < t.z + T, close = (x, z, r) => x > t.x - r && x < t.x + T + r && z > t.z - r && z < t.z + T + r, dry = (x, z) => !f.water || f.read(f.water, x, z) > 0.3;
  const quad = (cx, cz, ux, uz, a, b, tile, c = WHITE, y = -DIP) => { // `a` along (ux, uz), `b` across; long ones are bent to follow the ground
    if (!mine(cx, cz) || !dry(cx, cz)) return; const u0 = (tile % 4) / 4 + 0.004, u1 = u0 + 0.242, v1 = 1 - (tile >> 2) / 2 - 0.006, v0 = v1 - 0.488, H = (s, q) => ht(cx + ux * s - uz * q, cz + uz * s + ux * q);
    let n = 1; if (a > 1.2) { const m = H(0, 0), e = Math.abs(m - (H(-a / 2, 0) + H(a / 2, 0)) / 2), g = Math.abs(H(a / 4, 0) - (m + H(a / 2, 0)) / 2) + Math.abs(H(-a / 4, 0) - (m + H(-a / 2, 0)) / 2); if (e + g > 0.004) n = Math.ceil(a / 0.6); }
    for (let k = 0; k < n; k++) {
      const s0 = a * (k / n - 0.5), s1 = a * ((k + 1) / n - 0.5), w0 = v0 + (v1 - v0) * k / n, w1 = v0 + (v1 - v0) * (k + 1) / n, P = (s, q, u, v) => [cx + ux * s - uz * q, H(s, q) + y + LIFT, cz + uz * s + ux * q, u, v];
      const A = P(s1, -b / 2, u0, w1), B = P(s1, b / 2, u1, w1), C = P(s0, b / 2, u1, w0), D = P(s0, -b / 2, u0, w0); for (const q of [A, C, B, A, D, C]) { p.push(q[0], q[1], q[2]); uv.push(q[3], q[4]); col.push(c[0], c[1], c[2]); }
    }
  };
  const roads = new Set(), feet = new Set(), idx = new WallGrid(), segs = f.segs.filter((s) => s.bx !== s.ax || s.bz !== s.az); for (const s of segs) { if (s.owner.drivable) { roads.add(s.owner); idx.add([s.ax, s.az], [s.bx, s.bz], s.h, s.owner); } else feet.add(s.owner); }
  const off = (s, x, z) => { const dx = s.bx - s.ax, dz = s.bz - s.az, q = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - s.ax - dx * q, z - s.az - dz * q) - s.h; };
  const crossed = (x, z, ux, uz, own, pad) => { for (const s of idx.near(x - 9, z - 9, x + 9, z + 9)) { if (s.owner === own) continue; const dx = s.bx - s.ax, dz = s.bz - s.az; if (Math.abs(ux * dz - uz * dx) / Math.hypot(dx, dz) >= 0.3 && off(s, x, z) < pad) return true; } return false; };
  const lane = (x, z, own) => { for (const s of idx.near(x - 6, z - 6, x + 6, z + 6)) if (s.owner !== own && off(s, x, z) < 2.3) return true; return false; };
  const alone = (x, z, own) => { for (const s of idx.near(x - 6, z - 6, x + 6, z + 6)) if (s.owner !== own && s.owner.kind !== 'service' && off(s, x, z) < 0.3) return false; return true; }; // no other street lies here
  const ends = (X, Z, v, e, h, ux, uz, own) => [1.2, 2.2, 3.2].some((o) => sd(X(v, e * (h + o)), Z(v, e * (h + o))) > 0.1) || [1.5, 3.5, 5.5].some((o) => { const x = X(v, e * (h + o)), z = Z(v, e * (h + o)); return [...idx.near(x - 6, z - 6, x + 6, z + 6)].some((s) => s.owner !== own && s.owner.oneway && off(s, x, z) < 0 && (s.bx - s.ax) * ux + (s.bz - s.az) * uz < 0); }); // the asphalt stops soon, or belongs to the other direction: not where two carriageways run together
  const kerbs = (x, z, ux, uz, h) => sd(x - uz * (h + 0.8), z + ux * (h + 0.8)) > 0.25 && sd(x + uz * (h + 0.8), z - ux * (h + 0.8)) > 0.25 && sd(x - uz * (h - 0.7), z + ux * (h - 0.7)) < -0.2 && sd(x + uz * (h - 0.7), z - ux * (h - 0.7)) < -0.2;
  const zones = [], busy = (x, z, r) => { for (const q of zones) if (Math.hypot(q[0] - x, q[1] - z) < r) return true; return false; };
  const ramp = (x, z, ux, uz, h, side) => { // the dropped kerb: a sloped lip up from the road, then a strip of studded paving
    if (!mine(x, z)) return; let q = h - 1.5; while (q < h + 3 && sd(x - uz * q * side, z + ux * q * side) < 0) q += 0.05; if (q >= h + 3) return;
    const pt = (s, o, y, v) => { const X = x + ux * s - uz * side * (q + o), Z = z + uz * s + ux * side * (q + o); return [X, ht(X, Z) + y + LIFT / 2, Z, s < 0 ? 0.754 : 0.996, 0.006 + 0.488 * v]; };
    const A = pt(-1.5, -0.55, -DIP, 0), B = pt(1.5, -0.55, -DIP, 0), C = pt(1.5, 0.02, 0, 0.45), D = pt(-1.5, 0.02, 0, 0.45), E = pt(1.5, 0.95, 0, 1), G = pt(-1.5, 0.95, 0, 1);
    for (const v of side > 0 ? [A, D, C, A, C, B, D, G, E, D, E, C] : [A, C, D, A, B, C, D, E, G, D, C, E]) { p.push(v[0], v[1], v[2]); uv.push(v[3], v[4]); col.push(1, 1, 1); }
  };
  const drive = (x, z, ux, uz, h, side) => { // where a car gets into a yard: a wedge of cement poured against the kerb, and cement over the pavement behind it
    const q = h, c = 1.4 + hash(Math.round(x * 7) + Math.round(z * 3)) * 0.5, tone = 0.8 + 0.35 * hash(Math.round(z * 9)), pt = (s, o, y) => { const X = x + ux * s - uz * side * (q + o), Z = z + uz * s + ux * side * (q + o); return [X, ht(X, Z) + y + LIFT / 2, Z]; };
    const rows = [[-0.5, -DIP, 0.25], [0.03, 0.004, 0], [1, 0.004, 0], [2.05, 0.004, 0.1]].map(([o, y, w]) => [pt(-c - w, o, y), pt(c + w, o, y)]);
    for (let k = 0; k < 3; k++) { const [A, B] = rows[k], [D, C] = rows[k + 1], f = k ? tone * 0.92 : tone; for (const v of side > 0 ? [A, D, C, A, C, B] : [A, C, D, A, B, C]) { p.push(v[0], v[1], v[2]); uv.push(0.125, 0.75); col.push(CEMENT[0] * f, CEMENT[1] * f, CEMENT[2] * f); } }
  };
  const bump = (x, z, ux, uz, h, rubber) => { // a speed bump: a strip of rubber blocks in black and yellow, or a hump of asphalt with worn stripes
    const w = rubber ? 0.24 : 0.7, top = rubber ? 0.05 : 0.07, n = Math.max(4, Math.round((2 * h - 0.5) / 0.5)), W = 2 * h - 0.5, P = (s, q, y) => { const X = x + ux * s - uz * q, Z = z + uz * s + ux * q; return [X, ht(X, Z) - DIP + LIFT + y, Z]; };
    for (let i = 0; i < n; i++) { const a = W * (i / n - 0.5), b = W * ((i + 1) / n - 0.5), c = i % 2 ? K.bump : rubber ? RUBBER : TAR; for (const [s0, y0, s1, y1, f] of [[-w, 0, -w / 3, top, 0.9], [-w / 3, top, w / 3, top, 1], [w / 3, top, w, 0, 0.9]]) { const A = P(s1, a, y1), B = P(s1, b, y1), C = P(s0, b, y0), D = P(s0, a, y0); for (const v of [A, C, B, A, D, C]) { p.push(v[0], v[1], v[2]); uv.push(0.125, 0.75); col.push(c[0] * f, c[1] * f, c[2] * f); } } }
  };
  const zebra = (x, z, ux, uz, h) => { const n = Math.max(3, Math.floor(2 * h - 0.7)); for (let i = 0; i < n; i++) { const q = i - (n - 1) / 2; quad(x - uz * q, z + ux * q, ux, uz, 3, 0.5, 0); } ramp(x, z, ux, uz, h, 1); ramp(x, z, ux, uz, h, -1); zones.push([x, z]); };
  let work = 0;

  const nodes = new Map(); for (const r of roads) if (r.kind !== 'service') r.ids.forEach((id, i) => { if (!close(...r.pts[i], 34)) return; if (!nodes.has(id)) nodes.set(id, []); if (i > 0) nodes.get(id).push([r, i, -1]); if (i < r.pts.length - 1) nodes.get(id).push([r, i, 1]); }); yield;
  for (const arms of nodes.values()) if (arms.length >= 3) for (const [r, i0, dir] of arms) { // crossing, stop line and arrows where both kerbs are back
    if (quiet.test(r.kind) || cobbled(r)) continue; if (++work % 6 === 0) yield; const h = r.width / 2; let gone = 0;
    for (let i = i0; r.pts[i + dir] && gone < 26; i += dir) {
      const a = r.pts[i], b = r.pts[i + dir], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; let done = false;
      for (let s = 0; s < L && gone + s < 26; s += 0.5) {
        const X = (q) => a[0] + ux * (s + q), Z = (q) => a[1] + uz * (s + q); if (L - s < 6.5) break; if (!close(X(1.7), Z(1.7), 12)) continue;
        if (!kerbs(X(0), Z(0), ux, uz, h) || !kerbs(X(1.7), Z(1.7), ux, uz, h) || !kerbs(X(3.2), Z(3.2), ux, uz, h) || crossed(X(0), Z(0), ux, uz, r, 0.6)) continue;
        done = true; if (busy(X(1.7), Z(1.7), 13)) break; zebra(X(1.7), Z(1.7), ux, uz, h); if (r.oneway && dir > 0) break; // traffic only leaves here
        const lanes = r.oneway ? Math.max(1, Math.round(r.width / 3.5)) : 1, half = r.oneway ? r.width - 0.9 : h - 0.6, o = r.oneway ? 0 : h / 2;
        if (hash(r.id + i0) < 0.8) quad(X(4.4) + uz * o, Z(4.4) - ux * o, ux, uz, 0.4, half, 0);
        if (L - s > 13 && hash(r.id + i0 * 7) < 0.55 && !crossed(X(9), Z(9), ux, uz, r, 0.5)) for (let k = 0; k < lanes; k++) { const q = r.oneway ? (k - (lanes - 1) / 2) * r.width / lanes : o; quad(X(8.6) + uz * q, Z(8.6) - ux * q, -ux, -uz, 3.4, 1.5, lanes > 1 && k === lanes - 1 ? 2 : 1); }
        break;
      }
      if (done) break; gone += L;
    }
  }
  yield; for (const w of feet) if (w.width < 7) for (let i = 1; i < w.pts.length; i++) { // where a mapped footpath meets a street between junctions
    const a = w.pts[i - 1], b = w.pts[i], rx = b[0] - a[0], rz = b[1] - a[1]; if (!close(...a, 60) && !close(...b, 60)) continue;
    for (const s of idx.near(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]))) {
      const r = s.owner; if (quiet.test(r.kind) || cobbled(r)) continue; const sx = s.bx - s.ax, sz = s.bz - s.az, den = rx * sz - rz * sx, L = Math.hypot(sx, sz); if (Math.abs(den) < 1e-6 || L < 0.1) continue;
      const q = ((s.ax - a[0]) * sz - (s.az - a[1]) * sx) / den, u = ((s.ax - a[0]) * rz - (s.az - a[1]) * rx) / den; if (q < -0.02 || q > 1.02 || u < -0.02 || u > 1.02) continue;
      const x = a[0] + rx * q, z = a[1] + rz * q, ux = sx / L, uz = sz / L; if (close(x, z, 12) && !busy(x, z, 14) && [-1.7, 0, 1.7].every((o) => kerbs(x + ux * o, z + uz * o, ux, uz, s.h))) zebra(x, z, ux, uz, s.h);
    }
  }
  yield; const bays = [], rows = []; // parking bays along service lanes, then rows in open car parks
  for (const s of segs) if (s.owner.drivable && s.owner.kind === 'service') { const L = Math.hypot(s.bx - s.ax, s.bz - s.az); if (L > 9) for (const side of [1, -1]) rows.push([L, s.owner, s, side]); }
  rows.sort((a, b) => b[0] - a[0] || a[1].id - b[1].id || a[2].ax - b[2].ax || b[3] - a[3]);
  const free = (x, z, r, n = bays.length) => { for (let k = 0; k < n; k++) if (Math.hypot(bays[k][0] - x, bays[k][1] - z) < r) return false; return true; };
  const row = (L, first, at, ux, uz, side, ok) => { const taken = bays.length; let run = []; const end = () => { if (run.length >= 3) for (let k = 0; k <= run.length; k++) { const s = k < run.length ? run[k] : run[k - 1] + 2.6; quad(...at(s, 0), -uz, ux, 4.8, 0.11, 0); if (k < run.length) bays.push([...at(s + 1.3, 0), Math.atan2(-uz * side, ux * side)]); } run = []; }; for (let s = first; s + 2.6 < L - 1; s += 2.6) { const c = at(s + 1.3, 0); if (close(...c, 9) && ok(s, c) && free(...c, 5.4, taken)) run.push(s); else end(); } end(); };
  for (const [L, r, s, side] of rows) { const ux = (s.bx - s.ax) / L, uz = (s.bz - s.az) / L, h = r.width / 2 + 2.5, at = (v, q) => [s.ax + ux * v - uz * side * (h + q), s.az + uz * v + ux * side * (h + q)]; row(L, 1.6, at, ux, uz, side, (v, c) => [0, 1.3, 2.6].every((e) => sd(...at(v + e, 2.3)) < -0.25 && sd(...at(v + e, -2.1)) < -0.25) && !crossed(...c, ux, uz, r, 3) && !lane(...c, r)); if (++work % 8 === 0) yield; }
  for (const a of t.areas) if (a.kind === 'parking' && a.pts.length < 80) {
    let best = 0, ux = 1, uz = 0; a.pts.forEach((q, i) => { const b = a.pts[(i + 1) % a.pts.length], L = Math.hypot(b[0] - q[0], b[1] - q[1]); if (L > best) { best = L; ux = (b[0] - q[0]) / L; uz = (b[1] - q[1]) / L; } }); if (best < 14) continue;
    let s0 = 1e9, s1 = -1e9, q0 = 1e9, q1 = -1e9; const [X, Z] = a.pts[0]; for (const v of a.pts) { const s = (v[0] - X) * ux + (v[1] - Z) * uz, q = -(v[0] - X) * uz + (v[1] - Z) * ux; s0 = Math.min(s0, s); s1 = Math.max(s1, s); q0 = Math.min(q0, q); q1 = Math.max(q1, q); }
    let side = 1; for (let q = q0 + 3.4; q < q1 - 2; q += side > 0 ? 11 : 5) { const at = (v, o) => [X + ux * (s0 + v) - uz * (q + o), Z + uz * (s0 + v) + ux * (q + o)]; row(s1 - s0, 1.2, at, ux, uz, side, (v, c) => [0, 1.3, 2.6].every((e) => sd(...at(v + e, 2.4)) < -0.2 && sd(...at(v + e, -2.4)) < -0.2) && !lane(...c, null)); side = -side; yield; }
  }
  for (const s of segs) { // lane and edge lines, covers and drains
    const r = s.owner; if (!r.drivable) continue; const L = Math.hypot(s.bx - s.ax, s.bz - s.az); if (L < 0.5 || Math.max(s.ax, s.bx) < t.x - 12 || Math.min(s.ax, s.bx) > t.x + T + 12 || Math.max(s.az, s.bz) < t.z - 12 || Math.min(s.az, s.bz) > t.z + T + 12) continue; if (++work % 4 === 0) yield;
    const h = r.width / 2, sv = r.kind === 'service', cob = cobbled(r), big = /motorway|trunk|primary|secondary/.test(r.kind), lanes = r.oneway && r.width > K.lanesFrom ? Math.round(r.width / 3.6) : 0, ux = (s.bx - s.ax) / L, uz = (s.bz - s.az) / L, X = (v, q) => s.ax + ux * v - uz * q, Z = (v, q) => s.az + uz * v + ux * q, inn = (v, q) => mine(X(v, q), Z(v, q));
    const open_ = big && r.oneway && fine(); // the asphalt of a highway often runs on past its lanes: a shoulder, or the other half close by. The line belongs there all the same
    let run = 0; for (let i = 1; i < r.pts.length && (r.pts[i - 1][0] !== s.ax || r.pts[i - 1][1] !== s.az); i++) run += Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]);
    const bare = big ? 0 : K.bare[r.kind === 'tertiary' ? 0 : 1]; // small streets were painted once, years ago
    if (!sv && !cob && hash(r.id % 1e6 + 41) >= bare) {
      const lines = lanes ? Array.from({ length: lanes - 1 }, (_, k) => [(k + 1) * r.width / lanes - h, WHITE]) : r.oneway || r.width < 7.5 ? [] : [[0, big ? MIDDLE : WHITE]];
      if (lines.length) for (let v = (7 - run % 7) % 7; v + 2.6 < L; v += 7) for (const [q, c] of lines) { const x = X(v + 1.3, q), z = Z(v + 1.3, q); if (mine(x, z) && !busy(x, z, 6.5) && sd(x, z) < -1.2 && !crossed(X(v, q), Z(v, q), ux, uz, r, 1.5) && !crossed(X(v + 2.6, q), Z(v + 2.6, q), ux, uz, r, 1.5)) quad(x, z, ux, uz, 2.6, 0.13, 0, c); }
      if (big || r.kind === 'tertiary') for (let v = 0; v < L; v += 3) for (const e of [1, -1]) { const len = Math.min(3, L - v), x = X(v + len / 2, e * (h - 0.42)), z = Z(v + len / 2, e * (h - 0.42)); if (mine(x, z) && (sd(X(v + len / 2, e * (h + 0.6)), Z(v + len / 2, e * (h + 0.6))) > 0.2 || (open_ && alone(X(v + len / 2, e * (h + 0.15)), Z(v + len / 2, e * (h + 0.15)), r) && ends(X, Z, v + len / 2, e, h, ux, uz, r))) && sd(x, z) < -0.15 && !busy(x, z, 6.5 + h) && !crossed(x, z, ux, uz, r, 2)) quad(x, z, ux, uz, len, 0.12, 0, EDGE); }
    }
    let seed = (r.id % 1e6) + Math.round(s.ax * 10) * 3 + Math.round(s.az * 10) * 7; const rnd = () => hash(++seed);
    for (let v = 6 + rnd() * 14; v < L; v += 16 + rnd() * 24) { const q = (rnd() - 0.5) * h, k = rnd(), x = X(v, q), z = Z(v, q); if (mine(x, z) && sd(x, z) < -0.6 && !busy(x, z, 9)) { const u = rnd(); if (K.covers !== undefined && hash(seed + 7) >= K.covers) continue; if (u < 0.45 && (K.cement === undefined || hash(seed + 13) < K.cement)) quad(x, z, ux, uz, 1.05 + u * 0.4, 1.05 + u * 0.4, 0, u < 0.22 ? CEMENT : TAR); quad(x, z, ux, uz, k < 0.65 ? 0.72 : 0.8, k < 0.65 ? 0.72 : 0.8, k < 0.65 ? 3 : 5, METAL); } }
    if (!sv && !/motorway|trunk/.test(r.kind)) for (let v = 5 + rnd() * 16; v < L - 3; v += 13 + rnd() * 22) { const e = rnd() < 0.5 ? 1 : -1, x = X(v, e * h), z = Z(v, e * h); if (rnd() < 0.55 && mine(x, z) && dry(x, z) && !busy(x, z, 11 + h) && [-1.7, 0, 1.7].every((o) => Math.abs(sd(X(v + o, e * h), Z(v + o, e * h))) < 0.12 && sd(X(v + o, e * (h + 2)), Z(v + o, e * (h + 2))) > 1.6)) drive(X(v, 0), Z(v, 0), ux, uz, h, e); }
    if (/residential|unclassified|tertiary/.test(r.kind) && !cob && L > 34 && hash(r.id % 1e6 + 77) < K.bumps) { const v = L * (0.35 + 0.3 * rnd()), x = X(v, 0), z = Z(v, 0); if (mine(x, z) && !busy(x, z, 14) && kerbs(x, z, ux, uz, h)) bump(x, z, ux, uz, h, rnd() < 0.6); }
    for (let v = 9 + rnd() * 10; v < L; v += 27) for (const e of [1, -1]) if (inn(v, e * (h - 0.27))) { const x = X(v, e * (h - 0.27)), z = Z(v, e * (h - 0.27)), o = sd(X(v, e * (h + 0.4)), Z(v, e * (h + 0.4))); if (o > 0.2 && o < 0.6 && !busy(x, z, 9)) quad(x, z, -uz, ux, 0.42, 0.75, 4, METAL); }
  }
  for (const s of segs) { // hatching where a slip road leaves or joins: stripes across the wedge between the two edges
    const r = s.owner; if (!/^(motorway|trunk)_link$/.test(r.kind)) continue; const L = Math.hypot(s.bx - s.ax, s.bz - s.az), ux = (s.bx - s.ax) / L, uz = (s.bz - s.az) / L, h = r.width / 2; yield;
    for (let v = 1.2; v < L; v += 2.4) {
      const x = s.ax + ux * v, z = s.az + uz * v; if (!close(x, z, 12)) continue; let near = null, gap = 7; for (const o of idx.near(x - 12, z - 12, x + 12, z + 12)) { if (o.owner === r || !/^(motorway|trunk)$/.test(o.owner.kind)) continue; const l = Math.hypot(o.bx - o.ax, o.bz - o.az); if (((o.bx - o.ax) * ux + (o.bz - o.az) * uz) / l < 0.85) continue; const e = off(o, x, z) - h; if (e < gap) { gap = e; near = o; } }
      if (!near || gap < 0.5) continue; const l = Math.hypot(near.bx - near.ax, near.bz - near.az), nx = (near.bx - near.ax) / l, nz = (near.bz - near.az) / l, side = (x - near.ax) * -nz + (z - near.az) * nx > 0 ? -1 : 1, px = -nz * side, pz = nx * side, m = h + gap / 2, cx = x + px * m, cz = z + pz * m; // px, pz: from the slip road towards the main one
      if (sd(cx, cz) > -0.3) continue; const a = 0.707, sx = (px + nx) * a, sz = (pz + nz) * a; quad(cx, cz, sx, sz, Math.max(0.5, (gap - 0.3) * 1.3), 0.45, 0); for (const e of [-1, 1]) quad(cx + px * e * gap / 2, cz + pz * e * gap / 2, nx, nz, 2.4, 0.15, 0);
    }
  }
  yield; for (const b of bays) { const k = hash(Math.round(b[0] * 10) + Math.round(b[1] * 10) * 31); if (k < 0.6) quad(b[0], b[1], Math.cos(b[2]), Math.sin(b[2]), 1.6 + k, 1.2, 6, METAL); }
  for (const a of t.areas) if (a.kind === 'pitch' && a.pts.length < 40 && !track(a)) a.pts.forEach((q, i) => { // outline of a sports ground
    const b = a.pts[(i + 1) % a.pts.length], L = Math.hypot(b[0] - q[0], b[1] - q[1]) || 1, ux = (b[0] - q[0]) / L, uz = (b[1] - q[1]) / L; const m = [q[0] + ux * L / 2, q[1] + uz * L / 2]; let s = 1; { let inside = false; const x = m[0] - uz * 0.5, z = m[1] + ux * 0.5; for (let k = 0, j = a.pts.length - 1; k < a.pts.length; j = k++) { const [A, B] = [a.pts[j], a.pts[k]]; if ((A[1] > z) !== (B[1] > z) && x < A[0] + (B[0] - A[0]) * (z - A[1]) / (B[1] - A[1])) inside = !inside; } if (!inside) s = -1; }
    for (let v = 0; v < L; v += 3) { const len = Math.min(3, L - v), x = q[0] + ux * (v + len / 2) - uz * s * 0.6, z = q[1] + uz * (v + len / 2) + ux * s * 0.6; if (mine(x, z) && sd(x, z) > 2.7) quad(x, z, ux, uz, len, 0.1, 0, WHITE, 0); } });
  t.bays = bays.filter((b) => mine(b[0], b[1])); t.crossings = zones.filter((q) => mine(q[0], q[1])); if (!p.length) return null;
  const g = new THREE.BufferGeometry(), up = new Int8Array(p.length / 3 * 4), c = new Uint8Array(col.length); for (let i = 0; i < up.length; i += 4) up[i + 1] = 127; for (let i = 0; i < c.length; i++) c[i] = Math.round(col[i] * 255);
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 3, true)); g.setAttribute('normal', new THREE.BufferAttribute(up, 4, true)); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.renderOrder = 2; m.name = 'markings'; m.matrixAutoUpdate = false; return m;
}
