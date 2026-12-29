# Kathmandu buses, tempo and freight

The game uses four existing kinds. Both water and sand loads fit the tipper chassis. Paint indices 1 and 3 select water, matching the light fleet. No simulation, collision or wire IDs change. Coordinates are metres, with +z forward, +x on the passenger side and +y up.

| Body | Kind | Length × width × height | Axle spacing |
|---|---|---|---|
| Pipal | bus | 10.30 × 2.43 × 3.21 | 5.65 |
| Neel | private | 8.64 × 2.35 × 3.03 | 4.70 |
| Bijuli | tempo | 3.31 × 1.44 × 1.94 | 2.21 |
| Makar, Sindhu | tipper | 6.86 × 2.42 × 3.02 | 3.96 |

Body sections, lettering, eyes, flowers and badges are original. The three adults use the game's existing Microsoft Rocketbox avatars and textures under the [MIT licence](../../../LICENSE-ROCKETBOX.md). See [asset credits](../../../CREDITS.md). The signs use the Yatra One font already bundled by the game. Local comparison photographs and their source list stay under research/vehicles and never enter the pack.

## Rebuilding

From the repository root, make the sign proof with the headless browser, then use the Linux Blender and packing job. Give the second command one or more lowercase body names for a partial build.

```sh
HEAVY_MAX_WAIT=3600 ~/.local/bin/heavy node assets/source/vehicles/big/art.mjs
bash assets/source/vehicles/big/build.sh
```

The job stages the shared coachbuilder in checks/pro-big/input because the server excludes assets/source. It checks the wheelbases, triangle limits, the twelve nearby slots, the school bus, departure motion and every missing pack against the real light fleet. It returns five meshopt GLBs, a WebP sign sheet and the standalone game under checks/pro-big. The packs are copied into assets/runtime. Delete the test game when finished.

Each level has its own authored silhouette. Levels 0 and 1 have separate glass and vertex ambient occlusion. The low levels use solid windows. The shared car shader animates the axles, wipers, door and stand-in driver. The additional passengers are posed from the hero, heroHood and heroDenim skins offline in occupants.mjs. Their heads and outfits use the spare bottom rows of the sign sheet. The driver's tag 79 retains the shared +64 takeover flag. Tags 7, 15 and 16 mark the bag, passengers and conductor who leave when parked. Seated passengers each have a threshold in rig.y, compared to Q.people while drawing. Medium fills fewer seats, Ultra adds passengers on the aisle. The conductor's left wrist carries a weight in rig.y. The fractional part of the occupancy control drives two taps on departure. The lining (17), strips (18) and signs (10) glow at night while occupied. The additional surface wear follows the car shader's PRO_COAT switch.
