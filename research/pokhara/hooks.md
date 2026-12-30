# Pokhara places and excursions

Build with `sh scripts/pokhara/run scripts/build.mjs`. Both the Node preloader and the page resolve the same catalogue. The default build strips the shared engine sections enclosed by `/*city*/` and `/*end*/` before esbuild processes them.

## Places

* Export each place once from `src/pokhara/places/index.js`. The sorted list in `src/pokhara/places.js` goes to the ordinary place renderer, tree descriptors, exclusion areas and spatial index. The atlas uses the first stop, the name in both languages and an optional group. Keep `ids` for replaced building ways only. Retain mapped roads across both bridges.
* Positions are east and south in metres. Rendering adds terrain to local y. The grid samples under large courts are levelled in `terraces.js` before CPU and shader heights are derived. Leave both flying fields and bridge grades alone. Recheck the court extents if changing a building footprint.
* A convex world-space `cutout` containing the site centre clips the base mesh in `openings.js`. Supply signed floors in the opening for descending stairs. The Seti uses its own rim clipping. A raised floor at least 0.3 m above water excludes the island and ferry decks from the boat's navigable area.
* Check the real shoreline when moving a jetty. Keep the hull's full six metres and oar space clear at both `docks[].water` positions. Put `ashore` on a walkable pier. The fixed fleet is scenery.

## Controls and simulation

Use E or tap the nearby action while on foot. The session pauses ordinary walking and combat until dismount. Map travel and reset clear the ride. The moving models use absolute altitude, with the normal local ground height subtracted for the session. The camera and rigid models are in `trip-view.js`, controls and meters in `trips.js`, and the lake and terrain adapter in `trip-world.js`.

* **Sarangkot meadow** starts a tandem run automatically. Leave the controls alone to fly over Phewa and return to the field. A/D or stick sideways shifts weight. S or stick back brakes. Hold Shift or Spiral while turning for a steeper bank. Space or Flare cushions touchdown. E or the flight button switches between assistance and free flight. Water landings recover to the field.
* **Barahi Ghat and Tal Barahi** start facing the opposite pier. Hold W or push forward to row. S backs up, A/D turns, Space or Brake slows. A straight approach slows automatically. E or Step ashore leaves the boat at either pier when nearly stationary.
* **Sarangkot zipline** releases automatically. Hold S, Space or Brake to slow down. The receiver stops the trolley and returns the player to walking at Hemja.

## Checks

On the shared server use the slot wrapper for builds, simulations and browser work. Use the same GALLI_OUT for building and photographing. The browser harness uses the existing offline game page and manual frames.

```sh
for f in terrain places glide row zip; do node scripts/pokhara/$f-check.mjs || exit 1; done
sh scripts/pokhara/run scripts/pokhara/excursions-check.mjs 200
sh scripts/pokhara/run scripts/build.mjs && node scripts/pokhara/play.mjs
node scripts/pokhara/sheets.mjs && node scripts/pokhara/gallery.mjs
```

The terrain check compares removed area and draw ranges. The excursions check loads the shipped terrain, buildings and Phewa polygon, tests all stops and both crossings, samples 4,001 cable positions, then runs seeded assisted flights with varying wind and control mistakes. Half the pilots make larger and more frequent mistakes. Free flight is a manual mode and has no landing guarantee. The page check accepts any combination of `air boat zip touch places` and writes game pictures under `checks/places/live`. Isolated sheets omit the city's lighting and surrounding tiles.
