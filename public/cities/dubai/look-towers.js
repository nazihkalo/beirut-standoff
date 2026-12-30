// Towers one can tell apart by eye along Sheikh Zayed Road and in Business Bay, by map id. Colours, walls and glass were read from street photos of 2016 to 2026; a tower that is modelled by hand simply leaves its line here unused.
/** The open white arch over the roof of Chelsea Tower, with the needle that hangs in it. The roof is at 198 m, the arch and needle go up to 250. */
const arch = (k) => {
  const [x, z] = k.middle; let far = 0, t = [1, 0]; const n = k.ring.length; k.ring.forEach((p, i) => { const q = k.ring[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > far) { far = l; t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; } });
  const v = [-t[1], t[0]], W = [232, 234, 232], h = 32, w = Math.min(13, far * 0.42), box = (a, b, y0, y1, d) => k.q.box([x, z], t, v, a, b, y0, y1, -d, d, k.L.metal, W, { back: true });
  box(-w, -w + 3, k.y, k.y + h, 2.2); box(w - 3, w, k.y, k.y + h, 2.2); box(-w, w, k.y + h, k.y + h + 3.2, 2.2); box(-0.45, 0.45, k.y + 12, k.top + 52, 0.45); k.lamp(x, k.top + 52, z);
};
/** A steep roof of glass on a smaller storey, as several towers of about 2000 end. */
const lantern = (k) => { for (const [d, a, b] of [[3, 0, 5], [6, 5, 10]]) { const r = k.inset(k.ring, d); if (!r) return; for (const run of k.runs(r)) k.B.strip(k.q, run, 0, run.L, k.y + a, k.y + b, [0, 0, Math.max(1, Math.round(run.L / k.bay)), 1], k.layer, k.bay, 5, k.tone(1)); k.B.roof(k.T, r, [], k.y + b, k.hex('#c9c2b3')); } };

