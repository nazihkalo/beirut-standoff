import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { queueSpots, queueStarts, LINES } from '../public/jam.js';
import { PLACES, facing, streetFor } from '../public/places/index.js';
import { liftBridges, deckPath } from '../public/places/airport.js';
import { parseWorld, onRoad } from '../public/world.js';
import { chooseStreet, GOALS, BRIEF, TITLE, WIN } from '../public/standoff-rules.js';

test('queued cars stand on the road, apart, facing the crowd', () => {
  const road = (x, z) => Math.abs(x) < 7.5 && z < 100, spots = queueSpots({ x: 0, z: 0, h: 0 }, road, { lanes: 3, rows: 5 }); assert.equal(spots.length, 15);
  for (const a of spots) { assert.ok(road(a.x, a.z)); assert.ok(Math.cos(a.h) < -0.9); for (const b of spots) if (a !== b) assert.ok(Math.abs(a.x - b.x) > 2.4 || Math.abs(a.z - b.z) > 5, 'cars overlap'); }
});
test('a queue follows a bend and ends where the road ends', () => {
  const R = 90, road = (x, z) => Math.abs(Math.hypot(x - R, z) - R) < 7.5 && z > -5, spots = queueSpots({ x: 0, z: 0, h: 0 }, road, { rows: 8 }); assert.ok(spots.length > 15); assert.ok(spots.at(-1).x > 8);
  assert.ok(queueSpots({ x: 0, z: 0, h: 0 }, (x, z) => Math.abs(x) < 7 && z < 16, { rows: 8 }).length <= 6); assert.equal(queueSpots({ x: 0, z: 0, h: 0 }, () => false).length, 0);
});
test('every spoken line fits in a speech bubble', () => { for (const [k, list] of Object.entries(LINES)) for (const t of list) assert.ok(t.length <= 30, `${k}: ${t}`); });
test('all three roles have goals, a briefing and a way to win', () => { for (const k of ['protest', 'forces', 'driver']) { assert.equal(GOALS[k].at(-1).id, 'front'); for (const g of GOALS[k]) assert.ok(g.brief && g.brief.length <= 24); assert.ok(BRIEF[k] && TITLE[k] && WIN[k]); } });
test('the street can be turned round, but only where a place asks for it', () => { const north = { x: 1, z: 2, h: Math.PI - 0.2 }; assert.equal(facing(north, PLACES.downtown), north); assert.ok(Math.cos(facing(north, PLACES.airport).h) > 0.9); assert.equal(facing(null, PLACES.airport), null); });
test('a bridge is level with the road at both ends and clears a lorry in the middle', () => { const p = deckPath([[0, 0], [200, 0], [400, 50]]); assert.ok(p[0].y < 0.1 && p.at(-1).y < 0.6); assert.ok(p[Math.floor(p.length / 2)].y > 5.5); for (let i = 1; i < p.length; i++) assert.ok(Math.abs(p[i].y - p[i - 1].y) < 0.8); });
test('every shipped map has a street for the standoff, with room for the queues', async () => {
  for (const p of Object.values(PLACES)) {
    const osm = JSON.parse(await readFile(new URL(`../public/${p.map}world.json`, import.meta.url))), lift = p.id === 'airport' ? liftBridges(osm) : { osm }, w = parseWorld(lift.osm, p.lat, p.lon), road = onRoad(w.roads), at = streetFor(w, road, p); w.place = p;
    assert.ok(at && at.half >= 5, p.id); if (p.id === 'airport') { assert.equal(lift.bridges.length, 2); assert.match(at.latin, /Khomayni/); assert.ok(Math.hypot(at.x, at.z) < 60, 'the closure is just north of the roundabout'); }
    for (const start of Object.values(queueStarts(at, w))) assert.ok(queueSpots(start, road).length >= 9, p.id);
  }
});
