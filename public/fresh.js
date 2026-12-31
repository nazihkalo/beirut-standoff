// Loaded before everything else. Makes sure that the page and the code come from the same version, and reports what breaks.
// A phone can bring back a page from hours ago and fetch today's code for it. Then buttons are missing, and nothing works until a reload.
import { count, startStats } from './stats.js';
export const BUILD = 'dev'; // cloudflare/build.mjs puts the version here, on the page, and in version.txt

/** Should this page be loaded again? Once per version at most, so that it can never go round in circles. */
export const stale = (page, code, tried) => code !== 'dev' && page !== code && tried !== code;
const KEY = 'turf:fresh', box = () => { try { return globalThis.sessionStorage; } catch { return null; } };
/** Loads the page again. False if that was already tried, or cannot be remembered. */
export function renew(why, build = BUILD) {
  const s = box(); try { if (!s || s.getItem(KEY) === build) return false; s.setItem(KEY, build); if (s.getItem(KEY) !== build) return false; } catch { return false; }
  try { s.setItem(KEY + ':why', why); } catch {} setTimeout(() => location.reload(), why === 'old page' ? 0 : 1200); return true; // the new page reports it, this one has no time left
}
/** Has a newer version come out since this page was opened? */
export async function outdated() { if (BUILD === 'dev') return false; try { const r = await fetch('/version.txt', { cache: 'no-store', signal: AbortSignal.timeout?.(4000) }); return r.ok && (await r.text()).trim() !== BUILD; } catch { return false; } }
const HELD = 'turf:held';
/** Loads the page again because a file of the game was lost. Not every browser asks again for a module that failed once (Chrome 147 never does, Chrome 156 does), so there only a new page helps. `how` tells that page what to start. False if there is no connection, or if this was just tried: it goes on with the next click, never by itself. */
export async function reopen(how, still = () => true) {
  const s = box(); try { if (!s || s.getItem(HELD)) { s?.removeItem(HELD); return false; } await fetch('/version.txt', { cache: 'no-store', signal: AbortSignal.timeout?.(4000) }); if (!still()) return false; s.setItem(HELD, how); if (s.getItem(HELD) !== how) return false; } catch { return false; }
  location.reload(); return true;
}
/** What this page was reopened for, told once. */
export function reopened() { try { const s = box(), how = s?.getItem(HELD); if (how) s.setItem(HELD, 'tried'); return how; } catch { return null; } }
/** The game has arrived: the next lost file is a new story. */
export const arrived = () => { try { box()?.removeItem(HELD); } catch {} };

/** The place in our code where an error happened, like "city.js:120". Online the code is packed into a few very long lines, so there the column counts too: "k-ABCD2345.js:1:4567". */
export const spotOf = (stack) => { const [, f, line, col] = /([\w-]+\.m?js)(?:\?[^:]*)?:(\d+)(?::(\d+))?/.exec(String(stack || '')) || []; return f ? `${f}:${line}${col && PACKED.test(f) ? ':' + col : ''}` : ''; };
const PACKED = /-[A-Z0-9]{8}\.js/;
/** Turns such a packed place back into the file and line we wrote, with the list that cloudflare/spots.mjs made. Without the list, or when a newer version has replaced it, the packed place stays. */
export async function exact(d) {
  const [f, line, col] = d?.where?.split(':') || []; if (!col || !PACKED.test(f)) return d;
  try { const r = await fetch('/spots.json', { signal: AbortSignal.timeout?.(8000) }), t = (await r.json())[f], l = t.lines[line - 1]; let at = 0, spot = null; for (let i = 0; i < l.length && (at += l[i]) < +col; i += 3) spot = t.files[l[i + 1]] + ':' + l[i + 2]; return spot ? { ...d, where: spot } : d; } catch { return d; }
}
/** Turns an error into something we can count, or null for noise that is not ours. */
export function describe(e, file = '', line = 0, col = 1) {
  const m = String(e?.message || e || ''), where = spotOf(e?.stack) || (file ? spotOf(`${file}:${line}:${col}`) : ''); if (!m || /^Script error\.?$|ResizeObserver loop/.test(m) || /-extension:\/\//.test(`${e?.stack || ''}${file}`) || ['AbortError', 'NotAllowedError'].includes(e?.name)) return null;
  return { message: m.slice(0, 160), where, ...(e?.file && { file: e.file, why: String(e.why).slice(0, 80) }) };
}
let ready = false, sent = 0; const seen = new Set(), about = { stage: 'start' };
/** main.js says how far the visitor got, so that a report tells when it broke. */
export const reached = (s, more = {}) => { ready = true; Object.assign(about, more, { stage: s }); };
function report(d) { if (!d || sent >= 5 || seen.has(d.message + d.where)) return; seen.add(d.message + d.where); sent++; const at = { ...about }; exact(d).then((d) => count('game_error', { ...d, ...at })); if (!ready) startStats(); }
if (globalThis.document) {
  addEventListener('error', (e) => { if (e.message || e.error) report(describe(e.error || e.message, e.filename, e.lineno, e.colno)); }); addEventListener('unhandledrejection', (e) => report(describe(e.reason)));
  try { const s = box(), why = s?.getItem(KEY + ':why'); if (why && s.getItem(KEY) === BUILD && document.documentElement.dataset.build === BUILD) { s.removeItem(KEY + ':why'); count('page_renewed', { why }); } } catch {}
  if (stale(document.documentElement.dataset.build, BUILD, box()?.getItem(KEY)) && renew('old page')) await new Promise(() => {}); // main.js waits here until the page is gone
}
