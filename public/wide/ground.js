// Streets, kerbs, pavements and open ground of one square.
import * as THREE from 'three';
let mats = null;
export const layer = {
  name: 'ground', casts: false,
  async preload() { mats ||= { land: new THREE.MeshStandardMaterial({ color: 0x8d877b, roughness: 1 }), road: new THREE.MeshStandardMaterial({ color: 0x3c3d3f, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.DoubleSide }) }; },
  /** Height of the walkable surface outside downtown. */
  at(x, z, wide) { return wide.terrain.at(x, z); },
  *build(t, wide) {
    if (t.core) return null; const g = new THREE.Group(), n = 20, geo = new THREE.PlaneGeometry(t.size, t.size, n, n).rotateX(-Math.PI / 2).translate(t.x + t.size / 2, 0, t.z + t.size / 2), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, wide.terrain.at(p.getX(i), p.getZ(i))); geo.computeVertexNormals();
    const land = new THREE.Mesh(geo, mats.land); land.receiveShadow = true; g.add(land); yield; const v = [], q = (a, b) => v.push(...a, ...b);
    for (const r of t.roads) { if (!r.drivable || r.tunnel) continue; for (let i = 1; i < r.pts.length; i++) { const [a, b] = [r.pts[i - 1], r.pts[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.ceil(L / 6) || 1, nx = -(b[1] - a[1]) / L * r.width / 2, nz = (b[0] - a[0]) / L * r.width / 2; for (let k = 0; k < m; k++) { const P = (u, s) => { const x = a[0] + (b[0] - a[0]) * u / m + nx * s, z = a[1] + (b[1] - a[1]) * u / m + nz * s; return [x, wide.terrain.at(x, z) + 0.03, z]; }, c = P(k + 0.5, 0); if (c[0] < t.x || c[0] >= t.x + t.size || c[2] < t.z || c[2] >= t.z + t.size) continue; const A = P(k, -1), B = P(k, 1), C = P(k + 1, 1), D = P(k + 1, -1); q(A, B); v.push(...C); q(A, C); v.push(...D); } } yield; }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); rg.computeVertexNormals(); const road = new THREE.Mesh(rg, mats.road); road.receiveShadow = true; g.add(road); return g;
  },
};
