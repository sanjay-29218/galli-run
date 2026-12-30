# Hero checkpoint

I reviewed these frames in the game's Three.js renderer using the player controller, city shaders and fixed daylight. The plain backdrop makes the silhouette easy to check. The swim pose is shown without water. The reference column comes from the live and W1 studies at 959d4a9.

## Man

![Live reference, current face, current three-quarter view](M-face.jpg)

The original eyes, brows, nose and cheeks still read as the live man. The jacket frames his neck better than the old collar. His beard shadow looks finer and the eyes have a clearer highlight. At portrait distance the crop still has a slightly sculpted ridge above the temple, and there is a small colour change at the neck. The source texture limits the skin detail.

![Front, side, back](M-body.jpg)

![Crop, side part, curls, tied](M-hair.jpg)

## Woman

![W1 reference, current face, current three-quarter view](W-face.jpg)

She keeps W1's brown eyes, lifted cheeks and smile. The mouth and lips are smaller. The dark edge of the centre part breaks into strands and the shoulders slope down more naturally. She still stands fairly straight. The hair hangs as locks, so the open cut looks heavier in profile. A ponytail reads most clearly from behind. W1 now uses the game’s brow, eyelid, eye, cheek, mouth and jaw joints. I softened an exaggerated first smile and a sharp bend in the brows. The speech movement is subtler than on the man.

![Blink, smile, talk, anger](W-expression.jpg)

![Front, side, back](W-body.jpg)

![Open, braid, ponytail, shoulder length](W-hair.jpg)

## Motion and clothing

Each sheet shows walking, scooter, swim, wave, punch, palm, accessories, four tailor outfits and a distant model viewed up close. I corrected early render issues with forearms, thumb position, shoulders, shirt colouring, heel angle and socks protruding from the jeans. The long cuts gather above the neck to swim. Fingers curl into the palm during a punch. The little finger is still a looser fit, particularly on the woman. These samples cannot establish that every animated frame is free of intersections.

![Man in motion](M-action.jpg)

![Woman in motion](W-action.jpg)

The street test also captured this Low setting guard pose in Kathmandu. The sleeves keep their shape with the arms raised. The fingers read as fists at this distance, though individual knuckles are difficult to distinguish.

![Guard in the running game at Maju Dega](guard.jpg)

## Picture quality

Top row shows Low and Medium, bottom row High and Ultra, each with a face and a full figure. Low and Medium share a light mesh with different numbers of hair strands. The close-up model also has higher resolution textures. Phones use the light model. A remote friend or a distant player uses the light mesh and the sparsest cut. Fine flyaways, lashes and the part lose definition on Low.

![Man at the four settings](M-detail.jpg)

![Woman at the four settings](W-detail.jpg)

## Choosing a city and player

The two city tiles and two player portraits share the title screen. The yellow tick shows the current player. I checked both phone orientations and the desktop view. The bus check loaded an old denim save, travelled to Pokhara and checked its clothes, money, records and arrival position.

![Kathmandu on desktop](pictures/kathmandu-1366.jpg)

![Kathmandu on an upright phone](pictures/kathmandu-390.jpg)

![Pokhara on a sideways phone](pictures/pokhara-844.jpg)

![Bus to Pokhara](pictures/bus.jpg)

## In the menus

The first menu test caught a stale reference to the image loader. After correcting it I reviewed the face view, the ponytail from the side, and both phone layouts. The hair pictures now share a size and the screenshot waits for the preview to reflect the chosen button. The wardrobe scrolls independently of the figure and the Save and Cancel buttons.

![Desktop face preview](desktop.jpg)

![Ponytail from the side and picture controls](hair.jpg)

![Upright](phone.jpg)

![Sideways](sideways.jpg)

## Pause

At 1280 × 720 the large portraits originally ran off the bottom of Pause. The name and Customise button now sit beside smaller pictures. Opening Controls brings the first row into view when necessary. The check covers 1280 × 720, 390 × 844, 844 × 390 and 320 × 568. Small screens can scroll to the chooser.

![Pause at 1280 × 720](pause.jpg)
