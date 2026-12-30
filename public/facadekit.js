// Facade kit: one texture array holding every wall bay, trim and roof surface, one shader that gives windows real depth,
// and a quad builder. Everything on ordinary buildings and storefronts shares this single material, so draw calls stay low.
import * as THREE from 'three';
import { LITE, handOver } from './device.js';
import { here, onCity } from './cities/here.js';
import { look } from './cities/gulf.js';

const S = 512, WALL = 0.9; // pixels per bay; height of the wall plane (trim stands proud of it, openings sink below it)
export const L = {}; // layer name -> index
const PAINT = [], css = (n) => `rgb(${n | 0},${n | 0},${n | 0})`;
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** Paints colour and surface data (tint mask, roughness, height) together. */
class Brush {
  constructor() { [this.a, this.m] = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = c.height = S; return c.getContext('2d', { willReadFrequently: true }); }); }
  shape(path, { c = '#fff', t = 0, r = 0.85, h = WALL }) {
    for (const [x, f] of [[this.a, c], [this.m, `rgb(${t * 255 | 0},${r * 255 | 0},${h * 255 | 0})`]]) { x.fillStyle = f; x.beginPath(); path(x); x.fill(); }
  }
  rect(x0, y0, w, h, o) { this.shape((x) => x.rect(x0, y0, w, h), o); }
  shade(path, f) { const x = this.a; x.fillStyle = f; x.beginPath(); path(x); x.fill(); }
  grad(x0, y0, w, h, from, to, side) { const g = side ? this.a.createLinearGradient(x0, 0, x0 + w, 0) : this.a.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, from); g.addColorStop(1, to); this.shade((x) => x.rect(x0, y0, w, h), g); }
  base(kind) {
    this.rect(0, 0, S, S, { c: '#e9e9e9', t: 1, r: 0.88 });
    if (kind === 'ashlar' || kind === 'rustic') {
      const n = kind === 'rustic' ? 6 : 8, H = S / n, W = S / (kind === 'rustic' ? 3 : 4), j = kind === 'rustic' ? 6 : 2;
      this.rect(0, 0, S, S, { c: '#a9a39a', t: 1, r: 0.95, h: kind === 'rustic' ? 0.82 : 0.875 });
      for (let q = 0; q < n; q++) for (let k = -1; k < 5; k++) { const v = 212 + rnd() * 38; this.rect(k * W + (q % 2 ? W / 2 : 0) + j / 2, q * H + j / 2, W - j, H - j, { c: `rgb(${v},${v - 2 - rnd() * 6},${v - 4 - rnd() * 10})`, t: 1, r: 0.8 + rnd() * 0.12, h: WALL }); }
    } else if (kind === 'panel') {
      this.rect(0, 0, S, S, { c: '#8f8c87', t: 1, r: 0.9, h: 0.87 });
      for (let q = 0; q < 4; q++) for (let k = 0; k < 3; k++) this.rect(k * S / 3 + 1.5, q * S / 4 + 1.5, S / 3 - 3, S / 4 - 3, { c: css(226 + rnd() * 18), t: 1, r: 0.6 });
    } else if (kind === 'concrete') for (let k = 0; k < 60; k++) { const g = rnd(); this.shade((x) => x.rect(rnd() * S, rnd() * S, 3 + rnd() * 60, 40 + rnd() * 200), `rgba(${g > 0.5 ? '255,255,255' : '60,55,48'},.035)`); }
  }
  /** Glazed opening, sunk into the wall. */
  window(x, y, w, h, o = {}) {
    const { frame = '#e6e2d8', deep = 0.35, nx = 2, bars = [0.28], arch = 0, pointed = false, curtain = 0, blind = 0, fw = 9, glass = '#74787a', surround = 0, sill = 0, lintel = 0 } = o;
    const open = (g) => (c) => { const x0 = x - g, x1 = x + w + g, y0 = y - g, y1 = y + h + (g > 0 ? 0 : -g), R = (x1 - x0) / 2, m = (x0 + x1) / 2;
      if (!arch) { c.rect(x0, y0, x1 - x0, y1 - y0); return; }
      const k = y0 + R * (pointed ? 1.25 : 1); c.moveTo(x0, y1); c.lineTo(x0, k);
      if (pointed) { const q = R * 1.28125, a = Math.acos((q - R) / q); c.arc(x0 + q, k, q, Math.PI, Math.PI + a); c.arc(x1 - q, k, q, -a, 0); } /* the shader repeats this curve for arcades */ else c.arc(m, k, R, Math.PI, 0);
      c.lineTo(x1, y1); c.closePath(); };
    if (surround) { this.shade(open(surround + 5), 'rgba(50,38,24,.35)'); this.shape(open(surround), { c: '#dccdaf', t: 0.45, r: 0.8, h: 0.97 }); }
    this.shape(open(0), { c: frame, r: 0.45, h: deep + 0.07 });
    const x9 = this.a, m9 = this.m; for (const c of [x9, m9]) { c.save(); c.beginPath(); open(-fw)(c); c.clip(); }
    this.rect(x, y, w, h, { c: glass, r: 0.05, h: deep });
    if (curtain) for (const [a, b] of curtain === 2 ? [[0, 1]] : [[0, 0.24], [0.76, 1]]) for (let k = x + w * a; k < x + w * b; k += 9) this.rect(k, y, 9, h, { c: css(118 + 26 * Math.sin(k * 0.7) + rnd() * 10), r: 0.3, h: deep });
    if (blind) { this.rect(x, y, w, h * blind, { c: '#b9b3a6', r: 0.6, h: deep + 0.03 }); for (let k = y; k < y + h * blind; k += 8) this.rect(x, k, w, 2, { c: '#837d72', r: 0.7, h: deep }); }
    for (let k = 1; k < nx; k++) this.rect(x + w * k / nx - fw / 2, y, fw, h, { c: frame, r: 0.45, h: deep + 0.07 });
    for (const b of bars) this.rect(x, y + h * b - fw / 2, w, fw, { c: frame, r: 0.45, h: deep + 0.07 });
    const sh = Math.min(70, h * 0.3); this.grad(x, y, w, sh, 'rgba(8,8,12,.72)', 'rgba(8,8,12,0)'); this.grad(x, y, 26, h, 'rgba(8,8,12,.5)', 'rgba(8,8,12,0)', true);
    for (const c of [x9, m9]) c.restore();
    if (sill) { this.rect(x - 16, y + h, w + 32, 15, { c: '#f7f4ee', t: 1, r: 0.75, h: 1 }); this.grad(x - 14, y + h + 15, w + 28, 26, 'rgba(40,30,20,.42)', 'rgba(40,30,20,0)'); this.grad(x, y + h + 20, 14, 130, 'rgba(70,58,44,.2)', 'rgba(70,58,44,0)'); }
    if (lintel) { this.rect(x - 24, y - 40, w + 48, 17, { c: '#faf7f0', t: 1, h: 1 }); this.grad(x - 22, y - 23, w + 44, 14, 'rgba(40,30,20,.4)', 'rgba(40,30,20,0)'); }
  }
  shutters(x, y, w, h, sw, c) { for (const x0 of [x - sw - 2, x + w + 2]) { this.rect(x0, y, sw, h, { c, r: 0.6, h: 0.96 }); for (let k = y + 10; k < y + h - 8; k += 10) if (Math.abs(k - y - h / 2) > 10) this.rect(x0 + 6, k, sw - 12, 4, { c: 'rgba(0,0,0,.45)', r: 0.7, h: 0.92 }); this.grad(x0, y + h, sw + 5, 12, 'rgba(40,30,20,.4)', 'rgba(40,30,20,0)'); } }
}
/** The brush, and what the painters of bays share. A city's own bays (look.layers) are painted with the same. */
export const paints = { S, rnd: () => rnd(), css };
const add = (name, fn) => { L[name] = PAINT.length; PAINT.push(fn); };
const RED = '#6b3a2c', GREEN = '#48604e', ALU = '#a9adae', DARK = '#3a3b3d', WHITE = '#e9e6de';
// --- deep openings (1.5 m): arcades and shops ---
const arcade = (pointed) => (b) => { b.base('ashlar');
  const x = 66, w = 380, y = 62, m = 256; b.window(x, y, w, S - y, { arch: 1, pointed, deep: 0.12, nx: 1, bars: [], fw: 1, glass: '#3b3530', frame: '#4a4238', surround: 30 });
  for (const c of [b.a, b.m]) { c.save(); c.beginPath(); c.rect(x + 40, y + 120, w - 80, S); c.clip(); }
  b.rect(x, y + 120, w, S, { c: DARK, r: 0.5, h: 0.13 }); for (let k = 0; k < 3; k++) b.rect(x + 50 + k * 98, y + 190, 88, 262, { c: '#676b6c', r: 0.05, h: 0.1 }); b.rect(x + 50, y + 132, 284, 48, { c: '#574a3c', r: 0.7, h: 0.13 });
  b.grad(x, y + 120, w, 240, 'rgba(6,5,5,.75)', 'rgba(6,5,5,.1)'); for (const c of [b.a, b.m]) c.restore();
  b.shape((c) => { c.moveTo(m - 20, y - 36); c.lineTo(m + 20, y - 36); c.lineTo(m + 13, y + 8); c.lineTo(m - 13, y + 8); }, { c: '#fffaf0', t: 1, h: 0.99 });
  for (const q of [0, S - 66 + 30]) { b.rect(q, 236, 36, 20, { c: '#fbf7ee', t: 1, h: 0.98 }); b.rect(q, 476, 36, 36, { c: '#d9d4ca', t: 1, h: 0.98 }); } };
