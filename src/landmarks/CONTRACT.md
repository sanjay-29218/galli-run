# Galli Run landmark convention

The task is to create beautiful realistic geometry for the actual landmark at its OSM site, using original geometry in JavaScript. Look at real photos as reference and describe assumptions. No copied game assets, external fetch at runtime, attribution-free images scraped from the web, or use of another artist's model unless the license allows this distribution. This is a shared workspace. Each contributor owns only their assigned module and any notes in their own matching directory under research/landmarks/ or checks/landmarks/. Do not edit shared world, rendering, scripts or data files. Do not start a server, commit, or delegate. Prefix ALL TypeChecks, builds, tests, lint and gates with ~/.local/bin/heavy.  Keep costs reasonable and complete a focused pass. Use 3D geometry, not an image backdrop. First priority is recognizable architecture, plausible colour and material, relief and good silhouettes. Art is a careful interpretation, no claim of as-built survey.

## Public contract

Each module exports a named function with signature (batch, b, detail), returns true for any building it handles instead of the stock building generator, false otherwise. b = [ring, triIndices, heightDecimetres, type, source, seed]. ring stores [x0,z0,x1,z1,...] integer decimetres. Convert to metres with *.1. seed is way.id%65521, sometimes duplicated so always additionally check approximate x,z. Multi-area maps will use distinct origins. No side effects, no imports needed unless importing three. X is east, Y is height, Z is south. North is -Z. The parent calls your function in building() in src/blocks.js once per b whenever tiles generate. You may set up your own 3D construction helpers locally within your module. Models are in metres and should not extend into public street centerlines. Minimize geometry for detail===false but retain the silhouette and recognizable rooflines. Target a few thousand triangles each at full quality, up to ~18k if needed. Skip very fine geometry on the low tier or repeat cycles. Code should be readable. Do not add your own HUD.

## Batch API
See src/blocks.js for Batch, especially actual arguments. All geometry is world-space, all triangles are two-sided, normals computed by derivatives. Colors are numeric hex sRGB tints multiplied into photos. Use 0xffffff or near-white on photos to retain color. Solid color material ID 40. Coordinates [x,z] in metres. batch.box(x,z,w,d,yBottom,height,color,angleRadians=0,sideTextureID=40,topID=40,shrinkRatioForTop=1), batch.drum(x,z,yBottom,radius,height,color,sideID=40,radiusAtTop=radius,segments=12). batch.wall(p,q,yBottom,yTop,color,id=40,uvRepeatsAcross=1,uvRepeatsDown=1,topLeftPoint=p,topRightPoint=q). batch.quad([[p0,h0],[p1,h1],[p2,h2],[p3,h3]],color,id=40,u=1,v=1,offsetX=0,offsetY=0) bottom left, bottom right, top right, top left. batch.beam(p,q,yStart,yEnd,thickness,color,id=40) runs from p to q with its thickness below those heights, horizontal/diagonal only. batch.flat(points,height,tint,textureID=40,indices=[0,1,2,0,2,3],scale=3.6). batch.vert(pointXZ,y,tint,textureID,u,v) for raw triangles. All texture IDs are integers. UV repeats and wraps. No proprietary dependencies. If you need a new detail texture, provide a concise description to parent instead.

## Shared real-material photo atlas IDs
Read originals in assets/source for visual reference. Each 3×3 sheet arranged left to right and downward.
- living.png 0–8. 0 and 4 Newari carved timber windows on brick, 8 old casement, 1,2,3,5,6,7 plaster windows.
- shops.png 9–17. 9 spices, 10 shutter, 11 tea, 12 dark Newari door, 13 textile, 14 grocery, 15 blue shutter, 16 brass, 17 turquoise door.
- lanes.png 18–26. 18 repair shop, 19 sweets, 20 pharmacy, 21 open passage, 22 half shutter, 23 garlands, 24–26 windows.
- heritage.png 27–35. 27 carved post, 28 gold rosette cornice, 29 wood jali, 30 rough wood, 31 dark portico, 32 embossed gold, 33 grey stone, 34 offwhite worn plaster, 35 slate roof.
- materials.png 2×2. 36 brick pavement, 37 old Newari wall brick, 38 asphalt, 39 clay tile roof.
- 40 solid color only. 41 ribbed sheet, 42 softly mottled solid, 43 grass.
For 33–39 alternating mirrored texture wrapping is enabled. Avoid flat toy color, respect diffuse materials. Use a visible 3D architectural element for defining features. No fake buildings to fill gaps or rerouting road centerlines.

Data in data/valley.bin (read through src/valley.js) includes roads, nodes, buildings. Sample projection for the core area uses x=(lon-85.309)*98627.5 and z=(27.706-lat)*110814.7. Source research/core.json raw OSM if needed. Roads are authoritative. Parent handles changes to badges, camera and UI. Cite the actual reference URLs in short comments or matching research directory note, plus one suggested viewing point [x,z] and target for QA. Do not pack reference photos into the game.

## See it in the real game

Your module is already imported by `src/landmarks/index.js`; just replace the stub. Build to your own file and screenshot it headless:

    export GALLI_OUT=checks/landmarks/<name>/game.html
    ~/.local/bin/heavy sh -c "node scripts/build.mjs && node scripts/shot.mjs checks/landmarks/<name>/a.png eyeX,eyeY,eyeZ atX,atY,atZ"

`shot.mjs` takes several `out eye at` triples in one run (`--size 1280x800`). Metres: x east, y up, z south. Look at your own screenshots next to the photos and fix what is wrong before finishing. Budget: about 3 look-and-fix rounds. Shared files may change while you work; if the build breaks in a file that isn't yours, wait a minute and retry. Delete game.html when done, keep 2 good screenshots.

Quality bar: realistic, a local would recognise it at once. Correct proportions and roof curves first, then brick/timber/tile/metal texture at believable scale, then carved doors, struts, cornices, finials, bells, banners. No floating parts, no z-fighting (offset overlaid faces by 2 cm or more), no gaps in roofs, no flat single-colour walls. Texture repeats should be about 1.6–2.5 m for brick (37), 2.5 m for tile (39).

## Old-town landmarks in this folder

| Landmark | OSM id | seed (id % 65521) | centre x, z (m) |
|---|---|---|---|
| Kasthamandap | 183558418 | 34097 | -317.7, 229.0 |
| Taleju Temple | 1414600808 | 2418 | -102.7, 121.7 |
| Akash Bhairav | 136526480 | 46237 | 42.1, -0.4 |
| Maju Dega | 183562980 | 38659 | -278.8, 192.4 |
| Gaddi Baithak | 247501389 | 28572 | -221.2, 216.8 |
| Shiva Parvati | 185882281 | 64725 | -247.4, 175.9 |
| Annapurna Temple | point only, 27.7073663, 85.3122240 | none | about 318, -151 |

Seed 46237 is shared with an unrelated building, so `akash-bhairav.js` checks position as well. Annapurna is only a map point, so its 5 x 5 m footprint is ours, added through `extras`. `durbar-shrines.js` also holds Kal Bhairav, the Taleju Bell and smaller Durbar Square shrines.

