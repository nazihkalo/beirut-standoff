// Someone with a flight, or just off one, while the airport road is closed. No car gets through, so everyone does it in three legs:
// a moped on the airport side, on foot through both lines with a suitcase, and a car on the city side. It works in both directions.
import * as THREE from 'three';
import { makePerson, animatePerson } from './actors.js';
import { along, clamp, damp, wrap } from './play.js';
import { GAP, LENGTH } from './standoff-rules.js';
import { LITE } from './device.js';
import { makeMoped, makeSuitcase, makeBarriers, makeEntrance, ENTRANCE } from './traveller-models.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)];
// Speech bubbles hold 30 characters.
export const LINES = {
  forces: ['Passport? OK. Go, quickly', 'On foot only', 'What is in the bag?', 'Keep walking, please', 'Stay between the barriers', 'Another suitcase...'],
  protest: ['Let the bag through!', 'Mind the tyres!', 'Is that all hand luggage?', 'We are sorry about this!', 'That bag weighs more than me', 'Yalla, make some room!'],
  landed: ['Welcome home, habibi!', 'You picked a great day', 'Did you bring chocolate?'],
  flight: ['Safe travels, habibi!', 'Take me with you!', 'You will miss it, inshallah no'],
  me: ['Excuse me! Bag coming through!', 'Sorry! Sorry!', 'Careful, there is jam in there', 'It has wheels. In theory'],
  fall: ['My suitcase!', 'Not the za\'atar!', 'There is glass in there!'],
  cousin: { landed: ['Yalla! I am double-parked!', 'Over here!', 'Only ONE suitcase?!'], home: ['Seat belt. Yalla, we go!', 'Your mother made lunch'], flight: ['We left four hours early', 'I cannot get any closer'], bye: ['Text me when you land!', 'Run! And eat something!'] },
};
export const TRIPS = ['landed', 'flight'];
/** The airport road from the terminal entrance to the army's side of the closed street, and from the protest on into the city, in metres on the airport map. */
export const ROUTE = { door: [-92, 449], south: [[-92, 434.500], [-68, 434], [-54, 420], [-64, 382], [-69, 345], [-68, 316], [-63, 294], [-34, 175], [-16, 104]], north: [[57, -180], [64, -207], [80, -276], [97, -338]] };
const CLOSED = [8, 112], REACH = 0.72; // the stretch of street between the barriers, and how far the case trails behind the hand
export const NEAR_SIDE = LENGTH + 4, FAR_SIDE = -19; // where a vehicle has to stop, on the army's side and on the protesters'

/** How fast someone walks or runs with a suitcase. `want` is the speed without one. */
export const pacing = (want, how) => (how === 'head' ? Math.min(want, 3.1) : how === 'hand' ? want * 0.84 : want);
/** Where a pulled case ends up: it trails its handle at a fixed distance, like a trailer. */
export function trail(hand, base, reach = REACH) { const dx = base.x - hand.x, dz = base.z - hand.z, d = Math.hypot(dx, dz) || 1; return { x: hand.x + dx / d * reach, z: hand.z + dz / d * reach }; }
/** Keeps a walker between the barriers, and keeps everyone else from walking round the outside. Returns the new [s, u] and whether they were turned back. */
export function fence(s, u, half) {
  if (s <= CLOSED[0] || s >= CLOSED[1] || Math.abs(u) > 140) return [s, u, false]; const edge = half - 0.4, q = Math.sign(u) || 1;
  if (Math.abs(u) <= half) return [s, clamp(u, -edge, edge), false]; if (Math.abs(u) < half + 0.7 && s > CLOSED[0] + 2 && s < CLOSED[1] - 2) return [s, edge * q, false];
  return [s - CLOSED[0] < CLOSED[1] - s ? CLOSED[0] : CLOSED[1], u, true];
}

