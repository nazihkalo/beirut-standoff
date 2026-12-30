// Kuwait Bay: narrow beaches between groynes, boulders below the walk of Arabian Gulf Street, the marina of Souq Sharq and the dhow harbour beside the fish market. Metres, +x east, +z south. See 'shore, field by field' in ../README.md.
/** The curved breakwater of the little harbour before the National Museum: everything on the sea side of the straight inner shore. The map has it as a footway, so the engine does not know it for one. */
const mole = (x, z) => x > -1450 && x < -1168 && z > 140 && z < 412 && 0.786 * (x + 1180) + 0.618 * (z - 185) < -11;

export const shore = {
  promenade: 6,
  beaches: [
    [815, 1085, -1645, -1565], // the bay between Souq Sharq and the health club
    [1328, 1935, -1790, -1720], [1970, 2125, -1812, -1735], // north of Arabian Gulf Street, on both sides of a small groyne
    [2185, 2560, -1885, -1685], // the cove west of the Kuwait Towers
    [2512, 2550, -1285, -1025], [2540, 2630, -955, -605], [2562, 2690, -555, -290], // three bays from the Towers down to Bneid Al Gar
  ],
  edges: [
    ['armour', -180, -104, -1215, -995], // the outer side of the dhow harbour's mole
    ['quay', 588, 668, -1590, -1530], ['quay', 232, 690, -1530, -1160], ['quay', -170, 146, -1236, -875], ['quay', -412, -225, -1005, -640], // marina, dhow harbour, the yard west of it; first the channel under the road bridge of the marina, or boulders would lie on the bridge
  ],
  /** Everywhere else: a quay for the walk from the National Museum to the southern edge of the map, boulders along the rest. */
  kind: (x, z) => (x < -1165 && z > 130 && !mole(x, z) ? 'quay' : 'armour'),
  water: { deep: '#1b5a5a', shallow: [0.085, 0.27, 0.25], sandy: [0.27, 0.43, 0.35], clear: [16, 46], pool: '#2f7a78', waves: 0.11, surf: 0.4, beyond: { n: 'sea', s: 'land' } },
  rock: ['#b7a88d', '#c3b497', '#a89a80', '#bdae92'], boulder: '#b3a68e',
  // A low wall to sit on, as on photos of Souq Sharq and of the shore before the museum. None round the palace, the ministry and the mole.
  rail: { style: 'wall', colour: '#e2cdb2', foot: ['#c9b397', '#d3bea2'], piers: 10, inset: 0.7, armour: true, skip: [[-1165, -225, -1045, 62], [-180, -90, -1215, -990], [1120, 1262, -1900, -1765], [-1450, -1352, 180, 400], [-1352, -1290, 145, 268], [-1290, -1195, 140, 206]] },
  boats: {
    piers: [['motor', 0.66], ['yacht', 0.74]],
    quays: [['dhow', 24, 8, 138, -1236, -1052, 3], ['dhow', 28, -103, -90, -1200, -1075, 2], ['dhow', 44, 30, 120, -1030, -905, 1]],
    at: [['dhow', -1322, 262, 0.75, 0.9], ['dhow', -1290, 300, 0.7, 0.8], ['fishing', -1345, 312, 0.4, 1], ['fishing', -1262, 245, 2.4, 1], ['dhow', 420, -2150, 1.9, 1.1], ['dhow', 2150, -2240, 1.35, 1]],
    open: [['motor', 9, -1500, 2700, -2700, -1960], ['fishing', 7, -1500, 2600, -2500, -1950]],
    ships: [['box', -2900, -4300, 1.2, 0.9], ['bulk', 600, -5200, 1.6, 0.9], ['bulk', 3600, -4400, 0.7, 0.8]],
  },
};
