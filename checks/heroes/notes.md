# Two-city player handoff

Branch `server/heroes` started at `c28353e`. The visual checkpoint is `eb312c0`. See [the pictures](review.md) and [test results](results.txt). Keep [Kathmandu](game.html) beside [Pokhara](game-pokhara.html) for local travel. No remote changes were made.

Pick a portrait and press Customise before Play or from Pause. Choose Hair, select a picture and drag the preview or press its left and right arrows. In a build opened with `?welcome#qa`, `__probe.character()` reports the active rig. The free choices are saved separately per character. Paid pieces stay on until removed in the game. A purchased shoe takes the place of the sandals with a kurta.

Old crimson and denim saves use the original man's face in crimson and charcoal respectively. Old hoodie saves become W1 in charcoal. All three keep a backpack. New players get blue and teal without a pack. The five ASCII characters carry the style and rig identifier in a negotiated control message. The 22-byte movement frame and the paid clothing field are unchanged. The included Worker is needed for sharing the new settings. Older rooms keep the original look and clothing protocol.

## Bytes

These are the build script's two tiers. The second counts the entire inventory, including unselected models. The HTML files contain all the packs even on Low. The split site requests individual models as needed.

| City | First tier | Change vs both | With photos offline | With photos online | Second tier | Second tier change | Standalone file |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Kathmandu | 12,289,176 | −777,419 | 12,522,755 | 12,472,997 | 33,222,400 | +1,947,828 | 61,290,461 |
| Pokhara | 10,835,614 | −778,615 | 10,980,148 | 10,883,578 | 32,015,374 | +1,947,820 | 57,560,608 |

Counting HTML through the startup call including Base64 gives 17,051,197 and 14,993,623 bytes. The online HTML, first tier and both city cards total 12,923,797 and 11,287,052. The two portraits add 9,714 bytes and the picture buttons another 8,700 when opened. Lobby scenery varies by device and time spent on the title.

## Model detail

Figures below show the selected model's packed bytes. High and Ultra totals include the light model loaded first. Shared clips, the bag, loader and environment are separate. Counts come from fixed-light WebGL draws of four haircuts without extra clothes. They include hair, default accessories and four contact-shadow triangles.

| Level | Man bytes | Man triangles | Woman bytes | Woman triangles |
| --- | ---: | ---: | ---: | ---: |
| Low | 665,207 | 37,175–38,235 | 466,963 | 23,080–24,044 |
| Medium | 665,207 | 40,523–42,263 | 466,963 | 26,282–28,080 |
| High | 1,997,917 | 119,632–140,036 | 2,295,296 | 134,804–160,372 |
| Ultra | 1,997,917 | 119,632–140,036 | 2,295,296 | 134,804–160,372 |

The full-detail additions are 1,332,710 and 1,828,333 bytes. The own player uses them within 7 m on High and 13 m on Ultra when available. The player switches back to the lighter mesh at distance. Phones stay on the light mesh, with Medium hair at most. Friends use Low. The existing cricket roster, vehicle driver stand-ins and distant tandem riders keep their own activity models. Hardware performance and real network play were not measured here.

## Shared hooks

- src/index.html line 188 adds the Customise button at the existing chooser mount.
- src/main.js lines 34 and 67 read the saved selection, 254 passes the picture loader, 308–319 wait for the selection on Play, and 1138 warms the map without preloading portraits.
- src/world.js lines 203 and 409–412 remove eager outfit loading, 419–432 request the selected model, 810 measures camera distance relative to ground height, 917 updates quality and 926–935 expose selection and preview.
- No changes to session.js, style.css, hud.css or ENGINE.md. The panel has separate CSS. The guide no longer repeats the credit in food search. Settings → Credits and the README retain the map attribution.

## Loading check

The split-site test intercepted local files in Chromium and saw no player models on either welcome screen. At 960 × 640 with High selected in Pokhara, Play requested W1's light mesh then her HD mesh. Looking from 28 m and 3 m switched the coat between 6,167 and 16,672 triangles. A 390 × 780 touch screen at High in Kathmandu requested only the man's light mesh. An earlier 920 × 540 fixture hit the game's small-screen threshold, so the wait for HD timed out. The final check keeps the same HD assertion on a desktop-sized window and checks the light count on the phone.

## Check coverage

The [ledger](results.txt) lists each registered check once using its most recent result, followed by the additional checks and earlier failures. The runs were split across the visual checkpoint, the face and fit update at `ae833ff` and the Pause adjustment at `7b1626c`. Both cities were rebuilt after the last code change. The final core check, character preview and travel checks used that build. The split-site geometry and network request check ran before the Pause adjustment. The generated site folder was removed to conserve space.

The fit checks cover both skeletons, four quality levels, all nine height and build pairings, each option separately, combinations of paid clothes, all bikes and thirteen gestures. They check skin and joint bounds, mesh changes and disposal. I reviewed selected poses in the renderer. The 67,184,640 combinations check is a test of the encoding. It does not render every possible look.

The laptop newcomer test found a cropped portrait and controls row before an input timeout. I moved the name and Customise button beside smaller pictures, reduced header spacing and made the first row scroll into view on opening Controls. The new layout assertions initially found the button still touching the edge. After a second spacing adjustment the strict assertions passed on desktop, upright, sideways and 320-pixel-wide viewports. The full newcomer checks remain recorded separately.

The unchanged shader tour waited 30 seconds for the game probe on both the heroes and original two-city builds and timed out on each. The quality tour did not reach Medium. The slow taxi in the pedestrian check hit one person in three trials, above its allowed fraction. The previous branch also failed that check, on a different threshold. Software rendering and local sockets cannot measure hardware frame rates or establish full live-room compatibility.

The final ledger has 109 passes, 10 failures and 42 checks not run. All 104 runnable fast checks passed, including a final repeat of 16 character and activity checks. Five page checks passed. There were also eight passing Pokhara checks and a local split-site check. The general Pause check passed twice on earlier runs and timed out before readiness on the last two runs, including an isolated retry. The separate character page test exercised Pause successfully on the final build. The browser fight test reached blackout after the knockout before the 25-minute slot ended. The full recovery, collision and touch sequence remains unverified.
