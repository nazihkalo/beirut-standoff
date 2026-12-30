// The heads-up display: minimap, waypoint, speed, messages. Reads the game, never changes it.
import { GOALS } from './standoff-rules.js';
import { running } from './play.js';
import { FACTIONS as SIDE } from './city-rules.js';
const $ = (id) => document.getElementById(id), show = (id, on) => { $(id).hidden = !on; }, put = (id, t) => { const e = $(id); if (e.textContent !== String(t)) e.textContent = t; };
/** What is left of something that runs out: a bar with one part for each. The part that is coming back fills up dimly. Things you only have one of get no bar. */
const left = (id, max, n = 0) => { const e = $(id), on = max > 1, whole = Math.floor(n), mark = on ? `${max} ${whole} ${Math.round((n - whole) * 20)}` : ''; if ((e.dataset.left || '') === mark) return; e.dataset.left = mark; e.classList.toggle('stock', on); e.classList.toggle('out', on && !whole); if (!on) return e.removeAttribute('aria-description'); e.style.setProperty('--max', max); e.style.setProperty('--whole', `${whole / max * 100}%`); e.style.setProperty('--next', `${n / max * 100}%`); e.setAttribute('aria-description', `${whole} of ${max} left`); };
const again = (el, cls = 'on') => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
const TAP = { E: 'Car', F: 'Photo', T: 'Auto', Q: 'Radio', R: 'Retry', H: 'Horn', G: 'Mask', N: 'Map', Space: 'Jump' };
/** On a phone, "press E" becomes "tap Car". */
export const words = (t) => (document.body.classList.contains('touching') ? t.replace(/\b([Pp])ress (Space|[EFTQRHGN])\b/g, (_, p, k) => `${p === 'P' ? 'T' : 't'}ap ${TAP[k]}`) : t);
const mm = $('map').getContext('2d'), S = 220;