export class Trip {
  constructor(s) {
    this.s = s; const g = this.g = s.g, y = (x, z) => g.y(x, z), at = (k, u = 0) => s.world(k, u), P = ([x, z]) => ({ x, z }); this.told = {}; this.kind = null; this.how = 'none';
    this.out = [...ROUTE.south.map(P), ...this.beside('forces').reverse(), at(LENGTH + 8), at(LENGTH / 2), at(-16), ...this.beside('protest'), at(-78), ...ROUTE.north.map(P)]; this.way = this.out;
    const [ex, ez] = ROUTE.door, W = ENTRANCE.wide / 2, D = ENTRANCE.deep, door = makeEntrance(), wall = (a, b) => g.world.walls.add(a, b, ENTRANCE.high, {}); door.position.set(ex, 0, ez); g.scene.add(door);
    wall([ex - W, ez], [ex + W, ez]); wall([ex + W, ez], [ex + W, ez + D]); wall([ex + W, ez + D], [ex - W, ez + D]); wall([ex - W, ez + D], [ex - W, ez]);
    for (const k of [-1, -0.6, -0.2, 0.2, 0.6, 1]) { const x = ex + k * (W - 0.6), z = ez - 5.9; g.world.walls.add([x - 0.24, z], [x + 0.24, z], 5, { prop: true }); g.world.walls.add([x, z - 0.24], [x, z + 0.24], 5, { prop: true }); }
    const m = makeMoped(); g.scene.add(m.root); this.moped = { m, color: 0, x: 0, z: 0, h: 0, vx: 0, vz: 0, f: 0, lat: 0, steer: 0, acc: 0, door: 0, mode: 'parked', stuck: 0, top: 15 }; g.cars.push(this.moped);
    this.ride = g.addCar(at(-78).x, at(-78).z, s.h + Math.PI, 0x1f5f4a, 'parked'); g.paint(this.ride, 0x1f5f4a, 'sedan'); this.ride.top = 22;
    this.cousin = makePerson(); this.cousin.lift = 0; g.scene.add(this.cousin.root);
    this.bag = makeSuitcase(0x1f8f8a); this.bag.at = { x: 0, z: 0 }; g.scene.add(this.bag);
    const rail = []; for (const q of [-1, 1]) for (let k = CLOSED[0] + 1.2; k < CLOSED[1]; k += 2.42) { const p = at(k, q * (s.half + 0.1)); rail.push({ ...p, h: s.h }); } this.rail = makeBarriers(rail, y); g.scene.add(this.rail);
    const far = this.out.slice(0, ROUTE.south.length); this.walkers = Array.from({ length: LITE ? 2 : 6 }, (_, i) => { const p = makePerson(), bag = makeSuitcase([0xb5452f, 0x2b3a55, 0xd29a2a, 0x6b3f63, 0x3c3f42, 0x4c7a3f][i]); g.scene.add(p.root, bag); return { p, bag, base: { x: 0, z: 0 }, d: 40 + i * 58, dir: i % 2 ? 1 : -1, u: (i % 2 ? 1 : -1) * (3.4 + i % 3), pace: 1.25 + i * 0.07, h: 0, x: 0, z: 0, speed: 1.3, line: far }; });
    this.look = s.jam.look; this.reset();
  }
  /** Points along the free strip beside a queue of cars, on the side with more room, starting nearest the crowd. */
  beside(queue) {
    const { s, g } = this, rows = new Map(); for (const c of s.jam.cars) if (c.queue === queue) { const q = s.street(c.home.x, c.home.z), r = rows.get(c.home.row) || rows.set(c.home.row, { s: 0, n: 0, lo: 99, hi: -99 }).get(c.home.row); r.s += q.s; r.n++; r.lo = Math.min(r.lo, q.u); r.hi = Math.max(r.hi, q.u); }
    const list = [...rows.values()].map((r) => ({ ...r, s: r.s / r.n })), room = (r, k) => { const u0 = k > 0 ? r.hi : r.lo; let d = 1.2; while (d < 7) { const p = s.world(r.s, u0 + k * (d + 0.4)); if (g.world.walls.resolve(p.x, p.z, 0.4).hit || !g.road(p.x, p.z)) break; d += 0.2; } return d - 1.2; }, k = Math.min(...list.map((r) => room(r, 1))) >= Math.min(...list.map((r) => room(r, -1))) ? 1 : -1;
    return list.map((r) => s.world(r.s, (k > 0 ? r.hi : r.lo) + k * (1.2 + Math.min(1.3, room(r, k) / 2))));
  }
  get on() { return this.kind !== null; }
  /** The vehicle within reach, if any. */
  get close() { const me = this.g.me; return [this.moped, this.ride].find((c) => Math.hypot(c.x - me.x, c.z - me.z) < 6.5); }
  get driving() { return this.g.me.state === 'car' ? this.g.car : null; }

