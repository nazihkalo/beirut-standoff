// Paints what kind of land lies where, for the view into the distance: public/wide/far-land.webp and the smaller far-land-s.webp for phones, sea left transparent.
// Run it after bake.mjs: node tools/city/farland.mjs. Needs Chrome.
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { deflateSync, crc32 } from 'node:zlib';
const IN = new URL('../../public/places/city/', import.meta.url), city = JSON.parse(await readFile(new URL('city.json', IN))), sea = await readFile(new URL('sea.bin', IN)), { sw: W, sd: H, sea: S, x0, z0, tile: T } = city;
const COLS = { sea: '000000', land: '837d72', yard: '8a867c', plaza: 'a49c8a', parking: '6c6a66', cemetery: '868a6a', wood: '4c5a36', pitch: '66814a', grass: '727b48', pool: '4c9aac', dirt: '9c8560', sand: 'cbb788', rock: '9c8f76', apron: '5c5d5e', water: '35525a' }, KINDS = Object.keys(COLS);
const px = new Uint8Array(W * H).fill(1), all = [];
for (const f of await readdir(new URL('tiles/', IN))) { const t = JSON.parse(await readFile(new URL('tiles/' + f, IN))); for (const a of t.a || []) { const k = KINDS.indexOf(a.k); if (k < 0) { console.warn('no colour for', a.k); continue; } const ring = (p) => { const o = []; for (let i = 0; i < p.length; i += 2) o.push([(p[i] / 10 + t.i * T - x0) / S, (p[i + 1] / 10 + t.j * T - z0) / S]); return o; }; const pts = ring(a.p); let s = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; s += p[0] * q[1] - q[0] * p[1]; }); if (Math.abs(s) / 2 * S * S > 4e6) continue; /* outlines cut open by the edge of the download, and the city limits */ all.push({ k, s: Math.abs(s), rings: [pts, ...(a.o || []).map(ring)] }); } }
all.sort((a, b) => b.s - a.s); // small places lie on top of large ones
for (const a of all) {
  const zs = a.rings[0].map((p) => p[1]); for (let y = Math.max(0, Math.floor(Math.min(...zs))); y <= Math.min(H - 1, Math.max(...zs)); y++) {
    const cut = []; for (const r of a.rings) for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length], v = y + 0.5; if ((p[1] > v) !== (q[1] > v)) cut.push(p[0] + (q[0] - p[0]) * (v - p[1]) / (q[1] - p[1])); }
    cut.sort((p, q) => p - q); for (let c = 0; c + 1 < cut.length; c += 2) for (let x = Math.max(0, Math.round(cut[c])); x < Math.min(W, Math.round(cut[c + 1])); x++) px[y * W + x] = a.k;
  }
}
for (let i = 0; i < px.length; i++) if (sea[i >> 3] >> (i & 7) & 1) px[i] = 0;
const raw = Buffer.alloc((W + 1) * H); for (let y = 0; y < H; y++) raw.set(px.subarray(y * W, (y + 1) * W), y * (W + 1) + 1);
const chunk = (name, d) => { const b = Buffer.alloc(d.length + 12); b.writeUInt32BE(d.length, 0); b.write(name, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, d.length + 8)), d.length + 8); return b; }, head = Buffer.alloc(13); head.writeUInt32BE(W, 0); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 3;
const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('PLTE', Buffer.from(Object.values(COLS).join(''), 'hex')), chunk('tRNS', Buffer.from([0])), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);

