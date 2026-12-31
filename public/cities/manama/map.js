// Districts, sights and places to begin in Manama: see 'map, field by field' in ../README.md. The numbers are OpenStreetMap ids from places/manama/city.json.
/** One passenger, two stops. Used by the errands below. */
const lift = { do: 'go', at: 'here', wheels: true, rider: 'in', text: 'Bring a car to them' }, far = (at, text, clock) => ({ do: 'go', at: 'town:' + at, ride: true, rider: 'out', text, ...(clock && { clock }) }), carry = (at, text, clock) => ({ do: 'go', at: 'town:' + at, wheels: true, text, ...(clock && { clock }) });

export const map = {
  districts: {
    /** Everyday English spellings, where the map has another one or none. */
    spell: { 'Bahrain Financial Harbor': 'Bahrain Financial Harbour', 'Al-Qudaibiya': 'Gudaibiya', 'Al Hoora': 'Hoora', 'Al Salmaniya': 'Salmaniya', 'Al-Suqayya': 'Suqayya', 'حي النعيم': 'Naim', 'رأس رمان': 'Ras Rumman', 'القفول': 'Qufool' },
    /** Parts of town the map has no district point for. */
    more: [
      ['Manama Souq', 'سوق المنامة', [[30, 190], [-240, 260], [330, 250]]], ['Adliya', 'العدلية', [[1231, 2380], [1100, 2000]]], ['Juffair', 'الجفير', [[2330, 2230], [2560, 2000]]],
      ['Bahrain Bay', 'خليج البحرين', [[60, -1330], [580, -1440]]], ['Reef Island', 'جزيرة الريف', [[-1000, -640], [-900, -1100]]], ['Al Fateh Corniche', 'كورنيش الفاتح', [[2390, 420], [2360, 60]]], ['King Faisal Corniche', 'كورنيش الملك فيصل', [[-800, -60]]],
    ],
    leave: /^Manama$/,
    /** The big hospitals are here: people drive through, but nothing funny is delivered. */
    quiet: /^Salmaniya$/,
  },
  /** [map id, name, where to stand if the middle is out of reach]. All of them are open to anybody, or seen from the street. Hand-made landmarks come first and replace an entry here. */
  sights: [
    [21818628, 'Bab Al Bahrain'], [1361385174, 'Manama Souq'], [null, 'King Faisal Corniche', [-760, -40]], [28582671, 'Bahrain National Museum'], [605434146, 'Bahrain National Theatre'], [28657149, 'Bait Al Quran'], [605336561, 'The Avenues'], [56068425, 'Al Fateh Corniche', [2380, 330]],
    [14429312101, 'Post Museum'], [64377457, 'Gold City'], [168893065, 'Reef Island', [-800, -900]], [65001514, 'Manama Central Market'], [605439451, 'Water Garden'], [64309188, 'Al Andalus Garden'], [114705869, 'Salmaniya Garden'], [1573383722, 'Isa Cultural Centre'], [1448610358, 'Moda Mall'], [29218455, 'Juffair Park'],
  ],
  stops: ['Manama Central Market', 'Souk Bab al Bahrain'],
  /** Good places to begin. The first one is where the game begins. */
  starts: [
    { id: 'bab', name: 'Bab Al Bahrain', note: 'The gate, with the old souq right behind it', x: 2, z: -5 },
    { id: 'corniche', name: 'King Faisal Corniche', note: 'Grass, palms and the towers across the water', x: -635, z: -28 },
    { id: 'bay', name: 'Bahrain Bay', note: 'New land, new towers, water on every side', x: 95, z: -1351 },
    { id: 'museum', name: 'The National Museum', note: 'White walls beside a turquoise lagoon', x: 2020, z: -785 },
    { id: 'fateh', name: 'Al Fateh Corniche', note: 'The long park along the eastern shore', x: 2338, z: 298 },
    { id: 'adliya', name: 'Adliya', note: 'Cafés, galleries and one more coffee', x: 1228, z: 2090 },
  ],
  /** Long drives, offered like the other things that come up by themselves. `to` is one of the starts, `from` one close to which they are offered. */
  errands: [
    { id: 'karak', to: 'bay', name: 'Somebody balancing eight cups of karak', text: 'The meeting is in Bahrain Bay, the good tea is here. I said I would be five minutes. That was half an hour ago.', yes: 'Save the tea', job: { id: 'karak', by: null, title: 'Eight Cups of Karak', giver: 'The tea carrier', pay: 650, steps: [lift, far('bay', 'Get the tea to {place} while it is hot', true)], outro: 'Still hot! The meeting ended without me, by the way. Best meeting we ever had.' } },
    { id: 'pearl', to: 'museum', name: 'A grandfather in his best white robe', text: 'My father was a pearl diver. My grandchildren think pearls come from the mall. We meet at the National Museum, and I have prepared a few words.', yes: 'Take him to the museum', job: { id: 'pearl', by: null, title: 'A Few Words About Pearls', giver: 'A proud grandfather', pay: 700, steps: [lift, far('museum', 'Drive him to {place}')], outro: 'A few words, I said. They sat down after the first hour. Good children.' } },
    { id: 'machboos', to: 'adliya', name: 'Somebody late for Friday lunch', text: 'My grandmother made machboos for twelve. We are five. If I am late, the other four have to eat my share as well.', yes: 'Give them a lift', job: { id: 'machboos', by: null, title: 'Machboos for Twelve', giver: 'A hungry grandchild', pay: 650, steps: [lift, far('adliya', 'Drive them to lunch in {place}', true)], outro: 'She says I look thin. She says you look thin too. Here, this is for you. Both hands, please.' } },
    { id: 'halwa', to: 'fateh', name: 'A woman with a very large box of halwa', text: 'A visit without halwa is only an interruption. My cousins wait by Al Fateh Corniche. Drive smoothly, it is still warm.', yes: 'Take the halwa', job: { id: 'halwa', by: null, title: 'The Big Box of Halwa', giver: 'The woman with the halwa', pay: 600, steps: [carry('fateh', 'Bring the halwa to {place}')], outro: 'They said I should not have. Then they asked if there was a second box.' } },
    { id: 'causeway', to: 'bab', name: 'A visitor who has just crossed the causeway', text: 'The island is ten minutes across, and I spent two hours on the bridge. Take me to Bab Al Bahrain before the weekend is over.', yes: 'Drive him to the gate', job: { id: 'causeway', by: null, title: 'The Weekend Starts Now', giver: 'A weekend visitor', pay: 750, steps: [lift, far('bab', 'Drive him to {place}')], outro: 'Beautiful. Coffee, a walk in the souq, and then I should think about leaving. The bridge, you know.' } },
    { id: 'oldmap', to: 'bay', name: 'A retired captain with an old sea chart', text: 'On my chart, Bahrain Bay is two metres of water and very good fishing. My nephew says he lives there now. Third floor.', yes: 'Go and check', job: { id: 'oldmap', by: null, title: 'It Was Sea When I Was Young', giver: 'The retired captain', pay: 800, steps: [lift, far('bay', 'Drive him to {place}')], outro: 'Well. There is a car park where I caught the biggest hamour of my life. The parking is good, I admit it.' } },
    { id: 'breeze', to: 'corniche', name: 'A family with a kite and eleven bags', text: 'One picnic on the King Faisal Corniche. We packed light: rice, tea, the carpet, more tea, and a kite in case there is wind.', yes: 'Load the picnic', job: { id: 'breeze', by: null, title: 'A Light Picnic', giver: 'The family with the kite', pay: 700, steps: [lift, far('corniche', 'Bring everybody to the {place}')], outro: 'Sit, sit! You carried the tea, so you drink the tea. That is the law. Our law, but still.' } },
  ],
  contacts: [
    { id: 'wedding', name: 'A friend with an invitation', title: 'Go to a wedding', skip: 'Skip to the wedding', text: 'Lama and Taymour are getting married by the fountain at La Fontaine. You are invited. You are also bringing the rings, but we can talk about that on the way.' },
    { id: 'service', name: 'A taxi driver on his break', title: 'Drive a taxi shift', text: 'Everybody here has a car, and today all of them are in the workshop. Take four people where they want to go. Any car will do.' },
    { id: 'race', name: 'Somebody with a stopwatch', title: 'Race the clock', text: 'We have a real race track in the desert. This is not it. Four checkpoints, and mind the roundabouts.' },
    { id: 'photo', name: 'A postcard seller', title: 'Take the pictures', text: 'My postcards are so old that half the city is still sea on them. Go and stand in the right places.' },
    { id: 'drift', name: 'A tire dealer', title: 'Burn some rubber', text: 'Slide a car for eight seconds in all, before the time runs out. I sell tires. This is marketing.' },
    { id: 'delivery', name: 'A shopkeeper from the souq', title: 'Run an errand', text: 'My cousin forgot half of his order, and the other half is here. Somebody has to drive. I am looking at you.' },
  ],
  tips: [
    'Start with a walk through Bab Al Bahrain: the souq begins right behind the gate.', 'The two towers with the three wind turbines between them are the World Trade Center. Good for finding your way.', 'Much of the shore you see was sea one or two generations ago. The oldest streets lie further inland.', 'The big highways run along the water. The souq is quicker on foot.',
    'Pull the handbrake into a bend and hold the slide. Long drifts pay.', 'Postcards lie near landmarks. They show on the minimap once you are close.', 'Press T in a car and it drives itself to the job.', 'Walk up to anything with wheels and press E.', 'Press N for the map. Click any spot to set a marker.', 'Press Q in a car for the radio.', 'Get out and walk. Landmarks count as discovered when you get near them.',
  ],
  words: {
    load: 'Building Manama', open: 'Manama is open', opened: 'Go anywhere, take anything', welcome: 'The dots on the map are people with a job for you', sea: 'The Gulf starts here', edge: 'Manama ends here, for now', radio: 'Dilmun Sound 96', hello: ['Hala!', 'Marhaba!', 'Hello!', 'Hala wallah!'],
    cab: ['Hello! Straight ahead, then I will remember', 'Before we go: do we have time for a karak?', 'No hurry. Well, a little hurry', 'When I was small this road was sea', 'My cousin drives faster, but fine'],
  },
  /** A clear afternoon about an hour and a half before sunset: sun in the west-southwest, pale warm haze over the water, hardly a cloud. */
  light: { height: 29, from: 238, colour: [1, 0.84, 0.64], power: 7.9, haze: [0.76, 0.86, 1.0], glow: [1.3, 1.12, 0.92], clouds: 0.1, air: 0.18 },
  /** For guests who come through the link to the wedding, see main.js: the golden hour, when the strings of lights begin to show. */
  wedding: { height: 11, from: 246, colour: [1, 0.7, 0.42], power: 6.2, haze: [0.8, 0.74, 0.8], glow: [1.5, 1.0, 0.66], clouds: 0.16, air: 0.2 },
};
