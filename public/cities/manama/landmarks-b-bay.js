// Bahrain Bay: the twisted United Tower with the Wyndham Grand's patterned box, the two stone slabs of the Four Seasons, the twin towers of Onyx, The Avenues along the water.
import { Arch } from '../../landmarks/arch.js';
import { MATS, sheet, rib, skins, walls, lid, block, solid, letters, grow, ring } from './landmarks-b-kit.js';

// ---------- United Tower: an eight-sided plan with four long and four short sides that makes half a turn in 189 m ----------
const MID = [142.8, -1423], TALL = 187, LONG = 25, SHORT = 13.5;
function united(B, y0, near) {
  const h = LONG / 2, r = h + SHORT / Math.SQRT2, base = [[-h, r], [h, r], [r, h], [r, -h], [h, -r], [-h, -r], [-r, -h], [-r, h]], P = (i, s, t) => { const a = base[i], b = base[(i + 1) % 8], x = a[0] + (b[0] - a[0]) * s, z = a[1] + (b[1] - a[1]) * s, q = -0.2 + Math.PI * t, c = Math.cos(q), n = Math.sin(q), k = 1 - 0.05 * t; return [MID[0] + (x * c + z * n) * k, y0 + TALL * t, MID[1] + (z * c - x * n) * k]; }; // turning anticlockwise on the way up
  for (let i = 0; i < 8; i++) { const w = i % 2 ? SHORT : LONG; sheet(B, 'twist', (s, t) => P(i, s, t), near ? 3 : 1, near ? 56 : 26, (s, t) => [w * s / 5, TALL * t / 7.8], [MID[0], y0 + TALL / 2, MID[1]]); }
  lid(B, 'white', base.map((_, i) => { const p = P(i, 0, 1); return [p[0], p[2]]; }), y0 + TALL - (near ? 2.5 : 0), '#8d9499');
}
const FOLD = 36; // metres, from the photos: the map has only the first floors of it
export const twisted = { id: 'united-tower', name: 'United Tower', at: [26.2468, 50.57703], r: 40, replaces: [275936587, 275936590],
  *build(A, ctx) {
    const y0 = ctx.y; skins(ctx.scene, (B) => united(B, y0, true)); yield; const box = ctx.buildings.get(275936590)?.pts, own = ctx.buildings.get(275936587)?.pts; if (own) solid(ctx, own, 60); if (!box) return;
    skins(ctx.scene, (B) => { walls(B, 'slab', box, y0 - 1, y0 + 8, 6, 6, '#f1ebe0'); walls(B, 'weave', grow(box, 0.5), y0 + 8, y0 + 30, 4.6, 2.8); lid(B, 'white', grow(box, 0.5), y0 + 8, '#9aa0a3', true); walls(B, 'smoke', box, y0 + 30, y0 + 32.5, 6, 5); walls(B, 'weave', grow(box, 0.5), y0 + 32.5, y0 + FOLD, 4.6, 2.8); lid(B, 'white', box, y0 + FOLD - 1, '#b8bab8'); }); solid(ctx, box, FOLD);
    letters(ctx, 'WYNDHAM GRAND', 128.5, y0 + 31.2, -1461.3, Math.PI - 0.158, 17, 1.8, '#f2f3f3');
  },
  far(A, ctx) { skins(ctx.scene, (B) => { united(B, ctx.y, false); const box = [[105.9, -1456.8], [110.1, -1428.2], [115.7, -1389.6], [136.8, -1394.2], [135.5, -1400], [156, -1420], [163.6, -1442.6], [159.4, -1465.3]]; block(B, 'white', box, ctx.y, ctx.y + FOLD, 9, 9, '#a9aeb1', 'white', '#b8bab8'); }); } };

