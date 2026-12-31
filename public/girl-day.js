// What the Matcha Girl does all day: a short scene at each of her three stops, and two friends who are always at the café.
import * as THREE from 'three';
import { animatePerson, makePerson } from './people.js';
import { makeGirl, poseGirl } from './girl.js';
import { merge, box, tube } from './standoff-models.js';
import { textSprite } from './scenery.js';
import { damp, wrap, clamp } from './play.js';
import { GIRL_DAY, STOPS, CLASS, ORDERS, GOSSIP, clearing } from './girl-rules.js';

const D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), WOOD = 0xb98d5c, CREAM = 0xf1e8d8, PINK = 0xe9b7b4, GREEN = 0x7fa03e, BRASS = 0xc39a4a, HOLD = 9, SEAT = 0.98;
/** Arms for each Pilates pose: out, up and forward, for a person as they stand. */
const POSES = [[0.62, 1.36, 0.1], [0.17, 1.86, 0.06], [0.2, 1.36, 0.52], [0.5, 1.66, 0.1]];

/** Turns the player into her. */
export function becomeGirl(g) { const me = g.me, p = makeGirl(0); me.root.parent?.remove(me.root); g.scene.add(p.root); Object.assign(me, p); me.rig.hero = true; me.girl.cup.tea.visible = false; g.cash = 120; } // yesterday's cup, still in her hand

