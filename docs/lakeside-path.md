# Phewa promenade, first section

The playable sample runs from the bend north of Café Lake Yard, past High Tide,
to just south of Phewa Lake Love Garden. It covers about 201 m between game
coordinates z = −206 and −6. The two streaming areas meet at −94. Start at
Lakeside Cafés and walk south with Phewa on your right.

## What the references establish

- The path follows [way 44790126](https://www.openstreetmap.org/way/44790126).
  The two halls use footprints [415115124](https://www.openstreetmap.org/way/415115124)
  and [415115183](https://www.openstreetmap.org/way/415115183). Map data ©
  OpenStreetMap contributors, ODbL. The street network is unchanged.
- The mapped bank is **10.48–22.87 m** from the centre of the path. This is
  the shortest distance to a segment of [way 4748383](https://www.openstreetmap.org/way/4748383/history/72)
  in [Phewa Lake](https://www.openstreetmap.org/relation/8202581), sampled
  every 10 cm along the northing of [the June 2026 path](https://www.openstreetmap.org/way/44790126/history/15).
  At those 2,001 points the game's shoreline differs from the local extract
  by at most 4.3 cm east to west, consistent with rounding to decimetres.
  Both lines stay in place. This measures agreement with the map. The lake
  level and the slope of the bank can change what is visible from the path.
- In Martin Gygax’s May 2024 Street View, the [view along the walk](https://www.google.com/maps/@28.210875,83.9556333,3a,90y,281h,76t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgICT9p3vbg!2e10?hl=en)
  shows light slabs, worn margins and a row of willows. [Looking inland](https://www.google.com/maps/@28.210875,83.9556333,3a,90y,351h,80t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgICT9p3vbg!2e10?hl=en)
  shows Café Lake Yard’s blue fascia, white seating and exterior stair.
  [The reverse view](https://www.google.com/maps/@28.210875,83.9556333,3a,90y,110h,80t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgICT9p3vbg!2e10?hl=en)
  shows the Full Power frontage and the café-side lamps. [Across the bank](https://www.google.com/maps/@28.210875,83.9556333,3a,90y,197h,80t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgICT9p3vbg!2e10?hl=en)
  there are painted trunks and open boats.
- [Saddam19, 14 April 2026](https://commons.wikimedia.org/wiki/File:Lakeside_Street_Pokhara_April_2026.jpg)
  shows High Tide, gravel, stepping stones, a lighter paving course, overhead
  wires, white light and evening walkers. [Nabin K. Sapkota, 1 April 2023](https://commons.wikimedia.org/wiki/File:Phewa_Lake_Pokhara_2023_(4).jpg)
  shows narrow painted boats, white twin hulls with yellow rails and a float
  supported by blue drums.
- [The lookout in May 2024](https://www.google.com/maps/@28.2101028,83.9556,3a,90y,268h,80t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgICT9p2DNg!2e10?hl=en)
  has three fixed red hearts on green railings. [The entrance](https://www.google.com/maps/place/Phewa+Lake+Love+Garden/@28.2094912,83.9557932,3a,75y,90t/data=!3m5!1e2!3m3!1sCIABIhDQvoJ-JpQ8TAbmzrBtLaA2!2e10!3e12)
  is a separate walk-through arch with planters. Reference imagery stays out
  of the game.
- Martin Gygax’s [view across the bank](https://www.google.com/maps/@28.210875,83.9556333,3a,87y,212h,64t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgICT9p3vbg!2e10?hl=en)
  shows narrow hanging branches and a worn track below a grassy lip.
  [His view at the rail](https://www.google.com/maps/@28.2101028,83.9556,3a,90y,221h,55t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgICT9p2DNg!2e10?hl=en)
  puts the water alongside the lookout. In the first model the rail stood
  1.32–1.54 m inland at the ends and centre. The revised deck reaches another
  1.16 m toward the lake and a sloping stone apron meets the shore.
  [Sh BR’s January 2024 view](https://www.google.com/maps/@28.2100363,83.9557429,3a,90y,242h,72t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgIDtta7-_AE!2e10!3e11?hl=en)
  shows steps beside the wall. The deck, steps and planting use estimated
  dimensions.

## What needs local confirmation

The **two swings opposite High Tide are provisional**. The pictures establish
the fixed hearts but do not locate permanent swings on this stretch. The
frame and seats share one anchor in `src/pokhara/swings.js`. To move it, change
that anchor, check the full arc against the bank and the trees, then rebake
the solids and run the checks below.

The 2.38 m paving width, 27 willows, 11 lamps, tables, boat positions, landing,
crowds and times of day are visual estimates. Two detailed cafés and the
adjoining Full Power sign interpret the mapped points and halls. The
[April clearing report](https://kathmandupost.com/national/2026/04/04/illegal-structures-on-phewa-lakeside-torn-down)
concerns Sedi to Khapaundi. It does not establish which of these businesses
remain open.

The menu wording, colour of the lit strips, steam above the hatches and
evening groups are interpretations. The crowd grows around dusk and peaks
from about 6 to 9 pm in dry weather. Low quality and small screens get
smaller groups. Willow headings and sizes keep low branches off the paving.

## Trying the swings

Walk to the lake side of the path opposite High Tide. Use **E** or **Sit on
swing** beside either plank. Hold **W** or push the stick up. Hold **S**,
**Space** or **Brake** to slow down. Use **E** or **Step off** to return to
the bank. The seat settles before the rider steps down.

Run `sh scripts/pokhara/run scripts/pokhara/promenade-check.mjs` for the
path, low branches, waterline, evening guests, dry approaches, deck heights
and swing motion. With a current Pokhara build,
`sh scripts/pokhara/run scripts/pokhara/play.mjs swing` exercises the
keyboard and touch controls.

## Comparing two builds

Use `cost.mjs` for the slowest cardinal direction in each area. For a
repeatable comparison at eye level, run the same copy of
`scripts/pokhara/promenade-cost.mjs` on each standalone Pokhara page. On
a Mac with Metal, one run looks like this.

```sh
GALLI_GPU=metal GALLI_OUT=game.html node scripts/pokhara/promenade-cost.mjs auto run.json
```

Alternate the two pages three times with separate output names. Check
`gpu`, `shader` and `scale` in each record. Automatic can choose a different
quality under load. Repeat with `high` or `medium` if settings differ.
The first seven views include Hallan and the bank. Automatic, Medium and
High also cover all eight photo angles. The `phone` profile uses an
820 × 464 touch viewport on the host GPU.

The script warms the scene, then takes the middle of three eight-frame
batches per view. Each frame includes a synchronous GPU readback.
These timings measure rendering cost on that machine. They do not
establish a sustained gameplay frame rate on a different GPU.
