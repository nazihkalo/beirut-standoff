// Draws the storefronts: a real recessed shop window with frames, glass and a dim room behind it, and the shop's own name on
// box letters, a painted board or an awning. facades.js cuts the opening (`at.hole`, metres high) and tells us its wall colour.
import * as THREE from 'three';
import { hash } from './world.js';
import { L, Quads, facadeMaterials, hex, mul } from './facadekit.js';
import { tileOf } from './kit.js';

const BOARDS = { food: ['#6f2a22', '#1f3f35', '#8a5a2a', '#26343f'], style: ['#1c1c22', '#cfc6b6', '#4e2a3a', '#2f3b52'], service: ['#1d4467', '#125049', '#3a3f55'], shop: ['#7d3322', '#24505f', '#9a7a34', '#33492f'] };
const LETTERS = ['#f1ece0', '#24211e', '#b08d4a', '#e9e4d8'];
const CW = 512, CH = 80, COLS = 4, ROWS = 25; // names per texture

const dark = (c) => { const n = parseInt(c.slice(1), 16); return (n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11 < 150; };
const seed = (s) => { let h = 7; for (const c of s) h = Math.imul(h, 31) + c.codePointAt(0) | 0; return hash(Math.abs(h)); };

export function boardText(name) { // "Bank - Allenby Branch" reads better on a board as "Bank"
  const n = name.replace(/\s+/g, ' ').trim(); if (n.length <= 26) return n;
  const head = n.split(/\s[-–|•:]\s|\s?[(|]/)[0].trim(); return head.length >= 3 ? head : n;
}

const FONTS = ['800 %px "Avenir Next", "Segoe UI", "Geeza Pro", sans-serif', '600 %px Didot, Georgia, "Geeza Pro", serif', '700 %px Futura, "Trebuchet MS", "Geeza Pro", sans-serif', '500 %px "Helvetica Neue", Arial, "Geeza Pro", sans-serif'];
/** Writes the name; returns the width of the text in pixels. `bg` null leaves the background empty, for cut-out letters. */
function drawName(x, px, py, name, bg, fg, face) {
  x.save(); x.beginPath(); x.rect(px, py, CW, CH); x.clip(); x.clearRect(px, py, CW, CH);
  if (bg) { x.fillStyle = bg; x.fillRect(px, py, CW, CH); }
  let t = boardText(name), size = 54; const font = () => { x.font = face.replace('%', size); };
  for (font(); size > 24 && x.measureText(t).width > CW - 44; size -= 2) font();
  if (x.measureText(t).width > CW - 44) { const all = [...t]; while (all.length > 4 && x.measureText(all.join('') + '…').width > CW - 44) all.pop(); t = all.join('').trim() + '…'; }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = fg; x.fillText(t, px + CW / 2, py + CH / 2 + 3); const wide = x.measureText(t).width; x.restore(); return wide;
}

/** Plain textured quads for the name sheets. */
class Sheet {
  constructor() { this.p = []; this.u = []; }
  add(a, b, c, d, [u0, v0, u1, v1]) { this.p.push(...a, ...b, ...c, ...a, ...c, ...d); this.u.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1); }
  mesh(mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.computeVertexNormals(); return new THREE.Mesh(g, mat); }
}

export function buildStorefronts(scene, fronts) {
  if (!fronts.length) return;
  const per = COLS * ROWS, tiles = new Map(), panes = new Quads(true), [solid, , shopGlass] = facadeMaterials();
  for (let page = 0; page * per < fronts.length; page++) {
    const c = document.createElement('canvas'); c.width = CW * COLS; c.height = CH * ROWS; const x = c.getContext('2d'), names = new Sheet();
    fronts.slice(page * per, (page + 1) * per).forEach((f, i) => {
      const { at } = f, r = seed(f.name), r2 = seed(f.name + 'x'), set = BOARDS[f.kind], bg = set[Math.floor(r * set.length)], paint = hex(bg), kind = f.kind;
      if (!at.hole) { hangSign(x, f, i, names, c, tiles, bg, paint, r); return; }
      const n = [at.nx, at.nz], t = [at.nz, -at.nx], o = [at.x, at.z], h = at.w / 2, key = tileOf(at.x / 2, at.z / 2); if (!tiles.has(key)) tiles.set(key, new Quads(true)); const q = tiles.get(key);
      const P = (s, y, d) => [o[0] + t[0] * s + n[0] * d, y, o[1] + t[1] * s + n[1] * d];
      // Without a cut opening (a landmark's wall, say) the same shopfront is a shallow box standing on the wall.
      const cut = !!at.hole, top = cut ? at.hole : Math.min(2.65, at.h - 0.85), wall = at.wall || [200, 190, 170], z0 = cut ? -0.32 : 0.12, room = cut ? 1.9 : 0.1, zb = z0 - room;
      const frame = r2 < 0.45 ? [44, 44, 47] : r2 < 0.7 ? [150, 152, 152] : paint, fw = 0.07;
      if (cut) { q.flat(P(-h, 0, 0), P(-h, 0, z0), P(-h, top, z0), P(-h, top, 0), L.ashlar, wall); q.flat(P(h, 0, z0), P(h, 0, 0), P(h, top, 0), P(h, top, z0), L.ashlar, wall); q.flat(P(-h, top, z0), P(h, top, z0), P(h, top, 0), P(-h, top, 0), L.plaster, mul(wall, 0.8)); }
      else { q.box(o, t, n, -h - 0.06, -h, 0, top, 0, z0 + 0.04, L.metal, frame); q.box(o, t, n, h, h + 0.06, 0, top, 0, z0 + 0.04, L.metal, frame); }
      q.flat(P(-h, 0.02, cut ? 0.02 : z0), P(h, 0.02, cut ? 0.02 : z0), P(h, 0.02, zb), P(-h, 0.02, zb), L.panel, kind === 'food' ? [96, 78, 62] : [112, 108, 100], 1.6);
      // the room: dim, because daylight barely reaches it
      const lit = q.c.length, dim = [112, 104, 93], y1 = top - 0.04; if (cut) { q.flat(P(-h, 0, z0), P(-h, 0, zb), P(-h, y1, zb), P(-h, y1, z0), L.plaster, dim); q.flat(P(h, 0, zb), P(h, 0, z0), P(h, y1, z0), P(h, y1, zb), L.plaster, dim); q.flat(P(-h, y1, zb), P(h, y1, zb), P(h, y1, z0), P(-h, y1, z0), L.plaster, [60, 58, 54]); }
      const v3 = /caf[eé]|coffee|espresso|starbucks|قهوة|مقهى/i.test(f.name) ? 0 : /bar\b|pub|club|drink|wine|lounge|bistro|restau/i.test(f.name) ? 1 : Math.floor(r2 * 3), rooms = kind === 'food' ? [L[['room_cafe', 'room_rest', 'room_bake', 'room_deli'][/bak|patis|pain|paul|sweet|croiss|حلو|فرن/i.test(f.name) ? 2 : /salat|salad|bowl|juice|fruit|fresh|green|market|عصير/i.test(f.name) || v3 === 2 ? 3 : v3]]] : kind === 'style' ? [L[r2 < 0.5 ? 'room_rail' : 'room_bags']] : kind === 'service' ? [L.room_desk] : [L[/book|librair|antoine|مكتب/i.test(f.name) ? 'room_books' : /marbl|tile|carpet|rug|gallery|décor|decor|design|home/i.test(f.name) ? 'room_wares' : /sport|adidas|nike|puma|shoe|bag/i.test(f.name) ? 'room_bags' : v3 ? 'room_goods' : 'room_wares']], k = Math.max(1, Math.round(at.w / 3.4)); for (let j = 0; j < k; j++) q.quad(P(-h + at.w * j / k, 0, zb), P(-h + at.w * (j + 1) / k, 0, zb), P(-h + at.w * (j + 1) / k, y1, zb), P(-h + at.w * j / k, y1, zb), [n[0], 0, n[1]], [0, 0, 1, 1], rooms[0], at.w / k, y1, [255, 255, 255]);
      const door = r < 0.33 ? -h + 0.5 : r < 0.66 ? h - 1.55 : -0.52, dw = 1.05, kick = kind === 'style' ? 0.12 : 0.42; // door left, right or in the middle
      if (cut) for (let j = 0; j < 4; j++) { const s = -h + 0.5 + (at.w - 1) * j / 3; if (s > door - 0.3 && s < door + dw + 0.3) continue; const c2 = [[120, 58, 44], [186, 172, 142], [62, 80, 92], [44, 42, 44]][(j + (r2 * 9 | 0)) % 4];
        if (kind === 'style') dummy(q, P(s, 0, z0 - 0.7), t, n, c2, j % 2);
        else if (kind === 'food') { q.box(P2(P(s, 0, z0 - 0.8)), t, n, -0.36, 0.36, 0.72, 0.76, -0.3, 0.3, L.metal, [120, 84, 54], { back: true }); q.box(P2(P(s, 0, z0 - 0.8)), t, n, -0.03, 0.03, 0, 0.72, -0.03, 0.03, L.metal, [40, 40, 42], { back: true }); }
        else if (kind !== 'service') q.box(P2(P(s, 0, z0 - 0.5)), t, n, -0.42, 0.42, 0, 0.4 + 0.25 * hash(j * 7 + (r * 99 | 0)), -0.22, 0.22, L.plaster, mul(c2, 0.45), { back: true }); }
      if (cut && kind === 'service') q.box(P2(P(0, 0, z0 - 1.35)), t, n, -at.w * 0.3, at.w * 0.3, 0, 1.08, -0.3, 0.3, L.concrete, [128, 122, 112]);
      if (cut && kind === 'food') { // a counter with a display case, and pendant lamps
        const c0 = door < -0.6 ? 0.1 : -h + 0.25, c1 = c0 + Math.min(2.1, at.w * 0.45), zc = z0 - 1.15; q.box(P2(P(0, 0, zc)), t, n, c0, c1, 0, 1.12, -0.35, 0.2, L.concrete, paint, { front: L.case }); q.box(P2(P(0, 0, zc)), t, n, c0 + 0.2, c0 + 0.55, 1.12, 1.42, -0.2, 0.05, L.metal, [52, 52, 54]);
        for (let j = 0; j < 3; j++) { const s = -h + at.w * (j + 0.5) / 3; q.box(P2(P(s, 0, z0 - 0.7)), t, n, -0.01, 0.01, top - 0.75, top, -0.01, 0.01, L.metal, [30, 30, 30], { bottom: false }); q.box(P2(P(s, 0, z0 - 0.7)), t, n, -0.12, 0.12, top - 0.9, top - 0.75, -0.12, 0.12, L.metal, r > 0.5 ? [38, 36, 34] : [150, 104, 56]); q.box(P2(P(s, 0, z0 - 0.7)), t, n, -0.09, 0.09, top - 0.94, top - 0.9, -0.09, 0.09, L.lamp, [255, 255, 255]); } }
      for (let j = lit + 3; j < q.c.length; j += 4) q.c[j] = 0; // tells the shader that lamps light this
      // frames
      const bar = (a, b, y0, y2, c2 = frame) => q.box(o, t, n, a, b, y0, y2, z0 - 0.05, z0 + 0.04, L.metal, c2, { back: true }), over = Math.min(top - 0.35, 2.25);
      bar(-h, -h + fw, 0, top); bar(h - fw, h, 0, top); bar(-h, h, top - fw, top); bar(-h, h, over, over + 0.06);
      if (door > -h + 0.1) { bar(-h, door, 0, kick, kind === 'food' ? paint : frame); } if (door + dw < h - 0.1) bar(door + dw, h, 0, kick, kind === 'food' ? paint : frame);
      bar(door - 0.03, door + 0.04, 0, over); bar(door + dw - 0.04, door + dw + 0.03, 0, over); bar(door, door + dw, 0, 0.1); bar(door + dw - 0.16, door + dw - 0.12, 0.85, 1.35, [176, 172, 160]);
      for (const [a, b] of [[-h, door], [door + dw, h]]) if (b - a > 2.4) bar((a + b) / 2 - 0.025, (a + b) / 2 + 0.025, kick, top);
      panes.quad(P(-h, 0.05, z0), P(h, 0.05, z0), P(h, top, z0), P(-h, top, z0), [n[0], 0, n[1]], [0, 0, 1, 1], L.metal, at.w, top, [255, 255, 255, 255 * r]);
      if (cut) q.box(o, t, n, -h, h, 0, 0.05, z0, 0.03, L.concrete, [170, 164, 152]);
      // the name: box letters on the wall, a painted board, or an awning with the name on its front edge
      const px = i % COLS * CW, py = Math.floor(i / COLS) * CH, room2 = (cut ? at.floor : at.h) - top, tall = Math.min(0.82, at.w * CH / CW, room2 - 0.2), wide = tall * CW / CH / 2;
      const lum = wall[0] * 0.3 + wall[1] * 0.59 + wall[2] * 0.11, type = r2 < 0.42 && cut ? 'letters' : (kind === 'food' || r2 > 0.8) && cut && at.w > 3 ? 'awning' : 'board';
      const fg = type === 'letters' ? (lum > 110 ? (r > 0.35 ? '#24211e' : '#5a2a20') : LETTERS[0]) : dark(bg) ? (r > 0.5 ? '#f3ead6' : '#d9b978') : '#2a2320';
      drawName(x, px, py, f.name, type === 'letters' ? null : bg, fg, FONTS[Math.floor(seed(f.name + 'f') * FONTS.length)]);
      const uv = [(px + 1) / c.width, 1 - (py + CH - 1) / c.height, (px + CW - 1) / c.width, 1 - (py + 1) / c.height], yb = top + (room2 - tall) / 2 - 0.05;
      const put = (y, d, w2 = wide, tl = tall, lean = 0) => names.add(P(-w2, y, d), P(w2, y, d), P(w2, y + tl, d - lean), P(-w2, y + tl, d - lean), uv);
      if (type === 'letters') for (let j = 0; j < 4; j++) put(yb, 0.03 + j * 0.018);
      else if (type === 'board') { q.box(o, t, n, -h, h, yb - 0.02, yb + tall + 0.02, 0.0, 0.13, L.metal, paint); q.box(o, t, n, -h - 0.03, h + 0.03, yb + tall + 0.02, yb + tall + 0.07, 0, 0.18, L.metal, mul(paint, 0.7)); put(yb, 0.14); }
      else { const y2 = top + 0.35, out = 1.25, drop = 0.62, vl = Math.min(0.34, at.w * CH / CW), W2 = vl * CW / CH / 2, m = 0.1, cloth = r > 0.4 ? L.plaster : L.fabric;
        const A = P(-h, y2 - drop, out), B = P(h, y2 - drop, out), C = P(h, y2, 0.03), D = P(-h, y2, 0.03), low = (v) => [v[0], v[1] - vl, v[2]]; q.flat(A, B, C, D, cloth, paint, 2); q.flat(B, A, D, C, cloth, mul(paint, 0.7), 2);
        q.flat(low(A), low(B), B, A, cloth === L.fabric ? L.plaster : cloth, paint, 2); q.flat(low(B), low(A), A, B, L.plaster, mul(paint, 0.7), 2); for (const [E, F] of [[A, D], [C, B]]) { const G = [F[0], E[1] < F[1] ? E[1] : F[1], F[2]]; if (E === A) q.tri(G, A, D, L.plaster, mul(paint, 0.85)); else q.tri(B, [C[0], B[1], C[2]], C, L.plaster, mul(paint, 0.85)); }
        put(y2 - drop - vl, out + m * 0.1, W2, vl); for (const s of [-h + 0.05, h - 0.1]) q.box(o, t, n, s, s + 0.04, y2 - drop - 0.02, y2 - drop + 0.02, 0, out, L.metal, [90, 90, 92]); }
    });
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; const m = names.mesh(new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.45, roughness: 0.55 })); m.receiveShadow = true; scene.add(m);
  }
  for (const q of tiles.values()) { const m = q.mesh(solid); m.receiveShadow = true; scene.add(m); }
  const glass = panes.mesh(shopGlass); glass.renderOrder = 2; scene.add(glass);
}
const P2 = (p) => [p[0], p[2]];

