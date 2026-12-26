import test from 'node:test';
import assert from 'node:assert/strict';
import { parseWorld, stitchRings, WallGrid, route, inRing, buildingHeight, onRoad, roofOf, separateWalls, colour } from '../public/world.js';
import { frontKind, sameName, mergeShops, placeShops } from '../public/shops.js';
import { LOOKS, EXTRA, MIX } from '../public/places/beirut.js';
import { planHorizon } from '../public/horizon.js';
import { usable } from '../shops.mjs';
import { validMission, backupMission, MissionRun } from '../public/mission.js';

const K = 111320, at = (x, z) => ({ lat: -z / K, lon: x / K });
let id = 1;
const way = (pts, tags, nodes) => ({ type: 'way', id: id++, tags, nodes: nodes || pts.map(() => id++), geometry: pts.map(([x, z]) => at(x, z)) });
const box = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]];
const road = (pts, nodes, extra) => way(pts, { highway: 'residential', name: 'R' + nodes[0], ...extra }, nodes);
// A ring road (1-2-3-4) plus a direct road from 1 to 3 that a building may block.
const ring = () => [road([[-100, 0], [0, -100]], [1, 2]), road([[0, -100], [100, 0]], [2, 3]), road([[100, 0], [0, 100]], [3, 4]), road([[0, 100], [-100, 0]], [4, 1])];
const node = (w, x, z) => w.graph.nodes.findIndex((n) => Math.hypot(n.x - x, n.z - z) < 0.5);

test('routes take the direct road when it is clear', () => {
  const w = parseWorld({ elements: [...ring(), road([[-100, 0], [100, 0]], [1, 3])] }, 0, 0);
  assert.ok(Math.abs(route(w.graph, node(w, -100, 0), node(w, 100, 0)).length - 200) < 1);
});
test('routes never pass through a building', () => {
  const w = parseWorld({ elements: [...ring(), road([[-100, 0], [100, 0]], [1, 3]), way(box(-10, -10, 10, 10), { building: 'yes' })] }, 0, 0);
  assert.ok(Math.abs(route(w.graph, node(w, -100, 0), node(w, 100, 0)).length - 2 * Math.hypot(100, 100)) < 1);
});
test('the home is the building containing the address, else a close one', () => {
  const inside = way(box(-5, -5, 5, 5), { building: 'house' }), beside = way(box(20, -5, 30, 5), { building: 'house' });
  assert.equal(parseWorld({ elements: [...ring(), beside, inside] }, 0, 0).home.id, inside.id);
  assert.equal(parseWorld({ elements: [...ring(), beside] }, 0, 0).home.id, beside.id);
});
test('spawn and places stay on the biggest connected road network', () => {
  const island = road([[0, 5], [8, 5]], [90, 91]);
  const w = parseWorld({ elements: [...ring(), island] }, 0, 0), s = w.graph.nodes[w.spawn];
  assert.ok(Math.hypot(s.x, s.z) > 50);
});
test('too few roads gives a clear error', () => assert.throws(() => parseWorld({ elements: [] }, 0, 0), /not enough mapped roads/));
test('walls push a circle out and stop sight lines', () => {
  const g = new WallGrid(); g.addRing([[0, 0], [10, 0], [10, 10], [0, 10]], 5, {});
  const r = g.resolve(-0.5, 5, 1); assert.ok(Math.abs(r.x + 1) < 0.01); assert.equal(g.resolve(-5, 5, 1).hit, null);
  assert.ok(Math.abs(g.cast(-10, 5, 10, 5) - 0.5) < 1e-6); assert.equal(g.cast(-10, 5, 10, 5, 9), 1); assert.equal(g.cast(-10, 20, 10, 20), 1);
});
test('multipolygon pieces join in any direction', () => {
  const r = stitchRings([[[0, 0], [1, 0], [1, 1]], [[0, 0], [0, 1], [1, 1]]]);
  assert.equal(r.length, 1); assert.ok(inRing(0.5, 0.5, r[0])); assert.equal(stitchRings([[[0, 0], [1, 0], [1, 1]]]).length, 0);
});
test('heights prefer mapped values', () => {
  assert.equal(buildingHeight({ height: '42.5' }, 100, 1), 42.5); assert.equal(buildingHeight({ 'building:levels': '5' }, 100, 1), 17);
});

