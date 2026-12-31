# A city's own module

`public/cities/<id>/index.js` only collects the files below, so that several people can work on one city without touching the same file:

    export { sites } from './landmarks.js';   // landmarks.js joins landmarks-a.js, -b.js and -c.js; site contract in public/wide/landmarks/index.js
    export { look } from './look.js';
    export { streets } from './streets.js';
    export { shore } from './shore.js';
    export { map } from './map.js';
    export { day } from './wedding.js';       // optional, see below

- `look`: facades. Which styles, colours and floor heights the ordinary buildings get, by district and by map id; roofs; colours of the far view and any ridge behind the city.
- `streets`: ground and what stands and moves on it. Asphalt, kerb and paving colours, lane marking colours, tree kinds, lamps, name plates and overhead signs, parked cars and traffic (taxis!), clothes of the people, kinds of shops and street life.
- `shore`: sea colour, what the edge is made of (beach, rocks, quay, promenade and its railing), boats.
- `map`: districts, sights, places to begin, errands, loading tips, and the light (sun, haze).

Every field is optional: what a city leaves out falls back to a plain, believable default. Beirut's present values live in `public/cities/beirut/`.
The baking side (heights of known towers, ground patches, guesses) is `tools/city/cities/<id>.mjs`.

## Reaching the city from code

`main.js` fetches the city's module first, before the map and before any `preload()`. From then on there are two ways to the same object:

    wide.place                                          // in a layer: preload(wide), start(wide, scene), build(tile, wide)
    import { here } from '../cities/here.js';           // anywhere else: here.place. here.js imports nothing of the game, so there is no cycle

    place = { id, name, arabic, country, home, core, data, pack, box, sides,      // the entry in CITIES (index.js)
              look, streets, shore, sites, map }                                  // from the module. Never undefined: {} , [] and for map the plain default

- Read it inside a function, never at the top of a file: when a file is first read, no city has been chosen.
- `place` stays the same during a whole game. Leaving to the start page and starting another city changes it.
- A file that keeps something for longer than one game (materials, painted pictures, tables) registers for the change: `import { onCity } from '../cities/here.js'; onCity((place) => { cache.clear(); })`. It is called whenever a different city is entered, before its map loads.
- In a unit test: `await enter('beirut')`, or `here.place = dress(CITIES.beirut, { look: {...} })`.
- `core: 0` means `terrain.inCore()` is always false, `tile.core` is false for every square, `wide.coreRoads` is empty, `world.roads`, `world.buildings` and `world.areas` start empty. What downtown's own modules (`ground.js`, `bigroads.js`, `facades.js`, `props.js`) leave in `scene.userData` for the layers is made for an empty world by `public/wide/bare.js`, without anything of it being drawn.

## Baked files

In `place.data` (`places/<id>/`): `city.json roads.json heights.bin sea.bin far.bin tiles/`, the same as Beirut's. Also:

- `far-land.webp` and `far-land-s.webp`: the land from above (tools/city/farland.mjs), 4 and 8 metres a pixel. Beirut's stay in `public/wide/`. Without them the land gets one plain colour.
- `place.pack`: the squeezed file. Its id stands in `public/wide/city-pack-id.js` as `PACKS.<id>`. Without an id the game reads the plain files.
- `city.json` may have `green`: parks, water and sand in squares of 40 m for the map from far away, written like GREEN in `public/wide/atlas.js`, `(i1 - i0 + 1) * tile / 40` across, from the north-west. Without it parks show from closer by only.

