// Prices, deals and what counts as a view. The shop page, the game and the server all use this file, so they can never disagree.
/** What can be rented. `art` is the size of its picture in pixels. What it costs depends on the neighborhood, see TIERS. */
export const KINDS = {
  big: { name: 'Billboard', many: 'billboards', text: 'Nearly 8 metres wide, above the main roads', art: [1024, 512] },
  street: { name: 'Street panel', many: 'street panels', text: 'Eye-level, on pavements and bus stops', art: [512, 880] },
};
/** Neighborhoods, dearest first, in dollars a week. `whole` is the most a whole neighborhood can cost, `big` and `street` are single boards. A neighborhood that is not named here is in the last tier.
 *  These are launch prices, set on 30 December 2026 from how often the boards had really been seen: the airport road and downtown about ten times as often as an ordinary neighborhood. Raise them once the views are there. */
export const TIERS = [
  { whole: 15, big: 3, street: 1, areas: ['Beirut Airport', 'Downtown'] },
  { whole: 10, big: 2, street: 1, areas: ['Burj El Brajneh', 'Ghobeiry', 'Gemmayzeh', 'Saifi', 'Serail', 'Bab Idriss', 'Mina al-Husn', 'Raouche', 'Manara', 'Hamra', 'Verdun', 'Achrafieh', 'Mar Mikhael'] },
  { whole: 5, big: 1, street: 1, areas: [] },
];
/** Ready-made choices at the top of the shop: whole neighborhoods. What they cost follows from the prices above. */
export const PACKS = [
  { name: 'Downtown', text: 'The old centre, with the mosque and the clock tower', areas: ['Downtown'] },
  { name: 'The airport road', text: 'The long drive into the city, lined with billboards', areas: ['Beirut Airport'] },
  { name: 'Where players go most', text: 'Downtown, the airport, and the road between them', areas: ['Downtown', 'Beirut Airport', 'Burj El Brajneh', 'Ghobeiry'] },
];
export const WHOLE = { share: 0.55, least: 4 }; // a whole neighborhood costs this share of its boards one by one, but never more than its tier's `whole`. It counts as whole with every board that is still free, if there are at least this many
/** The more boards, the more comes off: [boards, percent]. For boards outside whole neighborhoods. */
export const DEALS = [[3, 10], [10, 20], [25, 30]];
/** Several whole neighborhoods: [neighborhoods, percent off them]. */
export const SEVERAL = [[2, 10], [3, 15], [5, 25]];
/** Longer: [weeks, percent]. Four weeks cost as much as three. */
export const LONG = [[2, 10], [4, 25], [8, 30], [12, 35]];
export const LEAST = 500; // the smallest booking in cents, or the card fee eats it
/** Where advertisers can write to. Mail to it is forwarded by Cloudflare, see the README. Leave it empty to show no address. */
export const CONTACT = 'ads@beirutstandoff.app';
export const WEEKS = [1, 2, 4, 8, 12], MOST = 400; // MOST: boards in one booking
export const DAY = 864e5, WEEK = 7 * DAY;

export const money = (cents) => '$' + (cents / 100).toLocaleString('en', { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 });

const step = (table, n) => table.filter(([k]) => n >= k).at(-1)?.[1] || 0, books = new WeakMap();
/** One board for one week, in cents, by neighborhood: { big, street, whole }. Where there are many boards each one is cheaper, so that a whole neighborhood is never a small fraction of its parts. */
export function prices(all) {
  if (books.has(all)) return books.get(all); const book = new Map(), count = new Map(); for (const s of all) { const c = count.get(s.area) || count.set(s.area, { big: 0, street: 0 }).get(s.area); c[s.kind]++; }
  for (const [area, c] of count) { const t = TIERS.find((q) => q.areas.includes(area)) || TIERS.at(-1), k = Math.min(1, 3 * t.whole / (c.big * t.big + c.street * t.street)); book.set(area, { big: 100 * Math.max(1, Math.round(t.big * k)), street: 100 * Math.max(1, Math.round(t.street * k)), whole: t.whole * 100 }); }
  books.set(all, book); return book;
}
export const priceOf = (s, all) => prices(all).get(s.area)[s.kind];
/** A whole neighborhood for one week, or null if too few boards are free: { boards, apart, price }. `apart` is what the same boards cost one by one. */
export function whole(area, all, taken = new Set()) {
  const boards = all.filter((s) => s.area === area && !taken.has(s.id)); if (boards.length < WHOLE.least) return null; const apart = boards.reduce((c, s) => c + priceOf(s, all), 0);
  return { boards, apart, price: Math.min(prices(all).get(area).whole, Math.max(1, Math.round(apart * WHOLE.share / 100)) * 100) };
}

