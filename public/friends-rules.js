// Friends: what the page and the server agree on, and the words for it. No page and no storage here, so all of it is unit tested.
import { ROLES } from './today.js';
export const MOST = 150, FACE = 160; // friends one player can have, and the size of a profile picture in pixels
export const INVITE = 24 * 3600e3; // an invitation waits this long
const LETTERS = '23456789abcdefghjkmnpqrstuvwxyz', SHAPE = new RegExp(`^[${LETTERS}]{8}$`), PLACES = ['downtown', 'serail', 'airport'], FAR = 30000; // no 0, 1, i, l or o: people read codes to each other
export const isCode = (c) => typeof c === 'string' && SHAPE.test(c);
/** A new code. 31 letters, so bytes from 248 up are thrown away to keep every letter as likely as the next. */
export function newCode(random = (n) => crypto.getRandomValues(new Uint8Array(n))) { let c = ''; while (c.length < 8) for (const b of random(16)) if (b < 248 && c.length < 8) c += LETTERS[b % 31]; return c; }

/** Who sent the visitor here, from the address. */
export const readRef = (search) => { const c = (new URLSearchParams(search).get('ref') || '').toLowerCase(); return isCode(c) ? c : null; };
/** The same address without the code. It would otherwise be counted, bookmarked and passed on. */
export const withoutRef = (href) => { const u = new URL(href); u.searchParams.delete('ref'); return u.pathname + u.search + u.hash; };

/** What somebody is playing: { side, place, x, z }, or null. Strangers can send the server anything. */
export function where(w) {
  if (!w || !ROLES.includes(w.side)) return null; const roam = ['drive', 'girl'].includes(w.side), ok = (n) => Number.isInteger(n) && Math.abs(n) <= FAR;
  return { side: w.side, ...(!roam && PLACES.includes(w.place) && { place: w.place }), ...(w.side === 'drive' && ok(w.x) && ok(w.z) && { x: w.x, z: w.z }) };
}
/** The address that joins somebody: the same mission, or the same street corner in the open city. */
export function joinLink(w) { const v = where(w) || { side: 'drive' }, q = new URLSearchParams({ side: v.side }); if (v.place) q.set('place', v.place); if (v.x !== undefined) q.set('at', `${v.x}_${v.z}`); if (v.side === 'drive') q.set('meet', 1); return '/?' + q; }
export function readAt(search) { const m = /^(-?\d{1,5})_(-?\d{1,5})$/.exec(new URLSearchParams(search).get('at') || ''), w = m && where({ side: 'drive', x: +m[1], z: +m[2] }); return w && w.x !== undefined ? { x: w.x, z: w.z } : null; }

const AS = { protest: 'a protester', forces: 'the security forces', driver: 'the driver in traffic', landed: 'a traveller who just landed', flight: 'a traveller late for a flight' }, AT = { downtown: 'downtown', serail: 'at the Grand Serail', airport: 'on Airport Road' };
export const whatText = (w) => (!w ? 'On the start page' : w.side === 'drive' ? 'In the open city' : w.side === 'girl' ? 'On the way to Pilates' : `Playing as ${AS[w.side]}${AT[w.place] ? ' ' + AT[w.place] : ''}`);
export const askText = (w) => (!w || w.side === 'drive' ? 'Come and meet me in the open city.' : w.side === 'girl' ? 'Come and live my day in Beirut.' : `Play as ${AS[w.side]}${AT[w.place] ? ' ' + AT[w.place] : ''}.`);
export function ago(ms) { const m = Math.floor(ms / 60e3), h = Math.floor(m / 60), d = Math.floor(h / 24), say = (n, one) => `${n} ${one}${n === 1 ? '' : 's'} ago`; return m < 2 ? 'just now' : m < 60 ? say(m, 'minute') : h < 24 ? say(h, 'hour') : d < 60 ? say(d, 'day') : 'a long time ago'; }
/** Whoever is online comes first, then whoever was here last. */
export const inOrder = (list) => [...list].sort((a, b) => !!b.on - !!a.on || b.at - a.at || a.c.localeCompare(b.c));
export const nameOf = (f) => f?.n || 'A friend without a name';
/** The colour behind a letter, for people without a picture: always the same for the same person. */
export const tint = (code) => `hsl(${[...String(code)].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 360, 7)} 45% 38%)`;
export const initial = (f) => [...(f?.n || '?')][0].toUpperCase();
