// The page where ad space is rented.
import { Plan, api, keys, make, where } from './plan.js';
import { SPOTS, SPOT } from './spots.js';
import { CONTACT, DEALS, KINDS, LEAST, LONG, PACKS, SEVERAL, WEEKS, cleanLink, money, priceOf, quote, whole } from './rules.js';
import { AUDIENCE, COMMENTS, LINKS } from './audience.js';
import { pin } from './scene.js';
const $ = (id) => document.getElementById(id), chosen = new Set(), pics = {}, areas = [...new Set(SPOTS.map((s) => s.area))], num = (n) => n.toLocaleString('en'); let market = { open: false, seen: {} }, taken = new Set(), weeks = 1, busy = false, step = 0;
const keep = { get() { try { return JSON.parse(sessionStorage.getItem('ads:draft')) || {}; } catch { return {}; } }, set(v) { try { sessionStorage.setItem('ads:draft', JSON.stringify(v)); } catch {} } };
const free = (s) => !taken.has(s.id), cost = (s) => priceOf(s, SPOTS), views = (s) => market.seen[s.id] || 0, seen = (n) => (n ? `Seen ${num(n)} ${n === 1 ? 'time' : 'times'} in 7 days` : 'Not seen in the last 7 days'), viewsOf = (l) => l.reduce((c, s) => c + views(s), 0);
const plan = new Plan($('plan'), SPOTS, { look: (s) => (chosen.has(s.id) ? 'chosen' : free(s) ? 'free' : 'taken'), pick: (s) => free(s) && toggle([s]), tell: (s) => [where(s), free(s) ? `${money(cost(s))} a week` : 'Rented', seen(views(s))] });

function toggle(list, on = list.some((s) => !chosen.has(s.id))) { for (const s of list) if (on && free(s)) chosen.add(s.id); else chosen.delete(s.id); draw(); }
function save() { keep.set({ spots: [...chosen], weeks, name: $('name').value, link: $('link').value, email: $('email').value }); }

// ---------- the list of areas ----------
const rows = new Map();
function list() {
  rows.clear(); $('areas').replaceChildren(...areas.map((a) => ({ a, all: SPOTS.filter((s) => s.area === a) })).sort((p, q) => viewsOf(q.all) - viewsOf(p.all) || q.all.length - p.all.length).map(({ a, all }) => {
    const b = make('button', { type: 'button', onclick: (e) => { e.preventDefault(); const l = all.filter(free), on = l.some((s) => !chosen.has(s.id)); toggle(l, on); if (on) plan.show(all); } }), note = make('small'), d = make('details', {}, make('summary', {}, make('span', {}, make('b', { textContent: a }), note), b)), boxes = new Map();
    d.addEventListener('toggle', () => { if (!d.open || boxes.size) return; for (const s of all) { const i = make('input', { type: 'checkbox', onchange: () => toggle([s], i.checked) }), l = make('label', {}, i, make('span', { textContent: `${KINDS[s.kind].name}, ${s.street || 'side street'}` }), make('small', { textContent: free(s) ? money(cost(s)) : 'Rented' })); if (!free(s)) { l.className = 'off'; i.disabled = true; } boxes.set(s.id, i); d.append(l); } draw(); });
    rows.set(a, { all, b, note, boxes }); return d; }));
}

