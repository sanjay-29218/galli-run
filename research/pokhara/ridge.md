# The hilltops: Peace Pagoda, Pumdikot, Sarangkot

Outlines, paths, steps, stairs and names: © OpenStreetMap contributors, ODbL. Metres as in places.md, heights above each place's own level. Photographs were only looked at, none is in the repository.

## How they stand on the ground

Everything drawn is draped over a 32 m height grid, which tilts these courts by 2 to 14 m. `pad()` in `src/pokhara/places/ridge.js` takes a rim, finds the highest ground inside it and gives one true level there, with a grassed bank down to the hillside. The same numbers serve the picture (`lay`, `bank`) and the feet (`floor`).

`places-check.mjs` allows a complex 45,000 triangles through `budget` (Pagoda and Pumdikot) and walks every stair, terrace and gallery.

## World Peace Pagoda

* Mapped: stupa 596603713 (32.6 × 32.4 m), stair 481335200, monastery 596603710, 596603712, shelter 684248881, forest path 239279341 and 302393860. The stair looks east-south-east.
* Published total height is 35 m; drum, dome, neck and spire are shared out by eye from the photographs listed in places.md under 0.
* By eye: terrace heights 4.5 and 8 m, the parapet pattern, the four scenes (first sermon, birth, passing, awakening) and which side each faces, the granite stone, beds, boards, tea house.
* The stone's brush characters and the leaf's ink are strokes, not a readable text.

## Pumdikot

* Mapped: hall 954551240 with its two stair arms, court, damaru water tower 420172548, 420172552. Tags give 4 m base and 12 m dome.
* By eye: figure (14 m to the top of the hair, trident 16 m), porch with serpent columns, gallery with 108 lingas, mosaic pool, Nandi, gate.
* Not modelled: the inside of the hall. The gallery floor is a single walking height, so the way beneath it is closed.
* Photographs seen on Wikimedia Commons:

* [Lord shiva pumdikot kaski, Nepal.jpg](https://commons.wikimedia.org/wiki/File%3ALord_shiva_pumdikot_kaski%2C_Nepal.jpg)
* [Pumdikot Mahadeb Statue.jpg](https://commons.wikimedia.org/wiki/File%3APumdikot_Mahadeb_Statue.jpg)
* [Pumdikot Shiva Statue in Nepal.jpg](https://commons.wikimedia.org/wiki/File%3APumdikot_Shiva_Statue_in_Nepal.jpg)
* [Shiv statue.jpg](https://commons.wikimedia.org/wiki/File%3AShiv_statue.jpg)
* [Shiva Temple Pumdikot 3.jpg](https://commons.wikimedia.org/wiki/File%3AShiva_Temple_Pumdikot_3.jpg)
* [Shiva Temple Pumdikot Ward No. 22 Pokhara Kaski Gandaki Pradesh Nepal Rajesh Dhungana (15).jpg](https://commons.wikimedia.org/wiki/File%3AShiva_Temple_Pumdikot_Ward_No._22_Pokhara_Kaski_Gandaki_Pradesh_Nepal_Rajesh_Dhungana_%2815%29.jpg)
* [Shiva Temple Pumdikot Ward No. 22 Pokhara Kaski Gandaki Pradesh Nepal Rajesh Dhungana (16).jpg](https://commons.wikimedia.org/wiki/File%3AShiva_Temple_Pumdikot_Ward_No._22_Pokhara_Kaski_Gandaki_Pradesh_Nepal_Rajesh_Dhungana_%2816%29.jpg)
* [Shiva Temple Pumdikot Ward No. 22 Pokhara Kaski Gandaki Pradesh Nepal Rajesh Dhungana (18).jpg](https://commons.wikimedia.org/wiki/File%3AShiva_Temple_Pumdikot_Ward_No._22_Pokhara_Kaski_Gandaki_Pradesh_Nepal_Rajesh_Dhungana_%2818%29.jpg)
* [Shiva Temple Pumdikot Ward No. 22 Pokhara Kaski Gandaki Pradesh Nepal Rajesh Dhungana (26).jpg](https://commons.wikimedia.org/wiki/File%3AShiva_Temple_Pumdikot_Ward_No._22_Pokhara_Kaski_Gandaki_Pradesh_Nepal_Rajesh_Dhungana_%2826%29.jpg)
* [Shiva Temple Pumdikot Ward No. 22 Pokhara Kaski Gandaki Pradesh Nepal Rajesh Dhungana (28).jpg](https://commons.wikimedia.org/wiki/File%3AShiva_Temple_Pumdikot_Ward_No._22_Pokhara_Kaski_Gandaki_Pradesh_Nepal_Rajesh_Dhungana_%2828%29.jpg)
* [Shiva Temple Pumdikot Ward No. 22 Pokhara Kaski Gandaki Pradesh Nepal Rajesh Dhungana (32).jpg](https://commons.wikimedia.org/wiki/File%3AShiva_Temple_Pumdikot_Ward_No._22_Pokhara_Kaski_Gandaki_Pradesh_Nepal_Rajesh_Dhungana_%2832%29.jpg)
* [Shiva Temple Pumdikot Ward No. 22 Pokhara Kaski Gandaki Pradesh Nepal Rajesh Dhungana (4).jpg](https://commons.wikimedia.org/wiki/File%3AShiva_Temple_Pumdikot_Ward_No._22_Pokhara_Kaski_Gandaki_Pradesh_Nepal_Rajesh_Dhungana_%284%29.jpg)
* [Shiva Temple Pumdikot Ward No. 22 Pokhara Kaski Gandaki Pradesh Nepal Rajesh Dhungana (5).jpg](https://commons.wikimedia.org/wiki/File%3AShiva_Temple_Pumdikot_Ward_No._22_Pokhara_Kaski_Gandaki_Pradesh_Nepal_Rajesh_Dhungana_%285%29.jpg)

## Sarangkot

* Mapped: tower 1237826953, viewpoint and steps 341399517, square 1237826954, old take-off 341399497, track 1551471836.
* No free photograph of the tower itself was found, only the views from it (places.md, 7). Tower storeys, court, seat rows on the north slope, tea houses, jeep shelf and ticket window are therefore an arrangement in the local manner, not a survey. House and company names are invented.
* Height on the board: 1592 m.

## Lettering

`scripts/pokhara/lettering.mjs` traces the words from Noto Sans Bold and Noto Sans Devanagari Bold (SIL OFL 1.1) into `ridge-words.js`. The fonts are not kept here.
