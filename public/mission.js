// Mission rules. Pure logic, no rendering.
import { hash } from './world.js';

/** Accept a mission only if it is complete and every step points at a real, distinct place. */
export function validMission(m, places) {
  if (!m || ![m.title, m.giver, m.intro, m.outro].every((s) => typeof s === 'string' && s.trim())) return false;
  if (!Array.isArray(m.steps) || m.steps.length < 3 || m.steps.length > 4) return false;
  const ids = new Set(places.map((p) => p.id)), used = new Set();
  return m.steps.every((s) => ids.has(s.placeId) && !used.has(s.placeId) && used.add(s.placeId) && typeof s.objective === 'string' && s.objective && typeof s.line === 'string');
}

/** The writer sometimes repeats a place or names one that is not on the list: drop only that stop. */
export function tidyMission(m, places) {
  if (!Array.isArray(m?.steps)) return m;
  const ids = new Set(places.map((p) => p.id)), used = new Set();
  return { ...m, steps: m.steps.filter((s) => ids.has(s?.placeId) && !used.has(s.placeId) && used.add(s.placeId)).slice(0, 4) };
}

/** A first stop right where you stand is no job: bring the first place at least 130 m away to the front. */
export function farFirst(list, from, min = 130) { const i = from ? list.findIndex((p) => Math.hypot(p.x - from.x, p.z - from.z) >= min) : 0; return i > 0 ? [list[i], ...list.slice(0, i), ...list.slice(i + 1)] : list; }

/** Used when the AI writer is unavailable. */
export function backupMission(places, seed = 1, from = null) {
  const pick = farFirst(places.slice().sort((a, b) => hash(a.id * 31 + seed) - hash(b.id * 31 + seed)), from).slice(0, 3);
  if (pick.length < 3) return null;
  const [a, b, c] = pick;
  return {
    title: 'The Lasagna Run', giver: 'Auntie Turbo',
    intro: 'My award-winning lasagna is losing heat by the second. Three stops, one oven dish, zero excuses. Drive like it is still bubbling.',
    steps: [
      { placeId: a.id, objective: `Pick up the lasagna at ${a.name}`, line: 'Careful, it is hotter than the gossip around here.' },
      { placeId: b.id, objective: `Grab emergency parmesan at ${b.name}`, line: 'That is not enough cheese. It is never enough cheese.' },
      { placeId: c.id, objective: `Deliver it at ${c.name}`, line: 'Still steaming! You beautiful maniac.' },
    ],
    outro: 'They cried. They asked for seconds. You are family now, which means more errands.',
  };
}

export const stepSeconds = (metres, kind) => Math.round(kind === 'race' ? 30 + metres / 8.5 : 30 + metres / 7);

