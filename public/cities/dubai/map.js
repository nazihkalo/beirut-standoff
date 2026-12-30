// What there is to do in Dubai: districts, sights, places to begin, errands across town and the light of a clear late afternoon. See 'map, field by field' in ../README.md.
// The numbers are map ids (OpenStreetMap), looked up in places/dubai/city.json. Positions are metres from home, +x east, +z south.

/** One passenger, two stops. */
const lift = { do: 'go', at: 'here', wheels: true, rider: 'in', text: 'Bring a car to them' };
const far = (to, text, clock) => ({ do: 'go', at: 'town:' + to, ride: true, rider: 'out', text, ...(clock && { clock }) });
/** The two halves of an errand say the same things, so they are written once. `from`: only offered in that part of town. */
const errand = (id, to, name, text, yes, job, from) => ({ id, to, ...(from && { from }), name, text, yes, job: { id, by: null, ...job } });

export const map = {
  districts: {
    spell: { 'Al Satwa': 'Satwa' },
    // The map knows most quarters as areas, not as points. A long one gets several points: a street belongs to the nearest.
    more: [
      ['Downtown Dubai', 'وسط مدينة دبي', [[0, 1150], [-350, 1400], [200, 1500], [550, 1050], [300, 600], [-250, 600]]],
      ['Business Bay', 'الخليج التجاري', [[-900, 1900], [-1100, 1400], [-250, 2080], [450, 1950], [950, 1450], [1350, 1250]]],
      ['DIFC', 'مركز دبي المالي العالمي', [[413, -913], [300, -450], [700, -1150]]],
      ['City Walk', 'سيتي ووك', [[-1300, 0], [-1350, 350]]],
      ['Al Wasl', 'الوصل', [[-1209, -412], [-850, -700]]],
      ['Satwa', 'السطوة', [[-980, -1430], [-560, -1650]]], // both sides of its main street, as people use the name
      ['Al Badaa', 'البدع', [[-1250, -1150], [-700, -1050]]],
      ['Trade Centre', 'المركز التجاري', [[1042, -1597], [-100, -650]]],
      ['Zabeel', 'زعبيل', [[1250, -600], [1300, 200]]],
    ],
    leave: /^(Trade Centre [12]|Burj Khalifa)$/, // the tower's name is also that of a district; everybody says Downtown
  },
  sights: [
    [446646206, 'Burj Khalifa', [-131, 753]], [15670582, 'The Dubai Fountain', [34, 926]], [18195959, 'The Dubai Mall', [420, 850]], [1715611, 'Souk Al Bahar'], [475848632, 'Dubai Opera'], [169309443, 'Burj Park'], [33875310, 'Museum of the Future'], [28743901, 'Emirates Towers'],
    [null, 'The Gate, DIFC', [333, -760]], [319521202, 'Gate Village'], [612395873, 'Coca-Cola Arena'], [null, 'City Walk', [-1300, 0]], [null, 'Dubai Canal', [-740, 2010]], [9689612205, 'Sky Views Dubai'], [382068979, 'Bay Avenue Park'], [24517124, 'Al Khazzan Park'], [125848289, 'Gevora Hotel'],
  ],
  starts: [
    { id: 'lake', name: 'Burj Khalifa Lake', note: 'Look up. Further. There it is', x: -120.8, z: 1373 },
    { id: 'future', name: 'Museum of the Future', note: 'The ring on Sheikh Zayed Road that you can read', x: 578.8, z: -1656.7 },
    { id: 'gate', name: 'DIFC', note: 'Near The Gate: suits, galleries and very serious coffee', x: 218.4, z: -844 },
    { id: 'walk', name: 'City Walk', note: 'You can start on Happiness Street. Really', x: -1250, z: -67 },
    { id: 'satwa', name: 'Satwa', note: 'Tailors, tea and small shops that have everything', x: -998, z: -1352 },
    { id: 'canal', name: 'Dubai Canal', note: 'Towers on both sides and water in between', x: -777, z: 2003.6 },
  ],
  errands: [
    errand('kandura', 'satwa', 'A man in half a kandura', 'My cousin gets married tonight and this fits somebody shorter. The tailor in Satwa says ten minutes. He has said so since this morning.', 'Drive him to the tailor', { title: 'Ten More Minutes', giver: 'The cousin of the groom', pay: 900, steps: [lift, far('satwa', 'Take him to {place} before the tailor closes', true)], outro: 'Ten minutes, he says. So there is time for two karaks. You are invited, to both.' }),
    errand('karak', 'satwa', 'Two people on a short break', 'The coffee machine upstairs has a touch screen and opinions. We want karak, in a paper cup, from a man who knows our names.', 'Take them for a karak', { title: 'The Fifteen-Minute Karak', giver: 'Two people with name badges', pay: 700, steps: [lift, far('satwa', 'Take them to {place} for a karak', true)], outro: 'Extra sugar, no lid. Now drink it slowly, and tell our manager there was traffic. There is always traffic.' }, 'gate'),
    errand('parked', 'gate', 'Somebody pressing a car key at everything', 'I left my car at the mall. I know the level was a number, and there was a pillar. Take me to my meeting, I will go on looking at the weekend.', 'Give them a lift', { title: 'Level Something, Next to a Pillar', giver: 'The owner of a white car', pay: 800, steps: [lift, far('gate', 'Get them to {place} in time', true)], outro: 'Thank you. If you ever see a white car in there, it is mine. It is one of the white ones.' }, 'lake'),
    errand('warm', 'canal', 'Somebody wearing two jackets', 'The office is set to eighteen degrees. I live beside a desert and I own four coats. Please take me to the canal. I want to be warm.', 'Drive them to the canal', { title: 'Defrosting', giver: 'Somebody from accounts', pay: 750, steps: [lift, far('canal', 'Drive them to {place}. Leave the air conditioning off')], outro: 'Oh, that is lovely. I can feel my ears. Five minutes of this and I will ask you for the air conditioning.' }, 'lake'), // from DIFC the one-way streets make it 5.8 km
    errand('dates', 'gate', 'An uncle with eleven boxes of dates', 'My niece started a new job today. Nobody should start in an office without dates. Ten floors, so eleven boxes, because one never knows.', 'Take the dates', { title: 'Dates for the Whole Building', giver: 'A proud uncle', pay: 650, steps: [{ do: 'go', at: 'town:gate', wheels: true, text: 'Bring the dates to {place}' }], outro: 'The guard took one box, the lift took a while, and nobody in there will want lunch. She says you have to take some too.' }),
    errand('future', 'future', 'A grandfather in his best kandura', 'My granddaughter says the future is open today. When I was her age this road was sand and one lane. I would like to see how it went on.', 'Drive him to the museum', { title: 'An Appointment with the Future', giver: 'The grandfather', pay: 850, steps: [lift, far('future', 'Drive him to the {place}')], outro: 'It was wonderful. They asked me what I miss from the old days. I said: parking.' }),
    errand('fountain', 'lake', 'A family with a very long selfie stick', 'My mother has filmed the fountain forty times. She says tonight it will be different. We have learned not to argue. Can you take us?', 'Take them to the lake', { title: 'Fountain, Take Forty-One', giver: 'The family with the selfie stick', pay: 800, steps: [lift, far('lake', 'Take them to {place} before the music starts', true)], outro: 'She filmed her own thumb for four minutes, and somebody else filming. She says it is the best one yet.' }),
  ],
  contacts: [
    { id: 'service', name: 'A taxi driver on his break', title: 'Drive a taxi shift', text: 'My break is short and my karak is still too hot. Take four people where they want to go. Any car will do.' },
    { id: 'race', name: 'Somebody arguing with a map app', title: 'Race the clock', text: 'It says eleven minutes. It always says eleven minutes. Four checkpoints. Show it who lives here.' },
    { id: 'photo', name: 'A picture editor', title: 'Take the pictures', text: 'I get two hundred photos of the tower a day, all without the top. Go and stand further back.' },
    { id: 'drift', name: 'A tire dealer', title: 'Burn some rubber', text: 'Slide a car for eight seconds in all, before the time runs out. I sell tires. This is marketing.' },
    { id: 'delivery', name: 'A cafeteria owner with six phones', title: 'Run an errand', text: 'They order one tea and one cheese paratha to the fortieth floor. I never say no. Can you go?' },
  ],
  tips: [
    'Missed your exit? There is another U-turn. It is only a little further.', 'Al Mustaqbal Street means the street of the future. The traffic on it is from the present.', 'Give yourself ten minutes to find the car park, and twenty to find the car.', 'City Walk has a Happiness Street. It is one-way.',
    'Pull the handbrake into a bend and hold the slide. Long drifts pay.', 'Postcards lie near landmarks. They show on the minimap once you are close.', 'Press T in a car and it drives itself to the job.', 'Walk up to anything with wheels and press E.', 'Press N for the map. Click any spot to set a marker.', 'Press Q in a car for the radio.', 'Get out and walk. The best view of the lake is from its railing.',
  ],
  words: {
    load: 'Building Dubai, again', open: 'Dubai is open', opened: 'Go anywhere, take anything', welcome: 'The dots on the map are people with a job for you', sea: 'The water starts here', edge: 'The map ends here. Dubai does not', radio: 'Abra Radio',
    hello: ['Marhaba!', 'Ya hala!', 'Hello!', 'Salam!'], cab: ['Hello! Straight on, then the second U-turn', 'Near the tower, please. Yes, I know, which one', 'If we miss this exit we are in Sharjah', 'My cousin drives faster, but fine', 'No hurry. Well, a little hurry'],
  },
  // About an hour and a half before sunset on a clear winter day: the sun in the west-southwest, warm but not yet orange, a pale sandy haze low over the ground and no cloud.
  light: { height: 27, from: 243, colour: [1, 0.85, 0.65], power: 8, haze: [0.72, 0.82, 0.95], glow: [0.74, 0.7, 0.64], clouds: 0, air: 0.15 },
  start: { text: 'Take any car. The tall one in the middle is hard to miss.' },
};
