// Pictures for textures, unpacked beside the page. A plain image is only unpacked when it goes to the graphics chip, and the page stands still for that.
import * as THREE from 'three';
import { LITE } from './device.js';

/** Browsers that unpack a picture as asked. The line is where three.js draws it in its GLTFLoader: before Safari 17 and Firefox 98 the old way is the safe one. Apps on an iPhone that do not name their version count as old. */
export function able(ua = globalThis.navigator?.userAgent || '') {
  if (typeof createImageBitmap !== 'function') return false; const fox = /Firefox\/(\d+)/.exec(ua); if (fox) return +fox[1] >= 98;
  return !/applewebkit/i.test(ua) || /chrome|android/i.test(ua) || +(/Version\/(\d+)/.exec(ua)?.[1] || 0) >= 17;
}
const packed = (file) => new Promise((ok, no) => { const i = new Image(), end = (f) => () => { URL.revokeObjectURL(i.src); f(i); }; i.onload = end(ok); i.onerror = end(no); i.src = URL.createObjectURL(file); });

/** A loader for grab.js. `flip` and `multiply` do what flipY and premultiplyAlpha do for a texture, which three.js cannot do any more once a picture is unpacked. */
export function pictures({ flip = true, multiply = false } = {}) {
  const old = new THREE.TextureLoader(), dress = (t, on) => { t.flipY = on && flip; t.premultiplyAlpha = on && multiply; return t; }, plain = async (url) => dress(await old.loadAsync(url), true);
  return { async loadAsync(url) {
    if (!able()) return plain(url); const r = await fetch(url); if (!r.ok) throw new Error(`status ${r.status}`); const file = await r.blob();
    const how = { imageOrientation: flip ? 'flipY' : 'from-image', premultiplyAlpha: multiply ? 'premultiply' : 'none', colorSpaceConversion: 'none' };
    let im, i; try { [im, i] = await Promise.all([createImageBitmap(file, how), LITE ? null : packed(file)]); } catch { return plain(url); }
    const t = dress(new THREE.Texture(im), false); t.needsUpdate = true; if (LITE) return t; // phones keep nothing once it is on the graphics chip, see handOver()
    t.userData.plain = i; t.onUpdate = () => { t.onUpdate = null; delete t.userData.plain; t.source.data = i; dress(t, true); im.close(); }; // unpacked it is up to 25 MB, so only the packed one stays, for the next game: some textures are used again
    return t;
  } };
}
