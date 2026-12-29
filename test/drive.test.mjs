import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clamp, damp, wrap } from '../public/play.js';

// game.js needs a browser, so the one function under test is taken out of it.
const src = readFileSync(new URL('../public/game.js', import.meta.url), 'utf8'), from = src.indexOf('\n  drive(c, {'), body = src.slice(from, src.indexOf('\n  near(o, d)', from)).trim();
const drive = new Function('clamp', 'damp', 'wrap', 'WORLD_R', 'pick', `return { ${body} }.drive`)(clamp, damp, wrap, 720, (a) => a[0]);
const game = () => ({ car: null, t: 0, g: { nodes: [{ x: 5, z: 6 }] }, world: { spawn: 0 }, wallsAt: () => ({ resolve: (x, z) => ({ x, z, hit: null }) }), y: () => 0, near: () => false });
const car = (o) => ({ x: 1, z: 2, h: 0.5, vx: 0, vz: 0, f: 0, steer: 0, m: {}, ...o }), sound = (c) => [c.x, c.z, c.h, c.vx, c.vz, c.f, c.steer].every(Number.isFinite);

test('a car told to stand still behind another one keeps its numbers', () => {
  for (const vx of [0, -3e-27, 1e-12]) { const c = car({ vx }); for (let i = 0; i < 5; i++) drive.call(game(), c, { gas: 1e-9, top: 0, sure: true }, 1 / 60); assert.ok(sound(c), JSON.stringify(c)); }
});
test('should a car lose its numbers all the same, it goes back to where it last was', () => {
  const g = game(), c = car(), warn = console.warn; console.warn = () => {}; try { drive.call(g, c, {}, 1 / 60); c.vx = c.h = NaN; drive.call(g, c, {}, 1 / 60); assert.ok(sound(c)); assert.deepEqual([c.x, c.z, c.h], [1, 2, 0.5]); const d = car({ x: NaN }); drive.call(g, d, {}, 1 / 60); assert.deepEqual([d.x, d.z], [5, 6]); } finally { console.warn = warn; }
});
