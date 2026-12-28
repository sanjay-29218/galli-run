# How Galli Run is put together

Realistic open-world browser game in the real Kathmandu Valley, everything inside and around the Ring Road, from OpenStreetMap. three.js 0.188, no framework, one offline HTML file. Quality bar from the owner: "as realistic as possible", "absolutely beautiful", well beyond GTA Vice City. Streets and footprints stay exactly as OpenStreetMap has them.

Metres everywhere: x east, y up, z SOUTH. `x=(lon-85.309)*98627.5`, `z=(27.706-lat)*110814.7`. Heading 0 = north, clockwise; forward = `[sin h, -cos h]`; models face +z, so `rotation.y = PI - heading`. Traffic drives on the LEFT.

| File | What |
|---|---|
| `src/valley.js` | Unpacks `data/valley.bin`: `nodes [[x,z]]`, `roads [[width,name,kind,nodeIds,open,oneway]]` (kind 0 path, 1 lane, 2 main, 3 trunk/Ring Road; oneway 1 along, −1 against, 0 both), `shapes [[kind,ringDm]]` (0 lawn, 1 water, 2 woods, 3 fields, 4 pitch), `tile(i,j)` → buildings of a 64 m tile `[ringDm, triangles, heightDm, model type, height source, seed, number]`, `bounds [x0,z0,x1,z1]`. 248,583 buildings: never loop over all of them per frame. |
| `src/towns.js` | The old Newar towns (Kathmandu, Patan, Kirtipur): where houses are brick and lanes are paved. Also lowers Kirtipur's estimated heights as the map opens, because the survey counted its ridge as building. |
| `src/spatial.js` | `cityIndex`: `nearest(x,z)` → `{lane,d,t}`, `lanesIn(i,j)` lanes of a 64 m tile (`a,b` end points, `dx,dz,d2`, `w` width, `k` kind, `name`, `from,to` node ids, `way` one-way, `id`), `inside(x,z,r)` in a wall, `push(x,z,r)`, `raised(x,z)` height of stairs/hills or null, `level(x,z)` ground height. |
| `src/navigation.js` | Road graph `edges[a].get(b)` → `{metres,name,width,kind}`, Dijkstra `field`, `footpath`. |
| `src/atlas-route.js`, `src/straits.js` | Waypoint routes. Cars avoid footpaths and the streets they do not fit in; that list is baked by `node scripts/straits.mjs` after lanes or buildings move. |
| `src/session.js` | Player: walking, jumping, stairs, riding, auto-run, deliveries. `state()` has `pos [x,z]`, `y`, `heading`, `speed`, `ride`. |
| `src/ride.js`, `src/rider.js` | Bike physics (pure), rider pose. |
| `src/batch.js` | `Batch` mesh builder: see `src/places/CONTRACT.md` for calls and texture ids 0–65. Homes add 66–80 (facades, signs), 89 is a lit lamp head, 90–99 are road surfaces and signs. |
| `src/statues.js` | Batches original carvings with baked cavity shading and smooth normals. Rebuild the three levels in `assets/runtime/carvings.js` with `node scripts/sculpt.mjs`. |
| `src/blocks.js` | Streams the city: 64 m blocks in full, 256 m tiles of ground, roads and simple far houses. |
| `src/land.js`, `src/crops.js` (rows of plants near and far), `src/land-shader.js`, `src/compounds.js` | Strip plots, crops and solid garden walls. Run `node src/land-use.js` after public grounds change. Rebuild `src/land-map.js` with `node src/land-layout.js` after road, house or mission changes. Use `--check` to verify placement. |
| `src/houses.js` | How ordinary buildings look, near and far. `houses-passages.js`, `houses-crossings.js`: archways where a mapped lane runs under a building. |
| `src/dressing*.js` | Hanging goods, racks and flags of Thamel and the old markets; `dressing-map.js` is baked by `node src/dressing-layout.js`. |
| `src/streets*.js` | Road surfaces, kerbs, markings, signs, lamps, cables, bridges. `streetObstacles(x,z)` gives posts as `[x,z,r]`. |
| `src/trees.js`, `src/greenery.js` | Tree models and shader; where trees stand. `src/lens.js` dissolves what blocks the view of the player. |
| `src/vehicles.js`, `src/traffic.js` | One interface over bikes, cars and aircraft; moving and parked traffic. Merging vehicles that lock up back out, the younger first, and its queue makes room; a knot over 34 m away that lasts 18 s loses a vehicle. A route covers about 200 m; one that would end near the player is planned on (`extend`), back from an earlier junction if nothing leads on. Behind a stopped player or parked car a vehicle swerves round (`around`). Vehicles behind a player who reverses back off. Pedestrians in lanes sidle to the wall for cars. `src/runner-seats.js` seats real people on near bikes and behind near windscreens. |
| `src/flight.js`, `src/aircraft.js` | Helicopter and plane handling; models, airliners overhead. |
| `src/missions.js`, `src/quests.js`, `src/mission-view.js`, `src/atlas-jobs.js` | Jobs: rules, link to the game and storage, markers in the street, panels. |
| `src/animals*.js` | Dogs, cows, macaques, pigeons and others. |
| `src/light.js`, `src/post.js` | Time of day, weather, headlights; picture finishing (HDR, AO, bloom, grading). |
| `src/sound.js`, `src/bank.js`, `src/music.js`, `src/senses.js` | Worker-built instruments and effects, sequenced radio (G), spatial mix. Pass junction phases, Tihar, lightning and rain through `around()`, positional events through `happened()` and grade through `listen()`. Offline WAV and spectrum checks in `scripts/sound-check.mjs`. |
| `src/places/*` | Hand-built famous places. `src/places.js` builds one step per picture and keeps recent near meshes (7 desktop, 3 phone). |
| `src/props.js` | Stalls, parked bikes, pots (instanced GLBs). `smash` sends light things flying, `shove` lets a car push parked bikes aside. |
| `src/people.js`, `src/life.js`, `src/skin.js` | Hero and crowd. Every fifth slot is a child (`C01`–`C04`), out by the hour (school run) and often walking beside someone. `life.js` gives out what people do at a spot: photos, talk, stalls, prayer wheels. |
| `src/elbow.js` | Keeps walkers off the player and each other with a persistent sidestep (`w.shove`), so nobody flips sides or pops. |
| `src/fight.js`, `src/fight-*.js` | Fight rules, link to the game, poses, dust and sparks. Children, monks, worshippers and animals cannot be hit. |
| `src/crash.js`, `src/health.js`, `src/health-places.js` | Rebound and damage by closing speed; 100 health, slow recovery, knockout and the nearest mapped hospital. |
| `src/shop-*.js` | 20,223 OpenStreetMap names on signs, painted by a worker into one array texture as the player comes near. |
| `src/open-*.js` | The opening: title first, map decoding in a worker, shaders and textures handed over ahead of the first picture (`warmGraphics`). A material must have its final shader text before that call, and an effect must exist (hidden) by then, or it compiles in the middle of play. |
| `scripts/bake-start.mjs`, `scripts/build.mjs` | Every build bakes the tiles round the start square with the game's own tile code, so the first picture uploads finished buffers. The page is read in order: tier 1 (title, map data, city textures, the hero), the start call, then tier 2 (crowd models, trees, shop names, sounds). |
| Matrices | The scene's top groups stay at the origin and have `matrixAutoUpdate` and `matrixWorldAutoUpdate` off. Never set `matrixWorldAutoUpdate=false` on something that moves: three then skips it even in an explicit `updateMatrixWorld()`, and it is drawn at the middle of the map while every rule test passes. Walkers write their own matrix (`placeRoot`). `node scripts/drawn-check.mjs` compares what is drawn with where things are. |
| `compileClip`/`createClipPlayer` in `src/people.js` | Plays the crowd's recordings without three's `AnimationMixer`: tracks that never change are set once. Use `w.player`, not `w.mixer`/`w.actions`. |
| `Batch.data` in `src/batch.js` | A growing typed stream while a tile is built, a plain `Float32Array` after `finish()`. |
| `hydrate()` in `src/world.js` | What the first picture does not need arrives in slices that fill what is left of each picture's time: props, trees, crowd, traffic, animals, aircraft, signs, far places, markers. Until then `crowd`, `traffic` and the others are null, so guard every use. Baked tiles skip `src/streets.js` and `src/blocks.js` code that runs per tile: anything a material needs (a uniform, a texture) belongs in `createCity`, as `streetSigns` does, or the city is missing when Play is pressed at once. `node scripts/early-check.mjs` proves it. |
| `src/street-visibility.js`, `src/shadow-crowd.js` | What walls hide is not drawn; crowd shadows in one batch. |
| `src/surfaces.js` | The city shader, contact shading. `src/sunlight.js` shadows, `src/sky.js` sky and ridges. |
| `src/far-land.js` | The last city tiles blend into one Copernicus valley mesh. Rebuild `src/far-heights.js` with `node scripts/far-land.mjs` after terrain or map changes. The cloud texture also carries settlement density and river mist. |
| `src/world.js` | Scene, cameras, per-frame order. The follow camera feels for walls (`whisker`) and swings round house corners. `src/main.js` input, HUD, game loop. `src/atlas.js` map and minimap. |