export function makeHud(audio, pause) {
  let toastT = 0, sayT = 0, foundT = 0, streetT = 0, keysT = 0, zoom = 0.95, lastRun = null, lastStep = 0, bad0 = false, touching = () => document.body.classList.contains('touching'), stacked = () => touching() || innerWidth <= 1100, queue = [], blocks = [];
  /** Big centre-screen moments, one at a time. Bad news jumps the queue. */
  const moment = (kind, a, b, c = '', ms = 4600) => { const m = { kind, a, b, c, ms }; if (kind === 'busted' || kind === 'fail') { queue = []; show('say', false); play(m); } else if (queue.length < 3) { queue.push(m); if ($('found').hidden) { clearTimeout(foundT); next(); } } };
  const next = () => { if (!queue.length) return; if (!$('say').hidden || !$('bust').hidden) { foundT = setTimeout(next, 400); return; } play(queue.shift()); }; // one message at a time
  const quiet = () => { queue = []; clearTimeout(foundT); show('found', false); };
  const play = ({ kind, a, b, c, ms }) => { const f = $('found'), [x, y, , z] = f.children; x.textContent = a; y.textContent = b.replaceAll('-', '-\u2060'); z.textContent = c; streetT = 0; // names like al-Amin stay in one piece
    f.className = kind; f.style.setProperty('--ms', ms + 'ms'); f.hidden = true; void f.offsetWidth; f.hidden = false; clearTimeout(foundT); foundT = setTimeout(() => { show('found', false); streetT = 0; next(); }, ms); };
  // The job offer opens in full, then folds to one line so it does not sit on the view.
  const job = $('job'), offer = { t: 0, last: 0, at: null };
  const fold = (on) => { if (job.classList.contains('compact') === on) return; job.classList.toggle('compact', on); $('m-more').setAttribute('aria-expanded', String(!on)); streetT = 0; };
  new MutationObserver(() => { if (job.hidden) return; offer.t = 0; offer.at = null; offer.held = false; fold(touching()); }).observe(job, { attributes: true, attributeFilter: ['hidden'] });
  const hold = (on) => { offer.held = on; fold(!on); };
  job.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hold(true); }); job.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hold(false); });
  job.addEventListener('focusin', (e) => { if (e.target.id !== 'm-more' && e.target.matches(':focus-visible')) hold(true); }); job.addEventListener('focusout', (e) => { if (e.target.id !== 'm-more' && !job.contains(e.relatedTarget)) hold(false); });
  job.addEventListener('click', (e) => { if (e.target.closest('#m-go')) return; if (touching() || e.target.closest('#m-more')) hold(job.classList.contains('compact')); });
  $('m-more').addEventListener('keydown', (e) => { if (e.code === 'Enter') e.stopPropagation(); }); // Enter anywhere else takes the job
  const stepOffer = (g) => {
    const dt = Math.max(0, Math.min(0.1, g.t - offer.last)); offer.last = g.t; if (job.hidden || offer.held || job.classList.contains('compact') || !$('found').hidden) return;
    offer.t += dt; offer.at ||= { x: g.me.x, z: g.me.z }; if (offer.t > 6 || Math.hypot(g.me.x - offer.at.x, g.me.z - offer.at.z) > 0.6) fold(true);
  };
  const ui = {
    pause, side: null, // side: which one the player took in the street standoff
    reset() { ui.side = null; put('p-photo', 'Photo'); put('p-car', 'Car'); document.body.classList.remove('standoff', 'stuck', 'travel'); put('p-space', 'Jump'); put('p-horn', 'Horn'); $('p-car').classList.remove('faint'); for (const i of ['front', 'kit', 'goals']) show(i, false); $('fumes').style.opacity = 0; streetT = 0; lastRun = null; bad0 = false; queue = []; clearTimeout(foundT); for (const i of ['objective', 'say', 'found', 'way', 'finder', 'toast', 'bust', 'meet', 'raise']) show(i, false); put('crew', ''); },
    busted(fine) { moment('busted', 'Caught by the patrol', 'Busted', fine ? `You pay a $${fine} fine` : 'They let you off with a lecture', 4200); },
    toast(t) { const bust = /^Busted!/.test(t) && t.match(/\$(\d+)/); if (/^Busted!/.test(t)) return ui.busted(bust ? +bust[1] : 0); streetT = 0; $('toast').textContent = words(t); show('toast', true); clearTimeout(toastT); toastT = setTimeout(() => show('toast', false), 3200); },
    car(on) {
      $('keys').innerHTML = (['driver', 'landed', 'flight'].includes(ui.side) ? (on ? [['W A S D', 'drive'], ['Space', 'handbrake'], ['V', 'real street'], ['Esc', 'menu']] : [['W A S D', 'move'], ['Shift', 'run'], ['I', 'IQOS'], ['V', 'real street'], ['Esc', 'menu']]) : ui.side ? (on ? [['W A S D', 'drive'], ['F', 'tear gas'], ['E', 'get out'], ['Esc', 'menu']] : [['W A S D', 'move'], ['Shift', 'run'], ['Mouse', 'aim'], ['V', 'real street'], ['Esc', 'menu']]) : on ? [['W A S D', 'drive'], ['Space', 'handbrake'], ['E', 'get out'], ['T', 'autodrive'], ['H', 'horn'], ['Q', 'radio'], ['N', 'map'], ['V', 'real street']] : [['W A S D', 'move'], ['Shift', 'run'], ['Space', 'jump'], ['E', 'get in a car'], ['F', 'photo'], ['I', 'IQOS'], ['N', 'map'], ['V', 'real street'], ['Esc', 'menu']]).map(([k, t]) => `<span><kbd>${k}</kbd>${t}</span>`).join('');
      show('speed', on); document.body.classList.toggle('driving', on); $('keys').classList.remove('quiet'); clearTimeout(keysT); keysT = setTimeout(() => $('keys').classList.add('quiet'), 14000); put('p-space', on ? 'Brake' : 'Jump'); put('p-car', on ? 'Exit' : 'Car');
    },
    objective(run) {
      const bad = run.state === 'failed', el = $('objective'); show('objective', true); show('o-retry', bad); put('o-title', run.m.title); put('o-step', bad ? run.why : run.label || run.step.objective); el.classList.toggle('free', !!run.free); el.classList.toggle('bad', bad); put('o-pips', run.m.steps.map((_, i) => (i < run.i ? '●' : '○')).join('')); $('o-pips').setAttribute('aria-label', `${run.i} of ${run.m.steps.length} stops done`);
      streetT = 0; if (bad0 && !bad) quiet(); bad0 = bad; if (bad && stacked()) { quiet(); show('say', false); } else if (bad) moment('fail', run.m.title, run.why, '', 3200); else if (!bad && run !== lastRun && !run.quiet) moment('begin', run.m.giver, run.m.title, `${run.m.steps.length} ${run.city ? run.m.steps.length === 1 ? 'step' : 'steps' : 'stops'}`, 3400); else if (run.i > lastStep) again(el, 'tick');
      lastRun = run; lastStep = run.i;
    },
    line(who, text, cash) { put('s-who', who); put('s-text', text); put('s-cash', cash ? `+$${cash}` : ''); show('say', true); streetT = 0; quiet(); clearTimeout(sayT); sayT = setTimeout(() => show('say', false), 6000); },
    complete(run) { show('objective', false); show('say', false); queue = []; clearTimeout(foundT); show('found', false); put('d-title', run.m.title); put('d-text', run.m.outro); put('d-who', run.m.giver); put('d-cash', `$${run.earned.toLocaleString('en')} earned`); show('done', true); },
    reward(n) { $('gain').textContent = `+$${n}`; again($('gain')); },
    moment,
    hideJob() { show('objective', false); streetT = 0; lastRun = null; },
    finished(run, cash, note) { ui.hideJob(); ui.line(run.m.giver, run.m.outro, cash); if (note) ui.toast(note); },
    /** The bar while a flag goes up. Null hides it. */
    raise(k, name = '', text = '') { show('raise', k !== null); if (k === null) return; put('r-name', text || `Raising your flag at ${name}`); $('r-bar').style.transform = `scaleX(${k.toFixed(3)})`; },
    /** Somebody to talk to: { who, title, text, options }, or null when you walk away. */
    meet(p) {
      const el = $('meet'); show('meet', !!p); streetT = 0; if (!p) return; put('e-who', p.who); put('e-title', p.title); put('e-text', p.text); el.style.setProperty('--side', p.colour || 'var(--amber)'); show('e-close', !!p.close); $('e-close').onclick = () => { $('e-close').blur(); p.close(); };
      $('e-list').replaceChildren(...p.options.map((o, i) => { const b = Object.assign(document.createElement('button'), { type: 'button', disabled: !!o.off }), k = Object.assign(document.createElement('kbd'), { textContent: i + 1 }), t = Object.assign(document.createElement('span'), { textContent: o.label }), n = Object.assign(document.createElement('small'), { textContent: o.note || '' }); if (o.bad) n.className = 'bad'; b.append(k, t, n); b.onclick = () => { b.blur(); o.run(); }; return b; }));
    },
    flash() { again($('flash')); },
    discovered(g, name) { ui.reward(100); moment('place', 'Discovered', name, `${g.count('l:')} of ${g.finds.length} landmarks`); g.onFound?.(); },
    postcard(g, name) { ui.reward(150); moment('place', 'Lost postcard', name, `${g.count('c:')} of ${g.cards.length} postcards`); g.onFound?.(); },
    frame(g) {
      const run = g.run, c = g.car; put('cash', '$' + g.cash.toLocaleString('en')); put('stars', '★'.repeat(Math.ceil(g.heat))); const bust = !g.screens && g.bust > 0.4; show('bust', bust); if (bust) $('bust').lastChild.firstChild.style.transform = `scaleX(${Math.min(1, g.bust / 3)})`;
      show('mode', !!(c && g.auto)); press('KeyT', !!g.auto); press('KeyQ', !!audio.radio); if (g.city) put('crew', g.city.title); put('others', g.others?.text || ''); show('p-wave', !!g.others?.nearest(80)); put('tally', !g.finds.length ? '' : `${g.count('l:')}/${g.finds.length} landmarks  ·  ${g.count('c:')}/${g.cards.length} postcards`);
      if (c) { put('kmh', Math.round(Math.abs(c.f) * 3.6)); put('gear', c.f < -0.5 ? 'R' : c.gear || 1); $('rpm').style.transform = `scaleX(${c.rpm || 0.2})`; $('rpm').className = c.rpm > 0.9 ? 'hot' : ''; }
      if (run?.target || (run?.city && run.state !== 'complete')) { const s = Math.ceil(run.time); put('o-time', run.free ? '' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); put('o-dist', !run.target ? '' : Math.round((!g.car && g.distance < 90 ? g.distance : g.pathLength) / 10) * 10 + ' m'); $('o-time').classList.toggle('low', s < 15); $('o-bar').style.transform = `scaleX(${Math.min(1, run.time / (run.full || 1))})`; }
      else show('objective', false);
      if (g.t > streetT || g.t < 1) { streetT = g.t + 0.6; const r = g.street(); put('st-latin', r ? r.latin || r.name : ''); put('st-local', r && r.latin && r.latin !== r.name ? r.name : ''); blocks = ['pads', 'stick', 't-pause', 'objective', 'corner', 'wallet', 'speed', 'job', 'say', 'toast', 'phone', 'bust', 'done', 'found', 'keys', 'real', 'meet', 'raise', 'front', 'kit', 'goals'].map((i) => $(i)).filter((e) => !e.classList.contains('quiet')).map((e) => { const q = e.getBoundingClientRect(); return { left: q.left, right: q.right, top: q.top, bottom: q.bottom, side: e.id === 'corner' && !touching() && stacked(), down: e.parentNode.id === 'rail' && stacked() || (q.top + q.bottom) / 2 < innerHeight * 0.45 }; }).filter((q) => q.right > q.left); }
      if (g.standoff) standoff(g, g.standoff); stepOffer(g); waypoint(g); minimap(g);
    },
  };
  let goalMark = '';
  const ring = (id, v, low) => { $(id).style.strokeDashoffset = (100 - 100 * v).toFixed(1); $(id).classList.toggle('low', v < low); };
  function standoff(g, s) {
    if (!s.live) return; const trip = s.trip?.on ? s.trip : null, stuck = s.civil, own = s.side === 'protest', k = s.stock[s.side], t = Math.max(0, Math.ceil(s.left)), car = g.me.state === 'car', width = (id, v) => { $(id).style.transform = `scaleX(${v.toFixed(3)})`; };
    put('f-time', `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`); const part = stuck ? s.progress : s.share; put('f-from', trip ? (s.side === 'landed' ? 'Airport' : 'City') : stuck ? 'You' : 'Protesters'); put('f-to', trip ? (s.side === 'landed' ? 'City' : 'Airport') : stuck ? 'The other end' : 'Security forces'); put('k-label', stuck && !trip ? 'Patience' : 'Health'); put('k-second', trip ? 'Arms' : 'Mask air'); width('f-crowd', part); $('f-mark').style.left = `${part * 100}%`; const list = GOALS[s.side], cur = s.goal, count = (q) => (q.need > 1 ? ` (${Math.min(q.need, s.tally[q.id] || 0)}/${q.need})` : ''), at = list.indexOf(cur); if (cur) put('f-goal', touching() ? `${cur.brief}${count(cur).replace(/[()]/g, '')}` : `Goal ${at + 1} of ${list.length}: ${cur.text}${count(cur)}`);
    const mark = list.map((q) => `${q === cur}${s.tally[q.id] || 0}`).join() + s.side; if (mark !== goalMark) { goalMark = mark; $('g-list').replaceChildren(...list.map((q) => Object.assign(document.createElement('li'), { textContent: q.text + count(q), className: (s.tally[q.id] || 0) >= q.need ? 'done' : q === cur ? 'now' : '' }))); }
    for (const what of ['throw', 'build', 'rocket']) for (const id of ['k-' + what, what === 'throw' ? 'p-photo' : 'p-' + what]) left(id, stuck ? 0 : s.full[what]?.[0], k?.[what]);
    width('k-nerve', s.nerve); $('k-nerve').className = s.nerve < 0.35 ? 'low' : ''; width('k-filter', trip ? trip.arms : s.filter); ring('r-nerve', s.nerve, 0.35); ring('r-filter', trip ? trip.arms : s.filter, 0.25); $('k-worn').classList.toggle('worn', !!s.mask); put('k-throw', own ? 'Molotov' : 'Tear gas'); put('k-rocket', 'Fireworks'); $('k-rocket').parentNode.hidden = $('p-rocket').hidden = !own; put('k-build', own ? 'Burning tires' : 'Push'); put('k-mask', s.mask ? 'Mask off' : 'Mask on'); put('k-use', own ? 'Throw gas back' : car ? 'Get out' : 'Use a vehicle'); if (stuck) { put('k-throw', 'Yell'); put('k-rocket', 'Radio'); $('k-rocket').parentNode.hidden = false; put('k-build', 'Honk'); $('k-build').parentNode.hidden = !car; put('k-use', car ? 'Get out' : 'Get in'); put('p-horn', 'Honk'); put('p-photo', 'Yell'); put('p-car', car ? 'Exit' : 'Get in'); $('k-mask').parentNode.hidden = true; put('k-hk', 'H'); $('fumes').style.opacity = s.inGas ? car ? 0.35 : 0.8 : 0; if (trip) { const how = trip.how, bike = g.car === trip.moped, lift = how === 'head' ? 'Put down' : how === 'fallen' ? 'Pick up' : 'Lift'; put('k-throw', how === 'fallen' ? 'Pick up' : `${lift} suitcase`.replace('Put down suitcase', 'Put suitcase down')); $('k-throw').parentNode.hidden = car; $('k-rocket').parentNode.hidden = true; const use = car ? (bike ? 'Get off' : 'Get out') : how === 'fallen' ? '' : trip.close === trip.moped ? 'Get on' : trip.close ? 'Get in' : ''; if (use) put('k-use', use); $('k-use').parentNode.hidden = !use; put('p-photo', lift); put('p-car', use || 'Get on'); $('p-car').classList.toggle('faint', !use); } else $('k-throw').parentNode.hidden = $('k-use').parentNode.hidden = false; return; } $('k-throw').parentNode.hidden = $('k-use').parentNode.hidden = false; put('k-hk', 'R'); put('p-photo', own ? 'Molotov' : 'Tear gas'); put('p-build', own ? 'Tires' : 'Push'); put('p-rocket', 'Fireworks'); put('p-car', own ? 'Throw back' : car ? 'Get out' : 'Get in'); for (const i of ['k-build', 'k-mask']) $(i).parentNode.hidden = car;
    $('fumes').style.opacity = s.inGas ? (s.mask ? 0.25 : 0.85) : 0; $('fumes').classList.toggle('masked', !!s.mask);
  }
  const pad = (k) => document.querySelector(`#pads [data-k=${k}]`), pads = { KeyT: pad('KeyT'), KeyQ: pad('KeyQ') }, press = (k, on) => { const v = String(on); if (pads[k].getAttribute('aria-pressed') !== v) pads[k].setAttribute('aria-pressed', v); };
  /** Keeps the marker (about 64 x 46, its foot at x,y) on screen and off every panel. */
  function clear(x, y) {
    const W = innerWidth, H = innerHeight, m = 40; x = Math.min(W - m, Math.max(m, x)); y = Math.min(H - 34, Math.max(62, y));
    for (let n = 0; n < 3; n++) for (const q of blocks) if (x + 34 > q.left && x - 34 < q.right && y > q.top - 6 && y - 46 < q.bottom + 6) { if (q.side) x = q.right + 40; else if (q.down) y = q.bottom + 54; else y = q.top - 8; }
    return [x, y];
  }
  function waypoint(g) {
    const el = $('way'), n = g.targetNode, on = g.run?.target && n; show('finder', !!(on && g.subject && g.distance < 90)); if (!on) return show('way', false);
    const sub = g.subject && g.distance < 90 ? g.subject : null, x = sub ? sub.x : n.x, z = sub ? sub.z : n.z, y = g.y(x, z) + (sub ? Math.min(sub.h, 22) : 8), e = g.camera.matrixWorldInverse.elements, p = g.camera.projectionMatrix.elements;
    const vx = e[0] * x + e[4] * y + e[8] * z + e[12], vy = e[1] * x + e[5] * y + e[9] * z + e[13], vz = e[2] * x + e[6] * y + e[10] * z + e[14], w = Math.max(0.1, Math.abs(vz)); let sx = vx * p[0] / w, sy = vy * p[5] / w; const behind = vz > 0; if (behind) sy = -0.8;
    const k = Math.max(1, Math.abs(sx) / 0.9, Math.abs(sy) / 0.72, behind ? 0.9 / Math.max(0.05, Math.abs(sx)) : 0); sx /= k; sy = behind ? -0.55 : sy / k; if (behind) sx = Math.sign(vx) * 0.9;
    const [px, py] = clear((sx + 1) / 2 * innerWidth, (1 - sy) / 2 * innerHeight);
    show('way', true); el.classList.toggle('edge', k > 1 || behind); el.style.transform = `translate(${px}px,${py}px) translate(-50%,-100%)`; const d = `${Math.round(Math.hypot(x - g.me.x, z - g.me.z))} m`; if (el.lastChild.textContent !== d) el.lastChild.textContent = d;
    if (g.subject) { const ok = Math.abs(sx) < 0.6 && !behind, t = ok ? words('Press F to take the photo') : `Turn to face ${g.subject.name}`, f = $('finder'); f.classList.toggle('ok', ok); if (f.firstChild.textContent !== t) f.firstChild.textContent = t; }
  }
  function minimap(g) {
    if (g.map.frame) return; // the city map draws itself (wide/atlas.js)
    const c = mm, { canvas, R } = g.map, me = g.me, C = S / 2; zoom += ((g.car ? 0.78 - Math.min(0.3, Math.abs(g.car.f) * 0.012) : 1.05) - zoom) * 0.05;
    c.setTransform(2, 0, 0, 2, 0, 0); c.fillStyle = '#e8e4da'; c.fillRect(0, 0, S, S); c.translate(C, C); c.scale(zoom, zoom); c.rotate(g.yaw - Math.PI); c.translate(-me.x, -me.z); c.drawImage(canvas, -R, -R, 2 * R, 2 * R);
    const path = g.path && (!g.car && g.distance < 90 ? [me, g.targetNode] : trim(g)); // on foot and close, just point at it
    if (path) for (const [col, w] of [['#fff', 9], ['#ef7d0e', 5.5]]) { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.beginPath(); c.moveTo(me.x, me.z); for (const p of path) c.lineTo(p.x, p.z); c.stroke(); }
    const dot = (x, z, r, col, rim = '#fff') => { c.fillStyle = rim; c.beginPath(); c.arc(x, z, (r + 1.5) / zoom, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(x, z, r / zoom, 0, 7); c.fill(); };
    if (!g.car) for (const k of g.cars) if (k.mode === 'parked') dot(k.x, k.z, 3, '#2f7fd0');
    for (const f of g.finds) if (g.found.has('l:' + f.name)) dot(f.x, f.z, 3, '#8a6d3b');
    for (const k of g.cards) if (k.m.visible && Math.hypot(k.x - me.x, k.z - me.z) < 60) dot(k.x, k.z, 3.5, '#fff', '#c4417a'); // only shown once you are close
    const rim = (q, r, col, edge) => { const dx = q.x - me.x, dz = q.z - me.z, d = Math.hypot(dx, dz), far = (C - 10) / zoom; if (d > far && !edge) return; const k = Math.min(1, far / (d || 1)); dot(me.x + dx * k, me.z + dz * k, r, col); }; // the sides stay on the edge of the map, so you always know the way
    if (g.city) { for (const t of g.city.turf) rim(t, 3.5, t.owner ? SIDE[t.owner].colour : '#9aa3a8'); for (const p of g.city.posts) rim(p, p.kind === 'hq' ? 5.5 : 4, p.kind === 'hq' ? SIDE[p.faction].colour : p.kind === 'event' ? '#2f9e5f' : '#1a2126', p.kind !== 'contact'); }
    for (const k of g.cops) dot(k.x, k.z, 4.5, Math.floor(g.t * 5) % 2 ? '#e3342f' : '#2f6fe0');
    if (g.run?.target) { const dx = g.targetNode.x - me.x, dz = g.targetNode.z - me.z, d = Math.hypot(dx, dz), k = Math.min(1, (C - 13) / zoom / (d || 1)); dot(me.x + dx * k, me.z + dz * k, 6.5, '#ef7d0e'); }
    c.setTransform(2, 0, 0, 2, 0, 0); c.translate(C, C); c.save(); c.rotate(-(g.car ? g.car.h : me.h) + g.yaw); c.fillStyle = '#1a2126'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -10); c.lineTo(7, 8); c.lineTo(0, 4); c.lineTo(-7, 8); c.closePath(); c.fill(); c.stroke(); c.restore();
    const a = g.yaw - Math.PI, r = C - 14; c.fillStyle = '#1a2126'; c.beginPath(); c.arc(Math.sin(a) * r, -Math.cos(a) * r, 9, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = '700 11px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('N', Math.sin(a) * r, -Math.cos(a) * r + 0.5);
  }
  const trim = (g) => { const p = g.path; return p.length > 1 && (p[1].x - p[0].x) * (g.me.x - p[0].x) + (p[1].z - p[0].z) * (g.me.z - p[0].z) > 0 ? p.slice(1) : p; };
  return ui;
}

