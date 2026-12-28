// The rules of the street standoff. Pure functions, no rendering.
// The street is a line: 0 is the protesters' end, LENGTH the security forces' end, and the front sits in between.
import { clamp } from './play.js';

export const LENGTH = 120, GAP = 15, MATCH = 300, END = LENGTH - GAP; // END: the front reaches the forces' last cordon

/** What each side shouts: recordings in assets/sound. Add a file here and it joins the others. */
export const LINES = { protest: ['protest-1.mp3'], forces: [] }, voice = (file) => `assets/sound/${file}`;
/** The army's anthem behind the security forces: soft for their first 20 seconds, then fainter, and only near their armour. `t` is seconds since the mission began, `d` metres to the closest vehicle. */
export const ANTHEM = voice('army-anthem.mp3'), anthem = (t, d) => Math.max(0.4 * clamp((26 - t) / 6, 0, 1), 0.25 * clamp((28 - d) / 20, 0, 1));
/** How loud a shout is from `d` metres: full up to 4, gone at EARSHOT. The two lines stand 15 apart, so nobody hears the other side from their own. */
export const EARSHOT = 12, loudness = (d) => clamp((EARSHOT - d) / (EARSHOT - 4), 0, 1);
/** Who shouts next: one of the few closest to the player who are still on their feet and holding, so it can be heard and seen. */
export const shouter = (agents, side, me, roll = Math.random()) => { const d = (a) => Math.hypot(a.x - me.x, a.z - me.z), near = agents.filter((a) => a.side === side && !a.out && !a.down && d(a) < EARSHOT).sort((a, b) => d(a) - d(b)).slice(0, 7); return near[Math.floor(roll * near.length)] || null; };

/** A long, straight, wide stretch of road near the middle of the map: { x, z, h, half } with h pointing at the forces' end. */
export function chooseStreet(world, road, reach = LENGTH / 2 + 22) {
  let best = null;
  for (const r of world.roads) {
    if (!r.drivable || r.kind === 'service' || r.width < 7) continue;
    for (let i = 1; i < r.pts.length; i++) {
      const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], L = Math.hypot(bx - ax, bz - az); if (L < 12) continue; const dx = (bx - ax) / L, dz = (bz - az) / L;
      for (let k = 6; k < L; k += 14) {
        const x = ax + dx * k, z = az + dz * k; let half = 12, open = 0, n = 0; if (Math.hypot(x, z) > 480) continue;
        for (let s = -reach; s <= reach && half >= 4; s += 6) {
          const px = x + dx * s, pz = z + dz * s; n++; let w = 0;
          for (const q of [1, -1]) { let m = 0; while (m < 12 && road(px - dz * m * q, pz + dx * m * q) && !world.walls.resolve(px - dz * m * q, pz + dx * m * q, 0.6).hit) m += 1; w += m; if (m < half) half = m; }
          open += Math.min(20, w);
        }
        if (half < 4) continue; const score = half * 3 + open / n - Math.hypot(x, z) / 60; if (!best || score > best.score) best = { x, z, h: Math.atan2(dx, dz), half, score, name: r.name, latin: r.latin, wide: open / n };
      }
    }
  }
  return best;
}

/** A street the place itself asks for: { at: [x, z], to: [x, z] } runs from the middle of the street towards the forces' end. `half` is the open ground people can fill, measured unless the place says so, and `kerb` the tarmac. */
export function pinStreet({ at: [x, z], to, half: ask }, world, road, reach = LENGTH / 2) {
  const h = Math.atan2(to[0] - x, to[1] - z), dx = Math.sin(h), dz = Math.cos(h), open = (px, pz) => !world.walls.resolve(px, pz, 0.6).hit;
  const usual = (free) => Math.min(...[1, -1].map((q) => { const all = []; for (let s = -reach; s <= reach; s += 6) { let m = 0; while (m < 9 && free(x + dx * s - dz * m * q, z + dz * s + dx * m * q)) m += 1; all.push(m); } return all.sort((a, b) => a - b)[Math.floor(all.length / 4)]; })); // a kiosk or a tree at one point should not narrow the whole street
  const kerb = usual((px, pz) => road(px, pz) && open(px, pz)), half = ask || usual(open); return kerb < 3 || half < 4 ? null : { x, z, h, half, kerb };
}

/** How fast the front moves, in metres a second. Each side's push is its average nerve (0 to 1) plus what its player and vehicles add. */
export const frontSpeed = (crowd, forces) => clamp((crowd - forces) * 2.2, -1.5, 1.5);

/** Standing barricades hold the forces back: the front cannot fall past the nearest one behind it. */
export function moveFront(front, speed, dt, barricades) {
  let to = front + speed * dt; if (speed < 0) for (const b of barricades) if (b.s <= front + 0.01 && to < b.s) to = b.s; return clamp(to, 0, END);
}

/** Who has won, if anyone: 'protest', 'forces' or null. When time runs out the side holding more than half the street wins. */
export function winner(front, left) { return front >= END - 1 ? 'protest' : front <= 1 ? 'forces' : left > 0 ? null : front >= END / 2 ? 'protest' : 'forces'; }

/** Place n of a crowd: rows across the street, loosely spaced. `u` is sideways, `d` metres behind the front. */
export function slot(n, half, loose = 1, rand = Math.random) {
  const across = Math.max(3, Math.floor(half * 2 / (1.5 * loose))), row = Math.floor(n / across), k = n % across; return { u: ((k + 0.5) / across * 2 - 1) * half + (rand() - 0.5) * loose, d: row * 2 * loose + rand() * loose };
}

