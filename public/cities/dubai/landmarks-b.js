// Landmarks of Dubai, list b: around the opera, the hotels of the boulevard, City Walk. How a site is written stands at the top of public/wide/landmarks/index.js.
// Outlines and heights from OpenStreetMap, looks from street photos (Mapillary, 2016 to 2025). What is only judged from photos says "about".
import * as THREE from 'three';
import { Arch } from '../../landmarks/arch.js';
import { plan } from './landmarks-b-plans.js';
import { promenade } from './landmarks-pave.js';
import { ring, inset, middle, even, oval, skin, lid, ledge, bar, fence, show } from './landmarks-b-kit.js';

const P = {}, R = (id) => (P[id] ||= ring(plan(id))), mix = (a, b, t) => a + (b - a) * t, blend = (r, q, t) => r.map((p, i) => [mix(p[0], q[i][0], t), mix(p[1], q[i][1], t)]);
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, foot = (ctx, r) => Math.min(...r.map((p) => ctx.wide.terrain.at(p[0], p[1]))) - 0.6;
const out = (r, i) => { const a = r[i], b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }, mid = (r, i) => { const a = r[i], b = r[(i + 1) % r.length]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
/** One list for the near shape (with everything) and one for the far one (`near` false). */
const both = (draw) => ({ *build(A, ctx) { const K = new Arch(); yield* draw(K, ctx, true); yield; show(K, ctx); }, far(A, ctx) { const K = new Arch(); for (const _ of draw(K, ctx, false)) void _; show(K, ctx); } });

// ---------- Dubai Opera ----------
// A dhow: the bow points at the lake in the east. Leaning glass under a thick pale roof with a round edge that reaches far out, highest at the bow; the stage tower behind it is 44 m high.
function* opera(K, ctx, near) {
  const top = even(R(475848632), near ? 72 : 32), y = ctx.y, along = (p) => (p[0] + 471) / 133, eave = (p) => y + 19 + 6.5 * smooth(0.45, 1, along(p)) + 2 * smooth(0.35, 0, along(p));
  const reach = (p, a, b) => mix(a, b, smooth(0.62, 1, along(p))), step = (a, b) => { const one = inset(top, 1); return top.map((p, i) => { const d = reach(p, a, b); return [p[0] + (one[i][0] - p[0]) * d, p[1] + (one[i][1] - p[1]) * d]; }); };
  const head = step(4.5, 11), base = step(9, 19), back = (r) => (i) => out(r, i)[0] < -0.72, knee = blend(base, head, 0.24), chest = blend(base, head, 0.68), yk = (p) => mix(y, eave(p), 0.24), yc = (p) => mix(y, eave(p), 0.68), stern = back(top), fine = near ? 'slats' : 'hall', star = near ? 'stars' : 'hall'; // from far away three materials have to do
  skin(K, 'hall', base, foot(ctx, base), yk, { bay: 3, floor: 1.5, to: knee }); skin(K, 'hall', knee, yk, yc, { bay: 3, floor: 1.5, to: chest, pick: (i) => (stern(i) ? null : 'hall') }); skin(K, fine, chest, yc, eave, { bay: 3, floor: 1.5, to: head, pick: (i) => (stern(i) ? null : fine) }); skin(K, star, knee, yk, eave, { bay: 3, floor: 1.5, to: head, pick: (i) => (stern(i) ? star : null) }); yield;
  // the roof: its underside rises to a round edge
  const pale = '#c6c9c5', rings = near ? [[head, 0], [step(1.6, 2.6), 0.9], [step(0.4, 0.6), 1.7], [top, 2.7], [step(0.5, 0.7), 3.6], [step(2.4, 3), 4.2]] : [[head, 0], [top, 2.4], [step(2.4, 3), 4.2]];
  rings.forEach(([r, h], k) => { if (k) skin(K, 'shell', rings[k - 1][0], (p) => eave(p) + rings[k - 1][1], (p) => eave(p) + h, { to: r, tint: k < 3 ? '#a9aea9' : pale }); }); lid(K, 'shell', rings.at(-1)[0], (p) => eave(p) + 4.2, '#b9bcb7'); yield;
  const tower = oval(-431, 1016, 27, 21, 0.06, near ? 36 : 14); skin(K, 'louvre', tower, y + 20, y + 42.6, { bay: 4, floor: 22 }); ledge(K, 'shell', tower, y + 42.4, 0.9, 1.6, pale); lid(K, 'shell', tower, y + 43.6, '#aeb1ad');
  const sky = oval(-388, 1019, 15, 13, 0.06, near ? 24 : 10); skin(K, 'hall', sky, y + 22, y + 30, { bay: 3, floor: 2 }); ledge(K, 'shell', sky, y + 30, 1.6, 1, pale); lid(K, 'shell', sky, y + 31, '#aeb1ad'); // the restaurant on the roof, about
  if (!near) return; yield;
  let bow = 0; for (let i = 1; i < 72; i++) if (Math.abs(head[i][1] - base[i][1]) < Math.abs(head[bow][1] - base[bow][1]) && base[i][0] > -380 || base[bow][0] < -380) bow = i; { const a = base[bow], b = head[bow], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; bar(K, 'shell', [a[0] + ux * 0.5, y - 0.5, a[1] + uz * 0.5], [b[0] + ux * 0.5, eave(b) + 0.4, b[1] + uz * 0.5], 1.7, '#8f9591', 2.2); } // the stem of the ship
  for (let i = 0; i < 72; i += 3) if (!stern(i)) bar(K, 'steel_', [base[i][0], y, base[i][1]], [head[i][0], eave(head[i]), head[i][1]], 0.32, '#4c5254');
  fence(ctx, base, 12); yield; pots(K, ctx, [[-326, 1006], [-322, 1018], [-321, 1031], [-323, 1044], [-329, 1056], [-489, 1003], [-491, 1016], [-491, 1029]]);
  yield* promenade(ctx);
  // Date palms in rows on the square: the street layer comes after this one and plants what stands in the list of its square.
  if (!ctx.tile.things.some((q) => q.opera)) for (const line of GROVE) ctx.tile.things.push({ kind: 'tree_row', line, opera: true });
}
const GROVE = [[[-322, 1062], [-285, 1086]], [[-327, 1070], [-290, 1094]], [[-332, 1078], [-295, 1102]]];
/** The tall tapered pots with small trees on the squares round the opera. */
function pots(K, ctx, list) {
  list.forEach(([x, z], k) => { const y = ctx.wide.terrain.at(x, z), dark = k > 4; K.at(x, y, z, k, () => {
    K.lathe('concrete', [[0.62, 0], [1.0, 1.55], [1.02, 1.7], [0.9, 1.72], [0.88, 1.5], [0, 1.5]], 14, dark ? '#4a4b4b' : '#aaa9a4'); K.lathe('plain_', [[0.09, 1.4], [0.06, 3.1]], 5, '#6b5b48');
    for (const [a, h, b, r] of [[0, 3.7, 0, 1.0], [0.55, 3.35, 0.2, 0.72], [-0.5, 3.4, 0.35, 0.7], [0.05, 3.3, -0.6, 0.72]]) K.at(a, h, b, a * 5, () => K.lathe('plain_', [[0, -r * 0.8], [r * 0.75, -r * 0.5], [r, 0.02], [r * 0.7, r * 0.6], [0, r * 0.85]], 9, ['#3f4c2e', '#4a5735', '#3a4728'][k % 3]));
  }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, b = a + Math.PI / 2, r = 1; ctx.wall([x + Math.cos(a) * r, z + Math.sin(a) * r], [x + Math.cos(b) * r, z + Math.sin(b) * r], 1.7); } });
}

// ---------- Address Downtown ----------
// White, a lens in plan with its long side north to south. Two steps back, a round glass storey under a disc, and a white blade that curves up from the south end to a mast (tip 306 m).
function* downtown(K, ctx, near) {
  const y = ctx.y, r = even(R(532836513), near ? 60 : 28), S = [277, 1238], N = [304, 1159], L = Math.hypot(N[0] - S[0], N[1] - S[1]), ax = [(N[0] - S[0]) / L, (N[1] - S[1]) / L], along = (p) => ((p[0] - S[0]) * ax[0] + (p[1] - S[1]) * ax[1]) / L;
  const kind = (q) => (i) => { const s = along(mid(q, i)); return s < 0.13 || s > 0.87 || (s > 0.43 && s < 0.57) ? 'balcony' : 'punch'; }, to = (k) => r.map((p) => [mix(p[0], S[0] + ax[0] * L * 0.3, k), mix(p[1], S[1] + ax[1] * L * 0.3, k)]);
  const low = inset(r, 1.5), two = to(0.12), three = to(0.24), drum = to(0.33), W = '#fff', floor = 4.2, st = [[r, 36, 180], [two, 180, 213], [three, 213, 229]];
  skin(K, 'balcony', low, foot(ctx, r), y + 36, { bay: 3.4, floor: 4.5 }); ledge(K, 'shell', r, y + 34.6, 3, 1.4, '#f0f1f0'); yield;
  for (const [q, a, b] of st) {
    const pick = kind(q); skin(K, 'punch', q, y + a, y + b, { bay: 3.3, floor, pick }); lid(K, 'shell', q, y + b, '#c9cccb'); ledge(K, 'shell', q, y + b - 0.8, 1.2, 1.4, W);
    if (near) for (let h = a + floor * 0.3; h < b - 2; h += floor) { ledge(K, 'shell_', q, y + h, 1.3, 0.9, '#f2f3f2', (i) => pick(i) === 'balcony'); if (Math.round(h) % 5 === 0) yield; } yield;
  }
  skin(K, near ? 'blue' : 'balcony', drum, y + 229, y + 253, { bay: 2.4, floor: 4, tint: near ? '#fff' : '#9db4bf' }); ledge(K, 'shell', drum, y + 252.4, 3.4, 1.8, W); lid(K, 'shell', drum, y + 254, '#c9cccb');
  // the blade, a wall in the long axis: s metres from the south end, h above the ground
  const n = near ? 20 : 9, c = 0.56 * L, arc = (far, h, i) => { const t = i / n * Math.PI / 2; return [c - Math.cos(t) * (c + far), 172 + Math.sin(t) * h]; }, poly = []; for (let i = 0; i <= n; i++) poly.push(arc(4.5, 116, i)); poly.push([c + 9, 285], [c + 9, 252], [c - 22, 252], [6, 196], [6, 172]);
  K.at(S[0], y, S[1], -Math.atan2(ax[1], ax[0]), () => { K.slab('shell', poly, -3, 3, '#f4f5f4'); K.face('shell', poly, [], -3, '#f4f5f4'); });
  const m = [S[0] + ax[0] * (c + 2), S[1] + ax[1] * (c + 2)]; K.at(m[0], y, m[1], 0, () => K.lathe('shell', [[1.8, 252], [1.4, 284], [0.25, 306.2]], near ? 10 : 5, '#f4f5f4'));
  if (!near) return; yield;
  for (const s of [-1, 1]) { const e = [S[0] - ax[0] * 0.8 - ax[1] * s * 3.4, S[1] - ax[1] * 0.8 + ax[0] * s * 3.4]; bar(K, 'shell', [e[0], y + 36, e[1]], [e[0], y + 186, e[1]], 1.3, '#f4f5f4', 2.4); } // the blade runs on down the south end as two white ribs
  const pod = R(47515674), yf = foot(ctx, pod); skin(K, 'dark', inset(pod, 1), yf, y + 5.6, { bay: 3, floor: 5.6 }); skin(K, 'balcony', pod, y + 5.6, y + 20, { bay: 4, floor: 4.8 }); ledge(K, 'shell', pod, y + 5.4, 1.2, 0.8, W); ledge(K, 'shell', pod, y + 19.6, 0.8, 1.2, W); lid(K, 'concrete', pod, y + 20, '#d9d8d2'); lid(K, 'shell_', pod, y + 5.7, '#cfd1d0', true); fence(ctx, inset(pod, 1), 20);
}

// ---------- Address Sky View ----------
// Two lenses of silver bands and blue grey glass. The tops step up in thin shells, tower 1 to 264 m, tower 2 to 236 m; a bridge of three storeys joins them at about 200 m, and a deck sticks out to the north east.
const SHELLS = [[946921563, 264], [946921564, 257], [946921565, 251], [946921566, 246], [946921567, 241], [946921568, 236], [946921569, 231], [946921570, 226], [934420756, 236], [934420755, 228], [934420757, 221]];
function* skyView(K, ctx, near) {
  const y = ctx.y, lean = (r) => (near ? r : r.filter((_, i) => i % 2 === 0)), one = lean(R(723558047)), two = lean(R(723558400)), o = { bay: 3, floor: 4.1 }, white = '#dfe2e3', gold = '#c9b8a0';
  for (const r of [one, two]) skin(K, 'sky', r, foot(ctx, r), y + 200, o); yield;
  for (const [id, h] of SHELLS) { const r = lean(R(id)); skin(K, 'sky', r, y + 200, y + h, o); lid(K, 'shell', r, y + h, '#bfc4c7'); if (near) { ledge(K, 'shell_', r, y + h - 0.5, 0.35, 1.1, white); yield; } }
  const b = lean(R(723558399)); skin(K, 'sky', b, y + 196.5, y + 220, o); lid(K, 'steel', b, y + 196.5, gold, true); lid(K, 'shell', b, y + 220, '#bfc4c7'); const d = lean(R(934665040)); skin(K, 'sky', d, y + 212, y + 220, { bay: 3, floor: 4 }); lid(K, 'steel', d, y + 212, gold, true); lid(K, 'shell', d, y + 220, '#bfc4c7');
  if (!near) return; ledge(K, 'shell', b, y + 219.4, 1.4, 1.2, white); ledge(K, 'steel', b, y + 196, 1.2, 1.4, gold); ledge(K, 'shell', d, y + 219.4, 1.2, 1.2, white); yield;
  for (const r of [one, two]) for (const i of [3, 10, 17, 23]) { const p = r[i % r.length]; bar(K, 'frame_', [p[0], y + 14, p[1]], [p[0], y + 214, p[1]], 1.1, '#39434c', 1.1); } yield; // the dark joints between the shells
  const pod = R(1099630420), yf = foot(ctx, pod); skin(K, 'courses', pod, yf, y + 10, { bay: 9, floor: 10 }); ledge(K, 'shell', pod, y + 9.6, 0.5, 1.2, '#d6d2c8'); lid(K, 'concrete', pod, y + 10, '#cfc8b9'); yield;
  for (const [id, h, m] of [[1099630421, 15, 'courses'], [1099630422, 20, 'sky']]) { skin(K, m, R(id), y + 10, y + h, { bay: m === 'sky' ? 3 : 7, floor: 5 }); lid(K, 'shell', R(id), y + h, '#d6d2c8'); } for (const id of [1099630423, 1099630424]) { const r = R(id); skin(K, 'shell', r, y + 19.7, y + 20.7, { tint: '#d6d2c8' }); lid(K, 'shell', r, y + 20.7, '#d6d2c8'); lid(K, 'steel', r, y + 19.7, gold, true); }
  fence(ctx, pod, 10);
}

// ---------- Address Fountain Views ----------
// Two round towers of blue green glass with a white drum on top (288 m), and between them a square dark one with white uprights (329 m).
function* fountain(K, ctx, near) {
  const y = ctx.y;
  for (const id of [532838477, 532838475]) {
    const r = even(R(id), near ? 40 : 20), cap = inset(r, 6); skin(K, 'blue', r, foot(ctx, r), y + 262, { bay: 3.2, floor: 3.4 }); lid(K, 'shell', r, y + 262, '#c4c9c9'); skin(K, 'blue', inset(r, 3.5), y + 262, y + 272, { bay: 3.2, floor: 3.4 }); lid(K, 'shell', inset(r, 3.5), y + 272, '#c4c9c9'); skin(K, 'shell', cap, y + 272, (p) => y + 283 + 5 * smooth(-12, 12, p[1] - ctx.z), { tint: '#eceeed' }); lid(K, 'shell', cap, y + 282, '#c4c9c9');
    if (near) { ledge(K, 'shell', r, y + 261.4, 0.9, 1.3, '#e9ecec'); for (let h = 40; h < 258; h += 3.4 * 3) ledge(K, 'shell_', r, y + h, 0.8, 0.5, '#dfe4e4'); } yield;
  }
  const c = R(532838476), up = inset(c, 2.2), top = inset(c, 4.6); skin(K, 'ribs', c, foot(ctx, c), y + 176, { bay: 3.2, floor: 3.6 }); lid(K, 'shell', c, y + 176, '#b9bdbe'); skin(K, 'ribs', up, y + 176, y + 306, { bay: 3.2, floor: 3.6 }); lid(K, 'shell', up, y + 306, '#b9bdbe'); skin(K, 'ribs', top, y + 306, y + 318, { bay: 3.2, floor: 3.6 }); lid(K, 'shell', top, y + 318, '#8d9294'); yield;
  up.forEach((p, i) => { const q = up[(i + 1) % up.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / (near ? 5 : 12))); for (let k = 0; k < n; k++) { const x = mix(p[0], q[0], k / n), z = mix(p[1], q[1], k / n); bar(K, 'shell', [x, y + 300, z], [x, y + 329, z], near ? 0.8 : 1.4, '#eceeed'); } });
  if (near) { ledge(K, 'shell', c, y + 175.4, 0.8, 1.2, '#eceeed'); ledge(K, 'shell', up, y + 305.4, 0.6, 1.2, '#eceeed'); for (const id of [532838477, 532838475, 532838476]) fence(ctx, R(id), 30); }
}

