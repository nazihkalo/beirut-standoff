// The lake at Burj Khalifa and Dubai Canal: see 'shore, field by field' in ../README.md. There is no open sea inside the map.
// Both have the same edge in photos: a stone kerb and a dark grey railing of upright bars with a stouter post now and then, no stone piers.
const LAKE = (x, z) => x < 320 && z < 1700; // the fountain's boardwalk is mapped as a pier, but nobody ties a yacht to it

export const shore = {
  edge: 'quay', promenade: 8,
  // Bright blue-green over a pale floor. The lake never gets deeper than its colour, so the shallow shade reaches far out.
  water: { deep: '#114b4e', shallow: [0.022, 0.165, 0.16], clear: [30, 60], pool: '#23696e', waves: 0.05, surf: 0.05,
    // Dubai Canal and its bays are deeper: a dark grey-green in photos.
    others: [{ box: [700, 1440, 1300, 2160], deep: '#1c4a42', shallow: [0.03, 0.1, 0.088] }, { box: [-1440, 1440, 1900, 2160], deep: '#1c4a42', shallow: [0.03, 0.1, 0.088] }] },
  rail: { style: 'bars', colour: '#3b3f42', foot: ['#cdc3b2', '#cdc3b2'], piers: 1e6, inset: 0.5 },
  boats: {
    piers: [['motor', 0.22], ['yacht', 0.44]], skip: LAKE, // the marinas of Marasi Drive
    at: [ // abras that take visitors round the lake, and what goes up and down the canal
      ['abra', 40, 1045, 1.9, 0.9], ['abra', 215, 1062, 1.2, 0.9], ['abra', -160, 1205, 0.4, 0.9], ['abra', -124, 1292, 2.6, 0.9], // clear of the jets
      ['abra', -640, 2008, 1.2, 1.1], ['motor', -545, 2045, 1.5, 1], ['abra', 1300, 1465, 2.5, 1.1], ['dhow', 935, 1975, 0.3, 1], ['yacht', 1190, 1680, 0.6, 0.9], ['motor', 890, 2060, 0.2, 1], ['yacht', 960, 1760, 3.3, 1],
    ],
  },
};
