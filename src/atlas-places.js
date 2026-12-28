import {places} from './places/index.js'

// Neighbourhood nodes in research/osm/places.json.gz. Junctions use the
// corresponding road intersection in roads.json.gz, not the suburb centroid.
const districts=[
  ['Bhaktapur','भक्तपुर',11556,3866],['Madhyapur Thimi','मध्यपुर थिमि',7568,2880],
  ['Jadibuti','जडीबुटी',4319,3409],['Lokanthali','लोकन्थली',4953,3524],
  ['Kaushaltar','कौशलटार',5537,3496],['Gatthaghar','गठ्ठाघर',6402,3556],
  ['Sano Thimi','सानोथिमि',6117,2570],['Nagdesh','नागदेश',7391,2202],
  ['Radhe Radhe','राधेराधे',8901,3305],['Sallaghari','सल्लाघारी',9803,3804],
  ['Jagati','जगति',12577,4373],['Kamal Binayak','कमल विनायक',12750,3239],
  ['Kalanki','कलंकी',-2899,1151],['Koteshwor','कोटेश्वर',3640,3235],
  ['Chabahil','चाबहिल',3714,-1238],['Balaju','बालाजु',-1077,-2764],
  ['Gongabu','गोङ्गबु',1102,-4089],['Kirtipur','कीर्तिपुर',-3033,3251],
  ['Baneshwor','बानेश्वर',2911,891],['Thamel','ठमेल',365,-1181],
  ['Lagankhel','लगनखेल',1660,4310],['Maharajgunj','महाराजगञ्ज',1954,-3001],
  ['Sanepa','सानेपा',-237,2378],['Gaushala','गौशाला',3383,-196],
  ['Boudha','बौद्ध',5228,-1715],['Jorpati','जोरपाटी',6292,-1751],
  ['Tinkune','तीनकुने',3951,2491],['Thapathali','थापाथली',1099,1596],
  ['Lazimpat','लाजिम्पाट',1160,-1719],['Pulchowk','पुल्चोक',661,3315],
  ['Jawalakhel','जावलाखेल',432,3719],['Satdobato','सातदोबाटो',1584,5372],
  ['Ekantakuna','एकान्तकुना',40,4202],['Sinamangal','सिनामंगल',4085,755],
  ['Balkhu','बल्खु',-1355,2221],['Kalimati','कालिमाटी',-926,833],
  ['Naxal','नक्साल',1943,-740],['Chobhar','चोभार',-1749,4428],
  ['Dhumbarahi','धुम्बाराही',3130,-2108],['Kuleshwar','कुलेश्वर',-1491,1594],
  ['Teku','टेकु',-552,1193],['Kupondole','कुपन्डोल',930,2287],
  ['Maitighar','माइतीघर',1070,1291],['Kumaripati','कुमारीपाटी',1156,3931],
  ['Naya Baneshwor','नयाँ बानेश्वर',2867,1483],['Battisputali','बत्तीसपुतली',3206,36],
  ['Sitapaila','सीतापाइला',-3166,-633],['Banasthali','वनस्थली',-1108,-2099],
  ['Sukedhara','सुकेधारा',3483,-2190],['Balkumari','बालकुमारी',3092,3821],
  ['Basantapur','वसन्तपुर',-221,217],['Asan','असन',318,-151],
  ['Patan','पाटन',1585,3627],['Swayambhu','स्वयम्भू',-1835,-990],
  ['Sundhara','सुन्धारा',341,589],['Pashupati','पशुपति',3912,-495]
]
export const areas=districts.map(([name,ne,x,z])=>({name,ne,at:[x,z]}))
export const junctions=[
  ['Kalanki',-2709,1408],['Koteshwor',4013,3022],['Balaju',-1127,-2082],
  ['Chabahil',3722,-1245],['Maharajgunj',2773,-3767],['Gaushala',3383,-196],
  ['Satdobato',1549,5236],['Ekantakuna',-72,4352],['Balkhu',-1318,2314],
  ['Balkumari',3092,3821],['Sukedhara',3633,-2459],['Tinkune',3951,2491],
  ['Sitapaila',-2611,-185],['Swayambhu',-2511,-1110],['Sinamangal',4545,1184],
  ['Gongabu',23,-3207]
].map(([name,x,z])=>({name:name+' Chowk',short:name,ne:areas.find(a=>a.name===name).ne+' चोक',
  at:[x,z],junction:true,fact:'This junction is on Kathmandu’s Ring Road.'}))

