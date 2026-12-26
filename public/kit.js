// Small helpers shared by every scenery module.
import * as THREE from 'three';

export const rgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };

export class Mesher {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; }
  /** Triangle whose winding is chosen so it faces along `n`. */
  tri(a, b, c, n, col, uv = [0, 0, 0, 0, 0, 0]) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const flip = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] < 0;
    this.p.push(...a, ...(flip ? c : b), ...(flip ? b : c));
    this.n.push(...n, ...n, ...n); this.c.push(...col, ...col, ...col);
    this.u.push(uv[0], uv[1], ...(flip ? [uv[4], uv[5], uv[2], uv[3]] : [uv[2], uv[3], uv[4], uv[5]]));
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    return new THREE.Mesh(g, mat);
  }
}
export const UP = [0, 1, 0];
export const v2 = (r) => r.map((p) => new THREE.Vector2(p[0], p[1]));

/** 160 m squares: meshes split by tile are skipped when out of view. */
export const TILE = 160, tileOf = (x, z) => Math.floor(x / TILE) + ',' + Math.floor(z / TILE);
