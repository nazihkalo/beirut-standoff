// Sharing: a link that drops a friend into the same mission, a message, and a picture of the game as it looks right now.
import { clock } from './today.js';
const SITE = 'https://beirutstandoff.app', ROLES = ['protest', 'forces', 'driver', 'landed', 'flight', 'drive'], PLACES = ['downtown', 'serail', 'airport'], NAME = { protest: 'a protester', forces: 'the security forces', driver: 'a driver stuck in traffic', landed: 'a traveller with a suitcase', flight: 'a traveller late for a flight' };
const SIDE = { protest: 'the protesters', forces: 'the security forces', valet: 'the Valets' };

/** The address to share. A copy on somebody's own computer still shares the real site. */
export function shareLink({ side, place, ms } = {}, home = SITE) {
  const u = new URL('/', /^https:\/\//.test(home) ? home : SITE); if (!ROLES.includes(side)) return u.href; u.searchParams.set('side', side); if (side === 'drive') return u.href;
  if (PLACES.includes(place)) u.searchParams.set('place', place); if (Number.isInteger(ms) && ms > 0) u.searchParams.set('beat', ms); return u.href;
}
export function shareText({ side, ms, who, corners } = {}) {
  if (side === 'drive') return who ? `I work for ${SIDE[who]} in Beirut now${corners ? `, and we hold ${corners} ${corners === 1 ? 'corner' : 'corners'}` : ''}. Come and take ${corners === 1 ? 'it' : corners ? 'them' : 'one'} from me.` : 'I am loose in Beirut and every car is unlocked. Come and pick a side.';
  if (NAME[side] && ms) return `I finished Beirut Standoff in ${clock(ms)} as ${NAME[side]}. Beat that.`; if (NAME[side]) return `I am playing Beirut Standoff as ${NAME[side]}. Which side are you on?`; return 'Pick a side in Beirut, or just steal the tank. It runs in your browser.';
}
/** A challenge from a link: { side, place, ms }, or null. Times no mission can have are ignored. */
export function readDare(search) { const q = new URLSearchParams(search), ms = Number(q.get('beat')), side = q.get('side'), place = q.get('place') || 'downtown'; return Number.isInteger(ms) && ms >= 25e3 && ms < 300e3 && side !== 'drive' && ROLES.includes(side) && PLACES.includes(place) ? { side, place, ms } : null; }

/** The game as it looks now, cropped to a card with the name on it. */
async function picture(shot, text) {
  const c = document.createElement('canvas'), W = c.width = 1200, H = c.height = 630, x = c.getContext('2d'); let src = shot?.(); if (!src) { src = new Image(); src.src = '/assets/ui/share.jpg'; await src.decode(); x.drawImage(src, 0, 0, W, H); return new Promise((r) => c.toBlob(r, 'image/jpeg', 0.88)); }
  const w = src.width, h = src.height, k = Math.max(W / w, H / h), sw = W / k, sh = H / k; x.drawImage(src, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, W, H); const l = x.createLinearGradient(0, H, 0, H * 0.35); l.addColorStop(0, '#0b1216ee'); l.addColorStop(1, '#0b121600'); x.fillStyle = l; x.fillRect(0, 0, W, H);
  const font = '"Avenir Next","Segoe UI",system-ui,sans-serif'; x.fillStyle = '#fff'; x.font = `800 76px ${font}`; x.fillText('Beirut Standoff', 56, H - 118); x.font = `600 30px ${font}`; let line = '', y = H - 68; for (const word of text.split(' ')) { if (x.measureText(line + word).width > W - 120) { x.fillText(line, 56, y); line = ''; y += 38; } line += word + ' '; } x.fillText(line, 56, y); return new Promise((r) => c.toBlob(r, 'image/jpeg', 0.88));
}

/** The share dialog. `show(on)` opens it, `said(via)` counts which way was used. */
export function makeShare(el, show, said = () => {}) {
  const $ = (id) => document.getElementById(id), note = (t) => { $('h-said').textContent = t; }; let now = null, url = null, back = null, round = 0;
  const close = () => { round++; if (url) URL.revokeObjectURL(url); url = null; show(false); back?.isConnected && back.focus({ preventScroll: true }); };
  $('h-close').onclick = close; el.addEventListener('click', (e) => { if (e.target === el) close(); }); el.addEventListener('keydown', (e) => { if (e.code !== 'Escape') e.stopPropagation(); });
  $('h-copy').onclick = async () => { try { await navigator.clipboard.writeText(`${now.text} ${now.link}`); note('Copied. Paste it anywhere.'); } catch { $('h-url').select(); note('Press Ctrl or Cmd and C to copy the link.'); } said('copy'); };
  $('h-native').onclick = async () => { const files = now.file && navigator.canShare?.({ files: [now.file] }) ? { files: [now.file] } : {}; try { await navigator.share({ title: 'Beirut Standoff', text: now.text, url: now.link, ...files }); said('device'); } catch (e) { if (e.name !== 'AbortError') note('That did not work. Copy the link instead.'); } };
  for (const k of ['whatsapp', 'telegram', 'x', 'save']) $('h-' + k).addEventListener('click', () => said(k));
  return { close, async open(what) {
    back = document.activeElement; const id = ++round, link = shareLink(what, location.origin), text = shareText(what), q = encodeURIComponent; now = { link, text, file: null }; const shot = what.shot; $('h-title').textContent = what.ms ? 'Challenge a friend' : 'Share with friends'; $('h-text').textContent = text; $('h-url').value = link; note('');
    $('h-whatsapp').href = `https://wa.me/?text=${q(`${text} ${link}`)}`; $('h-telegram').href = `https://t.me/share/url?url=${q(link)}&text=${q(text)}`; $('h-x').href = `https://x.com/intent/tweet?text=${q(text)}&url=${q(link)}`; $('h-native').hidden = !navigator.share; $('h-save').hidden = true; $('h-shot').hidden = true; const drawing = picture(shot, text); show(true); (navigator.share ? $('h-native') : $('h-copy')).focus({ preventScroll: true });
    try { const b = await drawing; if (id !== round || !b) return; now.file = new File([b], 'beirut-standoff.jpg', { type: 'image/jpeg' }); url = URL.createObjectURL(b); $('h-shot').src = $('h-save').href = url; $('h-shot').hidden = $('h-save').hidden = false; } catch (e) { console.info('no share picture:', e.message); }
  } };
}
