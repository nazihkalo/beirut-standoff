// Everyone the standoff is holding up: two queues of cars, one behind each side, and the driver the player can be.
// The driver honks, yells and squeezes through. Nobody gets run over in this role: people jump aside, and the car crawls near them.
import * as THREE from 'three';
import { makePerson, CAR_COLORS } from './actors.js';
import { clamp, damp, wrap } from './play.js';
import { GAP, LENGTH } from './standoff-rules.js';
import { LITE } from './device.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)];
// Speech bubbles hold 30 characters.
export const LINES = {
  yell: ['Yalla, move!', 'I just went out for bread!', 'My manousheh is getting cold!', 'Who closed the road AGAIN?', 'Five minutes, ya 3ammi!', 'My mother-in-law is waiting!', 'I live RIGHT there!', 'Who is in charge here?!'],
  airport: ['My flight is at six!', 'Boarding closes in 10 minutes!', 'My cousin landed an hour ago!', 'I packed 12 kilos of za\'atar!', 'It is a NON-REFUNDABLE ticket!'],
  protest: ['Road is closed, habibi', 'Come join us!', 'Take the mountain road', 'Tomorrow, inshallah', 'Nobody is going anywhere'],
  forces: ['Turn around, please', 'Road is closed', 'Not my decision', 'Back in your car'],
  pass: ['OK, OK, go!', 'One car! Only one!', 'Khalas, let him through', 'Fine. Quickly!', 'Yalla, pass, pass'],
  driver: ['Here since this morning...', 'Honk again, maybe it helps', 'Does anyone have a charger?', 'I am running out of petrol', 'Coffee? Anyone?', 'I can see my house from here', 'Stop honking, ya 3ammi!', 'My GPS says 4 minutes'],
  bump: ['My bumper!', 'I just washed it!', 'Habibi, the insurance!', 'Are you serious?!'],
};
LINES.pass[2] = 'Khalas, let them through'; // the player could be anyone

/** Where queued cars stand: rows of lanes that follow the road away from the crowd. `road(x, z)` says whether a spot is free tarmac. */
export function queueSpots({ x, z, h }, road, { lanes = 3, rows = 5, gap = 7.4 } = {}) { // h: the way the queue grows
  const out = []; let px = x, pz = z, dir = h;
  for (let r = 0; r < rows; r++) {
    const sx = Math.cos(dir), sz = -Math.sin(dir), reach = (q) => { let d = 0; while (d < 12 && road(px + sx * q * (d + 0.5), pz + sz * q * (d + 0.5))) d += 0.5; return d; }, a = reach(1), b = reach(-1); if (a + b < 3) break;
    const mid = clamp((a - b) / 2, -1.2, 1.2); px += sx * mid; pz += sz * mid;
    for (let k = 0; k < lanes; k++) { const u = (k - (lanes - 1) / 2) * 3.5, back = (k * 37 + r * 17) % 5 * 0.45, cx = px + sx * u + Math.sin(dir) * back, cz = pz + sz * u + Math.cos(dir) * back; if ([1.2, -1.2].every((q) => [2.2, 0, -2.2].every((l) => road(cx + sx * q + Math.sin(dir) * l, cz + sz * q + Math.cos(dir) * l)))) out.push({ x: cx, z: cz, h: wrap(dir + Math.PI), row: r, lane: k }); }
    // bend with the road: look for the widest way on
    let best = null; for (const t of [0, 0.06, -0.06, 0.14, -0.14, 0.24, -0.24]) { let n = 0; for (const l of [4, 8, 12, 16]) for (const u of [-5, -2.5, 0, 2.5, 5]) { const d = dir + t; if (road(px + Math.sin(d) * l + Math.cos(d) * u, pz + Math.cos(d) * l - Math.sin(d) * u)) n++; } const s = n - Math.abs(t) * 6; if (!best || s > best.s) best = { s, t }; }
    dir += best.t; px += Math.sin(dir) * gap; pz += Math.cos(dir) * gap;
  }
  return out;
}