const places = [1, 2, 3, 4].map((i) => ({ id: i, name: 'P' + i, node: i }));
const good = () => ({ title: 't', giver: 'g', intro: 'i', outro: 'o', steps: [1, 2, 3].map((p) => ({ placeId: p, objective: 'go', line: 'hi' })) });
test('missions with unknown, repeated or missing parts are rejected', () => {
  assert.ok(validMission(good(), places)); assert.ok(validMission(backupMission(places), places)); assert.equal(backupMission(places.slice(0, 2)), null);
  for (const f of [(m) => { m.steps[0].placeId = 99; }, (m) => { m.steps[1].placeId = 1; }, (m) => { m.steps.pop(); }, (m) => { m.intro = ''; }, (m) => { delete m.steps[0].objective; }]) { const m = good(); f(m); assert.equal(validMission(m, places), false); }
  assert.equal(validMission(null, places), false);
});
test('a mission pays per stop, can fail and be retried, and finishes', () => {
  const r = new MissionRun(good(), places); r.begin(100);
  assert.equal(r.tick(1, 50), null); assert.equal(r.tick(1, 5), 'arrived'); assert.ok(r.earned > 250);
  r.begin(0); assert.equal(r.tick(31, 50), 'failed'); assert.equal(r.i, 1); assert.equal(r.tick(1, 5), null);
  r.begin(0); assert.equal(r.tick(1, 5), 'arrived'); r.begin(0); assert.equal(r.tick(1, 5), 'complete'); assert.equal(r.target, null);
});
test('street furniture can tell road from pavement', () => {
  const on = onRoad([{ drivable: true, width: 8, pts: [[0, 0], [50, 0]] }, { drivable: false, width: 8, pts: [[0, 50], [50, 50]] }]);
  assert.ok(on(25, 3)); assert.equal(on(25, 6), false); assert.equal(on(25, 50), false);
});

test('mapped 3D parts join their building, and small parts keep its main block', () => {
  const shell = way(box(-20, -20, 20, 20), { building: 'mosque', height: '18' });
  const dome = way(box(-8, -8, 8, 8), { 'building:part': 'roof', 'roof:shape': 'dome', height: '42', min_height: '32', 'roof:colour': '#649FCD' });
  const w = parseWorld({ elements: [...ring(), shell, dome] }, 0, 0);
  assert.equal(w.parts.length, 1); assert.equal(w.parts[0].host.id, shell.id); assert.equal(w.parts[0].roofColour, '#649FCD');
  assert.deepEqual(w.parts[0].roof, { shape: 'dome', rise: 8 }); assert.equal(w.buildings[0].hidden, false); assert.equal(w.home.id, shell.id);
  const full = way(box(-20, -20, 20, 20), { 'building:part': 'yes', height: '9' });
  assert.equal(parseWorld({ elements: [...ring(), shell, full] }, 0, 0).buildings[0].hidden, true);
});
test('towers get a pointed cap, and bad colours are ignored', () => {
  assert.equal(roofOf({ 'building:part': 'tower' }, box(0, 0, 4, 4), 72, 23).shape, 'cone'); assert.equal(roofOf({ 'building:part': 'yes' }, box(0, 0, 4, 4), 72, 23).shape, 'flat');
  assert.equal(parseWorld({ elements: [...ring(), way(box(0, 0, 9, 9), { building: 'yes', 'building:colour': 'url(x)' })] }, 0, 0).buildings[0].colour, null);
});
test('a mosque mapped only as an outline gets a dome and minaret, but ruins do not', () => {
  const m = (x) => parseWorld({ elements: [...ring(), way(box(-10, -10, 10, 10), { building: 'mosque', ...x })] }, 0, 0).parts;
  assert.deepEqual(m().map((p) => p.roof.shape), ['dome', 'cone']); assert.equal(m({ ruins: 'yes' }).length, 0);
});
test('places of worship are signposted but never mission stops', () => {
  const w = parseWorld({ elements: [...ring(), way(box(60, 60, 70, 70), { building: 'mosque', amenity: 'place_of_worship', name: 'X', 'name:en': 'Y', wikidata: 'Q1' })] }, 0, 0), p = w.places.find((q) => q.name === 'Y');
  assert.equal(p.mission, false); assert.equal(p.landmark, true);
});

