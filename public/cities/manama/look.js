// Facades of Manama: see 'look, field by field' in ../README.md. Read from street photos of 18 spots between the souq and Juffair.
// White and cream plaster gone grey, not yellow sand: the walls are lighter and cooler than the Gulf defaults. Nearly every old window has an air conditioner.
import { CLASSES, ROOMS } from './schools.js';
const BRONZE = '#5c4a3a', ALU = '#b9bcba';

/** Pictures of one bay. Only three, each one costs memory. */
const layers = {
  // The block of the 1970s: one wide sliding window, a slit for the bathroom beside it, a drain pipe, a band where the floor lies.
  mnSlide: (b) => { b.base('plaster'); b.window(120, 132, 216, 196, { frame: ALU, nx: 2, bars: [], deep: 0.35, fw: 9, curtain: 1 }); b.rect(108, 328, 240, 14, { c: '#f1ece1', t: 1, h: 0.98 }); b.window(394, 128, 58, 74, { frame: ALU, nx: 1, bars: [0.5], deep: 0.4, fw: 6 });
    b.rect(474, 0, 14, 512, { c: '#d9d5ca', t: 0.7, r: 0.6, h: 1 }); b.rect(0, 0, 512, 16, { c: '#d8d2c6', t: 1, h: 0.93 }); b.grad(120, 342, 216, 120, 'rgba(60,50,38,.22)', 'rgba(60,50,38,0)'); b.grad(394, 202, 58, 150, 'rgba(60,50,38,.26)', 'rgba(60,50,38,0)'); },
  // The open corridor behind a parapet of pierced blocks, as round Bab Al Bahrain.
  mnMesh: (b) => { b.base('plaster'); b.rect(0, 40, 512, 250, { c: '#8d8371', t: 0.8, r: 0.9, h: 0.12 }); b.grad(0, 40, 512, 150, 'rgba(12,10,8,.62)', 'rgba(12,10,8,.12)'); b.window(150, 96, 150, 194, { frame: BRONZE, nx: 2, bars: [], deep: 0.08, fw: 8, curtain: 1 }); b.rect(0, 290, 512, 182, { c: '#6b6152', t: 0.7, r: 0.95, h: 0.35 });
    for (let y = 0; y < 4; y++) for (let x = -1; x < 8; x++) { const X = x * 64 + (y % 2 ? 64 : 32), Y = 313 + y * 45; b.shape((c) => { for (const R of [31, 19]) { for (let k = 0; k < 6; k++) { const a = (R > 20 ? k : 5 - k) * Math.PI / 3 + Math.PI / 6; c[k ? 'lineTo' : 'moveTo'](X + Math.cos(a) * R, Y + Math.sin(a) * R * 0.9); } c.closePath(); } }, { c: '#eee8db', t: 1, h: 0.9 }); }
    b.rect(0, 278, 512, 16, { c: '#f1ece1', t: 1, h: 1 }); b.rect(0, 472, 512, 40, { c: '#e6e0d3', t: 1, h: 1 }); b.rect(0, 0, 512, 40, { c: '#e6e0d3', t: 1, h: 1 }); b.rect(0, 40, 18, 250, { c: '#e6e0d3', t: 1, h: 0.95 }); b.rect(494, 40, 18, 250, { c: '#e6e0d3', t: 1, h: 0.95 }); },
  // Hoora and Exhibition Avenue: windows one above the other in an upright strip of blue panels, plain wall between the strips.
  mnStrip: (b) => { b.base('plaster'); b.rect(150, 0, 212, 512, { c: '#5f86a4', t: 0.12, r: 0.35, h: 0.5 }); b.window(158, 96, 196, 250, { frame: ALU, nx: 2, bars: [], deep: 0.3, fw: 9, glass: '#5d7384' }); b.grad(150, 0, 26, 512, 'rgba(10,12,16,.4)', 'rgba(10,12,16,0)', true); for (const x of [132, 362]) b.rect(x, 0, 18, 512, { c: '#efe9dc', t: 1, h: 1 }); },
};

// Wall colours and how often: a third white, a third cream and sand, a fifth ochre and peach, the rest grey, brown, pink and faded green.
const OLD = { '#eeebe3': 5, '#e6e1d5': 4, '#ddd6c6': 3, '#d6cab3': 3, '#cfc1a6': 2, '#d9b98a': 2, '#d8a987': 1.5, '#cf9f78': 0.8, '#b7b3aa': 2, '#a58b70': 1.2, '#d9b3a2': 1, '#a9c4bb': 0.4 };
const FLATS = { '#eeebe4': 5, '#e3dccd': 3, '#dacfb8': 3, '#cfbfa3': 2, '#d6b480': 2, '#cf9d74': 1.2, '#d9b7a0': 1.2, '#b4b4ae': 2, '#9d8469': 1.2, '#c9cbb4': 0.5 };
const NEW = { '#eeece6': 4, '#e0dacd': 3, '#d3c6af': 3, '#c7b698': 1.5, '#b3b3ae': 2, '#cfa98a': 1, '#a08a72': 0.8 };
const VILLA = { '#efece4': 5, '#e9e2d3': 4, '#ddd2bd': 2 };

