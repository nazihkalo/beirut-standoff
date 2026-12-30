// The other players in the open city: their bodies, vehicles, names and dots on the map. What is said over the line is in together-rules.js.
import { makePerson, animatePerson, disposePerson, makeCar, disposeCar } from './actors.js';
import { dress, setMask, makeArmour } from './standoff-models.js';
import { makeMoped } from './traveller-models.js';
import { makeGirl, poseGirl } from './girl.js';
import { reachFor } from './people.js';
import { textSprite } from './scenery.js';
import { LITE } from './device.js';
import { here } from './cities/here.js';
import * as THREE from 'three';
import { Track, NEAR, OFTEN, SELDOM, pack, unpack, moved, link, othersText } from './together-rules.js';

export const COLOUR = '#a274ff'; // real people, on the map and beside their names
const BODIES = LITE ? 6 : 16, SHIRTS = [0x2f7fd0, 0xd9a441, 0x3f8f5c, 0xb0486b, 0x7a5cc0, 0xd8d4ca, 0x47586c, 0xe4572e], WAVE = 2.4, LEFT = 70, CLOTHES = ['denim', 'tee', 'jacket', 'long', 'tee2'], D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const hand = new THREE.Vector3(), hello = (n) => { const all = here.place.map.words.hello; return all[n % all.length]; };
/** Raises an arm and swings it. `t` is what is left of the wave, in seconds. The bag arm, because the other one holds the matcha. */
export function wave(p, t) { const k = Math.min(1, t * 3, (WAVE - t) * 3); if (k > 0) { p.rig.mesh.updateWorldMatrix(true, true); reachFor(p, 8, hand.set(0.42 + Math.sin(t * 11) * 0.13, 1.83, 0.12), k); } }

function body(look, id) {
  if (look === 'girl') return makeGirl(0); if (look === 'valet') return makePerson({ look: 'white' });
  if (look === 'protest' || look === 'forces') { const p = dress(look === 'protest' ? 'overall' : 'army', { player: true }); setMask(p, false); p.rig.hero = false; return p; }
  return makePerson({ look: CLOTHES[id % CLOTHES.length], top: SHIRTS[id % SHIRTS.length], legs: 0x2e4057 }); // by number, so that everybody sees the same person
}

export class Together {
  /** `name` is what the player typed; the server has the last word on it. `said` hears their name as the others see it. */
  constructor(g, name, said = () => {}, opts) {
    Object.assign(this, { g, said, list: [], on: false, me: null, sent: null, next: 0, waving: 0, hinted: 0, news: 0 }); this.known = new Map(); this.walkers = [];
    this.link = link((m) => this.hear(m), () => ({ t: 'hi', n: name }), { ...(here.place.id !== 'beirut' && { city: here.place.id }), ...opts });
  }
  get now() { return performance.now(); }

  // ---------- what the server says ----------
  hear(m) {
    if (!m) { this.on = false; this.sent = null; for (const p of [...this.list]) this.forget(p); return; }
    if (m.all) { for (const p of [...this.list]) this.forget(p); this.on = true; this.me = m.me; this.next = 0; for (const [id, n] of m.all) this.meet(id, n); this.called = m.n; }
    if (m.in) { const p = this.meet(...m.in); if (this.list.length < 12 && this.now > this.news) { this.news = this.now + 20e3; this.g.ui.toast(`${p.name} is in ${here.place.name} now`); } }
    if (m.out) { const p = this.known.get(m.out); if (p) this.forget(p); }
    if (m.m) for (const [id, x, z] of m.m) { const p = this.known.get(id); if (p) p.dot = { x, z }; }
    if (m.p) for (const [id, ...a] of m.p) { const p = this.known.get(id); if (!p) continue; const s = unpack(a); p.track.push(s, this.now); p.dot = { x: s.x, z: s.z }; }
    if (m.e) { const p = this.known.get(m.e[0]); if (p?.shown) this.greeted(p, m.e[1]); }
  }
  meet(id, name) { const old = this.known.get(id); if (old) this.forget(old); const p = { id, name, track: new Track(), dot: null, x: NaN, z: NaN, y: 0, shown: false, waving: 0 }; this.known.set(id, p); this.list.push(p); return p; }
  forget(p) { this.known.delete(p.id); this.list = this.list.filter((q) => q !== p); this.walkers = this.walkers.filter((q) => q !== p); this.strip(p); this.leaveCar(p); if (p.label) { this.g.scene.remove(p.label); p.label.material.map.dispose(); p.label.material.dispose(); p.label = null; } }
  greeted(p, kind) {
    const g = this.g; if (kind === 'horn') return void (p.car && g.audio.horn(p.x, p.z)); p.waving = WAVE; g.say(p, hello(p.id));
    if (D(p, g.me) < 60 && this.now > this.hinted) { this.hinted = this.now + 15e3; g.ui.toast(`${p.name} waves at you`); }
  }

