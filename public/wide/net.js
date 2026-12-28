// Fetching, in one place so that tests can read the same files from disk.
let get = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(`The map of Beirut could not be loaded (${r.status}).`); return r; };
export const setFetcher = (f) => { get = f; };
export const asJson = async (url) => (await get(url)).json();
export const asBytes = async (url) => (await get(url)).arrayBuffer();