/** Where each side's queue begins and which way it grows: along the street, unless the place says where its cars wait. */
export function queueStarts({ x, z, h }, world) {
  const along = (s, dir) => ({ x: x + Math.sin(h) * (s - LENGTH / 2), z: z + Math.cos(h) * (s - LENGTH / 2), h: dir }), own = world.place?.street?.queue, out = { protest: along(-24, h + Math.PI), forces: along(LENGTH + 20, h) };
  if (own) { const a = world.toLocal(...own.at), b = world.toLocal(...own.to); out.protest = { x: a[0], z: a[1], h: Math.atan2(b[0] - a[0], b[1] - a[1]) }; } return out;
}

export class Jam {
  constructor(s) {
    this.s = s; const g = this.g = s.g, free = (x, z) => g.road(x, z) && !g.world.walls.resolve(x, z, 0.5).hit, size = { lanes: s.half > 9 ? 4 : 3, rows: LITE ? 3 : 5 }; this.cars = []; this.horns = []; this.nextTalk = 4;
    for (const [side, start] of Object.entries(queueStarts(s.at, g.world))) for (const q of queueSpots(start, free, size)) {
      const c = g.addCar(q.x, q.z, q.h, CAR_COLORS[(this.cars.length * 5 + 1) % CAR_COLORS.length], 'queue'); c.home = q; c.queue = side; this.cars.push(c);
    }
    const mine = this.cars.filter((c) => c.queue === 'protest'); // the player waits in the second row, in the lane beside the widest strip of free road
    const spare = (c) => { const k = c.home.lane ? 1 : -1; let d = 0; while (d < 9 && free(c.x - Math.cos(c.h) * k * (1.2 + d), c.z + Math.sin(c.h) * k * (1.2 + d))) d += 0.5; return d; }, edge = mine.filter((c) => c.home.row === 1 && (!c.home.lane || c.home.lane === size.lanes - 1)).sort((a, b) => spare(b) - spare(a)); this.ride = edge[0] || mine[0]; if (!this.ride) return; g.paint(this.ride, 0xd8342b, 'hatch'); this.spare = this.ride.driver;
    this.look = Object.assign(makePerson({ look: 'long', shirt: 0xe4572e, pants: 0x2e4057 }), { wear: {} }); this.look.rig.hero = true; g.scene.add(this.look.root); this.look.root.visible = false;
  }
  get playing() { return this.s.side === 'driver'; }
  /** Everyone back in line. */
  reset() { for (const c of this.cars) { Object.assign(c, c.home, { vx: 0, vz: 0, f: 0, lat: 0, steer: 0, gx: undefined, gy: undefined, mode: 'queue', calm: 0 }); this.g.placeCar(c); } this.horns = []; this.cool = 0; this.told = {}; this.asked = 0; }
  /** Puts the player behind the wheel, or hands the car back to its own driver. */
  seat(on) {
    const g = this.g, c = this.ride, me = g.me; if (!c) return; if (this.spare) { c.m.seat.remove(this.spare.root); if (!on) c.m.seat.add(this.spare.root); c.driver = on ? null : this.spare; }
    if (!on) return; Object.assign(me, { state: 'car', x: c.x, z: c.z, y: 0, vy: 0, speed: 0, h: c.h, gx: undefined, gy: undefined }); g.car = c; c.mode = 'player'; c.door = 0; c.m.seat.add(me.root); me.root.scale.setScalar(0.9); me.root.position.set(0, -0.38, 0); me.root.rotation.set(0, 0, 0); g.yaw = c.h; g.pitch = 0.2; g.focus = null; g.ui.car(true);
  }
  honkAt(c, wait) { this.horns.push({ c, t: wait, f: 330 + (this.cars.indexOf(c) * 47) % 190 }); }

