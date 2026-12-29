# City scooters and street singles

The meshes are original. The photos listed in `research/vehicles/{chari-110,maiti-125,naag-200,yak-150}` are visual references only. Dimensions are in metres. The local frame has +x to the rider’s left, +y up and +z forwards. Fork, front wheel, rear wheel and stand have separate pivots for the ridden model.

| Name | Wheelbase | Front / rear radius | Driver seat |
| --- | ---: | ---: | ---: |
| Chari 110 | 1.260 | .233 / .217 | .77 |
| Maiti 125 | 1.260 | .233 / .217 | .77 |
| Naag 200 | 1.357 | .293 / .306 | .82 |
| Yak 150 | 1.330 | .296 / .300 | .79 |

Grip centres use the same local frame, with the fork straight ahead. Each axis points from the switch housing to the bar end. Rotate both centres about the fork pivot and rotate the axes by the same steering angle. The scooter values include the dash translation. The Naag saddle lift affects the rider only.

| Name | Left centre | Left unit axis | Right centre | Right unit axis |
| --- | --- | --- | --- | --- |
| Chari 110 | (.2935, 1.109, .1335) | (.919500, .031983, -.391787) | (-.2935, 1.109, .1335) | (-.919500, .031983, -.391787) |
| Maiti 125 | (.2935, 1.109, .1335) | (.919500, .031983, -.391787) | (-.2935, 1.109, .1335) | (-.919500, .031983, -.391787) |
| Naag 200 | (.317, 1.031, .197) | (.893931, -.119191, -.432067) | (-.317, 1.031, .197) | (-.893931, -.119191, -.432067) |
| Yak 150 | (.317, 1.031, .197) | (.893931, -.119191, -.432067) | (-.317, 1.031, .197) | (-.893931, -.119191, -.432067) |

Chari defines the scooter running gear and the apron and lens helpers. Maiti has its own body, seat and dash surround. Both motorcycles use the chassis in `street.py`. The shared bike kit next door provides the parts, occlusion baker, decals and compressed GLB writer.

From the repository root in the Linux build copy, with Blender 4.3.2 and the project dependencies available, run

```sh
BLENDER=/path/to/blender bash assets/source/vehicles/scooters/make.sh chari maiti naag yak
```

The default output is `checks/pro-scooters/packs`. Copy just `scooters-*.glb` from there to `assets/runtime`. The optional cabin bundle registers the paint combinations and the two instanced shopping loads. The small configuration uses the family models. The same family provides the light fallback on a missing pack.
