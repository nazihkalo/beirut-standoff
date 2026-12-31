import { reached, renew, outdated, describe, reopen, reopened, arrived } from './fresh.js';
import { parseWorld } from './world.js';
import { mergeShops, placeShops, sameName } from './shops.js';
import { validMission, tidyMission, backupMission, sideJob } from './mission.js';
import { Audio } from './audio.js';
import { makeHud, bindTouch, words } from './hud.js';
import { PhotoView, findPhotos } from './photos.js';
import { GOALS, BRIEF, TITLE, WIN, MATCH } from './standoff-rules.js';
import { LITE } from './lite.js';
import { code as fetchCode } from './grab.js';
import { PLACES } from './places/index.js';
import { count, startStats, matchLog, driveLog } from './stats.js';
import { WideAtlas as Atlas } from './wide/atlas.js';
import { around, offLimits } from './wide/places.js';
import { StartMap, MISSIONS, SPOTS, MAP } from './startmap.js';
import { CITIES, cityId } from './cities/index.js';
import { SITE } from './site.js';
import { enter, here } from './cities/here.js';
import { TIPS as CITY_TIPS } from './cities/plain.js';
import { CityChoice } from './start-city.js';
import { makeShare, readDare } from './share.js';
import { live, clock, crowdText, scoreText, warText, BOARDS, TOP } from './today.js';
import { count as countWar } from './war.js';
import { FACTIONS } from './city-rules.js';
import { fetchAds } from './ads/fetch.js';
import { makeRegular } from './regular.js';
import { soon, paint } from './rest.js';
import { makeFriends } from './friends.js';
import { backdrop } from './backdrop.js';
import { readAt } from './friends-rules.js';

// The game is ten times the size of the start page, so the page does not wait for it. Whatever needs one of these comes after `await code()`.
let Game, Standoff, City, Wide, Together, Boards, becomeGirl, liftBridges, early, preload, emptyWorld, settleIn, preloadBare, setLight, coming = null;
const code = () => (coming ||= fetchCode('heavy.js', () => import('./heavy.js')).then((m) => { ({ Game, Standoff, City, Wide, Together, Boards, becomeGirl, liftBridges, early, preload, emptyWorld, settleIn, preloadBare, setLight } = m); arrived(); }).catch((e) => { coming = null; throw e; }));

