// Shared pieces for the airport and its surroundings: materials, signs, draped paint, walls round an outline, long curved roofs, airliners.
import * as THREE from 'three';
import { Arch } from '../../landmarks/arch.js';
import { LITE } from '../../device.js';

export const area = (r) => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
/** The outline running so that the outside is on the +z side of every edge when seen along +x. */
export const turn = (r) => (area(r) > 0 ? r.slice().reverse() : r);
export const inside = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
export const away = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
export const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
/** The other way round from world.toLocal: metres to [lat, lon]. */
export const place = (x, z) => [33.8953 - z / 111320, 35.506 + x / (111320 * Math.cos(33.8953 * Math.PI / 180))];
/** Lowest bare ground under an outline. */
export const foot = (ctx, r) => Math.min(...r.map((p) => ctx.wide.terrain.at(p[0], p[1])));

// ---------- materials ----------
const SIGNS = [['مطار رفيق الحريري الدولي - بيروت', 'Beirut Rafic Hariri International Airport', '#1d3f63', '#fff'], ['المغادرة', 'Departures', '#f2c230', '#111'], ['الوصول', 'Arrivals', '#f2c230', '#111'], ['موقف السيارات', 'Car park', '#0d4d8c', '#fff'], ['مستشفى رفيق الحريري الجامعي', 'Rafic Hariri University Hospital', '#1e5f86', '#fff'], ['الشحن الجوي', 'Air cargo', '#0d4d8c', '#fff'], ['الطيران العام', 'General Aviation Terminal', '#1d3f63', '#fff'], ['', '', '#fff', '#fff']];
const canvas = function* (w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const it = draw(c.getContext('2d')); if (it?.next) yield* it; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const signs = () => canvas(1024, 1024, function* (x) { x.textAlign = 'center'; x.textBaseline = 'middle'; for (const [i, [ar, en, bg, fg]] of SIGNS.entries()) { x.fillStyle = bg; x.fillRect(0, i * 128, 1024, 128); x.fillStyle = fg; x.font = '700 54px "Geeza Pro", "Noto Sans Arabic", Tahoma, sans-serif'; x.fillText(ar, 512, i * 128 + 38, 980); x.font = '600 42px "Helvetica Neue", Arial, sans-serif'; x.fillText(en, 512, i * 128 + 94, 980); yield; } });
const mesh = function* () { const t = yield* canvas(64, 64, (x) => { x.clearRect(0, 0, 64, 64); x.strokeStyle = '#a9b0b2'; x.lineWidth = 5; for (const s of [-64, 0, 64]) { x.beginPath(); x.moveTo(s, 0); x.lineTo(s + 64, 64); x.moveTo(s + 64, 0); x.lineTo(s, 64); x.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
/** Eight invented abstract wall paintings, side by side in a 4 x 2 sheet. */
const paintings = () => canvas(LITE ? 1024 : 2048, LITE ? 512 : 1024, function* (x) {
  if (LITE) x.scale(0.5, 0.5);
  const P = [['#f4b63f', '#e4572e', '#17768f', '#f7efe0'], ['#2a9d8f', '#f4e9cd', '#e76f51', '#264653'], ['#f28fb1', '#5b3f8c', '#fbd65c', '#ffffff'], ['#3f8fd2', '#fef3d6', '#f25c54', '#143d59'], ['#7cc576', '#f7f3e3', '#f2a541', '#2f5d50'], ['#ef6f6c', '#ffe8c2', '#465775', '#56e39f'], ['#f9d949', '#3c84ab', '#f45050', '#f0f0f0'], ['#8ecae6', '#ffb703', '#fb8500', '#023047']];
  for (const [n, c] of P.entries()) {
    const S = 512, r = (k) => hash(n * 97 + k); x.save(); x.translate(n % 4 * S, (n >> 2) * S); x.beginPath(); x.rect(0, 0, S, S); x.clip(); x.fillStyle = c[0]; x.fillRect(0, 0, S, S);
    if (n === 0) for (let k = 0; k < 9; k++) { x.fillStyle = c[k % 4]; x.beginPath(); x.moveTo(k * 90 - 120, S); x.lineTo(k * 90 + 40, S); x.lineTo(k * 90 + 200, 0); x.lineTo(k * 90 + 40, 0); x.fill(); }
    if (n === 1) for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { x.fillStyle = c[1 + (i * 5 + j * 3) % 3]; x.beginPath(); x.moveTo(i * 86, j * 86); x.lineTo(i * 86 + 86, j * 86 + (i + j) % 2 * 86); x.lineTo(i * 86, j * 86 + 86); x.fill(); }
    if (n === 2) for (let k = 0; k < 7; k++) for (let q = 3; q; q--) { x.fillStyle = c[q]; x.beginPath(); x.arc(r(k) * S, r(k + 20) * S, (20 + 45 * r(k + 40)) * q / 1.6, 0, 7); x.fill(); }
    if (n === 3) for (let k = 0; k < 8; k++) { x.strokeStyle = c[1 + k % 3]; x.lineWidth = 30; x.beginPath(); for (let u = 0; u <= S; u += 16) x.lineTo(u, k * 68 + 20 + Math.sin(u / 60 + k * 0.7) * 26); x.stroke(); }
    if (n === 4) for (let k = 0; k < 26; k++) { x.save(); x.translate(r(k) * S, r(k + 30) * S); x.rotate(r(k + 60) * 6.3); x.fillStyle = c[1 + k % 3]; x.beginPath(); x.ellipse(0, 0, 62, 20, 0, 0, 7); x.fill(); x.restore(); }
    if (n === 5) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = c[(i + j * 2) % 4]; x.fillRect(i * 128, j * 128, 128, 128); x.fillStyle = c[(i + j * 2 + 1) % 4]; x.beginPath(); x.arc(i * 128 + (i % 2) * 128, j * 128 + (j % 2) * 128, 118, 0, 7); x.save(); x.clip(); x.fillRect(i * 128, j * 128, 128, 128); x.restore(); }
    if (n === 6) for (let k = 0; k < 14; k++) { x.fillStyle = c[1 + k % 3]; x.beginPath(); x.moveTo(256, 300); x.arc(256, 300, 620, k / 14 * 6.283, (k + 0.55) / 14 * 6.283); x.fill(); }
    if (n === 7) for (let k = 0; k < 6; k++) { x.fillStyle = c[1 + k % 3]; x.beginPath(); x.moveTo(0, S); for (let u = 0; u <= S; u += 64) x.lineTo(u, 120 + k * 72 + (r(k * 9 + u) - 0.5) * 90); x.lineTo(S, S); x.fill(); }
    x.restore(); yield;
  }
});
/** Adds what the airport needs to the materials all landmarks share, a little at a time: yield* own(mats) before drawing. */
export function* own(mats) {
  if (mats.apPlane) return; const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  mats.apPaint ||= std({ roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 }); mats.apLight ||= new THREE.MeshBasicMaterial({ vertexColors: true });
  
  if (!mats.apSign) { const map = yield* signs(); mats.apSign ||= std({ map, roughness: 0.55 }); } if (!mats.apFence) { const map = yield* mesh(); mats.apFence ||= std({ map, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.3 }); }
  if (!mats.apMural) { const map = yield* paintings(); mats.apMural ||= std({ map, roughness: 0.92 }); } mats.apPlane ||= std({ roughness: 0.42, metalness: 0.08, side: THREE.DoubleSide });
}
/** Board number n of the sheet above, w metres wide, in the frame's xy plane. */
export const sign = (A, n, x, y, z, w, h = w / 8) => A.quad('apSign_', [x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], '#fff', null, [[0, 1 - (n + 1) / 8], [1, 1 - (n + 1) / 8], [1, 1 - n / 8], [0, 1 - n / 8]]);

// ---------- shapes ----------
/** A triangle that always faces up. */
export const flat = (A, m, a, b, c, tint) => ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < 0 ? A.tri(m, a, c, b, tint) : A.tri(m, a, b, c, tint));
export const roof = (A, m, r, y, tint) => { for (const f of THREE.ShapeUtils.triangulateShape(r.map((p) => new THREE.Vector2(...p)), [])) flat(A, m, ...f.map((i) => [r[i][0], y, r[i][1]]), tint); };
/** The same seen from below. */
export const under = (A, m, r, y, tint) => { for (const f of THREE.ShapeUtils.triangulateShape(r.map((p) => new THREE.Vector2(...p)), [])) { const [a, b, c] = f.map((i) => [r[i][0], y, r[i][1]]), up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0; if (up) A.tri(m, a, c, b, tint); else A.tri(m, a, b, c, tint); } };
/** fn(A, length, index) for every wall of an outline, with x along the wall, y up from `y` and z outwards. */
export const round = (A, r, y, fn) => { const R = turn(r); R.forEach((p, i) => { const q = R[(i + 1) % R.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L > 0.05) A.at(p[0], y, p[1], Math.atan2(p[1] - q[1], q[0] - p[0]), () => fn(A, L, i, p, q)); }); };
export const strip = (A, m, x0, x1, y0, y1, z, tint) => A.quad(m, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], tint);
/** Paint draped over the ground: a rectangle from v0 to v1 along a direction and u0 to u1 across it. */
export function paint(ctx, A, o, d, u0, u1, v0, v1, tint, m = 'apPaint_', lift = 0.06) {
  const n = Math.max(1, Math.ceil(Math.abs(v1 - v0) / 10)), P = (u, v) => { const x = o[0] + d[0] * v - d[1] * u, z = o[1] + d[1] * v + d[0] * u; return [x, ctx.wide.y(x, z) + lift, z]; };
  for (let k = 0; k < n; k++) { const a = v0 + (v1 - v0) * k / n, b = v0 + (v1 - v0) * (k + 1) / n, p = P(u0, a), q = P(u1, a), r = P(u1, b), s = P(u0, b); flat(A, m, p, q, r, tint); flat(A, m, p, r, s, tint); }
}
/** A soft-edged patch on the ground: a green, a bunker. */
export function patch(ctx, A, x, z, rx, rz, seed, tint, lift = 0.05) {
  const n = 18, at = (i, k) => { const a = i / n * 6.2832, r = k * (0.85 + 0.15 * Math.sin(a * 2 + seed) + 0.08 * Math.sin(a * 3 + seed * 2)), px = x + Math.cos(a) * rx * r, pz = z + Math.sin(a) * rz * r; return [px, ctx.wide.y(px, pz) + lift, pz]; }, c = [x, ctx.wide.y(x, z) + lift, z];
  for (let i = 0; i < n; i++) { const a = at(i, 0.5), b = at(i + 1, 0.5), p = at(i, 1), q = at(i + 1, 1); flat(A, 'apPaint_', c, a, b, tint); flat(A, 'apPaint_', a, p, q, tint); flat(A, 'apPaint_', a, q, b, tint); }
}
/** A long curved roof from a to b, `half` metres to either side, with glass ends and a strip of windows below its edges. */
export function vault(A, a, b, half, y, rise, tint, { clear = 1.6, over = 1.5, ribs = 12, mat = 'plain', end = 'glass', endTint = '#fff' } = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = 12, R = (half * half + rise * rise) / (2 * rise), t = Math.asin(Math.min(1, half / R)), P = Array.from({ length: n + 1 }, (_, i) => { const q = -t + 2 * t * i / n; return [Math.sin(q) * R, Math.cos(q) * R - R + rise + clear, Math.sin(q), Math.cos(q)]; });
  A.at(a[0], y, a[1], Math.atan2(a[1] - b[1], b[0] - a[0]), () => {
    for (let i = 0; i < n; i++) { const [u, h, s, c] = P[i], [U, H, S, C] = P[i + 1]; A.quad(mat, [-over, H, U], [-over, h, u], [L + over, h, u], [L + over, H, U], tint, [[0, C, S], [0, c, s], [0, c, s], [0, C, S]]); for (const [x, f] of [[0, -1], [L, 1]]) { const q = [[x, 0, u], [x, 0, U], [x, H, U], [x, h, u]]; if (f > 0) q.reverse(); A.quad(end, ...q, endTint); } }
    for (const s of [1, -1]) { const z = s * half, q = [[0, 0, z], [L, 0, z], [L, clear, z], [0, clear, z]]; if (s < 0) q.reverse(); A.quad('glass', ...q); }
    for (let k = 0, m = Math.round(L / ribs); k <= m; k++) { const x = k / m * L; for (let i = 0; i < n; i++) { const [u, h] = P[i], [U, H] = P[i + 1]; A.quad('plain_', [x - 0.25, H + 0.12, U], [x - 0.25, h + 0.12, u], [x + 0.25, h + 0.12, u], [x + 0.25, H + 0.12, U], '#f4f5f4'); } }
  });
}

// ---------- airliners ----------
const geoOf = (b) => { const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', b.p, 3], ['normal', b.n, 3], ['color', b.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); g.computeBoundingSphere(); return g; };
let planes = null;
/** Three shapes: the white body, a fin and engines to be tinted, and a fin in the colours of the Lebanese flag. The nose is at the origin and looks along +z. */
function shapes() {
  if (planes) return planes; const A = new Arch(), Y = 3.7, lie = (y, z, fn) => { const m = A.m; A.m = m.clone().multiply(new THREE.Matrix4().makeTranslation(0, y, z)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)); fn(); A.m = m; };
  const wing = (m, tint, r, t, th) => { for (const s of [1, -1]) { const p = ([x, y, z], d) => [x * s, y + d, z], [a, b] = r, [c, d] = t; A.quad(m, p(a, th), p(b, th), p(d, 0.06), p(c, 0.06), tint); A.quad(m, p(a, -th), p(c, -0.06), p(d, -0.06), p(b, -th), tint); A.quad(m, p(a, -th), p(a, th), p(c, 0.06), p(c, -0.06), tint); } };
  lie(Y, 0, () => A.lathe('body', [[0.05, -37.5], [0.45, -36.6], [1.2, -31], [1.95, -24], [1.98, -6], [1.8, -3.4], [1.25, -1.4], [0.6, -0.4], [0.02, 0]], 14, '#f3f4f4'));
  wing('body', '#b9c0c4', [[1.2, 2.7, -12], [1.2, 2.7, -19.5]], [[17, 4.1, -20.5], [17, 4.1, -22.2]], 0.35); wing('body', '#dfe3e5', [[0.5, 4.6, -31.5], [0.5, 4.6, -35.2]], [[6.2, 5, -35], [6.2, 5, -36.6]], 0.16);
  for (const s of [1, -1]) { // cabin windows, cockpit, winglets, engine mouths, wheels
    const w = (z0, z1, y0, y1, x, c) => A.quad('body', [s * x, y0, z0], [s * x, y0, z1], [s * x, y1, z1], [s * x, y1, z0], c); w(-31 + 3, -5, Y + 0.32, Y + 0.68, 1.97, '#33414c'); w(-3.3, -2.1, Y + 0.6, Y + 1.15, 1.45, '#1c242b');
    A.quad('body', [s * 17, 4.1, -20.6], [s * 17, 4.1, -22.2], [s * 17.5, 6.2, -23], [s * 17.5, 6.2, -22.2], '#e9ecec'); A.cbox('body', s * 3.6, 0, -18, 0.8, 1.1, 1.1, '#1d1f21'); A.cbox('body', s * 3.6, 1.1, -18, 0.28, 1.6, 0.28, '#9aa0a4');
    A.at(s * 5.8, 0, 0, 0, () => lie(2, 0, () => { A.lathe('body', [[0.1, -10.9], [0.92, -10.8]], 12, '#23282c'); A.lathe('livery', [[0.6, -14.8], [1.08, -13.4], [1.1, -11.2], [0.94, -10.7]], 12, '#ffffff'); }));
  }
  A.cbox('body', 0, 0, -4.6, 0.7, 0.75, 0.75, '#1d1f21'); A.cbox('body', 0, 0.7, -4.6, 0.24, 1.6, 0.24, '#9aa0a4'); A.quad('body', [-1, Y + 0.75, -1.75], [1, Y + 0.75, -1.75], [1.1, Y + 1.25, -2.35], [-1.1, Y + 1.25, -2.35], '#1c242b');
  const fin = (m, y0, y1, c, w = 0) => { const F = (y) => { const k = (y - 5.1) / 6.7; return [-29.2 - 5.6 * k, -35.6 - 1.7 * k]; }, [a, b] = F(y0), [e, f] = F(y1), t = 0.2 + w, u = 0.12 + w; for (const s of [1, -1]) A.quad(m, [s * t, y0, a], [s * t, y0, b], [s * u, y1, f], [s * u, y1, e], c); A.quad(m, [-t, y0, a], [t, y0, a], [u, y1, e], [-u, y1, e], c); };
  fin('livery', 5.1, 11.8, '#ffffff'); fin('flag', 5.1, 6.4, '#c8202f', 0.03); fin('flag', 6.4, 10.4, '#1f7a4a', 0.03); fin('flag', 10.4, 11.8, '#c8202f', 0.03); // the flag's red and green on the fin: an invented livery, no emblem
  return planes = { body: geoOf(A.b.body), livery: geoOf(A.b.livery), flag: geoOf(A.b.flag) };
}
const LIVERY = ['#1f7a4a', '#2f7f86', '#c8202f', '#d98a2b', '#3b4f8f', '#7a8a94', '#8c3f5d'];
/** Parks airliners: list of { x, y, z, a, size, flag, n }. a turns the nose from +z towards +x. */
export function park(ctx, list) {
  if (!list.length) return; const g = shapes(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color(), put = (geo, l, tint) => { if (!l.length) return; const o = new THREE.InstancedMesh(geo, ctx.mats.apPlane, l.length); l.forEach((p, i) => { o.setMatrixAt(i, m.compose(new THREE.Vector3(p.x, p.y, p.z), q.setFromAxisAngle(up, p.a), new THREE.Vector3(p.size, p.size, p.size))); if (tint) o.setColorAt(i, c.set(p.flag ? '#f3f4f4' : LIVERY[p.n % LIVERY.length])); }); o.castShadow = o.receiveShadow = true; o.userData.shared = true; o.name = 'airliners'; ctx.scene.add(o); };
  // The engines of a flag plane stay white; its white fin is covered by the coloured one, which is a little thicker.
  put(g.body, list); put(g.livery, list, true); put(g.flag, list.filter((p) => p.flag));
  for (const p of list) { const s = Math.sin(p.a), k = Math.cos(p.a), P = (u, v) => [p.x + (k * u + s * v) * p.size, p.z + (-s * u + k * v) * p.size]; ctx.wall(P(-1.6, 0), P(-1.6, -35), 5 * p.size); ctx.wall(P(1.6, 0), P(1.6, -35), 5 * p.size); ctx.wall(P(-1.6, 0), P(1.6, 0), 5 * p.size); }
}
