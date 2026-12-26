// Le Gray hotel (OSM way 223137115): the round corner turret with its green dome and lantern, the stepped top storeys, and the big flag banner
// on the square side. Shapes after panoramas 375930333790108, 1467063247019468 and 533923487775308. facades.js draws the building underneath.
import * as THREE from 'three';
import { flagTexture } from './square.js';
const S = '#c2ab8a', T = '#cbb08a', G = '#7da393', G2 = '#6b9182';

export const legray = {
  build(A, w, { scene }) {
    const b = w.buildings.find((q) => q.id === 223137115); if (!b || b.custom) return false;
    const [cx, cz] = w.toLocal(33.89702, 35.506908), H = b.h, R = 5.0, y0 = H - 6.4, y1 = H + 1.2, N = 20, o = { tint: S, trim: T, frameTint: '#5a4433' };
    A.at(cx, 0, cz, 0, () => {
      // drum: one flat facet per bay, arched window in every second facet
      A.lathe('trim', [[R - 0.6, y0 - 1.1], [R - 0.1, y0 - 0.7], [R + 0.25, y0 - 0.35], [R + 0.25, y0]], 40, T);
      const fw = 2 * R * Math.tan(Math.PI / N);
      for (let k = 0; k < N; k++) A.at(0, 0, 0, k / N * Math.PI * 2, () => A.at(0, 0, R, 0, () => A.wall('stone', -fw / 2, fw / 2, y0, y1 - 0.5, k % 2 ? [] : [{ kind: 'arch', x: 0, y: y0 + 1.7, w: 1.0, h: 2.9, trim: 0.14, bars: [2, 3], lite: true, n: 8, depth: 0.3 }], o)));
      A.lathe('trim', [[R, y0 + 1.1], [R + 0.16, y0 + 1.15], [R + 0.16, y0 + 1.4], [R, y0 + 1.45]], 40, T);
      A.lathe('trim', [[R, y1 - 0.9], [R + 0.12, y1 - 0.8], [R + 0.2, y1 - 0.45], [R + 0.7, y1 - 0.3], [R + 0.75, y1], [R - 0.2, y1 + 0.12]], 40, T);
      // copper dome with raised seams
      const D = 4.5, dy = 4.6, prof = [[D + 0.25, y1 + 0.1], [D + 0.25, y1 + 0.45], [D, y1 + 0.5]]; for (let k = 1; k <= 12; k++) { const a = k / 12 * 1.36; prof.push([D * Math.cos(a), y1 + 0.5 + dy * Math.sin(a)]); }
      A.lathe('plain', prof, 40, G);
      for (let k = 0; k < 16; k++) A.at(0, 0, 0, k / 16 * Math.PI * 2, () => { for (let j = 0; j < 8; j++) { const p = (q) => { const a = q / 8 * 1.36; return [D * Math.cos(a) + 0.07, y1 + 0.5 + (dy + 0.05) * Math.sin(a)]; }, [r, y] = p(j), [r2, y2] = p(j + 1); A.quad('plain_', [-0.06, y, r], [0.06, y, r], [0.06, y2, r2], [-0.06, y2, r2], G2); } });
      // open lantern with a small ochre cupola
      const l0 = y1 + 0.5 + dy * Math.sin(1.36);
      A.lathe('trim', [[1.35, l0 - 0.35], [1.35, l0 + 0.15], [1.15, l0 + 0.25], [0, l0 + 0.25]], 16, T); A.lathe('dark', [[0.5, l0 + 0.2], [0.5, l0 + 2.2]], 8, '#fff');
      for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * Math.PI * 2; A.at(Math.sin(a) * 0.95, 0, Math.cos(a) * 0.95, a, () => A.box('trim', -0.12, l0 + 0.25, -0.12, 0.12, l0 + 2.1, 0.12, T)); }
      A.lathe('trim', [[1.0, l0 + 2.05], [1.35, l0 + 2.15], [1.35, l0 + 2.4], [1.05, l0 + 2.45]], 16, T); A.lathe('trim', [[1.08, l0 + 2.45], [1.0, l0 + 2.9], [0.72, l0 + 3.35], [0.3, l0 + 3.65], [0.1, l0 + 3.8]], 16, S); A.lathe('iron', [[0.05, l0 + 3.7], [0.12, l0 + 4.1], [0.03, l0 + 4.4], [0, l0 + 5.6]], 6, '#fff');
    });
    // stepped storeys set back from the street, behind the turret
    const lift = (pts, k) => { const c = pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]); return pts.map((p) => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]); };
    const Q = [[33.89701, 35.50676], [33.89732, 35.50690], [33.89741, 35.50636], [33.89720, 35.50632]].map((p) => w.toLocal(...p));
    for (const [k, a, c] of [[0.84, H - 6, H + 3.1], [0.6, H + 3.1, H + 6]]) {
      const q = lift(Q, k);
      q.forEach((p, i) => { const r = q[(i + 1) % 4], L = Math.hypot(r[0] - p[0], r[1] - p[1]), m = Math.max(1, Math.floor(L / 3.4));
        A.at(p[0], 0, p[1], -Math.atan2(r[1] - p[1], r[0] - p[0]), () => A.wall('stone', 0, L, a, c, Array.from({ length: m }, (_, j) => ({ kind: 'rect', x: (j + 0.5) * L / m, y: c - 2.6, w: 1.5, h: 2.0, depth: 0.25, trim: 0, sill: false, bars: [2, 1], lite: true })), o)); });
      A.cornice('trim', q, c, 0.35, 0.4, T); A.quad('concrete', ...q.map((p) => [p[0], c + 0.2, p[1]]), '#b3ab9c');
    }
    // flag banner hung over the balconies on the square front
    const p = w.toLocal(33.89704, 35.50696), e = b.pts.map((s, i) => [s, b.pts[(i + 1) % b.pts.length]]).filter(([s, t]) => Math.hypot(t[0] - s[0], t[1] - s[1]) > 12).sort((s, t) => dist(p, s) - dist(p, t))[0];
    if (!e) return true;
    const dx = e[1][0] - e[0][0], dz = e[1][1] - e[0][1], L = Math.hypot(dx, dz), W = Math.min(16.5, L - 0.8), h = 13, g = new THREE.PlaneGeometry(W, h, 32, 24), v = g.attributes.position;
    for (let i = 0; i < v.count; i++) { const x = v.getX(i) / W, y = v.getY(i) / h + 0.5; v.setZ(i, 0.35 * Math.sin(x * 9 + y * 3) * (1 - y) * 0.6 + 0.12 * Math.sin(y * 14 + x * 5) * (1 - y) + 0.35 * Math.sin(y * Math.PI)); v.setY(i, v.getY(i) - 0.35 * (1 - (2 * x) ** 2) * y); }
    g.computeVertexNormals(); const f = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: flagTexture(), side: THREE.DoubleSide, roughness: 0.9 })); let nx = dz / L, nz = -dx / L; const mx = (e[0][0] + e[1][0]) / 2, mz = (e[0][1] + e[1][1]) / 2, c0 = b.pts.reduce((s, q) => [s[0] + q[0] / b.pts.length, s[1] + q[1] / b.pts.length], [0, 0]);
    if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
    f.position.set(mx + nx * 1.45, 14.6, mz + nz * 1.45); f.rotation.y = Math.atan2(nx, nz); f.castShadow = f.receiveShadow = true; f.name = 'downtown'; scene.add(f);
    return true;
  },
};
const dist = (p, [a, b]) => Math.hypot((a[0] + b[0]) / 2 - p[0], (a[1] + b[1]) / 2 - p[1]);
