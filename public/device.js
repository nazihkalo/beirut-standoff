// Phones and tablets get a lighter game: a phone browser closes a page that uses much more than a gigabyte.
import * as THREE from 'three';

const ask = globalThis.location ? new URLSearchParams(location.search).get('lite') : null; // ?lite=1 or ?lite=0 for testing
export const LITE = ask ? ask === '1' : !!globalThis.matchMedia?.('(pointer: coarse)').matches;

/** The half-size copy of a picture on phones. `npm run small` makes the copies. */
export const asset = (p) => (LITE && /\.(webp|jpg)$/.test(p) ? p.replace('assets/', 'assets-s/') : p);

/** Runs a loader one time and shares the answer. A failed try is forgotten, so that the next one starts fresh. */
export const once = (f) => { let p = null; return () => (p ||= f().catch((e) => { p = null; throw e; })); };

const waiting = new Set();
/** On phones, drop the working copy of a texture once the graphics chip has it. Only for textures that never change. */
export function handOver(t) {
  if (!LITE) return t;
  const gone = () => { waiting.delete(t); t.removeEventListener('dispose', gone); }; // drawn or thrown away: nothing may hold on to its picture, a drive across town makes hundreds
  waiting.add(t); t.addEventListener('dispose', gone); t.onUpdate = () => {
    gone(); t.onUpdate = null; const im = t.image; if (!im) return;
    if (im.data) im.data = null; else if (im.getContext) im.width = im.height = 1; else if (im.close) { t.source.data = { width: im.width, height: im.height }; im.close(); } else { t.source.data = { width: im.width, height: im.height }; im.src = ''; }
  };
  return t;
}
/** Sends the waiting textures to the graphics chip now. */
export function sendWaiting(renderer) { for (const t of [...waiting]) renderer.initTexture(t); }

const seen = new WeakSet();
let plain = null; // one for all steps, or the graphics chip would prepare it again every time
const short = (n) => { const a = new Int8Array(n.count * 4); for (let i = 0; i < n.count; i++) { a[i * 4] = Math.round(n.getX(i) * 127); a[i * 4 + 1] = Math.round(n.getY(i) * 127); a[i * 4 + 2] = Math.round(n.getZ(i) * 127); } return new THREE.BufferAttribute(a, 4, true); };
let desk = null;
/** Hands one mesh to the graphics chip now, by drawing it where nobody sees it. Without this a mesh keeps its numbers in memory until the player happens to look its way. */
export function sendMesh(renderer, mesh) {
  desk ||= { scene: new THREE.Scene(), eye: new THREE.Camera(), spot: new THREE.WebGLRenderTarget(1, 1) }; plain ||= new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const m = new THREE.Mesh(mesh.geometry, plain), was = renderer.getRenderTarget(); m.frustumCulled = false; desk.scene.add(m); renderer.setRenderTarget(desk.spot); renderer.render(desk.scene, desk.eye); renderer.setRenderTarget(was); desk.scene.clear();
}
const half = (t) => { const c = t.image, s = document.createElement('canvas'); s.width = c.width >> 1; s.height = c.height >> 1; const x = s.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, s.width, s.height); c.width = c.height = 1; t.image = s; t.needsUpdate = true; };
/** On phones, hands what has been built so far to the graphics chip: drawn textures at half size, short normals, and no second copy of large models. */
export async function settle(renderer, scene, rest) {
  if (!LITE) return rest();
  const go = new THREE.Scene(), mat = plain ||= new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), eye = new THREE.Camera(), spot = new THREE.WebGLRenderTarget(1, 1), list = [];
  scene.traverse((o) => {
    for (const m of [].concat(o.material || [])) for (const k in m) {
      const t = m[k]; if (!t?.isCanvasTexture || seen.has(t) || !t.image?.getContext) continue; seen.add(t);
      if (Math.max(t.image.width, t.image.height) >= 1024) half(t); handOver(t);
    }
    const g = o.geometry; if (!g?.attributes.position || seen.has(g) || o.isSkinnedMesh) return; seen.add(g);
    if (!g.boundingSphere) g.computeBoundingSphere();
    const n = g.attributes.normal; if (n?.isBufferAttribute && !n.isInstancedBufferAttribute && n.itemSize === 3 && n.count > 500) g.setAttribute('normal', short(n));
    const all = [g.index, ...Object.values(g.attributes)].filter(Boolean); let size = 0;
    for (const a of all) if (a.isBufferAttribute && !a.isInstancedBufferAttribute && a.usage === THREE.StaticDrawUsage && a.array.byteLength > 65536) { size += a.array.byteLength; a.onUpload(function () { this.array = new this.array.constructor(0); }); }
    if (size && o.isMesh && !o.isInstancedMesh && !all.some((a) => a.isInstancedBufferAttribute)) list.push([g, size]);
  });
  sendWaiting(renderer); await rest(); renderer.setRenderTarget(spot); let sum = 0; // drawing a model anywhere is what sends it
  for (const [g, size] of list) { const m = new THREE.Mesh(g, mat); m.frustumCulled = false; go.add(m); if ((sum += size) > 8e6) { renderer.setRenderTarget(spot); renderer.render(go, eye); go.clear(); sum = 0; await rest(); } }
  renderer.setRenderTarget(spot); renderer.render(go, eye); renderer.setRenderTarget(null); spot.dispose(); await rest();
}
