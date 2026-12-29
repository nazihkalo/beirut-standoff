import test from 'node:test';
import assert from 'node:assert/strict';
import { compass, pickPhoto, isTwoCircles, framing, nearest, thin, findPhotos, PhotoView } from '../public/photos.js';

test('camera yaw converts to compass directions', () => {
  assert.deepEqual([Math.PI, Math.PI / 2, 0, -Math.PI / 2].map((y) => Math.round(compass(y)) % 360), [0, 90, 180, 270]);
});
test('photos match place and direction, and do not flicker', () => {
  const a = { x: 5, z: 0, heading: 180 }, b = { x: 15, z: 0, heading: 350 }, far = { x: 60, z: 0, heading: 0 };
  assert.equal(pickPhoto([a, b, far], 0, 0, 0), b); assert.equal(pickPhoto([far], 0, 0, 0), null);
  const c = { x: 12, z: 0, heading: 350 }; assert.equal(pickPhoto([b, c], 0, 0, 0, b), b); assert.equal(pickPhoto([b, c], 0, 0, 0), c);
});
test('360 photos turn with the player', () => {
  const centre = (k, h) => { const f = framing(k, 90, h); return (0.5 - f.left) / f.size; };
  assert.ok(Math.abs(centre('pano', 90) - 0.5) < 1e-9); assert.ok(Math.abs(centre('pano', 180) - 0.75) < 1e-9);
  assert.ok(Math.abs(centre('circles', 0) - 0.25) < 1e-9); assert.ok(Math.abs(centre('circles', 180) - 0.75) < 1e-9);
  assert.ok(isTwoCircles((u, v) => (v < 0.1 || v > 0.9 ? 0 : 120))); assert.ok(!isTwoCircles(() => 120)); assert.ok(!isTwoCircles(() => 5));
});
test('crowded photo spots keep the best shot per direction', () => {
  const p = (id, q, h) => ({ id, computed_geometry: { coordinates: [35, 33] }, computed_compass_angle: h, captured_at: 1.55e12, quality_score: q });
  assert.deepEqual(thin([p(1, 0.2, 0), p(2, 0.9, 2), p(3, 0.5, 180), { id: 4 }, p(5, 0.05, 90)]).map((x) => x.id), ['2', '3']);
});
test('photos are looked up only when the view opens, once, and again after a failure', async () => {
  const el = () => ({ style: {}, hidden: false, textContent: '', classList: { toggle() {} } }), root = { ...el(), querySelector: el }; let asked = 0, fail = true;
  const v = new PhotoView(root, async () => { asked++; if (fail) throw new Error('busy'); return []; }), tick = () => new Promise((r) => setTimeout(r));
  v.place({ lat: 1, lon: 1 }); await tick(); assert.equal(asked, 0); assert.ok(root.hidden);
  v.toggle(); await tick(); assert.equal(asked, 1); assert.equal(v.error, 'busy');
  fail = false; v.toggle(); v.toggle(); await tick(); assert.equal(asked, 2); assert.deepEqual(v.list, []);
  v.toggle(); v.toggle(); await tick(); assert.equal(asked, 2);
  v.place(null); assert.ok(root.hidden && !v.list);
});

test('in the whole city the photos follow the player, but not at every step', async () => {
  const el = () => ({ style: {}, hidden: false, textContent: '', classList: { toggle() {} } }), root = { ...el(), querySelector: el }, asked = [], v = new PhotoView(root, async (at, from) => { asked.push([at, from]); return []; }), g = { yaw: 0, me: { x: 100, z: 0 }, world: { wide: {} } }, tick = () => new Promise((r) => setTimeout(r));
  const home = { lat: 33.9, lon: 35.5 }; v.place(home); v.toggle(); await tick(); v.update(g, 1); assert.equal(asked.length, 1);
  g.me = { x: 0, z: 2226.4 }; v.update(g, 2); await tick(); assert.equal(asked.length, 2); assert.ok(Math.abs(asked[1][0].lat - 33.88) < 1e-6); assert.equal(asked[1][1], home);
  g.me = { x: 0, z: 9000 }; v.update(g, 3); await tick(); assert.equal(asked.length, 2, 'waits a little'); v.update(g, 5000); await tick(); assert.equal(asked.length, 3);
  g.world.wide = null; g.me = { x: 0, z: 0 }; v.update(g, 20000); await tick(); assert.equal(asked.length, 3);
});

test('with no photo close by, it says which way the nearest one is', () => {
  const at = (x, z) => ({ x, z });
  assert.match(nearest([at(0, -80), at(300, 0)], 0, 0), /80 m to the north\./); assert.match(nearest([at(60, 60)], 0, 0), /85 m to the south-east/); assert.match(nearest([at(-90, 1)], 0, 0), /to the west/);
  assert.match(nearest([], 0, 0), /Nobody/);
});
