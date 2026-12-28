// The Icos break: a small heated-tobacco device that people on foot can take out. It changes nothing in the game.
import * as THREE from 'three';
import { headPoint, reachFor, nod } from './people.js';
import { damp, wrap, smokeBreak } from './play.js';

const TALL = 0.15, STICK = 0.085, SHOWS = 0.05, UP = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), w = new THREE.Vector3(), D = new THREE.Vector3(), A = new THREE.Vector3(), T = new THREE.Vector3(), M = new THREE.Vector3();
const AFTER = ['Yalla, back to it.', 'Last one. I promise.', 'That is not smoking, that is Icos.', 'Habibi, you want one?', 'Now I can think.'];

function device() {
  const g = new THREE.Group(), blue = new THREE.MeshStandardMaterial({ color: 0x1f5fae, roughness: 0.35, metalness: 0.45 }), dark = new THREE.MeshStandardMaterial({ color: 0x0f3f7d, roughness: 0.25, metalness: 0.5 }), add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  add(new THREE.CylinderGeometry(0.022, 0.022, TALL * 0.5, 20).scale(1.15, 1, 0.8), blue, 0, TALL * 0.25); add(new THREE.CylinderGeometry(0.022, 0.02, TALL * 0.5, 20).scale(1.15, 1, 0.8), dark, 0, -TALL * 0.25); add(new THREE.CylinderGeometry(0.009, 0.009, 0.006, 16), dark, 0.011, TALL / 2 + 0.002);
  g.lights = [0, 1, 2, 3].map((i) => add(new THREE.BoxGeometry(0.004, 0.006, 0.002), new THREE.MeshBasicMaterial({ color: 0x20303c }), 0, 0.014 + i * 0.01, 0.018)); return g;
}
function tobacco() { const g = new THREE.Group(), part = (len, y, color) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, len, 12), new THREE.MeshStandardMaterial({ color, roughness: 0.8 })); m.position.y = y; g.add(m); }; part(STICK * 0.7, STICK * 0.15, 0xf6f4ee); part(STICK * 0.3, -STICK * 0.35, 0xb98a4e); return g; }

