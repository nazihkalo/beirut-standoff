// What there is to do in Kuwait City: districts, sights, places to begin, errands and the light. See 'map, field by field' in ../README.md. The numbers are map ids (OpenStreetMap).

/** One passenger, two stops. Used by the errands below. */
const lift = { do: 'go', at: 'here', wheels: true, rider: 'in', text: 'Bring a car to them' }, far = (at, text, clock) => ({ do: 'go', at: 'town:' + at, ride: true, rider: 'out', text, ...(clock && { clock }) }), carry = (at, text, clock) => ({ do: 'go', at: 'town:' + at, wheels: true, text, ...(clock && { clock }) });
const errand = (id, to, name, text, yes, title, giver, pay, steps, outro, from) => ({ id, to, ...(from && { from }), name, text, yes, job: { id, by: null, title, giver, pay, steps, outro } });

export const map = {
  districts: {
    spell: { 'Bnaid Al Qar': 'Bneid Al Gar' }, quiet: /^Dasman$/, // the palace lies there, so no job is delivered to it
    more: [['Mubarakiya', 'المباركية', [[-380, 190]]], ['Souq Sharq', 'سوق شرق', [[370, -1420], [80, -1180]]], ['Salhiya', 'الصالحية', [[-1000, 1320]]], ['Al Shaheed Park', 'حديقة الشهيد', [[1570, 700], [1040, 1420]]], ['Mansouriya', 'المنصورية', [[1420, 1660]]]],
  },
  sights: [[627399824, 'Kuwait Towers', [2440, -1500]], [13475942266, 'Souq Al-Mubarakiya'], [378053187, 'Souq Sharq'], [1533692243, 'Fish Market'], [5284460222, 'Kuwait National Museum'], [4492814913, 'Sadu House'], [1456434409, 'Liberation Tower'],
    [5284499021, 'Dickson House'], [12441508101, 'Dhow Monument'], [11507931301, 'Sheikh Mubarak Kiosk'], [4492691095, 'Gold Market'], [null, 'Safat Square', [-392, 495]], [null, 'Al Shaheed Park', [1560, 760]], [5287919839, 'Dar al-Athar al-Islamiyyah'], [154721743, 'Educational Science Museum'], [290301751, 'Al-Tijaria Tower'], [543577076, 'Assima Mall']],
  stops: ['Souk Al-Mubarakiya', 'Souq Sharq Fish Market', 'Gold Market', 'Sadu House', 'Dickson House Cultural Center'],
  starts: [
    { id: 'towers', name: 'Kuwait Towers', note: 'Sea on both sides, and three towers nobody can mistake', x: 2360, z: -1430 },
    { id: 'mubarakiya', name: 'Souq Al-Mubarakiya', note: 'Spices, tea and grilled kebab, in the old heart of town', x: -330, z: 380 },
    { id: 'marina', name: 'Souq Sharq marina', note: 'Yachts on one side, fishing dhows on the other', x: 480, z: -1230 },
    { id: 'museum', name: 'Arabian Gulf Street, by the National Museum', note: 'Lawns, palms and a long walk beside the bay', x: -1250, z: 330 },
    { id: 'sharq', name: 'Sharq, below the tallest tower', note: 'Glass towers and people late for meetings', x: 1420, z: -330 },
    { id: 'park', name: 'Al Shaheed Park', note: 'Green hills where the old city wall used to run', x: 1290, z: 1200 },
  ],
  errands: [
    errand('zubaidi', 'mubarakiya', 'A man hugging a cool box', 'Six zubaidi, bought this very hour, and the ice is melting faster than my patience. My brother in Mubarakiya has the grill lit already.', 'Take the fish', 'Fresh Zubaidi', 'The man with the cool box', 700, [carry('mubarakiya', 'Bring the fish to {place} while it is cold', true)], 'Still cold! Stay for lunch. No, that was not a question.'),
    errand('diwaniya', 'park', 'A man with four thermos flasks', 'I am in charge of the tea at the diwaniya tonight. Without me they sit there with nothing but football opinions. It is by the park. Please hurry.', 'Drive the tea to the diwaniya', 'Tea for the Diwaniya', 'The man with the thermos flasks', 800, [lift, far('park', 'Get him to {place} before the match is discussed', true)], 'We are in time. They have only reached the first half.'),
    errand('photo79', 'towers', 'A grandmother with an old photograph', 'My husband took this picture of me at the Towers when they were brand new. I want the same one again. Same place, same pose, better shoes.', 'Drive her to the Towers', 'The Same Picture Again', 'The grandmother', 750, [lift, far('towers', 'Take her to {place}')], 'Look at the two of us. The Towers have not aged a day either.'),
    errand('machboos', 'museum', 'A young man behind an enormous pot', 'We are eight people having a picnic by the sea, so my mother cooked machboos for thirty. It needs its own seat, and a seat belt.', 'Take the pot', 'Machboos on Board', 'The young man with the pot', 650, [carry('museum', 'Gently: bring the pot to {place}')], 'Not one grain of rice lost. Here, take some home. Take more. My mother will ask.'),
    errand('carwash', 'sharq', 'A man holding a car cover', 'I washed my car this morning, so there will be dust by the evening. Everybody knows that is how the weather works. It is parked in Sharq, with no cover on!', 'Get him to his car', 'Weather Forecast', 'The man with the clean car', 700, [lift, far('sharq', 'Race the dust to {place}', true)], 'Covered, and not a speck on it. Now watch: tomorrow it will rain.'),
    errand('bukhoor', 'marina', 'A lady with a box of bukhoor', 'My sister has guests on her boat in half an hour, and the whole boat smells of yesterday’s shrimp. This is the good bukhoor. This is an emergency.', 'Rush the bukhoor to the marina', 'A Boat Full of Shrimp', 'The lady with the box', 700, [carry('marina', 'Bring the bukhoor to {place}', true)], 'Now it smells like a wedding. With a little shrimp.'),
  ],
  contacts: [
    { id: 'service', name: 'A taxi driver on his tea break', title: 'Drive a taxi shift', text: 'The tea is hot and the phone will not stop. Take four people where they want to go. Any car will do.' },
    { id: 'race', name: 'Somebody with a stopwatch', title: 'Race the clock', text: 'Four checkpoints. My cousin says he did it in record time. My cousin also says he once caught a fish as long as a bus.' },
    { id: 'photo', name: 'A photographer waiting for the light', title: 'Take the pictures', text: 'No dust, no cloud, the sun going down. This happens, and today I left my tripod at home. Be my legs.' },
    { id: 'drift', name: 'A tyre dealer', title: 'Burn some rubber', text: 'Slide a car for eight seconds in all, before the time runs out. I sell tyres. You see where this is going.' },
    { id: 'delivery', name: 'A shopkeeper with too many boxes', title: 'Run an errand', text: 'I told every customer five minutes. That was an hour ago. Which of them would you like to meet?' },
  ],
  tips: ['The Kuwait Towers stand at the eastern tip. If you can see them, you know where you are.', 'Arabian Gulf Street follows the water from one end of the city to the other. It is the quickest way to feel on holiday.', 'The globes of the Kuwait Towers are covered with thousands of enamelled steel discs, blue, green and grey.', 'Dhows are still tied up beside the fish market. Take a walk along the quay.', 'Souq Al-Mubarakiya is best on foot. Park first, then follow your nose.', 'Press T in a car and it drives itself to the job.', 'Walk up to anything with wheels and press E.', 'Press N for the map. Click any spot to set a marker.', 'Press Q in a car for the radio.', 'Postcards lie near landmarks. They show on the minimap once you are close.', 'Pull the handbrake into a bend and hold the slide. Long drifts pay.'],
  words: { load: 'Building Kuwait City', open: 'Kuwait City is open', opened: 'Go anywhere, take anything', welcome: 'The dots on the map are people with a job for you. The tea is ready', sea: 'Kuwait Bay starts here', edge: 'Kuwait City ends here, for now', radio: 'Bay Breeze 95', hello: ['Hala!', 'Hala wallah!', 'Marhaba!', 'Shlonik?', 'Hello!'], cab: ['Hala! Straight ahead, and mind the bumps', 'Drive, please. I said I was already on my way', 'Is the AC on? Is it on full?', 'My cousin drives faster, but fine', 'Take the Gulf road. It is longer, but look at it'] },
  light: { height: 27, from: 246, colour: [1, 0.83, 0.62], power: 8, haze: [0.72, 0.81, 0.93], glow: [1.32, 1.1, 0.88], clouds: 0, air: 0.12 },
  start: { text: 'The Towers, the bay, and tea in Mubarakiya' },
};