// ---------- Address Residences Dubai Opera ----------
// Two thin dark slabs, balconies in a weave on the broad fronts, glass at the ends, roofs that slope 15 m.
function* residences(K, ctx, near) {
  const y = ctx.y;
  for (const [id, H] of [[1047612084, 260], [1047612085, 230]]) {
    const r = R(id), c = middle(r), slope = (p) => y + H - 7.5 - 7.5 * Math.max(-1, Math.min(1, ((p[0] - c[0]) * 0.707 - (p[1] - c[1]) * 0.707) / 18)), broad = (i) => { const a = r[i], b = r[(i + 1) % 4]; return Math.hypot(b[0] - a[0], b[1] - a[1]) > 35; };
    skin(K, 'weave', r, foot(ctx, r), y + H - 16, { bay: 4.2, floor: 3.8, pick: (i) => (broad(i) ? 'weave' : 'dark') }); skin(K, 'dark', r, y + H - 16, slope, { bay: 3, floor: 3.8 }); lid(K, 'shell', r, slope, '#4e565e'); yield;
    if (!near) continue; r.forEach((p) => bar(K, 'frame', [p[0], y, p[1]], [p[0], slope(p) + 0.6, p[1]], 1.1, '#23282d')); r.forEach((p, i) => { const q = r[(i + 1) % 4]; bar(K, 'frame', [p[0], slope(p) + 0.2, p[1]], [q[0], slope(q) + 0.2, q[1]], 1.1, '#23282d'); });
    r.forEach((p, i) => { if (!broad(i)) return; const q = r[(i + 1) % 4], o = out(r, i); for (const t of [1 / 3, 2 / 3]) { const x = mix(p[0], q[0], t) + o[0] * 0.3, z = mix(p[1], q[1], t) + o[1] * 0.3; bar(K, 'frame', [x, y + 12, z], [x, y + H - 14, z], 0.7, '#2c3136', 0.9); } }); fence(ctx, r, 30);
  }
}

