const TIE = 0.06; // slope left across two main roads side by side, twice that for lanes
// The bare ground. The satellite's radar saw roofs as much as streets and has several metres of noise, so the measured heights cannot be used as they are:
//   1. bare()   takes off what the buildings add and draws a smooth surface that trusts open ground and streets more than roofs;
//   2. grade()  makes every street follow that surface as an engineer would have built it: no bumps, no step steeper than an engineer would allow;
//   3. press()  puts the graded streets back into the grid, so the pavement and the houses beside them follow.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
/** Blurs a grid of n x m values three times with a box of radius r: close to a bell curve, and as fast for a wide one. */
export function blur(A, gw, gd, r, times = 3) { let S = A, D = new Float32Array(A.length); for (let q = 0; q < times; q++) for (const [n, m, si, sj] of [[gd, gw, gw, 1], [gw, gd, 1, gw]]) { for (let j = 0; j < n; j++) { let sum = 0; const o = j * si, g = (i) => S[o + clamp(i, 0, m - 1) * sj]; for (let i = -r; i <= r; i++) sum += g(i); for (let i = 0; i < m; i++) { D[o + i * sj] = sum / (2 * r + 1); sum += g(i + r + 1) - g(i - r); } } const t = S === A ? new Float32Array(A.length) : S; S = D; D = t; } return S; }

/** What the buildings around each grid point add on average: share of the ground covered x height, seen through the 30 m eye of the radar. */
export function roofs({ x0, z0, G, GW, GD }, buildings) {
  const s = G / 2, w = GW * 2, d = GD * 2, V = new Float32Array(w * d);
  for (const b of buildings) { let lo = 1e9, hi = -1e9; for (const p of b.pts) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); }
    for (let r = Math.max(0, Math.ceil((lo - z0) / s)); r <= Math.min(d - 1, (hi - z0) / s); r++) { const z = z0 + r * s, xs = []; for (let i = 0; i < b.pts.length; i++) { const p = b.pts[i], q = b.pts[(i + 1) % b.pts.length]; if ((p[1] > z) !== (q[1] > z)) xs.push(p[0] + (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1])); } xs.sort((a, c) => a - c);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.max(0, Math.ceil((xs[k] - x0) / s)); i <= Math.min(w - 1, (xs[k + 1] - x0) / s); i++) V[r * w + i] = Math.max(V[r * w + i], Math.min(b.h, 90)); } }
  const B = blur(V, w, d, 2, 2), out = new Float32Array(GW * GD); for (let j = 0; j < GD; j++) for (let i = 0; i < GW; i++) out[j * GW + i] = B[2 * j * w + 2 * i]; return out;
}

/** The measured heights minus the roofs. `share` is how much of a roof the radar saw. */
export function bare({ GW, GD }, raw, V, land, share) {
  const n = GW * GD, H = new Float32Array(n), w = new Float32Array(n); for (let k = 0; k < n; k++) { H[k] = raw[k] - share * V[k]; w[k] = land[k] ? 1 / (1 + V[k] / 5) : 0; }
  // Start wide and add detail back; at the finest step only what is too big to be noise (the edge of a bluff). Points far above the surface (towers, noise) count for little, points below it for more.
  let S = null; for (const [r, times] of [[14, 2], [8, 2], [5, 2], [3, 3]]) for (let q = 0; q < times; q++) { const a = new Float32Array(n), b = new Float32Array(n);
    for (let k = 0; k < n; k++) { const e = H[k] - (S ? S[k] : 0), u = w[k] * (S ? (e > 0 ? 0.75 / (1 + (e / 5) ** 2) : 1 / (1 + (e / 9) ** 2)) : 1); a[k] = u * e; b[k] = u; }
    const A = blur(a, GW, GD, r), B = blur(b, GW, GD, r); S ||= new Float32Array(n); for (let k = 0; k < n; k++) { const e = B[k] > 1e-4 ? A[k] / B[k] : 0; S[k] += r > 3 ? e : e * smooth((Math.abs(e) - 1) / 3); } }
  return blur(opened(S, GW, GD, 5), GW, GD, 1, 1); // what still sticks out and is narrower than 130 m is a cluster of towers
}
/** The bare ground of a nearly flat city. There the measurement has more noise and towers in it than ground: several metres up and down where the land rises by a few in a kilometre.
 *  So only its lowest part is believed (`share`, 0 to 1, of the values within `reach` metres), drawn as one soft surface that never rises above `top`. */
