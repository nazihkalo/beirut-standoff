import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Audio } from '../public/audio.js';

/** A stand-in for the browser's sound engine. As in the real one, its clock stands still while it sleeps. */
class Context {
  constructor() { this.currentTime = 1; this.sampleRate = 100; this.state = Context.locked ? 'suspended' : 'running'; this.made = []; this.asked = []; this.destination = {}; this.listener = { positionX: param(), positionY: param(), positionZ: param(), forwardX: param(), forwardY: param(), forwardZ: param() }; }
  async resume() { this.asked.push('resume'); this.state = 'running'; } async suspend() { this.asked.push('suspend'); this.state = 'suspended'; }
  createBuffer(n, l) { const d = new Float32Array(l); return { getChannelData: () => d }; }
}
const param = () => ({ value: 0, goal: 0, setTargetAtTime(v) { this.goal = v; }, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} });
for (const k of ['Gain', 'DynamicsCompressor', 'Convolver', 'WaveShaper', 'Oscillator', 'BufferSource', 'BiquadFilter', 'Panner']) Context.prototype['create' + k] = function () { const n = { k, connect() {}, disconnect() {}, start: (t) => { n.at = t; }, stop: (t) => { n.end = t; } }; for (const p of ['gain', 'frequency', 'Q', 'threshold', 'ratio', 'positionX', 'positionY', 'positionZ']) n[p] = param(); this.made.push(n); return n; };
/** A sound engine inside a game, with a clock that the test moves. */
function sound(t, { playing = true, locked = false, on = true } = {}) {
  let now = 1000; t.mock.timers.enable({ apis: ['setTimeout'] }); t.mock.method(performance, 'now', () => now); globalThis.AudioContext = Context; Context.locked = locked;
  const a = new Audio(); a.on = on; if (playing) a.play(true); a.init(); const c = a.ctx;
  const pass = (ms) => { for (let i = 0; i < ms; i += 10) { now += 10; if (c.state === 'running') c.currentTime += 0.01; t.mock.timers.tick(10); } };
  pass(400); return { a, c, pass, made: () => c.made.length };
}
const drive = (a) => a.engine(20, true, false, { rpm: 0.8, gear: 3, slip: 0 }), cam = { x: 0, y: 2, z: 0 }, taxi = { key: 'taxi', x: 5, z: 5, speed: 9 };

test('sound off puts the engine to sleep after the fade, and sound on wakes it at once', (t) => {
  const { a, c, pass } = sound(t); drive(a); a.toggle(false); assert.equal(a.out.gain.goal, 0); pass(100); assert.equal(c.state, 'running', 'the fade comes first'); pass(300); assert.equal(c.state, 'suspended');
  a.settle(true); assert.equal(c.state, 'suspended', 'a tap does not wake what is switched off'); a.toggle(true); assert.equal(c.state, 'running'); assert.ok(a.out.gain.goal > 0.5);
  a.toggle(false); pass(100); a.toggle(true); pass(1000); assert.equal(c.state, 'running', 'off and on again quickly');
});
test('a hidden page is silent, and the sound returns with the page', (t) => {
  const { a, c, pass } = sound(t); a.see(false); pass(400); assert.equal(c.state, 'suspended'); a.toggle(false); a.see(true); assert.equal(c.state, 'suspended', 'still switched off'); a.toggle(true); assert.equal(c.state, 'running');
});
test('nothing piles up during the sleep, so nothing sounds all at once afterwards', (t) => {
  const { a, c, pass, made } = sound(t); a.radio = true; drive(a); a.world(cam, 0, [taxi], true); a.see(false); pass(400); const n = made();
  for (let i = 0; i < 50; i++) { drive(a); a.world(cam, 0, [{ ...taxi, key: i }], true); a.horn(3, 3); a.horn(); a.thud(9); a.win(); a.step('road', true); a.band('x', 0); } assert.equal(made(), n);
  a.see(true); drive(a); const notes = c.made.slice(n).filter((q) => q.at > 0 && q.end - q.at < 2); assert.ok(notes.length < 12, `${notes.length} radio notes at once`); assert.deepEqual([...a.vox.keys()], [49]);
});
test('a game paused in its sleep wakes up paused: no motor, no cars, but the city', (t) => {
  const { a, pass } = sound(t); drive(a); a.world(cam, 0, [taxi], true); assert.ok(a.engG.gain.goal > 0); a.see(false); pass(400); a.engine(-1, 0, false); a.world(cam, 0, []); pass(5000); a.see(true);
  assert.equal(a.engG.gain.goal, 0); assert.equal(a.road.gain.goal, 0); assert.equal(a.vox.size, 0); assert.equal(a.amb.gain.value, 0.55);
});
test('a paused game keeps the sound of the city', (t) => { const { a, c, pass } = sound(t); a.engine(-1, 0, false); a.world(cam, 0, []); pass(60000); assert.equal(c.state, 'running'); });
test('after a game the menu is silent, and a click wakes the sound for a moment', (t) => {
  const { a, c, pass, made } = sound(t); a.world(cam, 0, [taxi], true); a.play(false); assert.equal(a.amb.gain.goal, 0); assert.equal(a.vox.size, 0); assert.equal(a.street, null, 'the old city can be cleared away'); pass(1000); assert.equal(c.state, 'running'); pass(1000); assert.equal(c.state, 'suspended');
  a.settle(true); assert.equal(c.state, 'suspended', 'a tap beside the buttons is no sound'); const n = made(); a.click(); assert.equal(c.state, 'running'); assert.ok(made() > n); pass(1000); assert.equal(c.state, 'running', 'the echo rings out'); pass(1000); assert.equal(c.state, 'suspended');
  a.play(true); assert.equal(c.state, 'running'); assert.equal(a.amb.gain.goal, 0.55); pass(60000); assert.equal(c.state, 'running');
});
test('the first tap unlocks the sound on a phone, not before and not when it is off', (t) => {
  const { a, c } = sound(t, { locked: true }); assert.deepEqual(c.asked, []); a.settle(true); assert.equal(c.state, 'running');
});
test('a game that starts without sound sleeps from the start', (t) => { const { c } = sound(t, { on: false }); assert.deepEqual(c.asked, ['suspend']); });
test('only audio.js starts and stops the sound engine', () => {
  const main = readFileSync(new URL('../public/main.js', import.meta.url), 'utf8'); assert.doesNotMatch(main, /\.resume\(\)|\.suspend\(\)/); assert.match(main, /'visibilitychange', \(\) => audio\.see\(!document\.hidden\)/); assert.match(main, /'pointerup', 'keydown'\]\) addEventListener\(t, \(\) => audio\.settle\(true\)\)/);
});