// Houses with their shade, and roads, are drawn on top by a browser. This takes a slow phone half a minute, so the game gets the finished picture.
/** The land from above: kinds of ground, buildings with the shade they throw, and roads. */
function paint(wide, picture, k, SUN_DIR) {
  const { city } = wide, W = Math.round(city.sw * city.sea * k), H = Math.round(city.sd * city.sea * k), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  x.imageSmoothingQuality = 'high'; x.drawImage(picture, 0, 0, W, H); x.globalCompositeOperation = 'source-atop'; x.setTransform(k, 0, 0, k, -city.x0 * k, -city.z0 * k); x.lineCap = 'butt'; x.lineJoin = 'round';
  const a = city.far, n = a[0]; let at = 1 + n * 3, total = 0; for (let q = 0; q < n; q++) total += a[3 + q * 3];
  const sun = Math.hypot(SUN_DIR.x, SUN_DIR.z), dx = -SUN_DIR.x / sun, dz = -SUN_DIR.z / sun, shade = Array.from({ length: 8 }, () => new Path2D()), roof = new Path2D();
  for (let q = 0; q < total; q++) { const h = Math.min(60, a[at + 2] / 2), e = a[at + 3]; let cx = 0, cz = 0, w = 0; at += 4; for (let v = 0; v < e; v++) { const px = a[at + v * 2] / 2, pz = a[at + v * 2 + 1] / 2; cx += px / e; cz += pz / e; if (v) roof.lineTo(px, pz); else roof.moveTo(px, pz); } roof.closePath();
    for (let v = 0; v < e; v++) w = Math.max(w, Math.abs((a[at + v * 2] / 2 - cx) * dz - (a[at + v * 2 + 1] / 2 - cz) * dx)); at += e * 2; const p = shade[Math.min(7, Math.round(w / 3))]; p.moveTo(cx, cz); p.lineTo(cx + dx * h * 1.5, cz + dz * h * 1.5); }
  const roads = (test, col, wide_) => { const by = new Map(); for (const r of city.roads) if (!r.tunnel && test(r)) { const w = Math.max(wide_, Math.round(r.width)); if (!by.has(w)) by.set(w, new Path2D()); const p = by.get(w); r.pts.forEach((v, i) => (i ? p.lineTo(...v) : p.moveTo(...v))); } x.strokeStyle = col; for (const [w, p] of by) { x.lineWidth = w; x.stroke(p); } };
  roads((r) => r.drivable && !/^(motorway|trunk|primary|secondary)/.test(r.kind), '#55524c', 5); roads((r) => /^(motorway|trunk|primary|secondary)/.test(r.kind), '#47474a', 9);
  x.strokeStyle = 'rgba(30,30,38,.42)'; shade.forEach((p, i) => { x.lineWidth = Math.max(4, i * 6); x.stroke(p); }); x.fillStyle = '#6d675c'; x.fill(roof);
  return c;
}
const PORT = 4200 + Math.floor(Math.random() * 3000), dir = await mkdtemp(path.join(tmpdir(), 'land-')), server = spawn('node', ['server.mjs'], { cwd: new URL('../../', import.meta.url), env: { ...process.env, PORT }, stdio: 'ignore' });
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--disable-extensions', 'about:blank']);
try {
  const url = await new Promise((r, no) => { let t = ''; chrome.stderr.on('data', (d) => { t += d; const m = /ws:\/\/\S+/.exec(t); if (m) r(m[0]); }); setTimeout(() => no(new Error('Chrome did not start')), 20000); });
  const tab = (await (await fetch('http://' + new URL(url).host + '/json/list')).json()).find((t) => t.type === 'page' && !t.url.startsWith('chrome-extension')), ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
  let n = 0; const wait = new Map(); ws.onmessage = (m) => { const d = JSON.parse(m.data); wait.get(d.id)?.(d); }; const send = (method, params) => new Promise((r) => { wait.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); });
  await send('Page.navigate', { url: `http://localhost:${PORT}/` }); await new Promise((r) => setTimeout(r, 2500));
  const job = `(async () => { const { loadCity } = await import('/wide/data.js'), { SUN_DIR } = await import('/sky.js'), i = new Image(); i.src = 'data:image/png;base64,${png.toString('base64')}'; await i.decode(); const city = await loadCity(), out = []; ${paint} for (const k of [0.25, 0.125]) out.push(paint({ city }, i, k, SUN_DIR).toDataURL('image/webp', 0.86).split(',')[1]); return out; })()`;
  const r = await send('Runtime.evaluate', { expression: job, awaitPromise: true, returnByValue: true }); if (!r.result?.result?.value) throw new Error(JSON.stringify(r).slice(0, 500));
  for (const [q, name] of [[0, 'far-land.webp'], [1, 'far-land-s.webp']]) { const b = Buffer.from(r.result.result.value[q], 'base64'); await writeFile(new URL('../../public/wide/' + name, import.meta.url), b); console.log(name, (b.length / 1e3).toFixed(0) + ' kB'); }
} finally { chrome.kill(); server.kill(); await new Promise((r) => setTimeout(r, 300)); await rm(dir, { recursive: true, force: true }).catch(() => {}); }
process.exit(0);