  // ---------- what we say ----------
  report() {
    const g = this.g, me = g.me, c = me.state === 'car' ? g.car : null, now = this.now; if (!this.on || now < this.next) return;
    const s = pack({ t: now, x: c ? c.x : me.x, z: c ? c.z : me.z, y: c ? c.gy ?? 0 : me.root.position.y, h: c ? c.h : me.h, v: c ? c.f : me.moved || 0, look: me.girl ? 'girl' : g.city?.worn || 'walk', ride: c?.m.type, colour: c?.color, steer: c?.steer, air: me.y > 0.05 });
    const close = this.list.some((p) => p.dot && D(p.dot, me) < NEAR * 1.3); if (!moved(this.sent, s) || (!close && this.sent && now - this.last < SELDOM)) return; // alone in this part of town: a sign of life is enough
    if (this.link.say(s)) { this.sent = s; this.last = now; this.next = now + OFTEN; }
  }
  /** Waves at whoever is near. False when there is nobody to see it. */
  wave() { if (!this.nearest(80)) return false; if (this.waving > 0) return true; this.waving = WAVE; this.link.say({ t: 'wave' }); this.g.say(this.g.me, hello(this.me || 0)); return true; }
  horn() { if (this.nearest(120)) this.link.say({ t: 'horn' }); }
  nearest(r) { let b = null; for (const p of this.list) if (p.shown && D(p, this.g.me) < r && (!b || D(p, this.g.me) < D(b, this.g.me))) b = p; return b; }