/** Thumb stick, look-by-drag and buttons for phones and tablets. `get` returns the running game. */
export function bindTouch(get, pause) {
  $('o-retry').onclick = () => { const g = get(); if (g && !g.paused) g.press('KeyR'); };
  if (!matchMedia('(pointer: coarse)').matches) return; document.body.classList.add('touching'); show('touch', true);
  const st = $('stick'), nub = st.firstChild, move = (e) => { const r = st.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; const d = Math.max(1, Math.hypot(x, y)); x /= d; y /= d; nub.style.transform = `translate(${x * 40}px,${y * 40}px)`; const g = get(); if (g) { g.touch.x = x; g.touch.z = -y; g.touch.run = +running(g.touch.run, Math.hypot(x, y)); st.classList.toggle('run', !!g.touch.run); } };
  st.onpointerdown = (e) => { st.setPointerCapture(e.pointerId); move(e); }; st.onpointermove = (e) => { if (st.hasPointerCapture(e.pointerId)) move(e); };
  st.onpointerup = st.onpointercancel = () => { nub.style.transform = ''; st.classList.remove('run'); const g = get(); if (g) g.touch.x = g.touch.z = g.touch.run = 0; };
  for (const b of $('pads').children) { const k = b.dataset.k; b.onpointerdown = (e) => { b.setPointerCapture(e.pointerId); const g = get(); if (!g || g.paused) return; if (k === 'Space') g.touch.hand = 1; g.press(k); };
    b.onclick = (e) => { const g = get(); if (e.detail === 0 && g && !g.paused) g.press(k); }; // keyboard or switch control
    b.onpointerup = b.onpointercancel = () => { const g = get(); if (g && k === 'Space') g.touch.hand = 0; }; }
  let last = null; addEventListener('pointerdown', (e) => { if (e.target.id === 'view') last = { id: e.pointerId, x: e.clientX, y: e.clientY }; }); addEventListener('pointermove', (e) => { if (last?.id !== e.pointerId) return; get()?.look((e.clientX - last.x) * 1.6, (e.clientY - last.y) * 1.6); last.x = e.clientX; last.y = e.clientY; }); addEventListener('pointerup', (e) => { if (last?.id === e.pointerId) last = null; });
  addEventListener('pointercancel', (e) => { if (last?.id === e.pointerId) last = null; });
  for (const t of ['gesturestart', 'dblclick']) document.addEventListener(t, (e) => e.preventDefault()); // no pinch or double-tap zoom in Safari
  document.addEventListener('visibilitychange', () => { const g = get(); if (document.hidden && g && !g.paused) pause(true); });
  $('t-pause').onclick = () => pause(true);
}
