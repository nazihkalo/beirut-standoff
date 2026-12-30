import test from 'node:test';
import assert from 'node:assert/strict';
import { gearbox, junctions, Locks, clearance, discoveries, hideCards, inFrame, along, sees, field, join, wayOff, cornerSpeed, startSpot, divided, running, smokeBreak, BREAK } from '../public/play.js';
import { sideJob, backupMission, MissionRun, stepSeconds } from '../public/mission.js';
import { WallGrid, solemn } from '../public/world.js';

const places = Array.from({ length: 8 }, (_, i) => ({ id: i + 1, name: 'P' + i, x: i * 90, z: (i % 3) * 120, node: i, mission: i > 1, landmark: i < 3, type: i < 2 ? 'place_of_worship' : 'cafe' }));
const finds = places.slice(0, 3).map((p) => ({ name: p.name, x: p.x, z: p.z, h: 9 }));

test('the gearbox climbs, falls and does not hunt', () => {
  assert.equal(gearbox(3).gear, 1); assert.equal(gearbox(30).gear, 5); assert.ok(gearbox(6.9).rpm > gearbox(3).rpm);
  const up = gearbox(7.2, 1).gear; assert.equal(up, 2); assert.equal(gearbox(6.8, up).gear, 2); assert.equal(gearbox(5, up).gear, 1);
});
test('close crossing points act as one junction', () => {
  const n = (x, k) => ({ x, z: 0, adj: Array(k).fill({}) }), j = junctions({ nodes: [n(0, 3), n(10, 4), n(50, 3), n(80, 2)] });
  assert.equal(j.id[0], j.id[1]); assert.notEqual(j.id[0], j.id[2]); assert.equal(j.id[3], -1);
});
test('a junction admits one car, then the next, and never locks for good', () => {
  const l = new Locks(); assert.ok(l.take(1, 'a', 0)); assert.ok(l.take(1, 'a', 1)); assert.ok(!l.take(1, 'b', 1)); assert.ok(l.take(1, 'b', 7));
  l.free('b'); assert.ok(l.take(1, 'c', 7)); 
});
test('the camera stops in front of a wall, and its edges do too', () => {
  const w = new WallGrid(); w.add([-10, 4], [10, 4], 9); assert.ok(clearance(w, 0, 0, 0, 1, 8, 1) < 3.6); assert.equal(clearance(w, 0, 0, 0, -1, 8, 1), 8);
  const c = new WallGrid(); c.add([0.2, 3], [5, 3], 9); assert.ok(clearance(c, 0, 0, 0, 1, 6, 1) < 3); // only the side ray meets this one
});
test('places of worship are photo subjects only, never race or chase targets', () => {
  for (let seed = 1; seed < 30; seed++) for (const kind of ['race', 'escape']) { const m = sideJob(kind, places, finds, seed); assert.equal(new Set(m.steps.map((s) => s.placeId)).size, m.steps.length); for (const s of m.steps) assert.ok(places.find((p) => p.id === s.placeId).mission); }
  assert.ok(sideJob('photo', places, finds).steps.every((s) => s.kind === 'photo')); assert.equal(sideJob('race', places.slice(0, 4), finds), null);
});
test('races bank spare seconds, photos wait for the shutter, failures can be retried', () => {
  const r = new MissionRun(sideJob('race', places, finds), places); r.begin(100); const left = r.time; r.tick(0.1, 5); r.begin(100); assert.equal(r.time, stepSeconds(100, 'race') + Math.min(25, left));
  const p = new MissionRun(sideJob('photo', places, finds), places); p.begin(100); assert.equal(p.tick(0.1, 2), null); assert.equal(p.arrive(), 'arrived');
  assert.equal(p.fail('Busted'), 'failed'); assert.ok(p.target); assert.equal(p.arrive(), null); p.begin(50); assert.equal(p.state, 'active');
});
test('photos need the subject ahead and in range', () => {
  assert.ok(inFrame({ x: 0, z: 0 }, 0, { x: 2, z: 50 })); assert.ok(!inFrame({ x: 0, z: 0 }, Math.PI, { x: 2, z: 50 })); assert.ok(!inFrame({ x: 0, z: 0 }, 0, { x: 0, z: 400 }));
});
test('discoveries are unique and cards avoid roads and walls', () => {
  const walls = new WallGrid(), w = { places: [...places, places[0]], buildings: [], walls, graph: { nodes: places.map((p) => ({ x: p.x, z: p.z })), main: places.map((_, i) => i) } };
  assert.equal(discoveries(w).length, 3); const cards = hideCards(w, finds, (x) => Math.abs(x) < 9); assert.equal(cards.length, 3); assert.ok(cards.every((c) => Math.abs(c.x) >= 9));
});
test('route progress keeps going forward and measures what is left', () => {
  const p = [{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 10, z: 10 }, { x: 0, z: 10 }];
  assert.deepEqual([along(p, 4, 1).i, along(p, 4, 1).off, along(p, 4, 1).left], [0, 1, 26]); assert.equal(along(p, 11, 5).i, 1); assert.equal(along(p, 11, 5).left, 15); assert.equal(along(p, 0, 9, 5).i, 0); // the end is close, but not reachable yet
});
test('a wall hides a low subject but not a tall one behind it, and never its own building', () => {
  const w = new WallGrid(), own = {}; w.add([-20, 10], [20, 10], 6, {}); w.add([-20, 49], [20, 49], 30, own); w.add([-20, 5], [20, 5], 1.2, { prop: true });
  assert.ok(!sees(w, 0, 0, 0, 50, 5, own)); assert.ok(sees(w, 0, 0, 0, 50, 30, own)); assert.ok(!sees(w, 0, 0, 0, 50, 30));
});
test('the first stop is a proper distance away when there is a choice', () => {
  for (let seed = 1; seed < 20; seed++) { const from = places[4], a = [backupMission(places.filter((p) => p.mission), seed, from), sideJob('race', places, finds, seed, from), sideJob('escape', places, finds, seed, from)]; for (const m of a) { const p = places.find((q) => q.id === m.steps[0].placeId); assert.ok(Math.hypot(p.x - from.x, p.z - from.z) >= 130); assert.equal(new Set(m.steps.map((s) => s.placeId)).size, m.steps.length); } }
});

