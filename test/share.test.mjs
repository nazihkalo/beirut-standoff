import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { CARDS, cardFile, shareLink, shareText } from '../public/share.js';
test('every share picture is there, with a small copy, a name and a message', () => {
  const pub = new URL('../public', import.meta.url).pathname; assert.equal(new Set(CARDS.map((c) => c.id)).size, CARDS.length);
  for (const c of CARDS) { assert.match(c.id, /^[a-z]+$/); assert.ok(existsSync(pub + cardFile(c.id)), c.id); assert.ok(existsSync(`${pub}/assets/cards/${c.id}-s.jpg`), c.id); assert.ok(c.name); assert.equal(shareText({ side: null, card: c.id }), c.line); }
});
test('a chosen picture gives the link its own page and keeps the challenge', () => {
  assert.equal(shareLink({ card: 'mosque' }), 'https://beirutstandoff.app/c/mosque'); assert.equal(shareLink({ card: 'barricade' }), 'https://beirutstandoff.app/c/barricade'); assert.equal(shareLink({ card: 'egg', side: 'forces', place: 'serail', ms: 90000 }), 'https://beirutstandoff.app/c/egg?side=forces&place=serail&beat=90000');
  for (const card of ['guard', 'now', '../x', '__proto__', undefined]) assert.equal(shareLink({ card, side: 'drive' }), 'https://beirutstandoff.app/?side=drive');
  assert.match(shareText({ side: 'protest', ms: 83460, card: 'egg' }), /1:23\.4/, 'a result is still the message');
});
