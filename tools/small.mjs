// Makes public/assets-s: half-size copies of the large pictures, for phones. Run with `npm run small` after changing a picture.
import { createRequire } from 'node:module';
import { mkdir, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const sharp = createRequire(path.join(process.env.PATH.split(path.delimiter).find((p) => /_npx.*\.bin$/.test(p)) || '.', '../../x.js'))('sharp');
const pub = path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), 'public'), out = path.join(pub, 'assets-s');
await rm(out, { recursive: true, force: true }); let total = 0;
for (const dir of ['actors', 'downtown', 'ground', 'light', 'mosque', 'props']) {
  await mkdir(path.join(out, dir), { recursive: true });
  await Promise.all((await readdir(path.join(pub, 'assets', dir))).filter((f) => /\.(webp|jpg)$/.test(f)).map(async (f) => {
    const from = path.join(pub, 'assets', dir, f), m = await sharp(from).metadata(), k = Math.max(m.width, m.height) >= 1024 ? 2 : 1, w = Math.round(m.width / k), h = Math.round(m.height / k), fit = { kernel: k === 2 ? 'linear' : 'nearest', fit: 'fill' };
    let im = sharp(from); // colour and alpha are resized apart, because some alpha channels hold data and not transparency
    if (m.hasAlpha) { const al = await sharp(from).extractChannel(3).resize(w, h, fit).raw().toBuffer(), c = await sharp(from).removeAlpha().resize(w, h, fit).raw().toBuffer(); im = sharp(c, { raw: { width: w, height: h, channels: 3 } }).joinChannel(al, { raw: { width: w, height: h, channels: 1 } }); } else im = im.resize(w, h, fit);
    const r = await (f.endsWith('jpg') ? im.jpeg({ quality: 82, chromaSubsampling: '4:4:4' }) : im.webp({ quality: 84, alphaQuality: 95, exact: true })).toFile(path.join(out, dir, f)); total += r.size;
  }));
}
await import('./people/phone.mjs'); await import('./downtown/statue-pack.mjs');
console.log('phone pictures:', (total / 1e6).toFixed(1), 'MB');
