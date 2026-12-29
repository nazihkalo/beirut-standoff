// The kinds of shop there are, how each one looks from across the street, and which are common where.
// front: glass, open (no window, you see in), hatch (a counter in the wall), half (roller half down), shut. room: which picture lies behind it (facadekit.js).
// goods: what stands on either side of the door (shops-goods.js). seat: who sits outside. awn: how often it has an awning. sign: board, light, paint, letters, stack.
// words: only the trade, as it is written over countless doors. old, new: how common in a crowded old quarter and in an expensive one.
const K = (o) => ({ front: 'glass', goods: [], sign: ['board'], awn: 0, ...o });
export const KINDS = {
  dekkeneh: K({ words: ['دكان', 'Mini Market', 'Épicerie', 'ميني ماركت', 'سمانة'], old: 9, new: 3, room: 'deli', front: 'open', bg: ['#a5281f', '#1d5a3a', '#d9a31c', '#17508a'], sign: ['light', 'board', 'paint', 'stack'], awn: 0.8, stripes: true, goods: ['fruit', 'fridge', 'crisps', 'water', 'gas'], seat: 'dekkeneh' }),
  veg: K({ words: ['خضار وفواكه', 'Fruits & Légumes', 'خضرجي'], old: 5, new: 2, room: 'deli', front: 'open', bg: ['#2e7a35', '#4b8a2c'], sign: ['board', 'paint', 'light'], awn: 0.9, stripes: true, goods: ['fruit', 'fruit', 'hang'] }),
  furn: K({ words: ['فرن مناقيش', 'Furn', 'مناقيش على الصاج', 'Manakish', 'فرن'], old: 5, new: 2, room: 'bake', front: 'open', bg: ['#c8641c', '#8a4a1e', '#b98a2c'], sign: ['board', 'stack', 'light'], goods: ['oven', 'flour'], seat: 'food' }),
  bakery: K({ words: ['مخبز', 'Boulangerie', 'Bakery'], old: 1, new: 4, room: 'bake', bg: ['#8a5a2a', '#ece4d2', '#6b3a24'], sign: ['letters', 'board'], awn: 0.8, goods: ['bread', 'plant'] }),
  express: K({ words: ['إكسبرس', 'Express Coffee', 'قهوة', 'Café Express'], old: 5, new: 3, room: 'cafe', front: 'hatch', bg: ['#8e1c1c', '#2a1a14', '#c23a1e'], sign: ['light', 'board'], awn: 0.4, goods: ['menu', 'crisps'], seat: 'coffee' }),
  cafe: K({ words: ['قهوة', 'Café', 'Coffee'], old: 1, new: 4, room: 'cafe', bg: ['#26343f', '#1f3f35', '#3a2a20'], sign: ['letters', 'board'], awn: 0.6, goods: ['menu', 'plant'], seat: 'cafe' }),
  nargileh: K({ words: ['مقهى', 'قهوة ونرجيلة', 'Café Trottoir'], old: 4, new: 1, room: 'rest', front: 'open', bg: ['#5a1f28', '#1f3f35', '#7a5a1c'], sign: ['light', 'paint', 'board'], awn: 0.8, goods: ['pipes', 'plant'], seat: 'nargileh' }),
  roastery: K({ words: ['محمصة', 'بن وبهارات', 'Roastery', 'مكسرات'], old: 3, new: 2, room: 'deli', bg: ['#4a2a18', '#7a4a1c', '#174a3a'], sign: ['stack', 'letters', 'light'], goods: ['sacks', 'sacks'] }),
  juice: K({ words: ['عصير', 'Fresh Juice', 'كوكتيل'], old: 2, new: 2, room: 'deli', front: 'hatch', bg: ['#e07a1a', '#6aa01e', '#d8b81c'], sign: ['light', 'board'], goods: ['hang', 'fruit'], seat: 'food' }),
  butcher: K({ words: ['ملحمة', 'Boucherie', 'لحوم طازجة'], old: 3, new: 1, room: 'tiles', front: 'open', bg: ['#a81e1e', '#ece8e0'], sign: ['light', 'board', 'paint'], awn: 0.5, stripes: true, goods: ['meat'] }),
  snack: K({ words: ['فلافل', 'شاورما', 'Snack', 'Sandwiches'], old: 5, new: 3, room: 'rest', front: 'hatch', bg: ['#c22a1c', '#d8a01c', '#1e6a3a'], sign: ['light', 'stack', 'board'], goods: ['spit', 'fridge'], seat: 'food' }),
  sweets: K({ words: ['حلويات عربية', 'Pâtisserie', 'حلويات'], old: 3, new: 3, room: 'bake', bg: ['#a8842c', '#f0e6cc', '#5a1f3a'], sign: ['letters', 'stack'], goods: ['trays'] }),
  barber: K({ words: ['حلاق', 'Coiffeur', 'صالون رجالي', 'Barber'], old: 5, new: 3, room: 'desk', bg: ['#1c1c22', '#e9e6df', '#17508a'], sign: ['board', 'paint', 'light'], goods: ['pole'] }),
  phone: K({ words: ['خليوي', 'Cellulaire', 'تلفونات وصيانة', 'Mobile Phones'], old: 5, new: 2, room: 'goods', bg: ['#1c5ad0', '#d01c6a', '#2a2a34'], sign: ['light'], goods: ['posters', 'posters'] }),
  tailor: K({ words: ['خياط', 'Couture', 'تصليح ملابس', 'Retouches'], old: 3, new: 1, room: 'rail', bg: ['#4e2a3a', '#cfc6b6', '#33492f'], sign: ['paint', 'board'], goods: ['doll', 'cloth'] }),
  tools: K({ words: ['خردوات', 'Quincaillerie', 'عدة صناعية', 'أدوات صحية'], old: 5, new: 1, room: 'goods', front: 'open', bg: ['#d8a01c', '#24505f', '#8a2a1c'], sign: ['board', 'paint', 'light'], goods: ['brooms', 'tins', 'basins'] }),
  plastics: K({ words: ['أدوات منزلية', 'Articles Ménagers', 'كل شي للبيت'], old: 4, new: 1, room: 'goods', front: 'open', bg: ['#17508a', '#c2401c'], sign: ['board', 'light'], awn: 0.5, goods: ['basins', 'brooms', 'basins'] }),
  garage: K({ words: ['كاراج', 'ميكانيك سيارات', 'Garage', 'حدادة وبويا'], old: 5, new: 1, room: 'empty', front: 'half', bg: ['#2a3a4a', '#7a2a1c', '#8a8a86'], sign: ['paint', 'paint', 'board'], goods: ['tyres', 'drums'] }),
  tyres: K({ words: ['إطارات', 'Pneus', 'دواليب وبنشرجي'], old: 3, new: 0.5, room: 'empty', front: 'half', bg: ['#d8b01c', '#1c3a6a'], sign: ['paint', 'board'], goods: ['tyres', 'tyres'] }),
  clothes: K({ words: ['ألبسة', 'Vêtements', 'نوفوتيه', 'Boutique'], old: 5, new: 6, room: 'rail', bg: ['#1c1c22', '#e9e6df', '#4e2a3a', '#2f3b52'], sign: ['letters', 'board', 'light'], goods: ['rail', 'doll'] }),
  shoes: K({ words: ['أحذية', 'Chaussures', 'Shoes'], old: 3, new: 2, room: 'bags', bg: ['#3a2a20', '#cfc6b6', '#8e1c1c'], sign: ['board', 'letters'], goods: ['basket'] }),
  books: K({ words: ['مكتبة', 'Librairie', 'قرطاسية', 'Papeterie'], old: 3, new: 3, room: 'books', bg: ['#24505f', '#33492f', '#7d3322'], sign: ['board', 'stack'], awn: 0.4, goods: ['papers', 'papers'] }),
  florist: K({ words: ['أزهار', 'Fleurs', 'زهور ونباتات'], old: 1, new: 3, room: 'deli', bg: ['#33492f', '#e8dfe4', '#7a2a5a'], sign: ['letters', 'board'], awn: 0.8, goods: ['flowers', 'flowers', 'plant'] }),
  exchange: K({ words: ['صيرفة', 'Exchange', 'صيرفة وتحويل'], old: 3, new: 2, room: 'desk', bg: ['#16324f', '#e4e2da', '#1d5a3a'], sign: ['light', 'board'], goods: ['rates'] }),
  laundry: K({ words: ['مصبغة', 'Pressing', 'Dry Clean', 'غسيل وكوي'], old: 3, new: 2, room: 'rail', bg: ['#1d6a8a', '#e6e6e2'], sign: ['light', 'board'], goods: ['cloth'] }),
  lamps: K({ words: ['أدوات كهربائية', 'Électricité', 'إنارة'], old: 3, new: 1, room: 'goods', bg: ['#26343f', '#d8a01c'], sign: ['light', 'board'], goods: ['bulbs', 'tins'] }),
  furniture: K({ words: ['مفروشات', 'Meubles', 'منجد'], old: 3, new: 2, room: 'wares', bg: ['#5f4632', '#cfc6b6'], sign: ['letters', 'paint'], goods: ['sofa'] }),
  optic: K({ words: ['نظارات', 'Optique'], old: 1, new: 2, room: 'bags', bg: ['#1d4467', '#e9e6df'], sign: ['light', 'letters'] }),
  jewel: K({ words: ['مجوهرات', 'Bijouterie', 'صائغ'], old: 2, new: 2, room: 'bags', bg: ['#1c1c22', '#5a1f28', '#c9b27a'], sign: ['letters', 'light'] }),
  beauty: K({ words: ['صالون نسائي', 'Institut de Beauté', 'عطورات'], old: 2, new: 3, room: 'wares', bg: ['#e8d4d8', '#1c1c22', '#8a5a7a'], sign: ['letters', 'board'], goods: ['plant'] }),
  shut: K({ words: ['للإيجار', 'À Louer', '', '', ''], old: 8, new: 6, room: 'empty', front: 'shut', bg: ['#8a8478', '#6f7a7a', '#9a7a5a', '#a89c86'], sign: ['faded'] }),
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

// How crowded and old a quarter is, 0 to 1, judged from street photos: [x, z, share].
const QUARTERS = [[0, 0, 0.1], [-2080, -20, 0.4], [-3000, 645, 0.3], [-1990, 1150, 0.15], [-1200, 1258, 0.65], [-450, 950, 0.85], [830, 90, 0.35], [1895, -190, 0.5], [1294, 924, 0.2], [1017, 2090, 0.35], [3143, 200, 0.95], [-925, 2370, 0.9], [-650, 2315, 0.9], [-1793, 5320, 1], [-200, 4800, 0.95], [2600, 3000, 0.7], [-1700, 2500, 0.8]];
export const crowded = (x, z) => { let s = 0, w = 0; for (const [a, b, v] of QUARTERS) { const k = 1 / (4e4 + (a - x) ** 2 + (b - z) ** 2) ** 1.5; s += v * k; w += k; } return s / w; };
const TRADES = Object.entries(KINDS).filter(([, k]) => k.words).map(([key, k]) => ({ key, ...k }));
export const DEKKENEH = TRADES.find((t) => t.key === 'dekkeneh');
/** An everyday trade for a spot: r is a random number, old how crowded the quarter is, main whether it is a shopping street, corner whether it is the last shop before a crossing. */
export function trade(r, old, main, corner) {
  const w = (t) => { let v = t.old * old + t.new * (1 - old); if (/garage|tyres|furniture/.test(t.key)) v *= main ? 0.4 : 1.8; if (t.key === 'shut') v *= main ? 0.7 : 1.6; if (t.key === 'dekkeneh') v *= corner ? 4 : main ? 0.8 : 1.5; if (/furn$|express/.test(t.key) && corner) v *= 1.8; if (/clothes|shoes|jewel|optic/.test(t.key) && !main) v *= 0.35; return v; };
  let s = r * TRADES.reduce((a, t) => a + w(t), 0); for (const t of TRADES) if ((s -= w(t)) <= 0) return t; return TRADES[0];
}
/** Bourj Hammoud also writes in Armenian: bread, coffee. */
export const ARMENIAN = { furn: 'Հաց', bakery: 'Հաց', cafe: 'Սուրճ', express: 'Սուրճ' };
export const armenian = (x, z) => Math.hypot(x - 3100, z - 150) < 650;