export function plain({ G, GW, GD }, raw, land, { reach = 300, share = 0.3, top = 6, low = 2 }) {
  const n = GW * GD, R = Math.round(reach / G), a = new Float32Array(n), b = new Float32Array(n);
  for (let j = 0; j < GD; j += 4) for (let i = 0; i < GW; i += 4) { const l = []; for (let v = Math.max(0, j - R); v <= Math.min(GD - 1, j + R); v += 2) for (let u = Math.max(0, i - R); u <= Math.min(GW - 1, i + R); u += 2) if (land[v * GW + u]) l.push(raw[v * GW + u]); if (l.length < 20) continue; l.sort((p, q) => p - q); const k = j * GW + i; a[k] = clamp(l[Math.floor(l.length * share)], low, top); b[k] = 1; }
  const A = blur(a, GW, GD, Math.max(4, Math.round(R / 2))), B = blur(b, GW, GD, Math.max(4, Math.round(R / 2))), H = new Float32Array(n); for (let k = 0; k < n; k++) H[k] = B[k] > 1e-5 ? A[k] / B[k] : low; return H;
}
/** Cuts off everything narrower than the window and leaves slopes and wide hills alone: the lowest value around each point, then the highest of those. */
function opened(A, gw, gd, r) { let S = A; for (const f of [Math.min, Math.max]) for (const [n, m, si, sj] of [[gd, gw, gw, 1], [gw, gd, 1, gw]]) { const D = new Float32Array(A.length); for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { let v = S[j * si + i * sj]; for (let q = Math.max(0, i - r); q <= Math.min(m - 1, i + r); q++) v = f(v, S[j * si + q * sj]); D[j * si + i * sj] = v; } S = D; } return S; }

export const sampler = ({ x0, z0, G, GW, GD }, H) => (x, z) => { const u = clamp((x - x0) / G, 0, GW - 1.001), v = clamp((z - z0) / G, 0, GD - 1.001), i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j, k = j * GW + i; return (H[k] * (1 - s) + H[k + 1] * s) * (1 - t) + (H[k + GW] * (1 - s) + H[k + GW + 1] * s) * t; };

/** Streets as a net of points about 10 m apart, joined where the map joins them. */
export function net(roads, inside, flat) {
  const P = [], E = [], shared = new Map();
  for (const r of roads) { if (!r.drivable || r.tunnel || r.bridge || r.layer) continue; let prev = -1;
    for (let i = 0; i < r.pts.length; i++) { const [x, z] = r.pts[i]; if (!inside(x, z)) { prev = -1; continue; } let k = shared.get(r.ids[i]); if (k === undefined) { k = P.length; P.push({ x, z, w: r.width }); shared.set(r.ids[i], k); } P[k].w = Math.max(P[k].w, r.width);
      if (prev >= 0) { const [a, b] = r.pts[i - 1], L = Math.hypot(x - a, z - b), m = Math.max(1, Math.round(L / 10)); let q = prev; for (let s = 1; s <= m; s++) { let e = k; if (s < m) { e = P.length; P.push({ x: a + (x - a) * s / m, z: b + (z - b) * s / m, w: r.width }); } E.push([q, e, L / m || 0.1, +/^(motorway|trunk|primary|secondary|tertiary)/.test(r.kind)]); q = e; } } prev = k; } }
  // Streets that run side by side share the ground between them: tie their heights, or the grid would have to tilt both. [from, to, metres, steepest]
  const cells = new Map(), R = 30, ties = [], dir = P.map(() => null), big = P.map(() => 0), key = (x, z) => Math.floor(x / R) + '_' + Math.floor(z / R); P.forEach((p, i) => { const k = key(p.x, p.z); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(i); }); for (const [a, b, L, main] of E) for (const i of [a, b]) { dir[i] = [(P[b].x - P[a].x) / L, (P[b].z - P[a].z) / L]; big[i] |= main; }
  const joined = new Set(E.map(([a, b]) => a * 1e6 + b));
  P.forEach((p, i) => { for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (const j of cells.get(key(p.x + u * R, p.z + v * R)) || []) { if (j <= i || !dir[i] || !dir[j] || joined.has(i * 1e6 + j) || joined.has(j * 1e6 + i)) continue; const q = P[j], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d < 0.5 || d > (p.w + q.w) / 2 + 12 || Math.abs(dir[i][0] * dir[j][0] + dir[i][1] * dir[j][1]) < 0.9 || Math.abs(dx * dir[i][0] + dz * dir[i][1]) > Math.max(5, d * 0.5)) continue; ties.push([i, j, d, big[i] && big[j] ? TIE : TIE * 2]); } });
  for (const p of P) p.flat = flat(p.x, p.z); return { P, E, ties }; // `flat`: already in the hand-made downtown, where the ground is 0
}
/** Gives every point of the net a height: the ground, smoothed along the street, never steeper than max(x, z). */
export function grade(grid, H, { P, E, ties }, max) {
  const at = sampler(grid, H), n = P.length, y = new Float64Array(n), y0 = new Float64Array(n), deg = new Float32Array(n), sum = new Float64Array(n); P.forEach((p, i) => { y[i] = y0[i] = p.flat ? 0 : at(p.x, p.z); }); for (const [a, b, L] of E) { deg[a] += 1 / L; deg[b] += 1 / L; }
  const M = E.map(([a, b, L]) => max((P[a].x + P[b].x) / 2, (P[a].z + P[b].z) / 2) * L);
  for (let q = 0; q < 160; q++) { sum.fill(0); for (const [a, b, L] of E) { sum[a] += y[b] / L; sum[b] += y[a] / L; }
    for (let i = 0; i < n; i++) if (P[i].flat) y[i] = 0; else if (deg[i]) y[i] += 0.5 * (sum[i] / deg[i] - y[i]) + 0.03 * (y0[i] - y[i]);
    for (let e = 0; e < E.length; e++) { const [a, b] = E[e], dy = y[b] - y[a], over = Math.abs(dy) - M[e]; if (over > 0) { const c = Math.sign(dy) * over / 2, fa = P[a].flat, fb = P[b].flat; if (!fa) y[a] += fb ? 2 * c : c; if (!fb) y[b] -= fa ? 2 * c : c; } }
    for (const [a, b, L, t] of ties) { const dy = y[b] - y[a], over = Math.abs(dy) - t * L; if (over > 0) { const c = Math.sign(dy) * over / 2 * 0.8, fa = P[a].flat, fb = P[b].flat; if (!fa) y[a] += fb ? 2 * c : c; if (!fb) y[b] -= fa ? 2 * c : c; } } }
  P.forEach((p, i) => { p.y = y[i]; });
}

