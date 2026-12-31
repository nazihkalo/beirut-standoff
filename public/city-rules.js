// The rules of the open city: who the sides are, what they think of you, who holds which corner, and the jobs. Pure, no rendering.
// The Valets are invented, and so is every person here. Jobs are silly and low-stakes, and never name a real business as a culprit.
import { clamp } from './play.js';

export const FACTIONS = {
  protest: { name: 'The Protesters', one: 'protester', colour: '#f0d21f', hex: 0xf0d21f, rival: 'forces', ranks: ['New face', 'Regular', 'Megaphone'], boss: 'Rima with the megaphone', hello: 'We could use someone who can drive. Or run. Or shout.', perk: 'The crowd hides you, so the patrol gives up twice as fast.' },
  forces: { name: 'The Security Forces', one: 'officer', colour: '#7f9fbb', hex: 0x5f8fbd, rival: 'protest', ranks: ['Recruit', 'Sergeant', 'Captain'], boss: 'Captain Fadi', hello: 'Stand up straight. There is a form for this, but the printer is broken.', perk: 'You may take any vehicle, patrol cars and tanks too, and nobody reports you.' },
  valet: { name: 'The Valets', one: 'valet', colour: '#e06aa8', hex: 0xd6539a, rival: null, ranks: ['Key holder', 'Ramp boss', 'King of the kerb'], boss: 'Abu Jeep', hello: 'Every car in this city is ours. Some of the owners just do not know yet.', perk: 'Drivers hand you their keys, and most of them tip.' },
};
export const SIDES = Object.keys(FACTIONS);
export const FEE = 500, HOSTILE = -40, OUT = -20; // below HOSTILE a side wants money before it talks; at OUT your own side drops you

export const fresh = () => ({ faction: null, standing: { protest: 0, forces: 0, valet: 0 }, turf: {}, done: {} });
/** A save from an older version, or a damaged one, still loads. */
export function tidy(d) {
  const s = fresh(); if (!d || typeof d !== 'object') return s; if (SIDES.includes(d.faction)) s.faction = d.faction;
  for (const f of SIDES) if (Number.isFinite(d.standing?.[f])) s.standing[f] = clamp(d.standing[f], -100, 100);
  for (const [k, v] of Object.entries(d.turf || {})) if (SIDES.includes(v)) s.turf[k] = v; for (const [k, v] of Object.entries(d.done || {})) if (v > 0) s.done[k] = v | 0; if (Array.isArray(d.at) && d.at.length === 2 && d.at.every((n) => Number.isFinite(n) && Math.abs(n) < 560)) s.at = [...d.at]; if (typeof d.paid === 'string') s.paid = d.paid.slice(0, 10); return s;
}
export const rank = (n) => (n >= 60 ? 2 : n >= 25 ? 1 : 0);
const shift = (s, f, n) => { s.standing[f] = clamp(s.standing[f] + n, -100, 100); };
/** Helping one side costs you with its rival. Returns the side that has just thrown you out, if any. */
export function earn(s, f, n) { shift(s, f, n); const r = FACTIONS[f].rival; if (r && n > 0) shift(s, r, -n / 2); return dropped(s); }
function dropped(s) { const f = s.faction; if (!f || s.standing[f] > OUT) return null; s.faction = null; return f; }

/** What joining costs right now. A side you have hurt wants a peace offering first. */
export const price = (s, f) => (s.standing[f] <= HOSTILE ? FEE : 0);
/** Joins a side, leaving the old one on bad terms. Returns { cost, left } or { why }. */
export function join(s, f, cash) {
  if (s.faction === f) return { why: 'You are already with them.' }; const cost = price(s, f); if (cash < cost) return { why: `They want $${cost} before they forgive you.` };
  const left = s.faction; if (left) shift(s, left, -30); s.standing[f] = Math.max(s.standing[f], 5); s.faction = f; return { cost, left };
}
export function leave(s) { const f = s.faction; if (f) shift(s, f, -10); s.faction = null; return f; }

