// The sites made from this one codebase. `npm run deploy` publishes Beirut Standoff, `npm run deploy:cities` the site with the other cities.
//   home    the address, for share links and link previews. null: not chosen yet, and then the site can be built and tried but not published
//   hosts   where visits are counted (public/stats.js)      cities   what it shows, the first one is what visitors see first; ids from public/cities/index.js
//   out     the folder it is built into, the same as in its wrangler file
export const SITES = {
  beirut: { id: 'beirut', name: 'Beirut Standoff', home: 'https://beirutstandoff.app', hosts: ['beirutstandoff.app', 'www.beirutstandoff.app'], cities: ['beirut'], out: 'dist' },
  // City Drive is a working title. Once the name and domain are known: change `name`, `home` and `hosts` here, and `name` and `routes` in wrangler.cities.jsonc.
  cities: { id: 'cities', name: 'City Drive', home: null, hosts: [], cities: ['dubai', 'manama', 'kuwait'], out: 'dist-cities', about: 'Drive, walk and explore Dubai, Manama and Kuwait City, built from real maps. Every car is unlocked. A free browser game.' },
};