const $ = (id) => document.getElementById(id);
const match = matchLog(), drive = driveLog(); let played = 0;
/** How far a match got, for the counts. */
const score = (g) => { const s = g.standoff, list = GOALS[s.side]; return { seconds: MATCH - Math.max(0, s.left), goals: list.filter((q) => (s.tally[q.id] || 0) >= q.need).length, of: list.length }; };
const quit = (leaving) => { if (game?.standoff?.side && GOALS[game.standoff.side]) match.quit(score(game), leaving); if (game) drive.end({ seconds: game.t, landmarks: game.count('l:') }, leaving); };
/** How many people are here, and the score everyone shares. Only the online version has them. */
let mine = false, best = null, time = null, shown = 'protest'; // time: the player's last win before the clock ran out, { r, ms, rank }
let war = null, ahead = 0; // the shared war for the corners, and how far the server's clock is ahead of ours
const warNow = () => war && countWar(war, Date.now() + ahead);
function drawWar(no) {
  const o = war.o; $('s-flags').replaceChildren(...Array.from({ length: 8 }, (_, i) => o['t' + i]).sort((a, b) => (a || 'z').localeCompare(b || 'z')).map((f) => { const u = document.createElement('u'); if (f) u.style.setProperty('--c', FACTIONS[f].colour); return u; }));
  $('s-lead').textContent = warText(o); $('s-war').classList.remove('wait'); game?.city?.sync(war, no); if (game?.city?.begun && !game.paused) game.city.prize(war.won); if (!$('atlas').hidden) atlas.drawWar();
}
const crowd = $('today').dataset.live === undefined ? null : live((d) => {
  if (d?.now) ahead = d.now - Date.now(); if (d?.w) { war = d.w; drawWar(d.no); } if (d?.b) { best = d.b; drawBoard(); } if (d?.run && time) { Object.assign(time, d.run); drawTime(); } if (d?.signed) signed(d.signed);
  if (d?.mine) mine = true; const c = d && crowdText(d); $('today').classList.toggle('on', !!d); show('t-here', !!c); show('v-today', !!d && mine); if (!d) return; const s = scoreText(d.d);
  if (c) $('t-here').textContent = c.here; $('t-doing').textContent = c?.doing ? `Right now: ${c.doing}.` : '';
  $('t-who').textContent = s.who; $('t-from').textContent = s.from; $('today').style.setProperty('--at', s.at + '%'); $('v-today').textContent = `Your mission counts. ${s.who}.`;
});
if (crowd) $('s-war').classList.add('wait'); if (crowd) $('today').hidden = $('s-board').hidden = $('v-board').hidden = false; // its space is kept from the start, so the buttons do not move under a thumb
const audio = new Audio();
const ads = SITE.standoff ? fetchAds() : Promise.resolve(null); ads.then((l) => show('s-ads', !!l?.open)); // what hangs on the billboards
let game = null, talk = null, missionNo = 0, loadNo = 0;
const keep = { get(k, d) { try { return JSON.parse(localStorage.getItem('turf:' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('turf:' + k, JSON.stringify(v)); } catch {} if (k === 'name') friends?.renamed(v); } };
let friends = null; // set up further down, once everything it needs is there
const AWAY = ['landed', 'flight']; // the two ways through the closed airport road
const settings = Object.assign({ quality: 'auto', sens: 1, volume: 0.7, invert: false, lock: true }, keep.get('settings', {})); audio.volume = settings.volume; audio.on = !settings.muted;
/** The sound button, the M key and the volume slider all end up here. */
audio.changed = (on) => { settings.muted = !on; keep.set('settings', settings); const b = $('sound'); b.setAttribute('aria-pressed', String(!on)); b.querySelector('span').textContent = on ? 'Sound on' : 'Muted'; $('set-sound').checked = on; if (!b.hidden) hintSound(2.5); };
/** The sound button is a hint: it shows for a few seconds, then leaves the picture. After that it is the M key, or Sound in the pause menu. */
let soundT = 0;
function hintSound(secs) { const b = $('sound'); b.classList.remove('gone'); show('sound', true); clearTimeout(soundT); soundT = setTimeout(() => { b.classList.add('gone'); soundT = setTimeout(() => show('sound', false), 500); }, secs * 1000); }

const show = (id, on) => { $(id).hidden = !on; };
const status = (text, bad = false) => { $('status').textContent = text; $('status').classList.toggle('bad', bad); };
async function api(url, opts) {
  let r; for (let i = 0; ; i++) try { r = await fetch(url, opts); break; } catch { if (!opts && i < 2) { await new Promise((ok) => setTimeout(ok, 700 + i * 1800)); continue; } throw new Error('The game server cannot be reached. Check that you are online and try again.'); }
  const data = await r.json(); if (!r.ok) throw new Error(data.error); return data;
}
const busy = (on) => { for (const b of document.querySelectorAll('#start button, #start input')) b.disabled = on; };

const RIOT_TIPS = ['Tear gas? Press G for your mask before you run out of health.', 'Burning tires stop the soldiers from pushing you back.', 'Aim fireworks low to hit the soldiers, or high to light up the sky.', 'A Molotov stops a truck or a tank for a while.', 'The tank drives straight over burning tires.', 'The orange arrow shows where to go next.', 'Your mask runs out of air. Take it off when the gas is gone.'];
const STUCK_TIPS = ['Yelling calms you down. It is also rude.', 'Yell twice near a pile on the road and someone may move it.', 'Honking makes people step aside, some of the time.', 'You can push a pile out of the way with your car, but your patience pays for it.', 'There is often space along the edge of the road.', 'Everyone else is also only going for bread.'];
const TRAVEL_TIPS = ['Walk with your suitcase. If you run into people, it tips over.', 'Lift your suitcase to climb over the tires. Your arms last eight seconds.', 'The moped fits between the cars. Your cousin does not.', 'Tear gas drifts for about ten seconds. Go round it, or wait.', 'The orange arrow shows where to go next.', 'Everyone on this road is late for something.'];
const ROAM_TIPS = ['Pull the handbrake into a bend and hold the slide. Long drifts pay.', 'Postcards lie near landmarks. They show on the minimap once you are close.', 'Press T in a car and it drives itself to the job.', 'Lost the patrol? Stay out of sight for a while and they give up.', 'Walk up to anything with wheels or tracks and press E. The driver may have opinions.', 'Press N for the map. Click any spot to set a marker.', 'You can work for all three sides, until one of them finds out.', 'Hold a corner for your side and it pays rent every minute.', 'Press Q in a car for the radio.', 'Races carry your spare seconds on to the next checkpoint.', 'Get out and walk. Landmarks count as discovered when you get near them.'];
const GIRL_TIPS = ['Hold the pose. Your instructor can see you.', 'The matcha is half of the outfit.', 'She does not run. She is fashionably late.', 'Follow the arrow. The girls are already at the table.', 'Every topic at the table gets a different answer.', 'Iced, even in January.'];
let tipT = 0;
function cancelLoad() { count('load_cancelled'); ++loadNo; window.gameReady = false; loadingDone(true); busy(false); status(''); show('start', true); $($('start').dataset.step === 'who' ? 'n-go' : 'n-play').focus(); }
// Browsers only let sound start from a tap or a key.
for (const t of ['pointerup', 'keydown']) addEventListener(t, () => { if (audio.ctx?.state === 'suspended') audio.ctx.resume(); });
function loading(k, text) { const el = $('loading'); el.hidden = false; el.classList.remove('out'); $('l-bar').style.transform = `scaleX(${k})`; $('l-step').textContent = text; }
function loadingDone(now) { clearInterval(tipT); if (now) return show('loading', false); $('loading').classList.add('out'); setTimeout(() => { if ($('loading').classList.contains('out')) show('loading', false); }, 650); }

let spot = new URLSearchParams(location.search).get('place') || keep.get('place', 'downtown'); if (!Object.hasOwn(PLACES, spot)) spot = 'downtown';
const BEIRUT = SITE.standoff; // without it there is no standoff and no Matcha Girl on this site
const TAB_WAS = document.title, tabName = (id) => { document.title = BEIRUT && id === 'beirut' ? TAB_WAS : BEIRUT ? CITIES[id].name : `${CITIES[id].name} · ${SITE.name}`; }; // the browser tab carries the name of the city
async function load(standoff = null, picked = null, as = null) { // the side to play, or nothing for the open city. `picked`: the spot chosen on the start page's map. `as`: the side the player walks around as, or null for nobody's
  const girl = standoff === 'girl'; if (girl) standoff = null; // her day happens in the open city
  const p = PLACES[(standoff && spot) || 'downtown'] || PLACES.downtown, town = standoff || girl ? CITIES.beirut : CITIES[choice.id], bare = !town.core; let TIPS = bare ? CITY_TIPS : AWAY.includes(standoff) ? TRAVEL_TIPS : standoff === 'driver' ? STUCK_TIPS : standoff ? RIOT_TIPS : girl ? GIRL_TIPS : town.sides ? ROAM_TIPS : CITY_TIPS;
  tabName(town.id); document.body.classList.remove('filming'); document.body.classList.toggle('invited', invited && !standoff && !girl && town.id === 'manama'); const id = ++loadNo; window.gameReady = false; busy(true); status(''); const from = performance.now(), what = { role: girl ? 'girl' : standoff || 'drive', place: bare ? town.id : p.id, city: town.id, light: LITE }; count('game_chosen', what); let got = 0; reached('loading', { role: what.role });
  $('l-place').textContent = standoff ? p.id === 'airport' ? 'Airport Road' : 'Beirut Standoff' : town.name; let tip = Math.floor(Math.random() * TIPS.length); $('l-tip').textContent = words(TIPS[tip]); clearInterval(tipT); tipT = setInterval(() => { $('l-tip').textContent = words(TIPS[++tip % TIPS.length]); }, 4500);
  loading(0.12, Game ? 'Unfolding the map' : 'Fetching the game'); show('l-cancel', true); setTimeout(() => audio.init(), 80); // the sound setup takes 0.3 s, so it hides behind the loading screen
  let files = 0; const arriving = new PerformanceObserver((l) => { files += l.getEntries().length; if (id === loadNo) $('l-bar').style.transform = `scaleX(${0.45 - 0.33 * 0.985 ** files})`; }); if (!Game) arriving.observe({ type: 'resource' }); // the bar moves with every file that comes in
  try {
    if (!coming && await outdated() && id === loadNo && renew('new version')) return loading(0.12, 'The game was just updated. Loading the new version'); // the first try was lost, perhaps long ago: today's game does not fit an old page
    let shopNote = ''; // missing store names should never stop the game
    const [osm, listed, wide] = await Promise.all([bare ? null : api(p.map + 'world.json'), bare ? [] : api(p.map + 'shops.json').catch((e) => { shopNote = e.message; return []; }), code().then(() => (standoff ? enter(town.id).then(() => null) : Wide.load(town.id)))]); arriving.disconnect(); if (id !== loadNo) return; if (bare) TIPS = here.place.map.tips;
    loading(0.45, 'Drawing the map'); await paint();
    let world; if (bare) world = emptyWorld(here.place); else { const lift = p.id === 'airport' ? liftBridges(osm) : { osm }; world = parseWorld(lift.osm, p.lat, p.lon); world.place = p; world.clear = p.clear; world.bridges = lift.bridges?.map((l) => l.map((q) => world.toLocal(q.lat, q.lon)));
    world.fronts = placeShops(world, mergeShops(world.osmShops, listed, p.lat, p.lon));
    for (const q of world.places) q.front = world.fronts.some((f) => Math.hypot(f.x - q.x, f.z - q.z) < 60 && sameName(f.name, q.name)); // no floating label where a real board hangs
    } wide?.adopt(world); if (bare) settleIn(world); loading(0.6, 'Fetching stone, glass and sky'); await (bare ? preloadBare : preload)(world); if (id !== loadNo) return; got = performance.now() - from; count('game_downloaded', { ...what, seconds: Math.round(got / 100) / 10 }); // gone after this without game_loaded: too much for the device, not for the connection
    loading(0.82, 'Raising the buildings'); show('l-cancel', false); await paint(); if (id !== loadNo) return;
    game?.dispose(); atlas.forget(); game = window.game = null; const guest = invited && !standoff && !girl && town.id === 'manama'; setLight(standoff ? null : guest && here.place.map.wedding || here.place.map.light); photos.place(world.place); show('sides', false); show('brief', false);
    // Each world gets a fresh canvas, because a disposed renderer cannot reuse the old one.
    const old = $('view'), canvas = old.cloneNode(); old.replaceWith(canvas); ui.reset();
    const stage = await Game.stage(canvas, world, LITE ? paint : soon); /* a phone needs the longer rest to throw its rubbish away: without it the peak is some 50 MB higher */ if (id !== loadNo) return stage.view.dispose();
    const g = new Game(canvas, stage, world, world.place.country, ui, audio, settings), place = `found:${(+world.lat).toFixed(3)},${(+world.lon).toFixed(3)}`; game = window.game = g; window.advance = advance;
    canvas.addEventListener('webglcontextlost', () => { if (canvas === $('view') && game) { count('graphics_lost', what, true); quit(true); restart('Your device ran low on graphics memory, so the game had to stop. Close other tabs, then pick a side to go again.'); } }, { signal: g.abort.signal }); // goes with its game: a listener left behind kept the whole old city in memory
    if (wide) { loading(0.85, here.place.map.words.load); wide.join(g); await wide.settle(g.me.x, g.me.z); if (id !== loadNo) return; if (bare) g.crowd.fill(); } if (settings.quality !== 'auto') g.setQuality(settings.quality);
    g.found = new Set(keep.get(place, [])); g.onFound = () => keep.set(place, [...g.found]); const first = g.cars[0].color; g.restore(standoff || girl ? null : keep.get(place + ':money', null)); let saved = ''; g.persist = () => { if (standoff || girl) return; const now = JSON.stringify(g.save()); if (now !== saved) { saved = now; keep.set(place + ':money', g.save()); } if (g.city) keep.set(place + ':city', g.city.save()); }; const t = setInterval(() => (g.dead ? clearInterval(t) : g.persist()), 1500);
    if (standoff) { loading(0.88, 'Filling the street'); await paint(); g.standoff = new Standoff(g); if (!g.standoff.at) throw new Error('No street here is wide enough for the standoff.'); g.standoff.done = (won) => { const sc = score(g), ms = Math.round(sc.seconds * 1000); match.finish(sc, won); regular.finished(won); time = won && g.standoff.left > 0 ? { r: g.standoff.side, ms } : null; crowd?.finish(won, time?.ms); setTimeout(() => { if (g === game) { const s = g.standoff, list = GOALS[s.side], n = list.filter((q) => (s.tally[q.id] || 0) >= q.need).length; const again = `You finished ${n} of ${list.length} goals. Stay as long as you like.`; if (s.side === 'landed') return sides(won ? 'Welcome home' : 'Still at the airport', `${won ? 'You are out, and so is your suitcase. Lunch is getting cold.' : 'Five minutes, and your cousin had to move the car.'} ${again}`); if (s.side === 'flight') return sides(won ? 'You made it' : 'You missed your flight', `${won ? 'You are at the airport on time. The flight is delayed, of course.' : 'The gate has closed. There is another flight tomorrow, inshallah.'} ${again}`); if (s.side === 'driver') return sides(won ? 'You made it' : 'Still stuck', `${won ? p.id === 'airport' ? 'You are through, and only a little late. The plane is even later.' : 'You are through. The bakery closed ten minutes ago.' : 'Five minutes, and you can still see where you started.'} ${again}`); sides(won ? 'Mission complete' : 'Mission failed', `${s.over === 'protest' ? 'The protesters hold the street.' : 'The security forces have reopened the road.'} ${again}`); } }, 1800); }; }
    else { loading(0.88, 'Filling the streets'); await paint(); if (girl) becomeGirl(g); g.city = new City(g, girl ? null : keep.get(place + ':city', null), { meet: ui.meet, chore: (kind) => newMission(kind), begun: noOffer, raised: (c, f) => crowd?.flag(c, f), war: warNow, changed: () => g.persist() }); if (picked && !girl) g.city.become(as); if (war && town.sides) g.city.sync(war); }
    if (p.id === 'downtown' && town.sides) { const l = await ads; if (id !== loadNo) return; if (l) g.boards = new Boards(g, l, (to) => { document.exitPointerLock?.(); window.open(to, '_blank', 'noopener'); count('billboard_opened', { shop: to.startsWith('/') }); }); } // boards are named after their place downtown, and the other two streets have a middle of their own
    loading(0.92, 'Polishing the light'); await paint(); try { await g.view.warm?.(); } catch (e) { console.warn('warm-up skipped:', e.message); }
    show('start', false); show('hud', true); ui.car(false); ui.frame(g); g.render(); loading(1, 'Ready'); g.start(); for (let i = 0; i < 3; i++) await paint(); if (g !== game) return; if (!standoff && (girl || picked)) g.city.arrive(!picked || picked.usual ? null : !picked.place && g.city.town?.start(picked.id) || { x: picked.x, z: picked.z, node: atlas.nearest(g, picked.x, picked.z) }); if (wide && (girl || picked)) await wide.settle(g.me.x, g.me.z); if (g !== game) return; if (picked?.board) g.boards?.visit(picked.board); const chosenSpot = standoff || picked || girl ? null : new Promise((go) => atlas.ask(async (p) => { g.city.arrive(p); if (wide && !wide.ready(g.me.x, g.me.z, 200)) { loading(0.9, 'Driving you there'); await wide.settle(g.me.x, g.me.z); loadingDone(); } go(); })); loadingDone(); // the graphics card swallows its backlog in the first frames, still out of sight
    status(''); reached('playing'); count('game_loaded', { ...what, download: Math.round(got / 100) / 10, seconds: Math.round((performance.now() - from) / 100) / 10 });
    regular.played(); if (!standoff) drive.begin(what, g.count('l:'));
    if (standoff) { game.paused = true; brief(standoff); window.gameReady = true; busy(false); return; }
    if (town.sides) crowd?.enter(girl ? 'girl' : 'drive'); friends.at({ side: girl ? 'girl' : 'drive' }); if (crowd && $('n-others').checked) { const asked = $('n-name').value.trim(); g.others = new Together(g, asked, (n) => { if (asked && n.startsWith('Guest ') && n !== asked) ui.toast(`That name cannot be used here. The others see you as ${n}`); g.others.hinted = performance.now() + 6e3; }); } window.gameReady = true; busy(false); const home = g.cars[0].color; await chosenSpot; if (g !== game) return;
    if (!girl) ui.toast((home === first ? 'Your ride is the orange one' : 'Your car is parked nearby') + '. Press N for the map' + (shopNote ? `. ${shopNote}` : ''));
    hintSound(5); if (girl) return void (busy(false), g.city.day.start()); const side = g.city.faction, open = here.place.map.words.open, hello = regular.name() ? `${open}, ${regular.name()}` : open; payday(g); if (guest && g.city.day?.invite) atOnce ? g.city.day.skip() : g.city.day.invite(); else if (!side) ui.moment('begin', hello, here.place.map.words.opened, here.place.map.words.welcome, 6500); else if (as) ui.moment('begin', hello, `You are with ${FACTIONS[side].name.replace('The', 'the')}`, `${FACTIONS[side].boss} has work for you downtown`, 6500); g.city.prize(warNow()?.won);
  } catch (err) { arriving.disconnect(); if (id === loadNo && err?.file === 'heavy.js' && !await outdated() && id === loadNo && await reopen(choice.other ? 'drive' : picked && !picked.board && !picked.linked ? 'again' : 'link', () => id === loadNo)) return count('load_failed', { ...what, ...describe(err), reason: err.message }, true);
    if (id === loadNo) { loadingDone(true); status(err?.message || 'Something went wrong while loading. Try again.', true); count('load_failed', { ...what, ...describe(err), reason: String(err?.message || err?.type || err).slice(0, 160) }); if (await outdated() && renew('new version')) status('The game was just updated. Loading the new version.'); } }
  if (id === loadNo) busy(false);
}

/** The money for coming back, paid out in the open city, where it can be spent. */
function payday(g) {
  const got = regular.collect(); if (!got) return; g.cash += got.cash; g.persist(); ui.reward(got.cash); const d = got.news, sum = `$${got.cash.toLocaleString('en')}`;
  ui.moment('place', !d ? 'Waiting for you' : d.run > 1 ? `Day ${d.run} in a row` : 'Welcome back', d?.title || sum, d?.title ? `Your new name around here, and ${sum}` : 'Come back tomorrow and it is more', 5200);
}
/** Choose a side, before the standoff and again after it. */
function sides(title, text) { modal('pause', false); $('v-title').textContent = title; $('v-text').textContent = text; const more = regular.line(); $('v-streak').textContent = more; show('v-streak', !!more); show('v-away', game.world.place.id === 'airport'); drawTime(); game.paused = true; game.keys.clear(); document.exitPointerLock?.(); audio.engine(-1, 0, false); modal('sides', true); $('sides').scrollTop = 0; $('v-keep').focus({ preventScroll: true }); }
/** Puts the end screen away and leaves the player in the street, without the clock and the goals. */
function keepPlaying() {
  const s = game.standoff, first = !s.free; if (!s.carryOn()) return; modal('sides', false); for (const i of ['front', 'goals']) show(i, false); game.paused = false; document.activeElement?.blur();
  if (first) { count('kept_playing', { role: s.side, place: game.world.place.id, won: s.over === s.side }); ui.toast(document.body.classList.contains('touching') ? 'Stay as long as you like. Pause has more missions' : 'Stay as long as you like. Press Esc for more missions'); }
}
/** The player's time on the end screen, with room for a name if it is among the fastest. */
function drawTime() {
  show('v-time', !!time); if (!time) return; $('v-ms').textContent = clock(time.ms); show('v-sign', !!time.rank && !time.done);
  const dared = dare && dare.side === time.r && dare.place === game?.world.place.id; show('v-dare', !!dared); if (dared) $('v-dare').textContent = time.ms < dare.ms ? `You beat your friend by ${((dare.ms - time.ms) / 1000).toFixed(1)} seconds. Send it back.` : `Your friend is still faster, with ${clock(dare.ms)}.`;
  $('v-rank').textContent = time.note || (time.late ? 'The connection dropped during this mission, so the time cannot go on the leaderboard.' : time.rank ? `That is number ${time.rank} of all time as ${ROLE[time.r]}.` : time.rank === 0 && best?.[time.r]?.length >= TOP ? `The slowest time on the leaderboard is ${clock(best[time.r].at(-1).ms)}.` : '');
}
function signed(s) {
  $('v-sign').querySelector('button').disabled = false; if (!time) return; if (s.why === 'name') { time.note = 'That name cannot be used. Try another one.'; drawTime(); return $('v-name').select(); }
  time.done = true; time.note = s.why ? 'The connection dropped, so the time could not be saved.' : s.kept ? `You already have a faster time under this name: ${clock(s.kept)}.` : s.rank ? `You are number ${s.rank} on the leaderboard.` : 'Someone was just faster, and pushed this time off the leaderboard.'; if (!s.why) keep.set('name', $('v-name').value.trim()); $('n-name').value = $('v-name').value.trim(); drawTime(); $('v-board').focus();
}
$('v-name').value = keep.get('name', '');
$('v-sign').addEventListener('submit', (e) => { e.preventDefault(); const b = $('v-sign').querySelector('button'); if (b.disabled) return; if (crowd?.sign($('v-name').value)) b.disabled = true; else signed({ why: 'gone' }); });

/** The leaderboard: the ten fastest wins of each mission. */
const ROLE = { protest: 'a protester', forces: 'security forces', driver: 'the driver stuck in traffic', landed: 'a traveller who just landed', flight: 'a traveller catching a flight' }, TAB = { protest: 'Protester', forces: 'Security forces', driver: 'Stuck in traffic', landed: 'Just landed', flight: 'Catch your flight' }, SPOT = { downtown: 'Downtown', serail: 'Grand Serail', airport: 'Airport Road' };
$('l-roles').append(...BOARDS.map((r) => { const l = document.createElement('label'), i = Object.assign(document.createElement('input'), { type: 'radio', name: 'board', value: r }), t = Object.assign(document.createElement('span'), { textContent: TAB[r] }); i.addEventListener('change', () => { shown = r; drawBoard(); }); l.append(i, t); return l; }));
function drawBoard() {
  if ($('board').hidden) return; const list = best?.[shown] || [], cell = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });
  document.querySelector(`#l-roles [value=${shown}]`).checked = true; show('l-none', !list.length); $('l-none').textContent = best ? 'Nobody has a time here yet. Yours could be the first.' : 'The leaderboard cannot be reached right now.';
  $('l-list').replaceChildren(...list.map((q) => { const li = document.createElement('li'); li.append(cell('bdi', q.n), cell('span', SPOT[q.p] || ''), cell('b', clock(q.ms))); return li; }));
}
let from = null;
function board(on, role) { if (on) { from = document.activeElement; shown = role || shown; } modal('board', on); if (on) { drawBoard(); $('board').scrollTop = 0; $('l-close').focus(); } else from?.focus(); }
$('s-board').addEventListener('click', () => board(true)); $('v-board').addEventListener('click', () => board(true, time?.r)); $('l-close').addEventListener('click', () => board(false)); $('board').addEventListener('click', (e) => { if (e.target === $('board')) board(false); });
const KEYS = {
  protest: [['W A S D', 'Move. Hold Shift to run'], ['Mouse', 'Look and aim'], ['Q', 'Shoot fireworks where you look'], ['F', 'Throw a Molotov at the orange ring'], ['R', 'Place burning tires on the road'], ['G', 'Gas mask on or off'], ['E', 'Throw the tear gas back']],
  forces: [['W A S D', 'Move or drive. Hold Shift to run'], ['Mouse', 'Look and aim'], ['F', 'Shoot tear gas at the orange ring'], ['R', 'Push people back with your shield'], ['G', 'Gas mask on or off'], ['E', 'Get in or out of a vehicle']],
};
KEYS.driver = [['W A S D', 'Drive'], ['H', 'Honk. Some people step aside'], ['F', 'Yell. It calms you down, and sometimes works'], ['Space', 'Handbrake'], ['E', 'Get out, or back in'], ['Q', 'Radio'], ['I', 'On foot: take an IQOS break']];
KEYS.landed = KEYS.flight = [['W A S D', 'Walk, ride or drive'], ['E', 'Get on or off the moped, or in or out of the car'], ['F', 'Lift your suitcase, or put it down'], ['Shift', 'Run. Your suitcase may tip over'], ['H', 'Honk'], ['I', 'On foot: take an IQOS break']];
let chosen = 'protest'; const dare = readDare(location.search);
/** The mission, spelled out before it starts. */
function brief(side) {
  const touch = document.body.classList.contains('touching'); chosen = side; modal('sides', false); const fly = game.world.place.id === 'airport'; $('b-title').textContent = fly && side === 'driver' ? 'Your mission: catch your flight' : TITLE[side]; $('b-text').textContent = BRIEF[side].replace(...(fly ? ['only went out for bread', 'have a flight to catch'] : ['', ''])); $('b-win').lastChild.textContent = WIN[side]; const dared = dare && dare.side === side && dare.place === game.world.place.id; show('b-dare', !!dared); if (dared) $('b-dare').textContent = `Your friend did this in ${clock(dare.ms)}. Beat that.`;
  $('b-goals').replaceChildren(...GOALS[side].map((q) => Object.assign(document.createElement('li'), { textContent: q.text }))); const list = touch && AWAY.includes(side) ? [['Left thumb', 'Walk, ride or drive. Push all the way to run'], ['Right thumb', 'Look around'], ['Buttons', 'Get on, Lift, Honk, Brake, IQOS'], ['Heart ring', 'Your health'], ['Suitcase ring', 'How long you can lift']] : touch && side === 'driver' ? [['Left thumb', 'Drive'], ['Right thumb', 'Look around'], ['Buttons', 'Honk, Yell, Brake, Exit, Radio, IQOS'], ['Heart ring', 'Your patience']] : touch ? [['Left thumb', 'Move. Push all the way to run'], ['Right thumb', 'Look and aim'], ['Buttons', side === 'protest' ? 'Molotov, Tires, Mask, Fireworks, Throw back. The bars show how many you have left' : 'Tear gas, Push, Mask, Get in. The bars show how many you have left'], ['Heart ring', 'Your health'], ['Mask ring', 'Air left in your mask']] : KEYS[side];
  $('b-keys').replaceChildren(...list.flatMap(([k, t]) => [Object.assign(document.createElement('dt'), { textContent: k }), Object.assign(document.createElement('dd'), { textContent: t })])); modal('brief', true); $('b-go').focus({ preventScroll: true }); $('brief').scrollTop = 0;
}
const ALL = ['protest', 'forces', 'driver', ...AWAY], open = () => ALL.filter((q) => !AWAY.includes(q) || game.world.place.id === 'airport');
$('b-back').addEventListener('click', () => brief(open()[(open().indexOf(chosen) + 1) % open().length]));
for (const side of ALL) $('v-' + side).addEventListener('click', () => brief(side));
$('b-go').addEventListener('click', () => { const side = chosen; modal('brief', false); ui.reset(); ui.side = side; document.body.classList.add('standoff'); document.body.classList.toggle('stuck', side === 'driver' || AWAY.includes(side)); document.body.classList.toggle('travel', AWAY.includes(side)); for (const i of ['job', 'done', 'phone', 'objective']) show(i, false); for (const i of ['front', 'kit', 'goals']) show(i, true); quit(); game.standoff.begin(side); match.begin(side, game.world.place.id, played++ > 0); mine = false; show('v-today', false); time = null; crowd?.enter(side, game.world.place.id); friends.at({ side, place: game.world.place.id }); game.paused = false; if (!game.hinted) { game.hinted = true; hintSound(5); } document.activeElement?.blur(); });
$('v-keep').addEventListener('click', keepPlaying); $('another').addEventListener('click', () => { time = null; sides('Another mission', 'Pick who you want to be. The street starts over.'); });
$('v-leave').addEventListener('click', () => { modal('sides', false); $('leave').click(); });
/** The start page has three steps: hello, the map, and who to be there. Every character can go everywhere; where there is a mission, that comes first. */
const DAYS = { drive: ['Free roam', 'Go anywhere and take any car. Work for three sides, switch when it suits you, and hold the corners.'], driver: ['Stuck in traffic', 'You only went out for bread. Honk, yell, and squeeze through.'], landed: ['Just landed', 'Get your suitcase out of the airport and into town.'], flight: ['Catch your flight', 'Get your suitcase through the protest to the airport.'],
  protest: ['The mission', 'Block the road with burning tires and push the soldiers back.'], forces: ['The mission', 'Push the crowd back and open the road.'], girl: ['A very busy day', 'Pilates, matcha, then gossip with the girls in Saifi Village. Your nails are done and nobody rushes you.'] };
