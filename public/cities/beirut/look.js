// How Beirut's ordinary houses look, by district and by map id. What the fields mean: ../README.md ("look, field by field").
// Colours: read from 4 to 8 Mapillary street photos per district (the main tones of the walls, grouped by similarity; sky, trees and deep shade left out).
// Shares of each kind of house, how often a balcony is closed in and so on are judged by eye from the same photos. Districts without photos borrow from the nearest one that has.
import { LOOKS, MIX, EXTRA } from '../../places/beirut.js';

/** Weights: number of the paint in PAINT (public/wide/far-style.js) -> weight; style -> weight. */
const DISTRICTS = {
  hamra: { at: [[-2080, -20], [-1400, -150], [-2900, 300]], paint: { 0: 2, 2: 3, 3: 4, 4: 4, 5: 3, 6: 2, 7: 2, 11: 2, 23: 2, 19: 1, 20: 1, 18: 1 }, mix: { 'concrete-balconies': 0.58, 'modern-white': 0.27, 'modern-glass': 0.06, 'ottoman-old': 0.06, 'solidere-stone': 0.03 }, sun: 0.42, shut: 0.06, cloth: 0.12, ac: 0.16, cable: 0.35, wear: 0.7, band: ['#8f8a80', '#96665a', '#dcd8cb', '#c9c6b8', '#6d6a64'] },
  verdun: { at: [[-1990, 1150], [-3000, 1200]], paint: { 0: 3, 10: 5, 11: 2, 26: 5, 27: 3, 24: 1 }, mix: { 'concrete-balconies': 0.6, 'modern-white': 0.18, 'modern-glass': 0.1, 'solidere-stone': 0.12 }, sun: 0.14, faces: ['ribbon', 'fins'], shut: 0, cloth: 0.04, closed: 0.5, ac: 0.06, cable: 0.05, wear: 0.35, rust: 0.05, banded: 0.9, band: ['#f0ede3', '#f0ede3', '#ebe5d6', '#7a5a45'] },
  elias: { at: [[-1200, 1257], [-700, 600]], paint: { 2: 2, 3: 4, 4: 5, 5: 5, 6: 3, 7: 1, 24: 2, 17: 1 }, mix: { 'concrete-balconies': 0.88, 'modern-white': 0.05, 'ottoman-old': 0.07 }, sun: 0.4, faces: ['crate', 'louvre', 'louvre', 'fins'], shut: 0.12, cloth: 0.24, ac: 0.18, cable: 0.55, wear: 1.15, rust: 0.4, band: ['#c9c6b8', '#dcd8cb', '#a19d92', '#8f8a80'] },
  tariq: { at: [[-924, 2370], [-650, 1750], [-1500, 3000]], paint: { 0: 2, 7: 1, 10: 5, 11: 4, 12: 3, 8: 2, 23: 3, 4: 1, 14: 1, 18: 1 }, mix: { 'concrete-balconies': 0.9, 'modern-white': 0.05, town: 0.05 }, sun: 0.1, shut: 0.12, cloth: 0.36, ac: 0.24, cable: 0.8, wear: 1, band: ['#d0c8b7', '#b98a70', '#e4e0d2', '#cf9d62'] },
  gemmayzeh: { at: [[900, 60], [1300, -20]], paint: { 7: 3, 8: 2, 10: 3, 11: 2, 14: 2, 16: 2, 17: 2, 18: 2, 0: 1, 21: 1 }, mix: { 'concrete-balconies': 0.42, 'ottoman-old': 0.33, 'solidere-stone': 0.13, 'modern-white': 0.1, 'modern-glass': 0.02 }, sun: 0.12, shut: 0.75, cloth: 0.2, ac: 0.12, cable: 0.7, wear: 0.9, band: ['#dcd8cb', '#b98a70', '#c0a988'] },
  mikhael: { at: [[1894, -190], [2350, 250]], paint: { 7: 4, 8: 4, 9: 2, 10: 2, 11: 2, 13: 2, 19: 2, 20: 2, 17: 1, 21: 1, 22: 1, 14: 1 }, mix: { 'concrete-balconies': 0.62, 'ottoman-old': 0.24, 'solidere-stone': 0.08, 'modern-white': 0.06 }, sun: 0.1, shut: 0.6, cloth: 0.3, ac: 0.2, cable: 0.85, wear: 1.1, band: ['#beb89d', '#a68570', '#dedab8', '#8f8877'] },
  sassine: { at: [[1294, 924], [1500, 1300], [1100, 600]], paint: { 24: 6, 25: 4, 26: 4, 0: 3, 5: 1, 19: 1 }, mix: { 'concrete-balconies': 0.76, 'modern-white': 0.1, 'modern-glass': 0.12, 'ottoman-old': 0.02 }, sun: 0.42, faces: ['punch', 'punch', 'ribbon'], shut: 0.05, cloth: 0.12, ac: 0.14, cable: 0.35, wear: 0.75, rust: 0.12, banded: 0.4, band: ['#dcd8cb', '#6e655b', '#c9b59b'] },
  achrafieh: { at: [[700, 1100], [500, 700]], paint: { 0: 3, 1: 2, 2: 2, 3: 2, 7: 2, 10: 3, 11: 3, 13: 1, 16: 1, 18: 2, 17: 1, 21: 1 }, mix: { 'concrete-balconies': 0.66, 'modern-white': 0.19, 'ottoman-old': 0.1, 'modern-glass': 0.03, 'solidere-stone': 0.02 }, sun: 0.18, shut: 0.35, cloth: 0.18, ac: 0.14, cable: 0.45, wear: 0.7, band: ['#dcd8cb', '#c0a988', '#b98a70'] },
  badaro: { at: [[1016, 2092], [1300, 2700]], paint: { 0: 4, 1: 3, 10: 3, 11: 2, 12: 1, 13: 2, 5: 2, 14: 1, 23: 2, 18: 1 }, mix: { 'concrete-balconies': 0.72, 'modern-white': 0.2, 'solidere-stone': 0.05, 'modern-glass': 0.03 }, sun: 0.36, shut: 0.1, cloth: 0.16, ac: 0.16, cable: 0.3, wear: 0.6, band: ['#8c705a', '#8c705a', '#9b7d62', '#edecde'] },
  bourj: { at: [[3140, 200], [3300, 1100], [2900, -300]], paint: { 14: 4, 15: 3, 16: 4, 18: 3, 17: 3, 19: 1, 0: 3, 10: 3, 12: 2, 8: 1, 21: 1 }, mix: { 'concrete-balconies': 0.88, town: 0.08, 'modern-white': 0.04 }, sun: 0.2, shut: 0.2, cloth: 0.42, ac: 0.3, cable: 1, wear: 1.05, band: ['#d2ab94', '#e4e0d2', '#b98a70', '#d2ab94'] },
  south: { at: [[-200, 4500], [-1800, 5000], [900, 4000], [0, 7500]], paint: { 10: 4, 11: 4, 12: 3, 4: 3, 5: 2, 3: 2, 13: 2, 14: 1, 18: 1, 23: 3 }, mix: { 'concrete-balconies': 0.86, town: 0.1, 'modern-white': 0.04 }, sun: 0.06, shut: 0.1, cloth: 0.38, ac: 0.24, cable: 0.9, wear: 1.05, band: ['#c9c6b8', '#c0a988', '#b98a70'] },
  hills: { at: [[3000, 3300], [2800, 5200], [3600, 2300]], paint: { 0: 3, 10: 3, 11: 3, 3: 2, 7: 2, 13: 1, 16: 1, 23: 2 }, mix: { 'concrete-balconies': 0.8, 'modern-white': 0.12, town: 0.08 }, sun: 0.12, shut: 0.1, cloth: 0.2, ac: 0.16, cable: 0.4, wear: 0.7, band: ['#dcd8cb', '#c0a988'] },
};

