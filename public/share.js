// Sharing: a link that drops a friend into the same mission, a message, and a picture of the game as it looks right now.
import { clock } from './today.js';
import { isCode } from './friends-rules.js';
import { SITE as OURS } from './site.js';
const SITE = OURS.home, ROLES = ['protest', 'forces', 'driver', 'landed', 'flight', 'drive', 'girl'], PLACES = ['downtown', 'serail', 'airport'], NAME = { protest: 'a protester', forces: 'the security forces', driver: 'a driver stuck in traffic', landed: 'a traveller with a suitcase', flight: 'a traveller late for a flight' };
const SIDE = { protest: 'the protesters', forces: 'the security forces', valet: 'the Valets' };

/** The address to share. A copy on somebody's own computer still shares the real site. */
/** The pictures to choose from. Each has its own address, /c/<id>, because chat apps show the picture of the page a link leads to. */
export const CARDS = [
  { id: 'guard', name: 'Guarding the mosque', line: 'Pick a side in Beirut, or just steal the tank. It runs in your browser.' }, // the first one is what a plain link shows
  { id: 'barricade', name: 'The barricade', line: 'I am at the barricade. Bring tires.' },
  { id: 'forces', name: 'Security forces', line: 'I am with the security forces. Come and clear the road with me.' },
  { id: 'car', name: 'On the road', line: 'Every car in Beirut is unlocked. Come for a drive.' },
  { id: 'mosque', name: 'Al-Amin Mosque', line: 'Meet me at the Al-Amin Mosque, and bring a car.' },
  { id: 'cathedral', name: 'St George Cathedral', line: 'Meet me at St George Cathedral, right beside the mosque.' },
  { id: 'martyrs', name: 'Martyrs’ Square', line: 'Meet me at Martyrs’ Square, and pick a side on the way.' },
  { id: 'clock', name: 'Nejmeh Square', line: 'Meet me under the clock at Nejmeh Square.' },
  { id: 'egg', name: 'The Egg', line: 'Meet me at the Egg. It is still standing.' },
  { id: 'serail', name: 'Grand Serail', line: 'Meet me outside the Grand Serail. Expect traffic.' },
  { id: 'airport', name: 'Airport Road', line: 'My flight leaves in five minutes and the airport road is closed. Help.' },
];
export const cardFile = (id) => (id === CARDS[0].id ? '/assets/ui/share.jpg' : `/assets/cards/${id}.jpg`);
export function shareLink({ side, place, ms, card, ref } = {}, home = SITE) { // ref: the code of whoever shares it, see friends.js
  const u = new URL(card !== CARDS[0].id && CARDS.some((c) => c.id === card) ? `/c/${card}` : '/', /^https:\/\//.test(home) ? home : SITE); if (isCode(ref)) u.searchParams.set('ref', ref); if (!ROLES.includes(side)) return u.href; u.searchParams.set('side', side); if (side === 'drive' || side === 'girl') return u.href;
  if (PLACES.includes(place)) u.searchParams.set('place', place); if (Number.isInteger(ms) && ms > 0) u.searchParams.set('beat', ms); return u.href;
}
export function shareText({ side, ms, who, corners, card } = {}) {
  if (side === 'drive') return who ? `I work for ${SIDE[who]} in Beirut now${corners ? `, and we hold ${corners} ${corners === 1 ? 'corner' : 'corners'}` : ''}. Come and take ${corners === 1 ? 'it' : corners ? 'them' : 'one'} from me.` : 'I am loose in Beirut and every car is unlocked. Come and pick a side.';
  if (side === 'girl') return 'Pilates, matcha, gossip in Saifi. I have never been so busy. Come and live my day in Beirut.';
  if (NAME[side] && ms) return `I finished Beirut Standoff in ${clock(ms)} as ${NAME[side]}. Beat that.`; if (NAME[side]) return `I am playing Beirut Standoff as ${NAME[side]}. Which side are you on?`; return (CARDS.find((c) => c.id === card) || CARDS[0]).line;
}
/** A challenge from a link: { side, place, ms }, or null. Times no mission can have are ignored. */
export function readDare(search) { const q = new URLSearchParams(search), ms = Number(q.get('beat')), side = q.get('side'), place = q.get('place') || 'downtown'; return Number.isInteger(ms) && ms >= 25e3 && ms < 300e3 && !['drive', 'girl'].includes(side) && ROLES.includes(side) && PLACES.includes(place) ? { side, place, ms } : null; }

/** The game as it looks now, cropped to the size of a card. The canvas has to be copied at once, before the browser clears it. */
function crop(src) { const c = document.createElement('canvas'), W = c.width = 1200, H = c.height = 630, w = src.width, h = src.height, k = Math.max(W / w, H / h), sw = W / k, sh = H / k; c.getContext('2d').drawImage(src, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, W, H); return c; }
/** A picture with the name of the game and the message on it. */
async function picture(from, text) {
  let src = from; if (typeof from === 'string') { src = new Image(); src.src = from; await src.decode(); } const c = crop(src), W = c.width, H = c.height, x = c.getContext('2d');
  const l = x.createLinearGradient(0, H, 0, H * 0.4); l.addColorStop(0, '#0b1216ee'); l.addColorStop(1, '#0b121600'); x.fillStyle = l; x.fillRect(0, 0, W, H);
  const font = '"Avenir Next","Segoe UI",system-ui,sans-serif', lines = ['']; x.fillStyle = '#fff'; x.font = `600 30px ${font}`; for (const word of text.split(' ')) { if (x.measureText(lines.at(-1) + word).width > W - 120) lines.push(''); lines[lines.length - 1] += word + ' '; }
  const y = H - 46 - (lines.length - 1) * 38; lines.forEach((t, i) => x.fillText(t, 56, y + i * 38)); x.font = `800 76px ${font}`; x.fillText('Beirut Standoff', 56, y - 48); return new Promise((r) => c.toBlob(r, 'image/jpeg', 0.88));
}

/** The share dialog. `show(on)` opens it, `said(via, card)` counts which way was used. `friends` knows the player's own code, which makes whoever opens the link their friend. */
export function makeShare(el, show, tell = () => {}, friends = null) {
  const said = (via) => tell(via, card);
  const $ = (id) => document.getElementById(id), note = (t) => { $('h-said').textContent = t; }; let now = null, url = null, back = null, round = 0;
  const close = () => { round++; if (url) URL.revokeObjectURL(url); url = null; show(false); back?.isConnected && back.focus({ preventScroll: true }); };
  $('h-close').onclick = close; el.addEventListener('click', (e) => { if (e.target === el) close(); }); el.addEventListener('keydown', (e) => { if (e.code !== 'Escape') e.stopPropagation(); });
  $('h-copy').onclick = async () => { try { await navigator.clipboard.writeText(`${now.text} ${now.link}`); note('Copied. Paste it anywhere.'); } catch { $('h-url').select(); note('Press Ctrl or Cmd and C to copy the link.'); } said('copy'); };
  $('h-native').onclick = async () => { const files = now.file && navigator.canShare?.({ files: [now.file] }) ? { files: [now.file] } : {}; try { await navigator.share({ title: 'Beirut Standoff', text: now.text, url: now.link, ...files }); said('device'); } catch (e) { if (e.name !== 'AbortError') note('That did not work. Copy the link instead.'); } };
  for (const k of ['whatsapp', 'telegram', 'x', 'save']) $('h-' + k).addEventListener('click', () => said(k));
  let what = null, own = null, card = CARDS[0].id, list = []; // own: the game as it looked when the dialog opened
  const step = (d) => pick(list[(list.findIndex((c) => c.id === card) + d + list.length) % list.length].id);
  $('h-prev').onclick = () => step(-1); $('h-next').onclick = () => step(1); el.addEventListener('keydown', (e) => { if (e.target === $('h-url') || !['ArrowLeft', 'ArrowRight'].includes(e.code)) return; e.preventDefault(); step(e.code === 'ArrowLeft' ? -1 : 1); if (e.target.parentNode === $('h-cards')) $('h-cards').querySelector('[aria-checked=true]').focus(); });
  /** Puts the link and the message on all the buttons. */
  function address() {
    const ref = friends?.code, link = now.link = shareLink({ ...what, card, ref }, location.origin), text = now.text, q = encodeURIComponent; $('h-url').value = link; $('h-ref').hidden = !ref;
    $('h-whatsapp').href = `https://wa.me/?text=${q(`${text} ${link}`)}`; $('h-telegram').href = `https://t.me/share/url?url=${q(link)}&text=${q(text)}`; $('h-x').href = `https://x.com/intent/tweet?text=${q(text)}&url=${q(link)}`;
  }
  /** Changes the picture, and with it the message and the link. */
  async function pick(id) {
    card = id; const turn = ++round, text = shareText({ ...what, card }), one = list.find((c) => c.id === id); now = { link: '', text, file: null }; address(); $('h-text').textContent = text; note(''); $('h-which').textContent = one.name;
    for (const b of $('h-cards').children) { const on = b.dataset.id === id; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; if (on) $('h-cards').scrollTo({ left: b.offsetLeft - ($('h-cards').clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); }
    try { const b = await picture(id === 'now' ? own : cardFile(id), text); if (turn !== round || !b) return; now.file = new File([b], 'beirut-standoff.jpg', { type: 'image/jpeg' }); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(b); $('h-shot').src = $('h-save').href = url; $('h-shot').alt = `The picture that goes with your message: ${one.name}`; $('h-shot').style.visibility = ''; $('h-save').hidden = false; } catch (e) { console.info('no share picture:', e.message); }
  }
  return { close, open(w) {
    back = document.activeElement; what = w; const live = w.shot?.(); own = live ? crop(live) : null; list = own ? [{ id: 'now', name: 'Your game right now' }, ...CARDS] : CARDS; $('h-title').textContent = w.ms ? 'Challenge a friend' : 'Share with friends'; $('h-native').hidden = !navigator.share; $('h-save').hidden = true; $('h-shot').style.visibility = 'hidden';
    $('h-cards').replaceChildren(...list.map((c) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = c.id; b.title = c.name; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', c.name); let pic; if (c.id === 'now') { pic = document.createElement('canvas'); pic.width = 192; pic.height = 101; pic.getContext('2d').drawImage(own, 0, 0, 192, 101); } else { pic = new Image(); pic.alt = ''; pic.src = `/assets/cards/${c.id}-s.jpg`; } b.append(pic); b.onclick = () => pick(c.id); return b; }));
    show(true); (navigator.share ? $('h-native') : $('h-copy')).focus({ preventScroll: true }); pick(own ? 'now' : card === 'now' ? CARDS[0].id : card);
    if (friends && !friends.code) friends.ensure().then((c) => { if (c && !el.hidden) address(); }); // the first time, the code arrives a moment later
  } };
}
