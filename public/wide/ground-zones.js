// What a city wants on its bare ground: lawn, sand or paving of its own colour and pattern, for the whole city or for single districts (streets.ground, see .cache/repair/ground.md).
// A city that names nothing gets the shaders of ground-look.js and ground-street.js exactly as they are. The number of the district lies in the unused fourth channel of the square's mask.
import { streets } from '../cities/gulf.js';

/** verge: beside the pavement; open: other ground without a use on the map; lots: sand and building plots of the map; median, plaza, path, court (round houses; `yard` was taken, it is the old tint), walk (pavement), stone (streets of setts or pavers). */
const PARTS = ['verge', 'open', 'lots', 'median', 'plaza', 'path', 'court', 'walk', 'stone'], num = (n) => (+n).toFixed(4), vec = (a) => `vec3(${a.map(num)})`;
let seen = null, got = null;
/** { list: [{ at, box, verge: number of a surface ... }], kinds: [surface, ...] }, or null. The first entry is the city itself. */
export function zones() {
  const g = streets().ground; if (g === seen) return got; seen = g; got = null; const own = Object.fromEntries(PARTS.filter((k) => g[k] !== undefined).map((k) => [k, g[k]])); if (!g.zones?.length && !Object.keys(own).length) return null;
  const kinds = [], num1 = (s) => { if (s === undefined || s === null) return -1; const j = JSON.stringify(s); let i = kinds.findIndex((k) => k.j === j); if (i < 0) i = kinds.push({ j, ...(typeof s === 'string' ? { lay: s } : s) }) - 1; return i; };
  const list = [own, ...(g.zones || []).map((z) => ({ ...own, ...z }))].slice(0, 200).map((z) => ({ at: z.at, box: z.box, ...Object.fromEntries(PARTS.map((k) => [k, num1(z[k])])) })); return (got = { list, kinds });
}
/** Writes the number of the district into every point of the mask: `half` points across for 240 metres and `edge` more on each side. */
export function* number(mask, half, edge, t) {
  const Z = zones(); if (!Z) return; const k = (240 + 2 * edge) / half, mx = t.x + 120, mz = t.z + 120, near = Z.list.map((z, i) => ({ z, i })).filter(({ z, i }) => i && ((z.at || []).some((q) => Math.max(0, Math.abs(q[0] - mx) - 125) ** 2 + Math.max(0, Math.abs(q[1] - mz) - 125) ** 2 < (q[2] + 3) ** 2) || (z.box && z.box[0] < mx + 125 && z.box[1] > mx - 125 && z.box[2] < mz + 125 && z.box[3] > mz - 125)));
  for (let j = 0; j < half; j++) { for (let i = 0; i < half; i++) {
    let n = 0; if (near.length) { const x0 = t.x - edge + i * k, z0 = t.z - edge + j * k, x = x0 + 1.6 * Math.sin(z0 * 0.31) + 0.9 * Math.sin(z0 * 1.13), z = z0 + 1.6 * Math.sin(x0 * 0.27) + 0.9 * Math.sin(x0 * 1.21); for (const q of near) if ((q.z.box && x > q.z.box[0] && x < q.z.box[1] && z > q.z.box[2] && z < q.z.box[3]) || q.z.at?.some((c) => (c[0] - x) ** 2 + (c[1] - z) ** 2 < c[2] * c[2])) { n = q.i; break; } } mask[(j * half * 2 + i) * 4 + 3] = n;
  } if (near.length && j % 30 === 29) yield; }
}
const of = (Z, part) => { const l = Z.list.map((z) => z[part]); let s = num(l.at(-1)); for (let i = l.length - 2; i >= 0; i--) s = l[i] === l[i + 1] && !s.includes('?') ? s : `zi < ${i}.5 ? ${num(l[i])} : ${s}`; return `(${s})`; };
const used = (Z, part) => Z.list.some((z) => z[part] >= 0);
const PATTERN = { plain: 0, slabs: 1, blocks: 2, chequers: 3 };
/** GLSL that sets `zc` (colour) and `zr` (roughness) for the surface number `zs`. */
const surface = (Z) => `vec3 zc = vec3(0.0); float zr = .9; vec4 y4 = px < .55 ? textureGrad(tZ, P/2.3+.21, gX/2.3, gY/2.3) : vec4(.5);
  ` + Z.kinds.map((k, i) => { const on = `if (zs > ${i - 0.5 < 0 ? '-0.5' : (i - 0.5).toFixed(1)} && zs < ${i}.5) `;
    if (k.lay === 'lawn') return on + `{ zc = textureGrad(tC, vec3(P/2.3,6.0), gX/2.3, gY/2.3).rgb*mix(vec3(.40,.80,.50),vec3(.42,.66,.44),z2.r)*${vec(k.colour || [1, 1, 1])}*(.80+.36*z2.b)*(.9+.2*z3.g); zr = .95; }`;
    if (k.lay === 'sand') return on + `{ zc = ${vec(k.colour || streets().ground.sand)}*(.62+.5*z3.g)*(.85+.3*z2.r)*(.90+.2*z5.g); zr = .95; }`;
    const p = PATTERN[k.pattern] ?? (k.every ? 1 : 1), sz = k.size || (p === 2 ? [0.2, 0.1] : p === 3 ? [0.4, 0.4] : p === 0 ? [3, 3] : [0.8, 0.4]), T = k.turn === undefined ? 'S' : `vec2(vW.x*${num(Math.cos(k.turn * Math.PI / 180))}+vW.z*${num(Math.sin(k.turn * Math.PI / 180))}, vW.z*${num(Math.cos(k.turn * Math.PI / 180))}-vW.x*${num(Math.sin(k.turn * Math.PI / 180))})`, c = vec(k.colour || [0.36, 0.34, 0.31]);
    return on + `{ vec2 u0 = ${T}, sz = vec2(${num(sz[0])},${num(sz[1])}), u = u0, af = ${k.turn === undefined ? 'fw' : 'vec2(px*1.3)'}; ${p === 1 || p === 2 ? 'u.x += .5*sz.x*mod(floor(u.y/sz.y),2.0);' : ''} vec2 q = floor(u/sz), f = fract(u/sz)*sz, ff = 1.0-smoothstep(vec2(.35),vec2(1.0),af/sz), jj = min(f,sz-f), jc = (1.0-smoothstep(vec2(.003),vec2(.005)+af*.7,jj))*min(vec2(1.0),.010/(.005+af*.7))*ff; float h = h21(q+7.0), fade = ff.x*ff.y;
      zc = ${c}; ${p === 3 ? `zc = mix(mix(zc, ${vec(k.second || [0.2, 0.19, 0.18])}, .5), mod(q.x+q.y,2.0) > .5 ? ${vec(k.second || [0.2, 0.19, 0.18])} : zc, fade);` : ''}
      ${k.every ? `{ float e = ${num(k.every)}, w = ${num((k.wide || 0.6) / 2)}, a = abs(fract(u0.x/e)-.5)*e, b = abs(fract(u0.y/e)-.5)*e, l = ${k.grid ? 'min(a,b)' : 'a'}, pa = ${k.grid ? 'max(af.x,af.y)' : 'af.x'}*.7+.004; zc = mix(zc, ${vec(k.second || [0.2, 0.19, 0.18])}, (1.0-smoothstep(w-pa,w+pa,l))*(pa < w ? 1.0 : w/pa)); }` : ''}
      zc *= mix(1.0,.90+.2*h,fade)*(1.0-.5*max(jc.x,jc.y))*(.90+.2*z3.b)*(.94+.12*y4.g)*(.94+.12*z2.g); zr = ${num(k.rough || 0.82)}; }`; }).join('\n  ');