Lit models (GLB, instanced) must use `receiveCityShadows(material, uniforms)` from `src/sunlight.js` so sun, haze and night match the city.

## Rules for everyone working here

- Many agents edit this checkout at the same time. Edit only the files your brief gives you. Where it allows a hook in a shared file (`world.js`, `main.js`, `index.html`, `style.css`, `build.mjs`), re-read the exact lines right before a small surgical edit; never rewrite, reformat or restore a shared file.
- No commits, stashes, checkouts, resets, servers, sub-agents or new npm dependencies. No network at runtime. Only CC0/MIT/similar assets, with the source recorded in `assets/CREDITS.md`. Generic User-Agent for downloads.
- Build to your own file: `GALLI_OUT=checks/<you>/game.html ~/.local/bin/heavy node scripts/build.mjs`, then `scripts/shot.mjs out.png eyeX,Y,Z atX,Y,Z ...` for stills (several triples per run) and `window.__probe` (`goto(at,heading)`, `mount(kind)`, `look(eye,at)`, `light(...)`, `pose()`) for play tests through `scripts/headless.mjs`. If the build breaks in someone else's file, wait a minute and retry. Two heavy jobs run at a time on this Mac: keep each under a minute. Delete your game.html at the end.
- `node scripts/check.mjs` must keep passing (it takes about 6 s).
- Budgets: 60 FPS at 1440×900 on this Mac with everything on, at most about 350 draws and 1.8 M triangles; phones (`small`) about a third of that. Work that takes over 3 ms must be split across frames. Final file at most 40 MB.
- Look at your screenshots honestly, next to real photos of Kathmandu, and iterate. Flat colours, repeated patterns, floating or sinking objects, z-fighting, popping and hard edges are bugs.

Useful spots: start square −330,262 · Asan 318,−151 · New Road/Dharahara 312,604 · Ratna Park side street 900,900 · Kalanki (Ring Road west) −2707,1423 · Koteshwor 3995,2296 · Chabahil 3684,−1540 · Balaju −1215,−2037 · Boudha 5228,−1715 · Pashupati 3912,−495 · Patan 1570,3645 · Swayambhu −1835,−989 · airport 5002,1047.
