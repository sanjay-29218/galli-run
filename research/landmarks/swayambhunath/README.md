# Swayambhunath · स्वयम्भूनाथ

OpenStreetMap contributors, local Kathmandu extract. The plan uses way 201223707 for the stupa drum, 115379177 for the upper precinct, forest relation 3158938 and the surrounding street alignments for the foot. The 77 m relief is a design target. The slope contours are interpolated, with the NW extent shortened to stay clear of buildings and vehicles. Ways 24707651 and 925755319 give the eastern approach and its axis across the plaza. The two wider lanes and simplified bends make the approach playable. The grade steepens in the upper flight. The landing by the dorje is at court height. The two secondary paths through the trees follow the slope without separate stair geometry.

Ways 115376623 and 255752871 supply the towers' positions, sizes and 17 m heights. Ways 257581957 and 1179993484 locate Harati and the great vajra. House outlines are rounded and several are simplified. Their storeys, the pagoda, the placement of votives and trees, and the guardian sculptures are estimates. OSM node 10959703544 places Buddha statues near the foot of the straight flight. A second pair marks the lower entrance. The small hut near the bend is set back from the widened steps.

[Alexander von Rospatt, The Svayambhu Chaitya of Kathmandu, Project Himalayan Art](https://rubinmuseum.org/projecthimalayanart/essays/the-svayambhu-chaitya-of-kathmandu/) gives 8.5 m for the dome and 5 m for the harmika. [A Structure for Veneration](https://www.societyforasianart.org/sites/default/files/Maitland_A%20Structure%20for%20Veneration.pdf) describes the 365 steps and about 10 m of rings. The total to the tip is estimated at 27.7 m. The OSM height tag of 12 m alone cannot account for the full spire.

## Photo references reviewed

- [Court, wheels, shrines and flags](https://commons.wikimedia.org/wiki/File:Swayambhunath_2018.jpg)
- [Painted eyes, scallops and metalwork](https://commons.wikimedia.org/wiki/File:Eye_of_Swoyambunath.jpg)
- [Dome and spire proportions](https://commons.wikimedia.org/wiki/File:Swoyambhu_Mahachaitya_04.jpg)
- [Wooded hill silhouette](https://commons.wikimedia.org/wiki/File:Swayambhunath_Temple_Kathmandu_Nepal_IMG_8051_12.jpg)
- [Eastern staircase and rails](https://commons.wikimedia.org/wiki/File:Swayabhunath_Temple-IMG_3267.jpg)
- [Harati Temple and votives](https://commons.wikimedia.org/wiki/File:Swayambhunath_%2817824481046%29.jpg)
- [Shikhara ribs and doorway](https://commons.wikimedia.org/wiki/File:Swayambunath%2C_Kathmandu%2C_Nepal_%286%29.jpg)
- [Gilded Buddha figures](https://commons.wikimedia.org/wiki/File:Gautam_buddha_statue.jpg)
- [Amideva Buddha Park, three statues](https://commons.wikimedia.org/wiki/File:Three_monumental_Statues_at_Amideva_Buddha_Park_at_Swayambhunath-125.jpg)
- [Statues of Buddha](https://commons.wikimedia.org/wiki/File:Statues_Of_Buddha.JPG)
- [Buddha Park at Swayambhu](https://commons.wikimedia.org/wiki/File:Buddha_park_at_Swayambhu%2C_Kathmandu%2C_Nepal.jpg)
- [Buddha Park, central statue](https://commons.wikimedia.org/wiki/File:Buddha_statue_of_Buddha_park_Kathmandu.jpg)
- [Buddha Park, Swoyambhu](https://commons.wikimedia.org/wiki/File:Buddha_park_of_swoyambhu.jpg)
- [Amitabha and Padmasambhava](https://commons.wikimedia.org/wiki/File:2009-03_Kathmandu_04_Amitabha_und_Padmasambhava.jpg)

The numbered JPEGs follow this list in order. All surfaces and geometry use the game's own shared materials, original carvings and procedural meshes. No reference images ship.

## Survey and approximations

The towers have four stepped faces with projecting porches, tapering flutes and gilded crowns estimated from photos 3 and 7. The court's chaityas have turned, banded spires and square harmikas.

The east stair is 365 rises of 77/365 m. Way 1437106374 branches north near the bend, where the guardrail has an opening. The southern railing stops before the west path on 135461252. Four ancillary façades have been set back to keep the mapped path centrelines clear. The 36 votives, 110 working wheels and lamp groups represent the density of the court, with estimated placement. The Karmaraja Mahavihar massing uses way 115376616's centre and 5.5 m height, with a conjectural front elevation and roof. Way 115376612 is Dev Dharma Mahabihar near Harati. Buildings are exteriors.

Amideva Buddha Park is a separate streamed place about 620 m west, so the two complexes can switch detail independently. Its three plinths use ways 619948098, 619948099 and 619948100, with their long axis slightly east of north. The entrance straddles 311923718 and follows 311923716 and 311923721. The gate design, dimensions, headdresses, hands and robes are approximations. For the close view, the three gilded sculptures are bespoke sweeps and turned profiles. Chenrezig holds the lotus and mala with his outer arms, Amitabha cradles the bowl, and Guru Rinpoche carries the vajra, kapala and khatvanga. The skyline substitutes the shared seated Buddha carving. The park paving is at grade with the street. The short changes in level within the park are simplified.

## Verification

Run from the project root with GALLI_OUT=checks/landmarks/swayambhunath/game.html. Run each command through ~/.local/bin/heavy.

- node scripts/build.mjs
- node checks/landmarks/swayambhunath/geometry.mjs checks triangle and radius limits, finite vertices, planted heights, tree clearance on mapped routes, solid clearance at 12 cm intervals near both courts and the 365 risers.
- node checks/landmarks/swayambhunath/walk.mjs uses the offline game and window.__probe. It starts on the street and at each arrival, steps continuously to the summit, makes one full lap, and visits the Harati and monastery approaches, viewpoint route and both sides of the park.
- node scripts/check.mjs exercises the shared game checks.