  // ---------- what the driver can do ----------
  honk() {
    const g = this.g; if (g.me.state !== 'car') return g.ui.toast('The horn is in the car'); if (g.t < (this.beep || 0)) return; this.beep = g.t + 0.35; g.audio.horn(); this.s.mark('honk'); this.aside(11, 0.4, 2); this.s.nerve = Math.min(1, this.s.nerve + 0.02);
    const near = this.cars.filter((c) => c !== g.car && Math.hypot(c.x - g.me.x, c.z - g.me.z) < 40); for (let i = 0; i < 2 && near.length; i++) if (Math.random() < 0.7) this.honkAt(pick(near), 0.4 + Math.random() * 1.2); if (Math.random() < 0.25 && near.length) g.say(pick(near), pick(LINES.driver));
  }
  yell() {
    const g = this.g, s = this.s; if (this.cool > 0) return; this.cool = 1.6; const own = g.world.place?.id === 'airport' && Math.random() < 0.55 ? LINES.airport : LINES.yell; let line; do line = pick(own); while (line === this.last); this.last = line; g.say(g.me, line); s.mark('yell'); s.nerve = Math.min(1, s.nerve + 0.16);
    const f = 190 + Math.random() * 60; g.audio.tone(f, 0, 0.16, 'sawtooth', 0.09, undefined, f * 1.4); g.audio.tone(f * 1.3, 0.17, 0.3, 'sawtooth', 0.09, undefined, f * 0.8);
    const who = s.agents.filter((a) => !a.down && Math.hypot(a.x - g.me.x, a.z - g.me.z) < 16).sort((a, b) => Math.hypot(a.x - g.me.x, a.z - g.me.z) - Math.hypot(b.x - g.me.x, b.z - g.me.z))[0]; if (!who) return;
    const give = ++this.asked % 2 === 0; this.reply = { who, t: 0.7, text: pick(give ? LINES.pass : LINES[who.side]) }; this.aside(give ? 18 : 9, 1, give ? 5 : 2);
    if (give) { const c = g.car || g.me, b = s.blocks.filter((q) => this.ahead(q, c, 11, 1.9)).sort((p, q) => Math.hypot(p.x - c.x, p.z - c.z) - Math.hypot(q.x - c.x, q.z - c.z))[0]; if (b) this.drag = { b, t: 0.9 }; } // someone pulls one piece of the barricade away
  }
  ahead(o, c, far, wide) { const dx = o.x - c.x, dz = o.z - c.z, a = dx * Math.sin(c.h) + dz * Math.cos(c.h); return a > -3 && a < far && Math.abs(dx * Math.cos(c.h) - dz * Math.sin(c.h)) < wide; }
  /** People in front of the car make room for a few seconds. */
  aside(far, chance, time) { const c = this.g.car; if (c) for (const a of this.s.agents) if (this.ahead(a, c, far, 3) && Math.random() < chance) a.yields = Math.max(a.yields || 0, time); }
  /** Which way someone who makes room should walk: [dx, dz], or null when they are not in the way. */
  dodge(a, dt) { const c = this.g.car; if (!this.playing || !c || !(a.yields > 0)) return null; a.yields -= dt; if (!this.ahead(a, c, 18, 2.7)) return [0, 0]; const k = Math.sign((a.x - c.x) * Math.cos(c.h) - (a.z - c.z) * Math.sin(c.h)) || 1; return [Math.cos(c.h) * k, -Math.sin(c.h) * k]; }

