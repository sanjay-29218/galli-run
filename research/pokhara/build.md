# Local Pokhara build

Run heavy commands through the server slot described in the server brief. From the worktree root, use `node scripts/pokhara/preview.mjs` to build the two offline files and a small entry page at `GALLI_OUT`. Append `#city=pokhara` to that entry page. The ordinary Kathmandu build remains standalone. To build only Pokhara, use `scripts/pokhara/run scripts/build.mjs`. Use that single-city output for the QA shots.

The launcher starts a new page for each city. The Node preloader and browser build resolve the same registries, so opening tiles, road graphs and runtime collision data agree. The Pokhara branch has no authored landmarks or story jobs yet. Register the places in `src/pokhara/places.js` before rebuilding. The arrival points on the starter delivery run are Lakeside Marg, Prithvi Chowk and Mahendra Pul.

## Regeneration

Run the following in order, with one download at a time.

1. `sh scripts/pokhara/dem.sh` fetches the two GLO-30 tiles.
2. `scripts/pokhara/run scripts/fetch-osm.mjs` fills the cache. The Overpass endpoint can be selected with `OVERPASS_URL`. For this bake the main server supplied streets, footprints and ground. The private.coffee mirror supplied campuses and the remaining business tiles starting at 21.
3. `sh scripts/pokhara/bake.sh` writes the city packs. Verify the start node IDs and lake shape number after a new extract. The terrain sampler uses the project's existing Sharp dependency.
4. `scripts/pokhara/run scripts/pokhara/routes.mjs` exercises the navigation and vehicle simulation. `GALLI_QUALITY=low scripts/pokhara/run scripts/pokhara/views.mjs` takes the comparison views after building the single-city file.

Raw OSM and elevation files are ignored. The original 30 m raster measures the visible surface including trees and roofs. The filtered local grid keeps the DEM datum at the lake and lowers the unresolved Seti channel using an estimated depth, tapering out by roads to protect bridges. It cannot represent overhangs. The northern mesh uses summit samples in 200 m cells.

## Regression checks

The reference build at 8bdb4f1 and the Kathmandu output of the two-city build at e5a5109 have SHA-256 `ea768e696413cab9aaa14c9ebdf10aa21c55f8299b7df96ed3f11c8807a20c89`. Both report 13,755,016 bytes before Play, 28,828,548 after and 57,196,435 standalone. `node scripts/tiles-check.mjs` reports `9fca41509fabef1905df50137c8861feeeb9f365` and 5,550,166 vertices in both builds. All seven spot hashes agree. `node scripts/check.mjs` also passed on Kathmandu.

Esbuild uses symbol frequencies before it eliminates dead code. Keep Pokhara-only changes in shared browser modules inside paired `/*city*/` and `/*end*/` comments. The Kathmandu build removes these spans before bundling. Test both builds when editing the spans.

The current extract has 104,300 buildings and 7,092 road ways. Of 97,898 nodes, 95,794 have a route to the first delivery destination in the navigation graph. The test drives sample the connected roads. Isolated segments, paths and private access ways are not guaranteed to be driveable. Run the views with `--climb` after the route test to include cameras along the recorded dirt bike track.

## Terrain and traffic checks, second pass

- Run `scripts/pokhara/run scripts/pokhara/map-check.mjs` for the worker's motor network and terrain openings. There are 51,928 eligible links on the component containing Lakeside and 2,071 eligible links outside it. Traffic skips the latter. Walking and the drawn street mesh still use the full map.
- Run `scripts/pokhara/run scripts/pokhara/routes.mjs` to drive ten routes in daylight, then the first five at 22:00 with full rain. The route pilot steers the wet runs with the manual tire model enabled. The headless simulation checks the solar angle and wetness. The separate browser check renders five night scenes with the rain preset.
- The grade bake fits the longitudinal slope of each intersected terrain triangle along the mapped centre and two wheel tracks. It leaves footpaths alone. After quantization the largest absolute slope over 194,790 constraints was 0.1869. A vehicle's heading can deviate from the tangent on bends. The maximum single-step slopes for the two mountain drives were 0.22 and 0.26.
- The cover bake uses the same footprints, roads and land polygons as the street scene. It writes four mipmapped channels at 8 m per pixel. They are used only on the distant mesh. The pack needs 15.6 MB unpacked before mipmaps. Mountain shape and summit controls are independent.
- The standalone gorge uses the common rim survey. See [the integration notes](seti.md) before combining the two branches. The gorge renderer must use the fifth column for water depth since the terrace DEM no longer contains the artificial 48 m trench.

## Mountains, hills and water

- Mountains and far hills are `src/range/` with the site `src/range/pokhara.js`. `scripts/pokhara/range.mjs` (run by `bake.sh`, or alone with a folder holding the two Copernicus tiles `083.tif` and `084.tif`) writes `assets/range/pokhara-early.bin.gz` and `-fine`. `node scripts/range-check.mjs` compares the summits with the survey.
- Where the city's tiles hand over to the relief, `groundLean()` and the Pokhara branch of `valley()` in `src/far-land.js` keep slope, light and tone the same on both sides. Change `src/range/look.js` and `valley()` together. Roofs, streets, woods and the yards between them follow one rule in `valleyCover` (`src/pokhara/green.js`): the relief reads them from the cover pack, a map tile sets `seen` and `ownTone` for each pixel (`src/surfaces.js`). `sh scripts/pokhara/run scripts/light-check.mjs` photographs eight views at eight hours and counts invalid pixels.
- Phewa is one surface of its own (`galliWater.surface` in `src/world.js`) at 0.03 m over the city's zero. No tile draws it, the tiles only draw its bank. The relief dips nine metres below it through the lake channel of the cover pack. Begnas, Rupa and Dipang come from `data/pokhara/lakes.js` (`scripts/pokhara/lakes.mjs`).
- `src/pokhara/waters.js` says what kind of water fills every other shape: pond, clear stream or the grey Seti.
- `sh scripts/pokhara/run scripts/pokhara/traffic-check.mjs` watches the traffic at eight places and drives past the Bhimsen temple. `scripts/pokhara/look.mjs` takes pictures; `BARE=1` leaves out people and vehicles.
