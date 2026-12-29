// The page where ad space is rented.
import { Plan, api, keys, make, where } from './plan.js';
import { SPOTS, SPOT } from './spots.js';
import { CONTACT, DEALS, KINDS, LONG, SEVERAL, WEEKS, cleanLink, money, priceOf, quote, whole } from './rules.js';
const $ = (id) => document.getElementById(id), chosen = new Set(), pics = {}, areas = [...new Set(SPOTS.map((s) => s.area))]; let market = { open: false, seen: {} }, taken = new Set(), weeks = 1, busy = false;
const keep = { get() { try { return JSON.parse(sessionStorage.getItem('ads:draft')) || {}; } catch { return {}; } }, set(v) { try { sessionStorage.setItem('ads:draft', JSON.stringify(v)); } catch {} } };
const free = (s) => !taken.has(s.id), cost = (s) => priceOf(s, SPOTS), views = (s) => market.seen[s.id] || 0, seen = (n) => (n ? `Seen ${n.toLocaleString('en')} ${n === 1 ? 'time' : 'times'} this week` : 'Not seen yet this week');
const plan = new Plan($('plan'), SPOTS, { look: (s) => (chosen.has(s.id) ? 'chosen' : free(s) ? 'free' : 'taken'), pick: (s) => free(s) && toggle([s]), tell: (s) => [where(s), free(s) ? `${money(cost(s))} a week` : 'Rented', seen(views(s))] });

function toggle(list, on = list.some((s) => !chosen.has(s.id))) { for (const s of list) if (on && free(s)) chosen.add(s.id); else chosen.delete(s.id); draw(); }
function save() { keep.set({ spots: [...chosen], weeks, name: $('name').value, link: $('link').value, email: $('email').value }); }

// ---------- the list of areas ----------
const rows = new Map();
function list() {
  $('areas').replaceChildren(...areas.map((a) => ({ a, all: SPOTS.filter((s) => s.area === a) })).sort((p, q) => (whole(q.a, SPOTS)?.price || 0) - (whole(p.a, SPOTS)?.price || 0) || q.all.length - p.all.length).map(({ a, all }) => {
    const b = make('button', { type: 'button', onclick: (e) => { e.preventDefault(); const l = all.filter(free), on = l.some((s) => !chosen.has(s.id)); toggle(l, on); if (on) plan.show(all); } }), note = make('small'), d = make('details', {}, make('summary', {}, make('span', {}, make('b', { textContent: a }), note), b)), boxes = new Map();
    d.addEventListener('toggle', () => { if (!d.open || boxes.size) return; for (const s of all) { const i = make('input', { type: 'checkbox', onchange: () => toggle([s], i.checked) }), l = make('label', {}, i, make('span', { textContent: `${KINDS[s.kind].name}, ${s.street || 'side street'}` }), make('small', { textContent: free(s) ? money(cost(s)) : 'Rented' })); if (!free(s)) { l.className = 'off'; i.disabled = true; } boxes.set(s.id, i); d.append(l); } draw(); });
    rows.set(a, { all, b, note, boxes }); return d; }));
}

