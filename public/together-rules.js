// Playing together: what the players' browsers and the server say to each other, and how somebody else's movement is made smooth again. No rendering, so all of it is unit tested.
export const LOOKS = ['walk', 'protest', 'forces', 'valet', 'girl'], RIDES = ['', 'sedan', 'hatch', 'suv', 'taxi', 'van', 'police', 'moped', 'tank', 'carrier'];
export const NEAR = 400; // metres: closer players are sent to each other many times a second, everybody else only as a dot on the map
export const OFTEN = 200, SELDOM = 2500; // milliseconds between two positions, with and without somebody near
const LAST = 2 ** 31, REACH = 2e6, WHOLE = [[0, LAST], [-REACH, REACH], [-REACH, REACH], [-1e5, 1e5], [-3200, 3200], [-2000, 6000], [0, LOOKS.length - 1], [0, RIDES.length - 1], [0, 0xffffff], [-100, 100], [0, 1]];

/** A moment of a player as short whole numbers: clock in ms, x, z and height in cm, heading, speed in cm/s, clothes, vehicle, its colour, steering, and whether they are in the air. */
export const pack = (s) => [s.t % LAST, s.x * 100, s.z * 100, s.y * 100, Math.atan2(Math.sin(s.h), Math.cos(s.h)) * 1000, Math.max(-2000, Math.min(6000, s.v * 100)), Math.max(0, LOOKS.indexOf(s.look)), Math.max(0, RIDES.indexOf(s.ride || '')), s.colour || 0, Math.max(-1, Math.min(1, s.steer || 0)) * 100, s.air ? 1 : 0].map(Math.round);
/** Is this a moment as `pack` makes them? Strangers can send the server anything. */
export const fair = (a) => Array.isArray(a) && a.length === WHOLE.length && a.every((n, i) => Number.isInteger(n) && n >= WHOLE[i][0] && n <= WHOLE[i][1]);
export const unpack = ([t, x, z, y, h, v, look, ride, colour, steer, air]) => ({ t, x: x / 100, z: z / 100, y: y / 100, h: h / 1000, v: v / 100, look: LOOKS[look], ride: RIDES[ride], colour, steer: steer / 100, air: !!air });

/** Is there anything new to tell since `was`? Two packed moments. */
export const moved = (was, now) => !was || Math.hypot(now[1] - was[1], now[2] - was[2]) > 4 || Math.abs(now[3] - was[3]) > 6 || Math.abs(now[4] - was[4]) > 25 || was.slice(5).some((v, i) => (i === 0 || i === 4 ? Math.abs(v - now[5 + i]) > 12 : v !== now[5 + i]));

const DELAY = 330, GUESS = 350, turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k, mix = (a, b, k) => a + (b - a) * k;
/** Somebody else's moments, shown a third of a second late, so there is nearly always a next one to move towards. Every player has their own clock; `off` is how far it is from ours. */
export class Track {
  constructor() { this.list = []; this.off = null; }
  push(s, now) {
    const o = now - s.t, last = this.list.at(-1); if (last && s.t <= last.t) { if (last.t - s.t < 5000) return; this.list = []; this.off = null; } // late twins are dropped, a restarted clock starts over
    this.off = this.off === null || o < this.off ? o : this.off + (o - this.off) * 0.02;
    if (last && this.list.length && s.t - last.t > OFTEN * 2.5) this.list.push({ ...last, t: s.t - OFTEN, v: 0 }); // they stood still in between, and said nothing
    this.list.push(s); if (this.list.length > 24) this.list.splice(0, this.list.length - 24);
  }
  /** Where they are now, or null before the first word. */
  at(now) {
    const L = this.list; if (!L.length) return null; const t = now - this.off - DELAY; let i = L.length - 1; while (i > 0 && L[i].t > t) i--; if (i > 1) { L.splice(0, i - 1); i = 1; }
    const a = L[i], b = L[i + 1]; if (t <= a.t) return { ...a };
    if (!b) { const k = Math.min(t - a.t, GUESS) / 1000, late = t - a.t > GUESS * 2; return { ...a, x: a.x + Math.sin(a.h) * a.v * k, z: a.z + Math.cos(a.h) * a.v * k, v: late ? 0 : a.v }; }
    const k = (t - a.t) / (b.t - a.t); if (Math.hypot(b.x - a.x, b.z - a.z) > 40) return { ...(k < 0.5 ? a : b) }; // a taxi across town is not a very fast walk
    return { ...a, x: mix(a.x, b.x, k), z: mix(a.z, b.z, k), y: mix(a.y, b.y, k), h: turn(a.h, b.h, k), v: mix(a.v, b.v, k), steer: mix(a.steer, b.steer, k) };
  }
}

/** What the corner of the screen says about the others. */
export function othersText(list, me) {
  if (!list.length) return 'No other players right now'; const d = Math.min(...list.map((p) => Math.hypot(p.x - me.x, p.z - me.z)).filter(Number.isFinite)), who = `${list.length} other ${list.length === 1 ? 'player' : 'players'}`;
  return Number.isFinite(d) ? `${who}, ${list.length === 1 ? '' : 'nearest '}${d < 1000 ? `${Math.max(10, Math.round(d / 10) * 10)} m` : `${(d / 1000).toFixed(1)} km`} away` : who;
}

const PING = 45e3, AWAY = 60e3, WAITS = [2e3, 8e3, 30e3, 12e4, 3e5];
/** Keeps the connection to the other players open. `hear` gets every message, and null when it is lost. `hello` makes the first message of each connection. */
export function link(hear, hello, { city = '', url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/roam${city && '?city=' + city}`, Socket = WebSocket, doc = document } = {}) {
  let ws = null, tries = 0, again = 0, beat = 0, hide = 0, heard = 0, over = false;
  const say = (m) => { if (ws?.readyState !== 1) return false; ws.send(JSON.stringify(m)); return true; };
  const stop = () => { clearInterval(beat); clearTimeout(again); const old = ws; ws = null; if (old) { old.onclose = old.onmessage = old.onopen = null; old.close(); } hear(null); };
  function open() {
    clearTimeout(again); if (over || ws || doc.hidden) return; let me; try { me = ws = new Socket(url); } catch { return; }
    me.onopen = () => { heard = Date.now(); say(hello()); beat = setInterval(() => { if (Date.now() - heard > PING * 2.2) { stop(); open(); } else if (me.readyState === 1) me.send('ping'); }, PING); };
    me.onmessage = (e) => { heard = Date.now(); if (e.data === 'pong') return; let m; try { m = JSON.parse(e.data); } catch { return; } tries = 0; hear(m); };
    me.onclose = () => { stop(); if (!over) again = setTimeout(open, WAITS[Math.min(tries++, WAITS.length - 1)] * (0.7 + Math.random() * 0.6)); };
  }
  const seen = () => { clearTimeout(hide); if (doc.hidden) hide = setTimeout(stop, AWAY); else open(); }; doc.addEventListener('visibilitychange', seen); open();
  return { say, end() { over = true; clearTimeout(hide); doc.removeEventListener?.('visibilitychange', seen); stop(); } };
}
