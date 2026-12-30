// Two towers beside the highway: the National Bank of Bahrain with its rounded blue-green fronts between cream piers, and Zamil Tower, cream stone round a curved glass front, narrower in the middle than at its foot.
import { curve, sheet, skins, walls, lid, solid, letters, grow, ring } from './landmarks-b-kit.js';

const NBB = [[136.2, -252.6], [140, -252.4], [140.4, -256.7], [143, -260.2], [146.9, -261.9], [152.2, -261], [152.4, -264.7], [158.5, -264.3], [158.1, -259.8], [158.9, -255.7], [163.5, -248.8], [170.2, -241.5], [172.1, -240.2], [176.6, -239.6], [176, -233.6], [172.1, -234], [172.2, -229.9], [169.8, -225.6], [165.3, -223.6], [159.8, -224.9], [159.5, -221.4], [153.4, -221.8], [153.8, -226.3], [150.3, -233.8], [144.1, -242.3], [140.3, -246.2], [135.8, -246.5]], PIERS = [[155.3, -263], [175, -236.7], [156.6, -223], [137.2, -249.5]];
function bank(B, y0, near) {
  const stone = (a, b) => PIERS.some((p) => Math.hypot((a[0] + b[0]) / 2 - p[0], (a[1] + b[1]) / 2 - p[1]) < 3.6); walls(B, 'bank', NBB, y0 + 14, y0 + 96, 3, 7.8, '#fff', (a, b) => (stone(a, b) ? 'white' : 'bank'));
  // Piers a little higher than the glass, a cream ring on top and a mast.
  for (const [x, z] of PIERS) B.at(x, y0, z, 0.63, () => { B.box('white', -3.3, 0, -3.3, 3.3, 98, 3.3, '#e2d3b6'); if (near) for (const u of [-1.1, 1.1]) for (const s of [-1, 1]) { B.box('white', u - 0.25, 14, s * 3.3 - 0.12, u + 0.25, 96, s * 3.3 + 0.12, '#b9a784'); B.box('white', s * 3.3 - 0.12, 14, u - 0.25, s * 3.3 + 0.12, 96, u + 0.25, '#b9a784'); } });
  walls(B, 'white', grow(NBB, 0.4), y0 + 94.5, y0 + 97, 9, 9, '#e2d3b6'); lid(B, 'white', NBB, y0 + 95.5, '#bdb39d'); B.at(156.2, y0 + 95.5, -243.1, 0, () => { B.lathe('white', [[7.5, 0], [7.5, 5.4], [0.02, 5.6]], near ? 16 : 6, '#d9ccb2'); B.lathe('white', [[0.35, 5.4], [0.12, 19]], 5, '#d9dcdc'); });
}
export const nbb = { id: 'nbb-tower', name: 'National Bank of Bahrain', at: [26.23618, 50.57716], r: 24, replaces: [1360205830, 1360205831],
  build(A, ctx) {
    const y0 = ctx.y, foot = ctx.buildings.get(1360205831)?.pts; skins(ctx.scene, (B) => { bank(B, y0, true); if (foot) { walls(B, 'smoke', foot, y0 - 1, y0 + 9, 6, 9, '#cfd8da'); walls(B, 'white', grow(foot, 0.5), y0 + 9, y0 + 14.5, 9, 9, '#e2d3b6'); lid(B, 'white', grow(foot, 0.5), y0 + 9, '#c9bca0', true); lid(B, 'white', foot, y0 + 14, '#c9bca0'); } }); if (!foot) return; solid(ctx, foot, 40);
    letters(ctx, 'NBB', 168.9, y0 + 11.8, -252.8, Math.atan2(35.5, -25.7), 8, 2.6, '#8c2a2a');
  }, far(A, ctx) { skins(ctx.scene, (B) => bank(B, ctx.y, false)); } };

const ZAMIL = [[521.4, -303.6], [558.7, -318.9], [556.1, -325.4], [551.4, -323.9], [545.8, -325.6], [537.7, -327.1], [532.3, -327.1], [527.7, -326.4], [521, -323.9], [518.6, -329.7], [508.6, -329.4]], CAP = 95, waist = curve([[0, 1.1], [14, 1.03], [45, 0.92], [70, 0.9], [CAP, 0.97]]);
function zamil(B, y0, near) {
  const r = ring(ZAMIL), c = [534.5, -318], P = (p, y) => [c[0] + (p[0] - c[0]) * waist(y), y0 + y, c[1] + (p[1] - c[1]) * waist(y)];
  for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), glass = a[1] < -323 && b[1] < -323 && a[0] > 519 && b[0] > 519 && a[0] < 553 && b[0] < 553, go = (mat, y1, y2, tint, uw = 6, uh = 8.4) => sheet(B, mat, (s, t) => P([a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s], y1 + (y2 - y1) * t), 1, near ? Math.max(1, Math.round((y2 - y1) / 9)) : 3, (s, t) => [L * s / uw, (y1 + (y2 - y1) * t) / uh], P(c, (y1 + y2) / 2), tint);
    if (!glass) { go(near ? 'slab' : 'white', 0, CAP + 3, '#f2ebdf'); continue; } go(near ? 'slab' : 'white', 0, 16, '#f2ebdf'); go('bank', 16, 54, '#fff'); go('white', 54, 57.5, '#b59a6c'); go('bank', 57.5, CAP, '#fff'); }
  if (near) { // slots of dark glass in the two long stone sides
    const side = (a, b, n) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), o = [(b[1] - a[1]) / L, (a[0] - b[0]) / L]; for (let k = 0; k < n; k++) for (let y = 18; y < 90; y += 4.2) { const f = (u, v) => { const p = P([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], v); return [p[0] + o[0] * 0.08, p[1], p[2] + o[1] * 0.08]; }, u = (k + 0.5) / n - 0.7 / L, v = (k + 0.5) / n + 0.7 / L; B.quad('steel', f(v, y), f(u, y), f(u, y + 2.9), f(v, y + 2.9), '#28474b'); } };
    for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > 9) side(a, b, L > 30 ? 9 : 3); }
  }
  lid(B, 'white', r.map((p) => { const q = P(p, CAP); return [q[0], q[2]]; }), y0 + CAP, '#c4b795');
}
export const tower = { id: 'zamil-tower', name: 'Zamil Tower', at: [26.2369, 50.58097], r: 24, replaces: [1448610357],
  build(A, ctx) { skins(ctx.scene, (B) => zamil(B, ctx.y, true)); solid(ctx, ZAMIL, 40); }, far(A, ctx) { skins(ctx.scene, (B) => zamil(B, ctx.y, false)); } };
