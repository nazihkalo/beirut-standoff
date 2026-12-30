// Pictures of one bay for Kuwait City, drawn after photos of its streets. 512 x 512, top left is 0,0; left meets right and top meets bottom.
const S = 512;
/** The back of a window air conditioner. */
const cooler = (b, x, y) => { b.rect(x, y, 66, 44, { c: '#cfccc2', r: 0.55, h: 0.98 }); for (let q = y + 7; q < y + 40; q += 7) b.rect(x + 6, q, 54, 3, { c: '#7c7a74', r: 0.7, h: 0.9 }); };
export const layers = {
  /** A car park of several storeys: a parapet of precast concrete, above it a dark gap as wide as the building. */
  kwPark: { draw(b) {
    b.base('concrete'); b.rect(0, 0, S, 262, { c: '#3a3835', r: 0.95, h: 0.05 }); b.grad(0, 0, S, 150, 'rgba(6,6,8,.75)', 'rgba(6,6,8,.15)');
    for (const x of [70, 300]) b.rect(x, 196, 130, 44, { c: '#5d5f60', r: 0.5, h: 0.07 }); // roofs of the cars inside
    b.rect(0, 214, S, 7, { c: '#8f8c84', r: 0.5, h: 0.4 }); b.rect(0, 262, S, 178, { c: '#f1ece0', t: 1, h: 0.95 }); b.rect(0, 440, S, 72, { c: '#ddd6c8', t: 1, h: 0.8 }); b.grad(0, 440, S, 26, 'rgba(30,24,16,.4)', 'rgba(30,24,16,0)');
    b.rect(0, 0, 34, S, { c: '#e9e2d3', t: 1, h: 1 }); b.grad(34, 0, 26, 262, 'rgba(6,6,8,.5)', 'rgba(6,6,8,0)', true); } },
  /** Bands of windows between short fins under a pale spandrel; behind some panes a cooler instead of glass. */
  kwFins: { draw(b) {
    b.base('concrete'); for (let i = 0; i < 4; i++) { const x = i * 128; b.window(x + 24, 120, 104, 238, { frame: '#8d9291', nx: 1, bars: [0.42], deep: 0.12, fw: 6, curtain: i % 2 }); if (i === 1 || i === 2) cooler(b, x + 42, 304); b.rect(x, 96, 24, 296, { c: i % 2 ? '#dfe3e1' : '#e9e8e2', t: 0.8, h: 1 }); b.grad(x + 24, 120, 30, 238, 'rgba(12,12,14,.5)', 'rgba(12,12,14,0)', true); }
    b.rect(0, 104, S, 16, { c: '#efebe2', t: 1, h: 0.98 }); b.rect(0, 358, S, 18, { c: '#efebe2', t: 1, h: 0.98 }); b.grad(0, 376, S, 90, 'rgba(60,48,32,.22)', 'rgba(60,48,32,0)'); } },
  /** Deep square windows, each in a frame of its own, in panels of cast stone. */
  kwHood: { draw(b) {
    b.base('panel'); for (const x of [0, 256]) { b.rect(x + 26, 96, 204, 250, { c: '#d9cbb7', t: 1, h: 1 }); b.rect(x + 44, 114, 168, 214, { c: '#bfac93', t: 1, h: 0.45 }); b.window(x + 60, 136, 136, 176, { frame: '#54483d', nx: 1, bars: [], deep: 0.05, fw: 7, curtain: x ? 1 : 0 }); b.grad(x + 44, 114, 168, 56, 'rgba(18,12,8,.65)', 'rgba(18,12,8,0)'); } } },
  /** Fahad Al Salem Street: one half a loggia behind a panel somebody put up, the other a row of small windows with a cooler; brown with age. */
  kwBlock: { draw(b) {
    b.base('concrete'); b.rect(0, 0, S, 26, { c: '#efe7d8', t: 1, h: 1 }); b.rect(20, 26, 250, 486, { c: '#4c4136', r: 0.95, h: 0.06 }); b.grad(20, 26, 250, 200, 'rgba(8,6,4,.7)', 'rgba(8,6,4,.1)'); b.window(56, 96, 170, 260, { frame: '#77695a', nx: 2, bars: [0.35], deep: 0.04, fw: 7, curtain: 1 });
    b.rect(14, 330, 262, 152, { c: '#e6d3a4', t: 0.75, h: 1 }); for (const x of [78, 142, 206]) b.rect(x, 330, 4, 152, { c: '#b7a47c', t: 0.7, h: 0.9 });
    b.window(312, 112, 158, 196, { frame: '#cfc8ba', nx: 3, bars: [], deep: 0.4, fw: 6, curtain: 1 }); cooler(b, 330, 322); b.grad(330, 366, 66, 110, 'rgba(48,34,20,.42)', 'rgba(48,34,20,0)');
    b.rect(290, 0, 14, S, { c: '#e8dfce', t: 1, h: 1 }); b.rect(484, 0, 28, S, { c: '#e2d8c6', t: 1, h: 1 }); b.rect(0, 0, 14, S, { c: '#e2d8c6', t: 1, h: 1 }); b.grad(0, 26, S, 70, 'rgba(50,38,24,.3)', 'rgba(50,38,24,0)'); } },
  /** Assima Mall, the whole height in one picture (46 m): long overlapping bands of pale stone over one tall storey of glass. */
  kwMall: { draw(b) {
    b.base('panel'); b.rect(0, 0, S, 400, { c: '#e9dccb', t: 1, r: 0.7, h: 0.8 });
    for (let i = 0; i < 11; i++) { const y = i * 36, u = (i * 187) % S; b.rect(0, y, S, 31, { c: i % 3 ? '#efe3d3' : '#e2d2bf', t: 1, r: 0.7, h: 0.98 }); b.rect(0, y + 31, S, 5, { c: '#6f6153', r: 0.9, h: 0.5 }); for (const x of [u, (u + 236) % S]) b.rect(x, y, 2, 31, { c: '#b9a791', r: 0.8, h: 0.85 }); }
    b.rect(0, 396, S, 9, { c: '#4a443d', r: 0.6, h: 0.2 }); for (let i = 0; i < 4; i++) b.window(i * 128, 405, 128, 107, { frame: '#5c6266', nx: 1, bars: [], deep: 0.1, fw: 2 }); } },
};
