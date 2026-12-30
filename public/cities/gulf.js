// What a city of the Gulf looks like when its own module says nothing: facades, streets and shore. Every field is explained in README.md.
// The layers read these through look(), streets() and shore(): the city's own part laid over the defaults here. A part with `whole: true` (Beirut) stands alone.
// Read them inside functions, never at the top of a file: no city has been chosen yet when a file is first read.
import { here } from './here.js';
import { streets as beirutStreets } from './beirut/streets.js';
import { shore as beirutShore } from './beirut/shore.js';

/** Lays `own` over `base`: plain objects field by field, `deep` levels down; everything else is replaced. */
const plain = (v) => !!v && Object.getPrototypeOf(v) === Object.prototype;
function over(base, own, deep) { const out = { ...base }; for (const k in own) out[k] = own[k] !== undefined && deep && plain(base[k]) && plain(own[k]) ? over(base[k], own[k], deep - 1) : own[k]; return out; }

// ---------- look ----------
/**
 * Kinds of houses beside those of facades.js, drawn by public/wide/buildings-gulf.js. Metres. `high` and `area`: which houses may get it at all. `far`: glass, white or painted, for the view from far away.
 * `tinted`: cols are colours of the glass, else of the wall (used where a district has no `paint`).
 */
const STYLES = {
  'gulf-glass': { bay: 4.2, floor: 3.9, ground: 7, high: [30, 1e4], area: [250, 1e9], far: 'glass', tinted: true, wear: 0, cols: ['#7fa0b4', '#6d8fa8', '#8fb0b4', '#5f7f94', '#9aa9b0', '#7c9c98', '#a4b4bc'], faces: ['gfGrid', 'gfFine', 'gfPlain', 'gfLine'], frame: '#c5cacc', crown: ['screen', 'step', 'mast', 'plain', 'fins'], plant: 28, light: 90, shops: 'modern-glass' },
  'gulf-band': { bay: 4, floor: 3.7, ground: 6, high: [18, 160], area: [250, 1e9], far: 'white', wear: 0.12, cols: ['#e3e0d8', '#d8d2c4', '#cfd0cc', '#dcd3bf', '#c9c2b4'], faces: ['ribbon', 'bands', 'modBig', 'gfPunch'], crown: ['screen', 'plain', 'step'], plant: 24, light: 90, shops: 'modern-glass' },
  'gulf-beige': { bay: 3.7, floor: 3.25, ground: 4.6, high: [11, 110], area: [120, 1e9], far: 'painted', wear: 0.3, cols: ['#d9c8a8', '#cdb894', '#e2d6bf', '#c8b497', '#d6bfa0', '#e6ddcc'], faces: ['gfPunch', 'gfBalc', 'modWin'], second: 'gfBalc', crown: ['plain', 'plain', 'step'], light: 90, ac: 0.03, shops: 'modern-white' },
  'gulf-concrete': { bay: 3.9, floor: 3.3, ground: 4.4, high: [8, 60], area: [120, 1e9], far: 'painted', wear: 0.7, cols: ['#cfc4ae', '#c2b8a4', '#d8cdb6', '#b9ae9a', '#d3c5a5', '#c9c2b6'], faces: ['gfDeep', 'gfArch', 'finWin', 'gfPunch', 'flatWin'], fins: 0.4, arcade: 0.4, crown: ['plain'], ac: 0.22, shops: 'concrete-balconies' },
  'gulf-sand': { bay: 4, floor: 3.4, ground: 3.5, high: [0, 14], area: [0, 1400], far: 'painted', wear: 0.6, cols: ['#d8c39c', '#cdb58c', '#e0d0b0', '#c9ae86', '#e4dac6', '#d5c4aa'], faces: ['gfSmall'], low: true, crown: ['wall'], ac: 0.4 },
  'gulf-villa': { bay: 4.2, floor: 3.6, ground: 4, high: [5, 14], area: [160, 1400], far: 'white', wear: 0.25, cols: ['#ece6da', '#e4dac6', '#ddd0b6', '#f0ece4', '#d8ccb8'], faces: ['gfPunch', 'gfSmall', 'modBig'], low: true, crown: ['wall'], ac: 0.05 },
  'gulf-wind': { bay: 4, floor: 3.6, ground: 3.6, high: [0, 14], area: [60, 1400], far: 'painted', wear: 0.5, cols: ['#d2b88e', '#c9ac80', '#dcc7a2'], faces: ['gfScreen', 'gfSmall'], low: true, wind: 0.8, crown: ['wall'], ac: 0.1 },
  'gulf-shed': { bay: 6, floor: 6, ground: 6, high: [0, 16], area: [900, 1e9], far: 'white', wear: 0.4, cols: ['#d8d8d2', '#c9ccca', '#dcd2bd'], faces: ['panel'], low: true, crown: ['plain'], shops: 'modern-white' },
};
export const LOOK = {
  districts: { all: { at: [[0, 0]], mix: { 'gulf-glass': 0.3, 'gulf-band': 0.22, 'gulf-beige': 0.42, 'gulf-concrete': 0.35, 'gulf-sand': 0.5, 'gulf-villa': 0.25, 'gulf-shed': 0.4 }, ac: 1 } },
  styles: STYLES,
  else: [[14, 'gulf-sand'], [60, 'gulf-beige'], [1e4, 'gulf-glass']], // when nothing in the mix fits the size
  houses: {}, layers: {}, special: {}, old: ['#d8c39c'], bareSides: false,
  stone: ['#e6dcc6', '#ddd0b4', '#ece6da'], // places of worship
  roof: ['#c9c2b3', '#b9b2a4', '#d6d0c4'],
  far: { land: '#b9a888' },
};