add('arcade', arcade(false)); add('arcadeP', arcade(true));
add('openFloor', (b) => { b.base('concrete'); b.rect(34, 52, 444, S - 52, { c: '#5b574f', r: 0.95, h: 0.02 }); b.grad(34, 52, 444, 460, 'rgba(12,11,10,.9)', 'rgba(12,11,10,.35)'); b.rect(240, 52, 34, 460, { c: '#8a857b', r: 0.95, h: 0.35 }); });
const DEEP = PAINT.length;
const poster = (b, x, y, w, h, c) => { b.rect(x, y, w, h, { c, r: 0.6, h: 0.13 }); b.rect(x + 6, y + 8, w - 12, h * 0.5, { c: ['#c7b391', '#4f6d74', '#7e4a3a', '#d6d0c2'][rnd() * 4 | 0], r: 0.6, h: 0.13 }); for (let k = 0; k < 3; k++) b.rect(x + 8, y + h * (0.66 + k * 0.1), (w - 16) * (0.9 - k * 0.2), 4, { c: '#e7e2d6', r: 0.6, h: 0.13 }); };
const door = (b, x, y, w, c) => { b.rect(x - 9, y, 9, S - y, { c, r: 0.45, h: 0.2 }); b.rect(x + w, y, 9, S - y, { c, r: 0.45, h: 0.2 }); b.rect(x, S - 54, w, 54, { c, r: 0.45, h: 0.18 }); b.rect(x + w - 26, 300, 7, 90, { c: '#c9c5ba', r: 0.3, h: 0.24 }); };
const roller = (b, x, y, w, c, d) => { b.rect(x, y, w, S - y, { c, r: 0.5, h: 0.42 }); for (let k = y + 34; k < S; k += 11) b.rect(x, k, w, 6, { c: d, r: 0.42, h: 0.46 }); b.rect(x, y, w, 34, { c: d, r: 0.6, h: 0.8 }); b.grad(x, y + 34, w, 70, 'rgba(8,8,10,.55)', 'rgba(8,8,10,0)'); b.rect(x + w / 2 - 14, S - 30, 28, 8, { c: '#33342f', r: 0.5, h: 0.5 }); for (let k = 0; k < 5; k++) b.grad(x + rnd() * w * 0.8, S - 150, 30 + rnd() * 50, 150, 'rgba(60,44,30,0)', 'rgba(60,44,30,.32)'); };
add('stoneDoorShop', (b) => { b.base('rustic'); b.window(70, 96, 372, 416, { frame: '#3c2a1e', deep: 0.1, nx: 1, bars: [0.18], surround: 16, fw: 10 }); door(b, 190, 170, 132, '#3c2a1e'); b.rect(80, 420, 100, 92, { c: '#3c2a1e', r: 0.5, h: 0.2 }); b.rect(332, 420, 100, 92, { c: '#3c2a1e', r: 0.5, h: 0.2 }); poster(b, 350, 250, 62, 90, '#efe9da'); });
add('stoneGate', (b) => { b.base('rustic'); b.shape((c) => c.rect(54, 80, 404, 432), { c: '#dccdaf', t: 0.45, h: 0.97 }); roller(b, 70, 96, 372, '#5d5f5a', '#7f827c'); });
add('modDoorShop', (b) => { b.base('panel'); b.window(16, 70, 480, 442, { frame: '#2f3133', deep: 0.05, nx: 1, bars: [0.16], fw: 6 }); door(b, 58, 142, 126, '#2f3133'); b.rect(212, 142, 6, 370, { c: '#2f3133', r: 0.4, h: 0.12 }); for (let k = 0; k < 24; k++) b.rect(224 + k * 11, 330, 6, 5, { c: '#d9d7cf', r: 0.5, h: 0.06 }); poster(b, 400, 200, 70, 104, '#e9e3d4'); });
add('modGate', (b) => { b.base('panel'); roller(b, 16, 70, 480, '#3f4346', '#565b5e'); });
add('whitewash', (b) => { b.base('panel'); b.window(16, 70, 480, 442, { frame: '#3a3c3e', deep: 0.05, nx: 3, bars: [0.16], fw: 7 }); for (let k = 0; k < 420; k++) { const x = 40 + rnd() * 432, y = 160 + rnd() * 330; b.shape((c) => c.ellipse(x, y, 14 + rnd() * 26, 5 + rnd() * 9, rnd() * 3, 0, 7), { c: css(150 + rnd() * 46), r: 0.8, h: 0.06 }); } for (const x of [176, 336]) b.rect(x - 4, 150, 7, 362, { c: '#3a3c3e', r: 0.45, h: 0.12 }); b.rect(206, 270, 96, 60, { c: '#e8e4d8', r: 0.6, h: 0.08 }); b.rect(216, 282, 76, 14, { c: '#98352a', r: 0.6, h: 0.08 }); });
add('flatPaper', (b) => { b.base('concrete'); b.window(40, 80, 432, 432, { frame: ALU, deep: 0.15, nx: 3, bars: [0.2], fw: 8 }); for (let k = 0; k < 3; k++) b.rect(52 + k * 143, 180, 126, 326, { c: ['#8f8a7c', '#a39c8a', '#7f7b70'][k], r: 0.75, h: 0.15 }); b.rect(222, 260, 70, 96, { c: '#b5b1a4', r: 0.6, h: 0.15 }); b.rect(230, 272, 54, 20, { c: '#8d2f26', r: 0.6, h: 0.15 }); });
add('flatDoorShop', (b) => { b.base('concrete'); b.window(40, 80, 432, 432, { frame: ALU, deep: 0.15, nx: 1, bars: [0.2], fw: 8 }); door(b, 300, 172, 128, ALU); b.rect(48, 420, 240, 92, { c: ALU, r: 0.5, h: 0.24 }); for (let k = 0; k < 3; k++) poster(b, 62 + k * 72, 196 + (k % 2) * 18, 58, 82, ['#e9e3d4', '#8c3d2e', '#33586a'][k]); });
// --- normal openings (0.5 m) ---
add('stoneWin', (b) => { b.base('ashlar'); b.window(176, 122, 160, 280, { frame: RED, surround: 20, sill: 1, lintel: 1, bars: [0.25, 0.62] }); });
add('stoneShut', (b) => { b.base('ashlar'); b.window(176, 122, 160, 280, { frame: WHITE, surround: 14, sill: 1, bars: [0.25, 0.62], curtain: 1 }); b.shutters(162, 122, 188, 280, 76, RED); });
add('stoneDoor', (b) => { b.base('ashlar'); b.window(172, 96, 168, 416, { frame: RED, surround: 20, lintel: 1, bars: [0.2, 0.6], curtain: 1 }); });
add('stonePair', (b) => { b.base('ashlar'); for (const x of [104, 274]) b.window(x, 130, 134, 272, { frame: '#5b4636', surround: 15, sill: 1, bars: [0.25, 0.62], curtain: x > 200 ? 0 : 2 }); });
add('stoneArch', (b) => { b.base('ashlar'); b.window(158, 92, 196, 330, { arch: 1, frame: '#5b4636', surround: 24, sill: 1, bars: [0.3, 0.65] }); });
add('stoneGrid', (b) => { b.base('ashlar'); b.window(116, 140, 280, 236, { frame: '#4c443b', deep: 0.05, sill: 1, bars: [], glass: '#64686a' }); b.rect(40, 0, 26, S, { c: '#f2ede4', t: 1, h: 0.98 }); b.rect(S - 66, 0, 26, S, { c: '#f2ede4', t: 1, h: 0.98 }); });
add('stoneAttic', (b) => { b.base('ashlar'); b.rect(0, 440, S, 22, { c: '#faf6ee', t: 1, h: 0.99 }); b.grad(0, 462, S, 20, 'rgba(40,30,20,.4)', 'rgba(40,30,20,0)'); for (const x of [92, 214, 336]) b.window(x, 150, 84, 190, { arch: 1, nx: 1, frame: RED, surround: 12, sill: 1, bars: [0.4] }); });
add('stoneShop', (b) => { b.base('rustic'); b.window(70, 96, 372, 416, { frame: DARK, deep: 0.1, nx: 3, bars: [0.18], surround: 16, fw: 7 }); });
add('stoneEntry', (b) => { b.base('rustic'); b.window(150, 90, 212, 422, { arch: 1, frame: '#3d2c22', deep: 0.1, bars: [0.3], surround: 26, fw: 14 }); b.rect(168, 330, 176, 182, { c: '#4a3426', r: 0.6, h: 0.17 }); });
add('ottoTriple', (b) => { b.base('plaster'); for (const x of [40, 192, 344]) { b.window(x, 110, 128, x === 192 ? 402 : 290, { arch: 1, pointed: true, nx: 2, frame: '#efe9dc', surround: 12, bars: [0.33, 0.66], fw: 7, sill: x === 192 ? 0 : 1 }); } for (const x of [174, 326]) b.rect(x, 200, 12, 200, { c: '#f7f2e8', r: 0.6, h: 1 }); });
add('ottoWin', (b) => { b.base('plaster'); b.window(184, 120, 144, 280, { frame: WHITE, surround: 12, sill: 1, bars: [0.33, 0.66], fw: 8 }); b.shutters(172, 120, 168, 280, 72, GREEN); });
add('ottoDoor', (b) => { b.base('ashlar'); b.window(166, 100, 180, 412, { arch: 1, frame: '#4a5a4c', surround: 24, bars: [0.3], nx: 2, fw: 12 }); b.rect(178, 300, 156, 212, { c: '#4d6152', r: 0.6, h: 0.44 }); });
add('slide', (b) => { b.base('plaster'); b.window(56, 84, 400, 428, { frame: ALU, nx: 3, bars: [], curtain: 1, fw: 8 }); });
add('slideBlind', (b) => { b.base('plaster'); b.window(56, 84, 400, 428, { frame: ALU, nx: 2, bars: [], blind: 0.55, fw: 8 }); });
add('slideCurt', (b) => { b.base('plaster'); b.window(56, 84, 236, 428, { frame: WHITE, nx: 2, bars: [], curtain: 2, fw: 8 }); b.window(356, 180, 90, 130, { frame: ALU, nx: 1, bars: [], sill: 1 }); });
add('flatWin', (b) => { b.base('plaster'); b.window(136, 156, 240, 210, { frame: ALU, nx: 2, bars: [], sill: 1, curtain: 1, fw: 8 }); });
add('flatBlind', (b) => { b.base('plaster'); b.window(136, 156, 240, 210, { frame: ALU, nx: 2, bars: [], sill: 1, blind: 0.6, fw: 8 }); });
add('gate', (b) => { b.base('concrete'); b.rect(50, 90, 412, 422, { c: '#6d716f', r: 0.55, h: 0.5 }); for (let y = 130; y < S; y += 12) { b.rect(50, y, 412, 7, { c: '#8b908d', r: 0.45, h: 0.55 }); } b.rect(50, 90, 412, 40, { c: '#5a5d5c', r: 0.6, h: 0.8 }); b.grad(50, 90, 412, 90, 'rgba(8,8,10,.6)', 'rgba(8,8,10,0)'); });
add('flatShop', (b) => { b.base('concrete'); b.window(40, 80, 432, 432, { frame: ALU, deep: 0.15, nx: 3, bars: [0.2], fw: 8 }); });
add('flatEntry', (b) => { b.base('panel'); b.window(140, 110, 232, 402, { frame: '#2e2f31', deep: 0.05, nx: 2, bars: [0.18], fw: 10 }); });
add('modBig', (b) => { b.base('panel'); b.window(34, 60, 444, 452, { frame: '#4a4d50', nx: 3, bars: [], curtain: 1, fw: 7 }); });
add('modWin', (b) => { b.base('panel'); b.window(150, 90, 212, 330, { frame: '#4a4d50', nx: 2, bars: [], fw: 7 }); });
add('modSlot', (b) => { b.base('panel'); b.window(90, 60, 120, 452, { frame: '#4a4d50', nx: 1, bars: [0.75], fw: 7 }); b.rect(240, 60, 190, 452, { c: '#8d7a62', r: 0.6, h: 0.75 }); for (let y = 66; y < S; y += 14) b.rect(240, y, 190, 5, { c: '#5a4c3b', r: 0.7, h: 0.6 }); });
add('modShop', (b) => { b.base('panel'); b.window(16, 70, 480, 442, { frame: '#2f3133', deep: 0.05, nx: 3, bars: [0.16], fw: 6 }); });
const curtainWall = (top) => (b) => { b.rect(0, 0, S, S, { c: '#5d7280', r: 0.05, h: 0.8 }); b.rect(0, S - 104, S, 104, { c: '#48565e', r: 0.2, h: 0.8 }); if (top) for (let k = 0; k < S; k += 9) if (k < 170 || k > 344) b.rect(k, 0, 9, 408, { c: css(100 + 14 * Math.sin(k)), r: 0.25, h: 0.8 }); for (const x of [0, 170, 341, S - 6]) b.rect(x, 0, 7, S, { c: '#8d9498', r: 0.35, h: 1 }); for (const y of [0, S - 107]) b.rect(0, y, S, 8, { c: '#8d9498', r: 0.35, h: 0.97 }); };
add('glassA', curtainWall(0)); add('glassB', curtainWall(1));
add('stoneClosed', (b) => { b.base('ashlar'); b.rect(166, 112, 180, 290, { c: '#dccdaf', t: 0.45, h: 0.97 }); b.rect(176, 122, 160, 280, { c: RED, r: 0.6, h: 0.7 }); b.rect(254, 122, 4, 280, { c: '#22120c', r: 0.7, h: 0.6 }); for (let y = 134; y < 394; y += 10) for (const x of [184, 264]) b.rect(x, y, 64, 4, { c: '#3a1d15', r: 0.7, h: 0.64 }); b.rect(160, 402, 192, 15, { c: '#f7f4ee', t: 1, h: 1 }); b.grad(176, 122, 160, 30, 'rgba(8,8,10,.5)', 'rgba(8,8,10,0)'); });
add('ottoClosed', (b) => { b.base('plaster'); b.rect(174, 110, 164, 290, { c: '#dccdaf', t: 0.45, h: 0.97 }); b.rect(184, 120, 144, 280, { c: GREEN, r: 0.6, h: 0.7 }); b.rect(254, 120, 4, 280, { c: '#1a241c', r: 0.7, h: 0.6 }); for (let y = 132; y < 392; y += 10) for (const x of [190, 262]) b.rect(x, y, 60, 4, { c: '#26352a', r: 0.7, h: 0.64 }); b.rect(168, 400, 176, 15, { c: '#f7f4ee', t: 1, h: 1 }); });
add('lattice', (b) => { b.base('panel'); b.window(30, 30, 452, 482, { frame: '#3c3a34', deep: 0.05, nx: 3, bars: [], fw: 7, curtain: 1 }); for (const [x, y, w, h] of [[0, 0, 200, 250], [262, 256, 250, 256]]) { b.rect(x + 14, y + 10, w - 20, h - 16, { c: '#9fb0a8', r: 0.4, h: 0.98 }); b.rect(x + 28, y + 24, w - 48, h - 44, { c: '#76888a', r: 0.05, h: 0.9 }); b.rect(x + 14 + (w - 20) / 2 - 5, y + 10, 10, h - 16, { c: '#b9c4bd', r: 0.4, h: 0.99 }); b.rect(x + 14, y + h / 2, w - 20, 9, { c: '#b9c4bd', r: 0.4, h: 0.99 }); } b.rect(0, 250, S, 12, { c: '#fff', t: 1, h: 0.99 }); b.rect(214, 0, 34, 256, { c: '#eee', t: 1, h: 0.94 }); });
add('finWin', (b) => { b.base('plaster'); for (const x of [22, 146, 270, 394]) b.window(x + 8, 96, 84, 330, { frame: '#6d6f6f', deep: 0.02, nx: 1, bars: [0.6], fw: 6 }); for (const x of [0, 122, 246, 370, 490]) b.rect(x, 60, 22, 400, { c: '#fff', t: 1, h: 1 }); });
add('bands', (b) => { b.rect(0, 0, S, S, { c: '#76858d', r: 0.05, h: 0.5 }); for (const x of [0, 170, 341]) b.rect(x, 0, 8, S, { c: '#777d80', r: 0.4, h: 0.6 }); for (const y of [0, 34, 68, 102, 330, 364, 398]) { b.rect(0, y, S, 20, { c: '#c3c8c9', r: 0.42, h: 1 }); b.grad(0, y + 20, S, 14, 'rgba(10,12,14,.6)', 'rgba(10,12,14,0)'); } b.rect(0, 432, S, 80, { c: '#a4abad', r: 0.5, h: 0.75 }); });
add('ribbon', (b) => { b.rect(0, 0, S, S, { c: '#5f6f78', r: 0.05, h: 0.6 }); b.grad(0, 0, S, 90, 'rgba(8,8,12,.6)', 'rgba(8,8,12,0)'); for (const x of [0, 128, 256, 384]) b.rect(x, 0, 6, S, { c: '#3a4146', r: 0.4, h: 0.72 }); b.rect(0, 318, S, 194, { c: '#eceae4', t: 1, h: 0.9 }); });
add('clearWin', (b) => { b.rect(0, 0, S, S, { c: '#74787a', r: 0.05, h: 0.8 }); for (const x0 of [0, 400]) for (let x = x0; x < x0 + 112; x += 9) b.rect(x, 0, 9, S, { c: css(140 + 26 * Math.sin(x * 0.7) + rnd() * 10), r: 0.3, h: 0.8 }); b.grad(0, 0, S, 110, 'rgba(8,8,12,.6)', 'rgba(8,8,12,0)'); });
add('ruin', (b) => { b.base('ashlar'); b.window(160, 110, 192, 290, { deep: 0.02, nx: 1, bars: [], fw: 1, glass: '#23201d', frame: '#57503f', surround: 12 }); b.rect(168, 116, 176, 276, { c: '#1d1b19', r: 0.95, h: 0.02 }); for (let k = 0; k < 46; k++) { const x = rnd() * S, y = rnd() * S, r = 2 + rnd() * rnd() * 17; b.shape((c) => c.arc(x, y, r, 0, 7), { c: '#8d877c', t: 0.6, h: 0.8 }); } for (let k = 0; k < 9; k++) b.grad(rnd() * S, 380, 20 + rnd() * 40, 130, 'rgba(30,26,20,.4)', 'rgba(30,26,20,0)'); });
add('worship', (b) => { b.base('ashlar'); b.window(166, 60, 180, 400, { arch: 1, frame: '#7d7568', surround: 26, sill: 1, bars: [0.3, 0.5, 0.7], nx: 3, fw: 6 }); });
const NPOM = PAINT.length;
// --- plain, tiling surfaces ---
add('plaster', (b) => b.base('plaster')); add('ashlar', (b) => b.base('ashlar')); add('rustic', (b) => b.base('rustic')); add('concrete', (b) => b.base('concrete')); add('panel', (b) => b.base('panel'));
add('roof', (b) => { b.rect(0, 0, S, S, { c: '#cfcac0', t: 1, r: 0.95 }); for (let k = 0; k < 5000; k++) b.shade((x) => x.rect(rnd() * S, rnd() * S, 2, 2), rnd() > 0.5 ? 'rgba(255,255,255,.25)' : 'rgba(40,36,30,.22)'); for (const q of [0, 256]) b.rect(q, 0, 5, S, { c: '#8f8a80', t: 1, r: 0.9, h: 0.93 }); });
add('tiles', (b) => { b.rect(0, 0, S, S, { c: '#777', t: 1, r: 0.9, h: 0.6 }); for (let q = 0; q < 8; q++) for (let k = 0; k < 12; k++) { const x = k * S / 12, y = q * 64, v = 185 + rnd() * 70; for (let j = 0; j < 8; j++) { const e = Math.sin((j + 0.5) / 8 * Math.PI); b.rect(x + 2 + j * 4.9, y, 5, 60, { c: css(v * (0.55 + 0.45 * e)), t: 1, r: 0.82, h: 0.6 + 0.35 * e }); } b.grad(x, y, 43, 14, 'rgba(20,8,4,.55)', 'rgba(20,8,4,0)'); } });
add('ac', (b) => { b.rect(0, 0, S, S, { c: '#d5d3cb', r: 0.5 }); b.shape((c) => c.arc(200, 256, 170, 0, 7), { c: '#33363a', r: 0.6, h: 0.6 }); for (let r = 30; r < 170; r += 24) for (const x of [b.a]) { x.strokeStyle = '#a8a69f'; x.lineWidth = 5; x.beginPath(); x.arc(200, 256, r, 0, 7); x.stroke(); } b.rect(410, 60, 60, 390, { c: '#b3b1a9', r: 0.5 }); });
add('fabric', (b) => { for (let k = 0; k < S; k += 32) b.rect(k, 0, 32, S, { c: k % 64 ? '#e9e4d8' : '#cfcfcf', t: k % 64 ? 0 : 1, r: 0.95, h: 0.86 + 0.08 * Math.sin(k) }); });
add('metal', (b) => b.rect(0, 0, S, S, { c: '#eee', t: 1, r: 0.4 }));
add('pane', (b) => { b.rect(0, 0, S, S, { c: '#87918e', r: 0.3 }); b.rect(0, 0, S, 14, { c: '#b9bdbf', r: 0.3 }); b.rect(0, 0, 8, S, { c: '#b9bdbf', r: 0.3 }); });
add('net', (b) => { b.rect(0, 0, S, S, { c: '#3f7a5c', r: 0.95 }); for (let k = 0; k < S; k += 64) { b.grad(k, 0, 64, S, 'rgba(0,20,10,.4)', 'rgba(255,255,255,.08)', true); } for (const y of [0, 256]) b.rect(0, y, S, 9, { c: '#8e9396', r: 0.5, h: 1 }); });
// --- rooms behind glass: back walls, then cut-outs that stand in the middle of the room (tint channel = solid) ---
const pick = (a) => a[rnd() * a.length | 0], JARS = ['#7a4b2a', '#3f5a3a', '#9a7b3e', '#5d2a24', '#c9bfa6', '#38464d'], CLOTH = ['#2b2f38', '#8b8478', '#6e3b34', '#c8bfae', '#4b5a50', '#a07c55', '#3d4c66'];
const wallOf = (b, c, floor = '#3a3029') => { b.rect(0, 0, S, S, { c, r: 0.9 }); b.grad(0, 0, S, 150, 'rgba(255,238,205,.22)', 'rgba(255,238,205,0)'); b.rect(0, 470, S, 42, { c: floor, r: 0.8 }); b.rect(0, 462, S, 8, { c: 'rgba(0,0,0,.35)', r: 0.8 }); };
const shelf = (b, x, y, w, item) => { b.grad(x, y - 62, w, 62, 'rgba(0,0,0,.42)', 'rgba(0,0,0,.16)'); for (let q = x + 5; q < x + w - 14;) q += item(q, y); b.rect(x, y, w, 7, { c: '#7d6143', r: 0.7 }); b.rect(x, y + 7, w, 4, { c: 'rgba(0,0,0,.4)', r: 0.7 }); };
const bottle = (b) => (x, y) => { const h = 24 + rnd() * 12, c = pick(JARS); b.rect(x, y - h, 9, h, { c, r: 0.4 }); b.rect(x + 3, y - h - 12, 3, 12, { c, r: 0.4 }); b.rect(x + 1, y - h * 0.65, 7, h * 0.3, { c: '#d8cfb8', r: 0.6 }); return 12 + rnd() * 5; };
const box = (b) => (x, y) => { const w = 16 + rnd() * 34, h = 18 + rnd() * 36; b.rect(x, y - h, w, h, { c: pick(['#8a8375', '#b7a98c', '#5e6a6e', '#7a5240', '#cfc8b8', '#4a4f45']), r: 0.6 }); return w + 4 + rnd() * 8; };
const loaf = (b) => (x, y) => { const w = 24 + rnd() * 22; b.shape((c) => c.ellipse(x + w / 2, y - 9, w / 2, 10 + rnd() * 5, 0, 0, 7), { c: pick(['#a8713a', '#8c5528', '#c08d4e', '#96662f']), r: 0.8 }); b.shape((c) => c.ellipse(x + w / 2, y - 14, w / 3, 3, 0, 0, 7), { c: '#d3a868', r: 0.8 }); return w + 2; };
const board = (b, x, y, w, h) => { b.rect(x - 6, y - 6, w + 12, h + 12, { c: '#6b4c30', r: 0.6 }); b.rect(x, y, w, h, { c: '#1d211f', r: 0.8 }); b.rect(x + w * 0.3, y + 10, w * 0.4, 7, { c: '#d9cfae', r: 0.8 }); for (const q of [0.06, 0.54]) for (let k = 0; k < Math.floor(h / 13) - 2; k++) { b.rect(x + w * q, y + 26 + k * 13, w * (0.16 + rnd() * 0.12), 4, { c: '#bcb8aa', r: 0.8 }); b.rect(x + w * (q + 0.33), y + 26 + k * 13, w * 0.06, 4, { c: '#cda85e', r: 0.8 }); } };
const frameOf = (b, x, y, w, h) => { b.rect(x, y, w, h, { c: '#2c241c', r: 0.5 }); b.rect(x + 6, y + 6, w - 12, h - 12, { c: '#cfc6b3', r: 0.6 }); b.rect(x + 14, y + 14, w - 28, h - 28, { c: pick(CLOTH), r: 0.6 }); };
const counter = (b, y, c) => { b.rect(0, y, S, 470 - y, { c, r: 0.6 }); b.rect(0, y - 10, S, 12, { c: '#c9c0ae', r: 0.3 }); for (let x = 0; x < S; x += 64) b.rect(x, y + 8, 4, 460 - y, { c: 'rgba(0,0,0,.3)', r: 0.6 }); };
const FOOD0 = PAINT.length; // order matters: the shader picks rooms by number
add('room_cafe', (b) => { wallOf(b, '#8d7f6a'); for (let y = 200; y < 340; y += 17) for (let x = (y / 17 % 2) * 17 - 17; x < S; x += 34) b.rect(x, y, 32, 15, { c: css(196 + rnd() * 26), r: 0.35 }); board(b, 40, 62, 190, 118); board(b, 262, 62, 190, 118); shelf(b, 20, 262, 210, bottle(b)); b.rect(310, 268, 110, 70, { c: '#9b9d9b', r: 0.3 }); b.rect(322, 282, 86, 20, { c: '#2a2b2c', r: 0.4 }); for (const x of [336, 384]) b.rect(x, 306, 8, 18, { c: '#2a2b2c', r: 0.4 }); counter(b, 345, '#5b412c'); });
add('room_rest', (b) => { wallOf(b, '#6b3f33'); b.rect(0, 320, S, 150, { c: '#4d3222', r: 0.6 }); for (let x = 0; x < S; x += 73) b.rect(x + 8, 334, 57, 122, { c: '#5a3c29', r: 0.6 }); b.rect(0, 312, S, 9, { c: '#7d5a3b', r: 0.5 }); for (const [x, y, w, h] of [[34, 120, 92, 120], [150, 150, 70, 78], [390, 116, 88, 126]]) frameOf(b, x, y, w, h); shelf(b, 244, 180, 122, bottle(b)); shelf(b, 244, 250, 122, bottle(b)); for (const x of [137, 380]) b.shape((c) => c.arc(x, 105, 11, 0, 7), { c: '#ffe3ac', r: 0.5 }); });
add('room_bake', (b) => { wallOf(b, '#a39a86'); board(b, 176, 56, 160, 84); for (const y of [214, 276, 338]) { shelf(b, 16, y, 226, loaf(b)); shelf(b, 268, y, 226, loaf(b)); for (let x = 30; x < 480; x += 58) b.rect(x, y + 1, 22, 9, { c: '#eee8d8', r: 0.6 }); } counter(b, 372, '#8c8474'); });
add('room_deli', (b) => { wallOf(b, '#93a08c'); board(b, 150, 58, 212, 96); shelf(b, 16, 236, 226, (x, y) => { const c = pick(['#b6452f', '#d8a03c', '#6e8f3a', '#c9c2a4', '#8a5a8a']); b.rect(x, y - 30, 22, 30, { c, r: 0.4 }); b.rect(x, y - 36, 22, 6, { c: '#d9d5c8', r: 0.4 }); return 27; }); shelf(b, 268, 236, 226, bottle(b)); for (let r = 0; r < 2; r++) for (let k = 0; k < 7; k++) { const x = 14 + k * 70, y = 276 + r * 46, c = pick(['#5f8a35', '#b03a2a', '#d58a2c', '#d9c34a', '#7a9a48', '#8c3f5a']); b.rect(x, y, 64, 40, { c: '#8a6a45', r: 0.8 }); for (let j = 0; j < 16; j++) b.shape((q) => q.arc(x + 7 + rnd() * 50, y + 6 + rnd() * 24, 5 + rnd() * 3, 0, 7), { c, r: 0.6 }); } counter(b, 380, '#dcd8cc'); });
const STYLE0 = PAINT.length;
add('room_rail', (b) => { wallOf(b, '#a39d92'); b.rect(24, 76, 464, 44, { c: '#8b8579', r: 0.8 }); for (const x0 of [30, 280]) { b.rect(x0, 158, 200, 5, { c: '#3a3a3c', r: 0.3 }); for (let x = x0 + 6; x < x0 + 186; x += 12) { const c = pick(CLOTH), h = 90 + rnd() * 50; b.shape((q) => { q.moveTo(x + 5, 163); q.lineTo(x + 13, 178); q.lineTo(x + 13, 178 + h); q.lineTo(x - 2, 178 + h); q.lineTo(x - 2, 178); }, { c, r: 0.95 }); b.rect(x + 9, 180, 3, h - 6, { c: 'rgba(0,0,0,.3)', r: 0.9 }); } } for (const x of [30, 280]) shelf(b, x, 380, 200, (q, y) => { const n = 2 + rnd() * 4 | 0; for (let k = 0; k < n; k++) b.rect(q, y - 9 - k * 9, 34, 8, { c: pick(CLOTH), r: 0.95 }); return 42; }); b.rect(242, 170, 28, 262, { c: '#c9cfcd', r: 0.4 }); });
add('room_bags', (b) => { wallOf(b, '#7f776c'); for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) { const X = 26 + x * 118, Y = 100 + y * 112; b.rect(X, Y, 104, 94, { c: '#4b443c', r: 0.7 }); b.grad(X, Y, 104, 50, 'rgba(255,228,180,.5)', 'rgba(255,228,180,0)'); const c = pick(CLOTH); if (rnd() < 0.6) { b.rect(X + 30, Y + 50, 46, 38, { c, r: 0.5 }); b.shape((q) => { q.arc(X + 53, Y + 50, 15, Math.PI, 0); q.arc(X + 53, Y + 50, 11, 0, Math.PI, true); }, { c, r: 0.5 }); } else for (const k of [20, 58]) b.shape((q) => { q.moveTo(X + k, Y + 88); q.lineTo(X + k, Y + 66); q.lineTo(X + k + 12, Y + 66); q.lineTo(X + k + 30, Y + 80); q.lineTo(X + k + 30, Y + 88); }, { c, r: 0.5 }); } });
const SHOP0 = PAINT.length;
add('room_goods', (b) => { wallOf(b, '#968f80'); for (const y of [160, 232, 304, 376, 446]) { shelf(b, 14, y, 232, box(b)); shelf(b, 266, y, 232, box(b)); } });
add('room_books', (b) => { wallOf(b, '#6e5b45'); for (const y of [150, 214, 278, 342, 406]) for (const x of [18, 184, 350]) shelf(b, x, y, 146, (q, Y) => { const h = 34 + rnd() * 18, w = 5 + rnd() * 8; b.rect(q, Y - h, w, h, { c: pick(['#5d2f28', '#34495a', '#8d8166', '#3f5140', '#a59878', '#4a3a52']), r: 0.8 }); return w + 1; }); });
add('room_wares', (b) => { wallOf(b, '#b0a896'); for (const [x, y, w, h] of [[24, 110, 96, 76], [136, 96, 70, 104], [224, 120, 110, 84], [352, 92, 62, 82], [430, 118, 62, 92], [40, 208, 66, 62], [352, 196, 70, 60]]) frameOf(b, x, y, w, h); b.rect(20, 380, 210, 82, { c: '#5f4632', r: 0.6 }); for (const x of [24, 94, 164]) { b.rect(x + 4, 390, 60, 62, { c: '#73563d', r: 0.6 }); b.rect(x + 30, 416, 8, 6, { c: '#c0a66c', r: 0.4 }); } shelf(b, 20, 380, 210, box(b)); b.rect(290, 330, 190, 60, { c: '#6b6f62', r: 0.95 }); b.rect(282, 386, 206, 44, { c: '#7b8070', r: 0.95 }); b.rect(282, 430, 206, 26, { c: '#50544a', r: 0.95 }); });
const DESK0 = PAINT.length;
add('room_desk', (b) => { wallOf(b, '#a3a7a4', '#4c4f50'); b.rect(150, 90, 212, 62, { c: '#2f4a58', r: 0.5 }); b.rect(176, 112, 160, 16, { c: '#dfe3e0', r: 0.5 }); frameOf(b, 34, 180, 80, 110); b.rect(396, 170, 90, 300, { c: '#6f6455', r: 0.6 }); b.rect(408, 184, 66, 270, { c: '#83775f', r: 0.6 }); });
const HOME0 = PAINT.length;
add('room_home', (b) => { wallOf(b, '#9d927f'); frameOf(b, 60, 170, 110, 90); b.rect(330, 150, 110, 320, { c: '#6a5642', r: 0.6 }); b.rect(342, 164, 86, 300, { c: '#7a654e', r: 0.6 }); b.rect(40, 360, 200, 90, { c: '#55584f', r: 0.9 }); });
add('room_empty', (b) => { wallOf(b, '#8d8a83', '#55534e'); b.rect(200, 180, 120, 290, { c: '#3c3a37', r: 0.8 }); b.rect(380, 330, 90, 140, { c: '#80705a', r: 0.8 }); });
const CUT0 = PAINT.length, cut = (name, fn) => add(name, (b) => { b.rect(0, 0, S, S, { c: '#40382f', t: 0, r: 0.8 }); fn(b, (x, y, w, h, c) => b.rect(x, y, w, h, { c, t: 1, r: 0.6 })); });
cut('cut_cafe', (b, q) => { for (const x of [90, 250, 410]) { q(x, 0, 3, 128, '#1c1b1a'); b.shape((c) => { c.moveTo(x - 6, 126); c.lineTo(x + 9, 126); c.lineTo(x + 24, 156); c.lineTo(x - 21, 156); }, { c: '#35302a', t: 1, r: 0.5 }); q(x - 15, 156, 33, 7, '#ffe6b4'); } for (const x of [70, 330]) { q(x, 398, 108, 8, '#8a6440'); q(x + 50, 406, 7, 92, '#26241f'); q(x + 30, 496, 48, 6, '#26241f'); for (const k of [-36, 122]) { q(x + k, 372, 6, 126, '#4b3524'); q(x + k + (k < 0 ? 0 : -26), 438, 32, 7, '#4b3524'); q(x + k + (k < 0 ? 26 : -26), 444, 6, 56, '#4b3524'); } q(x + 24, 384, 12, 14, '#e5dfd0'); q(x + 66, 378, 7, 20, '#6f7f5a'); } });
cut('cut_case', (b, q) => { for (const x of [130, 370]) { q(x, 0, 3, 120, '#1c1b1a'); b.shape((c) => c.arc(x + 1, 134, 17, 0, 7), { c: '#ffe2a8', t: 1, r: 0.5 }); } q(150, 350, 330, 150, '#5d4632'); q(150, 338, 330, 12, '#cfc6b2'); q(158, 366, 314, 74, '#d9bd84'); for (const y of [388, 414, 440]) { for (let x = 166; x < 460; x += 27) b.shape((c) => c.ellipse(x + 10, y - 7, 11, 7, 0, 0, 7), { c: pick(['#a8713a', '#7a3f2a', '#d8c7a0', '#8f9a56', '#c9843e']), t: 1, r: 0.6 }); q(158, y, 314, 3, '#e8e4d8'); } q(400, 300, 46, 38, '#2b2c2d'); });
cut('cut_dolls', (b, q) => { for (const x of [84, 196, 430]) { const c = pick(CLOTH), d = pick(CLOTH); b.shape((k) => k.ellipse(x, 268, 11, 15, 0, 0, 7), { c: '#c9bda8', t: 1, r: 0.5 }); q(x - 4, 280, 8, 12, '#c9bda8'); b.shape((k) => { k.moveTo(x - 23, 292); k.lineTo(x + 23, 292); k.lineTo(x + 27, 362); k.lineTo(x + 19, 364); k.lineTo(x + 14, 318); k.lineTo(x + 16, 372); k.lineTo(x - 16, 372); k.lineTo(x - 14, 318); k.lineTo(x - 19, 364); k.lineTo(x - 27, 362); }, { c, t: 1, r: 0.95 }); if (rnd() < 0.5) b.shape((k) => { k.moveTo(x - 16, 372); k.lineTo(x + 16, 372); k.lineTo(x + 29, 446); k.lineTo(x - 29, 446); }, { c, t: 1, r: 0.95 }); else { q(x - 15, 372, 13, 112, d); q(x + 2, 372, 13, 112, d); } q(x - 2, 446, 4, 50, '#6a6a68'); q(x - 34, 492, 68, 20, '#d8d2c6'); } });
cut('cut_table', (b, q) => { q(40, 430, 170, 10, '#7d6143'); q(50, 440, 10, 62, '#5c462f'); q(190, 440, 10, 62, '#5c462f'); for (let x = 50; x < 190; x += 32) { const h = 20 + rnd() * 34; q(x, 430 - h, 24, h, pick(['#8a8375', '#b7a98c', '#5e6a6e', '#7a5240'])); } q(300, 350, 170, 152, '#665540'); q(292, 340, 186, 12, '#b9ad97'); q(400, 306, 50, 34, '#26282a'); });
cut('cut_desk', (b, q) => { q(60, 392, 210, 10, '#c4beb0'); q(68, 402, 194, 96, '#8b8a84'); q(150, 344, 62, 42, '#1f2224'); q(176, 386, 10, 8, '#1f2224'); q(350, 400, 60, 100, '#3f4548'); q(350, 346, 60, 56, '#4a5256'); b.shape((c) => { for (let k = 0; k < 9; k++) c.ellipse(465 + Math.cos(k) * 18, 380 + Math.sin(k * 2.3) * 34, 14, 26, k, 0, 7); }, { c: '#3f5a35', t: 1, r: 0.8 }); q(450, 440, 30, 60, '#cfc8ba'); });
add('case', (b) => { b.rect(0, 0, S, S, { c: '#6b503a', r: 0.6 }); b.rect(0, 0, S, 24, { c: '#d3cab8', r: 0.3 }); b.rect(16, 44, 480, 250, { c: '#b89a68', r: 0.4 }); for (const y of [126, 208, 290]) { for (let x = 30; x < 470; x += 34) b.shape((c) => c.ellipse(x + 14, y - 16, 15, 14, 0, 0, 7), { c: pick(['#a8713a', '#7a3f2a', '#d8c7a0', '#8f9a56', '#c9843e']), r: 0.6 }); b.rect(16, y, 480, 7, { c: '#e8e4d8', r: 0.3 }); } });
add('lamp', (b) => b.rect(0, 0, S, S, { c: '#ffedc8', r: 0.6 }));
// --- see-through ironwork: height below half is a hole ---
const RAIL = PAINT.length;
const bars = (ornate) => (b) => { const o = { c: '#26262a', r: 0.5, h: 1 }; b.rect(0, 0, S, S, { ...o, h: 0 }); for (const y of [0, 482]) b.rect(0, y, S, 28, o); const n = ornate ? 10 : 14; for (let k = 0; k < n; k++) b.rect((k + 0.5) * S / n - 5, 0, 10, S, o);
  if (ornate) for (let k = 0; k < 5; k++) { const x = (k + 0.5) * S / 5; for (const y of [130, 380]) b.shape((c) => { c.arc(x, y, 46, 0, 7); c.arc(x, y, 34, 0, 7, true); }, o); b.rect(0, 246, S, 14, o); } };
