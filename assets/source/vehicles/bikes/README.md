# Close-up two-wheelers

Gorkha 350, Baagh 220, Sathi 100, Danfe 250 and Himal 200. Each has its own Python file; `kit.py` holds the shapes, `parts.py` what several bikes share (wheels, forks, levers, cylinders, silencers, stands).

1. `python3 -B dry.py baagh` checks a bike without Blender: triangles, their share per line, pieces that are inside out.
2. `blender -b --factory-startup --python-exit-code 1 --python bake.py -- <mesh folder> 0,1,2,3 baagh` bakes the four levels with their open sky (ambient occlusion).
3. `node pack.mjs <mesh folder> <out folder> baagh` simplifies to 44,000 / 9,600 / 2,000 / 300 triangles and writes `bikes-baagh.glb`.
4. `node decals.mjs <out folder>` draws `bikes-sheet.webp` (badges, plates, clock faces) from `decals.json`.

Copy the results to `assets/runtime/`. Metres, x to the rider's left, y up, z ahead, ground at zero.

`src/bikes-pro.js` holds the paints (`FINISHES`), the materials and the instanced fleet. Needles and figures of the clocks are drawn there, over the faces of the sheet. Handling, seat and sound pitch are in `src/ride.js`. A new kind goes at the end of `RIDES` in `src/net/wire.js`, with an old kind beside it for older players. Phones do not load these packs: `src/rider.js` and `src/props.js` then show the light bike of the same family.
