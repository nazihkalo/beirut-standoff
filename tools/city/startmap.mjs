// Draws the map on the start page: the whole city in one picture, with the game's own map code. Run it after a bake that changed the roads or the coast.
//   node tools/city/startmap.mjs
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { MAP } from '../../public/startmap.js';
const js = `(async () => {
  const m = game.map, [x0, z0, x1, z1] = ${JSON.stringify(MAP.box)}, s = 0.25, S = 2048, W = (x1 - x0) * s, H = (z1 - z0) * s, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d');
  for (let i = Math.floor(x0 / S); i * S < x1; i++) for (let j = Math.floor(z0 / S); j * S < z1; j++) x.drawImage(m.paint(1, i, j).c, (i * S - x0) * s, (j * S - z0) * s);
  const out = (w, q) => { const d = Object.assign(document.createElement('canvas'), { width: w, height: Math.round(w * H / W) }), y = d.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(c, 0, 0, d.width, d.height); return d.toDataURL('image/webp', q).split(',')[1]; };
  return [out(W, 0.72), out(W / 2, 0.72), m.box];
})()`;
const text = execFileSync('node', ['tools/city/shot.mjs', '--eval', js], { maxBuffer: 1e8 }).toString(), [big, small, box] = JSON.parse(text.split('\n').find((l) => l.startsWith('[')));
for (const [name, data] of [['beirut', big], ['beirut-s', small]]) { const b = Buffer.from(data, 'base64'); writeFileSync(`public/assets/start/${name}.webp`, b); console.log(name, Math.round(b.length / 1000), 'kB'); } console.log('the map goes from', box.join(', '));
