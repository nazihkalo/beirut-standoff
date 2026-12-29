// Fetching, in one place so that tests can read the same files from disk.
import { grab } from '../grab.js';
let get = null; // the tests put their own here
export const setFetcher = (f) => { get = f; };
export const asJson = async (url) => (get ? (await get(url)).json() : grab(url, 'json'));
export const asBytes = async (url) => (get ? (await get(url)).arrayBuffer() : grab(url, 'arrayBuffer'));