  /** Puts the vehicles, the cousin and the case where this trip needs them. */
  reset() {
    const { s, g } = this, side = TRIPS.includes(s.side) ? s.side : null; this.kind = side; this.told = {}; this.arms = 1; this.cool = 0; this.talk = 2; this.crossed = false; this.wave = 0; this.how = side ? 'hand' : 'none'; this.way = side === 'flight' ? [...this.out].reverse() : this.out;
    const put = (c, x, z, h) => { Object.assign(c, { x, z, h: wrap(h), vx: 0, vz: 0, f: 0, lat: 0, steer: 0, gx: undefined, gy: undefined, mode: 'parked', door: 0 }); g.placeCar(c); }, a = s.world(LENGTH + 11, 1.750), b = s.world(-78, 1.500), [[nx, nz], [mx, mz]] = [ROUTE.north.at(-1), ROUTE.north.at(-2)];
    if (side === 'flight') { put(this.moped, a.x, a.z, s.h); put(this.ride, nx, nz, Math.atan2(mx - nx, mz - nz)); } else { put(this.moped, ROUTE.door[0] + 8, ROUTE.door[1] - 11.5, Math.PI / 2); put(this.ride, b.x, b.z, s.h + Math.PI); }
    this.seatCousin(side === 'flight'); this.cousin.root.visible = !!side; this.bag.visible = this.rail.visible = !!side; for (const w of this.walkers) { w.p.root.visible = w.bag.visible = !!side; if (side) this.placeWalker(w, true); }
    if (!side) { g.path = null; if (this.bag.parent !== g.scene) g.scene.add(this.bag); }
  }
  /** Puts the player at the start of the trip. */
  begin() {
    const { g, s } = this, me = g.me; s.nerve = 1; me.down = null; me.root.rotation.x = 0; g.focus = null; g.pitch = 0.2;
    if (this.kind === 'flight') { this.board(this.ride); g.say(this.ride, pick(LINES.cousin.flight)); return; }
    this.stand(ROUTE.door[0] + 5, ROUTE.door[1] - 2.6, Math.PI * 0.88);
  }
  stand(x, z, h) { const { g } = this, me = g.me; Object.assign(me, { state: 'foot', x, z, y: 0, vy: 0, speed: 0, h: wrap(h), gx: undefined, gy: undefined }); g.yaw = me.h; this.how = 'hand'; const q = this.hand(); this.bag.at = { x: q.x - Math.sin(h) * REACH, z: q.z - Math.cos(h) * REACH }; }
  /** Straight into a vehicle, without walking up to it. */
  board(c) { const { g } = this, me = g.me; Object.assign(me, { state: 'car', x: c.x, z: c.z, y: 0, vy: 0, speed: 0, h: c.h, gx: undefined, gy: undefined }); g.car = c; c.mode = 'player'; c.door = 0; c.m.seat.add(me.root); me.root.scale.setScalar(0.9); me.root.position.set(0, -0.38, 0); me.root.rotation.set(0, 0, 0); g.yaw = c.h; g.ui.car(true); }
  /** The cousin waits beside the car, or rides along on the other front seat. */
  seatCousin(inside) {
    const { g, ride: c, cousin: p } = this, m = c.m; p.inside = inside;
    if (inside) { m.body.add(p.root); p.root.scale.setScalar(0.9); p.root.position.set(-m.seat.position.x, m.seat.position.y - 0.38, m.seat.position.z); p.root.rotation.set(0, 0, 0); for (let i = 0; i < 12; i++) animatePerson(p, 0.1, { mode: 'bench' }); return; }
    g.scene.add(p.root); p.root.scale.setScalar(1); const d = g.doorPoint(c, -1, 1.7); p.x = d.x - Math.sin(c.h) * 1.4; p.z = d.z - Math.cos(c.h) * 1.4; p.h = this.s.h; p.gy = undefined; p.root.position.set(p.x, g.y(p.x, p.z), p.z); p.root.rotation.set(0, p.h, 0);
  }