## `map`, field by field

    export const map = {
      districts: {
        spell: { 'Name on the map': 'Everyday spelling' },
        more: [['Downtown', 'وسط', [[x, z], ...]]],      // big districts the map has no point for, metres from home
        leave: /^(Park)$/, quiet: /^(Mar )/ },           // names to drop; districts no joke is delivered to
      sights: [[mapId, 'Name', [x, z]?]],                // map ids from city.places (tools/city/find.mjs). [x, z]: where to stand if the middle is out of reach. Hand-made landmarks (`sites`) are sights by themselves
      starts: [{ id, name, note, at: [lat, lon] }],      // or x, z. The first one is where the game begins
      errands: [{ id, to: startId, name, text, yes, job }],   // long drives, same shape as in beirut/map.js
      events: [], contacts: [{ id: 'service|race|photo|drift|delivery', name, title, text }],
      tips: ['...'],                                     // on the loading screen
      words: { load, open, opened, welcome, sea, edge, radio, hello: [], cab: [] },   // single lines, see plain.js for the defaults
      light: { height: 42, from: 215, colour: [1, 0.86, 0.68], power: 8, haze: [0.7, 0.82, 1.0], glow: [1.6, 1.3, 1.0], clouds: 0.3 },
                                                         // height and compass direction of the sun in degrees, colour 0..1, radiance of the haze away from and towards the sun, share of clouds 0..1
      ridge: null,                                       // hills behind the city, see beirut/map.js. Flat cities leave it out
      start: { text, pic } };                            // the city's line on the start page, and a picture in public/assets (without ending)

More on some of them:

- `errands` may have `from: startId`: it is offered in that part of town only. `job` steps may use `at: 'town:<startId>'`.
- `stops: ['Name on the map', ...]`: places of `city.places` that deliveries may go to although their kind is not on the usual list. Prayer, graves, hospitals and schools never become stops, also not when listed.
- `sights` with `null` for the map id need `[x, z]`: for places the map does not list.
- `contacts` stand around the player and follow to other parts of town (`public/city-folk.js`). `photo` appears once the city has two sights. There is one postcard near each of the first eight sights.
- `ridge: { home: [lat, lon], crest: [[lat, lon, height], ...], shore: [[lat, lon], ...] }`, from north to south. It must lie east of the city.
- `light` is applied by `setLight()` in `public/sky.js` right before the scene is made. `HAZE` and the glow change with it, so shader text that contains them is put together inside a function (see `AIR()` in render.js), never in a constant.
- The colour of the land from above is `look.far.land`, used while there is no `far-land.webp`.
- Players of a city meet in `/api/roam?city=<id>`. The ids the server lets in are `OTHERS` in `cloudflare/worker.mjs`.
- `day` (next to `map`, not in it) is a function `(city) => object`: a story of its own with scenes, in the place where the Matcha Girl's day sits in Beirut (`public/girl-day.js` is the contract). Its `id` is the id of the contact that starts it, `spots()` gives the places its steps name, and `shoot(camera)` may move the camera while a scene runs. Manama has one: the wedding at La Fontaine (`wedding.js`, words and timing in `wedding-rules.js`). The link `/?wedding` goes straight to it, and `/?wedding=now` straight to the ceremony (`skip()`, which a contact with a `skip` text offers as well), in the light of `map.wedding`, on every site that has Manama.
- A new city also shows on the start page by itself, in the order of `CITIES`. Without `start.pic` its street map is drawn behind the title.
- Pictures for checking: `node tools/city/shot.mjs out.jpg lat,lon --city <id> --errors`; `--ui` shows the screen as the player sees it, `--page "/?city=<id>"` the start page.

# The looks of a city, field by field

`look`, `streets` and `shore` are plain objects. The layers read them through `look()`, `streets()` and `shore()` in `gulf.js`, which lays the city's part over the Gulf defaults that stand there (`LOOK`, `STREETS`, `SHORE`: read them, they are the best example of every field).

- Write only what differs. The merge goes two levels deep: part, group, field. `streets.shops.kinds` merges per kind, but one kind you name replaces the whole default entry of that kind; the same for a tree list. Lists are always replaced.
- `look.districts` replaces the defaults completely. A style you name in `look.styles` is laid over the default one field by field.
- `whole: true` switches the defaults off (Beirut only). The files in `beirut/` use some fields that are for Beirut alone; they are not listed here.
- Positions are metres from home, +x east, +z SOUTH, unless `[lat, lon]` is written. Colours are `'#rrggbb'`, `0xrrggbb` for cars and clothes, `[0..255 x 3]` for `plates` and `boards`, and reflectances 0..1 (linear, asphalt is about 0.08) for the ground. Use the notation of the default.
- Functions are called for many thousands of houses or metres: keep them small, no allocation.
- After a change: `node tools/city/shot.mjs out.jpg lat,lon --city <id> --street <deg> --errors`, and one picture from above.