// ---------- Burj Vista ----------
// A pale stone grid on the narrow sides, slanting blue panes on the broad ones, and a rounded stone rim that dips towards the boulevard. Tower 1 is 272 m high; the map gives tower 2 98 m.
function* vista(K, ctx, near) {
  const y = ctx.y;
  for (const [id, H] of [[838984831, 272], [838984833, 98.1]]) {
    const r = even(R(id), near ? 40 : 22), c = middle(r), side = (p) => ((p[0] - c[0]) * 0.55 + (p[1] - c[1]) * 0.83) / 16, rim = (p) => y + H - 6 - 4 * Math.max(-1, Math.min(1, side(p))), pick = (i) => { const o = out(r, i); return o[0] * 0.55 + o[1] * 0.83 > 0.12 ? 'slant' : 'stone'; };
    skin(K, 'stone', r, foot(ctx, r), y + 7, { bay: 5, floor: 7 }); skin(K, 'stone', r, y + 7, rim, { bay: 2.9, floor: 3.9, pick }); lid(K, 'shell', r, (p) => rim(p) - 0.1, '#b9b3a5'); ledge(K, 'shell', r, (p) => rim(p) - 0.6, 1.1, 2.6, '#ded8ca'); yield;
    if (near) { ledge(K, 'shell', inset(r, 0.8), (p) => rim(p) + 1.9, 1.1, 0.9, '#e6e1d4'); ledge(K, 'shell', r, y + 7, 0.6, 0.8, '#ded8ca'); for (let h = 7 + 3.9 * 2; h < H - 14; h += 7.8) ledge(K, 'shell_', r, y + h, 0.7, 0.35, '#ded8ca', (i) => pick(i) === 'slant'); fence(ctx, r, 25); } yield;
  }
}