// ---------- everything that follows from the choice ----------
const best = Math.max(...areas.map((a) => whole(a, SPOTS)).filter(Boolean).map((w) => Math.floor(100 - w.price / w.apart * 100)));
function draw() {
  const spots = [...chosen].map((id) => SPOT.get(id)), q = quote(spots, weeks, SPOTS, taken), k = q.areas.length, some = SEVERAL.filter(([m]) => k >= m).at(-1) || SEVERAL.at(-1);
  $('deals').replaceChildren(...[[k > 0, `Up to ${best}% off`, 'a whole neighborhood'], [k >= SEVERAL[0][0], `${some[1]}% off`, `${some[0]} or more neighborhoods`], [weeks >= 4, '4 for 3', 'weeks: the fourth is free']].map(([on, b, t]) => make('span', { className: on ? 'on' : '' }, make('b', { textContent: b }), t)));
  $('deal-note').textContent = `Single boards get cheaper too: ${DEALS.map(([m, p]) => `${p}% off from ${m}`).join(', ')}.`;
  for (const [a, r] of rows) {
    const l = r.all.filter(free), n = l.filter((s) => chosen.has(s.id)).length, big = l.filter((s) => s.kind === 'big').length, w = whole(a, SPOTS, taken), one = l.length ? Math.min(...l.map(cost)) : 0;
    r.note.textContent = l.length ? `${n ? `${n} of ` : ''}${l.length} free${big ? `, ${big} large` : ''}. From ${money(one)}` : 'All rented'; r.b.replaceChildren(...(n && n === l.length ? ['Remove'] : w ? ['Take all ', make('s', { textContent: money(w.apart) }), ' ', make('b', { textContent: money(w.price) })] : ['Take all ', make('b', { textContent: money(l.reduce((c, s) => c + cost(s), 0)) })]));
    r.b.setAttribute('aria-label', n && n === l.length ? `Remove ${a}` : w ? `All of ${a} for ${money(w.price)} a week instead of ${money(w.apart)}` : `Take all: ${a}`); r.b.hidden = !l.length; for (const [id, i] of r.boxes) i.checked = chosen.has(id);
  }
  $('minus').replaceChildren(...q.lines.map((l) => make('div', { className: 'minus' }, make('span', { textContent: l.text }), make('span', { className: 'num', textContent: '−' + money(l.cents) }))), ...(q.least ? [make('div', { className: 'minus dim' }, make('span', { textContent: `Smallest booking. You can add ${money(q.least)} of boards for free` }))] : []));
  nudge(q, spots); $('was').textContent = q.saved ? money(q.full) : ''; $('save').textContent = q.saved ? `You save ${Math.round(q.saved / q.full * 100)}%` : '';
  $('what').textContent = q.n ? `${q.n} ${q.n === 1 ? 'board' : 'boards'}, ${weeks} ${weeks === 1 ? 'week' : 'weeks'}` : 'No boards chosen yet'; $('total').textContent = money(q.total); $('none').hidden = !q.n; $('pay').disabled = busy || !market.open || !q.n; plan.draw(); save(); return q;
}
/** One step further that is worth it: the rest of a neighborhood, or a longer time. The price on the button is the exact difference. */
function nudge(q, spots) {
  const at = $('nudge'), offer = (list, w) => quote(list, w, SPOTS, taken).total - q.total, say = (t, go) => at.replaceChildren(make('button', { type: 'button', onclick: go }, ...t)); at.hidden = false; if (!q.n) { at.hidden = true; return; }
  if (q.near) { const rest = SPOTS.filter((s) => s.area === q.near.area && free(s) && !chosen.has(s.id)), more = offer([...spots, ...rest], weeks); return say([`Take the other ${rest.length} in ${q.near.area} too: `, make('b', { textContent: more > 0 ? `only ${money(more)} more` : more < 0 ? `${money(-more)} less` : 'no extra cost' })], () => toggle(rest, true)); }
  if (weeks < 4) { const more = offer(spots, 4); return say(['Stay for 4 weeks: ', make('b', { textContent: more > 0 ? `${money(more)} more, the fourth week is free` : 'no extra cost' })], () => { document.querySelector('#weeks [value="4"]').click(); }); }
  at.hidden = true;
}
$('none').onclick = () => { chosen.clear(); draw(); };
const off = (w) => LONG.filter(([k]) => w >= k).at(-1)?.[1]; $('weeks').append(...WEEKS.map((w) => make('label', {}, make('input', { type: 'radio', name: 'weeks', value: w, checked: w === weeks, onchange: () => { weeks = w; draw(); } }), make('span', {}, w === 1 ? '1 week' : `${w} weeks`, off(w) ? make('em', { textContent: `−${off(w)}%` }) : null))));

