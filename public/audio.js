// Every sound is synthesised here, except the anthem: that is a recording in assets/sound.
/** Moves a sound setting smoothly. Called at every step of the game: while the sound is not running such calls would queue up for ever and each one takes longer, so they are left out, and so are changes nobody hears. */
function glide(p, v, t, k) { if (p.was !== undefined && Math.abs(v - p.was) <= Math.abs(v) * 0.002 || t === p.at0) return; p.was = v; p.at0 = t; p.setTargetAtTime(v, t, k); }
export class Audio {
  constructor() { this.on = true; this.volume = 0.7; this.radio = false; this.nextBeat = 0; this.beat = 0; this.nextAmb = 0; this.shift = 0; this.vox = new Map(); this.clips = new Map(); this.seen = true; this.playing = false; this.quiet = false; this.asleep = false; this.until = 0; }
  init() {
    if (this.ctx) return this.settle(true);
    const c = this.ctx = new AudioContext(), G = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.connect(c.destination);
    this.out = G(0, comp); this.sfx = G(1, this.out); this.amb = G(this.playing ? 0.55 : 0, this.out); this.music = G(0, this.out); this.muffle = this.filter('lowpass', 20000, 0.5, this.amb);
    // A short impulse of decaying noise gives every sound the same street-canyon echo.
    const L = c.sampleRate * 1.1, ir = c.createBuffer(2, L, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / L) ** 3.5; }
    this.rev = c.createConvolver(); this.rev.buffer = ir; this.rev.connect(G(0.22, this.out)); this.sfx.connect(this.rev);
    const N = c.sampleRate * 3; this.noise = c.createBuffer(1, N, c.sampleRate); const n = this.noise.getChannelData(0); for (let i = 0; i < N; i++) n[i] = Math.random() * 2 - 1;
    // Engine: firing pulse, its octave and a rough upper layer into one shaped filter, plus intake noise.
    const shape = c.createWaveShaper(), curve = new Float32Array(257); for (let i = 0; i < 257; i++) curve[i] = Math.tanh((i / 128 - 1) * 2.2); shape.curve = curve;
    this.engF = this.filter('lowpass', 500, 1.2, this.sfx); this.engG = G(0, this.engF); shape.connect(this.engG); this.eng = [[1, 'sawtooth', 0.5], [0.5, 'triangle', 0.7], [1.503, 'square', 0.13], [2.01, 'sawtooth', 0.12]].map(([k, type, g]) => { const o = c.createOscillator(); o.type = type; o.connect(G(g, shape)); o.start(); return { o, k }; });
    this.intake = this.loop('bandpass', 700, 0.8, this.sfx); this.road = this.loop('lowpass', 380, 0.6, this.sfx); this.wind = this.loop('highpass', 1500, 0.4, this.sfx); this.skid = this.loop('bandpass', 1150, 5, this.sfx);
    // City bed: far traffic rumble and the sea breeze, both breathing slowly.
    for (const [type, f, q, g, rate, depth] of [['lowpass', 210, 0.6, 0.34, 0.07, 0.1], ['bandpass', 620, 0.4, 0.05, 0.05, 0.02], ['highpass', 2600, 0.3, 0.011, 0.11, 0.007]]) { const l = this.loop(type, f, q, this.muffle); l.gain.value = g; const o = c.createOscillator(); o.frequency.value = rate; const d = c.createGain(); d.gain.value = depth; o.connect(d); d.connect(l.gain); o.start(); }
    this.settle();
  }
  /** The one place that decides if the sound engine runs. It costs battery even when it plays silence, so it sleeps while nobody can hear it: sound off, page hidden, or no game and no click to play.
   * Its clock stands still in its sleep. All that is asked for meanwhile would sound at once on waking, so `quiet` turns it away; what the car and the street should sound like is kept for `wake`. `tap` = a tap or key, or a page that came back: only then may a browser that held the sound back be asked again. */
  settle(tap = false) {
    const c = this.ctx; if (!c) return; const was = this.quiet, now = performance.now(); this.quiet = !this.on || !this.seen; clearTimeout(this.timer);
    this.out.gain.setTargetAtTime(this.quiet ? 0 : this.volume * 0.8, c.currentTime, 0.03);
    if (this.quiet || !this.playing && now >= this.until) { if (!this.asleep) this.timer = setTimeout(() => { this.asleep = true; c.suspend().catch(() => {}); }, 250); return; } // first the fade, or it would click
    if (this.asleep || tap && c.state !== 'running') { this.asleep = false; c.resume().catch(() => {}); }
    if (!this.playing) this.timer = setTimeout(() => this.settle(), this.until - now + 5);
    if (was) { if (this.car) this.engine(...this.car); if (this.street) this.world(...this.street); }
  }
  /** Is the page on screen? */
  see(on) { this.seen = on; this.settle(on); }
  /** Is there a game? Without one the city falls silent, and only the clicks in the menu wake the sound. */
  play(on) {
    this.playing = on; if (!on) { this.car = this.street = null; for (const k of this.vox.keys()) this.drop(k); this.until = performance.now() + 1200; }
    if (this.ctx) this.amb.gain.setTargetAtTime(on ? 0.55 : 0, this.ctx.currentTime, 0.15); this.settle();
  }
  /** May a sound of `len` seconds be made now? In the menu this wakes the engine for as long as the sound and its echo last. */
  may(len) { if (!this.ctx || this.quiet) return false; if (!this.playing) { this.until = Math.max(this.until, performance.now() + (len + 1.3) * 1000); this.settle(); } return true; }
  filter(type, f, q, to) { const b = this.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; }
  loop(type, f, q, to) { const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), b = this.filter(type, f, q, g); g.gain.value = 0; s.buffer = this.noise; s.loop = true; s.connect(b); g.connect(to); s.start(0, Math.random() * 2); g.f = b; return g; }
  setVolume(v) { this.volume = v; this.settle(); }
  toggle(on = !this.on) { this.on = on; this.setVolume(this.volume); this.changed?.(on); return on; }
  toggleRadio() { this.radio = !this.radio; this.nextBeat = 0; return this.radio; }
  /** Player's car. speed < 0 means on foot. */
  engine(speed, gas, siren, o = {}) {
    if (!this.ctx) return; this.car = [speed, gas, siren, o]; if (this.quiet) return; const t = this.ctx.currentTime, on = speed >= 0, set = (p, v, k = 0.06) => glide(p, v, t, k), { rpm = 0.2, gear = 1, slip = 0 } = o;
    if (gear !== this.gear) { if (on && gear > this.gear) this.shift = t + 0.13; this.gear = gear; }
    const lift = t < this.shift ? 0.45 : 1, f = 34 + rpm * 118;
    for (const e of this.eng) set(e.o.frequency, f * e.k, 0.045);
    set(this.engF.frequency, 260 + rpm * 900 + (gas ? 900 * rpm : 0)); set(this.engG.gain, on ? (0.1 + rpm * 0.08 + (gas ? 0.07 : 0)) * lift : 0, 0.05);
    set(this.intake.gain, on && gas ? 0.05 * rpm * lift : 0); set(this.road.gain, on ? Math.min(0.32, speed * 0.011) : 0, 0.15); set(this.wind.gain, on ? Math.min(0.06, (speed / 30) ** 2 * 0.05) : 0, 0.2);
    set(this.skid.gain, on ? Math.min(0.3, Math.max(0, slip - 2.5) * 0.06) : 0, 0.05); set(this.skid.f.frequency, 900 + Math.min(500, slip * 40));
    set(this.muffle.frequency, on ? 1300 : 20000, 0.2); set(this.music.gain, on && this.radio ? 0.34 : 0, 0.15);
    if (!on || !this.radio) this.nextBeat = 0; else this.playRadio(t);
  }
  /** Moves the listener, keeps voices on nearby cars (`near` = [{ key, x, z, speed, siren }]) and scatters city sounds. */
  world(cam, yaw, near, car) {
    if (!this.ctx) return; this.street = [cam, yaw, near, car]; if (this.quiet) return; const c = this.ctx, t = c.currentTime, l = c.listener;
    if (l.positionX) { glide(l.positionX, cam.x, t, 0.03); glide(l.positionY, cam.y, t, 0.03); glide(l.positionZ, cam.z, t, 0.03); glide(l.forwardX, Math.sin(yaw), t, 0.03); glide(l.forwardZ, Math.cos(yaw), t, 0.03); l.forwardY.value = 0; }
    const keep = new Set(near.map((n) => n.key));
    for (const k of this.vox.keys()) if (!keep.has(k)) this.drop(k);
    for (const n of near) {
      let v = this.vox.get(n.key);
      if (!v) { const p = this.panner(n.x, n.z), g = c.createGain(), o = c.createOscillator(), s = c.createBufferSource(), b = this.filter('lowpass', n.siren ? 3000 : 420, 0.7, g); g.gain.value = 0; g.connect(p); o.type = n.siren ? 'triangle' : 'sawtooth'; o.connect(b); s.buffer = this.noise; s.loop = true; if (!n.siren) s.connect(b); o.start(); s.start(0, Math.random()); v = { p, g, o, stop: (at) => { o.stop(at); s.stop(at); } }; this.vox.set(n.key, v); }
      glide(v.p.positionX, n.x, t, 0.05); glide(v.p.positionZ, n.z, t, 0.05); glide(v.g.gain, n.siren ? 0.16 : 0.07 + Math.min(0.2, n.speed * 0.02), t, 0.1);
      glide(v.o.frequency, n.siren ? 760 + Math.sin(t * 5.2) * 230 : 38 + n.speed * 5, t, 0.04);
    }
    if (t > this.nextAmb) { // someone, somewhere, is always leaning on a horn
      this.nextAmb = t + 1.2 + Math.random() * 4; const a = Math.random() * 7, r = 35 + Math.random() * 60, x = cam.x + Math.cos(a) * r, z = cam.z + Math.sin(a) * r, k = Math.random();
      if (car && k > 0.35) return;
      if (k < 0.35) this.beep(this.panner(x, z), 330 + Math.random() * 120, 0, 0.12 + Math.random() * 0.3, 0.1);
      else { const p = this.panner(x, z, 12), f = 2600 + Math.random() * 1500, m = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < m; i++) this.tone(f, i * 0.13, 0.09, 'sine', 0.05, p, f * (0.8 + Math.random() * 0.5)); }
    }
  }
  /** Lets the voice of a car fade out. */
  drop(k) { const v = this.vox.get(k), t = this.ctx.currentTime; glide(v.g.gain, 0, t, 0.1); v.stop(t + 0.6); this.vox.delete(k); }
  panner(x, z, y = 1.5) { if (this.quiet) return; const p = this.ctx.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = 7; p.rolloffFactor = 1.3; p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; p.connect(this.sfx); return p; }
  tone(f, at, len, type = 'triangle', g = 0.18, to = this.sfx, end = 0) { if (!this.may(at + len)) return; const t = this.ctx.currentTime + at, o = this.ctx.createOscillator(), a = this.ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (end) o.frequency.exponentialRampToValueAtTime(end, t + len); a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(g, t + Math.min(0.008, len / 4)); a.gain.exponentialRampToValueAtTime(0.0005, t + len); o.connect(a); a.connect(to); o.start(t); o.stop(t + len + 0.02); }
  hiss(type, f, q, at, len, g, to = this.sfx) { if (!this.may(at + len)) return; const c = this.ctx, t = c.currentTime + at, s = c.createBufferSource(), a = c.createGain(), b = this.filter(type, f, q, a); s.buffer = this.noise; s.connect(b); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0005, t + len); a.connect(to); s.start(t, Math.random() * 2); s.stop(t + len + 0.02); }
  beep(to, f, at, len, g) { this.tone(f, at, len, 'square', g * 0.5, to); this.tone(f * 1.26, at, len, 'square', g * 0.5, to); }
  /** Original lo-fi loop in D hijaz: soft bass, brushed drums and a plucked lead that varies every bar. */
  playRadio(t) {
    if (!this.nextBeat) { this.nextBeat = t + 0.05; }
    const S = 60 / 92 / 4, hz = (n) => 146.83 * 2 ** (n / 12), roots = [0, 0, -2, -4], scale = [0, 1, 4, 5, 7, 8, 10, 12, 13, 16];
    while (this.nextBeat < t + 0.25) {
      const b = this.beat++, s = b % 16, bar = b >> 4, r = roots[(bar >> 1) % 4], at = this.nextBeat - t + (s % 2 ? S * 0.16 : 0), M = this.music; this.nextBeat += S;
      if (s === 0 || s === 6 || s === 10) this.tone(115, at, 0.22, 'sine', 0.55, M, 42);
      if (s === 4 || s === 12) this.hiss('bandpass', 1900, 0.8, at, 0.15, 0.3, M);
      if (s % 2 === 0 || s === 7 || s === 15) this.hiss('highpass', 7500, 0.7, at, s % 4 ? 0.04 : 0.08, 0.09, M);
      if ([0, 3, 6, 11, 14].includes(s)) this.tone(hz(r - 12), at, 0.34, 'triangle', 0.4, M);
      if (s === 0) for (const k of [0, 4, 7, 10]) this.tone(hz(r + k), at, S * 15, 'triangle', 0.045, M);
      if (((bar * 7 + s * 5) % 11 < 4 || s === 0) && bar % 8 > 0) { const n = hz(12 + scale[(bar * 3 + s * 7 + (s >> 2)) % scale.length]); this.tone(n, at, 0.42, 'sawtooth', 0.055, M); this.tone(n * 2.003, at, 0.16, 'triangle', 0.05, M); }
    }
  }
  step(surface, run) { const v = run ? 0.2 : 0.11, r = 0.9 + Math.random() * 0.2; if (surface === 'grass') this.hiss('bandpass', 900 * r, 0.6, 0, 0.13, v * 0.9); else { this.tone(95 * r, 0, 0.07, 'sine', v * 1.4, this.sfx, 50); this.hiss('bandpass', (surface === 'stone' ? 2300 : 1300) * r, 1.1, 0, surface === 'stone' ? 0.05 : 0.08, v); } }
  /** Background music at `level`, 0 to 1. It fades out by itself when this stops being called, so a pause, a menu or a new game needs no extra care. */
  band(url, level) {
    if (!this.ctx) return; const t = this.ctx.currentTime, b = this.tune ||= { url, wait: 0, next: 0 }; if (t < b.next && !this.quiet) return; b.next = t + 0.2;
    if (!b.src) {
      if (b.loading || t < b.wait || !level) return; b.loading = true; // kept at 22 kHz: at full rate two minutes would take 27 MB of a phone's memory
      fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((d) => new OfflineAudioContext(1, 1, 22050).decodeAudioData(d)).then((d) => { if (this.tune !== b) return; b.g = this.ctx.createGain(); b.g.gain.value = 0; b.g.connect(this.out); b.src = this.ctx.createBufferSource(); b.src.buffer = d; b.src.loop = true; b.src.connect(b.g); b.src.start(); }).catch(() => { b.loading = false; b.wait = this.ctx.currentTime + 10; }); return;
    }
    if (this.quiet) return; const v = b.g.gain; v.cancelScheduledValues(t); v.setTargetAtTime(level, t, 0.8); v.setTargetAtTime(0, t + 0.6, 0.25);
  }
  /** Ends the music, so the next mission starts it from the top. */
  bandStop() { const b = this.tune; this.tune = null; if (b?.src) { b.src.stop(); b.g.disconnect(); } }
  click() { this.tone(1400, 0, 0.04, 'sine', 0.09); }
  chime() { [587, 740, 880, 1175].forEach((f, i) => { this.tone(f, i * 0.075, 0.5, 'sine', 0.13); this.tone(f * 2, i * 0.075, 0.25, 'sine', 0.04); }); }
  find() { [440, 659, 880].forEach((f, i) => this.tone(f, i * 0.16, 1.1, 'sine', 0.1)); }
  win() { [392, 494, 587, 784, 988].forEach((f, i) => this.tone(f, i * 0.11, 0.8, 'triangle', 0.14)); }
  tick() { this.tone(980, 0, 0.05, 'square', 0.04); }
  fail() { [330, 294, 220].forEach((f, i) => this.tone(f, i * 0.17, 0.5, 'triangle', 0.15)); }
  shutter() { this.hiss('highpass', 3000, 0.7, 0, 0.03, 0.35); this.hiss('highpass', 2200, 0.7, 0.09, 0.045, 0.3); }
  horn(x, z, f = 392) { if (!this.ctx) return; this.beep(x === undefined ? this.sfx : this.panner(x, z), f, 0, 0.42, x === undefined ? 0.16 : 0.3); }
  door() { this.tone(120, 0, 0.12, 'sine', 0.4, this.sfx, 55); this.hiss('bandpass', 1400, 1, 0, 0.06, 0.2); }
  thud(v) { const g = Math.min(0.7, v * 0.045); this.tone(110, 0, 0.24, 'sine', g, this.sfx, 36); this.hiss('lowpass', 1500, 0.7, 0, 0.22, g * 0.8); if (v > 6) for (let i = 0; i < 4; i++) this.tone(1700 + Math.random() * 2600, 0.03 + Math.random() * 0.16, 0.14, 'triangle', g * 0.12); }
}
