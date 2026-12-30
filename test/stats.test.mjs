import test from 'node:test';
import assert from 'node:assert/strict';
import { count, country, declined, driveLog, live, matchLog, startStats } from '../public/stats.js';

test('only the live site is counted', async () => {
  for (const h of ['beirutstandoff.app', 'www.beirutstandoff.app']) assert.ok(live(h));
  for (const h of ['', 'localhost', '127.0.0.1', 'home-turf.example.workers.dev', 'beirutstandoff.app.evil.com', 'xbeirutstandoff.app']) assert.ok(!live(h));
  count('anything'); await startStats(); // does nothing here, and must not throw
});
test('a match is reported once: finished or quit, never both', () => {
  const got = [], log = matchLog((name, p, leaving) => got.push([name, p, !!leaving])), at = { seconds: 61.4, goals: 2, of: 4 };
  log.quit(at); assert.equal(got.length, 0);
  log.begin('protest', 'serail', false); log.finish(at, true); log.quit(at, true);
  log.begin('landed', 'airport', true); log.quit(at, true); log.finish(at, false);
  assert.deepEqual(got.map((g) => g[0]), ['match_started', 'match_finished', 'match_started', 'match_quit']);
  assert.deepEqual(got[1][1], { role: 'protest', place: 'serail', replay: false, won: true, seconds: 61, goals_done: 2, goals_total: 4 });
  assert.equal(got[3][2], true);
});
test('a drive is reported once, with the city and the seconds played', () => {
  const got = [], log = driveLog((name, p, leaving) => got.push([name, p, !!leaving])); log.end({ seconds: 5, landmarks: 0 }); assert.equal(got.length, 0);
  log.begin({ city: 'dubai' }, 2); log.end({ seconds: 90.6, landmarks: 5 }, true); log.end({ seconds: 95, landmarks: 3 });
  assert.deepEqual(got, [['drive_ended', { city: 'dubai', seconds: 91, landmarks: 3 }, true]], 'only what this drive found');
});
test('only the country is taken from the Cloudflare reply', () => {
  assert.deepEqual(country('ip=203.0.113.9\nloc=LB\ntls=TLSv1.3\n'), { $geoip_country_code: 'LB', $geoip_country_name: 'Lebanon' });
  assert.deepEqual(country('loc=XX\n'), {}); assert.deepEqual(country('<html>'), {});
});
test('Do Not Track and Global Privacy Control are respected', () => {
  assert.ok(declined({ doNotTrack: '1' })); assert.ok(declined({ globalPrivacyControl: true })); assert.ok(!declined({ doNotTrack: null })); assert.ok(!declined(undefined));
});
