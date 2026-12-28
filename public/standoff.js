// The street standoff: a crowd and the security forces contest one street, and the player joins either side.
// It is a contest over ground. People who lose their nerve fall back and return; people who are hit fall down, without blood.
import * as THREE from 'three';
import { animatePerson } from './actors.js';
import { clamp, damp, wrap } from './play.js';
import { END, LENGTH, GAP, MATCH, frontSpeed, moveFront, winner, slot, harm, GOALS, nextGoal, LINES, ANTHEM, anthem, voice, shouter, loudness } from './standoff-rules.js';
import { streetFor } from './places/index.js';
import { Jam } from './jam.js';
import { Trip } from './traveller.js';
import { LITE } from './device.js';
import { AirportRoad } from './places/airport.js';
import { dress, setMask, makeShield, makeBottle, makeCanister, makeFlag, makeBarricade, makeArmour, makeRocket, makePointer, Billows, blow } from './standoff-models.js';

const COLOURS = [[1, 0.12, 0.08], [1, 0.7, 0.15], [0.2, 1, 0.3], [0.3, 0.5, 1], [1, 0.25, 0.8]];
const CROWD = 40, FORCES = 22, G = 9.8, pick = (a) => a[Math.floor(Math.random() * a.length)], R = (a) => (Math.random() - 0.5) * a;
/** What each side carries: [most, seconds to get one more]. */
const KIT = { protest: { throw: [3, 6], build: [3, 14], rocket: [4, 9] }, forces: { throw: [4, 6], build: [1, 1.1] }, driver: {} };