test('a route starts at the node that suits the car, not simply the nearest', () => {
  const xs = [0, 20, 40, 60, 80], nodes = xs.map((x) => ({ x, z: 0, adj: [] })); for (let i = 1; i < xs.length; i++) { const e = { len: 20 }; nodes[i].adj.push({ to: i - 1, e }); nodes[i - 1].adj.push({ to: i, e }); }
  const g = { nodes, main: [0, 1, 2, 3, 4] }, f = field(g, 4); assert.deepEqual([...f.dist], [80, 60, 40, 20, 0]);
  assert.equal(join(g, f, 24, 0, Math.PI / 2, () => true).path[0] >= 2, true); assert.deepEqual(join(g, f, 24, 0, Math.PI / 2, (n) => n.x === 20).path, [1, 2, 3, 4]); assert.deepEqual(join(g, f, 24, 0, Math.PI / 2, (n) => (n.x >= 40 ? 90 : true)).path, [1, 2, 3, 4]); // a fence in the way outweighs a shorter route
});
test('cars brake for corners in time, and not before', () => {
  const bend = (d) => [{ x: 0, z: 0 }, { x: 0, z: d }, { x: 40, z: d }]; assert.equal(cornerSpeed(bend(60), 18), 18); assert.ok(cornerSpeed(bend(8), 18) < 8); assert.equal(cornerSpeed([{ x: 0, z: 0 }, { x: 0, z: 9 }, { x: 0, z: 60 }], 18), 18);
});

