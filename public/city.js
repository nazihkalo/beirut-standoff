// The open city: three sides to work for, corners to hold, people with jobs, and any vehicle you like. Nothing here has to be done in order.
import * as THREE from 'three';
import { nearestNode, nodesNear } from './world.js';
import { textSprite } from './scenery.js';
import { makePerson } from './actors.js';
import { makeBeacon } from './effects.js';
import { wrap, startSpot, clamp } from './play.js';
import { dress, setMask, makeArmour, makePointer } from './standoff-models.js';
import { makeMoped } from './traveller-models.js';
import { stepSeconds } from './mission.js';
import { Town, lastSpot } from './wide/places.js';
import { LITE } from './device.js';
import { RAISE } from './war.js';
import { GirlDay } from './girl-day.js';
import { here } from './cities/here.js';
import { Folk } from './city-folk.js';
import { FACTIONS, SIDES, JOBS, CONTACTS, EVENTS, SHIFT, DRIFT, CityRun, tidy, rank, earn, join, leave, price, settle, counter, roadside, spread } from './city-rules.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)], D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), money = (n) => '$' + n.toLocaleString('en');
/** Where the sides gather in central Beirut: open street corners, [lat, lon]. Other maps spread them out. */
const HOMES = { protest: [33.89555, 35.50715], forces: [33.89545, 35.50275], valet: [33.8942, 35.5098] };
const FLEET = { protest: ['moped', 'van'], forces: ['tank', 'carrier', 'police'], valet: ['suv', 'moped'] }, TOP = { moped: 15, tank: 10, carrier: 13 }, NAMES = { police: 'patrol car', suv: 'SUV', carrier: 'armoured carrier' };
/** Invented names on purpose: real street names carry real politics, and nobody should plant a flag on those. */
const CORNERS = ['the Kaak Cart', 'the Broken Traffic Light', 'the Good Parking Spot', 'the Loud Generator', 'the Cat Corner', 'the Eternal Puddle', 'the Shady Side', 'the Last Bakery'];
const CREW = LITE ? 1 : 3, TAXI = 20;
const HERE = 5, SHOUTS = { protest: ['Not you again!', 'We remember you!'], forces: ['You there! Stop!', 'I know that face!'], valet: ['He never tips!', 'Hide the keys!'] };

export class City {
  /** `on` are the page's parts: meet(panel or null), chore(kind) for the older jobs, raised(corner, side) for the war everyone shares, war() with its numbers or null, changed() when something should be saved. */
  constructor(g, saved, on) {
    this.g = g; this.on = on; this.s = tidy(saved); this.worn = null; this.last = this.s.at || null; this.begun = false; this.plain = { root: g.me.root, rig: g.me.rig, wear: g.me.wear }; this.looks = {}; this.panel = null; this.shut = null; this.next = { event: 45, rival: 110, rent: 60, crew: 0 }; this.event = null; this.held = null;
    const w = g.world, sided = this.sided = w.wide?.place.sides ?? true; if (w.wide) this.last = lastSpot(saved, w.wide); const home = (f) => { const [x, z] = w.toLocal(...HOMES[f]); return Math.hypot(x, z) < 480 ? roadside(w, g.road, nearestNode(w.graph, x, z, true)) : null; };
    const hqs = []; for (const f of sided ? SIDES : []) { const at = home(f) || spread(w, g.road, 1, 200, hqs)[0]; if (at) hqs.push({ ...at, id: 'hq:' + f, kind: 'hq', faction: f, name: FACTIONS[f].name, colour: FACTIONS[f].hex }); }
    this.turf = spread(w, g.road, sided ? CORNERS.length : 0, 150, hqs).map((at, i) => ({ ...at, id: 't' + i, kind: 'turf', name: CORNERS[i], owner: this.s.turf['t' + i] || null }));
    const people = spread(w, g.road, sided ? CONTACTS.length : 0, 95, [...hqs, ...this.turf, ...(g.garage ? [g.garage] : [])]).map((at, i) => ({ ...at, id: 'c:' + CONTACTS[i].id, kind: 'contact', contact: CONTACTS[i], name: CONTACTS[i].name, colour: 0xffffff }));
    this.posts = [...hqs, ...people]; for (const p of this.posts) this.mark(p); for (const t of this.turf) this.flag(t); for (const h of hqs) this.park(h);
    this.pointer = makePointer(); this.pointer.visible = false; g.scene.add(this.pointer); this.man(true); this.dressUp(); this.town = w.wide ? new Town(this) : null; this.folk = sided ? null : new Folk(this); this.day = g.me.girl ? new GirlDay(this) : here.place.day?.(this) || null;
  }
  get faction() { return this.s.faction; }
  /** The patrol loses interest faster when a crowd hides you. */
  get cool() { return this.faction === 'protest' ? 2 : 1; }
  /** Which side to paint the player's name in, and how they rank there. */
  get title() { const f = this.faction; return this.day?.title ? this.day.title : this.folk ? here.place.name : f ? `${FACTIONS[f].ranks[rank(this.s.standing[f])]}, ${FACTIONS[f].name.replace('The ', '')}` : 'Works for nobody'; }
  hq(f) { return this.posts.find((p) => p.id === 'hq:' + f); }
  save() { const m = this.g.car || this.g.me, at = this.begun ? [Math.round(m.x), Math.round(m.z)] : this.last; return { ...this.s, ...(at && { at }), turf: Object.fromEntries(this.turf.filter((t) => t.owner).map((t) => [t.id, t.owner])) }; }

