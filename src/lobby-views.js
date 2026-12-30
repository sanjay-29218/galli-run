// What the title screen shows and offers. The game reads it, and so does
// scripts/lobby-shots.mjs, which has separate cameras for the stills.
// A view is a camera [eye, target] in metres; `sway` is how far it drifts.
// A stop is the place's own arrival stop, facing `face`. Behind the menu the camera aims
// `drop` metres under the target, which lifts the landmark clear of the cards.
export const places=/*city*/globalThis.POKHARA?[
  {id:'basantapur',ne:'लेकसाइड',en:'Lakeside',note:'cafés along Phewa Lake',
    view:[[-1120,25,493],[-1130,32,160]],sway:5},
  {id:'ghat',ne:'बाराही घाट',en:'Barahi Ghat',note:'boats to the island temple',
    stop:[-1273.5,182],face:[-1469,239],view:[[-1290,7,196],[-1330,4,196]],sway:2,drop:2},
  {id:'sarangkot',ne:'सराङकोट',en:'Sarangkot',note:'the ridge over the lake',
    stop:[-1954.2,-4033.1],face:[-1875,-31630],view:[[-1957,14,-4030],[-1950,16,-4300]],sway:3,drop:4},
  {id:'pagoda',ne:'शान्ति स्तूप',en:'Peace Pagoda',note:'the white stupa on the hill',
    stop:[-2306.5,949.6],face:[-2333,950],view:[[-2367,17,987],[-2332,14,949]],sway:3,drop:8},
  {id:'bindhyabasini',ne:'विन्ध्यवासिनी',en:'Bindhyabasini',note:'the temple hill',
    stop:[1540.5,-3117],face:[1541,-3131],view:[[1531,4,-3110],[1541,5,-3131]],sway:2,drop:3},
  {id:'bazaar',ne:'पुरानो बजार',en:'Old Bazaar',note:'brick houses of the traders',
    stop:[1601,-2338],face:[1585,-2344],view:[[1605,3,-2330],[1589,5,-2346]],sway:1,drop:1}
]:/*end*/[
  {id:'basantapur',ne:'वसन्तपुर',en:'Basantapur',note:'the old palace square',
    view:[[-321,18,269],[-298,8,204]],sway:14},
  {id:'swayambhu',ne:'स्वयम्भू',en:'Swayambhu',note:'the hill above the valley',
    stop:[-1802.35,-982.75],face:[-1835.35,-989.75],view:[[-1905,97,-942],[-1795,79,-1006]],sway:6,drop:18},
  {id:'boudha',ne:'बौद्ध',en:'Boudha',note:'the great stupa',
    stop:[5205.1,-1630.1],face:[5224.5,-1715.4],view:[[5198,24,-1646],[5226,17,-1715]],sway:4,drop:13},
  {id:'pashupati',ne:'पशुपति',en:'Pashupati',note:'temples on the Bagmati',
    stop:[3908,-433],face:[3912,-495],view:[[3944,6,-462],[3914,4,-500]],sway:2.5,drop:6},
  {id:'patan',ne:'पाटन',en:'Patan',note:'Durbar Square',
    stop:[1595,3598],face:[1585,3660],view:[[1602,13,3668],[1580,7,3600]],sway:3,drop:11},
  {id:'thamel',ne:'ठमेल',en:'Thamel',note:'shop streets and flags',
    stop:[181.1,-967.3],face:[186.5,-986],view:[[181,3.4,-960.5],[182,2.3,-972]],sway:.35}
]
// The default, 9:09 under a clear sky, is what the game has always opened with.
export const hours=[
  {id:'dawn',ne:'बिहान',en:'Dawn',hour:6.45},
  {id:'day',ne:'दिउँसो',en:'Day',hour:9.15},
  {id:'dusk',ne:'साँझ',en:'Dusk',hour:17.9},
  {id:'night',ne:'रात',en:'Night',hour:20.5}
]
export const skies=[
  {id:'sun',ne:'घाम',en:'Clear'},
  {id:'haze',ne:'तुवाँलो',en:'Hazy'},
  {id:'rain',ne:'पानी',en:'Rain'},
  {id:'fog',ne:'कुहिरो',en:'Fog'}
]
// The embedded view, the early alternate in a streamed file, then the rest.
// The focus keeps the subject in the narrow strip a portrait phone shows.
export const scenes=/*city*/globalThis.POKHARA?[
  {id:'first',ne:'सराङकोट',en:'Morning over Phewa Lake',focus:'50% 45%'},
  {id:'basantapur',ne:'लेकसाइड',en:'Evening on Lakeside Road',focus:'50% 50%'},
  {id:'ghat',ne:'बाराही घाट',en:'Doongas at Barahi Ghat',focus:'50% 55%'},
  {id:'pagoda',ne:'शान्ति स्तूप',en:'World Peace Pagoda at dusk',focus:'50% 50%'},
  {id:'bindhyabasini',ne:'विन्ध्यवासिनी',en:'Bindhyabasini',focus:'50% 50%'},
  {id:'bazaar',ne:'पुरानो बजार',en:'The Old Bazaar',focus:'50% 50%'}
]:/*end*/[
  {id:'first',ne:'स्वयम्भू',en:'Swayambhu in the afternoon',focus:'49% 50%'},
  {id:'peaks',ne:'हिमशृङ्खला',en:'Morning over the Kathmandu Valley',focus:'60% 50%'},
  {id:'lamps',ne:'रानीपोखरी',en:'Lamplight on Rani Pokhari',focus:'54% 50%'},
  {id:'patan',ne:'पाटन दरबार क्षेत्र',en:'Patan Durbar Square',focus:'55% 50%'},
  {id:'ride',ne:'कोटेश्वर',en:'Riding through Koteshwor',focus:'50% 50%'},
  {id:'boudha',ne:'बौद्ध',en:'Boudha in the afternoon',focus:'56% 50%'},
  {id:'gali',ne:'इन्द्रचोक',en:'A rainy night near Indra Chowk',focus:'50% 50%'},
  {id:'bhaktapur',ne:'भक्तपुर',en:'Nyatapola Temple in Bhaktapur',focus:'50% 50%'},
  {id:'thamel',ne:'ठमेल',en:'A shop street in Thamel',focus:'50% 50%'},
  {id:'pashupati',ne:'पशुपतिनाथ',en:'Pashupati at dusk',focus:'48% 50%'},
  {id:'basantapur',ne:'वसन्तपुर',en:'Basantapur in the afternoon',focus:'95% 50%'}
]
export const tips=/*city*/globalThis.POKHARA?{
  keys:['Press E at the jetty to row a doonga.','At Sarangkot, press E at the launch and fly down to the lake.',
    'M opens the map. Taxi stands, hospitals and petrol are on it.','The bus park and the new airport take you back to Kathmandu.','O stops the moment for a photograph.'],
  touch:['Tap the button at the jetty to row a doonga.','At Sarangkot you can fly down to the lake.',
    'Tap Map for taxi stands, hospitals and petrol.','The bus park and the new airport take you back to Kathmandu.','Drag anywhere to look around.']
}:/*end*/{
  keys:['Press E beside a bike, scooter or taxi to ride it.','M opens the valley map. Pick a landmark and go there.',
    'Follow the gold arrows to deliver your first parcel.','Shift sprints and Space jumps.','O stops the moment for a photograph.'],
  touch:['Push the stick past its ring to sprint.','Walk up to a bike or taxi and tap Ride.',
    'Tap Map to see the valley and go to any landmark.','Follow the gold arrows to deliver your first parcel.','Drag anywhere to look around.']
}
