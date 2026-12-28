// Which names may stand on the leaderboard. Everyone sees them, so they are short, plain and filtered.
export const LONGEST = 14;
/** To take a name off the leaderboard: add it here in lower case, then `npm run deploy`. It also cannot be used again. */
const REMOVED = [];
const ANYWHERE = ['fuck', 'shit', 'cunt', 'nigg', 'fagg', 'whore', 'bitch', 'porn', 'hitler', 'rapist', 'sharmout', 'sharmut', 'charmout', 'kosomak', 'kosemak', 'kesomak', 'شرموط', 'كسامك', 'منيوك'];
const ALONE = ['nazi', 'rape', 'kike', 'dick', 'cock', 'fag', 'isis', 'داعش', 'كس']; // as whole words only: Nazih is a name
const LOOKS = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't' };
const plain = (t) => t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

/** The name as it will be shown, or '' if it cannot be used. */
export function cleanName(raw) {
  if (typeof raw !== 'string') return '';
  const name = [...raw.normalize('NFKC').replace(/[^\p{Script=Latin}\p{Script=Arabic}\p{Nd} _'-]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, LONGEST).join('').trim(), low = plain(name);
  if (!/[\p{L}\p{Nd}]/u.test(name) || REMOVED.includes(name.toLowerCase())) return '';
  const read = low.replace(/[013457]/g, (d) => LOOKS[d]), solid = read.replace(/[^\p{L}]/gu, '');
  return ANYWHERE.some((w) => solid.includes(plain(w))) || read.split(/[^\p{L}]+/u).some((w) => ALONE.includes(w)) ? '' : name;
}
