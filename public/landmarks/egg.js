// The Egg (OSM way 478036527): the shell of the City Center cinema, 1965, left as the war left it.
// Shape and staining after panoramas 501254291288787, 254076059845348 and 943507706419829.
const N1 = 44, N2 = 48;

export const egg = {
  build(A, w) {
    const b = w.buildings.find((q) => q.id === 478036527); if (!b) return false; b.custom = true;
    const xs = b.pts.map((p) => p[0]), zs = b.pts.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    const cx = (x0 + x1) / 2, W = (x1 - x0) / 2 + 0.6, L = z1 - z0 + 1.5; // rounded end north (-z), cut open to the south
    A.at(cx, 0, z1 + 0.4, 0, () => {
      const shell = (s, t, k) => { // s: 0 open south end .. 1 north nose; t: 0 bottom west .. 0.5 crown .. 1 bottom east
        const f = s < 0.6 ? 1 - 0.10 * ((0.6 - s) / 0.6) ** 2 : Math.max(0, 1 - ((s - 0.6) / 0.4) ** 2.7) ** (1 / 2.3), a = (t * 2 - 0.5) * Math.PI, c = Math.cos(a), n = Math.sin(a), e = 2 / 2.7;
        const X = -Math.sign(c) * Math.abs(c) ** e, Y = Math.sign(n) * Math.abs(n) ** (n < 0 ? 0.55 : e), H = Y > 0 ? 6.7 * (0.35 + 0.65 * f) + 0.9 * Math.sin(Math.min(1, s / 0.75) * Math.PI / 2)   : 6.2 * (0.35 + 0.65 * f), rag = k && s === 0 ? 0 : 0;
        return [X * W * f * k, 14.6 + Y * H * k, -s * L + rag];
      };
      const skin = (k, sEnd, mat, flip) => {
        const P = [], at = (i, j) => P[i][(j + N2) % N2];
        for (let i = 0; i <= N1; i++) { const u = i / N1, s = sEnd * (1 - (1 - u) ** 1.6); P.push(Array.from({ length: N2 }, (_, j) => { const p = shell(s, j / N2, k); if (i === 0) p[2] += (Math.sin(j * 2.7) + Math.sin(j * 5.1 + 1)) * 0.28 * (j > 6 && j < 42 ? 1 : 0.2) - 0.3; return p; })); }
        const nrm = (i, j) => { const a = at(Math.max(0, i - 1), j), c = at(Math.min(N1, i + 1), j), d = at(i, j - 1), e = at(i, j + 1), u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [e[0] - d[0], e[1] - d[1], e[2] - d[2]], n = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]], l = Math.hypot(...n); if (l < 1e-6) return [0, 0, -1];
          const p = at(i, j), g = (n[0] * p[0] + n[1] * (p[1] - 14.6) + n[2] * (p[2] + L * 0.4)) / l > 0 ? 1 / l : -1 / l; return n.map((q) => q * g * (flip ? -1 : 1)); };
        for (let i = 0; i < N1; i++) for (let j = 0; j < N2; j++) {
          const q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)], n = [nrm(i, j), nrm(i, j + 1), nrm(i + 1, j + 1), nrm(i + 1, j)], uv = [[i / N1, j / N2], [i / N1, (j + 1) / N2], [(i + 1) / N1, (j + 1) / N2], [(i + 1) / N1, j / N2]];
          // choose the winding that faces along the normal
          const a = q[0], b2 = q[1], c = q[2], d1 = [b2[0] - a[0], b2[1] - a[1], b2[2] - a[2]], d2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], f = (d1[1] * d2[2] - d1[2] * d2[1]) * n[0][0] + (d1[2] * d2[0] - d1[0] * d2[2]) * n[0][1] + (d1[0] * d2[1] - d1[1] * d2[0]) * n[0][2];
          if (f < 0) { q.reverse(); n.reverse(); uv.reverse(); } A.quad(mat, ...q, flip ? '#6e6b65' : '#ffffff', n, uv);
        }
        return P[0];
      };
      const rim = skin(1, 1, 'egg', false), inn = skin(0.93, 0.93, 'egg', true);
      for (let j = 0; j < N2; j++) { const k = (j + 1) % N2; A.quad('concrete', rim[j], rim[k], inn[k], inn[j], '#8d8a82'); A.quad('concrete', inn[j], inn[k], rim[k], rim[j], '#8d8a82'); }
      // raked auditorium floor and its beams, seen through the open end
      for (let k = 0; k < 9; k++) { const z = -1.2 - k * 2.1, y = 15.6 - k * 0.42, hw = W * 0.86; A.box('concrete', -hw, y - 0.35, z - 2.1, hw, y, z, '#6a6760'); }
      for (const s of [-0.62, -0.2, 0.2, 0.62]) A.box('concrete', s * W - 0.22, 10.2, -9, s * W + 0.22, 15.4, -0.9, '#7a776f');
      A.box('concrete', -W * 0.86, 12.1, -1.4, W * 0.86, 12.7, -0.7, '#84817a');
      for (let k = 0; k < 26; k++) { const j = 7 + Math.floor(k * 1.35), p = rim[j % N2], a = Math.sin(k * 7.3) * 0.5, l = 0.5 + 0.7 * Math.abs(Math.sin(k * 3.1)); A.quad('iron', [p[0], p[1], p[2]], [p[0] + 0.04, p[1], p[2]], [p[0] + 0.04 + a * 0.4, p[1] - l * 0.5, p[2] + l], [p[0] + a * 0.4, p[1] - l * 0.5, p[2] + l], '#6b4a38'); }
      // columns and the remains of the shopping-centre deck underneath
      const deck = 6.0, C = '#8b8880'; A.box('concrete', -W - 1.2, deck - 0.55, -L - 0.6, W + 1.2, deck, 2.2, C); A.box('concrete', -W - 1.25, deck, -L - 0.65, -W - 1.0, deck + 0.8, 2.2, C); A.box('concrete', W + 1.0, deck, -L * 0.7, W + 1.25, deck + 0.8, 2.2, C);
      for (let i = 0; i < 6; i++) for (const s of [-1, -0.36, 0.36, 1]) { const z = 1.2 - i * (L + 0.6) / 5, nose = i > 3 ? 1 - (i - 3) * 0.22 : 1; A.cbox('concrete', s * (W - 0.4), 0, z, 0.7, deck - 0.5, 0.7, '#7d7a72'); if (i < 5) A.cbox('concrete', s * (W - 2.2) * nose, deck, Math.max(z - 0.8, -L * 0.82), 0.6, 5.2, 0.75, '#7d7a72'); }
      A.box('dark', -W + 4, 0, -L + 3.4, W - 4, deck - 0.5, -5); A.box('concrete', -W + 5.4, deck, -L + 7, W - 5.4, 9.6, -7, '#66635c');
      for (let k = 0; k < 9; k++) { const z = -2 - k * 3.1, l = 1.2 + 1.5 * Math.abs(Math.sin(k * 3.7)); for (const s of [-1, 1]) if ((k * 7 + (s > 0 ? 3 : 0)) % 4) A.box('concrete', s * (W - 3.2) - 0.12, 0, z - l, s * (W - 3.2) + 0.12, deck - 0.6 - (k % 3) * 1.1, z, k % 2 ? '#7a776f' : '#8f8c84'); }
      // the square gap and broken stair on the north-east flank
      A.at(W * 0.86, 0, -L * 0.72, Math.PI / 2 + 0.35, () => { A.box('dark', -1.1, 11.6, -1.2, 1.1, 14.0, 0.42); A.box('concrete', -1.35, 11.35, -0.6, -1.1, 14.25, 0.55, '#8b8880'); A.box('concrete', 1.1, 11.35, -0.6, 1.35, 14.25, 0.55, '#8b8880'); A.box('concrete', -1.35, 14, -0.6, 1.35, 14.25, 0.55, '#8b8880'); for (let k = 0; k < 11; k++) A.box('concrete', 1.4 + k * 0.36, 11.2 - k * 0.52, 0.5, 1.8 + k * 0.36, 11.4 - k * 0.52, 1.9, '#928f87'); });
      // site hoarding, as in 2019
      const f = [[-W - 2.2, 3.2], [W + 2.2, 3.2], [W + 2.2, -L - 1.8], [-W - 2.2, -L - 1.8]], G = '#66635d';
      f.forEach((p, i) => { const q = f[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / 2.4); A.at(p[0], 0, p[1], -Math.atan2(q[1] - p[1], q[0] - p[0]), () => { for (let k = 0; k < n; k++) A.box('plain', k * l / n, 0.06, -0.04, (k + 1) * l / n - 0.03, 2.9, 0.04, k % 5 === 2 ? '#716e67' : G); A.box('iron', 0, 2.9, -0.06, l, 2.98, 0.06); }); });
      w.walls.addRing(f.map((p) => [cx + p[0], z1 + 0.4 + p[1]]), 3, b);
    });
  },
};
