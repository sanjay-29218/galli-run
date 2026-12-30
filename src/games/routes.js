// The eight races: where they lead, what is ridden, when. `via` are points on the map that
// scripts/games-routes.mjs joins along real streets, with the traffic's direction. `wide` 2 keeps
// to the bigger roads.
export const routes=[
  {id:'ring',name:'Ring Road night run',ne:'चक्रपथको रात',ride:'baagh',hour:21.5,wide:2,
    text:'Gongabu to Gaushala after dark. Wide, fast, and full of buses that know no fear.',
    via:[[23,-3207],[2773,-3767],[3633,-2459],[3722,-1245],[3383,-196]]},
  {id:'thamel',name:'Thamel alleys',ne:'ठमेलका गल्ली',ride:'chari',hour:18.6,wide:1,
    text:'One big round on scooters between trekking shops. Mind the singing bowls.',
    via:[[365,-1181],[178,-1152],[224,-953],[407,-900],[365,-1181]]},
  {id:'araniko',name:'Araniko to Bhaktapur',ne:'अरनिको राजमार्ग',ride:'danfe',hour:7,wide:2,
    text:'Out of Jadibuti, past Thimi, flat out to Sallaghari. First one there orders the juju dhau.',
    via:[[4238,3400],[6402,3556],[9803,3804]]},
  {id:'swayambhu',name:'Up to Swayambhu',ne:'स्वयम्भू उकालो',ride:'himal',hour:16.5,wide:1,
    text:'From the Bishnumati up to the hill of the stupa. The monkeys judge your lines.',
    via:[[-475,419],[-1029,-300],[-2511,-1110]]},
  {id:'durbar',name:'Putalisadak loop',ne:'पुतलीसडक फन्को',ride:'naag',hour:19.4,wide:2,
    text:'Ratna Park, Bhadrakali, Ram Shah Path and home through Putalisadak.',
    via:[[560,-100],[600,400],[760,430],[747,-100],[560,-100]]},
  {id:'patan',name:'Patan scooter cup',ne:'पाटन स्कुटर कप',ride:'maiti',hour:15,wide:1,
    text:'Kupondole, Pulchowk, Jawalakhel, Lagankhel. Four hills, one small engine.',
    via:[[930,2287],[661,3315],[432,3719],[1660,4310]]},
  {id:'kirtipur',name:'Kirtipur climb',ne:'कीर्तिपुरको उकालो',ride:'gorkha',hour:9,wide:1,
    text:'Balkhu to the old town on its ridge. Save some breath for the last bend.',
    via:[[-1318,2314],[-2525,3248],[-3033,3251]]},
  {id:'baneshwor',name:'Baneshwor dash',ne:'बानेश्वर दौड',ride:'yak',hour:17.5,wide:2,
    text:'Maitighar to Tinkune by the back way through Old Baneshwor. Horn allowed. Horn expected.',
    via:[[1250,1400],[2350,1560],[2867,1483],[3951,2491]]}
]
