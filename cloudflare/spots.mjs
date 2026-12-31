// The bundles of the online version are a few very long lines. This keeps a short list of where every piece came from, so that an error can still be reported as "city.js:120", see exact() in public/fresh.js.
const DIGITS = new Map([...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'].map((c, i) => [c, i]));
const numbers = (s) => { const out = []; let v = 0, by = 0; for (const c of s) { const d = DIGITS.get(c); v += (d & 31) * 2 ** by; by += 5; if (!(d & 32)) { out.push(v % 2 ? -(v - 1) / 2 : v / 2); v = by = 0; } } return out; };
/** A source map cut down to { files, lines }. Each line of the bundle lists [columns since the last entry, file, line] one after the other. Libraries only say the nearest hundred lines. */
export function lineTable(map) {
  const files = map.sources.map((s) => s.split('/').pop()), far = map.sources.map((s) => s.includes('node_modules')); let file = 0, line = 0;
  return { files, lines: map.mappings.split(';').map((l) => {
    const out = []; let col = 0, last = 0, was = ''; if (l) for (const s of l.split(',')) {
      const n = numbers(s); col += n[0]; if (n.length < 4) continue; file += n[1]; line += n[2]; const at = far[file] ? Math.floor(line / 100) * 100 : line + 1; if (was === (was = file + ':' + at)) continue; out.push(col - last, file, at); last = col;
    } return out; }) };
}