// Landmark-size ordinary buildings that need more than a style: window layer, stepped top floors, blank screen panel.
const SPECIAL = {
  478039557: { layer: 'lattice', steps: 3, depth: 3, topCol: '#ebe9e3', topLayer: 'modBig', terrace: true }, // tan screens, white stepped top
  483042237: { layer: 'finWin', col: '#e6e4dd', plain: true, panel: true }, // white punched frame with a huge blank screen
  484930989: { layer: 'bands', plain: true, steps: 2, depth: 3, topCol: '#c3c8c9', topLayer: 'bands', cage: '#c6cbcc' }, // open grey metal lattice
  1436679301: { layer: 'ribbon', plain: true, base: 'glassA', baseCol: '#6b9db8', bands: [[-0.35, 1.35, 0, 0.6]] }, // SEG: cream stone bands, dark ribbon windows, blue glass base
  478033085: { layer: 'modBig', plain: true, bands: [[-0.2, 0.05, 0, 1.45], [0.05, 0.98, 1.31, 1.45]] }, // rounded white balcony bands
};

export const look = {
  whole: true, // nothing of ../gulf.js is mixed in
  districts: DISTRICTS, houses: LOOKS, special: SPECIAL,
  high: [[0.2, 'modern-glass'], [0.55, 'modern-white'], [1, 'concrete-balconies']], // over 48 m
  old: ['#dfcfa8', '#d9b98c', '#cfa07e', '#e2d3b4', '#c9b98f', '#d6b8a4', '#c8bfa6'], // plaster of 'ottoman-old'
  bareSides: true, // sides without a street before them are often blank walls
  core: { mix: MIX, skyline: EXTRA.skyline, noTurret: 223137115 /* Le Gray: landmarks/legray.js draws its turret */, arcades: [25578628, 30907191, 38186591, 38186590, 38186589, 223137121, 223137140] }, // the hand-made centre
};