## `look`, field by field

    export const look = {
      districts: {
        sheikhZayed: { at: [[x, z], ...],                 // a house belongs to the nearest point of all districts; borders are blurred by themselves
          mix: { 'gulf-glass': 0.6, 'gulf-band': 0.3, 'gulf-sand': 0.4 },   // shares of the styles. Only styles that fit the height and area of a house take part, so list some for low houses too
          paint: { '#d9c8a8': 3, '#e2d6bf': 1 },          // optional: wall colours and weights instead of the styles' own. Glass keeps its own
          ac: 1 } },                                      // how many window air conditioners: 0 none, 1 usual, 2 many
      styles: { 'gulf-glass': { cols: [...] },            // change a default style ...
                'my-tower': { like: 'gulf-glass', frame: '#8a7f6a', faces: ['gfFine'], crown: ['mast'] } },   // ... or make one from another
      houses: { [mapId]: { style: 'gulf-glass', colour: '#5f7f94', ... } },   // one house by its map id (tools/city/find.mjs)
      layers: { diamond: { glass: true, draw: (b) => {} } },   // own pictures of one bay, see below
      else: [[14, 'gulf-sand'], [60, 'gulf-beige'], [1e4, 'gulf-glass']],     // [up to this height, style] when nothing in the mix fits
      stone: ['#e6dcc6'],                                 // walls of places of worship without a hand-made model
      roof: ['#c9c2b3'],                                  // flat roofs
      far: { land: '#b9a888' } };                         // the plain land far away, while there is no far-land.webp

The styles that are there: `gulf-glass` (curtain wall towers), `gulf-band` (offices with bands of windows), `gulf-beige` (apartment blocks with balconies), `gulf-concrete` (blocks of the 1960s to 80s: deep fins, arcades, round arches), `gulf-sand` (low old houses with parapets and few windows), `gulf-villa`, `gulf-wind` (low houses with a wind tower), `gulf-shed` (malls and halls). Not in any default mix: `gulf-wind`. The plain styles `modern-glass`, `modern-white`, `concrete-balconies`, `town` also work; `ottoman-old` and `solidere-stone` are Beirut's.

Fields of a style. Those marked * may also stand in `houses`:

