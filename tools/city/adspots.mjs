// Writes the list of advertising boards that can be rented, public/ads/spots.js. It opens every square of the city in the real game and notes the boards that stand there.
// Run it after anything that moves boards: a bake, or a change to where street furniture goes. Four browsers share the work, so it takes about a minute.
//   node tools/city/adspots.mjs            writes the list, and says which boards are new or gone
//   --lite                                the same for the light game that phones get
//   node tools/city/adspots.mjs --check    only compares. Run it before a release while ads are sold: a rented board that is gone shows nothing
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { writeFileSync } from 'node:fs';
const old = await import('../../public/ads/spots.js').then((m) => m.SPOTS, () => []);
const UNSOLD = ['b-2228_-811']; // these do not stand in the light game, so half the players would never see them. `--check --lite` finds them
const LITE = process.argv.includes('--lite'); // has its own ports, so both checks can run at once
const PARTS = 4, js = (part) => `(async () => {
  const S = await import('/ads/standing.js'), P = await import('/wide/places.js'), g = game, w = g.world.wide, T = w.city.tile, list = P.districts(w.city), out = new Map();
  const road = (x, z, all) => { let best = null, bd = 900; for (const r of all) { if (!(r.latin || r.name) || r.tunnel) continue; for (let i = 1; i < r.pts.length; i++) { const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], dx = bx - ax, dz = bz - az, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), d = (x - ax - dx * u) ** 2 + (z - az - dz * u) ** 2; if (d < bd) { bd = d; best = r; } } } return best ? best.latin || best.name : ''; };
  const note = (b, roads) => { if (out.has(b.id)) return; const area = P.districtAt(list, b.x, b.z)?.name || 'Outskirts'; out.set(b.id, [b.id, area, road(b.x, b.z, roads), +b.faces[0].a.toFixed(2)]); };
  for (const b of S.standing()) if (Math.hypot(b.x, b.z) < 700) note(b, g.world.roads);
  g.paused = true; w.plan = () => {}; for (const [k, t] of [...w.tiles]) w.close(k, t);
  const keys = [...w.known].sort((a, b) => { const p = a.split('_').map(Number), q = b.split('_').map(Number); return p[0] - q[0] || (p[0] % 2 ? q[1] - p[1] : p[1] - q[1]); });
  for (let n = Math.floor(keys.length * ${part} / ${PARTS}); n < Math.floor(keys.length * ${part + 1} / ${PARTS}); n++) {
    const [i, j] = keys[n].split('_').map(Number); await w.open(keys[n], i, j); const t = w.tiles.get(keys[n]); if (!t) throw new Error('square ' + keys[n] + ' did not load');
    while (w.jobs.length) w.work(1000); for (const b of S.standing()) if (b.x >= i * T - 2 && b.x < (i + 1) * T + 2 && b.z >= j * T - 2 && b.z < (j + 1) * T + 2) note(b, t.roads); w.close(keys[n], t);
    if (n % 20 === 0) await new Promise((r) => setTimeout(r));
  }
  return [...out.values()];
})()`;
const run = promisify(execFile), parts = await Promise.all(Array.from({ length: PARTS }, async (_, i) => { const { stdout } = await run('node', ['tools/city/shot.mjs', '-', '--port', String((LITE ? 5220 : 5210) + i), ...(LITE ? ['--lite'] : []), '--eval', js(i)], { maxBuffer: 1e8, timeout: 15 * 60e3 }); return JSON.parse(stdout.split('\n').find((l) => l.startsWith('['))); }));
const spots = [...new Map(parts.flat().map((s) => [s[0], s])).values()].filter((s) => !UNSOLD.includes(s[0])).sort((a, b) => (a[0] < b[0] ? -1 : 1));
const now = new Set(spots.map((s) => s[0])), was = new Set(old.map((s) => s.id)), gone = [...was].filter((i) => !now.has(i)), fresh = [...now].filter((i) => !was.has(i));
console.log(`${spots.length} boards (${spots.filter((s) => s[0][0] === 'b').length} big), ${fresh.length} new, ${gone.length} gone${gone.length ? ': ' + gone.join(' ') : ''}`);
if (process.argv.includes('--check')) process.exit(gone.length ? 1 : 0);
const areas = [...new Set(spots.map((s) => s[1]))].sort();
writeFileSync('public/ads/spots.js', `// Every advertising board that can be rented. Written by tools/city/adspots.mjs, do not edit.
// [name, area, street, the way it looks]. The name holds the place: metres east and south of downtown.
const AREAS = ${JSON.stringify(areas)};
export const SPOTS = [
${spots.map(([id, area, street, a]) => JSON.stringify([id, areas.indexOf(area), street, a])).join(',\n')}
].map(([id, area, street, a]) => { const [x, z] = id.slice(1).split('_').map(Number); return { id, kind: id[0] === 'b' ? 'big' : 'street', x, z, a, area: AREAS[area], street }; });
export const SPOT = new Map(SPOTS.map((s) => [s.id, s]));
`);
