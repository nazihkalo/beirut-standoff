// The Matcha Girl's day: Pilates, matcha, gossip. The words and the places, without any drawing. Everybody in it is invented.
import { nearestNode, inRing } from './world.js';

export const GIRL_DAY = { id: 'girl', by: null, title: 'A Very Busy Day', giver: 'You, to your phone', pay: 300, intro: 'Pilates, matcha, the girls. I have not sat down since I woke up. At eleven.',
  steps: [{ do: 'go', at: 'pilates', scene: 'pilates', text: 'Walk to your Pilates class' }, { do: 'go', at: 'matcha', scene: 'matcha', text: 'Get your matcha. You earned it' }, { do: 'go', at: 'saifi', scene: 'gossip', text: 'Meet the girls in Saifi Village' }],
  outro: 'Baba sent the transfer. He says it is for the month. He is so funny.' };
/** Where the day happens, [lat, lon], and how much open ground it needs. The studio and the matcha bar are invented. */
export const STOPS = { pilates: { at: [33.89655, 35.5056], name: 'Core Values Pilates', room: 2.7 }, matcha: { at: [33.8957, 35.5074], name: 'Matcha Habibi', room: 2 }, saifi: { at: [33.8944, 35.5084], name: 'The girls', room: 2.1 } };
/** Spoken in bubbles, which hold 30 letters. */
export const CLASS = ['And breathe in, habibti.', 'Smile. The mirror is watching.', 'Hold it. Think of summer.', 'Last one. I lied. Two more.'];
export const ORDERS = [
  { label: 'Oat milk, less ice, extra matcha', cost: 9, say: 'So, a glass of grass.' }, { label: 'Sugar free, with two pumps of vanilla', cost: 11, say: 'Those two are not friends.' }, { label: 'Whatever is the most expensive', cost: 24, say: 'Same one. Bigger smile.' },
];
export const GOSSIP = [
  { ask: 'Finally. Sit. Tell us everything.', topics: [
    { label: 'Karen is engaged. Again', say: 'Karen is engaged. Again.', back: ['No! To the same one?', 'Same ring. New guy.'] },
    { label: 'Jad was at the gym with his mother', say: 'Jad trains with his mother.', back: ['Does she lift?', 'More than him, haram.'] },
    { label: 'Lea says her lips are an allergy', say: 'Lea says it is an allergy.', back: ['We all have that allergy.', 'Mine was $300 a side.'] },
  ] },
  { ask: 'Shu kamen? What else?', topics: [
    { label: 'Maya is moving to Dubai, for real this time', say: 'Maya is moving to Dubai.', back: ['That is her third goodbye.', 'I am out of goodbye dresses.'] },
    { label: 'My ex watched my story in four seconds', say: 'My ex saw it in 4 seconds.', back: ['Obsessed.', 'I timed it too. Obsessed.'] },
    { label: 'Somebody wore my dress to the wedding', say: 'She wore MY dress.', back: ['The green one?!', 'We never speak to her again.'] },
  ] },
];
/** The nearest open ground: off the road, away from walls and other people, and in sight of a street. */
export function clearing(world, road, [lat, lon], room, away = []) {
  const [x0, z0] = world.toLocal(lat, lon), near = world.buildings.filter((b) => b.pts.some(([x, z]) => Math.hypot(x - x0, z - z0) < 170));
  for (let i = 0; i < 6000; i++) {
    const r = 1.1 * Math.sqrt(i), a = i * 2.4, x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r; if (world.walls.resolve(x, z, room).hit || away.some((o) => Math.hypot(o.x - x, o.z - z) < 9)) continue;
    let ok = !road(x, z); for (let j = 0; j < 8 && ok; j++) ok = !road(x + Math.cos(j * 0.785) * room, z + Math.sin(j * 0.785) * room); if (!ok || near.some((b) => inRing(x, z, b.pts))) continue;
    const node = nearestNode(world.graph, x, z), n = world.graph.nodes[node]; if (Math.hypot(n.x - x, n.z - z) > 22 || world.walls.cast(n.x, n.z, x, z, 1.5) < 1) continue; return { x, z, node, h: Math.atan2(n.x - x, n.z - z) };
  } return null;
}
