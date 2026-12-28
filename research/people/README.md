# Character assets and fitting tests

## Sources and redistribution

The three playable bodies and fourteen pedestrians are converted adult
[Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox)
models from the high and low [rocketbox-threejs](https://github.com/ch-bas/rocketbox-threejs)
archives. The local animation archive supplies walk, talk, idle and look around.
Its 25 clips per rig omit running.

I took the following four files from Microsoft's
[XY motion directory at 0943055](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Animations/all_animations_max_motextr_xy).
The Git blob IDs match the [conversion project's catalogue](https://github.com/ch-bas/rocketbox-threejs/blob/main/pipeline/animations.json).
The files are included here unchanged. They are authored running clips. The capture technique is unverified.

| Source | Git object |
| --- | --- |
| m_run_neutral.max.fbx | f6346c68a30da9b89b4d561de885818c0e2f4080 |
| m_run_fast_01.max.fbx | 3c07e032de09173b6d9e0ffd6218943bc6ebcefd |
| f_run_neutral.max.fbx | 145d6aebb39825777af8fa483abd0ff44f3e3fb0 |
| f_run_fast_01.max.fbx | 0a0d4c80ef9e57d456b7f54f64cb5989c79a8fa8 |

Avatars and motion are copyright 2020 Microsoft, [MIT](https://github.com/microsoft/Microsoft-Rocketbox/blob/0943055db6ec570bcef9f2c8b41c9e5467c808f9/LICENSE.md).
The offline build includes [the full notice](../../assets/LICENSE-ROCKETBOX.md)
and the MIT notice for rocketbox-threejs, copyright 2026 bassem chagra.
The existing CC0 Hiking Backpack and Sport Motorcycle are credited in
[the asset register](../../assets/CREDITS.md).

The additional garments, straps, basket, thread and brocade patterns are
procedural meshes and textures. The [topi photograph](https://mayur.ocnk.net/product/191)
informed the stepped diamonds and folded crown. A [porter photograph](https://awazo.com/article/worker_1.html)
informed how the tapered basket hangs from the forehead strap.
Reference images and real people's faces are excluded from the game assets.

## Reproduction

Run from the project root. The packer bakes the FBX root into the pelvis
at 30 Hz, converts centimetres to metres and retains body motion in the clips.
The game removes forward travel and synchronizes the gait to distance.
The three hero meshes keep eight expression targets and use curved subdivision
only on the head. Crowd meshes share material and vertex data between
index sets. Clothing is generated once per style and detail level.

```sh
~/.local/bin/heavy node scripts/assets.mjs people
~/.local/bin/heavy node scripts/runner.mjs checks/people/final
export GALLI_OUT=checks/people/game.html
~/.local/bin/heavy node scripts/build.mjs
~/.local/bin/heavy node scripts/runner.mjs checks/people/final game
```

The studio renders on Metal with the game's atmosphere, sun and character
shadows. The second test exercises the offline game and its full postprocessing.
The benchmark uses the valley road graph, seeded spawns, a moving player and
a 60 Hz clock. It discards the first 100 ticks and averages 500, including
scene traversal and explicit skeleton matrix updates for visible characters.
It excludes GPU work, renderer submission, map rendering and initial loading.
The 24-person case runs on the same Mac. The gait metric tracks the left toe's
forward displacement between consecutive frames within 18 mm of flat ground.
The step test checks finite and reachable poses on an 8% incline with a 16 cm
step, then mounts a pitched motorcycle, hides and restores the actor, and dismounts.

## Visual review

- The first turntables exposed the fit of the backpack. The pack now follows the chest bone and has padded straps.
- The early crowd pass drew detail levels together. Each material now uses a single mesh and switches its index buffer.
- The garment views exposed trousers crossing the sari. Underlying triangles are trimmed in bind pose and the pleats follow the thighs and calves.
- The movement strips and toe probes caught a sliding push-off. Adjusting the toe anchor reduced sprint drift from about 18 to 0.53 mm per frame.
- Face close-ups at 1.5 m revealed uneven lips after subdivision. Quantizing the largest influence as a residual keeps the skin weights normalized.
- A final fitting pass separated the shoulder wraps from the robe and kurta, inclined the porter under the load and adjusted the arm clearance.

Against the Indra Chok street photograph, the variety of layers, warm
textiles and carried loads helps distinguish silhouettes at street distance.
People still share a small number of gaits and the same few proportions.
The [console footage reference](https://www.gtaboom.com/rockstar-confirms-using-in-game-ps5-footage-for-gta-6-trailer-2-e749)
has finer hair, skin microstructure, softer indirect shadows and more expressive eyes.
These meshes use cutout hair, approximated skin scattering and bone-driven fabric.
Long hems and hands can still intersect during wide strides or gestures.

## Street and portrait checks

The 0.7 m portrait and nape views use the same 29° lens. The follow view
uses the gameplay 57° lens and a 4.7 m horizontal offset. The comparison
sheets in `checks/people/final` show the earlier version above the revision.
The chase comparison is cropped at native pixel size. A shared procedural
fibre texture drives pigmentation, normal variation, cutouts and two
directional reflection lobes. Extra strips follow the scalp skin weights.
Crowd strips are hidden beyond 4.5 m. The original hair mesh still has a
visible split near the crown in a close rear view.

The `roads` mode of the studio exercises road classes 0–3, both sides of
the 6 m class 1 threshold, and an occupied road. It checks ground heights,
perpendicular crossing direction, and clearance around a wall, pole and
tree. The last run observed 23 crossings on clear main roads and no entry
onto the occupied road. The `crowd` factory takes optional tree and traffic
callbacks after the population count. The game supplies
`(x,z,hits)=>green.near(x,z,hits)` and `()=>traffic.inspect()` once those
systems are constructed. The crossing check projects current vehicle
velocities over the crossing. Vehicles can still turn or change speed.

The final `nearby.png` sheet shows all 14 pedestrians. The `fit.png` sheet
checks two lower, asymmetric Dhaka topis and the 54 mm naamlo on the porter
from three directions. The headband follows six measured cross-sections of
his head, with extra clearance at the brows. Each strap tapers at the temples
and runs over the doko rim to the foot. Skin multipliers are shared across
face and limb textures on the graded characters. The lip hoop was on F012
(black hoodie). The packer removes its two sides before subdivision and
the studio checks the resulting UV indices.

## Final studio measurements

On the Apple M4 using Chromium's ANGLE Metal renderer, the hero and 60
pedestrians averaged 0.254 ms per tick for logic and animation, 0.626 ms
including traversal and skin matrices. With 24 pedestrians those numbers
were 0.115 ms and 0.264 ms. The tests include height and tree queries.
They use the valley's default spatial index without optional landmark
colliders or live vehicles. The test results in `checks/people/final/bench.json`
include counts for each outfit and the average sliding speed at four movement speeds.

The three playable characters draw 22,302, 24,442 and 23,260 triangles
respectively, including backpack, straps and hair. Per-pedestrian ranges
are 4,176–7,269 close, 1,587–3,043 medium and 496–1,183 far. The 20 GLBs
including the bag total 6,696,368 bytes. Their zipped base64 data occupies
7,730,276 bytes before accounting for the JavaScript code.
