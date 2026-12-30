// The view into the distance: the land with its roads, every building of the city as a plain block with windows, and in Beirut Mount Lebanon behind it all.
// Squares that are built in full take over from their blocks: a small picture says which squares stand (red: ground, green: buildings), and the shaders read it.
// There the land sinks out of sight instead of vanishing, so that no crack ever shows the sky.
import { texture } from '../grab.js';
import * as THREE from 'three';
import { hash } from '../world.js';
import { LITE, handOver, sendMesh } from '../device.js';
import { SUN_DIR } from '../sky.js';
import { middle } from './buildings.js';
import { layer as decks } from './decks.js';
import { Core } from './core.js';
import { PAINT, ownPaint, paintOf, styleOf } from './far-style.js';
import { standIn } from './landmarks/index.js';
import { buildRidge, clearAir } from './far-ridge.js';
import { onCity } from '../cities/here.js';
const LAND = LITE ? 'far-land-s.webp' : 'far-land.webp'; // painted by tools/city/farland.mjs, 4 m a pixel (8 m on phones). Beirut's lies next to this file, the others with their city
const COLS = [...PAINT, '#c9ab78', '#cdb68a'], STONE = PAINT.length, GLASS = COLS.length, SHED = GLASS + 1, TILED = GLASS + 2; COLS.push('#8fa0a6', '#c4c3bd', '#cdbb9b');
const CELL = 60, BIG = 5, U = 8; // metres between ground points, squares per block mesh, steps per metre in the packed numbers
const DROP = LITE ? 450 : 1000, END = LITE ? 4200 : 7000; // from DROP metres on, small buildings are left to the painted ground

let picture = null; onCity(() => { picture = null; });
const show = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('The picture of the land did not load.')); i.src = src; });
/** Nobody has painted this city yet: one plain colour with the big streets on it, sea left out. */
function plain({ city: c, place }) {
  const e = document.createElement('canvas'); e.width = c.sw; e.height = c.sd; const x = e.getContext('2d'), im = x.createImageData(c.sw, c.sd), l = new THREE.Color(place.look.far?.land || '#8f8674').getHex(), d = im.data; for (let i = 0; i < c.sw * c.sd; i++) if (!(c.seaBits[i >> 3] >> (i & 7) & 1)) { d[i * 4] = l >> 16; d[i * 4 + 1] = l >> 8 & 255; d[i * 4 + 2] = l & 255; d[i * 4 + 3] = 255; }
  x.putImageData(im, 0, 0); x.globalCompositeOperation = 'source-atop'; x.setTransform(1 / c.sea, 0, 0, 1 / c.sea, -c.x0 / c.sea, -c.z0 / c.sea); x.strokeStyle = '#55524c'; for (const r of c.roads) if (r.drivable && !r.tunnel && r.width > 6) { x.lineWidth = r.width; x.beginPath(); for (const p of r.pts) x.lineTo(p[0], p[1]); x.stroke(); } return e;
}
const NEAR = /* glsl */`uniform sampler2D uDone; uniform vec2 uTiles; vec2 stands(float n) { return texture2D(uDone, (vec2(mod(n, uTiles.x), floor(n / uTiles.x)) + 0.5) / uTiles).rg; }`;

/** Written out here on purpose: a function made next to the lists it was built from would keep those alive for good. */
function spent() { this.array = new this.array.constructor(0); }
function packed(list, words) { const b = new THREE.InterleavedBuffer(new Int16Array(list), words); b.onUpload(spent); return b; } // the graphics chip has it, no need to keep a second copy

