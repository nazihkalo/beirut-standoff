// The sites made from this one codebase. `npm run deploy` publishes Beirut Standoff, `npm run deploy:mishwar` Mishwar, a map of the region with every city to explore.
//   home    the address, for share links and link previews. null: not chosen yet, and then the site can be built and tried but not published
//   hosts   where visits are counted (public/stats.js)      standoff   the protest, the three factions, patrols, tanks, leaderboard and ad boards. Without it Beirut is a city to explore like the others
//   stats   the public key of its own PostHog project. A new project needs "cookieless server hash mode" turned on in its settings, or it drops every visit without an error
//   cities   what it shows, the first one is what visitors see first; ids from public/cities/index.js
//   out     the folder it is built into, the same as in its wrangler file
export const SITES = {
  beirut: { id: 'beirut', name: 'Beirut Standoff', home: 'https://beirutstandoff.app', hosts: ['beirutstandoff.app', 'www.beirutstandoff.app'], stats: 'phc_CrDUVx3oHMGeZ2JnzwfKeCqBEQmMMgWN4pQwDYxNtxQj', cities: ['beirut'], standoff: true, out: 'dist' },
  mishwar: { id: 'mishwar', name: 'Mishwar', arabic: 'مشوار', home: 'https://mishwar.fun', hosts: ['mishwar.fun', 'www.mishwar.fun'], stats: 'phc_mSKWTZvEcNds7TX3uRNjWupgRpL2RSxMxk2UNb6sLMhb', cities: ['beirut', 'dubai', 'manama', 'kuwait'], standoff: false, out: 'dist-mishwar', about: 'Pick a city in the Middle East, take any car and go for a drive. Beirut, Dubai, Manama and Kuwait City, built from real maps. A free browser game.' },
};
