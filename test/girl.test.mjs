import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseWorld, onRoad } from '../public/world.js';
import { CityRun, settle, tidy } from '../public/city-rules.js';
import { GIRL_DAY, STOPS, CLASS, ORDERS, GOSSIP, clearing } from '../public/girl-rules.js';
import { shareLink, shareText, readDare } from '../public/share.js';

test('her day has three stops, in order, and pays at the end', () => {
  const r = new CityRun(GIRL_DAY); assert.deepEqual(r.m.steps.map((s) => s.scene), ['pilates', 'matcha', 'gossip']); for (const s of r.m.steps) assert.ok(STOPS[s.at]); r.begin();
  assert.equal(r.next(), 'arrived'); assert.equal(r.next(), 'arrived'); assert.equal(r.next(), 'complete'); const s = tidy(null); assert.equal(settle(s, GIRL_DAY).cash, 300); assert.deepEqual(s.standing, { protest: 0, forces: 0, valet: 0 });
});
test('everything she and her friends say fits in a speech bubble', () => {
  const said = [...CLASS, ...ORDERS.map((o) => o.say), ...GOSSIP.flatMap((g) => g.topics.flatMap((t) => [t.say, ...t.back]))]; for (const l of said) assert.ok(l.length <= 30, `${l.length}: ${l}`); for (const g of GOSSIP) for (const t of g.topics) assert.equal(t.back.length, 2);
});
test('the stops are on open ground, in walking distance, and the friends sit in Saifi Village', async () => {
  const w = parseWorld(JSON.parse(await readFile(new URL('../public/places/map/world.json', import.meta.url))), 33.8953, 35.506), road = onRoad(w.roads), at = []; for (const s of Object.values(STOPS)) { const q = clearing(w, road, s.at, s.room, at); assert.ok(q, s.name); assert.ok(!road(q.x, q.z)); assert.ok(!w.walls.resolve(q.x, q.z, s.room).hit); const [x, z] = w.toLocal(...s.at); assert.ok(Math.hypot(q.x - x, q.z - z) < 45, `${s.name} is ${Math.round(Math.hypot(q.x - x, q.z - z))} m away`); at.push(q); }
  for (let i = 1; i < 3; i++) { const d = Math.hypot(at[i].x - at[i - 1].x, at[i].z - at[i - 1].z); assert.ok(d > 60 && d < 330, String(d)); }
});
test('a link to her day has no clock to beat', () => {
  assert.equal(shareLink({ side: 'girl', place: 'downtown', ms: 9e4 }), 'https://beirutstandoff.app/?side=girl'); assert.match(shareText({ side: 'girl' }), /matcha/); assert.equal(readDare('?side=girl&place=downtown&beat=83460'), null);
});
