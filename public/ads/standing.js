// Which advertising boards stand in the game right now. Whoever builds one says so here, so a sold picture can only ever hang on a board that is really there.
const groups = new Map(); let count = 0;
/** A board is named after its spot in metres from downtown, so it keeps its name for as long as it stays where it is. b: big billboard, s: street-level panel. */
export const idOf = (kind, x, z) => `${kind === 'big' ? 'b' : 's'}${Math.round(x)}_${Math.round(z)}`;
/** Adds one board. `group` is the square it belongs to. Its faces are { x, y, z, a, s, sy }: the middle, the way it looks, width and height. */
export function stand(group, kind, x, z, faces) { if (!groups.has(group)) groups.set(group, []); groups.get(group).push({ id: idOf(kind, x, z), kind, x, z, faces }); count++; }
export function clear(group) { if (groups.delete(group)) count++; }
/** Goes up whenever a board comes or goes. */
export const version = () => count;
export const standing = () => [...groups.values()].flat();
