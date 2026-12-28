import test from 'node:test';
import assert from 'node:assert/strict';
import { LENGTH, GAP, END, chooseStreet, pinStreet, frontSpeed, moveFront, winner, slot, harm, GOALS, nextGoal } from '../public/standoff-rules.js';

test('the side with more nerve gains ground, up to a limit', () => {
  assert.ok(frontSpeed(0.9, 0.6) > 0); assert.ok(frontSpeed(0.4, 0.8) < 0); assert.equal(frontSpeed(0.5, 0.5), 0); assert.equal(frontSpeed(1, 0), 1.5); assert.equal(frontSpeed(0, 1), -1.5);
});
test('a barricade stops the forces but not the crowd', () => {
  assert.equal(moveFront(50, -1.5, 4, [{ s: 48 }, { s: 20 }]), 48); assert.equal(moveFront(48, -1.5, 1, [{ s: 48 }]), 48);
  assert.equal(moveFront(50, -1.5, 4, [{ s: 60 }]), 44, 'one in front of the crowd holds nothing'); assert.equal(moveFront(50, 1.5, 4, [{ s: 52 }]), 56);
  assert.equal(moveFront(1, -1.5, 5, []), 0); assert.equal(moveFront(END - 1, 1.5, 5, []), END); assert.equal(END, LENGTH - GAP);
});
test('taking the whole street wins at once, otherwise the larger half wins on time', () => {
  assert.equal(winner(END, 200), 'protest'); assert.equal(winner(0, 200), 'forces'); assert.equal(winner(END * 0.8, 200), null); assert.equal(winner(END * 0.6, 0), 'protest'); assert.equal(winner(END * 0.4, 0), 'forces');
});
test('everyone stands on the road behind their own line', () => {
  for (let n = 0; n < 60; n++) for (const r of [0, 0.999]) { const s = slot(n, 11, 1.15, () => r); assert.ok(Math.abs(s.u) <= 11.6); assert.ok(s.d >= 0); }
});
test('a mask stops nearly all of the gas and none of the fire', () => { assert.ok(harm('gas', true) < harm('gas', false) / 10); assert.equal(harm('fire', true), harm('fire', false)); });
test('the wide straight road is chosen, and none where every road is narrow', () => {
  const world = (width) => ({ roads: [{ drivable: true, kind: 'primary', width, name: 'Wide', pts: [[0, -200], [0, 200]] }, { drivable: true, kind: 'residential', width: 7, name: 'Lane', pts: [[80, -200], [80, 200]] }], walls: { resolve: (x, z) => ({ x, z, hit: false }) } });
  const s = chooseStreet(world(22), (x) => Math.abs(x) < 11 || Math.abs(x - 80) < 3); assert.equal(s.name, 'Wide'); assert.ok(s.half >= 9); assert.equal(chooseStreet(world(22), (x) => Math.abs(x) < 3), null);
});
test('goals come in order, and the front line stays the last one', () => {
  for (const side of ['protest', 'forces']) { const list = GOALS[side], tally = {}; assert.equal(list.at(-1).id, 'front'); for (const g of list) { assert.equal(nextGoal(side, tally), g); tally[g.id] = g.need; } assert.equal(nextGoal(side, tally).id, 'front'); }
  assert.equal(nextGoal('protest', { rocket: 3 }).id, 'build', 'a later goal done early does not skip an earlier one');
});
test('a pinned street stays where the place puts it, and is refused where there is no road', () => {
  const world = { walls: { resolve: (x, z) => ({ x, z, hit: Math.abs(x) > 7.5 }) } }, road = (x) => Math.abs(x) <= 4.5, pin = { at: [0, 0], to: [0, 50] };
  const s = pinStreet(pin, world, road); assert.deepEqual([s.x, s.z, s.h], [0, 0, 0]); assert.equal(s.kerb, 5); assert.equal(s.half, 8); assert.equal(pinStreet({ ...pin, half: 6 }, world, road).half, 6); assert.equal(pinStreet(pin, world, () => false), null);
});
test('downtown starts in front of the mosque, and the Serail map holds the palace', async () => {
  const { PLACES } = await import('../public/places/index.js'), { parseWorld } = await import('../public/world.js'), { readFile } = await import('node:fs/promises');
  for (const [id, building, most] of [['downtown', 201251194, 90], ['serail', 7097787, 130]]) { const p = PLACES[id], w = parseWorld(JSON.parse(await readFile(new URL('../public/' + p.map + 'world.json', import.meta.url))), p.lat, p.lon), b = w.buildings.find((q) => q.id === building), at = w.toLocal(...p.street.at); assert.ok(b, id); assert.ok(Math.min(...b.pts.map(([x, z]) => Math.hypot(x - at[0], z - at[1]))) < most, id); }
});
test('after the result the player can stay, and only then', async () => {
  const { Standoff } = await import('../public/standoff.js'), s = Object.assign(Object.create(Standoff.prototype), { live: true, over: null, free: false, side: 'protest', nerve: 1, tally: {}, g: {} });
  assert.equal(s.carryOn(), false, 'not while the match is on'); s.hurt(0.1); assert.equal(s.nerve, 0.9);
  s.over = 'protest'; s.hurt(0.1); assert.equal(s.nerve, 0.9, 'nothing hurts behind the end screen'); assert.equal(s.carryOn(), true); s.hurt(0.1); assert.ok(s.nerve < 0.81); s.mark('build'); assert.deepEqual(s.tally, {}, 'the goals are closed');
});
test('every line of speech has its recording, and the shouter is someone near who is still standing', async () => {
  const { LINES, voice, shouter, loudness } = await import('../public/standoff-rules.js'), { access } = await import('node:fs/promises');
  assert.ok(LINES.protest.length); for (const f of Object.values(LINES).flat()) await access(new URL('../public/' + voice(f), import.meta.url));
  const at = (x, o) => ({ side: 'protest', x, z: 0, out: 0, down: null, ...o }), me = { x: 0, z: 0 }, near = at(5), crowd = [at(1, { down: {} }), at(2, { out: 1 }), at(3, { side: 'forces' }), at(80), near];
  for (const roll of [0, 0.5, 0.999]) assert.equal(shouter(crowd, 'protest', me, roll), near); assert.equal(shouter([at(80)], 'protest', me), null);
  assert.equal(shouter([at(GAP)], 'protest', me), null, 'the other line is out of earshot'); assert.equal(loudness(3), 1); assert.ok(loudness(8) > 0 && loudness(8) < 1); assert.equal(loudness(GAP), 0);
  const many = Array.from({ length: 20 }, (_, i) => at(i + 1)); assert.equal(shouter(many, 'protest', me, 0.999).x, 7, 'only the closest few');
});
test('a recording that fails to load is tried again, and makes no sound until it is there', async () => {
  const { Audio } = await import('../public/audio.js'), a = new Audio(), real = globalThis.fetch; let n = 0; assert.equal(a.say('x.mp3'), 0, 'silent before sound starts');
  try { globalThis.fetch = async () => { n++; return n === 1 ? { ok: false, status: 503 } : { ok: true, arrayBuffer: async () => new ArrayBuffer(1) }; }; a.ctx = { decodeAudioData: async () => ({ duration: 2 }) };
    a.load(['x.mp3']); a.load(['x.mp3']); assert.equal(n, 1); await new Promise((r) => setTimeout(r, 5)); assert.equal(a.say('x.mp3'), 0); await new Promise((r) => setTimeout(r, 5)); assert.equal(n, 2); assert.equal(a.clips.get('x.mp3').duration, 2);
  } finally { globalThis.fetch = real; }
});
test('the anthem is soft at the start, fainter near the armour later, and silent far away', async () => {
  const { anthem, ANTHEM } = await import('../public/standoff-rules.js'), { access } = await import('node:fs/promises'); await access(new URL('../public/' + ANTHEM, import.meta.url));
  assert.equal(anthem(5, 99), 0.4); assert.equal(anthem(60, 5), 0.25); assert.equal(anthem(60, 40), 0); assert.ok(anthem(60, 18) > 0 && anthem(60, 18) < 0.25); assert.ok(anthem(23, 99) < 0.4);
});