// ---------- Coca-Cola Arena ----------
// The map says 20 m, but 15,000 m2 of front (permasteelisagroup.com) round 480 m of wall make about 31. Panels in several greys that lean out a little, dark glass below, a low roof.
function* arena(K, ctx, near) {
  const y = ctx.y, r = even(R(951482038), near ? 64 : 28), all = R(612395873), low = inset(r, 2.5), eave = inset(r, -1.5);
  skin(K, 'dark', low, foot(ctx, r), y + 6.5, { bay: 3, floor: 6.5 }); skin(K, 'arena', r, y + 6.5, y + 32, { bay: 6, floor: 6.4, to: eave }); if (near) lid(K, 'shell', r, y + 6.5, '#8f979b', true); ledge(K, near ? 'steel' : 'shell', eave, y + 31.6, 0.8, 1.5, '#b7bfc4'); yield;
  let a = eave, h = 33; for (const [d, up] of near ? [[8, 34.6], [22, 36.6], [38, 37.8]] : [[20, 36.4], [38, 37.8]]) { const c = middle(r), b = r.map((p) => { const l = Math.hypot(p[0] - c[0], p[1] - c[1]), k = 1 - d / l; return [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]; }); skin(K, 'shell', a, y + h, y + up, { to: b, tint: '#c3c8ca' }); a = b; h = up; } lid(K, 'shell', a, y + h, '#c3c8ca');
  if (!near) return; yield; const yf = foot(ctx, all); skin(K, 'courses', all, yf, y + 4, { bay: 9, floor: 9 }); lid(K, 'concrete', all, y + 4, '#bdb9af'); ledge(K, 'shell', all, y + 3.7, 0.3, 0.6, '#d3d2cc');
  for (let i = 0; i < 64; i += 8) { for (let k = 0; k < 5; k++) { const s = (j) => { const f = (i + j) % 64, t = j / 5; return [mix(r[f][0], eave[f][0], t), y + mix(6.8, 31.6, t), mix(r[f][1], eave[f][1], t)]; }; bar(K, 'shell_', s(k), s(k + 1), 0.5, '#eef0ef'); } } fence(ctx, all, 6); // the slanting lines of lamps
}

