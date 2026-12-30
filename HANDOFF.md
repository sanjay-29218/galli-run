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

`npm run build` writes `dist/Galli-Run.html`, one offline file. It also writes `dist/site/`, the same game in pieces for the internet (`GALLI_SITE=1` for a build with `GALLI_OUT`). `npm test` runs every check that needs no browser (see Tests); `node scripts/check.mjs` alone covers data, routes, movement, walls, riding and the hand-built places.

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

### All checks at once

`npm test` is `node scripts/test-all.mjs fast`. `node scripts/test-all.mjs [fast|page|all] [--jobs n] [--only a,b] [--list]` runs the checks side by side, longest first, at most `n` at a time (3 unless told otherwise), each with its own log in `checks/test/` and its own time limit, longer when other work keeps the machine busy. A check with helpers of its own counts as that many. One line per check, the last lines of every failure, then PASSED or NOT PASSED; the exit code says the same. `fast` needs no browser, `page` opens the build named in `GALLI_OUT` (else `dist/Galli-Run.html`), `all` is both, and the long part of `jobs-play-check` (three scripted people; `fast` plays only Auto). What cannot run on this machine says "skipped, because …" and is counted apart. A new `*-check.mjs` that is not in the table of `test-all.mjs` fails the run.

What each one proves, without a browser:

| Check | Proves |
|---|---|
| `check` | The map unpacks; walking, riding, routes, walls and hand-built places keep their rules. |
| `air`, `flight-check`, `landing-check` | Random flights enter no building; take-off, stall and landing work; nobody is set down inside a house. |
| `airspace-check` | Every pole and cable of the ready-made start blocks and of blocks built on the spot stops a rotor; monuments and trees too. |
| `animals-check` | Animal models load, walk and keep out of walls and vehicles. |
| `arrival-check` | Fast travel, hospital, parked vehicles' own places and random streets: nobody ends inside a vehicle, stall or wall, on foot or riding. |
| `bump-check`, `elbow-check` | Bump rules; nobody walks through the player, another person or a wall. |
| `death-check`, `fight-check`, `fight-play-check` | Who can be killed and how bodies are handled; health, fees, thrown riders, aircraft of a dead pilot; thinking beats mashing. |
| `dodge-check`, `ends-check`, `traffic-check`, `traffic-hours-check` | Traffic gets round a stopped player, does not end in sight, keeps apart and fills the roads by the hour. |
| `drive`, `parked-check`, `trapped-check`, `solid-check` | Every vehicle can be driven, parked and left; parked things are as solid as they look; one can walk out of what one stands in. |
| `driver-check`, `feel-check`, `skin-check`, `hair-check` | Wheels turn as far as they roll; handling stays as tuned; skin and hair follow the body. |
| `glide-check` | People who swerve, back off, dodge or merge neither slide nor touch a wall or a vehicle. |
| `duty-check`, `jobs-play-check`, `missions-check` | Taxi duty; every job can be played to its end; stops lie on real streets. |
| `east-check`, `passages-check`, `lanes-check` | The eastern map joins; archways and streets near famous places stay open. |
| `emotes-check`, `pointer-check`, `mouse-race-check`, `mouse-release-check` | Gestures; touch and mouse take turns without flicker; the cursor is caught and freed in the right order. |
| `flight-stream-check`, `places-check`, `packs-check` | Tiles, famous places and packs arrive in order and none is waited for in vain. |
| `gpu-unit`, `quality-check`, `terrain-check` | Rules of the renderer, the automatic level and the ground, by sums alone. |
| `houses-check`, `plants-check`, `shops-check` | Houses differ and stay on their plots; plants stand off the road; shop signs match the table. |
| `monkey-check` | Random keys never break the rules; every fourth session is played in a living street with traffic, stalls and a crowd in which nobody jumps, vanishes or traps the player. |
| `range-check`, `range-worker-check` | The mountains unpack, famous summits stand at their true place and height, the meshes stay within budget; when their helper thread dies the page finishes the work itself. |
| `buried-lanes-check` | Where a mapped lane runs through a wall, a two-wheeler never rides into the wall or stays in it. |
| `overlap-check` | Traffic, people and animals at many places do not overlap. |
| `saves-check` | Old and broken saves open; money and medals stay; a chapter goes on after a reload or a knockout. |
| `stand-check` | People beside a stopping vehicle step aside or stay; drivers pulled out never run on the spot, vanish or pass a wall. |
| `takeover-check` | Taking a vehicle, breaking off, protected people, taxi duty. |

In the page:

| Check | Proves |
|---|---|
| `crash-check`, `run-over-check` | Crashes with moving traffic leave nothing inside anything; who is hit and who gets away. |
| `quality-race-check` | After quick changes of the picture level while the mountains load, the last level chosen is drawn. |
| `drawn-check`, `light-check`, `traffic-view-check` | Things are drawn where the game has them; sun, clock and weather agree with the picture; enough vehicles are in view. |
| `early-check`, `fallback-check`, `stream-check`, `site-check` | Play at once, without workers, on slow lines and from the online folder. |
| `emotes-check:page`, `feel-check:page`, `quality-check:page`, `monkey-check:page`, `pointer-check:page` | The page half of the checks above. |
| `input-states`, `mouse-check`, `pause-check`, `page-check`, `newcomer-check` | Keys, mouse, pause, dialogs, a lost picture; a first visit on laptop, phone and sharp screen. |
| `jobs-page-check`, `play-jobs`, `play-air`, `play-fly`, `play-takeover`, `play-fight`, `play-bump`, `play-death`, `people-check` | The same systems with real keys, traffic and people. |
| `report-check`, `sound-check` | The tester's buttons; the mix has every voice and no silence or clipping. |
| Skipped without a graphics chip: `cpu-check`, `gpu-check`, `long-check`, `open-check`, `perf`, `hitch`, `soak` | Speed, memory and opening time. |
| Always skipped: `arrive-check` (needs an older build), `live-check` (opens the public address), `tiles-check` (a fingerprint to compare by hand) | Run them by hand. |
| Skipped without `npm ci --prefix server`: `net-check`, `play-friends` | Rooms, limits, messages; two players in the page. |

