// The Dubai Fountain with its boardwalk, and the promenade masts of the lake. Rings, arcs and the boardwalk's outline are those of the map (relation 15670582, way 1047615288).
import * as THREE from 'three';
import { LITE } from '../../device.js';
import { flat, sides, beam, sign, own_, mast } from './landmarks-a-kit.js';
import { promenade } from './landmarks-pave.js';

const RINGS = [[-157, 1102, 18.5], [-84, 1076, 23.4], [-10, 1006, 13.4], [47, 994, 20.5], [102, 1017, 13.2]];
const ARCS = [[[-137, 1151], [-139, 1128], [-133, 1103], [-121, 1078], [-97, 1052], [-56, 1031.5], [-7, 1021.5], [25, 1020], [66, 1023], [100, 1033]], [[-3, 960], [-3, 978], [2, 993], [14, 1006], [30, 1014.5], [48, 1017.4], [68, 1015.6], [88, 1007.6]]];
const DECK = [[-87.8, 1000.4], [-79.3, 1019.8], [-188.5, 1067.7], [-181.5, 1083.5], [-193.1, 1088.6], [-191, 1093.3], [-193.9, 1094.6], [-168.3, 1153.2], [-172.7, 1155.1], [-176.5, 1153.7], [-205.2, 1087.8], [-201.7, 1086.3], [-204.1, 1080.7], [-200.4, 1079], [-202.9, 1073.2], [-198, 1071], [-200.7, 1064.8], [-89.5, 1016], [-94.9, 1003.6]];
/** The steps from the quay down to the boardwalk, one flight at each end: where they start on the bank, which way they go down, half their width. That there are steps is our guess, the map only has the deck. */
const BANK = 2.42, LOW = 0.75, STEPS = [{ o: [-92, 1000.5], d: [0.4, 0.9165], half: 3 }, { o: [-171.6, 1156.9], d: [-0.4, -0.9165], half: 2.1 }], TOP = 1.2, RUN = 4.2;
const flight = ({ o, d, half }) => ({ line: [o, [o[0] + d[0] * (TOP + RUN), o[1] + d[1] * (TOP + RUN)]], half, y: (x, z) => BANK - (BANK - LOW) * Math.max(0, Math.min(1, ((x - o[0]) * d[0] + (z - o[1]) * d[1] - TOP) / RUN)) });
/** Points every `gap` metres along a line. */
const along = (l, gap) => { const out = []; let rest = 0; for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let d = rest; for (; d < L; d += gap) out.push([a[0] + (b[0] - a[0]) * d / L, a[1] + (b[1] - a[1]) * d / L, (b[1] - a[1]) / L, -(b[0] - a[0]) / L]); rest = d - L; } return out; };