const ROAM = { protest: 'Go anywhere as one of the protesters. The crowd hides you from the patrol, and there is work for you downtown.', forces: 'Go anywhere in uniform. Take any vehicle you like, tanks too, and nobody reports you.' };
/** Under which name this browser keeps what was found and earned in a city. */
const cityKey = (id) => { const c = CITIES[id]; return `found:${(+c.home.lat).toFixed(3)},${(+c.home.lon).toFixed(3)}`; };
const HOME = `found:${(+PLACES.downtown.lat).toFixed(3)},${(+PLACES.downtown.lon).toFixed(3)}:city`, saved = () => keep.get(HOME, null);
let who = 'walk', day = 'drive', place = MISSIONS.find((m) => m.place === spot); if (['protest', 'forces'].includes(saved()?.faction)) who = saved().faction;
const startMap = new StartMap($('n-map'), (p) => { place = p; if (p.place) keep.set('place', p.place); spot = p.place || 'downtown'; day = ''; lineup(); step('who'); }, () => { const at = saved()?.at; return Array.isArray(at) && at.length === 2 && at.every(Number.isFinite) && Math.hypot(...at) > 150 ? at : null; });
function step(name) { if (name === 'home') regular.draw(), again(); for (const i of ['home', 'map', 'who']) show('n-' + i, i === name); $('start').dataset.step = name; $('start').scrollTop = 0; status(''); if (name === 'map') startMap.open(); if (name === 'home') $('n-play').focus({ preventScroll: true }); else $('n-' + name).querySelector('h2').focus({ preventScroll: true }); }
/** What this character can do at this place. The first one is the suggestion. */
const waysFor = () => (who === 'girl' ? ['girl'] : who !== 'walk' ? place.place ? [who, 'drive'] : ['drive'] : place.place === 'airport' ? ['landed', 'flight', 'driver', 'drive'] : place.place ? ['driver', 'drive'] : ['drive']);
function lineup() {
  const ways = waysFor(), fly = place.place === 'airport'; if (!ways.includes(day)) day = ways[0]; const near = SPOTS.find((q) => Math.hypot(q.x - place.x, q.z - place.z) < 700);
  $('n-line').style.setProperty('--pic', `url(/assets/${place.pic || near?.pic || 'cards/car'}.jpg)`); $('n-walk').src = `/assets/start/${fly ? 'traveller' : 'pedestrian'}.webp`; for (const b of $('n-line').children) b.setAttribute('aria-pressed', b.dataset.who === who); $('n-where').textContent = place.name;
  $('n-ways').replaceChildren(...(ways.length > 1 ? ways : []).map((w) => { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: DAYS[w][0], onclick: () => { day = w; lineup(); $('n-ways').querySelector('[aria-pressed=true]').focus(); } }); b.setAttribute('aria-pressed', w === day); return b; }));
  const far = Math.hypot(place.x, place.z) > 900; $('n-text').textContent = day === 'girl' && far ? `${DAYS.girl[1]} All of it is downtown, so find a ride first.` : day === 'driver' && fly ? 'You have a flight to catch. Honk, yell, and squeeze through.' : day === 'drive' && ROAM[who] || DAYS[day][1]; show('s-war', !!crowd && day === 'drive'); show('n-together', !!crowd && ['drive', 'girl'].includes(day));
}
$('n-play').addEventListener('click', () => (choice.other ? load() : step('map'))); for (const b of document.querySelectorAll('#start .back')) b.addEventListener('click', () => step(b.closest('#n-who') ? 'map' : 'home'));
for (const b of $('n-line').children) b.addEventListener('click', () => { who = b.dataset.who; day = ''; lineup(); });
$('n-go').addEventListener('click', () => { const { id, name, x, z, place: p, pic, usual } = place; keep.set('again', { who, day, at: { id, name, x, z, place: p, pic, usual } }); load(day === 'drive' ? null : day, place, who === 'walk' ? null : who); });
addEventListener('keydown', (e) => { if (e.code === 'Escape' && !$('start').hidden && $('loading').hidden && ['credits', 'board', 'share', 'friends'].every((i) => $(i).hidden) && $('start').dataset.step !== 'home') step($('start').dataset.step === 'who' ? 'map' : 'home'); });
/** Playing with others in the open city. Only the online version has them. */
$('n-others').checked = keep.get('others', true); $('n-name').value = keep.get('name', ''); const named = () => show('n-named', $('n-others').checked); named();
$('n-others').addEventListener('change', (e) => { keep.set('others', e.target.checked); named(); }); $('n-name').addEventListener('change', (e) => { const n = e.target.value.trim(); keep.set('name', n); $('v-name').value = n; });
$('n-together').addEventListener('submit', (e) => { e.preventDefault(); $('n-name').blur(); $(choice.other ? 'n-play' : 'n-go').click(); });
lineup();
let regular = null;
/** Which city. In one without sides there is nobody to be but yourself, so the steps with the map of the missions and the characters are left out. */
/** /?wedding is a gift for two friends: straight to Manama and to the wedding there. Only on a site that has the city. */
let invited = SITE.cities.includes('manama') && new URLSearchParams(location.search).has('wedding'); const atOnce = new URLSearchParams(location.search).get('wedding') === 'now'; // /?wedding=now leaves out the errands and begins with the ceremony
const asked = new URLSearchParams(location.search).get('side'), direct = BEIRUT || asked === 'drive' ? asked : null, choice = new CityChoice(invited ? 'manama' : [...ALL, 'girl'].includes(direct) ? 'beirut' : cityId(), (id) => { status(''); invited &&= id === 'manama'; tabName(id); if (BEIRUT && id === 'beirut') lineup(); else show('n-together', !!crowd); if (regular) regular.draw(), again(); });
/** What this browser remembers of the player: days in a row, and the last game they picked. */
regular = makeRegular(keep, count, () => { const at = cityKey(choice.id), f = keep.get(at, []), n = Array.isArray(f) ? f.filter((i) => String(i).startsWith('l:')).length : 0, cash = keep.get(at + ':money', null)?.cash | 0; return [n && `${n} ${n === 1 ? 'landmark' : 'landmarks'} found`, cash > 0 && `$${cash.toLocaleString('en')} in your pocket`]; }, (n) => { $('n-name').value = $('v-name').value = n; }, () => BEIRUT && choice.other);
function last() { const l = keep.get('again', null), a = l?.at, m = a?.place ? MISSIONS.find((q) => q.place === a.place) : a && Number.isFinite(a.x) && Number.isFinite(a.z) && typeof a.name === 'string' ? a : null, b = m && [...$('n-line').children].find((q) => q.dataset.who === l.who); return b && Object.hasOwn(DAYS, l.day) ? { who: l.who, day: l.day, at: m, as: b.getAttribute('aria-label') || b.textContent.trim() } : null; }
function again() { const l = last(); show('n-again', !!l && !choice.other); if (l) $('n-again').lastElementChild.textContent = `${l.as}, ${l.at.name}`; }
$('n-again').addEventListener('click', () => { const l = last(); if (!l) return; who = l.who; day = l.day; place = l.at; spot = place.place || 'downtown'; lineup(); $('n-go').click(); });
regular.draw(); again();

