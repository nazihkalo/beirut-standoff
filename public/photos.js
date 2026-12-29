// Picks and shows the real street photo that best matches where the player stands and looks.
import { projector } from './world.js';

const turn = (a) => ((a % 360) + 540) % 360 - 180; // difference as -180..180
/** Compass direction (0 north, 90 east) of a game camera yaw. */
export const compass = (yaw) => (Math.atan2(Math.sin(yaw), -Math.cos(yaw)) * 180 / Math.PI + 360) % 360;
export function locate(list, lat, lon) { const P = projector(lat, lon); return list.map((p) => { const [x, z] = P(p); return { ...p, x, z }; }); }

/** Closest useful photo within 45 m. Facing the wrong way costs as much as distance; full circles can face anywhere. */
export function pickPhoto(list, x, z, heading, current) {
  const cost = (p) => Math.hypot(p.x - x, p.z - z) + (p.pano ? 4 : Math.abs(turn(p.heading - heading)) * 0.35);
  let best = null, low = Infinity;
  for (const p of list) { if (Math.hypot(p.x - x, p.z - z) > 45) continue; const c = cost(p); if (c < low) { low = c; best = p; } }
  // Stay on the photo being shown unless another is clearly better, so the picture does not flicker.
  return current && best && Math.hypot(current.x - x, current.z - z) < 45 && cost(current) < low + 7 ? current : best;
}

/** One photo per 6 m and viewing direction is plenty: keep full circles and the sharpest, newest shots. */
export function thin(raw) {
  const best = new Map(), rank = (p) => (p.quality ?? 0.5) + (p.taken - 1.5e12) / 3e11;
  for (const x of raw) {
    const at = (x.computed_geometry || x.geometry)?.coordinates; if (!at || x.quality_score < 0.35) continue; // low scores are blurred or blocked shots
    const p = { id: String(x.id), lat: at[1], lon: at[0], heading: x.computed_compass_angle ?? x.compass_angle ?? 0, pano: !!x.is_pano, taken: x.captured_at, by: x.creator?.username || '', quality: x.quality_score };
    const k = [Math.round(p.lat * 18000), Math.round(p.lon * 15000), p.pano ? 'p' : Math.round(p.heading / 45) % 8].join();
    if (!best.has(k) || rank(p) > rank(best.get(k))) best.set(k, p);
  }
  return [...best.values()].map(({ quality, ...p }) => p);
}

/** Asks for all 16 squares around a spot, 1.2 km across. A few failed squares only leave gaps. `from`: where the map's metres are counted from. */
export async function findPhotos(api, p, from = p) {
  const all = await Promise.allSettled(Array.from({ length: 16 }, (_, i) => api(`/api/photos?lat=${p.lat}&lon=${p.lon}&cell=${i}`))), ok = all.filter((r) => r.status === 'fulfilled');
  if (!ok.length) throw all[0].reason;
  return locate(thin(ok.flatMap((r) => r.value.data || [])), from.lat, from.lon);
}

/** What to say where no photo is close enough: which way to go for one. */
export function nearest(list, x, z) {
  let best = null, d = Infinity; for (const p of list) { const q = Math.hypot(p.x - x, p.z - z); if (q < d) { d = q; best = p; } }
  if (!best) return 'Nobody has shared street photos around here.';
  const way = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round((Math.atan2(best.x - x, z - best.z) * 180 / Math.PI + 360) / 45) % 8];
  return `No photo of this spot. The closest is ${Math.round(d / 5) * 5} m to the ${way}.`;
}

/** Some 360 cameras upload two raw round images side by side instead of one stitched picture: the corners are black. */
export function isTwoCircles(px) { // px(u, v) returns brightness 0..255 at a relative position
  return [[0.01, 0.02], [0.5, 0.02], [0.99, 0.02], [0.01, 0.98], [0.5, 0.98], [0.99, 0.98]].every(([u, v]) => px(u, v) < 24) && px(0.25, 0.4) + px(0.75, 0.4) > 48;
}

/** Background size and offset (in frame widths) that make a photo face `heading`. */
export function framing(kind, photoHeading, heading) {
  const d = turn(heading - photoHeading);
  if (kind === 'pano') return { size: 3.6, left: 0.5 - 3.6 * (0.5 + d / 360) }; // 100 degrees across the frame
  // The recorded direction is the middle of the whole picture, so the circles look 90 degrees to either side of it.
  const right = d > 0, off = right ? d - 90 : d + 90, size = 3.4;
  return { size, left: 0.5 - size * ((right ? 0.75 : 0.25) + off / 190 * 0.25 * 0.85) };
}