// ---------- pictures ----------
/** Fits a picture onto a board without cutting anything off. What is left over gets the colour of the picture's edge. */
function fit(kind) {
  const c = $('c-' + kind), x = c.getContext('2d'), i = pics[kind]?.img || pics[kind === 'big' ? 'street' : 'big']?.img, [w, h] = KINDS[kind].art; x.fillStyle = '#e4e0d5'; x.fillRect(0, 0, w, h);
  if (!i) { x.fillStyle = '#5a646a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `600 ${kind === 'big' ? 54 : 64}px "Avenir Next", system-ui, sans-serif`; return x.fillText('Your ad', w / 2, h / 2); }
  const t = make('canvas', { width: 8, height: 8 }).getContext('2d'); t.fillStyle = '#fff'; t.fillRect(0, 0, 8, 8); t.drawImage(i, 0, 0, 8, 8); const d = t.getImageData(0, 0, 8, 8).data, sum = [0, 0, 0]; let n = 0; for (let k = 0; k < 64; k++) if (k < 8 || k > 55 || k % 8 === 0 || k % 8 === 7) { n++; for (let q = 0; q < 3; q++) sum[q] += d[k * 4 + q]; } x.fillStyle = `rgb(${sum.map((v) => Math.round(v / n))})`; x.fillRect(0, 0, w, h);
  const rw = i.width, rh = i.height, near = Math.abs(rw / rh / (w / h) - 1) < 0.12, k = (near ? Math.max : Math.min)(w / rw, h / rh); x.imageSmoothingQuality = 'high'; x.drawImage(i, (w - rw * k) / 2, (h - rh * k) / 2, rw * k, rh * k); // almost the right shape: fill the board
}
let asking = 'big'; for (const b of document.querySelectorAll('[data-pic]')) b.onclick = () => { asking = b.dataset.pic; $('file').value = ''; $('file').click(); };
$('file').onchange = async () => { const f = $('file').files[0]; if (!f) return; try { pics[asking] = { img: await createImageBitmap(f) }; say(''); } catch { say('This picture cannot be read. Use a PNG, JPEG or WebP file.'); } fit('big'); fit('street'); };
/** The finished picture, small enough to send. */
function send(kind) { for (const q of [0.9, 0.8, 0.65, 0.5, 0.35]) { const t = $('c-' + kind).toDataURL('image/jpeg', q); if (t.length < 420e3) return t; } return $('c-' + kind).toDataURL('image/jpeg', 0.2); }

// ---------- booking ----------
const say = (t, el) => { $('err').textContent = t; el?.focus(); };
$('book').addEventListener('submit', async (e) => {
  e.preventDefault(); if (busy) return; const q = draw(), spots = [...chosen], kinds = [...new Set(spots.map((id) => SPOT.get(id).kind))]; if (!q.n) return say('Choose at least one board.'); if (!pics.big && !pics.street) return say('Choose a picture for your ad.', document.querySelector('[data-pic]'));
  if (!$('name').value.trim()) return say('Tell us the name of the advertiser.', $('name')); if (!cleanLink($('link').value)) return say('The page must be a normal https address, such as example.com.', $('link')); if (!$('email').value.trim() || !$('email').checkValidity()) return say('That email address does not look right.', $('email')); if (!$('rules').checked) return say('Please confirm that your ad follows the rules.', $('rules'));
  busy = true; say(''); $('pay').textContent = 'One moment…'; draw();
  try { const r = await api('order', { body: { name: $('name').value, link: $('link').value, email: $('email').value, weeks, spots, total: q.total, rules: true, art: Object.fromEntries(kinds.map((k) => [k, send(k)])) } }); keys.add(r.order, r.key); if (!r.pay) await api('practice', { body: { order: r.order, key: r.key } }); location.href = r.pay || `/ads/my?order=${r.order}`; }
  catch (err) { busy = false; label(); draw(); say(err.message); if (/rented by somebody|price is now/.test(err.message)) load(); }
});
const label = () => { $('pay').textContent = market.test ? 'Book without paying' : 'Continue to payment'; };
for (const i of ['name', 'link', 'email']) $(i).addEventListener('input', save);

async function load() {
  try { market = await api('market'); $('closed').textContent = market.open ? '' : 'Ad space is not on sale yet. You can already look around.'; } catch (e) { $('closed').textContent = e.message; } taken = new Set(market.taken || []); for (const id of chosen) if (taken.has(id)) chosen.delete(id); $('practice').hidden = !market.test; if (CONTACT && (market.open || market.test)) { $('help').hidden = false; $('mail').textContent = CONTACT; $('mail').href = `mailto:${CONTACT}?subject=${encodeURIComponent('Advertising in Beirut Standoff')}`; } label(); list(); draw();
}
const q = new URLSearchParams(location.search), old = keep.get(), asked = [q.get('board'), ...(q.get('boards') || '').split('.')].filter((id) => SPOT.has(id)); for (const id of asked.length ? asked : old.spots || []) if (SPOT.has(id)) chosen.add(id); if (WEEKS.includes(old.weeks)) { weeks = old.weeks; document.querySelector(`#weeks [value="${weeks}"]`).checked = true; }
for (const i of ['name', 'link', 'email']) $(i).value = old[i] || ''; $('mine').hidden = !Object.keys(keys.all()).length; fit('big'); fit('street'); await load(); if (asked.length) plan.show([...chosen].map((id) => SPOT.get(id)));
addEventListener('pageshow', (e) => { if (e.persisted) { busy = false; load(); } }); // back from the payment page
