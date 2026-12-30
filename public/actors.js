// People and cars. Each has its own module; the game only imports from here.
import * as people from './people.js';
import * as cars from './cars.js';

export { makePerson, animatePerson, posePeople, disposePerson, wear, layDown, coverFace } from './people.js';
export { makeCar, animateCar, disposeCar, CAR_COLORS } from './cars.js';
export async function preload(w) { await Promise.all([people.preload?.(w), cars.preload?.(w)]); }