/** What a choice costs. `spots` are the chosen boards, `all` every board there is, `taken` the names of those already rented. `lines` says where the savings come from, in cents. */
export function quote(spots, weeks, all, taken = new Set()) {
  const n = spots.length, by = new Map(), lines = [], areas = [], sum = (l) => l.reduce((c, s) => c + priceOf(s, all), 0), some = step(DEALS, n); for (const s of spots) by.set(s.area, [...(by.get(s.area) || []), s]);
  let wholes = 0, inside = 0, loose = 0, off = 0, capped = 0, near = null;
  for (const [area, list] of by) {
    const w = whole(area, all, taken), apart = sum(list); if (w && list.length === w.boards.length) { areas.push(area); wholes += w.price; inside += apart - w.price; continue; }
    // Part of a neighborhood never costs more than all of it.
    const cut = Math.round(apart * some / 100), now = w ? Math.min(apart - cut, w.price) : apart - cut; loose += now; off += Math.min(cut, apart - now); capped += Math.max(0, apart - now - cut);
    if (w) { const extra = w.price - now, more = w.boards.length - list.length; if (extra <= now && (!near || extra < near.extra)) near = { area, more, extra, boards: w.boards.length }; }
  }
  const several = step(SEVERAL, areas.length), long = step(LONG, weeks), bunch = Math.round(wholes * several / 100), week = wholes - bunch + loose, term = Math.round(week * weeks * long / 100), full = sum(spots) * weeks, price = week * weeks - term, total = n ? Math.max(LEAST, price) : 0;
  const add = (text, cents) => { if (cents > 0) lines.push({ text, cents }); };
  add(areas.length > 2 ? `${areas.length} whole neighborhoods` : `All of ${areas.join(' and ')}`, inside * weeks); add(`${areas.length} neighborhoods together, ${several}% off`, bunch * weeks); add(`${n} boards, ${some}% off`, off * weeks); add('Never more than the whole neighborhood', capped * weeks); add(`${weeks} weeks, ${long}% off`, term);
  return { n, weeks, full, saved: Math.max(0, full - total), total, lines, areas, near, least: total > price ? total - price : 0 };
}

/** A view: the board fills at least this share of the picture, its middle is on screen, it is not too much from the side, no building is in the way, and all of that for LOOK seconds without a break. Looking again counts only after AGAIN seconds. */
export const VIEW = { share: 0.005, facing: 0.3, look: 1, again: 30 };

/** The address an ad leads to, tidied, or '' if it cannot be used. */
export function cleanLink(raw) {
  let t = String(raw || '').trim(); if (!t || t.length > 300 || /\s/.test(t)) return ''; if (!/^[a-z][a-z0-9+.-]*:/i.test(t)) t = 'https://' + t;
  try { const u = new URL(t); return u.protocol === 'https:' && !u.username && !u.password && !u.port && /^[^.]+(\.[^.]+)+$/.test(u.hostname) && !/^[\d.]+$/.test(u.hostname) ? u.href : ''; } catch { return ''; }
}
export const hostOf = (link) => { try { return new URL(link).hostname.replace(/^www\./, ''); } catch { return ''; } };