/** Moves the grid to meet the streets, and returns how much each grid point carries a street (0 to 200). A few rounds, because neighbouring streets pull on the same grid points; between streets the change fades out. */
export function press(grid, H, { P, E }, land, core) {
  const { x0, z0, G, GW, GD } = grid, n = GW * GD, pts = []; for (const [a, b, L] of E) { const p = P[a], q = P[b]; if (p.flat && q.flat) continue; const nx = -(q.z - p.z) / L, nz = (q.x - p.x) / L; for (const t of [0, 0.5]) for (const s of [-1, 0, 1]) { const o = s * Math.max(p.w, q.w) / 2; pts.push([p.x + (q.x - p.x) * t + nx * o, p.z + (q.z - p.z) * t + nz * o, p.y + (q.y - p.y) * t]); } }
  const near = new Uint8Array(n);
  for (let round = 0; round < 8; round++) { const a = new Float32Array(n), b = new Float32Array(n), at = sampler(grid, H);
    for (const [x, z, y] of pts) { const e = y - at(x, z), u = (x - x0) / G, v = (z - z0) / G, i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j; if (i < 0 || j < 0 || i >= GW - 1 || j >= GD - 1) continue; const k = j * GW + i; for (const [m, w] of [[k, (1 - s) * (1 - t)], [k + 1, s * (1 - t)], [k + GW, (1 - s) * t], [k + GW + 1, s * t]]) { a[m] += w * e; b[m] += w; near[m] = Math.max(near[m], w * 200); } }
    if (round < 3) { const A = blur(a, GW, GD, 2, 2), B = blur(b, GW, GD, 2, 2); for (let k = 0; k < n; k++) if (land[k] && !core[k]) H[k] += near[k] && b[k] > 0.05 ? a[k] / b[k] : A[k] / (B[k] + 0.15); }
    else for (let k = 0; k < n; k++) if (b[k] > 0 && !core[k]) H[k] += 1.2 * a[k] / (b[k] + 0.1); }
  return near;
}

/** Irons out the ripples a 12 m grid shows where streets of different height lie close together. */
export function iron({ GW, GD }, H, use, core, times, amount) { for (let q = 0; q < times; q++) { const S = H.slice(); for (let j = 1; j < GD - 1; j++) for (let i = 1; i < GW - 1; i++) { const k = j * GW + i; if (!use(k) || core[k]) continue; let a = 0, b = 0; for (const [m, w] of [[k - 1, 2], [k + 1, 2], [k - GW, 2], [k + GW, 2], [k - GW - 1, 1], [k - GW + 1, 1], [k + GW - 1, 1], [k + GW + 1, 1]]) if (use(m)) { a += w * S[m]; b += w; } if (b) H[k] = S[k] + amount * (a / b - S[k]); } } }
