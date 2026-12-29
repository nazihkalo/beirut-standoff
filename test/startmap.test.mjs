import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { MAP, MISSIONS, SPOTS, NAMES, Window, nameNear } from '../public/startmap.js';
import { PLACES } from '../public/places/index.js';

test('every mission is on the map, and every pin has its picture', () => {
  assert.deepEqual(MISSIONS.map((m) => m.place).sort(), Object.keys(PLACES).sort());
  for (const p of [...MISSIONS, ...SPOTS]) for (const s of ['', '-s']) assert.ok(existsSync(`public/assets/${p.pic}${s}.jpg`), p.pic + s);
  const [a, b, c, d] = MAP.city; for (const p of [...MISSIONS, ...SPOTS, ...NAMES.map(([, x, z]) => ({ x, z }))]) assert.ok(p.x > a && p.x < c && p.z > b && p.z < d);
});
test('the pins are where the game puts the player', () => {
  const code = readFileSync('public/wide/places.js', 'utf8'); for (const s of SPOTS) { const m = new RegExp(`\\['${s.id}', '[^']+', '[^']+', (-?\\d+), (-?\\d+)\\]`).exec(code); assert.ok(m, s.id); assert.ok(Math.hypot(m[1] - s.x, m[2] - s.z) < 5, s.id); }
});
test('the window shows the whole city, zooms on the pointer and never loses the map', () => {
  for (const [W, H, free] of [[1440, 900, { x: 0, y: 176, w: 1440, h: 690 }], [390, 844, { x: 0, y: 98, w: 390, h: 580 }]]) {
    const v = new Window().size(W, H, free).all(), [a, b, c, d] = MAP.look; for (const [x, z] of [[a, b], [c, d]]) { const [px, py] = v.at(x, z); assert.ok(px >= -1 && px <= W + 1 && py >= free.y - 1 && py <= free.y + free.h + 1); }
    const px = W / 2, py = free.y + free.h / 2, was = v.from(px, py); v.zoom(3, px, py); const now = v.from(px, py); assert.ok(Math.hypot(was[0] - now[0], was[1] - now[1]) < 1);
    v.move(1e5, 1e5); assert.ok(v.at(a, b)[0] <= free.x + 1); v.move(-1e6, -1e6); assert.ok(v.at(c, d)[1] >= free.y + free.h - 1); v.zoom(1e-3); assert.equal(v.s, v.whole);
  }
});
test('a spot picked by hand is named after what is close', () => { assert.equal(nameNear(-2200, 0), 'Hamra'); assert.equal(nameNear(100, 5500), 'Dahieh'); assert.equal(nameNear(0, 0), 'Downtown'); });
