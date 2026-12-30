// Bahrain Financial Harbour: two towers of 260 m that mirror each other, the Harbour Gate between them, the long building by the water and the Conrad.
// Shapes and floor bands are measured on street photos; the length and the place of every wall come from the map.
import { curve, sheet, rib, skins, walls, lid, block, solid, letters } from './landmarks-b-kit.js';

// ---------- the twin towers ----------
/** Start (the straight end), direction of the flowing end, length and width at the foot. */
const TWINS = [{ o: [-132.2, -419.9], d: [-0.459, -0.888], len: 73.8, w: 33 }, { o: [-295.8, -417.4], d: [0.471, 0.882], len: 70, w: 26 }];
const SIDE = curve([[0, 1], [15, 0.945], [32, 0.878], [57, 0.79], [85, 0.71], [114, 0.64], [142, 0.59], [166, 0.556], [186, 0.514], [200, 0.459], [211, 0.392], [219, 0.34]]), CROWN = 210, TIP = 219, CORE = 25; // how far the glass sail reaches, as a share of the length

function twin(B, { o, d, len, w }, y0, near) {
  const l = [-d[1], d[0]], P = (u, v, y) => [o[0] + d[0] * u + l[0] * v, y0 + y, o[1] + d[1] * u + l[1] * v], H = w / 2, end = (y) => SIDE(y) * len, n = near ? 1 : 0.5, mid = P(20, 0, 100), k = (v) => Math.max(1, Math.round(v * n));
  const flat = (mat, u0, u1, v, a, b, uw, uh, tint) => sheet(B, mat, (s, t) => P(u0 + (u1 - u0) * s, v, a + (b - a) * t), 1, 1, (s, t) => [(u1 - u0) * s / uw, (a + (b - a) * t) / uh], mid, tint), across = (mat, u, v0, v1, a, b, uw, uh, tint) => sheet(B, mat, (s, t) => P(u, v0 + (v1 - v0) * s, a + (b - a) * t), 1, 1, (s, t) => [(v1 - v0) * s / uw, (a + (b - a) * t) / uh], mid, tint);
  const slab = (u0, u1, v0, v1, a, b, tint) => { const q = [P(u0, v0, 0), P(u1, v0, 0), P(u1, v1, 0), P(u0, v1, 0)].map((p) => [p[0], p[2]]); walls(B, 'white', q, y0 + a, y0 + b, 9, 9, tint); lid(B, 'white', q, y0 + b, tint); lid(B, 'white', q, y0 + a, tint, true); };
  for (const s of [1, -1]) {
    const v = s * H; flat('green', 0, 13, v - s * 0.6, 0, CROWN - 14, 6, 15.6); flat('stripe', 14.5, CORE, v + s * 0.5, 0, CROWN, 5, 3.9);
    sheet(B, 'green', (a, t) => { const y = TIP * t; return P(CORE - 1 + (end(y) - CORE + 1) * a, v, y); }, k(4), k(18), (a, t) => { const y = TIP * t; return [(end(y) - CORE) * a / 6, y / 15.6]; }, mid);
    if (!near) continue;
    flat('green', 13, 14.5, v - s * 1.4, 0, CROWN - 14, 6, 15.6, '#6a7a78'); flat('green', 0, 13, v - s * 2.2, CROWN - 14, CROWN, 6, 15.6, '#55615f');
    for (let y = 15.6; y < 200; y += 15.6) { const e = end(y); sheet(B, 'white', (a, t) => P(CORE + (e - CORE) * a, v + s * (0.1 + 0.8 * (t < 0.5 ? 1 : 0)), y + 0.6 * (t < 0.5 ? 0 : 1)), 1, 2, () => [0, 0], mid, '#7d938d'); }
    rib(B, 'white', Array.from({ length: 25 }, (_, i) => P(end(TIP * i / 24), v - s * 1.2, TIP * i / 24)), () => [d[0], 0.15, d[1]], 2, 1.1, '#eef0ee');
    for (const y of [155, 163.5]) { const e = end(y); sheet(B, 'white', (a, t) => P(e - 9 + 10.5 * a, v + s * 0.9, y + 2 * t), 1, 1, () => [0, 0], mid, '#eef0ee'); }
    sheet(B, 'steel', (a, t) => P(end(160) - 7.5 + 8 * a, v + s * 0.5, 157 + 6.5 * t), 1, 1, () => [0, 0], mid, '#2a3134');
  }
  sheet(B, 'green', (a, t) => { const y = TIP * t; return P(end(y), -H + w * a, y); }, 1, k(18), (a, t) => [w * a / 6, TIP * t / 15.6], P(-60, 0, 90), near ? '#c5d6d2' : '#fff');
  across('green', 0, -H, H, 0, CROWN, 6, 15.6); if (near) across('stripe', -0.5, -5, 5, 0, CROWN, 5, 3.9); across('white', CORE - 1, H, -H, CROWN - 2, TIP, 5, 5, '#e2e6e4');
  if (near) for (const y of [CROWN - 13, CROWN - 9.2, CROWN - 5.4, CROWN - 1.4]) slab(-1.1, 14.4, -H - 1, H + 1, y, y + 1.3, '#eceeec'); slab(0, CORE, -H, H, CROWN - 0.6, CROWN + 0.8, '#dfe2df');
  B.at(...P(2.5, 0, CROWN), 0, () => B.lathe('white', [[4.2, 0], [2.3, 5], [1.1, 11], [0.5, 19], [0.3, 30], [0.08, 50]], near ? 10 : 5, '#eef0ee')); // the horn with the mast, 260 m
}
const foot = ({ o, d, len, w }) => { const l = [-d[1], d[0]], p = (u, v) => [o[0] + d[0] * u + l[0] * v, o[1] + d[1] * u + l[1] * v]; return [p(0, -w / 2), p(len, -w / 2), p(len, w / 2), p(0, w / 2)]; };
export const twins = { id: 'bahrain-financial-harbour', name: 'Bahrain Financial Harbour', at: [26.2378, 50.5734], r: 40, replaces: [174277832, 174277833, 174277834],
  *build(A, ctx) {
    const y0 = ctx.y; for (const t of TWINS) { skins(ctx.scene, (B) => twin(B, t, y0, true)); solid(ctx, foot(t), 40); yield; }
    const pts = ctx.buildings.get(174277832)?.pts; if (!pts) return; solid(ctx, pts, 30);
    skins(ctx.scene, (B) => { block(B, 'gate', pts, y0 - 1, y0 + 29, 16, 6, '#fff', 'white', '#bfc0bc'); walls(B, 'white', pts, y0 + 29, y0 + 30.4, 9, 9, '#b9bdc0');
      // The way in, on the city side: two grey pillars, dark glass between them, a round canopy on the roof.
      B.at(-185.1, y0, -373.1, 0.463, () => { B.box('steel', -13, 0, -2, 13, 27, 1.2, '#2f5f5b'); for (const s of [-1, 1]) B.box('white', s * 16 - 4, 0, -2, s * 16 + 4, 33, 3.4, '#a9adb1'); B.box('white', -12, 27, -2, 12, 33, 2.4, '#b4b8bb'); B.box('white', -14, 5, 0, 14, 5.6, 7, '#d6d9da'); for (const x of [-9, -3, 3, 9]) B.box('white', x - 0.15, 5.6, 1.1, x + 0.15, 27, 1.7, '#dfe3e3'); B.at(0, 33, -10, 0, () => B.lathe('white', [[8, 0], [11, 1.2], [11, 2], [0.01, 2.4]], 20, '#c5c9ca')); });
    });
    letters(ctx, ['مرفأ البحرين المالي', 'BAHRAIN FINANCIAL HARBOUR'], -185.1 + Math.sin(0.463) * 2.5, y0 + 30, -373.1 + Math.cos(0.463) * 2.5, 0.463, 20, 4.4, '#2d3336');
  },
  far(A, ctx) { skins(ctx.scene, (B) => { for (const t of TWINS) twin(B, t, ctx.y, false); }); } };