// ---------- City Walk ----------
// What everybody remembers of its streets: hoops of mirror metal that hang on wires, a big one over the crossing and small ones over the pavements.
function hoop(K, x, y, z, r, h, thick) { const n = r > 4 ? 40 : 20, o = oval(x, z, r, r, 0, n), i = inset(o, thick); skin(K, 'steel', o, y, y + h, { tint: '#c9ced0' }); for (let k = 0; k < n; k++) { const a = i[k], b = i[(k + 1) % n], c = o[(k + 1) % n], d = o[k]; K.quad('steel', [b[0], y, b[1]], [a[0], y, a[1]], [a[0], y + h, a[1]], [b[0], y + h, b[1]], '#aeb4b7'); K.quad('steel', [d[0], y + h, d[1]], [c[0], y + h, c[1]], [b[0], y + h, b[1]], [a[0], y + h, a[1]], '#c9ced0'); K.quad('steel', [a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [d[0], y, d[1]], '#8f979b'); } }
const post = (ctx, x, z, r = 0.3) => { ctx.wall([x - r, z], [x + r, z], 5); ctx.wall([x, z - r], [x, z + r], 5); };
function* cityWalk(A, ctx) {
  const K = new Arch(), T = ctx.wide.terrain;
  const streets = lanes(ctx.wide.city).filter((q) => q.a < -1200 && q.b > -1450 && q.c < 260 && q.d > -120);
  for (const [x, z] of [[-1262, -46], [-1394, 187]]) { const y = T.at(x, z); hoop(K, x, y + 9.5, z, 8, 1.9, 0.5); for (let i = 0; i < 4; i++) { let a = 0, far = 21, p; find: for (far = 19; far < 32; far += 2) for (let k = 0; k < 9; k++) { a = 0.24 + i * Math.PI / 2 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 0.16; p = [x + Math.cos(a) * far, z + Math.sin(a) * far]; if (Math.hypot(p[0] + 1250, p[1] + 67) > 11 && !streets.some((q) => onRoad(p[0], p[1], q))) break find; /* the game may begin at -1250, -67 */ } const g = T.at(...p); post(ctx, ...p); bar(K, 'frame', [p[0], g - 0.3, p[1]], [p[0], g + 13, p[1]], 0.38, '#4d5356'); bar(K, 'iron_', [p[0], g + 12.8, p[1]], [x + Math.cos(a) * 7.8, y + 11.3, z + Math.sin(a) * 7.8], 0.05); } yield; }
  const road = ctx.wide.city.roads.find((r) => r.id === 496774664); if (road) for (const [x, z, dx, dz] of beads(road.pts, 30)) { const w = road.width / 2 + 2.6, px = x - dz * w, pz = z + dx * w, y = T.at(px, pz); post(ctx, px, pz); bar(K, 'frame', [px, y - 0.3, pz], [px + dz * 0.5, y + 9.5, pz - dx * 0.5], 0.34, '#a9b1ae'); for (const [h, l] of [[9.3, 1.5], [7.6, 1]]) bar(K, 'frame', [px + dz * 0.4, y + h, pz - dx * 0.4], [px + dz * (0.4 + l), y + h, pz - dx * (0.4 + l)], 0.5, '#5a6062', 0.14); const hx = px + dx * 15 - dz * 1.5, hz = pz + dz * 15 + dx * 1.5; hoop(K, hx, y + 6.6, hz, 2.1, 0.14, 0.12); hoop(K, hx, y + 7.05, hz, 1.8, 0.1, 0.1); for (const s of [-1, 1]) bar(K, 'iron_', [hx + dx * s * 15, y + 9.2, hz + dz * s * 15], [hx + dx * s * 2, y + 6.8, hz + dz * s * 2], 0.035); yield; }
  show(K, ctx);
}
/** The drivable roads with their boxes, and whether a spot lies on one: posts must not stand in a lane. */
const lanes = (city) => city.roads.filter((r) => r.drivable && !r.tunnel).map((r) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of r.pts) { a = Math.min(a, p[0]); b = Math.max(b, p[0]); c = Math.min(c, p[1]); d = Math.max(d, p[1]); } return { r, a: a - 12, b: b + 12, c: c - 12, d: d + 12 }; });
const onRoad = (x, z, q) => { const w = q.r.width / 2 + 0.7; if (x < q.a || x > q.b || z < q.c || z > q.d) return false; for (let i = 1; i < q.r.pts.length; i++) { const p = q.r.pts[i - 1], s = q.r.pts[i], dx = s[0] - p[0], dz = s[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(p[0] + dx * t - x, p[1] + dz * t - z) < w) return true; } return false; };
/** Points at even distances along a road, with its direction. */
function* beads(pts, gap) { let left = gap / 2; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.01) continue; const dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; for (; left < l; left += gap) yield [a[0] + dx * left, a[1] + dz * left, dx, dz]; left -= l; } }

