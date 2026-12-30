// Colours, kerbs, taxis and signs were read from Mapillary photos of the same streets (2016 to 2024).
// Ground, street furniture, traffic, people and shops of Kuwait City: see 'streets, field by field' in ../README.md. What is left out comes from ../gulf.js.
const WHITE_TAXI = [0xf1f0eb], CREAM_TAXI = [0xe9dbb0, 0xf1f0eb]; // white saloons, most with cream doors and bonnet, a yellow lamp on the roof
/** Small streets of two halves with hardly anything between them: a car parked at the inner kerb would stand in the middle of the road. Found in the map: more than two fifths of the length runs within 6 m of the other half. The last eight were found by measuring parked cars in the game. */
const HALVES = new Set([24830298, 24830299, 24841963, 24850187, 24850362, 24859048, 24859050, 25473991, 25509112, 25510091, 25510093, 154720070, 154721035, 154721040, 154721049, 154721801, 164142920, 164142921, 167394375, 175190244, 175190947, 265610302, 265610310, 265610333, 295598233, 295598238, 441697672, 443217759, 443217760, 443394731, 443394733, 443394743, 443394756, 443441401, 443441403, 443441407, 443441408, 443449321, 443449323, 443449324, 443455440, 443461275, 443466783, 443466784, 443485208, 443486996, 443486997, 443487016, 443487022, 443487029, 443487034, 452549559, 454007666, 528532895, 528532896, 1050107468, 1050107469, 1063689521, 1073507533, 1208998287, 1208998288, 1209720186, 1239970679, 1239970680,
  25508984, 154721789, 154721790, 443449325, 443485225, 443487042, 452481145, 453653788]);