test('memorials, graves and places of worship are never targets, whatever their type says', () => {
  for (const n of ["Martyr's Monument", 'War Memorial', 'Mausoleum of Rafik Hariri', 'Old Cemetery', 'Cimetière du Père', 'ساحة الشهداء', 'نصب تذكاري', 'مقبرة الباشورة']) assert.ok(solemn('artwork', n), n);
  assert.ok(solemn('place_of_worship', 'Anything')); for (const n of ['Studio M', 'The Egg', 'Tombola Café', 'Roman Baths', 'متحف سرسق']) assert.ok(!solemn('attraction', n), n);
});

test('the starting car never stands in a wall when there is room anywhere near', () => {
  const nodes = [0, 40, 80].map((x) => ({ x, z: 0, adj: [] })); for (const [a, b] of [[0, 1], [1, 2]]) { const e = { len: 40, road: { width: 8 } }; nodes[a].adj.push({ to: b, e }); nodes[b].adj.push({ to: a, e }); } const g = { nodes, main: [0, 1, 2] };
  const at = startSpot(g, 0, 1, () => false); assert.ok(Math.abs(at.x) < 1e-9 && Math.abs(Math.abs(at.z) - 2.8) < 1e-9); assert.ok(Math.abs(startSpot(g, 0, 1, (x, z) => Math.abs(z) > 1).z) < 1); // tight street: nearer the middle
  assert.equal(Math.round(startSpot(g, 0, 1, (x) => x < 20).x), 40); assert.ok(startSpot(g, 0, 1, () => true)); // blocked: next node; hopeless: still somewhere
});

test('cars go round rather than up a one-way street, unless it is the only way', () => {
  const nodes = [[0, 0], [100, 0], [100, 60], [0, 60]].map(([x, z]) => ({ x, z, adj: [] })), link = (a, b, len, oneway) => { const e = { len, road: { oneway } }; nodes[a].adj.push({ to: b, e, fwd: true }); nodes[b].adj.push({ to: a, e, fwd: false }); }, g = { nodes, main: [0, 1, 2, 3] };
  link(1, 0, 100, true); link(0, 3, 60, false); link(3, 2, 100, false); // only 1 to 0 is allowed on the direct street
  assert.equal(field(g, 1, 5).next[0], 1); link(2, 1, 60, false); // now there is a way round
  const f = field(g, 1, 5); assert.equal(f.next[0], 3); assert.equal(f.metres[0], 220); assert.equal(field(g, 1).next[0], 1); assert.equal(field(g, 0, 5).next[1], 0);
});

test('a route is not final while a shorter way round is still open', () => {
  const nodes = [0, 1, 2].map((x) => ({ x, z: 0, adj: [] })), link = (a, b, len) => { const e = { len }; nodes[a].adj.push({ to: b, e }); nodes[b].adj.push({ to: a, e }); }; link(0, 1, 100); link(0, 2, 10); link(2, 1, 10);
  const f = field({ nodes, main: [0, 1, 2] }, 0, 1, true); assert.equal(f.dist[2], Infinity); f.reach([1]); assert.equal(f.dist[1], 20); assert.equal(f.next[1], 2);
});
test('a patrol car that gives up drives off down the road, not across the whole city', () => {
  const line = (n) => { const nodes = Array.from({ length: n }, (_, i) => ({ x: i * 20, z: 0, adj: [] })); for (let i = 1; i < n; i++) { const e = { len: 20 }; nodes[i].adj.push({ to: i - 1, e }); nodes[i - 1].adj.push({ to: i, e }); } return { nodes, main: nodes.map((_, i) => i) }; };
  const g = line(7000), x = 70000; for (const r of [0, 0.3, 0.6, 0.999]) { const w = wayOff(g, x, 0, () => r), d = Math.abs(w.at(-1).x - x); assert.equal(w[0].x, x); assert.ok(d > 450 && d < 600, d); }
  assert.ok(wayOff(g, x, 0, () => 0).at(-1).x < x && wayOff(g, x, 0, () => 0.999).at(-1).x > x, 'either way along the road');
  assert.ok(wayOff(line(15), 0, 0, () => 0.5).at(-1).x > 180, 'a small map: as far as it goes'); assert.deepEqual(wayOff(line(3), 0, 0), [{ x: 0, z: 0 }]);
});

