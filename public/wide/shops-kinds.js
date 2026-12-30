// The kinds of shop there are, how each one looks from across the street, and which are common where.
// front: glass, open (no window, you see in), hatch (a counter in the wall), half (roller half down), shut. room: which picture lies behind it (facadekit.js).
// goods: what stands on either side of the door (shops-goods.js). seat: who sits outside. awn: how often it has an awning. sign: board, light, paint, letters, stack.
// What the city adds or changes in streets.shops.kinds: words (only the trade, as it is written over countless doors), old and new (how common in a crowded old quarter and in an expensive one).
import { here } from '../cities/here.js';
import { streets } from '../cities/gulf.js';

const K = (o) => ({ front: 'glass', goods: [], sign: ['board'], awn: 0, ...o });
const BASE = {
  dekkeneh: K({ room: 'deli', front: 'open', bg: ['#a5281f', '#1d5a3a', '#d9a31c', '#17508a'], sign: ['light', 'board', 'paint', 'stack'], awn: 0.8, stripes: true, goods: ['fruit', 'fridge', 'crisps', 'water', 'gas'], seat: 'dekkeneh' }),
  veg: K({ room: 'deli', front: 'open', bg: ['#2e7a35', '#4b8a2c'], sign: ['board', 'paint', 'light'], awn: 0.9, stripes: true, goods: ['fruit', 'fruit', 'hang'] }),
  furn: K({ room: 'bake', front: 'open', bg: ['#c8641c', '#8a4a1e', '#b98a2c'], sign: ['board', 'stack', 'light'], goods: ['oven', 'flour'], seat: 'food' }),
  bakery: K({ room: 'bake', bg: ['#8a5a2a', '#ece4d2', '#6b3a24'], sign: ['letters', 'board'], awn: 0.8, goods: ['bread', 'plant'] }),
  express: K({ room: 'cafe', front: 'hatch', bg: ['#8e1c1c', '#2a1a14', '#c23a1e'], sign: ['light', 'board'], awn: 0.4, goods: ['menu', 'crisps'], seat: 'coffee' }),
  cafe: K({ room: 'cafe', bg: ['#26343f', '#1f3f35', '#3a2a20'], sign: ['letters', 'board'], awn: 0.6, goods: ['menu', 'plant'], seat: 'cafe' }),
  nargileh: K({ room: 'rest', front: 'open', bg: ['#5a1f28', '#1f3f35', '#7a5a1c'], sign: ['light', 'paint', 'board'], awn: 0.8, goods: ['pipes', 'plant'], seat: 'nargileh' }),
  roastery: K({ room: 'deli', bg: ['#4a2a18', '#7a4a1c', '#174a3a'], sign: ['stack', 'letters', 'light'], goods: ['sacks', 'sacks'] }),
  juice: K({ room: 'deli', front: 'hatch', bg: ['#e07a1a', '#6aa01e', '#d8b81c'], sign: ['light', 'board'], goods: ['hang', 'fruit'], seat: 'food' }),
  butcher: K({ room: 'tiles', front: 'open', bg: ['#a81e1e', '#ece8e0'], sign: ['light', 'board', 'paint'], awn: 0.5, stripes: true, goods: ['meat'] }),
  snack: K({ room: 'rest', front: 'hatch', bg: ['#c22a1c', '#d8a01c', '#1e6a3a'], sign: ['light', 'stack', 'board'], goods: ['spit', 'fridge'], seat: 'food' }),
  sweets: K({ room: 'bake', bg: ['#a8842c', '#f0e6cc', '#5a1f3a'], sign: ['letters', 'stack'], goods: ['trays'] }),
  barber: K({ room: 'desk', bg: ['#1c1c22', '#e9e6df', '#17508a'], sign: ['board', 'paint', 'light'], goods: ['pole'] }),
  phone: K({ room: 'goods', bg: ['#1c5ad0', '#d01c6a', '#2a2a34'], sign: ['light'], goods: ['posters', 'posters'] }),
  tailor: K({ room: 'rail', bg: ['#4e2a3a', '#cfc6b6', '#33492f'], sign: ['paint', 'board'], goods: ['doll', 'cloth'] }),
  tools: K({ room: 'goods', front: 'open', bg: ['#d8a01c', '#24505f', '#8a2a1c'], sign: ['board', 'paint', 'light'], goods: ['brooms', 'tins', 'basins'] }),
  plastics: K({ room: 'goods', front: 'open', bg: ['#17508a', '#c2401c'], sign: ['board', 'light'], awn: 0.5, goods: ['basins', 'brooms', 'basins'] }),
  garage: K({ room: 'empty', front: 'half', bg: ['#2a3a4a', '#7a2a1c', '#8a8a86'], sign: ['paint', 'paint', 'board'], goods: ['tyres', 'drums'] }),
  tyres: K({ room: 'empty', front: 'half', bg: ['#d8b01c', '#1c3a6a'], sign: ['paint', 'board'], goods: ['tyres', 'tyres'] }),
  clothes: K({ room: 'rail', bg: ['#1c1c22', '#e9e6df', '#4e2a3a', '#2f3b52'], sign: ['letters', 'board', 'light'], goods: ['rail', 'doll'] }),
  shoes: K({ room: 'bags', bg: ['#3a2a20', '#cfc6b6', '#8e1c1c'], sign: ['board', 'letters'], goods: ['basket'] }),
  books: K({ room: 'books', bg: ['#24505f', '#33492f', '#7d3322'], sign: ['board', 'stack'], awn: 0.4, goods: ['papers', 'papers'] }),
  florist: K({ room: 'deli', bg: ['#33492f', '#e8dfe4', '#7a2a5a'], sign: ['letters', 'board'], awn: 0.8, goods: ['flowers', 'flowers', 'plant'] }),
  exchange: K({ room: 'desk', bg: ['#16324f', '#e4e2da', '#1d5a3a'], sign: ['light', 'board'], goods: ['rates'] }),
  laundry: K({ room: 'rail', bg: ['#1d6a8a', '#e6e6e2'], sign: ['light', 'board'], goods: ['cloth'] }),
  lamps: K({ room: 'goods', bg: ['#26343f', '#d8a01c'], sign: ['light', 'board'], goods: ['bulbs', 'tins'] }),
  furniture: K({ room: 'wares', bg: ['#5f4632', '#cfc6b6'], sign: ['letters', 'paint'], goods: ['sofa'] }),
  optic: K({ room: 'bags', bg: ['#1d4467', '#e9e6df'], sign: ['light', 'letters'] }),
  jewel: K({ room: 'bags', bg: ['#1c1c22', '#5a1f28', '#c9b27a'], sign: ['letters', 'light'] }),
  beauty: K({ room: 'wares', bg: ['#e8d4d8', '#1c1c22', '#8a5a7a'], sign: ['letters', 'board'], goods: ['plant'] }),
  shut: K({ room: 'empty', front: 'shut', bg: ['#8a8478', '#6f7a7a', '#9a7a5a', '#a89c86'], sign: ['faded'] }),
  // only for shops that are on the map by name
  market: K({ room: 'deli', bg: ['#1d5a3a', '#a5281f', '#24505f'], sign: ['light', 'board'], awn: 0.3, goods: ['fruit', 'water'] }),
  store: K({ room: 'deli', bg: ['#24505f', '#5a1f28', '#33492f'], sign: ['board', 'letters'], goods: ['water', 'plant'] }),
  rest: K({ room: 'rest', bg: ['#6f2a22', '#1f3f35', '#26343f', '#ece4d2'], sign: ['letters', 'board'], awn: 0.45, goods: ['menu', 'plant'], seat: 'cafe' }),
};
const NAMED = [[/hairdresser/, 'barber'], [/greengrocer|farmers/, 'veg'], [/convenience/, 'dekkeneh'], [/supermarket/, 'market'], [/non_alcoholic/, 'cafe'], [/spices|nuts/, 'roastery'], [/food_and_beverage|deli$|beverages|wine|alcohol|seafood/, 'store'], [/butcher/, 'butcher'], [/pastry|confection|chocolate/, 'sweets'], [/bakery/, 'bakery'], [/juice|ice_cream|non_alc/, 'juice'], [/fast_food/, 'snack'], [/cafe|coffee|tea_/, 'cafe'], [/restaurant|casual|bar$|pub|lounge|food_and_drink/, 'rest'],
  [/book|station|office_supply/, 'books'], [/florist|flowers|garden_centre/, 'florist'], [/shoes/, 'shoes'], [/optic/, 'optic'], [/jewel|watches/, 'jewel'], [/beauty|cosmetic|perfum/, 'beauty'], [/tailor|fabric/, 'tailor'], [/cloth|fashion/, 'clothes'], [/mobile|telecom/, 'phone'], [/hardware|doityour/, 'tools'], [/houseware|variety|general/, 'plastics'], [/tyre/, 'tyres'], [/car_repair|motorcycle/, 'garage'], [/laundry|dry_clean/, 'laundry'], [/bureau_de/, 'exchange'], [/electrical$/, 'lamps'], [/furniture/, 'furniture']];
