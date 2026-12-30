// The sites made from this one codebase. `npm run deploy` publishes Beirut Standoff, `npm run deploy:mishwar` Mishwar, a map of the region with every city to explore.
//   home    the address, for share links and link previews. null: not chosen yet, and then the site can be built and tried but not published
//   hosts   where visits are counted (public/stats.js)      standoff   the protest, the three factions, patrols, tanks, leaderboard and ad boards. Without it Beirut is a city to explore like the others
//   cities   what it shows, the first one is what visitors see first; ids from public/cities/index.js
//   out     the folder it is built into, the same as in its wrangler file
export const SITES = {
  beirut: { id: 'beirut', name: 'Beirut Standoff', home: 'https://beirutstandoff.app', hosts: ['beirutstandoff.app', 'www.beirutstandoff.app'], cities: ['beirut'], standoff: true, out: 'dist' },
  // Until mishwar.fun is bought it lives at the free address in `trial`, which visits are not counted on. Then: set `home` to https://mishwar.fun, and add "routes" to wrangler.mishwar.jsonc.
  mishwar: { id: 'mishwar', name: 'Mishwar', arabic: 'مشوار', home: null, trial: 'https://mishwar.nazihkalo.workers.dev', hosts: ['mishwar.fun', 'www.mishwar.fun'], cities: ['beirut', 'dubai', 'manama', 'kuwait'], standoff: false, out: 'dist-mishwar', about: 'Pick a city in the Middle East, take any car and go for a drive. Beirut, Dubai, Manama and Kuwait City, built from real maps. A free browser game.' },
};