/** Pays for a finished job. `to` is the side you brought it to, which need not be the side that sent you. */
export function settle(s, job, to = job.by) {
  const by = job.by, sold = !!by && !!to && to !== by, member = to && s.faction === to, cash = Math.round(job.pay * (sold ? 1.4 : 1) * (to ? (member ? [1, 1.25, 1.5][rank(s.standing[to])] : 0.8) : 1) / 10) * 10;
  if (sold) shift(s, by, -25); const out = to ? earn(s, to, 12) : null; s.done[job.id] = (s.done[job.id] || 0) + 1; return { cash, sold, out: out || dropped(s) };
}

/** Somebody else's move on the map: takes one corner that the player is not near. Only once the player holds a few, so a start is never undone. */
export function counter(spots, mine, near, rand = Math.random) {
  if (!mine) return null; const own = spots.filter((q) => q.owner === mine); if (own.length < 3) return null; const free = own.filter((q) => !near(q)); if (!free.length) return null;
  const spot = free[Math.floor(rand() * free.length)], others = SIDES.filter((f) => f !== mine); return { spot, owner: others[Math.floor(rand() * others.length)] };
}

const say = (label, to, line) => ({ label, to, line });
/**
 * Steps: take = get into this kind of vehicle; go = get to a spot; lose = shake off the patrol; raise = put a flag on a corner; drift = slide for `need` seconds; choose = decide who gets it.
 * `ride` means the vehicle you took has to come along. `clock` puts the step on a timer. {place} is filled in with the name of the spot.
 */
