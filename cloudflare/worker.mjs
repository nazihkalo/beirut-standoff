// The online version of server.mjs. Files are served by Cloudflare itself; only /api/ reaches this code.
// The free plan allows 10 ms of computing per request, so big replies are passed on without being parsed.
import { HttpError, RADIUS, UA, OVERPASS, firstToWork, geocode, overpassQuery, photoCellPath, isPhotoHost, completeMap, mapKey, KEEP } from '../sources.mjs';
import { ROOMS } from './roam.mjs';
export { Street } from './street.mjs';
export { Roam } from './roam.mjs';
export { Ads } from './ads.mjs';
export { Friends } from './friends.mjs';
export { Wanted } from './wanted.mjs';

const json = (v, status = 200) => new Response(typeof v === 'string' ? v : JSON.stringify(v), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

async function world(lat, lon, env, ctx) {
  const key = await mapKey(lat, lon), kept = await env.MAPS?.get(key, 'stream').catch(() => null); if (kept) return new Response(kept, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  const body = 'data=' + encodeURIComponent(overpassQuery(+lat.toFixed(4), +lon.toFixed(4)));
  const ask = (url, wait) => async (signal) => {
    if (wait) await new Promise((r) => setTimeout(r, wait));
    const r = await fetch(url, { method: 'POST', body, headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' }, signal: AbortSignal.any([signal, AbortSignal.timeout(45000)]) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const bytes = new Uint8Array(await r.arrayBuffer()); if (!completeMap(bytes)) throw new Error('incomplete map');
    return bytes;
  };
  let bytes; try { bytes = await firstToWork([...OVERPASS.map((u) => ask(u)), ask(OVERPASS[0], 3000), ask(OVERPASS[1], 3000)], 5000); } catch { throw new HttpError(502, 'The free map servers are busy. Wait a minute and try again.'); }
  if (env.MAPS) ctx.waitUntil(env.MAPS.put(key, bytes, { expirationTtl: KEEP }).catch(() => {}));
  return new Response(bytes, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}

/** Business names ship with the game for central Beirut. Elsewhere the ones on the map itself are used. */
async function shops(lat, lon, env, origin) {
  const dLat = RADIUS / 111320, dLon = dLat / Math.cos(lat * Math.PI / 180), jobs = [];
  for (let a = Math.floor((lat - dLat) * 100); a <= Math.floor((lat + dLat) * 100); a++) for (let b = Math.floor((lon - dLon) * 100); b <= Math.floor((lon + dLon) * 100) && jobs.length < 12; b++) {
    jobs.push(env.ASSETS.fetch(`${origin}/shops/${a}_${b}.json`).then((r) => (r.ok ? r.json() : [])));
  }
  return (await Promise.all(jobs)).flat().filter((s) => Math.abs(s.lat - lat) <= dLat && Math.abs(s.lon - lon) <= dLon);
}

const ask = (path, env, what) => {
  if (!env.MAPILLARY_ACCESS_TOKEN) throw new HttpError(502, 'Street photos are not set up yet.');
  return fetch('https://graph.mapillary.com' + path, { headers: { Authorization: 'OAuth ' + env.MAPILLARY_ACCESS_TOKEN }, signal: AbortSignal.timeout(30000) }).then((r) => { if (!r.ok) throw new HttpError(502, what); return r; }, () => { throw new HttpError(502, what); });
};

/** Cities besides Beirut whose players meet in a room of their own: the same as in public/cities/index.js, which would bring the whole game along. */
const OTHERS = ['dubai', 'manama', 'kuwait'];

async function handle(req, env, ctx) {
  const url = new URL(req.url), q = url.searchParams, path = url.pathname;
  const live = path === '/api/live' ? env.STREET : path === '/api/roam' ? env.ROAM : path === '/api/friends/live' ? env.FRIENDS : null;
  if (['/api/live', '/api/roam', '/api/friends/live'].includes(path)) { // not every browser says where a WebSocket comes from in Sec-Fetch-Site, but all of them send Origin
    if (req.headers.get('Origin') !== url.origin) throw new HttpError(403, 'This address only works from inside the game.');
    if (req.headers.get('Upgrade') !== 'websocket' || !live) throw new HttpError(404, 'Not found.');
    if (env.LIVE_LIMIT && !(await env.LIVE_LIMIT.limit({ key: req.headers.get('CF-Connecting-IP') || 'local' })).success) throw new HttpError(429, 'Too many requests. Wait a minute and try again.');
    const join = (name, at) => live.get(live.idFromName(name)).fetch(new Request(at, { headers: { Upgrade: 'websocket' } })); // the visitor's address stays here
    const shown = env.CITIES?.split(','); // which cities this site has, see wrangler.cities.jsonc; without it all of them
    if (path !== '/api/roam') return join('beirut', url);
    const city = q.get('city'); if (city !== null) { if (!OTHERS.includes(city) || (shown && !shown.includes(city))) throw new HttpError(404, 'Not found.'); const r = await join(`${city}-0`, `${url.origin}/api/roam?room=${ROOMS - 1}`); if (r.status !== 409) return r; throw new HttpError(503, 'Too many players right now.'); } // one room, with the smallest share of messages
    if (shown && !shown.includes('beirut')) throw new HttpError(404, 'Not found.');
    for (let k = 0; k < ROOMS; k++) { const r = await join(`room-${k}`, `${url.origin}/api/roam?room=${k}`); if (r.status !== 409) return r; } // the first room with space, so that people meet
    throw new HttpError(503, 'Too many players right now.');
  }
  const ads = () => { if (!env.ADS) throw new HttpError(404, 'Not found.'); return env.ADS.get(env.ADS.idFromName('beirut')).fetch(req); };
  if (path === '/api/ads/stripe' && req.method === 'POST') return ads(); // Stripe reports payments here, and proves with a signature that it is Stripe
  // Only the game itself may use these addresses, so nobody borrows the photo key or the map servers for another site.
  if ((req.headers.get('Sec-Fetch-Site') || 'none') !== 'same-origin') throw new HttpError(403, 'This address only works from inside the game.');
  const who = req.headers.get('CF-Connecting-IP') || 'local', guess = ['/api/ads/order', '/api/ads/queue', '/api/ads/decide', '/api/ads/hello', '/api/friends/pic', '/api/friends/players'].includes(path), limit = guess ? env.ADS_LIMIT : path.startsWith('/api/photo') || path.startsWith('/api/ads/art/') || path.startsWith('/api/friends/pic/') ? env.PHOTO_LIMIT : env.MAP_LIMIT; // the few that cost storage or ask for a password get a tight limit of their own
  if (limit && !(await limit.limit({ key: who })).success) throw new HttpError(429, 'Too many requests. Wait a minute and try again.');

  if (path.startsWith('/api/ads/')) return ads();
  if (path.startsWith('/api/friends/')) { if (!env.FRIENDS) throw new HttpError(404, 'Not found.'); const h = new Headers(); for (const k of ['Content-Length', 'X-Friend', 'X-Friend-Key', 'X-Ads-Admin']) if (req.headers.has(k)) h.set(k, req.headers.get(k)); return env.FRIENDS.get(env.FRIENDS.idFromName('beirut')).fetch(new Request(url, { method: req.method, headers: h, ...(req.method === 'POST' && { body: await req.text() }) })); } // the visitor's address stays here
  if (path === '/api/wanted' && ['GET', 'POST'].includes(req.method)) { if (!env.WANTED) throw new HttpError(404, 'Not found.'); return env.WANTED.get(env.WANTED.idFromName('all')).fetch(req); } // requests for the next city, on Mishwar only
  if (path === '/api/mission' && req.method === 'POST') return json({ off: true }); // missions are written on the owner's computer only
  if (req.method !== 'GET') throw new HttpError(405, 'Not found.');
  if (path === '/api/geocode') {
    const text = (q.get('q') || '').trim().slice(0, 200); if (!text) throw new HttpError(400, 'Type an address first.');
    return json(await geocode(text));
  }
  if (['/api/world', '/api/shops', '/api/photos'].includes(path)) {
    const lat = parseFloat(q.get('lat')), lon = parseFloat(q.get('lon')); if (!(Math.abs(lat) < 85 && Math.abs(lon) <= 180)) throw new HttpError(400, 'Bad location.');
    if (path === '/api/world') return world(lat, lon, env, ctx);
    if (path === '/api/shops') return json(await shops(lat, lon, env, url.origin));
    return new Response((await ask(photoCellPath(lat, lon, q.get('cell') | 0), env, 'Street photos are not available right now.')).body, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, max-age=3600' } });
  }
  const photo = /^\/api\/photo\/(\d{5,25})$/.exec(path), gone = 'That photo is not available.';
  if (photo) {
    const at = new URL((await (await ask(`/${photo[1]}?fields=thumb_2048_url`, env, gone)).json()).thumb_2048_url); if (!isPhotoHost(at)) throw new HttpError(502, gone);
    const r = await fetch(at, { signal: AbortSignal.timeout(20000), redirect: 'manual' }), type = r.headers.get('content-type') || ''; if (!r.ok || !type.startsWith('image/')) throw new HttpError(502, gone);
    return new Response(r.body, { headers: { 'Content-Type': type, 'Cache-Control': 'private, max-age=600' } });
  }
  throw new HttpError(404, 'Not found.');
}

export default {
  fetch: (req, env, ctx) => handle(req, env, ctx).catch((e) => { if (!e.status) console.error(e.message); return json({ error: e.status ? e.message : 'Something went wrong. Try again in a minute.' }, e.status || 500); }),
};
