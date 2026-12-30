// Friends in the page: the list, your own name and picture, who is online, and invitations to play. The rules are in friends-rules.js, the server in cloudflare/friends.mjs.
// Nobody gets a profile just by playing. It is made when somebody shares, opens the list, or comes through a friend's link.
import { FACE, isCode, readRef, withoutRef, whatText, askText, joinLink, ago, inOrder, nameOf, tint, initial } from './friends-rules.js';
import { link } from './together-rules.js';
const $ = (id) => document.getElementById(id), show = (id, on) => { $(id).hidden = !on; }, WAIT = 7e3, HUSH = 10 * 60e3; // HUSH: the same friend is announced once in this time
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

/** A round picture of somebody, or the first letter of their name. */
export function face(f, dot = false) {
  const e = make('span', { className: 'face' }), letter = () => { e.replaceChildren(initial(f), ...(dot && f.on ? [make('i')] : [])); }; e.setAttribute('aria-hidden', 'true'); e.style.setProperty('--c', tint(f?.c || '')); letter();
  if (f?.pic) { const i = make('img', { alt: '', src: '/api/friends/pic/' + f.pic, onerror: letter }); e.replaceChildren(i, ...(dot && f.on ? [make('i')] : [])); } return e;
}
/** Cuts the middle out of a photo and makes it small. Drawing it again also drops the place and time that phones write into photos. */
async function small(file) {
  const b = await createImageBitmap(file), c = make('canvas', { width: FACE, height: FACE }), s = Math.min(b.width, b.height), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, FACE, FACE); x.imageSmoothingQuality = 'high'; x.drawImage(b, (b.width - s) / 2, (b.height - s) / 2, s, s, 0, 0, FACE, FACE); b.close(); return c.toDataURL('image/jpeg', 0.86);
}