export const JOBS = [
  { id: 'boot', by: 'protest', title: 'Something With a Big Boot', giver: 'Rima with the megaphone', pay: 500, intro: 'We have forty flags, two drums and one very large speaker. Find us a van. Do not tell me where you found it.', steps: [{ do: 'take', what: 'van', text: 'Find a van and get in' }, { do: 'go', at: 'hq:protest', ride: true, text: 'Bring the van to the protesters' }], outro: 'It smells of onions. It is perfect.' },
  { id: 'paint', by: 'protest', title: 'Colour the Town', giver: 'Karim, flag department', pay: 600, intro: 'Two corners, two flags. Stand there until it is up, and try to look as if you live there.', steps: [{ do: 'raise', text: 'Raise a flag on foot at {place}' }, { do: 'raise', text: 'One more: {place}' }], outro: 'You can see it from my mother’s balcony. She has notes.' },
  { id: 'tank', by: 'protest', title: 'Borrow the Tank', giver: 'Rima with the megaphone', pay: 1500, intro: 'They leave the tank outside with the keys in. I am not saying anything. I am only saying it is outside, with the keys in.', steps: [{ do: 'take', what: 'tank', text: 'Get into the tank by the security forces' }, { do: 'lose', heat: 2, text: 'Lose the patrol. In a tank' }, { do: 'choose', text: 'Decide who gets the tank', options: [say('Bring it to the protesters', 'protest', 'We are going to need a bigger parking space.'), say('Take it back for a reward', 'forces', 'We never lost it. You never had it. Here is your money.'), say('Let the Valets park it', 'valet', 'Ticket number 47. Do not lose the ticket.')] }], outro: '' },
  { id: 'leak', by: 'protest', title: 'The Brown Envelope', giver: 'A voice on the phone', pay: 700, intro: 'There is an envelope waiting for you. It has everybody’s plan for tomorrow in it, and somebody’s lunch order.', steps: [{ do: 'go', at: 'place', text: 'Pick up the envelope at {place}' }, { do: 'choose', text: 'Decide who reads the envelope', options: [say('Bring it to the protesters', 'protest', 'Tomorrow at ten. And they all want extra garlic.'), say('Sell it to the security forces', 'forces', 'Excellent work. Wait, whose lunch is this?')] }], outro: '' },
  { id: 'beat', by: 'forces', title: 'Show the Lights', giver: 'Captain Fadi', pay: 600, intro: 'Take a patrol car round the block. Lights on, elbow out of the window. People like to know we have fuel.', steps: [{ do: 'take', what: 'police', text: 'Get into a patrol car' }, { do: 'go', at: 'place', ride: true, text: 'Drive past {place}' }, { do: 'go', at: 'place', ride: true, text: 'Now past {place}' }, { do: 'go', at: 'hq:forces', ride: true, text: 'Bring the patrol car back' }], outro: 'Half a tank left. That is a promotion.' },
  { id: 'back', by: 'forces', title: 'Take the Corners Back', giver: 'Sergeant Mona', pay: 600, intro: 'Two corners have the wrong flag on them. I have the right flags. You have legs.', steps: [{ do: 'raise', text: 'Raise a flag on foot at {place}' }, { do: 'raise', text: 'One more: {place}' }], outro: 'Order. Lovely, slightly crooked order.' },
  { id: 'moped', by: 'forces', title: 'Evidence on Two Wheels', giver: 'Sergeant Mona', pay: 700, intro: 'The protesters send their messages by moped. Bring me the moped. I have always wanted, I mean, it is evidence.', steps: [{ do: 'take', what: 'moped', from: 'protest', text: 'Get on the protesters’ moped' }, { do: 'choose', text: 'Decide who gets the moped', options: [say('Hand it in as evidence', 'forces', 'I will examine it personally. All weekend.'), say('Sell it to the Valets', 'valet', 'No papers? No problem. No questions? Even better.'), say('Give it back', 'protest', 'You brought it back! With less fuel, but still.')] }], outro: '' },
  { id: 'cake', by: 'forces', title: 'Urgent, Handle With Care', giver: 'Captain Fadi', pay: 650, intro: 'This is a matter of national importance. It is my daughter’s birthday cake. Go.', steps: [{ do: 'go', at: 'place', text: 'Collect the cake at {place}' }, { do: 'go', at: 'hq:forces', clock: true, text: 'Get the cake to the captain before it melts' }], outro: 'The candles are crooked. She will love it.' },
  { id: 'wanted', by: 'valet', title: 'Wanted: One Nice SUV', giver: 'Abu Jeep', pay: 550, intro: 'A client wants an SUV. Any colour, any owner. Bring it here and I will write it a ticket.', steps: [{ do: 'take', what: 'suv', text: 'Find an SUV and get in' }, { do: 'go', at: 'hq:valet', ride: true, text: 'Bring the SUV to the Valets' }], outro: 'Look at that. Only one scratch, and it was there before. Probably.' },
  { id: 'lost', by: 'valet', title: 'The Wrong Keys', giver: 'Little Jeep', pay: 750, intro: 'I gave a man the wrong taxi. He is on his way to the airport in it. No, the taxi is still here. It is complicated. Just move it, fast.', steps: [{ do: 'take', what: 'taxi', text: 'Get into a taxi' }, { do: 'go', at: 'place', ride: true, clock: true, text: 'Swap the taxi at {place}' }], outro: 'He tipped! He does not know yet, but he tipped.' },
  { id: 'police', by: 'valet', title: 'Park the Police', giver: 'Abu Jeep', pay: 1100, intro: 'They parked a patrol car in my spot. In my spot! So now it goes in my garage.', steps: [{ do: 'take', what: 'police', text: 'Take a patrol car' }, { do: 'lose', heat: 1.5, text: 'Lose the patrol' }, { do: 'go', at: 'hq:valet', ride: true, text: 'Park it with the Valets' }], outro: 'Twenty dollars an hour, and they never pay. I do not even mind.' },
  { id: 'carrier', by: 'valet', title: 'Oversized Vehicle', giver: 'Abu Jeep', pay: 1300, intro: 'Somebody bet me that nobody can valet an armoured carrier. I have never lost a bet that I remember.', steps: [{ do: 'take', what: 'carrier', text: 'Get into the armoured carrier' }, { do: 'choose', text: 'Decide who gets the carrier', options: [say('Park it with the Valets', 'valet', 'Pay the man! Where is he? Pay the man!'), say('Bring it to the protesters', 'protest', 'It has seats! And a heater!'), say('Return it, slightly dusty', 'forces', 'It was being washed. That is what the report will say.')] }], outro: '' },
];
/** People on the street with something to do. Anybody can ask them. */
export const CONTACTS = [
  { id: 'service', name: 'Abu Service', title: 'Drive a taxi shift', text: 'My back hurts and the city is hungry for taxis. Take four people where they want to go. Any car will do, nobody looks.' },
  { id: 'race', name: 'Rami, self-declared champion', title: 'Race the clock', text: 'Four checkpoints. I did it blindfolded once. Almost.' },
  { id: 'photo', name: 'Maya, picture editor', title: 'Take the pictures', text: 'I need this city in this light. Go and stand in the right place.' },
  { id: 'drift', name: 'Zaza, tire dealer', title: 'Burn some rubber', text: 'Slide a car for eight seconds in all, before the time runs out. I sell tires. This is marketing.' },
  { id: 'escape', name: 'Teta Nadia', title: 'Rescue the wedding cake', text: 'The patrol is watching my cake. Bring it out, and lose them.' },
  { id: 'delivery', name: 'Auntie Turbo', title: 'Run an errand', text: 'I always have something that has to be somewhere else.' },
];
/** Four pick-ups and four drop-offs. */
export const SHIFT = { id: 'shift', by: null, title: 'Taxi Shift', giver: 'Abu Service', pay: 500, tip: 90, intro: '', steps: Array.from({ length: 4 }, () => [{ do: 'go', at: 'place', wheels: true, rider: 'in', text: 'Pick someone up at {place}' }, { do: 'go', at: 'place', ride: true, rider: 'out', clock: true, text: 'Drive them to {place}' }]).flat(), outro: 'Four people, four opinions about the traffic. You are a professional now.' };
export const DRIFT = { id: 'drift', by: null, title: 'Burn Some Rubber', giver: 'Zaza, tire dealer', pay: 600, intro: '', steps: [{ do: 'drift', need: 8, secs: 100, text: 'Slide a car for eight seconds in all' }], outro: 'Do you smell that? That is money.' };
/** Things that come up by themselves near the player. */
export const EVENTS = [
  { id: 'fare', name: 'Somebody waving', text: 'Taxi? Please? The last one drove off with my shopping.', yes: 'Give them a lift', job: { id: 'fare', by: null, title: 'A Lift Across Town', giver: 'A grateful stranger', pay: 220, steps: [{ do: 'go', at: 'here', wheels: true, rider: 'in', text: 'Bring a car to them' }, { do: 'go', at: 'place', ride: true, rider: 'out', text: 'Drive them to {place}' }], outro: 'You are the first person to stop today. Keep the change.' } },
  { id: 'dare', name: 'A bored teenager', text: 'You will never make it across town in time. Nobody does. Want to try?', yes: 'Take the dare', job: { id: 'dare', by: null, title: 'The Dare', giver: 'A bored teenager', pay: 350, steps: [{ do: 'go', at: 'place', clock: true, text: 'Get to {place} in time' }], outro: 'Whatever. It was not even that fast. Can you do it again?' } },
  { id: 'parcel', sides: true, name: 'A tired baker', text: 'Forty manakish, still warm, and I forgot who ordered them. All three of them say it was them. You decide.', yes: 'Take the manakish', job: { id: 'parcel', by: null, title: 'Forty Warm Manakish', giver: 'A tired baker', pay: 450, steps: [{ do: 'choose', text: 'Decide who gets breakfast', options: [say('Feed the protesters', 'protest', 'Zaatar! The revolution can wait ten minutes.'), say('Feed the security forces', 'forces', 'Officially we saw nothing. Is there one with cheese?'), say('Feed the Valets', 'valet', 'Put them on the bonnet. The engine keeps them warm.')] }], outro: '' } },
];

