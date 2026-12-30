// Ground, street furniture, traffic, people and shops of Dubai: see 'streets, field by field' in ../README.md. What is left out comes from ../gulf.js.
const PAVERS = { lay: 'paved', colour: [0.3, 0.295, 0.285], pattern: 'blocks', size: [0.4, 0.2] }; // City Walk: grey stone blocks
const SETTS = { ...PAVERS, colour: [0.19, 0.187, 0.182] }; // the same on the roadway, greyed by tyres
const STRIPES = { lay: 'paved', colour: [0.33, 0.32, 0.305], second: [0.6, 0.59, 0.56], pattern: 'slabs', size: [1.2, 0.6], every: 2.6, wide: 0.22 }; // and slabs with thin pale lines before its shops
const GRANITE = { lay: 'paved', colour: [0.37, 0.345, 0.325], second: [0.15, 0.15, 0.155], pattern: 'slabs', size: [1.2, 0.5], every: 6, wide: 0.5 }; // round the lake and along the canal
const COOL = { lay: 'paved', colour: [0.3, 0.31, 0.325], second: [0.62, 0.61, 0.58], pattern: 'slabs', size: [0.9, 0.45], every: 14, wide: 0.6, grid: true };
const BEIGE = { lay: 'paved', colour: [0.4, 0.34, 0.285], second: [0.24, 0.235, 0.235], pattern: 'slabs', size: [0.6, 0.6], every: 3.2, wide: 0.9 }; // ochre and grey in turns
const WALK = [[-1300, 30, 300], [-1330, 330, 180]], LAKE = [[-150, 950, 150], [60, 960, 150], [230, 1040, 120], [30, 1130, 110], [-40, 1270, 110], [-200, 1290, 60], [-260, 1050, 60]], BOULEVARD = [[-560, 1000, 170], [-470, 1230, 170], [-330, 1420, 150], [-120, 1500, 150], [330, 1350, 170], [420, 1220, 120]];
/** Sheikh Zayed Road from end to end: between its carriageways and the service roads everything is watered. */
const HIGHWAY = [[-1151, 880], [-880, 560], [-640, 180], [-330, -330], [-60, -650], [121, -913], [330, -1230], [591, -1700]].flatMap((p, i, l) => { const q = l[i + 1] || p, n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 90)); return Array.from({ length: n }, (_, k) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n, 95]); });
const PINK = [[4.4, 0.6, 2.6], [4.4, 0.8, 3], [3.4, 0.5, 2.2]], WHITE = [[4.4, 4.2, 4], [4.2, 4.1, 3.8], [4.4, 0.6, 2.6]];