/** A job that is still being written, or waiting for a yes, is off the table once the player starts another. */
function noOffer() { ++missionNo; talk = null; show('phone', false); show('job', false); }
async function newMission(side = 'delivery') { // what the people on the street hand out; the three sides have their own jobs, see city.js
  const all = around(game.world.places, game.me).filter((p) => p.mission), far = all.filter((p) => Math.hypot(p.x - game.me.x, p.z - game.me.z) >= 130), places = far.length >= 5 ? far : all, g = game; noOffer(); const no = missionNo; show('done', false);
  if (places.length < 3) return ui.toast('Too few named places here for a mission. Free roam only');
  if (side !== 'delivery') { const m = sideJob(side, around(game.world.places, game.me, side), here.place.core ? game.finds : game.finds.filter((f) => !offLimits(f.type, f.name)), no, game.me); if (!m) return ui.toast('Nothing for you right now. Try again in a while'); if (!g.sides) m.giver = here.place.map.contacts.find((c) => c.id === side)?.name || m.giver; audio.click(); return game.startMission(m); }
  $('phone').textContent = 'Someone is writing you a job…'; show('phone', true);
  let m = null, why = ''; const usable = () => m?.off || validMission(m, places); // the online version has no writer
  for (let go = 0; go < 2 && !why && !usable(); go++) {
    try { m = await api('/api/mission', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ places: places.map(({ id, name, type, metres }) => ({ id, name, type, metres })) }) }); if (!m?.off) m = tidyMission(m, places); } catch (e) { why = 'The writer is not available right now.'; console.info('mission writer:', e.message); }
    if (no !== missionNo || g !== game) return;
  }
  if (m?.off) { why = null; m = backupMission(places, no + places.length, game.me); }
  else if (!validMission(m, places)) { if (!why) why = 'The written job did not fit this map.'; m = backupMission(places, no + places.length, game.me); }
  if (why !== '' && !g.sides) m.giver = here.place.map.contacts.find((c) => c.id === 'delivery')?.name || m.giver; show('phone', false); offer(m, why);
}
function offer(m, why) {
  $('m-title').textContent = m.title; $('m-giver').textContent = m.giver; $('m-text').textContent = m.intro;
  $('m-note').textContent = why === null ? { race: 'Timed race', photo: 'Photo walk', escape: 'Chase' }[m.kind] || 'Delivery' : why ? `Standard job, not AI-written. ${why}` : 'Written by AI for this neighbourhood';
  talk = () => { talk = null; show('job', false); audio.click(); game.startMission(m); }; show('job', true);
}
$('m-go').addEventListener('click', () => talk?.());
/** A friend's street corner (?at=12_-340), or an advertising board in the address, as advertisers get it for each of theirs: /?side=drive&board=s63_2. Its name holds the place. */
function linked() { const spot = readAt(location.search), [w, n, e, s] = MAP.city; if (spot && spot.x > w && spot.x < e && spot.z > n && spot.z < s) return { ...spot, name: 'Your friend', linked: true }; const id = new URLSearchParams(location.search).get('board') || '', m = /^[bs](-?\d{1,5})_(-?\d{1,5})$/.exec(id), x = +m?.[1], z = +m?.[2], [a, b, c, d] = MAP.city; return m && x > a && x < c && z > b && z < d ? { x, z, name: 'Your board', board: id } : null; }
const held = reopened(); if (invited) setTimeout(() => load(null, atOnce ? { id: 'la-fontaine', x: 1018, z: 121 } : { id: 'bab' })); else if (held === 'drive' && choice.other) setTimeout(() => load()); else if (held === 'again' && last()) setTimeout(() => $('n-again').click()); else if ([...ALL, 'drive', 'girl'].includes(direct)) setTimeout(() => { if (AWAY.includes(direct)) spot = 'airport'; const meet = new URLSearchParams(location.search).has('meet'), side = saved()?.faction; if (meet) $('n-others').checked = true; load(direct === 'drive' ? null : direct, direct === 'drive' && !choice.other ? linked() : null, meet && ['protest', 'forces'].includes(side) ? side : null); }); // a link such as /?side=forces goes straight in
$('again').addEventListener('click', () => show('done', false));
$('resume').addEventListener('click', () => pause(false));
$('retry').addEventListener('click', () => { pause(false); game.heat = 0; game.beginStep(true); });
$('drop').addEventListener('click', () => { pause(false); if (game.city) game.city.drop(); show('objective', false); });
/** A fresh page gives back all memory, which phones need between two games. */
function restart(note = '') { game?.persist?.(); try { sessionStorage.setItem('turf:note', note); } catch {} location.reload(); }
try { const note = sessionStorage.getItem('turf:note'); if (note) status(note, true); sessionStorage.removeItem('turf:note'); } catch {}
$('leave').addEventListener('click', () => { quit(LITE); crowd?.leave(); friends.at(null); if (LITE) return restart(); ++missionNo; ++loadNo; talk = null; game.persist?.(); game.dispose(); atlas.forget(); game = window.game = null; window.gameReady = false; modal('pause', false); ui.reset(); photos.place(null); tabName(choice.id); for (const i of ['pause', 'hud', 'job', 'phone', 'done']) show(i, false); show('start', true); step('home'); });
/** While a dialog is open the rest of the page cannot be focused or clicked. */
function modal(id, on) { show(id, on); const open = ['share', 'friends', 'credits', 'board', 'atlas', 'pause', 'sides', 'brief'].find((i) => !$(i).hidden); for (const i of ['start', 'hud', 'pause', 'credits', 'board', 'sides', 'brief', 'atlas', 'share', 'friends']) $(i).inert = !!open && i !== open; document.querySelector('footer').inert = !!open; }
audio.changed(audio.on); $('sound').addEventListener('click', (e) => { audio.toggle(); if (e.detail) $('sound').blur(); }); // after a mouse click, Space belongs to the game again
$('set-sound').addEventListener('change', (e) => audio.toggle(e.target.checked));
new MutationObserver(() => { if ($('hud').hidden) show('sound', false); }).observe($('hud'), { attributes: true, attributeFilter: ['hidden'] });
let opener = null;
function credits(on) { if (on) opener = document.activeElement; modal('credits', on); if (on) { $('credits').scrollTop = 0; $('c-close').focus(); } else opener?.focus(); }
for (const i of ['s-credits', 'p-credits']) $(i).addEventListener('click', () => credits(true));
$('c-close').addEventListener('click', () => credits(false)); $('l-cancel').addEventListener('click', cancelLoad);
for (const i of ['pause', 'credits']) {
  $(i).addEventListener('click', (e) => { if (e.target === $(i)) (i === 'pause' ? pause : credits)(false); });
  $(i).addEventListener('keydown', (e) => { // the game listens for arrows and Space too, and would stop them working in menus
    if (e.code === 'Escape') return; e.stopPropagation(); const d = { ArrowDown: 1, ArrowUp: -1 }[e.code], b = e.target.closest?.('.menu button'); if (!d || !b) return;
    e.preventDefault(); const all = [...b.parentNode.querySelectorAll('button:not([hidden])')]; all[(all.indexOf(b) + d + all.length) % all.length].focus();
  });
}
function pause(on) {
  if (!game || !$('sides').hidden || !$('brief').hidden || !$('atlas').hidden || !$('share').hidden || !$('friends').hidden || (on && !$('loading').hidden && !$('loading').classList.contains('out'))) return; game.paused = on; game.keys.clear(); modal('pause', on); const run = game.run && game.run.state !== 'complete'; show('retry', !!run); show('drop', !!run); show('another', !!game.standoff?.free);
  if (on) { document.exitPointerLock?.(); audio.engine(-1, 0, false); audio.world(game.camera.position, game.yaw, []); $('p-found').textContent = `Discovered ${game.count('l:')} of ${game.finds.length} landmarks and ${game.count('c:')} of ${game.cards.length} postcards.`; $('resume').focus(); } else document.activeElement?.blur();
}
for (const [id, k, prop] of [['quality', 'quality', 'value'], ['sens', 'sens', 'value'], ['volume', 'volume', 'value'], ['invert', 'invert', 'checked'], ['lock', 'lock', 'checked']]) {
  const el = $('set-' + id); el[prop] = settings[k];
  el.addEventListener('input', () => { settings[k] = el.type === 'range' ? +el.value : el[prop]; keep.set('settings', settings); if (game) { Object.assign(game.settings, settings); if (k === 'quality') game.setQuality(settings.quality); } if (k === 'volume') { settings.volume = +el.value; audio.volume = +el.value; if (audio.on !== +el.value > 0) audio.toggle(+el.value > 0); else audio.setVolume(+el.value); } });
}
$('settings').addEventListener('submit', (e) => e.preventDefault());
document.addEventListener('click', (e) => { if (e.target.closest('button')) audio.click(); });
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Escape') { if (!$('share').hidden) return share.close(); if (!$('friends').hidden) return friends.close(); if (!$('atlas').hidden) return atlas.toggle(false); if (!$('credits').hidden) return credits(false); if (!$('board').hidden) return board(false); if (!$('loading').hidden && !$('l-cancel').hidden) return cancelLoad(); if (!game) return; if (!$('sides').hidden) return keepPlaying(); return pause(!game.paused); }
  if (e.code === 'KeyN' && !e.metaKey && !e.ctrlKey && e.target.tagName !== 'INPUT') return atlas.toggle();
  if (e.code === 'KeyV' && game && !game.paused && !e.metaKey && !e.ctrlKey) return photos.toggle();
  if (!game || e.code !== 'Enter' || game.paused || game.atGarage || e.target.closest?.('a, #pads, #t-pause, #t-real, #real, #o-retry')) return;
  if (talk) { e.preventDefault(); talk(); } else if (!$('done').hidden) { e.preventDefault(); show('done', false); }
});