function blockMaterial(shared) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.92, flatShading: true, envMapIntensity: 0.9 }); m.customProgramCacheKey = () => 'far blocks';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared); clearAir(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 aWall; attribute vec3 aKind; uniform vec3 uCols[${COLS.length}]; varying vec3 vW, vCol; varying vec2 vWall; varying vec2 vKind; ${NEAR}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvWall = aWall / ${U}.0; vWall.y = (position.y - aWall.y) / ${U}.0; vKind = vec2(aKind.y, aKind.z / 1000.0); vCol = uCols[int(aKind.y + 0.5)]; vW = (modelMatrix * vec4(position, 1.0)).xyz;`)
      .replace('#include <project_vertex>', '#include <project_vertex>\nif (stands(aKind.x).g > 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW, vCol; varying vec2 vWall, vKind; float gGlass = 0.0;
      float h21(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.3); return fract(p.x * p.y); }
      float bar(float x, float a, float b, float f) { return smoothstep(a - f, a + f, x) - smoothstep(b - f, b + f, x); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 fn = normalize(cross(dFdx(vW), dFdy(vW))); float seed = vKind.y, look = floor(vKind.x + 0.5); vec3 col = vCol * (0.9 + 0.2 * fract(seed * 7.7));
      vec2 c = vec2(vWall.x / (3.3 + 0.9 * fract(seed * 5.3)), vWall.y / 3.2), f = max(fwidth(c), vec2(1e-4)); float far = smoothstep(0.3, 0.8, max(f.x, f.y)); // beyond that a window is under a few pixels: use the average
      if (abs(fn.y) > 0.5) { diffuseColor.rgb = look > ${SHED}.5 ? vec3(0.42, 0.17, 0.09) : look > ${GLASS}.5 ? col * 0.8 : mix(col, vec3(0.34, 0.32, 0.29), 0.62) * (0.82 + 0.3 * h21(floor(vW.xz / 3.0) + seed)); }
      else if (look > ${GLASS}.5 && look < ${SHED}.5) diffuseColor.rgb = col * (0.9 + 0.1 * step(0.5, fract(vWall.x * 0.7)) * (1.0 - far));
      else {
        vec2 i = floor(c), q = fract(c), g = min(f, vec2(0.35)) * 0.6; float r = h21(i + seed * 91.0); bool glass = look > ${GLASS - 1}.5, deep = !glass && fract(seed * 3.1) < 0.7;
        vec2 lo = glass ? vec2(0.05, 0.1) : deep ? vec2(0.14, 0.1) : vec2(0.27, 0.25), hi = glass ? vec2(0.95, 0.94) : deep ? vec2(0.86, 0.78) : vec2(0.73, 0.8); if (i.y < 0.5) { lo = vec2(0.1, 0.02); hi = vec2(0.9, 0.74); }
        float win = mix(bar(q.x, lo.x, hi.x, g.x) * bar(q.y, lo.y, hi.y, g.y), (hi.x - lo.x) * (hi.y - lo.y), far); bool shut = r > 0.68 && !glass;
        vec3 wall = col, pane = shut ? col * 0.5 : glass ? vec3(0.09, 0.14, 0.17) + r * 0.05 : vec3(0.055, 0.06, 0.065) + r * 0.05;
        if (deep && i.y > 0.5) { float open = step(0.3, h21(vec2(i.x, seed * 53.0))), rail = bar(q.y, 0.0, 0.3, g.y), under = bar(q.y, 0.3, 0.95, g.y); // balcony: pale parapet, then the shade under the slab above
          wall *= mix(1.0, 0.6, open * mix(under, 0.65, far)); win *= 1.0 - open * mix(rail, 0.3, far); wall = mix(wall, col * 1.03, open * rail * (1.0 - far)); }
        diffuseColor.rgb = mix(wall, pane, win) * (0.72 + 0.28 * smoothstep(0.0, 14.0, vWall.y)); gGlass = shut ? 0.0 : win; // streets are narrow: less light reaches the lower floors
      } }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.22, gGlass);');
  }; return m;
}

function groundMaterial(shared, map) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: 1, envMapIntensity: 0.9 }); m.customProgramCacheKey = () => 'far ground';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared); clearAir(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 aLow; uniform vec4 uMap; varying vec3 vW; ${NEAR}`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(normal.x, sqrt(max(0.05, 1.0 - dot(normal.xz, normal.xz))), normal.z);')
      .replace('#include <begin_vertex>', `vec3 transformed = position; if (stands(aLow.y).r > 0.5) transformed.y = aLow.x; vW = (modelMatrix * vec4(transformed, 1.0)).xyz;`)
      .replace('#include <uv_vertex>', 'vMapUv = ((modelMatrix * vec4(position, 1.0)).xz - uMap.xy) / uMap.zw;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; float h21(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.3); return fract(p.x * p.y); }')
      .replace('#include <map_fragment>', `vec4 land = texture2D(map, vMapUv); if (land.a < 0.5) discard; // the sea
        float fine = fwidth(vW.x) + fwidth(vW.z); diffuseColor.rgb = land.rgb / land.a * mix(0.88 + 0.24 * h21(floor(vW.xz / 2.0)), 1.0, smoothstep(1.0, 4.0, fine));`);
  }; return m;
}

