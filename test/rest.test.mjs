import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// render.js and game.js need a browser, so the parts under test are taken out of them.
const read = (f) => readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8'), src = read('render.js'), cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i > 0 && j > i, a); return s.slice(i, j).trim(); };
const SETTLE = +/const SETTLE = (\d+);/.exec(src)?.[1], [DOZE, SLEEP] = /const DOZE = (\d+), SLEEP = (\d+);/.exec(src).slice(1).map(Number), DOZING = (SLEEP - SETTLE) / DOZE;
const parts = [cut(src, '\n  follow(x, z', '\n\n  /** Centres each'), cut(src, '\n  allocate() {', '\n    const q = LEVELS') + '\n}', cut(src, '\n  measure() {', '\n\n  dispose()')].join('\n');
const LEVELS = [0, 1, 2, 3].map((k) => ({ k: 1 - k / 10, ao: 0 }));
function view() {
  const at = { now: 1000 }, v = new Function('SETTLE', 'DOZE', 'SLEEP', 'performance', 'document', 'LEVELS', 'BEST', 'pixels', `return new (class {\n${parts}\n})`)(SETTLE, DOZE, SLEEP, { now: () => at.now }, { hasFocus: () => true }, LEVELS, 1, (q) => q.k);
  return Object.assign(v, { at, still: 0, drawn: 0, level: 1, changes: 0, autoQuality: true, focus: { set() {} }, slow: { list: [], good: 0, bad: 0, fails: {}, last: 1000, before: 0, wait: 0 }, setQuality(q) { this.level = q; this.changes++; this.allocate(); }, render() { this.drawn++; this.measure(); } });
}
const run = (v, n, paused, ms = 1000 / 60) => { const was = v.drawn; for (let i = 0; i < n; i++) { v.at.now += ms; v.beat(paused, 1 / 60); } return v.drawn - was; };

test('a paused game draws until the picture has settled, dozes for a while, and then rests', () => {
  const v = view(); assert.equal(run(v, 500, false), 500); assert.ok(SETTLE >= 90, 'the wide shadow map is redrawn every 90 frames'); assert.equal(run(v, SETTLE - 1, true), SETTLE - 1); assert.equal(run(v, 150, true), 150 / DOZE); run(v, SLEEP, true); assert.equal(run(v, 5000, true), 0, 'a long pause costs nothing'); assert.equal(run(v, 1, false), 1, 'the first frame after the pause is drawn');
});
test('whatever changes the picture during a pause gets it drawn again', () => {
  for (const change of ['allocate', 'follow', 'wake']) { const v = view(); run(v, SLEEP, true); assert.equal(run(v, 10, true), 0); v[change](1, 2); assert.equal(run(v, 2 * SLEEP, true), SETTLE + DOZING, change); }
});
test('a rest is no slow frame, however short, and never changes the quality', () => {
  const v = view(); run(v, 50, false); v.slow.list = []; run(v, 300, true); v.slow.list = []; for (let i = 0; i < 100; i++) { v.still = SETTLE + 1; run(v, 6, true); run(v, 1, false); } assert.deepEqual(v.slow.list, []); // 100 rests of a tenth of a second
  run(v, 50, true); v.at.now += 60e3; run(v, 600, false); assert.equal(v.changes, 0); assert.ok(v.slow.list.every((ms) => ms < 17));
  run(v, 400, false, 40); assert.ok(v.changes > 0, 'slow play still lowers it');
});
test('the game loop, a page that comes back and the squares of the city use it', () => {
  const g = read('game.js'), w = read('wide/index.js'), loop = cut(g, '\n  start() {', '\n  dispose()'); assert.match(loop, /this\.view\.beat\(this\.paused/); assert.doesNotMatch(loop, /this\.render\(\)/); assert.match(g, /visibilitychange', \(\) => this\.view\.wake\(\), o\)/); assert.match(g, /\['pointermove', 'pointerdown', 'keydown'\]\) addEventListener\(t, \(\) => this\.view\.wake\(\), \{ \.\.\.o, capture: true/, 'dialogs keep their keys to themselves, so the game listens first');
  const make = (a, b, n) => new Function('performance', 'setTimeout', 'BUDGET', `return { ${cut(w, a, b)} }.${n}`)({ now: () => 0 }, () => {}, 4);
  let woken = 0; const view = { wake: () => woken++ }, t = { key: 'a', group: { add() {} } }, finish = make('\n  finish() {', '\n  /** Bound', 'finish'), show = make('\n  async show(', '\n  /** Does up to', 'show'), job = (n) => ({ next: () => ({ done: !--n }) });
  finish.call({ later: [job(3)], jobs: [], game: { view } }); assert.equal(woken, 1); finish.call({ later: [job(1)], jobs: [] }); return show.call({ met: new WeakSet(), game: { view }, tiles: new Map() }, t, { traverse() {} }, false).then(() => assert.equal(woken, 2));
});