// ---------- streets ----------
export const STREETS = {
  // Kinds of paving in `laid`, ten draws for poor, ordinary and good streets: 0 cement squares, 1 plain tiles, 2 interlocking blocks, 3 chequers, 4 limestone, 5 basalt, 6 bare cement.
  ground: {
    laid: [[2, 2, 6, 2, 0, 2, 2, 6, 2, 2], [2, 2, 2, 2, 1, 2, 2, 2, 0, 2], [2, 4, 1, 2, 4, 1, 2, 4, 2, 1]], poor: null, good: null,
    age: [[0, 5], [2, 9], [5, 14]], painted: [[0.75, 0.9, 0.9], [0.35, 0.45]], patched: 0.15, relaid: 0.06, broken: 0.15, puddles: false,
    asphalt: [0.075, 0.19], asphaltTint: [0.98, 1, 1.01], dust: [0.36, 0.3, 0.215], earth: [1.9, 1.62, 1.2], sand: [0.62, 0.49, 0.33], desert: 1, yards: 8, yard: [1.5, 1.42, 1.26], // so many metres round a house are paved, tinted like this
    blocks: [[0.27, 0.135, 0.095], [0.42, 0.34, 0.22], [0.34, 0.325, 0.295]],
    kerb: { stone: [0.46, 0.44, 0.39], paint: [[[0.05, 0.05, 0.05], [0.6, 0.59, 0.55]], [[0.05, 0.05, 0.05], [0.62, 0.44, 0.05]], [[0.4, 0.04, 0.03], [0.6, 0.59, 0.55]]], worn: 0.35, piece: 1 },
    track: null,
  },
  marks: { white: [0.7, 0.69, 0.65], middle: [0.7, 0.5, 0.08], edge: [0.7, 0.5, 0.08], bump: [0.6, 0.42, 0.06], bumps: 0.35, bare: [0.05, 0.35], lanesFrom: 7 },
  stuff: {
    wires: false, wired: [], generators: false, rubbish: false, saved: false, cartons: false, bins: 0.8, lorries: 0.3, untidy: 0.2, dusty: 0.12, noBlocks: 1, planted: 0.7, lampTall: 1.3, guards: false,
    neat: [], still: [], scrub: [], fast: () => false,
    // Kinds: date, palm (untrimmed), fan (Washingtonia), ficus, ficus2, olive. [name, share].
    trees: { sea: [['date', 0.8], ['fan', 0.2]], median: [['date', 0.75], ['fan', 0.1], ['ficus', 0.15]], main: [['date', 0.55], ['ficus', 0.3], ['fan', 0.15]], street: [['ficus', 0.55], ['ficus2', 0.25], ['date', 0.2]], row: [['date', 0.7], ['ficus', 0.3]], park: [['date', 0.4], ['ficus', 0.3], ['ficus2', 0.2], ['fan', 0.1]], yard: [['date', 0.6], ['ficus', 0.3], ['olive', 0.1]] },
    flowers: { share: 0.4, colours: [[4.4, 0.6, 2.6], [4.2, 0.5, 0.5], [3.8, 3.6, 3.4], [4.6, 0.5, 4.2]] },
    parked: [0.32, 0.42, 0.88, 0.97, 1.01], // up to these draws: saloon, hatchback, SUV, van, motorcycle
    paint: [0xf2f3f1, 0xf2f3f1, 0xf2f3f1, 0xe9eae8, 0xe9eae8, 0xe4e2da, 0xb4b8ba, 0xa9adb0, 0x8b9094, 0x14161a, 0x14161a, 0x1c1f24, 0x4a4e53, 0x5d6266, 0x24324f, 0x6d1d1f, 0xb3a486], oldPaint: [0xe6dfcd],
    // Invented adverts, eight: two colours of the ground, Arabic, Latin, ink, picture (cedar, sun, cup, wave, moon, leaf).
    adverts: [['#0f5f73', '#0a2c3d', 'نسيم البحر', 'SEA BREEZE COOLERS', '#f0f4f2', 'wave'], ['#f4c430', '#ec8a22', 'عصير طازج', 'FRESH JUICE, ALL DAY', '#7a1f12', 'sun'], ['#e8e2d0', '#cdbb96', 'قهوة عربية', 'ARABIC COFFEE', '#5a2f1c', 'cup'], ['#123a63', '#2f86b5', 'رحلات بحرية', 'BOAT TRIPS', '#ffffff', 'wave'],
      ['#4a1f55', '#a14b7b', 'ليالي الصيف', 'SUMMER NIGHTS', '#ffe2c4', 'moon'], ['#dfeadf', '#86b89c', 'تمور فاخرة', 'FINE DATES', '#1f5a45', 'leaf'], ['#f2f2ee', '#c9d6dd', 'نوم هادئ', 'QUIET SLEEP MATTRESSES', '#24476b', 'moon'], ['#0f7a5c', '#07493b', 'حدائق المدينة', 'CITY GARDENS', '#e9f3d8', 'leaf']],
  },
  // What is written over the doors of shops without a name on the map, and how common each kind is: `old` in a crowded old quarter, `new` in an expensive one.
  shops: {
    quarters: [], crowded: 0.4, bank: 'بنك', sits: false, hall: null, canopy: null, strip: null, third: null, stations: [], bands: [['#1f7a48', '#f6f2e8'], ['#1d4f8f', '#f6f2e8'], ['#b3262b', '#f6f2e8']],
    share: { trunk: 0.05, primary: 0.4, secondary: 0.5, tertiary: 0.5, residential: 0.16, unclassified: 0.25, living_street: 0.16 },
    kinds: {
      dekkeneh: { words: ['بقالة', 'Grocery', 'Mini Mart', 'بقالة'], old: 8, new: 3, goods: ['water', 'crisps', 'fridge'], seat: null, awn: 0.15 },
      veg: { words: ['خضار وفواكه', 'Fruits & Vegetables'], old: 3, new: 1 },
      furn: { words: ['مخبز', 'Bakery', 'خبز تنور'], old: 3, new: 1, seat: null },
      bakery: { words: ['مخبز', 'Bakery'], old: 1, new: 3 },
      express: { words: ['كافتيريا', 'Cafeteria', 'شاي كرك', 'Karak Tea'], old: 7, new: 3, goods: ['menu'] },
      cafe: { words: ['مقهى', 'Café', 'Coffee', 'قهوة'], old: 1, new: 5 },
      nargileh: { words: ['مقهى', 'Coffee Shop'], old: 1.5, new: 0.6, awn: 0.4 },
      roastery: { words: ['بهارات ومكسرات', 'Spices & Nuts', 'بهارات'], old: 2.5, new: 1 },
      juice: { words: ['عصائر', 'Fresh Juice'], old: 3, new: 2 },
      butcher: { words: ['ملحمة', 'Butchery'], old: 1.5, new: 0.4 },
      snack: { words: ['شاورما', 'مطعم', 'Restaurant', 'Shawarma'], old: 6, new: 3 },
      sweets: { words: ['حلويات', 'Sweets'], old: 2, new: 2 },
      barber: { words: ['صالون رجالي', 'Gents Salon', 'حلاق', 'Barber'], old: 6, new: 3, goods: [] },
      phone: { words: ['هواتف متحركة', 'Mobile Phones'], old: 6, new: 2, goods: [] },
      tailor: { words: ['خياط', 'Tailoring', 'خياطة', 'Tailors'], old: 6, new: 1.5 },
      tools: { words: ['أدوات بناء', 'Building Materials', 'Hardware', 'أدوات صحية'], old: 4, new: 0.4 },
      plastics: { words: ['أدوات منزلية', 'Household Goods'], old: 3, new: 0.6 },
      garage: { words: ['كراج', 'Auto Repair', 'تصليح سيارات'], old: 1.5, new: 0.2 },
      tyres: { words: ['إطارات', 'Tyres'], old: 1, new: 0.1 },
      clothes: { words: ['ملابس', 'Fashion', 'عبايات', 'Abayas', 'أقمشة', 'Textiles'], old: 7, new: 5 },
      shoes: { words: ['أحذية', 'Shoes'], old: 2, new: 1.5 },
      books: { words: ['قرطاسية', 'Stationery', 'مكتبة'], old: 2, new: 1.5 },
      florist: { words: ['زهور', 'Flowers'], old: 0.7, new: 2.5 },
      exchange: { words: ['صرافة', 'Exchange'], old: 4, new: 2 },
      laundry: { words: ['مصبغة', 'Laundry'], old: 5, new: 3 },
      lamps: { words: ['أدوات كهربائية', 'Electricals'], old: 3, new: 0.5 },
      furniture: { words: ['أثاث', 'Furniture'], old: 2, new: 1 },
      optic: { words: ['نظارات', 'Opticals'], old: 1.5, new: 1.5 },
      jewel: { words: ['ذهب ومجوهرات', 'Gold & Jewellery'], old: 3, new: 1.5 },
      beauty: { words: ['صالون نسائي', 'Ladies Salon', 'عطور', 'Perfumes'], old: 3, new: 4 },
      shut: { words: ['للإيجار', 'To Let', '', '', ''], old: 2.5, new: 2.5 },
    },
  },
  // Clothes: names from public/people.js. In `looks` a name stands several times when many wear it. kandura (white robe, ghutra and cord), kandura_red (red checked), kandura_old, kandura_cap, kameez (long shirt), worker, worker2, abaya, hijab and western clothes.
  people: {
    looks: ['kandura', 'kandura', 'kandura', 'kandura_cap', 'kameez', 'kameez', 'worker', 'worker2', 'white', 'white', 'suit', 'tee', 'tee2', 'long', 'long2', 'denim', 'abaya', 'abaya', 'abaya', 'hijab', 'hijab', 'f_shirt', 'f_lady', 'f_tee', 'f_bob', 'f_pony'], alike: /^(kandura|abaya|kameez|worker)/, bag: null, outfits: {},
    men: ['kandura', 'white', 'tee', 'kameez', 'long', 'kandura_cap', 'suit', 'tee2', 'denim'], old: ['kandura_old', 'kandura', 'long2', 'kameez', 'kandura_cap'], women: ['abaya', 'hijab', 'f_shirt', 'abaya', 'f_lady', 'f_bob'],
    seated: { coffee: { women: 0.05, game: 0 }, cafe: { women: 0.4, game: 0 }, food: { women: 0.2 }, nargileh: { women: 0.08, game: 0.15 } },
    shoreMen: ['kandura', 'tee', 'white', 'kameez', 'long', 'tee2', 'denim', 'kandura_old'], shoreWomen: ['abaya', 'hijab', 'f_tee', 'f_shirt', 'f_bob', 'abaya'], cart: false,
    bumped: ['Easy, my friend', 'Careful, please', 'Mind the tea!', 'Watch the table'],
    middle: 0, usual: 0.6, busy: [], shores: /corniche|promenade|waterfront|seafront|beach (road|walk)/i, high: /\b(souq|souk|bazaar)\b/i,
  },
  // Moving cars. mix: up to these draws (saloon, hatchback, SUV, taxi, van). A taxi's livery is [body] or [body, roof]; sign: ground, letters, words.
  traffic: {
    colours: [0xf2f2ee, 0xf2f2ee, 0xf2f2ee, 0xe9e9e6, 0xe9e9e6, 0xb4b8bb, 0xb4b8bb, 0x5a5e63, 0x17191c, 0x17191c, 0x1c2d4c, 0x5c1220, 0xb9a98a], mix: [['sedan', 0.3], ['hatch', 0.38], ['suv', 0.76], ['taxi', 0.9], ['van', 1]],
    taxi: { modern: true, liveries: [[0xd9cba8, 0xa81f1c], [0xd9cba8, 0xa81f1c], [0xd9cba8, 0x1f4f94], [0xd9cba8, 0x1f7a48], [0xd9cba8, 0xd8a01c]], sign: ['#f2c318', '#111', 'TAXI'] },
    plate: { bg: '#e6e5df', strip: null },
  },
  signs: {
    plates: { on: 'post', bg: [24, 78, 142], edge: [232, 234, 230], ink: '#ffffff', post: [150, 154, 156], size: [0.6, 0.17], sector: '#' },
    boards: { far: [22, 100, 78], near: [26, 84, 158], edge: [232, 234, 230], ink: '#ffffff', steel: [158, 162, 164] }, places: [],
  },
};

