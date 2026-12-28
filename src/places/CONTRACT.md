# Famous places: how to build one

Galli Run is a realistic open-world browser game set in real Kathmandu. The map is growing from the old centre to everything inside the Ring Road, at true OpenStreetMap positions. You build ONE file's worth of a famous place so well that a local recognises it at once, at Vice City level or better.

Own only your module `src/places/<name>.js`, plus `research/landmarks/<name>/` and `checks/landmarks/<name>/`. Other agents and the lead are editing everything else at the same time. No commits, no servers, no sub-agents, no new dependencies, no runtime fetches, no copied models or textures. Do not put photos in the repo's tracked files.

## What a module exports

    export const boudhanath = {
      name:'Boudhanath', ne:'बौद्धनाथ',
      at:[x,z],            // centre, metres
      radius:60,           // everything you draw is within this distance of `at`
      far:900,             // optional: how far the simple version stays visible (default 420; tall icons more)
      ids:[123,456],       // OSM way/relation ids of buildings you replace; the game stops drawing those
      solids:[ [[x,z],[x,z],...], ... ],   // closed footprints nobody can walk or ride through, metres
      floor(x,z){ return h },   // optional: height of walkable ground/steps/terraces here, or null outside them
      stops:[[x,z,'Main gate']],            // 1–3 good open arrival spots on the ground, facing the place
      draw(batch,detail){ ... }             // detail true: up close. false: silhouette from afar
    }

Metres: x east, y up, z SOUTH (north is −z). Position: x=(lon−85.309)·98627.5, z=(27.706−lat)·110814.7. The street is y=0.

`floor` must be cheap (called several times per frame) and match what you draw. The player can step up at most 0.4 m at a time, so stairs need risers ≤0.3 m; anything steeper acts as a wall. `solids` only for things that must block at every height. Walls on a raised floor block too. Leave real gates, passages and stairs open and at least 1.6 m wide: exploring the place on foot is the point. Never cover a public street.

## Real footprints and heights

    node scripts/osm.mjs find "Boudha"
    node scripts/osm.mjs near x z radius building|highway|water|all

These read the downloaded OpenStreetMap area (research/osm, arriving now; if a file is missing wait a few minutes). Use real footprints, orientation and published heights. Look at real photos (Wikimedia Commons etc.) before modelling and keep the URLs in your research note.

## Drawing

`batch` is the `Batch` class in `src/blocks.js`; read it. World-space triangles, two-sided, normals derived in the shader. Main calls: `box(x,z,w,d,y,h,color,angle=0,sideId=40,topId=40,shrinkTop=1)`, `drum(x,z,y,r,h,color,id=40,topR=r,segments=12)`, `wall(p,q,y0,y1,color,id,repeatU,repeatV,topP,topQ)`, `quad([[p,h]×4],color,id,u,v)`, `beam(p,q,y0,y1,thick,color,id)`, `flat(points,h,color,id,triangleIndices,scale)`, `vert([x,z],y,color,id,u,v)`. Colours are hex sRGB tints multiplied into the texture (0xffffff keeps it).