/** What an agent in a fire or a gas cloud loses each second. Masks stop nearly all of the gas. */
export const harm = (kind, masked) => (kind === 'gas' ? (masked ? 0.02 : 0.42) : 0.6);

/** What each side is asked to do, in order. The last goal is the front itself. */
export const GOALS = {
  protest: [
    { id: 'build', key: 'R', need: 2, text: 'Place burning tires on the road, twice', brief: 'Place burning tires', done: 'The road is blocked' },
    { id: 'rocket', key: 'Q', need: 3, text: 'Shoot fireworks at the soldiers, three times', brief: 'Fire at the soldiers', done: 'The soldiers are scared' },
    { id: 'burn', key: 'F', need: 2, text: 'Throw Molotovs at the army truck and the tank', brief: 'Burn the truck and tank', done: 'The truck and the tank are stuck' },
    { id: 'front', need: 1, text: 'Walk forward with the crowd until the soldiers are gone', brief: 'Push the soldiers back' },
  ],
  driver: [
    { id: 'honk', key: 'H', need: 5, text: 'Honk. It has never helped, but honk', brief: 'Honk', done: 'Nothing happened' },
    { id: 'yell', key: 'F', need: 3, text: 'Yell at people who are not listening', brief: 'Yell', done: 'You feel a bit better' },
    { id: 'crowd', key: 'W', need: 1, text: 'Squeeze out of the queue and up to the protest', brief: 'Reach the protest', done: 'Now yell, and they may make room' },
    { id: 'front', need: 1, text: 'Get through both sides and out the other end', brief: 'Get to the other end' },
  ],
  landed: [
    { id: 'moped', key: 'E', need: 1, text: 'Get on the moped outside the airport', brief: 'Get on the moped', done: 'The suitcase is on the back. Go' },
    { id: 'ride', key: 'W', need: 1, text: 'Ride up the road to the soldiers', brief: 'Ride to the soldiers', done: 'No vehicles past here. Get off and walk' },
    { id: 'cross', key: 'F', need: 1, text: 'Walk your suitcase past the crowd and the soldiers. Lift it over the tires', brief: 'Walk through with your bag', done: 'You are through. Find your cousin' },
    { id: 'car', key: 'E', need: 1, text: 'Get into the getaway car behind the traffic', brief: 'Get in the getaway car', done: 'Yalla, drive' },
    { id: 'front', need: 1, text: 'Drive away, into the city', brief: 'Drive away' },
  ],
  flight: [
    { id: 'car', key: 'W', need: 1, text: 'Drive to the back of the traffic', brief: 'Drive to the traffic', done: 'This is as close as it gets. Get out' },
    { id: 'cross', key: 'F', need: 1, text: 'Walk your suitcase past the crowd and the soldiers. Lift it over the tires', brief: 'Walk through with your bag', done: 'You are through. Find the moped' },
    { id: 'moped', key: 'E', need: 1, text: 'Get on the moped behind the army', brief: 'Get on the moped', done: 'The suitcase is on the back. Go' },
    { id: 'front', need: 1, text: 'Ride to the airport entrance', brief: 'Ride to the airport' },
  ],
  forces: [
    { id: 'gas', key: 'F', need: 3, text: 'Shoot tear gas at the crowd, three times', brief: 'Shoot tear gas', done: 'The crowd is scared' },
    { id: 'drive', key: 'E', need: 1, text: 'Get into the army truck or the tank', brief: 'Get in the truck or tank', done: 'Now drive' },
    { id: 'clear', key: 'W', need: 5, text: 'Drive over five piles on the road', brief: 'Drive over the piles', done: 'The road is opening' },
    { id: 'front', need: 1, text: 'Push the crowd back to the end of the street', brief: 'Push the crowd back' },
  ],
};
export const TITLE = { protest: 'Your mission: push the soldiers back', forces: 'Your mission: open the road', driver: 'Your mission: get home', landed: 'Your mission: get into town', flight: 'Your mission: catch your flight' };
export const BRIEF = {
  protest: 'The army has closed the road ahead. Block it with burning tires, stop the truck and the tank, and walk forward with the crowd until the soldiers are gone.',
  driver: 'You only went out for bread. Now there is a protest in front of you, an army behind it, and thirty people honking behind you. Get to the other end of the road.',
  landed: 'You just landed, and the road out of the airport is closed. Ride a moped to the soldiers, pull your suitcase through the army and the protest on foot, and find your cousin in the getaway car.',
  flight: 'Your flight leaves soon, and the airport road is closed. Your cousin gets you as far as the traffic. Pull your suitcase through the protest and the army on foot, then take a moped to the airport.',
  forces: 'Protesters have blocked the road with burning tires. Scare the crowd with tear gas, drive over what they put on the road, and push them back until it is open.',
};
export const WIN = {
  protest: 'take the whole street, or hold more than half of it when the five minutes are up. If your health runs out, your side pulls you back and you carry on.',
  driver: 'get past both sides before the five minutes are up. Yelling calms you down. If you run out of patience, you lose your place in the queue.',
};
WIN.forces = WIN.protest;
WIN.landed = 'drive away with your suitcase before the five minutes are up. Tear gas and fire wear you down. If you run into people, your suitcase tips over.';
WIN.flight = 'reach the airport entrance with your suitcase before the five minutes are up. Tear gas and fire wear you down. If you run into people, your suitcase tips over.';
/** The first goal still open, or the last one. */
export const nextGoal = (side, tally) => GOALS[side].find((g) => (tally[g.id] || 0) < g.need) || GOALS[side].at(-1);