// ---------- everything that follows from the choice ----------
const packs = PACKS.map((p) => { const all = SPOTS.filter((s) => p.areas.includes(s.area)), price = make('b', { className: 'num' }), note = make('small'), b = make('button', { type: 'button', onclick: () => { const on = !b.classList.contains('on'); chosen.clear(); toggle(all, on); if (on) plan.show(all); } }, make('strong', { textContent: p.name }), make('span', { textContent: p.text }), note, price); $('packs').append(b); return { all, b, price, note }; });
function draw() {
  const spots = [...chosen].map((id) => SPOT.get(id)), q = quote(spots, weeks, SPOTS, taken);
  for (const p of packs) { const l = p.all.filter(free), on = l.length > 0 && l.length === chosen.size && l.every((s) => chosen.has(s.id)), n = viewsOf(p.all); p.b.classList.toggle('on', on); p.b.setAttribute('aria-pressed', on); p.b.disabled = !l.length; p.price.textContent = l.length ? `${money(quote(l, 1, SPOTS, taken).total)} a week` : 'Rented'; p.note.textContent = `${l.length} boards${n ? `, seen ${num(n)} times in 7 days` : ''}`; }
  $('deal-note').textContent = `Single boards get cheaper together: ${DEALS.map(([m, p]) => `${p}% off from ${m}`).join(', ')}. So do whole neighborhoods: ${SEVERAL.map(([m, p]) => `${p}% off ${m}`).join(', ')}.`;
  for (const [a, r] of rows) {
    const l = r.all.filter(free), n = l.filter((s) => chosen.has(s.id)).length, big = l.filter((s) => s.kind === 'big').length, w = whole(a, SPOTS, taken), one = l.length ? Math.min(...l.map(cost)) : 0;
    const price = w ? w.price : l.reduce((c, s) => c + cost(s), 0), v = viewsOf(r.all); r.note.textContent = l.length ? `${n ? `${n} of ` : ''}${l.length} ${l.length === 1 ? 'board' : 'boards'}${big ? `, ${big} large` : ''}${v ? `. Seen ${num(v)} times` : ''}` : 'All rented'; r.b.textContent = n && n === l.length ? 'Remove' : `All for ${money(price)}`; r.b.classList.toggle('on', n > 0 && n === l.length);
    r.b.setAttribute('aria-label', n && n === l.length ? `Remove ${a}` : w ? `All of ${a} for ${money(w.price)} a week` : `Take all: ${a}`); r.b.hidden = !l.length; for (const [id, i] of r.boxes) i.checked = chosen.has(id);
  }
  const cuts = q.lines.filter((l) => /% off$/.test(l.text)), before = q.total - q.least + cuts.reduce((c, l) => c + l.cents, 0); $('minus').replaceChildren(...(cuts.length ? [make('div', { className: 'minus dim' }, make('span', { textContent: 'Before discounts' }), make('span', { className: 'num', textContent: money(before) }))] : []), ...cuts.map((l) => make('div', { className: 'minus' }, make('span', { textContent: l.text }), make('span', { className: 'num', textContent: '−' + money(l.cents) }))), ...(q.least ? [make('div', { className: 'minus dim' }, make('span', { textContent: `Smallest booking. You can add ${money(q.least)} of boards for free` }))] : []));
  nudge(q, spots); const v = viewsOf(spots); $('reach').textContent = q.n ? (v ? `These boards were seen ${num(v)} times in the last 7 days.` : 'Nobody has passed these boards in the last 7 days. The list shows where players go.') : '';
  $('what').textContent = q.n ? `${q.n} ${q.n === 1 ? 'board' : 'boards'}, ${weeks} ${weeks === 1 ? 'week' : 'weeks'}` : 'No boards chosen yet'; $('total').textContent = money(q.total); $('none').hidden = !q.n; $('pay').disabled = busy || !market.open || !q.n; $('next').disabled = step === 1 && !q.n; plan.draw(); save(); return q;
}
/** One step further that is worth it: the rest of a neighborhood, or a longer time. The price on the button is the exact difference. */
function nudge(q, spots) {
  const at = $('nudge'), offer = (list, w) => quote(list, w, SPOTS, taken).total - q.total, say = (t, go) => at.replaceChildren(make('button', { type: 'button', onclick: go }, ...t)); at.hidden = false; if (!q.n) { at.hidden = true; return; }
  if (q.near) { const rest = SPOTS.filter((s) => s.area === q.near.area && free(s) && !chosen.has(s.id)), more = offer([...spots, ...rest], weeks); return say([`Take the other ${rest.length} in ${q.near.area} too: `, make('b', { textContent: more > 0 ? `only ${money(more)} more` : more < 0 ? `${money(-more)} less` : 'no extra cost' })], () => toggle(rest, true)); }
  if (weeks < 4) { const more = offer(spots, 4); return say(['Stay for 4 weeks: ', make('b', { textContent: more > 0 ? `${money(more)} more, the fourth week is free` : 'no extra cost' })], () => { document.querySelector('#weeks [value="4"]').click(); }); }
  at.hidden = true;
}
$('none').onclick = () => { chosen.clear(); draw(); };
$('none').hidden = true; const off = (w) => LONG.filter(([k]) => w >= k).at(-1)?.[1]; $('weeks').append(...WEEKS.map((w) => make('label', {}, make('input', { type: 'radio', name: 'weeks', value: w, checked: w === weeks, onchange: () => { weeks = w; draw(); } }), make('span', {}, w === 1 ? '1 week' : `${w} weeks`, off(w) ? make('em', { textContent: `−${off(w)}%` }) : null))));