/** Some names say more than the map's type, as in "Furn Kazzi": the list calls a fashion house a warehouse and a corner store "food and beverage". */
const SAYS = [[/^shop/, /fashion|clothing|ألبسة/i, 'clothes'], [/^shop|food_and_drink/, /butcher|boucherie|ملحمة/i, 'butcher'], [/^shop/, /(super|hyper)\s?market|سوبر\s?ماركت/i, 'market'], [/food_and_bev|conven|market|shopping|discount|warehouse/, /mini\s?market|\bmarket$|\bmart\b|[ée]picerie|grocer|ماركت|سمانة|دكان/i, 'dekkeneh'], [/beauty|cosmetic/, /\bfor men\b|barber|رجالي/i, 'barber']];
const said = (f) => SAYS.find(([kind, re]) => kind.test(f.kind + '/' + f.type) && re.test(f.name))?.[2];
export const kindOf = (f) => f.trade || said(f) || (f.kind === 'food' && /\bf[ou]u?rn\b|manak|man.?ou?sh|فرن|مناقيش/i.test(f.name) ? 'furn' : f.kind === 'food' && /falafel|shawarma|فلافل|شاورما/i.test(f.name) ? 'snack' : /roastery|محمصة/i.test(f.name) ? 'roastery' : f.kind === 'style' && /jewel|bijou|joailler|مجوهرات/i.test(f.name) ? 'jewel' : f.kind === 'style' && /opti(c|que)|بصريات|نظارات/i.test(f.name) ? 'optic' : NAMED.find(([re]) => re.test(f.type || ''))?.[1] || '');

