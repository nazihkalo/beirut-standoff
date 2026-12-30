// Recognisable buildings of central Beirut other than the mosque. Found by OpenStreetMap id or by latitude and longitude.
import * as THREE from 'three';
import { Arch } from './arch.js';
import { cathedral } from './cathedral.js';
import { square } from './square.js';
import { egg } from './egg.js';
import { nejmeh } from './nejmeh.js';
import { churches } from './churches.js';
import { mural } from './mural.js';
import { legray } from './legray.js';
import { corner } from './corner.js';
import { armenian } from './armenian.js';
import { cemetery, terraces } from './green.js';
import { serail } from './serail.js';
import { asset, handOver } from '../device.js';
import { texture } from '../grab.js';
import { pictures } from '../pictures.js';

const BASE = 'assets/downtown/';
let tex = null;
const SITES = [[cathedral, cemetery, terraces], [square, egg, mural, legray, armenian], [nejmeh, churches, corner], [serail]]; // one set of meshes per group, to keep draw calls down
const near = (w) => { const p = w.toLocal(33.8955, 35.5052); return Math.hypot(p[0], p[1]) < 1500; };

const asked = new WeakMap(); // world -> promise; weak, or the last world would never be freed
/** The landmarks of the rest of the city use the same stone and ask again for the same world: they get the answer that is already on its way. */
export function preload(w) { if (!asked.has(w)) asked.set(w, load(w).catch((e) => { asked.delete(w); throw e; })); return asked.get(w); }
async function load(w) {
  if (!near(w)) return;
  const L = pictures(), get = async (n, srgb) => { const t = await texture(L, asset(BASE + n + '.webp')); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return handOver(t); };
  const sites = Promise.all(SITES.flat().map((s) => s.preload?.(w))), wall = get('wall', true); // everything at once
  const names = ['ashlar', 'smooth', 'tiles', 'egg'], got = await Promise.all(names.flatMap((n) => [get(n, true), get(n + '_n', false)]));
  tex = Object.fromEntries(names.flatMap((n, i) => [[n, got[i * 2]], [n + '_n', got[i * 2 + 1]]]));
  tex.mural = await wall; tex.mural.wrapT = THREE.ClampToEdgeWrapping;
  await sites;
}

export function materials() {
  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), ns = (k) => new THREE.Vector2(k, k);
  return {
    stone: std({ map: tex.ashlar, normalMap: tex.ashlar_n, normalScale: ns(0.8), roughness: 0.88 }),
    trim: std({ map: tex.smooth, normalMap: tex.smooth_n, normalScale: ns(0.5), roughness: 0.8 }),
    roof: std({ map: tex.tiles, normalMap: tex.tiles_n, roughness: 0.85 }),
    concrete: std({ map: tex.smooth, normalMap: tex.smooth_n, roughness: 0.95 }),
    egg: std({ map: tex.egg, normalMap: tex.egg_n, normalScale: ns(1.2), roughness: 0.96, side: THREE.DoubleSide }),
    mural: std({ map: tex.mural, roughness: 0.92 }),
    glass: std({ color: 0x4e5d66, roughness: 0.14, metalness: 0.65 }),
    frame: std({ roughness: 0.6 }), dark: std({ color: 0x16130f, roughness: 1 }),
    iron: std({ color: 0x24211e, roughness: 0.55, metalness: 0.6 }), plain: std({ roughness: 0.9 }),
    canvas: std({ roughness: 0.85, side: THREE.DoubleSide }), metal: std({ roughness: 0.42, metalness: 0.55 }),
  };
}

export function build(scene, w) {
  if (!tex) return;
  const mats = materials(); let total = 0;
  for (const group of SITES) { const A = new Arch(); for (const s of group) s.build(A, w, { scene, mats, tex }); A.build(scene, mats); total += A.tris(); }
  scene.userData.downtownTriangles = Math.round(total);
}