export class PhotoView {
  constructor(root, find, changed = () => {}) { this.root = root; this.find = find; this.changed = changed; this.frame = root.querySelector('.shot'); this.note = root.querySelector('p'); this.place(null); }
  /** A new map, or none: forget the old photos and close. */
  place(at) { this.at = this.from = at; this.mid = { x: 0, z: 0 }; this.list = null; this.asked = false; this.error = ''; this.toggle(false); this.clear(); }
  clear() { this.cur = null; this.kind = ''; this.wait = 0; this.frame.style.backgroundImage = ''; }
  toggle(on = !this.on) { this.on = on; this.root.hidden = !on; this.wait = 0; if (on) this.load(); this.changed(on); }
  /** Looks the photos up once per map. After a failure, opening the view again retries. */
  load() {
    if (this.asked || this.list || !this.at) return; const at = this.at; this.asked = true; this.error = '';
    this.find(at, this.from).then((l) => { if (this.at === at) this.list = l; }, (e) => { if (this.at === at) { this.error = e.message; this.asked = false; } }).finally(() => { this.wait = 0; });
  }
  /** In the whole city the photos of one part of town are not enough: look again around the player once they get near the edge of those. */
  follow(g, now) {
    const { x, z } = g.me; if (!g.world.wide || !this.from || Math.hypot(x - this.mid.x, z - this.mid.z) < 420 || now < (this.pause || 0)) return; this.pause = now + 4000;
    const { lat, lon } = this.from; this.mid = { x, z }; this.at = { lat: lat - z / 111320, lon: lon + x / (111320 * Math.cos(lat * Math.PI / 180)) }; this.list = null; this.asked = false; this.load();
  }
  say(text) { this.note.textContent = text; this.root.classList.toggle('empty', !this.cur); }
  update(g, now) {
    if (!this.on) return;
    const heading = compass(g.yaw);
    this.follow(g, now);
    if (now > this.wait) {
      this.wait = now + 700;
      if (!this.list) return this.say(this.error || 'Looking for street photos…');
      const p = pickPhoto(this.list, g.me.x, g.me.z, heading, this.cur);
      if (!p) { this.clear(); this.wait = now + 700; this.say(nearest(this.list, g.me.x, g.me.z)); }
      else if (p !== this.cur) this.show(p);
      else if (this.kind) this.caption(p, g);
    }
    if (this.kind === 'pano' || this.kind === 'circles') {
      const f = framing(this.kind, this.cur.heading, heading), w = this.frame.clientWidth, h = this.frame.clientHeight, H = f.size * w / 2;
      this.frame.style.backgroundSize = `${f.size * w}px ${H}px`; this.frame.style.backgroundPosition = `${f.left * w}px ${h / 2 - H * (this.kind === 'pano' ? 0.47 : 0.45)}px`;
    }
  }
  show(p) {
    this.cur = p; this.kind = ''; this.say('Loading photo…');
    const img = new Image();
    img.onload = () => {
      if (this.cur !== p) return;
      let kind = 'flat';
      if (p.pano) {
        const c = document.createElement('canvas'); c.width = 200; c.height = 100; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, 200, 100); const d = x.getImageData(0, 0, 200, 100).data;
        kind = isTwoCircles((u, v) => { const i = (Math.floor(v * 100) * 200 + Math.floor(u * 200)) * 4; return (d[i] + d[i + 1] + d[i + 2]) / 3; }) ? 'circles' : 'pano';
      }
      this.kind = kind; const s = this.frame.style; s.backgroundImage = `url("${img.src}")`; s.backgroundRepeat = kind === 'pano' ? 'repeat-x' : 'no-repeat';
      if (kind === 'flat') { s.backgroundSize = 'cover'; s.backgroundPosition = 'center 40%'; }
      this.wait = 0;
    };
    img.onerror = () => { if (this.cur !== p) return; this.list = this.list.filter((q) => q !== p); this.cur = null; this.say('That photo did not load. Trying another…'); };
    img.src = '/api/photo/' + p.id;
  }
  caption(p, g) {
    const m = Math.round(Math.hypot(p.x - g.me.x, p.z - g.me.z)), a = document.createElement('a');
    a.href = 'https://www.mapillary.com/app/?pKey=' + p.id; a.target = '_blank'; a.rel = 'noopener'; a.textContent = `${p.by || 'a contributor'} on Mapillary`;
    this.note.replaceChildren(`${new Date(p.taken).toLocaleDateString('en', { month: 'long', year: 'numeric' })}, ${m} m away${p.pano ? ', 360°' : ''}. Photo: `, a, ' (CC BY-SA)');
  }
}
