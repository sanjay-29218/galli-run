# Playable models

The builds use the four baked GLBs in assets/heroes and WebPs in assets/lobby. No casting, network access or Python installation is needed for a game build. See [asset credits](../../assets/CREDITS.md).

For an offline rebake use the source data and scripts at commit `959d4a9` (server/characters2). Follow scripts/casting/README.md there through the bake for W1 and M1 and the face renders for W1 and liveM. Set CAST below to the absolute path of its checks/characters2. The input includes the paired .json and .bin files and WebP textures. Run from the root of this version using the project's dependencies. On the shared server run each command through the machine's slot wrapper.

```sh
node scripts/heroes/bake.mjs "$CAST"
node scripts/heroes/heads.mjs
node scripts/heroes/render.mjs M,W face,turn,card,body,side,rear,cut0,cut1,cut2,cut3,walk,ride,swim,wave,fight,palm,hand,kit,wear1,wear2,wear3,wear4,far,blink,smile,talk,anger 850 high
for q in low medium ultra; do node scripts/heroes/render.mjs W,M face,body,cut0,cut1,cut2,cut3 420 "$q"; done
node scripts/heroes/sheets.mjs "$CAST"
```

The male bake keeps the game's m024 head, with its original rig and eight morph targets. From M1 it takes the shoes, hands and lower neck only. The HD male skin material carries the sharpened original head map in its emissive texture slot for transport. The renderer uses that map as colour. W1 supplies the woman's head, hands and eyes. The light and full geometry share joint order and bind matrices. The runtime builds hair from the guides in src/characters/cuts.js, which the build sends with the first player model; src/characters/hair.js draws it.

The clothes are fitted here, from the sources in assets/source/heroes: a shirt and slim jeans for her, a field jacket over a shirt and straight jeans for him. `outfit.mjs` fits each garment to the slimmer body with MakeHuman's own fitting data, smooths it once, tapers sleeves, waist and legs, binds it to the game's skeleton and removes what is hidden. `cloth.mjs` packs folds and light of both garments into one texture; the dyes stay in the shader. The bake also tapers the square corner of the man's photographed sideburns and removes skin that the clothes cover. The bake reads the HM08 base from the casting checkout beside CAST; pass another casting folder as the second argument if needed. `heads.mjs` measures both skulls and her shoulders afterwards and writes src/characters/heads.js, which the hair grows on. Run it after every bake. `ONLY=W` or `ONLY=M` bakes one figure and `DRAFT=1` gives a quick full-detail preview.

The test scene uses the game controller, materials, shadow uniforms and quality settings at fixed daytime light. It renders one actor without city scenery. The swim view steps the stroke without a water surface so the arms and clothes remain visible. Counts are WebGL draw triangles with hair and contact shadows. The sheets script also updates the two lobby portraits and the hair picker sprite.

After a two-city site build, run `node scripts/heroes/online.mjs` with GALLI_OUT pointing to the standalone Kathmandu HTML beside the site directory. The check intercepts the requests locally and counts the two meshes in use on a desktop in Pokhara and a phone in Kathmandu. The online pack log distinguishes an image from a decoded player mesh. `scripts/characters-page-check.mjs` checks the interactive preview, and `scripts/characters-check.mjs` exercises poses and encoded looks without a browser.