/** `on`: only the online version has friends. `modal(on)` opens the dialog, `share()` the share window, `playing()` says what an invitation should lead to, `say(text)` shows a line in the game, `fresh()` is true for somebody who has never played. */
export function makeFriends({ on, keep, count, modal, share, playing, say, fresh }) {
  let id = keep.get('me', null), line = null, me = null, up = false, off = 0, at = null, saidAt = null, back = null, sure = false; if (!isCode(id?.c) || typeof id.k !== 'string') id = null;
  const list = new Map(), asks = new Map(), sent = new Map(), told = new Map(), rung = new Set(), waiting = [], cards = []; let ref = null;
  const tell = (m) => line?.say(m) || false, note = (t, bad = false) => { $('q-said').textContent = t; $('q-said').classList.toggle('bad', bad); }, known = () => new Set(keep.get('met', []));

  // ---------- the address that brought somebody here ----------
  const came = readRef(location.search); if (new URLSearchParams(location.search).has('ref')) history.replaceState(history.state, '', withoutRef(location.href)); // before anything is counted
  if (on && came && came !== id?.c) { keep.set('ref', came); const newHere = fresh(); keep.set('came', { new_here: newHere }); count('referral_opened', { new_here: newHere }); }
  if (on) ref = keep.get('ref', null); if (!isCode(ref)) ref = null;

  // ---------- the line to the server ----------
  const hello = () => (saidAt = at, { t: 'hi', ...(id && { c: id.c, k: id.k }), n: String(keep.get('name', '') || '').slice(0, 40), w: at, ...(ref && { ref }) });
  const connect = () => { if (on) line ||= link(hear, hello, { url: `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/friends/live` }); };
  const settle = (v) => { for (const f of waiting.splice(0)) f(v); };
  function forget() { id = me = null; up = false; keep.set('me', null); keep.set('met', []); list.clear(); asks.clear(); sent.clear(); }
  function hear(m) {
    if (!m) { up = false; return draw(); } if (m.now) off = m.now - Date.now();
    if (m.gone) { forget(); if (waiting.length || ref) tell(hello()); else { line?.end(); line = null; } return draw(); } // the server deleted it, or this browser did
    if (m.me) {
      up = true; me = m.me; if (me.k) { id = { c: me.c, k: me.k }; keep.set('me', id); } list.clear(); asks.clear(); for (const f of m.all) list.set(f.c, f); for (const a of m.asks) asks.set(a.c, a);
      if (m.met) met(m.met); newcomers(); for (const a of m.asks) ring(a); settle(id.c); if (saidAt !== at) tell({ t: 'at', w: at }); const n = String(keep.get('name', '') || '').trim(); if (n && n !== me.n) tell({ t: 'name', n });
    }
    if (m.f) { const was = list.get(m.f.c); list.set(m.f.c, m.f); if (!was) { if (me) me.brought++; newcomers(); } else if (!was.on && m.f.on && Date.now() - (told.get(m.f.c) || 0) > HUSH) { told.set(m.f.c, Date.now()); say(`${nameOf(m.f)} is online`); } }
    if (m.x) { list.delete(m.x); asks.delete(m.x); keep.set('met', [...known()].filter((c) => c !== m.x)); }
    if (m.ask) { asks.set(m.ask.c, m.ask); ring(m.ask); }
    if (m.asked) { if (m.ok) sent.set(m.asked, Date.now()); note(!m.ok ? 'You just invited them. Give them a moment.' : m.on ? `${nameOf(list.get(m.asked))} has your invitation.` : `${nameOf(list.get(m.asked))} is not here now. They will see it if they open the game within a day.`); }
    if ('name' in m) { if (me) me.n = m.name; if (m.no) note('That name cannot be used. Try another one.', true); }
    if ('pic' in m && me) me.pic = m.pic;
    draw();
  }
  /** What came of opening somebody's link. */
  function met({ c, how }) {
    ref = null; keep.set('ref', null); const f = list.get(c); if (how === 'new' && f) {
      keep.set('met', [...known(), c]); count('friend_added', { new_here: !!keep.get('came', null)?.new_here }); const named = !!me.n;
      card({ f, title: `You and ${nameOf(f)} are friends now`, text: `You can see when the other one is playing, and invite each other.${named ? '' : ' Add your name, so they know who you are.'}`, yes: [named ? 'See friends' : 'Add your name', () => api.open('welcome')], no: ['Undo', () => tell({ t: 'drop', c })], secs: 40 });
    } else if (how === 'full') card({ title: 'This friend list is full', text: 'You can still play. Ask them to make some room.', no: ['Close'] });
  }
  /** Tells about everybody who came through this player's own link, also while they were away. */
  function newcomers() {
    const old = known(), all = [...list.values()], add = all.filter((f) => !old.has(f.c)); if (!add.length) return; keep.set('met', all.map((f) => f.c)); const f = add[0];
    card({ f, title: add.length > 1 ? `${add.length} new friends came through your link` : `${f.n || 'Somebody'} came through your link`, text: add.length > 1 ? 'They are in your friend list now.' : 'You are friends now.', yes: ['See friends', () => api.open('newcomer')], no: ['Close'], secs: 14 });
  }
  function ring(a) {
    const f = list.get(a.c), key = a.c + a.at; if (!f || rung.has(key)) return; rung.add(key);
    card({ f, ask: a.c, title: `${nameOf(f)} invites you`, text: askText(a.w), yes: ['Join', () => answer(a.c, true)], no: ['Not now', () => answer(a.c, false)], secs: 40 });
  }
  function answer(c, joined) {
    const a = asks.get(c), i = cards.findIndex((q) => q.ask === c); if (i >= 0) { cards.splice(i, 1); knock(); } asks.delete(c); tell({ t: 'done', c }); draw(); if (!a) return; count('invite_answered', { joined, role: a.w.side }); if (joined) setTimeout(() => { location.href = joinLink(a.w); }, 120); // a moment for the answer to leave
  }

  // ---------- cards that knock ----------
  let cardT = 0;
  function card(c) { if (c.ask) for (let i = cards.length - 1; i >= 0; i--) if (cards[i].ask === c.ask) cards.splice(i, 1); cards.push(c); knock(); }
  function knock() {
    clearTimeout(cardT); const c = cards[0]; show('knock', !!c); if (!c) return; const end = (f) => { if (cards[0] === c) cards.shift(); knock(); f?.(); document.activeElement?.blur(); };
    const b = ([t, f], cls) => make('button', { type: 'button', className: cls, textContent: t, onclick: () => end(f) }), yes = c.yes && b(c.yes, 'go'); if (yes) yes.append(make('kbd', { textContent: 'Y' }));
    $('knock').replaceChildren(...(c.f ? [face(c.f)] : []), make('div', {}, make('b', { textContent: c.title }), make('p', { textContent: c.text })), make('div', { className: 'do' }, ...(yes ? [yes] : []), ...(c.no ? [b(c.no, '')] : [])));
    if (c.secs) cardT = setTimeout(() => end(), c.secs * 1000);
  }
  addEventListener('keydown', (e) => { if (e.code !== 'KeyY' || e.repeat || e.metaKey || e.ctrlKey || $('knock').hidden || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return; const y = $('knock').querySelector('.go'); if (y) { e.preventDefault(); e.stopPropagation(); y.click(); } }, true); // before any open dialog hears it: the mouse may be locked to the game

  // ---------- the list ----------
  function row(f) {
    const a = asks.get(f.c), n = nameOf(f), now = Date.now(), did = now - (sent.get(f.c) || 0) < 10e3, li = make('li', { className: f.on ? 'on' : '' }), b = (k, text, go, cls = '') => { const e = make('button', { type: 'button', textContent: text, onclick: go, className: cls }); e.dataset.k = k + f.c; return e; };
    const drop = b('drop', '×', () => { if (drop.dataset.sure) { tell({ t: 'drop', c: f.c }); count('friend_removed'); return; } drop.dataset.sure = 1; drop.textContent = 'Remove?'; drop.setAttribute('aria-label', `Really remove ${n}?`); setTimeout(() => { delete drop.dataset.sure; drop.textContent = '×'; drop.setAttribute('aria-label', 'Remove ' + n); }, 4000); }, 'drop'); drop.setAttribute('aria-label', 'Remove ' + n); drop.title = 'Remove';
    const main = a ? b('join', 'Join', () => { api.close(); answer(f.c, true); }, 'go') : b('ask', did ? 'Invited' : 'Invite', () => { const w = playing(); if (tell({ t: 'ask', c: f.c, w })) { count('friend_invited', { online: !!f.on, role: w.side }); sent.set(f.c, Date.now()); draw(); setTimeout(draw, 10.1e3); } else note('The connection is gone. Try again in a moment.', true); }, f.on ? 'go' : ''); main.disabled = !a && did; main.setAttribute('aria-label', `${main.textContent} ${n}`);
    li.append(face(f, true), make('div', {}, make('bdi', { textContent: n }), make('small', { textContent: a ? `Invites you: ${askText(a.w)}` : f.on ? whatText(f.w) : `Last here ${ago(now + off - f.at)}` })), main, drop); return li;
  }
  function draw() {
    const all = inOrder(list.values()), n = all.filter((f) => f.on).length; $('s-on').textContent = n ? `${n} online` : ''; $('p-on').textContent = n ? `${n} online` : ''; if ($('friends').hidden) return;
    const held = document.activeElement?.dataset?.k, armed = $('q-list').querySelector('[data-sure]'); if (!armed) { $('q-list').replaceChildren(...all.map(row)); if (held) $('q-list').querySelector(`[data-k="${held}"]`)?.focus({ preventScroll: true }); } // a list that moves under a finger could remove the wrong one
    show('q-none', up && !all.length); show('q-off', !up); show('q-mine', !!me); if (!me) return; const mine = $('q-face'); if (mine.dataset.pic !== `${me.pic}${me.n}`) { mine.dataset.pic = `${me.pic}${me.n}`; mine.replaceChildren(face({ ...me })); } show('q-nopic', !!me.pic); $('q-pick').textContent = me.pic ? 'Change picture' : 'Add a picture';
    if (document.activeElement !== $('q-name')) $('q-name').value = me.n; $('q-count').textContent = `${all.length ? `${all.length} ${all.length === 1 ? 'friend' : 'friends'}` : 'No friends here yet'}${me.brought ? `, ${me.brought} through your link` : ''}`;
  }
  async function picture(body) {
    note('Saving…'); try { const r = await fetch('/api/friends/pic', { method: 'POST', headers: { 'X-Friend': id.c, 'X-Friend-Key': id.k }, body }), v = await r.json(); if (!r.ok) throw new Error(v.error); me.pic = v.pic; note(body ? 'Your friends see this picture now.' : 'The picture is gone.'); count('profile_picture', { set: !!body }); draw(); } catch (e) { note(e instanceof TypeError ? 'The picture could not be sent. Try again.' : e.message, true); }
  }
  $('q-pick').addEventListener('click', () => $('q-file').click()); $('q-nopic').addEventListener('click', () => picture(''));
  $('q-file').addEventListener('change', async () => { const f = $('q-file').files[0]; $('q-file').value = ''; if (!f || !id) return; let s; try { s = await small(f); } catch { return note('That file could not be opened as a picture. Try a JPEG or PNG.', true); } picture(s); });
  $('q-form').addEventListener('submit', (e) => { e.preventDefault(); const n = $('q-name').value.trim(); if (!n) return; note(''); $('q-name').blur(); keep.set('name', n); note('Saved.'); });
  $('q-share').addEventListener('click', () => share()); $('q-close').addEventListener('click', () => api.close()); $('friends').addEventListener('click', (e) => { if (e.target === $('friends')) api.close(); });
  $('friends').addEventListener('keydown', (e) => { if (e.code !== 'Escape') e.stopPropagation(); }); // the game listens for keys too
  $('q-bye').addEventListener('click', () => { if (!sure) { sure = true; $('q-bye').textContent = 'Really delete it? Your friends lose you too'; setTimeout(() => { sure = false; $('q-bye').textContent = 'Delete my profile'; }, 5000); return; } if (tell({ t: 'bye' })) { count('profile_deleted'); api.close(); } else note('The connection is gone. Try again in a moment.', true); });

  const api = {
    get code() { return on ? id?.c || null : null; },
    /** Makes sure there is a profile, and gives its code. Null when the server cannot be reached. */
    ensure() { if (!on) return Promise.resolve(null); if (up && id) return Promise.resolve(id.c); return new Promise((r) => { waiting.push(r); connect(); setTimeout(() => r(id?.c || null), WAIT); }); },
    open(from) { if (!on) return; back = document.activeElement; count('friends_opened', { from, friends: list.size, online: [...list.values()].filter((f) => f.on).length }); modal(true); note(''); $('q-off').textContent = 'Looking for your friends…'; draw(); $('friends').scrollTop = 0; $('q-close').focus({ preventScroll: true }); api.ensure().then(() => { if (!up) $('q-off').textContent = 'Your friends cannot be reached right now. The game keeps trying.'; draw(); }); },
    close() { modal(false); back?.isConnected && back.focus({ preventScroll: true }); },
    /** What this player is doing now, for their friends to see. */
    at(w) { at = w; tell({ t: 'at', w }); if (w && keep.get('came', null)) { count('referral_played', { new_here: !!keep.get('came', {}).new_here, role: w.side }); keep.set('came', null); } },
    renamed(n) { if (up && n && n !== me?.n) tell({ t: 'name', n }); },
  };
  show('s-friends', on); show('p-friends', on); if (id || ref) connect(); return api;
}