/** The ponds of Al Shaheed Park as the map has them: the planting of the lawns would put palms into the water. */
const PONDS = [[[1547, 848], [1556, 836], [1558, 787], [1564, 785], [1571, 789], [1583, 831], [1576, 854], [1562, 874], [1545, 892], [1529, 896], [1518, 887], [1521, 870]], [[980, 1413], [995, 1406], [1003, 1424], [1025, 1440], [1053, 1433], [1070, 1404], [1077, 1407], [1052, 1454], [1030, 1472], [1010, 1476], [984, 1465], [976, 1448]], [[941, 1436], [945, 1419], [965, 1395], [979, 1393], [993, 1402], [971, 1403], [950, 1420], [949, 1440]]];
const inPond = (x, z) => { if (x < 938 || x > 1586 || z < 783 || z > 1479 || (z > 899 && x > 1080)) return false; return PONDS.some((l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const a = l[i], b = l[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }); };
const MOTORWAY = /^(motorway|trunk)/, BIG = /^(primary|secondary|tertiary)/;
/** Paving of the same pink blocks everywhere: dividers and the islands of the junctions; the squares of Safat a little paler. */
const PINK = { lay: 'paved', colour: [0.44, 0.275, 0.225], pattern: 'slabs', size: [0.4, 0.4] }, PALE = { lay: 'paved', colour: [0.47, 0.36, 0.28], second: [0.36, 0.235, 0.19], pattern: 'slabs', size: [0.6, 0.6], every: 9, wide: 0.5, grid: true };
/** Metres [x, z, round it]. Lawns, hedges and palms from the National Museum to the Towers and round Al Shaheed Park; everywhere else the photos show bare paving and sand. */
const PARK = [[1700, 300, 190], [1600, 600, 170], [1500, 860, 170], [1390, 1080, 160], [1200, 1230, 170], [1010, 1410, 170]], HEAD = [[2430, -1400, 170], [2380, -1560, 150], [2500, -1560, 160]], GULF = [[2330, -1400, 260], [2370, -1100, 200], [2100, -1640, 230], [1700, -1660, 260], [1250, -1560, 260], [800, -1400, 260], [-1000, 60, 230], [-1180, 330, 230], [-1330, 620, 230], [-1420, 900, 200]], DASMAN = [[2060, -1000, 330], [2260, -1230, 160], [1880, -760, 230]];
export const streets = {
  ground: {
    cracks: 0.12, median: PINK, zones: [
      { at: HEAD, open: 'lawn', verge: 'lawn', court: 'lawn' }, { at: PARK, open: 'lawn', verge: 'lawn', court: 'lawn' }, { at: [[1180, 1410, 140], [1330, 1270, 130]], verge: 'lawn' }, // photos: grass up to the walk round the car park of the Towers
      { at: [[-388, 480, 150]], court: PALE, open: PALE, plaza: PALE },
      { at: [[-870, 120, 130]], court: PINK, open: PINK }, // before the National Library
      { at: [[340, -1400, 190], [110, -1190, 90]], court: PALE, open: PALE, lots: PALE }, // the walks round Souq Sharq and the fish market
    ],
    // Nearly every kerb in town is painted yellow and black; the pavements are pink hexagons, blocks and slabs.
    painted: [[0.9, 0.93, 0.93], [0.68, 0.72]], kerb: { stone: [0.45, 0.42, 0.37], paint: [[[0.06, 0.062, 0.066], [0.68, 0.45, 0.045]], [[0.06, 0.062, 0.066], [0.6, 0.42, 0.07]], [[0.06, 0.062, 0.066], [0.68, 0.45, 0.045]]], worn: 0.22, piece: 1 },
    laid: [[2, 2, 2, 6, 2, 0, 2, 2, 2, 6], [2, 2, 2, 2, 2, 2, 0, 2, 2, 2], [2, 2, 2, 1, 2, 2, 4, 2, 2, 2]], blocks: [[0.43, 0.245, 0.195], [0.43, 0.3, 0.23], [0.37, 0.32, 0.28]],
    age: [[1, 6], [3, 10], [6, 14]], asphalt: [0.085, 0.215], asphaltTint: [0.97, 1, 1.035], patched: 0.12, relaid: 0.08, broken: 0.2, dust: [0.42, 0.345, 0.25], sand: [0.56, 0.475, 0.355], desert: 1, yards: 15, yard: [1.56, 1.29, 1.15], // pavements reach from the kerb to the walls; the empty plots are sand by themselves (tools/city/cities/kuwait.mjs)
  },
  // Clipped hedges with date palms on the dividers of the Gulf Road, high hedges, conocarpus clipped round and palms beside the park, a grove of date palms behind the fence of Dasman. The dividers in town are bare paving with a hedge here and there.
  green: [
    { where: 'median', at: [...GULF, ...PARK], hedge: 0.75, high: 0.85, thick: 0.9, trees: [['date', 1]], every: 10, flowers: 0.12, shrubs: 0.2 },
    { where: 'median', hedge: 0.38, high: 0.95, thick: 0.9, trees: [['date', 1]], every: 18 },
    { where: 'verge', at: [[-993, 133, 32]], shrubs: 0.15 }, // the front of Sadu House stays open
    { where: 'verge', at: PARK, roads: /^(primary|secondary|tertiary|trunk)/, hedge: 0.85, high: 1.3, thick: 1.1, trees: [['ball', 0.5], ['date', 0.5]], mixed: true, rows: 2, every: 8, shrubs: 0.35 },
    { where: 'verge', at: GULF, roads: /^(primary|secondary|trunk)/, hedge: 0.6, high: 0.85, thick: 0.9, trees: [['date', 1]], every: 10, shrubs: 0.15, flowers: 0.1 },
    { where: 'verge', roads: /^(primary|secondary)/, hedge: 0.22, trees: [['date', 1]], every: 14, off: 0.4 },
    { where: 'park', at: DASMAN, trees: [['date', 1]], every: 15, share: 0.6 },
    { where: 'park', at: PARK, trees: [['date', 0.4], ['ball', 0.28], ['ficus2', 0.14], ['fan', 0.18]], every: 14, share: 0.52, shrubs: 0.4, flowers: 0.12 },
    { where: 'park', trees: [['date', 0.6], ['ficus', 0.4]], every: 11, share: 0.5, shrubs: 0.2 },
    { where: 'open', at: [[2400, -1560, 120]], trees: [['ficus', 1]], every: 9, share: 0.75, size: 1.1 }, // the dense dark trees on the lawn round the car park of the Towers
    { where: 'open', at: HEAD, trees: [['date', 0.7], ['ficus', 0.3]], every: 13, share: 0.45, shrubs: 0.15 },
  ],
  stuff: {
    // Date palms, and the dark green conocarpus that lines the car parks and medians (the ficus kinds come closest). Few flowers.
    trees: { sea: [['date', 0.72], ['palm', 0.1], ['fan', 0.05], ['ficus', 0.13]], median: [['date', 0.62], ['ficus2', 0.28], ['ficus', 0.1]], main: [['date', 0.68], ['ficus2', 0.16], ['ficus', 0.1], ['palm', 0.06]], street: [['ficus', 0.6], ['ficus2', 0.25], ['date', 0.15]], row: [['ficus', 0.5], ['date', 0.5]], park: [['date', 0.62], ['ficus', 0.23], ['ficus2', 0.15]], yard: [['date', 0.45], ['ficus', 0.5], ['olive', 0.05]] },
    flowers: { share: 0.12, colours: [[4.2, 0.6, 2.4], [4.2, 0.5, 0.5], [3.8, 3.6, 3.4]] },
    parked: [0.33, 0.38, 0.88, 0.985, 1], lampTall: 1.5, bins: 0.7, lorries: 0.35, untidy: 0.25, dusty: 0.18, planted: 0.7,
    // Nobody parks on the main roads or at the inner kerb of a divided street; steel guard rails only on the motorways.
    fast: (road) => road.oneway && BIG.test(road.kind), noPark: (road, side) => side < 0 && HALVES.has(road.id), guards: true, noGuard: (road) => !MOTORWAY.test(road.kind),
    // Yellow and black posts keep cars off the pavements round Safat, the library, Mubarakiya and the offices of Sharq; cloth roofs over some of the car parks, none by the Towers and the library.
    posts: [{ at: [[-388, 480, 260], [-880, 60, 200], [-300, 0, 260], [150, 640, 200], [1130, -350, 260]], share: 0.7, colours: ['#e2b21a', '#17181a'] }], shades: [{ at: [...HEAD, [-870, 120, 220]], share: 0 }, { share: 0.3, colours: ['#e6dcc4', '#d8cdb2'] }], bays: 0.8,
    barren: inPond, noAdverts: [[-976, 118, 200]], // Sadu House
    // No billboards, shelters or containers: Grand Mosque, Seif Palace and its gates, ministry, National Assembly, Dasman, Palace of Justice, Naif Palace
    still: [[-236, -390, 170], [-440, -474, 160], [-640, -560, 230], [-668, -274, 120], [-1040, -190, 200], [-1330, 690, 230], [1960, -950, 330], [2090, -1104, 160], [-972, 689, 110], [-356, 1134, 120]],
    paint: [0xf3f4f2, 0xf3f4f2, 0xf3f4f2, 0xf3f4f2, 0xeceded, 0xeceded, 0xe4e2da, 0xb7bbbd, 0xa9adb0, 0x8b9094, 0x14161a, 0x1c1f24, 0x4a4e53, 0x5f3036, 0x7d1a20, 0xb8a37c, 0x24324f], oldPaint: [0xe6dfcd, 0xc9b88f],
  },
  traffic: {
    colours: [0xf3f3ef, 0xf3f3ef, 0xf3f3ef, 0xf3f3ef, 0xe9e9e6, 0xe9e9e6, 0xb4b8bb, 0x9ea3a7, 0x5a5e63, 0x17191c, 0x17191c, 0x1c2d4c, 0x6b1a20, 0xb8a37c], mix: [['sedan', 0.3], ['hatch', 0.33], ['suv', 0.78], ['taxi', 0.9], ['van', 1]],
    taxi: { modern: true, liveries: [CREAM_TAXI, WHITE_TAXI, CREAM_TAXI], sign: ['#f0cf2a', '#111', 'TAXI'] }, plate: { bg: '#efeee8', strip: null },
  },
  people: { // white robes, and more men from South Asia and Egypt in shirts and trousers than anybody else
    looks: ['kandura', 'kandura', 'kandura', 'kandura_red', 'white', 'white', 'white', 'long', 'long', 'long2', 'tee', 'tee', 'tee2', 'denim', 'kameez', 'kameez', 'worker', 'worker2', 'suit', 'abaya', 'abaya', 'abaya', 'hijab', 'hijab', 'f_shirt', 'f_tee', 'f_pony'],
    men: ['kandura', 'white', 'long', 'tee', 'kandura_red', 'kameez', 'white', 'tee2', 'denim'], old: ['kandura_old', 'kandura', 'kandura_red', 'long2', 'kameez'],
    usual: 0.4, busy: [[-290, -66, 260, 1], [-420, 120, 200, 0.95], [33, 568, 220, 0.9], [-560, 640, 200, 0.6], [350, -1480, 180, 0.7], [-1100, 1270, 200, 0.7]], // the souq, the buses at Mirqab, Fahad Al Salem Street, Souq Sharq
  },
  // Fuel stations as OpenStreetMap has them (amenity=fuel).
  shops: {
    none: [543577076], // Assima Mall: one tall storey of glass
    strip: (x, z) => x > -480 && x < -70 && z > -180 && z < 210, most: 60, // the lanes round Souq Al-Mubarakiya
    // Old and crowded round Mubarakiya and Mirqab, expensive in Sharq and on the shore
    quarters: [[-290, -66, 0.95], [-420, 150, 0.95], [33, 568, 0.9], [300, 850, 0.7], [-1100, 1270, 0.75], [-650, 700, 0.4], [1200, -500, 0.2], [900, 50, 0.2], [350, -1480, 0.05], [1450, -1350, 0.35], [2200, 300, 0.4], [2108, 1113, 0.3]],
    share: { trunk: 0.05, primary: 0.5, secondary: 0.55, tertiary: 0.5, residential: 0.12, unclassified: 0.3, living_street: 0.2, pedestrian: 0.9 }, hall: /\b(souq|souk)\b|سوق/i,
    bands: [['#1d5fa8', '#f6f2e8'], ['#1f7a48', '#f6f2e8'], ['#b3262b', '#f6f2e8']],
    kinds: {
      dekkeneh: { words: ['بقالة', 'Baqala', 'Grocery', 'Mini Market'], old: 7, new: 3, goods: ['water', 'crisps', 'fridge'], seat: null, awn: 0.1 },
      express: { words: ['شاي كرك', 'Karak', 'كافتيريا', 'Cafeteria'], old: 6, new: 3, goods: ['menu'] },
      exchange: { words: ['صرافة', 'Exchange'], old: 6, new: 2.5 },
      clothes: { words: ['أقمشة', 'Textiles', 'بشوت', 'Bishts', 'دشاديش', 'Dishdashas', 'عبايات', 'Abayas'], old: 9, new: 3 },
      phone: { words: ['هواتف', 'Mobile Phones', 'Studio', 'استوديو'], old: 6, new: 2, goods: [] },
      sweets: { words: ['حلويات', 'Sweets', 'تمور', 'Dates'], old: 3, new: 3 },
    },
    stations: [
    [-33, 1508.8, 1.582, 28.1, 7.9, 1, "", ""],
    [586.3, 277.2, 0.901, 30.3, 15.4, 1, "KNPC", "البترول الوطنية"],
    [-1818.3, 1839.2, 2.441, 8.5, 7.6, 1, "", ""],
    [1328.2, -1004.9, 1.102, 9.7, 13.8, 1, "Oula", "الأولى"],
    [2334.4, 1253.6, 0.558, 26, 8.2, 1, "KNPC", "البترول الوطنية"],
  ] },
  // Where the big roads lead. A place beyond the map is the point where its road leaves it.
  signs: {
    plates: { on: 'post', bg: [236, 236, 230], edge: [28, 30, 32], ink: '#1b1d1f', post: [138, 142, 138], size: [0.62, 0.24], sector: '#' }, // white with a black rim, on the lamp posts
    boards: { far: [28, 96, 172], near: [28, 96, 172], edge: [236, 238, 235], ink: '#ffffff', steel: [186, 178, 160] }, // blue, on arched beige gantries
    places: [
    ["الجهراء", "Jahra", 1, 160, -1575, 1245],
    ["السالمية", "Salmiya", 1, 200, 2794, 279, 2796, 849],
    ["شرق", "Sharq", 0, 260, 796, -643],
    ["المرقاب", "Mirqab", 0, 260, 654, 902],
    ["القبلة", "Qibla", 0, 260, -771, 795],
    ["دسمان", "Dasman", 0, 260, 2012, -1197],
    ["أبراج الكويت", "Kuwait Towers", 0, 260, 2450, -1500],
  ] },
};
