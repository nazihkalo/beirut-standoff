// Armenian Catholic Cathedral of Saint Elias and Saint Gregory (OSM way 483174171): pale stone, red tiles, twelve-sided drum, clock tower,
// north portal with a gold mosaic at the head of a flight of steps. After panoramas 290841436014505, 848238265781355, 850256758899881 and 2960428957567211.
// The mosaic is a plain pattern in gold and blue, not a copy of the real picture. Heights estimated from the photos.
const S = '#d3d0c9', T = '#e2ded4', P0 = 2.6;

export const armenian = {
  build(A, w) {
    const b = w.buildings.find((q) => q.id === 483174171); if (!b) return false; b.custom = true;
    const o = { tint: S, trim: T, frameTint: '#4c4a48' }, f = w.toLocal(33.893068, 35.507553), a = Math.atan2(-0.102, -0.995);
    A.sweep('stone', b.pts, [[0.3, 0], [0.3, P0 - 0.25], [0.45, P0 - 0.2], [0.45, P0], [-1.5, P0 + 0.02]], '#cfc3ad');
    const win = (x, y, ww, h) => ({ kind: 'arch', x, y, w: ww, h, trim: 0.22, trimOut: 0.12, bars: [1, 4], lite: true, n: 8 }), triple = (y, h) => [win(-1.15, y, 0.7, h), win(0, y, 0.7, h + 1.1), win(1.15, y, 0.7, h)];
    // box with a gable towards +z and -z of the current frame
    const gable = (hw, z0, z1, y0, y1, rise, front, side) => {
      A.at(0, 0, z0, 0, () => { A.wall('stone', -hw, hw, y0, y1, front, o); A.tri('stone', [-hw, y1, 0], [hw, y1, 0], [0, y1 + rise, 0], S); for (const s of [-1, 1]) A.quad('trim', ...(s < 0 ? [[-hw - 0.35, y1 - 0.25, 0.25], [0, y1 + rise - 0.1, 0.25], [0, y1 + rise + 0.25, 0.25], [-hw - 0.35, y1 + 0.1, 0.25]] : [[0, y1 + rise - 0.1, 0.25], [hw + 0.35, y1 - 0.25, 0.25], [hw + 0.35, y1 + 0.1, 0.25], [0, y1 + rise + 0.25, 0.25]]), T); });
      A.at(0, 0, z1, Math.PI, () => { A.wall('stone', -hw, hw, y0, y1, front.length && side === 'both' ? front : [], o); A.tri('stone', [-hw, y1, 0], [hw, y1, 0], [0, y1 + rise, 0], S); });
      const L = z0 - z1; for (const s of [-1, 1]) A.at(s * hw, 0, (z0 + z1) / 2, s * Math.PI / 2, () => A.wall('stone', -L / 2, L / 2, y0, y1, Array.isArray(side) ? side : [], o));
      const e = 0.4, k = rise / hw; for (const s of [-1, 1]) { const q = [[s * (hw + e), y1 - e * k + 0.12, z0 + 0.3], [s * (hw + e), y1 - e * k + 0.12, z1 - 0.3], [0, y1 + rise + 0.12, z1 - 0.3], [0, y1 + rise + 0.12, z0 + 0.3]]; A.quad('roof', ...(s > 0 ? q : q.reverse()), '#d9a184'); }
    };
    A.at(f[0], 0, f[1], a, () => { // +z looks north to the street, +x west
      gable(4.2, 0, -15, P0, 10.6, 2.6, [{ kind: 'arch', x: 0, y: P0 + 0.02, w: 3.1, h: 5.4, depth: 0.8, fill: 'plain', fillTint: '#b8924a', trim: 0.5, trimOut: 0.22, sill: false, n: 16 }, ...triple(9.0, 1.1).map((q) => ({ ...q, x: q.x * 0.75, w: 0.5, trim: 0.12 }))], [win(0, 6.4, 0.9, 2.2)]);
      // door, lintel, columns and the pattern in the arch
      A.box('trim', -1.55, P0 + 3.3, -0.8, 1.55, P0 + 3.65, -0.5, T); for (const s of [-1, 1]) { A.box('plain', s * 0.62 - 0.6, P0 + 0.05, -0.78, s * 0.62 + 0.6, P0 + 3.3, -0.68, '#7a4526'); A.box('plain', s * 0.62 - 0.42, P0 + 0.4, -0.7, s * 0.62 + 0.42, P0 + 1.5, -0.64, '#643619'); A.box('plain', s * 0.62 - 0.42, P0 + 1.75, -0.7, s * 0.62 + 0.42, P0 + 3.0, -0.64, '#643619'); A.at(s * 1.85, 0, 0.32, 0, () => A.lathe('trim', [[0.24, P0], [0.24, P0 + 0.25], [0.16, P0 + 0.35], [0.15, P0 + 3.2], [0.27, P0 + 3.6], [0.27, P0 + 3.75]], 10, T)); }
      const cy = P0 + 3.87, fan = (r0, r1, z, tint, n = 20) => { for (let k = 0; k < n; k++) { const u = Math.PI * k / n, v = Math.PI * (k + 1) / n, q = (r, t) => [Math.cos(t) * r, cy + Math.sin(t) * r, z]; const c = typeof tint === 'function' ? tint(k) : tint; r0 ? A.quad('plain', q(r0, u), q(r1, u), q(r1, v), q(r0, v), c) : A.tri('plain', [0, cy, z], q(r1, u), q(r1, v), c); } };
      fan(1.3, 1.53, -0.78, (k) => (k % 2 ? '#2c4a78' : '#c9a24e')); fan(1.2, 1.3, -0.78, '#8a2f26'); fan(0, 1.2, -0.785, '#c79c45'); fan(0.62, 0.74, -0.775, '#ead9a6'); fan(0, 0.5, -0.775, (k) => (k % 5 < 2 ? '#ead9a6' : '#2c4a78'));
      for (const s of [-1, 1]) A.at(s * 6.2, 0, 0, 0, () => gable(2.2, -4, -15, P0, 8.6, 0.5, [win(0, 4.0, 0.8, 1.9)], [win(-2.6, 3.9, 0.8, 1.9), win(1.6, 3.9, 0.8, 1.9)]));
      A.at(0, 0, -22, Math.PI / 2, () => gable(7, 10.6, -10.6, P0, 11.6, 3.0, triple(4.6, 5.0).map((q) => ({ ...q, w: 0.85, x: q.x * 1.05 })), 'both'));
      A.at(0, 0, -29, 0, () => gable(6.4, 0, -4, P0, 9.2, 1.6, [], [])); // sanctuary and apse
      A.at(0, 0, -33, 0, () => { A.lathe('stone', [[5, P0], [5, 9.4]], 8, S, { phase: Math.PI / 8, smooth: false }); A.lathe('trim', [[5, 9.0], [5.4, 9.2], [5.4, 9.5], [4.9, 9.6]], 8, T, { phase: Math.PI / 8, smooth: false }); A.lathe('roof', [[5.3, 9.5], [0.1, 11.6]], 8, '#d9a184', { phase: Math.PI / 8, smooth: false }); });
      A.at(0, 0, -22, 0, () => { // drum
        const n = 12, R = 6.4, fw = 2 * R * Math.tan(Math.PI / n); for (let k = 0; k < n; k++) A.at(0, 0, 0, k / n * 2 * Math.PI, () => A.at(0, 0, R, 0, () => A.wall('stone', -fw / 2, fw / 2, 11.4, 17.6, [{ ...win(0, 14.3, 0.85, 2.0), trim: 0.16 }], o)));
        const ph = { phase: Math.PI / 12, smooth: false }, c = 1 / Math.cos(Math.PI / 12); A.lathe('trim', [[R * c, 17.3], [R * c + 0.5, 17.6], [R * c + 0.5, 17.9], [R * c, 18]], 12, T, ph); A.lathe('roof', [[R * c + 0.45, 17.9], [0.5, 22.6], [0, 22.7]], 12, '#d9a184', ph); A.cross(0, 22.6, 0, 2.2, '#d8d8d4', 'metal');
      });
      A.at(-1.2, 0, -1.6, 0, () => bell(A, 12.0, 1.15, 2.6, o)); // little open belfry on the front
      A.at(-7.4, 0, -33.2, 0, () => { // clock tower
        A.sides(4.4, 4.4, () => { A.wall('stone', -2.2, 2.2, 0, 24, [win(0, 8, 0.6, 1.8), ...[-0.55, 0.55].map((x) => win(x, 14.2, 0.55, 1.8)), ...[-0.8, 0, 0.8].map((x) => win(x, 20.6, 0.5, 1.9))].map((q) => ({ ...q, trim: 0.12 })), o);
          const y = 18.2; for (let k = 0; k < 18; k++) { const u = k / 18 * 6.2832, v = (k + 1) / 18 * 6.2832, q = (r, t, z) => [Math.cos(t) * r, y + Math.sin(t) * r, z]; A.tri('frame', [0, y, 0.1], q(1.05, u, 0.1), q(1.05, v, 0.1), '#ece6d8'); A.quad('metal', q(1.05, u, 0.14), q(1.2, u, 0.14), q(1.2, v, 0.14), q(1.05, v, 0.14), '#3b3a38'); } A.box('plain', -0.05, y, 0.12, 0.05, y + 0.8, 0.14, '#222'); A.box('plain', 0, y - 0.05, 0.12, 0.55, y + 0.05, 0.14, '#222'); });
        A.cornice('trim', [[-2.2, -2.2], [2.2, -2.2], [2.2, 2.2], [-2.2, 2.2]], 23.7, 0.6, 0.45, T); A.quad('concrete', [-2.2, 24.2, 2.2], [2.2, 24.2, 2.2], [2.2, 24.2, -2.2], [-2.2, 24.2, -2.2], T); bell(A, 24.2, 1.8, 3.6, o);
      });
      // terrace, steps and fence towards the street
      A.box('trim', -5.6, 0, 0, 5.6, P0, 3.2, '#cfc6b4', false); for (let k = 0; k < 13; k++) A.box('trim', -3.2, 0, 3.2 + k * 0.33, 3.2, P0 - (k + 1) * 0.19, 3.2 + (k + 1) * 0.33, k % 2 ? '#d5ccba' : '#cbc2b0', false);
      for (const s of [-1, 1]) { A.box('trim', s * 3.45 - 0.25, 0, 3.2, s * 3.45 + 0.25, 1.5, 7.7, '#d9d0bf'); A.railing(s > 0 ? 3.7 : -5.6, s > 0 ? 5.6 : -3.7, P0, 3.1, 1.0, 0.25); A.railing(s > 0 ? 3.7 : -8.4, s > 0 ? 8.4 : -3.7, 0, 7.6, 1.9, 0.3); }
      const sn = Math.sin(a), cs = Math.cos(a), at = (x, z) => [f[0] + x * cs + z * sn, f[1] - x * sn + z * cs]; w.walls.addRing([at(-5.6, 0), at(-5.6, 3.3), at(-3.8, 7.6), at(3.8, 7.6), at(5.6, 3.3), at(5.6, 0)], 2.6, { landmark: true });
    });
    return true;
  },
};
function bell(A, y, r, h, o) { // eight-sided open belfry with a tiled cap and a cross
  for (let k = 0; k < 8; k++) { const t = (k + 0.5) / 8 * 2 * Math.PI; A.at(Math.sin(t) * r, 0, Math.cos(t) * r, t, () => A.box('trim', -r * 0.17, y + 0.3, -r * 0.12, r * 0.17, y + h, r * 0.12, T, false)); }
  const p = { phase: Math.PI / 8, smooth: false }; A.lathe('trim', [[r * 1.25, y], [r * 1.25, y + 0.35], [0, y + 0.36]], 8, T, p); A.lathe('dark', [[r * 0.45, y + 0.3], [r * 0.45, y + h]], 6, '#fff');
  A.lathe('trim', [[r * 0.8, y + h - 0.05], [r * 1.3, y + h], [r * 1.35, y + h + 0.25]], 8, T, p); A.lathe('roof', [[r * 1.4, y + h + 0.22], [0.08, y + h + r * 1.1]], 8, '#d9a184', p); A.cross(0, y + h + r * 1.05, 0, r * 0.9, '#d8d8d4', 'metal');
}