/** Shops on a landmark's arcade: an awning with the name, hung inside the nearest arch. Bays as in landmarks/nejmeh.js. */
function hangSign(x, f, i, names, c, tiles, bg, paint, r) {
  const { at } = f, pts = at.host.pts; let half = 1.35, ox = at.x, oz = at.z;
  pts.forEach((p, k) => { const q = pts[(k + 1) % pts.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 5) return; const tx = (q[0] - p[0]) / l, tz = (q[1] - p[1]) / l, s = (at.x - p[0]) * tx + (at.z - p[1]) * tz; if (Math.abs((at.x - p[0]) * tz - (at.z - p[1]) * tx) > 0.2 || s < 0 || s > l) return;
    const m = Math.max(1, Math.round((l - 1.2) / 3.9)), bw = (l - 1.2) / m, a = Math.max(0, Math.min(m - 1, Math.floor((s - 0.6) / bw))), at2 = 0.6 + (a + 0.5) * bw; half = Math.min(2.9, bw - 1) / 2 - 0.04; ox = p[0] + tx * at2; oz = p[1] + tz * at2; });
  const key = tileOf(ox / 2, oz / 2); if (!tiles.has(key)) tiles.set(key, new Quads(true)); const q = tiles.get(key), n = [at.nx, at.nz], t = [at.nz, -at.nx], P = (s, y, d) => [ox + t[0] * s + n[0] * d, y, oz + t[1] * s + n[1] * d];
  const px = i % COLS * CW, py = Math.floor(i / COLS) * CH, h = half, y2 = 3.2, y1 = 2.72, out = 0.95, vl = Math.min(0.36, h * 2 * CH / CW), w2 = vl * CW / CH / 2, uv = [(px + 1) / c.width, 1 - (py + CH - 1) / c.height, (px + CW - 1) / c.width, 1 - (py + 1) / c.height];
  drawName(x, px, py, f.name, bg, dark(bg) ? '#f3ead6' : '#2a2320', FONTS[Math.floor(r * FONTS.length)]);
  q.flat(P(-h, y1, out), P(h, y1, out), P(h, y2, -0.1), P(-h, y2, -0.1), L.plaster, paint, 2); q.flat(P(h, y1, out), P(-h, y1, out), P(-h, y2, -0.1), P(h, y2, -0.1), L.plaster, mul(paint, 0.7), 2);
  q.box([ox, oz], t, n, -h, h, y1 - vl, y1, out - 0.02, out, L.plaster, paint, { back: true }); for (const s of [-h, h - 0.04]) q.box([ox, oz], t, n, s, s + 0.04, y1 - 0.02, y1 + 0.02, -0.1, out, L.metal, [80, 80, 82]);
  names.add(P(-w2, y1 - vl, out + 0.012), P(w2, y1 - vl, out + 0.012), P(w2, y1, out + 0.012), P(-w2, y1, out + 0.012), uv);
}

