// Which city the tools work on: --city <id> on the command line, else Beirut. Its box and its origin stand in public/cities/index.js.
import path from 'node:path';
import { CITIES } from '../../public/cities/index.js';
const at = process.argv.indexOf('--city'), id = at < 0 ? 'beirut' : process.argv[at + 1];
if (!Object.hasOwn(CITIES, id)) throw new Error(`--city needs one of: ${Object.keys(CITIES).join(', ')}`);
if (at >= 0) process.argv.splice(at, 2); // so that every tool reads its other arguments as before
export const CITY = CITIES[id], BOX = CITY.box, HOME = CITY.home, CORE = CITY.core;
/** The raw material of this city, and the folder in public/ with what the game streams. */
export const RAW = path.resolve('.cache', id), DATA = path.resolve('public', CITY.data);