/** The open pyramid of steel over the A Tower, with a needle in it: slanting corner posts in short straight pieces, rings between them. The map gives the whole as 334 m and its point as 55 of them. */
const point = (k) => {
  const [x, z] = k.middle, p = k.ring[0], q = k.ring[1], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, t = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], v = [-t[1], t[0]]; let w = 0, d = 0; for (const c of k.ring) { w = Math.max(w, Math.abs((c[0] - x) * t[0] + (c[1] - z) * t[1])); d = Math.max(d, Math.abs((c[0] - x) * v[0] + (c[1] - z) * v[1])); }
  const H = 44, N = 11, W = [226, 229, 230], box = (a, b, y0, y1, e, f) => k.q.box([x, z], t, v, a, b, k.y + y0, k.y + y1, e, f, k.L.metal, W, { back: true });
  for (let i = 0; i < N; i++) { const s = 1 - (i + 0.5) / N, a = w * s, b = d * s, y0 = i * H / N, y1 = y0 + H / N + 0.15; for (const m of [-1, 1]) for (const n of [-1, 1]) box(m * a - 0.55, m * a + 0.55, y0, y1, n * b - 0.55, n * b + 0.55); if (i % 2 === 0) for (const m of [-1, 1]) { box(-a, a, y0, y0 + 0.7, m * b - 0.3, m * b + 0.3); box(m * a - 0.3, m * a + 0.3, y0, y0 + 0.7, -b, b); } }
  box(-0.45, 0.45, 0, 55, -0.45, 0.45); k.lamp(x, k.y + 55, z);
};
const stone = (colour, more) => ({ style: 'dx-stone', colour, ...more }), glass = (colour, more) => ({ style: 'dx-glass', colour, frame: '#e4e7e6', ...more }), white = (more) => ({ style: 'dx-white', colour: '#eceeec', ...more });
export const houses = {
  // the side towards the sea, from the Trade Centre southwards
  257414050: glass('#7f9fb2', { layer: 'gfLine', crown: 'screen' }), // Latifa Tower
  238284904: glass('#4f7ea6', { layer: 'gfLine', crown: 'step', floors: 72 }), // Blue Tower
  257414074: glass('#4c8d8f', { layer: 'gfGrid', crown: 'plain' }), // City Tower 2
  257414083: glass('#5f86a5', { layer: 'gfLine', frame: '#dfe3e4', crown: 'plain', floors: 94 }), // City Tower 1
  491945912: white({ layer: 'dxStrip' }), 257414069: glass('#4f7ea6', { layer: 'gfGrid', crown: 'plain' }), 491945909: glass('#4f7ea6', { layer: 'gfGrid', crown: 'plain' }), 491945910: white({ layer: 'gfPunch', second: 'dxStrip' }), 491945911: white({ layer: 'gfPunch', second: 'dxStrip' }), // Al Durrah and Millennium Plaza: blue glass and white across from the museum
  257414066: stone('#dcd8ce', { layer: 'gfPunch' }), // Al Wasl Tower
  256973521: glass('#2f8a83', { layer: 'gfGrid', frame: '#c9b98c', crown: 'plain' }), // Millennium Executive
  256973516: stone('#d9cfb9', { layer: 'gfPunch', crown: 'step', floors: 66 }), // Tower Plaza Hotel
  256973518: white({ layer: 'gfPunch' }), 256973523: white({ layer: 'gfPunch' }), // Al Moosa Towers
  256973514: stone('#c9bda8', { layer: 'gfBalc' }), 256973528: stone('#c9bda8', { layer: 'gfBalc' }), // the two Rostamani towers
  118263832: glass('#6f8f95', { layer: 'gfGrid', frame: '#d8d2c2', crown: lantern }), // Saeed Tower II
  118263839: glass('#4a565e', { layer: 'gfLine', frame: '#8b9296', crown: 'plain' }), // Four Points
  118263837: stone('#e2d6ae', { layer: 'gfPunch' }), // dxb Tower
  118263838: stone('#e6d9ac', { layer: 'gfPunch' }), // Skyline Residence
  479429859: stone('#cbb09c', { layer: 'gfBalc' }), // Rotana Towers
  103847271: white({ layer: 'gfBalc' }), // Sheikh Marwan Tower
  125848286: glass('#2f8f95', { layer: 'gfGrid', frame: '#eceeee', crown: 'screen' }), // Al Hawai Tower
  125848295: white({ layer: 'ribbon', crown: arch, floors: 49 }), // Chelsea Tower
  125848284: stone('#a8644f', { second: 'dxStrip' }), // Emirates Grand
  125848293: glass('#4f7a5c', { layer: 'gfGrid', frame: '#c8ab6a', crown: 'plain' }), // Number One Tower
  125848287: stone('#c39c8b', { layer: 'gfBalc' }), // Dr. Khalifa Tower
  125848285: white({ layer: 'gfBalc' }), // Sheikh Ahmed Tower
  256973522: glass('#2f6fa3', { layer: 'gfPlain', frame: '#eef0f0', crown: 'plain', floors: 60 }), // Aspin Tower
  125848294: stone('#d3aa98', {}), // Al Meraikhi Tower
  125848292: stone('#b49c80', { layer: 'dxRib', crown: 'step', floors: 43 }), // Shangri-La
  256973533: stone('#cba679', { layer: 'gfPunch', crown: lantern }), // Al Kharbash Tower
  1126438864: glass('#8fa0aa', { layer: 'gfLine', frame: '#eceeee', floors: 62, crown: point }), // The A Tower
  // the side towards the land
  256973508: glass('#8fa5ae', { layer: 'gfGrid', steps: [[0.12, 16]], crown: 'plain' }), // Al Fattan Currency House: the map gives the whole podium the height of the towers on it
  238284900: stone('#c5b28f', { layer: 'gfPunch', floors: 69 }), // AHS Tower
  326498603: glass('#5b7285', { layer: 'gfFine', frame: '#a5adb2', crown: 'step', floors: 54 }), // The Tower
  221351943: glass('#3f7f80', { layer: 'gfLine', frame: '#eef0ef', crown: 'screen' }), // Capricorn Tower
  326498602: stone('#94785a', { layer: 'modBig', crown: 'plain', floors: 56 }), // The Maze Tower
  257414068: stone('#e3c67d', { layer: 'gfPunch' }), // Al Ghadeer Tower
  39017904: glass('#6d98b8', { layer: 'gfPlain', frame: '#e9ebea', crown: 'screen' }), // Al Attar Business Tower
  39017903: stone('#c3a08f', { layer: 'gfPunch' }), // Jumera Tower
  39017902: stone('#d5d3cc', { layer: 'gfBalc' }), // Sky Tower
  39017901: glass('#2d8278', { layer: 'gfGrid', frame: '#c6ab62', crown: 'plain' }), // Al Attar Tower
  125848289: stone('#cbbb95', { layer: 'gfPunch', crown: 'step', floors: 75 }), // Gevora Hotel
  39017900: stone('#d6d4cc', { second: 'dxStrip' }), 39017899: white({ second: 'dxStrip' }), // Ghaya Residence, Oasis Tower
  64890199: glass('#6f96b3', { layer: 'gfLine', frame: '#e9ebea', crown: 'step', floors: 72 }), // Rose Rayhaan
  125848288: glass('#3f79ad', { layer: 'gfPlain', frame: '#eef0f0', crown: 'plain', floors: 55 }), // 21st Century Tower
  256973526: glass('#6e8496', { layer: 'gfFine', frame: '#98a2a8', crown: 'step', floors: 63 }), // Rolex Tower
  125848290: glass('#5f86a5', { layer: 'gfLine', frame: '#cfd4d5', floors: 49 }), 125848291: glass('#5f86a5', { layer: 'gfLine', frame: '#cfd4d5', floors: 49 }), // Residence Inn, Carlton
  203296254: glass('#5f86a0', { layer: 'gfLine', frame: '#e4e7e6', crown: 'step' }), 532853133: glass('#5d7f9b', { layer: 'gfFine', crown: 'mast' }), // Millennium Tower, Manazel Al Safa
  1047612078: glass('#6d86a0', { layer: 'gfLine', crown: 'screen', floors: 71 }), 1047612077: glass('#6a829c', { layer: 'gfGrid', crown: 'step', floors: 78 }), // Opera Grand, Grande
  // Building sites on the map. A tower as tall as that has most of its front on, and nobody here wraps one in green netting from top to bottom: each gets the glass or concrete its map entry names, else a plain front of its district. Not taken from photos.
  118263836: glass('#7f93a2', { layer: 'gfGrid', floors: 71 }), 1529564060: glass('#46525c', { layer: 'gfLine', frame: '#8d979d', floors: 67 }), 1529564059: glass('#46525c', { layer: 'gfLine', frame: '#8d979d', floors: 43 }), // Mr. C Residences, St. Regis 1 and 2
  1526658719: glass('#6f8ca2', { layer: 'gfLine', floors: 63 }), 1529564061: glass('#5f7f98', { layer: 'gfGrid', floors: 65 }), 1526658715: glass('#6d86a0', { layer: 'gfGrid' }), // Volta, Skyblade, SRG Tower
  1534915456: { style: 'gulf-band', colour: '#b4b4b0', layer: 'modBig', crown: 'plain', floors: 41 }, 1534915466: { style: 'gulf-band', colour: '#a9a9a6', layer: 'ribbon', crown: 'plain', floors: 32 }, // DIFC Living and Innovation Two, Immersive Tower
  1528974541: white({ layer: 'dxExec', floors: 46 }), 1528974540: white({ layer: 'dxExec', floors: 36 }), 1530057091: { style: 'dx-emaar', colour: '#c8c6c0', floors: 42 }, 1529316709: { style: 'dx-emaar', colour: '#d6d4ce' }, // Towers A and B, Vela Viento, Vela
  1526438740: glass('#6f8ca2', { layer: 'gfLine' }), 1533758095: { style: 'dx-emaar', colour: '#dcd8cf' }, 1358625273: { style: 'dx-white', colour: '#e4e6e4' }, // Polaris, The Crestmark, one without a name
  1109717451: { style: 'dx-emaar', steps: [[0.2, 12]] }, 972241673: { style: 'dx-emaar', steps: [[0.2, 9]] }, // J ONE and Majestine: podiums with towers, mapped as one piece
};