const SHOW = 55, REST = 40; let water = null; // seconds of play and of quiet
function spray() {
  if (water) return water; const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide }), u = { uT: { value: 0 }, uOn: { value: 0 } };
  // jet: kind (0 row, 1 ring, 2 big shot), its place in the row 0..1, how far up the strip, which side. lean: the way it sways
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 jet; attribute vec4 lean; uniform float uT, uOn; varying vec3 vJ;
      float high(float k, float p) { float t = uT, a;
        if (k < .5) { float w = .5 + .5 * sin(p * 25. - t * 1.6), v = .5 + .5 * sin(t * .37); a = mix(5. + 15. * w * w, 8. + 14. * pow(.5 + .5 * sin(t * 1.1 + p * 6.3), 3.), v); }
        else if (k < 1.5) a = 6. + 20. * pow(.5 + .5 * sin(t * .8 + floor(p) * 1.3), 2.) * (.75 + .25 * sin(fract(p) * 12.57 + t * 2.));
        else { float c = fract(t / 9. + p * .13), up = smoothstep(0., .1, c) * (1. - smoothstep(.22, .5, c)); a = 72. * up; }
        return a * uOn; }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      { float H = high(jet.x, jet.y), up = jet.z, sway = jet.x < .5 ? sin(uT * .9 + jet.y * 9.) : jet.x < 1.5 ? sin(uT * .7 + floor(jet.y)) : 0.; vJ = vec3(jet.w, up, H + jet.y * 37.);
        float w = (jet.x > 1.5 ? .9 : .32) + up * (jet.x > 1.5 ? 3. : .95);
        transformed.y += up * H; transformed.xz += lean.zw * jet.w * w * step(.05, H) + lean.xy * sway * up * up * H * .3; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vJ; uniform float uT; float ha(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float no(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(ha(i), ha(i + vec2(1, 0)), f.x), mix(ha(i + vec2(0, 1)), ha(i + 1.), f.x), f.y); }')
      .replace('#include <map_fragment>', 'float edge = 1. - abs(vJ.x); diffuseColor.a = smoothstep(0., .7, edge) * (1. - .55 * vJ.y) * smoothstep(1., .72, vJ.y) * (.45 + .75 * no(vec2(vJ.x * 3. + vJ.z, vJ.y * 14. - uT * 5.))); diffuseColor.rgb = mix(vec3(.93, .97, 1.), vec3(.8, .88, .92), vJ.y * .5);');
  };
  m.customProgramCacheKey = () => 'dubai fountain'; return (water = { m, u });
}
function jets() {
  const pos = [], jet = [], lean = [], idx = [], add = (x, z, kind, place, lx, lz, y = 0.1) => { const n = kind > 1.5 ? 7 : 5; for (const a of kind > 1.5 ? [0, 1.05, 2.1] : [0.4, 1.97]) { const c = Math.cos(a), s = Math.sin(a), o = pos.length / 3; for (let i = 0; i <= n; i++) for (const e of [-1, 1]) { pos.push(x, y, z); jet.push(kind, place, i / n, e); lean.push(lx, lz, c, s); if (i < n && e < 0) { const q = o + i * 2; idx.push(q, q + 1, q + 3, q, q + 3, q + 2); } } } };
  for (const l of ARCS) { const p = along(l, LITE ? 4 : 2.6); p.forEach((q, i) => add(q[0], q[1], 0, i / p.length, q[2], q[3])); }
  RINGS.forEach(([x, z, r], k) => { const n = Math.round(r * 1.5); for (let i = 0; i < n; i++) { const a = i / n * 6.2832; add(x + Math.cos(a) * r, z + Math.sin(a) * r, 1, k + i / n * 0.999, Math.cos(a), Math.sin(a)); } add(x, z, 2, k, 0, 0); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('jet', new THREE.Float32BufferAttribute(jet, 4)); g.setAttribute('lean', new THREE.Float32BufferAttribute(lean, 4)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(-20, 30, 1050), 180); return g;
}

export const fountain = {
  id: 'dubai-fountain', name: 'The Dubai Fountain', at: [25.195325, 55.27572], r: 5, floors: [{ pts: DECK, y: LOW }, ...STEPS.map(flight)],
  *build(A, ctx) {
    const { m, u } = spray(), W = ctx.wide, T = W.terrain, B = new A.constructor(); let t = 10; const mesh = new THREE.Mesh(jets(), m); mesh.name = 'fountain jets'; mesh.matrixAutoUpdate = false; mesh.renderOrder = 3; ctx.scene.add(mesh);
    ctx.step((dt) => { t = (t + Math.min(dt, 0.1)) % ((SHOW + REST) * 8); const c = t % (SHOW + REST), on = Math.min(1, c / 4) * Math.min(1, Math.max(0, (SHOW - c) / 3)); mesh.visible = on > 0; u.uT.value = t; u.uOn.value = on; }); u.uT.value = t; u.uOn.value = 1; yield;
    // The pipes with the nozzles lie at the surface all year round.
    const pipe = (p, q) => beam(A, 'plain_', [p[0], 0.1, p[1]], [q[0], 0.1, q[1]], 0.28, '#3c4c50'); for (const l of ARCS) for (let i = 1; i < l.length; i++) pipe(l[i - 1], l[i]); for (const [x, z, r] of RINGS) for (let i = 0; i < 20; i++) pipe([x + Math.cos(i * 0.31416) * r, z + Math.sin(i * 0.31416) * r], [x + Math.cos(i * 0.31416 + 0.31416) * r, z + Math.sin(i * 0.31416 + 0.31416) * r]); yield;
    // The boardwalk floats: a deck of grey planks with a railing. Its ends stay open.
    const y = LOW; for (const { o, d, half } of STEPS) A.at(o[0], 0, o[1], Math.atan2(d[0], d[1]), () => { A.box('concrete', -half, 0.2, -0.3, half, BANK, TOP, '#a9a39a'); for (let i = 0; i < 10; i++) A.box('concrete', -half, 0.2, TOP + i * RUN / 10, half, BANK - (i + 0.5) * (BANK - LOW) / 10, TOP + (i + 1) * RUN / 10, i % 2 ? '#a9a39a' : '#9b958c'); }); flat(A, 'concrete', DECK, y, '#938d85'); sides(A, DECK, y, (L) => { A.box('plain', 0, -0.9, -0.15, L, 0.06, 0.12, '#6f6558', false); const s = (L < 4.9 && L > 4) || Math.abs(L - 7.79) < 0.1 ? 1 : 0; if (!s) { for (const h of [0.35, 0.65, 0.98]) A.box('metal_', 0, h, -0.1, L, h + 0.05, -0.05, '#6b7174', false); for (let x = 0; x <= L; x += 2) A.cbox('metal_', Math.min(x, L - 0.05), 0, -0.08, 0.07, 1.03, 0.07, '#555b5e'); } });
    for (let k = 0; k < 11; k++) for (const [ax, az, bx, bz, dx, dz] of [[-92, 1016, -196, 1062, 0.4, 0.92], [-81, 1019, -186, 1065, -0.4, -0.92]]) { const x = ax + (bx - ax) * k / 10 + dx, z = az + (bz - az) * k / 10 + dz; A.cbox('metal_', x, y, z, 0.1, 1.5, 0.1, '#5b6164'); A.cbox('plain_', x, y + 1.5, z, 0.22, 0.25, 0.22, '#f3ead2'); } yield;
    // Masts along the tower's shore: from the park outwards until the water begins, three metres short of it. And the white ticket booth.
    const shore = (a) => { const s = Math.sin(a), c = Math.cos(a); for (let r = 100; r < 420; r += 1) { const x = -186 + s * r, z = 844 + c * r; if (T.sea(x, z)) return [x - s * 3.6, z - c * 3.6]; } return null; };
    const gap = LITE ? 0.118 : 0.066, many = Math.round(2.0 / gap); for (let k = 0; k < many; k++) { const a = -0.34 + k * gap, p = shore(a); if (k % 4 === 3) yield; if (!p) continue; const g = W.y(p[0], p[1], 1e3); mast(A, p[0], g, p[1], a); if (k) { const q = shore(a - gap); if (q && Math.hypot(q[0] - p[0], q[1] - p[1]) < 40) { const h = W.y(q[0], q[1], 1e3); for (let i = 0; i < 6; i++) { const sag = LITE ? 1.1 : 0.7, f = (v) => [q[0] + (p[0] - q[0]) * v, h + (g - h) * v + 8.3 - 4 * sag * v * (1 - v), q[1] + (p[1] - q[1]) * v]; beam(A, 'dark_', f(i / 6), f((i + 1) / 6), 0.03, '#fff'); if (i) A.cbox('plain_', ...f(i / 6), 0.14, 0.18, 0.14, '#fff3cf'); } } } }
    yield; A.at(-99, W.y(-99, 996, 1e3), 996, 0.45, () => { B.m = A.m; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) A.cbox('plain', i * 1.3, 0, j * 1.3, 0.25, 2.9, 0.25, '#f2f2ef'); A.box('plain', -1.5, 0, -1.5, 1.5, 1.05, 1.5, '#f2f2ef'); A.box('glass', -1.25, 1.05, -1.25, 1.25, 2.7, 1.25, '#fff'); A.box('plain', -1.6, 2.7, -1.6, 1.6, 3.7, 1.6, '#f2f2ef'); sign(B, 3, 0, 3.2, 1.62, 2.8); }); B.build(ctx.scene, own_()); yield* promenade(ctx);
  },
};

// Burj Park: the lawn is the map's. Round it a clipped hedge towards the street, benches with pierced fronts and big stone bowls with olive trees towards the lake.
const HEDGE = [[-329, 1112], [-328, 1138], [-321, 1165], [-309, 1188], [-291, 1208], [-268, 1226], [-240, 1243], [-212, 1258]], WALK = [[-313, 1068], [-280, 1080], [-246, 1092], [-226, 1104]];
export const park = {
  id: 'burj-park', name: 'Burj Park', at: [25.19438, 55.27343], r: 4,
  *build(A, ctx) {
    const W = ctx.wide, at = (x, z) => W.y(x, z, 1e3), near = (x, z, r) => ctx.tile.roads.some((q) => q.pts.some((b, i) => { if (!i) return false; const a = q.pts[i - 1], ex = b[0] - a[0], ez = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez || 1))); return Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t) < q.width / 2 + r; }));
    for (const [i, p] of along(HEDGE, 4).entries()) { if (near(p[0], p[1], 1.5)) continue; const [x, z, nx, nz] = p; A.at(x, at(x, z), z, Math.atan2(nx, nz), () => { A.box('plain', -2.01, -0.2, -0.55, 2.01, 0.85 + 0.05 * (i % 3), 0.55, i % 2 ? '#3f5a2c' : '#456230'); }); } yield;
    for (const [i, p] of along(WALK, 9).entries()) { const [x, z, nx, nz] = p; if (near(x, z, 1.6) || W.terrain.sea(x, z)) continue; A.at(x, at(x, z), z, Math.atan2(nx, nz), () => {
      if (i % 2) { A.box('concrete', -2.2, 0, -0.45, 2.2, 0.5, 0.45, '#9a9892'); for (let k = -4; k <= 4; k++) A.box('plain_', k * 0.45 - 0.13, 0.12, 0.45, k * 0.45 + 0.13, 0.38, 0.46, '#55534f'); return; }
      A.lathe('concrete', [[0.7, 0], [1.15, 1.25], [1.2, 1.3], [1.0, 1.3], [0.95, 1.1], [0.01, 1.1]], 14, '#a3a19b'); A.lathe('plain', [[0.13, 1.1], [0.09, 3]], 6, '#6d5c48'); for (const [dx, y, dz, r] of [[0, 3.4, 0, 1.2], [0.6, 2.9, 0.3, 0.8], [-0.5, 3, -0.5, 0.85]]) A.at(dx, y, dz, i, () => A.lathe('plain', [[0.02, -r * 0.8], [r * 0.8, -r * 0.45], [r, 0], [r * 0.75, r * 0.55], [0.02, r * 0.85]], 7, '#5d7048', { smooth: false })); }); const w = 1.1; ctx.wall([x - w, z], [x + w, z], 1); ctx.wall([x, z - w], [x, z + w], 1); yield; }
  },
};