/** The land from above. Its colours are multiplied by how much land there is, so that the shore stays clean when it is drawn small. */
function painted() { const t = new THREE.Texture(picture); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.premultiplyAlpha = true; t.anisotropy = 8; t.needsUpdate = true; return handOver(t); }

function ground(wide, scene, mat) {
  const c = wide.city, S = c.tile, nx = c.i1 - c.i0 + 1, nz = c.j1 - c.j0 + 1, n = S / CELL, W = nx * n + 1, H = nz * n + 1, T = wide.terrain, y = new Float32Array(W * H), low = new Float32Array(W * H), step = CELL / c.grid, D = 12, dug = new Float32Array(W * H).fill(Infinity);
  for (const p of wide.bridges?.pieces || []) if (p.lift < 0) { // the same answer as decks.deep(X, Z, CELL) for every point, but asked the other way round: few bridges, many points
    const m = p.hw + 1.5, at = (v) => Math.floor(v / D), i0 = at(Math.min(p.a[0], p.b[0]) - m), i1 = at(Math.max(p.a[0], p.b[0]) + m), j0 = at(Math.min(p.a[1], p.b[1]) - m), j1 = at(Math.max(p.a[1], p.b[1]) + m), y = Math.min(p.ya, p.yb);
    for (let i = Math.max(0, Math.floor((i0 * D - CELL - c.x0) / CELL)); i < W && at(c.x0 + i * CELL - CELL) <= i1; i++) if (at(c.x0 + i * CELL + CELL) >= i0) for (let j = Math.max(0, Math.floor((j0 * D - CELL - c.z0) / CELL)); j < H && at(c.z0 + j * CELL - CELL) <= j1; j++) if (at(c.z0 + j * CELL + CELL) >= j0) dug[j * W + i] = Math.min(dug[j * W + i], y);
  }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { // the sunk copy lies under the lowest point around, so it can never poke through the real ground
    let m = 1e4; const gi = i * step, gj = j * step; for (let b = Math.max(0, gj - step); b <= Math.min(c.gd - 1, gj + step); b++) for (let a = Math.max(0, gi - step); a <= Math.min(c.gw - 1, gi + step); a++) m = Math.min(m, c.heights[b * c.gw + a]);
    const X = c.x0 + i * CELL, Z = c.z0 + j * CELL; y[j * W + i] = T.inCore(X, Z, -1) ? T.at(X, Z) : Math.max(1.4, T.at(X, Z)); low[j * W + i] = Math.min(m / 10 - 7, (wide.bridges ? dug[j * W + i] : decks.deep(X, Z, CELL)) - 1.5); }
  const P = 6; for (let I = 0; I < nx; I += P) for (let J = 0; J < nz; J += P) {
    const v = [], idx = [], ox = c.x0 + (I + P / 2) * S, oz = c.z0 + (J + P / 2) * S;
    for (let ti = I; ti < Math.min(nx, I + P); ti++) for (let tj = J; tj < Math.min(nz, J + P); tj++) {
      const cx = c.x0 + (ti + 0.5) * S, cz = c.z0 + (tj + 0.5) * S; let any = false; for (let a = 0; a <= 10 && !any; a++) for (let b = 0; b <= 10 && !any; b++) any = !T.sea(cx + (a / 10 - 0.5) * (S - 2), cz + (b / 10 - 0.5) * (S - 2)); if (!any) continue;
      const at = v.length / 8, put = (i, j, down) => { const k = j * W + i, l = Math.max(0, i - 1), r = Math.min(W - 1, i + 1), u = Math.max(0, j - 1), d = Math.min(H - 1, j + 1), sx = (y[j * W + l] - y[j * W + r]) / ((r - l) * CELL), sz = (y[u * W + i] - y[d * W + i]) / ((d - u) * CELL), q = Math.hypot(sx, 1, sz); v.push((c.x0 + i * CELL - ox) * U, (y[k] - down) * U, (c.z0 + j * CELL - oz) * U, low[k] * U, tj * nx + ti, sx / q * 32767, 0, sz / q * 32767); };
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) put(ti * n + i, tj * n + j, 0);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = at + j * (n + 1) + i, b = a + 1, d = a + n + 1, e = d + 1; idx.push(a, d, b, b, d, e); }
      const rim = []; for (let i = 0; i < n; i++) rim.push([i, 0]); for (let j = 0; j < n; j++) rim.push([n, j]); for (let i = n; i > 0; i--) rim.push([i, n]); for (let j = n; j > 0; j--) rim.push([0, j]); // a short curtain round the square closes the cracks to its neighbours
      const lowAt = v.length / 8; for (const [i, j] of rim) put(ti * n + i, tj * n + j, 9); rim.forEach(([i, j], q) => { const w = (q + 1) % rim.length, [i2, j2] = rim[w], a = at + j * (n + 1) + i, b = at + j2 * (n + 1) + i2; idx.push(a, b, lowAt + w, a, lowAt + w, lowAt + q); });
    }
    if (!idx.length) continue; const b = packed(v, 8), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.InterleavedBufferAttribute(b, 3, 0)); g.setAttribute('aLow', new THREE.InterleavedBufferAttribute(b, 2, 3)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(b, 3, 5, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1).onUpload(spent)); if (b.count > 65535) throw new Error('far ground: too many points in one piece');
    g.computeBoundingSphere(); const o = new THREE.Mesh(g, mat); o.position.set(ox, 0, oz); o.scale.setScalar(1 / U); o.updateMatrix(); o.matrixAutoUpdate = false; o.name = 'far ground'; scene.add(o);
  }
}

