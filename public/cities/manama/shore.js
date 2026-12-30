// Sea and waterfront of Manama: see 'shore, field by field' in ../README.md. Metres from Bab Al Bahrain, +x east, +z south.
// The water is shallow over pale sand, so it is turquoise nearly everywhere and only the dredged channels are darker. The parts people walk along are quays with a railing;
// land that was filled up and still waits for its buildings ends in heaped boulders. OpenStreetMap has the boulders of the King Faisal Corniche as breakwaters, those come by themselves.
const EMPTY = [ // boxes of made land without a promenade
  ['armour', -440, -340, -1075, -960], // the bare point of Bahrain Bay
  ['armour', 5, 155, -835, -700], // the little island between the Financial Harbour and the bay
  ['armour', -660, -555, -840, -330], // the outer side of the Financial Harbour, open to the channel
  ['armour', 2470, 2790, -785, -470], ['armour', 2525, 2640, -470, -130], // the empty plot south of the museum's lagoon and the arm round the marina
  ['armour', 2440, 2790, -130, 240], // the moles of the marina
  ['armour', 2470, 2790, 640, 1420], // the empty land off Juffair
  ['armour', 1250, 2790, -1560, -1405], // the foot of the causeways to Muharraq
];
export const shore = {
  water: { deep: '#14636d', shallow: [0.115, 0.40, 0.37], sandy: [0.30, 0.52, 0.45], clear: [22, 42], pool: '#2f8a86', waves: 0.11, surf: 0.35, mirror: 0.45, dim: 0.6, beyond: { n: 'sea', e: 'sea', s: 'land', w: 'land' }, middle: [500, 500] },
  beaches: [[452, 668, -1440, -1296], [2436, 2500, 530, 602]], // the hotel's beach in Bahrain Bay, the resort's on the east side
  edges: EMPTY, edge: 'quay', promenade: 7,
  rock: ['#b8ab92', '#c2b59c', '#a99c84', '#bdb097'], boulder: '#b7a98f',
  rail: { style: 'tubes', colour: '#e4e7e6', foot: ['#d0c7b5', '#d8cfbd'], piers: 14, inset: 0.7, armour: false,
    // Bridges open the railing by themselves, except these six ends of the double bridges of Road 4607 and Road 4609 in the north.
    skip: [[258, 278, -1713, -1697], [279, 299, -1746, -1730], [1045, 1054, -1775, -1765], [951, 960, -1823, -1812], [965, 974, -1842, -1832], [1031, 1039, -1756, -1746]] },
  boats: {
    piers: [['motor', 0.3], ['yacht', 0.35]], // most berths are small boats or empty: the jetties of the marina lie closer together than two yachts are long
    // Wooden dhows and fishing boats, along the jetties between the corniche and the Financial Harbour and beside the museum, from where boats cross to Muharraq.
    quays: [['dhow', 26, -680, -540, -330, -170, 1], ['fishing', 11, -560, -440, -210, -90, 1], ['fishing', 14, 2230, 2330, -640, -545, 1]],
    at: [['dhow', 2520, -905, 0.7, 1], ['dhow', -905, -330, 0.35, 1.05], ['fishing', -760, -290, 1.2, 1], ['abra', 2480, -800, -0.6, 1]],
    open: [['fishing', 9, -700, -480, -1430, -350], ['fishing', 9, 2600, 3600, -300, 1500], ['motor', 6, 150, 900, -1250, -900], ['dhow', 5, 2750, 4200, -1300, 1800]],
    ships: [['box', 6200, -2600, 0.4, 0.9], ['bulk', 7000, 1500, 0.2, 0.9]],
  },
};