add('ironOrnate', bars(1)); add('ironPlain', bars(0));
// --- the Gulf: only painted when another city than Beirut is played, behind all the others, so that nothing of Beirut's changes ---
// First bays with real depth, whose wall takes the house's colour; then curtain walls, where the colour tints the glass. One quad may span any number of bays and floors.
const G0 = PAINT.length, BRONZE = '#4b3d30', MULL = '#9ba2a5';
const GULF = {
  gfPunch: (b) => { b.base('plaster'); for (const x of [64, 296]) b.window(x, 120, 152, 236, { frame: BRONZE, nx: 1, bars: [0.3], sill: 1, fw: 8, curtain: x > 200 ? 1 : 0, deep: 0.45 }); b.rect(0, 0, S, 10, { c: '#cfcac0', t: 1, h: 0.86 }); }, // apartment block: two windows a bay
  gfBalc: (b) => { b.base('plaster'); b.window(36, 56, 440, 456, { frame: BRONZE, nx: 3, bars: [], deep: 0.05, curtain: 1, fw: 8 }); b.rect(36, 366, 440, 130, { c: '#8fa3a1', r: 0.13, h: 0.86 }); b.rect(36, 360, 440, 9, { c: '#c9ccca', r: 0.3, h: 0.92 }); for (const x of [36, 180, 326, 468]) b.rect(x, 360, 7, 150, { c: '#b9bdbb', r: 0.3, h: 0.92 }); b.rect(0, 492, S, 20, { c: '#f4f1ea', t: 1, h: 1 }); }, // recessed balcony with a glass balustrade
  gfDeep: (b) => { b.base('concrete'); for (const x of [38, 166, 294, 422]) { b.window(x, 60, 62, 300, { frame: '#5b5a55', deep: 0.05, nx: 1, bars: [0.35], fw: 6 }); b.rect(x, 360, 62, 152, { c: '#bdb6a8', t: 1, h: 0.45 }); b.rect(x, 0, 62, 60, { c: '#aaa396', t: 1, h: 0.45 }); b.grad(x, 0, 62, 60, 'rgba(20,16,10,.35)', 'rgba(20,16,10,.1)'); b.grad(x, 60, 24, 452, 'rgba(20,16,10,.35)', 'rgba(20,16,10,0)', true); } }, // the deep upright fins of the 1970s
  gfArch: (b) => { b.base('concrete'); b.window(66, 40, 380, 472, { arch: 1, frame: '#c9c0ad', deep: 0.06, nx: 3, bars: [0.42, 0.74], fw: 9 }); b.rect(66, 400, 380, 112, { c: '#ddd6c7', t: 1, h: 0.4 }); }, // a round arch before each window, one of the period's favourites
  gfSmall: (b) => { b.base('plaster'); b.window(176, 150, 160, 176, { frame: '#b9b4a8', nx: 2, bars: [], deep: 0.55, fw: 9, curtain: 1 }); for (let x = 184; x < 336; x += 19) b.rect(x, 150, 4, 176, { c: '#55504a', r: 0.5, h: 0.86 }); for (const y of [196, 258]) b.rect(176, y, 160, 4, { c: '#55504a', r: 0.5, h: 0.86 }); b.rect(166, 140, 180, 9, { c: '#f3eee3', t: 1, h: 0.97 }); }, // small barred window of a low house
  gfScreen: (b) => { b.base('plaster'); b.rect(40, 40, 432, 432, { c: '#f1ece1', t: 0.7, h: 0.98 }); b.rect(56, 56, 400, 400, { c: '#4d443a', r: 0.9, h: 0.5 }); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const X = 81 + x * 50, Y = 81 + y * 50; for (const k of [0, Math.PI / 4]) b.shape((c) => { for (let q = 0; q < 4; q++) c.lineTo(X + Math.cos(q * Math.PI / 2 + k) * 26, Y + Math.sin(q * Math.PI / 2 + k) * 26); c.closePath(); for (let q = 3; q >= 0; q--) c.lineTo(X + Math.cos(q * Math.PI / 2 + k) * 19, Y + Math.sin(q * Math.PI / 2 + k) * 19); c.closePath(); }, { c: '#e6dfd0', t: 0.8, h: 0.95 }); } }, // pierced screen of eight-pointed stars
  gfPlant: (b) => { b.rect(0, 0, S, S, { c: '#8d8c88', t: 1, r: 0.6, h: 0.5 }); for (let y = 0; y < S; y += 32) { b.rect(0, y, S, 18, { c: '#cfcdc7', t: 1, r: 0.55, h: 0.9 }); b.grad(0, y + 18, S, 14, 'rgba(8,8,10,.75)', 'rgba(8,8,10,.3)'); } for (const x of [0, 256]) b.rect(x, 0, 10, S, { c: '#d9d7d1', t: 1, r: 0.5, h: 1 }); }, // louvres before the machines of a tower
  gfGate: (b) => { b.base('plaster'); b.rect(104, 92, 304, 420, { c: '#efe8da', t: 0.7, h: 0.98 }); b.rect(120, 112, 272, 400, { c: '#6d5138', r: 0.45, h: 0.72 }); for (const x of [128, 262]) for (const [y, h] of [[124, 120], [256, 120], [388, 112]]) { b.rect(x, y, 122, h, { c: '#83643f', r: 0.4, h: 0.8 }); b.rect(x + 14, y + 14, 94, h - 28, { c: '#6a4d30', r: 0.45, h: 0.72 }); } b.rect(253, 112, 6, 400, { c: '#2c2118', r: 0.6, h: 0.6 }); b.rect(244, 300, 8, 34, { c: '#c9ab62', r: 0.25, h: 0.88 }); b.grad(120, 112, 272, 40, 'rgba(8,8,10,.5)', 'rgba(8,8,10,0)'); }, // double door of a house, sheet iron with panels
  gfWind: (b) => { b.base('plaster'); for (const x of [40, 160, 280, 400]) { b.rect(x, 30, 72, 452, { c: '#4a3f33', r: 0.95, h: 0.05 }); b.grad(x, 30, 72, 200, 'rgba(10,8,5,.8)', 'rgba(10,8,5,.2)'); } b.rect(0, 240, S, 14, { c: '#efe6d3', t: 1, h: 0.95 }); }, // open top of a wind tower
};
/** curtain walls: colour tints the glass, frames stay metal */
const pane = (b, foot = 92) => { b.rect(0, 0, S, S, { c: '#63717a', r: 0.05, h: 0.8 }); if (foot) b.rect(0, S - foot, S, foot, { c: '#56636b', r: 0.09, h: 0.8 }); }, bar = (b, x, y, w, h, c = MULL, d = 1) => b.rect(x, y, w, h, { c, r: 0.35, h: d });
const GULFGLASS = {
  gfGrid: (b) => { pane(b); for (const x of [0, 171, 341]) bar(b, x, 0, 8, S); for (const y of [0, S - 96]) bar(b, 0, y, S, 8, MULL, 0.96); },
  gfFine: (b) => { pane(b, 60); for (let x = 0; x < S; x += 128) { bar(b, x, 0, 16, S, '#a9b0b3'); b.grad(x + 16, 0, 16, S, 'rgba(8,10,14,.45)', 'rgba(8,10,14,0)', true); } bar(b, 0, S - 64, S, 6, '#7d8588', 0.9); },
  gfPlain: (b) => { pane(b, 0); for (const x of [0, 256]) bar(b, x, 0, 3, S, '#2d3438', 0.76); for (const y of [0, 330]) bar(b, 0, y, S, 3, '#2d3438', 0.76); },
  gfLine: (b) => { pane(b, 110); for (const y of [0, 24, S - 112]) { bar(b, 0, y, S, 15, '#c3c7c8'); b.grad(0, y + 15, S, 12, 'rgba(8,10,14,.5)', 'rgba(8,10,14,0)'); } bar(b, 0, 0, 4, S, '#7d8588', 0.88); },
};

