import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.matchMedia = () => ({ matches: true }); // a phone, which the modules ask about when they load: hence a file of its own
const { LITE, handOver } = await import('../public/device.js'), { pictures } = await import('../public/pictures.js');

test('a phone closes an unpacked picture once it is sent, keeps no packed one, and still knows its size', async () => {
  assert.equal(LITE, true); let closed = 0; const was = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, blob: async () => ({}) }); globalThis.createImageBitmap = async () => ({ width: 64, height: 32, close() { this.width = this.height = 0; closed++; } });
  try { const t = handOver(await pictures().loadAsync('a.webp')); assert.equal(t.userData.plain, undefined); assert.equal(closed, 0); t.onUpdate(t); assert.equal(closed, 1); assert.deepEqual({ ...t.image }, { width: 64, height: 32 }); assert.equal(t.onUpdate, null); } finally { globalThis.fetch = was; delete globalThis.createImageBitmap; }
});