export class GirlDay {
  constructor(city) {
    const g = this.g = city.g; this.city = city; this.id = 'girl'; this.title = 'Fashionably late'; this.scene = null; this.at = {}; this.models = []; const w = g.world, taken = [...city.posts, ...city.turf];
    for (const id in STOPS) { const s = STOPS[id], q = clearing(w, g.road, s.at, s.room, taken); if (!q) continue; Object.assign(q, { name: s.name, id }); this.at[id] = q; taken.push(q); }
    this.solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }); if (this.at.pilates) this.studio(this.at.pilates); if (this.at.matcha) this.bar(this.at.matcha); if (this.at.saifi) this.cafe(this.at.saifi);
  }
  get ready() { return !!(this.at.pilates && this.at.matcha && this.at.saifi); }
  /** Builds something at a stop. x is to the right and z towards the street. */
  put(at, parts, name, up = 3) { const g = this.g, m = new THREE.Mesh(merge(parts), this.solid), y = g.y(at.x, at.z); m.castShadow = m.receiveShadow = true; m.position.set(at.x, y + 0.02, at.z); m.rotation.y = at.h; g.scene.add(m); this.models.push({ m, at }); if (name) { const s = textSprite(name, { dot: '#e9a3b4' }); s.position.set(at.x, y + up, at.z); g.scene.add(s); at.sign = s; } return m; }
  spot(at, x, z, turn = 0) { const c = Math.cos(at.h), s = Math.sin(at.h); return { x: at.x + x * c + z * s, z: at.z - x * s + z * c, h: at.h + turn }; }
  /** Somebody who belongs to a stop. They never walk off, so the crowd does not need to know them. */
  person(p, q, mode, lift = 0) { const g = this.g, o = Object.assign(p, q, { mode, y: 0, lift }); g.scene.add(o.root); o.root.position.set(o.x, g.y(o.x, o.z) + lift, o.z); o.root.rotation.y = o.h; return o; }
  studio(at) {
    const mat = (x, z, c) => [box(0.62, 0.025, 1.75), c, x, 0.013, z]; this.put(at, [mat(0, 0.75, PINK), mat(-1.25, 0.75, 0xb9c4a8), mat(1.25, 0.75, 0xc9b7d4), mat(0, -1.35, CREAM), [new THREE.SphereGeometry(0.3, 20, 14), 0xd58f8b, 1.9, 0.3, -1.4], [tube(0.02, 0.02, 1.5, 8), BRASS, -1.75, 0.75, -1.9], [tube(0.02, 0.02, 1.5, 8), BRASS, -0.95, 0.75, -1.9], [box(0.86, 0.62, 0.03), CREAM, -1.35, 1.2, -1.9]], at.name);
    this.class = [this.person(makeGirl(2), this.spot(at, 0, -1.35), 'stand'), this.person(makeGirl(1), this.spot(at, -1.25, 0.75, Math.PI), 'stand')]; at.stand = this.spot(at, 0, 0.75, Math.PI);
  }
  bar(at) {
    const cup = (x) => [[tube(0.035, 0.028, 0.11, 14), GREEN, x, 1.115, 0.1], [tube(0.037, 0.037, 0.008, 14), 0xffffff, x, 1.175, 0.1]], stripes = Array.from({ length: 8 }, (_, i) => [box(0.25, 0.03, 1.15), i % 2 ? 0xffffff : GREEN, -0.875 + i * 0.25, 2.2, 0.12, 0.16]);
    this.put(at, [[box(1.7, 1, 0.55), CREAM, 0, 0.5], [box(1.84, 0.06, 0.68), WOOD, 0, 1.03], [box(1.2, 0.34, 0.02), 0x2e5a34, 0, 0.62, 0.29], ...[-0.9, 0.9].map((x) => [tube(0.02, 0.02, 2.2, 8), BRASS, x, 1.1, -0.24]), ...[-0.9, 0.9].map((x) => [tube(0.02, 0.02, 2.05, 8), BRASS, x, 1.02, 0.3]), ...stripes, ...cup(0.45), ...cup(0.56), ...cup(0.67), [tube(0.09, 0.07, 0.1, 18), 0x3c4a3a, -0.5, 1.11], [tube(0.012, 0.012, 0.16, 6), WOOD, -0.47, 1.19, 0, 0, 0, 0.4]], at.name);
    this.barista = this.person(makePerson({ look: 'white' }), this.spot(at, 0, -0.75), 'stand'); at.stand = this.spot(at, -0.1, 1.15, Math.PI);
  }
  cafe(at) {
    const parts = [[tube(0.44, 0.44, 0.035, 28), 0xe6ddcd, 0, 0.74], [tube(0.03, 0.03, 0.7, 10), 0x2b2b2b, 0, 0.37], [tube(0.24, 0.26, 0.03, 20), 0x2b2b2b, 0, 0.02], [tube(0.03, 0.03, 3.05, 10), CREAM, 1.5, 1.52, 0.75], [tube(0.022, 0.022, 1.68, 8), CREAM, 0.75, 3.0, 0.375, 0, -0.464, Math.PI / 2], [tube(0.3, 0.34, 0.07, 20), 0x6a6660, 1.5, 0.035, 0.75]], N = 10;
    for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, b = (i + 1) / N * Math.PI * 2, R = 1.6, tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([0, 2.95, 0, Math.sin(b) * R, 2.45, Math.cos(b) * R, Math.sin(a) * R, 2.45, Math.cos(a) * R, 0, 2.95, 0, Math.sin(a) * R, 2.45, Math.cos(a) * R, Math.sin(b) * R, 2.45, Math.cos(b) * R], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute(12, 2)); tri.setIndex([0, 1, 2, 3, 4, 5]); tri.computeVertexNormals(); parts.push([tri, i % 2 ? CREAM : PINK]); }
    this.seats = [0, 2.2, -2.2].map((a) => { // the empty chair has its back to the street, so the camera sees the friends
      const cx = Math.sin(a) * SEAT, cz = Math.cos(a) * SEAT, put = (geo, c, x, y, z) => parts.push([geo.translate(x, y, z).rotateY(a), c, cx, 0, cz]); put(box(0.44, 0.04, 0.42), WOOD, 0, 0.45, 0); put(box(0.44, 0.38, 0.03), WOOD, 0, 0.72, 0.21); for (const x of [-0.19, 0.19]) for (const z of [-0.18, 0.2]) put(tube(0.014, 0.014, z > 0 ? 0.92 : 0.45, 6), BRASS, x, z > 0 ? 0.46 : 0.225, z);
      return { ...this.spot(at, Math.sin(a) * (SEAT - 0.42), Math.cos(a) * (SEAT - 0.42)), h: at.h + a + Math.PI }; });
    this.put(at, parts, at.name, 3.5); this.friends = [1, 2].map((n) => this.person(makeGirl(n), this.seats[n], 'bench')); at.stand = this.seats[0]; at.up = this.spot(at, 0.85, SEAT + 0.55, Math.PI);
  }

  /** Her day, from the top. */
  start() { if (!this.ready) return; this.post(false); this.g.me.girl.cup.tea.visible = false; this.city.start(GIRL_DAY); }
  /** Between two days the friends wait for her at the table: walk up to them to do it all again. */
  post(on) {
    const c = this.city, at = this.at.saifi; if (!at || !!on === !!this.again) return; if (!on) { c.posts = c.posts.filter((p) => p !== this.again); if (c.panel?.at === this.again) c.show(null); c.unmark(this.again); this.again = null; return; }
    const q = this.spot(at, 0, 2.6); this.again = { ...q, node: at.node, id: 'c:girl', kind: 'contact', self: true, name: 'The girls', colour: 0xe9a3b4, contact: { id: 'girl', title: 'Do it all again', text: 'Sit. No, first go to Pilates. Then matcha. Then sit. We have standards.' } }; c.posts.push(this.again); c.mark(this.again); c.shut = this.again;
  }
  play(id, at) { const g = this.g, me = g.me; if (this.scene) return; g.iqos.stop(); this.scene = { id, at, t: 0, k: 0, i: 0, lines: [], from: { x: me.x, z: me.z, h: me.h } }; me.speed = me.moved = me.vy = me.y = 0; g.keys.delete('Space'); g.run.target = null; if (id === 'pilates') this.say(this.class[0], 'You are late, habibti. Mat.'); if (id === 'matcha') { this.say(this.barista, 'The usual? Yesterday’s?'); } if (id === 'gossip') this.say(this.friends[0], 'Yiii! Look who is here!'); }
  cancel() { const s = this.scene; if (!s) return; this.scene = null; this.city.last = null; const g = this.g, me = g.me, q = s.at.up || s.at.stand; me.x = q.x; me.z = q.z; me.root.rotation.z = 0; g.ui.raise(null); if (this.city.panel?.choice) this.city.show(null); for (const p of this.class) p.arms = null; }
  end() { this.cancel(); this.city.advance(); }
  /** Lines come one after the other, so that nobody talks over anybody. */
  say(who, text, wait = 0) { const q = this.scene.lines, last = q.at(-1); q.push({ who, text, t: Math.max(this.scene.t, last ? last.t + 2 : 0) + wait }); return q.at(-1).t + 2; }
  /** Keys that would walk her out of a scene do nothing while it runs. */
  press(code) { return !!this.scene && !/^(Digit|KeyM|KeyF)/.test(code); }
  ask(who, title, text, list, run) { this.city.show({ at: null, choice: true, who, title, text, options: list.map((o) => ({ label: o.label, note: o.cost ? `$${o.cost}` : '', run: () => { this.city.show(null); run(o); } })) }); }

  /** Holds the player in place during a scene. */
  hold(dt) {
    const g = this.g, me = g.me, s = this.scene, q = s.at.stand, k = clamp(s.t / 0.5, 0, 1), sat = s.id === 'gossip'; s.t += dt; me.x = s.from.x + (q.x - s.from.x) * k; me.z = s.from.z + (q.z - s.from.z) * k; me.h = s.from.h + wrap(q.h - s.from.h) * k; me.px = me.x; me.pz = me.z; me.speed = me.moved = 0;
    for (const l of s.lines) if (!l.said && s.t > l.t) { l.said = true; l.who.talk = 1.8; g.say(l.who, l.text); } this[s.id](s, dt); if (this.scene !== s) { me.root.position.set(me.x, g.footY(me, dt), me.z); return; }
    me.root.position.set(me.x, g.footY(me, dt), me.z); me.root.rotation.set(0, me.h, s.bend || 0); animatePerson(me, dt, { mode: sat && k === 1 ? 'bench' : k < 1 ? 'move' : 'stand', speed: k < 1 ? 1.5 : 0 }); poseGirl(me, dt, { arms: s.arms, sat: sat && k === 1, talk: this.talk(me, dt) });
  }
  talk(p, dt) { p.talk = Math.max(0, (p.talk || 0) - dt); return p.talk > 0 ? 1 : 0; }
  pilates(s, dt) {
    const g = this.g; if (s.t < 1.6) return; const held = g.down('Space') || g.touch.hand || g.pad.hand > 0.5, was = Math.floor(s.k * 4), full = s.k >= 1; if (!full) { s.k = Math.min(1, s.k + dt / HOLD * (held ? 1 : 0.3)); g.ui.raise(s.k, '', held ? 'Beautiful. Keep holding' : document.body.classList.contains('touching') ? 'Hold Jump to keep the pose' : 'Hold Space to keep the pose'); }
    const i = Math.min(3, Math.floor(s.k * 4)); if (s.i <= i) { this.say(this.class[0], CLASS[i]); s.i = i + 1; if (i > was) g.audio.chime(); }
    const to = POSES[i], shake = held || full ? 0 : 0.03; s.arms = (s.arms || [0.3, 0.95, 0.1]).map((v, n) => damp(v, to[n], 5, dt) + Math.sin(s.t * 23 + n * 2) * shake * 0.25); s.bend = damp(s.bend || 0, i === 1 ? 0.16 : i === 3 ? -0.16 : 0, 3, dt); for (const p of this.class) { p.arms = s.arms; p.bend = s.bend * (p === this.class[0] ? -1 : 1); }
    if (full && !s.out) { s.out = this.say(g.me, 'I can feel my lipstick.') ; g.ui.raise(null); } if (s.out && s.t > s.out) { for (const p of this.class) p.bend = 0; this.end(); }
  }
  matcha(s) {
    const g = this.g, cup = g.me.girl.cup; if (!s.asked && s.t > 2) { s.asked = true; this.ask('The barista', 'What will it be?', 'We have matcha. We also have matcha with ice.', ORDERS, (o) => { g.cash = Math.max(0, g.cash - o.cost); this.say(this.barista, o.say.slice(0, 40)); s.out = this.say(g.me, 'Wait. Photo first.'); }); }
    if (s.out && s.t > s.out - 2.6 && !cup.tea.visible) { cup.tea.visible = true; g.me.girl.next = 1.6; g.audio.chime(); } if (s.out && s.t > s.out + 1.4) this.end();
  }
  gossip(s) {
    const g = this.g; if (s.wait && s.t < s.wait) return; if (s.t < 2) return; const round = GOSSIP[s.i];
    if (!round) { if (!s.out) s.out = this.say(this.friends[1], 'Same time tomorrow?'); if (s.t > s.out) this.end(); return; }
    if (s.asked) return; s.asked = true; this.ask('The girls', round.ask, 'Choose your words. It will be all over Beirut by lunch.', round.topics, (o) => { this.say(g.me, o.say); this.say(this.friends[0], o.back[0]); s.wait = this.say(this.friends[1], o.back[1]) + 0.3; s.i++; s.asked = false; this.laugh = s.wait; });
  }

  /** Turns the camera to her face while a scene runs. */
  view(dt) { const g = this.g, s = this.scene; if (g.lookIdle > 1.2) g.yaw += wrap(s.at.stand.h + Math.PI + (s.id === 'gossip' ? 0.12 : s.id === 'matcha' ? 2.45 : 0.55) - g.yaw) * (1 - Math.exp(-2.6 * dt)); this.near = damp(this.near ?? 1, s.id === 'pilates' ? 1.05 : 0.78, 3, dt); return { turn: 0, near: this.near, k: 0.5 }; }
  step(dt) {
    const g = this.g, me = g.me, run = this.city.run; for (const { m, at } of this.models) { m.visible = g.near(at, 220); if (at.sign) { g.fitText(at.sign, 60); if (this.again && at === this.at.saifi) at.sign.visible = false; } } // the ring at the table has the same name on it
    const pose = (p, o) => { p.root.visible = g.near(p, 130); if (!g.near(p, 55)) return; p.root.rotation.set(0, p.h, p.bend || 0); animatePerson(p, dt, { mode: p.mode, speed: 0 }); if (p.girl) poseGirl(p, dt, o(p)); };
    for (const p of this.class || []) pose(p, () => ({ arms: p.arms || [0.24, 0.92, 0.12] })); if (this.barista) pose(this.barista); for (const p of this.friends || []) pose(p, () => ({ sat: true, talk: this.talk(p, dt) }));
    const at = this.at.saifi; if (me.state === 'foot' && !this.scene && at) for (const [q, r] of [[at, 0.85], [this.at.matcha, 0.95], ...(this.friends || []).map((p) => [this.spotOut(p), 0.5])]) { const d = D(q, me); if (d < r && d > 0.01) { me.x = q.x + (me.x - q.x) / d * r; me.z = q.z + (me.z - q.z) / d * r; } } // nobody walks through the table
    if (this.scene && (g.arrest || me.down || me.state !== 'foot')) this.cancel(); this.post(!run && !this.scene && this.begun); if (run) this.begun = true;
  }
  spotOut(p) { return { x: p.x - Math.sin(p.h) * 0.42, z: p.z - Math.cos(p.h) * 0.42 }; }
}
