// What several landmarks need on the ground around them: paving up to the kerb, rows of things along the kerbs, bollards, clipped trees.
import * as THREE from 'three';

/** Metres from the nearest kerb: above 0 on the pavement, below 0 on the road. Only inside the site's own square, elsewhere it says "road". */
export const kerbOf = (t) => (x, z) => (t.kerb && x > t.x + 1 && z > t.z + 1 && x < t.x + t.size - 1 && z < t.z + t.size - 1 ? t.kerb(x, z) : -1);
/** Is a spot inside an outline? */
export const within = (x, z, l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const a = l[i], b = l[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
/** Metres to the nearest line of a path. */
export const near = (x, z, l, close) => { let d = 1e9; for (let i = 0; i + (close ? 0 : 1) < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length], u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1))); d = Math.min(d, Math.hypot(x - a[0] - u * t, z - a[1] - v * t)); } return d; };
/** Metres inside an outline, below 0 outside. */
export const inside = (x, z, l) => (within(x, z, l) ? 1 : -1) * near(x, z, l, true);

/** Lays a colour on the ground wherever f(x, z) is above 0, with clean borders; the box is [x0, z0, x1, z1]. */
export function* lay(A, T, [x0, z0, x1, z1], s, f, tint, up = 0.06, mat = 'concrete_') {
  let n = 0; for (let x = x0; x < x1; x += s) { let a = f(x, z0), b = f(x + s, z0); for (let z = z0; z < z1; z += s) {
    const c = f(x + s, z + s), d = f(x, z + s), q = [[x, z, a], [x, z + s, d], [x + s, z + s, c], [x + s, z, b]]; a = d; b = c; if (++n % 90 === 0) yield; if (q.every((p) => p[2] <= 0)) continue;
    const P = []; q.forEach((g, i) => { const h = q[(i + 1) % 4]; if (g[2] > 0) P.push(g); if ((g[2] > 0) !== (h[2] > 0)) { const t = g[2] / (g[2] - h[2]); P.push([g[0] + (h[0] - g[0]) * t, g[1] + (h[1] - g[1]) * t]); } });
    const V = P.map(([u, v]) => [u, T.at(u, v) + up, v]); for (let i = 1; i + 1 < V.length; i++) A.tri(mat, V[0], V[i], V[i + 1], tint);
  } }
}
/** Spots along the line where f is 0, about `gap` metres apart: [[x, z, direction of rising f]]. */
export function* along0(box, f, gap, s = 1.5) {
  const out = [], [x0, z0, x1, z1] = box, grid = new Map(), key = (x, z) => Math.floor(x / gap) * 4096 + Math.floor(z / gap); let n = 0;
  for (let x = x0; x < x1; x += s) for (let z = z0; z < z1; z += s) for (const [u, v] of [[s, 0], [0, s]]) {
    if (++n % 200 === 0) yield; const a = f(x, z), b = f(x + u, z + v); if ((a > 0) === (b > 0) || Math.abs(a - b) > s * 2) continue; const t = a / (a - b), X = x + u * t, Z = z + v * t; let ok = true;
    for (let i = -1; i <= 1 && ok; i++) for (let j = -1; j <= 1 && ok; j++) for (const p of grid.get(key(X + i * gap, Z + j * gap)) || []) if (Math.hypot(p[0] - X, p[1] - Z) < gap * 0.94) { ok = false; break; }
    if (!ok) continue; const e = 0.6, p = [X, Z, Math.atan2(f(X + e, Z) - f(X - e, Z), f(X, Z + e) - f(X, Z - e))]; out.push(p); const k = key(X, Z); grid.has(k) ? grid.get(k).push(p) : grid.set(k, [p]);
  } return out;
}
/** One small shape many times: one mesh, one call. */
export function many(ctx, draw, mat, list, shadow = true) {
  if (!list.length) return; const m = new THREE.InstancedMesh(draw, mat, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3(), p = new THREE.Vector3();
  list.forEach(([x, y, z, a = 0, k = 1, h = k], i) => m.setMatrixAt(i, M.compose(p.set(x, y, z), q.setFromAxisAngle(up, a), s.set(k, h, k)))); m.computeBoundingSphere(); m.castShadow = shadow; m.receiveShadow = true; ctx.scene.add(m);
}
/** Puts bollards of the street layer along a line (it comes later and reads the same list). Once per square, however often the site is built. */
export function bollards(ctx, id, lines) { const l = ctx.tile.things; if (l.some((q) => q.ref === id)) return; for (const line of lines) l.push({ kind: 'barrier:bollard', line, ref: id, width: 0, h: 0 }); }
/** Trees for the street layer, once per square. */
export function plant(ctx, id, list) { const l = ctx.tile.trees; if ((l.done ||= new Set()).has(id)) return; l.done.add(id); l.push(...list); }
