// Talking to the free map services. Shared by the local server and the Cloudflare one, so no Node-only code here.
export const RADIUS = 600, UA = 'neighborhood-game-prototype/0.1';
export const OVERPASS = [
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass-api.de/api/interpreter',
];

export class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }

/** Run tasks in order; the next one starts when the last one fails or after gapMs. First success wins and the rest are aborted. */
export function firstToWork(tasks, gapMs) {
  const done = new AbortController();
  return new Promise((resolve, reject) => {
    let next = 0, failed = 0, timer;
    const start = () => {
      clearTimeout(timer);
      if (next >= tasks.length || done.signal.aborted) return;
      const task = tasks[next++];
      if (next < tasks.length) timer = setTimeout(start, gapMs);
      Promise.resolve().then(() => task(done.signal)).then(
        (v) => { clearTimeout(timer); if (!done.signal.aborted) { done.abort(); resolve(v); } },
        (e) => { if (done.signal.aborted) return; if (++failed === tasks.length) { done.abort(); reject(e); } else start(); });
    };
    start();
  });
}

export function villageFirst(found) {
  const a = found[0]; if (a?.category !== 'boundary') return found;
  const i = found.findIndex((p) => p.category === 'place' && p.name === a.name && Math.hypot(p.lat - a.lat, (p.lon - a.lon) * Math.cos(a.lat * Math.PI / 180)) < 0.15);
  return i < 0 ? found : [found[i], ...found.filter((_, k) => k !== i)];
}

export async function geocode(q) {
  const url = 'https://nominatim.openstreetmap.org/search?' + new URLSearchParams({ format: 'jsonv2', addressdetails: '1', limit: '5', q });
  const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'en' }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new HttpError(502, 'The address search is unavailable right now. Try again in a minute.');
  const seen = new Set();
  return villageFirst(await r.json()).map((p) => ({ lat: +p.lat, lon: +p.lon, label: p.display_name, country: p.address?.country_code || '' }))
    .filter((p) => { // the same place often comes back as several objects
      const k = p.lat.toFixed(3) + p.lon.toFixed(3);
      return seen.has(k) ? false : seen.add(k);
    });
}

export function overpassQuery(lat, lon) {
  const dLat = RADIUS / 111320, dLon = dLat / Math.cos(lat * Math.PI / 180);
  const b = [lat - dLat, lon - dLon, lat + dLat, lon + dLon].map((n) => n.toFixed(6)).join(',');
  return `[out:json][timeout:50][bbox:${b}];(
way[building];relation[building][type=multipolygon];
way["building:part"];relation["building:part"][type=multipolygon];
way[highway];way[place=square];relation[place=square][type=multipolygon];relation[highway=pedestrian][type=multipolygon];
way[leisure~"^(park|garden|pitch|playground|golf_course)$"];relation[leisure=park];
way[landuse~"^(grass|forest|cemetery|recreation_ground|village_green)$"];way[natural~"^(water|wood|beach|sand|scrub)$"];relation[natural=water];
node[natural=tree];
node[name][~"^(shop|amenity|tourism|leisure|historic)$"~"."];way[name][~"^(shop|amenity|tourism|leisure|historic)$"~"."];
);out geom;`;
}

export const PHOTO_CELLS = 16; // big areas time out, so the map is asked for in a 4 x 4 grid
export function photoCellPath(lat, lon, i) {
  if (!(i >= 0 && i < PHOTO_CELLS)) throw new HttpError(400, 'Bad request.');
  const dLat = RADIUS / 111320, dLon = dLat / Math.cos(lat * Math.PI / 180), a = i % 4, b = i >> 2;
  const box = [lon - dLon + a * dLon / 2, lat - dLat + b * dLat / 2, lon - dLon + (a + 1) * dLon / 2, lat - dLat + (b + 1) * dLat / 2].map((n) => n.toFixed(6)).join();
  return '/images?' + new URLSearchParams({ fields: 'id,captured_at,compass_angle,computed_compass_angle,computed_geometry,geometry,is_pano,creator,quality_score', bbox: box, limit: '2000' });
}
export const isPhotoHost = (url) => url.protocol === 'https:' && /\.(fbcdn\.net|mapillary\.com)$/.test(url.hostname);

// Used by the online version only.
export const KEEP = 14 * 86400; // seconds a downloaded map is kept

/** Map servers report a time-out as a "remark" at the very end of a normal-looking reply. */
export function completeMap(bytes) {
  const d = new TextDecoder(), head = d.decode(bytes.subarray(0, 400)), tail = d.decode(bytes.subarray(-600));
  return /^\s*\{/.test(head) && /\}\s*$/.test(tail) && !/"remark"\s*:\s*"[^"]*error/.test(tail);
}

/** Map copies are filed under a hash, so the store does not list the places people looked up. */
export async function mapKey(lat, lon) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`v2_${lat.toFixed(4)}_${lon.toFixed(4)}`));
  return 'map:' + [...new Uint8Array(h)].slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('');
}