test('a road divider counts as a divider, a parked car does not', () => {
  const w = new WallGrid(); w.add([-20, 10], [20, 10], 1, { prop: true, kind: 'barrier' }); w.add([-20, -10], [20, -10], 1.4, { prop: true, kind: 'prop' });
  assert.ok(divided(w, 0, 0, 0, 20)); assert.ok(!divided(w, 0, 0, 0, -20)); assert.ok(!divided(w, 0, 0, 0, 9)); assert.ok(!divided(w, 30, 0, 30, 20));
  const wall = (x0, x1, h, owner) => { const g = new WallGrid(); g.near = () => [{ ax: x0, az: 10, bx: x1, bz: 10, h, owner }]; return divided(g, 0, 0, 0, 20); };
  assert.ok(wall(-2, 2, 0.9, { prop: true }), 'the blocks on the roads outside downtown count too'); assert.ok(!wall(-0.5, 0.5, 0.9, { prop: true }), 'a bollard does not'); assert.ok(!wall(-2, 2, 1.4, { prop: true }), 'nor does a parked car');
  assert.ok(wall(3, 7, 0.9, { prop: true }), 'a car cannot squeeze past the very end of one'); assert.ok(!wall(9, 13, 0.9, { prop: true }), 'further along it can');
});

test('one bad stop does not throw away a written job, but too few good ones do', async () => {
  const { tidyMission, validMission } = await import('../public/mission.js');
  const places = [1, 2, 3, 4].map((id) => ({ id })), step = (placeId) => ({ placeId, objective: 'Go', line: 'Hi' });
  const job = (...ids) => ({ title: 'a', giver: 'b', intro: 'c', outro: 'd', steps: ids.map(step) });
  const ok = (...ids) => validMission(tidyMission(job(...ids), places), places);
  assert.ok(!validMission(job(1, 2, 2, 3), places));
  assert.deepEqual(tidyMission(job(1, 2, 2, 3), places).steps.map((s) => s.placeId), [1, 2, 3]);
  assert.ok(ok(1, 99, 2, 3));
  assert.ok(!ok(1, 2, 2, 99));
  assert.ok(!validMission(tidyMission({ error: 'x' }, places), places));
});
test('the thumb stick runs at the rim and walks below it', () => { assert.ok(!running(0, 0.5)); assert.ok(!running(0, 0.9)); assert.ok(running(0, 1)); assert.ok(running(1, 0.88), 'it does not flicker at the edge'); assert.ok(!running(1, 0.75)); });

test('an IQOS break: load, heat, two puffs with a breath out after each, and nothing left in the hands', () => {
  const at = (t) => smokeBreak(t); let puffs = 0, breaths = 0, was = at(0); assert.equal(was.hold, 0); assert.equal(was.inside, 0);
  for (let t = 0; t <= BREAK; t += 0.02) { const b = at(t); if (b.draw && !was.draw) { puffs++; assert.equal(b.heat, 1); assert.ok(b.lift > 0.95 && b.inside === 1); } if (b.out > 0.5 && was.out <= 0.5) { breaths++; assert.equal(breaths, puffs); assert.ok(b.lift < 0.5, 'the device is down before the breath'); } for (const k of ['hold', 'left', 'inside', 'heat', 'lift', 'out']) assert.ok(b[k] >= 0 && b[k] <= 1); was = b; }
  assert.equal(puffs, 2); assert.equal(breaths, 2); const end = at(BREAK); assert.ok(end.done && end.hold < 0.01 && end.left < 0.01 && end.inside === 0);
});