// ---------- Sheikh Mohammed bin Rashid Boulevard ----------
// Its mark is the lamp: a silver needle, a little tilted, with one long thin bar across. About 18 m high. They stand along the whole ring, so they belong to no square: far() and build() draw the same few lines.
let needle = null; const spots = new WeakMap();
function lamps(ctx) {
  const city = ctx.wide.city, T = ctx.wide.terrain; let at = spots.get(city);
  if (!at) { at = []; const street = (r) => /bin Rashid Boulevard/.test(r.latin) && r.width > 9 && !r.tunnel, others = lanes(city);
    for (const r of city.roads) if (street(r)) for (const [x, z, dx, dz] of beads(r.pts, 52)) { const w = r.width / 2 + 1.5, px = x - dz * w, pz = z + dx * w; if (others.some((q) => onRoad(px, pz, q)) || at.some((q) => Math.hypot(q[0] - px, q[1] - pz) < 34)) continue; at.push([px, pz, Math.atan2(dx, dz)]); } spots.set(city, at); }
  if (!needle) { const K = new Arch(); K.at(0, 0, 0, 0, () => { const c = (k) => [[0.24, 0, -0.24, 0][k % 4], -0.4, [0, 0.24, 0, -0.24][k % 4]]; for (let i = 0; i < 4; i++) K.tri('steel', c(i + 1), c(i), [0.95, 18.5, 0], '#d3d8da'); const q = [[-0.17, 10.4], [0.17, 10.4], [0.17, 10.64], [-0.17, 10.64]]; for (let i = 0; i < 4; i++) { const u = q[i], v = q[(i + 1) % 4]; K.quad('steel', [5.2, u[1], u[0]], [-4.2, u[1], u[0]], [-4.2, v[1], v[0]], [5.2, v[1], v[0]], '#5e666b'); } }); const o = K.b.steel; needle = new THREE.BufferGeometry(); needle.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); needle.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); needle.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); needle.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2)); }
  const m = new THREE.InstancedMesh(needle, ctx.mats.metal, at.length), M = new THREE.Matrix4(); at.forEach(([x, z, a], i) => { m.setMatrixAt(i, M.makeRotationY(a).setPosition(x, T.at(x, z), z)); }); m.userData.shared = true; m.castShadow = false; m.computeBoundingSphere(); m.name = 'boulevard lamps'; ctx.scene.add(m);
}

