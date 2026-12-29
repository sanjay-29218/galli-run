# Pashupatinath and the Bagmati ghats

The local axes follow the sanctuary eaves, with the origin at game (3912, −495) and downstream along (−0.6, 0.8). Coordinates are in metres. The geometry is original and procedural. The module uses the shared game material atlas and planting system. Reference photos are for study only.

## Survey

I used the downloaded OpenStreetMap extracts with `node scripts/osm.mjs near 3950 -495 205 all`. The footprint of way 913170315 sets the centre and orientation. Area 125634570 follows the western bank of the Bagmati, which is mapped as water 751466756 and waterway 751466758. I sampled both shores of the water polygon and extended the two footbridge axes (112664331 and 37707651) onto dry land. The service road 80913710 ends at the southern bridge. The stairs behind the shrines broadly follow 32911668. The line of 11 small shrines (1032548353–63) turns into six larger shrines (258616171 and neighbours) beside the flight.

I used the [Nepal Tourism Board's Cultural Treasures of Nepal](https://trade.ntb.gov.np/wp-content/uploads/2023/04/cultural-treasures-of-nepal-inside.pdf#page=17) and [UNESCO's heritage assessment](https://whc.unesco.org/document/205121#page=277) for the 23.6 m pagoda height including its pinnacle. The 6 m OSM height is close to the lower wall alone.

## Photo studies

- [Aryaghat from the shrines](https://commons.wikimedia.org/wiki/File:Aryaghat,_Bagmati_river_and_Pashupatinath_temple_-_panoramio.jpg) for the river stair, white plaster, arched pati openings, dark wooden pavilion and smaller shrines at the foot of the wall.
- [Overview from above the east bank](https://commons.wikimedia.org/wiki/File:Pashupatinath.Overview.jpg) for the placement of the paired bridges, shallow roof pitches and the profile of the white shikharas.
- [West gate](https://commons.wikimedia.org/wiki/File:Western_entrance_of_Pasupatinath_Temple,_Front_Gate-IMG_3466.jpg) for the cream portal, painted panels and shallow gilded canopy.
- [Courtyard and Nandi](https://1.bp.blogspot.com/-nZOrXrsAVho/WiXc9XunVmI/AAAAAAAA1TM/ADlwKzsnJwUcmCcPx4jS_aHru6knjjfbQCLcBGAs/s1600/Nepal.jpg) for the folded legs, tail, roof overhangs and gilded seams.

## Second study

The gate and stall inscriptions for both sites use short text runs drawn at 23 px with Devanagari Sangam MN at authoring time. The module stores the painted strokes as rectangles and ships no font or texture.

The stepped east bank in photographs 04 and 08 rises in two stages behind the water steps. Photograph 05 shows the slim square shikharas with flared caps and the gap behind them. Photographs 00, 01 and 03 show the black roofs, staining and arcades of the west side. Photograph 09 shows the red stripe on the white bridge parapet. Photograph 06 informed the red and white tower at Gorakhnath (way 112664329). That shrine sits within footway 80913709, reached via ways 32911668 and 80913706.

The terrace heights, stair pitches, shrine mouldings, wood platforms and grouped rest houses are approximations. The west portal uses stylised painted panels with gilded relief and a trident. The low rail leaves the court view-only. The wood stacks are unoccupied and the smoke is static. All photographs below are local study copies, never game assets.

- [Study 00](https://commons.wikimedia.org/wiki/File:Aryaghat,_Bagmati_river_and_Pashupatinath_temple_-_panoramio.jpg)
- [Study 01](https://commons.wikimedia.org/wiki/File:Pashupatinath.Overview.jpg)
- [Study 02](https://commons.wikimedia.org/wiki/File:Western_entrance_of_Pasupatinath_Temple,_Front_Gate-IMG_3466.jpg)
- [Study 03](https://commons.wikimedia.org/wiki/File:Pashupatinath_Temple-2020.jpg)
- [Study 04](https://commons.wikimedia.org/wiki/File:Shivalaya_Pashupatinath_Kathmandu_Nepal_Rajesh_Dhungana_%285%29.jpg)
- [Study 05](https://commons.wikimedia.org/wiki/File:The_Pashupatinath_Temple_27.jpg)
- [Study 06](https://commons.wikimedia.org/wiki/File:Gorakhnath_or_Goraksanath_Temple_Mrigasthali_Pasupati_Kathmandu_Nepal_Rajesh_Dhungana_%284%29.jpg)
- [Study 07](https://commons.wikimedia.org/wiki/File:Pashupatinath_temple_at_night_time.jpg)
- [Study 08](https://commons.wikimedia.org/wiki/File:Shivalaya_Pashupatinath_Kathmandu_Nepal_Rajesh_Dhungana_%2818%29.jpg)
- [Study 09](https://commons.wikimedia.org/wiki/File:Pashupatinath_%2817804565536%29.jpg)

## West entrance and walking survey

Study 02 shows a nearly level entry with darker carved wood framing pale painted walls, small figures over the niches and a raised central gable. Study 00 shows the much longer stairway down to Arya Ghat. In game, the paved approach rises 3.81 m in 34 m and levels out before three 176 mm risers. The court is 4.40 m above the street and 15 risers above the 1.76 m river terrace. The square tapers down to street height on the side paths, before the neighbouring buildings. The north bay ends at a brass rail so that the offset view of Nandi is accessible from way 185567049.

An idle pedestrian was sampled at local (40.88, 48.20), outside the ghat mesh at the foot of the bridge. Idle walkers use a wider offset than moving pedestrians. Their shared obstacle test ignores water. The site now supplies the exposed channel and wet treads as solid strips with cutouts along both bridge rails. This limits the player to the upper five steps of the main ghats too.

## Surroundings round, December 2026

What the model lacked, from the photographs and the brief. Items 12, 16 and 19 follow the brief and not one particular photograph. All of it is now built in `pashupatinath-ghats.js`, with `devotion.js` and `smoke.js`:

1. Square stone platforms built out over the river stairs, with laid wood, a burning stack and an ash bed. There are no bodies.
2. Smoke that rises and drifts from them, and embers.
3. A tall stack of split logs against the wall by the gate stair.
4. Blue slatted benches on the ghat.
5. Small stone chaityas along the foot of the long rest house.
6. Holy men on low platforms, with mats, tridents and brass pots.
7. Bachhareshwari on the west bank below the bridge, with red cloth fringes under both roofs.
8. A white domed shrine and two red ones beside it.
9. Washing hung across the arcade of the rest house.
10. Tall masts bound in saffron cloth with pennants.
11. Aarti tables with three-tier lamps, bells, marigold strings and bulbs.
12. Striped carpets, stacked plastic chairs and loudspeakers for the evening worship.
13. People sitting on the far stairs, looking across the river.
14. Small shrines in the gaps between the white shikharas.
15. The lane from the west packed with sellers of beads, marigolds, vermilion, brass, cloth and offerings under sheets and umbrellas.
16. Shoe racks and iron lamp racks beside the west gate.
17. A second pagoda, Bhasmeshwar, by the round platforms downstream, and an open wood store with a beam scale.
18. Leaf bowls and petals on the water and the paving.
19. Spotted deer inside a chain fence on Mrigasthali.

Approximate: heights of the small shrines, the position of the wood store and masts, and the pen, whose real outline is not in the map. The pati that stood where Bachhareshwari belongs had no footprint in OpenStreetMap. It moved back to the mapped long hall 913244097.

Further pictures looked at (Wikimedia Commons, study only):

- https://commons.wikimedia.org/wiki/File:Flames_of_Farewell-_The_cremation_ghats_of_Pashupatinath.jpg
- https://commons.wikimedia.org/wiki/File:Monkeys_at_Pashupatinath_-_panoramio.jpg
- https://commons.wikimedia.org/wiki/File:Pashupatinath_Temple%27s_Monkey.jpg
- https://commons.wikimedia.org/wiki/File:A_monkey_eating_a_seized_pack_of_sweet_sugar_in_Pashupatinath_Temple.png
- https://commons.wikimedia.org/wiki/File:Pashupatinath-Affe-06-2014-gje.jpg
- https://commons.wikimedia.org/wiki/File:Pashupatinath-Affe-02-2007-gje.jpg
- https://commons.wikimedia.org/wiki/File:Pashupatinath-Affe-04-2014-gje.jpg
- https://commons.wikimedia.org/wiki/File:Monkey_at_Pashupatinath_Temple.jpg
- https://commons.wikimedia.org/wiki/File:Bachhareshwari_Temple_20170707_124244.jpg
- https://commons.wikimedia.org/wiki/File:Bachhareshwari_Temple_20170707_124246.jpg
- https://commons.wikimedia.org/wiki/File:Sadu_Kathmandu_Pashupatinath_2006_Luca_Galuzzi.jpg
- https://commons.wikimedia.org/wiki/File:Sadhu_Giving_Blessings_to_a_Devotee_During_Maha_Shivaratri_at_Pashupatinath_Temple,_Kathmandu,_Nepal-070A6924.jpg
- https://commons.wikimedia.org/wiki/File:Sadhu_during_Maha_Shivaratri_Celebrations_at_Pashupatinath_Temple,_Kathmandu,_Nepal-070A6901.jpg
- https://commons.wikimedia.org/wiki/File:PAS_-_Sadhu_at_Pashupatinath_Temple,_Kathmandu,_Nepal,_2016.jpg
- https://commons.wikimedia.org/wiki/File:Sadhu_during_Maha_Shivaratri_Celebrations_at_Pashupatinath_Temple,_Kathmandu,_Nepal-070A6903.jpg
- https://commons.wikimedia.org/wiki/File:PAS_-_Sadhus_at_Pashupatinath_Temple,_Kathmandu,_Nepal,_2016.jpg
