// Assembles the neighbourhood from its modules. Also name labels and the minimap image.
import { remember } from './wide/core.js';
import * as THREE from 'three';
import { WORLD_R, onRoad } from './world.js';
import { buildBridges } from './places/airport.js';
import * as render from './render.js';
import * as landmarks from './landmarks/index.js';
import * as facades from './facades.js';
import * as ground from './ground.js';
import * as bigroads from './bigroads.js';
import * as props from './props.js';
import * as actors from './actors.js';
import * as people from './people.js';
import { buildHorizon } from './horizon.js';

/** Small floating text: a slim place marker, or a speech bubble. Game.fitText sets its size and fade every frame. */
export function textSprite(text, { bubble = false, dot = '#ffffff' } = {}) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), size = 40, font = `600 ${size}px "Avenir Next", "Segoe UI", system-ui, sans-serif`;
  x.font = font; const label = text.length > 30 ? text.slice(0, 29) + '…' : text;
  c.width = Math.ceil(x.measureText(label).width) + (bubble ? 56 : 84); c.height = bubble ? 84 : 68; x.font = font; x.textBaseline = 'middle';
  if (bubble) { x.fillStyle = '#fffdf8'; x.beginPath(); x.roundRect(2, 2, c.width - 4, 66, 30); x.fill(); x.beginPath(); x.moveTo(c.width / 2 - 11, 66); x.lineTo(c.width / 2, 82); x.lineTo(c.width / 2 + 11, 66); x.fill(); x.fillStyle = '#20262b'; x.fillText(label, 28, 37); }
  else { x.shadowColor = 'rgba(8,14,20,.85)'; x.shadowBlur = 11; x.fillStyle = dot; x.beginPath(); x.arc(28, 34, 9, 0, 7); x.fill(); x.fillStyle = '#fff'; for (let i = 0; i < 2; i++) x.fillText(label, 52, 36); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false })); s.renderOrder = 50; s.userData.ratio = c.width / c.height; s.scale.set(c.width / c.height, 1, 1);
  return s;
}

/** Every module may load images or models before the world is built. */
export async function preload(w) { await Promise.all([render, landmarks, facades, ground, bigroads, props, actors].map((m) => m.preload?.(w))); await w.wide?.preload(); }

/** What every place needs, fetched while the player still reads the menu. A failure here is quiet: loading a place tries again and reports it. */
export const early = () => Promise.all([people, ground, props, bigroads].map((m) => m.preload())).catch(() => {});

/** Builds the city in steps, so that the browser can breathe and tidy its memory in between. */
export async function buildScenery(scene, w, rest = () => {}) {
  landmarks.buildLandmarks(scene, w); if (w.wide) remember(scene); await rest(); // first: it marks the buildings it draws itself as `custom`
  const g = ground.buildGround(scene, w); await rest(); const big = bigroads.buildBigRoads(scene, w); await rest();
  if (w.bridges) buildBridges(scene, w, onRoad(w.roads));
  facades.buildFacades(scene, w); await rest();
  props.buildProps(scene, w, g);
  big.plant(scene.userData.props); // masts, hedges and trees share the props' level-of-detail field
  if (w.wide) { w.wide.coreHeight = g.heightAt; w.wide.start(scene); } else buildHorizon(scene, w); await rest();
}

/** Top-down map image used by the minimap. */
export function paintMap(w) {
  const k = 1.5, R = WORLD_R + 60, c = document.createElement('canvas'); c.width = c.height = R * 2 * k;
  const x = c.getContext('2d'); x.scale(k, k); x.translate(R, R);
  const poly = (pts) => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); };
  x.fillStyle = '#e8e4da'; x.fillRect(-R, -R, 2 * R, 2 * R);
  for (const a of w.areas) { x.fillStyle = { water: '#a5cfe3', sand: '#eee0b8', dirt: '#ddd0b6', plaza: '#f2eee4', parking: '#dcd9d2' }[a.kind] || '#c4d9ab'; poly(a.pts); x.fill(); }
  for (const b of w.buildings) { x.fillStyle = b === w.home ? '#ffb347' : b.landmark ? '#dcb77c' : '#d0cabd'; poly(b.pts); x.fill(); }
  x.lineCap = x.lineJoin = 'round';
  const wide = (r) => (r.kind === 'service' ? 3 : Math.max(5, r.width * 0.85));
  for (const [col, more] of [['#b9b2a2', 1.6], ['#ffffff', 0]]) for (const r of w.roads) if (r.drivable) { x.strokeStyle = col; x.lineWidth = wide(r) + more; poly(r.pts); x.stroke(); }
  return { canvas: c, k, R };
}