/** Downtown's buildings in the same form as the list of the far view. Hand-made ones only where core.js has no lean mesh of them, and never the great mosque. */
function downtown(wide, whole) {
  const c = wide.city, C = c.core + 60; if (!c.core) return []; const n = (c.i1 - c.i0 + 1) * (c.j1 - c.j0 + 1), out = []; for (const b of wide.world.buildings) { if (b.hidden || b.kind === 'roof' || b.h < 3.5 || b.area < 25 || b.pts.length > 60 || (b.custom && (whole || /أمين|Amin/i.test(b.name))) || !b.pts.every((p) => Math.abs(p[0]) < C && Math.abs(p[1]) < C)) continue;
    let s = 0; b.pts.forEach((p, i) => { const q = b.pts[(i + 1) % b.pts.length]; s += p[0] * q[1] - q[0] * p[1]; }); const pts = s > 0 ? b.pts : [...b.pts].reverse(); out.push([n, [b.id % 32749, Math.round(b.minH * 2), Math.round(b.h * 2), pts.length, ...pts.flatMap((p) => [Math.round(p[0] * 2), Math.round(p[1] * 2)])]]); }
  return out;
}

/** A little at a time, and each mesh appears as soon as it is finished: the ones close to `from` first, because the player is waiting. */
function* blocks(wide, scene, mat, whole, out, from) {
  const c = wide.city, core = downtown(wide, whole), a = new Int16Array(c.far.length + core.reduce((t, q) => t + q[1].length, 0)), n = c.far[0], S = c.tile, nx = c.i1 - c.i0 + 1, chunks = new Map(); let at = c.far.length; a.set(c.far); if (core.length) chunks.set('core', core.map(([tile, q]) => { a.set(q, at); at += q.length; return [at - q.length, tile, Math.sqrt(Math.abs(q[2] - q[1])) * 20]; })); at = 1 + n * 3;
  for (let k = 0; k < n; k++) { const i = a[1 + k * 3] - c.i0, j = a[2 + k * 3] - c.j0, m = a[3 + k * 3], key = Math.floor(i / BIG) + '_' + Math.floor(j / BIG); if (!chunks.has(key)) chunks.set(key, []); const list = chunks.get(key);
    for (let q = 0; q < m; q++) { const e = a[at + 3]; let s = 0; for (let v = 0; v < e; v++) { const w = (v + 1) % e; s += a[at + 4 + v * 2] * a[at + 5 + w * 2] - a[at + 4 + w * 2] * a[at + 5 + v * 2]; } list.push([at, j * nx + i, Math.sqrt(Math.abs(s) / 8) * (a[at + 2] - a[at + 1])]); at += 4 + e * 2; } }
  const middleOf = (key) => { if (key === 'core') return [0, 0]; const [I, J] = key.split('_').map(Number); return [c.x0 + (I + 0.5) * BIG * S, c.z0 + (J + 0.5) * BIG * S]; }, far = ([key]) => { const [x, z] = middleOf(key); return Math.hypot(x - from.x, z - from.z); };
  let clock = performance.now(); for (const [key, list] of [...chunks].sort((p, q) => far(p) - far(q))) {
    list.sort((p, q) => q[2] - p[2]); const [ox, oz] = middleOf(key), v = [], idx = [], share = [0];
    for (let nth = 0; nth < list.length; nth++) { const [o, tile] = list[nth]; if (performance.now() - clock > 1.5) { yield false; clock = performance.now(); }
      const id = a[o], y0 = a[o + 1] / 2, h = a[o + 2] / 2, e = a[o + 3], r = []; for (let q = 0; q < e; q++) r.push([a[o + 4 + q * 2] / 2, a[o + 5 + q * 2] / 2]); if (standIn(id, r[0][0], r[0][1])) { while (share.length <= 16 && (nth + 1) / list.length >= share.length / 16) share.push(idx.length); continue; }
      const y = middle(r, wide.terrain), low = Math.min(...r.map((p) => wide.terrain.at(p[0], p[1]))), rnd = (id * 0.6180339887) % 1, area = Math.abs(THREE.ShapeUtils.area(r.map((p) => ({ x: p[0], y: p[1] })))), shed = h < 14 && area > 1400, style = styleOf(id, r[0][0], r[0][1], h, area), look = shed ? SHED : style === 'modern-glass' ? GLASS : style === 'ottoman-old' ? TILED : style === 'solidere-stone' ? STONE + id % 2 : ownPaint(id, h) ?? (style === 'modern-white' ? id % 3 : paintOf(hash(id + 57), r[0][0], r[0][1])), base = y0 ? y + y0 : low - 5, from = v.length / 8; let u = 0;
      for (let q = 0; q <= e; q++) { const p = r[q % e], w = r[(q + 1) % e]; for (const h2 of [base, y + h]) v.push((p[0] - ox) * U, h2 * U, (p[1] - oz) * U, u * U, (y + y0) * U, tile, look, rnd * 1000); u += Math.hypot(w[0] - p[0], w[1] - p[1]); }
      for (let q = 0; q < e; q++) { const b = from + q * 2; idx.push(b, b + 1, b + 3, b, b + 3, b + 2); } for (const f of THREE.ShapeUtils.triangulateShape(r.map((p) => new THREE.Vector2(p[0], p[1])), [])) idx.push(from + f[0] * 2 + 1, from + f[2] * 2 + 1, from + f[1] * 2 + 1);
      while (share.length <= 16 && (nth + 1) / list.length >= share.length / 16) share.push(idx.length);
    }
    const b = packed(v, 8), I2 = b.count > 65535 ? Uint32Array : Uint16Array, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.InterleavedBufferAttribute(b, 3, 0)); g.setAttribute('aWall', new THREE.InterleavedBufferAttribute(b, 2, 3)); g.setAttribute('aKind', new THREE.InterleavedBufferAttribute(b, 3, 5)); g.setIndex(new THREE.BufferAttribute(new I2(idx), 1).onUpload(spent));
    g.computeBoundingSphere(); const o = new THREE.Mesh(g, mat); o.position.set(ox, 0, oz); o.scale.setScalar(1 / U); o.updateMatrix(); o.matrixAutoUpdate = false; o.name = 'far'; scene.add(o); out.push({ o, share, x: ox, z: oz }); if (wide.game) sendMesh(wide.game.view.renderer, o); yield true; clock = performance.now();
  }
}

