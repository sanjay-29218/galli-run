# Boats at Barahi Ghat

## From the shore

Walk up to the KAYAK rack at the south end of the landing to paddle a single kayak. Walk out along the south jetty beside the canopies for a pedal boat. The main ramp still offers the doonga. The nearest hire replaces the doonga button at its own spot. Tap the button or press E.

Push up on the stick or hold W. Pull back or use S to reverse. Steer with the stick or A and D. Hold Brake or Space to slow down. The kayak alternates blades. Steer without driving to turn in a small space. A light stroke on one side, a stronger sweep on the other and a little heel carry it through a turn. Letting go lets it coast. C cycles the camera views.

The pedal boat is more stable and goes about walking pace. Turn the wheel with the same steering controls. The rudder starts to work once you have a little speed and steers the other way in reverse. A visible crank drives two opposing footrests and a paddlewheel at the stern.

For the sailing dinghy, walk to the far end of the same jetty. Hold forward to fill the sail. The red pennant at the masthead shows which way the breeze blows. You go fastest across the breeze. The boom swings and the sail changes shape as you steer. The sailor handles the sheet for you. There is a little assisted headway directly into the wind and an assisted reverse for getting out of corners.

You can leave immediately at the launch or approach Barahi Ghat, Tal Barahi or Anadu. Ease off the steering near the landing for help slowing down. Press E or tap Step ashore at low speed. You return the hire and can take a doonga home from any of the three docks. The game charges nothing and saves no rental state, in line with the existing doonga. Story jobs and the race that specify a doonga still use one.

## Evidence and choices

* Bhishu Acharya's [10 May 2025 account](https://travelnepaltoday.com/kayaking-in-pokhara/) describes an April 2025 kayak rental on Phewa and booking around Barahighaat and Hallan Chowk. It distinguishes kayaks and stand-up paddleboards.
* [Supradai, Fewa lake pokhara kayaking, 10 May 2025](https://commons.wikimedia.org/wiki/File:Fewa_lake_pokhara_kayaking.jpg) shows seated paddlers, bright blades, red flotation vests and dark straps. The picture alone does not settle every hull type. It is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and is used only in the local review.
* [The Kathmandu Post, 2 August 2026](https://kathmandupost.com/gandaki-province/2026/08/02/ignored-safety-rules-drive-up-deadly-accidents-in-phewa-lake) describes jacket requirements and restrictions on operating hours. Game time, including the evening views, does not reproduce those hours.
* [The Outbound](https://www.theoutbound.com/nepal/canoeing/canoe-and-hike-to-the-world-peace-pagoda) uses the word canoe. I found no dated photograph that establishes a distinct open canoe with a single blade for hire at Phewa. There is no separate open canoe in this build.
* The [Pokhara guide, page 25](https://visitnepal.dk/wp-content/uploads/rejsetips-pokhara.pdf#page=25) lists pedal boats. [shankar s., October 2019](https://www.flickr.com/photos/shankaronline/49738652557) identifies a much larger passenger boat on Phewa as pedal driven. Its blue canopy, yellow posts and red and green seating informed the paint. The compact twin hull, wheel, gearing and seat layout adapt the existing game pedalo. The photo is [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) and stays in the local review.
* The Nepal Tourism Board's [Paradise Pokhara, 2020, page 18](https://trade.ntb.gov.np/wp-content/uploads/2023/04/paradise-pokhara-booklet-2020.pdf#page=18) mentions sailboat hire near Lakeside. That does not establish present-day availability at Barahi Ghat. The hull is the existing painted dinghy. [Andrew Waldron, 4 September 2009](https://commons.wikimedia.org/wiki/File:Banshee_Dinghy_sailing_in_light_wind_on_Otter_Lake_3.jpg) shows a filled single sail on **Otter Lake**. This public-domain photo is a rig reference only. The Phewa game's sail stripes, steady southwesterly course of the breeze and simplified steering are design choices.

The rack, berth assignments, launch directions, equipment colours, pace and automatic slowdown are game choices. The static boats stay on their lines. The boatman brings a playable one into clear water, subject to the same collisions that apply underway. The south opening avoids the pilgrim ferry while it waits. Moving boats still have right of way.

## Implementation and checks

The shared excursion in `src/pokhara/activities.js` steps motion at up to 1/60 second, checks the hull against wet ground, raised decks, solid boats and live traffic, and handles mooring. The hills pack brings in `src/pokhara/boats/` after Play. It holds the offers, propulsion, hull sections, poses and geometry. The paddle, hands, blade immersion and drops use the same shaft transform. The rider uses the character and joint solver from the street.

With a Pokhara build selected by GALLI_OUT, run these from the root. The browser check needs Chromium and exercises real keys, drags and taps at both portrait and landscape sizes. Use the project's normal GPU setting for the host.

```sh
~/.local/bin/heavy sh scripts/pokhara/run scripts/pokhara/row-check.mjs
~/.local/bin/heavy sh scripts/pokhara/run scripts/pokhara/excursions-check.mjs
~/.local/bin/heavy sh scripts/pokhara/run scripts/pokhara/promenade-check.mjs
~/.local/bin/heavy node scripts/pokhara/save-check.mjs
~/.local/bin/heavy sh scripts/pokhara/run scripts/pokhara/boats-play.mjs
~/.local/bin/heavy node scripts/net-check.mjs
```

See [the room protocol](../server/README.md#pokhara-boats) for the release order.