export const look = {
  districts: { // points in metres from home
    souq: { at: [[40, 167], [-140, 312], [310, 245], [120, 420], [-330, 180]], mix: { 'mn-souq': 1, 'gulf-concrete': 0.5, 'gulf-sand': 0.12, 'gulf-band': 0.05 }, paint: OLD, ac: 1.6 },
    offices: { at: [[-150, -160], [330, -260], [650, -430]], mix: { 'gulf-band': 0.6, 'gulf-concrete': 0.5, 'gulf-glass': 0.35, 'mn-souq': 0.15 }, paint: FLATS, ac: 0.5 }, // Government Avenue: ministries and banks of the 1970s and 80s
    naim: { at: [[-709, 668], [-659, 1169], [-300, 760], [250, 860]], mix: { 'mn-souq': 0.75, 'gulf-sand': 0.5, 'gulf-concrete': 0.3, 'gulf-beige': 0.1 }, paint: OLD, ac: 1.5 },
    rasRumman: { at: [[789, -300], [700, -120]], mix: { 'mn-souq': 0.8, 'gulf-sand': 0.45, 'gulf-concrete': 0.35, 'gulf-beige': 0.15, 'gulf-band': 0.2 }, paint: OLD, ac: 1.3 },
    hoora: { at: [[1238, 223], [1050, 420], [850, 180]], mix: { 'gulf-concrete': 0.9, 'mn-souq': 0.3, 'mn-strip': 0.3, 'gulf-beige': 0.3, 'gulf-sand': 0.05 }, paint: OLD, ac: 1.3 },
    exhibition: { at: [[1887, 334], [1750, 620]], mix: { 'mn-strip': 0.6, 'gulf-concrete': 0.45, 'gulf-beige': 0.5, 'gulf-band': 0.2, 'mn-souq': 0.2 }, paint: FLATS, ac: 0.9 },
    gudaibiya: { at: [[1438, 890], [1150, 800], [1300, 1250]], mix: { 'gulf-concrete': 0.7, 'mn-souq': 0.55, 'mn-strip': 0.15, 'gulf-beige': 0.2, 'gulf-sand': 0.15 }, paint: { ...OLD, '#d9b3a2': 1.6, '#d8b981': 1.2, '#a9c4bb': 0.6 }, ac: 1.6 },
    diplomatic: { at: [[1138, -668], [1450, -500], [900, -760]], mix: { 'gulf-band': 0.7, 'gulf-glass': 0.55, 'mn-panel': 0.5, 'gulf-concrete': 0.2, 'gulf-beige': 0.1 }, paint: NEW, ac: 0.1 },
    seafront: { at: [[1737, -167], [2050, -50]], mix: { 'gulf-glass': 0.4, 'mn-panel': 0.5, 'gulf-beige': 0.6, 'gulf-band': 0.3, 'gulf-concrete': 0.15 }, paint: NEW, ac: 0.2 },
    harbour: { at: [[-260, -640], [440, -1225], [900, -1300], [-900, -500]], mix: { 'gulf-glass': 0.8, 'gulf-band': 0.3, 'mn-panel': 0.3 }, paint: NEW, ac: 0 },
    salmaniya: { at: [[-360, 1670], [150, 1500], [-300, 2100]], mix: { 'gulf-concrete': 0.55, 'gulf-beige': 0.5, 'mn-souq': 0.3, 'gulf-villa': 0.4, 'gulf-sand': 0.15, 'gulf-band': 0.2 }, paint: FLATS, ac: 0.9 },
    adhari: { at: [[739, 2115], [450, 2250], [1231, 2380], [900, 1750]], mix: { 'gulf-villa': 1, 'gulf-sand': 0.1, 'gulf-beige': 0.3, 'gulf-band': 0.1 }, paint: VILLA, ac: 0.6 },
    juffair: { at: [[2436, 1892], [2440, 2230], [2556, 1580], [2150, 2250]], mix: { 'mn-panel': 0.9, 'gulf-beige': 0.7, 'gulf-glass': 0.28, 'gulf-band': 0.2, 'gulf-villa': 0.5, 'gulf-concrete': 0.05 }, paint: NEW, ac: 0.15 },
  },
  /** Towers everybody knows, by their number on the map. */
  houses: {
    483732053: { style: 'gulf-glass', colour: '#2f7fae', frame: '#f2f3f1', layer: 'gfGrid', crown: 'fins', floors: 35 }, // The Domain: bright blue glass in a white frame
    567917774: { style: 'gulf-glass', colour: '#2f7fae', frame: '#eef0ef', layer: 'gfLine', crown: 'mast', floors: 31 }, // its neighbour, blue and white with masts
    1469991383: { style: 'gulf-glass', colour: '#24496b', frame: '#c9cdce', layer: 'gfFine', crown: 'screen', floors: 46 }, // the tall dark blue one
    1360584245: { style: 'gulf-band', colour: '#a9acab', layer: 'gfPlant', crown: 'plain', floors: 6 }, // the grey car park at its foot
    1469991369: { style: 'gulf-glass', colour: '#3d5f66', layer: 'gfPlain', crown: 'plain', floors: 17 }, // a dark mirror beside the World Trade Center
    1448610358: { style: 'mn-panel', colour: '#e6ddc8', layer: 'panel', crown: 'plain' }, // Moda Mall
    484071956: { style: 'mn-panel', colour: '#cdb592', crown: 'step', floors: 15 }, // Al Bayan Tower
    1487119628: { floors: 24 }, 1487119629: { floors: 22 }, 1360314768: { floors: 16 }, 484102811: { floors: 16 }, 1487119631: { floors: 15 }, // the tallest of Juffair, with the floors the map counts
    1487119613: { style: 'mn-panel', colour: '#a58f74', layer: 'gfDeep', crown: 'plain' }, // brown behind Unitag House, a deep grid of windows
    ...Object.fromEntries(CLASSES.map((id) => [id, { style: 'mn-school' }])), ...Object.fromEntries(ROOMS.map((id) => [id, { style: 'gulf-sand', colour: '#eceae2' }])),
  },
  layers,
  styles: {
    'gulf-concrete': { bay: 3.8, wall: 'plaster', wear: 0.75, high: [8, 45], cols: ['#e2d9c8', '#ddd2bd', '#e9e4d9'], faces: ['mnSlide', 'mnSlide', 'gfPunch', 'mnMesh', 'gfArch', 'gfDeep', 'mnStrip'], fins: 0.2, arcade: 0.22, ac: 0.42 }, // Hoora, Gudaibiya and the avenues of the 1970s and 80s
    'mn-souq': { like: 'gulf-concrete', bay: 3.5, floor: 3.3, ground: 3.9, high: [5, 22], area: [35, 1200], faces: ['mnSlide', 'mnSlide', 'mnSlide', 'gfPunch', 'gfPunch', 'mnMesh'], fins: 0.04, arcade: 0.06, wear: 0.85, ac: 0.5 }, // narrow houses, a shop below
    'mn-school': { like: 'gulf-concrete', bay: 3.6, floor: 3.5, ground: 0, high: [900, 901], cols: ['#efece3', '#e9e4d6', '#e4dcc8'], faces: ['gfDeep', 'gfPunch'], second: null, fins: 0.35, arcade: 0, ac: 0.25, wear: 0.5 }, // rows of class rooms down to the ground, no shops; only by number
    'mn-strip': { like: 'gulf-beige', bay: 4.4, high: [12, 60], faces: ['mnStrip'], second: null, wear: 0.45, ac: 0.15 },
    'mn-panel': { like: 'gulf-beige', bay: 4, floor: 3.4, ground: 5.4, high: [18, 200], wall: 'panel', faces: ['gfPunch', 'modBig', 'gfPunch', 'modWin'], second: 'gfBalc', wear: 0.15, crown: ['plain', 'step', 'screen'], ac: 0, plant: 0 }, // the towers of Juffair: beige panels, wide windows, garages below
    'gulf-beige': { wear: 0.4, cols: ['#e5dcca', '#dbcdb5', '#ece7dc', '#d2c1a6'], ac: 0.1 },
    'gulf-sand': { cols: ['#e9e4d9', '#e2d9c8', '#ddd2bd', '#efece4'], wear: 0.8, high: [0, 9], ac: 0.55 }, // the low houses left between the blocks
    'gulf-band': { cols: ['#e3e0d8', '#d8d2c4', '#cfd0cc', '#e9e5dc', '#c9c2b4'], wear: 0.25 },
    'gulf-glass': { cols: ['#5f8fae', '#4f7f9c', '#6d9aa6', '#5c8f92', '#7fa3b8', '#88a0ac'], frame: '#d3d5d2' }, // blue and sea green, in light frames
    'gulf-shed': { cols: ['#dcdcd6', '#d3cec2', '#c9ccca'] },
  },
  else: [[9, 'gulf-sand'], [22, 'mn-souq'], [60, 'gulf-beige'], [1e4, 'gulf-glass']],
  stone: ['#ece4d2', '#e5dac4', '#f0ece2'],
  roof: ['#cbc6ba', '#bdb7aa', '#d8d4c9', '#b3aea3'],
  far: { land: '#b8ad98' },
};
