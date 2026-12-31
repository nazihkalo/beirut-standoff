import test from 'node:test';
import assert from 'node:assert/strict';
import { cat, catFile, traits } from '../public/cats.js';
import { newCode } from '../public/friends-rules.js';

test('a code always gives the same cat, and other codes give other cats', () => {
  assert.equal(cat('abcd2345'), cat('abcd2345')); assert.notEqual(cat('abcd2345'), cat('abcd2346'));
  const codes = Array.from({ length: 2000 }, () => newCode()), all = new Set(codes.map(cat)); assert.ok(all.size > 1980, `${all.size} different cats for 2000 players`);
  const seen = {}; for (const c of codes) for (const [k, v] of Object.entries(traits(c))) (seen[k] ||= new Map()).set(v, (seen[k].get(v) || 0) + 1);
  for (const [k, m] of Object.entries(seen)) { const n = [...m.values()]; assert.ok(m.size > 1 && Math.min(...n) > 2000 / m.size / 2, `${k} is picked evenly: ${n}`); }
});
test('every cat is a sound drawing, and nothing of the text it came from gets in', () => {
  for (let i = 0; i < 500; i++) { const s = cat(newCode()); assert.ok(!/undefined|NaN|null|\[object/.test(s), s); assert.equal(s.match(/<g/g).length, s.match(/<\/g>/g).length); assert.ok(s.length < 6000); }
  for (const odd of ['', undefined, '"><script>x</script>']) { assert.ok(!cat(odd).includes('script')); assert.match(catFile(odd), /^data:image\/svg\+xml,%3Csvg[^"<> ]+$/); }
});