Texture ids (sheets in assets/source/*.png, look at them): 0–8 living: 0,4 carved Newari windows on brick, 8 casement, 1,2,3,5,6,7 plaster windows · 9–17 shops · 18–26 lanes · 27 carved post, 28 gold cornice, 29 wood lattice, 30 rough wood, 31 dark portico, 32 embossed gold (glints), 33 grey stone, 34 worn white plaster, 35 slate · 36 brick paving, 37 old brick, 38 asphalt, 39 clay tile · 40 solid, 41 ribbed sheet, 42 softly mottled solid (near-white tints render as clean limewash), 43 grass. Repeat brick every 1.6–2.5 m, tile 2.5 m. Nothing below y=0.115 except ground; paving overlays at y 0.05–0.11.

### Photographed surfaces (new, use these)

Ids 45–65 are real photo scans with bumps, tiled in both directions; one repeat should cover the metres given. White tint keeps the photo; tint gently (never pure red, green, yellow; keep every channel between about 0x40 and 0xf4).
45 lawn grass (2.5 m) · 46 trodden earth (2.5 m) · 47 asphalt (3 m) · 48 smooth concrete floor (3 m) · 49 bare concrete wall (3 m) · 50 painted plaster, neutral: the tint is the paint colour (3 m) · 51 weathered white plaster (3 m) · 52 polished marble/tiles (2 m) · 53 grey stone block wall (2 m) · 54 worn stone slab paving (2 m) · 55 gravel (2 m) · 56 polished gilded or brass metal, reflects the sky: tint 0xe8b040 for gold, 0xc08a50 bronze, 0xd8dce0 steel (1 m) · 57 corrugated roof sheet, tint is the paint (2 m) · 58 clay roof tiles (2 m) · 59 clean modern brick (1.6 m) · 60 small concrete pavers (2 m) · 61 hedge leaves (1 m) · 62 forest floor (3 m) · 63 dry field grass (3 m) · 65 mixed city ground, positions itself.
44 real moving water with reflections (flat faces only). 64 window glass wall with slim frames, one pane per repeat (0.9–1.6 m).

Ids 40 and 42 are for small painted details only (a thin rail, a letter, an eye), never for walls, ground, trees, water or anything wider than about half a metre.

New shapes on `batch`: `lathe(x,z,[[radius,height],...],color,id,segments=32,metres=2)` for smooth domes, spires, vases, columns, bells (repeat a point for a crisp edge); `blob(x,z,y,rx,ry,rz,color,id,segments=14,angle=0,metres=1)` for smooth statues, animals, boulders; `drum` with 10 or more segments is now smoothly rounded. `vert(...,normal)` takes an optional smooth normal.

### Trees and plants

Never model trees, hedges, bushes or flowers from polygons. Export a list and the game plants real leafy ones:

    trees:[[x,z,'pipal',scale,groundY], ...]

Kinds with size at scale 1: pipal 14 m wide-crowned, jacaranda 11 m, bottlebrush 6 m, silkoak 17 m narrow, pine 18 m, ashoka 9 m column, camphor 10 m round street tree, palm 7 m, bamboo 9 m clump, shrub 1.2 m, hedge (1 m block along x; add a sixth value, turn in radians, to line it up), marigold and rose (0.5 m flower clumps). groundY is your floor height there. Vary scale 0.8–1.2 and spacing so it never looks like a grid (except formal gardens).

Good examples to learn from: `src/landmarks/annapurna.js`, `src/landmarks/gaddi-baithak.js`, `src/landmarks/taleju.js`. If you need curved shells (domes), build rings of quads with 32+ segments near the player.

Budget: detail true ≤ 45k triangles for a whole complex (≤ 20k for a single building), detail false ≤ 5k. Build time under 60 ms for detail true.

Quality bar: correct proportions and silhouette first, then believable material at believable scale, then the things people remember (eyes on the stupa, prayer flags and wheels, lions, bells, gilt roofs, struts, ghats, lamps). No floating parts, no z-fighting (2 cm or more between faces), no holes, no big flat single-colour walls.

## Look at it

    export GALLI_OUT=checks/landmarks/<name>/game.html
    ~/.local/bin/heavy sh -c "node scripts/build.mjs && node scripts/shot.mjs checks/landmarks/<name>/a.png eyeX,eyeY,eyeZ atX,atY,atZ"

Several `out eye at` triples fit in one run. The city around your site may still be empty ground. Compare your screenshots with real photos and fix what is wrong: at least 3 honest look-and-fix rounds, including eye-level views (y 1.7) where the player walks. If the build breaks in a file that isn't yours, wait a minute and retry. Machine slots are shared: keep runs short. When done, delete game.html and keep the 3 best screenshots.

Finish by reporting in under 150 words: screenshot paths, triangle counts, what is walkable, what is approximate.