export const streets = {
  // Clean dark asphalt, pinkish interlocking blocks, black and white kerbs along the big roads. Not one kerb was yellow and black in some 140 photos of these streets.
  ground: {
    good: /^(Burj Khalifa|Downtown Dubai|City Walk|DIFC)/, laid: [[2, 2, 2, 2, 0, 2, 2, 2, 2, 2], [2, 2, 2, 2, 2, 2, 2, 2, 1, 2], [2, 4, 1, 2, 4, 1, 4, 4, 2, 1]],
    age: [[6, 6], [8, 6], [10, 8]], cracks: 0, painted: [[0.72, 0.72, 0.72], [0.28, 0.28]], patched: 0.02, relaid: 0.03, broken: 0.03, puddles: false,
    asphalt: [0.082, 0.115], asphaltTint: [1, 1, 1], dust: [0.4, 0.34, 0.25], sand: [0.6, 0.5, 0.36], yards: 12, yard: [1.42, 1.36, 1.3],
    blocks: [[0.385, 0.285, 0.25], [0.41, 0.335, 0.29], [0.33, 0.31, 0.29]], kerb: { stone: [0.47, 0.455, 0.42], worn: 0.18, piece: 1 },
    // Watered lawn beside the avenues and on their dividers, sand on the empty plots, and the stone of each quarter as street photos of 2016 to 2025 show it.
    verge: 'lawn', median: 'lawn', open: { lay: 'sand', colour: [0.47, 0.4, 0.3] }, stone: SETTS,
    zones: [
      { at: WALK, open: STRIPES, plaza: STRIPES, path: STRIPES, court: STRIPES, walk: PAVERS },
      { at: [[-370, 1030, 125]], open: COOL, plaza: COOL, path: COOL, court: COOL, walk: COOL }, // the square of the opera
      { at: LAKE, open: GRANITE, plaza: GRANITE, path: GRANITE, court: GRANITE, walk: GRANITE, verge: GRANITE },
      { at: BOULEVARD, open: 'lawn', court: BEIGE, plaza: BEIGE, walk: BEIGE, path: BEIGE },
      { at: [...HIGHWAY, [520, -1560, 260], [480, -1000, 200], [-200, 700, 260], [-480, 850, 220], [-400, 1250, 260], [-100, 1530, 220], [330, 1400, 230], [600, 1200, 200]], open: 'lawn' },
      { box: [-1440, 1440, 1880, 2160], plaza: GRANITE, path: GRANITE }, // the walk along the canal
    ],
  },
  // Clipped hedges, flowers and palms: what makes these streets green between the towers. The first entry that fits counts, so the quarters stand before the whole city.
  green: [
    { where: 'median', at: WALK, hedge: 0.75, trees: [['fan', 1]], every: 10, flowers: 0.3 }, { where: 'verge', at: WALK, hedge: 0.75, high: 1, thick: 0.9, trees: [['ball', 1]], every: 11, flowers: 0.12, shrubs: 0.15, colours: PINK },
    { where: 'median', roads: /motorway|trunk/, hedge: 0.55, high: 0.6, flowers: 0.5, colours: PINK }, { where: 'verge', roads: /motorway|trunk/, hedge: 0.55, high: 0.7, trees: [['ficus', 1]], every: 18, flowers: 0.35, colours: PINK },
    { where: 'median', at: BOULEVARD, hedge: 0.7, high: 0.6, trees: [['date', 1]], every: 9, flowers: 0.5, colours: WHITE }, { where: 'verge', at: BOULEVARD, hedge: 0.6, high: 0.7, trees: [['date', 1]], every: 10, flowers: 0.3, colours: WHITE },
    { where: 'median', hedge: 0.85, high: 0.6, trees: [['date', 1]], every: 11 }, { where: 'verge', roads: /primary|secondary|tertiary/, hedge: 0.5, trees: [['ball', 1]], every: 12, shrubs: 0.2 },
    // the gardens round the tower, the mounds and lawns by the museum and the Emirates Towers, and those of the financial district. Burj Park stays an open lawn
    { where: 'park', at: [[-200, 780, 150], [520, -1560, 330], [560, -960, 260]], trees: [['date', 0.4], ['ball', 0.35], ['ficus', 0.25]], every: 11, share: 0.6, shrubs: 0.45, flowers: 0.25 },
  ],
  // Red below 0.58 on purpose: brighter paint is drawn worn off by tyres, and the lines here are fresh.
  marks: { white: [0.572, 0.565, 0.545], middle: [0.572, 0.38, 0.05], edge: [0.572, 0.38, 0.05], bumps: 0.2, covers: 0.45, cement: 0 },
  stuff: {
    // Date palms on the dividers of the avenues, tall fan palms at City Walk and the Trade Centre, round leafy trees along the pavements and in front of the towers.
    trees: { median: [['date', 0.72], ['fan', 0.1], ['ficus', 0.18]], main: [['date', 0.48], ['ficus', 0.37], ['fan', 0.15]], street: [['ficus', 0.6], ['ficus2', 0.25], ['date', 0.15]], row: [['date', 0.75], ['fan', 0.25]], park: [['ficus', 0.4], ['ficus2', 0.25], ['date', 0.3], ['fan', 0.05]], yard: [['date', 0.65], ['ficus', 0.35]] },
    flowers: { share: 0.6, colours: [[4.4, 0.6, 2.6], [4.4, 4.2, 4], [4.2, 0.5, 0.5], [4.6, 3.2, 0.4], [3.2, 1, 4.2]] }, planted: 0.8,
    parked: [0.33, 0.42, 0.88, 0.94, 1.01], // more motorcycles than elsewhere: the riders' delivery bikes stand at every corner
    paint: [0xf4f5f3, 0xf4f5f3, 0xf4f5f3, 0xf4f5f3, 0xeceded, 0xeceded, 0xe4e2da, 0xb9bdbf, 0xa6abae, 0x7f858a, 0x101216, 0x101216, 0x1b1e23, 0x474b50, 0x23314f, 0x8e1a1c, 0xb8a78a],
    lampTall: 1.45, guards: true, fast: (r) => r.oneway && r.lanes > 1 && r.kind === 'residential', noGuard: (r) => r.kind === 'residential', // Happiness Street, Al Dorar Street and others: two or three lanes one way in 8.5 m leave no room for parked cars
    noPark: (r, side, x, z) => Math.hypot(x - 221, z + 846) < 45, // the narrow way where the game starts in DIFC
    bins: 0.7, lorries: 0.2, untidy: 0.08, dusty: 0.03,
    seats: [{ at: [...WALK, ...LAKE, ...BOULEVARD], every: 18, share: 0.6 }], posts: [{ at: BOULEVARD, every: 1.8, share: 0.3, colours: ['#1c1e20', '#1c1e20'] }], shades: [{ share: 0.55, colours: ['#e8e2d2', '#d9d6cc'] }], bays: 0.75,
    fence: { style: 'bars', colour: '#6d6f70', high: 1.1 }, noAdverts: [[-100, 1000, 450], [650, -1500, 260], [-1280, 60, 420]],
    // Invented adverts: ground, ground below, Arabic, Latin, ink, picture.
    adverts: [['#0c2f4f', '#1f7fa8', 'رحلة بحرية عند الغروب', 'SUNSET BOAT TRIPS', '#ffffff', 'wave'], ['#f3ead8', '#d9b88a', 'قهوة الصباح', 'MORNING COFFEE', '#5a2f1c', 'cup'], ['#161a22', '#3b2f57', 'ليالي المدينة', 'CITY NIGHTS', '#ffe2c4', 'moon'], ['#f6c62f', '#ef8f1f', 'عصير طازج كل يوم', 'FRESH JUICE EVERY DAY', '#7a1f12', 'sun'],
      ['#e7efe4', '#8fbd9d', 'تمور مختارة', 'CHOICE DATES', '#1f5a45', 'leaf'], ['#ffffff', '#cfe0ea', 'هواء بارد لبيتك', 'COOL AIR FOR YOUR HOME', '#1d4d78', 'wave'], ['#e8dccb', '#b98f63', 'رحلات الصحراء', 'DESERT DRIVES', '#4a2a16', 'sun'], ['#0f6a55', '#073f36', 'حدائق وأشجار', 'GARDENS AND TREES', '#e9f3d8', 'leaf']],
  },
  shops: {
    // [x, z, 0 expensive to 1 old and crowded]
    quarters: [[-420, 1150, 0], [150, 1300, 0.05], [250, 850, 0], [560, 1300, 0.05], [560, -900, 0.05], [950, -1720, 0.1], [-1250, 80, 0.05], [-1100, 1600, 0.2], [-600, 1950, 0.2], [600, 2000, 0.25], [100, -900, 0.3], [-200, -550, 0.3], [300, -1500, 0.35], [-60, -1750, 0.5], [-350, -1550, 0.5], [-750, -1700, 0.95], [-1100, -1300, 0.85], [-600, -1200, 0.9], [-1100, -600, 0.35], [1000, -300, 0.3]],
    share: { trunk: 0.05, primary: 0.45, secondary: 0.6, tertiary: 0.55, residential: 0.14, unclassified: 0.3, living_street: 0.2 },
    // Many languages meet here, English is on every sign, and the small places are run by people from Kerala, Lahore, Manila and Aleppo.
    kinds: {
      dekkeneh: { words: ['بقالة', 'Grocery', 'Supermarket', 'سوبرماركت', 'Mini Mart'], old: 8, new: 4, goods: ['water', 'crisps', 'fridge'], seat: null, awn: 0.1 },
      express: { words: ['كافتيريا', 'Cafeteria', 'شاي كرك', 'Karak Tea'], old: 8, new: 2, goods: ['menu'] },
      snack: { words: ['شاورما', 'Shawarma', 'مطعم', 'Restaurant', 'Biryani', 'برياني', 'Grills', 'مشويات'], old: 7, new: 4 },
      laundry: { words: ['مصبغة', 'Laundry', 'Pressing'], old: 5, new: 3 },
      barber: { words: ['صالون رجالي', 'Gents Salon', 'Barber'], old: 6, new: 3, goods: [] },
      tailor: { words: ['خياط', 'Tailors', 'خياطة وتطريز', 'Tailoring & Embroidery'], old: 7, new: 0.8 },
      beauty: { words: ['صالون نسائي', 'Ladies Salon', 'عطور', 'Perfumes', 'صيدلية', 'Pharmacy'], old: 4, new: 5 },
      shut: { words: ['للإيجار', 'To Let', ''], old: 1, new: 0.5 },
      cafe: { words: ['Coffee', 'Café', 'مقهى', 'قهوة'], old: 1, new: 7 },
    },
    // Fuel stations as OpenStreetMap has them (amenity=fuel).
    stations: [
    [-1644.3, -714.6, null, 0, 0, 0, "ENOC", "اينوك"],
    [-214.3, -1022.4, null, 0, 0, 0, "ENOC", "اينوك"],
    [-1022, -2189.8, null, 0, 0, 0, "ADNOC", "أدنوك"],
    [-1751.8, -1120.4, 2.112, 33.2, 28, 1, "Emarat", "امارات"],
  ],
  },
  // Nine of ten people here come from elsewhere: office shirts, long shirts from South Asia, overalls, abayas, summer clothes, and now and then a white robe.
  people: {
    looks: ['kandura', 'kandura', 'kandura_cap', 'kameez', 'kameez', 'kameez', 'worker', 'worker2', 'white', 'white', 'white', 'suit', 'suit', 'tee', 'tee', 'tee2', 'long', 'long2', 'denim', 'denim', 'abaya', 'abaya', 'hijab', 'f_shirt', 'f_shirt', 'f_lady', 'f_lady', 'f_tee', 'f_tee', 'f_bob', 'f_bob', 'f_pony', 'f_pony'],
    men: ['white', 'tee', 'kameez', 'long', 'suit', 'tee2', 'denim', 'kandura', 'white'], old: ['kandura_old', 'kameez', 'long2', 'long', 'kandura_cap'], women: ['f_shirt', 'f_lady', 'abaya', 'f_bob', 'hijab', 'f_tee', 'f_pony'],
    seated: { cafe: { women: 0.5, game: 0 }, food: { women: 0.3 } }, shoreMen: ['tee', 'white', 'tee2', 'denim', 'long', 'kameez', 'kandura'], shoreWomen: ['f_tee', 'f_shirt', 'f_pony', 'f_bob', 'abaya', 'hijab', 'f_lady'],
    usual: 0.5, busy: [[60, 1130, 330, 1], [-400, 1100, 260, 0.9], [-1250, 80, 260, 0.85], [600, -950, 260, 0.75], [100, -850, 300, 0.7], [-700, -1650, 400, 0.75], [-1100, -600, 400, 0.25], [1050, -300, 500, 0.15]], shores: /promenade|marasi|water ?front|canal walk/i, high: /\b(souk|souq|market|2nd december|second of december)\b/i,
  },
  // Cream taxis with a coloured roof, one colour per company: red is the most common on the photos, then yellow, blue, green and orange.
  traffic: {
    colours: [0xf4f4f1, 0xf4f4f1, 0xf4f4f1, 0xf4f4f1, 0xebebe8, 0xb9bdbf, 0xa3a8ab, 0x595d62, 0x121418, 0x121418, 0x1a1c20, 0x1c2d4c, 0x7d1620, 0xb39f7c],
    mix: [['sedan', 0.28], ['hatch', 0.34], ['suv', 0.76], ['taxi', 0.93], ['van', 1]],
    taxi: { modern: true, liveries: [[0xe9deba, 0xb01c1f], [0xe9deba, 0xb01c1f], [0xe9deba, 0xe0b021], [0xe9deba, 0x1f5aa8], [0xe9deba, 0x23804a], [0xe9deba, 0xd9691e]], sign: ['#f2c318', '#111', 'TAXI'] },
    plate: { bg: '#efeee9', strip: null },
  },
  // Blue boards over Sheikh Zayed Road, which leads out of the city; green ones where Dubai's own roads lead to its districts. White letters on both.
  signs: {
    plates: { on: 'post', bg: [16, 118, 88], edge: [236, 238, 236], ink: '#ffffff', post: [158, 162, 164], size: [0.62, 0.18], sector: '#' },
    boards: { far: [24, 74, 158], near: [14, 116, 84], edge: [236, 238, 236], ink: '#ffffff', steel: [150, 154, 156] },
    // Where the big roads lead. A place beyond the map is the point where its road leaves it.
    places: [
    ["أبوظبي", "Abu Dhabi", 1, 160, -1151, 899, -1187, 988],
    ["الشارقة", "Sharjah", 1, 160, 591, -1784],
    ["وسط مدينة دبي", "Downtown Dubai", 0, 260, -100, 1000],
    ["دبي مول", "Dubai Mall", 0, 260, 420, 850],
    ["المركز التجاري", "Trade Centre", 0, 300, 1042, -1597],
    ["السطوة", "Al Satwa", 0, 300, -225, -1788],
    ["الخيل", "Al Khail Road", 0, 250, 1300, 2000],
    ["شارع مركز التجارة", "Trade Center St", 0, 180, 950, -1440],
    ["شارع المركز المالي", "Financial Center St", 0, 220, -450, 60],
    ["شارع الصفا", "Al Safa St", 0, 200, -1000, -260],
  ],
  },
};