// What glass shows. roomAt: the room behind a bay, found by following the view ray to walls, floor and ceiling (no triangles).
// streetAt: what the glass mirrors: a row of buildings and trees across the street, the ground, or (negative) the sky.
const glassCode = (g) => `
#define DEEPN ${DEEP}.
#define POMN ${NPOM}.
vec3 lodTex(float l, vec2 q, float lod) { return textureLod(tA, vec3(q, l), lod).rgb; }
vec3 roomAt(vec2 p, vec2 size, vec3 d, float a, bool shop, float dist) {
  float D = shop ? 3.8 : 3., H = size.y * .95, W = size.x; vec3 o = vec3(p * size, 0.);
  float tx = (d.x > 0. ? W - o.x : o.x) / max(abs(d.x), 1e-4), ty = (d.y > 0. ? max(H - o.y, .01) : o.y) / max(abs(d.y), 1e-4), tz = D / d.z, t = min(tx, min(ty, tz));
  vec3 h = o + d * t; float lod = log2(max(1., (dist + t) * .75 / W)), k = floor(fract(a * 3.7) * ${HOME0 - FOOD0 + 2}.), room = shop ? min(${FOOD0}. + k, ${HOME0 + 1}.) : ${HOME0}.;
  float kind = room < ${STYLE0}. ? mod(k, 2.) : room < ${SHOP0}. ? 2. : room < ${DESK0}. ? 3. : 4.; vec3 c;
  if (t == tz) c = lodTex(room, vec2(h.x / W, h.y / H), lod);
  else if (t == tx) c = lodTex(room, vec2(h.z / D, h.y / H), lod) * .7;
  else if (d.y < 0.) { vec2 f = floor(vec2(h.x, h.z) * 1.8); c = mix(vec3(.16, .12, .09), vec3(.24, .23, .21), fract(a * 5.)) * (.85 + .15 * mod(f.x + f.y, 2.)); }
  else { vec2 g = abs(fract(vec2(h.x / W * 3., h.z / D * 2.)) - .5); c = vec3(.34, .33, .3) + (shop ? vec3(1.3, 1.1, .8) * (1. - smoothstep(.05, .1, length(g))) : vec3(0.)); }
  c *= mix(1., shop ? .75 : .4, clamp(h.z / D, 0., 1.)); float ta = D * .42 / d.z;
  if (shop && ta < t && room < ${HOME0}.) { vec3 q = o + d * ta; vec4 m = textureLod(tA, vec3(q.x / W, q.y / H, ${CUT0}. + kind), max(0., lod - .3)); if (m.a > .5) c = m.rgb * .85; }
  return c * (shop ? 1.05 : .4);
}
${g ? 'float gFar = 0.;\n' : ''}vec3 streetAt(vec3 P, vec3 r, vec3 T, vec3 N, float dist) {
${g ? '  if (P.y > 26.) { if (r.y > -.001) return vec3(-1.); float m = P.y / -r.y; gFar = smoothstep(60., 1100., m); return vec3(.34, .32, .28) * (.7 + .6 * texture2D(tN, (P.xz + r.xz * m) * .004).r); } /* high up the glass sees over the street: the plain, which fades into the sky without a line */\n' : ''}  if (r.y < -.001 && P.y / -r.y < 13. / max(dot(r, N), .02)) { vec3 g = P + r * (P.y / -r.y); return vec3(.17, .165, .155) * (.8 + .5 * texture2D(tN, g.xz * .07).r) * (length(g.xz - P.xz) < 3. ? 1.7 : 1.); }
  float s = 13. / max(dot(r, N), .02); vec3 h = P + r * s; float x = dot(h, T), b = floor(x / 17.), n = fract(sin(b * 12.9898 + 4.1) * 4375.85), top = 11. + 12. * n;
  if (s > 220.) return vec3(-1.);
  float leaf = texture2D(tN, vec2(x * .035, h.y * .06)).r, tree = smoothstep(.52, .56, leaf + .12 - abs(h.y - 4.6) * .055); if (tree > .5) return vec3(.045, .07, .025) * (.7 + leaf);
  if (h.y > top) return vec3(-1.);
  float l = h.y < 4.2 ? ${g ? L.modShop : L.arcade}. : n < .3 ? ${g ? L.gfPunch : L.stoneShut}. : n < .55 ? ${g ? L.ribbon : L.stoneWin}. : n < .8 ? ${g ? L.gfBalc : L.slideCurt}. : ${L.modBig}.;
  vec4 f = textureLod(tA, vec3(x / 3.4, h.y < 4.2 ? h.y / 4.2 : (h.y - 4.2) / 3.4, l), log2(max(1., (dist + s) * .22)));
  return f.rgb * mix(vec3(1.), mix(${g ? 'vec3(.66, .56, .42)' : 'vec3(.62, .46, .27)'}, vec3(.6, .55, .46), fract(n * 7.)), f.a) * .62;
}`;
let mats = null; const forget = () => { if (mats) for (const t of mats.pics) t.dispose(); mats = null; }; onCity(forget);
/** The pictures of the walls are 200 MB. Elsewhere than in Beirut a computer keeps them on the graphics card only, as phones always do. A new game has a new graphics context, so the end of a game calls `facadesOver` and the next one paints them again. */
const once = (t) => { if (LITE) return handOver(t); if (here.loaded && !here.place.core) t.onUpdate = () => { t.onUpdate = null; t.image.data = null; }; return t; };
export function facadesOver() { if (!here.place.core && mats?.pics.some((t) => !t.image.data)) forget(); }
/** Shared materials: [solid, see-through ironwork]. */
export function facadeMaterials() {
  if (mats) return mats;
  // Another city than Beirut: its bays come behind Beirut's.
  const more = []; let g0 = 0, g1 = 0; if (here.loaded && here.place.id !== 'beirut') { const own = Object.entries(look().layers || {}).map(([k, f]) => (typeof f === 'function' ? [k, f, false] : [k, f.draw, !!f.glass])), put = ([k, f]) => { L[k] = G0 + more.length; more.push(f); };
    g0 = G0; Object.entries(GULF).forEach(put); own.filter((o) => !o[2]).forEach(put); g1 = G0 + more.length; Object.entries(GULFGLASS).forEach(put); own.filter((o) => o[2]).forEach(put); }
  const gulf = !!more.length, GLASS = glassCode(gulf), rnd0 = 'fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453)';
  // Painted at S; phones keep it at half that.
  const Q = LITE ? S / 2 : S, tiny = Q < S ? [0, 1].map(() => { const c = document.createElement('canvas'); c.width = c.height = Q; return c.getContext('2d', { willReadFrequently: true }); }) : null;
  const small = (...xs) => xs.map((x, i) => { if (tiny) { tiny[i].drawImage(x.canvas, 0, 0, Q, Q); x = tiny[i]; } return x.getImageData(0, 0, Q, Q).data; });
  const n = PAINT.length + more.length, b = new Brush(); let A = new Uint8ClampedArray(n * Q * Q * 4), B = new Uint8Array(n * Q * Q * 4); seed = 42;
  const grain = new Float32Array(Q * Q); for (let i = 0; i < grain.length; i++) grain[i] = rnd() - 0.5;
  let was = 0; [...PAINT, ...more].forEach((fn, k) => {
    if (k === G0) { was = seed; seed = 4711; } fn(b); const [a, m] = small(b.a, b.m), o0 = k * Q * Q * 4, rail = k >= RAIL && k < G0;
    for (let y = 0; y < Q; y++) { const row = y * Q, over = ((y + Q - 1) % Q) * Q, under = ((y + 1) % Q) * Q, out = o0 + (Q - 1 - y) * Q * 4; for (let x = 0; x < Q; x++) {
      const i = (row + x) * 4, o = out + x * 4, g = m[i] > 128 ? grain[row + x] * 9 : 0, H = m[i + 2];
      const dx = m[(row + (x + 1 === Q ? 0 : x + 1)) * 4 + 2] - m[(row + (x ? x - 1 : Q - 1)) * 4 + 2], dy = m[(over + x) * 4 + 2] - m[(under + x) * 4 + 2];
      let nx = -dx * 0.045, ny = -dy * 0.045; const l = Math.sqrt(nx * nx + ny * ny); if (l > 1.1) { nx *= 1.1 / l; ny *= 1.1 / l; } const q = 1 / Math.sqrt(nx * nx + ny * ny + 1);
      A[o] = a[i] + g; A[o + 1] = a[i + 1] + g; A[o + 2] = a[i + 2] + g; A[o + 3] = m[i];
      B[o] = 127.5 + 127 * nx * q; B[o + 1] = 127.5 + 127 * ny * q; B[o + 2] = rail && H > 40 ? 255 : H; B[o + 3] = m[i + 1];
    } }
  }); if (was) seed = was;
  const [tA, tB] = [A, B].map((d, i) => { const t = new THREE.DataArrayTexture(new Uint8Array(d.buffer), Q, Q, n); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (!i) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return once(t); });
  A = B = null; // the shaders below keep this scope alive
  const N = 256, nd = new Uint8Array(N * N * 4), lat = (P) => { const g = Array.from({ length: P * P }, rnd), s = (t) => t * t * (3 - 2 * t); return (x, y) => { const X = x * P / N, Y = y * P / N, i = X | 0, j = Y | 0, u = s(X - i), v = s(Y - j), q = (a, c) => g[(c % P) * P + a % P]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; }; };
  const o1 = lat(6), o2 = lat(14), o3 = lat(34), o4 = lat(80); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; nd[i] = 255 * (o1(x, y) * 0.45 + o2(x, y) * 0.3 + o3(x, y) * 0.25); nd[i + 1] = 255 * (o3(x, y) * 0.4 + o4(x, y) * 0.4 + rnd() * 0.2); nd[i + 3] = 255; }
  const tN = new THREE.DataTexture(nd, N, N); tN.wrapS = tN.wrapT = THREE.RepeatWrapping; tN.magFilter = THREE.LinearFilter; tN.minFilter = THREE.LinearMipmapLinearFilter; tN.generateMipmaps = true; tN.anisotropy = 4; tN.needsUpdate = true;
  mats = [0, 1, 2].map((mode) => { const iron = mode === 1, pane = mode === 2;
    const mat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, transparent: pane, depthWrite: !pane }); mat.customProgramCacheKey = () => 'facade' + mode + (gulf ? `g${n}_${g1}` : '');
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { tA: { value: tA }, tB: { value: tB }, tN: { value: tN } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 fuv; attribute vec3 cell; attribute vec4 tint; varying vec2 vF; varying vec3 vCell; varying vec4 vTint; varying vec3 vWP; varying vec3 vWN;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = fuv; vCell = cell; vTint = tint; vWP = (modelMatrix * vec4(position, 1.)).xyz; vWN = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2DArray tA, tB; uniform sampler2D tN; varying vec2 vF; varying vec3 vCell; varying vec4 vTint; varying vec3 vWP; varying vec3 vWN; vec4 fB; vec3 fT, fBi, fN; float fGlass, fDeep = 0., gF = 0.; ${gulf ? 'vec3 gTint = vec3(1.); ' : ''}vec3 gIn = vec3(0.), gRef = vec3(0.), gSide = vec3(0.); vec3 gN;
${GLASS}`)
        .replace('#include <map_fragment>', `
        fN = normalize(vWN); fT = abs(fN.y) < .7 ? normalize(vec3(fN.z, 0., -fN.x)) : vec3(1., 0., 0.); fBi = cross(fN, fT);
        float lay = floor(vCell.x + .5); vec2 p = vF, gx = dFdx(vF), gy = dFdy(vF); vec3 toEye = cameraPosition - vWP; float dist = length(toEye);
        ${iron ? '' : `bool arc = lay == ${L.arcade}. || lay == ${L.arcadeP}.;
        if (!arc && (lay < ${NPOM}.5 - 1.${gulf ? ` || (lay > ${g0}.5 - 1. && lay < ${g1}.5 - 1.)` : ''}) && dist < 90.) {
          vec3 e = toEye / dist; float ez = max(dot(e, fN), .16), depth = (lay < ${DEEP}.5 - 1. ? 1.5 : .5) * (1. - smoothstep(60., 90., dist));
          vec2 dp = -vec2(dot(e, fT), dot(e, fBi)) / ez * depth / vCell.yz; int N = lay < ${DEEP}.5 - 1. ? 56 : 22; float st = 1. / float(N), h = 1., prev = 1., t = textureGrad(tB, vec3(p, lay), gx, gy).b, was = t; dp *= st;
          for (int i = 0; i < N; i++) { if (t >= h) break; p += dp; prev = h; h -= st; was = t; t = textureGrad(tB, vec3(p, lay), gx, gy).b; }
          vec2 pa = p - dp, pb = p; float ha = prev, hb = h; if (h < 1.) for (int i = 0; i < 6; i++) { vec2 pm = (pa + pb) * .5; float hm = (ha + hb) * .5; if (textureGrad(tB, vec3(pm, lay), gx, gy).b >= hm) { pb = pm; hb = hm; } else { pa = pm; ha = hm; } }
          p = pb; fDeep = clamp(.88 - hb, 0., 1.);
        }`}
        vec4 fA = textureGrad(tA, vec3(p, lay), gx, gy); fB = textureGrad(tB, vec3(p, lay), gx, gy);
        ${iron ? '' : `if (arc) { // arches are solved exactly: where does the view ray leave an arch-shaped tunnel 1.5 m deep?
          const float R = .37109; bool pt = lay == ${L.arcadeP}.; vec2 c = vec2(.5, pt ? .41504 : .50781); float rr = pt ? R * 1.28125 : R, off = rr - R; vec2 cl = c + vec2(off, 0.), cr = c - vec2(off, 0.);
          float sd = p.y > c.y ? max(length(p - cl), length(p - cr)) - rr : abs(p.x - .5) - R, cov = clamp(.5 - sd / max(length(vec2(dot(gx, gx), dot(gy, gy))) > 0. ? sqrt(max(dot(gx, gx), dot(gy, gy))) : 1e-5, 1e-5), 0., 1.);
          if (cov > 0.) {
            vec3 e = toEye / dist; vec2 d = -vec2(dot(e, fT), dot(e, fBi)) / max(dot(e, fN), .01) * 1.5 / vCell.yz, nn = vec2(0.); float t = 1., floorHit = 0.;
            if (abs(d.x) > 1e-5) { float q = (.5 + sign(d.x) * R - p.x) / d.x; if (q < t) { t = max(q, 0.); nn = vec2(-sign(d.x), 0.); } }
            for (int i = 0; i < 2; i++) { vec2 q = i == 0 ? cl : cr, w = p - q; float a = max(dot(d, d), 1e-8), b = dot(w, d), k = b * b - a * (dot(w, w) - rr * rr); if (k > 0.) { float u = max((-b + sqrt(k)) / a, 0.); vec2 h = p + d * u; if (u < t && h.y > c.y) { t = u; nn = (q - h) / rr; } } }
            if (d.y < 0. && -p.y / d.y < t) { t = -p.y / d.y; nn = vec2(0., 1.); floorHit = 1.; }
            vec2 h = p + d * t; vec4 a2, b2;
            if (t < 1.) { float up = h.y > c.y ? c.y + R * atan(h.y - c.y, max(abs(h.x - .5), 1e-4)) : h.y; vec2 q = floorHit > .5 ? vec2(h.x, t * 1.5 / vCell.y) : vec2(t * 1.5 / vCell.y + .13, up);
              vec3 n3 = fT * nn.x + fBi * nn.y; float ld = log2(max(1., dist * .75 / vCell.y / sqrt(max(abs(dot(e, n3)), .05)))); a2 = textureLod(tA, vec3(q, ${L.ashlar}.), ld); a2.rgb *= 1. - .5 * t * t; b2 = vec4(0., 0., .9, .88); gSide = n3 * cov; }
            else { a2 = textureGrad(tA, vec3(h, lay), gx, gy); b2 = textureGrad(tB, vec3(h, lay), gx, gy); p = h; fDeep = .3 * cov; }
            fA = mix(fA, a2, cov); fB = mix(fB, b2, cov);
          } }`}
        ${iron ? 'if (fB.b < mix(.5, .28, smoothstep(10., 60., dist))) discard;' : ''}
        vec2 wuv = abs(fN.y) < .7 ? vec2(dot(vWP, fT), vWP.y) : vWP.xz;
        float big = texture2D(tN, wuv * vec2(.045, .019)).r, fine = texture2D(tN, wuv * .37).g, mid = texture2D(tN, wuv * .11).r;
        vec3 tc = pow(vTint.rgb, vec3(2.2)); tc = mix(vec3(dot(tc, vec3(.3, .59, .11))), tc, .78) * 1.14; float dirt = 1.08 * mix(.88, 1.08, smoothstep(.25, .72, big)) * mix(.88, 1.12, fine) * mix(.93, 1.07, mid);
        if (abs(fN.y) < .7) dirt *= mix(.74, 1., smoothstep(0., 1.3, vWP.y + mid * .7 - .3));
        diffuseColor.rgb = fA.rgb * mix(vec3(1.), tc * dirt, fA.a); fGlass = ${pane ? '1.' : '1. - smoothstep(.07, .16, fB.a)'}; diffuseColor.rgb *= 1. - (.16 * step(.03, fDeep) + fDeep * .5) * (1. - fGlass);
        ${iron || pane ? '' : `{ // the posters in a shop window: which ones hang there, and in what colour, differs from shop to shop
          vec2 q = vec2(p.x, 1. - p.y) * 512.; float k = 0.; vec4 at = lay == ${L.modDoorShop}. ? vec4(398., 198., 472., 306.) : lay == ${L.stoneDoorShop}. ? vec4(348., 248., 414., 342.) : vec4(0.);
          if (lay == ${L.flatDoorShop}.) { k = clamp(floor((q.x - 60.) / 72.), 0., 2.); float y = 194. + mod(k, 2.) * 18.; at = vec4(60. + k * 72., y, 122. + k * 72., y + 86.); }
          if (q.x > at.x && q.y > at.y && q.x < at.z && q.y < at.w) { float u = fract(dot(vTint, vec4(13.1, 37.7, 71.3, 97.9)) + k * .37); if (u < .55) { fGlass = 1.; diffuseColor.rgb = vec3(.1); fA.rgb = vec3(.17); } else diffuseColor.rgb *= .55 + .6 * vec3(fract(u * 17.), fract(u * 29.), fract(u * 43.)); }
        }`}
        ${iron ? '' : `if (fGlass > .01) {
          vec3 e2 = toEye / dist; float a = vTint.w; ${gulf ? `vec2 pc = p; float vary = 1.; bool gulf = lay > ${g0}.5 - 1., clad = lay > ${g1}.5 - 1.; if (gulf) { /* one quad, many rooms: each bay of each floor gets its own number, until they are too small to tell apart */ vary = 1. - smoothstep(.12, .45, max(length(gx), length(gy))); a = fract(a + ${rnd0}); pc = fract(p); }` : ''} bool shop = lay < DEEPN || ${['stoneShop', 'flatShop', 'modShop', 'stoneDoorShop', 'modDoorShop', 'flatDoorShop', 'flatPaper', 'whitewash'].map((k) => `lay == ${L[k]}.`).join(' || ')};
          ${pane ? '' : `if (!shop && ${gulf ? '(lay < POMN || gulf)' : 'lay < POMN'} && lay != ${L.lattice}. && lay != ${L.bands}. && fract(a * 7.3) < (lay >= ${L.glassA}. && lay <= ${L.glassB}. ? .1 : ${gulf ? 'clad ? .035 * step(.5, vary) : gulf ? .3 * step(.5, vary) :' : ''} .4)) { // blinds let down by different amounts
            float line = mix(.72, .3, fract(a * 13.7)); if (${gulf ? 'pc' : 'p'}.y > line) { vec3 bc = mix(vec3(.5, .46, .38), vec3(.3, .33, .32), step(.5, fract(a * 29.)));
              diffuseColor.rgb = bc * (.72 + .28 * step(.25, fract(${gulf ? 'pc' : 'p'}.y * vCell.z * 14.))) * clamp(dot(fA.rgb, vec3(.33)) / .17, .3, 1.)${gulf ? ' * (clad ? .55 : 1.)' : ''}; fGlass *= ${gulf ? 'clad ? .6 : ' : ''}.22; } }
          gIn = roomAt(${gulf ? 'pc' : 'p'}, vCell.yz, vec3(-dot(e2, fT), -dot(e2, fBi), max(dot(e2, fN), .04)), a, shop, dist) * clamp(dot(fA.rgb, vec3(.33)) / .17, .22, 1.);
          if (lay >= ${L.glassA}. && lay <= ${L.glassB}.) gIn = gIn * tc * vec3(1., 1.15, 1.2) + tc * .1;${gulf ? ' if (clad) gIn = mix(vec3(.05), gIn, vary) * tc * .55 + tc * .07;' : ''}`}
          vec2 wob = (texture2D(tN, vec2(dot(vWP, fT), vWP.y) * .05).rg - .5) * .035 + (fract(vec2(a * 17., a * 31.)) - .5) * .012${gulf ? ' * vary' : ''};
          gN = normalize(fN + fT * wob.x + fBi * wob.y); gF = .12 + .88 * pow(1. - clamp(dot(e2, gN), 0., 1.), 5.); gRef = streetAt(vWP, reflect(-e2, gN), fT, fN, dist);${gulf ? ' if (clad) { gF = .30 + .70 * gF; gTint = mix(vec3(1.), tc * 1.7 + .08, .75); }' : ''}
        }`}`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = max(clamp(fB.a, .06, 1.), fGlass * .12);')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = 0.;')
        .replace('#include <normal_fragment_maps>', `vec3 tn = vec3(${gulf ? `(fB.rg * 2. - 1.) * (vCell.x > ${g0}.5 - 1. ? 1. - smoothstep(.02, .12, max(length(gx), length(gy))) : 1.)` : 'fB.rg * 2. - 1.'}, 0.); tn.z = sqrt(max(.05, 1. - dot(tn.xy, tn.xy)));
        ${iron ? '' : 'if (fDeep > .03 && fA.a > .5 && dot(tn.xy, tn.xy) > .08) tn = vec3(normalize(tn.xy) * .97, .24);'}
        normal = normalize((viewMatrix * vec4(dot(gSide, gSide) > .2 ? normalize(gSide + fN * .04) : fT * tn.x + fBi * tn.y + fN * tn.z, 0.)).xyz);`)
        .replace('#include <opaque_fragment>', `${iron ? '' : `if (vTint.w < .002) outgoingLight += diffuseColor.rgb * vec3(.5, .45, .37); // lamps inside a shop
        if (fGlass > .01) {
          vec3 sky = vec3(.5, .62, .8);
          #if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_PMREM)
            sky = getIBLRadiance(geometryViewDir, normalize((viewMatrix * vec4(gN, 0.)).xyz), ${gulf ? 'mix(.05, .42, smoothstep(16., 34., vWP.y))' : '.05'}); // near the player this holds a picture of the real street
          #endif
          vec3 refl = gRef.r < 0. ? sky : mix(sky, gRef, smoothstep(8., 26., length(cameraPosition - vWP)));${gulf ? ' refl = mix(refl, sky, gFar) * gTint;' : ''}
          ${pane ? 'outgoingLight = refl + reflectedLight.directSpecular; diffuseColor.a = clamp(gF + .04, 0., 1.);' : 'outgoingLight = mix(outgoingLight, gIn * (1. - gF) + refl * gF + reflectedLight.directSpecular * .6, fGlass);'}
        }`}
        #include <opaque_fragment>`);
    };
    return mat;
  });
  mats.pics = [tA, tB, tN]; return mats;
}

