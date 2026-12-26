// The building with the round colonnaded corner on the north side of the old souks (OSM way 194545767).
// Pale giant columns, dark balconies with red-brown soffits between them, dark round drum on the roof: after photos 851866995541001, 488009542616031 and panorama 474931100246965. Sizes estimated.
import { ringArea } from '../world.js';
const S = '#cdbd9e', T = '#d9ccb2', DARK = '#2a2521', G = 5.4, FL = 3.7, NF = 4, TOP = G + FL * NF;

export const corner = {
  build(A, w) {
    const b = w.buildings.find((q) => q.id === 194545767); if (!b || b.pts.length !== 4) return false; b.custom = true;
    const P = ringArea(b.pts) > 0 ? b.pts.slice().reverse() : b.pts.slice(), len = (i) => Math.hypot(P[(i + 1) % 4][0] - P[i][0], P[(i + 1) % 4][1] - P[i][1]);
    let k = 0; for (let i = 1; i < 4; i++) if (len(i) < len(k)) k = i; // the short edge is the end that is round in reality
    const p1 = P[k], p2 = P[(k + 1) % 4], far = P[(k + 2) % 4], back = P[(k + 3) % 4], unit = (a, c) => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [(c[0] - a[0]) / l, (c[1] - a[1]) / l]; };
    const d1 = unit(back, p1), d2 = unit(p2, far), n1 = [-d1[1], d1[0]], n2 = [-d2[1], d2[0]], bis = unit(d1, d2), M = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2], C = [M[0] + bis[0] * 7.4, M[1] + bis[1] * 7.4];
    const R = (p1[0] - C[0]) * n1[0] + (p1[1] - C[1]) * n1[1], a1 = Math.atan2(n1[1], n1[0]); let a2 = Math.atan2(n2[1], n2[0]); while (a2 < a1) a2 += 2 * Math.PI; if (a2 - a1 > Math.PI) a2 -= 2 * Math.PI;
    const N = 7, th = (i) => a1 + (a2 - a1) * i / N, on = (r, t) => [C[0] + Math.cos(t) * r, C[1] + Math.sin(t) * r], o = { tint: S, trim: T, frameTint: '#3a342d' };
    const run = (a, c, fn) => A.at(a[0], 0, a[1], -Math.atan2(c[1] - a[1], c[0] - a[0]), () => fn(Math.hypot(c[0] - a[0], c[1] - a[1])));
    // straight wings: tall base, four floors of narrow windows in shallow vertical strips
    const T1 = on(R, a1), T2 = on(R, a2);
    for (const [a, c] of [[T2, far], [far, back], [back, T1]]) run(a, c, (L) => {
      const m = Math.max(1, Math.round(L / 4.2)), bw = L / m, xs = Array.from({ length: m }, (_, i) => (i + 0.5) * bw);
      A.wall('stone', 0, L, 0, G, xs.map((x) => ({ kind: 'rect', x, y: 0.15, w: bw - 1.5, h: 3.7, trim: 0, bars: [2, 1], lite: true, depth: 0.45 })), o);
      A.wall('stone', 0, L, G, TOP + 0.9, xs.flatMap((x) => Array.from({ length: NF }, (_, f) => ({ kind: 'rect', x, y: G + f * FL + 0.8, w: 1.5, h: 2.3, trim: 0, bars: [2, 1], lite: true }))), o);
      for (const x of xs) for (const s of [-1, 1]) A.box('trim', x + s * 1.12 - 0.16, G + 0.4, 0, x + s * 1.12 + 0.16, TOP - 0.2, 0.16, T, false);
    });
    // round corner
    for (let i = 0; i < N; i++) {
      const e = (r, j) => on(r, th(j));
      run(e(R, i), e(R, i + 1), (L) => A.wall('stone', 0, L, 0, G, [{ kind: 'rect', x: L / 2, y: 0.25, w: L - 0.55, h: 3.9, trim: 0, bars: [1, 2], lite: true, depth: 0.4 }], o));
      run(e(R - 1.7, i), e(R - 1.7, i + 1), (L) => A.wall('plain', 0, L, G, TOP, Array.from({ length: NF }, (_, f) => ({ kind: 'rect', x: L / 2, y: G + f * FL + 0.3, w: L - 0.4, h: 2.7, trim: 0, bars: [2, 1], lite: true, depth: 0.1 })), { tint: DARK, frameTint: '#1d1a17' }));
      for (let f = 0; f <= NF; f++) { const y = G + f * FL, q = (r, j, h) => { const p = e(r, j); return [p[0], h, p[1]]; }, r0 = R - 1.75, r1 = f && f < NF ? R - 0.35 : R + 0.02;
        A.quad('plain', q(r0, i, y), q(r1, i, y), q(r1, i + 1, y), q(r0, i + 1, y), '#5a5650'); A.quad('plain', q(r0, i + 1, y - 0.3), q(r1, i + 1, y - 0.3), q(r1, i, y - 0.3), q(r0, i, y - 0.3), '#6a3a24'); A.quad('plain', q(r1, i, y - 0.3), q(r1, i + 1, y - 0.3), q(r1, i + 1, y), q(r1, i, y), f && f < NF ? '#2b2824' : T);
        if (f < NF) run(e(R - 0.45, i), e(R - 0.45, i + 1), (L) => A.railing(0, L, y, 0, 1.0, 0.42)); }
    }
    for (let i = 0; i <= N; i++) { const [x, z] = on(R - 0.12, th(i)); A.at(x, 0, z, 0, () => { A.lathe('trim', [[0.6, G], [0.6, G + 0.3], [0.47, G + 0.45], [0.46, G + 5], [0.4, TOP - 1.3]], 12, '#d6d3cb'); A.lathe('metal', [[0.42, TOP - 1.3], [0.5, TOP - 1.2], [0.46, TOP - 1.0], [0.72, TOP - 0.35], [0.72, TOP - 0.28]], 10, '#c4c8cc'); }); }
    const arc = Array.from({ length: 15 }, (_, i) => on(R, a1 + (a2 - a1) * i / 14)), ring = [...arc, far, back];
    A.sweep('trim', ring, [[0, G - 0.55], [0.12, G - 0.5], [0.4, G - 0.2], [0.4, G], [0, G + 0.08]], T); A.sweep('trim', ring, [[0.02, TOP - 0.3], [0.02, TOP + 0.4]], S);
    A.sweep('trim', ring, [[0.02, TOP + 0.3], [0.25, TOP + 0.45], [0.35, TOP + 0.8], [1.0, TOP + 1.0], [1.1, TOP + 1.35], [-0.4, TOP + 1.4], [-0.4, TOP + 0.9]], T);
    for (let i = 1; i < ring.length - 1; i++) { const a = ring[0], c = ring[i], d = ring[i + 1]; const up = (c[1] - a[1]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[1] - a[1]) > 0; const q = [a, c, d].map((p) => [p[0], TOP + 0.95, p[1]]); if (!up) q.reverse(); A.tri('concrete', ...q, '#b0a899'); }
    // drum with its flat green-black roof, and the set-back storeys behind it
    const y0 = TOP + 0.9, D = R - 1.5; A.at(C[0], 0, C[1], 0, () => {
      A.lathe('plain', [[D, y0], [D, y0 + 0.9]], 20, '#35302a'); A.lathe('glass', [[D - 0.15, y0 + 0.9], [D - 0.15, y0 + 5]], 20, '#5a4c44'); A.lathe('plain', [[D - 0.1, y0 + 3.7], [D + 0.05, y0 + 3.75], [D + 0.05, y0 + 4.7], [D, y0 + 5]], 20, DARK);
      for (let i = 0; i < 10; i++) { const t = i / 10 * 6.2832; A.at(Math.cos(t) * (D + 0.05), 0, Math.sin(t) * (D + 0.05), 0, () => A.lathe('metal', [[0.1, y0], [0.1, y0 + 5]], 5, '#b9b6ae')); }
      A.lathe('plain', [[D - 0.2, y0 + 4.95], [D + 0.8, y0 + 5.0], [D + 0.95, y0 + 5.15], [D + 0.9, y0 + 5.45], [D + 0.3, y0 + 5.55], [0, y0 + 5.7]], 24, '#34463d');
    });
    const cen = ring.reduce((s, p) => [s[0] + p[0] / ring.length, s[1] + p[1] / ring.length], [0, 0]), sh = (p, s) => { const c = [(C[0] + far[0] + back[0]) / 3, (C[1] + far[1] + back[1]) / 3]; return [c[0] + (p[0] - c[0]) * s, c[1] + (p[1] - c[1]) * s]; }, Q = [on(R, a2), far, back, on(R, a1)].map((p) => sh(p, 0.84));
    Q.forEach((p, i) => run(p, Q[(i + 1) % 4], (L) => { const m = Math.max(1, Math.round(L / 4.4)); A.wall('stone', 0, L, y0, y0 + 3.6, Array.from({ length: m }, (_, j) => ({ kind: 'rect', x: (j + 0.5) * L / m, y: y0 + 0.4, w: 2.2, h: 2.3, trim: 0, bars: [2, 1], lite: true, depth: 0.25 })), o); }));
    A.cornice('trim', Q, y0 + 3.6, 0.35, 0.5, '#c98a62'); A.quad('concrete', ...Q.map((p) => [p[0], y0 + 3.9, p[1]]), '#b0a899');
    for (let i = 0; i < 16; i++) { const [x, z] = on(R - 0.75, a1 + (a2 - a1) * i / 15); (w.hedges ||= []).push({ x, z, y: TOP + 1.2, a: -(a1 + (a2 - a1) * i / 15) + Math.PI / 2, s: 0.8, sy: 0.35, sz: 0.6 }); }
    return true;
  },
};