export const layer = {
  name: 'far', casts: false,
  async preload(wide) {
    if (picture) return; if (wide.place.id !== 'beirut') return void (picture = await show(wide.place.data + LAND).catch(() => plain(wide)));
    const src = new URL('./' + LAND, import.meta.url).href; picture = await show(src).catch(() => texture({ loadAsync: async (u) => { const i = new Image(); i.src = u; await i.decode(); return i; } }, src));
  },
  start(wide, scene) {
    const c = wide.city, nx = c.i1 - c.i0 + 1, nz = c.j1 - c.j0 + 1, done = new THREE.DataTexture(new Uint8Array(nx * (nz + 1) * 4), nx, nz + 1); done.needsUpdate = true; this.done = done; this.stood = new Set();
    const shared = { uDone: { value: done }, uTiles: { value: new THREE.Vector2(nx, nz + 1) }, uMap: { value: new THREE.Vector4(c.x0, c.z0, c.sw * c.sea, c.sd * c.sea) }, uCols: { value: COLS.map((q) => new THREE.Color(q)) } };
    this.core = c.core ? new Core(wide, scene) : null; this.town = undefined; buildRidge(scene, wide.place.map.ridge); ground(wide, scene, groundMaterial(shared, painted())); this.chunks = []; this.next = 0; const g = wide.world.graph.nodes[wide.world.spawn] || { x: 0, z: 0 }, work = blocks(wide, scene, blockMaterial(shared), !!this.core?.stand, this.chunks, g); while (!work.next().value); /* one mesh now, so that its shader is ready with the others */ wide.later.push(work); // city.far stays: ground-field.js reads it too
  },
  /** Swaps downtown's own ground and buildings for the far ones, or back. */
  downtown(wide, e) {
    if (!this.core) return; const on = this.core.step(e), c = wide.city, nx = c.i1 - c.i0 + 1, n = nx * (c.j1 - c.j0 + 1) * 4, d = this.done.image.data, v = on ? 255 : 0; if (this.town === on) return; this.town = on; d[n + 1] = v; this.done.needsUpdate = true;
    for (let a = -c.core; a < c.core; a += c.tile) for (let b = -c.core; b < c.core; b += c.tile) d[((b / c.tile - c.j0) * nx + a / c.tile - c.i0) * 4] = v;
  },
  step(dt, wide, game) {
    // Which squares stand? Looked at every frame, so blocks and buildings swap places in the same picture.
    const c = wide.city, nx = c.i1 - c.i0 + 1, d = this.done.image.data; let changed = false; const set = (k, r, g) => { const [I, J] = k.split('_').map(Number), T = c.tile; if (wide.terrain.inCore((I + 0.5) * T, (J + 0.5) * T)) r = this.town === false ? 0 : 255; /* downtown's own ground */ const [i, j] = k.split('_').map(Number), n = ((j - c.j0) * nx + i - c.i0) * 4; if (d[n] !== r || d[n + 1] !== g) { d[n] = r; d[n + 1] = g; changed = true; } };
    for (const k of this.stood) if (!wide.tiles.has(k)) { set(k, 0, 0); this.stood.delete(k); }
    for (const [k, t] of wide.tiles) if (t.done) { const r = t.done.has('ground') ? 255 : 0, g = t.done.has('buildings') ? 255 : 0; if (r || g) this.stood.add(k); if (t.farSeen !== r + g) { t.farSeen = r + g; set(k, r, g); } }
    if (changed) this.done.needsUpdate = true;
    if ((this.next -= dt) > 0) return; this.next = 0.25; const e = game.camera.position; this.downtown(wide, e); const drop = DROP * (0.45 + 0.55 * Math.min(1, Math.max(0, e.y - wide.terrain.at(e.x, e.z) - 15) / 60)); // from a street, roofs hide most of the city
    for (const q of this.chunks) { const far = Math.max(0, Math.hypot(q.x - e.x, q.z - e.z) - 700); q.o.visible = far < END; const part = far < drop ? 1 : Math.max(0.08, (drop / far) ** 1.9); q.o.geometry.setDrawRange(0, q.share[Math.ceil(part * 16)]); }
  },
};
