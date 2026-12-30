// Which version this device gets: phones and tablets the lighter one, see device.js. Apart from it, so that the start page can ask without three.js.
const ask = globalThis.location ? new URLSearchParams(location.search).get('lite') : null; // ?lite=1 or ?lite=0 for testing
export const LITE = ask ? ask === '1' : !!globalThis.matchMedia?.('(pointer: coarse)').matches;
