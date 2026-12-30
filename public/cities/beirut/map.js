// What there is to do in Beirut: districts, sights, places to begin and errands across town, and what stands on its horizon. Used by wide/places.js, wide/far-ridge.js and horizon.js.
// The numbers are map ids (OpenStreetMap), looked up in places/city/city.json, so names and positions stay with the map.
import { SITE } from '../../site.js';

/** One passenger, two stops. Used by the errands below. */
const lift = { do: 'go', at: 'here', wheels: true, rider: 'in', text: 'Bring a car to them' }, far = (at, text, clock) => ({ do: 'go', at: 'town:' + at, ride: true, rider: 'out', text, ...(clock && { clock }) });

/** Beirut's north shore from west to east [lat, lon], simplified and drawn a little closer than it is, to stay in view. Only for the small hand-made places of horizon.js. */
export const COAST = [[33.9000, 35.4700], [33.9010, 35.4790], [33.9022, 35.4880], [33.9010, 35.4935], [33.9010, 35.4978], [33.9042, 35.4984], [33.9046, 35.5062], [33.9024, 35.5068], [33.9020, 35.5200], [33.9034, 35.5290], [33.9030, 35.5420]];

export const map = {
  districts: {
    /** Everyday English spellings, where the map has another one or none. */
    spell: { 'El Hamra': 'Hamra', Raoucheh: 'Raouche', 'Ayn El Mrayseh': 'Ain El Mreisseh', 'بيضون': 'Baydoun', 'البدوي': 'Badawi', Msaitbeh: 'Mousaitbeh', Moussaitbeh: 'Mousaitbeh', 'Al Mazraa': 'Mazraa' },
    /** Two the map has no district point for. The airport is long, so it gets a few points. */
    more: [['Downtown', 'وسط بيروت', [[0, -60], [-230, -60]]], ['Beirut Airport', 'مطار بيروت', [[-1339, 7720], [-1000, 6700], [-1500, 6300], [-1350, 9000]]]],
    leave: /^Park$/,
    /** Districts named after a holy place, or whose name stands for a tragedy. They are on the map, but no joke is delivered there. */
    quiet: /^(Dar Al Fatwa|Dahieh|Haret Hreik|Karantina|Tall Al Zaatar|Palais de Justice|Mar (?!Mikhael)|Patriarcat|Al Hikmat)/,
  },
  /** [map id, name, where to stand if the middle is out of reach]. All of them are open to anybody, or seen from the street. */
  sights: [[7041296, 'Pigeon Rocks'], [276071581, 'Corniche Beirut'], [25579036, 'American University of Beirut'], [633016577, 'Old Lighthouse'], [548157831, 'Pink House'], [26409808, 'Sanayeh Garden'], [275970596, 'Zaitunay Bay'], [31306326, 'Saint Georges Hotel'], [514531322, 'Beit Beirut'], [478623062, 'Sursock Museum'], [26220147, 'National Museum'], [481312160, 'Beirut Hippodrome'], [5037938, 'Horsh Beirut'], [30742784, 'Sioufi Garden'], [42763129, 'Jesuit Garden'], [31294450, 'ABC Achrafieh'], [7784053, 'ABC Verdun'], [244891449, 'Lebanese American University'], [5054304, 'Golf Club of Lebanon'], [261130670, 'City Centre Mall'], [26588989, 'Forum de Beyrouth'], [80092, 'Bourj Hammoud Stadium'], [13271009, 'Beirut Airport', [-1180, 7640]]],
  /** Places on the map that jobs may use although their kind is not one for visits. */
  stops: ['Souk al Ahad'],
  /** Good places to begin outside downtown. */
  starts: [
    { id: 'raouche', name: 'Raouche, by the Pigeon Rocks', note: 'Sea air, and the best sunset in town', x: -3150, z: 609 }, { id: 'corniche', name: 'The Corniche', note: 'Walkers, joggers and the open sea', x: -1890, z: -742 }, { id: 'hamra', name: 'Hamra Street', note: 'Cafés, cinemas and one-way traffic', x: -2216, z: -20 }, { id: 'zaitunay', name: 'Zaitunay Bay', note: 'The marina, a short walk from downtown', x: -900, z: -735 },
    { id: 'sassine', name: 'Sassine Square, Achrafieh', note: 'Up on the hill, in the east of the city', x: 1373, z: 889 }, { id: 'mikhael', name: 'Mar Mikhael', note: 'Workshops by day, noise by night', x: 1771, z: -174 }, { id: 'badaro', name: 'Badaro', note: 'Quiet streets under the trees', x: 928, z: 2171 }, { id: 'verdun', name: 'Verdun', note: 'Shop windows and double parking', x: -2153, z: 1061 }, { id: 'burj', name: 'Burj Hammoud', note: 'Narrow streets where everything gets repaired', x: 3050, z: 716 }, { id: 'airport', name: 'Beirut Airport', note: 'Just landed, with the whole city ahead of you', x: -1180, z: 7640 },
  ],
  /** Long drives, offered like the other things that come up by themselves. `to` is one of the starts, `from` one close to which they are offered. */
  errands: [
    { id: 'flight', to: 'airport', name: 'A family with six suitcases', text: 'Our flight leaves soon, the taxi never came, and my aunt is still saying goodbye to the neighbours.', yes: 'Drive them to the airport', job: { id: 'flight', by: null, title: 'Airport Run', giver: 'The family with six suitcases', pay: 1200, steps: [lift, far('airport', 'Get them to {place} in time', true)], outro: 'We made it! Wait. Who has the passports?' } },
    { id: 'sunset', to: 'raouche', name: 'A couple looking at the sky', text: 'We promised each other a sunset by the sea. It is happening now, and we are here.', yes: 'Take them to the sea', job: { id: 'sunset', by: null, title: 'The Last Ten Minutes of Sun', giver: 'The couple', pay: 700, steps: [lift, far('raouche', 'Take them to {place}')], outro: 'Look at that. All right, half of that. It was still worth it.' } },
    { id: 'spare', to: 'burj', name: 'A man holding a coffee machine', text: 'She has made coffee since 1987 and today she stopped. There is one man in Burj Hammoud who can save her.', yes: 'Take the coffee machine', job: { id: 'spare', by: null, title: 'Coffee Emergency', giver: 'The man with the coffee machine', pay: 650, steps: [{ do: 'go', at: 'town:burj', wheels: true, text: 'Bring the coffee machine to {place}' }], outro: 'It was the plug. Forty years of experience, and it was the plug.' } },
    { id: 'lunch', to: 'badaro', name: 'Somebody late for lunch', text: 'It is lunch with my mother-in-law, in Badaro, and it started an hour ago. Please drive like you mean it.', yes: 'Give them a lift', job: { id: 'lunch', by: null, title: 'Late for Lunch', giver: 'A nervous son-in-law', pay: 600, steps: [lift, far('badaro', 'Drive them to {place}', true)], outro: 'She kept a plate warm. She also kept a list.' } },
    { id: 'landed', to: 'hamra', from: 'airport', name: 'Somebody with a map from 1998', text: 'I am back after all these years. Take me to Hamra Street. I will tell you the way, and it will be wrong.', yes: 'Drive them into town', job: { id: 'landed', by: null, title: 'Back in Town', giver: 'A traveller', pay: 900, steps: [lift, far('hamra', 'Drive them to {place}')], outro: 'My old café is a shoe shop now. The noise is the same, thank God.' } },
  ],
  /** Mount Lebanon and the coast beyond the map: the crest from north to south (Makmel, Mnaitra, Sannine, Knaisse, the Damascus road pass, Barouk, Niha) [lat, lon, height] and the shore [lat, lon]. */
  ridge: { home: [33.8953, 35.506], crest: [[34.30, 36.12, 3050], [34.12, 35.93, 2700], [33.95, 35.87, 2620], [33.86, 35.81, 2080], [33.81, 35.77, 1560], [33.70, 35.70, 1940], [33.58, 35.65, 1800], [33.45, 35.60, 1200]], shore: [[34.25, 35.655], [34.12, 35.645], [34.0, 35.645], [33.975, 35.615], [33.94, 35.59], [33.915, 35.582], [33.90, 35.56], [33.86, 35.50], [33.79, 35.475], [33.73, 35.45], [33.56, 35.38], [33.45, 35.30]] },
  words: { load: 'Building the rest of Beirut', open: 'Beirut is open', opened: 'Go anywhere, take anything', welcome: SITE.standoff ? 'Three sides want you. The coloured dots on the map show where' : 'The dots on the map are people with a job for you', sea: 'The Mediterranean starts here', edge: 'Beirut ends here, for now', radio: 'Mina Sound 92', hello: ['Marhaba!', 'Hello!', 'Kifak!'], cab: ['Hello! Straight ahead, then you ask someone', 'Thank God. Drive', 'Do you mind if I eat in here?', 'My cousin drives faster, but fine'] },
};