export class Icos {
  constructor(g) { this.g = g; this.on = false; this.t = 0; this.fade = 0; this.k = 0; this.swing = 0; }
  /** I takes it out, and puts it away again. */
  press() {
    const { g } = this, me = g.me, s = g.standoff; if (this.on) return this.stop(); if (me.state !== 'foot' || me.down || me.y) return; if (s && !s.live) return;
    if (s && (s.side === 'protest' || s.side === 'forces')) return g.ui.toast('No Icos on duty'); if (s?.trip?.on && s.trip.how === 'head') return g.ui.toast('Put your suitcase down first');
    this.kit ||= { box: device(), stick: tobacco() }; this.on = true; this.t = 0; this.fade = 1; this.told = 0; this.breath = 0; this.swing = wrap(me.h + Math.PI - 0.5 - g.yaw); g.audio.click();
  }
  stop() { this.on = false; }
  /** Runs after the walk is posed, so it only has to move the arms and the head. */
  step(dt) {
    const { g } = this, me = g.me, kit = this.kit; if (!kit || (!this.on && !this.fade)) return; const ready = me.state === 'foot' && !me.down && !g.arrest;
    if (!ready || me.y > 0 || me.speed > 6 || (g.standoff?.trip?.on && me.speed > 0.6)) this.on = false; // running, jumping, or a suitcase to pull: put it away
    this.fade = !ready ? 0 : damp(this.fade, this.on ? 1 : 0, 12, dt); if (this.fade < 0.03) this.fade = 0; if (!this.fade) { kit.box.removeFromParent(); kit.stick.removeFromParent(); return; }
    if (this.on) this.t += dt; const b = smokeBreak(this.t), p = me, mesh = p.rig.mesh, d = p.rig.look.dims, hold = b.hold * this.fade, left = b.left * this.fade; if (kit.box.parent !== mesh) mesh.add(kit.box, kit.stick);
    if (b.done) { this.on = false; this.fade = 0; kit.box.removeFromParent(); kit.stick.removeFromParent(); g.say(me, AFTER[Math.floor(Math.random() * AFTER.length)]); return; }
    nod(p, b.out * -0.2 + (b.left + b.heat * (1 - b.lift) * (1 - b.out) * 0.5) * 0.16 * hold); headPoint(p, M.set(0, d.eye - 0.068, d.eyez + 0.012));
    // At the chest the device stands up; at the mouth it points at the lips.
    A.set(0.1, 0.96, -0.12).lerp(v.set(0.3, 0.6, -0.74), b.lift).normalize(); T.copy(M).addScaledVector(A, -(TALL / 2 + SHOWS - 0.008)); D.set(-0.05, d.neck - 0.2 - 0.1 * b.left, 0.3).lerp(T, b.lift);
    const low = 0.05 * b.lift; D.y -= low; D.x -= low * 0.5; D.copy(reachFor(p, 12, D, hold)); D.y += low; D.x += low * 0.5; // held by its lower end, so the hand does not hide it
    kit.box.visible = hold > 0.35; kit.box.position.copy(D); kit.box.quaternion.setFromUnitVectors(UP, A);
    T.copy(D).addScaledVector(A, TALL / 2 + SHOWS - STICK / 2 + (1 - b.inside) * 0.07); if (left > 0.01) { v.copy(T).addScaledVector(A, 0.02); const got = reachFor(p, 8, v, left); if (b.inside < 0.02) T.copy(got).addScaledVector(A, -0.02); } kit.stick.visible = b.inside > 0.02 ? hold > 0.35 : left > 0.35; kit.stick.position.copy(T); kit.stick.quaternion.copy(kit.box.quaternion);
    kit.box.lights.forEach((l, i) => { const lit = b.heat > (i + 0.5) / 4; l.material.color.set(lit ? 0xffffff : 0x20303c); });
    if (b.inside > 0.9 && this.told < 1) { this.told = 1; g.audio.click(); } if (b.heat === 1 && this.told < 2) { this.told = 2; g.audio.tone(880, 0, 0.09, 'sine', 0.07); g.audio.tone(1175, 0.1, 0.14, 'sine', 0.07); }
    if (b.draw && this.puff !== 1) { this.puff = 1; g.audio.hiss('bandpass', 2600, 0.8, 0, 0.6, 0.02); } else if (b.out > 0.5 && this.puff !== 2) { this.puff = 2; g.audio.hiss('bandpass', 900, 0.6, 0, 0.9, 0.05); }
    if (b.out > 0.1 && this.on) for (this.breath += dt * 46 * b.out; this.breath > 1; this.breath--) { // a cloud from the lips, slightly upwards
      headPoint(p, v.set(0, d.eye - 0.068, d.eyez + 0.05)); mesh.localToWorld(v); headPoint(p, w.set(0, d.eye - 0.03, d.eyez + 1.05)); mesh.localToWorld(w).sub(v).normalize(); const r = () => (Math.random() - 0.5) * 0.28, k = 1.1 + Math.random() * 0.6;
      g.fx.emit(v.x, v.y, v.z, { vx: w.x * k + r(), vy: w.y * k + r() + 0.1, vz: w.z * k + r(), t: 1.3 + Math.random() * 0.9, r: 0.86, g: 0.88, b: 0.9, a: 0.2, size: 0.07, grow: 6, drag: 1.7 });
    }
  }
  /** Brings the camera round to the front while you stand still. Returns how far to turn it and how close to come (k: 0 behind, 1 in front). */
  view(dt) { const still = this.on && this.g.me.speed < 0.3 && this.t < 9.6; this.k = damp(this.k, still ? 1 : 0, still ? 2.6 : 4, dt); if (this.k < 0.002) this.k = 0; const k = this.k * this.k * (3 - 2 * this.k); return { turn: this.swing * k, near: 1 - (this.g.camera.aspect < 0.8 ? 0.48 : 0.62) * k, k }; }
}
