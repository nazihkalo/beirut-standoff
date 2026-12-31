// The ground plan of La Fontaine in Hoora. The map only has a pin there, so the plan was measured from an aerial picture: the walls, the mansion, the round pool and the small court in the north-west.
// Local metres: the middle of the round pool is 0, +u runs along the building towards Hoora Avenue, +v towards the car park in the south.
export const FRAME = { x: 992.45, z: 132.05, a: 0.4246 };
const C = Math.cos(FRAME.a), S = Math.sin(FRAME.a);
/** Local (u, v) in world metres, and the turn there: 0 looks towards +v, a quarter turn towards +u. */
export const at = (u, v, turn = 0) => ({ x: FRAME.x + u * C + v * S, z: FRAME.z - u * S + v * C, h: FRAME.a + turn });
/** The way back: world metres in the local frame. */
export const local = (x, z) => { const p = x - FRAME.x, q = z - FRAME.z; return [p * C - q * S, p * S + q * C]; };

/** The outer wall, from the north-west corner on. Hoora Avenue cuts the plot off at an angle. */
export const PLOT = [[-60, -16.8], [27.2, -16.8], [17.7, 18.8], [-60, 18.8]];
/** Where the wall along the avenue stands, level with v. */
export const eastWall = (v) => 27.2 - (v + 16.8) * 9.5 / 35.6;
export const GATE = { v: 0, half: 1.9, h: 4.3 };
export const POOL = 5.3, HOUSE = [-44, -6, -14, 17], TOWERS = [[-9.6, -13.9, 2.3, 7.4, 3.6], [-12.9, -14.6, 1.35, 9, 2.7]];
/** One palm on each side of the fountain, a little behind it as seen from the gate: so it is on the invitation of Lama and Taymour. */
export const PALMS = [[-4.6, 8.4], [-4.6, -8.4]];
/** The small court with the crescent-shaped basin: a wall with a door on its garden side. */
export const COURT = { wall: -39.5, door: -11.4, basin: [-50.5, -10.6] };
