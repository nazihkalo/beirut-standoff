// All lettering of one square on one small picture: a single grey channel that says where there is paint. The colour comes with each word,
// so a square needs one texture (typically under a megabyte) and one draw call for its shop signs, street plates and road signs together.
import * as THREE from 'three';
import { LITE, handOver } from '../device.js';

const H = LITE ? 32 : 48, WIDE = LITE ? 1024 : 2048, PAD = LITE ? 4 : 6, MOST = WIDE / 2;
const ARABIC = '"Geeza Pro", "Noto Naskh Arabic", "Noto Sans Arabic", "Segoe UI", Tahoma';
export const FACES = [`800 %px "Avenir Next", "Segoe UI", ${ARABIC}, sans-serif`, `600 %px Didot, Georgia, ${ARABIC}, serif`, `700 %px Futura, "Trebuchet MS", ${ARABIC}, sans-serif`, `600 %px "Helvetica Neue", Arial, ${ARABIC}, sans-serif`];
export const isArabic = (t) => /[\u0600-\u06ff]/.test(t);
/** Numbers such as 16-14 would come out as 14-16 inside Arabic, so they are marked as one left-to-right piece. */
const whole = (t) => t.replace(/\d+(?:-\d+)+/g, '\u2066$&\u2069');
export const DOWN = '\u0001', UP = '\u0002'; // arrows, drawn by hand

let pen = null; const getPen = () => { if (!pen) { const c = document.createElement('canvas'); c.width = WIDE; c.height = H; pen = c.getContext('2d', { willReadFrequently: true }); } return pen; };

function material(tex) { // the paint lies on boards and walls that are already drawn, so it only covers them
  const m = new THREE.MeshStandardMaterial({ alphaMap: tex, vertexColors: true, transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <alphamap_fragment>', 'diffuseColor.a *= texture2D(alphaMap, vAlphaMapUv).r;'); }; m.customProgramCacheKey = () => 'shop ink'; return m;
}

export class Ink {
  constructor() { this.words = new Map(); this.x = 0; this.row = 0; this.p = []; this.n = []; this.c = []; this.u = []; }
  /** Room for a word on the picture. */
  word(text, face = FACES[3]) {
    const key = face + text; let w = this.words.get(key); if (w) return w; const x = getPen(), arrow = text === DOWN || text === UP; let size = Math.round(H * 0.7), t = whole(text), wide = H;
    if (!arrow) { x.direction = isArabic(t) ? 'rtl' : 'ltr'; for (x.font = face.replace('%', size); (wide = x.measureText(t).width) > MOST - PAD * 2 && size > H * 0.36; size--) x.font = face.replace('%', size); wide = Math.min(MOST, Math.ceil(wide) + PAD * 2); }
    if (this.x + wide > WIDE) { this.x = 0; this.row++; } w = { t, arrow: arrow && text, face, size, x: this.x, row: this.row, w: wide }; this.x += wide; this.words.set(key, w); return w;
  }
  /** Writes a word centred on `at`, facing n (horizontal, unit). `tall` is the height of the line in metres; the word shrinks to fit `most` metres. `turn` in radians, clockwise. */
  put(text, at, n, tall, most, colour, face, turn = 0) {
    if (!text) return 0; const w = this.word(text, face); let hw = tall * w.w / H / 2, hh = tall / 2; if (hw * 2 > most) { hh *= most / hw / 2; hw = most / 2; }
    const tx = n[1], tz = -n[0], C = Math.cos(turn), S = Math.sin(turn), P = (a, b) => { const s = a * C + b * S, y = b * C - a * S; this.p.push(at[0] + tx * s, at[1] + y, at[2] + tz * s); this.n.push(n[0], 0, n[1]); this.c.push(...colour); };
    P(-hw, -hh); P(hw, -hh); P(hw, hh); P(-hw, hh); this.u.push(w.x + 1, w.row + 1, w.x + w.w - 1, w.row + 1, w.x + w.w - 1, w.row, w.x + 1, w.row); return hw * 2;
  }
  /** Draws the picture line by line. Returns { mesh, free } or null when nothing was written. */
  *finish() {
    if (!this.p.length) return null; const rows = this.row + 1, data = new Uint8Array(WIDE * H * rows), x = getPen(), all = [...this.words.values()];
    for (let r = 0; r < rows; r++) {
      x.clearRect(0, 0, WIDE, H); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
      for (const w of all) if (w.row === r) { const m = w.x + w.w / 2; if (w.arrow) { const k = H / 48, s = w.arrow === UP ? 1 : -1; x.beginPath(); for (const [a, b] of [[0, -20], [16, -2], [5.5, -2], [5.5, 20], [-5.5, 20], [-5.5, -2], [-16, -2]]) x.lineTo(m + a * k, H / 2 + b * k * s); x.fill(); continue; }
        x.font = w.face.replace('%', w.size); x.direction = isArabic(w.t) ? 'rtl' : 'ltr'; x.fillText(w.t, m, H / 2 + (isArabic(w.t) ? 0 : H * 0.04), w.w - 2); }
      const d = x.getImageData(0, 0, WIDE, H).data, o = r * WIDE * H; for (let i = 0; i < WIDE * H; i++) data[o + i] = d[i * 4 + 3]; yield;
    }
    const tex = new THREE.DataTexture(data, WIDE, H * rows, THREE.RedFormat); tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true; tex.anisotropy = LITE ? 4 : 8; tex.needsUpdate = true; handOver(tex);
    const n = this.p.length / 3, idx = new (n > 65535 ? Uint32Array : Uint16Array)(n * 1.5); for (let q = 0, i = 0; q < n; q += 4) { idx[i++] = q; idx[i++] = q + 1; idx[i++] = q + 2; idx[i++] = q; idx[i++] = q + 2; idx[i++] = q + 3; }
    const g = new THREE.BufferGeometry(), uv = new Float32Array(this.u.length); for (let i = 0; i < uv.length; i += 2) { uv[i] = this.u[i] / WIDE; uv[i + 1] = this.u[i + 1] / rows; }
    g.setIndex(new THREE.BufferAttribute(idx, 1)); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const mat = material(tex), mesh = new THREE.Mesh(g, mat); mesh.renderOrder = 1; return { mesh, bytes: data.length, free() { tex.dispose(); mat.dispose(); } };
  }
}
export const ink = (c) => { const k = new THREE.Color(c); return [k.r, k.g, k.b]; };
