# Galli Run: handoff (29 Dec 2026)

Online since 29 December: the simple version (commit 069247a). What is described here is the big upgrade after it; it goes online only when the user says so.

Open-world browser game set in the real Kathmandu Valley. Moved from
`~/.t3/scratch/2026-12-27-i-m-thinking-of-creating-fea92d9d` (left there as a backup, do not edit it).

## What the user asked for

- As realistic and beautiful as possible, well beyond Vice City. They rejected a blocky, toy-like build outright.
- Streets, bends, junctions and building footprints stay exactly as OpenStreetMap has them.
- The whole valley inside and around the Ring Road, all of it on the map, with famous places as detailed models.
- Good characters, vehicles that are easy to steer, traffic, aircraft, jobs, sound, different light and weather.
- Runs well on a wide range of devices. Friends can play together through a private link (see "Playing with friends").
- The GitHub repo is public (asked for on 28 Dec 2026). Every push to `main` also puts the game online at https://sanjay-29218.github.io/galli-run/ (`.github/workflows/pages.yml`), so do not push unless they ask. Keep other people's reference photos out of git.

## Where things are

`npm run build` writes `dist/Galli-Run.html`, one offline file. It also writes `dist/site/`, the same game in pieces for the internet (`GALLI_SITE=1` for a build with `GALLI_OUT`). `npm test` checks data, routes, movement, walls, riding and the hand-built places without a browser (about 8 s).

`ENGINE.md` explains every module, the coordinates, the texture ids, the budgets and the rules for several people working at once. Read it first. `src/places/CONTRACT.md` and `src/landmarks/CONTRACT.md` explain how a famous place is built.

Data: `scripts/fetch-osm.mjs` → `scripts/osm.mjs`/`prepare.mjs` → `data/valley.bin` (276,983 buildings, roads, water, parks, trees). Raw downloads stay in `research/`, not in git.

## Controls

W A S D or arrows move and steer · Shift sprint, or descend in the air · Space jump, hand brake on wheels, climb in the air · E get on, in or off, pick up a fallen bike · J or left mouse button punch · K kick · L or right mouse button block · Q dodge · F start the job here · H horn · G radio (in cars) · O photo mode · T auto-run to the goal · M map · C view · N sound · P speed meter · R restart. Touch: left thumb is the stick, buttons do the rest; fight buttons appear when an opponent is close.

On a computer the mouse turns the view without a button held (`src/mouse-look.js`, browser pointer lock). Play and any click on the street take the mouse; V gives the cursor back; Esc pauses; the map, menus and photo mode free it. "Mouse turns the view" and "Mouse speed" are in Settings. Where the browser refuses pointer lock, plain movement turns the view and the window sides keep turning it. With the setting off, dragging turns it as before. Shift-click to walk needs the free cursor.

People no longer step aside for a player who steers by hand (they still do for auto-run and for one standing still). `src/bump.js` holds the contact rules: a walk makes them stumble, a jog shoves them, a sprint knocks an adult down and costs 2 health. Children, monks and seated sellers never fall. A person remembers bumps for 30 seconds and gets angrier; from the third, some men fight, others leave, and never during a job. `src/scold.js` shows the bubbles and plays the voices, `src/scold-lines.js` has the lines, `scripts/voices.mjs` packs the recordings. "People talk back" in Settings turns bubbles and voices off.

Adults at zero health leave the fight immediately and stay down. Walkers give them room and witnesses back away. After a minute, distant bodies are recycled out of view. Above six, the oldest unseen body goes first. Vehicle impacts injure from about 22 km/h and can kill outright at 40 km/h in a car or 48 km/h on a motorbike. Pedal cycles and running into people cannot kill. The saved “Blood” setting controls spray, stains and spreading pools, including the player’s knockout. It starts on.

People see a vehicle coming (`dodge` and `reflex` in `src/people.js`). Below about 18 km/h they step aside; faster, many freeze or leap too late and are run over. The horn (H) warns them early enough to get away. Children, monks and everyone else `vulnerable` excludes always escape. Hitting someone costs a car 5 % of its speed and a motorcycle 14 %.

## Playing with friends

