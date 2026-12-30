// The advertising boards inside the game: hangs up the rented pictures, notices which boards the player really sees, and offers a word with whoever stands in front of one.
import * as THREE from 'three';
import { standing, version } from './standing.js';
import { KINDS, LEAST, VIEW, hostOf, money, priceOf } from './rules.js';
import { sees } from '../play.js';
import { hash } from '../world.js';
import { LITE } from '../device.js';
import { declined } from '../stats.js';

const FAR = LITE ? 250 : 420, SHEETS = LITE ? 12 : 30, STEP = 0.2, REPORT = 120, STAND = { big: 4.5, street: 2.6 }; // metres, pictures hung up at once, seconds between looks, seconds between reports
const D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), v = new THREE.Vector3(), quad = new THREE.PlaneGeometry(1, 1);

/** What is on the boards right now, or null if the server has nothing to say. Never throws: the game goes on without ads. */
export async function fetchAds() {
  try { const r = await fetch('/api/ads/live', { signal: AbortSignal.timeout?.(8000) }); if (!r.ok) return null; const live = await r.json(); if (!live.open && !live.ads?.length) return null; const spots = await import('./spots.js'); return { ...live, known: spots.SPOT, all: spots.SPOTS }; } catch { return null; }
}

/** How large something of w x h metres, turned by `facing` (1 = straight on), is in the picture at d metres: its share of the screen. */
export const shareOf = (w, h, facing, d, fov, aspect) => { const t = 2 * d * Math.tan(fov * Math.PI / 360); return (w * facing * h) / (t * t * aspect); };

/** Turns looking into views. Call look() every moment with the boards in sight; take() hands over what has come together. */
export class Counter {
  constructor() { this.on = new Map(); this.sum = new Map(); this.met = new Set(); this.fresh = []; }
  /** `seen`: Map(board -> booking or ''), t: the time in seconds, dt: how long since the last look. */
  look(seen, t, dt) {
    for (const [id, q] of this.on) if (!seen.has(id)) { q.run = 0; if (t - q.last > VIEW.again) this.on.delete(id); }
    for (const [id, order] of seen) {
      let q = this.on.get(id); if (!q) this.on.set(id, q = { run: 0, counted: false, last: t }); q.last = t; const was = q.run; q.run += dt; if (q.run < VIEW.look - 1e-6) continue;
      const s = this.of(id); s.secs += was < VIEW.look - 1e-6 ? q.run : dt; if (!q.counted) { q.counted = true; s.views++; } if (order && !this.met.has(order)) { this.met.add(order); this.fresh.push(order); }
    }
  }
  of(id) { if (!this.sum.has(id)) this.sum.set(id, { views: 0, secs: 0, clicks: 0 }); return this.sum.get(id); }
  click(id) { this.of(id).clicks++; }
  take() { if (!this.sum.size) return null; const s = [...this.sum].map(([id, q]) => [id, q.views, Math.round(q.secs), q.clicks]), f = this.fresh; this.sum = new Map(); this.fresh = []; return { s, f }; }
}

/** "Your ad here", on one free board in four. */
function invite(kind) {
  const [w, h] = KINDS[kind].art, c = Object.assign(document.createElement('canvas'), { width: w / 2, height: h / 2 }), x = c.getContext('2d'), tall = kind === 'street'; x.scale(0.5, 0.5); x.fillStyle = '#ffa234'; x.fillRect(0, 0, w, h); x.fillStyle = '#161d22'; x.textBaseline = 'alphabetic';
  const font = '"Avenir Next", "Segoe UI", system-ui, sans-serif'; if (tall) { x.font = `800 150px ${font}`; ['Your', 'ad', 'here'].forEach((t, i) => x.fillText(t, 44, 200 + i * 145)); x.fillRect(0, h - 210, w, 210); x.fillStyle = '#ffa234'; x.font = `700 46px ${font}`; x.fillText('Real players.', 44, h - 122); x.fillText('Walk up to rent.', 44, h - 62); }
  else { x.font = `800 190px ${font}`; x.fillText('Your ad', 56, 205); x.fillText('here', 56, 372); x.fillRect(0, h - 92, w, 92); x.fillStyle = '#ffa234'; x.font = `700 46px ${font}`; x.fillText('Real players. Walk up to rent.', 56, h - 30); } return new THREE.CanvasTexture(c);
}

export class Boards {
  /** `open(address)` shows a page beside the game. */
  constructor(g, live, open) { Object.assign(this, { g, live, open, next: 0, sent: 0, seen: -1, near: [], hung: new Map(), looks: new Map(), counter: new Counter(), here: null, still: 0 }); this.mute = declined(globalThis.navigator); this.rent = new Map(live.ads.flatMap((a) => a.spots.map((s) => [s, a]))); this.leave = () => { if (document.visibilityState === 'hidden') this.report(); }; document.addEventListener('visibilitychange', this.leave); }

