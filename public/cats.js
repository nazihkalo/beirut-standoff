// The picture of everybody who has not added one: a street cat of Beirut, drawn from the player's code. The same code always gives the same cat, so nothing is stored or sent.
const SKY = ['#f2a65a', '#e8745a', '#5aa9c9', '#3f7fa6', '#8f7cc0', '#e9b949', '#5fae8b', '#d9798f', '#33506b', '#a9c26b'];
/** Fur, its darker marks, and its light parts. */
const FUR = [['#e08a3c', '#b45f1d', '#fbe6cc'], ['#8d949b', '#5c636b', '#e6e9eb'], ['#33373d', '#17191d', '#f1efe9'], ['#f3ead9', '#cda878', '#ffffff'], ['#a9805a', '#6d4c31', '#efdcc3'], ['#d9b27c', '#a47a43', '#fdf1db'], ['#6b5a52', '#40342f', '#d9cabd'], ['#fafafa', '#c9ced3', '#ffffff']];
const EYE = ['#ffd84a', '#8fd14f', '#5cc3ee', '#f29b38', '#57d3b0'], CLOTH = ['#c8332f', '#1f7a4d', '#2a5fa8', '#e2a51e', '#7a3f96', '#e06a8c', '#20262c'];
const f = (d, fill, more = '') => `<path d="${d}" fill="${fill}"${more}/>`, line = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, dot = (x, y, r, c, ry = r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="${c}"/>`;

/** What stands behind the cat. `s` is a see-through dark or light, so it fits every sky. */
const BEHIND = {
  sun: (s, l) => dot(76, 25, 14, l), mountains: (s, l) => f('M0 58 20 32 34 46 58 20 80 44 100 30V100H0Z', s) + f('M58 20 50 29 57 32 62 28 67 30Z', l),
  sea: (s, l) => f('M0 48H100V100H0Z', s) + line('M4 56q5-4 10 0t10 0M76 60q5-4 10 0t10 0', l, 2), rocks: (s) => f('M0 66H100V100H0ZM4 66V36q8-10 17-3l4 33h-6q-1-16-6-16t-4 16ZM80 66 83 30q8-6 13 3l2 33Z', s),
  city: (s, l) => f('M0 100V44H14V30H28V50H40V22H56V48H70V34H84V52H100V100Z', s) + f('M4 50h4v5H4ZM18 36h4v5h-4ZM75 40h4v5h-4ZM88 58h4v5h-4ZM18 48h4v5h-4Z', l),
  cedar: (s) => f('M82 8 92 24H87L98 38H90L104 54H86V70H78V54H60L74 38H66L77 24H72Z', s), mosque: (s, l) => f('M56 62V44q0-20 20-24 20 4 20 24V62ZM8 62V24L12 12 16 24V62ZM0 62H100V100H0Z', s) + line('M76 20V12', l, 2),
};
const COAT = {
  plain: () => '', tabby: ([, m]) => line('M50 32V41M43 33 44.5 40M57 33 55.5 40M24 54 31 55.5M24.5 61 31 61M76 54 69 55.500M75.5 61 69 61', m, 3), tuxedo: ([, , w]) => f('M50 42Q46 54 35 62 34 76 50 77 66 76 65 62 54 54 50 42Z', w),
  patch: ([, m]) => f('M50 32Q75 31 77 54 74 62 63 62 51 60 50 32Z', m), calico: ([, m, w]) => f('M50 32Q75 31 77 54 70 58 60 52Z', m) + f('M23 54Q26 36 42 33 44 48 34 55Z', '#d9772f') + dot(50, 67, 13, w, 9), mask: ([, m]) => dot(50, 60, 17, m, 15),
};
const EYES = {
  round: (a, b) => dot(39, 54, 6, a) + dot(61, 54, 6, b) + dot(39, 54, 2.4, '#14171a', 4.6) + dot(61, 54, 2.4, '#14171a', 4.6) + dot(41, 51.5, 1.4, '#fff') + dot(63, 51.5, 1.4, '#fff'), big: (a, b) => dot(39, 54, 7.2, a) + dot(61, 54, 7.2, b) + dot(39, 54, 4.6, '#14171a', 5.4) + dot(61, 54, 4.6, '#14171a', 5.4) + dot(41, 51.5, 1.8, '#fff') + dot(63, 51.5, 1.8, '#fff'),
  sleepy: (a, b, fur) => EYES.round(a, b) + f('M32 47H46V53.500H32ZM54 47H68V53.500H54Z', fur) + line('M33 53.500H45M55 53.500H67', '#14171a', 2), happy: (a, b, fur, ink) => line('M33 56Q39 48 45 56M55 56Q61 48 67 56', ink, 3), wink: (a, b, fur, ink) => dot(39, 54, 6, a) + dot(39, 54, 2.4, '#14171a', 4.6) + dot(41, 51.5, 1.4, '#fff') + line('M55 55Q61 49 67 55', ink, 3),
};
/** What it wears, in a colour of its own. */
const WEARS = {
  nothing: () => '', bandana: (c) => f('M27 77Q50 89 73 77L70 84Q60 88 56 88L50 99 44 88Q38 88 30 84Z', c) + dot(42, 85, 1.5, '#fff') + dot(50, 90, 1.5, '#fff') + dot(58, 85, 1.5, '#fff'), collar: (c) => line('M29 79Q50 90 71 79', c, 5) + dot(50, 87, 4.5, '#f0c040') + dot(50, 88, 1.3, '#6b4d0c'),
  tarboush: () => f('M37 34 40 14H60L63 34Q50 38 37 34Z', '#a3242b') + line('M50 14Q62 13 65 25', '#17191d', 2) + dot(65, 27, 2, '#17191d', 3.5), glasses: (c) => f('M28 48H47V54Q46 62 38 62 29 62 28 54ZM53 48H72V54Q71 62 62 62 54 62 53 54Z', '#14171a') + line('M47 50H53M28 50 24 48M72 50 76 48', '#14171a', 2.5) + line('M32 52 36 51M57 52 61 51', c === '#20262c' ? '#8fd4f0' : c, 2.5),
  headphones: (c) => line('M22 56Q20 23 50 23 80 23 78 56', '#20262c', 4) + `<rect x="17" y="49" width="10" height="17" rx="4" fill="${c}"/><rect x="73" y="49" width="10" height="17" rx="4" fill="${c}"/>`, beanie: (c) => f('M28 40Q29 17 50 17 71 17 72 40Z', c) + `<rect x="26" y="35" width="48" height="8" rx="4" fill="${c}"/><rect x="26" y="35" width="48" height="8" rx="4" fill="#fff" opacity=".35"/>` + dot(50, 16, 5, '#fff'),
  keffiyeh: () => f('M26 76Q50 88 74 76L79 88Q50 104 21 88Z', '#f6f3ec') + line('M29 82 35 88M35 82 29 88M41 86 47 92M47 86 41 92M53 86 59 92M59 86 53 92M65 82 71 88M71 82 65 88', '#23272c', 1.8), flower: (c) => [0, 72, 144, 216, 288].map((a) => { const r = (a * Math.PI) / 180; return dot(+(70 + 5 * Math.cos(r)).toFixed(1), +(33 + 5 * Math.sin(r)).toFixed(1), 4, c === '#20262c' ? '#ffffff' : c); }).join('') + dot(70, 33, 3, '#f7d154'),
};

/** Even picks from a text: the same text gives the same row of picks. */
function picker(text) { let h = 2166136261; for (const c of String(text)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (list) => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return list[Math.floor((((t ^ (t >>> 14)) >>> 0) / 2 ** 32) * list.length)]; }; }
/** Everything that makes one cat different from the next. */
export function traits(code) {
  const pick = picker(code), eye = pick(EYE); return { sky: pick(SKY), behind: pick(Object.keys(BEHIND)), light: pick([true, false]), fur: pick([...FUR.keys()]), coat: pick(Object.keys(COAT)), eyes: pick(Object.keys(EYES)), eye, other: pick([eye, eye, eye, eye, eye, pick(EYE)]), wears: pick(Object.keys(WEARS)), cloth: pick(CLOTH), flip: pick([true, false]) };
}
/** The cat as an SVG drawing. Only the lists above end up in it, never the text it was made from. */
export function cat(code) {
  const t = traits(code), fur = FUR[t.fur], [c, m, w] = fur, dark = [2, 6].includes(t.fur) || (t.coat === 'mask' && ![3, 7].includes(t.fur)), ink = dark ? '#f1efe9' : '#14171a', mouth = ['tuxedo', 'calico'].includes(t.coat) ? '#14171a' : ink, hair = dark ? '#ffffffb0' : '#14171a90', back = t.light ? ['#ffffff50', '#ffffffa0'] : ['#0b1a2a40', '#ffffff80'];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${t.sky}"/>${BEHIND[t.behind](...back)}<g${t.flip ? ' transform="matrix(-1 0 0 1 100 0)"' : ''}>`
    + f('M18 102Q20 74 50 72 80 74 82 102Z', c) + (t.coat === 'tuxedo' || t.coat === 'calico' ? dot(50, 96, 13, w, 17) : '') + f('M25 50 24 21Q34 24 45 34ZM75 50 76 21Q66 24 55 34Z', t.coat === 'mask' ? m : c, ` stroke="${t.coat === 'mask' ? m : c}" stroke-width="3" stroke-linejoin="round"`) + f('M29 41 28.5 28 38 35ZM71 41 71.5 28 62 35Z', '#e8a09a')
    + dot(50, 55, 27.5, c, 23.5) + COAT[t.coat](fur) + EYES[t.eyes](t.eye, t.other, t.coat === 'mask' ? m : c, ink) + line('M31 65 17 62M31 68 17 70M69 65 83 62M69 68 83 70', hair, 1.3) + f('M46.5 62H53.500L50 66Z', '#e58a8a', ' stroke="#e58a8a" stroke-width="1.5" stroke-linejoin="round"') + line('M50 66V68.500Q46.5 73 43 70M50 68.500Q53.5 73 57 70', mouth, 1.8)
    + WEARS[t.wears](t.cloth) + '</g></svg>';
}
const drawn = new Map();
/** The same cat as the address of a picture. */
export function catFile(code) { let u = drawn.get(code); if (!u) drawn.set(code, u = 'data:image/svg+xml,' + encodeURIComponent(cat(code))); return u; }