  // ---------- setting the stage ----------
  mark(p, small = p.kind !== 'hq') { const g = this.g, m = makeBeacon(p.colour); m.position.set(p.x, g.y(p.x, p.z) + 0.05, p.z); m.scale.setScalar(small ? 0.32 : 0.62); g.scene.add(m); p.m = m; p.sign = textSprite(p.name, { dot: '#' + p.colour.toString(16).padStart(6, '0') }); p.sign.position.set(p.x, g.y(p.x, p.z) + 3, p.z); g.scene.add(p.sign); }
  unmark(p) { const g = this.g; g.scene.remove(p.m, p.sign); p.sign.material.map.dispose(); p.sign.material.dispose(); p.m.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); }
  flag(t) {
    const g = this.g, root = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 5, 10).translate(0, 2.5, 0), new THREE.MeshStandardMaterial({ color: 0xc9cdcf, metalness: 0.6, roughness: 0.4 })), cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.95, 10, 1).translate(0.77, 0, 0), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.85 })); pole.castShadow = cloth.castShadow = true;
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.7, 2.95, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false })); ring.position.y = 0.08; ring.renderOrder = 14; root.add(pole, cloth, ring); root.position.set(t.x, g.y(t.x, t.z), t.z); g.scene.add(root); Object.assign(t, { root, cloth, ring, up: t.owner ? 1 : 0 }); this.colour(t);
  }
  colour(t) { const c = t.owner ? FACTIONS[t.owner].hex : 0xffffff; t.cloth.material.color.set(c); t.ring.material.color.set(c); t.cloth.visible = !!t.owner; }
  /** Adds a parked vehicle of any kind at the kerb. */
  vehicle(type, at) {
    const g = this.g, made = { moped: () => makeMoped(), tank: () => makeArmour('tank'), carrier: () => makeArmour('carrier') }[type]; let c;
    if (made) { const m = made(); g.scene.add(m.root); c = { m, color: 0, x: at.x, z: at.z, h: at.h, vx: 0, vz: 0, f: 0, lat: 0, steer: 0, acc: 0, brake: false, door: 0, mode: 'parked', stuck: 0, top: TOP[type] }; g.cars.push(c); } else { c = g.addCar(at.x, at.z, at.h, pick([0xb4b8bb, 0x17191c, 0x1c2d4c, 0x8b1a1a]), 'parked', type === 'police'); if (c.m.type !== type) g.paint(c, c.color, type); }
    g.placeCar(c); return c;
  }
  /** A free piece of kerb near a road point, clear of the vehicles already there. */
  kerb(node, room = 7) { // not on top of the people who stand there
    const g = this.g, n = g.g.nodes[node], near = nodesNear(g.g, n.x, n.z, 90).sort((a, b) => D(g.g.nodes[a], n) - D(g.g.nodes[b], n));
    for (const i of near) { const at = startSpot(g.g, i, g.lane, (x, z) => !!g.world.walls.resolve(x, z, 1.5).hit || this.g.cars.some((c) => c.mode === 'parked' && Math.hypot(c.x - x, c.z - z) < room)); if (at && !g.world.walls.resolve(at.x, at.z, 1.5).hit && D(at, n) < 100 && !(this.posts || []).some((p) => D(p, at) < 6.5) && !g.cars.some((c) => c.mode === 'parked' && D(c, at) < room)) return at; } return null;
  }
  park(h) { h.fleet = []; for (const type of FLEET[h.faction]) { const at = this.kerb(h.node); if (at) { const c = this.vehicle(type, at); c.home = h.faction; c.spot = at; h.fleet.push(c); } } }
  /** People stand at every post. Whoever was scared off is replaced once nobody is looking. */
  man(now) {
    const g = this.g; for (const p of this.posts) { if (p.self) continue; p.crew ||= []; const n = p.kind === 'hq' ? CREW : 1; for (let i = 0; i < n; i++) {
      const q = p.crew[i]; if (q?.stay && g.peds.includes(q) && !q.down) continue; if (!now && (g.near(p, 45) && g.onScreen(p) || g.near(p, 25))) continue; if (q && g.peds.includes(q) && !q.down) q.keep = false;
      const look = p.kind !== 'hq' ? makePerson({ look: g.crowd.outfit(p.x, p.z) }) : p.faction === 'protest' ? dress(i % 2 ? 'plain' : 'overall', { masked: i === 2 }) : p.faction === 'forces' ? dress(i % 2 ? 'riot' : 'army', {}) : makePerson({ look: 'white' });
      const a = p.h + (i - (n - 1) / 2) * 1.1, x = p.x - Math.sin(a) * (n > 1 ? 1.5 : 0.7), z = p.z - Math.cos(a) * (n > 1 ? 1.5 : 0.7), w = g.world.walls.resolve(x, z, 0.4), o = { ...look, y: 0, vy: 0 }; g.scene.add(o.root); g.peds.push(o); g.spawnPed(o, w); p.crew[i] = this.stand(o, { x: w.x, z: w.z }, a, n > 1 ? 'talk' : 'stand');
    } }
  }
  stand(o, at, h, mode) { Object.assign(o, { x: at.x, z: at.z, h, fear: 0, keep: true, lost: 0, stay: { h, mode, lift: 0, s: { on: [o], x: at.x, z: at.z } } }); return o; }
  /** Your clothes show who you are with. */
  dressUp() {
    const g = this.g, me = g.me, f = me.girl ? null : this.faction; if (this.worn === f || me.state !== 'foot') return; const p = f ? this.looks[f] ||= f === 'valet' ? makePerson({ look: 'white' }) : dress(f === 'protest' ? 'overall' : 'army', { player: true }) : this.plain;
    if (f && f !== 'valet') setMask(p, false); me.root.parent?.remove(me.root); g.scene.add(p.root); p.root.scale.setScalar(1); Object.assign(me, { root: p.root, rig: p.rig, wear: p.wear }); this.worn = f;
  }

  // ---------- meeting people ----------
  press(code) { const n = /^Digit([1-9])$/.exec(code)?.[1]; if (!n || !this.panel || this.g.atGarage) return false; const o = this.panel.options[n - 1]; if (o && !o.off) o.run(); return true; }
  show(panel) { if (panel && !panel.choice) panel.close = () => this.close(); this.panel = panel; this.on.meet(panel); }
  close() { this.shut = this.panel?.at || null; this.show(null); }
  offer(p) {
    const g = this.g, busy = !!this.run, act = (label, run, note = '', off = false) => ({ label, note, off, run: () => { this.close(); run(); } }); if (p.faces) return g.boards.offer(p, act);
    if (p.kind === 'event') return { at: p, who: p.name, title: p.event.yes, text: p.event.text, options: [act(p.event.yes, () => { this.endEvent(); this.start(p.event.job, p); }, money(p.event.job.pay))] };
    if (p.kind === 'contact') { const c = p.contact; return { at: p, who: c.name, title: c.title, text: c.text, options: [act(busy ? 'Drop what I am doing and start' : 'I am in', () => { this.drop(); if (c.id === this.day?.id) this.day.start(); else if (c.id === 'service') this.start({ ...SHIFT, giver: c.name }); else if (c.id === 'drift') this.start({ ...DRIFT, giver: c.name }); else this.on.chore(c.id); }), ...(c.skip && this.day?.skip && this.g.me.state === 'foot' ? [act(c.skip, () => this.day.skip())] : [])] }; }
    if (this.g.me.girl) return { at: p, who: FACTIONS[p.faction].boss, title: FACTIONS[p.faction].name, colour: FACTIONS[p.faction].colour, text: 'With those nails? No. But I love the bag.', options: [] };
    const f = p.faction, F = FACTIONS[f], s = this.s, options = [], cost = price(s, f), mine = this.faction === f;
    if (!busy && !cost) for (const j of this.board(f)) options.push(act(j.title, () => this.start(j), money(j.pay)));
    if (mine) options.push(act('Walk away from them', () => this.quit())); else options.push(act(cost ? 'Make peace and join' : this.faction ? 'Switch sides and join' : 'Join them', () => this.enlist(f), cost ? money(cost) : '', g.cash < cost));
    return { at: p, who: F.boss, title: F.name, colour: F.colour, text: cost ? `You have some nerve, coming here. ${money(cost)}, and we forget what you did.` : busy ? 'Finish what you are doing first. Then we can talk about work.' : `${F.hello} ${mine ? '' : F.perk}`, options };
  }
  /** Three jobs at a time. Ones you have done go to the back of the queue. */
  board(f) { const done = (j) => this.s.done[j.id] || 0; return JOBS.filter((j) => j.by === f && (j.steps[0].do !== 'raise' || this.turf.filter((t) => t.owner !== f).length >= 2)).sort((a, b) => done(a) - done(b)).slice(0, 3); }
  enlist(f) {
    const g = this.g, r = join(this.s, f, g.cash); if (r.why) return g.ui.toast(r.why); g.cash -= r.cost; g.audio.win(); this.dressUp(); g.fx.confetti(g.me.x, g.y(g.me.x, g.me.z), g.me.z);
    g.ui.moment('begin', r.left ? 'You switched sides' : 'You joined', FACTIONS[f].name, FACTIONS[f].perk, 5600); this.on.changed();
  }
  /** Who the player chose to be on the start page. It costs nothing and nobody is offended; what the sides think of you stays. */
  become(f) { const s = this.s; if (f) { s.faction = f; s.standing[f] = Math.max(s.standing[f], 5); } else if (s.faction !== 'valet') s.faction = null; this.dressUp(); }
  quit() { const f = leave(this.s); if (f) this.g.ui.toast(`You no longer work with ${FACTIONS[f].name}`); this.dressUp(); this.on.changed(); }
  thrownOut(f) { this.g.audio.fail(); this.g.ui.moment('fail', FACTIONS[f].name, 'You are out', 'They found out who you have been helping', 4600); this.dressUp(); }
  /** Called when the player takes a vehicle. What it costs them depends on whose it was, and on who they are. */
  took(c, driver) {
    const g = this.g, army = c.cop || c.m.armour; c.top ??= TOP[c.m.type]; if (this.folk) return; if (c.cop) { g.cops = g.cops.filter((q) => q !== c); g.leaving = g.leaving.filter((q) => q !== c); }
    if (army && this.faction !== 'forces') { g.addHeat(2); return g.ui.toast(c.m.armour ? `You are stealing ${c.m.type === 'tank' ? 'a tank' : 'an armoured carrier'}. They noticed` : 'You took a patrol car. They noticed'); }
    if (!driver || this.faction === 'forces') return; if (this.faction !== 'valet') return g.addHeat(1);
    if (g.t > (this.tipped || 0)) { this.tipped = g.t + 40; g.cash += 40; g.ui.reward(40); g.ui.toast('They hand you the keys and a tip'); }
  }

  // ---------- jobs ----------
  get run() { const r = this.g.run; return r && r.state !== 'complete' ? r : null; }
  drop() { this.day?.cancel(); if (!this.run) return; this.clearRider(); this.g.dropMission(); this.stop(); }
  start(job, here = null) { this.drop(); this.on.begun?.(); const g = this.g; this.here = here; this.used = []; g.run = new CityRun(job); g.auto = false; this.begin(); if (job.intro) g.ui.line(job.giver, job.intro); }
  /** Guides the player to any spot on the map. */
  guide(p) { this.drop(); this.here = p; this.g.run = new CityRun({ id: 'way', by: null, title: 'Your marker', giver: '', pay: 0, outro: '', steps: [{ do: 'go', at: 'here', text: p.name }] }, { quiet: true }); this.begin(); }
  place(far = 150) { if (this.town) return this.town.place(this.used, this.g.run?.step); const g = this.g, all = g.world.places.filter((p) => p.mission && !this.used.includes(p.id)), ok = all.filter((p) => D(p, g.me) > far && D(p, g.me) < 620), p = pick(ok.length ? ok : all.length ? all : g.world.places); this.used.push(p.id); const n = g.g.nodes[p.node]; return { x: n.x, z: n.z, node: p.node, name: p.name }; }
  spot(at) { if (at === 'here') return this.here; const own = (this.day?.spots?.() || this.day?.at)?.[at]; if (own) return own; if (at.startsWith('town:')) return this.town.start(at.slice(5)); if (at.startsWith('hq:')) return this.hq(at.slice(3)); return this.place(); }
  /** Starts the current step, or starts it again. */
  begin(retry = false) {
    const g = this.g, r = g.run, s = r.step; r.near = 0; r.slide = 0; if (!retry || !r.goal) r.goal = s.do === 'go' ? this.spot(s.at) : s.do === 'raise' ? this.corner(r) : s.do === 'take' ? this.find(s) : null;
    if (s.do === 'raise' && !r.goal) return this.advance(); // every corner is already theirs
    if (r.goal?.name) s.objective = (s.text || s.objective).replace('{place}', r.goal.name); if (s.do === 'lose') { g.grace = g.t + 8; if (g.heat < s.heat) g.addHeat(s.heat - g.heat); }
    if (s.rider === 'in' && !retry) this.waitFor(r.goal); if (s.do === 'choose') { this.shut = null; this.choice(r); }
    this.aim(true); const from = this.goal ? Math.max(g.pathLength || 0, D(g.me, this.goal)) : 0; r.begin(s.secs || (s.clock ? stepSeconds(from, 'race') + 10 : 0)); g.ui.objective(r);
  }
  choice(r) { const s = r.step; this.show({ at: null, choice: true, who: r.m.giver, title: s.text, text: 'Your call. Whoever loses out will remember it.', options: s.options.map((o) => ({ label: o.label, note: r.job.by && o.to !== r.job.by ? 'Betrays them' : '', bad: true, run: () => { this.show(null); r.choose(o); r.goal = null; this.begin(); } })) }); }
  corner(r) { const by = r.job.by; return this.turf.filter((t) => t.owner !== by).sort((a, b) => D(a, this.g.me) - D(b, this.g.me))[0] || null; }
  /** The vehicle a job asks for: one that is parked, or a new one at the kerb a few streets away. */
  find(s) {
    const g = this.g, fit = g.cars.filter((c) => c.m.type === s.what && (!s.from || c.home === s.from) && (c.mode === 'parked' || c === g.car)).sort((a, b) => D(a, g.me) - D(b, g.me))[0]; if (fit) return { car: fit };
    if (s.from) { const h = this.hq(s.from), at = h && this.kerb(h.node); if (at) { const c = this.vehicle(s.what, at); c.home = s.from; return { car: c }; } }
    const far = nodesNear(g.g, g.me.x, g.me.z, 260).filter((i) => D(g.g.nodes[i], g.me) > 110); for (let k = 0; k < 12; k++) { const at = this.kerb(pick(far.length ? far : g.g.main)); if (at) return { car: this.vehicle(s.what, at) }; } return { car: g.cars.find((c) => c.m.type === s.what) || g.cars[0] };
  }
  /** Points the route, the marker and autodrive at the right thing: the goal, or the vehicle that has to come along. */
  aim(force) {
    const g = this.g, r = g.run, s = r.step, c = r.ride, lost = s.ride && c && g.car !== c && g.me.target !== c, o = lost ? c : r.goal?.car || r.goal; this.goal = o || null;
    if (!o) { r.target = null; g.path = null; g.beacon.visible = false; this.pointer.visible = false; g.targetNode = null; return; }
    const car = !!o.m?.root && !!o.m.seat; if (force || this.last !== o || (car && D(o, r.target) > 6)) { this.last = o; const node = o.node ?? nearestNode(g.g, o.x, o.z); r.target = { node, x: o.x, z: o.z, name: o.name || '' }; g.targetNode = { x: o.x, z: o.z }; g.path = null; g.reroute(true); if (g.pathLength === undefined || !g.path) g.pathLength = D(o, g.me); g.beacon.visible = !car; g.beacon.position.set(o.x, g.y(o.x, o.z) + 0.05, o.z); if (lost !== r.lost) { r.lost = lost; r.label = lost ? `Get back in the ${NAMES[o.m.type] || o.m.type}` : ''; g.ui.objective(r); } }
    this.pointer.visible = car && g.car !== o; if (car) { this.pointer.position.set(o.x, g.y(o.x, o.z) + (o.m.armour ? 3.8 : 2.5) + Math.sin(g.t * 3) * 0.15, o.z); this.pointer.rotation.y = g.t * 1.5; }
  }
  stepRun(dt) {
    const g = this.g, r = g.run, s = r.step, me = g.me, car = me.state === 'car' ? g.car : null; if (!s || this.day?.scene) return; this.aim(); if (r.target) { g.distance = D(me, this.goal); g.reroute(); }
    if (r.state !== 'active') return; const was = Math.ceil(r.time); if (r.tick(dt) === 'failed') { return g.missionFailed(); } if (r.full && r.time < 10 && Math.ceil(r.time) < was) g.audio.tick();
    if (s.do === 'take') { const c = r.goal.car; if (car && (car === c || car.m.type === s.what && (!s.from || car.home === s.from))) { r.ride = car; return this.advance(); } if (!g.cars.includes(c)) { r.goal = this.find(s); this.aim(true); } return; }
    if (s.do === 'lose') { if (!g.heat) this.advance(); return; }
    if (s.do === 'drift') { if (car && car.slip > 5 && Math.abs(car.f) > 6) r.slide += dt; const n = Math.floor(r.slide); if (n !== r.near) { r.near = n; r.label = `${s.text}: ${n} of ${s.need}`; g.ui.objective(r); } if (r.slide >= s.need) this.advance(); return; }
    if (s.do === 'raise' && r.goal?.owner === r.job.by) { r.goal = null; return this.begin(); } // somebody else on that side got there first
    if (s.scene) { const d = D(me, r.goal); if (d > 14) r.told = false; else if (car && !r.told) { r.told = true; g.ui.toast('Leave the car. The valet can worry about it'); } if (me.state === 'foot' && !me.down && !me.y && d < 3.4) { g.beacon.visible = false; this.day.play(s.scene, r.goal); } return; }
    if (s.do !== 'go') return; const d = D(me, r.goal), quiet = r.job.id === 'way'; if (d > (quiet && !car ? 5 : 11)) return void (r.told = false); if (s.ride && r.ride && car !== r.ride) return; // the ride is somewhere else: the marker is already on it
    if (s.wheels && !car) { if (!r.told) { r.told = true; g.ui.toast('Come back with a car'); } return; } if (s.wheels && car.m.slim) { if (!r.told) { r.told = true; g.ui.toast('They want a car, not a moped'); } return; } if ((s.ride || s.wheels) && Math.abs(car.f) > 5) { if (g.auto) { g.auto = false; } if (!r.told) { r.told = true; g.ui.toast('Slow down and stop here'); } return; }
    if (s.rider === 'in') this.pickUp(car); if (s.rider === 'out') this.alight(car); this.advance();
  }
  advance() {
    const g = this.g, r = g.run, s = r.step; if (r.job.id === 'way') { g.dropMission(); g.run = null; this.stop(); g.audio.chime(); return g.ui.toast(`You are at ${this.here.name}`); }
    const fare = r.job.tip && s.rider === 'out' ? r.job.tip + Math.round(r.time) : 0; if (fare) { r.earned += fare; g.cash += fare; g.ui.reward(fare); }
    const ev = r.next(); if (ev !== 'complete') { g.audio.chime(); r.goal = null; return this.begin(); }
    const res = settle(this.s, r.job, r.to); g.cash += res.cash; r.earned += res.cash; g.auto = false; g.audio.win(); g.fx.confetti(g.me.x, g.y(g.me.x, g.me.z), g.me.z); g.ui.reward(res.cash); g.run = null; this.stop();
    g.ui.finished(r, res.cash, r.to ? `${res.sold ? 'You sold out ' + FACTIONS[r.job.by].name.replace('The ', 'the ') + '. ' : ''}${FACTIONS[r.to].name} think more of you` : ''); if (res.out) this.thrownOut(res.out); this.shut = this.posts.find((p) => D(p, g.me) < 14) || null; this.on.changed();
  }
  /** Takes every marker of a job off the street. */
  stop() { const g = this.g; g.path = null; g.beacon.visible = this.pointer.visible = false; g.targetNode = null; this.last = this.goal = null; if (this.panel?.choice) this.show(null); g.ui.hideJob(); }

  // ---------- passengers ----------
  waitFor(at) { this.clearRider(); const g = this.g, q = roadside(g.world, g.road, at.node) || at, look = this.run?.step.look, p = look ? { ...makePerson({ look }), y: 0, vy: 0 } : g.spawnPed(null, q); if (look) { g.scene.add(p.root); g.peds.push(p); g.spawnPed(p, q); } this.rider = this.stand(p, q, Math.atan2(at.x - q.x, at.z - q.z), 'stand'); this.town?.settle(this.rider, at); }
  seat(c) { return new THREE.Vector3(-2 * (c.m.seat.position.x || 0.36), -0.38, 0); }
  pickUp(c) { const g = this.g, p = this.rider; g.run.ride = c; if (!p || !p.root) return; g.peds = g.peds.filter((q) => q !== p); p.stay = null; g.scene.remove(p.root); if (!c.m.armour) { p.root.rotation.x = 0; g.seatDriver(c, p); p.root.position.copy(this.seat(c)); } this.riding = c; g.audio.door(); g.say(g.me, pick(here.place.map.words.cab)); }
  alight(c) { const g = this.g, p = this.rider; if (!p || !this.riding) return; p.root.parent?.remove(p.root); p.root.scale.setScalar(1); const d = g.doorPoint(c, -1, 1.7), w = g.world.walls.resolve(d.x, d.z, 0.4); g.scene.add(p.root); g.peds.push(p); g.spawnPed(p, { x: w.x, z: w.z }); p.fear = 0; p.keep = false; this.rider = this.riding = null; g.audio.door(); }
  clearRider() { if (!this.rider) return; if (this.riding) return this.alight(this.riding); this.rider.keep = false; if (this.rider.stay) this.g.crowd.leave(this.rider); this.rider = null; }

  // ---------- corners ----------
  stepTurf(dt) {
    const g = this.g, me = g.me, r = this.run, by = r?.city && r.step?.do === 'raise' ? r.job.by : this.faction; let on = null;
    for (const t of this.turf) {
      const near = g.near(t, 260); t.root.visible = near; if (near) { t.cloth.position.y = 0.9 + 3.5 * t.up; t.cloth.rotation.y = Math.sin(g.t * 0.6 + t.x) * 0.35 + 0.6; const at = t.cloth.geometry.attributes.position; if (t.owner && g.near(t, 70)) { for (let i = 0; i < at.count; i++) at.setZ(i, Math.sin(at.getX(i) * 4.2 - g.t * 6) * 0.09 * at.getX(i)); at.needsUpdate = true; } }
      if (me.state === 'foot' && D(t, me) < 2.95) on = t;
    }
    if (this.held && this.held.t !== on) { const t = this.held.t; t.up = t.owner ? 1 : 0; this.colour(t); this.held = null; g.ui.raise(null); }
    if (!on || !by || on.owner === by) { if (on && !by && this.hint !== on) { this.hint = on; g.ui.toast('Join a side to raise its flag here'); } return; }
    if (!this.held) { this.held = { t: on, k: 0 }; on.cloth.visible = true; on.cloth.material.color.set(FACTIONS[by].hex); } const h = this.held; h.k += dt / RAISE; on.up = clamp(h.k, 0, 1); g.ui.raise(on.up, on.name); if (h.k >= 1) this.take(on, by);
  }
  /** The flags as everyone else sees them. `no` means the server turned down the flag this player just raised. */
  sync(w, no = null) {
    if (this.folk) return;
    const g = this.g, first = !this.shared; this.shared = true; if (no) g.cash = Math.max(0, g.cash - 100); // the reward for that flag goes back
    if (no === 'held') g.ui.toast('Somebody got there first. Give it a moment, then try again');
    for (const t of this.turf) {
      const f = w.o[t.id] || null; if (f === t.owner || (!no && g.t < (t.sent ?? -9) + 2)) continue; const was = t.owner; t.owner = f; if (this.held?.t !== t) { t.up = f ? 1 : 0; this.colour(t); } if (first || no || !f || g.paused) continue;
      const side = FACTIONS[f].name; g.ui.toast(w.crew ? `${side} sent a street crew to ${t.name}` : f === this.faction ? `Another player on your side took ${t.name}` : was && was === this.faction ? `${side} took ${t.name} from you. That was a real player` : `A real player raised a flag for ${side.replace('The ', 'the ')} at ${t.name}`);
    }
    if (first || no) this.on.changed();
  }
  /** Once a day: who won the last war, and a share of it for those on the winning side. */
  prize(won) {
    if (this.folk) return;
    const g = this.g, s = this.s; if (!won || s.paid === won.d) return; s.paid = won.d; const F = FACTIONS[won.f], mine = this.faction === won.f; if (mine) { g.cash += 500; g.ui.reward(500); g.audio.win(); }
    g.ui.moment('place', 'The last war for the city', `${F.name} won`, mine ? 'Your share is $500. A new war is on' : 'A new war is on. Every corner counts', 5600); this.on.changed();
  }
  take(t, by) {
    const g = this.g, was = t.owner; this.held = null; g.ui.raise(null); t.owner = by; t.up = 1; t.sent = g.t; this.on.raised?.(t.id, by); this.colour(t); g.audio.chime(); g.fx.confetti(t.x, g.y(t.x, t.z), t.z); g.cash += 100; g.ui.reward(100); if (was === 'forces') g.addHeat(0.8); const out = earn(this.s, by, 3), all = this.turf.filter((q) => q.owner === by).length, r = this.run;
    if (r?.city && r.step?.do === 'raise') this.advance(); else g.ui.moment('place', FACTIONS[by].name, t.name, `${all} of ${this.turf.length} corners`);
    if (all === this.turf.length && by === this.faction) { g.cash += 2500; g.ui.reward(2500); g.audio.win(); g.ui.moment('begin', FACTIONS[by].name, 'The whole city is yours', '$2,500, and everybody knows your name', 6000); } if (out) this.thrownOut(out); this.on.changed();
  }

  // ---------- things that happen by themselves ----------
  makeEvent() {
    const g = this.g, list = nodesNear(g.g, g.me.x, g.me.z, 75).filter((i) => { const n = g.g.nodes[i], d = D(n, g.me); return d > 28 && d < 75 && !this.posts.some((p) => D(p, n) < 35); }); if (!list.length) return; const at = roadside(g.world, g.road, pick(list)); if (!at) return; const ev = pick((this.town?.events() || EVENTS).filter((e) => e.id !== this.lastEvent)); this.lastEvent = ev.id;
    const p = { ...at, id: 'event', kind: 'event', event: ev, name: ev.name, colour: 0x57c785, left: 75, crew: [] }; this.mark(p); this.posts.push(p); this.event = p; this.man(); g.ui.toast(`${ev.name} nearby. Look for the green ring`);
  }
  endEvent() { const p = this.event; if (!p) return; this.unmark(p); this.posts = this.posts.filter((q) => q !== p); this.event = null; for (const q of p.crew) if (q) { q.keep = false; if (q.stay && this.g.peds.includes(q)) this.g.crowd.leave(q); } if (this.panel?.at === p) this.show(null); this.next.event = 50 + Math.random() * 45; }
  stepLife(dt) {
    const g = this.g, n = this.next; if ((n.crew -= dt) < 0) { n.crew = 1.5; this.man(); this.tow(); }
    if (this.event) { if ((this.event.left -= dt) < 0 || !g.near(this.event, 170)) this.endEvent(); } else if (!this.run && !g.heat && (n.event -= dt) < 0) { n.event = 20; this.makeEvent(); }
    if ((n.rival -= dt) < 0) { n.rival = 100 + Math.random() * 60; const m = !this.shared && counter(this.turf, this.faction, (t) => g.near(t, 90)); if (m) { m.spot.owner = m.owner; m.spot.up = 1; this.colour(m.spot); g.ui.toast(`${FACTIONS[m.owner].name} took ${m.spot.name} from you`); this.on.changed(); } }
    if ((n.rent -= dt) < 0) { n.rent = 60; const c = this.faction ? this.turf.filter((t) => t.owner === this.faction).length : 0; if (c) { g.cash += c * 25; g.ui.reward(c * 25); } }
    for (const f of SIDES) if (this.s.standing[f] <= -40 && g.t > (this.angry || 0)) { const h = this.hq(f); if (h && g.near(h, 22)) { this.angry = g.t + 14; const who = h.crew.find((q) => q?.stay); if (who) g.say(who, pick(SHOUTS[f])); if (f === 'forces') g.addHeat(0.6); } }
  }
  /** A side's own vehicles find their way home once the player has left them far behind. */
  tow() { const g = this.g, r = this.run; for (const h of this.posts) for (const c of h.fleet || []) if (c !== g.car && c !== r?.ride && c !== r?.goal?.car && g.me.target !== c && c.mode === 'parked' && D(c, c.spot) > 25 && !g.near(c, 90) && !g.near(c.spot, 60) && !g.cars.some((o) => o !== c && D(o, c.spot) < 5)) { Object.assign(c, { x: c.spot.x, z: c.spot.z, h: c.spot.h, vx: 0, vz: 0, f: 0, gx: undefined, gy: undefined }); g.placeCar(c); } }

  /** Pays a shared taxi to a sight you have already found. Your car comes along if you are in it. */
  ride(p) {
    const g = this.g; if (g.heat > 0 || g.arrest) return g.ui.toast('No taxi stops while the patrol is after you'); if (g.me.state !== 'foot' && g.me.state !== 'car') return; const cost = p.kind === 'player' ? 0 : TAXI; if (g.cash < cost) return g.ui.toast('You need $20 for the taxi'); g.cash -= cost; this.drop();
    g.blink(() => { const c = g.me.state === 'car' ? g.car : null; if (c) { c.x = p.x; c.z = p.z; g.toRoad(c, null); g.me.x = c.x; g.me.z = c.z; g.yaw = c.h; } else { const step = () => { const q = roadside(g.world, g.road, p.node ?? nearestNode(g.g, p.x, p.z)) || p, o = p.kind === 'player' ? g.world.walls.resolve(q.x + 1.8, q.z + 0.6, 0.4) : q; Object.assign(g.me, { x: o.x, z: o.z, y: 0, vy: 0, speed: 0, gx: undefined, gy: undefined }); g.yaw = g.me.h = Math.atan2(p.x - o.x, p.z - o.z); }; step(); this.town?.after(g.me, step); } g.focus = null; g.ui.toast(p.name); });
  }
  /** Where a visit can begin: where you left off, where the game always started, anything you could walk to, and any sight you have found. */
  starts() {
    const g = this.g, n = g.g.nodes[g.world.spawn], out = []; if (this.last) out.push({ kind: 'start', name: 'Where you left off', note: 'Carry on from the same street', colour: '#ff8c1e', x: this.last[0], z: this.last[1] });
    if (this.sided) out.push({ kind: 'start', usual: true, name: 'Beside the Al-Amin Mosque', note: 'The middle of downtown, close to everything', colour: '#ff8c1e', x: g.me.x, z: g.me.z, node: g.world.spawn }); return [...out, ...(this.town?.starts || []), ...this.places().filter((p) => p.kind !== 'garage' && (p.kind !== 'sight' || p.known))];
  }
  /** Puts the player down at a chosen spot, a few steps from whoever stands there, with their own car at the nearest free kerb. */
  arrive(p) {
    const g = this.g, own = g.cars[0]; this.begun = true; if (!p || p.usual) return; const node = p.node ?? nearestNode(g.g, p.x, p.z), busy = [...this.posts, ...this.turf], q = roadside(g.world, g.road, node, busy, 7) || roadside(g.world, g.road, node, busy) || g.g.nodes[node], far = D(q, p) > 3 ? p : g.g.nodes[node];
    Object.assign(g.me, { x: q.x, z: q.z, y: 0, vy: 0, speed: 0, gx: undefined, gy: undefined }); g.yaw = g.me.h = Math.atan2(far.x - q.x, far.z - q.z); g.focus = null;
    const at = own?.mode === 'parked' && this.kerb(node); if (at) { Object.assign(own, { x: at.x, z: at.z, h: at.h, vx: 0, vz: 0, f: 0, gx: undefined, gy: undefined }); g.placeCar(own); }
    this.town?.after(p, () => this.arrive(p)); // the walls of a far street arrive a moment later
  }
  /** Everything worth going to, for the big map. */
  places() {
    const g = this.g, own = (t) => (t.owner ? FACTIONS[t.owner].name.replace('The ', '') : 'Nobody'), out = [];
    for (const p of this.posts) out.push({ kind: p.kind, name: p.kind === 'contact' ? p.contact.title : p.name, note: p.kind === 'hq' ? (this.faction === p.faction ? 'Your side' : 'Jobs, and a way in') : p.kind === 'contact' ? p.name : p.note || 'Somebody needs you', colour: p.kind === 'hq' ? FACTIONS[p.faction].colour : p.kind === 'event' ? '#57c785' : '#ffffff', x: p.x, z: p.z, node: p.node });
    for (const t of this.turf) out.push({ kind: 'turf', name: t.name, note: `Held by: ${own(t)}`, colour: t.owner ? FACTIONS[t.owner].colour : '#b9c0c4', x: t.x, z: t.z, node: t.node }); if (g.garage) out.push({ kind: 'garage', name: 'Garage', note: 'New paint and a faster engine', colour: '#4aa3f0', x: g.garage.x, z: g.garage.z });
    for (const f of g.finds) { const known = g.found.has('l:' + f.name); out.push({ kind: 'sight', name: known || f.wide ? f.name : 'Something to discover', note: known ? 'Found' : f.wide ? 'Not visited yet' : 'Get close to find out', known, colour: '#c08a4a', x: f.x, z: f.z, node: nearestNode(g.g, f.x, f.z) }); }
    for (const p of g.others?.dots() || []) out.push({ kind: 'player', name: p.name, note: 'Another player', colour: '#a274ff', x: p.x, z: p.z, node: nearestNode(g.g, p.x, p.z) }); return out;
  }

  step(dt) {
    const g = this.g, me = g.me, car = me.state === 'car' ? g.car : null; this.dressUp(); this.town?.step(); this.folk?.step(dt); if (car?.m.turret) car.m.turret.rotation.y += wrap(wrap(g.yaw - car.h) - car.m.turret.rotation.y) * (1 - Math.exp(-3 * dt));
    for (const p of this.posts) { p.m.tick(g.t); p.m.visible = g.near(p, 200); g.fitText(p.sign, p.kind === 'hq' ? 150 : 70); }
    this.stepTurf(dt); this.stepLife(dt); this.day?.step(dt); if (this.panel?.choice || g.arrest) return;
    const still = me.state === 'foot' || (car && Math.abs(car.f) < 3), at = still && !g.atGarage ? this.posts.filter((p) => D(p, me) < (car ? HERE + 4 : HERE)).sort((a, b) => D(a, me) - D(b, me))[0] || (!car && g.boards?.here) || null : null;
    if (this.shut && this.shut !== at) { if (!at || D(this.shut, me) > 10) this.shut = null; } const show = at && at !== this.shut && !g.dark ? at : null; if (show !== (this.panel?.at || null)) this.show(show ? this.offer(show) : null);
  }
}