  // ---------- what the traveller can do ----------
  /** Returns true when the key is dealt with here. */
  press(code) {
    const { g } = this, me = g.me, car = this.driving; if (code === 'KeyM') return false;
    if (car) { if (code === 'KeyH') { if (car === this.moped) { g.audio.horn(undefined, undefined, 640); this.aside = 2; } else g.audio.horn(); this.s.nerve = Math.min(1, this.s.nerve + 0.02); return true; } return code !== 'KeyE' && !(code === 'KeyQ' && car === this.ride); }
    if (me.state !== 'foot') return true;
    if (code === 'KeyF') { this.lift(); return true; }
    if (code !== 'KeyE') return true; if (this.how === 'fallen') { if (Math.hypot(this.bag.at.x - me.x, this.bag.at.z - me.z) > 2.1) g.ui.toast('Go back for your suitcase'); else { this.how = 'hand'; g.audio.click(); } return true; }
    if (!this.close) { g.ui.toast('Nothing to ride here'); return true; } this.how = 'hand'; return false;
  }
  lift() {
    const { g } = this; if (this.how === 'fallen') return this.press('KeyE'); if (this.how === 'head') { this.how = 'hand'; const q = this.hand(); this.bag.at = { x: q.x - Math.sin(g.me.h) * REACH, z: q.z - Math.cos(g.me.h) * REACH }; return g.audio.thud(3); }
    if (this.arms < 0.25) return g.ui.toast('Your arms need a rest'); this.how = 'head'; g.audio.click(); if (!this.told.lift) { this.told.lift = true; g.ui.toast('Now climb over, before your arms give up'); }
  }
  /** The case tips over and stays where it fell. */
  drop(text = 'Your suitcase tipped over. Go back and press E') { if (this.how === 'fallen' || this.how === 'stowed') return; const { g } = this; if (this.how === 'head') this.bag.at = { x: g.me.x + Math.sin(g.me.h) * 0.8, z: g.me.z + Math.cos(g.me.h) * 0.8 }; this.how = 'fallen'; this.bag.turn = Math.random() * 6; g.audio.thud(6); g.fx.dust(this.bag.at.x, g.y(this.bag.at.x, this.bag.at.z), this.bag.at.z, 6); g.say(g.me, pick(LINES.fall)); g.ui.toast(text); }
  pace(want) { return pacing(want, this.how); }
  hold() { return this.how === 'head' ? { r: [-0.23, 1.86, 0.03], l: [0.23, 1.86, 0.03] } : this.how === 'hand' ? { r: [-0.27, 0.8, -0.2] } : null; }
  hand() { const me = this.g.me, s = Math.sin(me.h), c = Math.cos(me.h); return { x: me.x - c * 0.27 - s * 0.2, z: me.z + s * 0.27 - c * 0.2 }; }
  /** People in front of someone on foot shuffle aside. */
  dodge(a) { const me = this.g.me; if (!this.on || me.state !== 'foot' || me.speed < 0.6) return null; const dx = a.x - me.x, dz = a.z - me.z, f = dx * Math.sin(me.h) + dz * Math.cos(me.h), u = dx * Math.cos(me.h) - dz * Math.sin(me.h); if (f < 0 || f > 2.2 || Math.abs(u) > 0.85) return null; const k = Math.sign(u) || 1; return [Math.cos(me.h) * k, -Math.sin(me.h) * k]; }

