// Facades of Kuwait City: see 'look, field by field' in ../README.md. Colours, storeys and kinds were read from Mapillary photos of the same streets (2016 to 2024).
// What makes the city: teal and blue glass beside tan stone, the weathered arcaded blocks of the 1960s and 70s, open car parks of several storeys, tan and yellow towers of flats in Bneid Al Gar.
import { layers } from './look-layers.js';

const PARK = { style: 'kw-park' };
/** The car parks of several storeys, from amenity=parking in the map, with a wall colour where a photo shows it. */
const parks = { 24897600: '#d3c3a0', 154718539: '#c9bda8', 154718614: '#cbbfa9', 154721762: '#c9bfae', 543577153: '#cfc6b5', 543577245: '#cdc3ae', 543577249: '#d2c8b4', 670807597: '#d0c4ab', 1001020068: '#d6d1c6', 1281193543: '#cfcac0', 1314353972: '#cbbd9f', 1469408409: '#c4b498', 1470887104: '#cfc8ba' };
const glass = (colour, more) => ({ style: 'gulf-glass', colour, ...more }), stone = (colour, layer, more) => ({ style: 'kw-stone', colour, layer, ...more });
/** Houses that could be told apart on photos, by the direction they were seen from. Famous ones are modelled by hand and leave this list by themselves. */
const known = {
  // Khalid Ibn Al Waleed Street, seen from 29.3748,47.9872
  1456434398: glass('#4aa58a', { layer: 'gfGrid' }), 1471548093: { style: 'gulf-band', colour: '#e6e4de', layer: 'bands' }, 1471548092: { style: 'gulf-band', colour: '#e6e4de', layer: 'bands' }, 1470242938: { style: 'gulf-band', colour: '#e2e0da' },
  1456434400: glass('#9aa8ae', { layer: 'gfPlain' }), 1456434397: glass('#31618f', { layer: 'gfGrid', frame: '#e8e8e4' }), 1469360134: glass('#1f748c'), 1470242933: stone('#c2a684', 'kwHood'), 1470242934: stone('#c2a684', 'kwHood'),
  // Mubarak Al Kabeer Street: three slabs of brown stone with dark bands of windows
  378055098: stone('#ab9073', 'bands'), 378055099: stone('#ab9073', 'bands'), 378055100: stone('#ab9073', 'bands'),
  1491799709: { style: 'kw-office', colour: '#eceae4', layer: 'kwFins', arcade: 1 },
  // Ahmad Al Jaber Street by the ministries: yellow stone with deep square windows, a white tower like a sieve
  1471548098: stone('#cdb485', 'kwHood'), 1471548099: stone('#cdb485', 'kwHood'), 154718588: stone('#ecebe5', 'gfPunch'),
  // Fahad Al Salem Street and Ali Al Salem Street
  1470242905: glass('#2f7060', { layer: 'gfFine', crown: 'plain' }), 1456434391: glass('#2f6cb0'), 1456434392: glass('#2f6cb0'), 1470887089: glass('#3f9f9a'), 1470887090: glass('#3f9f9a'), 1470887091: glass('#3f9f9a', { crown: 'mast' }), 1470887092: glass('#4a7fa0'), 1470887101: { style: 'gulf-band', colour: '#dfe0dc' }, 1470887099: stone('#a98a6c', 'gfDeep'), 1456434408: stone('#e2d6b8', 'gfPunch'),
  // Mirqab, seen from 29.3671,47.9818 and 47.9844
  1470396067: glass('#a3adb4', { layer: 'gfFine' }), 1451285778: glass('#2f9a90'), 1470396066: glass('#2f5590'), 1470396065: stone('#d8c6a4', 'gfPunch'), 1470887109: glass('#7d95a8'), 1470887113: stone('#bdb9b0', 'gfDeep'), 543577154: stone('#c3bfb6', 'bands', { crown: 'step' }),
  // Sharq, by the Gulf Road
  1469306647: stone('#e8dfc8', 'gfPunch'), 1469306655: glass('#4fa59f', { layer: 'gfGrid' }), 1469306654: { style: 'kw-flats', colour: '#d0c8b6' }, 378052924: stone('#6a615a', 'gfDeep'),
  // Bneid Al Gar beside the ring road, seen from 29.3722,48.0000
  463339839: { style: 'kw-flats', colour: '#bd9c80', layer: 'gfPunch' }, 463339840: glass('#3c69a8', { layer: 'gfFine', frame: '#ece6d6' }), 463339842: { style: 'kw-souq', colour: '#e0b866', layer: 'gfPunch' }, 964761415: { style: 'kw-flats', colour: '#d8c498' }, 463339852: { style: 'kw-flats', colour: '#dfd4b8', layer: 'gfArch' }, 463339848: { style: 'kw-flats', colour: '#96503f' },
  // The empty plot at 29.3779,48.0008
  378032838: { style: 'kw-flats', colour: '#dfc07c', layer: 'gfBalc' }, 378032959: glass('#5f8fb4', { layer: 'gfFine', frame: '#cfdbe2' }), 378032958: { style: 'kw-flats', colour: '#9b8b7b', layer: 'gfPunch' },
};

