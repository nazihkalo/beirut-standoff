// The simulation: player, cars, traffic, pedestrians, police and missions.
import * as THREE from 'three';
import { heightAt } from './ground.js';
import { nearestNode, nodesNear, route, onRoad, inRing, buildGraph, WORLD_R } from './world.js';
import { addRoads, pilot, furnish, houseAt, indoors } from './wide/graph.js';
import { CityMap } from './wide/atlas.js';
import { buildScenery, textSprite, paintMap } from './scenery.js';
import { View, BEST } from './render.js';
import { buildStorefronts } from './storefronts.js';
import { makePerson, animatePerson, layDown, makeCar, animateCar, disposeCar, disposePerson, CAR_COLORS } from './actors.js';
import { MissionRun } from './mission.js';
import { clamp, damp, wrap, gearbox, junctions, Locks, clearance, discoveries, hideCards, inFrame, along, sees, mid, field, join, wayOff, cornerSpeed, startSpot, divided } from './play.js';
import { Screens } from './screens.js';
import { Crowd } from './crowd.js';
import { makeMoped } from './traveller-models.js';
import { Effects, makeBeacon, makeCard, makeRoadworks } from './effects.js';
import { Iqos } from './iqos.js';
import { poseGirl } from './girl.js';
import { wave } from './together.js';
import { settle, sendWaiting } from './device.js';
import { buildBare } from './wide/bare.js';

const SETTLE = 0.5; // seconds of play behind a black screen once a new place stands: crowds, traffic and the switches between near and far detail look around two to four times a second
const LOW = 1.5; // parked cars and street furniture are lower than this: people see over them, but nothing walks or drives through
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const LEFT_HAND = new Set('gb ie au nz jp in pk bd lk np th my sg id hk mo za ke tz ug zm zw mz na bw mt cy jm bb tt bs gy bn fj pg mu'.split(' '));
const YELPS = ['Hey!', 'Watch it!', 'Whoa!', 'My coffee!', 'Not again!'], TAKEN = ['My car!', 'I just washed it!', 'Bring it back!', 'Seriously?!'];