  // ---------- goals ----------
  /** Metres still to go, along the route. */
  get left() { const p = this.projected ||= {}; if (p.t !== this.g.t) { Object.assign(p, along(this.way, this.g.me.x, this.g.me.z, 1e9), { t: this.g.t }); } return p.left; }
  get progress() { return clamp(1 - this.left / (this.total[this.kind] ||= along(this.way, this.way[0].x, this.way[0].z, 1).left), 0, 1); }
  total = {};
  /** A point `d` metres further on. */
  ahead(d) { this.left; let i = this.projected.i, p = this.g.me; for (const q of this.way.slice(i + 1)) { const L = Math.hypot(q.x - p.x, q.z - p.z); if (L >= d) return { x: p.x + (q.x - p.x) * d / L, z: p.z + (q.z - p.z) * d / L }; d -= L; p = q; } return this.way.at(-1); }
  target() {
    const { g, s } = this, id = s.goal?.id, car = this.driving, up = (o, y) => ({ x: o.x, z: o.z, y }); if (g.me.state === 'entering' || g.me.state === 'exiting') return null; if (this.how === 'fallen') return up(this.bag.at, 1.5);
    const own = id === 'moped' || id === 'ride' ? this.moped : id === 'car' ? this.ride : id === 'front' ? (this.kind === 'landed' ? this.ride : this.moped) : null; if (own && car !== own && !(this.kind === 'flight' && id === 'car' && !car && this.parkedClose())) return up(own, own === this.moped ? 2.1 : 2.6);
    const stop = id === 'ride' ? s.world(LENGTH + 9, 0) : id === 'car' && car ? s.world(-76, 0) : id === 'front' ? this.way.at(-1) : null, p = this.ahead(car ? 34 : 13); return stop && Math.hypot(stop.x - g.me.x, stop.z - g.me.z) < 36 ? up(stop, 3.2) : up(p, car ? 3.8 : 3.2);
  }
  parkedClose() { return this.s.street(this.ride.x, this.ride.z).s > -92; }
  /** Notices what has been reached. */
  check() {
    const { s, g } = this, car = this.driving, q = s.street(g.me.x, g.me.z), has = this.how !== 'fallen';
    if (car === this.moped) s.mark('moped'); if (this.kind === 'landed') { if (q.s < LENGTH + 15 && Math.abs(q.u) < 25) for (const id of ['moped', 'ride']) s.mark(id); /* walking all the way counts too */ if (!car && has && q.s < -15) s.mark('cross'); if (car === this.ride) s.mark('car'); }
    else { if (q.s > -84 && Math.abs(q.u) < 25) s.mark('car'); if (!car && has && q.s > LENGTH + 1) s.mark('cross'); }
  }
  done() { const { g } = this, end = this.way.at(-1), d = Math.hypot(end.x - g.me.x, end.z - g.me.z), car = this.driving; return this.how !== 'fallen' && (this.kind === 'landed' ? car === this.ride && d < 16 : (car === this.moped || !car) && d < 13); }