// ---------- Four Seasons: two slabs of sand-coloured stone, dark glass hung between them, a gap to look through ----------
const SLABS = [[[583.7, -1456.4], [618, -1430.6], [624.9, -1439.7], [590.7, -1465.8]], [[610.2, -1491.7], [644.4, -1465.6], [651.3, -1474.8], [616.9, -1500.6]]], TOP = 269.7;
function seasons(B, y0, near) {
  for (const s of SLABS) { walls(B, near ? 'slab' : 'white', s, y0 - 1, y0 + TOP, 9, 9, near ? '#eae4da' : '#c6bca9'); lid(B, 'white', s, y0 + TOP, '#cbb996');
    if (near) for (const [i, j] of [[1, 2], [3, 0]]) { const a = s[i], b = s[j], L = Math.hypot(b[0] - a[0], b[1] - a[1]), e = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [e[1], -e[0]], sign = (s[i][0] - (s[0][0] + s[2][0]) / 2) * n[0] + (s[i][1] - (s[0][1] + s[2][1]) / 2) * n[1] > 0 ? 1 : -1; for (let k = 0; k < 4; k++) { const u = 1.6 + k * (L - 3.2) / 3, p = [a[0] + e[0] * u, a[1] + e[1] * u]; rib(B, 'steel', [[p[0], y0 + 8, p[1]], [p[0], y0 + TOP - 2, p[1]]], () => [n[0] * sign, 0, n[1] * sign], 1.3, 0.35, '#4c4a47'); } } } // the narrow ends are grooved from top to bottom
  const p = (u, v) => { const a = SLABS[0][3], b = SLABS[0][2], c = SLABS[1][0], d = SLABS[1][1], m = (q, r, t) => [q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t]; return m(m(a, b, u), m(c, d, u), v); }, q = (i) => [p(i, 0), p(1 - i, 0), p(1 - i, 1), p(i, 1)];
  for (const [a, b, i] of [[40, 160, 0.09], [226, 246, 0.16]]) { walls(B, near ? 'smoke' : 'white', q(i), y0 + a, y0 + b, 8, 8.4, near ? '#fff' : '#4a5258'); lid(B, 'white', q(i), y0 + b, '#8b8f90'); lid(B, 'white', q(i), y0 + a, '#5a5f62', true); if (near) for (let y = a + 20; y < b - 8; y += 20) walls(B, 'steel', grow(q(i), 0.25), y0 + y, y0 + y + 0.8, 9, 9, '#23282b'); }
}
export const slabs = { id: 'four-seasons-bahrain', name: 'Four Seasons Bahrain Bay', at: [26.24691, 50.58166], r: 30, replaces: [965134706, 965134707, 965134708, 965134709],
  *build(A, ctx) {
    const y0 = ctx.y; skins(ctx.scene, (B) => { seasons(B, y0, true); const low = grow([SLABS[0][0], SLABS[0][1], SLABS[1][2], SLABS[1][3]], 2.5); walls(B, 'slab', low, y0 - 1, y0 + 8, 9, 9, '#ece6dc'); lid(B, 'white', low, y0 + 8, '#cdbd9c'); solid(ctx, low, 20); }); },
  far(A, ctx) { skins(ctx.scene, (B) => seasons(B, ctx.y, false)); } };

// ---------- Onyx: two curved towers of dark glass in a light frame, the taller one 44 floors ----------
const ONYX = [[1006307889, 116.2, [[3.4, -1304.5], [-2.7, -1292.9], [-12.9, -1280.3], [-23.6, -1271.8], [-7.6, -1251.2], [-0.9, -1256], [6.9, -1263.1], [15.1, -1272.9], [22.5, -1284], [27.1, -1292]]], [1006307890, 141.8, [[-62.7, -1235.2], [-45.9, -1236.7], [-30.6, -1239.4], [-20.4, -1243.3], [-13.2, -1247.4], [-27.9, -1269.6], [-36.7, -1265.5], [-46.3, -1262.6], [-55.3, -1260.8], [-63.7, -1259.8]]]];
function onyx(B, y0, near) {
  for (const [, h, pts] of ONYX) { const r = ring(pts); walls(B, 'smoke', r, y0 + 14, y0 + h, 6, 6.6, '#e8f0f4', (a, b, L) => (L > 22 ? 'white' : 'smoke')); lid(B, 'white', r, y0 + h - 3, '#a5a8a8');
    if (near) for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / L, (a[0] - b[0]) / L]; if (L > 22) continue; for (let y = 27; y < h - 6; y += 3.3) B.quad('white', [b[0] + n[0] * 0.6, y0 + y, b[1] + n[1] * 0.6], [a[0] + n[0] * 0.6, y0 + y, a[1] + n[1] * 0.6], [a[0] + n[0] * 0.6, y0 + y + 0.5, a[1] + n[1] * 0.6], [b[0] + n[0] * 0.6, y0 + y + 0.5, b[1] + n[1] * 0.6], '#c9d0d3'); }
    walls(B, 'white', grow(r, 0.7), y0 + h - 4, y0 + h, 9, 9, '#d9dddd'); for (let i = 0; i < r.length; i++) { const a = r[i], L = Math.hypot(r[(i + 1) % r.length][0] - a[0], r[(i + 1) % r.length][1] - a[1]); if (L > 22) for (const p of [a, r[(i + 1) % r.length]]) B.cbox('white', p[0], y0 + 14, p[1], 2.4, h - 14, 2.4, '#dde1e1'); } }
}
export const pair = { id: 'onyx-bahrain-bay', name: 'Onyx Bahrain Bay', at: [26.24546, 50.5754], r: 45, replaces: [986842500, 1006307889, 1006307890, 1006307891],
  *build(A, ctx) { const y0 = ctx.y, pts = ctx.buildings.get(986842500)?.pts; skins(ctx.scene, (B) => { onyx(B, y0, true); if (pts) block(B, 'gate', pts, y0 - 1, y0 + 26.6, 16, 6.9, '#e3e6e6', 'white', '#b9bab6'); }); if (pts) solid(ctx, pts, 26); },
  far(A, ctx) { skins(ctx.scene, (B) => { onyx(B, ctx.y, false); block(B, 'white', [[-62, -1229], [-31, -1233.6], [-3.8, -1247], [20.8, -1270], [32.7, -1289], [-5, -1315], [-59, -1305.6]], ctx.y, ctx.y + 26.6, 9, 9, '#b9bdbd', 'white', '#b9bab6'); }); } };

