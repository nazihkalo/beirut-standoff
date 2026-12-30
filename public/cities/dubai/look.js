// Facades of Dubai: see 'look, field by field' in ../README.md. What each quarter looks like was read from street photos of some thirty spots, taken 2016 to 2026.
import { layers } from './look-bays.js';
import { houses } from './look-towers.js';

const GLASS = ['#5f86a8', '#4f78a0', '#7396b4', '#5c82a4', '#8098ac', '#56749a', '#8fa3b4', '#5f7f98'];
export const look = {
  layers,
  styles: {
    // Glass towers here mostly sit in white or silver frames.
    'dx-glass': { like: 'gulf-glass', cols: GLASS, frame: '#dfe3e2', crown: ['screen', 'plain', 'step', 'screen', 'fins'] },
    // Sheikh Zayed Road: walls of cream, beige or pink stone with a strip of glass up the middle of each front.
    'dx-stone': { like: 'gulf-beige', bay: 3.8, floor: 3.4, ground: 6, high: [28, 340], area: [250, 1e9], wear: 0.18, cols: ['#dccfb6', '#cfc0a3', '#e4dccb', '#cdb09c', '#d8d3c8', '#c6b18f'], faces: ['gfPunch', 'gfBalc', 'gfPunch', 'dxRib'], second: 'dxStrip', crown: ['step', 'plain', 'plain'], ac: 0, shops: 'modern-glass', plant: 26 },
    'dx-white': { like: 'gulf-band', high: [28, 340], cols: ['#eceeec', '#e4e6e4', '#efeee8'], faces: ['dxExec', 'ribbon', 'gfBalc'], ac: 0, wear: 0.1 },
    // Business Bay round the Executive Towers: white tiles and dark blue glass, stepping back at the top.
    'dx-exec': { like: 'gulf-band', bay: 4.4, floor: 3.6, high: [28, 340], cols: ['#eceeee', '#e6e8e7', '#dfe1df'], faces: ['dxExec'], second: null, crown: ['step'], ac: 0, wear: 0.06 },
    // Downtown: white and cream slabs, wide windows, glass railings, and a strip of blue-green glass up the middle of each front.
    'dx-emaar': { like: 'gulf-beige', bay: 4.2, floor: 3.5, ground: 6.5, high: [28, 400], area: [250, 1e9], cols: ['#ece6d9', '#e6decd', '#efebe1', '#e3dac8', '#e9e6de'], faces: ['dxEmaar', 'dxEmaar', 'gfPunch'], second: 'dxStrip', crown: ['step', 'plain', 'screen'], ac: 0, wear: 0.08, shops: 'modern-glass' },
    'dx-podium': { like: 'gulf-beige', floor: 3.6, ground: 5.5, high: [9, 34], area: [900, 1e9], cols: ['#ddcfb4', '#d6c6a8', '#e2d8c4', '#cfbfa6'], faces: ['gfPunch', 'modBig', 'gfArch'], second: null, crown: ['plain'], ac: 0, wear: 0.12, shops: 'modern-glass' },
    // The Old Town by the lake: sandy walls with small windows and deep wooden balconies, arches only along the pavement.
    'dx-oldtown': { like: 'gulf-beige', bay: 3.8, floor: 3.4, ground: 4.6, high: [3, 62], area: [30, 1e9], cols: ['#dcc49c', '#d6bc92', '#e0cda9', '#cfb48b'], faces: ['gfPunch', 'dxTown', 'gfPunch'], second: 'dxTown', arcade: 0.35, wall: 'plaster', crown: ['step', 'plain'], ac: 0, wear: 0.15 },
    // New flats between Satwa and the highway, and the older ones among them.
    'dx-flats': { like: 'gulf-beige', bay: 4, floor: 3.4, ground: 5.4, high: [17, 95], area: [160, 1e9], far: 'white', cols: ['#eceae4', '#e4e2dc', '#d9d8d4', '#dccbad', '#e2d5bd', '#cbc8c2'], faces: ['dxBlue', 'dxBlue', 'gfPunch'], second: 'dxStrip', crown: ['plain', 'screen'], ac: 0, wear: 0.06, shops: 'modern-glass' },
    // City Walk: white frames beside charcoal and bronze ones, blue glass behind upright fins, some deep balconies.
    'dx-walk': { like: 'gulf-band', bay: 4.2, floor: 3.6, high: [14, 45], cols: ['#9b9a96', '#e6e5e0', '#4f4b47', '#dcdad4', '#3d3a38', '#8d8a85'], faces: ['dxExec', 'finWin', 'dxEmaar', 'dxRib'], crown: ['plain'], ac: 0, wear: 0.05 },
    'dx-murooj': { like: 'gulf-beige', high: [17, 60], cols: ['#d8bfa2', '#dcc8ac', '#d1b697'], faces: ['gfPunch', 'gfArch'], second: 'dxStrip', crown: ['step'], ac: 0, wear: 0.12 },
    'gulf-villa': { cols: ['#f0ece2', '#ece6d8', '#e6dac2', '#f2f0ea', '#e2d2b4', '#d9b98a'], ac: 0.03 },
    'gulf-sand': { cols: ['#dcc9a6', '#d6c19a', '#e6d9bd', '#cfb78f', '#e9dfca', '#d9c8ac', '#e3cfa2'] },
    'gulf-shed': { cols: ['#d9d6cc', '#c9ccca', '#dfd4bd', '#cfc3aa'] },
  },
  districts: {
    highway: { at: [[620, -1760], [430, -1640], [330, -1480], [420, -1330], [230, -1330], [330, -1190], [110, -1160], [230, -1000], [0, -960], [130, -830], [-110, -780], [20, -640], [-240, -600], [-90, -500], [-370, -410], [-500, -230]], mix: { 'dx-glass': 0.42, 'dx-stone': 0.5, 'dx-white': 0.16, 'gulf-beige': 0.3, 'gulf-concrete': 0.12, 'gulf-shed': 0.3 } },
    finance: { at: [[480, -920], [660, -950], [430, -770], [650, -690], [520, -1100], [240, -400], [380, -300]], mix: { 'dx-glass': 0.6, 'gulf-band': 0.4, 'dx-walk': 0.2, 'gulf-shed': 0.3 }, paint: { '#d9d6ce': 3, '#c6c4be': 2, '#e4e1d8': 2 } },
    centre: { at: [[930, -1750], [1100, -1700], [850, -1600]], mix: { 'dx-glass': 0.3, 'dx-white': 0.4, 'dx-walk': 0.6, 'gulf-shed': 0.5 }, paint: { '#e6e4dd': 3, '#d2cfc6': 1, '#b9b7b1': 1 } },
    garden: { at: [[30, -1850], [-160, -1800], [-60, -1700], [-230, -1680], [-330, -1560], [-420, -1450], [-190, -1500]], mix: { 'dx-flats': 1, 'gulf-sand': 0.5, 'gulf-villa': 0.3, 'gulf-shed': 0.3, 'dx-glass': 0.1 } },
    satwa: { at: [[-560, -1800], [-800, -1700], [-1100, -1650], [-650, -1350], [-950, -1250], [-1300, -1250], [-560, -1050]], mix: { 'gulf-sand': 1, 'gulf-villa': 0.45, 'gulf-beige': 0.4, 'gulf-concrete': 0.2, 'gulf-shed': 0.3 }, ac: 1.4 },
    wasl: { at: [[-1200, -800], [-900, -820], [-1000, -450], [-1300, -450], [-650, -750]], mix: { 'gulf-villa': 1, 'gulf-sand': 0.4, 'dx-flats': 0.5, 'gulf-beige': 0.3, 'gulf-shed': 0.4 }, ac: 0.6 },
    walk: { at: [[-1350, 100], [-1150, -100], [-1100, 200], [-1380, 350], [-840, -280]], mix: { 'dx-walk': 1, 'dx-glass': 0.2, 'gulf-villa': 0.3, 'gulf-shed': 0.3, 'dx-flats': 0.2 } },
    murooj: { at: [[60, 180], [-160, 420], [-380, 440]], mix: { 'dx-murooj': 1, 'dx-podium': 0.3, 'dx-glass': 0.4, 'gulf-shed': 0.4 } },
    downtown: { at: [[-470, 1200], [-600, 880], [-340, 1330], [-150, 1450], [-560, 1450], [-430, 800], [560, 1200], [780, 1100], [180, 1930], [560, 1600]], mix: { 'dx-emaar': 1, 'dx-podium': 0.6, 'dx-glass': 0.12, 'gulf-shed': 0.1 } },
    oldtown: { at: [[60, 1390], [170, 1300], [0, 1640], [170, 1580], [330, 1500], [80, 1130]], mix: { 'dx-oldtown': 1, 'dx-emaar': 0.3 } },
    executive: { at: [[-1090, 1600], [-950, 1420], [-1220, 1740], [-900, 1650]], mix: { 'dx-exec': 1, 'dx-podium': 0.3, 'gulf-villa': 0.3 } },
    bay: { at: [[-650, 1950], [-400, 2020], [-1350, 1450], [-1350, 1850], [-1250, 1260], [-1000, 1150], [600, 2000], [1250, 1700], [1350, 1250], [-900, 780], [-900, 2000]], mix: { 'dx-glass': 0.7, 'dx-white': 0.22, 'dx-emaar': 0.2, 'dx-stone': 0.12, 'dx-podium': 0.4, 'gulf-shed': 0.2 } },
    zabeel: { at: [[1000, -1000], [1100, -400], [900, 100], [1200, 500]], mix: { 'gulf-villa': 1, 'gulf-sand': 0.25, 'gulf-band': 0.4, 'dx-flats': 0.4, 'gulf-shed': 0.4 }, ac: 0.3 },
  },
  houses: { ...houses, ...Object.fromEntries([399873549, 399870575, 399872166, 399872032, 399872324, 399871824, 399872080, 399871025, 399871028, 399870245].map((id) => [id, { style: 'dx-exec', colour: '#eceeee' }])) }, // the Executive Towers
  else: [[14, 'gulf-sand'], [36, 'dx-podium'], [80, 'dx-flats'], [1e4, 'dx-glass']],
  stone: ['#ece2cb', '#e6d8b8', '#efe9dc'],
  roof: ['#cfc9bb', '#c2bbad', '#dad5ca', '#b9b4aa'],
};
