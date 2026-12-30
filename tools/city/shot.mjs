// Takes pictures of the wide city without a window, through Chrome. For checking work, not part of the game.
//   node tools/city/shot.mjs out.jpg 33.8903,35.4703 --eye 40 --dist 120 --from 220      looks at a spot from `from` degrees (compass), `dist` metres away and `eye` metres above the ground
//   node tools/city/shot.mjs out.jpg 33.8903,35.4703 --street 90                          stands on the nearest street, looking towards 90 degrees (1.7 m up)
//   --city dubai   another city than Beirut (ids in public/cities/index.js)
//   --ui   the picture shows the screen as the player sees it, with the map and the texts, after --eval     --page "/?city=dubai"   another address, as it is after 6 seconds, such as the start page
//   --size 1280x800   --errors   (prints page errors; always do this once)   --eval "js"  (runs in the page, prints the result; --gc clears unused memory first)   --lite
// Several places in one go share one page load: give more "file place options" groups separated by a comma argument: a.jpg 33.89,35.47 --eye 40 , b.jpg 33.88,35.48 --street 0
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, stat, utimes, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
const args = process.argv.slice(2), groups = [[]]; for (const a of args) if (a === ',') groups.push([]); else groups.at(-1).push(a);
const opt = (g, k, d) => { const i = g.indexOf('--' + k); return i < 0 ? d : g[i + 1] ?? true; }, all = (k, d) => { for (const g of groups) { const v = opt(g, k); if (v !== undefined) return v; } return d; };
const [W, H] = all('size', '1280x800').split('x').map(Number), port = +all('port', 4200 + Math.floor(Math.random() * 3000)), dir = await mkdtemp(path.join(tmpdir(), 'shot-'));
// Several people may take pictures at once, but only five at a time, or the graphics card chokes.
let slot = null; const free = () => slot && rm(slot, { recursive: true, force: true }); for (const t0 = Date.now(); !slot;) { for (let i = 0; i < 5 && !slot; i++) { const d = path.join(tmpdir(), 'beirut-shot-' + i); try { await mkdir(d); slot = d; } catch { const s = await stat(d).catch(() => null); if (s && Date.now() - s.mtimeMs > 60000) await rm(d, { recursive: true, force: true }); } } if (!slot) { if (Date.now() - t0 > 900000) throw new Error('No free slot for a picture.'); await new Promise((r) => setTimeout(r, 700)); } }
setInterval(() => { const n = new Date(); utimes(slot, n, n).catch(() => {}); }, 15000).unref(); // still at work
let server = null, chrome = null; for (const s of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(s, async () => { chrome?.kill(); server?.kill(); await free(); process.exit(1); }); // stopped from outside: leave no browser behind
 if (!await fetch(`http://localhost:${port}/`).then(() => true, () => false)) { server = spawn('node', ['server.mjs'], { env: { ...process.env, PORT: port }, stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 1200)); }
chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, `--window-size=${W},${H}`, '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--no-first-run', '--disable-extensions', '--mute-audio', '--hide-scrollbars', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', 'about:blank']);
const url = await new Promise((r, no) => { let s = ''; chrome.stderr.on('data', (d) => { s += d; const m = /ws:\/\/\S+/.exec(s); if (m) r(m[0]); }); setTimeout(() => no(new Error('Chrome did not start')), 20000); });
const base = 'http://' + new URL(url).host, tab = (await (await fetch(base + '/json/list')).json()).find((t) => t.type === 'page' && !t.url.startsWith('chrome-extension')), ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
let n = 0; const wait = new Map(), errors = []; ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { wait.get(d.id)?.(d); wait.delete(d.id); } else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); else if (d.method === 'Runtime.consoleAPICalled' && /error|warning/.test(d.params.type)) errors.push(d.params.args.map((a) => a.value ?? a.description).join(' ')); };
const send = (method, params = {}) => new Promise((r) => { const id = ++n; wait.set(id, r); ws.send(JSON.stringify({ id, method, params })); }), run = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'page error'); return r.result?.result?.value; };
let code = 0; try {
  await send('Runtime.enable'); await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false }); await send('Page.navigate', { url: `http://localhost:${port}` + (all('page') ?? `/?side=drive${all('city') ? '&city=' + all('city') : ''}${all('lite') ? '&lite=1' : ''}`) });
  const end = Date.now() + 150000; if (all('page') !== undefined) await new Promise((r) => setTimeout(r, 6000)); else while (!await run('!!window.gameReady').catch(() => false)) { if (Date.now() > end) throw new Error('the game did not load: ' + errors.slice(0, 5).join('\n') + (await run("document.getElementById('status')?.textContent || document.getElementById('l-step')?.textContent"))); await new Promise((r) => setTimeout(r, 400)); }
  if (all('page') === undefined) await run("(async () => { document.getElementById('a-go').click(); await new Promise((r) => setTimeout(r, 1500)); game.paused = true; game.setQuality('high'); for (const e of document.querySelectorAll('body > *:not(canvas)')) if (e.tagName !== 'SCRIPT') e.style.visibility = 'hidden'; })()");
  for (const g of groups) {
    if (!g[0] || g[0].startsWith('--')) throw new Error('Every place starts with the name of its picture: out.jpg 25.19,55.27 --city dubai'); // else it writes a picture called --city
    const [file, place] = g; if (place && !place.startsWith('--')) {
      const [lat, lon] = place.split(',').map(Number), street = opt(g, 'street'), eye = +opt(g, 'eye', 30), dist = +opt(g, 'dist', 90), from = +opt(g, 'from', 180);
      console.log(file, await run(`(async () => { const g = game, w = g.world.wide, [x, z] = g.world.toLocal(${lat}, ${lon}); Object.assign(g.me, { x, z, gx: undefined, gy: undefined }); if (g.car) Object.assign(g.car, { x, z }); await w.settle(x, z, Math.min(380, w.reach - 40)); let info;
        ${street !== undefined ? `let b = null; for (const i of g.g.main) { const n = g.g.nodes[i], d = Math.hypot(n.x - x, n.z - z); if (!b || d < b.d) b = { d, n }; } const a = ${+street} * Math.PI / 180, y = g.y(b.n.x, b.n.z, 1e3) + 1.7; g.freeCamera(b.n.x, y, b.n.z, b.n.x + Math.sin(a) * 20, y + 0.6, b.n.z - Math.cos(a) * 20); Object.assign(g.me, { x: b.n.x, z: b.n.z }); info = { street: g.street()?.latin }; g.me.x = b.n.x + 300;`
        : `const a = ${from} * Math.PI / 180, y = g.y(x, z), px = x + Math.sin(a) * ${dist}, pz = z - Math.cos(a) * ${dist}; g.freeCamera(px, Math.max(w.terrain.at(px, pz), 0) + ${eye}, pz, x, y + ${+opt(g, 'aim', 6)}, z); info = {};`}
        g.camera.fov = ${+opt(g, 'fov', 60)}; g.camera.updateProjectionMatrix(); await w.settle(x, z, Math.min(380, w.reach - 40)); for (const l of w.layers) l.step?.(1, w, g); await new Promise((r) => setTimeout(r, 1500)); return JSON.stringify({ x: Math.round(x), z: Math.round(z), ground: +g.y(x, z).toFixed(1), squares: w.tiles.size, triangles: g.renderer.info.render.triangles, calls: g.renderer.info.render.calls, ...info }); })()`));
      const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 86 }); await writeFile(file, Buffer.from(shot.result.data, 'base64'));
    }
    if (opt(g, 'gc')) await send('HeapProfiler.collectGarbage'); const js = opt(g, 'eval'); if (js) console.log(JSON.stringify(await run(js)));
    if (opt(g, 'ui') || opt(g, 'page') !== undefined) { if (opt(g, 'ui')) await run("for (const e of document.querySelectorAll('body > *')) e.style.visibility = ''; new Promise((r) => setTimeout(r, 900))"); const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 86 }); await writeFile(file, Buffer.from(shot.result.data, 'base64')); }
  }
} catch (e) { console.error(e.message); code = 1; }
if (all('errors') || code) console.log(errors.length ? 'PAGE ERRORS\n' + [...new Set(errors)].slice(0, 12).join('\n') : 'no page errors');
chrome.kill(); server?.kill(); await new Promise((r) => setTimeout(r, 300)); await free(); await rm(dir, { recursive: true, force: true }).catch(() => {}); process.exit(code);