// ---------- the Conrad: a smooth slab of glass that narrows upwards, floors with terraces behind it ----------
const C0 = [17.9, -473.8], CD = [-0.449, -0.893], CW = 54, DEEP = 21, HIGH = 113; // 25 floors; the height is worked out from a photo, so give or take 10 m
function conrad(B, y0, near) {
  const l = [CD[1], -CD[0]], P = (s, v, y) => [C0[0] + CD[0] * s + l[0] * v, y0 + y, C0[1] + CD[1] * s + l[1] * v], cut = curve([[0, 34], [30, 31], [HIGH, 25]]), mid = P(15, DEEP / 2, 50);
  for (const v of [0, DEEP]) sheet(B, 'blue', (s, t) => P(cut(HIGH * t) * s, v, HIGH * t), 2, near ? 8 : 3, (s, t) => [cut(HIGH * t) * s / 6, HIGH * t / 7.6], mid);
  sheet(B, 'blue', (s, t) => P(0, DEEP * s, HIGH * t), 1, 1, (s, t) => [DEEP * s / 6, HIGH * t / 7.6], mid); sheet(B, 'blue', (s, t) => P(cut(HIGH * t), DEEP * s, HIGH * t), 1, near ? 8 : 3, (s, t) => [DEEP * s / 6, HIGH * t / 7.6], mid);
  B.quad('white', P(0, 0, HIGH), P(cut(HIGH), 0, HIGH), P(cut(HIGH), DEEP, HIGH), P(0, DEEP, HIGH), '#c9ccd0'); B.quad('white', P(0, DEEP, HIGH), P(cut(HIGH), DEEP, HIGH), P(cut(HIGH), 0, HIGH), P(0, 0, HIGH), '#c9ccd0');
  const box = (mat, s0, s1, v0, v1, a, b, uw, uh, tint, top = tint) => { const q = [P(s0, v0, 0), P(s1, v0, 0), P(s1, v1, 0), P(s0, v1, 0)].map((p) => [p[0], p[2]]); walls(B, mat, q, y0 + a, y0 + b, uw, uh, tint); lid(B, 'white', q, y0 + b, top); if (a > 2) lid(B, 'white', q, y0 + a, top, true); };
  box(near ? 'cut' : 'white', 24, CW, 0.6, DEEP - 0.6, 0, 26, 5, 5, near ? '#fff' : '#686b6c', '#d5d8d8'); box(near ? 'smoke' : 'white', 24, CW - 2, 2, DEEP - 2, 26, 106, 6, 8.4, near ? '#fff' : '#59636a', '#c9ccd0');
  for (let y = 26; y < 108; y += near ? 4.2 : 12.6) box('white', 26.5, CW, 0, DEEP, y, y + (near ? 1.1 : 2.6), 9, 9, '#e6e9ea');
  if (near) for (const v of [0, DEEP]) rib(B, 'white', Array.from({ length: 9 }, (_, i) => P(cut(HIGH * i / 8), v, HIGH * i / 8)), () => [v ? l[0] : -l[0], 0, v ? l[1] : -l[1]], 1.2, 0.7, '#f1f3f3');
}
const terrace = [P2(0, 0), P2(CW, 0), P2(CW, DEEP), P2(0, DEEP)]; function P2(s, v) { return [C0[0] + CD[0] * s + CD[1] * v, C0[1] + CD[1] * s - CD[0] * v]; }
export const harbour = { id: 'conrad-bahrain', name: 'Conrad Bahrain Financial Harbour', at: [26.2387, 50.5757], r: 24, replaces: [404091265, 1360326793],
  *build(A, ctx) {
    const y0 = ctx.y; skins(ctx.scene, (B) => conrad(B, y0, true)); solid(ctx, terrace, 30); const a = Math.atan2(-CD[1], CD[0]) , m = P2(13, -0.4); letters(ctx, 'CONRAD', m[0], y0 + HIGH - 5, m[1], a, 17, 3.2, '#f4f6f8'); yield;
    // The long building behind it. Photos of 2026 show it low beside the hotel, with a car park of open floors at the end by the water (the map gives the whole of it 40 m).
    const low = [[17.9, -473.8], [20.8, -468], [-14.8, -450.3], [-26.6, -444.2], [-79.2, -549.2], [-67.9, -554.9], [-22.7, -554.8]], park = [[-22.7, -554.8], [-67.9, -554.9], [-97.9, -614.8], [-61.8, -632.9], [-49.4, -608.1]];
    skins(ctx.scene, (B) => { block(B, 'gate', low, y0 - 1, y0 + 11, 16, 6, '#fff', 'white', '#bdbbb2'); walls(B, 'park', park, y0 - 1, y0 + 31, 8, 4, '#fff', (p, q, L) => (L < 42 && L > 38 ? 'white' : 'park')); lid(B, 'white', park, y0 + 31, '#bdbbb2'); walls(B, 'white', park, y0 + 31, y0 + 32.2, 9, 9, '#cfc9b6'); }); solid(ctx, low, 11); solid(ctx, park, 31);
  },
  far(A, ctx) { skins(ctx.scene, (B) => { conrad(B, ctx.y, false); }); } };
