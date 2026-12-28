# Street references and reproducible checks

- [Street Nepal, Kalanki to Koteshwor, July 2024](https://streetnepal.com/2024/07/beautiful-ringroad-section-from-koteshwor-to-kalanki/) — photographs 1–6 of Sanepa, Ekantakuna, Satdobato and Balkhu. The paired through roads have a thin divider, white dashed lane markings, a yellow edge, densely planted strips separating service roads and wide zebra crossings.
- [Nabin Babu Gurung, Setopati, Koteshwor traffic](https://www.setopati.com/social/320795) — photograph 6 shows the green direction boards, solar panels, bus shelters, utility poles and steel pedestrian railings. Photos used for study only.
- Map geometry and signals are from the project's OpenStreetMap extract. Check with `node scripts/osm.mjs near 1550 5236 100 all` and `node scripts/osm.mjs near 0 0 9500 all | grep traffic_signals`. There are 48 signals, often more than one in a single intersection. The approach layout is inferred from the road axes around grouped points. Extra Ring Road junctions, street furniture, planting, paint, worn surfaces and invented ads are illustrative.

The camera triples below are in engine metres. Use the repository shot script after building to a private GALLI_OUT file under checks/streets.

| Location | Eye | Target |
| --- | --- | --- |
| Kalanki | -2693,1.7,1445 | -2700,2,1398 |
| Koteshwor | 3998,1.7,3064 | 3998,2,3022 |
| Chabahil | 3693,1.7,-1192 | 3703,2,-1238 |
| Balaju | -1215,1.7,-2037 | -1127,2,-2082 |
| Satdobato | 1495,1.7,5270 | 1562,1.5,5226 |
| New Road | 314,1.7,301 | 287,2,299 |
| Kanti Path | 456,1.7,411 | 461,2,344 |
| Residential lane | -1749,1.7,-1320 | -1800,2,-1346 |
| Thapathali, Bagmati | 731,1.7,1875 | 811,2,1774 |
| Bishnumati | -626,1.7,462 | -696,2,488 |

Run `~/.local/bin/heavy node research/streets/verify.mjs` for a synthetic coverage test with intersecting streets, finite batch values, and wall and roadway clearances for a sample of street objects at these locations. Collision samples are circles, so a railing sample uses the physical width of the post for the placement test. The rider collision radius also fills the gaps between samples. The placement test uses the valley index without the additional landmark solids. Runtime placement uses the live index including landmarks.

## Inspection notes

1. Satdobato and Balaju. The first asphalt treatment still showed a grid of long dark seams. Restricted the scan to an unbroken band and mixed in gravel at a second scale. The first usable comparison temporarily omitted the map HUD during a parallel map change. Later rounds used the full game.
2. Satdobato, Thapathali and Bishnumati. The bridge parapets crossed riverside streets in the flat map. Split rail runs at intersecting roads. The service lanes needed more planting than the initial road-edge pass could fit.
3. Kalanki and Koteshwor. Two one-way halves produced staggered half-crossings. Aligned zebra stripes using projected approach distance while retaining stop lines only for inbound traffic. The references show a slim centre barrier. Some OSM widths overlap so the barrier cannot be continuous without narrowing the road.
4. Chabahil, Balaju and Bishnumati. Confirmed gaps for riverside traffic. Added concrete returns and reserved visibility in front of signs.
5. New Road, Kanti Path and a residential lane. Checked tight shopfronts, wires, lane surfaces and worn shoulders. Adjusted the overhead camera to avoid tall buildings obscuring New Road.
6. Southern Ring Road, Satdobato, Thapathali and Koteshwor. Checked paired solar lighting, concrete railings, planted service strips and zebra coverage. Moved the printed sign face ahead of the steel frame. Reused the shared spatial wet test to avoid constructing a second water index.

The street mesh assumes the game’s single flat ground plane. It does not reproduce the grade separation at Kalanki. Pavers and kerbs rise to 0.17 m but the shared walker height continues to use the road and ground levels.
7. New Road directly overhead, two Koteshwor approaches, Satdobato, Chabahil and Thapathali. Confirmed that the Koteshwor sign is readable. The overhead New Road scene still exceeded the whole-game draw target (397 calls), while the five eye-level views reported 270–304 calls. The road batch itself adds no separate draw. The largest of the six scenes had 633,355 triangles.

Final Node sample, excluding shared building work and GPU uploads: 195 ground tiles (256 m) averaged 0.71 ms, p95 1.46 ms, cold peak 4.50 ms. 3,120 detailed street cells (64 m) averaged 0.14 ms, p95 0.43 ms, peak 1.88 ms. The 100,000-query bridge obstacle sample averaged 0.116 microseconds. These are component measurements, not frame rates.

The three retained captures in checks/streets are koteshwor.png (4007,1.7,2874 to 4011,4,2910), satdobato.png (1550,63,5280 to 1549,0,5237), and thapathali.png (767,2,1829 to 816,2,1767).