test('businesses pinned to a generic city point, closed or doubtful are left out', () => {
  const r = (o) => ({ name: 'A', group: 'shopping', type: 'shoe_store', lat: 1, lon: 1, confidence: 0.9, status: null, ...o });
  assert.equal(usable(Array.from({ length: 25 }, () => r())).length, 0);
  assert.deepEqual(usable([r(), r({ lat: 2, confidence: 0.4 }), r({ lat: 3, status: 'permanently_closed' })]).map((s) => s.lat), [1]);
});
test('only real storefront businesses get one', () => {
  assert.deepEqual([['restaurant', 'food_and_drink'], ['fashion_and_apparel_store', 'shopping'], ['bank_or_credit_union', 'services_and_business'], ['hardware_home_and_garden_store', 'shopping']].map((a) => frontKind(...a)), ['food', 'style', 'service', 'shop']);
  for (const a of [['embassy', 'community_and_government'], ['place_of_learning', 'education'], ['barrister', 'services_and_business'], ['atm', null], [null, null]]) assert.equal(frontKind(...a), null, a[0]);
});
test('the same shop from two lists appears once', () => {
  assert.ok(sameName('Hermès', 'Hermes Beirut')); assert.ok(!sameName('Bo', 'Bobs')); assert.ok(!sameName('Gap', 'Zara'));
  const m = mergeShops([{ name: 'Café Uno', type: 'cafe', x: 0, z: 0 }], [{ name: 'Cafe Uno', type: 'cafe', group: 'food_and_drink', lat: 0, lon: 0, confidence: 0.9 }, { name: 'Zara', type: 'fashion_and_apparel_store', group: 'shopping', lat: 0, lon: 0, confidence: 0.9 }], 0, 0);
  assert.deepEqual(m.map((s) => [s.name, s.source]), [['Café Uno', 'osm'], ['Zara', 'overture']]);
});
test('storefronts sit on outer walls facing the street and never overlap', () => {
  const w = parseWorld({ elements: [...ring(), road([[-60, 20], [60, 20]], [70, 71]), way(box(-10, -10, 10, 10), { building: 'yes', height: '12' })] }, 0, 0);
  const f = placeShops(w, Array.from({ length: 30 }, (_, i) => ({ name: 'S' + i, kind: 'shop', x: 0, z: 0 })));
  assert.ok(Math.abs(f[0].at.z - 10) < 0.01 && f[0].at.nz === 1); assert.equal(f.length, 12); // three per side, the rest find no wall
  assert.equal(new Set(f.map((s) => s.at.x.toFixed(1) + s.at.z.toFixed(1))).size, 12);
  for (const s of f) assert.ok(!inRing(s.at.x + s.at.nx, s.at.z + s.at.nz, w.buildings[0].pts));
});
test('places of worship never get shop signs', () => {
  const w = parseWorld({ elements: [...ring(), way(box(-10, -10, 10, 10), { building: 'mosque', height: '12' })] }, 0, 0);
  assert.equal(placeShops(w, [{ name: 'S', kind: 'shop', x: 0, z: 0 }]).length, 0);
});

test('a height seen in photos replaces a guessed height, but never a mapped one', () => {
  const guessed = way(box(-10, -10, 10, 10), { building: 'yes' }), mapped = way(box(20, -10, 40, 10), { building: 'yes', height: '9' }), other = way(box(-40, -10, -20, 10), { building: 'yes' });
  const osm = { elements: [...ring(), guessed, mapped, other] }, h = (w, e) => w.buildings.find((b) => b.id === e.id).h;
  const plain = parseWorld(osm, 0, 0, {}), seen = parseWorld(osm, 0, 0, { [guessed.id]: { height: 47 }, [mapped.id]: { height: 47 }, [other.id]: { style: 'derelict' } });
  assert.notEqual(h(plain, guessed), 47);
  assert.equal(h(seen, guessed), 47);
  assert.equal(h(seen, mapped), 9);
  assert.equal(h(seen, other), h(plain, other));
  assert.ok(seen.walls.segs.filter((s) => s.owner.id === guessed.id).every((s) => s.h === 47));
});

