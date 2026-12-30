# Mountains round a city: relief in, picture out

One look for any city: forest and terraces, bare rock, snow, glaciers, true sun and shade, air between the ridges, clouds at the faces, snow plumes. Kathmandu and Pokhara differ only in their relief and a dozen numbers.

```js
import {mountains} from './range/range.js'
const range=mountains({uniforms,horizon,site,early})   // horizon: from src/sunlight.js
scene.add(range.group)
await range.ready                                      // the first, rough relief stands
// every picture, after the camera is placed and camera.updateMatrixWorld():
range.update(camera)
// later, when the finer pack is here:
await range.refine(bytes,{renderer,pause:nextFrame,warm:group=>…})
range.choose(true)                                     // false: back to the rough one (Low, phones)
```

`src/sky.js` does all of this for a page that uses `skyline(scene,early,uniforms,site)`.

## Relief data

`early` and the bytes for `refine` are packs written by the two scripts, gzipped or not:

1. `python3 scripts/mountains.py fetch DIR`, then `python3 scripts/mountains.py grids DIR CITY`. Add the city to `CITIES`: its zero point, metres per degree and grids `[name, cell, x0, z0, w, h]`, finest first. Copernicus GLO-30.
2. `node scripts/mountains.mjs DIR CITY` writes `assets/range/CITY-early.bin.gz` and `CITY-fine.bin.gz`. The two together are the full relief, the second alone is of no use.

Relief measured otherwise (Pokhara: `scripts/pokhara/range.mjs`): write each grid as `DIR/CITY-NAME.i16` ((w+1) x (h+1) heights over the city's zero, in quarter metres, rows from north to south), an optional mask `DIR/CITY-NAME.seen` (one byte per 16 x 16 cells, 0 = never in view) and `DIR/CITY.json`, and start at step 2.

Rules: metres, x east, y up, z south, the same as the game. `w` and `h` divisible by 64 (`rim`, `range`) or 16 (`far`); corners of an inner grid on a whole multiple of 16 cells of the outer one. Heights without the curve of the earth, the shader adds it. Grid names choose the care taken (`src/range/plan.js`, `PLAN` in `scripts/mountains.mjs`): `rim` hills within 25 km, `range` peaks at 25 to 120 km, `far` the rest.

## `site`

| Field | What |
|---|---|
| `grids` | names, finest first; a coarser grid leaves out what a finer one covers |
| `floor` | the grid that also lies under the city, or none; it steps aside near the camera |
| `wild` | true: no town and no map edge of Kathmandu in the colours of the land |
| `zero` | metres above the sea of y = 0; snow, trees and rock go by true height |
| `middle` | centre of the places one can stand, [x,z]; meshes are sorted from there outwards |
| `box`, `shadeCell` | [x0,z0,x1,z1] and cell of the shadow map of the whole country (256 m) |
| `snowline` | true metres on open slopes; shaded slopes 330 m lower, gullies too |
| `clouds` | `{grid,height,apart,count,size,least}`: clouds at faces near `height`, not nearer than `least` |
| `plumes` | `{grid,apart,count}`: the highest summits, `apart` metres from each other |

See `src/range/kathmandu.js`, `src/range/pokhara.js`.

## `uniforms` it shares with the page

From `src/light.js`: `solarDir sunDir direct bounce skyTop fogColor cloud mist damp dusk`; `time`, `night`; and `vapour`, `afterDark` (= night), `rainfall` (= wet), which `skyline` adds. `vapour` is the 256 x 256 noise of `src/far-land.js` (r cloud, g settlement, b river, a random). `country()` in `src/far-land.js` colours farmland and forest and knows the edge of Kathmandu's map (`surveyMargin`): another city sets `wild`, or gives them numbers of its own.

Optional: `scans`, `planAt`, `planOf` (`src/far-map.js`). With them the valley floor shows the city's real roofs, roads and rivers.

## How it is drawn

- A worker (`src/range/worker.js`, in the page itself where there is none) unpacks the wavelet, triangulates by visible error, makes the picture of the surface (lean, folds, openness) and, whenever the sun has moved by 0.16 degrees, sweeps the shadow over the country. 
- Drawn after the opaque city and before the sky, near to far, on a depth scale of its own (`rangeDepth`, `src/range/depth.js`). Everything that should stand among the mountains or on the far ground must use the same function, a little nearer: the far streetlamps do (`src/city-lights.js`).
- `src/range/air.js` is the only haze: the city's last tiles use it too. Change it there.

To look at it without the city: `node scripts/range-page.mjs OUTDIR pokhara:lake@9 kathmandu:h500@6.3 --time` (two seconds to open). In the game: `scripts/range-shots.mjs`. What it costs next to another build: `scripts/range-ab.mjs`; measure a build against itself first, for the noise.