Single commands, with their arguments:

| Command | What it does |
|---|---|
| `node scripts/check.mjs` | Data, walking, riding, places. Must always pass. |
| `node scripts/drive.mjs [kind…\|extra]` | Drives every vehicle at random through real streets, tight parking, getting out by water, being set down inside a block. No browser. |
| `node scripts/lanes-check.mjs` | Walks every mapped street near the famous places both ways; nothing may block one. |
| `node scripts/play-fly.mjs out` | Test flight over every built place; `PICTURES=1` saves a picture of each, `PLACES=0,8` picks some. |
| `node scripts/net-check.mjs`, `play-friends.mjs out` | Rooms, limits and messages against a local Worker; two players in the page. |
| `node scripts/passages-check.mjs` | Archways where a lane runs under a building: walk and drive each both ways. |
| `node scripts/roofs-check.mjs` | Roof rooms are solid where they are drawn: walkers, helicopters, landing beside one, stepping out, the camera. |
| `node scripts/underfoot-check.mjs` | Drain slabs and speed humps are as high underfoot as in the picture. |
| `node scripts/openings-check.mjs` | No wall of a hand-built place stands on a mapped lane; its gates and passages are open as drawn. |
| `node scripts/places-check.mjs` | Famous places stream in one step per picture without a gap. |
| `node scripts/air.mjs`, `flight-check.mjs` | Random flights, take-off, landing, stalls. |
| `node scripts/traffic-check.mjs`, `dodge-check.mjs` (traffic gets round a stopped player), `ends-check.mjs` (traffic you drive along with does not stop where its route ended), `missions-check.mjs`, `animals-check.mjs`, `sound-check.mjs`, `light-check.mjs` | One per system. |
| `node scripts/play.mjs out` | Every famous place and four road spots in the real page with real keys, a screenshot and the frame rate at each. |
| `node scripts/page-check.mjs out` | Welcome dialog, even motion, restart in the air, stranded plane, losing the graphics chip. |
| `node scripts/hitch.mjs` | The longest picture when something happens for the first time. |
| `node scripts/soak.mjs` | Laps of the valley; memory must settle. |
| `node scripts/perf.mjs` | Frame times on desktop and in a phone-sized window with a 4× slower processor. |
| `node scripts/jobs-play-check.mjs` | Every job except the fight, the album and the flags, played from its real start to its end by Auto and by three scripted people (careful, good, quick), in Node without traffic or people. Writes `checks/jobs-play/table.md` with times against medals and pay. About a minute. |
| `node scripts/story-check.mjs [chapter,…] [--texts] [--other] [--trace]` | The long story: length of lines, choices without a consequence, places, room for whoever speaks, then every chapter played to its end in Node. `--other` takes the second choice everywhere. `node scripts/play-story.mjs out` looks at the menu, a scene and a choice in the page. |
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
| `node scripts/land-views.mjs out [names] [--hour 17.4] [--sky rain]` | Pictures of the open land from fixed places, for comparing two builds; `GALLI_QUALITY=low` for another level. |
| `node scripts/kiln-check.mjs` | Brick kilns are solid and clear of walls, roads, water and public ground. |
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
- After the map changes, bake in this order: `scripts/prepare.mjs` → `scripts/fill-houses.mjs` → `passages-check.mjs --bake` → `facades.mjs --map` → `src/dressing-layout.js` → `scripts/straits.mjs` → `missions-check.mjs --bake` → `src/land-use.js` → `src/land-layout.js` → `scripts/plots.mjs`. After places or ground change: `scripts/terrain.py` (needs numpy, scipy, tifffile, imagecodecs) → `scripts/far-land.mjs` → `scripts/mountains.py` and `scripts/mountains.mjs` → `terrain-check.mjs`. Building numbers of the first 248,583 must stay as they are; new areas are appended. `scripts/east-check.mjs old-valley.bin` proves it.
- Pictures from a fixed camera (`__probe.look`): vehicles, detailed parked bikes too, fade out about 140 m from the player (`src/lens.js`). Call `__probe.goto` first, as `scripts/plots-views.mjs` does, or they are missing.
- 129 houses are made up, because OpenStreetMap has holes in dense old-town blocks: Kathmandu 43, Bhaktapur 19, Patan 42, Kirtipur 17, Thimi 8. They stand behind all mapped ones in `data/valley.bin`, carry bit 32 of `info`, and the header's `invented` counts them. The empty ground east of Asan is a barracks in OpenStreetMap, so it stays without houses and has a wall, gates and a flagpole instead.
- `facades.mjs --map`, `dressing-layout.js` and `land-use.js` no longer give the committed files even from the old map, because the code under them moved on. For the 129 houses only their own rows were changed, by hand. A full bake changes the fronts of many houses, so look before keeping it. `src/shop-map.js` numbers the shops round the Boudha stupa after the last house: when houses are appended those numbers move too (`shops-check.mjs` tells).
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