// ---------- pictures ----------
/** What hangs on the boards before there is a picture. */
function blank(x, w, h) { const tall = h > w, font = (k) => `800 ${k}px "Avenir Next", "Segoe UI", system-ui, sans-serif`; x.fillStyle = '#ffa234'; x.fillRect(0, 0, w, h); x.fillStyle = '#161d22'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.font = font(tall ? 150 : 190); (tall ? ['Your', 'ad', 'here'] : ['Your ad', 'here']).forEach((l, i) => x.fillText(l, tall ? 44 : 60, (tall ? 210 : 220) + i * (tall ? 145 : 170))); }
/** Fits a picture onto a board without cutting anything off. What is left over gets the colour of the picture's edge. */
function fit(kind) {
  const c = $('c-' + kind), x = c.getContext('2d'), i = pics[kind] || pics[kind === 'big' ? 'street' : 'big'], [w, h] = KINDS[kind].art; if (!i) return blank(x, w, h); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
  const t = make('canvas', { width: 8, height: 8 }).getContext('2d'); t.fillStyle = '#fff'; t.fillRect(0, 0, 8, 8); t.drawImage(i, 0, 0, 8, 8); const d = t.getImageData(0, 0, 8, 8).data, sum = [0, 0, 0]; let n = 0; for (let k = 0; k < 64; k++) if (k < 8 || k > 55 || k % 8 === 0 || k % 8 === 7) { n++; for (let q = 0; q < 3; q++) sum[q] += d[k * 4 + q]; } x.fillStyle = `rgb(${sum.map((v) => Math.round(v / n))})`; x.fillRect(0, 0, w, h);
  const rw = i.width, rh = i.height, near = Math.abs(rw / rh / (w / h) - 1) < 0.12, k = (near ? Math.max : Math.min)(w / rw, h / rh); x.imageSmoothingQuality = 'high'; x.drawImage(i, (w - rw * k) / 2, (h - rh * k) / 2, rw * k, rh * k); // almost the right shape: fill the board
}
function show() { fit('big'); fit('street'); $('hero-ad').getContext('2d').drawImage($('c-big'), 0, 0); const any = pics.big || pics.street; for (const b of document.querySelectorAll('.shots [data-pic=big]')) b.textContent = any ? 'Change the picture' : 'Choose a picture'; document.querySelector('.hero [data-pic]').textContent = any ? 'Try another picture' : 'Try your picture on this billboard'; if (any) { const a = document.querySelector('.hero a.button'); a.textContent = 'Book it'; } }
/** Pictures survive the way to the payment page and back. A browser without room for them just asks again. */
function remember(kind) { const i = pics[kind], k = Math.min(1, 1400 / Math.max(i.width, i.height)), c = make('canvas', { width: Math.round(i.width * k), height: Math.round(i.height * k) }), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); try { sessionStorage.setItem('ads:pic:' + kind, c.toDataURL('image/jpeg', 0.88)); } catch {} }
async function recall() { for (const kind of ['big', 'street']) try { const v = sessionStorage.getItem('ads:pic:' + kind); if (v) { const i = new Image(); i.src = v; await i.decode(); pics[kind] ||= i; } } catch {} show(); }
async function use(f, kind) { try { pics[kind] = await createImageBitmap(f); say(''); remember(kind); } catch { say('This picture cannot be read. Use a PNG, JPEG or WebP file.'); } show(); }
let asking = 'big'; for (const b of document.querySelectorAll('[data-pic]')) b.onclick = () => { asking = b.dataset.pic; $('file').value = ''; $('file').click(); };
$('file').onchange = () => { const f = $('file').files[0]; if (f) use(f, asking); };
for (const el of [$('drop'), $('hero-scene')]) { el.addEventListener('dragover', (e) => e.preventDefault()); el.addEventListener('drop', (e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) use(f, e.target.closest('figure')?.querySelector('#c-street') ? 'street' : 'big'); }); }
for (const [id, k] of [['hero-ad', 'big'], ['c-big', 'big'], ['c-street', 'street']]) pin($(id), k);
/** The finished picture, small enough to send. */
function send(kind) { for (const q of [0.9, 0.8, 0.65, 0.5, 0.35]) { const t = $('c-' + kind).toDataURL('image/jpeg', q); if (t.length < 420e3) return t; } return $('c-' + kind).toDataURL('image/jpeg', 0.2); }