export const hex = (c) => { const n = typeof c === 'number' ? c : new THREE.Color(c).getHex(); return [n >> 16, n >> 8 & 255, n & 255]; };
export const mul = (c, k) => c.map((v) => Math.max(0, Math.min(255, v * k)));

const N3 = [0, 0, 0], UV = [0, 0, 0, 0]; // for flat(), which runs a hundred thousand times a square: quad() copies them at once
/** Collects quads. Corners run counter-clockwise from bottom left, seen from the front. */
export class Quads {
  constructor(whole = false) { this.whole = whole; this.packed = []; this.fresh(); } // whole: the maker still changes earlier quads
  fresh() { this.p = []; this.n = []; this.u = []; this.k = []; this.c = []; }
  get empty() { return !this.p.length && !this.packed.length; }
  /** Plain lists take several times the room of packed numbers, so a city's worth is packed along the way. The newest quad always stays in the lists. */
  pack() { if (this.p.length) { const N = this.n, n = new Int8Array(N.length); for (let i = 0; i < n.length; i++) n[i] = N[i] * 127; this.packed.push([new Float32Array(this.p), n, new Float32Array(this.u), new Float32Array(this.k), new Uint8Array(this.c)]); } this.fresh(); }
  quad(a, b, c, d, n, uv, layer, w, h, col) {
    if (this.p.length >= 1536 && !this.whole) this.pack();
    const x = n[0], y = n[1], z = n[2], R = col[0], G = col[1], B = col[2], A = Math.max(1, col[3] ?? 255); // 0 is kept for things in a lit room, see storefronts.js. Written out in full: this runs for every wall of the city while the player waits
    this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]); this.n.push(x, y, z, x, y, z, x, y, z, x, y, z); this.k.push(layer, w, h, layer, w, h, layer, w, h, layer, w, h); this.c.push(R, G, B, A, R, G, B, A, R, G, B, A, R, G, B, A);
    this.u.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]);
  }
  /** Any flat quad with a tiling surface, `m` metres per repeat. */
  flat(a, b, c, d, layer, col, m = 3) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.sqrt(x * x + y * y + z * z) || 1;
    N3[0] = x / l; N3[1] = y / l; N3[2] = z / l; UV[2] = Math.sqrt(ux * ux + uy * uy + uz * uz) / m; UV[3] = Math.sqrt(vx * vx + vy * vy + vz * vz) / m; this.quad(a, b, c, d, N3, UV, layer, m, m, col);
  }
  tri(a, b, c, layer, col, m = 3) { this.flat(a, b, c, a, layer, col, m); const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, k = this.n.length - 12; for (let i = 0; i < 12; i++) this.n[k + i] = n[i % 3] / l;
    const q = this.u.length - 8, lu = Math.hypot(...u) || 1, cu = (v[0] * u[0] + v[1] * u[1] + v[2] * u[2]) / lu, cv = Math.sqrt(Math.max(0, v[0] ** 2 + v[1] ** 2 + v[2] ** 2 - cu * cu)); this.u.splice(q, 8, 0, 0, lu / m, 0, cu / m, cv / m, 0, 0); }
  /** Box standing on a wall: origin o, along t (unit), out along n (unit); s0..s1 along, y0..y1 up, d0..d1 out. */
  box(o, t, n, s0, s1, y0, y1, d0, d1, layer, col, { back = false, bottom = true, front = layer, m = 3 } = {}) {
    const P = (s, y, d) => [o[0] + t[0] * s + n[0] * d, y, o[1] + t[1] * s + n[1] * d];
    if (front === layer) this.flat(P(s0, y0, d1), P(s1, y0, d1), P(s1, y1, d1), P(s0, y1, d1), layer, col, m); else this.quad(P(s0, y0, d1), P(s1, y0, d1), P(s1, y1, d1), P(s0, y1, d1), [n[0], 0, n[1]], [0, 0, 1, 1], front, s1 - s0, y1 - y0, col);
    this.flat(P(s0, y0, d0), P(s0, y0, d1), P(s0, y1, d1), P(s0, y1, d0), layer, col, m); this.flat(P(s1, y0, d1), P(s1, y0, d0), P(s1, y1, d0), P(s1, y1, d1), layer, col, m);
    this.flat(P(s0, y1, d1), P(s1, y1, d1), P(s1, y1, d0), P(s0, y1, d0), layer, col, m); if (bottom) this.flat(P(s0, y0, d0), P(s1, y0, d0), P(s1, y0, d1), P(s0, y0, d1), layer, mul(col, 0.8), m);
    if (back) this.flat(P(s1, y0, d0), P(s0, y0, d0), P(s0, y1, d0), P(s1, y1, d0), layer, col, m);
  }
  mesh(mat) {
    this.pack(); const parts = this.packed; this.packed = []; const join = (i, T) => { const out = new T(parts.reduce((t, q) => t + q[i].length, 0)); let at = 0; for (const q of parts) { out.set(q[i], at); at += q[i].length; q[i] = null; } return out; };
    const g = new THREE.BufferGeometry(), p = join(0, Float32Array), n = p.length / 3, idx = new Uint32Array(n / 4 * 6); for (let q = 0, i = 0; q < n; q += 4) { idx[i++] = q; idx[i++] = q + 1; idx[i++] = q + 2; idx[i++] = q; idx[i++] = q + 2; idx[i++] = q + 3; }
    g.setIndex(new THREE.BufferAttribute(idx, 1)); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(join(1, Int8Array), 3, true));
    g.setAttribute('fuv', new THREE.BufferAttribute(join(2, Float32Array), 2)); g.setAttribute('cell', new THREE.BufferAttribute(join(3, Float32Array), 3)); g.setAttribute('tint', new THREE.BufferAttribute(join(4, Uint8Array), 4, true));
    return new THREE.Mesh(g, mat);
  }
}
