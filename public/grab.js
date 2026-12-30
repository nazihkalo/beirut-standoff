// Downloads that survive a bad connection. One lost file out of a hundred used to stop the whole game.
const WAITS = [700, 2500], nap = (ms) => new Promise((r) => setTimeout(r, ms)), short = (url) => String(url).split(/[?#]/)[0].split('/').pop();
/** What the player reads. `file` goes into our counts, so that we can see which download fails. */
const lost = (url, why) => Object.assign(new Error('Part of the game could not be downloaded. Check that you are online and try again.'), { file: short(url), why: String(why?.message || why || 'no answer') });
/** Files that the server no longer has, or that a caller could do without. main.js asks after loading whether that is because the page is from an older version. */
export const missing = new Set();
async function again(url, run, waits) {
  for (let i = 0; ; i++) try { return await run(); } catch (e) { if (e?.final || i >= waits.length) throw e?.final || lost(url, e); await nap(waits[i] * (0.8 + Math.random() * 0.4)); }
}
/** Fetches a file and reads it as `kind` (json, arrayBuffer, blob), three tries in all. A connection can also break halfway, so reading counts as part of a try. */
export const grab = (url, kind, waits = WAITS) => again(url, async () => { const r = await fetch(url); if (!r.ok) { const e = new Error(`status ${r.status}`); if (r.status >= 500 || r.status === 429) throw e; missing.add(short(url)); throw { final: lost(url, e) }; } return r[kind](); }, waits);
/** The same for a texture. Its loader only says that something went wrong, not what. */
export const texture = (loader, url, waits = WAITS) => again(url, () => loader.loadAsync(url), waits);
/** The same for a module of our own code. Only what is lost on the way is worth another try: code that arrived and does not run will not run the next time. */
export const code = (url, load, waits = WAITS) => again(url, async () => { try { return await load(); } catch (e) { throw /dynamically imported module|module script/i.test(e?.message) ? e : { final: e }; } }, waits);