  // ---------- each frame ----------
  step(dt) {
    if (!this.on) return; const { g, s } = this, me = g.me, car = this.driving; this.cool = Math.max(0, this.cool - dt); this.aside = Math.max(0, (this.aside || 0) - dt);
    if (car) this.stopLine(car); else if (me.state === 'foot') this.onFoot(dt); if (me.state === 'entering' && me.anim > 0.5 || car || me.state === 'exiting') this.how = this.how === 'fallen' ? 'fallen' : 'stowed'; else if (me.state === 'foot' && this.how === 'stowed') this.unload();
    if (me.state === 'entering' && me.target === this.ride && !this.cousin.inside && me.anim > 0.9) { this.seatCousin(true); g.say(this.ride, pick(LINES.cousin.home)); }
    if (this.how === 'head') { if ((this.arms -= dt / 8) <= 0) { this.arms = 0; this.lift(); g.ui.toast('Your arms give up'); } } else this.arms = Math.min(1, this.arms + dt / 6);
    this.placeBag(dt); this.stepCousin(dt); for (const w of this.walkers) this.stepWalker(w, dt); if (s.live && !s.over) this.check();
    if (s.free) g.path = null; else if ((this.nextPath = (this.nextPath || 0) - dt) < 0) { this.nextPath = 0.25; this.left; const p = this.projected; g.path = [{ x: me.x, z: me.z }, ...this.way.slice(p.i + 1)]; g.targetNode = this.way.at(-1); g.distance = 999; }
  }
  /** No vehicle goes into the closed street from either end. */
  stopLine(c) {
    const { s, g } = this, q = s.street(c.x, c.z), army = c === this.moped, line = army ? NEAR_SIDE : FAR_SIDE, over = army ? line - q.s : q.s - line; if (over <= 0 || over > 60 || Math.abs(q.u) > 140) return;
    const k = army ? 1 : -1; c.x += s.sx * over * k; c.z += s.cz * over * k; const v = (c.vx * s.sx + c.vz * s.cz) * k; if (v < 0) { c.vx -= s.sx * v * k; c.vz -= s.cz * v * k; c.f *= 0.5; } g.me.x = c.x; g.me.z = c.z; if (g.t > (this.said || 0)) { this.said = g.t + 5; g.ui.toast('No vehicles past this point. Press E to get off'); }
  }
  onFoot(dt) {
    const { g, s } = this, me = g.me; if (me.down) return; const q = s.street(me.x, me.z), [a, b, back] = fence(q.s, q.u, s.half); if (a !== q.s || b !== q.u) { const p = s.world(a, b); me.x = p.x; me.z = p.z; if (back && g.t > (this.said || 0)) { this.said = g.t + 5; g.ui.toast('The side is closed. Go through between the barriers'); } }
    for (const c of s.armour) if (g.struck(me, c, 1.8)) { this.drop(); g.knock(me, c.vx * 1.6, c.vz * 1.6, 3); s.nerve -= 0.4; return; }
    const blocks = s.blocks, wide = this.how === 'head' ? 0.6 : this.how === 'hand' ? 1.32 : 0.9; let close = 9;
    for (const k of blocks) { const d = Math.hypot(k.x - me.x, k.z - me.z); close = Math.min(close, d); if (d < wide) s.around(me, k, wide); if (k.fire > 0 && d < 1.7) s.nerve -= dt * 0.07; }
    if (this.how === 'hand' && close < 1.6 && !this.told.block && this.arms > 0.3) { this.told.block = true; g.ui.toast('The wheels are stuck. Press F to lift your suitcase'); }
    if (this.how === 'hand' && me.speed > 5.6 && !this.cool) { const bump = s.agents.some((o) => !o.down && Math.hypot(o.x - me.x, o.z - me.z) < 0.86) || blocks.some((k) => Math.hypot(k.x - this.bag.at.x, k.z - this.bag.at.z) < 1); if (bump) { this.cool = 5; this.drop(); } }
    s.inGas = s.clouds.some((k) => Math.hypot(k.x - me.x, k.z - me.z) < k.r); let hurt = s.inGas ? 0.13 : 0; if (s.fires.some((f) => Math.hypot(f.x - me.x, f.z - me.z) < f.r)) hurt += 0.3; if (hurt) s.nerve -= hurt * dt; else s.nerve = Math.min(1, s.nerve + dt * 0.05);
    if (s.inGas && g.t > (this.cough || 0)) { this.cough = g.t + 1.3; g.audio.hiss('bandpass', 500, 1, 0, 0.18, 0.3); if (!this.told.gas) { this.told.gas = true; g.ui.toast('Tear gas. Keep moving, get out of the cloud'); } }
    if (s.nerve <= 0) this.giveUp(); if ((this.talk -= dt) < 0) { this.talk = 1.8 + Math.random() * 2; const who = s.agents.filter((o) => !o.down && !o.out && Math.hypot(o.x - me.x, o.z - me.z) < 6).sort((o, p) => Math.hypot(o.x - me.x, o.z - me.z) - Math.hypot(p.x - me.x, p.z - me.z))[0]; if (who) { if (Math.random() < 0.3) g.say(me, pick(LINES.me)); else if (who.side === 'forces' && !this.told.army) { this.told.army = true; g.say(who, LINES.forces[0]); } else g.say(who, pick(who.side === 'protest' && Math.random() < 0.4 ? LINES[this.kind] : LINES[who.side])); } }
  }
  /** Too much gas or fire: someone walks the traveller back out on the side they came from. */
  giveUp() { const { g, s } = this; if (s.free) { s.nerve = 0.05; return; } if (g.dark) return; s.nerve = 0.01; g.audio.fail(); g.ui.toast('It is too much. Someone walks you back out'); g.blink(() => { const own = this.kind === 'landed', p = s.world(own ? LENGTH + 5 : -17, 0); g.me.down = null; this.stand(p.x, p.z, own ? s.h + Math.PI : s.h); s.nerve = 0.8; }); }
  unload() { const { g } = this; this.how = 'hand'; const q = this.hand(); this.bag.at = { x: q.x - Math.sin(g.me.h) * REACH, z: q.z - Math.cos(g.me.h) * REACH }; if (this.kind === 'flight' && !this.told.bye && Math.hypot(this.ride.x - g.me.x, this.ride.z - g.me.z) < 5) { this.told.bye = true; g.say(this.ride, pick(LINES.cousin.bye)); } }

