// Posing people is a third of a phone's work in a crowd. The quick sums in people.js must give exactly what three.js gives when it is asked for every bone, as the game did before.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { WallGrid } from '../public/world.js';

// The bodies are the real ones; only their pictures are left out.
const web = { fetch: async (u) => { const b = await readFile(u); return { ok: true, json: async () => JSON.parse(b), arrayBuffer: async () => new Uint8Array(b).buffer, blob: async () => b }; }, createImageBitmap: async () => ({ width: 16, close() {} }),
  OffscreenCanvas: class { getContext() { return { clearRect() {}, drawImage() {}, getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) }; } } };
const was = Object.fromEntries(Object.keys(web).map((k) => [k, globalThis[k]])); Object.assign(globalThis, web);
const P = await import('../public/people.js'); await P.preload(); Object.assign(globalThis, was);

// The slow way, word for word as it was.
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3();
function slowReach(rig, up, goal) {
  const [u, l, h] = [rig.bones[up], rig.bones[up + 1], rig.bones[up + 2]], m = rig.mesh; goal = m.localToWorld(goal);
  for (let k = 0; k < 6; k++) for (const b of [l, u]) {
    b.updateWorldMatrix(true, true); va.setFromMatrixPosition(b.matrixWorld); vb.setFromMatrixPosition(h.matrixWorld).sub(va).normalize(); vc.copy(goal).sub(va).normalize(); qa.setFromUnitVectors(vb, vc);
    b.getWorldQuaternion(qb); qb.premultiply(qa); b.parent.getWorldQuaternion(qa).invert(); b.quaternion.copy(qb.premultiply(qa));
  }
}
function slowReachFor(p, up, goal, w) {
  const r = p.rig, m = r.mesh, L = (b, o) => m.worldToLocal(o.setFromMatrixPosition(r.bones[b].matrixWorld)), palm = new THREE.Vector3(), arm = new THREE.Vector3(), to = new THREE.Vector3();
  const now = () => { L(up + 2, palm); arm.copy(palm).sub(L(up + 1, to)).normalize(); return palm.addScaledVector(arm, 0.08); };
  to.copy(now()).lerp(goal, w); const at = to.clone(); for (let i = 0; i < 3; i++) { now(); slowReach(r, up, to.copy(at).addScaledVector(arm, -0.08)); m.updateWorldMatrix(true, true); } return now();
}
function slowNod(p, a) { const { mesh, bones } = p.rig, b = bones[6]; b.parent.getWorldQuaternion(qa); mesh.getWorldQuaternion(qb); qa.premultiply(qb.invert()).invert(); b.quaternion.premultiply(qb.setFromAxisAngle(vc.set(1, 0, 0).applyQuaternion(qa), a)); }

const turns = (p) => p.rig.bones.flatMap((b) => b.quaternion.toArray()), put = (p, t) => p.rig.bones.forEach((b, i) => b.quaternion.fromArray(t, i * 4)), gap = (a, b) => a.reduce((m, v, i) => Math.max(m, Math.abs(v - b[i])), 0);
/** Someone in a tilted car, wide or narrow for their height: the hardest case, because their bones are then a little skewed. */
function someone(look, thin) { const p = P.makePerson({ look }), car = new THREE.Group(); car.position.set(812, 14, -1903); car.rotation.set(0.06, 0.7, 0.04); car.add(p.root); p.root.scale.setScalar(0.9); p.rig.mesh.scale.set(thin, 1.05, thin); return p; }

test('hands and heads end up exactly where they did, on every body and in every pose', () => {
  let worst = 0, moved = 0; for (const look of ['hero', 'cop', 'suit', 'tee', 'long', 'white', 'elder', 'denim', 'jacket', 'long2', 'tee2', 'f_tee', 'f_pony', 'f_shirt', 'f_bob', 'f_lady', 'hijab', 'abaya', ...Object.keys(P.OUTFITS)]) for (const thin of [1.05, 0.98]) for (const mode of ['move', ...P.POSES]) {
    const p = someone(look, thin); for (let i = 0; i < 8; i++) P.animatePerson(p, 0.05, { mode, speed: 1.4, treadmill: true, turn: 0.4 }); p.root.updateWorldMatrix(true, true); const from = turns(p);
    for (const [up, goal] of [[12, [-0.3, 1.72, -0.12]], [8, [0.13, 1.05, 0.44]], [12, [-0.15, 0.6, 0.45]], [8, [0.42, 1.83, 0.12]]]) {
      put(p, from); p.root.updateWorldMatrix(true, true); const slow = slowReachFor(p, up, new THREE.Vector3(...goal), 1).toArray(), a = turns(p);
      put(p, from); p.root.updateWorldMatrix(true, true); const quick = P.reachFor(p, up, new THREE.Vector3(...goal), 1).toArray(), b = turns(p); worst = Math.max(worst, gap(a, b), gap(slow, quick)); moved = Math.max(moved, gap(from, b));
    }
    put(p, from); slowNod(p, 0.3); const a = turns(p); put(p, from); P.nod(p, 0.3); worst = Math.max(worst, gap(a, turns(p)));
  }
  assert.ok(moved > 0.1, 'the arms really moved'); assert.ok(worst < 1e-9, `off by ${worst}`);
});
test('posing one person does not work out the whole body again for every turn of a bone', () => {
  const real = THREE.Object3D.prototype.updateWorldMatrix; let n = 0; const p = someone('tee', 1); P.animatePerson(p, 0.05, { mode: 'bench' });
  THREE.Object3D.prototype.updateWorldMatrix = function (...a) { n++; return real.apply(this, a); }; try { for (const mode of ['move', 'bench', 'sit', 'ride', 'phone']) P.animatePerson(p, 0.05, { mode, hold: { r: [-0.3, 1.7, 0.1], l: [0.1, 1, 0.4] } }); } finally { THREE.Object3D.prototype.updateWorldMatrix = real; }
  assert.ok(n < 150, `${n} matrices for five poses`);
});
test('walls near a box: each one once, in the same order as ever', () => {
  let s = 7; const r = (a) => ((s = (s * 16807) % 2147483647) / 2147483647) * a, g = new WallGrid(); for (let i = 0; i < 900; i++) { const x = r(400) - 200, z = r(400) - 200; g.add([x, z], [x + r(60) - 30, z + r(60) - 30], 5, i); }
  for (let i = 0; i < 500; i++) { const x = r(400) - 200, z = r(400) - 200, w = r(i % 2 ? 1 : 70), old = new Set(); g.each(x, z, x + w, z + w, (k) => { for (const q of g.map.get(k) || []) old.add(q); }); assert.deepEqual([...g.near(x, z, x + w, z + w)].map((q) => q.owner), [...old].map((q) => q.owner)); }
  const all = g.near(-200, -200, 200, 200), few = g.near(0, 0, 1, 1); assert.equal(new Set(all).size, all.length); assert.ok(Array.isArray(few), 'no new set for every question'); assert.deepEqual([...g.near(5000, 5000, 5001, 5001)], []);
});