Up to eight people share a private `#room=` link: they see each other walk, ride and fight, wave, and pick from 12 fixed messages. No accounts, no free text, nothing stored. `src/net/` is the game side, `server/` the Cloudflare Worker that passes the messages on (`server/README.md` has deployment and the free daily limits). Without the server the game plays as before.

## Test flight

In a local copy (or online with `#fly` at the end of the address) X, or Pause and then "Test flight", frees the camera: a list of places, hours, rain, "From above", "Walk here", and "Copy this spot" for reporting a fault. `src/fly.js`.

## Tests

| Command | What it does |
|---|---|
| `node scripts/check.mjs` | Data, walking, riding, places. Must always pass. |
| `node scripts/drive.mjs [kind…\|extra]` | Drives every vehicle at random through real streets, tight parking, getting out by water, being set down inside a block. No browser. |
| `node scripts/lanes-check.mjs` | Walks every mapped street near the famous places both ways; nothing may block one. |
| `node scripts/play-fly.mjs out` | Test flight over every built place; `PICTURES=1` saves a picture of each, `PLACES=0,8` picks some. |
| `node scripts/net-check.mjs`, `play-friends.mjs out` | Rooms, limits and messages against a local Worker; two players in the page. |
| `node scripts/passages-check.mjs` | Archways where a lane runs under a building: walk and drive each both ways. |
| `node scripts/places-check.mjs` | Famous places stream in one step per picture without a gap. |
| `node scripts/air.mjs`, `flight-check.mjs` | Random flights, take-off, landing, stalls. |
| `node scripts/traffic-check.mjs`, `dodge-check.mjs` (traffic gets round a stopped player), `ends-check.mjs` (traffic you drive along with does not stop where its route ended), `missions-check.mjs`, `animals-check.mjs`, `sound-check.mjs`, `light-check.mjs` | One per system. |
| `node scripts/play.mjs out` | Every famous place and four road spots in the real page with real keys, a screenshot and the frame rate at each. |
| `node scripts/page-check.mjs out` | Welcome dialog, even motion, restart in the air, stranded plane, losing the graphics chip. |
| `node scripts/hitch.mjs` | The longest picture when something happens for the first time. |
| `node scripts/soak.mjs` | Laps of the valley; memory must settle. |
| `node scripts/perf.mjs` | Frame times on desktop and in a phone-sized window with a 4× slower processor. |
| `node scripts/jobs-play-check.mjs` | Every job except the fight, the album and the flags, played from its real start to its end by Auto and by three scripted people (careful, good, quick), in Node without traffic or people. Writes `checks/jobs-play/table.md` with times against medals and pay. About a minute. |
| `node scripts/jobs-page-check.mjs out id:keys,id:touch,id:auto` | The same for a few named jobs in the real page at real speed, with traffic and people. |
| `node scripts/play-jobs.mjs out` | One job of every kind from start to finish in the page. |
| `node scripts/play-air.mjs out` | Boards the helicopter, flies, lands, takes a taxi. |
| `node scripts/chauffeur.mjs out taxi x,z x,z hour seconds rain` | Drives a real route with the keys and logs stops, frame times and screenshots. |
| `node scripts/profile.mjs walk\|moto\|taxi\|heli` | Where the time of a frame goes. |