  placeBag() {
    const { g, bag, how } = this, me = g.me; bag.handle.visible = how === 'hand';
    if (how === 'stowed') { const c = g.car || me.target, up = c === this.moped; bag.visible = up; if (up && bag.parent !== this.moped.m.lean) { this.moped.m.lean.add(bag); bag.position.set(0.36, 1.1, -0.84); bag.rotation.set(0, 0, Math.PI / 2); } return; }
    bag.visible = true; if (bag.parent !== g.scene) g.scene.add(bag);
    if (how === 'head') { const s = Math.sin(me.h), c = Math.cos(me.h); frame(bag, [c, 0, -s], [0, 1, 0]); bag.position.set(me.x - c * 0.36, me.root.position.y + 1.97 + Math.sin((me.stride || 0) * 6.6) * 0.012, me.z + s * 0.36); return; }
    if (how === 'fallen') { const t = bag.turn || 0; frame(bag, [Math.sin(t), 0, Math.cos(t)], [0, 1, 0]); bag.position.set(bag.at.x - Math.sin(t) * 0.36, g.y(bag.at.x, bag.at.z) + 0.13, bag.at.z - Math.cos(t) * 0.36); return; }
    if (g.iqos?.on) { pull(bag, { x: bag.at.x + Math.sin(me.h) * 0.02, z: bag.at.z + Math.cos(me.h) * 0.02 }, bag.at, me.root.position.y + 0.8, g.y(bag.at.x, bag.at.z)); return; } // both hands are busy: the case stands by itself
    const h = this.hand(); bag.at = trail(h, bag.at); pull(bag, h, bag.at, me.root.position.y + 0.8, g.y(bag.at.x, bag.at.z)); if (me.speed > 1 && g.t > (this.roll || 0)) { this.roll = g.t + 0.12; g.audio.hiss('bandpass', 900 + Math.random() * 500, 1.5, 0, 0.1, 0.035 + me.speed * 0.006); }
  }
  stepCousin(dt) {
    const { g, cousin: p } = this; if (p.inside) return; const me = g.me, d = Math.hypot(p.x - me.x, p.z - me.z), close = d < 34; p.h = wrap(p.h + wrap(Math.atan2(me.x - p.x, me.z - p.z) - p.h) * (1 - Math.exp(-3 * dt))); p.root.rotation.y = p.h;
    if (close && (this.wave -= dt) < 0) { this.wave = 3.5 + Math.random() * 2; g.say(p, pick(LINES.cousin.landed)); } animatePerson(p, dt, { mode: 'stand', hold: close ? { r: [-0.34 + Math.sin(g.t * 9) * 0.1, 1.82, 0.12] } : null });
  }

