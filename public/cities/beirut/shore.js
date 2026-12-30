// Beirut's shore: natural limestone, the reclaimed waterfront behind boulders, the port's quays, two beaches and the railing of the Corniche. Metres, +x east, +z south.
export const shore = {
  whole: true, islets: false,
  water: { deep: '#0b3b58', shallow: [0.05, 0.205, 0.215], sandy: [0.17, 0.36, 0.32], clear: [13, 26], pool: '#2c5a58', waves: 0.26, surf: 1, middle: [-6000, 2500] },
  beaches: [[-2880, -2000, 1300, 2790], [-1e5, -1900, 3540, 4700]], // Ramlet el Baida, Ouzai
  kind: (x, z) => (x > -760 && x < 470 && z < -0.37 * (x + 750) - 940 ? 'armour' // the outer edge of the reclaimed waterfront
    : x > -1130 && x < 3600 && z < -500 ? 'quay' : 'rock'), // Zaitunay Bay and the port; everything else is natural
  rock: ['#b3ab9c', '#beb6a6', '#a8a092', '#b8ad9a'], boulder: '#b4a994', promenade: 0,
  rail: { style: 'tubes', colour: '#a9c6d3', foot: ['#b9b0a0', '#c3baa8'], piers: 14 },
  corniche: {
    walk: (a) => a.name === 'Corniche Beirut' || (a.pts.some((p) => p[0] < -3080 && p[0] > -3260 && p[1] > 440 && p[1] < 720) && !a.pts.some((p) => p[0] > -3000)), // the second: Raouche
    none: (x, z) => x < -3160 && z > 552 && z < 690, // the lookout opposite Pigeon Rocks has its own
    gap: (z) => z > 1420 && z < 2540 && ((z % 40) + 40) % 40 < 5, // along the public beach of Ramlet el Baida an opening 5 m wide every 40 m, so that people on foot can go down to the sand
    joins: [[[-3177, 460.5], [-3175.5, 471]], [[-3165.3, 552.3], [-3171.6, 562]], [[-3150.9, 675.8], [-3137.1, 685.6]]], // where a mapped walk ends beside the coast road: two at Raouche, one at the lookout's south end
  },
  boats: {
    piers: [['fishing', 0.35], ['motor', 0.78]], skip: (x, z) => x > -1480 && x < 3700 && z < -400, // Zaitunay Bay, the port and the little harbour of Ain el Mreisseh bring their own
    ships: [['box', 900, -3900, 1.1, 1], ['bulk', -900, -3300, 1.4, 0.9], ['bulk', -2300, -4300, 1.2, 1.05], ['bulk', 2300, -3300, 0.9, 0.8]], open: [['motor', 14, -4600, -3700, -900, 4300]],
  },
};