export const sites = [
  { id: 'dubai-opera', name: 'Dubai Opera', at: [25.1957, 55.2720], r: 72, replaces: [475848632], ...both(opera) },
  { id: 'address-downtown', name: 'Address Downtown', at: [25.1941, 55.2789], r: 70, replaces: [47515674, 532836513], ...both(downtown) },
  { id: 'address-sky-view', name: 'Address Sky View', at: [25.2015, 55.2708], r: 60, replaces: [1041684723, 723558047, 723558400, 1099630420, 1099630421, 1099630422, 1099630423, 1099630424, 723558399, 934665040, ...SHELLS.map((s) => s[0])], ...both(skyView) },
  { id: 'fountain-views', name: 'Address Fountain Views', at: [25.1947, 55.2824], r: 40, replaces: [532838475, 532838476, 532838477, 1597871512, 1597871513], ...both(fountain) },
  { id: 'address-residences-opera', name: 'Address Residences Dubai Opera', at: [25.1973, 55.2718], r: 40, replaces: [1047612084, 1047612085], ...both(residences) },
  { id: 'burj-vista', name: 'Burj Vista', at: [25.1986, 55.2713], r: 35, replaces: [838984831, 838984833], ...both(vista) },
  { id: 'coca-cola-arena', name: 'Coca-Cola Arena', at: [25.2037, 55.2658], r: 78, replaces: [612395873, 951482038], ...both(arena) },
  { id: 'city-walk', name: 'City Walk', at: [25.2052, 55.2635], r: 10, build: cityWalk },
  { id: 'boulevard', name: 'Mohammed bin Rashid Boulevard', at: [25.1959, 55.2703], r: 4, build: (A, ctx) => lamps(ctx), far: (A, ctx) => lamps(ctx) },
];
