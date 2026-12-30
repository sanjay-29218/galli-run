# Pokhara's old town: what is known and what is guessed

Code: `src/pokhara/oldtown.js` (houses), `src/pokhara/places/{bind,fountain,bhimsen,bazaar,gurkha}.js`,
`level.js` (level courts on slopes), `src/pokhara/letters.js` (sign words, shaped once from Yatra One and
Barlow Condensed, both SIL OFL 1.1). Checks: `sh scripts/pokhara/run scripts/pokhara/old-check.mjs`,
pictures without a build: `scripts/pokhara/old-look.mjs`.

## From the map (OpenStreetMap contributors, ODbL)
Footprints of every house, the street (Bhimsen Tole, Bhairab Tole, Mohariya, Singhnath Tole, about 815 m), the round
basin, the pilgrims' steps and the ring road, both temple halls, the temple in Bhimsen Tole, the museum's outline.
Heights: Copernicus GLO-30. It smooths the temple hill, so the court is set level at 143 m and held by walls.

## From photographs (looked at only, none kept in the repository)
Wikimedia Commons, "The Bindhyabasini temple 01–30" and "Bindhyabasini Temple Complex and Devotees 01–104":
ribbed lime dome with brass finial and straps, low brass colonnade with a brown roof, the white and red shrine beside the
slab-roofed brick cottage, the brick hall with a tiered tower and the silver king and queen, the tiled Shiva hall with
trident, jar and Nandi, the octagonal pillar with teal horns in a ring of shrubs, blue cloth walkways, white votive
shrines, lamp rails, the pigeon board.

## Estimated
- Exact places of the small shrines, sellers and the wedding canopy in the court; the arch at the ring road.
- Which old houses still stand. `choose()` picks by seed, thickest along the street; houses with a mapped shop keep the
  ordinary front. Styles follow the type (brick or lime, wooden shutters, slate, tile, sheet), not single buildings.
- Wells, spouts, resting places and wayside shrines stand on ground that is free on the map; their true spots are unknown.
- Bhimsen temple: a two-roofed brick temple of the mapped size; details are of the type.
- Gurkha Memorial Museum: only three floors, a garden and a memorial statue are confirmed (visitor listings).
  Its real front was not found in any free photograph, so bays, porch, emblem, gun and flags are a design.