/** Share of the traffic each kind of street gets. */
const BUSY = { motorway: 1, trunk: 1, primary: 1, secondary: 0.85, tertiary: 0.6, unclassified: 0.3, residential: 0.25, living_street: 0.1 };
export class Game {
  /** The city and its view, made before the game itself. */
  static async stage(canvas, world, rest) {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, world.wide ? 0.15 : 0.1, world.wide ? 7000 : 1400), view = new View(canvas, scene, camera, world);
    sendWaiting(view.renderer); await rest(); const step = () => settle(view.renderer, scene, rest); await (world.bare ? buildBare : buildScenery)(scene, world, step);
    buildStorefronts(scene, world.fronts || []); await step(); return { scene, camera, view };
  }
  constructor(canvas, stage, world, country, ui, audio, settings = {}) {
    Object.assign(this, { world, ui, audio, canvas });
    this.settings = Object.assign({ sens: 1, invert: false, lock: true, quality: 'auto' }, settings);
    this.pad = { x: 0, z: 0, gas: 0, hand: 0, run: 0, was: [] }; this.touch = { x: 0, z: 0, hand: 0, run: 0 };
    this.words = world.wide?.place.map.words; this.sides = world.wide?.place.sides ?? true; this.keen = !!world.wide && (world.wide.place.map.keen ?? !world.wide.place.core); // keen: autodrive plans its way round parked cars and corners (wide/graph.js). Beirut keeps its old driver
    // without sides there is no patrol either
    this.g = world.graph; this.lane = LEFT_HAND.has(country) ? -1 : 1; // which side of the road traffic keeps to
    this.t = 0; this.keys = new Set(); this.cash = 0; this.heat = 0; this.bust = 0; this.paused = false; this.shake = 0;
    Object.assign(this, stage); this.renderer = this.view.renderer;
    this.road = onRoad(world.roads); this.junction = junctions(world.graph); this.locks = new Locks(); this.fx = new Effects(this.scene);
    this.trunks = this.scene.userData.trunks || [];
    this.lawns = world.areas.filter((a) => /^(grass|wood|dirt|sand)$/.test(a.kind));
    this.finds = discoveries(world); this.found = new Set(); this.cards = hideCards(world, this.finds, this.road).map((c) => { const m = makeCard(); m.position.set(c.x, this.y(c.x, c.z), c.z); this.scene.add(m); return { ...c, m }; });
    this.map = world.wide ? new CityMap(world) : paintMap(world);
    this.bubbles = []; this.signs = new Map();
    this.cars = []; this.peds = []; this.cops = [];

    const s = this.g.nodes[world.spawn], at = startSpot(this.g, world.spawn, this.lane, (x, z) => !!world.walls.resolve(x, z, 1.2).hit), h = at.h;
    this.car = null; this.addCar(at.x, at.z, h, 0xf2a93b, 'parked');
    const c0 = this.cars[0], sp = world.walls.resolve(c0.x - Math.sin(h) * 4.2 + Math.cos(h) * 1.6 * this.lane, c0.z - Math.cos(h) * 4.2 - Math.sin(h) * 1.6 * this.lane, 0.5);
    this.me = { ...makePerson({ shirt: 0xe4572e, pants: 0x2e4057, skin: 0xd99e73, hair: 0x2a1d17 }), x: sp.x, z: sp.z, y: 0, vy: 0, h, speed: 0, state: 'foot', anim: 0 };
    this.scene.add(this.me.root); this.iqos = new Iqos(this);
    this.yaw = h; this.pitch = 0.22; this.lookIdle = 9; this.camDist = 5; this.camPos = new THREE.Vector3(sp.x - Math.sin(h) * 6, 3, sp.z - Math.cos(h) * 6);
    for (let i = 0; i < 24; i++) this.spawnTraffic(null, i < 14);
    this.pg = buildGraph(world.roads.map((r) => ({ ...r, drivable: true })), world.walls); // people also use streets closed to cars
    this.crowd = new Crowd(this); if (!world.bare) this.crowd.fill(); // in a city that starts empty main.js does it, once the first streets stand

    this.homeSign = textSprite('Home', { dot: '#ff8c1e' });
    if (world.home) { // a small label at eye height on the side you start from
      const p = world.home.pts; let best = { d: Infinity }; p.forEach((a, i) => { const b = p[(i + 1) % p.length], dx = b[0] - a[0], dz = b[1] - a[1], u = clamp(((s.x - a[0]) * dx + (s.z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), x = a[0] + dx * u, z = a[1] + dz * u, d = Math.hypot(x - s.x, z - s.z); if (d < best.d) best = { d, x, z }; });
      const k = best.d > 3 ? 1.5 / best.d : 0; this.homeAt = { x: best.x, z: best.z }; this.homeSign.position.set(best.x + (s.x - best.x) * k, 4.4, best.z + (s.z - best.z) * k); this.scene.add(this.homeSign);
    }
    this.beacon = makeBeacon(); this.beacon.visible = false; this.scene.add(this.beacon);
    if (!world.wide) this.scene.add(makeRoadworks(world.roads, WORLD_R + 1, (x, z) => this.y(x, z))); this.leaving = []; this.screens = new Screens(); this.placeGarage();
    this.resize(); this.bind();
  }

  // ---------- input ----------
  bind() {
    const ac = this.abort = new AbortController(), o = { signal: ac.signal };
    addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT') return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.code);
      if (!this.paused) this.press(e.code);
    }, o);
    addEventListener('keyup', (e) => this.keys.delete(e.code), o);
    addEventListener('blur', () => this.keys.clear(), o);
    addEventListener('resize', () => this.resize(), o);
    document.addEventListener('visibilitychange', () => this.view.wake(), o); // a browser may drop the picture of a hidden page
    for (const t of ['pointermove', 'pointerdown', 'keydown']) addEventListener(t, () => this.view.wake(), { ...o, capture: true, passive: true }); // a hand on a dialog may be about to close it: the graphics chip needs a moment to get up to speed
    this.canvas.addEventListener('mousedown', () => { if (this.paused) return; if (this.settings.lock && document.pointerLockElement !== this.canvas) this.canvas.requestPointerLock?.()?.catch?.(() => {}); else if (this.standoff) this.press('KeyF'); this.drag = true; }, o);
    addEventListener('mouseup', () => { this.drag = false; }, o);
    addEventListener('mousemove', (e) => { if (!this.paused && (this.drag || document.pointerLockElement === this.canvas)) this.look(e.movementX, e.movementY); }, o);
    document.addEventListener('pointerlockchange', () => { const on = document.pointerLockElement === this.canvas; if (this.locked && !on && !this.paused) this.ui.pause?.(true); this.locked = on; }, o); // Escape leaves mouse-look, so treat it as pause
  }
  look(dx, dy) { const k = this.settings.sens * 0.0032; this.yaw -= clamp(dx, -200, 200) * k; this.pitch = clamp(this.pitch + clamp(dy, -200, 200) * k * 0.85 * (this.settings.invert ? -1 : 1), -0.35, 1.15); this.lookIdle = 0; }
  /** Standard gamepad: sticks, triggers and face buttons. */
  readPad(dt) {
    const g = [...(navigator.getGamepads?.() || [])].find((q) => q?.connected && q.mapping === 'standard'), p = this.pad; if (!g) { p.x = p.z = p.gas = p.hand = p.run = 0; return; }
    const dz = (v) => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84), b = (i) => g.buttons[i]?.value || 0;
    p.x = dz(g.axes[0]); p.z = -dz(g.axes[1]); p.gas = b(7) - b(6); p.hand = b(this.car ? 0 : 99); p.run = b(10) || b(1);
    const lx = dz(g.axes[2]), ly = dz(g.axes[3]); if (lx || ly) this.look(lx * Math.abs(lx) * 950 * dt, ly * Math.abs(ly) * 650 * dt);
    [[3, 'KeyE'], [0, 'Space'], [2, 'KeyF'], [14, 'KeyQ'], [15, 'KeyT'], [11, 'KeyH'], [13, 'KeyR'], [12, 'KeyI']].forEach(([i, code]) => { const on = b(i) > 0.5; if (on && !p.was[i]) this.press(code); p.was[i] = on; });
    if (b(9) > 0.5 && !p.start) this.ui.pause?.(true); p.start = b(9) > 0.5;
  }
  axis() { const c = (v) => clamp(v, -1, 1); return [c(this.down('KeyD', 'ArrowRight') - this.down('KeyA', 'ArrowLeft') + this.pad.x + this.touch.x), c(this.down('KeyW', 'ArrowUp') - this.down('KeyS', 'ArrowDown') + (this.car ? this.pad.gas : this.pad.z) + this.touch.z)]; }
  /** Ground height. The world may be flat. `from` is the height something is at now: on a bridge, or on the street under it. */
  y(x, z, from) { const w = this.world.wide; return (w ? w.y(x, z, from) : (this.world.heightAt || heightAt)(x, z)) || 0; }
  /** A square of the wide city arrived or left: people may walk its streets, or no longer. */
  tileIn(t) {
    const W = this.world.wide, seen = this.walked ||= new Set(), roads = t.roads.filter((r) => !seen.has(r.id) && !r.tunnel); for (const r of roads) { seen.add(r.id); if (!W.coreRoads.has(r.id)) this.road.add(r); }
    if (this.keen) this.clearHouses(t); const from = this.pg.edges.length, fresh = addRoads(this.pg, roads.map((r) => ({ ...r, drivable: true, cut: null })), W.coreRoads, this.world.walls); for (const i of fresh) if (this.pg.nodes[i].adj.length) this.pg.main.push(i);
    if (this.keen) for (const e of this.pg.edges.slice(from)) indoors(this.pg, W, e); this.crowd.widen(this.pg.edges.slice(from), t); t.lawns = t.areas.filter((a) => /^(grass|wood|dirt|sand)$/.test(a.kind)); this.lawns.push(...t.lawns);
  }
  /** Outside Beirut: footways inside houses are left out, also those that were there before the house arrived. */
  clearHouses(t) {
    furnish(t, this.world.wide); const C = this.crowd, W = this.world.wide, shut = (q) => indoors(this.pg, W, q.e); if (!C.sorted) { C.sorted = true; const lay = C.lay.bind(C); C.lay = (l) => lay(l.filter((q) => !shut(q))); }
    for (const [k, l] of C.near) if (l.some((q) => q.x > t.x - 60 && q.x < t.x + t.size + 60 && q.z > t.z - 60 && q.z < t.z + t.size + 60 && shut(q))) C.near.set(k, l.filter((q) => !q.e.gone));
  }
  tileOut(t) { this.crowd.narrow(t); if (t.lawns) this.lawns = this.lawns.filter((a) => !t.lawns.includes(a)); }
  /** The walls that count for something at height y: on a bridge or in a tunnel its own (wide/decks.js), else the street's. */
  wallsAt(x, z, y) { return this.world.wide?.aloft(x, z, y) || this.world.walls; }
  /** Ground height under a walker, eased so a kerb is a step and not a jolt. */
  footY(o, dt) { const y = this.y(o.x, o.z, o.gy); return o.gy = o.gy === undefined || Math.abs(y - o.gy) > 0.6 ? y : damp(o.gy, y, 16, dt); }
  press(code) {
    if (this.city?.day?.press(code)) return; if (code === 'KeyI' && !this.arrest) return this.iqos.press();
    if (this.arrest || this.standoff?.press(code) || this.city?.press(code)) return;
    const f = { KeyE: 'useCar', KeyT: 'toggleAuto', KeyH: 'horn', KeyM: 'toggleSound', KeyF: 'photo', KeyQ: 'toggleRadio', KeyR: this.run?.state === 'failed' ? 'retry' : 'backOnRoad', Space: 'jump', KeyG: 'wave', Digit1: 'buy1', Digit2: 'buy2' }[code]; if (f) this[f]();
  }
  // Everything below may be called by buttons as well as keys.
  jump() { if (this.me.state === 'foot' && this.me.y === 0) this.me.vy = 5.2; }
  toggleAuto() { if (!this.car || !this.run?.target) return this.ui.toast(this.car ? 'Take a job first' : 'Get in a car first'); this.auto = !this.auto; this.best = undefined; this.ui.toast(this.auto ? 'Autodrive on' : 'Autodrive off'); }
  /** Says hello to the other players nearby. */
  wave() { if (this.others?.on && !this.others.wave()) this.ui.toast('No other player is close enough to see you wave'); }
  horn() { if (!this.car) return; this.audio.horn(); this.others?.horn(); for (const c of this.cars) if (c.mode === 'traffic' && Math.hypot(c.x - this.car.x, c.z - this.car.z) < 16) c.hurry = 3; for (const p of this.peds) if (Math.hypot(p.x - this.car.x, p.z - this.car.z) < 14) this.dodge(p, this.car); }
  toggleSound() { this.ui.toast(this.audio.toggle() ? 'Sound on' : 'Sound off'); }
  toggleRadio() { this.ui.toast(this.car ? (this.audio.toggleRadio() ? `Radio on: ${this.words?.radio || 'Mina Sound 92'}` : 'Radio off') : 'The radio is in the car'); }
  retry() { if (this.run?.state !== 'failed' && !this.run?.target) return; this.heat = 0; this.beginStep(true); }
  backOnRoad() { if (this.me.state !== 'car') return; if (Math.abs(this.car.f) > 3) return this.ui.toast('Slow down first'); this.blink(() => { if (this.car && this.toRoad(this.car, this.targetNode)) { this.reroute(true); this.ui.toast('Back on the road'); } }); }
  /** Fade to black, do something the player should not see, fade back. */
  blink(fn) { if (!this.dark) this.dark = { t: 0, fn }; }
  /** While the screen is black nothing has to look smooth: build with all the time there is, and let the game stand nearly still meanwhile. Once the place stands, half a second of the game goes by at once. Returns the seconds this frame should play. */
  hurry(dt) { const W = this.world.wide, { x, z } = this.me; if (W.ready(x, z, 120)) return 0.1; return W.rush(x, z) ? Math.min(dt, 1 / 60) : dt; }
  stepBlink(dt) { const d = this.dark; if (!d) return; d.t += dt; if (d.t > 0.35 && d.fn) { d.fn(); d.fn = null; } if (!d.fn && this.world.wide && !this.world.wide.ready(this.me.x, this.me.z, 120)) d.wait = SETTLE; else if (d.wait > 0) d.wait -= dt; if (d.wait > 0) d.t = 0.45; /* stay dark until the new place stands and its people and cars have found their places */ this.screens.fade(d.t < 0.35 ? d.t / 0.35 : clamp(1 - (d.t - 0.5) / 0.4, 0, 1)); if (d.t > 0.9) { this.dark = null; this.screens.fade(0); } }

  // ---------- garage: somewhere to spend the money ----------
  placeGarage() {
    const s = this.g.nodes[this.world.spawn], W = this.world.walls; let best = null; // a wide street a short drive from the start
    for (const i of this.g.main) { const n = this.g.nodes[i], d = Math.hypot(n.x - s.x, n.z - s.z); if (n.adj.length !== 2 || d < 90 || d > 260) continue; const r = n.adj[0].e.road, score = r.width - Math.abs(d - 150) / 25 - (W.resolve(n.x, n.z, 4.5).hit ? 20 : 0); if (!best || score > best.score) best = { x: n.x, z: n.z, score }; }
    if (!best) return; this.garage = best; const m = makeBeacon(0x2f7fd0); m.position.set(best.x, this.y(best.x, best.z) + 0.05, best.z); m.scale.setScalar(0.7); this.scene.add(m); best.m = m;
    best.sign = textSprite('Garage', { dot: '#4aa3f0' }); best.sign.position.set(best.x, 4.2, best.z); this.scene.add(best.sign);
  }
  offers() {
    const c = this.car; return [
      { key: '1', label: 'New paint', price: '$300', off: this.cash < 300, buy: () => this.buy1() },
      { key: '2', label: c.tuned ? 'Engine already tuned' : 'Tune the engine', price: c.tuned ? '' : '$2,000', off: c.tuned || this.cash < 2000, buy: () => this.buy2() }];
  }
  buy1() { if (!this.atGarage || this.cash < 300) return; this.cash -= 300; const c = this.car, all = CAR_COLORS.filter((q) => q !== c.color); this.paint(c, all[((c.paints = (c.paints || 0) + 1) * 3) % all.length]); this.own(c); this.audio.chime(); this.fx.confetti(c.x, this.y(c.x, c.z), c.z); this.shopT = 0; }
  buy2() { if (!this.atGarage || this.cash < 2000 || this.car.tuned) return; this.cash -= 2000; this.car.tuned = true; this.own(this.car); this.audio.win(); this.ui.toast('Tuned. Quicker off the line and faster on the long roads'); this.shopT = 0; }
  /** A respray swaps the car model for the same car in another colour, keeping whoever is sitting in it. */
  paint(c, color, type) { const old = c.m, riders = [...old.seat.children]; c.m = makeCar(color, this.lane, c.cop, type || old.shape || old.type); c.color = color; for (const r of riders) c.m.seat.add(r); this.scene.remove(old.root); disposeCar(old); this.scene.add(c.m.root); this.placeCar(c); }
  stepGarage() {
    const g = this.garage; if (!g) return; g.m.tick(this.t); g.m.visible = this.near(g, 220) && !this.atGarage; this.fitText(g.sign, 130);
    const at = this.car && !this.car.cop && !this.car.m.armour && !this.car.m.slim && !this.auto && this.me.state === 'car' && Math.hypot(g.x - this.car.x, g.z - this.car.z) < 5 && Math.abs(this.car.f) < 2.5;
    if (at !== this.atGarage || (at && this.shopT === 0)) { this.atGarage = at; this.shopT = 1;  this.screens.garage(at ? this.offers() : null); }
  }
  /** What to remember between visits. */
  own(c) { this.owned = { color: c.color, tuned: !!c.tuned, type: c.m.shape || c.m.type }; } // money spent on a car makes it yours: it waits at the start next time
  save() { return { cash: this.cash, ...this.owned }; }
  restore(d) { if (!d) return; this.cash = d.cash | 0; if (d.color === undefined) return; const c = this.cars[0]; if (d.color !== c.color || (d.type && d.type !== (c.m.shape || c.m.type))) this.paint(c, d.color, d.type); c.tuned = !!d.tuned; this.own(c); }
  down(...k) { return k.some((c) => this.keys.has(c)) ? 1 : 0; }

  // ---------- cars ----------
  addCar(x, z, h, color, mode, cop = false) {
    const m = makeCar(color, this.lane, cop);
    const c = { m, color, x, z, h, vx: 0, vz: 0, f: 0, lat: 0, steer: 0, acc: 0, brake: false, door: 0, mode, cop, stuck: 0 };
    if (mode !== 'parked') c.driver = this.seatDriver(c, makePerson(cop ? { shirt: 0x2b3f63, cap: 0x22313f } : {}));
    this.scene.add(m.root); this.cars.push(c); this.placeCar(c); return c;
  }
  seatDriver(c, p) { p.root.scale.setScalar(0.9); p.root.position.set(0, -0.38, 0); p.root.rotation.set(0, 0, 0); c.m.seat.add(p.root); for (let i = 0; i < 20; i++) animatePerson(p, 0.05, { mode: 'sit' }); return p; }
  /** Last line of defence: nothing may cross a wall between two frames, whatever pushed it. */
  guard(o) {
    if (o.gx !== undefined && this.wallsAt(o.x, o.z, o.gy).cast(o.gx, o.gz, o.x, o.z) < 1) { o.x = o.gx; o.z = o.gz; o.vx = o.vz = o.f = 0; }
    o.gx = o.x; o.gz = o.z;
  }
  /** Traffic follows its lane without wall checks; when it becomes a free car, start it from the clear road centre if needed. */
  release(c, mode) {
    if (c.mode === 'traffic') {
      const a = this.g.nodes[c.from], b = this.g.nodes[c.to], k = clamp(c.s / (c.edge.len || 1), 0, 1), x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k;
      if (this.wallsAt(c.x, c.z, c.gy).cast(x, z, c.x, c.z, LOW) < 1) { c.x = x; c.z = z; }
    }
    c.mode = mode; c.gx = c.x; c.gz = c.z;
  }
  /** Each wheel finds its own ground, so a car climbs a kerb one corner at a time. Springs smooth the step. */
  placeCar(c, dt = 0) {
    const fx = Math.sin(c.h), fz = Math.cos(c.h), at = (l, a) => this.y(c.x + fz * l + fx * a, c.z - fx * l + fz * a, c.gy), r = c.m.root; let y, tilt = 0, roll = 0;
    if (this.me && !this.near(c, 90)) y = this.y(c.x, c.z, c.gy);
    else { const a = at(0.8, 1.3), b = at(-0.8, 1.3), p = at(0.8, -1.3), q = at(-0.8, -1.3); y = (a + b + p + q) / 4; tilt = (p + q - a - b) / 5.2; roll = (a + p - b - q) / 3.2; }
    if (!dt || c.gy === undefined || Math.abs(y - c.gy) > 0.6) { c.gy = y; c.tilt = tilt; c.roll = roll; } else { c.gy = damp(c.gy, y, 18, dt); c.tilt = damp(c.tilt, tilt, 14, dt); c.roll = damp(c.roll, roll, 14, dt); }
    r.rotation.order = 'YXZ'; r.position.set(c.x, c.gy, c.z); r.rotation.set(c.tilt, c.h, c.roll);
  }
  removeCar(c) { this.locks.free(c); this.scene.remove(c.m.root); disposeCar(c.m); if (c.driver) disposePerson(c.driver); this.cars.splice(this.cars.indexOf(c), 1); }

  /** Weighty arcade handling: tyres can only pull back so much sideways slip, and the handbrake or full throttle in a bend loosens the rear. */
  drive(c, { gas = 0, steer = 0, hand = 0, top = 33, sure = false }, dt) {
    if (Number.isFinite(c.x + c.z + c.h + c.vx + c.vz + (c.steer || 0))) { const q = c.good ||= []; q[0] = c.x; q[1] = c.z; q[2] = c.h; } else { console.warn('a car lost its numbers'); [c.x, c.z, c.h] = c.good?.length ? c.good : [this.g.nodes[this.world.spawn].x, this.g.nodes[this.world.spawn].z, 0]; c.vx = c.vz = c.f = c.steer = 0; } // one bad sum would otherwise turn the whole picture black for good
    const fx = Math.sin(c.h), fz = Math.cos(c.h);
    if (c.tuned && c === this.car) { top *= 1.22; gas *= gas > 0 ? 1.3 : 1; }
    let f = c.vx * fx + c.vz * fz, s = c.vx * fz - c.vz * fx; const f0 = f;
    const braking = gas * f < -0.5;
    f += gas * (braking ? 26 : gas > 0 ? (sure ? 13 : 11.5) * (1 - clamp(f / Math.max(top, 0.1), 0, 1) ** 1.7) : 7) * dt;
    if (!gas) f -= Math.sign(f) * Math.min(Math.abs(f), 3.2 * dt);
    if (hand) f -= Math.sign(f) * Math.min(Math.abs(f), 7 * dt);
    f = clamp(f, -9, top + 2);
    const slip = s, grip = sure ? 40 : hand ? 5.5 : 21 - Math.min(6, Math.abs(s)) - (gas > 0 && Math.abs(s) > 3 ? 4 : 0);
    s -= Math.sign(s) * Math.min(Math.abs(s) * (1 - Math.exp(-(hand ? 2 : 9) * dt)), grip * dt);
    c.steer = damp(c.steer, steer, sure ? 9 : steer ? 5.5 : 8, dt);
    const rate = clamp(f / (sure ? 4 : 7), -1, 1) * (2.25 - Math.abs(f) * (sure ? 0.038 : 0.044)) * (hand ? 1.4 : 1);
    c.h = wrap(c.h + c.steer * rate * dt);
    // velocity stays in world space, so turning creates slip that grip then removes
    c.vx = fx * f + fz * s; c.vz = fz * f - fx * s;
    c.x += c.vx * dt; c.z += c.vz * dt;
    let bump = 0;
    const slim = c.m.slim, W = this.wallsAt(c.x, c.z, c.gy); for (const e of slim ? [0.62, -0.62] : [1.2, -1.2]) {
      const nx = Math.sin(c.h), nz = Math.cos(c.h), px = c.x + nx * e, pz = c.z + nz * e, r = W.resolve(px, pz, slim ? 0.42 : 0.95, this.t < (c.brush || 0));
      if (!r.hit) continue;
      const dx = r.x - px, dz = r.z - pz; c.x += dx; c.z += dz; c.h += clamp((dx * nz - dz * nx) / e, -0.12, 0.12) * 0.5;
      const vn = c.vx * r.hit[0] + c.vz * r.hit[1];
      if (vn < 0) { c.vx -= r.hit[0] * vn * 1.25; c.vz -= r.hit[1] * vn * 1.25; c.vx *= 0.985; c.vz *= 0.985; bump = Math.max(bump, -vn); }
    }
    const wide = this.world.wide; if (wide) { if (wide.closed(c.x, c.z)) { if (c.ox !== undefined) { c.x = c.ox; c.z = c.oz; } c.vx *= -0.2; c.vz *= -0.2; if (c === this.car && this.t > (this.edgeT || 0)) { this.edgeT = this.t + 8; this.ui.toast(wide.terrain.inside(c.x, c.z, 60) ? this.words.sea : this.words.edge); } } else { c.ox = c.x; c.oz = c.z; } }
    const d = wide ? 0 : Math.hypot(c.x, c.z), EDGE = WORLD_R - 3; // the last 25 m slow you down gently, up to the roadworks
    if (d > EDGE - 25) {
      const ox = c.x / d, oz = c.z / d, out = c.vx * ox + c.vz * oz, max = 1.2 * Math.sqrt(Math.max(0, EDGE - d) * 9); if (out > max) { const cut = out - max; c.vx -= ox * cut; c.vz -= oz * cut; }
      if (d > EDGE) { c.x = ox * EDGE; c.z = oz * EDGE; }
      if (c === this.car && out > 1 && this.t > (this.edgeT || 0)) { this.edgeT = this.t + 8; this.ui.toast('Road closed for works. Turn back into the neighbourhood'); }
    }
    c.f = c.vx * Math.sin(c.h) + c.vz * Math.cos(c.h); c.lat = slip * 1.5 + c.steer * f * 0.45; c.acc = (f - f0) / dt; c.brake = braking || !!hand;
    c.slip = Math.abs(slip);
    const gy = c.gy ?? this.y(c.x, c.z), fwx = Math.sin(c.h), fwz = Math.cos(c.h);
    if (bump > 2.5 && this.near(c, 70)) { const x = c.x + fwx * 1.9 * Math.sign(f0 || 1), z = c.z + fwz * 1.9 * Math.sign(f0 || 1); this.fx.sparks(x, gy, z, Math.min(26, bump * 2.2), c.vx, c.vz); if (bump > 5) this.fx.dust(x, gy, z, 5); if (c === this.car) this.crash(bump); }
    // Tyre smoke and rubber on the road
    const sliding = this.near(c, 80) && (Math.abs(slip) > 3.6 || (hand && Math.abs(f) > 7 && c.mode !== 'parked')), rear = (slim ? [0] : [1, -1]).map((k) => ({ x: c.x - fwx * (slim ? 0.62 : 1.3) + fwz * 0.78 * k, z: c.z - fwz * (slim ? 0.62 : 1.3) - fwx * 0.78 * k }));
    if (sliding) { if (c.rubber) rear.forEach((w, i) => this.fx.skid(c.rubber[i], w, (q) => this.y(q.x, q.z))); if (Math.random() < dt * 45) { const w = pick(rear); this.fx.smoke(w.x, gy, w.z, clamp(Math.abs(slip) / 8, 0.4, 1)); } }
    c.rubber = sliding ? rear : null;
  }
  near(o, d) { return Math.hypot(o.x - this.me.x, o.z - this.me.z) < d; }
  crash(v) { this.shake = Math.max(this.shake, clamp(v / 22, 0.08, 0.7)); this.audio.thud(v); }

  /** Steering toward a list of points. Used by autodrive and police. */
  follow(c, pts, dt, top, pass = false) {
    let bi = 0, bd = Infinity;
    pts.forEach((p, i) => { const d = (p.x - c.x) ** 2 + (p.z - c.z) ** 2; if (d < bd) { bd = d; bi = i; } });
    let need = 5 + Math.abs(c.f) * 0.42, i = bi;
    if (i + 1 < pts.length && (pts[i + 1].x - pts[i].x) * (c.x - pts[i].x) + (pts[i + 1].z - pts[i].z) * (c.z - pts[i].z) > 0) i++;
    let ax = c.x, az = c.z;
    let tx = Math.sin(c.h), tz = Math.cos(c.h); // the way the road runs where we aim
    for (;;) { const L = Math.hypot(pts[i].x - ax, pts[i].z - az); if (L > 0.5) { tx = (pts[i].x - ax) / L; tz = (pts[i].z - az) / L; } if (L >= need || i === pts.length - 1) { const k = Math.min(1, need / (L || 1)); ax += (pts[i].x - ax) * k; az += (pts[i].z - az) * k; break; } need -= L; ax = pts[i].x; az = pts[i].z; i++; }
    if (pass && c.swerve && Math.hypot(pts.at(-1).x - c.x, pts.at(-1).z - c.z) > 16) { ax += tz * c.swerve; az -= tx * c.swerve; }
    const diff = wrap(Math.atan2(ax - c.x, az - c.z) - c.h);
    const line = [c, ...pts.slice(i)]; for (let k = i; k < pts.length && Math.hypot(pts[k].x - c.x, pts[k].z - c.z) < 2; k++) line.splice(1, 1); // skip points we are standing on
    const want = Math.min(top, cornerSpeed(line, top), Math.max(4.2, top * (1 - Math.abs(diff) * 0.95)));
    if (Math.abs(c.f) < 0.8) c.stuck += dt; else if (c.stuck < 1.2) c.stuck = 0;
    if (c.stuck > 1.2) { c.stuck += dt; if (c.stuck > 3.4) c.stuck = 0; return this.drive(c, { gas: -0.8, steer: Math.sign(diff || 1), top, sure: true }, dt); }
    this.drive(c, { gas: clamp((want - c.f) * 0.5, -1, 1), steer: clamp(diff * 2, -1, 1), top, sure: true }, dt);
  }

  /** Autodrive: pick the clearest strip of road ahead (keep lane, or pass) and return a safe speed for it. Everything is measured along the route, so it also brakes for what stands round the bend. */
  clearAhead(c, top) {
    const v = Math.abs(c.f), reach = 22 + v * 2.6, W = this.wallsAt(c.x, c.z, c.gy), seen = [], route = [...(this.path || []), this.targetNode].filter(Boolean), line = []; let i0 = 0, bd = Infinity, len = 0;
    for (let i = 1; i < route.length && i < 12; i++) { const a = route[i - 1], b = route[i], dx = b.x - a.x, dz = b.z - a.z, k = clamp(((c.x - a.x) * dx + (c.z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1), d = Math.hypot(a.x + dx * k - c.x, a.z + dz * k - c.z); if (d < bd - 0.5) { bd = d; i0 = i; } }
    if (!i0 || bd > 12) route.unshift({ x: c.x, z: c.z }); else route.splice(0, i0 - 1);
    for (let i = 1; i < route.length && len < reach + 30; i++) { const a = route[i - 1], b = route[i], L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 0.3) continue; line.push({ x: a.x, z: a.z, ux: (b.x - a.x) / L, uz: (b.z - a.z) / L, L, at: len }); len += L; }
    if (!line.length) line.push({ x: c.x, z: c.z, ux: Math.sin(c.h), uz: Math.cos(c.h), L: 40, at: 0 });
    const spot = (x, z) => { let best = null; for (let i = 0; i < line.length; i++) { const q = line[i], ex = x - q.x, ez = z - q.z, a = ex * q.ux + ez * q.uz, k = clamp(a, i ? 0 : -20, i === line.length - 1 ? a : q.L), d = Math.hypot(ex - q.ux * k, ez - q.uz * k); if (!best || d < best.d) best = { d, a: q.at + k, s: ex * q.uz - ez * q.ux, q }; } return best; }; // metres along the route, metres to its left
    const me = spot(c.x, c.z), side = clamp(me.s, -6, 6), shift = 5 + v * 0.75, P = (a, s) => { let q = line[0]; for (const l of line) if (l.at <= a) q = l; const k = a - q.at; return [q.x + q.ux * k + q.uz * s, q.z + q.uz * k - q.ux * s]; };
    for (const o of [...this.cars, ...this.peds]) {
      if (o === c || Math.abs(o.x - c.x) > reach + 14 || Math.abs(o.z - c.z) > reach + 14 || (o.gy !== undefined && Math.abs(o.gy - c.gy) > 3)) continue; const vx = o.vx || 0, vz = o.vz || 0, now = spot(o.x, o.z), put = (q, late) => {
        const a = q.a - me.a; if (a < -7 || a > reach + 12 || q.d > 9 + (late ? 0 : 3)) return; const cos = o.m ? Math.abs(Math.sin(o.h) * q.q.ux + Math.cos(o.h) * q.q.uz) : 1, sin = Math.sqrt(1 - cos * cos), half = o.m ? (o.m.slim ? 0.45 + 0.6 * sin : 0.95 * cos + 2.3 * sin) : 0.2, long = o.m ? (o.m.slim ? 1 : 2.3 * cos + 0.95 * sin) : 0.35;
        seen.push({ a: a - long - 2.35, s: q.s, w: half + 1.15, v: vx * q.q.ux + vz * q.q.uz, beside: a < long + 1.5 }); };
      put(now); const across = Math.abs(vx * now.q.uz - vz * now.q.ux); if (o.m && across > 1.5 && now.a > me.a) for (const t of [0.6, 1.3]) put(spot(o.x + vx * t, o.z + vz * t), true); // about to cross
    }
    let best = null; const now = c.swerve || 0;
    for (const off of [1.5, 0, -1.5, 3, -3, 4.4, -4.4]) { // + is the car's left
      let room = 60, pace = top, shut = false; for (const o of seen) {
        if (o.beside) { if (Math.abs(o.s - off) < o.w && Math.abs(o.s - side) > 1.1 && Math.abs(off - side) > 0.6 && (o.s - side) * (off - side) > 0) shut = true; if (o.a < -3 || Math.abs(o.s - side) > o.w) continue; }
        const at = side + (off - side) * clamp((o.a + 2) / shift, 0, 1); if (Math.abs(o.s - at) > o.w && !(Math.abs(o.s - side) < o.w && o.a < shift * 0.4)) continue;
        const g = o.a - 1 - v * 0.12, p = o.v < -0.5 ? Math.sqrt(12 * Math.max(0, g + o.v * 1.6)) : g > 0 ? Math.sqrt(o.v ** 2 + 11 * g) : Math.max(0, o.v - 1.5 + g * 0.6); if (p < pace) { pace = p; room = Math.max(0, g); } }
      if (shut) continue; const [tx, tz] = P(me.a + 9, off * 1.1), L = Math.hypot(tx - c.x, tz - c.z) || 1, nx = (tz - c.z) / L, nz = -(tx - c.x) / L; if (off && W.cast(c.x, c.z, tx, tz) < 1) continue; const kerb = off && !this.road(tx, tz) ? 7 : 0; // the gap behind a row of parked cars is a trap
      const tight = [1.05, -1.05].some((q) => W.cast(c.x + nx * q, c.z + nz * q, tx + nx * q, tz + nz * q) < 1) ? 5 : 0; // the whole car has to fit, not only its middle
      const score = pace - kerb - tight + room * 0.02 - Math.abs(off + this.lane * 1.2) * 0.35 - Math.abs(off - now) * 0.3; if (!best || score > best.score) best = { off, pace, score };
    }
    best ||= { off: now, pace: 3 }; c.swerve = damp(now, best.off, 2.6, 1 / 60); c.held = best.pace < 2 ? (c.held || 0) + 1 / 60 : Math.max(0, (c.held || 0) - 1 / 30); if (best.pace < 2 && c.held < 6) { c.stuck = 0; c.still0 = 0; } if (c.held > 1.5 && this.t > (c.honk || 0)) { c.honk = this.t + 2.5; this.press('KeyH'); }
    return c.held > 6 ? 5 : Math.min(top, best.pace);
  }

  /** Lift a wedged car back onto the nearest free stretch of road, facing where it wants to go. */
  toRoad(c, goal) {
    const near = (this.world.wide ? nodesNear(this.g, c.x, c.z, 250) : this.g.main).map((i) => ({ i, d: Math.hypot(this.g.nodes[i].x - c.x, this.g.nodes[i].z - c.z) })).sort((a, b) => a.d - b.d).slice(0, 25);
    for (const { i } of near) {
      const n = this.g.nodes[i]; if (this.world.walls.resolve(n.x, n.z, 1.7).hit || this.cars.some((o) => o !== c && Math.hypot(o.x - n.x, o.z - n.z) < 6)) continue;
      const next = c === this.car && this.flow?.car && goal === this.targetNode ? this.flow.reach([i]).next[i] : -1, r = goal && next < 0 && route(this.g, i, nearestNode(this.g, goal.x, goal.z)), q = this.g.nodes[next >= 0 ? next : r?.path?.[1] ?? n.adj[0].to]; Object.assign(c, { x: n.x, z: n.z, h: Math.atan2(q.x - n.x, q.z - n.z), vx: 0, vz: 0, f: 0, stuck: 0, held: 0, swerve: 0, rubber: null, gx: undefined, still0: 0 }); if (this.world.wide) c.gy = this.world.wide.on(n.adj[0].e.road, c.x, c.z) ?? this.world.wide.y(c.x, c.z); return true;
    }
    return false;
  }
  /** Seconds since the route last got shorter. Catches driving in circles, which `wedged` cannot see. */
  noProgress(dt) { if (this.best === undefined || this.pathLength < this.best - 6 || this.bestFor !== this.run.i) { this.best = this.pathLength; this.bestFor = this.run.i; this.since = 0; } return this.since = (this.since || 0) + dt; }
  /** Seconds a driven car has gone without getting anywhere. */
  wedged(c, dt) { if (!c.mark || Math.hypot(c.x - c.mark.x, c.z - c.mark.z) > 5) { c.mark = { x: c.x, z: c.z }; c.still0 = 0; } return c.still0 = (c.still0 || 0) + dt; }

  // ---------- traffic ----------
  /** Ways on from a point. The streets that traffic likes come first. */
  hop(adj) { const l = adj.filter((a) => a.fwd || !a.e.road.oneway); return this.world.wide && l.length > 1 ? l.sort((a, b) => this.quiet(a.e.road) - this.quiet(b.e.road)) : l; }
  /** Streets that traffic leaves alone: service roads, and lanes between houses where two cars cannot pass. */
  quiet(r) { return r.kind === 'service' || (!!this.world.wide && r.width < (r.oneway ? 3.4 : 5)); }
  /** Share of the traffic a kind of street gets, 0 to 1. */
  busy(r) { return BUSY[r.kind.replace('_link', '')] ?? 0.2; }
  /** Nothing within r metres of a spot at height y? */
  clear(x, z, y, r) { this.deck ??= this.world.wide?.layers.find((l) => l.name === 'decks') || null; return !this.wallsAt(x, z, y).resolve(x, z, r).hit && !this.deck?.tight(x, z, y, r); }
  /** How far right of the middle a vehicle drives on a street, or null where it would scrape along a wall. Worked out once for each street, direction and lane. */
  fit(e, from, slot = 0, slim = false) {
    const r = e.road, base = r.oneway ? (this.world.wide ? slot * Math.max(0, r.width / 2 - 1.8) : 0) : clamp(r.width / 4, 1.05, 2.6) * this.lane, wide = this.world.wide; if (!wide) return base;
    const key = (from === e.a ? 0 : 3) + slot + 1 + (slim ? 6 : 0), known = e.fits ||= []; if (known[key] !== undefined) return known[key];
    const a = this.g.nodes[from], b = this.g.nodes[from === e.a ? e.b : e.a], L = e.len || 1, dx = (b.x - a.x) / L, dz = (b.z - a.z) / L, n = Math.ceil(L / 2.5); if (!wide.ready((a.x + b.x) / 2, (a.z + b.z) / 2, 14)) return base; // the houses are not there yet
    const free = (off) => { for (let k = 0; k <= n; k++) { const x = a.x + dx * L * k / n - dz * off, z = a.z + dz * L * k / n + dx * off; if (!this.clear(x, z, wide.on(r, x, z) ?? wide.y(x, z), slim ? 0.7 : 1.1)) return false; } return true; };
    const out = (r.oneway ? [base, base * 0.5, 0, 0.5, -0.5, 1, -1, 1.6, -1.6] : [1, 0.8, 0.6, 0.45].map((k) => base * k).filter((o) => slim || Math.abs(o) >= 1)).find(free); return known[key] = out ?? null;
  }
  addMoped(x, z, h) {
    const m = makeMoped(), lean = m.animate, none = { dispose() {} }; m.tail = none; m.wheels = none; m.animate = (dt, c) => lean(dt, c.mode === 'traffic' ? { f: c.f, steer: c.steer, mode: 'player' } : c); this.scene.add(m.root);
    const c = { m, color: 0, x, z, h, vx: 0, vz: 0, f: 0, lat: 0, steer: 0, acc: 0, brake: false, door: 0, mode: 'traffic', stuck: 0, top: 15 }, p = c.driver = makePerson({}); p.root.scale.setScalar(0.9); p.root.position.set(0, -0.38, 0); p.root.rotation.set(0, 0, 0); m.seat.add(p.root); for (let i = 0; i < 20; i++) animatePerson(p, 0.05, { mode: m.pose }); this.cars.push(c); this.placeCar(c); return c;
  }
  spawnTraffic(car, close = false) {
    const wide = this.world.wide; for (let k = 0; k < (wide ? 110 : 60); k++) {
      const e = pick(this.g.local || this.g.edges); if (!e || this.quiet(e.road) || e.len < 6 || (wide && k < 90 && Math.random() > this.busy(e.road))) continue;
      const a = this.g.nodes[e.a], b = this.g.nodes[e.b], x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, p = this.me || this.cars[0], d = Math.hypot(x - p.x, z - p.z);
      if (d < (close && this.yaw !== undefined && this.onScreen({ x, z }) ? 130 : 50) || (close && k < 50 && d > 160) || this.cars.some((c) => c !== car && Math.hypot(c.x - x, c.z - z) < 14)) continue;
      const h = Math.atan2(b.x - a.x, b.z - a.z), slot = pick([-1, 0, 1]), slim = car ? !!car.m.slim : !!wide && this.cars.length % 5 === 4; if (this.fit(e, e.a, slot, slim) === null) continue; const c = car || (slim ? this.addMoped(x, z, h) : this.addCar(x, z, h, pick(CAR_COLORS), 'traffic')); this.locks.free(c); this.hazard(c, false);
      Object.assign(c, { mode: 'traffic', from: e.a, to: e.b, edge: e, s: e.len / 2, h, f: 0, vx: 0, vz: 0, wait: 0, still: 0, off: undefined, cruise: 6.5 + Math.random() * 4.5, next: undefined, slot, side: 0, goal: 0, halt: null, errand: this.t + (c.m.type === 'taxi' ? 5 + Math.random() * 25 : 30 + Math.random() * 240) });
      c.next = this.nextEdge(c); const q = this.lanePoint(c, c.s); c.x = q.x; c.z = q.z; if (this.world.wide) c.gy = this.world.wide.on(e.road, c.x, c.z) ?? this.world.wide.y(c.x, c.z); return c;
    }
  }
  nextEdge(c) {
    const outs = this.hop(this.g.nodes[c.to].adj), on = outs.filter((a) => a.to !== c.from), fits = on.filter((a) => this.fit(a.e, c.to, c.slot, c.m.slim) !== null), n = fits.filter((a) => !this.quiet(a.e.road));
    if (n.length > 1 && this.world.wide) { let sum = 0; for (const a of n) sum += this.busy(a.e.road) + 0.1; let k = Math.random() * sum; for (const a of n) if ((k -= this.busy(a.e.road) + 0.1) <= 0) return a; }
    return n.length ? pick(n) : fits.length ? pick(fits) : outs.find((a) => a.to === c.from) || outs[0] || null;
  }
  /** Where this car will be `s` metres along its edge, running on into the next one, `side` metres right of its lane. */
  lanePoint(c, s, side = c.side || 0) {
    let from = c.from, to = c.to, e = c.edge; if (s > e.len && c.next) { s -= e.len; from = c.to; to = c.next.to; e = c.next.e; }
    const a = this.g.nodes[from], b = this.g.nodes[to], L = e.len || 1, dx = (b.x - a.x) / L, dz = (b.z - a.z) / L, off = (this.fit(e, from, c.slot, c.m.slim) ?? 0) + side * this.lane; s = Math.min(s, L);
    return { x: a.x + dx * s - dz * off, z: a.z + dz * s + dx * off, h: Math.atan2(dx, dz) };
  }
  /** Warning lights on both sides, for whoever has stopped in the road. */
  hazard(c, on) { if (!!c.blinks === on) return; c.blinks = on; c.m.tail?.emissive?.setHex(on ? 0xffa030 : 0xffffff); }
  /** A short tap on the horn. Not everyone at once. */
  toot(c) { if (this.t < (this.tooted || 0) || !this.near(c, 60) || !this.audio.ctx) return false; this.tooted = this.t + 0.5 + Math.random() * 0.8; const A = this.audio, f = c.m.slim ? 520 : 320 + (c.cruise * 97) % 130; for (let i = Math.random() < 0.4 ? 2 : 1; i--;) A.beep(A.panner(c.x, c.z), f, i * 0.17, 0.1, 0.13); return true; }
  /** Can this car move over to `goal` metres right of its lane and stay there for the next `far` metres? */
  gapAt(c, goal, far) {
    const r = c.edge.road, lane = this.fit(c.edge, c.from, c.slot, c.m.slim) ?? 0, off = (lane * this.lane + goal), half = r.width / 2 - (c.m.slim ? 0.5 : 0.95), slim = c.m.slim, y = c.gy ?? 0; if (Math.abs(off) > half) return false; const wrong = !r.oneway && off < (slim ? 0.3 : 0.9);
    const near = this.cars.filter((o) => o !== c && Math.abs(o.x - c.x) < 46 && Math.abs(o.z - c.z) < 46), fx = Math.sin(c.h), fz = Math.cos(c.h);
    if (wrong) for (const o of near) { const ex = o.x - c.x, ez = o.z - c.z, a = ex * fx + ez * fz; if (a > 0 && a < 22 + far && Math.abs(ex * fz - ez * fx) < r.width && Math.cos(o.h - c.h) < -0.3 && (o.f || 0) > 0.4) return false; } // somebody is coming
    for (let d = 1.3; d < far; d += 1.3) { const p = this.lanePoint(c, c.s + d, c.side + (goal - c.side) * Math.min(1, d / 5)); if (!this.clear(p.x, p.z, y, slim ? 0.45 : 0.95)) return false; for (const o of near) for (const k of o.m.slim ? [0] : [-1.4, 0, 1.4]) if (Math.hypot(o.x + Math.sin(o.h) * k - p.x, o.z + Math.cos(o.h) * k - p.z) < (slim || o.m.slim ? 1.5 : 1.75)) return false; for (const q of this.peds) if (Math.abs(q.x - p.x) < 1.2 && Math.abs(q.z - p.z) < 1.2) return false; }
    return true;
  }
  /** What makes it Beirut: service taxis stop wherever somebody might get in, others leave the car in the road with the lights blinking, everyone behind squeezes past, mopeds do so all the time. */
  manners(c, who, gap, dt) {
    const r = c.edge.road, J = this.junction.id, slim = c.m.slim, clearOf = (J[c.to] < 0 || c.edge.len - c.s > 13) && (J[c.from] < 0 || c.s > 7);
    if (c.halt) {
      if (!c.halt.until && (Math.abs(c.goal - c.side) < 0.12 || this.t > c.halt.from + 5) && c.f < 0.3) c.halt.until = this.t + c.halt.stay;
      if (c.halt.until && this.t > c.halt.until && (this.t > c.halt.until + 5 || this.gapAt(c, 0, 12))) { c.halt = null; c.goal = 0; c.errand = this.t + (c.m.type === 'taxi' ? 14 + Math.random() * 40 : 120 + Math.random() * 200); } this.hazard(c, !!c.halt); return;
    }
    if (this.t < (c.think || 0)) return; c.think = this.t + 0.22 + Math.random() * 0.1;
    if (!slim && this.t > c.errand && clearOf && c.f > 1 && !who) {
      c.errand = this.t + 3; const taxi = c.m.type === 'taxi', lane = (this.fit(c.edge, c.from, c.slot) ?? 0) * this.lane, most = r.width / 2 - 1 - lane; if (r.width < 6.5 || /motorway|trunk/.test(r.kind) || this.world.wide.on(r, c.x, c.z) !== undefined || this.cars.filter((o) => o.halt).length > 3) return;
      const to = [most, most * 0.7, most * 0.4].find((q) => q > 0.25 && this.gapAt(c, q, 11)); if (to !== undefined) { c.goal = to; c.halt = { from: this.t, until: 0, stay: taxi ? 3 + Math.random() * 5 : 18 + Math.random() * 25 }; } return;
    }
    const block = who?.m && who.mode !== 'player' ? who : null, slow = block && (block.halt || (block.f || 0) < 0.4 && block.mode !== 'traffic' || (slim ? (block.f || 0) < c.cruise * 0.75 : block.m.slim && (block.f || 0) < 3)), stuck = who && c.still > 2.5 && who === this.car && Math.abs(this.car.f) < 0.5;
    if ((slow || stuck) && (clearOf || slim)) {
      const p = this.lanePoint(c, c.s + gap + 1.5, 0), at = ((who.x - p.x) * -Math.cos(p.h) + (who.z - p.z) * Math.sin(p.h)) * this.lane, need = slim || who.m?.slim ? 1.7 : 2.05; for (const q of slim ? [at - need, at + need] : [at - need]) if (Math.abs(q) < 4.6 && this.gapAt(c, q, Math.min(24, gap + 9))) { c.goal = q; c.past = this.t + 1; return; }
    }
    if (c.goal && !who && this.t > (c.past || 0) && this.gapAt(c, 0, 12)) c.goal = 0;
    if (slim && !who && Math.abs(c.goal) < 0.75) c.goal = Math.sin(this.t * 0.9 + c.cruise * 7) * 0.4 + (r.oneway ? 0 : 0.3);
    if (c.m.type === 'taxi' && c.f > 2 && this.t > (c.honk || 0) && this.near(c, 40)) { const p = this.peds.find((q) => Math.abs(q.x - c.x) < 8 && Math.abs(q.z - c.z) < 8); if (p && this.toot(c)) c.honk = this.t + 6 + Math.random() * 12; } // "service?"
  }
  stepTraffic(c, dt) {
    if (!c.next && !(c.next = this.nextEdge(c))) return this.spawnTraffic(c, true); const wide = this.world.wide, slim = c.m.slim; c.side ??= 0; c.goal ??= 0; c.slot ??= 0; c.errand ??= Infinity;
    const far = Math.hypot(c.x - this.me.x, c.z - this.me.z); if ((far > 175 || (wide && far > 25 && this.fit(c.edge, c.from, c.slot, slim) === null)) && !this.onScreen(c)) return this.spawnTraffic(c, true); // keep the streets around the player busy
    // Look along the lane, not just straight ahead, so cars also stop for things round the bend.
    let gap = 30, who = null; const reach = 7 + c.f * 1.6, pts = []; for (let d = 2.6; d < reach; d += 1.3) pts.push([d, this.lanePoint(c, c.s + d, c.side + (c.goal - c.side) * Math.min(1, d / 5))]);
    const see = (o, r, spots) => { for (const [d, p] of pts) { if (d >= gap) return; for (const k of spots) if (Math.hypot(o.x + Math.sin(o.h) * k - p.x, o.z + Math.cos(o.h) * k - p.z) < r) { gap = d; who = o; return; } } };
    for (const o of this.cars) if (o !== c && Math.abs(o.x - c.x) < 26 && Math.abs(o.z - c.z) < 26) {
      const back = (o.x - c.x) * Math.sin(c.h) + (o.z - c.z) * Math.cos(c.h) < 0; if (back) continue;
      const mutual = o.mode === 'traffic' && o.blocker === c && o.still > c.still; // two cars waiting on each other: one may squeeze past, but never through
      const thin = (slim ? 0.5 : 0) + (o.m.slim ? 0.45 : 0); see(o, (mutual ? 1.6 : o.mode === 'traffic' && (Math.cos(o.h - c.h) < -0.7 || o.halt || (c.goal && Math.cos(o.h - c.h) > 0.7)) ? 1.45 : 1.9) - Math.min(thin, 0.65), o.m.slim ? [-0.6, 0.6] : [-1.5, 0, 1.5]);
    }
    if (this.me.state === 'foot') see(this.me, 1.8, [0]); for (const p of this.others?.walkers || []) if (Math.abs(p.x - c.x) < 26 && Math.abs(p.z - c.z) < 26) see(p, 1.8, [0]);
    for (const p of this.peds) if (Math.abs(p.x - c.x) < 22 && Math.abs(p.z - c.z) < 22) see(p, p.waits ? 0.9 : 1.6, [0]);
    // Junctions: hold a place before driving in, and give way to the player.
    const j = this.junction.id[c.to], left = c.edge.len - c.s; let line = Infinity;
    if (j >= 0 && this.junction.id[c.from] !== j && left < 16) {
      const n = this.g.nodes[c.to], v = this.car, hot = v && Math.abs(v.f) > 3 && Math.hypot(v.x - n.x, v.z - n.z) < 20 && (n.x - v.x) * v.vx + (n.z - v.z) * v.vz > 0 && Math.abs(Math.sin(v.h - c.h)) > 0.5;
      if (hot || !this.locks.take(j, c, this.t)) line = Math.max(0, left - 6);
    }
    if (this.junction.id[c.from] !== j || j < 0) { if (this.junction.id[c.from] < 0 || c.s > 7) this.locks.free(c, left < 16 ? j : -1); }
    if (wide) this.manners(c, who, gap, dt);
    c.blocker = who; c.hurry = Math.max(0, (c.hurry || 0) - dt);
    const room = Math.min(gap - 4.3, line), bend = 1 - Math.min(0.62, Math.abs(wrap(this.lanePoint(c, c.s + 5 + c.f * 0.6).h - c.h)) * 0.75), pace = wide ? 0.72 + 0.62 * this.busy(c.edge.road) : 1, stop = c.halt && (c.halt.until || Math.abs(c.goal - c.side) < 0.12) ? 0 : c.halt ? 2.6 : Infinity, target = room < 0.4 ? 0 : Math.min(stop, c.cruise * pace * bend * (c.hurry ? 1.25 : 1), Math.sqrt(2 * 4.5 * room)), f0 = c.f; c.side += clamp(c.goal - c.side, -1, 1) * Math.min(1, (0.1 + c.f * 0.4) * dt * 1.6);
    c.f = Math.max(0, c.f + clamp(target - c.f, -11 * dt, 3.2 * dt)); c.acc = (c.f - f0) / dt; c.brake = target < f0 - 0.3 || c.f < 0.2; c.s += c.f * dt; if (c.blinks) c.brake = this.t * 1.4 % 1 < 0.5;
    c.still = c.f < 0.3 ? c.still + dt : 0;
    if (c.still > 3.5 && who && (who === this.car || who === this.me) && far < 22 && this.t > (c.honk || 0)) { c.honk = this.t + 4 + Math.random() * 5; this.audio.horn(c.x, c.z); }
    if (wide && c.still > 1.4 && who && !c.halt && this.t > (c.honk || 0)) { c.honk = this.t + 0.8; if (Math.random() < 0.35 && this.toot(c)) c.honk = this.t + 3 + Math.random() * 6; }
    if (c.still > (c.halt ? 60 : 8) && (far > 55 || !this.onScreen(c))) return this.spawnTraffic(c, true);
    if (c.s >= c.edge.len) { const q = c.next; c.s -= c.edge.len; c.from = c.to; c.to = q.to; c.edge = q.e; c.next = this.nextEdge(c); }
    const q = this.lanePoint(c, c.s + Math.min(2.2, c.f * 0.5)), here = this.lanePoint(c, c.s), px = c.x, pz = c.z, k = 1 - Math.exp(-Math.min(6, c.f * 1.1) * dt);
    c.x += (here.x - c.x) * k; c.z += (here.z - c.z) * k;
    const mx = c.x - px, mz = c.z - pz, turn = wrap((Math.hypot(q.x - c.x, q.z - c.z) > 1.2 ? Math.atan2(q.x - c.x, q.z - c.z) * 1 : q.h) - c.h), aim = Math.abs(turn) > 2 ? wrap(q.h - c.h) : turn; c.steer = damp(c.steer, clamp(aim * 1.6, -1, 1), 8, dt); if (c.f > 0.2) c.h = wrap(c.h + aim * (1 - Math.exp(-4.5 * dt)));
    c.vx = mx / dt; c.vz = mz / dt; c.lat = c.steer * c.f * 0.4; c.slip = 0;
  }
  onScreen(o) { const c = this.camera.position, d = Math.hypot(o.x - c.x, o.z - c.z); return d < 140 && Math.abs(wrap(Math.atan2(o.x - c.x, o.z - c.z) - this.yaw)) < 1 && this.world.walls.cast(c.x, c.z, o.x, o.z, 3) === 1; }
  collideCars(dt) {
    for (let i = 0; i < this.cars.length; i++) for (let j = i + 1; j < this.cars.length; j++) {
      const a = this.cars[i], b = this.cars[j]; let dx = b.x - a.x, dz = b.z - a.z;
      if (dx * dx + dz * dz > 30 || (a.mode === 'traffic' && b.mode === 'traffic')) continue; if ((a.mode === 'other' || b.mode === 'other') && !this.others?.bumps(a, b)) continue;
      let best = null; const row = (c) => (c.m.slim ? [-0.6, 0, 0.6] : [-1.35, 0, 1.35]), room = (a.m.slim ? 0.4 : 0.925) + (b.m.slim ? 0.4 : 0.925); // each car is three circles along its length
      for (const p of row(a)) for (const q of row(b)) {
        const x = b.x + Math.sin(b.h) * q - a.x - Math.sin(a.h) * p, z = b.z + Math.cos(b.h) * q - a.z - Math.cos(a.h) * p, d = Math.hypot(x, z);
        if (d < room && (!best || d < best.d)) best = { d, nx: x / (d || 1), nz: z / (d || 1) };
      }
      if (!best) continue;
      const push = (room - best.d) / 2; a.x -= best.nx * push; a.z -= best.nz * push; b.x += best.nx * push; b.z += best.nz * push;
      const rel = (b.vx - a.vx) * best.nx + (b.vz - a.vz) * best.nz;
      if (rel >= 0) continue;
      const J = -rel * (a.cop || b.cop ? 0.3 : 0.6), torque = clamp(-rel * 0.035, 0, 0.4); for (const [c, k] of [[a, -1], [b, 1]]) c.h = wrap(c.h + (best.nx * Math.cos(c.h) - best.nz * Math.sin(c.h)) * k * torque * 0.35); // a side hit spins the car a little
      a.vx -= best.nx * J; a.vz -= best.nz * J; b.vx += best.nx * J; b.vz += best.nz * J;
      for (const c of [a, b]) if (c.mode === 'traffic' && -rel > 1.5) { this.release(c, 'bumped'); c.timer = 2.2; }
      if (-rel > 3) {
        const hx = (a.x + b.x) / 2, hz = (a.z + b.z) / 2; if (this.near({ x: hx, z: hz }, 80)) { this.fx.sparks(hx, this.y(hx, hz), hz, Math.min(30, -rel * 2.5), a.vx, a.vz); this.fx.dust(hx, this.y(hx, hz), hz, 4); }
        const mine = a === this.car || b === this.car, other = a === this.car ? b : a;
        if (mine) { this.crash(-rel); if (!this.auto && other.driver && !other.cop && -rel > 6) { this.addHeat(0.5); this.say(other, pick(YELPS)); } }
      }
    }
  }

  // ---------- pedestrians ----------
  /** Put a person on the street: beside `near` (someone thrown out of a car), or on a pavement around the player. */
  spawnPed(ped, near, quiet = false) {
    let at = near ? null : this.crowd.street(quiet, ped); if (at && this.keen && houseAt(this.world.wide, at.x, at.z)) at = null; const q = near || at || this.me, p = ped || { ...makePerson({ look: this.crowd.outfit(q.x, q.z) }), y: 0, vy: 0 }; if (!ped) { this.scene.add(p.root); this.peds.push(p); }
    const side = Math.random() < 0.5 ? 1 : -1, base = { side, walk: 1.05 + Math.random() * 0.75, fear: near ? 7 : 0, speed: 0, trip: 0, waits: false, held: 0, veer: 0, drift: Math.random() * 1.6 - 0.8, balk: 0, cx: undefined, gy: undefined, stay: null, lost: 0 };
    if (near) return Object.assign(p, base, { x: near.x, z: near.z, from: null, to: nearestNode(this.pg, near.x, near.z), h: 0 });
    if (!at && p.to === undefined) { const i = this.pg.main[0]; Object.assign(p, { x: this.pg.nodes[i].x, z: this.pg.nodes[i].z, h: 0, from: null, to: i }); } Object.assign(p, base, at || { lost: 1 }); return p; // nowhere quiet right now: wait unseen and try again
  }
  dodge(p, c) {
    if (p.jump > 0) return;
    const dx = p.x - c.x, dz = p.z - c.z, s = Math.sign(dx * Math.cos(c.h) - dz * Math.sin(c.h)) || 1;
    p.jump = 0.75; p.jx = Math.cos(c.h) * s * 6.5; p.jz = -Math.sin(c.h) * s * 6.5; p.vy = 3; p.fear = 3.5;
    if (Math.random() < 0.6) this.say(p, pick(YELPS));
  }
  /** Where to walk at the end of a street: off the carriageway on the chosen side, stopping short of a junction. Remembered per street. */
  pavement(from, to, e, side) {
    const key = `${from},${to},${side}`, m = this.paves ||= new Map(); let out = m.get(key); if (out) return out; if (m.size > 1500) m.clear();
    const a = this.pg.nodes[from], b = this.pg.nodes[to], L = e.len || 1, dx = (b.x - a.x) / L, dz = (b.z - a.z) / L, wide = b.adj.length > 2 ? Math.max(...b.adj.map((q) => q.e.road.width)) / 2 + 1.2 : 0, back = Math.min(wide, L * 0.6), base = e.road.width / 2 + 1.5;
    const lane = /^(pedestrian|footway|path|steps|cycleway)$/.test(e.road.kind), w = e.road.width; // nobody hugs the edge of a street that has no cars
    const at = (off, k) => ({ x: a.x + dx * k - dz * off, z: a.z + dz * k + dx * off }), clear = (q) => !this.road(q.x, q.z) && this.world.walls.cast(b.x, b.z, q.x, q.z, LOW) === 1 && !this.world.walls.resolve(q.x, q.z, 0.5).hit && !(this.keen && houseAt(this.world.wide, q.x, q.z));
    for (const off of lane ? [w * 0.22, w * 0.08, 0, -w * 0.2] : [base, base + 1.6, base + 3.5, -base, base + 6, -base - 2.5, base + 9]) { const q = at(off * side, L - back); if (clear(q)) { out = q; break; } }
    if (!out && this.world.wide) for (const off of [w * 0.3, w * 0.15, 0]) { const q = at(off * side, L - back); if (this.world.walls.cast(b.x, b.z, q.x, q.z, LOW) === 1 && !this.world.walls.resolve(q.x, q.z, 0.45).hit) { out = q; break; } } // no pavement between the houses: walk in the lane
    m.set(key, out ||= at(this.keen ? 0 : base * side, L - back)); return out;
  }
  /** Is this person being hit by a moving vehicle? */
  struck(o, c, least = 3.2) { const v = Math.hypot(c.vx, c.vz); if (v < least) return false; const [l, w] = c.m.half || [2.35, 1.05], dx = o.x - c.x, dz = o.z - c.z; return Math.abs(dx * Math.sin(c.h) + dz * Math.cos(c.h)) < l + 0.25 && Math.abs(dx * Math.cos(c.h) - dz * Math.sin(c.h)) < w + 0.15 && dx * c.vx + dz * c.vz > 0; }
  /** Knocks someone over for t seconds, sliding the way they were pushed. No blood. */
  knock(p, vx, vz, t) { const v = Math.hypot(vx, vz) || 1, s = Math.min(v, 11) * 0.75; p.down = { t, age: 0, vx: vx / v * s, vz: vz / v * s, hop: Math.min(0.7, v * 0.06) }; p.h = Math.atan2(-vx, -vz); p.speed = p.moved = 0; this.audio.thud(3 + Math.min(4, v * 0.4)); this.fx.dust(p.x, this.y(p.x, p.z), p.z, 5); }
  /** Moves and draws someone who is on the ground. Returns true once they are back on their feet. */
  stepDown(p, dt) {
    const d = p.down, r = p.root || p.p.root; d.age += dt; d.t -= dt; const k = Math.exp(-3.2 * dt); p.x += d.vx * dt; p.z += d.vz * dt; d.vx *= k; d.vz *= k; const w = this.world.walls.resolve(p.x, p.z, 0.35); p.x = w.x; p.z = w.z;
    const fall = clamp(d.age / 0.42, 0, 1), rise = clamp(d.t / 0.7, 0, 1), flat = Math.min(fall * fall, rise); r.position.set(p.x, this.footY(p, dt) + Math.sin(fall * Math.PI) * d.hop, p.z); r.rotation.y = p.h; layDown(p.p || p, flat); animatePerson(p.p || p, dt, { mode: 'down' });
    if (d.t > 0) return false; p.down = null; r.rotation.x = 0; return true;
  }
  stepPed(p, dt) {
    if (p.down) { const gone = p.down.age > 14 && (!this.onScreen(p) || Math.hypot(p.x - this.me.x, p.z - this.me.z) > 70); p.root.visible = true; if (gone) { p.down = null; p.root.rotation.x = 0; this.spawnPed(p, null, true); } else this.stepDown(p, dt); return; }
    if (this.car && p.y < 0.8 && this.struck(p, this.car)) { if (p.stay) this.crowd.leave(p); this.knock(p, this.car.vx, this.car.vz, 1e6); p.y = p.vy = p.jump = 0; this.addHeat(1); for (const o of this.peds) if (o !== p && !o.down && Math.hypot(o.x - p.x, o.z - p.z) < 18) { o.fear = 5; if (Math.random() < 0.3) this.say(o, pick(YELPS)); } return; }
    for (const c of this.cars) { // most people leap clear; about half are too slow for the player
      const sp = Math.hypot(c.vx, c.vz); if (sp < 3 || p.jump > 0) continue;
      const dx = p.x - c.x, dz = p.z - c.z, ahead = (dx * c.vx + dz * c.vz) / sp;
      if (ahead > -1 && ahead < 3 + sp * 0.45 && Math.abs(dx * c.vz - dz * c.vx) / sp < 1.7 && (c !== this.car || (p.quick ??= Math.random() < 0.5))) this.dodge(p, c);
    }
    p.fear = Math.max(0, p.fear - dt); const x0 = p.x, z0 = p.z; if (p.stay && p.fear > 0) this.crowd.leave(p);
    if (p.jump > 0) {
      p.jump -= dt; p.x += p.jx * dt; p.z += p.jz * dt; p.speed = 4;
    } else if (p.stay) { p.speed = 0; p.h = wrap(p.h + wrap(p.stay.h - p.h) * (1 - Math.exp(-5 * dt)));
    } else {
      const away0 = Math.hypot(p.x - this.me.x, p.z - this.me.z), e = this.pg.nodes[p.to]; let tx = e.x, tz = e.z; const a = p.from != null ? this.pg.nodes[p.from] : null, link = a && a.adj.find((q) => q.to === p.to);
      if (link) { const q = this.pavement(p.from, p.to, link.e, p.side), L = link.e.len || 1, ox = -(e.z - a.z) / L * p.drift, oz = (e.x - a.x) / L * p.drift, off = !this.road(q.x + ox, q.z + oz); tx = q.x + (off ? ox : 0); tz = q.z + (off ? oz : 0); } // everyone keeps their own line
      if (p.fresh) { p.x = tx; p.z = tz; p.fresh = false; }
      const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz); p.trip = (p.trip || 0) + dt;
      if (d < 1.4 || p.trip > 40) { // carry on along the same pavement; only a junction offers a real choice
        const n = e.adj.filter((q) => q.to !== p.from), q = pick(n.length ? n : e.adj), b = this.pg.nodes[q.to], L = q.e.len || 1, sx = -(b.z - e.z) / L, sz = (b.x - e.x) / L; p.trip = 0;
        if (e.adj.length > 2 || !link) p.side = (p.x - e.x) * sx + (p.z - e.z) * sz >= 0 ? 1 : -1; // take the near side, so crossings stay at the corner
        p.from = p.to; p.to = q.to;
      }
      if ((p.look = (p.look || 0) - dt) < 0) { // at the kerb: look before stepping out
        p.look = 0.2; const h = Math.atan2(dx, dz), sx = Math.sin(h), cz = Math.cos(h), kerb = !this.road(p.x, p.z) && this.road(p.x + sx * 1.3, p.z + cz * 1.3);
        p.waits = kerb && p.fear <= 0 && (p.held || 0) < 7 && this.cars.some((c) => { const v = Math.hypot(c.vx, c.vz); if (v < 2) return false; const rx = p.x + sx * 3 - c.x, rz = p.z + cz * 3 - c.z, t = (rx * c.vx + rz * c.vz) / (v * v); return t > 0 && t < 2.6 && Math.abs(rx * c.vz - rz * c.vx) / v < 4; });
        p.held = p.waits ? (p.held || 0) + 0.2 : 0;
        p.block = !p.fear && this.peds.some((o) => o !== p && (o.x - p.x) * sx + (o.z - p.z) * cz > 0 && Math.hypot(o.x - p.x, o.z - p.z) < 0.9);
      }
      p.speed = damp(p.speed, p.waits ? 0 : p.fear > 0 ? 5 : p.walk * (p.block ? 0.55 : 1), 6, dt); if ((p.check = (p.check ?? 1) - dt) < 0) { if (!p.waits && p.cx !== undefined && Math.hypot(p.x - p.cx, p.z - p.cz) < 0.35) { p.veer = (p.balk = (p.balk || 0) + 1) % 2 ? 1.3 : -1.3; if (p.balk > 4) { p.balk = 0; if (away0 > 30 && !this.onScreen(p)) return this.spawnPed(p, null, true); [p.from, p.to] = [p.to, p.from ?? p.to]; } } else { p.veer = 0; p.balk = 0; } p.cx = p.x; p.cz = p.z; p.check = 1; } // something in the way: step round it, then give up and turn back
      p.h = wrap(p.h + wrap(Math.atan2(dx, dz) + (p.veer || 0) - p.h) * (1 - Math.exp(-(p.fear > 0 ? 8 : 4.5) * dt)));
      p.x += Math.sin(p.h) * p.speed * dt; p.z += Math.cos(p.h) * p.speed * dt;
      const part = (o, r) => { const ox = p.x - o.x, oz = p.z - o.z, q = Math.hypot(ox, oz); if (q > 1e-3 && q < r) { const k = (r - q) * 0.5; p.x += ox / q * k; p.z += oz / q * k; } };
      for (const o of this.peds) if (o !== p && Math.abs(o.x - p.x) < 0.7 && Math.abs(o.z - p.z) < 0.7) part(o, 0.65);
      if (this.me.state === 'foot') part(this.me, 0.7);
      for (const c of this.cars) if (Math.abs(c.x - p.x) < 4 && Math.abs(c.z - p.z) < 4) this.aroundCar(p, c, 0.3);
    }
    if (!p.stay) { const w = this.world.walls.resolve(p.x, p.z, 0.35); p.x = w.x; p.z = w.z; }
    p.vy -= 14 * dt; p.y = Math.max(0, p.y + p.vy * dt); if (!p.y) p.vy = 0;
    const away = Math.hypot(p.x - this.me.x, p.z - this.me.z);
    if (!p.stay && ((!this.world.wide && Math.hypot(p.x, p.z) > WORLD_R + 20) || p.lost || (away > 95 && p.fear <= 0 && !this.onScreen(p))) && (p.retry = (p.retry || 0) - dt) < 0) { p.retry = 0.4; if (p.lost || away > 95) return this.spawnPed(p, null, true); }
    p.moved = damp(p.moved || 0, p.y > 0.05 ? p.speed : Math.min(p.speed + 0.3, Math.hypot(p.x - x0, p.z - z0) / dt), 12, dt);
    p.root.visible = !p.lost && away < 150; p.root.position.set(p.x, this.footY(p, dt) + p.y + (p.stay?.lift || 0), p.z); p.root.rotation.y = p.h;
    if (away < 100) animatePerson(p, dt, { speed: p.moved, mode: p.y > 0.05 ? 'jump' : p.fear > 0 ? 'panic' : p.stay ? p.stay.mode : 'move' });
  }
  /** Push a walker out of a car's footprint. */
  aroundCar(o, c, pad = 0) {
    const [l, w] = c.m.half || [2.35, 1.2], L = l + pad * 0.5, W = w + pad * 0.5, dx = o.x - c.x, dz = o.z - c.z, a = dx * Math.sin(c.h) + dz * Math.cos(c.h), s = dx * Math.cos(c.h) - dz * Math.sin(c.h);
    if (Math.abs(a) > L || Math.abs(s) > W) return;
    if (L - Math.abs(a) < W - Math.abs(s)) { const k = (Math.sign(a) || 1) * L - a; o.x += Math.sin(c.h) * k; o.z += Math.cos(c.h) * k; } else { const k = (Math.sign(s) || 1) * W - s; o.x += Math.cos(c.h) * k; o.z -= Math.sin(c.h) * k; }
  }

  // ---------- police ----------
  addHeat(n) { if (this.standoff || !this.sides) return; const was = Math.ceil(this.heat); this.heat = clamp(Math.max(this.heat, 0) + n, 0, 3); if (Math.ceil(this.heat) > was) { this.ui.toast('The neighbourhood patrol wants a word'); this.calm = 0; } }
  stepPolice(dt) {
    const stars = Math.ceil(this.heat), me = this.car || this.me;
    while (this.cops.length < stars) {
      const far = nodesNear(this.g, me.x, me.z, 220).filter((i) => { const n = this.g.nodes[i]; return Math.hypot(n.x - me.x, n.z - me.z) > 80; });
      const n = this.g.nodes[pick(far.length ? far : this.g.main)], q = this.g.nodes[n.adj[0].to];
      const c = this.addCar(n.x, n.z, Math.atan2(q.x - n.x, q.z - n.z), 0, 'cop', true); c.think = 0; this.cops.push(c);
    }
    this.stepLeaving(dt); if (!stars) { this.sendAway(); this.bust = 0; this.chase = 0; return; } if (this.arrest) return;
    let seen = false, closest = Infinity;
    for (const c of this.cops) {
      const d = Math.hypot(me.x - c.x, me.z - c.z), los = d < 75 && this.world.walls.cast(c.x, c.z, me.x, me.z, LOW) === 1;
      closest = Math.min(closest, d); seen ||= los;
      if (los && d < 45) c.path = [{ x: c.x, z: c.z }, { x: me.x, z: me.z }];
      else if ((c.think -= dt) <= 0 || !c.path) { c.think = 0.8; const r = route(this.g, nearestNode(this.g, c.x, c.z), nearestNode(this.g, me.x, me.z)); c.path = r ? r.path.map((i) => this.g.nodes[i]) : [me]; }
      const pace = Math.hypot(me.vx || 0, me.vz || 0); // pull up beside a stopped player rather than ramming them
      if (d < 11 && pace < 5) this.drive(c, { gas: clamp(-c.f, -1, 1) * (d > 6.5 && c.f < 3 ? -0.4 : 1) }, dt); else { const ahead = this.cops.some((o) => o !== c && Math.hypot(o.x - c.x, o.z - c.z) < 9 && (o.x - c.x) * Math.sin(c.h) + (o.z - c.z) * Math.cos(c.h) > 0); if (this.wedged(c, dt) > 6 && !this.onScreen(c)) { this.toRoad(c, me); c.path = null; continue; } this.follow(c, c.path, dt, ahead ? Math.max(4, pace - 1) : d < 13 ? Math.max(6, pace - 0.5) : d < 24 ? clamp(pace + 4, 8, 23) : 23); } // follow in line, a car length apart
    }
    const slow = this.car ? Math.abs(this.car.f) < 2 : true;
    this.bust = closest < 8 && slow && this.t > (this.grace || 0) ? this.bust + dt : Math.max(0, this.bust - dt * 2);
    if (this.bust > 3) { const cop = this.cops.reduce((a, b) => (Math.hypot(a.x - me.x, a.z - me.z) < Math.hypot(b.x - me.x, b.z - me.z) ? a : b)), fine = Math.min(this.cash, 100); this.cash -= fine; this.arrest = { t: 0, cop }; this.auto = false; for (const c of this.cops) c.vx = c.vz = c.f = 0; this.audio.fail(); this.screens.busted(fine ? `The patrol fines you $${fine} and lets you go` : 'The patrol lets you off with a lecture'); return; }
    this.chase = seen ? 99 : (this.chase || 0) + dt; // they only give up once they have found you, or after a long search
    if (!seen && closest > 40 && this.chase > 30 / (this.city?.cool || 1)) { this.calm += dt; if (this.calm > 3) { this.heat -= dt * 0.16 * (this.city?.cool || 1); if (this.heat <= 0) { this.heat = 0; this.ui.toast('You lost them'); } } } else this.calm = 0;
  }

  /** The patrol has you: a few seconds on their car, then everyone goes their own way. */
  stepArrest(dt) { const a = this.arrest; if (!a) return; if ((a.t += dt) < 3.2) return; this.arrest = null; this.heat = 0; this.bust = 0; this.calm = 0; this.screens.busted(null); if (this.run?.kind === 'escape' && this.run.fail('Busted')) this.missionFailed(); }
  /** Patrol cars drive off down the road and only vanish once nobody can see them. */
  sendAway() { this.cops.forEach((c, i) => { c.path = null; c.gone = -0.1 * i; this.leaving.push(c); }); this.cops = []; } // a tenth of a second apart, so that no single picture has to wait for all their ways
  stepLeaving(dt) { this.leaving = this.leaving.filter((c) => { if (c === this.car || !this.cars.includes(c)) return false; c.gone += dt; if (!c.path && c.gone >= 0) c.path = wayOff(this.g, c.x, c.z); if (c.path) this.follow(c, c.path, dt, 11); else this.drive(c, {}, dt); if ((c.gone > 4 && !this.onScreen(c)) || c.gone > 40) { this.removeCar(c); return false; } return true; }); }

  // ---------- player ----------
  useCar() {
    const me = this.me;
    if (me.state === 'car') {
      if (Math.abs(this.car.f) > 6) return this.ui.toast('Slow down to get out');
      const c = this.car, room = (k) => { const d = this.doorPoint(c, k, 1.95 + (c.m.wide || 0)); return this.world.walls.cast(c.x, c.z, d.x, d.z) === 1; };
      me.exit = room(1) ? 1 : room(-1) ? -1 : 0; if (!me.exit) return this.ui.toast('No room to get out here');
      me.state = 'exiting'; me.anim = 0; this.auto = false; return;
    }
    if (me.state !== 'foot' || me.y > 0) return;
    let best = null, bd = 6.5;
    for (const c of this.cars) { const d = Math.hypot(c.x - me.x, c.z - me.z); if ((!c.cop || this.city) && c.mode !== 'queue' && c.mode !== 'other' && d < bd && Math.hypot(c.vx, c.vz) < 12 && this.world.walls.cast(me.x, me.z, c.x, c.z, LOW) === 1) { bd = d; best = c; } }
    if (!best) return this.ui.toast('No unlocked car close enough');
    const c = best; me.state = 'entering'; me.anim = 0; me.target = c; const dr = this.doorPoint(c); me.via = this.world.walls.cast(c.x, c.z, dr.x, dr.z, LOW) === 1 && this.world.walls.cast(me.x, me.z, dr.x, dr.z, LOW) === 1 ? 1 : -1; me.sx = me.x; // a door against a wall: climb in from the other side
    me.sz = me.z;
    const driver = !!c.driver; if (driver) {
      const p = c.driver; c.driver = null; c.m.seat.remove(p.root); p.root.scale.setScalar(1);
      const d = this.doorPoint(c, -1), w = this.world.walls.resolve(d.x, d.z, 0.4), ped = Object.assign(p, { y: 0, vy: 0 });
      this.scene.add(p.root); this.peds.push(ped); this.spawnPed(ped, w); this.say(ped, pick(TAKEN)); if (!this.city) this.addHeat(1);
    }
    this.city?.took(c, driver); // what it costs depends on whose it was
    this.release(c, 'parked'); c.vx = c.vz = c.f = 0;
  }
  doorPoint(c, s = 1, out = 1.45 + (c.m.wide || 0)) { const k = this.lane * s; return { x: c.x + Math.cos(c.h) * out * k - Math.sin(c.h) * 0.15, z: c.z - Math.sin(c.h) * out * k - Math.cos(c.h) * 0.15 }; }
  stepMe(dt) {
    const me = this.me; if (this.city?.day?.scene) return this.city.day.hold(dt); if (me.state === 'entering' || me.state === 'exiting') me.gx = undefined;
    let [ix, iz] = this.arrest || me.down ? [0, 0] : this.axis(); if (this.arrest && this.car) { this.car.vx *= Math.exp(-4 * dt); this.car.vz *= Math.exp(-4 * dt); }
    let mode = 'move', turn = 0;
    if (me.state === 'foot') {
      const run = this.down('ShiftLeft', 'ShiftRight') || this.pad.run || this.touch.run, len = Math.min(1, Math.hypot(ix, iz)); let want = len * (run ? 9 : 5); if (this.standoff) want = this.standoff.pace(want);
      if (len > 0.05) { const h = this.yaw + Math.atan2(-ix, iz), diff = wrap(h - me.h); want *= clamp(0.35 + 0.65 * Math.cos(diff), 0.12, 1); me.h = wrap(me.h + clamp(diff * (1 - Math.exp(-10 * dt)), -9 * dt, 9 * dt)); turn = clamp(diff, -1, 1); }
      me.speed += clamp(want - me.speed, -(want < 0.1 ? 26 : 20) * dt, (me.speed < 3 ? 22 : 12) * dt); if (me.speed < 0.05 && !want) me.speed = 0;
      const ox = me.x, oz = me.z; me.x += Math.sin(me.h) * me.speed * dt; me.z += Math.cos(me.h) * me.speed * dt;
      for (const c of this.cars) this.aroundCar(me, c);
      if (!me.y) { me.stride = (me.stride || 0) + me.speed * dt; if (me.stride > (me.speed > 6 ? 1.5 : 0.95)) { me.stride = 0; this.audio.step(this.surface(me.x, me.z), me.speed > 6); if (me.speed > 6 && Math.random() < 0.4) this.fx.emit(me.x, this.y(me.x, me.z) + 0.05, me.z, { t: 0.5, r: 0.5, g: 0.45, b: 0.38, a: 0.18, size: 0.25, grow: 1.6, vy: 0.4 }); } }
      const W = this.wallsAt(me.x, me.z, me.gy); let w = W.resolve(me.x, me.z, 0.38);
      if (w.hit && len > 0.05) { // facing something narrow: slip round whichever side is open instead of pushing at it
        const fx = Math.sin(me.h), fz = Math.cos(me.h); if (fx * w.hit[0] + fz * w.hit[1] < -0.55 && W.cast(me.x, me.z, me.x + fx * 1.3, me.z + fz * 1.3) < 1) {
          if (!(this.t < me.slideT)) { const open = (q) => { for (let r = 0.5; r < 2.4; r += 0.3) { const x = me.x + fz * r * q, z = me.z - fx * r * q; if (W.cast(me.x, me.z, x, z) < 1) return 9; if (W.cast(x, z, x + fx * 1.8, z + fz * 1.8) === 1) return r; } return 9; }, a = open(1), b = open(-1); me.slide = Math.min(a, b) > 8 ? 0 : a <= b ? 1 : -1; me.slideT = this.t + 0.9; }
          const v = Math.min(want, 4) * 0.8 * dt * me.slide; w = W.resolve(w.x + fz * v, w.z - fx * v, 0.38);
        }
      }
      me.x = w.x; me.z = w.z;
      const wide = this.world.wide, d = wide ? 0 : Math.hypot(me.x, me.z); if (wide?.closed(me.x, me.z)) { me.x = ox; me.z = oz; }
      if (d > WORLD_R - 1) { me.x *= (WORLD_R - 1) / d; me.z *= (WORLD_R - 1) / d; if (this.t > (this.edgeT || 0)) { this.edgeT = this.t + 8; this.ui.toast('Closed for works. The neighbourhood is the other way'); } }
      me.vy -= 14 * dt; me.y = Math.max(0, me.y + me.vy * dt); if (!me.y) { if (me.vy < -3) this.audio.step(this.surface(me.x, me.z), true); me.vy = 0; } else mode = 'jump';
      if (me.speed > 0.5 && Math.hypot(me.x - ox, me.z - oz) < me.speed * dt * 0.3) me.speed = Math.max(me.speed * Math.exp(-6 * dt), 0.4); // no running on the spot against a wall
    } else if (me.state === 'entering') { // walk to the door, pull it open, swing in, shut it
      const c = me.target; me.anim += dt; c.vx = c.vz = 0; const d = this.doorPoint(c, me.via), k = clamp(me.anim / 0.45, 0, 1), q = clamp((me.anim - 0.75) / 0.4, 0, 1);
      const seat = this.doorPoint(c, me.via, 0.36); c.door = me.via > 0 && me.anim > 0.4 && me.anim < 1.15 ? 1 : 0;
      const x0 = me.x; const z0 = me.z;
      me.x = me.sx + (d.x - me.sx) * k + (seat.x - d.x) * q; me.z = me.sz + (d.z - me.sz) * k + (seat.z - d.z) * q; me.y = 0.15 * q;
      if (k < 1) { me.speed = Math.hypot(me.x - x0, me.z - z0) / dt; if (me.speed > 0.5) me.h = Math.atan2(d.x - me.sx, d.z - me.sz); } else { me.h = wrap(me.h + wrap(c.h - me.h) * (1 - Math.exp(-9 * dt))); mode = q > 0.15 ? c.m.pose || 'sit' : 'reach'; }
      if (me.anim > 1.2) { me.state = 'car'; this.car = c; c.mode = 'player'; c.door = 0; c.m.seat.add(me.root); me.root.scale.setScalar(0.9); this.audio.door(); this.ui.car(true); }
    } else if (me.state === 'exiting') {
      const c = this.car; me.anim += dt; c.door = me.anim < 0.75 && me.exit > 0 ? 1 : 0; this.drive(c, { gas: clamp(-c.f, -1, 1) }, dt); mode = me.anim < 0.3 ? c.m.pose || 'sit' : 'reach';
      if (me.root.parent !== this.scene) { this.scene.add(me.root); me.root.scale.setScalar(1); }
      const seat = this.doorPoint(c, me.exit, 0.36), d = this.doorPoint(c, me.exit), q = clamp((me.anim - 0.25) / 0.45, 0, 1); me.h = c.h;
      me.x = seat.x + (d.x - seat.x) * q; me.z = seat.z + (d.z - seat.z) * q; me.y = 0.15 * (1 - q);
      if (me.anim > 0.95) { const w = this.world.walls.resolve(me.x, me.z, 0.38); me.x = w.x; me.z = w.z; me.y = 0; me.vy = 0; me.speed = 0; me.state = 'foot'; me.gx = c.x; me.gz = c.z; c.mode = 'parked'; c.door = 0; this.car = null; this.audio.door(); this.ui.car(false); }
    } else {
      const c = this.car, path = this.auto && this.path;
      if (Math.abs(iz) > 0.3 || Math.abs(ix) > 0.3) this.auto = false;
      if (path && this.auto) { // no headway: back up and take another run at it, and only then lift the car out
        c.idle = this.heat > 0 && Math.abs(c.f) < 1 ? (c.idle || 0) + dt : Math.min(0, c.idle || 0); if (c.idle > 1.2) { c.idle = -2.5; c.held = 3; c.stuck = 1.3; c.brush = this.t + 4; } // never sit still with the patrol about
        const slow = Math.max(this.wedged(c, dt), this.noProgress(dt)); if (slow > 2.5 && Math.abs(c.f) < 1.5) c.brush = this.t + 3; if (slow < 5) c.backed = 0; else if (slow > 7 && c.backed < 1) { c.backed = 1; c.stuck = 1.3; } else if (slow > 11 && c.backed < 2) { c.backed = 2; c.stuck = 1.3; c.brush = this.t + 4; this.reroute(true); }
        if (slow > 19) this.blink(() => { if (this.car === c && this.toRoad(c, this.targetNode)) { this.best = undefined; this.reroute(true); } });
      }
      if (path && this.auto && this.keen && pilot(this, c, { escape: 24, race: 22 }[this.run?.kind] || 18, dt)); else if (path && this.auto) this.follow(c, [...path, this.targetNode], dt, this.clearAhead(c, { escape: 24, race: 22 }[this.run?.kind] || 18), true); else this.drive(c, { gas: iz, steer: -ix, hand: this.down('Space') || this.pad.hand > 0.5 || this.touch.hand, top: c.top }, dt);
      Object.assign(c, gearbox(c.f, c.gear)); if (c.slip > 5 && Math.abs(c.f) > 6) { c.drift = (c.drift || 0) + dt; } else { if (c.drift > 1.2) { const n = Math.round(c.drift * 20); this.cash += n; this.ui.toast(`Drift! +$${n}`); } c.drift = 0; }
      me.x = c.x; me.z = c.z; mode = c.m.pose || 'sit'; turn = -c.steer * -1;
      me.root.position.set(0, -0.38, 0); me.root.rotation.y = 0;
    }
    if (me.state !== 'car' && !me.down) { me.root.position.set(me.x, this.footY(me, dt) + me.y, me.z); me.root.rotation.y = me.h; }
    if (me.state === 'foot') { const v = Math.hypot(me.x - (me.px ?? me.x), me.z - (me.pz ?? me.z)) / dt; me.moved = damp(me.moved || 0, Math.min(v, me.speed + 0.5), 14, dt); if (me.moved < 0.15) me.moved = 0; } me.px = me.x; me.pz = me.z; // legs follow the ground really covered
    animatePerson(me, dt, { speed: me.state === 'foot' && !me.y ? me.moved : me.speed, mode: me.down ? 'down' : mode, turn, hold: me.state === 'foot' && this.standoff?.live && !this.iqos.on ? this.standoff.hold() : null });
    this.iqos.step(dt); if (me.girl) poseGirl(me, dt, { busy: me.state !== 'foot' || me.down || this.iqos.fade > 0 || this.others?.waving > 0, still: me.moved < 0.3 }); if (this.others?.waving > 0 && me.state === 'foot' && !this.iqos.on) wave(me, this.others.waving);
  }

  surface(x, z) { return this.road(x, z) ? 'asphalt' : this.lawns.some((a) => inRing(x, z, a.pts)) ? 'grass' : 'stone'; }

  // ---------- missions ----------
  startMission(m) { this.run = new MissionRun(m, this.world.places); this.beginStep(); }
  beginStep(retry = false) {
    if (this.run.city) return this.city.begin(retry);
    const t = this.run.target; this.targetNode = this.g.nodes[t.node]; this.reroute(true);
    this.run.begin(this.pathLength, retry); this.beacon.visible = true; const tn = this.targetNode; this.beacon.position.set(tn.x, Math.max(...[[0, 0], [4.8, 0], [-4.8, 0], [0, 4.8], [0, -4.8]].map(([a, b]) => this.y(tn.x + a, tn.z + b))), tn.z); // clear of the kerbs it spans
    this.subject = this.run.kind === 'photo' ? { ...t, h: this.finds.find((f) => f.name === t.name)?.h || 6 } : null;
    if (this.run.kind === 'escape') { this.grace = this.t + 8; if (this.heat < 1.5) this.addHeat(2); } // a moment to get going
    this.ui.objective(this.run);
  }
  /** Keep to the route we have while we are on it. A fresh one from the nearest node can point behind the car, and would then flip back and forth. */
  reroute(force) {
    if (!this.run?.target) { this.path = null; return; }
    const T = this.run.target, walk = !!this.me.girl && !this.car && Math.hypot(this.me.x, this.me.z) < 800, G = walk ? this.pg : this.g, to = walk ? T.foot ??= nearestNode(this.pg, T.x ?? this.g.nodes[T.node].x, T.z ?? this.g.nodes[T.node].z) : T.node; // the Matcha Girl is shown the way through the streets closed to cars, which are only known downtown
    if (walk) { const d = Math.hypot(T.x - this.me.x, T.z - this.me.z); if (this.world.walls.cast(this.me.x, this.me.z, T.x, T.z, LOW) === 1) { this.path = [{ x: T.x, z: T.z }]; this.pathTo = null; this.pathLength = d; return; } } // straight across an open square
    if (!force && this.path?.length && this.pathTo === to && this.onFoot === walk) {
      const p = along(this.path, this.me.x, this.me.z); if (p.off < (this.car ? 9 : 14)) { if (p.i) this.path = this.path.slice(p.i); this.pathLength = p.left + p.off; return; }
    }
    if (!force && this.t < (this.nextRoute || 0)) return;
    this.nextRoute = this.t + 0.7; const N = G.nodes, c = this.car, W = this.world.walls; if (this.flow?.to !== to || this.flow.car !== !!c || this.onFoot !== walk) this.flow = Object.assign(field(G, to, c ? 5 : 1, !walk), { car: !!c }); this.onFoot = walk;
    const r = join(G, this.flow, this.me.x, this.me.z, c ? c.h : null, (n) => W.cast(this.me.x, this.me.z, n.x, n.z, LOW) === 1 && (!c || (divided(W, c.x, c.z, n.x, n.z) ? 2000 : W.cast(c.x, c.z, n.x, n.z) === 1 || 70))); // in sight over a fence or a row of parked cars is no way through
    if (r) { this.path = r.path.map((i) => N[i]); this.pathTo = to; this.pathLength = r.length + Math.hypot(this.path[0].x - this.me.x, this.path[0].z - this.me.z); }
  }
  stepMission(dt) {
    if (this.run?.city) return void (this.arrest || this.city.stepRun(dt));
    if (!this.run?.target || this.arrest) return;
    this.reroute();
    const d = Math.hypot(this.me.x - this.targetNode.x, this.me.z - this.targetNode.z), was = Math.ceil(this.run.time), before = this.run.earned, i = this.run.i; this.distance = d;
    let ev = this.run.tick(dt, d); if (!ev && this.auto && this.subject && d < 12) ev = this.run.arrive(); // autodrive leans out and takes the picture itself
    if (!ev && this.run.time < 10 && Math.ceil(this.run.time) < was) this.audio.tick();
    if (ev) this.missionEvent(ev, i, before);
  }
  missionFailed() { this.auto = false; this.audio.fail(); this.ui.objective(this.run); }
  missionEvent(ev, i, before) {
    if (ev === 'failed') return this.missionFailed();
    const got = this.run.earned - before, n = this.targetNode; this.cash += got; this.fx.confetti(n.x, this.y(n.x, n.z), n.z); this.ui.reward?.(got, ev);
    if (this.run.m.steps[i].kind === 'escape') this.heat = 0;
    if (ev === 'arrived') { this.audio.chime(); this.ui.line(this.run.m.giver, this.run.m.steps[i].line, got); this.beginStep(); }
    else { this.audio.win(); this.dropMission(); this.ui.complete(this.run); }
  }
  dropMission() { this.auto = false; this.beacon.visible = false; this.path = null; this.subject = null; if (this.run && this.run.state !== 'complete') { this.run = null; this.heat = 0; } }
  /** F takes a picture. During a photo job the subject has to be in the frame. */
  photo() {
    this.audio.shutter(); this.ui.flash?.(); if (!this.subject || this.run?.state !== 'active') return;
    if (!inFrame(this.me, this.yaw, this.subject)) return this.ui.toast(Math.hypot(this.subject.x - this.me.x, this.subject.z - this.me.z) > 170 ? 'Too far away. Get closer first' : `Turn to face ${this.subject.name}`);
    const view = this.canSee(this.subject); if (!view) return this.ui.toast(view === null ? `Point the camera at ${this.subject.name}` : 'Something is in the way');
    const i = this.run.i, before = this.run.earned; this.missionEvent(this.run.arrive(), i, before);
  }
  /** Is a good part of the subject in the picture and in sight? Null when the lens is not on it at all. */
  canSee(t) {
    const c = this.camera.position, own = this.world.buildings.filter((b) => { const m = mid(b.pts); return Math.hypot(m[0] - t.x, m[1] - t.z) < 25; }).sort((a, b) => b.area - a.area)[0], h = own ? own.h : 5, W = this.world.walls, out = own ? own.pts.flatMap((p, i) => { const q = own.pts[(i + 1) % own.pts.length]; return [p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]]; }) : [0, 1, 2, 3, 4, 5].map((k) => [t.x + Math.cos(k) * 5, t.z + Math.sin(k) * 5]);
    const v = new THREE.Vector3(), base = this.y(t.x, t.z); this.camera.updateMatrixWorld(); this.camera.updateProjectionMatrix();
    const pts = out.flatMap(([x, z]) => [Math.min(3, h * 0.5), h * 0.5, h * 0.9].map((y) => [x, base + y, z])).filter(([x, y, z]) => { v.set(x, y, z).applyMatrix4(this.camera.matrixWorldInverse); if (v.z > -0.5) return false; v.applyMatrix4(this.camera.projectionMatrix); return Math.abs(v.x) < 0.92 && Math.abs(v.y) < 0.92; }); // what the lens really takes in
    if (pts.length < out.length * 0.15) return null;
    return pts.filter(([x, y, z]) => sees(W, this.me.x, this.me.z, x, z, y, own)).length >= Math.max(1, Math.ceil(pts.length * 0.12));
  }
  stepFinds() { if (this.heat > 0 || this.arrest) return; // sights are for quiet moments
   
    if (this.t < (this.nextFind || 0)) return; this.nextFind = this.t + 0.25; const me = this.me, quiet = this.t < Math.max(8, (this.lastFind || 0) + 6); // one banner at a time, and none over the opening
    if (!quiet) for (const f of this.finds) if (!this.found.has('l:' + f.name) && Math.hypot(f.x - me.x, f.z - me.z) < (f.r || 48)) { this.lastFind = this.t; this.found.add('l:' + f.name); this.cash += 100; this.audio.find(); this.ui.discovered?.(this, f.name); break; }
    for (const c of this.cards) { if (this.found.has('c:' + c.name)) { c.m.visible = false; continue; } if (me.state === 'foot' && Math.hypot(c.x - me.x, c.z - me.z) < 1.7) { this.found.add('c:' + c.name); c.m.visible = false; this.cash += 150; this.audio.chime(); this.fx.confetti(c.x, this.y(c.x, c.z), c.z); this.ui.postcard?.(this, c.name); } }
  }
  count(k) { return [...this.found].filter((f) => f.startsWith(k)).length; }

  // ---------- small effects ----------
  say(who, text) { if (!this.near(who, 60)) return; const s = textSprite(text, { bubble: true }); this.scene.add(s); this.bubbles.push({ s, who, t: 1.8 }); }
  /** Floating text keeps a small, steady size on screen and fades out with distance. */
  fitText(s, far = 70, k = 1) { const d = this.camera.position.distanceTo(s.position), h = clamp(d, 3, 60) * 0.03 * k; s.scale.set(h * s.userData.ratio, h, 1); s.material.opacity = clamp((far - d) / (far * 0.35), 0, 1) * clamp((d - 2) / 3, 0, 1); s.visible = s.material.opacity > 0.02; }
  stepEffects(dt) {
    for (const s of this.signs.values()) this.fitText(s);
    this.bubbles = this.bubbles.filter((b) => { b.t -= dt; b.s.position.set(b.who.x, this.y(b.who.x, b.who.z) + (b.who.y || 0) + 2.3, b.who.z); this.fitText(b.s, 60, 1.25); if (b.t > 0) return true; this.scene.remove(b.s); b.s.material.map.dispose(); b.s.material.dispose(); return false; });
    this.fx.step(dt, this.camera, innerHeight); this.fitText(this.homeSign, 160);
    if (this.t > (this.nextSigns || 0)) { // name signs for real places nearby
      this.nextSigns = this.t + 0.5;
      for (const p of this.world.places) {
        const near = p.type !== 'street' && !p.front && Math.hypot(p.x - this.me.x, p.z - this.me.z) < 75, s = this.signs.get(p.id);
        if (near && !s) { const q = textSprite(p.name, { dot: p.landmark ? '#ff8c1e' : '#ffffff' }), n = this.g.nodes[p.node], L = Math.hypot(p.x - n.x, p.z - n.z) || 1, k = Math.min(1, 4.5 / L); q.position.set(n.x + (p.x - n.x) * k, 3.4 + this.y(n.x, n.z), n.z + (p.z - n.z) * k); this.scene.add(q); this.signs.set(p.id, q); }
        if (!near && s) { this.scene.remove(s); s.material.map.dispose(); s.material.dispose(); this.signs.delete(p.id); }
      }
    }
  }

  // ---------- camera ----------
  stepCamera(dt) {
    const me = this.me, car = me.state === 'car' ? this.car : null; this.lookIdle += dt;
    this.yaw += (this.down('KeyJ') - this.down('KeyL')) * 1.9 * dt; if (this.down('KeyJ', 'KeyL')) this.lookIdle = 0;
    if (this.lookIdle > 1.3) {
      if (car && Math.abs(car.f) > 1.5) this.yaw += wrap((car.f < -2 ? car.h + Math.PI : car.h) - this.yaw) * (1 - Math.exp(-3.4 * dt));
      else if (!car && me.speed > 1 && !this.down('KeyS', 'ArrowDown')) this.yaw += wrap(me.h - this.yaw) * (1 - Math.exp(-1.1 * dt));
      this.pitch = damp(this.pitch, car ? 0.24 : 0.2, 1.5, dt);
    }
    const smoke = this.city?.day?.scene ? this.city.day.view(dt) : this.iqos.view(dt); this.yaw += smoke.turn;
    const sp = car ? Math.abs(car.f) : 0, y0 = car ? car.gy : this.y(me.x, me.z, me.gy); this.groundY = this.groundY === undefined ? y0 : damp(this.groundY, y0, 9, dt);
    // The point we orbit trails the player slightly, which gives cars weight. A jump in position (new game, tests) snaps it.
    const f = this.focus ||= { x: me.x, z: me.z }; if (Math.hypot(f.x - me.x, f.z - me.z) > 6) Object.assign(f, { x: me.x, z: me.z }); const fk = car ? 16 : 20; f.x = damp(f.x, me.x, fk, dt); f.z = damp(f.z, me.z, fk, dt);
    this.side = damp(this.side ?? 0, car ? 0 : 0.5 - (this.camera.aspect < 0.8 ? 0.5 : 0.3) * smoke.k, 5, dt); const tall = this.camera.aspect < 0.8; /* a phone held upright sees little to the sides, so the camera stands further back */ this.reach = damp(this.reach ?? 4, (car ? 6.4 + (car.m.back || 0) + sp * 0.06 : 4.1 + Math.max(0, me.speed - 5) * 0.14) * (tall ? (car ? 1.6 : 1.2) : 1) * smoke.near, 3, dt); this.tall = damp(this.tall ?? 1.6, car ? car.m.tall || 1.45 : 1.62 - 0.16 * smoke.k, 5, dt);
    const ty = this.groundY + this.tall + Math.max(0, me.y) * 0.6, W = this.wallsAt(f.x, f.z, car ? car.gy : me.gy), cp = Math.cos(this.pitch), dx = -Math.sin(this.yaw), dz = -Math.cos(this.yaw);
    const rx = -Math.cos(this.yaw), rz = Math.sin(this.yaw), side = clearance(W, f.x, f.z, rx, rz, this.side, 1.5, 0.05), sx = f.x + rx * side, sz = f.z + rz * side; // over the shoulder on foot
    const vx = car ? car.vx : Math.sin(me.h) * (me.moved || 0), vz = car ? car.vz : Math.cos(me.h) * (me.moved || 0);
    const flat = this.reach * cp, low = Math.max(this.tall + Math.min(0, Math.sin(this.pitch)) * this.reach - 0.4, LOW), free = clearance(W, sx, sz, dx, dz, flat, low), swing = Math.min(...[0.14, -0.14, 0.34, -0.34].map((a) => clearance(W, sx, sz, -Math.sin(this.yaw + a), -Math.cos(this.yaw + a), flat, low, 0.05)));
    const soon = Math.min(...[0.18, 0.4].map((k) => (W.cast(sx, sz, sx + vx * k, sz + vz * k, low, true) < 1 ? flat : clearance(W, sx + vx * k, sz + vz * k, dx, dz, flat, low, 0.05)))); // where the camera will have room a moment from now
    const soft = Math.min(free, free * 0.3 + swing * 0.7, free * 0.25 + soon * 0.75); // walls beside the line of sight ease the camera in before it would have to jump
    // Round a corner the camera takes a few frames to come in, never one.
    const eased = damp(this.camDist, soft, soft < this.camDist ? 11 : 2.6, dt); this.camDist = eased > free ? Math.max(free, eased - 32 * dt) : eased; const D = Math.max(0.25, this.camDist), rise = Math.sin(this.pitch) * (0.35 + 0.65 * D / flat) * this.reach;
    // Trunks and poles between lens and player: lean sideways past them.
    let dodge = 0; for (const t of this.trunks) { const ox = t.x - sx, oz = t.z - sz; if (ox * ox + oz * oz > 90) continue; const a = ox * dx + oz * dz, l = ox * dz - oz * dx; if (a < 0.7 || a > D + 0.5 || Math.abs(l) > 0.75) continue; const m = -(Math.sign(l) || 1) * (0.8 - Math.abs(l)) * clamp(D / a, 1, 2.2); if (Math.abs(m) > Math.abs(dodge)) dodge = m; }
    if (dodge) { const cx = sx + dx * D, cz = sz + dz * D; if (W.cast(cx, cz, cx + dz * dodge * 1.3, cz - dx * dodge * 1.3, LOW, true) < 1) dodge = 0; } this.dodgeX = damp(this.dodgeX || 0, dodge, dodge ? 7 : 3, dt); const lx = dz * this.dodgeX, lz = -dx * this.dodgeX;
    this.shake = Math.max(0, this.shake - dt * 1.1); const j = this.shake ** 1.5 * 0.5 + Math.max(0, sp - 14) * 0.0011, T = this.t, n = (a) => Math.sin(T * 31 + a) * 0.6 + Math.sin(T * 53.7 + a * 2.3) * 0.4;
    const bob = car ? 0 : Math.sin((me.stride || 0) * 3.3) * 0.012 * Math.min(1, me.speed / 6);
    this.camera.position.set(sx + dx * D + lx + n(1) * j, Math.max(this.y(sx + dx * D, sz + dz * D, this.groundY) + 0.3, ty + rise) + n(2) * j + bob, sz + dz * D + lz + n(3) * j);
    const ahead = 3; this.camera.lookAt(sx - dx * ahead + n(4) * j * 0.6, ty + (car ? 0.15 : 0.02) - Math.sin(this.pitch) * ahead * 0.55, sz - dz * ahead); if (car) this.camera.rotateZ(this.lean = damp(this.lean || 0, clamp(car.steer * sp * 0.0011, -0.03, 0.03), 4, dt));
    if (this.arrest) { // cut to the patrol car, from the player's side
      const a = this.arrest, k = a.cop, bx = me.x - k.x, bz = me.z - k.z, L = Math.hypot(bx, bz) || 1, px = -bz / L, pz = bx / L, y = this.y(k.x, k.z), s = [1, -1].map((q) => { const x = k.x + bx / L * 3.4 + px * 5.2 * q, z = k.z + bz / L * 3.4 + pz * 5.2 * q, t = W.cast(k.x, k.z, x, z, LOW, true); return { t, x: k.x + (x - k.x) * Math.min(1, t * 0.9), z: k.z + (z - k.z) * Math.min(1, t * 0.9) }; }).sort((p, q) => q.t - p.t)[0], spot = a.spot ||= s;
      this.camera.position.set(spot.x, y + 1.5 + a.t * 0.08, spot.z); this.camera.lookAt(k.x, y + 0.9, k.z);
    }
    me.root.visible = !!car || D > 0.75; if (this.city?.day?.scene) this.city.day.shoot?.(this.camera);
    const fov = (car ? 58 : 57) + (car ? Math.min(19, sp * 0.62) : Math.max(0, me.speed - 5) * 1.3); if (Math.abs(this.camera.fov - fov) > 0.05 && !this.city?.day?.filming) { this.camera.fov = damp(this.camera.fov, fov, 3.5, dt); this.camera.updateProjectionMatrix(); }
    const q = 4; this.view.follow(Math.round((me.x + Math.sin(this.yaw) * 35) / q) * q, Math.round((me.z + Math.cos(this.yaw) * 35) / q) * q, this.groundY); this.yaw -= smoke.turn;
  }

  step(dt) {
    this.t += dt; this.readPad(dt);
    this.stepMe(dt); if (this.standoff) this.standoff.step(dt); else this.stepPolice(dt);
    for (const c of [...this.cars]) {
      if (c.mode === 'traffic') this.stepTraffic(c, dt);
      else if (c.mode === 'bumped') { this.drive(c, { hand: 1 }, dt); if ((c.timer -= dt) < 0) { // rejoin the road
        const n = nearestNode(this.g, c.x, c.z), out = this.hop(this.g.nodes[n].adj); if (out.length) { c.mode = 'traffic'; c.from = n; c.to = out[0].to; c.edge = out[0].e; c.s = 0; c.f = 0; c.still = 0; c.next = undefined; } else this.spawnTraffic(c); } }
      else if (c.mode === 'parked' && Math.abs(c.vx) + Math.abs(c.vz) > 0.01) this.drive(c, { hand: 1 }, dt);
    }
    this.collideCars(dt);
    for (const c of this.cars) if (c.mode !== 'traffic' && c.mode !== 'other') this.guard(c);
    if (this.me.state === 'foot') this.guard(this.me); this.others?.step(dt);
    for (const c of this.cars) { this.placeCar(c, dt); c.m.root.visible = c === this.car || this.near(c, 320); if (c.m.animate) c.m.animate(dt, c); else if (c.m.root.visible) animateCar(c.m, dt, { speed: c.f, steer: c.steer, lateral: c.lat, accel: c.acc, brake: c.brake, open: c.door, t: this.t }); }
    for (const p of [...this.peds]) this.stepPed(p, dt);
    this.crowd.step(dt); this.world.wide?.step(dt, this);
    this.stepArrest(dt); this.stepBlink(dt); this.stepGarage(); this.screens.bust(this.arrest ? 0 : this.bust / 3);
    if (!this.standoff) { this.stepMission(dt); this.city?.step(dt); this.stepFinds(); } this.stepCamera(dt); this.boards?.step(dt); this.stepEffects(dt);
    for (const c of this.cards) if (c.m.visible) { c.m.card.rotation.y = this.t * 1.4; c.m.card.position.y = 1 + Math.sin(this.t * 2) * 0.08; }
    if (this.beacon.visible) this.beacon.tick(this.t);
    const c = this.car; this.audio.engine(c ? Math.abs(c.f) : -1, this.axis()[1] > 0 || this.auto, this.cops.length > 0, c ? { rpm: c.rpm, gear: c.gear, slip: c.slip } : {});
    if (this.audio.ctx && this.t > (this.nextEar || 0)) { this.nextEar = this.t + 0.06; const near = this.cars.filter((k) => k !== c && k.mode !== 'parked' && !k.left).map((k) => ({ key: k, x: k.x, z: k.z, speed: Math.abs(k.f), siren: k.cop && this.cops.includes(k), d: Math.hypot(k.x - this.me.x, k.z - this.me.z) - (this.cops.includes(k) ? 60 : 0) })).filter((k) => k.d < 70).sort((a, b) => a.d - b.d).slice(0, 5); this.audio.world(this.camera.position, this.yaw, near, !!c); }
  }
  /** The road we are on, as { name, latin }. */
  street() { let bd = 400, out = null; for (const r of this.world.wide?.near || this.world.roads) if (r.name && (r.drivable || this.city && !this.car)) for (let i = 1; i < r.pts.length; i++) { const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], dx = bx - ax, dz = bz - az, u = clamp(((this.me.x - ax) * dx + (this.me.z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), d = (this.me.x - ax - dx * u) ** 2 + (this.me.z - az - dz * u) ** 2; if (d < bd) { bd = d; out = r; } } return out || this.city?.town?.area || null; }
  resize() { const w = innerWidth, h = innerHeight; this.view.resize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  render() { this.view.render(1 / 60); }
  /** 'auto' lets the view step down by itself when frames are slow; the rest pin a level (0 is the best picture). */
  setQuality(q) { this.settings.quality = q; this.view.autoQuality = q === 'auto'; this.view.setQuality?.({ ultra: 0, auto: BEST, high: BEST, medium: 2, low: 4 }[q] ?? BEST); }
  /** For the camera rig: put the camera anywhere. */
  freeCamera(x, y, z, tx, ty, tz) { this.camera.position.set(x, y, z); this.camera.lookAt(tx, ty, tz); this.view.follow(tx, tz, this.y(tx, tz)); }
  start() {
    let last = performance.now();
    const loop = (now) => {
      if (this.dead) return; requestAnimationFrame(loop);
      let dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (!this.paused && this.dark?.wait > 0) dt = this.hurry(dt);
      if (!this.paused && dt > 0) { const n = Math.ceil(dt / 0.0168); for (let i = 0; i < n; i++) this.step(dt / n); this.ui.frame(this); }
      if (!this.paused && this.dark?.wait > 0) { this.unseen = true; return; } // black: nobody would see this picture
      const fresh = this.unseen && !this.paused; if (fresh) { this.crowd.thin(12); this.view.arrive(); }
      this.view.beat(this.paused, 1 / 60); if (fresh) { this.unseen = false; last = performance.now(); } // the first picture of a new place takes long, and the fade must not skip that time
    };
    requestAnimationFrame(loop);
  }
  dispose() {
    this.dead = true; this.abort.abort(); this.others?.dispose(); this.boards?.dispose(); this.audio.engine(-1, 0, false); this.screens.dispose(); this.world.wide?.dispose();
    this.scene.traverse((o) => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { m.map?.dispose(); m.emissiveMap?.dispose(); m.dispose(); } });
    this.view.dispose();
  }
}
