// What the title screen shows and offers. The game reads it, and so does
// scripts/lobby-shots.mjs, which has separate cameras for the stills.
// A view is a camera [eye, target] in metres; `sway` is how far it drifts.
// A stop is the place's own arrival stop, facing `face`. Behind the menu the camera aims
// `drop` metres under the target, which lifts the landmark clear of the cards.
export const places=[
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
export const scenes=[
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
export const tips={
  keys:['Press E beside a bike, scooter or taxi to ride it.','M opens the valley map. Pick a landmark and go there.',
    'Follow the gold arrows to deliver your first parcel.','Shift sprints and Space jumps.','O stops the moment for a photograph.'],
  touch:['Push the stick past its ring to sprint.','Walk up to a bike or taxi and tap Ride.',
    'Tap Map to see the valley and go to any landmark.','Follow the gold arrows to deliver your first parcel.','Drag anywhere to look around.']
}
