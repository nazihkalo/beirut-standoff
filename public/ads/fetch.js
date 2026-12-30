// Asks what hangs on the advertising boards. Apart from boards.js, so that the start page can ask without three.js.

/** What is on the boards right now, or null if the server has nothing to say. Never throws: the game goes on without ads. */
export async function fetchAds() {
  try { const r = await fetch('/api/ads/live', { signal: AbortSignal.timeout?.(8000) }); if (!r.ok) return null; const live = await r.json(); if (!live.open && !live.ads?.length) return null; const spots = await import('./spots.js'); return { ...live, known: spots.SPOT, all: spots.SPOTS }; } catch { return null; }
}