/** Offline jobs that vary the pace between the written deliveries. Places of worship and memorials are never targets, only photo subjects. */
export function sideJob(kind, places, finds, seed = 1, from = null) {
  const open = farFirst(places.filter((p) => p.mission).sort((a, b) => hash(a.id * 17 + seed) - hash(b.id * 17 + seed)), from);
  if (kind === 'race') {
    if (open.length < 4) return null; const s = chain(open, 4);
    return { kind, title: 'Checkpoint Kings', giver: 'Rami, self-declared champion', intro: `Four checkpoints, one clock. Finish at ${s[3].name} with time to spare and I will stop calling you a Sunday driver.`,
      steps: s.map((p, i) => ({ placeId: p.id, kind, objective: i === 3 ? `Finish line: ${p.name}` : `Checkpoint ${i + 1}: ${p.name}`, line: ['Not bad. Now brake later.', 'Are you even in second gear?', 'Fine, that was quick.', 'Okay. Okay! You win this one.'][i] })), outro: 'I had the sun in my eyes. Rematch any time.' };
  }
  if (kind === 'escape') {
    if (open.length < 3) return null; const far = open.slice(1).sort((a, b) => Math.hypot(b.x - open[0].x, b.z - open[0].z) - Math.hypot(a.x - open[0].x, a.z - open[0].z))[0];
    return { kind, title: 'The Double-Parked Cake', giver: 'Teta Nadia', intro: 'I left a wedding cake somewhere I should not have parked. The patrol is watching it. Collect it, then lose them.',
      steps: [{ placeId: open[0].id, objective: `Collect the cake at ${open[0].name}`, line: 'They saw you. Go, go, and mind the icing!' }, { placeId: far.id, kind, objective: `Outrun the patrol to ${far.name}`, line: 'Not a single crack in the icing. Bravo.' }], outro: 'The bride cried, the good kind. There is a slice in the fridge with your name on it.' };
  }
  const seen = new Set(), subjects = finds.map((f) => ({ f, p: places.find((q) => q.name === f.name) })).filter((s) => s.p && !seen.has(s.p.node) && seen.add(s.p.node)).sort((a, b) => hash(a.p.id * 13 + seed) - hash(b.p.id * 13 + seed)), first = from ? subjects.findIndex((s) => Math.hypot(s.p.x - from.x, s.p.z - from.z) >= 130) : 0; if (first > 0) subjects.unshift(subjects.splice(first, 1)[0]); subjects.length = Math.min(3, subjects.length);
  if (subjects.length < 2) return null;
  return { kind: 'photo', title: 'Golden Hour', giver: 'Maya, picture editor', intro: 'I need the city in this light, today. Stand well back, frame it properly, and press F.',
    steps: subjects.map(({ f, p }, i) => ({ placeId: p.id, kind: 'photo', objective: `Photograph ${f.name}`, line: ['Lovely. That is the cover.', 'You have an eye for this.', 'Perfect light. Send it over.'][i] })), outro: 'We are running all of them, with your name underneath.' };
}
function chain(open, n) { // each leg goes to the nearest place that is still a proper drive away
  const out = [open[0]]; while (out.length < n) { const a = out.at(-1), rest = open.filter((p) => !out.includes(p)), d = (p) => Math.hypot(p.x - a.x, p.z - a.z); rest.sort((p, q) => (d(p) < 130 ? 1e4 : 0) + d(p) - (d(q) < 130 ? 1e4 : 0) - d(q)); out.push(rest[0]); } return out;
}
export const PLAN = ['delivery', 'race', 'photo', 'escape'];

export class MissionRun {
  constructor(mission, places) {
    this.m = mission; this.i = 0; this.state = 'active'; this.earned = 0; this.time = 0; this.why = '';
    this.targets = mission.steps.map((s) => places.find((p) => p.id === s.placeId));
  }
  get step() { return this.m.steps[this.i]; }
  get kind() { return this.step?.kind || 'delivery'; }
  get target() { return this.state === 'active' || this.state === 'failed' ? this.targets[this.i] : null; }
  /** Races keep the seconds you saved; every other stop starts a fresh clock. */
  begin(metres, retry = false) { this.time = stepSeconds(metres, this.kind) + (this.kind === 'race' && this.i && !retry ? Math.min(25, this.time) : 0); this.full = this.time; this.state = 'active'; }
  fail(why = 'Out of time') { if (this.state !== 'active') return null; this.state = 'failed'; this.why = why; return 'failed'; }
  arrive() {
    if (this.state !== 'active') return null;
    this.earned += 250 + Math.round(this.time) * 5;
    if (++this.i === this.m.steps.length) { this.state = 'complete'; return 'complete'; }
    return 'arrived';
  }
  /** Advance the clock. Returns 'arrived', 'complete', 'failed' or null. Photo stops wait for the shutter instead. */
  tick(dt, distance) {
    if (this.state !== 'active') return null;
    if (distance < 11 && this.kind !== 'photo') return this.arrive();
    this.time -= dt;
    if (this.time <= 0) { this.time = 0; return this.fail(); }
    return null;
  }
}