| `node scripts/elbow-check.mjs`, `people-check.mjs out` | Nobody walks through the player, each other or stalls: sums without a browser, then crowds at six places in the page. |
| `node scripts/mouse-check.mjs` | Mouse look, buttons, V, map, pause, settings and the refused case. Headless browsers never grant pointer lock, so it uses a stand-in; `--window` opens a real window and takes over the mouse. |
| `node scripts/run-over-check.mjs` | Drives at people fast, slowly, with the horn and at protected people, and counts who is hit. |
| `node scripts/bump-check.mjs`, `play-bump.mjs` | Bump rules without a browser, then 90 collisions in the page with pictures in `checks/bump`. |
| `node scripts/fight-check.mjs`, `fight-play-check.mjs`, `play-fight.mjs` | Health, combos, whether thinking beats mashing one key, crashes into walls and parked cars; the same with real keys in the page. |
| `node scripts/death-check.mjs`, `play-death.mjs` | Lethal hits, protected roles, vehicle speeds, passing and recycling. Headless pictures of contact, rest and eight seconds later go in `checks/death`. |
| `node scripts/crash-check.mjs out` | Head-on, rear and side crashes with moving traffic; nothing may end up inside anything. |
| `node scripts/shops-check.mjs` | Signs with OpenStreetMap names. |
| `node scripts/open-check.mjs old.html` | Opening times, old and new build in turn. |
| `node scripts/early-check.mjs out` | Presses Play at once and mashes keys while crowd and traffic are still arriving, on desktop and a slow phone. Look at its pictures: the numbers alone once passed with no city. |
| `node scripts/drawn-check.mjs out` | Everything on screen is drawn where the game says it is: crowds, aircraft, traffic police, rides. Run it after any change to matrices. |
| `GALLI_SITE_DIR=dist/site node scripts/site-check.mjs faults` | The online folder: second visit, missing and stalled packs, no connection, phone, quality hook. `speed old.html` with `RATES=40,12` or `RATES=4g` measures times and bytes. `ONLY=offline,phone` picks cases. |
| `node scripts/arrive-check.mjs old.html` | When people, traffic and the last shader arrive after an instant Play, old and new build in turn. |
| `node scripts/fallback-check.mjs out` | The same without workers, without `DecompressionStream`, and in Safari's engine (`WEBKIT=path/to/pw_run.sh` if Playwright's own copy is missing). |
| `node scripts/long-check.mjs [seconds] [ms] [route…]` | The slowest pictures of a ride and the functions they were spent in. Build with `GALLI_PLAIN=1` for readable names. Start here when something stutters. |
| `node scripts/tiles-check.mjs [out.json]` | A hash of every tile's geometry at seven places and the time tile building takes. The hash must not change when only speed was the aim. |
| `node scripts/houses-check.mjs` | Neighbouring houses differ, setbacks stay inside their plots, commercial fronts fit. |
| `node scripts/compare-builds.mjs a.html b.html …` | Milliseconds per picture of several builds, measured in turn in one browser. `QUALITY`, `VIEWS`, `ROUNDS`. Run it on a quiet machine after every change to a shader. |
| `node scripts/nan-find.mjs eye at [hour]` | Watches one view for invalid (black) pixels and names the mesh that draws them. |
| `node scripts/gpu-check.mjs`, `gpu-pictures.mjs`, `cpu-check.mjs` | Graphics and processor cost of fixed scenes, old and new build in turn. |

Browser checks use `GALLI_OUT` to pick the build to test.

`node scripts/duty-check.mjs` checks taxi duty from the nearest stand, Auto against the player's own pin, and a job that cannot start. `node scripts/traffic-view-check.mjs Kalanki` counts the vehicles one can see: about 10 of the 12 it asks for, in both the build of 29 Dec 02:48 and today's.

## Known limits

- A loop with a variable count in the big surface shader (`src/surfaces.js`) makes every pixel slower, 4.5 ms on an M4. Use fixed counts.
- Look at Medium and Low too when the ground, water or light changes: they have their own branches (`LEVEL`), and most players get them.
- Medium and Low have plainer water. Narrow old lanes are slow to drive, and the camera comes close to walls there. The mirrors of the cars show a painted street.
- Never run on a real phone. The phone case is a phone-sized window on this Mac.
- When Play is pressed the moment the page opens, the square is empty at first: bikes arrive after about 1.5 s, people after 3 s, traffic after 4 s. Waiting on the title for a few seconds hides this.
- Only a small part of the footprints have a mapped height or floor count; the rest are estimates from area, street and neighbourhood.
- Sides of famous places that no reference photo showed are approximate.
- Mapped businesses use OpenStreetMap names on original signboards. Locations are estimated from footprints and nearby streets. Unmapped shops use generic trade labels. Refresh with `node scripts/fetch-shops.mjs` then `node scripts/shops.mjs` and verify with `node scripts/shops.mjs --check`.
- Ground height comes from a 30 m survey smoothed to a 32 m grid, so short steep ramps are gentler than in life. The simulation itself is flat: height is added when drawing, and slopes only change speed.
- The map is L-shaped: the Ring Road area, plus a wing along the Araniko Highway to Thimi and Bhaktapur. The countryside beyond is scenery, with its measured shape (`src/range/`).
- The Kalanki underpass and flyovers are drawn at street level.
- Streets, engines, horns, bells, birds and rain are CC0 or CC-BY recordings, many from Nepal (`assets/CREDITS.md`). Still synthesised: the radio, the title music, Tihar lamps and damaru, the turbine and the turbo.
- Fight moves are animated by hand in `src/fight-pose.js`: the avatar library has no recordings of fighting.
- Traffic can still bunch up for a while at the busiest old-town junctions.
- After the map changes, bake in this order: `scripts/prepare.mjs` → `passages-check.mjs --bake` → `facades.mjs --map` → `src/dressing-layout.js` → `scripts/straits.mjs` → `missions-check.mjs --bake` → `src/land-use.js` → `src/land-layout.js`. After places or ground change: `scripts/terrain.py` (needs numpy, scipy, tifffile, imagecodecs) → `scripts/far-land.mjs` → `scripts/mountains.py` and `scripts/mountains.mjs` → `terrain-check.mjs`. Building numbers of the first 248,583 must stay as they are; new areas are appended. `scripts/east-check.mjs old-valley.bin` proves it.
- Weather and the time of day are simulated. Nothing is fetched while playing.

