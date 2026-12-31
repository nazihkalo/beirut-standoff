// The start page's background: the standoff first, then one landmark after another, each drifting slowly while it is up.
// Pictures are fetched one at a time, the next one while the last one is up, and only the one on screen (and the one fading) is kept.
/** x, y: the part of the picture that stays in view when the screen is narrower or flatter than the picture, in percent. */
export const VIEWS = [
  { id: 'rocks', name: 'Pigeon Rocks, Raouche', x: 72, y: 50 },
  { id: 'mosque', name: 'Al-Amin Mosque', x: 67, y: 50 },
  { id: 'marina', name: 'Zaitunay Bay', x: 62, y: 60 },
  { id: 'martyrs', name: 'Martyrs’ Square', x: 66, y: 60 },
  { id: 'clock', name: 'Nejmeh Square', x: 57, y: 40 },
  { id: 'holiday-inn', name: 'The Holiday Inn', x: 66, y: 40 },
];
export const viewFile = (id) => `/assets/title/${id}.webp`;
const FIRST = 1800, EACH = 3000, FADE = 700; // milliseconds. FIRST counts from when the page was opened, so slow code does not add to it. FADE is also in style.css (.view)

/** `begin`: index.html picks the first landmark and already asks for its picture, or it would wait behind the whole game. `on` says whether the start page is really being looked at. Between two rounds the standoff, which is the page's own picture, comes back. */
export function backdrop(art, on, { begin = globalThis.firstView ?? Math.floor(Math.random() * VIEWS.length), first = Math.max(200, FIRST - performance.now()), each = EACH } = {}) {
  if (navigator.connection?.saveData || matchMedia('(prefers-reduced-motion: reduce)').matches) return; // one still picture for them
  const tag = art.appendChild(Object.assign(document.createElement('span'), { className: 'where' })); let k = 0, now = null;
  const swap = (el, name = '') => { const was = now; now = el; if (el) { tag.before(el); el.getBoundingClientRect(); el.classList.add('on'); } else was?.classList.remove('on'); tag.classList.remove('on'); setTimeout(() => { was?.remove(); tag.textContent = name; tag.classList.toggle('on', !!name); }, FADE); }; // the new picture fades in over the old one
  const next = async () => {
    if (!on()) return void setTimeout(next, 1000);
    const v = VIEWS[(begin + k) % VIEWS.length], back = k === VIEWS.length; k = back ? 0 : k + 1; if (back) { swap(null); return void setTimeout(next, each); }
    const pic = new Image(); pic.src = viewFile(v.id); try { await pic.decode(); } catch { return void setTimeout(next, each); } // no connection: the picture that is up stays
    if (on()) { const el = document.createElement('i'); el.style.cssText = `background-image:url(${pic.src});background-position:${v.x}% ${v.y}%`; el.className = k % 2 ? 'view' : 'view left'; swap(el, v.name); if (k < VIEWS.length) new Image().src = viewFile(VIEWS[(begin + k) % VIEWS.length].id); } setTimeout(next, each);
  };
  setTimeout(next, first);
}
