// What a city says about itself when its module says nothing: plain words that are true anywhere. See README.md for every field.
const D = Math.PI / 180;
/** metres from the city's home, +x east, +z south, from [lat, lon] */
export const metres = (city, [lat, lon]) => [(lon - city.home.lon) * 111320 * Math.cos(city.home.lat * D), -(lat - city.home.lat) * 111320];
/** A place in a module may give `at: [lat, lon]` or x and z. */
const put = (city, o) => { if (o.x !== undefined || !Array.isArray(o.at)) return o; const [x, z] = metres(city, o.at); return { ...o, x, z }; };

/** People on the street with something to do. The ids pick the kind of job. */
const CONTACTS = [
  { id: 'service', name: 'A taxi driver on his break', title: 'Drive a taxi shift', text: 'My back hurts and everybody wants a taxi. Take four people where they want to go. Any car will do.' },
  { id: 'race', name: 'Somebody with a stopwatch', title: 'Race the clock', text: 'Four checkpoints. Nobody has ever managed all of them. I have not tried either.' },
  { id: 'photo', name: 'A picture editor', title: 'Take the pictures', text: 'I need this city in this light. Go and stand in the right place.' },
  { id: 'drift', name: 'A tire dealer', title: 'Burn some rubber', text: 'Slide a car for eight seconds in all, before the time runs out. I sell tires. This is marketing.' },
  { id: 'delivery', name: 'A shopkeeper with too many boxes', title: 'Run an errand', text: 'I always have something that has to be somewhere else.' },
];
export const TIPS = ['Pull the handbrake into a bend and hold the slide. Long drifts pay.', 'Postcards lie near landmarks. They show on the minimap once you are close.', 'Press T in a car and it drives itself to the job.', 'Walk up to anything with wheels and press E.', 'Press N for the map. Click any spot to set a marker.', 'Press Q in a car for the radio.', 'Races carry your spare seconds on to the next checkpoint.', 'Get out and walk. Landmarks count as discovered when you get near them.'];

export function plainMap(city, map = {}) {
  const n = city.name; return {
    ...map,
    districts: { spell: {}, more: [], leave: null, quiet: null, ...map.districts },
    sights: map.sights || [], errands: map.errands || [], events: map.events || [], contacts: map.contacts || CONTACTS, tips: map.tips || TIPS,
    starts: (map.starts?.length ? map.starts : [{ id: 'middle', name: `The middle of ${n}`, note: 'Where the streets meet', x: 0, z: 0 }]).map((s) => put(city, s)),
    light: map.light || null, ridge: map.ridge || null, start: map.start || {},
    words: { load: `Building ${n}`, open: `${n} is open`, opened: 'Go anywhere, take anything', welcome: 'The dots on the map are people with a job for you', sea: 'The water starts here', edge: `${n} ends here, for now`, radio: 'Radio on', hello: ['Marhaba!', 'Hello!', 'Salam!'], cab: ['Hello! Straight ahead, please', 'Thank you for stopping. Drive', 'No hurry. Well, a little hurry', 'My cousin drives faster, but fine'], ...map.words },
  };
}