  // Other people had the same idea. They walk the airport road with their own suitcases.
  placeWalker(w, first) { const L = w.len ||= w.line.reduce((a, p, i) => (i ? a + Math.hypot(p.x - w.line[i - 1].x, p.z - w.line[i - 1].z) : 0), 0); if (!first) w.d = w.dir > 0 ? 24 : L; w.d = clamp(w.d, 0, L); const q = this.onLine(w); Object.assign(w, { x: q.x, z: q.z, h: q.h, down: null, gy: undefined, base: { x: q.x - Math.sin(q.h), z: q.z - Math.cos(q.h) } }); }
  onLine(w) { let d = w.d; for (let i = 1; i < w.line.length; i++) { const a = w.line[i - 1], b = w.line[i], L = Math.hypot(b.x - a.x, b.z - a.z); if (d > L && i < w.line.length - 1) { d -= L; continue; } const dx = (b.x - a.x) / L, dz = (b.z - a.z) / L; return { x: a.x + dx * d + dz * w.u, z: a.z + dz * d - dx * w.u, h: Math.atan2(dx * w.dir, dz * w.dir) }; } return { x: w.x, z: w.z, h: w.h }; }
  stepWalker(w, dt) {
    const { g } = this, near = g.near(w, 130), r = w.p.root; r.visible = w.bag.visible = near; w.d += w.dir * w.pace * dt * (w.down ? 0 : 1); if (w.d > w.len || w.d < 22) { if (near) { w.dir *= -1; w.d = clamp(w.d, 22, w.len); } else this.placeWalker(w); } if (!near) return; // turned back at the cordon, or came the long way round
    if (w.down) { w.p.root.visible = true; g.stepDown(w, dt); return; } const c = this.driving; if (c && g.struck(w, c, 3)) { w.root = w.p.root; w.rig = w.p.rig; g.knock(w, c.vx * 0.6, c.vz * 0.6, 3); return; }
    const q = this.onLine(w), dx = q.x - w.x, dz = q.z - w.z, d = Math.hypot(dx, dz), v = Math.min(d / dt, w.pace * 1.7), x0 = w.x, z0 = w.z; if (d > 0.01) { w.x += dx / d * v * dt; w.z += dz / d * v * dt; } if (g.me.state === 'foot') g.standoff.around(w, g.me, 0.8); for (const k of [this.moped, this.ride]) g.aroundCar(w, k, 0.3);
    w.h = wrap(w.h + wrap((d > 0.6 ? Math.atan2(dx, dz) : q.h) - w.h) * (1 - Math.exp(-4 * dt))); r.position.set(w.x, g.footY(w, dt), w.z); r.rotation.y = w.h; const s = Math.sin(w.h), k = Math.cos(w.h), hand = { x: w.x - k * 0.27 - s * 0.2, z: w.z + s * 0.27 - k * 0.2 }; w.base = trail(hand, w.base); pull(w.bag, hand, w.base, r.position.y + 0.8, g.y(w.base.x, w.base.z));
    animatePerson(w.p, dt, { speed: Math.hypot(w.x - x0, w.z - z0) / dt, hold: { r: [-0.27, 0.8, -0.2] } });
  }
}
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4();
/** Turns a case so that its long side points along `up` and its front along `face`. */
function frame(o, up, face) { Y.set(...up).normalize(); Z.set(...face); X.crossVectors(Y, Z).normalize(); Z.crossVectors(X, Y); o.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)); }
/** Leans a case on its wheels towards the hand that pulls it. */
function pull(o, hand, base, top, ground) { const dx = hand.x - base.x, dz = hand.z - base.z, dy = top - ground; frame(o, [dx, dy, dz], [-dx, 0, -dz]); o.position.set(base.x, ground + 0.02, base.z); }
