// Tools for correcting the measured ground, which is too coarse for cliffs and does not know what was levelled by hand. The corrections themselves are the `patches` of cities/<id>.mjs.
// An entry can have   grid(H, ctx)          change the whole grid before the shore and the streets are shaped
//                     at(x, z, h, toSea, k) a point in game metres, its height so far, its distance to the sea and its place in the grid; returns the new height
//                     last(H, ctx)          after the streets have been pressed in
// ctx (made in bake.mjs) has the grid sizes, land, dist (steps to the sea), each(f), shape(id, type), line(id) and sand (every mapped beach) from the raw map.
import { projector, inRing } from '../../public/world.js';
import { HOME } from './area.mjs';
import { blur, smooth } from './terrain.mjs';
export const P = projector(HOME.lat, HOME.lon), at = (lat, lon) => P({ lat, lon });

/** 0 outside the shapes, 1 inside, with a soft border of about `soft` grid steps inwards. */
export const inside = (ctx, shapes, soft) => { const { GW, GD, G, x0, z0 } = ctx, m = new Float32Array(GW * GD); for (const { o, holes } of shapes) { const xs = o.map((p) => p[0]), zs = o.map((p) => p[1]), lim = (v, n) => Math.max(0, Math.min(n - 1, v)); for (let j = lim(Math.floor((Math.min(...zs) - z0) / G), GD); j <= lim(Math.ceil((Math.max(...zs) - z0) / G), GD); j++) for (let i = lim(Math.floor((Math.min(...xs) - x0) / G), GW); i <= lim(Math.ceil((Math.max(...xs) - x0) / G), GW); i++) { const x = x0 + i * G, z = z0 + j * G; if (inRing(x, z, o) && !holes.some((h) => inRing(x, z, h))) m[j * GW + i] = 1; } }
  if (!soft) return m; const b = blur(m, GW, GD, soft); for (let k = 0; k < m.length; k++) m[k] *= smooth((b[k] - 0.5) * 2); return m; };

/** Every mapped beach runs into the water. */
export const beaches = () => { let sand; return { grid(H, ctx) { sand = inside(ctx, ctx.sand(), 0); }, at: (x, z, h, d, k) => sand[k] ? Math.min(h, 0.3 + 0.055 * d) : h }; };
/** Ground known to be level, e.g. a square or a quay: way or relation, metres above the sea, soft border in grid steps of 12 m. */
export const level = (id, type, height, soft = 2) => { let m; return { grid(H, ctx) { m = inside(ctx, ctx.shape(id, type), soft); }, at: (x, z, h, d, k) => m[k] ? h + (height - h) * m[k] : h }; };