/** A street with a camera at eye height that looks along +z, and people who are posed once per picture. */
function street() {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 1000), waiting = new Set(), at = (x, z) => { const p = P.makePerson({ look: 'tee' }); scene.add(p.root); p.root.position.set(x, 0, z); return p; };
  const look = (yaw) => { cam.position.set(0, 1.7, 0); cam.lookAt(Math.sin(yaw), 1.7, Math.cos(yaw)); cam.updateMatrixWorld(); }, step = (p, dt = 1 / 60, how = {}) => P.animatePerson(p, dt, { speed: 1.4, treadmill: true, later: waiting, ...how }), draw = () => P.posePeople(waiting, cam); look(0); return { at, look, step, draw, waiting };
}
test('someone in sight gets one new pose per picture, however many steps the game took', () => {
  const s = street(), p = s.at(0, 6); s.step(p); s.draw(); const a = turns(p); for (let i = 0; i < 3; i++) s.step(p); assert.equal(gap(a, turns(p)), 0, 'nothing is worked out in between'); s.draw(); assert.ok(gap(a, turns(p)) > 1e-3); assert.equal(p.rig.wait, 0); assert.equal(s.waiting.size, 0);
});
test('someone out of sight keeps up roughly, and is up to date in the very picture in which the view turns to them', () => {
  const s = street(), near = s.at(0, -12), far = s.at(0, -45); s.look(Math.PI / 2); for (const p of [near, far]) { s.step(p); s.draw(); } let n = 0, m = 0;
  for (let i = 0; i < 120; i++) { const a = turns(near), b = turns(far); s.step(near); s.step(far); s.draw(); if (gap(a, turns(near))) n++; if (gap(b, turns(far))) m++; } assert.ok(n >= 13 && n <= 17, `${n} poses in two seconds nearby`); assert.ok(m >= 4 && m <= 6, `${m} far off`);
  s.step(near); s.draw(); assert.ok(near.rig.wait > 0); s.look(Math.PI); s.draw(); assert.equal(near.rig.wait, 0);
});
test('a shadow that falls into the picture moves as smoothly as its owner would', () => {
  const s = street(), sun = new THREE.Vector3(-0.77, 0, 0.64).normalize(), away = Math.atan2(-sun.x, -sun.z), p = s.at(sun.x * 5.5, sun.z * 5.5), q = s.at(-sun.z * 9 + sun.x * 9, sun.x * 9 + sun.z * 9); s.look(away); // the sun is behind the camera, and so is p, whose shadow lies in front of it
  for (let i = 0; i < 30; i++) { s.step(p); s.step(q); s.draw(); assert.equal(p.rig.wait, 0); } assert.ok(s.waiting.has(q), 'the shadow of the other one stays out of the picture');
});
test('nobody who is posed at once is posed again from an older wish, and nobody who has left is kept', () => {
  const s = street(), p = s.at(0, -20), q = s.at(0, -20); s.step(p, 1 / 60, { mode: 'down' }); s.step(q); s.draw(); s.step(p, 1 / 60, { mode: 'down' }); s.step(q); s.draw(); P.animatePerson(p, 1 / 60, { mode: 'stand' }); const a = turns(p); q.root.parent.remove(q.root); s.look(Math.PI); s.draw(); assert.equal(gap(a, turns(p)), 0); assert.equal(s.waiting.size, 0);
  const c = s.at(0, 5); c.stay = { act() { c.busy = true; } }; s.step(c, 0.1); assert.ok(c.busy, 'hands that hold a cup are posed with the step, because the cup is placed in it'); assert.equal(s.waiting.size, 0);
});