export class Standoff {
  constructor(g) {
    this.g = g; this.at = streetFor(g.world, g.road, g.world.place); this.live = false; this.side = null; if (!this.at) return;
    const { x, z, h, half } = this.at; this.half = Math.min(half, 11); this.sx = Math.sin(h); this.cz = Math.cos(h); this.h = h; this.o = { x, z };
    this.fx = new Billows(g.scene); this.agents = []; this.shots = []; this.clouds = []; this.fires = []; this.rows = []; this.armour = [];
    for (const c of [...g.cars]) g.removeCar(c); for (const p of [...g.peds]) g.crowd.drop(p); g.crowd.step = () => {}; for (const c of g.cards) c.m.visible = false;
    if (g.garage) { g.garage.m.visible = g.garage.sign.visible = false; g.garage = null; } g.homeSign.visible = false; g.homeSign.material.opacity = 0;
    for (let i = 0; i < CROWD; i++) { const white = i % 10 < 7, masked = i % 3 === 0, a = this.add('protest', dress(white ? 'overall' : 'plain', { masked }), masked, slot(i, this.half, 1.15)); if (i % 5 === 1) { a.flag = makeFlag('yellow'); a.p.rig.mesh.add(a.flag); a.flag.position.set(-0.24, 1.18, 0.3); a.flag.rotation.set(0.22, -0.5, 0.1); } }
    for (let i = 0; i < FORCES; i++) { const riot = i < 14, a = this.add('forces', dress(riot ? 'riot' : 'army', { masked: i % 2 === 0 }), true, slot(i, this.half - 1, 1.2)); if (riot && i < 12) { a.shield = makeShield(); a.p.rig.mesh.add(a.shield); a.shield.position.set(0.12, 1.02, 0.52); } }
    for (const [kind, u] of [['carrier', -4.2], ['tank', 4.6]]) { const m = makeArmour(kind); g.scene.add(m.root); const c = { m, color: 0, x: 0, z: 0, h: h + Math.PI, vx: 0, vz: 0, f: 0, lat: 0, steer: 0, acc: 0, door: 0, mode: 'armour', stuck: 0, u: Math.min(Math.abs(u), this.half - 2.4) * Math.sign(u), burn: 0, top: kind === 'tank' ? 10 : 13 }; g.cars.push(c); this.armour.push(c); }
    this.looks = { protest: dress('overall', { player: true }), forces: dress('army', { player: true }) }; for (const p of Object.values(this.looks)) { g.scene.add(p.root); p.root.position.set(x, 0, z); }
    this.shield = makeShield(); this.looks.forces.rig.mesh.add(this.shield); this.shield.position.set(0.14, 1.02, 0.52);
    this.bottle = makeBottle(); this.looks.protest.rig.mesh.add(this.bottle);
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.95, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffa234, transparent: true, opacity: 0.85, depthWrite: false })); this.ring.renderOrder = 14; g.scene.add(this.ring);
    this.pointer = makePointer(); this.pointer.visible = false; g.scene.add(this.pointer);
    this.cans = Array.from({ length: 24 }, (_, i) => { const kind = i % 3 ? i % 3 === 1 ? 'molotov' : 'spark' : 'gas', m = { gas: makeCanister, molotov: makeBottle, spark: makeRocket }[kind](); m.userData.kind = kind; m.visible = false; m.castShadow = true; g.scene.add(m); return m; });
    this.patrol = (LITE ? [[95, 1], [104, -1]] : [[95, 1], [104, -1], [112, 1], [119, -1]]).map(([s, k]) => ({ s, u: k * (Math.min(this.half, this.at.kerb ?? 99) - 1.4), turn: -0.32 * k })).filter((p) => [-2, 0, 2].every((d) => { const q = this.world(p.s + d, p.u); return g.road(q.x, q.z) && !g.world.walls.resolve(q.x, q.z, 0.6).hit; })).map((p) => Object.assign(g.addCar(0, 0, 0, 0, 'parked', true), { spot: p })); // police cars at the kerb behind the forces, lights on
    this.jam = new Jam(this); this.looks.driver = this.jam.look; if (!this.looks.driver) delete this.looks.driver;
    this.extra = g.world.place?.id === 'airport' ? new AirportRoad(this) : null;
    this.trip = this.extra && this.looks.driver ? new Trip(this) : null; if (this.trip) this.looks.landed = this.looks.flight = this.looks.driver;
    g.audio.load(Object.values(LINES).flat().map(voice));
    this.reset(); const a = this.world(this.front - 9, 2); Object.assign(g.me, { x: a.x, z: a.z, h, gx: undefined }); g.yaw = h; for (let i = 0; i < 90; i++) this.step(1 / 30); this.reset(true); // smoke and people are in place when the curtain rises
  }
  /** Along and across the street to map position, and back. */
  world(s, u) { const k = s - LENGTH / 2; return { x: this.o.x + this.sx * k + this.cz * u, z: this.o.z + this.cz * k - this.sx * u }; }
  street(x, z) { const dx = x - this.o.x, dz = z - this.o.z; return { s: dx * this.sx + dz * this.cz + LENGTH / 2, u: dx * this.cz - dz * this.sx }; }
  add(side, p, masked, at) { const a = { side, p, masked, at, nerve: 1, out: 0, x: 0, z: 0, h: 0, speed: 0, moved: 0, act: 0, wander: Math.random() * 9, pace: 0.9 + Math.random() * 0.25, slow: side === 'protest' && Math.random() < 0.5 }; this.g.scene.add(p.root); this.agents.push(a); return a; }

  reset(keep) {
    const g = this.g; this.front = END / 2; this.left = MATCH; this.drift = 0; this.over = null; this.free = false; this.push = 0; this.nerve = 1; this.mask = false; this.filter = 1; this.busy = null; this.rescue = null; this.tally = {}; this.goal = null; this.barrage = 0; this.g.me.down = null; for (const s of this.shots) if (s.m) s.m.visible = false; for (const c of this.clouds) if (c.m) c.m.visible = false;
    this.stock = { protest: { throw: 3, build: 3, rocket: 4 }, forces: { throw: 4, build: 1 }, driver: { throw: 0, build: 0, rocket: 0 } }; this.stock.landed = this.stock.flight = this.stock.driver; this.jam?.reset(); this.trip?.reset(); this.wait = { crowd: 3, forces: 5, shout: { t: 0, me: 1.2, protest: 6, forces: 8 }, armour: this.side === 'forces' ? 60 : 22 }; for (const r of this.rows) for (const b of r.items) g.scene.remove(b.m);
    this.rows = []; this.shots = []; this.clouds = []; if (!keep) this.fires = []; this.fires = [];
    this.buildRow(this.front - 1.5, ['tyres', 'barrel', 'tyres', 'mound', 'barrel', 'tyres', 'tyres']); this.buildRow(this.front - 27, ['barrel', 'tyres', 'mound', 'tyres', 'barrel']); if (keep) return;
    for (const a of this.agents) { const t = this.post(a), q = this.world(t.s, t.u); a.p.root.rotation.x = 0; if (a.flag) a.flag.visible = true; Object.assign(a, { down: null, throwing: null, x: q.x, z: q.z, h: a.side === 'protest' ? this.h : this.h + Math.PI, nerve: 1, out: 0, act: 0, speed: 0 }); }
    for (const c of this.armour) { const q = this.world(this.front + GAP + 11, c.u); Object.assign(c, { x: q.x, z: q.z, h: wrap(this.h + Math.PI), vx: 0, vz: 0, f: 0, burn: 0, hitOnce: false, gx: undefined, gy: undefined, mode: 'armour' }); g.placeCar(c); }
    for (const c of this.patrol) { const q = this.world(c.spot.s, c.spot.u); Object.assign(c, { x: q.x, z: q.z, h: wrap(this.h + Math.PI + c.spot.turn), vx: 0, vz: 0, f: 0, gx: undefined, gy: undefined, mode: 'parked' }); g.placeCar(c); }
  }
  buildRow(s, kinds) { const n = kinds.length; kinds.forEach((k, i) => this.place(k, s + R(0.8), ((i + 0.5) / n * 2 - 1) * (this.half - 0.4), k === 'tyres')); }
  place(kind, s, u, burning) {
    const g = this.g, m = makeBarricade(kind), q = this.world(s, u); m.position.set(q.x, g.y(q.x, q.z), q.z); m.rotation.y = kind === 'barrel' ? this.h + Math.PI + R(0.6) : this.h + R(0.5); g.scene.add(m);
    let row = this.rows.find((r) => Math.abs(r.s - s) < 3); if (!row) this.rows.push(row = { s, items: [], full: 0, work: 0 }); const b = { kind, m, x: q.x, z: q.z, s, u, fire: burning ? 75 + Math.random() * 60 : 0 }; row.items.push(b); row.full = Math.max(row.full, row.items.length); return b;
  }
  /** A barricade is swept aside: it slides off and the row may stop holding. */
  clear(row, b, by) { row.items = row.items.filter((q) => q !== b); this.g.fx.dust(b.x, this.g.y(b.x, b.z), b.z, 10); this.g.audio.thud(by === 'armour' ? 8 : 4); this.loose ||= []; this.loose.push({ m: b.m, t: 1.6, vx: -this.sx * 2.4 + R(2), vz: -this.cz * 2.4 + R(2) }); if (!row.items.length) this.rows = this.rows.filter((r) => r !== row); }
  holding() { return this.rows.filter((r) => r.items.length > r.full * 0.45); }
  /** How much of the street the crowd holds, 0 to 1. */
  get share() { return this.front / END; }
  /** How far the stuck driver has come, 0 to 1. */
  get progress() { if (this.trip?.on) return this.trip.progress; const a = this.jam.ride?.home, from = a ? this.street(a.x, a.z).s : 0, to = Math.max(LENGTH, this.front + GAP + 26) + 8; return clamp((this.street(this.g.me.x, this.g.me.z).s - from) / (to - from), 0, 1); }
  get blocks() { return this.rows.flatMap((r) => r.items); }

  /** The player picks a side. */
  begin(side) {
    const g = this.g, me = g.me; this.side = side; g.audio.bandStop(); if (g.car) { g.car.mode = 'armour'; g.car = null; g.ui.car(false); } this.reset(); for (const c of this.armour) c.cop = side !== 'forces'; // protesters find them locked
    if (me.root.parent) me.root.parent.remove(me.root); const p = this.looks[side]; for (const k in this.looks) this.looks[k].root.visible = k === side; g.scene.add(p.root); p.root.scale.setScalar(1); Object.assign(me, { root: p.root, rig: p.rig, wear: p.wear, state: 'foot' }); setMask(p, false);
    this.looks[side].root.visible = true; this.live = true; if (side !== 'driver') { this.jam.seat(false); g.ui.car(false); } this.home(); p.root.rotation.x = 0; this.goal = nextGoal(side, this.tally);
  }
  /** After the result, the player may stay: no clock and no goals, but the street goes on. */
  carryOn() { if (this.live && this.over) this.free = true; return this.free; }
  /** Someone who belongs to neither side: the stuck driver, or a traveller. */
  get civil() { return this.side === 'driver' || !!this.trip?.on; }
  pace(want) { return this.live && this.trip?.on ? this.trip.pace(want) : want; }
  home() { if (this.trip?.on) return this.trip.begin(); if (this.side === 'driver') { this.nerve = 1; this.g.me.down = null; this.jam.reset(); return this.jam.seat(true); } const g = this.g, own = this.side === 'protest', q = this.world(own ? this.front - 8 : this.front + GAP + 2, 0); Object.assign(g.me, { x: q.x, z: q.z, y: 0, vy: 0, speed: 0, state: 'foot', h: own ? this.h : this.h + Math.PI, gx: undefined, gy: undefined }); g.yaw = wrap(own ? this.h + (g.world.place?.street?.look || 0) : this.h + Math.PI); g.pitch = 0.16; g.focus = null; this.nerve = 1; g.me.down = null; g.me.root.rotation.x = 0; }
  post(a) { return a.side === 'protest' ? { s: this.front - 3.2 - a.at.d, u: a.at.u } : { s: this.front + GAP + a.at.d, u: a.at.u }; }

  // ---------- what the player can do ----------
  /** Returns true when the key belonged to the standoff. */
  press(code) {
    if (!this.live || this.g.me.down) return true; if (this.trip?.on) return this.trip.press(code); if (this.side === 'driver') { if (code === 'KeyH') this.jam.honk(); else if (code === 'KeyF') this.jam.yell(); return !['KeyE', 'KeyQ', 'KeyM', 'Space'].includes(code); }
    const f = { KeyF: 'throwIt', KeyR: 'build', KeyG: 'swapMask', KeyQ: 'rockets' }[code]; if (f) { this[f](); return true; }
    if (code === 'KeyE' && this.side === 'protest') { this.throwBack(); return true; } return ['KeyT', 'KeyQ', 'Digit1', 'Digit2'].includes(code);
  }
  swapMask() { if (!this.mask && this.filter < 0.15) return this.g.ui.toast('Your mask needs a moment to fill with air'); this.mask = !this.mask; setMask(this.g.me, this.mask); this.g.audio.click(); }
  /** How many of each thing the player can carry. */
  get full() { return KIT[this.side]; }
  use(what, none) { const s = this.stock[this.side]; if (s[what] < 1) { if (none) this.g.ui.toast(none); return false; } s[what] -= 1; return true; }
  aim() { const g = this.g, far = clamp(25 - g.pitch * 26, 7, 32), own = g.me.state === 'car' ? 3.4 : 0, y = g.yaw; return { x: g.me.x + Math.sin(y) * (far + own), z: g.me.z + Math.cos(y) * (far + own) }; }
  throwIt() {
    const g = this.g, me = g.me; if (me.state === 'entering' || me.state === 'exiting' || this.busy) return; const own = this.side === 'protest'; if (!this.use('throw', own ? 'More bottles are on the way' : 'Reloading')) return;
    const t = this.aim(); if (me.state === 'car') { this.launch('gas', me, t, 2.6, true); return; } me.h = g.yaw; this.busy = { t: 0, long: own ? 0.55 : 0.3, fire: () => this.launch(own ? 'molotov' : 'gas', me, t, 1.75, true) };
  }
  build() {
    const g = this.g, me = g.me, fx = Math.sin(me.h), fz = Math.cos(me.h); if (me.state !== 'foot' || this.busy) return;
    if (this.side === 'protest') {
      const q = this.street(me.x + fx * 1.9, me.z + fz * 1.9); if (Math.abs(q.u) > this.half + 1) return g.ui.toast('Place the tires on the road'); if (this.blocks.some((b) => Math.hypot(b.s - q.s, b.u - q.u) < 1.5)) return g.ui.toast('Something is already there'); if (q.s > this.front + 5) return g.ui.toast('Too close to the soldiers. Step back a little');
      if (this.use('build', 'More tires are on the way')) { this.mark('build'); this.place('tyres', q.s, q.u, true); this.busy = { t: 0, long: 0.7, low: true }; g.audio.thud(4); } return;
    }
    if (!this.use('build')) return; this.busy = { t: 0, long: 0.45, shove: true }; g.audio.thud(3);
    for (const a of this.agents) { const dx = a.x - me.x, dz = a.z - me.z, d = Math.hypot(dx, dz); if (a.side === 'protest' && d < 3.4 && dx * fx + dz * fz > d * 0.4) { if (a.down) continue; g.knock(a, fx * 7, fz * 7, 4 + Math.random() * 2); this.shake(a, 0.4); } }
    for (const r of this.rows) for (const b of r.items) if (Math.hypot(b.x - me.x - fx, b.z - me.z - fz) < 2) { b.hits = (b.hits || 0) + 1; b.m.rotation.z = R(0.12); if (b.hits >= 3) this.clear(r, b); return; }
  }
  /** Three fireworks in a row, straight at whatever the player looks at. Looking up sends them into the sky. */
  rockets() { const g = this.g, me = g.me; if (this.side !== 'protest' || me.state !== 'foot' || this.busy) return; if (!this.use('rocket', 'More fireworks are on the way')) return; this.mark('rocket'); me.h = g.yaw; this.barrage = 3; this.next = 0; this.busy = { t: 0, long: 0.8 }; }
  shootRocket(from, yaw, rise, mine) { const v = 30, c = pick(COLOURS), h = Math.cos(rise) * v; this.shots.push({ kind: 'spark', c, mine, by: from, fuse: rise > 0.25 ? 0.9 + Math.random() * 0.3 : 2.2, m: this.cans.find((q) => !q.visible && q.userData.kind === 'spark'), x: from.x + Math.sin(yaw) * 0.6, y: this.g.y(from.x, from.z) + 1.6, z: from.z + Math.cos(yaw) * 0.6, vx: Math.sin(yaw) * h, vz: Math.cos(yaw) * h, vy: Math.sin(rise) * v, t: 0 }); const s = this.shots.at(-1); if (s.m) s.m.visible = true; this.whistle(from); }
  whistle(at) { const a = this.g.audio, d = Math.hypot(at.x - this.g.me.x, at.z - this.g.me.z); if (a.ctx && d < 70) { a.hiss('highpass', 2600, 0.7, 0, 0.45, 0.25 / (1 + d / 12)); a.tone(1500, 0, 0.5, 'sine', 0.05 / (1 + d / 12), undefined, 2900); } }
  /** Counts towards the player's goals. */
  mark(id, n = 1) {
    if (!this.live || this.over) return; const list = GOALS[this.side], q = list.find((x) => x.id === id); if (!q || (this.tally[id] || 0) >= q.need) return; this.tally[id] = (this.tally[id] || 0) + n; if (this.tally[id] < q.need) return;
    this.goal = nextGoal(this.side, this.tally); if (id === 'front') return; this.g.audio.chime(); this.g.ui.toast(this.civil ? q.done : `${q.done}. Your side feels stronger`); if (!this.civil) for (const a of this.agents) if (a.side === this.side) a.nerve = 1; else this.shake(a, 0.08);
  }
  /** Where the arrow points for the current goal. */
  target() {
    const g = this.g, q = this.goal, near = (list) => list.slice().sort((a, b) => Math.hypot(a.x - g.me.x, a.z - g.me.z) - Math.hypot(b.x - g.me.x, b.z - g.me.z))[0]; if (!q || g.me.state === 'entering') return null; if (this.trip?.on) return this.trip.target(); const up = (o, y) => o && { x: o.x, z: o.z, y }; if (this.side === 'driver') return q.id === 'crowd' ? up(this.world(this.front - 14, 0), 3.4) : q.id === 'front' ? up(this.world(LENGTH + 10, 0), 4) : null;
    if (q.id === 'burn') return up(near(this.armour.filter((c) => !c.hitOnce)), 3.6); if (q.id === 'drive') return up(near(this.armour), 3.6); if (q.id === 'clear') return up(near(this.blocks), 2.4); if (q.id === 'build') return up(this.world(this.front - 4, 0), 1.6); if (q.id === 'front') return up(this.world(this.side === 'protest' ? this.front + GAP : this.front, 0), 3.2); return up(this.world(q.id === 'gas' ? this.front - 5 : this.front + GAP + 2, 0), 3.4);
  }
  throwBack() { const g = this.g, c = this.clouds.find((q) => Math.hypot(q.x - g.me.x, q.z - g.me.z) < 2.6); if (!c) return g.ui.toast(this.clouds.length ? 'Get closer to the gas' : 'There is no gas to throw back'); c.t = 0; const t = this.world(this.front + GAP + 3, R(8)); g.me.h = this.h; this.busy = { t: 0, long: 0.5, fire: () => this.launch('gas', g.me, t, 1.7, true) }; }
  launch(kind, from, to, y0 = 1.7, mine = false) {
    const g = this.g, dx = to.x - from.x, dz = to.z - from.z, d = Math.hypot(dx, dz) || 1, T = clamp(d / 15, 0.55, 2.4), m = this.cans.find((q) => !q.visible && q.userData.kind === kind); if (m) m.visible = true;
    this.shots.push({ kind, m, mine, x: from.x, y: g.y(from.x, from.z) + y0, z: from.z, vx: dx / T, vz: dz / T, vy: (g.y(to.x, to.z) - g.y(from.x, from.z) - y0) / T + G * T / 2, t: 0 });
    if (kind === 'gas') { this.noise(from, 'lowpass', 420, 0.12, 0.5); this.fx.add(from.x, g.y(from.x, from.z) + y0, from.z, { r: 0.6, g: 0.6, b: 0.6, t: 0.7, size: 0.4, grow: 2.5, a: 0.5 }); }
  }
  noise(at, type, f, len, v) { const a = this.g.audio; if (!a.ctx) return; const d = Math.hypot(at.x - this.g.me.x, at.z - this.g.me.z); if (d < 80) a.hiss(type, f, 0.7, 0, len, v / (1 + d / 9)); }
  shake(a, by) { a.nerve = Math.max(0, a.nerve - by); }

  // ---------- each frame ----------
  land(s) {
    const g = this.g, y = g.y(s.x, s.z), q = this.street(s.x, s.z);
    if (s.kind === 'molotov') {
      for (const a of this.agents) if (a.side === 'forces' && !a.down && Math.hypot(a.x - s.x, a.z - s.z) < 1.3) g.knock(a, a.x - s.x + this.sx, a.z - s.z + this.cz, 5 + Math.random() * 3);
      this.noise(s, 'highpass', 3200, 0.3, 0.7); this.noise(s, 'lowpass', 500, 0.6, 0.6); this.fires.push({ x: s.x, z: s.z, t: 8, r: 2.1 }); for (let i = 0; i < 9; i++) this.fx.add(s.x + R(2), y + 0.3, s.z + R(2), { heat: 1, t: 0.5 + Math.random() * 0.4, vy: 1.6, size: 1.6, grow: 0.5, a: 1 });
      for (const a of this.agents) if (a.side === 'forces' && Math.hypot(a.x - s.x, a.z - s.z) < 5) this.shake(a, 0.3); // heat and noise make them give ground
      for (const c of this.armour) if (Math.hypot(c.x - s.x, c.z - s.z) < 3.6) { c.burn = 9; if (s.mine && !c.hitOnce) { c.hitOnce = true; this.mark('burn'); } if (c === g.car) { this.hurt(0.3); g.ui.toast('Your vehicle is on fire. Back out'); } }
      for (const b of this.blocks) if (b.kind === 'tyres' && Math.hypot(b.x - s.x, b.z - s.z) < 2.6) b.fire = 90;
    } else if (s.kind === 'gas') { if (s.mine && this.side === 'forces' && q.s < this.front + 6) this.mark('gas'); this.noise(s, 'bandpass', 1800, 1.2, 0.35); this.clouds.push({ x: s.x, z: s.z, t: 13, r: 1.5, m: s.m }); if (s.m) { s.m.position.y = y + 0.05; s.m.rotation.set(0, R(6), Math.PI / 2); s.m = null; } }
    else {
      this.fx.burst(s.x, Math.max(s.y, y + 0.5), s.z, s.c); this.noise(s, 'lowpass', 700, 0.3, 0.9); this.noise(s, 'highpass', 2400, 0.7, 0.35); if (s.y < y + 4) { // low enough to hit people
        for (const a of this.agents) { const d = Math.hypot(a.x - s.x, a.z - s.z); if (a.side !== 'forces' || a.down || d > 4) continue; this.shake(a, s.mine ? 0.1 : 0.05); if (d < 1.4 && s.mine) g.knock(a, s.vx || a.x - s.x, s.vz || a.z - s.z, 5 + Math.random() * 3); } if (this.side === 'forces' && g.me.state === 'foot' && Math.hypot(g.me.x - s.x, g.me.z - s.z) < 2.5) this.hurt(0.18); }
    }
    if (s.m) s.m.visible = false; if (q.s > this.front + GAP - 4 && s.mine && s.kind === 'molotov') this.push = 1;
  }
  stepShots(dt) {
    this.shots = this.shots.filter((s) => {
      s.t += dt; s.vy -= (s.kind === 'spark' ? 1.5 : G) * dt; const x = s.x, z = s.z; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; if (this.g.world.walls.cast(x, z, s.x, s.z, s.y) < 1) { s.x = x; s.z = z; s.vx = s.vz = 0; }
      if (s.m) { s.m.position.set(s.x, s.y, s.z); if (s.kind === 'spark') s.m.rotation.set(Math.PI / 2 - Math.asin(clamp(s.vy / 30, -1, 1)), Math.atan2(s.vx, s.vz), 0, 'YXZ'); else s.m.rotation.set(s.t * 9, 0, s.t * 5); } if (s.kind === 'molotov') this.fx.add(s.x, s.y + 0.1, s.z, { heat: 1, t: 0.22, vy: 0.3, size: 0.42, grow: 0, a: 1 }); else if (s.kind === 'spark') { const [r, g, b] = s.c; this.fx.add(s.x, s.y, s.z, { heat: 2, r, g, b, t: 0.12, vy: 0, size: 0.9, grow: -0.3, a: 1 }); for (let i = 0; i < 3; i++) this.fx.add(s.x - s.vx * dt * i / 3, s.y - s.vy * dt * i / 3, s.z - s.vz * dt * i / 3, { heat: 2, r: 1, g: 0.65, b: 0.25, t: 0.25 + Math.random() * 0.35, vx: R(1.5), vy: R(1.5), vz: R(1.5), size: 0.24, grow: -0.6, a: 0.9, fall: 3 }); } else if (Math.random() < dt * 30) this.fx.add(s.x, s.y, s.z, { r: 0.7, g: 0.7, b: 0.7, t: 0.8, vy: 0.1, size: 0.25, grow: 2, a: 0.35 });
      const hit = s.kind === 'spark' && s.t > 0.12 && (s.t > s.fuse || !s.vx && !s.vz || (s.y < this.g.y(s.x, s.z) + 2.4 && (this.agents.some((a) => a.side === 'forces' && !a.down && Math.hypot(a.x - s.x, a.z - s.z) < 0.8) || this.armour.some((c) => Math.hypot(c.x - s.x, c.z - s.z) < 2.4))));
      if (!hit && s.y > this.g.y(s.x, s.z) + 0.05 && s.t < 6) return true; this.land(s); return false;
    });
  }
  /** Runs someone over: they stay on the ground until carried off, and those beside them flinch. */
  runOver(a, c) { this.g.knock(a, c.vx, c.vz, 24 + Math.random() * 8); a.carried = true; a.throwing = null; for (const o of this.agents) if (o !== a && o.side === a.side && Math.hypot(o.x - a.x, o.z - a.z) < 5) this.shake(o, 0.2); }
  /** The player's own nerve. At zero they are helped back to their own line. */
  hurt(n) { if (this.civil) { this.nerve -= n * 0.5; return; } if (!this.live || (this.over && !this.free) || this.g.dark || this.rescue) return; this.nerve -= n; if (this.nerve > 0) return; this.nerve = 0; const g = this.g, own = this.side; g.audio.fail(); if (g.me.state === 'foot' && !g.me.down) { g.knock(g.me, -Math.sin(g.me.h) * 3, -Math.cos(g.me.h) * 3, 9); } for (const a of this.agents) if (a.side === own) this.shake(a, 0.1); g.ui.toast(own === 'protest' ? 'Friends pull you back' : 'Your unit pulls you back'); this.rescue = { t: g.me.down ? 1.5 : 0, fn: () => { if (g.car) { g.car.mode = 'armour'; g.car.vx = g.car.vz = 0; g.car = null; g.scene.add(g.me.root); g.me.root.scale.setScalar(1); g.ui.car(false); } this.home(); } }; }
  stepMe(dt) {
    if (this.civil) { this.ring.visible = this.bottle.visible = false; const me = this.g.me; if (me.down) this.lieDown(me, dt); return; }
    if (this.rescue && (this.rescue.t -= dt) <= 0) { this.g.blink(this.rescue.fn); this.rescue = null; }
    const g = this.g, me = g.me, foot = me.state === 'foot', s = this.stock[this.side], kit = KIT[this.side]; for (const k in kit) s[k] = Math.min(kit[k][0], s[k] + dt / kit[k][1]);
    this.filter = clamp(this.filter + (this.mask ? -dt / 45 : dt / 25), 0, 1); if (this.mask && !this.filter) { this.swapMask(); g.ui.toast('Your mask is out of air. Get out of the gas'); }
    if (foot && !me.down && this.side === 'protest') for (const c of this.armour) if (g.struck(me, c, 1.8)) { g.knock(me, c.vx * 1.6, c.vz * 1.6, 9); this.busy = null; this.hurt(1); g.ui.toast('A vehicle knocked you down'); break; }
    if (me.down) { this.bottle.visible = this.ring.visible = false; return this.lieDown(me, dt); }
    if (this.barrage && (this.next -= dt) <= 0) { this.next = 0.22; this.barrage--; const p = g.pitch, far = clamp(50 - p * 90, 9, 60); this.shootRocket(me, g.yaw + R(0.05), p < 0.02 ? 0.3 + (0.02 - p) * 2.4 : Math.atan2(-0.5, far) + 0.03, true); }
    let hit = 0; this.inGas = false; if (foot) { for (const c of this.clouds) if (Math.hypot(c.x - me.x, c.z - me.z) < c.r) { this.inGas = true; hit += harm('gas', this.mask) * 0.4; } for (const f of this.fires) if (Math.hypot(f.x - me.x, f.z - me.z) < f.r) hit += harm('fire') * 0.7; }
    if (foot) { const them = this.agents.filter((a) => a.side !== this.side && !a.out && !a.down && Math.hypot(a.x - me.x, a.z - me.z) < 3).length; hit += Math.min(3, them) * 0.09; }
    if (this.inGas && !this.mask && g.t > (this.cough || 0)) { this.cough = g.t + 1.3; g.audio.hiss?.('bandpass', 500, 1, 0, 0.18, 0.3); if (!this.told) { this.told = true; g.ui.toast('Tear gas. Press G for your mask'); } }
    if (hit) this.hurt(hit * dt); else this.nerve = Math.min(1, this.nerve + dt * 0.09);
    if (this.busy) { const b = this.busy; b.t += dt; if (b.fire && b.t > b.long * 0.6) { b.fire(); b.fire = null; } if (b.t > b.long) this.busy = null; }
    const throwing = this.busy && !this.busy.low && !this.busy.shove, ready = foot && s.throw >= 1 && this.side === 'protest'; this.bottle.visible = ready && !(throwing && !this.busy.fire); if (this.bottle.visible) this.bottle.position.set(...(throwing ? [-0.3, 1.78, -0.12] : [-0.3, 0.98, 0.24]));
    this.ring.visible = this.live && s.throw >= 1 && (foot || me.state === 'car'); if (this.ring.visible) { const t = this.aim(); this.ring.position.set(t.x, g.y(t.x, t.z) + 0.08, t.z); }
    for (const b of this.blocks) this.around(me, b, 0.95);
  }
  lieDown(me, dt) { const d = me.down; this.g.stepDown(me, 0); d.age += dt; d.t -= dt; const k = Math.exp(-3.2 * dt); me.x += d.vx * dt; me.z += d.vz * dt; d.vx *= k; d.vz *= k; }
  /** How the player's arms are held, for the walker's animation. */
  hold() { if (this.trip?.on) return this.trip.hold(); const b = this.busy; if (!b) return this.side === 'protest' && this.stock.protest.throw >= 1 ? { r: [-0.3, 0.92, 0.22] } : this.side === 'forces' ? { l: [0.13, 1.05, 0.44] } : null; if (b.low) return { r: [-0.15, 0.6, 0.45], l: [0.15, 0.6, 0.45] }; if (b.shove) return { r: [-0.16, 1.3, 0.55], l: [0.16, 1.3, 0.55] }; return { r: b.t < b.long * 0.55 ? [-0.3, 1.72, -0.12] : [-0.2, 1.45, 0.5], ...(this.side === 'forces' && { l: [0.13, 1.05, 0.44] }) }; }
  around(o, b, r) { const dx = o.x - b.x, dz = o.z - b.z, d = Math.hypot(dx, dz); if (d < r && d > 1e-3) { o.x += dx / d * (r - d); o.z += dz / d * (r - d); } }

  stepAgent(a, dt) {
    const g = this.g, own = a.side === 'protest'; if (a.down) { a.p.root.visible = true; if (a.flag) a.flag.visible = false; if (a.shield) a.shield.visible = false; if (!g.stepDown(a, dt)) return; if (a.flag) a.flag.visible = true; if (a.shield) a.shield.visible = true; if (a.carried) { a.carried = false; const q = this.world(clamp(this.front + (own ? -34 : GAP + 26), -14, LENGTH + 16), a.at.u); a.x = q.x; a.z = q.z; a.nerve = 0.6; } return; } // someone fresh joins at the back
    for (const c of this.armour) if ((own || c === g.car) && g.struck(a, c, 2)) return this.runOver(a, c);
    let gas = false, hot = null; for (const c of this.clouds) if (Math.hypot(c.x - a.x, c.z - a.z) < c.r) { gas = true; this.shake(a, harm('gas', a.masked) * dt); } for (const f of this.fires) if (Math.hypot(f.x - a.x, f.z - a.z) < f.r + 0.7) { hot = f; this.shake(a, harm('fire') * dt); }
    if (!gas && !hot) a.nerve = Math.min(1, a.nerve + dt * (a.out ? 0.09 : 0.03)); if (!a.out && a.nerve < 0.15) a.out = 1; else if (a.out && a.nerve > 0.8) a.out = 0;
    const t = this.post(a); a.wander += dt * 0.35; let s = t.s, u = t.u + Math.sin(a.wander) * 0.5; if (a.out) s += own ? -20 : 14; s = clamp(s, -14, LENGTH + 16); const q = this.world(s, u); let dx = q.x - a.x, dz = q.z - a.z; const d = Math.hypot(dx, dz);
    let want = d < 0.45 ? 0 : a.out || (gas && !a.masked) ? 4.6 : clamp(d * 0.9, 0.8, 3.4) * a.pace; if (gas && !a.masked && !a.out) { dx -= this.sx * 9; dz -= this.cz * 9; } if (hot) { dx = a.x - hot.x; dz = a.z - hot.z; want = 4.5; }
    for (const c of this.armour) { const v = Math.hypot(c.vx, c.vz); if (v < 1 || !(own || c === g.car)) continue; const rx = a.x - c.x, rz = a.z - c.z, along = (rx * c.vx + rz * c.vz) / v, side = (rx * c.vz - rz * c.vx) / v; if (along > -3 && along < (a.slow && c === g.car ? 3.2 : 5 + v * 1.6) && Math.abs(side) < 2.9) { const k = Math.sign(side) || 1; dx = c.vz * k; dz = -c.vx * k; want = 6.5; } } // everyone gets out of the way in time
    const room = this.trip?.on ? this.trip.dodge(a) : this.jam.dodge(a, dt); if (room) { [dx, dz] = room; want = dx || dz ? 3.4 : 0; }
    a.speed = damp(a.speed, want, 7, dt); if (a.speed < 0.1 && !want) a.speed = 0; const face = want > 0.9 && a.act <= 0 && !(d < 2.5 && !a.out && !hot) ? Math.atan2(dx, dz) : own ? this.h + Math.sin(a.wander * 0.7) * 0.25 : this.h + Math.PI; a.h = wrap(a.h + wrap(face - a.h) * (1 - Math.exp(-7 * dt)));
    const x0 = a.x, z0 = a.z, L = Math.hypot(dx, dz) || 1; if (a.speed) { a.x += dx / L * a.speed * dt; a.z += dz / L * a.speed * dt; } if (a.kx || a.kz) { a.x += a.kx * dt; a.z += a.kz * dt; const k = Math.exp(-6 * dt); a.kx *= k; a.kz *= k; }
    for (const o of this.agents) if (o !== a && !o.down) { const ox = a.x - o.x, oz = a.z - o.z; if (Math.abs(ox) < 0.8 && Math.abs(oz) < 0.8) { const r = Math.hypot(ox, oz) || 0.01; if (r < 0.8) { a.x += ox / r * (0.8 - r) * 0.3; a.z += oz / r * (0.8 - r) * 0.3; } } }
    if (g.me.state === 'foot' && this.live) this.around(a, g.me, 0.75); for (const b of this.blocks) this.around(a, b, b.fire > 0 ? 1.35 : 1.05); for (const c of this.side === 'driver' && g.car ? [...this.armour, ...this.patrol, g.car] : [...this.armour, ...this.patrol]) if (Math.abs(c.x - a.x) < 5 && Math.abs(c.z - a.z) < 5) g.aroundCar(a, c, 0.3); const w = g.world.walls.resolve(a.x, a.z, 0.35); a.x = w.x; a.z = w.z;
    a.act = Math.max(0, a.act - dt); if (a.throwing && a.act < 0.35) { const f = a.throwing; a.throwing = null; f(); }
    a.moved = damp(a.moved, Math.min(a.speed + 0.4, Math.hypot(a.x - x0, a.z - z0) / dt), 12, dt); const r = a.p.root; r.position.set(a.x, g.footY(a, dt), a.z); r.rotation.y = a.h;
    const eye = g.camera.position, ex = g.me.x - eye.x, ez = g.me.z - eye.z, el = Math.hypot(ex, ez) || 1, ax = a.x - eye.x, az = a.z - eye.z, al = (ax * ex + az * ez) / el, off = Math.abs(ax * ez - az * ex) / el; // nobody and no flag may fill the view of the player
    if (this.live) { r.visible = Math.hypot(ax, az) > 1.1 && !(al > 0 && al < el - 0.4 && off < 0.45); if (a.flag) a.flag.visible = Math.hypot(ax, az) > 4.5 && !(al > 0 && al < el + 1 && off < 1.9); }
    const pump = own && !a.out && (a.wander % 9 < 2.6 || a.shout > g.t) ? 1.75 + Math.sin(g.t * 9 + a.wander) * 0.12 : 0, hold = a.throwing ? { r: [-0.3, 1.72, -0.12] } : a.act > 0 ? { r: [-0.2, 1.45, 0.5] } : a.flag ? { r: [-0.23, 1.02, 0.29], l: [-0.16, 1.3, 0.33] } : a.shield ? { l: [0.13, 1.05, 0.44] } : pump ? { r: [-0.27, pump, 0.12] } : !own ? { r: [-0.08, 1.02, 0.28], l: [0.12, 1.06, 0.3] } : null;
    animatePerson(a.p, dt, { speed: a.moved, hold });
  }
  /** Everyone not steered by the player acts now and then, so the street is alive on both sides. */
  stepBots(dt) {
    const w = this.wait, able = (side) => this.agents.filter((a) => a.side === side && !a.out && !a.down && a.act <= 0 && !a.flag && a.at.d < 7);
    if ((w.crowd -= dt) < 0) { w.crowd = 3.4 + Math.random() * 3.4; const a = pick(able('protest')); if (a) { const kind = Math.random() < 0.5 ? 'spark' : 'molotov', t = this.world(this.front + GAP - 4 + Math.random() * 7, a.at.u * 0.6 + R(9)); a.act = 0.8; a.throwing = () => (kind === 'spark' ? this.shootRocket(a, Math.atan2(t.x - a.x, t.z - a.z) + R(0.15), Math.random() < 0.45 ? 0.6 + Math.random() * 0.6 : 0.03, false) : this.launch(kind, a, t)); } }
    if ((w.forces -= dt) < 0) { w.forces = 10 + Math.random() * 5; const a = pick(able('forces')); if (a) { const t = this.world(this.front - 3 - Math.random() * 9, R(this.half * 1.7)); a.act = 0.8; a.throwing = () => this.launch('gas', a, t); } }
  }
  /** Voices: the player opens the mission with a shout, then someone nearby shouts every so often, each in a slightly different voice. */
  stepVoices(dt) {
    const g = this.g, w = this.wait.shout; if (LINES[this.side]?.length && w.me > 0 && (w.me -= dt) <= 0) g.audio.say(voice(pick(LINES[this.side])), null, 1, 0.8);
    w.t += dt; if (this.side === 'forces') g.audio.band(ANTHEM, anthem(w.t, Math.min(...this.armour.map((c) => Math.hypot(c.x - g.me.x, c.z - g.me.z)))));
    for (const side of ['protest', 'forces']) if (LINES[side].length && (w[side] -= dt) < 0) { const a = shouter(this.agents, side, g.me); w[side] = a ? 8 + Math.random() * 7 : 0.5; const t = a && g.audio.say(voice(pick(LINES[side])), a, a.voice ||= 0.9 + Math.random() * 0.2, 1.5 * loudness(Math.hypot(a.x - g.me.x, a.z - g.me.z))); if (t) a.shout = g.t + t; }
  }
  stepArmour(dt) {
    const g = this.g; if ((this.wait.armour -= dt) < 0) { this.wait.armour = this.side === 'forces' ? 80 : 38; const c = pick(this.armour); if (c !== g.car) c.charge = 12; }
    for (const c of this.armour) {
      c.burn = Math.max(0, c.burn - dt); const mine = c === g.car || (g.me.state === 'entering' && g.me.target === c); if (!mine) c.mode = 'armour'; c.charge = c.burn ? 0 : Math.max(0, (c.charge || 0) - dt);
      if (!mine) { const at = this.street(c.x, c.z), row = this.holding().filter((r) => r.s < at.s).sort((a, b) => b.s - a.s)[0], want = c.charge && row && row.s > this.front - 4 ? row.s : this.front + GAP + 9 + (c.burn ? 8 : 0), off = at.s - want, turn = wrap(this.h + Math.PI - c.h), slide = (c.u - at.u) * 0.12, f = c.f; g.drive(c, { gas: clamp((clamp(off * 0.6, -3, 4) - f) * 0.5, -1, 1), steer: clamp((turn + slide) * 2, -1, 1) * Math.sign(f || 1), top: 6, sure: true }, dt); } // it faces the crowd, so forwards is down the street
      if (Math.abs(c.f) > 0.4) for (const r of [...this.rows]) for (const b of [...r.items]) { const dx = b.x - c.x, dz = b.z - c.z, a = dx * Math.sin(c.h) + dz * Math.cos(c.h), s = dx * Math.cos(c.h) - dz * Math.sin(c.h); if (Math.abs(a) < c.m.half[0] + 0.5 && Math.abs(s) < c.m.half[1] + 0.4) { this.clear(r, b, 'armour'); c.vx *= 0.7; c.vz *= 0.7; if (c === g.car) { g.crash(5); this.mark('clear'); } } }
      if (c.burn) this.fx.burn(c.x, g.y(c.x, c.z) + 1.1, c.z, 1.8, dt, 0.8); const look = c === g.car ? wrap(g.yaw - c.h) : c.m.type === 'tank' ? Math.sin(g.t * 0.25) * 0.25 : 0; c.m.turret.rotation.y += wrap(look - c.m.turret.rotation.y) * (1 - Math.exp(-3 * dt));
    }
  }
  stepFront(dt) {
    const nerve = (side) => { let n = 0, k = 0; for (const a of this.agents) if (a.side === side && !(a.down && a.carried)) { k++; if (!a.out) n += a.nerve; } return n / k; }, me = this.street(this.g.me.x, this.g.me.z), near = this.live && this.g.me.state !== 'exiting' && Math.abs(me.s - this.front) < GAP + 10 ? 0.05 : 0;
    const steel = this.armour.filter((c) => !c.burn).length * 0.02, crowd = nerve('protest') + (this.side === 'protest' ? near : 0.17), forces = nerve('forces') + steel + (this.side === 'forces' ? near : this.civil ? 0.1 : 0.06); // the other side is a little bolder, so standing still loses
    this.power = { crowd, forces }; this.drift = damp(this.drift, frontSpeed(crowd, forces), 1.5, dt); const held = this.holding(), to = moveFront(this.front, this.drift, dt, held);
    const stop = this.drift < 0 && to > this.front + this.drift * dt + 1e-6 && held.find((r) => Math.abs(r.s - to) < 0.05); this.front = this.civil ? clamp(to, 34, 72) : to; if (stop && (stop.work += dt * Math.min(1, -this.drift * 3)) > 7) { stop.work = 0; this.clear(stop, pick(stop.items)); } // on foot it takes them a while
  }
  step(dt) {
    if (!this.at || (this.over && !this.live)) return; const g = this.g; if (this.live) this.extra?.step(dt); blow(g.t); const eye = g.camera.position;
    if (this.live && (!this.over || this.free)) { if (!this.over) this.left -= dt; this.stepBots(dt); this.stepVoices(dt); this.stepFront(dt); }
    if (this.live && g.car && this.side === 'forces') this.mark('drive');
    const aim = this.live && !this.over ? this.target() : null; this.pointer.visible = !!aim; if (aim) { this.pointer.position.set(aim.x, g.y(aim.x, aim.z) + aim.y + Math.sin(g.t * 3) * 0.15, aim.z); this.pointer.rotation.y = g.t * 1.5; this.pointer.scale.setScalar(clamp(Math.hypot(aim.x - eye.x, aim.z - eye.z) / 14, 0.8, 2.6)); }
    if (this.live) this.stepMe(dt); else this.ring.visible = this.bottle.visible = false; this.stepShots(dt); this.stepArmour(dt); this.jam.step(dt); this.trip?.step(dt); for (const a of this.agents) this.stepAgent(a, dt);
    const far = (o) => Math.hypot(o.x - eye.x, o.z - eye.z); for (const b of this.blocks) if (b.fire > 0) { b.fire -= dt; this.fx.burn(b.x, g.y(b.x, b.z) + 0.1, b.z, 1.5, dt, 1, far(b)); }
    this.fires = this.fires.filter((f) => { this.fx.burn(f.x, g.y(f.x, f.z), f.z, 2.6, dt, 0.35, far(f)); return (f.t -= dt) > 0; }); this.clouds = this.clouds.filter((c) => { c.r = Math.min(5.2, c.r + dt * 1.6); c.t -= dt; if (c.t > 2) this.fx.gas(c.x, g.y(c.x, c.z), c.z, c.r, dt); if (c.t > 0) return true; if (c.m) c.m.visible = false; return false; });
    this.loose = (this.loose || []).filter((l) => { l.t -= dt; l.m.position.x += l.vx * dt; l.m.position.z += l.vz * dt; l.m.rotation.z += dt * 1.4; l.m.position.y -= dt * 0.35; if (l.t > 0) return true; g.scene.remove(l.m); return false; });
    this.fx.step(dt, eye); if (g.audio.ctx && g.t > (this.roar || 0)) { this.roar = g.t + 0.7; const d = this.world(this.front - 6, 0), k = Math.hypot(d.x - g.me.x, d.z - g.me.z); g.audio.hiss('bandpass', 420 + Math.random() * 260, 1.1, 0, 1.3, 0.16 / (1 + k / 22)); }
    if (this.live && !this.over && (this.over = this.trip?.on ? (this.trip.done() ? this.side : this.left > 0 ? null : 'nobody') : this.side === 'driver' ? (this.jam.through() ? 'driver' : this.left > 0 ? null : 'nobody') : winner(this.front, this.left))) { this.ring.visible = false; if (this.over === this.side) this.tally.front = 1; const won = this.over === this.side; g.audio[won ? 'win' : 'fail'](); this.done?.(won, this.over); }
  }
}