| field | meaning |
|---|---|
| `high`, `area` | `[from, to]`: height in metres and ground area in m2 of the houses that may get it |
| `bay`, `floor`, `ground` | metres: width of one bay, height of one floor and of the ground floor |
| `cols`, `tinted` | colours to draw from; `tinted: true`: they tint the glass and `frame` colours the metal, else they are the wall. In `houses` use `colour` |
| `faces`, `second` | pictures of a bay, one is drawn per house. `second`: the picture for the middle third of each front (balconies between windows) |
| `layer` * | this picture and no other |
| `frame` * | colour of the metal of a glass tower |
| `wall` * | what the wall between the bays is: `plaster`, `concrete`, `panel`, `metal` |
| `crown` * | in a style a list to draw from, in `houses` one: `plain`, `screen` (the glass runs on past the roof), `step` (two setbacks), `mast`, `fins` (blades up the whole front), `wall` (low parapet), or a function, see below. Under 45 m only plain and screen |
| `steps` * | setbacks of your own: `[[0.6, 3], [0.85, 3]]` = at 60 % of the floors 3 m in, at 85 % again |
| `floors` * | in `houses`: the true number of floors, if known (2.6 to 6 m each) |
| `plant` * | a louvred plant floor after every so many floors; 0 none |
| `light` * | red aircraft lights above this height in metres |
| `fins`, `arcade` * | shares 0..1: deep vertical fins; shops set back behind columns |
| `ac` | share of bays with a window air conditioner (times the district's) |
| `wind` | share with a wind tower on the roof |
| `low` | drawn as a low house: few windows, a gate, water tanks |
| `shops` | plain style of the ground floor: `modern-glass`, `modern-white`, `concrete-balconies` |
| `wear` | 0 new to 1 stained |
| `far` | `glass`, `white` or `painted`: what the view from far away draws |

From far away a tower over 40 m that stands in `houses` keeps its `style` (as glass, white or painted, see `far`) and, if painted, the nearest wall colour. Glass far away always has one colour.

Pictures of a bay (`faces`, `second`, `layer`): walls `gfPunch` two windows, `gfBalc` balcony with glass railing, `gfDeep` narrow windows between deep ribs, `gfArch` round arch, `gfSmall` one small window with bars, `gfScreen` carved screen, `gfPlant` louvres, `gfGate` wooden gate, `gfWind`; `ribbon`, `bands`, `modBig`, `modWin`, `finWin`, `flatWin`, `panel`, `punch`, `crate`, `louvre`, `lattice` from the common set; glass `gfGrid`, `gfFine` (close vertical ribs), `gfPlain` (frameless), `gfLine` (horizontal bars).

A picture of your own is `draw(b)` on a square of 512 x 512, top left is 0,0, one bay wide and one floor high; it repeats in both directions, so left must meet right and top must meet bottom.

    b.base('plaster' | 'concrete' | 'panel' | 'ashlar')            // the wall. Leave it out for glass
    b.rect(x, y, w, h, { c: '#cfcac0', t: 1, r: 0.6, h: 0.9 })     // c colour, t 0..1 how much of the house's colour it takes, r roughness (0.1 = glass), h depth (1 = outermost, 0 = deep inside)
    b.shape((c) => c.arc(256, 256, 90, 0, 7), { ... })             // any canvas path, same options
    b.window(x, y, w, h, { frame: '#4b3d30', nx: 2, bars: [0.3], sill: 1, arch: 1, deep: 0.3, curtain: 1, fw: 8 })   // glass with a room behind it
    b.grad(x, y, w, h, 'rgba(0,0,0,.5)', 'rgba(0,0,0,0)')          // painted shade

`{ glass: true, draw }` makes it a curtain wall: the house's colour tints the panes (r below 0.2) and the metal keeps its own colour. Each picture costs about 2 MB of graphics memory: at most six per city. A front is one rectangle however tall it is, so details belong in the picture, not in triangles.

A crown of your own, `crown: (k) => {}`, is called once per house with
`k = { b, ring, y, top, H, middle: [x, z], col, frame, layer, tone, bay, floor, r, runs, inset, lamp, B, T, q, L, hex, mul }`: `ring` the outline of the top storey, `y` its roof, `top` the height the map gives (stay below it unless the tower is known to be taller), `H` the height of the house, `r` a fixed draw 0..1. Tools:

    const small = k.inset(k.ring, 4); if (!small) return;          // the outline 4 m further in, null if it does not fit
    for (const run of k.runs(small)) k.B.strip(k.q, run, 0, run.L, k.y, k.y + 12, [0, 0, Math.round(run.L / k.bay), 3], k.layer, k.bay, 4, k.tone(1));   // a wall: from, to along it, bottom, top, [0, 0, bays, floors], picture, metres of a bay and a floor
    k.B.roof(k.T, small, [], k.y + 12, k.hex('#c9c2b3'));
    k.q.box(k.middle, [1, 0], [0, 1], -0.4, 0.4, k.y, k.y + 30, -0.4, 0.4, k.L.metal, [226, 226, 220], { back: true });   // centre, two directions, from/to along the first, bottom, top, from/to along the second
    k.lamp(k.middle[0], k.y + 30, k.middle[1]);                    // an aircraft light

Anything that needs more than that is a landmark, not a style.

## `streets`, field by field

### `streets.ground`: what lies on the ground

| field | meaning |
|---|---|
| `laid` | three lists of ten draws, for poor, ordinary and good streets: 0 cement squares, 1 plain tiles, 2 interlocking blocks, 3 chequers, 4 limestone, 5 basalt, 6 bare cement |
| `poor`, `good` | regular expressions on district names (`city.places`), null: all ordinary |
| `age` | years of the asphalt `[youngest, spread]` for main, middle and side streets |
| `painted` | painted kerbs: `[[a, b, c], [a, b]]`, main and middle streets, then side streets. Up to share `a` the first pair of `kerb.paint`, up to `b` the second, up to `c` the third, above it bare stone. `[[0, 0, 0], [0, 0]]`: no painted kerbs |
| `patched`, `relaid`, `broken` | 0 none to 1 as in Beirut: cracks and patches, strips of new asphalt, broken paving |
| `puddles` | true or false |
| `asphalt` `[new, old]`, `asphaltTint` | reflectance, and a factor for red, green, blue |
| `dust`, `earth`, `sand` | colours: what gathers at the kerbs, factor for bare earth, sand |
| `desert` | 0..1: how much of the open ground is sand |
| `yards`, `yard` | so many metres round a house are paved, and their tint |
| `blocks` | three colours of interlocking blocks: red, yellow, grey |
| `kerb` | `{ stone, paint: [[dark, light], ...], worn 0..1, piece }`: exactly three pairs of colours, one pair per street, see `painted`; `piece`: metres of one colour |
| `track` | regular expression: name of a race track area |

### `streets.marks`: paint on the road

`white` lane lines, `middle` between the two directions, `edge` along the kerb, `bump` speed bumps, `bumps` 0..1 how often, `bare` `[tertiary, smaller]` share of small streets without any (big roads always have them), `lanesFrom` metres: roads at least this wide get lanes. The number of lanes follows from the width in the map, also for six and more.

### `streets.stuff`: what stands beside the road

| field | meaning |
|---|---|
| `trees` | `{ sea, median, main, street, row, park, yard }`, each a list `[[kind, share], ...]` with kinds `date` (trimmed date palm), `palm` (untrimmed), `fan` (tall fan palm), `ficus`, `ficus2`, `olive` |
| `flowers` | `{ share, colours }`: beds on medians and in parks; colours are factors on a green leaf, 1 to 5 |
| `planted` | 0..1 planters on pavements |
| `parked` | up to these draws: saloon, hatchback, SUV, van, motorcycle |
| `paint`, `oldPaint` | colours of parked cars (repeat = more common) |
| `lampTall` | factor on the height of street lamps |
| `bins`, `lorries`, `untidy`, `dusty` | 0..1 |
| `neat`, `still`, `scrub` | `[[x, z, metres round it]]`: tidier quarters, places kept empty (memorials), wild shrubs |
| `barren` | `(x, z) => bool`: no greenery and nothing placed here (a port, a building site) |
| `packed` | `(road, x, z) => bool`: cars stand packed here |
| `fast` | `(road) => bool`: treat as a motorway: no parking, no bins. Motorways and trunk roads are that already |
| `guards`, `noGuard(road, tile)`, `noBlocks` | crash barriers along fast roads; `noBlocks: 1` no concrete blocks |
| `adverts` | exactly eight invented adverts `[ground, ground below, Arabic, Latin, ink, picture]`, picture: cedar, sun, cup, wave, moon, leaf. No real brands |

`wires`, `generators`, `rubbish`, `saved`, `cartons`, `airfield` are Beirut's: leave them false.

### `streets.shops`

Shops with a name on the map show that name. This is about all the others.

| field | meaning |
|---|---|
| `quarters`, `crowded` | `[[x, z, 0..1]]`: 0 expensive and quiet, 1 old and crowded; decides between `new` and `old` of each kind. `crowded` when the list is empty |
| `share` | how many houses have shops, by kind of road (`primary`, `residential`, ...) |
| `kinds` | `{ <kind>: { words, old, new, goods, seat, awn, sign, bg, front, room } }`. `words` over the door, `old` and `new` weights. The rest is optional, see `BASE` in `public/wide/shops-kinds.js`: `goods` things before the door, `seat` who sits there, `awn` share with an awning, `sign` board, light, paint, letters, stack, `front` glass, open, hatch, half, shut |
| `stations` | fuel stations `[x, z, angle or null, width, depth, 1 = the map has the canopy, 2 = another building stands there, 0, 'Name', 'Arabic', band]` |
| `bands` | `[[ground, ink]]`: colours of the stations' canopies; `band` above is an index into it |
| `strip` | `(x, z) => bool`: a street where every house has shops (a souq) |
| `hall`, `canopy` | regular expressions on street names: shops in every house; a concrete canopy over the pavement |
| `third` | `{ at: (x, z) => bool, words: { kind: 'word' } }`: a quarter where signs carry a third language |
| `bank` | the word over banks |
| `sits` | plastic chairs before the shops |

Kinds: dekkeneh (grocery), veg, furn (oven), bakery, express (tea and coffee counter), cafe, nargileh, roastery (spices), juice, butcher, snack, sweets, barber, phone, tailor, tools, plastics, garage, tyres, clothes, shoes, books, florist, exchange, laundry, lamps, furniture, optic, jewel, beauty, shut.

### `streets.people`

`looks` is everybody who walks about (repeat a name to make it more common); `men`, `old`, `women` for people who sit or work; `shoreMen`, `shoreWomen` by the water; `seated` `{ coffee, cafe, food, nargileh, dekkeneh: { women: 0..1, game: 0..1 } }`; `alike` a regular expression of clothes that may stand next to each other; `bumped` what somebody says who is run into; `usual`, `busy` `[[x, z, metres, 0..1]]` how full the pavements are; `shores`, `high` regular expressions on names of streets that are promenades or markets; `cart` a street cart by the sea.

Clothes: `kandura` (white robe, white ghutra, black cord), `kandura_red` (red checked shemagh), `kandura_old`, `kandura_cap` (robe and cap), `kameez` (long shirt and trousers), `worker`, `worker2`, `abaya`, `hijab`, `f_shirt`, `f_lady`, `f_tee`, `f_bob`, `f_pony`, `white`, `suit`, `tee`, `tee2`, `long`, `long2`, `denim`. Change one with `outfits: { kandura: { gown: [0xe9e8e4], scarf: [0xe6e5e1] } }`; the fields are at the top of `public/people.js`. Winter robes in Kuwait, for instance, are other `gown` colours.

### `streets.traffic`

`colours` of moving cars; `mix` `[['sedan', 0.3], ['hatch', 0.38], ['suv', 0.76], ['taxi', 0.9], ['van', 1]]` up to these draws; `taxi` `{ modern: true, liveries: [[body, roof], [body]], sign: [ground, ink, 'TAXI'] }`; `plate` `{ bg, strip: null or a colour }`. The default livery is Dubai's (sand with a coloured roof): **Manama and Kuwait must set their own from photos.**

### `streets.signs`

`plates` (street names): `{ on: 'post' | 'wall', bg, edge, ink, post, size: [half width, half height] }`, or null for none. The names come from the map, Arabic above Latin.

`boards` (overhead signs of the big roads): `{ far, near, edge, ink, steel }`, `far` is the ground for places outside the town, `near` for districts.

`places`: `[['Arabic', 'English', 1 = out of town | 0 = district, metres round the point, x, z, ...more x, z]]`. Where the signs stand and which way each lane goes is worked out from the road net. A place beyond the map is given as the point where its road leaves the game's own roads, about 60 m inside. In the browser console `(await import('/wide/shops-signs.js')).signList()` tells what each sign says.

## `shore`, field by field

| field | meaning |
|---|---|
| `edge` | what the coast is made of everywhere else: `quay` (a wall, with promenade and railing), `armour` (heaped boulders), `rock` (natural), `sand` |
| `edges` | `[['armour', x0, x1, z0, z1], ...]`: other edges inside a box; the first that fits counts |
| `beaches` | `[[x0, x1, z0, z1]]`: the coast in this box is a beach that slopes into the water |
| `promenade` | metres of paving behind a quay, 0 none |
| `rail` | `{ style, colour, foot: [two colours of the stone foot], piers: a stone pier every so many pieces, inset: metres from the edge, armour: also above boulders, skip: [[x0, x1, z0, z1]], only: [[...]] }`, `style`: `bars`, `tubes`, `glass`, `wall`, `none` |
| `water` | `{ deep: '#..', shallow, sandy: [r, g, b], clear: [from, to], pool: '#..', waves, surf }`. `shallow` over a dark bottom, `sandy` beside beaches, `clear` metres from land over which the shallow colour fades, `pool` inland water (fountains, lakes of the map's water areas), `waves` 0.05 (creek) to 0.3, `surf` 0..1 |
| `rock`, `boulder` | colours |
| `islets` | true: islands of the map get an edge too |
| `boats.piers` | `[['motor', 0.35], ['yacht', 0.75]]`: up to these draws, moored at the piers of the map; above the last one the berth is empty |
| `boats.skip` | `(x, z) => bool`: no boats at piers here |
| `boats.quays` | `[[kind, a boat every so many metres, x0, x1, z0, z1, rows]]`: boats alongside a quay, `rows` side by side. This is how dhows lie |
| `boats.at` | `[[kind, x, z, turn in radians, size]]` single boats |
| `boats.open` | `[[kind, how many, x0, x1, z0, z1]]` scattered over open water |
| `boats.ships` | `[['box' or 'bulk', x, z, turn, size]]` big ships far out |

Boats: `motor`, `fishing`, `dhow`, `abra` (small ferry with a roof), `yacht`. The coast itself (lagoons, canals, creeks, islands) comes from the map; there is nothing to draw for it.

## `sites`: hand-made places

Three lists, `landmarks-a.js`, `-b.js`, `-c.js`, so that three people can work at once. Split big ones into files of their own beside them.

    export const sites = [{ id: 'bab-al-bahrain', name: 'Bab Al Bahrain', at: [lat, lon], r: 40, replaces: [mapIds], build(A, ctx) { ... } }];

- `replaces`: ordinary houses that are left out. They must lie in the square (240 m) of `at` or in a direct neighbour.
- A tower mapped in parts: name the building in `replaces` and its parts go with it near by. Parts without a building of their own (`building:part` in find.mjs) can be named too. With `far`, name every part, because the far view knows no more than the ids: `find.mjs --city <id> "lat lon 60"` lists them.
- `far(A, ctx)`, optional: a lean shape for the view from far away. Squares are loaded up to 420 m around the player (260 m on phones); beyond that a site shows as the plain blocks of the map, unless it has `far`. Then the blocks of its `replaces` are left out and this shape stands there until the square is loaded. Same kit and same `ctx` as `build`, without `tile`, `buildings`, `wall` and `step`. Not a generator. Built for the whole city at once and always in memory: at most 1500 triangles and 3 materials. Use it for whatever shows above the roofs (Burj Khalifa, the sails, the Kuwait Towers), and keep its outline the same as the near one, so that nothing jumps.
- `ctx.distant(material)` is given to own meshes in `far` by itself: their haze is that of the far view.
- `r`: metres round it that stay free of street things. The site also becomes a sight on the map.
- `A` is the kit in `public/landmarks/arch.js`: `box cbox quad tri slab band wall face lathe sweep cornice column pilaster balustrade railing at sides`. The first argument is the material: `stone trim roof concrete egg glass frame dark iron plain canvas metal`; a name with `_` behind it (`trim_`) is small ornament without a shadow; the last is a tint. y is the height, z points towards the viewer in a wall's frame.
- `ctx = { wide, tile, scene, x, z, y, mats, w, buildings, wall(a, b, height), step(fn) }`: `x, z` is `at` in metres, `y` the ground there, `buildings` a map from id to the real outline (`pts`) and height: start from it. `wall` makes something solid. `step((dt) => {})` runs every frame while the square is there: allocate nothing in it.
- Own meshes go into `ctx.scene`. Their geometry is thrown away with the square, unless `mesh.userData.shared = true` says that other squares use it too. Materials are never thrown away: make each one once per file, not once per build.
- `build` may be a generator: `*build(A, ctx) { ...; yield; ... }`. Yield at least every 2 ms.
- `preload(wide)` may load pictures, through `grab` and `texture` in `public/grab.js` only.
- Facade pictures on a tall tower: use `look.houses` with a `layer` and a `crown` function first. A tower of its own shape should repeat a small texture, not draw every window. About 60,000 triangles are plenty for the biggest landmark, 15,000 for an ordinary one.
- `ctx.buildings` holds the houses and parts of this square, its neighbours and whatever else is loaded.
- Mosques, palaces and memorials: respectful, closed to cars (`wall`), and no portraits or flags with slogans.

## Budget: what is already used

Measured with the plain stubs, desktop and `--lite`. Still pictures from the street: 0.2 to 0.7 M triangles, 85 to 320 calls. Highest value during a drive, when shadows and reflections are drawn again in the same picture: up to 1.52 M and 413 calls in Dubai, 1.34 M in Kuwait, 1.32 M in Manama; `--lite` up to 0.56 M and 200 calls. Page memory after `--gc`: 550 to 595 MB (it differs by about 30 MB from run to run), 140 to 190 with `--lite`. About 350 MB of that are the shared pictures of walls and people, which every city needs, so the goal of 600 MB is nearly used up on desktop: a landmark should add no picture larger than 512 x 512, and nothing that stays in memory twice.