// ---------- The Avenues: a kilometre of pale stone with round-headed arches, plain walls between them ----------
const SHORT_CUT = [[302,-769],[319,-780],[291,-823],[378,-879],[355,-916],[381,-941],[378,-945],[463,-994],[468,-987],[531,-1028],[539,-1029],[676,-1117],[690,-1136],[723,-1157],[735,-1161],[742,-1150],[749,-1155],[756,-1143],[827,-1188],[887,-1247],[919,-1293],[952,-1369],[967,-1452],[966,-1508],[960,-1526],[1044,-1701],[1090,-1656],[1077,-1631],[1088,-1618],[1084,-1609],[1107,-1596],[1085,-1552],[1079,-1533],[1084,-1530],[1079,-1522],[1074,-1525],[1064,-1493],[1059,-1495],[1055,-1486],[1065,-1482],[1065,-1458],[1057,-1458],[1058,-1410],[1050,-1411],[1053,-1400],[1040,-1343],[1032,-1345],[1025,-1310],[1018,-1313],[1016,-1305],[1008,-1305],[1007,-1287],[1001,-1288],[998,-1276],[970,-1286],[965,-1277],[987,-1267],[971,-1237],[966,-1240],[940,-1204],[869,-1133],[855,-1127],[839,-1137],[830,-1132],[834,-1113],[821,-1104],[815,-1103],[809,-1112],[800,-1106],[812,-1088],[802,-1081],[795,-1092],[790,-1089],[799,-1076],[782,-1060],[429,-839],[432,-834],[423,-829],[420,-834],[307,-762]]; // its outline on the map to within 4 m, for the far view
/** What lies on its roof: a long glass ridge over the walk inside, taller halls beside it, boxes of machines. That there are taller halls the photos show, their places and the ridge are an estimate. */
const RIDGE = [[362, -820], [466, -904], [570, -975], [655, -1040], [745, -1100], [830, -1155], [895, -1215], [955, -1310], [1000, -1400], [1012, -1500], [1040, -1590], [1060, -1650]], HALLS = [[1, 0.5, 1, 34, 4.6], [2, 0.45, -1, 26, 3.4], [3, 0.6, 1, 36, 5.2], [8, 0.4, -1, 38, 4.8], [9, 0.55, 1, 30, 3.6]];
function* roof(B, y, near) {
  for (let i = 0; i + 1 < RIDGE.length; i++) { const p = RIDGE[i], q = RIDGE[i + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]), W = 5, H = 3.4; B.at(p[0], y, p[1], -Math.atan2(q[1] - p[1], q[0] - p[0]), () => {
    for (const s of [1, -1]) { const x0 = s > 0 ? 0 : L, x1 = s > 0 ? L : 0; B.quad('white', [x0, -0.5, s * W], [x1, -0.5, s * W], [x1, 1.1, s * W], [x0, 1.1, s * W], '#e2ddd1'); B.quad(near ? 'blue' : 'white', [x0, 1.1, s * W], [x1, 1.1, s * W], [x1, H, 0], [x0, H, 0], near ? '#dfeaec' : '#6f8790', null, [[0, 0], [L / 6, 0], [L / 6, 0.7], [0, 0.7]]); }
    if (!near) return; for (const x of [0, L]) B.tri('white', ...(x ? [[L, 1.1, W], [L, 1.1, -W], [L, H, 0]] : [[0, 1.1, -W], [0, 1.1, W], [0, H, 0]]), '#d5d0c4'); const n = Math.round(L / 7); for (let k = 0; k <= n; k++) for (const s of [1, -1]) { const x = Math.min(L - 0.2, Math.max(0.2, k * L / n)), a = [x - 0.15, 1.2, s * W], b = [x + 0.15, 1.2, s * W], c = [x + 0.15, H + 0.12, 0], d = [x - 0.15, H + 0.12, 0]; if (s > 0) B.quad('white', a, b, c, d, '#eeeae0'); else B.quad('white', b, a, d, c, '#eeeae0'); }
    for (let k = 0; k < L / 13; k++) { const x = 5 + k * 13, h = (n) => { const v = Math.sin((i * 37 + k * 11 + n) * 127.1) * 43758.5; return v - Math.floor(v); }, s = h(1) < 0.5 ? 1 : -1, w = 1.6 + h(2) * 2.4; B.box('white', x, -0.8, s * (9 + h(3) * 5) - 1.2, x + w, 1.1 + h(4) * 1.3, s * (9 + h(3) * 5) + 1.2, ['#b3b2ac', '#c9c6bd', '#9fa2a2'][k % 3], false); if (h(5) < 0.4) B.box('white', x + w, -0.4, s * 10.5 - 0.35, x + w + 5, 0.4, s * 10.5 + 0.35, '#bdbdb8', false); }
  }); if (near) yield; }
  for (const [i, u, s, L, h] of HALLS) { const p = RIDGE[i], q = RIDGE[i + 1]; B.at(p[0] + (q[0] - p[0]) * u, y, p[1] + (q[1] - p[1]) * u, -Math.atan2(q[1] - p[1], q[0] - p[0]), () => { B.box('white', -L / 2, -0.8, s * 17 - 8, L / 2, h, s * 17 + 8, '#e6dfcf'); B.box('white', -L / 2 + 0.6, h, s * 17 - 7.4, L / 2 - 0.6, h + 0.04, s * 17 + 7.4, '#c9c2b2', false); if (near) for (const e of [1, -1]) for (let k = 0; k < Math.floor(L / 5); k++) { const x = -L / 2 + 2.5 + k * 5, z = s * 17 + e * 8.03; B.box('steel', x - 0.9, 1.3, z - 0.05, x + 0.9, Math.min(h - 0.8, 3), z + 0.05, '#57493c', false); } }); }
}
export const avenues = { id: 'the-avenues-bahrain', name: 'The Avenues', at: [26.2436, 50.5839], r: 10, replaces: [605336561],
  *build(A, ctx) {
    const b = ctx.buildings.get(605336561); if (!b) return; const pts = b.pts, y0 = Math.max(1, ctx.y), h = b.h;
    let i = 0; skins(ctx.scene, (B) => { walls(B, 'mall', pts, y0 - 2, y0 + h, 9.4, h + 2, '#fff', (p, q, L) => (i++, L < 6 || (L > 14 && L < 60 && i % 3 === 0) ? 'pale' : 'mall')); lid(B, 'white', pts, y0 + h - 0.8, '#cfc8b9'); }); yield; { const B = new Arch(); yield* roof(B, y0 + h - 0.8, true); B.build(ctx.scene, MATS); } yield; solid(ctx, pts, h); yield;
    // The Bay Gate, the way in from the boulevard: a dark hall behind a flat canopy between two blocks of stone.
    const L = 10.5, a = 0.573, m = [834.1, -1134.6];
    skins(ctx.scene, (B) => B.at(m[0], y0, m[1], a, () => { B.box('steel', -L / 2, 0, -0.5, L / 2, 8, 0.3, '#27333a'); B.box('white', -L / 2 - 1.5, 7.6, -1, L / 2 + 1.5, 9.2, 6, '#e6e0d2'); B.box('white', -L / 2 - 1.4, 7.4, -1, L / 2 + 1.4, 7.6, 5.9, '#5a4a3c'); for (const s of [-1, 1]) B.box('white', s * (L / 2 + 0.6) - 0.9, 0, -1, s * (L / 2 + 0.6) + 0.9, 7.6, 5.4, '#ece7da'); }));
    letters(ctx, ['الأفنيوز', 'THE AVENUES'], m[0] + Math.sin(a) * 0.45, y0 + 11.4, m[1] + Math.cos(a) * 0.45, a, 9, 3, '#4a3d32');
  },
  far(A, ctx) { skins(ctx.scene, (B) => { const y0 = Math.max(1, ctx.y); walls(B, 'mall', SHORT_CUT, y0 - 2, y0 + 14.1, 9.4, 16.1); lid(B, 'white', SHORT_CUT, y0 + 13.3, '#cfc8b9'); for (const _ of roof(B, y0 + 13.3, false)); }); } };