/** One job in progress. It has the same shape as MissionRun, so the display and autodrive treat both alike. */
export class CityRun {
  constructor(job, { quiet = !!job.quiet } = {}) { this.city = true; this.quiet = quiet; this.job = job; this.m = { title: job.title, giver: job.giver, outro: job.outro, steps: job.steps.map((s) => ({ ...s, objective: s.text })) }; this.i = 0; this.state = 'active'; this.earned = 0; this.time = 0; this.full = 0; this.to = job.by; this.target = null; this.why = ''; this.ride = null; }
  get step() { return this.m.steps[this.i]; }
  get kind() { return this.step?.do === 'lose' ? 'escape' : 'city'; }
  get free() { return !this.full; }
  begin(seconds = 0) { this.time = this.full = seconds; this.state = 'active'; }
  fail(why = 'Out of time') { if (this.state !== 'active') return null; this.state = 'failed'; this.why = why; return 'failed'; }
  /** On to the next step. */
  next() { if (this.state !== 'active') return null; if (++this.i >= this.m.steps.length) { this.state = 'complete'; this.target = null; return 'complete'; } return 'arrived'; }
  /** The player decides who gets it: that adds the last leg, to the side they chose. */
  choose(o) { if (this.state !== 'active' || this.step?.do !== 'choose') return null; this.to = o.to; this.m.outro = o.line; this.m.steps.push({ do: 'go', at: 'hq:' + o.to, ride: !!this.ride, objective: `${o.label}` }); return this.next(); }
  tick(dt) { if (this.state !== 'active' || !this.full) return null; this.time -= dt; if (this.time > 0) return null; this.time = 0; return this.fail(); }
}

