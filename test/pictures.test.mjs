import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { able, pictures } from '../public/pictures.js';
import { texture } from '../public/grab.js';
import { paint, soon } from '../public/rest.js';
import { parseWorld, inRing } from '../public/world.js';
import { cemetery, terraces } from '../public/landmarks/green.js';

/** A browser with just enough in it to load a picture. */
function browser({ broken = false, status = () => 200 } = {}) {
  const log = { closed: 0, how: [], old: 0, asked: 0, freed: 0 };
  class Pic { constructor(w = 64) { this.width = this.height = w; } set src(v) { this.url = v; queueMicrotask(() => this.onload?.()); } get src() { return this.url; } addEventListener(k, f) { if (k === 'load') { log.old++; queueMicrotask(() => f.call(this)); } } removeEventListener() {} }
  const set = { Image: Pic, document: { hidden: false, createElementNS: () => new Pic() }, fetch: async () => { const s = status(++log.asked); return { ok: s === 200, status: s, blob: async () => ({ size: 9 }) }; },
    createImageBitmap: async (file, how) => { if (broken) throw new Error('no'); log.how.push(how); return { width: 64, height: 32, close() { this.width = this.height = 0; log.closed++; } }; } }, was = {};
  for (const k in set) { was[k] = Object.getOwnPropertyDescriptor(globalThis, k); Object.defineProperty(globalThis, k, { value: set[k], configurable: true, writable: true }); }
  const make = URL.createObjectURL, drop = URL.revokeObjectURL; URL.createObjectURL = () => 'blob:x'; URL.revokeObjectURL = () => { log.freed++; };
  return { log, Pic, end() { URL.createObjectURL = make; URL.revokeObjectURL = drop; for (const k in was) if (was[k]) Object.defineProperty(globalThis, k, was[k]); else delete globalThis[k]; } };
}

test('only browsers that unpack pictures as asked are trusted with it', () => {
  const b = browser(); try {
    const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/', phone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ';
    for (const ua of [mac + '537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36', mac + '605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15', phone + 'Version/18.1 Mobile/15E148 Safari/604.1', 'Mozilla/5.0 (X11; Linux x86_64; rv:98.0) Gecko/20100101 Firefox/98.0']) assert.ok(able(ua), ua);
    for (const ua of [mac + '605.1.15 (KHTML, like Gecko) Version/16.6 Safari/605.1.15', phone + 'Version/16.6 Mobile/15E148 Safari/604.1', phone + 'Mobile/15E148 Instagram 300.0', phone + 'CriOS/120.0 Mobile/15E148 Safari/604.1', 'Mozilla/5.0 (X11; Linux x86_64; rv:97.0) Gecko/20100101 Firefox/97.0']) assert.ok(!able(ua), ua);
    delete globalThis.createImageBitmap; assert.ok(!able(mac + 'Chrome/140'));
  } finally { b.end(); }
});

test('a picture arrives unpacked, and only the packed one stays once it is on the graphics chip', async () => {
  const b = browser(); try {
    const t = await texture(pictures(), 'a.webp', []), im = t.image; assert.deepEqual(b.log.how, [{ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }]);
    assert.equal(im.width, 64); assert.equal(t.flipY, false); assert.equal(t.version, 1); assert.ok(t.userData.plain instanceof b.Pic); assert.equal(b.log.freed, 1);
    t.onUpdate(t); assert.equal(b.log.closed, 1); assert.ok(t.image instanceof b.Pic, 'the next game sends this one'); assert.equal(t.flipY, true); assert.equal(t.onUpdate, null); assert.equal(t.version, 1, 'nothing is sent twice');
    const land = await texture(pictures({ flip: false, multiply: true }), 'b.webp', []); assert.deepEqual(b.log.how[1], { imageOrientation: 'from-image', premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' }); assert.equal(land.premultiplyAlpha, false); land.onUpdate(land); assert.equal(land.flipY, false); assert.equal(land.premultiplyAlpha, true);
  } finally { b.end(); }
});

test('a picture that cannot be unpacked comes the old way, and a lost one is asked for again', async () => {
  let b = browser({ broken: true }); try { const t = await texture(pictures({ flip: false, multiply: true }), 'a.webp', []); assert.equal(b.log.old, 1); assert.ok(t.image instanceof b.Pic); assert.equal(t.flipY, false); assert.equal(t.premultiplyAlpha, true); } finally { b.end(); }
  b = browser({ status: (n) => (n < 3 ? 503 : 200) }); try { const t = await texture(pictures(), 'a.webp', [1, 1]); assert.equal(b.log.asked, 3); assert.equal(t.image.width, 64); await assert.rejects(texture({ loadAsync: async () => { throw new Error('status 503'); } }, 'x/a.webp?1', []), { file: 'a.webp', why: 'status 503' }); } finally { b.end(); }
});

test('a pause waits for a drawn frame, but not in a hidden tab', async () => {
  let drawn = 0; const was = [globalThis.document, globalThis.requestAnimationFrame]; globalThis.document = { hidden: false }; globalThis.requestAnimationFrame = (f) => setTimeout(() => { drawn++; f(); }, 5);
  try { await paint(); assert.equal(drawn, 1); globalThis.document.hidden = true; globalThis.requestAnimationFrame = () => {}; const t = performance.now(); for (let i = 0; i < 20; i++) { await paint(); await soon(); } assert.ok(performance.now() - t < 200); globalThis.document.hidden = false; await paint(); } finally { [globalThis.document, globalThis.requestAnimationFrame] = was; }
});

test('the cemetery and the terraces stand where a search through every street puts them, without that search', async () => {
  const at = new URL('../public/places/map/world.json', import.meta.url), w = parseWorld(JSON.parse(await readFile(at)), 33.8953, 35.506); let looked = 0;
  const seen = (l) => l.map((o) => new Proxy(o, { get: (q, k) => (k === 'pts' && looked++, q[k]) })); w.roads = seen(w.roads); w.buildings = seen(w.buildings);
  const A = new Proxy({}, { get: (_, k) => (k === 'at' ? (x, y, z, a, f) => f() : () => {}) }); assert.ok(cemetery.build(A, w) !== false); terraces.build(A, w);
  assert.ok(looked < 4 * (w.roads.length + w.buildings.length), `looked ${looked} times`); assert.ok(w.planted.length > 30);
  const gap = (x, z) => { let m = 1e9; for (const r of w.roads) if (r.drivable) for (let i = 1; i < r.pts.length; i++) { const p = r.pts[i - 1], q = r.pts[i], dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t) - r.width / 2); } return m; };
  for (const [x, z] of w.planted) assert.ok(!w.buildings.some((b) => !b.lot && inRing(x, z, b.pts))); assert.ok(w.planted.slice(-20).every(([x, z]) => gap(x, z) > 1));
});