/** How crowded and old a quarter is, 0 to 1: the city's streets.shops.quarters, [x, z, share], blended by distance. */
export const crowded = (x, z) => { const { quarters, crowded: v0 } = streets().shops; if (!quarters.length) return v0; let s = 0, w = 0; for (const [a, b, v] of quarters) { const k = 1 / (4e4 + (a - x) ** 2 + (b - z) ** 2) ** 1.5; s += v * k; w += k; } return s / w; };
let of = null, all = null, list = null;
/** The kinds of shop of this city. `trades()` are those with words of their own, which may stand anywhere. */
export function kinds() { if (of !== here.place || !all) { of = here.place; const more = streets().shops.kinds; all = {}; for (const k of new Set([...Object.keys(BASE), ...Object.keys(more)])) all[k] = K({ ...BASE[k], ...more[k] }); list = Object.entries(all).filter(([, k]) => k.words?.length).map(([key, k]) => ({ key, ...k })); } return all; }
export const trades = () => (kinds(), list), corner = () => trades().find((t) => t.key === 'dekkeneh');
/** An everyday trade for a spot: r is a random number, old how crowded the quarter is, main whether it is a shopping street, corner whether it is the last shop before a crossing. */
export function trade(r, old, main, corner) {
  const TRADES = trades();
  const w = (t) => { let v = t.old * old + t.new * (1 - old); if (/garage|tyres|furniture/.test(t.key)) v *= main ? 0.4 : 1.8; if (t.key === 'shut') v *= main ? 0.7 : 1.6; if (t.key === 'dekkeneh') v *= corner ? 4 : main ? 0.8 : 1.5; if (/furn$|express/.test(t.key) && corner) v *= 1.8; if (/clothes|shoes|jewel|optic/.test(t.key) && !main) v *= 0.35; return v; };
  let s = r * TRADES.reduce((a, t) => a + w(t), 0); for (const t of TRADES) if ((s -= w(t)) <= 0) return t; return TRADES[0];
}
