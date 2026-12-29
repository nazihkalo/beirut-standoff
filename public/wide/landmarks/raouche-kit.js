// Small helpers shared by the west coast landmarks: walking round an outline, beams, banded towers, parasols, signs, loose rocks.
import * as THREE from 'three';
export const rnd = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
/** fn(length, index) for each side of an outline [[x, z], ...], with the frame at its left end, x along it and z pointing out. */
export function sides(A, pts, y, fn) {
  let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; } const r = a > 0 ? pts.slice().reverse() : pts;
  for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L > 0.3) A.at(p[0], y, p[1], -Math.atan2(q[1] - p[1], q[0] - p[0]), () => fn(L, i)); }
}
/** Level surface with the shape of an outline. */
export const flat = (A, mat, pts, y, tint, holes = []) => A.turned(() => A.face(mat, pts.map((p) => [p[0], -p[1]]), holes.map((h) => h.map((p) => [p[0], -p[1]])), y, tint));
export const prism = (A, mat, pts, y0, y1, tint, top = tint) => { sides(A, pts, 0, (L) => A.quad(mat, [0, y0, 0], [L, y0, 0], [L, y1, 0], [0, y1, 0], tint)); flat(A, mat, pts, y1, top); };
/** Three-sided bar between two points. */
export function beam(A, mat, p, q, r, tint) {
  const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize(), u = new THREE.Vector3(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize(), v = d.clone().cross(u), c = [0, 1, 2].map((i) => { const a = i * 2.0944; return [u.x * Math.cos(a) * r + v.x * Math.sin(a) * r, u.y * Math.cos(a) * r + v.y * Math.sin(a) * r, u.z * Math.cos(a) * r + v.z * Math.sin(a) * r]; }), add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  for (let i = 0; i < 3; i++) { const a = c[i], b = c[(i + 1) % 3]; A.quad(mat, add(p, a), add(p, b), add(q, b), add(q, a), tint); }
}
/** Storeys as bands: a line of glass with a parapet in front, the way most of the seafront is built. */
export function banded(A, pts, y, n, fh, { band = '#eee9de', out = 0.7, blank = [], wall = '#ddd6c8', fin = 0 } = {}) {
  sides(A, pts, y, (L, i) => {
    if (blank.includes(i)) { A.quad('trim', [0, 0, 0], [L, 0, 0], [L, n * fh, 0], [0, n * fh, 0], wall); return; }
    A.quad('glass', [0, 0, 0], [L, 0, 0], [L, n * fh, 0], [0, n * fh, 0], '#fff');
    for (let k = 0; k < n; k++) { const a = k * fh, b = a + fh * 0.4; A.quad('trim', [0, a, out], [L, a, out], [L, b, out], [0, b, out], band); A.quad('trim', [0, b, out], [L, b, out], [L, b, 0], [0, b, 0], band); A.quad('trim', [0, a, 0], [L, a, 0], [L, a, out], [0, a, out], wall); A.quad('trim', [0, a, 0], [0, a, out], [0, b, out], [0, b, 0], band); A.quad('trim', [L, a, out], [L, a, 0], [L, b, 0], [L, b, out], band); }
    if (fin) { const m = Math.max(1, Math.round(L / fin)); for (let k = 0; k <= m; k++) { const x = Math.min(L - 0.15, Math.max(0.15, k * L / m)); A.box('trim', x - 0.15, 0, 0, x + 0.15, n * fh, out * 0.95, wall, false); } }
  });
  flat(A, 'trim', pts, y + n * fh, band);
}
export function parasol(A, x, y, z, tint, r = 1.4) { A.at(x, y, z, 0, () => { A.cbox('metal_', 0, 0, 0, 0.06, 2.3, 0.06, '#ddd'); A.lathe('canvas_', [[r, 2.0], [0, 2.6]], 6, tint, { smooth: false }); A.lathe('plain_', [[0.5, 0.7], [0, 0.72]], 6, '#efece4', { smooth: false }); }); }
/** A lump of limestone, flat topped. */
export function lump(A, x, y, z, r, h, seed, tint) {
  const n = 7, ring = (f, yy, s) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832 + seed, q = r * f * (0.75 + 0.5 * rnd(seed * 7 + i + s)); return [x + Math.cos(a) * q, yy, z + Math.sin(a) * q * 0.8]; }), a = ring(1, y - 1.5, 0), b = ring(1, y + h * 0.6, 0), c = ring(0.72, y + h, 20);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; A.quad('concrete', a[j], a[i], b[i], b[j], tint); A.quad('concrete', b[j], b[i], c[i], c[j], tint); A.tri('concrete', c[j], c[i], [x, y + h * 1.03, z], tint); }
}

// All lettering of these sites is on one picture, so that it is one material. Arabic only where the real name is known.
const LINES = { arjaan: ['Raouche Arjaan', 'روشة أرجان', '#222', '#f3efe6'], movenpick: ['MÖVENPICK', 'موفنبيك', '#fff', '#8c1c2c'], sporting: ['Sporting Club', '', '#fff', '#2b6f9e'], bay: ['Bay Rock Café', '', '#fff', '#28505e'], petit: ['Petit Café', '', '#3a2a1c', '#e9dcc2'], luna: ['LUNA PARK', '', '#c8261f', '#f3bb1c'], aub: ['American University of Beirut', 'الجامعة الأميركية في بيروت', '#3f382c', '#ad9b7a'] }, KEYS = Object.keys(LINES);
let ink = null;
function inkMaterial() {
  if (ink) return ink; const c = document.createElement('canvas'); c.width = 1024; c.height = 128 * KEYS.length; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
  KEYS.forEach((k, i) => { const [a, b, fg, bg] = LINES[k]; g.fillStyle = bg; g.fillRect(0, i * 128, 1024, 128); g.fillStyle = fg; g.font = '600 60px Georgia, serif'; g.fillText(a, b ? 340 : 512, i * 128 + 66, 600); if (b) g.fillText(b, 840, i * 128 + 62, 320); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (ink = new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 }));
}
/** Sign centred on (x, y, z), facing `a`. */
export function sign(ctx, key, x, y, z, a, w) {
  const g = new THREE.PlaneGeometry(w, w / 8), uv = g.attributes.uv, i = KEYS.indexOf(key), n = KEYS.length; for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / n);
  const m = new THREE.Mesh(g, inkMaterial()); m.position.set(x, y, z); m.rotation.y = a; m.updateMatrix(); m.matrixAutoUpdate = false; m.name = 'sign ' + key; ctx.scene.add(m);
}
