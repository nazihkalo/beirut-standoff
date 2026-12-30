// Men in long robes: the kandura or dishdasha with a ghutra, the same with a small cap, and the plain long shirt of many workers.
// No new download: a man's head and hands from the outfits we have, the long gown cut straight and wide, and the scarf laid open in front. Made the first time a city asks for one.
import * as THREE from 'three';

/** `kind`: ghutra (cloth and black cord), cap, bare. `man` and `gown` are two of the looks of people.js. */
export function robe(kind, man, gown) {
  const M = man.geo[0].attributes, G = gown.geo[0].attributes, n = M.position.count, m = G.position.count, A = {}, md = man.dims, gd = gown.dims, up = md.eye - gd.eye, tall = (md.neck - 0.01) / gd.neck, wide = md.wrist / gd.wrist;
  for (const k in M) { const a = M[k], b = G[k], out = new a.array.constructor(a.array.length + b.array.length); out.set(a.array); out.set(b.array, a.array.length); A[k] = new THREE.BufferAttribute(out, a.itemSize, a.normalized); }
  const P = A.position.array, S = A.slot.array, keep = new Uint8Array(n + m), ease = (v, a, b) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
  for (let i = 0; i < n; i++) { const s = S[i * 4], y = P[i * 3 + 1], x = Math.abs(P[i * 3]); if (s === 0 && kind === 'ghutra' && y > md.eye - 0.09 && P[i * 3 + 2] < md.eyez - 0.115) continue; /* the back of the head is under the cloth */ keep[i] = s === 0 ? (y > md.neck - 0.09 && x < 0.2) || x > md.wrist - 0.1 || y < 0.2 : s === 4 ? kind !== 'ghutra' || S[i * 4 + 1] > 9.5 : s === 3 || s === 6 || s === 9; }
  for (let i = n; i < n + m; i++) {
    const s = S[i * 4], q = i * 3; let x = P[q], y = P[q + 1], z = P[q + 2];
    if (s === 7) { const head = ease(y, gd.neck - 0.05, gd.eye - 0.02); keep[i] = kind === 'ghutra' || (kind === 'cap' && y > gd.eye - 0.03); y += up; x *= 1.12 - 0.08 * head + (kind === 'cap' ? 0.03 : 0); if (kind === 'ghutra') { const low = 1 - head; x *= 1 + 0.12 * low * ease(Math.abs(x), 0.04, 0.12); if (z < 0.04) z -= 0.03 * low; else z = Math.min(z, 0.15 + 0.05 * head); } else z = 0.055 + (z - 0.055) * 1.05; }
    else if (s === 8) {
      keep[i] = 1; const y0 = y; y *= tall; x *= wide;
      const below = (1 - ease(y0, 1.12, 1.24)) * (Math.abs(x) < 0.34 ? 1 : 0); if (below > 0) { const t = Math.atan2((z - 0.03) / 0.13, x / 0.23), hem = 1 - ease(y0, 0.1, 0.8), ex = Math.cos(t) * (0.212 + 0.018 * hem), ez = 0.028 + Math.sin(t) * (0.142 - 0.006 * hem); x += (ex - x) * below; z += (ez - z) * below; } // hangs straight from the shoulders
      const chest = ease(y0, 1.08, 1.2) * (1 - ease(y0, 1.36, 1.44)); if (z > 0.1) z -= (z - 0.1 - (z - 0.1) * 0.55) * chest; y = Math.max(y, 0.07);
    }
    P[q] = x; P[q + 1] = y; P[q + 2] = z;
  }
  const geo = man.geo.map((g, l) => { const out = [], add = (ix, from) => { for (let i = 0; i < ix.length; i += 3) if (keep[ix[i] + from] && keep[ix[i + 1] + from] && keep[ix[i + 2] + from]) out.push(ix[i] + from, ix[i + 1] + from, ix[i + 2] + from); }; add(g.index.array, 0); add(gown.geo[Math.min(l, gown.geo.length - 1)].index.array, n); const o = new THREE.BufferGeometry(); for (const k in A) o.setAttribute(k, A[k]); o.setIndex(new THREE.BufferAttribute(new Uint16Array(out), 1)); return o; });
  return { ...man, tiny: null, geo };
}

/** What the shader of people.js needs besides: where the ghutra opens, its cord and its red checks. `S == 7` is the cloth. */
export const ROBES = {
  vertex: 'if (slot.x == 7.0 && robe < 2.5) { vec3 h = position - vec3(0.0, dims.x, dims.y); float cord = smoothstep(0.012, 0.008, abs(h.y - 0.078 + 0.16 * (h.z + 0.07))); transformed += normal * (0.006 + 0.008 * cord); } if (slot.x == 7.0 && robe > 2.5) transformed += normal * 0.020;',
  scarf: `if (S == 7 && robe > 2.5) { if (vR.y < dims.x + 0.050 + 0.42 * (vR.z - dims.y + 0.05)) discard; col = pal[7]; }
else if (S == 4 && robe > 2.5 && vR.y > dims.x + 0.062 + 0.42 * (vR.z - dims.y + 0.05)) discard; // the hair under the cap
else if (S == 7) { vec3 h = vR - vec3(0.0, dims.x, dims.y); float ax = abs(vR.x), edge = h.y > -0.02 ? 0.071 : 0.071 + 0.22 * (-0.02 - h.y); // open over the face and down the front, longer behind
  if (h.z > -0.085 && h.y < 0.050 - 1.2 * max(ax - 0.045, 0.0) && ax < min(edge, 0.115)) discard; if (ax > 0.185 + 0.012 * sin(h.z * 40.0)) discard; if (h.y < (h.z > -0.05 ? -0.33 : -0.40)) discard;
  col = pal[7]; if (robe > 1.5) { vec2 c = fract(clothUv() * 85.0) - 0.5; float k = step(0.12, abs(c.x)) * step(0.12, abs(c.y)); col = mix(vec3(0.62, 0.60, 0.57), vec3(0.45, 0.035, 0.04), 0.30 + 0.62 * (1.0 - k)); }
  float t = abs(h.y - 0.078 + 0.16 * (h.z + 0.07)); if (t < 0.0125) { col = vec3(0.012) * (t < 0.0015 ? 0.3 : 1.0); rough = 0.75; } }
else `,
};