// ---------- booking ----------
const say = (t, el) => { $('err').textContent = t; el?.focus(); };
/** Opens one of the three steps. People can go back and forth freely; what is missing is said at the end. */
function go(n, move = true) {
  step = n; for (const p of document.querySelectorAll('[data-panel]')) p.hidden = +p.dataset.panel !== n; for (const b of document.querySelectorAll('[data-step]')) { if (+b.dataset.step === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }
  $('next').hidden = n === 2; $('pay').hidden = n !== 2; $('next').textContent = n ? 'Add your details' : 'Choose where'; say(''); draw(); if (move) { $('steps').scrollIntoView({ block: 'start' }); document.querySelector(`[data-panel="${n}"] h3`).focus({ preventScroll: true }); }
}
for (const b of document.querySelectorAll('[data-step]')) b.onclick = () => go(+b.dataset.step); $('next').onclick = () => go(step + 1);
const lack = (n, t, el) => { if (step !== n) go(n); say(t, el && (typeof el === 'string' ? $(el) : el)); };
$('form').addEventListener('submit', async (e) => {
  e.preventDefault(); if (busy) return; if (step < 2) return go(step + 1); const q = draw(), spots = [...chosen], kinds = [...new Set(spots.map((id) => SPOT.get(id).kind))]; if (!q.n) return lack(1, 'Choose at least one board.'); if (!pics.big && !pics.street) return lack(0, 'Choose a picture for your ad.', document.querySelector('.shots [data-pic]'));
  if (!$('name').value.trim()) return say('Tell us the name of the business.', $('name')); if (!cleanLink($('link').value)) return say('The page must be a normal https address, such as example.com.', $('link')); if (!$('email').value.trim() || !$('email').checkValidity()) return say('That email address does not look right.', $('email')); if (!$('rules').checked) return say('Please confirm that your ad follows the rules.', $('rules'));
  busy = true; say(''); $('pay').textContent = 'One moment…'; draw();
  try { const r = await api('order', { body: { name: $('name').value, link: $('link').value, email: $('email').value, weeks, spots, total: q.total, rules: true, art: Object.fromEntries(kinds.map((k) => [k, send(k)])) } }); keys.add(r.order, r.key); if (!r.pay) await api('practice', { body: { order: r.order, key: r.key } }); location.href = r.pay || `/ads/my?order=${r.order}`; }
  catch (err) { busy = false; label(); draw(); say(err.message); if (/rented by somebody|price is now/.test(err.message)) load(); }
});
const label = () => { $('pay').textContent = market.test ? 'Book without paying' : 'Continue to payment'; };
for (const i of ['name', 'link', 'email']) $(i).addEventListener('input', save);

// ---------- who plays ----------
function audience() {
  const A = AUDIENCE, day = (d, o) => new Date(d + 'T12:00Z').toLocaleDateString('en', { timeZone: 'UTC', day: 'numeric', month: 'long', ...o }), rest = A.visitors - A.top.reduce((c, [, n]) => c + n, 0), most = A.top[0][1], days = Math.round((Date.parse(A.to) - Date.parse(A.from)) / 864e5) + 1;
  $('who-head').textContent = `${num(A.visitors)} visitors in ${days} days, and ${num(A.players)} of them played`; $('who-text').textContent = `They started ${num(A.games)} games between them. ${Math.round(A.phones / A.visitors * 100)}% came on a phone. Most are in Lebanon, and many of the rest live in countries with large Lebanese communities.`;
  $('who-note').textContent = `Counted from ${day(A.from)} to ${day(A.to, { year: 'numeric' })}, starting the day we began counting. Somebody who comes back on another day counts again.`;
  $('lands').append(...[...A.top, [`${A.countries - A.top.length} other countries`, rest]].map(([n, v]) => { const bar = make('i'); bar.style.width = v / most * 100 + '%'; return make('tr', {}, make('th', { scope: 'row', textContent: n }), make('td', {}, bar), make('td', { className: 'num', textContent: Math.round(v / A.visitors * 100) + '%' })); }));
  const link = ([t, to]) => make('a', { href: to, target: '_blank', rel: 'noopener', textContent: t }); $('said').hidden = !COMMENTS.length; $('quotes').append(...COMMENTS.map((c) => make('figure', {}, make('blockquote', { textContent: c.text }), make('figcaption', {}, link([`${c.by} on Reddit`, c.link]))))); $('links').append(...LINKS.map(link)); $('foot-links').append(...LINKS.map(link)); $('foot-links').hidden = !LINKS.length; $('least').textContent = money(LEAST);
}

async function load() {
  try { market = await api('market'); $('closed').textContent = market.open ? '' : 'Ad space is not on sale yet. You can already look around.'; } catch (e) { $('closed').textContent = e.message; } taken = new Set(market.taken || []); for (const id of chosen) if (taken.has(id)) chosen.delete(id); $('practice').hidden = !market.test; if (CONTACT && (market.open || market.test)) { $('help').hidden = false; $('mail').textContent = CONTACT; $('mail').href = `mailto:${CONTACT}?subject=${encodeURIComponent('Advertising in Beirut Standoff')}`; } label(); list(); draw(); const all = Object.values(market.seen || {}), n = all.reduce((c, v) => c + v, 0); $('who-boards').hidden = n < 500; $('who-boards').textContent = `In the last 7 days, players looked at the boards in the game ${num(n)} times.`;
}
const q = new URLSearchParams(location.search), old = keep.get(), asked = [q.get('board'), ...(q.get('boards') || '').split('.')].filter((id) => SPOT.has(id)); for (const id of asked.length ? asked : old.spots || []) if (SPOT.has(id)) chosen.add(id); if (WEEKS.includes(old.weeks)) { weeks = old.weeks; document.querySelector(`#weeks [value="${weeks}"]`).checked = true; }
for (const i of ['name', 'link', 'email']) $(i).value = old[i] || ''; $('mine').hidden = !Object.keys(keys.all()).length; audience(); go(q.has('back') ? 2 : asked.length ? 1 : 0, false); recall(); await load(); if (asked.length) plan.show([...chosen].map((id) => SPOT.get(id))); if (asked.length || q.has('back')) $('steps').scrollIntoView({ block: 'start' });
addEventListener('pageshow', (e) => { if (e.persisted) { busy = false; load(); } }); // back from the payment page
