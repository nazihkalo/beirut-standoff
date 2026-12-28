// The view into the distance: every building of the city as a plain block, and the land under it. Squares that are built in full take over from their blocks.
import * as THREE from 'three';
export const layer = {
  name: 'far', casts: false,
  start(wide, scene) {
    const a = wide.city.far, n = a[0], mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), cols = ['#d3c8b0', '#c9c1b1', '#beb39c', '#dedad0', '#d6cfc0', '#e2ddd2', '#cbbfa9'].map((c) => new THREE.Color(c)); let at = 1 + n * 3; this.squares = new Map();
    for (let k = 0; k < n; k++) {
      const i = a[1 + k * 3], j = a[2 + k * 3], m = a[3 + k * 3], p = [], c = []; for (let q = 0; q < m; q++) {
        const id = a[at], y0 = a[at + 1] / 2, h = a[at + 2] / 2, e = a[at + 3], r = []; at += 4; for (let v = 0; v < e; v++) { r.push([a[at] / 2, a[at + 1] / 2]); at += 2; } const y = Math.min(...r.map((v) => wide.terrain.at(...v))), lo = y + y0 - (y0 ? 0 : 1), hi = y + h, col = cols[id % cols.length];
        r.forEach((u, v) => { const w = r[(v + 1) % e]; p.push(u[0], lo, u[1], w[0], hi, w[1], w[0], lo, w[1], u[0], lo, u[1], u[0], hi, u[1], w[0], hi, w[1]); }); for (const f of THREE.ShapeUtils.triangulateShape(r.map((v) => new THREE.Vector2(...v)), [])) for (const v of [f[0], f[2], f[1]]) p.push(r[v][0], hi, r[v][1]); while (c.length < p.length) c.push(col.r, col.g, col.b);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const o = new THREE.Mesh(g, mat); mat.side = THREE.DoubleSide; o.name = 'far'; o.matrixAutoUpdate = false; scene.add(o); this.squares.set(i + '_' + j, o);
    }
  },
  step(dt, wide) { if ((this.next = (this.next || 0) - dt) > 0) return; this.next = 0.2; for (const [k, o] of this.squares) o.visible = !wide.tiles.get(k)?.done?.has('buildings'); },
};