/** A shop-window dummy: rings of an oval body from hem to head, in a dress or trousers and a top. */
function dummy(q, p, t, n, col, dress) {
  const skin = [172, 160, 142], low = dress ? col : mul(col, 0.5), rings = dress ? [[0.62, 0.23, 0.17], [1.02, 0.15, 0.12], [1.14, 0.12, 0.09], [1.36, 0.16, 0.11], [1.47, 0.18, 0.09], [1.53, 0.06, 0.06], [1.6, 0.05, 0.05], [1.66, 0.075, 0.09], [1.76, 0.08, 0.1], [1.84, 0.03, 0.04]] : [[0.14, 0.13, 0.08], [0.86, 0.16, 0.11], [1.0, 0.15, 0.11], [1.14, 0.14, 0.1], [1.36, 0.19, 0.12], [1.47, 0.21, 0.1], [1.53, 0.06, 0.06], [1.6, 0.05, 0.05], [1.66, 0.075, 0.09], [1.76, 0.08, 0.1], [1.84, 0.03, 0.04]];
  const N = 8, P = (k, [y, rx, rz]) => { const a = k / N * 6.28319, u = Math.sin(a) * rx, v = Math.cos(a) * rz; return [p[0] + t[0] * u + n[0] * v, y, p[2] + t[1] * u + n[1] * v]; };
  for (let r = 1; r < rings.length; r++) { const A = rings[r - 1], B = rings[r], c = A[0] >= 1.47 ? skin : B[0] <= 0.9 ? low : col; for (let k = 0; k < N; k++) q.flat(P(k, A), P(k + 1, A), P(k + 1, B), P(k, B), L.plaster, c); }
  const o = [p[0], p[2]]; for (const s of [-1, 1]) q.box([o[0] + t[0] * s * 0.23, o[1] + t[1] * s * 0.23], t, n, -0.035, 0.035, 0.86, 1.44, -0.04, 0.04, L.plaster, mul(col, 0.92), { back: true });
  q.box(o, t, n, -0.015, 0.015, 0.03, 0.7, -0.015, 0.015, L.metal, [96, 96, 98], { back: true, bottom: false }); q.box(o, t, n, -0.19, 0.19, 0.02, 0.05, -0.19, 0.19, L.metal, [96, 96, 98], { back: true, bottom: false });
}