- Raising the level in Settings gives the finer picture at once; the closest vehicle models come with the next visit, and Settings says so.
- After a change from High to Low the fine wall picture stays in memory (about 100 MB) until the next visit.

## Next steps

1. Try it on a real budget Android phone and an iPhone.
2. The rest of Patan's and Bhaktapur's courtyards, Changu Narayan, Budhanilkantha.
3. Flyovers and underpasses: ground height is real (`src/terrain.js`, baked by `scripts/terrain.py` from `research/valley.tif`), but every road lies on the ground. Kalanki's underpass is still at street level. `research/heights-valley.json` holds building heights, not terrain.

### Order of a release

1. Publish the room server first (`server/README.md`). Pages already open keep working with it: it translates new vehicles and gestures for them. A new page on the old server also works, but friends then see the old vehicles and no gestures.
2. Then push the page, as one squashed commit. The local `safety/shared` branch is a private history of snapshots and is never pushed.
3. Pages that were open before learn of the new version by themselves (`replaced` in `src/open-start.js`): on the title they start it, in play they say so.

## Credits to sort out before publishing

- OpenStreetMap needs visible credit (it is in the corner of the game and on the map).
- Avatars: Microsoft Rocketbox, MIT, licence in `assets/LICENSE-ROCKETBOX.md`. Everything else is in `assets/CREDITS.md`.
- `sky.hdr` is Poly Haven's Table Mountain 1 (Pure Sky), CC0 (matched by MD5).
- Some façade textures are AI-generated images, prompts in `assets/PROMPTS.md`.
- Some big inputs (`rb-*.zip`, `research/osm/`, `valley.tif`) and the reference photos are on disk but ignored by git, so a new worktree won't have them.

## Loading over the internet

Online the one HTML file arrives a piece at a time, and the game starts before the end of it is there. Anything read synchronously (`galliBlobSync`) must be in the first tier of `scripts/build.mjs`, before `galliOpen.start()`. `node scripts/stream-check.mjs` serves a build at four speeds and checks that the 3D city starts; `node scripts/live-check.mjs` plays the public page. Opening the file from disk never shows this kind of fault, so run stream-check before every push.

## Graphics settings and the tester's link (29 December)

- High and Ultra start at a moderate inner picture (`start` in `src/quality.js`) and grow to the full canvas while the chip has room. `src/bench.js` times the chip for about 25 ms at every visit; `advice()` and `strain()` feed the "recommended" and "heavy" labels.
- Settings > Graphics (`src/graphics-menu.js`): each part may follow another level (`PARTS`, `customise`, `recipe`); the dials are shared uniforms in `src/look.js`.
- `node scripts/play-server.mjs` serves the game on this computer only, with "Send picture (9)" and "Record (0)". They arrive in `checks/reports/` and one line each in `inbox.log`. Nothing of it is in the published page. Test: `scripts/report-check.mjs`.
- `scripts/retina-speed.mjs` measures picture size and pace on a sharp screen; `scripts/faint-ab.mjs` takes five views for comparing two builds.
