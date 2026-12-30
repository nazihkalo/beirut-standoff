// Which site this copy of the game is. On your own computer: Beirut Standoff with every city, so all of them can be tried.
// cloudflare/build.mjs writes this file anew for each site it builds, from cloudflare/sites.mjs.
export const SITE = { id: 'local', name: 'Beirut Standoff', home: 'https://beirutstandoff.app', hosts: ['beirutstandoff.app', 'www.beirutstandoff.app'], cities: ['beirut', 'dubai', 'manama', 'kuwait'], standoff: true };
