import { chooseStreet, pinStreet } from '../standoff-rules.js';

// Where the standoff can take place. All maps ship with the game.
export const PLACES = {
  downtown: { id: 'downtown', name: 'Downtown', lat: 33.8953, lon: 35.506, country: 'lb', map: 'places/map/', street: { at: [33.895758, 35.506725], to: [33.895013, 35.506519], half: 7 } }, // in front of the Al-Amin Mosque: the crowd holds Martyrs' Square and looks south
  // The road from Riad al-Solh Square up to the government palace: the crowd starts on the square, the forces guard the palace.
  // `look` turns the opening view towards the palace. `queue` is where the stuck cars wait, because the road bends at the square.
  serail: { id: 'serail', name: 'Grand Serail', lat: 33.8957, lon: 35.5023, country: 'lb', map: 'places/serail/', street: { at: [33.89526, 35.502084], to: [33.895161, 35.501553], half: 7, look: -0.42, queue: { at: [33.895318, 35.502819], to: [33.895098, 35.503534] } } },
  // `clear` keeps trees and street furniture out of a rectangle (metres: west, east, north, south), here in front of the terminal entrance.
  // Imam Khomeini Road between the Sea Highway bridge and the airport roundabout. The forces hold the airport end, which is south.
  airport: { id: 'airport', name: 'Airport Road', lat: 33.8326, lon: 35.4947, country: 'lb', map: 'places/airport/', south: true, clear: [[-114, -70, 428.5, 464]] },
};
/** The street runs from the protesters' end to the forces' end. Some places say which end that must be. */
export const facing = (at, place) => (at && place?.south && Math.cos(at.h) < 0 ? { ...at, h: Math.atan2(-Math.sin(at.h), -Math.cos(at.h)) } : at);
/** The street of a place: the one it pins, or else the best one on the map. */
export function streetFor(world, road, place) {
  const pin = place?.street, at = pin && pinStreet({ ...pin, at: world.toLocal(...pin.at), to: world.toLocal(...pin.to) }, world, road);
  return at || facing(chooseStreet(world, road), place);
}
