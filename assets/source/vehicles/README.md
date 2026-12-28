# Galli Run vehicles

Run `~/.local/bin/heavy node scripts/vehicles.mjs` from the project root. The generator creates the original coachwork, drivers, signs and paint schemes. The motorcycle and scooter use the game's existing runtime meshes, with the same credits and licence as the street props. The glyphs use the bundled Yatra One (OFL). The sign atlas is generated from text, with fictional plate numbers.

The GLB contains three meshes per vehicle, named kind_0 through kind_2. The custom _RIG attribute encodes surface type, driver visibility and wheel axle pivots for the game renderer. World units are metres. The front is +Z.

The instanced renderer supplies paint through instanceColor and an outfit attribute containing packed shirt, helmet and accent RGB plus a load index. Load 0 is a solo rider, 1 a pillion in a topi, 2 a pillion in a shawl, and 3 a delivery case. The bike meshes include all four options. Tags 8 and 9 colour clothing and helmets, tags 11–14 select passenger parts, and tags 15–16 select the case. Optional parts are stored at one eighth scale inside the saddle for the depth pass and expanded only on the selected instances.

Reference photography is for local review only in the ignored checks directory. No downloaded photographs enter the vehicles or the game.