/** Open ground beside a road junction or bend: off the tarmac, clear of walls, and in sight of the road. */
export function roadside(world, road, node, away = [], gap = 3) {
  const n = world.graph.nodes[node]; for (let k = 0; k < 60; k++) { const r = 4 + k * 0.3, a = k * 2.4, x = n.x + Math.cos(a) * r, z = n.z + Math.sin(a) * r; if (road(x, z) || world.walls.resolve(x, z, 0.9).hit || world.walls.cast(n.x, n.z, x, z, 1.5) < 1 || away.some((o) => Math.hypot(o.x - x, o.z - z) < gap)) continue; return { x, z, node, h: Math.atan2(n.x - x, n.z - z) }; } return null;
}
/** Spreads `count` spots over the map, each at least `apart` metres from the others. The same map always gives the same spots. `mid`: look around this point, not in the middle of the map. */
export function spread(world, road, count, apart, taken = [], reach = 470, mid = null) {
  const g = world.graph, out = [], from = mid || g.nodes[world.spawn], X = mid?.x || 0, Z = mid?.z || 0, list = g.main.filter((i) => { const n = g.nodes[i]; return Math.hypot(n.x - X, n.z - Z) < reach && n.adj.some((q) => q.e.road.kind !== 'service'); }).sort((a, b) => Math.hypot(g.nodes[a].x - from.x, g.nodes[a].z - from.z) - Math.hypot(g.nodes[b].x - from.x, g.nodes[b].z - from.z));
  for (let gapNow = apart; out.length < count && gapNow > 30; gapNow *= 0.8) for (const i of list) { if (out.length >= count) break; const n = g.nodes[i]; if ([...taken, ...out].some((o) => Math.hypot(o.x - n.x, o.z - n.z) < gapNow)) continue; const s = roadside(world, road, i); if (s) out.push(s); } return out;
}