test('Beirut looks data is well formed', () => {
  const styles = ['solidere-stone', 'ottoman-old', 'concrete-balconies', 'modern-white', 'modern-glass', 'construction', 'derelict'];
  for (const [id, l] of Object.entries(LOOKS)) {
    assert.ok(styles.includes(l.style) && /^#[0-9a-f]{6}$/.test(l.colour) && l.floors > 0 && l.height >= 4 && l.height < 150 && typeof l.balconies === 'boolean', id);
    assert.ok(!EXTRA.lots.includes(+id), id);
  }
  for (const m of Object.values(MIX)) assert.ok(Math.abs(Object.values(m).reduce((a, b) => a + b, 0) - 1) < 1e-9 && Object.keys(m).every((k) => styles.includes(k)));
});
test('roads keep their bridge, layer and lane tags; tunnels are listed apart and never driven', () => {
  const w = parseWorld({ elements: [...ring(), way([[0, 0], [50, 0]], { highway: 'motorway', oneway: 'yes', lanes: '3', bridge: 'yes', layer: '1' }), way([[0, 9], [50, 9]], { highway: 'motorway', oneway: 'yes', lanes: '2' }), way([[0, 5], [50, 5]], { highway: 'primary', tunnel: 'yes', layer: '-1' })] }, 0, 0);
  const [a, b] = w.roads.filter((r) => r.kind === 'motorway');
  assert.deepEqual([a.bridge, a.layer, a.lanes, a.oneway], [true, 1, 3, true]); assert.ok(b.width < a.width && a.width <= 14); assert.equal(b.bridge, false);
  assert.equal(w.tunnels.length, 1); assert.equal(w.tunnels[0].layer, -1); assert.ok(!w.roads.some((r) => r.kind === 'primary'));
});

test('scenery beyond the map stays out of reach, off the sea and roads, and within budget', () => {
  const lat = 33.8953, lon = 35.506, kx = K * Math.cos(lat * Math.PI / 180), toLocal = (a, b) => [(b - lon) * kx, -(a - lat) * K];
  const road = { pts: [[500, 100], [1400, 100]], width: 12, drivable: true }, block = { pts: box(-20, -20, 20, 20).slice(0, 4), area: 1600, h: 15, minH: 0 };
  const plan = (n, la = lat) => planHorizon({ lat: la, lon, toLocal, roads: [road], areas: [], buildings: Array(n).fill(block) });
  const city = plan(600), village = plan(40, 48);
  for (const p of [city, village]) {
    assert.ok(p.boxes.length > 50 && p.boxes.length * 10 + p.trees.length * 80 < 58000, `${p.boxes.length} boxes, ${p.trees.length} trees`);
    for (const b of p.boxes) assert.ok(Math.hypot(b.x, b.z) > 580 && [b.x, b.z, b.h].every(Number.isFinite));
    assert.ok(p.boxes.every((b) => b.y > 0 || b.h < 1 || b.x < 600 || Math.abs(b.z - 100) > 6), 'the road runs on');
  }
  assert.ok(city.coast && !village.coast, 'sea only where it is known');
  assert.ok(city.boxes.filter((b) => b.z < -1250).length === 0, 'no blocks in the sea');
  assert.deepEqual(plan(600).boxes[7], city.boxes[7]);
});

test('walls that share a plane are separated or left out, and other walls stay put', () => {
  const b = (id, pts, h, kind = 'yes', minH = 0) => ({ id, pts, h, minH, kind, holes: [] }), sq = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const outline = b(1, sq(0, 0, 20, 10), 12), full = b(2, sq(0, 0, 8, 10), 20, 'part'), above = b(3, sq(12, 0, 20, 10), 25, 'part', 9), far = b(4, sq(50, 0, 60, 10), 9), touching = b(5, sq(60, 0, 70, 10), 9);
  separateWalls([outline, full, above, far, touching]);
  assert.deepEqual([...outline.bare], [3], 'the west wall is wholly behind the part');
  assert.deepEqual(outline.pts, sq(0, 0, 20, 10)); assert.ok(Math.abs(full.pts[0][0] + 0.04) < 1e-9 && Math.abs(full.pts[0][1] + 0.04) < 1e-9); assert.ok(above.pts[1][0] > 20.03);
  assert.deepEqual([far.pts, touching.pts, far.bare], [sq(50, 0, 60, 10), sq(60, 0, 70, 10), undefined], 'back to back walls face away and never flicker');
  const twin = [b(6, sq(0, 0, 9, 9), 10), b(7, sq(0, 0, 9, 9).reverse(), 10)]; separateWalls(twin); assert.equal(twin[0].bare.size, 4); assert.ok(twin[1].h > 10 && twin[1].h < 10.1);
});

test('map colours become believable paint', () => {
  assert.equal(colour('red'), '#9a4a35'); assert.equal(colour('Dark_Brown'), '#4a3426'); assert.equal(colour('light gray'), '#c3c2bd'); assert.equal(colour('cream'), '#e8dcc0');
  assert.equal(colour('#649FCD'), '#649FCD', 'ordinary colours are kept'); assert.equal(colour('#abc'), '#aabbcc'); for (const c of ['zebra', '', undefined, '#12', 'url(x)']) assert.equal(colour(c), null);
  const v = colour('#ff0000').match(/[0-9a-f]{2}/g).map((k) => parseInt(k, 16)); assert.ok(Math.max(...v) - Math.min(...v) <= 111); assert.equal(colour('#000000'), '#3a3a3a');
});

test('monuments and needle-thin pieces are marked as solid, houses are not', () => {
  const at = (x, tags, s = 4) => way(box(x, 0, x + s, s), tags), e = [at(0, { building: 'yes', historic: 'monument' }), at(20, { 'building:part': 'yes', height: '30', name: 'needle' }), at(40, { building: 'yes', height: '9' }, 10), at(60, { building: 'yes', man_made: 'obelisk' })];
  const w = parseWorld({ elements: [...ring(), ...e] }, 0, 0), all = [...w.buildings, ...w.parts]; assert.deepEqual(e.map((q) => all.find((b) => b.id === q.id).solid), [true, true, false, true]);
});
