# Beirut Standoff

**Play it: [beirutstandoff.app](https://beirutstandoff.app)**

[![Protesters and security forces face off on a street in Beirut, a traveller carries a suitcase over a barricade on the airport road, then a taxi passes the Al-Amin Mosque](docs/preview.gif)](docs/film.mp4)

*Click the preview for the full film (72 seconds, no sound).*

A third-person browser game on the real streets of central Beirut. Join the protesters or the security forces in a street standoff, try to get home as a driver stuck in the traffic behind it, get a suitcase to or from the airport, or skip all that and live in the open city: join a side, switch sides, and take any vehicle you like.

The game is inspired by the protests of December 2026. The people, the battle and its outcome are invented.

| Downtown, beside the Al-Amin Mosque | The road up to the Grand Serail |
| --- | --- |
| ![Protesters behind burning barricades beside the mosque](docs/downtown.jpg) | ![Protesters facing the Grand Serail](docs/serail.jpg) |

It is made with three.js and plain JavaScript modules. `npm start` serves them as they are, with no build step; only the online version is bundled when it is published. The map ships with the game (OpenStreetMap, ODbL; shop names from Overture Maps).

## Run it yourself

    npm install
    npm start        # then open http://localhost:4173
    npm test

Needs Node 22 or newer. When you drive around the city, delivery jobs can be written by Claude through a signed-in Claude Code command line, using its own
config folder (`~/.claude-personal`), and this counts toward that plan's usage. Without it, the game uses built-in jobs. Set `MISSION_MODEL` to change the model (default: haiku).

## Controls
WASD move or drive, Shift run, Space jump or handbrake, E get in or out, T autodrive to the next stop, F photo, V real street photo, N map, 1 to 9 choose an answer when you talk to somebody,
H horn, R retry a failed stop, drag (or J and L) to look, M sound on or off (a button shows at the start for a few seconds; later it is in the Esc menu), Esc menu. On phones there is a thumb stick (push it all the way to run, a little less to walk) and buttons; a gamepad should work but is untested.

## Beirut standoff

The start screen offers both sides of the standoff: a five-minute contest over one street in central Beirut, inspired by the protests of December 2026. You join the protesters or the security forces and push the front line to the other side's end, or hold more than half the street when time runs out. A briefing lists four goals for your side, and an orange arrow marks the next one. After the result you can keep playing in the same street, with no clock or goals, and start another mission from the pause menu.

| Key | Protester | Security forces |
| --- | --- | --- |
| F or click | Throw a Molotov | Shoot tear gas |
| Q | Shoot fireworks | |
| R | Place burning tires | Push people with the shield |
| G | Gas mask | Gas mask |
| E | Throw the tear gas back | Get in or out of the carrier or tank |

The people, the battle and its outcome are invented. People who lose their nerve fall back and return. People who are run over or hit fall down, without blood. The yellow flags use an invented green wreath, not the movement's emblem. `standoff-rules.js` has the rules, `standoff.js` runs the match, and `standoff-models.js` has the outfits, vehicles, fire and smoke.

## The open city

You first choose where to start on the map: where you left off, a base, a person with a job, a sight you have found, or any spot you click. After that nothing here has an order. Three sides have a base on the map: the protesters, the security forces, and the Valets, who are invented.
Each has jobs, a perk and a rank, and each remembers what you did. Helping one side costs you with its rival, some jobs let you decide who gets the goods, and a side you betray too often throws you out.
You can take any vehicle, including the tank. Eight corners each have a flag to raise, and they pay you while you hold them, but the other sides take them back. Six people on the street hand out taxi shifts, races, photo walks, drifting and errands, and small things come up as you pass.
The map (N, or click the small one) shows all of it. Set a marker there, or pay $20 for a taxi to a sight you have found.

On the live site the eight corners are shared by everyone. A flag one player raises changes the city for all of them, each corner earns its side a point a minute, and at midnight in Beirut the side with the most points wins the day. Flags stay up overnight; points start over.
When one side holds five corners or more, its rivals sometimes send a street crew, which is not a player, and the game says so. A local copy has no shared war: there the game itself plays the other sides.
`public/war.js` has the rules, used by both the page and the server. To try it on your own computer: `node cloudflare/build.mjs && npx wrangler dev --local --host localhost:8787`.
The share window offers eleven pictures (`public/share.js`, `public/assets/cards/`). Each has its own link, such as `/c/mosque`, so WhatsApp or X shows the chosen picture; `cloudflare/build.mjs` makes those pages.
On foot, press I for an IQOS break (`public/iqos.js`): load the stick, wait for the lights, two puffs. It is only a joke and changes nothing in the game. Drivers and travellers can do it too; protesters and security forces in a standoff cannot.

Behind the menu, landmarks of the city take turns (`public/backdrop.js`, pictures in `public/assets/title`). Visitors who ask for less motion or save data see one still picture. To add one, take it with `tools/city/shot.mjs`, with the landmark right of the middle, and add it to `VIEWS`.

The start page also has a Matcha Girl. She plays in the open city, but with a day of her own (`public/girl-rules.js` for the words and places, `public/girl-day.js` for the scenes): hold a pose at Pilates, order a matcha, then gossip with two friends at a table in Saifi Village. Her looks are in `public/girl.js`, and her make-up and clothes are painted in the shader of `public/people.js` (suit 5). She is invented, and so are the studio and the matcha bar. Her bag carries no brand. Her visits save no money or standing, so they never touch your own game.
`city-rules.js` has the rules and the jobs, `city.js` runs them, and `atlas.js` is the map.

## All of Beirut

The open city covers the whole town: from the port and the Corniche round Raouche and Ramlet el Baida to the airport, and inland past Achrafieh, Bourj Hammoud and the southern suburbs. Every road joins one network, so you can drive from the Grand Serail to the airport.
Downtown is the hand-made map it always was. The rest is baked into squares of 240 m (`public/places/city`), and `public/wide/` builds those around you as you move and forgets them behind you. Each layer of a square has its own file: `ground.js`, `decks.js` (bridges and tunnels), `buildings.js`, `shops.js`, `props.js`, `sea.js`, `far.js` (everything further away) and `landmarks/`, with one file per part of town. The top of `wide/index.js` explains how a layer works, and `wide/landmarks/index.js` how to add a landmark. The standoff and airport missions keep their own small maps.
To bake the map again: `node tools/city/fetch.mjs` downloads the sources into `.cache` (needs `duckdb`), then `node tools/city/bake.mjs` rebuilds `public/places/city`. After every bake, in this order: `node tools/city/decks-tight.mjs` (narrows bridges that touch houses), `node tools/city/roadsigns.mjs` (overhead signs on the big roads), `npm run pack` (joins the squares into `public/wide/city.pack`, the one file the game downloads) and `node tools/city/farland.mjs` (the land in the far distance; needs Chrome). If roads or the coast changed, `node tools/city/startmap.mjs` draws the start page's map again (needs Chrome too). Forget the pack and players keep the old map; `npm test` notices. `heights.mjs` and `patches.mjs` hold corrections by hand. `node tools/city/shot.mjs` takes pictures of any spot, `find.mjs` looks things up in the raw map, and `photos.mjs` fetches street photos to compare with.

## Sharing

The start screen, the pause menu and the end of a mission can share a link with a picture of the game. After a mission the link carries your time (`/?side=protest&place=downtown&beat=95000`), and your friend sees it as the time to beat.
The time in a link is not checked, so anybody can edit it. It never reaches the leaderboard. See `public/share.js`.

## Friends

Every shared link carries the code of whoever shares it (`?ref=`). Opening it makes the two people friends. The Friends window (start page and pause menu) shows who is online and what they are playing, and a friend can be invited: Join leads to the same mission, or to the same street corner in the open city. An invitation to somebody who is away waits for a day. Each player can have a name and a picture. Until somebody adds a picture, they have a cat drawn from their code (`public/cats.js`): the same code always gives the same cat, and nothing is stored.
There are no accounts to sign up for. The first time somebody shares, opens Friends or comes through a friend's link, `cloudflare/friends.mjs` (a Durable Object with its own database) makes them a profile, and their browser keeps the secret key to it. Somebody who clears their browser, or plays on another device, starts with a new one.
The owner can look at everybody at `/players`, with the password of `/ads/review` (`ADS_ADMIN_KEY`): pictures, names and numbers in a table that sorts by any column. It lists profiles, so not people who only play and never share or open Friends. The three counts started on 30 December 2026, with 0 for those who already had a profile.
`public/friends-rules.js` has the rules and the words, `public/friends.js` the page. Like the leaderboard, friends exist only online; to try them on your own computer: `node cloudflare/build.mjs && npx wrangler@4 dev --local --port 8787`, then open `localhost:8787` and `127.0.0.1:8787` as two different players. A link shared from a local copy leads to the real site, so copy only its `?ref=` part.

What PostHog counts about it, never with a code or a name:

| Event | When | Details |
| --- | --- | --- |
| `share_opened` | the share window opens | `from` (start, pause, mission_end, friends), `role` |
| `shared` | a share button is used | `via` (copy, device, whatsapp, telegram, x, save), `card`, `from`, `role`, `challenge`, `has_ref` |
| `referral_opened` | somebody arrives through a friend's link | `new_here`: never played before |
| `friend_added` | that made a new friendship | `new_here` |
| `referral_played` | they start their first game after it | `new_here`, `role` |
| `friends_opened`, `friend_invited`, `invite_answered`, `friend_removed`, `profile_picture`, `profile_deleted` | what the names say | |

`shared` counts a tap on WhatsApp, Telegram or X, not whether the message was sent.

## Where things are
- `server.mjs`, `fetchkit.mjs`: address search, map download, mission writer. Only reachable from this computer.
- `shops.mjs`, `public/shops.js`, `public/storefronts.js`: real business names, which wall each goes on, and how it looks.
- `public/world.js`: map data to buildings, roads, routes and collisions.
- `public/scenery.js` puts the 3D world together from `facades.js`, `facadekit.js`, `ground.js`, `bigroads.js`, `props.js`, `horizon.js`.
- `public/landmarks/`: hand-built models of real Beirut landmarks (the Mohammad Al-Amin Mosque, cathedrals, Martyrs' Square, the Egg and more).
- `public/places/beirut.js`: what real photos show about 250 Beirut buildings: style, colour, floors.
- `public/people.js`, `cars.js`, `crowd.js`: people, cars, and what they do. `public/render.js`: shadows, bounced light, sunlight in the air, reflections on wet ground, eye adaptation, quality levels. `public/sky.js`: the sun and the clouds.
- `public/main.js`: the start page, and everything that starts, pauses or ends a game. It works before the game itself (`public/heavy.js`, with three.js) has arrived, so it may not import anything that needs three.js.
- `public/game.js`, `play.js`, `mission.js`, `screens.js`, `hud.js`: driving, walking, traffic, patrols, jobs, garage, screens.
- `tools/`: scripts that made some of the assets, kept for reference. Paths starting with BUILD/ and the source downloads are not included; the CREDITS.md files say where from.

## Privacy
The address goes to OpenStreetMap's Nominatim search, and its coordinates to public Overpass map servers.
Business names are read from Overture's public files, which only sees which part of the file was read.
Nearby place names go to Claude. Downloaded maps stay in `.cache/`, with coordinates in the file names; delete that folder to clear them.

Each live site counts visits and matches in its own PostHog project (`public/stats.js`, keys in `cloudflare/sites.mjs`): which mission and place, how long it took to load, how the match ended, which share button was used, how long a drive through an open city lasted and how many landmarks it found, errors in the game (the message and the line of code), and the usual browser, device, country and referrer details.
Once a day it also counts the date this browser first played, how many days it has played, and how many in a row (`public/streak.js`), to see how many people come back. Those dates are kept in the browser, where they also run the streak on the start page. No name or ID goes with them.
It counts shares and arrivals through shared links, but takes the friend's code out of every address first. It runs without cookies or an ID of its own, records no screens, and respects Do Not Track and Global Privacy Control. It is off on any other address, including a local copy.

The live site also shows how many people have the game open, and one score everyone shares: each finished mission moves today's street towards the side that won it, and it starts over at midnight in Beirut.
`cloudflare/street.mjs` (a Durable Object) keeps the date, that day's totals for protesters, security forces and travellers, the leaderboard, and which side holds each corner. It never stores who raised a flag. `public/today.js` is the part in the page.

The Leaderboard button on the start page opens the ten fastest wins of each mission. For each it keeps the name the player typed, the time, and which of the three places they played; no addresses. Only wins before the five minutes run out count, and a time longer than the server saw the mission last is refused. That stops simple tricks, not someone who writes their own client. Names are filtered in `cloudflare/names.mjs`; to take one off, add it to `REMOVED` there and deploy.
The count is hidden while fewer than five people are here. A local copy has neither, and if the counter cannot be reached the game plays on without it.

In the open city, players of the live site can see each other (`public/together.js`, rules in `public/together-rules.js`). `cloudflare/roam.mjs` (a second Durable Object, one per room of 60 people) passes on each player's typed name, clothes, vehicle and position in the game, and stores none of it. Names go through the same filter as the leaderboard, and there is no chat: players can only wave (G) and honk. Traffic, walkers, jobs and money stay separate for every player. The start page has a switch for it.
Each room takes a fixed number of messages per day (`BUDGET`), so that a busy day cannot use up the free plan and take the leaderboard down with it. After that everybody plays on alone until midnight UTC.

For friends (see above), `cloudflare/friends.mjs` stores a random code, a digest of the key, the name, the picture if they added one, the list of friends, open invitations, when somebody was last here, and three counts: visits, games started, and time online. Friends see the name, the picture, when somebody was last here and what they play; the owner sees all of it. No email and no address. Anybody can delete their profile in the Friends window; profiles without friends go after 60 days without a visit, all others after 400.

## Real street photos
Press V (Real on a phone) for the closest real photo, from Mapillary. It needs `MAPILLARY_ACCESS_TOKEN` in `.env`, here or one folder up. The token
stays on the local server, photos are not saved to disk, and nothing is sent to Mapillary until the view is first opened. Photos are CC BY-SA: keep the credit line.

## Buildings
Shapes come from OpenStreetMap: footprints, mapped heights, and detailed 3D parts where volunteers have added them. In central Beirut,
about 250 buildings also take their style, colour and floors from Mapillary street photos, and the main landmarks are modelled by hand.
Heights without a mapped value are estimates. Anywhere else, buildings get a plausible look, not their real one.

Google's 3D map is not used: it has no 3D coverage in Lebanon, and its terms do not allow turning its content into game models.

## Storefronts
Names come from OpenStreetMap and Overture Maps (an open business list). Overture entries below 60% confidence, marked closed, or pinned
to a generic city point are skipped, and offices, schools and clinics get no storefront. The name and rough spot are real; which wall it
hangs on, and the look of the storefront, are chosen by the game. Lists can be out of date.

## Known limits
- Downtown is flat, at sea level. Outside it the hills are real but start from there, so Achrafieh is some 10 m lower than it should be. Cliffs, beaches and embankments were shaped by hand.
- Only about 540 of the 69,000 buildings on the map have a mapped height. The others get a height that suits their part of town, and their fronts are invented.
- Most landmarks outside downtown were built from descriptions and map outlines, not measured. The airport, the hospital and many old houses are guesses in their details.
- Other cities work, but look generic: only central Beirut has been matched to photos.
- The public map servers are often busy and are not meant for a launched product.
- Map data © OpenStreetMap contributors, ODbL.
- Asset sources and licences: `public/assets/*/CREDITS.md`, and Credits in the game.

## Standoff: places and roles

Three places ship with the game (`public/places/index.js`): downtown, in front of the Al-Amin Mosque; the Grand Serail, from Riad al-Solh Square up to the palace (`public/landmarks/serail.js`); and the airport road just north of the airport roundabout (`public/places/airport.js` adds the raised highway bridge, the sign and the planes). A place can pin its street (`street`), otherwise the game picks the widest straight one. Three roles everywhere: protester, security forces, and a driver stuck in the traffic behind them (`public/jam.js`). Airport Road has two more, one each way between the airport and the city: moped, suitcase through both lines on foot, getaway car (`public/traveller.js`, models in `public/traveller-models.js`). A link can go straight in: `/?side=protest|forces|driver|landed|flight&place=downtown|serail|airport`.

## Phones

Touch devices get a lighter game (`public/lite.js` decides, `public/device.js` does the work): half-size pictures from `public/assets-s`, smaller shadows, and no second copies in memory. Run `npm run small` after changing a picture. Add `?lite=1` or `?lite=0` to the address to force either version.

## Online version (Cloudflare Workers)

Live at https://beirutstandoff.app. The domain's HTTP/3 setting should stay off: on some Lebanese networks it downloads about eight times slower than HTTP/2.
The code makes two sites, listed in `cloudflare/sites.mjs`: Beirut Standoff with Beirut only (`npm run deploy`), and Mishwar with every city to explore, on a map of the region (`npm run deploy:mishwar`). To look at either one without publishing: `node cloudflare/build.mjs beirut|mishwar`, then `npx wrangler@4 dev`, with `-c wrangler.mishwar.jsonc` for the second. `npm start` shows Beirut Standoff with all cities. The map of the region is drawn by `node tools/city/region.mjs`; run it again after adding a city.
`npm run deploy` builds and publishes the game after `npx wrangler@4 login`. `npm run photo-key` stores the Mapillary token as a secret, and `npm run seed-maps` copies
the maps saved in `.cache` online, so those places load even when the free map servers are down. The code is in `cloudflare/`; `sources.mjs` is shared with the local server.
Differences: missions are the built-in ones (the writer needs a Claude login on the computer that runs the game), and Overture shop names cover central Beirut only.

`cloudflare/build.mjs` bundles the code with esbuild (run `npm install` once to get it) and gives every file under `/v/` an address made from its content: code file by file, pictures and maps folder by folder. Browsers keep those for good, so a second visit asks again only for the page. After a change, only what changed gets a new address, and a page left open from before the change loads itself again when it misses something. The build stops at an address of a picture or map that it does not know: write such addresses out from `assets/<folder>/` or `places/<folder>/`. Errors in the statistics still name our own file and line: `spots.json` translates them.

## Advertising

Players see rented ads on the big billboards and the street panels, and can open the advertiser's page from the pavement. About one free board in four says "Your ad here" and leads to the shop. The pages:

- `/ads/`: the shop. It says who plays, shows an uploaded picture on a real board, and takes the booking in three steps: the ad, where and how long, details.
- `/ads/my`: what an advertiser sees: where the ad hangs, views, time in view, page openings. It opens with a private link, there are no accounts. A lost link cannot be sent again.
- `/ads/review`: yours. Approve, refuse or take down ads. You get an email for every new booking, and a reminder two days before it lapses: one that waits six days is dropped, and nobody is charged.

Prices, discounts, the contact address and what counts as a view are in `public/ads/rules.js`. Launch prices are $5 to $15 a week for a whole neighborhood (`TIERS`); single boards, deals and the ready-made choices (`PACKS`) follow from them. To raise them later, compare them with the views per neighborhood that the shop shows. The server is `cloudflare/ads.mjs` (a Durable Object), the boards in the game are `public/ads/boards.js`.

**Players and comments in the shop** are in `public/ads/audience.js` and are edited by hand. The board views on the page are live, the rest is not. For fresh numbers, run this in PostHog's SQL editor and change the dates with them:

    SELECT uniq(distinct_id) AS visitors, uniqIf(distinct_id, event = 'game_chosen') AS players, countIf(event = 'game_chosen') AS games,
      uniqIf(properties.$geoip_country_code, properties.$geoip_country_code != '') AS countries, uniqIf(distinct_id, properties.$device_type = 'Mobile') AS phones
    FROM events WHERE properties.$host = 'beirutstandoff.app'

The preview pictures are in `public/assets/ads`, with the corners of their boards in `public/ads/scene.js`.

**Try it:** `npm start`, then open `/ads/`. A local copy runs in practice mode: nobody pays, and the password of `/ads/review` is `practice`. To try the payment page, start it with a Stripe test key in `STRIPE_SECRET_KEY`; live keys are refused.

**Open it online:** ad space stays closed until all three secrets are set with `npx wrangler@4 secret put NAME`:

- `STRIPE_SECRET_KEY`: from Stripe.
- `STRIPE_WEBHOOK_SECRET`: from a webhook in Stripe that sends `checkout.session.completed` to `https://beirutstandoff.app/api/ads/stripe`.
- `ADS_ADMIN_KEY`: a long password you choose for `/ads/review`.

For the emails about new bookings, also set `ADS_NOTIFY` to your own address. It must be a confirmed destination address in Cloudflare's Email Routing. `/ads/review` has a button that sends a test.

The shop shows the address in `CONTACT`, `ads@beirutstandoff.app`. Turn on Email Routing for the domain in Cloudflare and forward it to your own inbox first, or mail to it is lost.

The card is only authorised when somebody books, and charged when you approve.

**When boards move:** boards are placed by code, so a new city bake or a change to the street furniture can move them. Run `node tools/city/adspots.mjs --check`, and again with `--lite` for the phone version, before a release: it lists boards that are gone. Without `--check` it writes the new list, `public/ads/spots.js`.

## Credits and rights

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. Business names from [Overture Maps](https://docs.overturemaps.org/attribution/). The map of the whole city comes from [Geofabrik's](https://download.geofabrik.de/asia/lebanon.html) copy of OpenStreetMap, and its hills from [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) ([sources](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)). The mosque's calligraphy and carved inscription are edited from a [Mapillary photo](https://www.mapillary.com/app/?pKey=4384105954957090) by kaartcam and stay under CC BY-SA 4.0, as do pictures that show them. Other sources and licences are listed in `public/assets/*/CREDITS.md`.

## Music

The security forces hear the Lebanese Army's anthem (`army-anthem.mp3`) softly for their first 20 seconds, then more faintly near their armour. `anthem()` in `public/standoff-rules.js` sets how loud. It is only downloaded for that side.