  // ---------- drawing them ----------
  strip(p) { if (!p.person) return; p.person.root.parent?.remove(p.person.root); disposePerson(p.person); p.person = null; }
  /** Takes their vehicle off the street. The one they sit in first gives its driver back. */
  leaveCar(p) { const c = p.car; if (!c) return; p.car = null; if (p.person) { c.m.seat.remove(p.person.root); p.seated = false; } const g = this.g, i = g.cars.indexOf(c); if (i >= 0) g.cars.splice(i, 1); g.scene.remove(c.m.root); if (c.m.tail && c.m.wheels) disposeCar(c.m); }
  takeCar(p, s) {
    const g = this.g, old = p.car; if (old && old.m.type === s.ride && old.color === s.colour && (!old.left || D(old, s) < 8)) { old.left = false; return old; } this.leaveCar(p);
    const r = g.city?.run, twin = g.cars.find((c) => c.mode === 'parked' && !c.home && !c.spot && ![g.cars[0], g.me.target, r?.ride, r?.goal?.car].includes(c) && D(c, s) < 1.6); if (twin) g.removeCar(twin); // the parked car they just took is ours too. cars[0] is the one every player starts with, and keeps
    const m = s.ride === 'moped' ? makeMoped() : s.ride === 'tank' || s.ride === 'carrier' ? makeArmour(s.ride) : makeCar(s.colour, g.lane, s.ride === 'police', s.ride);
    const c = p.car = { m, color: s.colour, x: s.x, z: s.z, h: s.h, vx: 0, vz: 0, f: 0, lat: 0, steer: 0, acc: 0, brake: false, door: 0, mode: 'other', stuck: 0, gy: s.y, solid: false, left: false }; g.scene.add(m.root); g.cars.push(c); g.placeCar(c); return c;
  }
  /** Two players may start in the same parking spot: their cars only bump into each other after they have come apart once. */
  part(c) { const mine = this.g.car; if (c.apart !== mine) { c.apart = mine; c.solid = false; } c.solid ||= !!mine && D(c, mine) > 7; }
  seat(p, c) { const r = p.person.root; if (p.seated && r.parent === c.m.seat) return; r.parent?.remove(r); r.scale.setScalar(0.9); r.position.set(0, -0.38, 0); r.rotation.set(0, 0, 0); c.m.seat.add(r); p.seated = true; for (let i = 0; i < 12; i++) animatePerson(p.person, 0.05, { mode: c.m.pose || 'sit' }); }
  stand(p) { const r = p.person.root; if (!p.seated && r.parent === this.g.scene) return; r.parent?.remove(r); r.scale.setScalar(1); this.g.scene.add(r); p.seated = false; }
  show(p, s, dt, full) {
    const g = this.g, away = D(s, g.me); Object.assign(p, { x: s.x, z: s.z, y: 0, gy: s.y, h: s.h, shown: true }); if (p.person && p.look !== s.look) this.strip(p);
    if (full && !p.person) { p.person = body(s.look, p.id); p.look = s.look; p.seated = false; } else if (!full && p.person) this.strip(p);
    if (s.ride) {
      const c = this.takeCar(p, s), was = c.f; Object.assign(c, { x: s.x, z: s.z, h: s.h, f: s.v, vx: Math.sin(s.h) * s.v, vz: Math.cos(s.h) * s.v, steer: s.steer, lat: s.steer * s.v * 0.4 }); if (Math.abs(c.gy - s.y) > 1.2) c.gy = s.y;
      if (dt) { c.acc += ((s.v - was) / dt - c.acc) * Math.min(1, dt * 8); c.brake = c.acc * Math.sign(s.v || 1) < -1.5 || Math.abs(s.v) < 0.2; } this.part(c);
      if (p.person) { this.seat(p, c); if (away < 60) animatePerson(p.person, dt, { mode: c.m.pose || 'sit', turn: s.steer }); }
    } else {
      const c = p.car; if (c && !c.left) { c.left = true; c.f = c.vx = c.vz = c.steer = c.lat = c.acc = 0; c.brake = false; } if (c) this.part(c); if (c && D(c, s) > LEFT) this.leaveCar(p); // it stays where they got out, until they have walked away from it
      if (p.person) { this.stand(p); const r = p.person.root; r.position.set(s.x, s.y, s.z); r.rotation.y = s.h; r.visible = away < 170; if (away < 110) { animatePerson(p.person, dt, { speed: s.air ? 4 : Math.abs(s.v), mode: s.air ? 'jump' : 'move' }); if (p.person.girl) poseGirl(p.person, dt, { busy: p.waving > 0, still: Math.abs(s.v) < 0.3 }); if (p.waving > 0) wave(p.person, p.waving); } }
    }
    p.waving = Math.max(0, p.waving - dt); p.label ||= this.tag(p); p.label.position.set(s.x, s.y + (s.ride ? (p.car.m.tall || 1.5) + 0.75 : 2.15), s.z); g.fitText(p.label, 240, 1.05);
  }
  tag(p) { const t = textSprite(p.name, { dot: COLOUR }); this.g.scene.add(t); return t; }
  hide(p) { if (!p.shown) return; p.shown = false; p.x = p.z = NaN; this.strip(p); this.leaveCar(p); if (p.label) p.label.visible = false; }
  step(dt) {
    const g = this.g, now = this.now, near = []; this.waving = Math.max(0, this.waving - dt); this.report(); if (this.called) { this.said(this.called); this.called = ''; } // not before the game has begun, or nobody reads it
    for (const p of this.list) { const s = p.track.at(now); if (s && D(s, g.me) < NEAR * 0.95 && (!p.dot || D(p.dot, g.me) < NEAR * 1.2)) near.push([D(s, g.me), p, s]); else this.hide(p); }
    near.sort((a, b) => a[0] - b[0]); near.forEach(([, p, s], i) => this.show(p, s, dt, i < BODIES + (p.person ? 3 : 0))); this.walkers = near.filter(([, p, s]) => !s.ride).map(([, p]) => p);
    const p = near[0]?.[1]; if (p && !p.hinted && near[0][0] < 45 && now > this.hinted) { p.hinted = true; this.hinted = now + 15e3; g.ui.toast(document.body.classList.contains('touching') ? `${p.name} is right here. Tap Wave to say hello` : `${p.name} is right here. Press G to wave`); }
  }
  /** Does the player's own car bump into this one? Everything else on the street is different for every player, so it does not count. */
  bumps(a, b) { const c = this.g.car; return (a === c && b.solid) || (b === c && a.solid); }
  /** For the maps: everybody whose place is known. */
  dots() { return this.list.filter((p) => p.shown || p.dot).map((p) => ({ name: p.name, x: p.shown ? p.x : p.dot.x, z: p.shown ? p.z : p.dot.z })); }
  get text() { return this.on ? othersText(this.list.map((p) => (p.shown ? p : p.dot || {})), this.g.me) : ''; }
  dispose() { this.link.end(); }
}