/** Fronts without a single shop: the mall in stone bands over one tall storey of glass, the glass block beside Safat Square, the offices on the shore, the small old houses round the museums. */
const plain = {
  543577076: { style: 'kw-mall', colour: '#e3cfb8' },
  1469408415: { style: 'kw-mirror', colour: '#8ea3b0', frame: '#aab2b6' },
  24851904: { style: 'kw-mirror', colour: '#9db4c2', frame: '#d3d8da' }, // the shopping centre beside Al Hamra Tower
  1123811528: { style: 'kw-shut', colour: '#e8dcc4', layer: 'gfPunch', crown: 'wall' },
  1281193542: { style: 'gulf-glass', colour: '#2c4a58', layer: 'gfFine' },
  ...Object.fromEntries([154718562, 154718610, 154717734, 154717729, 154717862, 154718582].map((id) => [id, { style: 'gulf-sand', colour: '#d8c49e' }])),
};

export const look = {
  layers,
  districts: {
    // Offices along Ahmad Al Jaber, Shuhada and Khalid Ibn Al Waleed streets
    sharq: { at: [[1213, -345], [900, -700], [1290, -870], [760, -480], [1000, 60], [1230, 100], [640, 250], [1500, -400]], mix: { 'gulf-glass': 0.62, 'kw-stone': 0.42, 'kw-office': 0.5, 'gulf-band': 0.16, 'kw-flats': 0.18, 'gulf-sand': 0.16, 'gulf-shed': 0.2 }, ac: 0.6 },
    // Towers of flats behind the Gulf Road
    shore: { at: [[1450, -1350], [1150, -1300], [1750, -1000], [1850, -1500], [1700, -520]], mix: { 'kw-flats': 0.75, 'gulf-glass': 0.2, 'kw-stone': 0.18, 'gulf-band': 0.12, 'gulf-villa': 0.4, 'gulf-sand': 0.25 }, ac: 1 },
    // The souq and the low streets round it
    mubarakiya: { at: [[-290, -66], [-470, 130], [-120, 130], [-330, 330], [-60, -330]], mix: { 'kw-souq': 0.8, 'kw-office': 0.5, 'kw-salem': 0.2, 'gulf-glass': 0.3, 'kw-stone': 0.3 }, ac: 1.2 },
    // Banks and offices of the 1970s to 90s
    centre: { at: [[60, 60], [-560, 640], [-250, 800], [33, 568], [350, 800], [300, 500]], mix: { 'kw-office': 0.75, 'kw-salem': 0.3, 'kw-stone': 0.35, 'gulf-glass': 0.42, 'gulf-band': 0.2, 'gulf-sand': 0.25, 'gulf-shed': 0.2 }, ac: 1.3 },
    // Fahad Al Salem Street: long brown blocks over arcades, glass towers behind
    qibla: { at: [[-1000, 1250], [-1180, 1330], [-800, 1000], [-1150, 1560], [-1450, 1480]], mix: { 'kw-salem': 0.85, 'kw-office': 0.4, 'gulf-glass': 0.6, 'kw-stone': 0.4, 'gulf-band': 0.15, 'gulf-sand': 0.15 }, ac: 1.6 },
    // Ministries and banks between the old town and the sea: pale precast and tan stone
    seif: { at: [[360, -520], [120, -650], [-600, -300], [-900, 250], [-1080, 620], [500, -1050]], mix: { 'kw-stone': 0.6, 'kw-office': 0.45, 'gulf-band': 0.15, 'gulf-glass': 0.2, 'gulf-villa': 0.2, 'gulf-sand': 0.2 }, ac: 0.2 },
    bneid: { at: [[2188, 330], [2150, -150], [2450, 100], [2350, 560], [2620, 520]], mix: { 'kw-flats': 0.9, 'gulf-glass': 0.12, 'kw-office': 0.12, 'gulf-villa': 0.5, 'gulf-sand': 0.2 }, ac: 1.2 },
    // The garden suburbs outside the first ring road
    villas: { at: [[2108, 1113], [2500, 1150], [1600, 1650], [900, 1720], [2300, 1600], [150, 1800]], mix: { 'gulf-villa': 0.85, 'gulf-sand': 0.3, 'kw-flats': 0.3, 'kw-office': 0.2 }, ac: 0.6 },
    dasman: { at: [[2050, -1150], [2050, -700], [2300, -1300]], mix: { 'gulf-villa': 0.7, 'kw-stone': 0.3, 'kw-flats': 0.3, 'gulf-sand': 0.25 }, ac: 0.4 },
  },
  styles: {
    'gulf-glass': { cols: ['#3f8f88', '#2f6d9c', '#4f8fa8', '#5a9a8c', '#35588a', '#6f8c99', '#7f979f', '#4a7f9c'], frame: '#c9cccb', high: [26, 1e4], crown: ['plain', 'screen', 'plain', 'step', 'fins', 'mast'] },
    'gulf-band': { cols: ['#e4e1d8', '#d9d6cd', '#d6c8ac'] },
    'gulf-villa': { cols: ['#e2d3b4', '#d8c4a0', '#e9e2d2', '#cdb692', '#e6d9b8', '#d9d4ca'] },
    'gulf-sand': { cols: ['#d8c49e', '#cdb68f', '#ddcba9', '#d9bf8c', '#c9b594'] },
    // Tan or pinkish stone with small deep windows, and pale precast: the offices of the ministries
    'kw-stone': { like: 'gulf-band', high: [15, 170], floor: 3.7, cols: ['#cfbb9f', '#c7b190', '#d9cbb3', '#cbb3a0', '#e0d7c6', '#b39c80', '#c9c2b4'], faces: ['kwHood', 'gfDeep', 'gfPunch', 'bands'], wall: 'panel', crown: ['plain', 'plain', 'step'], far: 'painted', wear: 0.2, ac: 0 },
    // Blocks of the 1970s and 80s: bands of windows between short fins, coolers, shops behind columns
    'kw-office': { like: 'gulf-concrete', high: [9, 62], cols: ['#dedbd1', '#cfc3ab', '#d9d0bc', '#bfa786', '#c7bba4', '#e0dacb'], faces: ['kwFins', 'kwHood', 'gfDeep', 'gfArch', 'kwFins'], arcade: 0.65, fins: 0.2, ac: 0.08, wear: 0.6 },
    // Fahad Al Salem Street, about 1960: grey-brown, loggias with odd panels, never without coolers
    'kw-salem': { like: 'gulf-concrete', high: [11, 34], area: [180, 1e9], floor: 3.3, ground: 5.2, cols: ['#b3a083', '#a8957a', '#bba98c', '#9f8d74', '#c2b294'], faces: ['kwBlock'], arcade: 1, fins: 0, ac: 0.12, wear: 0.95 },
    // Flats: tan, yellow, a red-brown or grey-blue one here and there
    'kw-flats': { like: 'gulf-beige', high: [11, 190], floor: 3.3, cols: ['#d8bb84', '#d2b78f', '#c8a586', '#e0d2b4', '#dccaa6', '#cbb494', '#a9695a', '#b7c0c4', '#e3ddcf', '#c0a47e'], wear: 0.45, ac: 0.06 },
    // Two storeys of plastered shops, yellowish like the restored souq
    'kw-souq': { like: 'gulf-concrete', high: [0, 15], area: [0, 1e9], ground: 4, cols: ['#d9bd84', '#d4b67e', '#dcc592', '#cfae78', '#d8c8a6'], faces: ['gfArch', 'gfPunch', 'gfPunch'], wall: 'plaster', arcade: 0.45, fins: 0, ac: 0.12, wear: 0.4 },
    'kw-mall': { like: 'gulf-band', low: false, bay: 13, floor: 46, ground: 0, high: [1e5, 1e6], cols: ['#e3cfb8'], faces: ['kwMall'], wall: 'panel', crown: ['plain'], far: 'painted', wear: 0.1, ac: 0, arcade: 0 },
    'kw-mirror': { like: 'gulf-glass', ground: 0, high: [1e5, 1e6], cols: ['#8ea3b0'], frame: '#aab2b6', faces: ['gfPlain'], crown: ['plain'] },
    'kw-shut': { like: 'gulf-band', ground: 0, high: [1e5, 1e6], floor: 3.7, cols: ['#e8dcc4'], faces: ['gfPunch'], wall: 'plaster', crown: ['plain'], far: 'painted', wear: 0.2, ac: 0, arcade: 0 },
    'kw-park': { like: 'gulf-shed', low: false, bay: 8, floor: 3.2, ground: 0, high: [0, 60], area: [1500, 1e9], far: 'painted', cols: ['#cfc3aa'], faces: ['kwPark'], wall: 'concrete', wear: 0.6, shops: 'concrete-balconies' },
  },
  houses: { ...known, ...plain, ...Object.fromEntries(Object.entries(parks).map(([id, colour]) => [id, { ...PARK, colour }])) },
  else: [[9, 'gulf-sand'], [15, 'kw-souq'], [45, 'kw-office'], [1e4, 'gulf-glass']],
  stone: ['#e3d6bb', '#d9c8a6', '#ece6da'],
  roof: ['#c6bda9', '#b9ae9a', '#d2cabb'],
  far: { land: '#bcab8a' },
};