// ---------- shore ----------
export const SHORE = {
  islets: true, beaches: [], edges: [], edge: 'quay', promenade: 7,
  water: { deep: '#0e4a5c', shallow: [0.07, 0.29, 0.28], sandy: [0.24, 0.45, 0.39], clear: [18, 38], pool: '#2f7a78', waves: 0.15, surf: 0.55, middle: [0, 0] },
  rock: ['#b9ad97', '#c4b8a1', '#aa9f8b', '#beb39d'], boulder: '#b5aa95',
  rail: { style: 'bars', colour: '#dfe3e2', foot: ['#cfc6b4', '#d6cdbb'], piers: 12, inset: 0.6, armour: false },
  corniche: null, boats: { piers: [['motor', 0.35], ['yacht', 0.75]], quays: [], at: [], open: [], ships: [] },
};

const BASE = { look: [LOOK, 2, ['districts']], streets: [STREETS, 2, []], shore: [SHORE, 2, []] }; let at = null, got = {};
function part(name) {
  if (at !== here.place) { at = here.place; got = {}; } // nobody has entered a city: the small maps of the standoff and the unit tests, which all mean Beirut
  if (got[name]) return got[name]; const own = here.loaded || name === 'look' ? here.place[name] : name === 'streets' ? beirutStreets : beirutShore, [base, deep, instead] = BASE[name]; if (own.whole) return (got[name] = own);
  const all = over(base, own, deep); for (const k of instead) if (own[k]) all[k] = own[k]; if (name === 'look') { all.houses = { ...own.houses }; for (const k in all.styles) if (all.styles[k].like) all.styles[k] = { ...all.styles[all.styles[k].like], ...all.styles[k] }; } return (got[name] = all);
}
export const look = () => part('look'), streets = () => part('streets'), shore = () => part('shore');
