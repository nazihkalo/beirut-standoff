// Counts visits and matches with PostHog, on the live site only: no cookies, no ID on the device, no recordings.
import { SITE } from './site.js';
const KEY = SITE.stats, HOST = 'https://us.i.posthog.com'; // each site has a PostHog project of its own. The key is public by design: it can only send events
export const live = (host) => SITE.hosts.includes(host);

/** Browsers can say that their owner does not want to be counted. */
export const declined = (nav) => nav?.doNotTrack === '1' || nav?.globalPrivacyControl === true;

let send = null, off = !KEY || !live(globalThis.location?.hostname || '') || declined(globalThis.navigator); const waiting = [];
/** Records one event. It never throws, and does nothing when counting is off or blocked. */
export function count(name, props = {}, leaving = false) {
  if (off) return; if (!send) { if (waiting.length < 50) waiting.push([name, { ...props }, leaving, new Date()]); return; }
  try { send(name, props, leaving); } catch {}
}
/** Which country the visitor is in, from Cloudflare. PostHog cannot tell, because it drops the address first in this mode. */
export function country(trace) {
  const code = /^loc=([A-Z]{2})$/m.exec(trace)?.[1]; if (!code || code === 'XX') return {};
  let name = code; try { name = new Intl.DisplayNames(['en'], { type: 'region' }).of(code); } catch {}
  return { $geoip_country_code: code, $geoip_country_name: name };
}
/** Takes the codes of friends out of every address that is about to be counted, so that no event points at a person. */
export function hideRefs(v) {
  if (typeof v === 'string') return v.replace(/([?&])ref=[^&#]*&?/g, '$1').replace(/[?&](?=#|$)/, ''); if (!v || typeof v !== 'object' || v instanceof Date) return v;
  for (const k of Object.keys(v)) v[k] = hideRefs(v[k]); return v;
}
/** Loads PostHog once the page has settled, so it never slows the start. */
let begun = false;
export async function startStats() {
  if (off || begun) return; begun = true;
  try {
    const [{ default: posthog }, from] = await Promise.all([import('/vendor/posthog.js'), fetch('/cdn-cgi/trace', { signal: AbortSignal.timeout?.(3000) }).then((r) => r.text()).then(country).catch(() => ({}))]);
    posthog.init(KEY, {
      api_host: HOST, cookieless_mode: 'always', person_profiles: 'identified_only', capture_pageview: true, capture_pageleave: true,
      autocapture: false, rageclick: false, capture_heatmaps: false, capture_dead_clicks: false, capture_exceptions: false, capture_performance: false,
      disable_session_recording: true, disable_surveys: true, advanced_disable_flags: true, disable_external_dependency_loading: true,
      before_send: (e) => { if (e) { Object.assign(e.properties, from); for (const k of ['properties', '$set', '$set_once']) hideRefs(e[k]); } return e; },
    });
    send = (name, props, leaving, at) => posthog.capture(name, props, { ...(at && { timestamp: at }), ...(leaving && { transport: 'sendBeacon', send_instantly: true }) });
    for (const [name, props, leaving, at] of waiting.splice(0)) send(name, props, leaving, at);
  } catch { off = true; waiting.length = 0; } // an ad blocker, most likely
}

/** Follows one drive through an open city, from the first picture to the way out. Reported once, with the seconds that were really played. */
export function driveLog(say = count) {
  let now = null, had = 0;
  return { begin(what, found = 0) { now = what; had = found; }, end(at, leaving = false) { if (!now) return; const p = { ...now, seconds: Math.round(at.seconds), landmarks: at.landmarks - had }; now = null; say('drive_ended', p, leaving); } };
}

/** Follows one match from start to end, and notices when someone walks away from it. */
export function matchLog(say = count) {
  let now = null;
  const close = (name, s, extra, leaving) => { if (!now) return; const p = { ...now, ...extra, seconds: Math.round(s.seconds), goals_done: s.goals, goals_total: s.of }; now = null; say(name, p, leaving); };
  return {
    begin(role, place, again) { now = { role, place, replay: again }; say('match_started', { ...now }); },
    finish(s, won) { close('match_finished', s, { won }); },
    quit(s, leaving = false) { close('match_quit', s, {}, leaving); },
  };
}