  // ---------- pictures ----------
  look(kind, ad) {
    const key = ad ? ad.id + kind : kind; let m = this.looks.get(key); if (m) return m; m = new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }); this.looks.set(key, m); m.ready = false;
    const dress = (t) => { if (this.dead) return t.dispose(); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; m.map = t; m.needsUpdate = true; m.ready = true; }; if (ad) new THREE.TextureLoader().load(`/api/ads/art/${ad.art[kind]}`, dress, undefined, () => {}); else dress(invite(kind)); return m;
  }
  /** Keeps the nearest pictures hanging. What the game drew on the board stays behind them. */
  hang() {
    const want = new Map(); for (const b of this.near) { if (want.size >= SHEETS) break; const ad = this.rent.get(b.id); if (ad ? !ad.art[b.kind] : !this.live.open || hash(b.x * 7 + b.z) > 0.25) continue; want.set(b.id, [b, ad]); }
    for (const [id, l] of this.hung) if (!want.has(id)) { for (const m of l) this.g.scene.remove(m); this.hung.delete(id); }
    for (const [id, [b, ad]] of want) { const mat = this.look(b.kind, ad); if (this.hung.has(id) || !mat.ready) continue; this.hung.set(id, b.faces.map((f) => { const m = new THREE.Mesh(quad, mat); m.name = 'rented board'; m.position.set(f.x + Math.sin(f.a) * 0.015, f.y ?? 0, f.z + Math.cos(f.a) * 0.015); m.rotation.y = f.a; m.scale.set(f.s, f.sy, 1); m.receiveShadow = true; this.g.scene.add(m); return m; })); }
  }

  /** Puts the player in front of a board, for advertisers who come to look at theirs. */
  visit(id) {
    const g = this.g, b = standing().find((q) => q.id === id); if (!b) return false; const walls = g.world.walls;
    for (const d of b.kind === 'big' ? [22, 17, 27, 12] : [4.5, 3.5, 6]) for (const f of b.faces) for (const turn of [0, 0.35, -0.35]) {
      const a = f.a + turn, x = f.x + Math.sin(a) * d, z = f.z + Math.cos(a) * d; if (walls.resolve(x, z, 0.5).hit || g.world.wide?.closed(x, z) || !sees(walls, x, z, f.x + Math.sin(f.a) * 0.4, f.z + Math.cos(f.a) * 0.4, f.y - g.y(b.x, b.z, f.y))) continue;
      Object.assign(g.me, { x, z, y: 0, vy: 0, speed: 0, gx: undefined, gy: undefined }); g.yaw = g.me.h = Math.atan2(b.x - x, b.z - z); g.pitch = b.kind === 'big' ? -0.05 : 0.12; g.focus = null; return true;
    } return false;
  }

  // ---------- who sees what ----------
  /** Does the player see this board right now? By the rules in rules.js, so what an advertiser reads there is what happens here. */
  visible(b) {
    const c = this.g.camera, p = c.position; for (const f of b.faces) {
      const dx = p.x - f.x, dy = p.y - f.y, dz = p.z - f.z, d = Math.hypot(dx, dy, dz) || 1, facing = (dx * Math.sin(f.a) + dz * Math.cos(f.a)) / d; if (facing < VIEW.facing || shareOf(f.s, f.sy, facing, d, c.fov, c.aspect) < VIEW.share) continue;
      v.set(f.x, f.y, f.z).project(c); if (Math.abs(v.x) > 1 || Math.abs(v.y) > 1 || v.z > 1) continue; const base = this.g.y(b.x, b.z, f.y) || 0;
      if (sees(this.g.world.walls, p.x, p.z, f.x + Math.sin(f.a) * 0.4, f.z + Math.cos(f.a) * 0.4, f.y - base, null, p.y - base)) return true; } return false;
  }
  report() { const m = this.counter.take(); if (!m || this.mute) return; try { navigator.sendBeacon('/api/ads/seen', JSON.stringify(m)); } catch {} }

  step(dt) {
    const g = this.g, t = g.t; if ((this.next -= dt) > 0) return; const past = STEP - this.next; this.next = STEP; const me = g.car || g.me;
    if (this.seen !== version() || !this.at || D(this.at, me) > 25) { this.seen = version(); this.at = { x: me.x, z: me.z }; this.near = standing().filter((b) => this.live.known.has(b.id) && D(b, me) < FAR).sort((a, b) => D(a, me) - D(b, me)); }
    this.hang(); const dark = g.dark || g.arrest || document.hidden, seen = new Map(); if (!dark) for (const b of this.near) { if (D(b, me) > 90) break; if (this.visible(b)) seen.set(b.id, this.rent.get(b.id)?.id || ''); } this.counter.look(seen, t, past);
    if (t - this.sent > REPORT) { this.sent = t; this.report(); }
    // Somebody who stops in front of a board, not everybody who walks past it.
    const on = me === g.me && g.me.state === 'foot' ? this.near.find((b) => D(b, g.me) < STAND[b.kind] && (this.rent.has(b.id) || this.live.open)) : null; this.still = on && (this.here === on || Math.abs(g.me.speed) < 0.5) ? this.still + past : 0; this.here = this.still > 0.35 ? on : this.here === on ? on : null;
  }
  /** What the player can do here, for the panel in city.js. */
  offer(b, act) {
    const ad = this.rent.get(b.id), K = KINDS[b.kind], shop = act(ad ? 'Advertise in this city' : 'Rent this board', () => this.open(`/ads/?board=${b.id}`), ad ? '' : `From ${money(Math.max(LEAST, priceOf(this.live.known.get(b.id), this.live.all)))} a week`);
    if (!ad) return { at: b, who: 'Free ad space', title: `This ${K.name.toLowerCase()} is free`, text: 'Real advertisers can rent it, and players will see their ad right here. Opens a new page.', options: [shop] };
    return { at: b, who: 'Advertisement', title: ad.name, text: `This leads out of the game, to ${hostOf(ad.link)}.`, options: [act(`Visit ${hostOf(ad.link)}`, () => { this.counter.click(b.id); this.open(ad.link); }), ...(this.live.open ? [shop] : [])] };
  }
  dispose() { this.report(); this.dead = true; document.removeEventListener('visibilitychange', this.leave); }
}
