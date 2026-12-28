# Ordinary buildings

Reference photographs are for visual study only. None are shipped with the game.

## Building types and proportions

- [Houses on the Vishnumati](https://commons.wikimedia.org/wiki/File:Houses_along_the_Vishnumati_river_-_Kathmandu,_Nepal_-_panoramio.jpg) and [Rainbow over Kathmandu](https://commons.wikimedia.org/wiki/File:Rainbow_over_Kathmandu.jpg) show the sharp change from painted balconies to exposed structural grids at corners.
- [Thamel roofscape](https://commons.wikimedia.org/wiki/File:Nepal_-_Kathmandu_-_Roofscape_1_(493491524).jpg) shows stair houses, tanks and low roof walls. Roof heights and setbacks vary even in the same row.
- [Durbar Marg](https://commons.wikimedia.org/wiki/File:Durbar_Marg_(12691637245).jpg), [New Baneshwor](https://commons.wikimedia.org/wiki/File:New_Baneshwor_Kathmandu_-_Flickr_-_thapa.laxman.jpg), [Koteshwor overpass](https://commons.wikimedia.org/wiki/File:Overhead_Bridge_at_Koteshwor.jpg) and [Asan](https://commons.wikimedia.org/wiki/File:Asan_house_front.jpg) inform street elevations. New Road has multiple commercial signs above ground level. Older inner lanes retain wooden relief and deep cornices.
- Hospital references 0, 5, 6 below show masonry wings framing recessed glass. Apartment towers 11–18 have vertical trim beside balcony stacks. Schools 22–28 have long shaded verandas. Petrol pumps 33–37 have bright narrow fascias and islands under broad canopies. Balaju 45–54 shows pitched sheet roofs. Residential references 55–66 show iron and concrete railings, gate piers and small rooftop terraces. New Road 68–76 shows signage and roller shutters.

- [0 · thehimalayantimes.com](https://thehimalayantimes.com/kathmandu/om-hospital-tense-after-patients-death-post-surgery)
- [5 · english.insurancekhabar.com](https://english.insurancekhabar.com/ime-life-insurance-members-to-get-special-discount-at-hams-hospital-2/)
- [6 · thehimalayantimes.com](https://thehimalayantimes.com/kathmandu/bir-hospital-launches-phone-consultation-service)
- [11 · www.rentalnepal.com](https://www.rentalnepal.com/property/semi-furnished-apartment-for-rent-in-dhapasi-kathmandu-13759/)
- [16 · grande-towers.blogspot.com](https://grande-towers.blogspot.com/)
- [18 · aitchomes.com](https://aitchomes.com/blog/top-apartments-in-kathmandu-nepal)
- [22 · www.recordnepal.com](https://www.recordnepal.com/budhanilkantha-school-the-center-for-exclusion)
- [24 · kathmandupost.com](https://kathmandupost.com/national/2025/06/28/amar-babu-or-the-terror-of-durbar-high-school)
- [28 · kathmandupost.com](https://kathmandupost.com/national/2024/08/12/kathmandu-metropolis-issues-evacuation-order-to-bansbari-based-chandbagh-school)
- [33 · thehimalayantimes.com](https://thehimalayantimes.com/business/noc-withdraws-plan-to-promote-infeasible-model-petrol-pumps)
- [34 · turantcall.com](https://turantcall.com/details/bagmati-oil-suppliers-1710321415/Petrol_Station)
- [37 · gaurishankarpetro.com.np](https://gaurishankarpetro.com.np/)
- [45 · annapurnapost.com](https://annapurnapost.com/story/476622/)
- [47 · www.linkedin.com](https://www.linkedin.com/posts/jeevan-shrestha-832413161_nepal-kathmandu-factorysetup-activity-7432444287386177537-sT6N)
- [49 · www.capitalnepal.com](https://www.capitalnepal.com/detail/80467)
- [54 · www.propertykarobar.com](https://www.propertykarobar.com/commercial-building-on-rent-in-balaju-kathmandu)
- [55 · gharsansarnepal.com](https://gharsansarnepal.com/house-in-kathmandu/1257)
- [59 · www.nepalhomes.com](https://www.nepalhomes.com/detail/house-for-sale-NH28130)
- [60 · www.gharghaderi.com](https://www.gharghaderi.com/house/9210-House-sale-in-kumari-mandir-mandikatar/)
- [63 · www.salesnepal.com](https://www.salesnepal.com/property/house-for-sale-in-mandikhatar-kathmandu-14056/)
- [64 · www.nepalhomes.com](https://www.nepalhomes.com/detail/house-for-sale-in-hattigauda-bishnumati-NH21599)
- [66 · www.hukurealestate.com](https://www.hukurealestate.com/properties/178)
- [68 · www.minube.it](https://www.minube.it/posto-preferito/new-road-a2229716)
- [69 · risingnepaldaily.com](https://risingnepaldaily.com/news/37978)
- [70 · en.setopati.com](https://en.setopati.com/social/162454)
- [72 · blog.housingnepal.com](https://blog.housingnepal.com/2021/03/commercial-house-for-sale-at-new-road.html)
- [75 · kathmandupost.com](https://kathmandupost.com/money/2015/06/05/markets-start-humming-again-as-shoppers-return)
- [76 · www.bikashnews.com](https://www.bikashnews.com/2025/02/25/542148.html)

## Reproduction

Run `node scripts/facades.mjs` after installing the project's dependencies to draw the original signs and window panels. The two OFL typefaces are Yatra One and Barlow Condensed already credited and packaged in this game. Sign names are invented. Scans are existing Poly Haven CC0 layers.

After regenerating `data/valley.bin`, rerun `node scripts/facades.mjs --map` against the same local OpenStreetMap extracts (© OpenStreetMap contributors, ODbL). The generated sidecar is ordered by building number and footprint edge. It carries sparse original use tags, party walls, the best front edge, road category and setback. No additional runtime requests. Unknown-use buildings and details beyond OSM are inferred.

## Review log

1. The old Baneshwor view repeated stained plaster across whole blocks, with featureless roof slabs beyond close range. The Vishnumati and Thamel photographs have exposed red brick side walls, roof enclosures and tanks. Added distinct OSM-aware front and side materials, stair rooms, and shared roof details.
2. First roof and Asan comparisons showed near-invisible parapets and a fascia cutting through a hospital sign. Offset large signs, added inner parapet faces and caps, and cut the distant shell cost by merging the outside face with the wall.
3. Street checks in the eight target areas showed piers crossing shop signs. Stopped columns at the shop lintel and pulled flexes clear of the frame. Narrowed secondary windows in concrete grids. Added ridge roofs on eligible four-sided Newar buildings and sheds.
4. The suburban roof and night views showed identical roof treatments, bright windows and nearly empty slabs. Added sheet shades, independent curtain phases and a low-cost distant tank silhouette. The current lighting shader uses the sash mask for warm and cool windows.
5. Aerial comparisons showed old-town tiled roofs, flat industrial buildings and mixed pastel suburbs. On a camera jump a second mesh covered many counters, even on the nearest building. Two consecutive looks at one position reproduced the failure and revealed the shop on the second update. Kept the two views for the streaming owner.
6. Repeated the street checks after allowing the mask to settle. Compared Chabahil and New Road with references 68–76. Added upper-storey retail strips, varied commercial signs, broke up the repeated old curtain panels and used named New Road and Durbar Marg road segments to weight commercial buildings.

### Streaming handoff

In `src/blocks.js`, the distant tile visibility mask is computed before the near mesh is installed. On a fresh jump, the first full update can return with no future update scheduled. In Baneshwor, `look([2907.2,1.7,1700.2],[2901.1,4.3,1691.6])` once gives `checks/homes/r4first.png` and the same call again gives `checks/homes/r4again.png`. In the first, flat distant windows obscure the recessed entrances. Recompute the mask after building the queue, before setting distant tile visibility. No changes here to the shared streamer.

## Final measurements

Counted the emitted primitives for every ordinary footprint in the valley, excluding 28 special models and landmarks. The largest full block was 26,272 triangles at (-52,45), the largest plain block 3,460. Far averaged 23.30 per building. The densest old-town sample peaked at 23,696 full triangles, typical suburban tiles had a median 6,199. In a warmed Node run with real Batch geometry and mesh conversion, full suburban p95 was 1.67 ms, dense p95 2.89 ms, worst sampled full 7.30 ms, worst sampled plain 0.89 ms. These are ordinary-building timings only. Road furniture, hand-modelled places and frame rendering are separate. The local project check passed. The standalone QA build was 25,521,298 bytes at the time of capture.

## Covered streets and New Road Gate

For a replacement valley map, generate the facade map first. Then run `~/.local/bin/heavy node scripts/passages-check.mjs --bake` to regenerate the sparse building-to-lane table from the open OpenStreetMap ways (© OpenStreetMap contributors, ODbL). Re-run that command without `--bake` to verify it. A change to clearance can change shortest mission routes, so regenerate the mission bake after checking the new routes.

New Road Gate follows the [CC0 reference photograph](https://commons.wikimedia.org/wiki/File:New_Road_Gate.jpg) and [a second view from New Road](https://commons.wikimedia.org/wiki/File:New_Road-kathmandu-06.jpg). Neither photograph is shipped. The broad central opening, two side portals, ivory parapet with a central crest, tiled turrets, red eave and paired guardians are a geometric interpretation. The road centre lines fix the openings. Decoration and vertical proportions are estimated. Look from [418,1.7,310.4] towards [402,4.35,308.2].

The audit found 837 crossing spans on 633 open segments. The actual footprint cuts include 579 crossed buildings and 126 adjacent setbacks. The player is clamped 30 m inside the map, so a second run with expanded bounds isolates that constraint on six edge segments. A separate centreline survey also counts hand-built sites, whose solids are outside the scope of the automated cuts.