const guide={
  'Bhaktapur Durbar Square':['palace','The Golden Gate opens into the palace courtyards beside the 55-Window Palace.','Bhaktapur Durbar'],
  'Nyatapola Temple':['pagoda','Five pairs of guardians flank the steps up from Taumadhi Square.'],
  'Bhairavnath Temple':['pagoda','This three-tiered temple overlooks Taumadhi Square.'],
  Swayambhunath:['stupa','A long staircase climbs the eastern slope to this hilltop stupa.'],
  Boudhanath:['stupa','The white dome is encircled by a walking route lined with shops.'],
  Pashupatinath:['pagoda','The temple stands on the west bank of the Bagmati River.'],
  Dharahara:['tower','The rebuilt white tower stands just east of the old Dharahara memorial.'],
  'Rani Pokhari':['pagoda','A footbridge leads from the west bank to the temple in the pond.'],
  'Patan Durbar Square':['palace','The former royal palace houses the Patan Museum.'],
  'Narayanhiti Palace Museum':['palace','The former royal residence is now a museum at the head of Durbar Marg.','Narayanhiti'],
  'Singha Durbar':['palace','The palace complex houses offices of Nepal’s government.'],
  'Tribhuvan International Airport':['plane','The runway runs northeast to southwest, east of the city centre.','Tribhuvan Airport'],
  'Dasharath Rangasala':['stadium','An athletics track surrounds the football pitch.'],
  'Garden of Dreams':['garden','Grass terraces edged in brick form an open-air theatre beside the garden pools.'],
  'Maitighar Mandala':['mandala','A circle of painted lotus petals fills a square on this traffic island.'],
  'International Convention Centre':['palace','A broad forecourt separates the hall from the main gate in New Baneshwor.','Convention Centre'],
  'Golden Temple':['pagoda','A pair of stone lions guards the entrance to this monastery in Patan.'],
  Kumbheshwar:['pagoda','A row of bells hangs beneath the temple’s broad lower roof.']
}
export const highlights=places.map(({name,ne,at,stops})=>{
  const [icon,fact,short]=guide[name]??['pagoda','This is one of the valley’s hand-built landmarks.']
  return {name,ne,at,stop:stops[0].slice(0,2),icon,fact,short}
})
export const historic=[
  ['Kasthamandap','काष्ठमण्डप',-317.7,229,'Kathmandu takes its name from this wooden pavilion.'],
  ['Taleju','तलेजु',-102.7,121.7,'The temple rises above the northeastern corner of Durbar Square.'],
  ['Akash Bhairav','आकाश भैरव',42.1,-.4,'The shrine overlooks the market at Indra Chowk.'],
  ['Maju Dega','माजु देग',-278.8,192.4,'Broad brick steps climb to the tiered temple.'],
  ['Annapurna','अन्नपूर्ण',318,-151.4,'The shrine stands in the heart of Asan market.'],
  ['Ghantaghar','घण्टाघर',771.1,-167.15,'The clock tower stands just east of Rani Pokhari.','clock'],
  ['Gaddi Baithak','गद्दी बैठक',-221.2,216.8,'White columns line the palace façade on Durbar Square.','palace'],
  ['Shiva Parvati','शिव पार्वती',-247.4,175.9,'Shiva and Parvati look out of a carved window at the square below.'],
  ['Kal Bhairav','काल भैरव',-188.1,141.3,'A painted stone relief of Bhairav faces the square.']
].map(([name,ne,x,z,fact,icon='pagoda'])=>({name,ne,at:[x,z],fact,icon}))
export const metres=d=>d>=1000?(d/1000).toFixed(1)+' km':Math.ceil(d)+' m'