// Photos are only looked up once the real street view is opened, so a place is never sent to Mapillary otherwise.
const atlas = new Atlas($('atlas'), () => game, (on) => { game.paused = on; game.keys.clear(); modal('atlas', on); if (on) { document.exitPointerLock?.(); audio.engine(-1, 0, false); audio.world(game.camera.position, game.yaw, []); } else document.activeElement?.blur(); }, () => !game || !game.city || !$('loading').hidden && !$('loading').classList.contains('out') || ['pause', 'sides', 'brief', 'credits', 'board', 'share', 'friends'].some((i) => !$(i).hidden));
$('map').addEventListener('click', () => atlas.toggle()); $('t-map').addEventListener('click', () => atlas.toggle()); $('p-map').addEventListener('click', () => { pause(false); atlas.toggle(true); });
/** What a shared link should bring a friend to: the same mission, with the time to beat if there is one. */
const role = () => game?.standoff?.side || (game ? game.me.girl ? 'girl' : 'drive' : 'none'); let sharedFrom = 'start';
friends = makeFriends({ on: !!crowd && SITE.standoff, keep, count, fresh: regular.fresh, modal: (on) => { if (on && game && !game.paused) pause(true); modal('friends', on); }, share: () => openShare('friends'), say: (t) => { if (game && !game.paused) ui.toast(t); },
  playing() { const s = game?.standoff; if (s) return { side: s.side || chosen, place: game.world.place.id }; const p = game && (game.me.state === 'car' ? game.car : game.me); return { side: 'drive', ...(p && { x: Math.round(p.x), z: Math.round(p.z) }) }; } });