const NUMBER = (muv) => `float zi = floor(texelFetch(tM, ivec2(clamp(${muv},0.0,.9999)*vec2(textureSize(tM,0))), 0).a*255.0+.5), zs = -1.0, zw = 0.0;`;

/** For the pavement and all open ground, right before the kerb stones are drawn. */
export function topZones(g) {
  const Z = zones(); if (!Z) return ''; const yard = g.yards ? `(1.0-smoothstep(${num(g.yards - 0.6)},${num(g.yards)},wallD+wb*.25))` : '0.0', parts = [['median', 'bed'], ['court', 'min(1.0,free*yd+paved)'], ['verge', 'free*(1.0-yd)*vg'], ['open', 'free*(1.0-yd)*(1.0-vg)'], ['lots', 'ow*smoothstep(.45,.55,mx.r)*(1.0-smoothstep(.35,.5,max(mx.g,mx.b)))'], ['plaza', 'slab+sett'], ['path', 'path*(1.0-isStair)'], ['walk', 'walk']].filter(([k]) => used(Z, k)); if (!parts.length) return '';
  return `{ frame(uRot); ${NUMBER('muv')} float yd = ${yard}, vg = max(isFast, 1.0-smoothstep(5.5,5.85,d+rag*.3)), free = open*(1.0-bed)*(1.0-smoothstep(.3,.5,max(mx.r,max(mx.g,mx.b)))*ow), a_, b_;
    ${parts.map(([k, w]) => `a_ = ${of(Z, k)}; b_ = ${w}; if (a_ > -.5 && b_ > zw) { zw = b_; zs = a_; }`).join('\n    ')}
    if (zw > .01) { zw = min(1.0,zw); ${surface(Z)}
      sC = mix(sC, zc*mix(.62,1.0,smoothstep(0.0,.9,wallD+(z3.g-.5)*.3)), zw); sR = mix(sR, zr, zw); sN *= 1.0-.75*zw; } }
`;
}
/** For streets of setts and pavers. */
export function roadZones(uv) { const Z = zones(); if (!Z || !used(Z, 'stone')) return ''; return `if (cob > .01) { ${NUMBER(uv)} zs = ${of(Z, 'stone')}; if (zs > -.5) { ${surface(Z)} sC = mix(sC, zc*(1.0-.14*exp(-pow((mod(e-.35,3.3)-.9)/.4,2.0))), cob); sR = mix(sR, zr, cob); sN *= 1.0-.6*cob; } }`; }
/** Asphalt without the long cracks that are part of its two pictures (1 as they are, 0 none), with all its stones: each picture is read at two places, and where a crack darkens one reading the other shows. */
export const smooth = (g) => {
  if (g.cracks === undefined || g.cracks >= 1) return '';
  const one = (L, size, w, tint, bump) => `{ float w_ = ${w}; if (w_ > .004) { vec2 u1 = P/${num(size)}, u2 = u1.yx*vec2(1.0,-1.0)+vec2(.37,.61), gx = gX/${num(size)}, gy = gY/${num(size)}, hx = gx.yx*vec2(1.0,-1.0), hy = gy.yx*vec2(1.0,-1.0); float wide_ = 1.0+.012/max(length(gx)+length(gy),.0005);
    float m1 = dot(textureGrad(tC, vec3(u1,${num(L)}), gx*wide_, gy*wide_).rgb, vec3(.333)), m2 = dot(textureGrad(tC, vec3(u2,${num(L)}), hx*wide_, hy*wide_).rgb, vec3(.333)), k = smoothstep(-.12,.12,(m2-m1)/(m1+m2+.0001));
    vec3 q1 = textureGrad(tN, vec3(u1,${num(L)}), gx, gy).rgb, q2 = textureGrad(tN, vec3(u2,${num(L)}), hx, hy).rgb; vec2 b1 = vec2(q1.r*2.0-1.0,1.0-q1.g*2.0), b2 = vec2(q2.r*2.0-1.0,1.0-q2.g*2.0); b2 = vec2(-b2.y,b2.x);
    kC += w_*${tint}*mix(textureGrad(tC, vec3(u1,${num(L)}), gx, gy).rgb, textureGrad(tC, vec3(u2,${num(L)}), hx, hy).rgb, k); kN += w_*${num(bump)}*mix(b1,b2,k); kR += w_*mix(q1.b,q2.b,k); } }`;
  return `{ vec3 kC = vec3(0.0); vec2 kN = vec2(0.0); float kR = 0.0; ${one(0, 3.4, 'A*(1.0-.75*age)', 'vec3(10.0)', 0.7)} ${one(7, 5.3, 'A*.75*age', 'vec3(4.5)', 0.8)}
    sC = mix(kC, sC, ${num(g.cracks)}); sN.xy = mix(vec2(kN.x*uR.x-kN.y*uR.y, kN.y*uR.x+kN.x*uR.y), sN.xy, ${num(g.cracks)}); sR = mix(kR, sR, ${num(g.cracks)}); }`;
};
