// Paints the map of the region for the start page of the site with many cities: public/assets/ui/region.jpg, and public/region.js with the cities of docs/middle-east-cities.csv that can be built.
//   node tools/city/region.mjs
// Heights: Terrain Tiles on AWS, the same as for the cities. Coasts and mountains only: borders are left out on purpose.
import { execFileSync } from 'node:child_process';
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CITIES } from '../../public/cities/index.js';
const ROOT = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url)))), RAW = path.join(ROOT, '.cache/region'), Z = 6, X0 = 33, X1 = 46, Y0 = 22, Y1 = 31, W = (X1 - X0) * 256, H = (Y1 - Y0) * 256, OUT = 2200;
await mkdir(RAW, { recursive: true }); const jobs = []; for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) jobs.push([x, y, path.join(RAW, `${String(jobs.length).padStart(3, '0')}.png`)]);
await Promise.all(Array.from({ length: 8 }, async () => { for (let j; (j = jobs.shift());) { const [x, y, f] = j; if (await access(f).then(() => true, () => false)) continue; const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${x}/${y}.png`); if (!r.ok) throw new Error(`tile ${x},${y}: ${r.status}`); await writeFile(f, Buffer.from(await r.arrayBuffer())); } }));
const big = { maxBuffer: 1 << 28 }, rgb = execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(RAW, '%03d.png'), '-vf', `format=rgb24,tile=${X1 - X0}x${Y1 - Y0}`, '-frames:v', '1', '-f', 'rawvideo', '-'], big), h = new Float32Array(W * H);
for (let i = 0; i < W * H; i++) h[i] = rgb[i * 3] * 256 + rgb[i * 3 + 1] + rgb[i * 3 + 2] / 256 - 32768;
const lonAt = (x) => (X0 + x / 256) * 360 / 2 ** Z - 180, latAt = (y) => Math.atan(Math.sinh(Math.PI * (1 - 2 * (Y0 + y / 256) / 2 ** Z))) * 180 / Math.PI;
// Water: below the sea, joined to a large body of it. The Caspian lies 28 m lower; the Qattara Depression is below the sea and dry.
const wet = new Uint8Array(W * H); for (let y = 0; y < H; y++) { const la = latAt(y); for (let x = 0; x < W; x++) { const lo = lonAt(x), i = y * W + x; wet[i] = h[i] <= (lo > 45 && la > 36 ? -27 : 0) && !(lo > 25.5 && lo < 30 && la > 28 && la < 30.75) ? 1 : 0; } }
const seen = new Uint8Array(W * H), stack = new Int32Array(W * H); for (let s = 0; s < W * H; s++) { if (!wet[s] || seen[s]) continue; let n = 0, k = 0; stack[n++] = s; seen[s] = 1; while (k < n) { const i = stack[k++], x = i % W; for (const j of [x && i - 1, x < W - 1 && i + 1, i - W, i + W]) if (j > 0 && j < W * H && wet[j] && !seen[j]) { seen[j] = 1; stack[n++] = j; } } if (n < 4000) for (let q = 0; q < n; q++) wet[stack[q]] = 0; }
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), LOW = [38, 46, 48], HIGH = [98, 88, 70], SEA = [15, 32, 41], SHELF = [24, 54, 65], pix = Buffer.alloc(W * H * 3);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = y * W + x, r = h[Math.min(W - 1, x + 1) + y * W] - h[Math.max(0, x - 1) + y * W], d = h[x + Math.min(H - 1, y + 1) * W] - h[x + Math.max(0, y - 1) * W];
  let c; if (wet[i]) c = mix(SHELF, SEA, Math.min(1, Math.max(0, -h[i]) / 900) ** 0.5); else { const light = Math.max(-0.5, Math.min(0.75, (r + d) / 1500)); c = mix(LOW, HIGH, Math.min(1, Math.max(0, h[i]) / 2600) ** 0.8).map((v) => v * (1 + light)); }
  for (let k = 0; k < 3; k++) pix[i * 3 + k] = Math.max(0, Math.min(255, c[k]));
}
const to = path.join(ROOT, 'public/assets/ui/region.jpg'); execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-i', '-', '-vf', `scale=${OUT}:-2:flags=area`, '-q:v', '4', to], { ...big, input: pix });
const [head, ...rows] = (await readFile(path.join(ROOT, 'docs/middle-east-cities.csv'), 'utf8')).replace(/^\uFEFF/, '').trim().split(/\r?\n/).map((l) => l.split(',')), col = (n) => head.indexOf(n), built = new Set(Object.values(CITIES).map((c) => c.name));
// Only cities with enough street photos to build from: at least half the roads of the best 1.2 km square, and a tenth of those within 3 km of the centre, where the landmarks are. Beirut had 85% and 57%.
// LEFT_OUT: the owner's choice, whatever the photos say.
const LEFT_OUT = ['Haifa', 'Tel Aviv', 'Jerusalem', 'Beersheba'], enough = (r) => +r[col('best_spot_photo_pct')] >= 50 && +r[col('centre_3km_roads_with_photo_pct')] >= 10; for (const n of LEFT_OUT) if (!rows.some((r) => r[col('city')] === n)) throw new Error('no such city: ' + n);
const list = rows.filter((r) => enough(r) && !LEFT_OUT.includes(r[col('city')])).map((r) => [r[col('city')], r[col('city_ar')], +(+r[col('lat')]).toFixed(3), +(+r[col('lon')]).toFixed(3)]).filter((r) => !built.has(r[0])); if (list.some((r) => !(r[2] > 5 && r[3] > 5))) throw new Error('a city without a place');
await writeFile(path.join(ROOT, 'public/region.js'), `// Written by tools/city/region.mjs. BOX: what assets/ui/region.jpg shows, in web map tiles of zoom ${Z}. LATER: cities that can be built but are not yet, [name, Arabic name, lat, lon].\nexport const BOX = { z: ${Z}, x0: ${X0}, x1: ${X1}, y0: ${Y0}, y1: ${Y1} };\nexport const LATER = [\n${list.map((r) => '  ' + JSON.stringify(r)).join(',\n')},\n];\n`);
console.log(list.length, 'cities to come;', W, H);
