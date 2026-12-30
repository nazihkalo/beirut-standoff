// A jump across town: the screen is black until the new place stands. Black has to be short, and nothing may be missing afterwards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/game.js';
import { Crowd } from '../public/crowd.js';
import { Wide } from '../public/wide/index.js';

/** The real loop and the real blink around a pretend city. `stands(ms)` says whether the new place is there. */
function ride(stands, { jobs = () => 5, ms = 16 } = {}) {
  let now = 0, next = null; const log = { pictures: [], steps: [], rushed: 0, arrived: 0, fades: [] }, real = globalThis.requestAnimationFrame, clock = performance.now; globalThis.requestAnimationFrame = (f) => { next = f; }; performance.now = () => now;
  const g = Object.assign(Object.create(Game.prototype), { me: { x: 0, z: 0 }, paused: false, dark: null, black: 0, went: false, ui: { frame() {} }, screens: { fade(k) { g.black = k; log.fades.push([now, k]); } }, crowd: { thin() { log.thinned = (log.thinned || 0) + 1; } }, view: { arrive() { log.arrived++; }, beat(paused) { if (!paused) log.pictures.push([now, g.black]); } },
    world: { wide: { ready: () => !g.went || stands(now), rush() { log.rushed++; return jobs(now); } } }, step(dt) { log.steps.push([now, dt]); this.stepBlink(dt); } });
  g.start(); return { g, log, go(until, each = ms) { while (now < until) { now += each; next(now); } }, end() { g.dead = true; globalThis.requestAnimationFrame = real; performance.now = clock; } };
}
const played = (log, a, b) => log.steps.filter(([t]) => t > a && t <= b).reduce((s, [, dt]) => s + dt, 0);

test('while the new place is missing the screen stays black, nothing is drawn and all the time goes into building', () => {
  const r = ride((t) => t > 2000); try {
    r.go(100); r.g.blink(() => { r.g.went = true; }); r.go(1984); const { log } = r; assert.equal(r.g.black, 1); assert.equal(r.g.dark.t, 0.45);
    assert.equal(log.pictures.filter(([t]) => t > 600).length, 0); assert.ok(log.rushed > 80); assert.equal(log.arrived, 0);
    r.go(6000); assert.equal(r.g.dark, null); assert.equal(r.g.black, 0); assert.equal(log.arrived, 1); assert.equal(log.thinned, 1); const first = log.pictures.find(([t]) => t > 600); assert.ok(first[1] > 0.8, 'the first picture is still behind the black'); assert.ok(first[0] < 2300, 'and comes soon');
  } finally { r.end(); }
});
test('building slows the game down to one short step a frame; waiting for the network does not', () => {
  for (const [left, least, most] of [[5, 0.15, 0.2], [0, 0.9, 1.1]]) { const r = ride(() => false, { jobs: () => left }); try { r.g.blink(() => { r.g.went = true; }); r.go(1000, 16); r.go(2000, 100); const s = played(r.log, 1000, 2000); assert.ok(s > least && s < most, `${left} jobs: ${s}`); assert.ok(r.log.steps.every(([, dt]) => dt < 0.0169)); } finally { r.end(); } }
});
test('people and cars get half a second to find their places before the light comes back', () => {
  const r = ride((t) => t > 2000); try { r.g.blink(() => { r.g.went = true; }); r.go(4000); const lit = r.log.fades.find(([t, k]) => t > 1000 && k < 1)[0]; assert.ok(played(r.log, 2000, lit) >= 0.5); assert.ok(lit - 2000 < 200, `${lit - 2000} ms`); } finally { r.end(); }
});
test('a blink on the spot is as short as ever and is drawn all the way', () => {
  const r = ride(() => true); try { r.go(96); r.g.blink(() => { r.g.went = true; }); let end = 0; while (r.g.dark) { r.go(end = (end || 96) + 16); } assert.ok(end - 96 < 940, `${end - 96} ms`); assert.equal(r.log.rushed, 0); assert.equal(r.log.arrived, 0); assert.ok(r.log.pictures.length >= 60); } finally { r.end(); }
});
test('a game paused in the dark neither builds nor plays, and goes on afterwards', () => {
  const r = ride((t) => t > 3000); try { r.g.blink(() => { r.g.went = true; }); r.go(1000); r.g.paused = true; const n = r.log.rushed, s = r.log.steps.length; r.go(2000); assert.equal(r.log.rushed, n); assert.equal(r.log.steps.length, s); assert.equal(r.g.black, 1); assert.equal(r.log.arrived, 0); r.g.paused = false; r.go(6000); assert.equal(r.g.dark, null); assert.equal(r.log.arrived, 1); assert.ok(r.log.pictures.at(-1)[0] > 5900, 'and is drawn again'); } finally { r.end(); }
});
test('building in the dark asks for the squares around the new place and starts with the nearest', () => {
  const w = new Wide({ tile: 240, core: 0, tiles: ['0_0', '1_0', '9_9'], i0: 0, i1: 9, j0: 0, j1: 9 }), asked = [], built = []; w.world = { graph: { nodes: [], edges: [] } }; w.open = (k) => { asked.push(k); w.tiles.set(k, { key: k, state: 'loading', roads: [], done: new Set(), objects: new Map() }); };
  w.jobs = ['1_0', '0_0'].map((key) => ({ n: 0, tile: { key, done: new Set(), objects: new Map() }, l: { name: 'x', *build(t) { built.push(t.key); return null; } } })); assert.equal(w.rush(120, 120), 0); assert.deepEqual(built, ['0_0', '1_0']); assert.deepEqual(asked.sort(), ['0_0', '1_0']);
});
test('too many people for a place are taken away at once behind the black, but never one the player can see', () => {
  const peds = Array.from({ length: 60 }, (_, i) => ({ i, x: i < 20 ? 60 : 5, z: 0, lost: i >= 20 && i < 30 ? 1 : 0 })), c = Object.assign(Object.create(Crowd.prototype), { g: { me: { x: 0, z: 0 }, peds, onScreen: (p) => p.i < 5 }, busy: 0, sea: 0, drop(p) { peds.splice(peds.indexOf(p), 1); } });
  assert.equal(c.thin(12), 60); assert.equal(peds.length, 48); c.thin(1); assert.equal(peds.length, 47); c.thin(99); assert.equal(peds.length, 35); assert.ok(peds.every((p) => p.i < 5 || p.i >= 30)); c.busy = 9; assert.ok(c.thin(12) < 0); assert.equal(peds.length, 35);
});