  // ---------- each frame ----------
  step(dt) {
    const g = this.g, s = this.s; this.cool = Math.max(0, (this.cool || 0) - dt);
    for (const c of this.cars) if (c.mode === 'queue') { // stands still, but can be shoved a little
      c.calm = Math.max(0, (c.calm || 0) - dt); const v = Math.hypot(c.vx, c.vz); if (v > 0.02) g.drive(c, { hand: 1, sure: true }, dt); else c.vx = c.vz = c.f = 0; c.brake = true;
      if (s.live && v > 0.7 && !c.calm && g.near(c, 14)) { c.calm = 5; g.say(c, pick(LINES.bump)); this.honkAt(c, 0.3); if (this.playing && g.car) s.nerve = Math.max(0.02, s.nerve - 0.05); }
    }
    this.horns = this.horns.filter((h) => { if ((h.t -= dt) > 0) return true; if (h.c !== g.car && g.near(h.c, 90)) g.audio.horn(h.c.x, h.c.z, h.f); return false; }); if (!s.live) return;
    if ((this.nextTalk -= dt) < 0) { this.nextTalk = 3 + Math.random() * 5; const near = this.cars.filter((c) => c !== g.car && g.near(c, 60)); if (near.length) { const c = pick(near); this.honkAt(c, 0); if (Math.random() < 0.5) g.say(c, pick(LINES.driver)); } }
    if (this.reply && (this.reply.t -= dt) < 0) { g.say(this.reply.who, this.reply.text); this.reply = null; }
    if (this.drag && (this.drag.t -= dt) < 0) { const b = this.drag.b, row = s.rows.find((r) => r.items.includes(b)); this.drag = null; if (row) s.clear(row, b, 'hands'); }
    if (this.playing) this.drive(dt);
  }
  drive(dt) {
    const g = this.g, s = this.s, c = g.car, q = s.street(g.me.x, g.me.z); let slow = 14;
    if (c) {
      if (q.s > s.front - 24 && q.s < s.front + GAP + 16 && Math.abs(q.u) < s.half + 5) slow = 2.6; let held = false;
      for (const a of s.agents) if (!a.down && this.ahead(a, c, 9, 2.4)) { slow = 2.6; if (a.yields > 0 || !this.ahead(a, c, 3.7, 1.35) || !this.ahead(a, { ...c, x: c.x + Math.sin(c.h) * 4.4, z: c.z + Math.cos(c.h) * 4.4 }, 3.7, 1.35)) continue; held = true; if ((a.pressed = (a.pressed || 0) + dt) > 4) { a.pressed = 0; a.yields = 1.6; } } // people stand their ground until asked, or for four seconds
      c.top = damp(c.top ?? 14, slow, slow < (c.top ?? 14) ? 9 : 2, dt); const most = held ? 0 : c.top + 0.3; if (c.f > most) { const k = most / c.f + (1 - most / c.f) * Math.exp(-(held ? 16 : 7) * dt); c.vx *= k; c.vz *= k; c.f *= k; }
      if (held && !this.told.held && Math.abs(c.f) < 1) { this.told.held = true; g.ui.toast('They are not moving. Honk or yell'); }
      for (const b of s.blocks) { const dx = b.x - c.x, dz = b.z - c.z, a = dx * Math.sin(c.h) + dz * Math.cos(c.h), u = dx * Math.cos(c.h) - dz * Math.sin(c.h), out = 2.9 - Math.abs(a); if (out < 0 || Math.abs(u) > 1.75) continue; // a barricade stops an ordinary car. Three hard bumps move a piece of it
        const k = Math.sign(a) || 1, v = c.f * k; c.x -= Math.sin(c.h) * k * out; c.z -= Math.cos(c.h) * k * out; if (v > 0) { c.vx = c.vz = c.f = 0; } if (v > 1.6 && g.t > (b.bang || 0)) { b.bang = g.t + 0.4; b.hits = (b.hits || 0) + 1; g.crash(5); s.nerve -= 0.06; if (b.hits >= 3) { const row = s.rows.find((r) => r.items.includes(b)); if (row) s.clear(row, b, 'armour'); } else if (!this.told.bump) { this.told.bump = true; g.ui.toast('It moved a little. Hit it again, or yell for help'); } } }
      for (const f of s.fires) if (Math.hypot(f.x - c.x, f.z - c.z) < f.r + 0.8) s.nerve -= dt * 0.12;
    }
    s.inGas = s.clouds.some((k) => Math.hypot(k.x - g.me.x, k.z - g.me.z) < k.r + (c ? 1 : 0)); s.nerve -= dt * (s.inGas ? c ? 0.02 : 0.12 : c && Math.abs(c.f) < 1 ? 0.009 : 0.004); // sitting still is what gets to you
    if (s.inGas && !this.told.gas) { this.told.gas = true; g.ui.toast(c ? 'Tear gas. Keep the windows up' : 'Tear gas. Get back in the car'); }
    if (q.s > s.front - 17 && Math.abs(q.u) < s.half + 6) s.mark('crowd'); if (s.nerve <= 0) this.giveUp();
  }
  /** Out of patience: the player turns round, cools off and ends up at the back of the queue again. */
  giveUp() { const g = this.g; if (this.s.free) { this.s.nerve = 0.05; return; } if (g.dark) return; this.s.nerve = 0.01; g.audio.fail(); g.ui.toast('You lose your patience, and your place in the queue'); g.blink(() => { this.s.home(); this.s.nerve = 0.8; }); }
  /** Through: past the last line of the forces, by whatever road. */
  through() { const q = this.s.street(this.g.me.x, this.g.me.z); return q.s > Math.max(LENGTH, this.s.front + GAP + 26) + 8 && Math.abs(q.u) < 60; }
}
