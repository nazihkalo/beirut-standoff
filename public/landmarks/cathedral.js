// St George Maronite Cathedral (OSM way 25875026) and its campanile (478036517), next to the mosque.
// Front modelled after photos 529942104849562 and 1449428005392207 (kaartcam, ronfarra), tower top after panoramas 300551924885196 and 375930333790108.
// The front bays hidden by trees follow the building's known model, Santa Maria Maggiore in Rome.
import { outline, rectPath } from './arch.js';

const OLD = '#c8baa0', TRIM = '#d3c8b2', NEW = '#e8cf9a', NEWT = '#eadbb8', WHITE = '#f1ede4';

export const cathedral = {
  build(A, w) {
    const b = w.buildings.find((q) => q.id === 25875026), t = w.buildings.find((q) => q.id === 478036517);
    if (!b) return false;
    // The front is the street edge: the first edge of the outline, running west to east.
    const [p, q] = b.pts, W = Math.hypot(q[0] - p[0], q[1] - p[1]), a = -Math.atan2(q[1] - p[1], q[0] - p[0]);
    b.custom = true;
    A.at((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, a, () => { front(A, W); body(A, W); });
    if (t) {
      t.custom = true; const n = t.pts.length, c = t.pts.reduce((s, r) => [s[0] + r[0] / n, s[1] + r[1] / n], [0, 0]);
      A.at(c[0], 0, c[1] , a, () => { campanile(A); // stone balustrade with ball finials beside the tower, as in the photo
        A.at(-6.6, 0, -4.4, Math.PI / 2, () => { A.box('stone', -10, 0, -0.25, 10, 0.75, 0.25, NEW); A.balustrade(-10, 10, 0.75, 0, 0.95, WHITE, 0.3); for (let k = 0; k <= 5; k++) A.at(-10 + k * 4, 0, 0, 0, () => { A.cbox('trim', 0, 0.75, 0, 0.42, 1.1, 0.42, WHITE); A.lathe('trim', [[0.1, 1.85], [0.09, 1.95], [0.2, 2.1], [0.22, 2.2], [0.15, 2.36], [0, 2.42]], 10, WHITE); }); }); });
      const g = (x, z) => [c[0] + x * Math.cos(a) + z * Math.sin(a), c[1] - x * Math.sin(a) + z * Math.cos(a)]; w.walls.add(g(-6.6, 5.6), g(-6.6, -14.4), 1.7, t);
    }


  },
};

const AISLE = 11.5;

function front(A, W) {
  const H = W / 2, S = 6.2, C = H - S, o = { tint: OLD, trim: TRIM }, G = 1.0, E1 = 10.2, E2 = 12.2, U = 19.6, V = 21.8;
  // The front block is 7 m deep: an open portico below, a glazed loggia above.
  A.box('trim', -H - 0.5, 0, -7, H + 0.5, G * 0.35, 1.9, TRIM); A.box('trim', -H - 0.3, 0, -7, H + 0.3, G * 0.7, 1.45, TRIM); A.box('trim', -H, 0, -7, H, G, 1.0, TRIM);
  for (const s of [-1, 1]) {
    // side towers, lower order: a door-height opening with a window over it
    const cx = s * (H - S / 2), x0 = cx - S / 2, x1 = cx + S / 2;
    A.wall('stone', x0, x1, G, E1, [{ kind: 'rect', x: cx, y: G + 0.02, w: 2.1, h: 4.6, depth: 0.7, fill: 'dark', trim: 0.32, trimOut: 0.14, ped: 'tri', sill: false }, { kind: 'rect', x: cx, y: 7.4, w: 1.7, h: 1.5, trim: 0.2, bars: [2, 2] }], o);
    A.wall('stone', x0, x1, E2, U, [{ kind: 'rect', x: cx, y: E2 + 1.6, w: 1.9, h: 3.4, trim: 0.28, trimOut: 0.16, ped: 'arc', bars: [2, 4], sillOut: 0.3 }], o);
    for (const e of [x0 + 0.55, x1 - 0.55]) { A.pilaster('stone', e, 1.0, G, E1, 0.28, OLD); A.pilaster('stone', e, 0.95, E2 + 0.5, U, 0.24, OLD); }
  }
  // Portico: five openings between columns; the wall behind has three doors.
  const bays = 5, bw = 2 * C / bays;
  for (let i = 0; i <= bays; i++) { const x = -C + i * bw; if (i && i < bays) { A.box('stone', x - 0.62, G, -0.9, x + 0.62, E1, 0.15, OLD); A.column(x, 0.55, G, E1, 0.46, TRIM); } }
  for (let i = 0; i < bays; i++) {
    const x = -C + (i + 0.5) * bw, g = bw - 1.24; A.box('stone', x - g / 2, 8.3, -0.7, x + g / 2, E1, 0, OLD);
    for (const s of [-1, 1]) A.column(x + s * (g / 2 - 0.28), -0.35, G, 8.3, 0.25, TRIM, { n: 10 });
    A.railing(x - g / 2 + 0.5, x + g / 2 - 0.5, G, -0.35, 2.7, 0.17);
  }
  A.at(0, 0, -5.4, 0, () => A.wall('stone', -C, C, G, E1, [-1, 0, 1].map((k) => ({ kind: 'rect', x: k * bw * 1.5, y: G + 0.02, w: k ? 2 : 2.6, h: k ? 4.8 : 6, depth: 0.35, fill: 'plain', fillTint: '#4a2f1d', trim: 0.3, ped: k ? 'tri' : 'arc', sill: false })), o));
  for (const s of [-1, 1]) A.at(s * C, 0, 0, -s * Math.PI / 2, () => A.wall('stone', s > 0 ? -5.4 : 0, s > 0 ? 0 : 5.4, G, E1, [], o));
  A.quad('trim', [-C, E1 - 0.02, 0], [-C, E1 - 0.02, -5.4], [C, E1 - 0.02, -5.4], [C, E1 - 0.02, 0], TRIM);
  // outer sides of the front block
  for (const [x, an, s] of [[-H, -Math.PI / 2, -1], [H, Math.PI / 2, 1]]) A.at(x, 0, -3.5, an, () => {
    A.wall('stone', -3.5, 3.5, 0, E1, [{ kind: 'rect', x: 0, y: 3, w: 1.9, h: 3.2, trim: 0.28, bars: [2, 3] }], o); A.wall('stone', -3.5, 3.5, E2, U, [{ kind: 'rect', x: 0, y: E2 + 1.6, w: 1.9, h: 3.4, trim: 0.28, trimOut: 0.16, ped: 'arc', bars: [2, 4] }], o);
    for (const e of [-2.95, 2.95]) { A.pilaster('stone', e, 1, G, E1, 0.28, OLD); A.pilaster('stone', e, 0.95, E2 + 0.5, U, 0.24, OLD); }
  });
  // first entablature, breaking forward over the middle
  const plan = [[-H, 0], [-C, 0], [-C, 0.95], [C, 0.95], [C, 0], [H, 0], [H, -7], [-H, -7]];
  A.sweep('stone', plan, [[0, E1], [0.3, E1], [0.3, E1 + 0.45], [0.36, E1 + 0.45], [0.36, E1 + 1.15]], OLD); A.cornice('trim', plan, E1 + 1.05, E2 - E1 - 1.05, 0.95, TRIM, { dentils: 0.42 });
  A.box('trim', -H, E2 - 0.06, -7, H, E2 + 0.01, 0.9, TRIM);
  // loggia: a tall arched window between two square-headed ones, all glazed with fine bars
  A.at(0, 0, 0.45, 0, () => {
    A.wall('stone', -C, C, E2, V + 0.4, [
      { kind: 'arch', x: 0, y: E2 + 1.05, w: 3.7, h: 8.2, trim: 0.42, trimOut: 0.2, bars: [6, 8], fan: 6, bar: 0.055, depth: 0.5, n: 16 },
      ...[-1, 1].flatMap((s) => [{ kind: 'rect', x: s * 4.0, y: E2 + 1.05, w: 1.9, h: 5.3, trim: 0.26, bars: [3, 7], bar: 0.05, depth: 0.5, ped: 'flat' }, { kind: 'rect', x: s * 6.65, y: E2 + 1.05, w: 1.35, h: 5.3, trim: 0.2, bars: [2, 7], bar: 0.05, depth: 0.5 }])], o);
    for (const x of [2.62, 5.42]) for (const s of [-1, 1]) A.column(s * x, 0.5, E2 + 0.9, U, 0.3, TRIM, { n: 12 });
    A.balustrade(-C, C, E2, 0.72, 1.0, TRIM, 0.34);
    for (const s of [-1, 1]) A.box('stone', s * C - 0.05, E2, -0.45, s * C + 0.05, V, 0, OLD);
  });
  const plan2 = [[-H, 0], [-C, 0], [-C, 0.7], [-2.7, 0.7], [-2.7, 0.7], [2.7, 0.7], [C, 0.7], [C, 0], [H, 0], [H, -7], [-H, -7]].filter((p, i, r) => !i || p[0] !== r[i - 1][0] || p[1] !== r[i - 1][1]);
  // second entablature is cut by the central arch, so it is drawn as side runs and one arched pediment run
  const side = (x0, x1, z) => { const s = [[x0, z], [x1, z]]; A.sweep('stone', s, [[0, U], [0.26, U], [0.26, U + 1.2]], OLD, false); A.cornice('trim', s, U + 1.1, V - U - 1.1, 0.8, TRIM, { dentils: 0.42, closed: false }); };
  A.sweep('stone', [[-C, -7], [-H, -7], [-H, 0], [-C, 0], [-C, 0.45], [-2.4, 0.45]].slice(1), [[0, U], [0.26, U], [0.26, U + 1.2]], OLD, false); A.cornice('trim', [[-H, -7], [-H, 0], [-C, 0], [-C, 0.55], [-2.4, 0.55]], U + 1.1, V - U - 1.1, 0.8, TRIM, { dentils: 0.42, closed: false });
  A.sweep('stone', [[2.4, 0.45], [C, 0.45], [C, 0], [H, 0], [H, -7]], [[0, U], [0.26, U], [0.26, U + 1.2]], OLD, false); A.cornice('trim', [[2.4, 0.55], [C, 0.55], [C, 0], [H, 0], [H, -7]], U + 1.1, V - U - 1.1, 0.8, TRIM, { dentils: 0.42, closed: false });
  // pediment with raking mouldings, attic block and cross
  const PH = 3.6, z0 = 0.45, pc = C + 0.7; A.slab('stone', [[-C, V], [C, V], [0, V + PH * C / pc]], -0.6, z0, OLD);
  for (const s of [-1, 1]) { const L = Math.hypot(pc, PH), an = Math.atan2(PH, pc), c = Math.cos(an), n = Math.sin(an); // raking cornice as stacked bars
    for (const [lo, hi, ou] of [[0, 0.22, 0.35], [0.22, 0.42, 0.72], [0.42, 0.6, 0.92]]) { const P = (u, v, z) => [s * (pc - u * c + v * n * 0) , V + u * n + v / c, z], u1 = L; const f = [P(0, lo, z0 + ou), P(u1, lo, z0 + ou), P(u1, hi, z0 + ou), P(0, hi, z0 + ou)], bk = [P(0, lo, -0.6), P(u1, lo, -0.6), P(u1, hi, -0.6), P(0, hi, -0.6)];
      const Q = (a, b, d, e) => (s < 0 ? A.quad('trim', a, b, d, e, TRIM) : A.quad('trim', e, d, b, a, TRIM)); Q(...f); Q(f[3], f[2], bk[2], bk[3]); Q(bk[0], bk[1], f[1], f[0]); } }
  A.slab('trim', outline('arch', 0, V + 0.5, 1.5, 1.7, 10), z0, z0 + 0.12, TRIM);
  A.cbox('stone', 0, V + PH - 0.3, -0.1, 2.0, 1.8, 1.5, OLD); A.cbox('trim', 0, V + PH + 1.5, -0.1, 2.4, 0.28, 1.9, TRIM); A.cross(0, V + PH + 1.78, -0.1, 2.6);
  A.box('trim', -H, V - 0.1, -7, H, V, 0.4, TRIM);
  A.at(0, 0, -7, Math.PI, () => A.wall('stone', -H, H, AISLE, V, [-1, 1].map((k) => ({ kind: 'arch', x: k * (H - 3), y: 15.4, w: 1.5, h: 3.2, trim: 0.2, bars: [2, 4] })), o)); // back of the front block, above the aisles
  A.at(0, 0, -0.6, Math.PI, () => A.face('stone', [[-pc, V], [pc, V], [0, V + PH + 0.5]], [], 0, OLD));
  // twin belfries
  for (const s of [-1, 1]) A.at(s * (H - S / 2 + 0.05), 0, -3.1, 0, () => {
    const B0 = V, B1 = V + 5.6, d = 5.5;
    A.sides(d, d, () => { A.wall('stone', -d / 2, d / 2, B0, B1, [{ kind: 'arch', x: 0, y: B0 + 1.35, w: 1.6, h: 3.1, fill: 'none', depth: 0.5, trim: 0.2, trimOut: 0.1 }], o); for (const e of [-1, 1]) A.pilaster('stone', e * (d / 2 - 0.42), 0.72, B0 + 0.3, B1, 0.16, OLD); A.railing(-0.8, 0.8, B0 + 1.35, -0.3, 0.9, 0.2); });
    A.cbox('dark', 0, B0, 0, d - 1.4, 1.3, d - 1.4); A.cbox('dark', 0, B1 - 0.4, 0, d - 1.0, 0.3, d - 1.0);
    A.lathe('metal', [[0.62, B0 + 2.0], [0.55, B0 + 2.2], [0.4, B0 + 2.8], [0.3, B0 + 3.2], [0, B0 + 3.35]], 14, '#6b5534'); A.cbox('iron', 0, B0 + 3.3, 0, d - 1, 0.12, 0.12);
    A.cornice('trim', rectPath(-d / 2, -d / 2, d / 2, d / 2), B1, 0.75, 0.75, TRIM, { dentils: 0.4 });
    A.lathe('roof', [[(d / 2 + 0.6) * 1.414, B1 + 0.74], [0.45, B1 + 1.7]], 4, '#a08a68', { phase: Math.PI / 4, smooth: false }); A.cbox('trim', 0, B1 + 1.5, 0, 0.7, 0.9, 0.7, TRIM); A.cross(0, B1 + 2.4, 0, 1.5);
  });
}

function body(A, W) {
  const H = W / 2, N = 7.4, Z0 = -7, Z1 = -50, L = Z0 - Z1, AH = AISLE, NH = 19, o = { tint: OLD, trim: TRIM }, n = 7;
  for (const s of [-1, 1]) {
    A.at(s * (H - 0.4), 0, (Z0 + Z1) / 2, s * Math.PI / 2, () => {
      const ops = Array.from({ length: n }, (_, i) => ({ kind: 'arch', x: -L / 2 + (i + 0.5) * L / n, y: 3.6, w: 1.9, h: 5, trim: 0.26, bars: [3, 6], bar: 0.05, sillOut: 0.25 }));
      A.wall('stone', -L / 2, L / 2, 0, AH, ops, o); A.box('trim', -L / 2, 0, 0, L / 2, 1.1, 0.18, TRIM);
      for (let i = 0; i <= n; i++) A.pilaster('stone', Math.max(-L / 2 + 0.5, Math.min(L / 2 - 0.5, -L / 2 + i * L / n)), 0.95, 1.1, AH - 0.2, 0.3, OLD);
      A.cornice('trim', [[-L / 2, 0.2], [L / 2, 0.2]], AH - 0.2, 0.9, 0.6, TRIM, { closed: false, dentils: 0.5 });
      A.box('stone', -L / 2, AH + 0.6, -0.35, L / 2, AH + 1.5, 0.05, OLD); A.box('trim', -L / 2, AH + 1.5, -0.45, L / 2, AH + 1.68, 0.15, TRIM);
    });
    A.at(s * N, 0, (Z0 + Z1) / 2, s * Math.PI / 2, () => {
      A.wall('stone', -L / 2, L / 2, AH + 1.6, NH, Array.from({ length: n }, (_, i) => ({ kind: 'arch', x: -L / 2 + (i + 0.5) * L / n, y: AH + 3.2, w: 1.7, h: 3.2, trim: 0.2, bars: [2, 4] })), o);
      for (let i = 0; i <= n; i++) A.box('stone', -L / 2 + i * L / n - 0.35, AH + 1.6, 0, -L / 2 + i * L / n + 0.35, NH, 0.22, OLD);
      A.cornice('trim', [[-L / 2, 0], [L / 2, 0]], NH, 0.7, 0.6, TRIM, { closed: false });
    });
    const y0 = AH + 1.0, y1 = AH + 2.6, xo = s * (H - 0.8), xi = s * N, q = [[xo, y0, Z0], [xo, y0, Z1], [xi, y1, Z1], [xi, y1, Z0]]; if (s < 0) q.reverse(); A.quad('roof', ...q, '#a5694a');
    const e = [[s * (N + 0.7), NH + 0.62, Z0], [s * (N + 0.7), NH + 0.62, Z1], [0, NH + 4.1, Z1], [0, NH + 4.1, Z0]]; if (s < 0) e.reverse(); A.quad('roof', ...e, '#a5694a');
  }
  // back wall and apse
  A.at(0, 0, Z1, Math.PI, () => { A.wall('stone', -H + 0.4, H - 0.4, 0, AH + 1.5, [-1, 1].map((s) => ({ kind: 'arch', x: s * 10.3, y: 3.6, w: 1.9, h: 5, trim: 0.26, bars: [3, 6] })), o); A.face('stone', [[-N, AH], [N, AH], [N, NH + 0.6], [0, NH + 4.05], [-N, NH + 0.6]], [], 0.01, OLD); });
  A.at(0, 0, Z1, 0, () => { A.lathe('stone', [[5, 0], [5, 12.5]], 28, OLD); A.lathe('trim', [[5, 12.3], [5.4, 12.5], [5.4, 12.8], [5.7, 13], [5.7, 13.2]], 28, TRIM); A.lathe('roof', [[5.7, 13.2], [0, 16]], 28, '#a5694a'); });
}

/** Campanile, 72 m to the cupola: buttressed base, two window stages, white belfry and cupola. */
function campanile(A) {
  const o = { tint: NEW, trim: WHITE, frameTint: '#f1ede4' }, d = 8.2, d2 = 7.0, d3 = 6.5, R = (x) => rectPath(-x / 2, -x / 2, x / 2, x / 2);
  const crossPlan = (d, k, e) => { const a = d / 2, b = a - k; return [[-a - e, a + e], [-b, a + e], [-b, a], [b, a], [b, a + e], [a + e, a + e], [a + e, b], [a, b], [a, -b], [a + e, -b], [a + e, -a - e], [b, -a - e], [b, -a], [-b, -a], [-b, -a - e], [-a - e, -a - e], [-a - e, -b], [-a, -b], [-a, b], [-a - e, b]]; };
  const K = 1.55, cp = crossPlan(d, K, 0.36);
  A.sides(d, d, () => {
    A.wall('stone', -d / 2, d / 2, 0, 28, [
      { kind: 'rect', x: 0, y: 3.4, w: 2.3, h: 4.9, trim: 0.3, trimOut: 0.12, fill: 'stone', fillTint: '#d9c79c', depth: 0.25 },
      { kind: 'rect', x: 0, y: 12.4, w: 2.0, h: 5.2, trim: 0.32, trimOut: 0.18, ped: 'tri', bars: [3, 5], sillOut: 0.45 },
      ...[-1, 0, 1].map((k) => ({ kind: 'arch', x: k * 1.25, y: 22.2, w: 0.78, h: 2.6, trim: 0.12, trimOut: 0.07, depth: 0.45, fill: 'dark' }))], o);
    A.balustrade(-0.95, 0.95, 12.45, 0.1, 0.9, WHITE, 0.26);
  });
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const c = d / 2 - K / 2 + 0.18; A.cbox('stone', x * c, 0, z * c, K + 0.36, 25.2, K + 0.36, NEW); A.cbox('trim', x * c, 0, z * c, K + 0.7, 0.9, K + 0.7, NEWT); A.cbox('trim', x * (d / 2 - 0.35), 28.0, z * (d / 2 - 0.35), 1.35, 1.25, 1.35, NEWT); A.cbox('trim', x * (d / 2 - 0.35), 29.25, z * (d / 2 - 0.35), 1.1, 0.25, 1.1, NEWT); }
  A.sweep('trim', cp, [[0, 9.9], [0.12, 10], [0.12, 10.3], [0, 10.4]], NEWT);
  A.sweep('trim', cp, [[0, 20.2], [0.14, 20.2], [0.3, 20.5], [0.3, 20.8], [0, 20.95]], NEWT);
  A.sweep('trim', cp, [[0, 25.2], [0.1, 25.2], [0.1, 25.7], [0.2, 25.75], [0.2, 26.2], [0, 26.2], [0, 26.7]], NEWT); A.cornice('trim', cp, 26.5, 1.5, 0.95, NEWT, { dentils: 0.4 });
  A.box('trim', -d / 2 - 0.4, 27.8, -d / 2 - 0.4, d / 2 + 0.4, 28, d / 2 + 0.4, NEWT);
  // second stage: one tall arched window a side, white surround with small columns
  A.sides(d2, d2, () => {
    A.wall('stone', -d2 / 2, d2 / 2, 28, 40, [{ kind: 'arch', x: 0, y: 29.5, w: 2.7, h: 8, trim: 0.42, trimOut: 0.2, bars: [4, 7], bar: 0.075, fan: 6, depth: 0.55, trimReveal: true, sillOut: 0.35, n: 14 }], o);
    A.balustrade(-1.3, 1.3, 29.52, -0.12, 1.0, WHITE, 0.26); for (const s of [-1, 1]) { A.box('stone', s * (d2 / 2 - 0.5) - 0.5, 28, 0, s * (d2 / 2 - 0.5) + 0.5, 40, 0.2, NEW, false); A.cbox('trim', s * 1.72, 35.8, 0.16, 0.62, 0.22, 0.5, WHITE); }
    A.slab('trim', [[-0.25, 37.4], [0.25, 37.4], [0.36, 38.35], [-0.36, 38.35]], 0, 0.36, WHITE);
  });
  A.cornice('trim', R(d2 + 0.4), 39.2, 1.1, 0.7, NEWT, { dentils: 0.4 });
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) A.cbox('trim', x * (d2 / 2 - 0.3), 40.3, z * (d2 / 2 - 0.3), 0.95, 0.9, 0.95, NEWT);
  // upper shaft with two small windows
  A.sides(d3, d3, () => {
    A.wall('stone', -d3 / 2, d3 / 2, 40.2, 58.6, [{ kind: 'arch', x: 0, y: 43.4, w: 1.25, h: 3.3, trim: 0.22, bars: [2, 4], sillOut: 0.25 }, { kind: 'rect', x: 0, y: 50.6, w: 1.2, h: 1.9, trim: 0.22, bars: [2, 2], sillOut: 0.25 }], o);
    for (const s of [-1, 1]) A.box('stone', s * (d3 / 2 - 0.55) - 0.55, 40.2, 0, s * (d3 / 2 - 0.55) + 0.55, 57, 0.2, NEW, false); A.box('trim', -d3 / 2, 48.4, 0, d3 / 2, 48.7, 0.26, NEWT);
  });
  A.cornice('trim', R(d3 + 0.4), 56.8, 0.5, 0.25, NEWT); A.cornice('trim', R(d3 + 0.4), 57.8, 1.6, 1.25, WHITE, { dentils: 0.42 }); A.cbox('trim', 0, 59.2, 0, d3 + 1, 0.2, d3 + 1, WHITE);
  A.sides(d3 + 1.5, d3 + 1.5, (l) => A.balustrade(-l / 2, l / 2, 59.4, -0.1, 0.95, WHITE, 0.4));
  // belfry
  const d4 = 4.5; A.sides(d4, d4, () => {
    A.wall('trim', -d4 / 2, d4 / 2, 59.3, 66.2, [{ kind: 'arch', x: 0, y: 60.9, w: 1.75, h: 4.1, fill: 'none', depth: 0.6, trim: 0.24, trimOut: 0.14 }], { tint: WHITE, trim: WHITE });
    for (const s of [-1, 1]) A.pilaster('trim', s * (d4 / 2 - 0.4), 0.66, 59.6, 66.1, 0.2, WHITE);
  });
  A.cbox('dark', 0, 59.4, 0, d4 - 1.4, 1.45, d4 - 1.4); A.cbox('dark', 0, 65.6, 0, d4 - 1.2, 0.4, d4 - 1.2); A.lathe('metal', [[0.72, 62], [0.6, 62.25], [0.45, 63], [0.32, 63.5], [0, 63.7]], 16, '#6b5534'); A.cbox('iron', 0, 63.6, 0, d4 - 1, 0.14, 0.14);
  A.cornice('trim', R(d4 + 0.3), 66.1, 1.0, 0.8, WHITE, { dentils: 0.36 });
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) A.at(x * d4 / 2, 67.1, z * d4 / 2, 0, () => A.lathe('trim', [[0.3, 0], [0.3, 0.35], [0.12, 0.45], [0.28, 0.75], [0.2, 1.0], [0, 1.35]], 10, WHITE));
  A.lathe('trim', [[2.35, 67], [2.35, 67.3], [2.1, 67.4], [2.1, 68.2], [2.3, 68.3], [2.3, 68.5]], 8, WHITE, { phase: Math.PI / 8, smooth: false });
  A.lathe('metal', [[2.25, 68.5], [2.15, 69.1], [1.85, 69.9], [1.35, 70.6], [0.8, 71.1], [0.5, 71.4], [0.5, 72.1], [0.66, 72.2], [0.4, 72.5], [0.14, 73], [0.2, 73.2], [0, 73.4]], 24, '#c9cdc9');
  A.cross(0, 73.2, 0, 3.4);
}