const share = makeShare($('share'), (on) => modal('share', on), (via, card) => count('shared', { via, card, from: sharedFrom, role: role(), challenge: !!sharing().ms, has_ref: !!friends.code }), friends);
const sharing = () => { const s = game?.standoff, won = time && s?.over ? time.ms : null; return { side: game ? s ? s.side || chosen : game.me.girl ? 'girl' : 'drive' : null, place: game?.world.place.id, ms: won, who: game?.city?.faction, corners: game?.city?.turf.filter((t) => t.owner && t.owner === game.city.faction).length, shot: game ? () => { game.render(); return $('view'); } : null }; };
function openShare(from) { sharedFrom = from; count('share_opened', { from, role: role() }); share.open(sharing()); }
for (const [i, from] of [['s-share', 'start'], ['v-share', 'mission_end'], ['p-share', 'pause']]) $(i).addEventListener('click', () => openShare(from));
for (const [i, from] of [['s-friends', 'start'], ['p-friends', 'pause']]) $(i).addEventListener('click', () => friends.open(from));
const photos = window.photos = new PhotoView($('real'), (p, from) => findPhotos(api, p, from), (on) => { $('t-real').setAttribute('aria-pressed', String(on)); if (on) count('street_photo_opened'); });
$('real-x').addEventListener('click', () => { photos.toggle(false); document.activeElement?.blur(); });
$('t-real').addEventListener('click', () => photos.toggle());

const ui = makeHud(audio, pause); const hudFrame = ui.frame; ui.frame = (g) => { hudFrame(g); g.map.frame?.(g); photos.update(g, performance.now()); }; bindTouch(() => game, pause);

/** Test hook: run the game faster than real time. */
function advance(seconds, until) { let t = 0; for (; t < seconds; t += 1 / 60) { game.step(1 / 60); if (until?.(game)) break; } ui.frame(game); game.render(); return t; }
addEventListener('pagehide', () => { quit(true); window.game?.persist?.(); });
if (document.readyState === 'complete') startStats(); else addEventListener('load', () => startStats(), { once: true });

if (BEIRUT) backdrop($('start').querySelector('.art'), () => !document.hidden && !$('start').hidden && $('start').dataset.step === 'home' && $('loading').hidden && !choice.other); // landmarks take turns behind the menu

reached('menu');

// The code comes right behind the start page, and the big downloads after it, unless the visitor asked their browser to save data.
const first = code(); first.catch(() => {}); // a failure here is quiet: load() tries again and reports it
if (!navigator.connection?.saveData) { const go = () => setTimeout(() => first.then(() => early(), () => {}), 200); if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true }); }
