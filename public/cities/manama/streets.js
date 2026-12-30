// Ground, street furniture, traffic, people and shops of Manama: see 'streets, field by field' in ../README.md. What is left out comes from ../gulf.js.
// Colours, kerbs, taxis and signs were read from street photos of 2017 to 2025.
import { CLASSES, ROOMS } from './schools.js';
/** Metres to the nearest of the souq's streets: from Bab Al Bahrain south to the vegetable end, and east through the gold and cloth lanes. */
const SOUQ = [[20, 150, 230], [-150, 330, 190], [280, 240, 210]], inSouq = (x, z) => SOUQ.some(([a, b, r]) => (a - x) ** 2 + (b - z) ** 2 < r * r);
/** Where gardeners are at work: Bahrain Bay round its park, the Financial Harbour, the hotels and ministries of the Diplomatic Area, the strip along Al Fateh Highway, Juffair's avenues. [x, z, metres round it]. */
const BAY = [[95, -1351, 260], [440, -1225, 330], [560, -1440, 240]], HARBOUR = [[-260, -600, 330], [30, -640, 170]], OFFICES = [[1138, -668, 420], [1600, -800, 260], [2230, -800, 330]], EAST = [[2230, 100, 330], [2290, 560, 260], [2240, 1050, 280], [2170, 1500, 300]], JUFFAIR = [[2436, 1892, 330], [2330, 2230, 330]];
const MOSQUE = [[2185, 1665, 75]];
const PALE = { lay: 'paved', colour: [0.42, 0.4, 0.355], pattern: 'blocks' }, GRAVEL = { lay: 'sand', colour: [0.6, 0.57, 0.5] };
export const streets = {
  ground: {
    cracks: 0.15, median: 'lawn', // beside the kerb: lawn where there are gardeners, white gravel at the harbour, bare ground elsewhere
    zones: [{ at: BAY, verge: 'lawn', walk: PALE }, { at: HARBOUR, verge: GRAVEL, walk: PALE }, { at: OFFICES, verge: 'lawn' }, { at: EAST, verge: 'lawn' }, { at: JUFFAIR, verge: 'lawn', walk: PALE }],
    // Grey blocks on nearly every pavement, red ones by the better streets, bare cement in the old lanes.
    laid: [[2, 6, 2, 0, 2, 6, 2, 2, 0, 6], [2, 2, 2, 2, 1, 2, 2, 0, 2, 2], [2, 2, 1, 2, 4, 2, 2, 1, 2, 2]], poor: /naim|na.?im|hoora|qafool|gudaibiya|qudaibiya|manama|souq|ras rumm?an/i, good: /juffair|diplomatic|reef|bahrain bay|harbour|adliya/i,
    painted: [[0.86, 0.92, 0.92], [0.3, 0.36]], blocks: [[0.25, 0.145, 0.115], [0.37, 0.33, 0.255], [0.3, 0.295, 0.28]], // black and yellow kerbs, seldom black and white
    kerb: { paint: [[[0.05, 0.05, 0.055], [0.62, 0.44, 0.06]], [[0.05, 0.05, 0.05], [0.6, 0.59, 0.55]], [[0.05, 0.05, 0.05], [0.62, 0.44, 0.06]]], worn: 0.45, piece: 1 },
    asphalt: [0.07, 0.17], patched: 0.3, relaid: 0.1, broken: 0.3, yards: 14, yard: [1.42, 1.4, 1.34], dust: [0.34, 0.31, 0.25], earth: [1.75, 1.62, 1.38], sand: [0.56, 0.5, 0.4], // the ground is pale and greyish, not orange
  },
  marks: { covers: 0.5, cement: 0, middle: [0.68, 0.67, 0.63], bumps: 0.4, bare: [0.12, 0.5] }, // the line between the directions is white
  stuff: {
    trees: { street: [['ficus', 0.4], ['date', 0.35], ['ficus2', 0.25]], main: [['date', 0.72], ['fan', 0.12], ['ficus', 0.16]], median: [['date', 0.9], ['fan', 0.1]], yard: [['ficus', 0.4], ['date', 0.4], ['ficus2', 0.2]] },
    flowers: { share: 0.45, colours: [[4.4, 0.8, 2.4], [4.2, 0.9, 2.9], [3.8, 3.6, 3.4], [4.4, 0.6, 1.4]] }, // oleander, bougainvillea
    parked: [0.4, 0.55, 0.85, 0.985, 1.01], planted: 0.35, untidy: 0.4, dusty: 0.3, lorries: 0.25,
    neat: [[1138, -668, 420], [2436, 1892, 300], [440, -1225, 450], [-260, -600, 300]],
    paint: [0xf2f3f1, 0xf2f3f1, 0xf2f3f1, 0xe9eae8, 0xe4e2da, 0xb4b8ba, 0xb4b8ba, 0xa9adb0, 0x8b9094, 0x14161a, 0x1c1f24, 0x4a4e53, 0x5d6266, 0x24324f, 0x7d1d22, 0xb3a486, 0x9fa88a], oldPaint: [0xe6dfcd, 0xc9c2ae],
    packed: (r, x, z) => inSouq(x, z),
    // Al Fateh Highway has three lanes each way between walls, and nobody parks there. Two of its pieces have no name on the map.
    fast: (r) => (r.oneway && /al fat[ei]h highway|king faisal highway/i.test(r.latin || '')) || (r.oneway && r.kind === 'primary' && r.lanes > 2), guards: true, noGuard: (r) => !/^(motorway|trunk)$/.test(r.kind) && !(r.lanes > 2 && /al fat[ei]h/i.test(r.latin || '')),
    still: [[2270, 1669, 130], [2200, 1720, 60], [400, 740, 45], [700, 214, 40], [1785, 1715, 260]], // no advertising in front of the Grand Mosque, the two churches and the palace
    noAdverts: [[2270, 1669, 260], [1785, 1715, 330]], lampTall: 1.6, // the shore highways have masts twice as tall as a street lamp
    posts: [{ at: SOUQ, every: 2, share: 0.55, colours: ['#e2b21a', '#17181a'] }], // black and yellow, on both kerbs of the souq's lanes
    // White steel with pointed arches: on the dividers (from the map patch) and along the kerbs of the old avenues in Naim and by the schools.
    fence: { style: 'arch', colour: '#f1f2ee', high: 1.1 }, rails: [{ names: /government avenue|shaikh? isa avenue|palace avenue|isa al.?kab/i, roads: /secondary|tertiary/, style: 'arch', share: 0.6, colour: '#f1f2ee' }],
    wall: { colour: '#e9e6dd', cap: '#d9d5c9', high: 2.1 }, // painted blocks round schools, clubs and gardens
    shades: [{ share: 0.55, colours: ['#e8dfc8', '#dfe2dc', '#c9d3cf'] }], bays: 0.8, seats: [{ at: [...BAY, [2360, 300, 420], [-760, -40, 300]] }],
    noPark: (r, side, x, z) => (x > 1480 && x < 2090 && z > 1540 && z < 1890) || Math.hypot(x + 345, z + 204) < 14 || Math.hypot(x + 363, z + 234) < 16, // the palace grounds; a tight bend and a narrow crossing on Road 4626
  },
  /** Palms in rows before a clipped hedge along the shore highways, thick shrubs and flowers in Bahrain Bay: street photos of 2019 to 2024. */
  green: [
    { where: 'median', at: MOSQUE, hedge: 0.45, high: 0.6, flowers: 0.35 }, { where: 'verge', at: MOSQUE, hedge: 0.6, high: 0.6, flowers: 0.2 }, // nothing tall between the highway and the Grand Mosque
    { where: 'median', trees: [['date', 1]], every: 9, hedge: 0.45, flowers: 0.35 },
    { where: 'verge', at: BAY, trees: [['date', 0.5], ['ficus2', 0.3], ['ball', 0.2]], mixed: true, every: 9, hedge: 0.75, high: 1, shrubs: 0.35, flowers: 0.15 },
    { where: 'verge', at: HARBOUR, trees: [['date', 1]], every: 10, hedge: 0.35, shrubs: 0.15 },
    { where: 'verge', at: [...EAST, ...OFFICES], roads: /motorway|trunk|primary|secondary/, trees: [['date', 1]], rows: 2, every: 9, hedge: 0.6, high: 1.3, shrubs: 0.2 },
    { where: 'verge', at: JUFFAIR, trees: [['date', 0.7], ['ficus2', 0.3]], mixed: true, every: 10, hedge: 0.35, shrubs: 0.2 },
    { where: 'open', at: [[95, -1351, 150], [440, -1225, 170]], trees: [['date', 0.4], ['ficus2', 0.35], ['ball', 0.25]], shrubs: 0.45, flowers: 0.15, every: 11, share: 0.55 },
  ],
  // Fuel stations as OpenStreetMap has them (amenity=fuel).
  shops: {
    quarters: [[40, 167, 1], [-140, 312, 1], [310, 245, 0.95], [-709, 668, 0.95], [1438, 890, 0.9], [1238, 223, 0.8], [789, -390, 0.75], [-659, 1169, 0.8], [-360, 1670, 0.55], [1887, 334, 0.5], [2030, 520, 0.9], [1138, -668, 0.15], [440, -1225, 0], [-260, -600, 0.1], [2436, 1892, 0.25], [1231, 2380, 0.6], [739, 2115, 0.3]],
    share: { trunk: 0.05, primary: 0.6, secondary: 0.8, tertiary: 0.78, residential: 0.36, unclassified: 0.45, living_street: 0.5, pedestrian: 0.8 },
    strip: inSouq, most: 90, none: [1448610358, 1469991369, ...CLASSES, ...ROOMS], hall: /bab al.?bahrain|wali al.?ahd|al.?khalifa ave|souq|shaikh abdulla|sheikh abdulla/i, sits: true,
    // A few boards in Gudaibiya carry a third line in Bengali.
    third: { at: (x, z) => (x - 1400) ** 2 + (z - 800) ** 2 < 420 * 420, words: { dekkeneh: 'মুদি দোকান', barber: 'সেলুন', tailor: 'দর্জি', phone: 'মোবাইল', snack: 'রেস্তোরাঁ', sweets: 'মিষ্টি' } },
    kinds: { // Souq and side streets: boards in two languages, roller shutters, goods out on the pavement
      express: { words: ['كافتيريا', 'Cafeteria', 'شاي كرك', 'Karak Tea', 'مقهى شعبي', 'Tea Stall'], old: 9, new: 3, front: 'hatch', goods: ['menu', 'crisps'], seat: 'coffee', awn: 0.5 },
      tailor: { words: ['خياط رجالي', 'Gents Tailoring', 'خياطة', 'Tailors', 'أقمشة وخياطة', 'Textiles & Tailoring'], old: 8, new: 1.5, sign: ['board', 'light'] },
      jewel: { words: ['ذهب ومجوهرات', 'Gold & Jewellery', 'مجوهرات', 'Jewellers', 'لؤلؤ طبيعي', 'Natural Pearls'], old: 7, new: 1.5, sign: ['light', 'letters', 'board'], bg: ['#1c1c22', '#5a1f28', '#c9b27a', '#174a3a'] },
      roastery: { words: ['بهارات', 'Spices', 'بهارات ومكسرات', 'Spices & Nuts', 'تمور', 'Dates'], old: 5, new: 1, sign: ['board', 'light'], goods: ['sacks', 'sacks'], front: 'open' },
      clothes: { words: ['ملابس جاهزة', 'Readymade Garments', 'عبايات', 'Abayas', 'أقمشة', 'Textiles'], old: 9, new: 5, sign: ['board', 'light', 'letters'], goods: ['rail', 'doll'], front: 'open' },
      phone: { words: ['هواتف وإكسسوارات', 'Mobile & Accessories', 'تصليح هواتف', 'Phone Repair'], old: 7, new: 2, bg: ['#1b2f86', '#1c5ad0', '#0f6a4a', '#2a2a34'] },
      beauty: { words: ['عطور', 'Perfumes', 'صالون نسائي', 'Ladies Salon', 'بخور وعود', 'Oud & Incense'], old: 4, new: 4 },
      snack: { words: ['مطعم', 'Restaurant', 'شاورما', 'Shawarma', 'مشويات', 'Grills'], old: 7, new: 3 },
      books: { words: ['قرطاسية', 'Stationery', 'تصوير مستندات', 'Photocopy'], old: 3, new: 1.5 },
      shut: { words: ['للإيجار', 'For Rent', '', '', ''], old: 3.5, new: 2.5 },
    },
    stations: [
    [-1285.1, 633, null, 0, 0, 0, "Bapco", "بابكو"],
    [1137.5, 2520.4, null, 0, 0, 0, "Adiliya petrol station", ""],
    [1452.8, 683.9, null, 0, 0, 0, "Gulf East Trading", ""],
    [-454.8, 1114.6, -1.893, 24.7, 17.5, 1, "Lulu Petrol Station", ""],
    [636.1, 773.6, -1.163, 36.1, 15.4, 1, "Yateem Filling Station", ""],
  ] },
  // Shopkeepers and customers from India, Pakistan and Bangladesh next to Bahrainis: shirts and long shirts at least as often as white robes.
  people: {
    looks: ['kandura', 'kandura', 'kandura_red', 'kandura_cap', 'kameez', 'kameez', 'kameez', 'white', 'white', 'white', 'long', 'long', 'long2', 'long2', 'tee', 'tee', 'tee2', 'tee2', 'denim', 'worker', 'worker2', 'suit', 'abaya', 'abaya', 'abaya', 'hijab', 'f_shirt', 'f_lady', 'f_tee', 'f_bob', 'f_pony'],
    men: ['white', 'kameez', 'long', 'kandura', 'tee', 'long2', 'kameez', 'tee2', 'denim', 'kandura_cap'], old: ['kandura_old', 'kameez', 'long2', 'kandura_cap', 'kandura_red'],
    usual: 0.6, busy: [[20, 150, 260, 1.5], [-150, 330, 210, 1.3], [280, 240, 230, 1.3], [1438, 890, 380, 1.05], [1238, 223, 300, 0.95], [-709, 668, 320, 0.9], [1138, -668, 380, 0.35], [2436, 1892, 450, 0.45], [739, 2115, 420, 0.2], [440, -1225, 400, 0.35]],
    high: /\b(souq|souk|bab al.?bahrain)\b/i,
  },
  // Taxis are white. Photos show two kinds of roof: orange-red (people carriers, 2025) and black and white chequers.
  traffic: {
    colours: [0xf2f2ee, 0xf2f2ee, 0xf2f2ee, 0xe9e9e6, 0xe4e2da, 0xb4b8bb, 0xb4b8bb, 0x8b9094, 0x5a5e63, 0x17191c, 0x1c2d4c, 0x7d1d22, 0xb9a98a], mix: [['sedan', 0.4], ['hatch', 0.53], ['suv', 0.78], ['taxi', 0.86], ['van', 1]], // many white minibuses
    taxi: { modern: true, liveries: [[0xeceeec, 0xe2512a], [0xeceeec, 0xe2512a], [0xeceeec, 0x15171a, 0xf4f4f0]], sign: ['#f1f1ec', '#15171a', 'TAXI'] },
  },
  // Where the big roads lead. A place beyond the map is the point where its road leaves it.
  signs: { boards: { far: [18, 98, 74], near: [18, 98, 74] }, places: [
    ["المحرق", "Muharraq", 1, 160, 1441, -1377],
    ["جسر الملك فهد", "King Fahd Causeway", 1, 120, -1103, 124],
    ["الرفاع", "Riffa", 1, 200, -1116, 1946],
    ["المنطقة الدبلوماسية", "Diplomatic Area", 0, 260, 1294, -1135],
    ["باب البحرين", "Bab Al Bahrain", 0, 220, 4, -2],
    ["الحورة", "Hoora", 0, 260, 1178, 371],
    ["الجفير", "Juffair", 0, 220, 2118, 2329],
  ] },
};
