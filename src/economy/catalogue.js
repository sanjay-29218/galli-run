// Everything money can buy, with no page and no 3D: the checks read the same tables.
// Prices keep the proportions of Kathmandu's second-hand market on the scale of what the jobs pay
// (about Rs 55 a minute): scripts/economy-check.mjs prints how long each thing takes to earn.
import {PRICE} from './prices.js'
// Paints of two-wheelers are the six finishes a machine was built with (src/bikes-pro.js,
// src/scooters-pro.js); `SEEDS[i]` is a paint number that gives finish i there.
export const SEEDS=[]
for(let n=1;SEEDS.filter(Number.isInteger).length<6;n++){
  const i=(Math.imul(n,-1640531527)>>>13)%6
  SEEDS[i]??=n
}
const coach=[['White',0xf2f2ed],['Silver',0xaeb3b5],['Rato red',0x9d1f22],['Forest green',0x2f4032],['Night blue',0x22355c],['Charcoal',0x3a3d40],['Marigold',0xd89635],['Lapsi green',0x7d8a3c]]
const two=(...list)=>list.map(([name,swatch],i)=>[name,SEEDS[i],swatch])
const four=coach.map(([name,colour])=>[name,colour,colour])
// tank: kilometres on one filling. litre: what a full tank costs. fix: rupees for a full repair.
export const vehicles={
  chari:{name:'Chari 110',what:'Scooter',ne:'स्कुटर',letter:'प',tank:12,fill:35,fix:110,step:1,
    blurb:'Automatic, light, fits every galli. Mina’s old favourite.',paints:two(['Red',0xc21920],['Yellow',0xe3b208],['Blue',0x263994],['Silver',0xd6dbde],['Black',0x25262a],['Wine',0x772138])},
  sathi:{name:'Sathi 100',what:'Motorbike',ne:'मोटरसाइकल',letter:'प',tank:16,fill:35,fix:120,step:1,
    blurb:'Goes on the smell of petrol. The seat has seen things.',paints:two(['Black and blue',0x2f55b5],['Wine',0x640b10],['Navy',0x10204c],['Black',0x0b0b0d],['Grey',0x43484c],['Bottle green',0x17362c])},
  baagh:{name:'Baagh 220',what:'Motorbike',ne:'मोटरसाइकल',letter:'प',tank:14,fill:45,fix:170,step:1.3,
    blurb:'Baagh means tiger. The neighbours will know when you are home.',paints:two(['Blue',0x0a3f9c],['Red',0x8a0d12],['Black and red',0x8f1218],['Yellow',0xd9a50e],['Silver',0x9aa0a4],['Copper',0xb8460f])},
  gorkha:{name:'Gorkha 350',what:'Motorbike',ne:'मोटरसाइकल',letter:'प',tank:15,fill:55,fix:210,step:1.5,
    blurb:'Single cylinder, slow heartbeat, made for the hill roads.',paints:two(['Maroon',0x7c0a10],['Black',0x08090b],['Army green',0x51543a],['Slate',0x7a8a94],['Deep green',0x0d2b26],['Sand',0xb9a07a])},
  taxi:{name:'Maya 800 taxi',what:'Taxi',ne:'ट्याक्सी',letter:'ज',public:true,tank:18,fill:80,fix:240,step:1.8,
    blurb:'Meter, garland, permit. Drive fares yourself or give it to a driver.',paints:[['White, by law',0xffffff,0xffffff]]},
  van:{name:'Delivery van',what:'Van',ne:'भ्यान',letter:'च',tank:20,fill:110,fix:320,step:2.2,
    blurb:'Carries a whole wedding kitchen, or one very calm goat.',paints:four},
  jeep:{name:'Hill jeep',what:'Jeep',ne:'जिप',letter:'च',tank:20,fill:130,fix:380,step:2.6,
    blurb:'High, square and patient. Potholes are the other cars’ problem.',paints:four}
}
for(const [kind,v] of Object.entries(vehicles))v.price=PRICE[kind]
export const PAINT={two:120,four:280},PLATE=90
// Three small steps each. The price of a step times the size of the machine (`step`).
export const STEPS=[60,100,160]
export const tuning={
  engine:{name:'Engine',note:['Fresh plugs and a clean carburettor','Free-flowing exhaust','New rings, set by ear']},
  brakes:{name:'Brakes',note:['New pads','Steel hoses','Bigger discs']},
  tyres:{name:'Tyres',note:['Fresh rubber','Rain grooves','Soft compound']}
}
export const tuneCost=(kind,part,level)=>Math.round(STEPS[level]*vehicles[kind].step/10)*10
// What the steps do to src/handling.js, before its own limits. Wear costs a little pull until repaired.
export function setup(car){
  const {engine=0,brakes=0,tyres=0}=car.tune,tired=Math.max(0,car.wear-.3)/.7
  return {power:(1+.05*engine)*(1-.14*tired),top:(1+.02*engine)*(1-.06*tired),brake:1+.06*brakes,grip:1+.03*tyres,rough:.1*tyres}
}
export const digits=n=>String(n).replace(/\d/g,d=>'०१२३४५६७८९'[d])
// Bagmati plates begin with बा, Gandaki with ग. Private: white on red. Public: white on black.
export const plateOf=car=>`${car.city==='pokhara'?'ग':'बा'} ${digits(car.lot)} ${vehicles[car.kind].letter} ${digits(String(car.no).padStart(4,'0'))}`

// slot, price, colours [name, swatch]. `look` numbers travel to friends (src/economy/clothes.js).
export const clothes={
  topi:{name:'Dhaka topi',ne:'ढाका टोपी',slot:'hat',look:1,price:80,note:'Handwoven in Palpa. Slightly to one side is correct.'},
  helmet:{name:'Midnight helmet',ne:'हेलमेट',slot:'hat',look:2,price:180,note:'The law for riders, and a good idea for everyone.'},
  hoodie:{name:'Grey hoodie',ne:'हुडी',slot:'top',look:3,price:160,note:'New Road, two for one, one left.'},
  kurta:{name:'Kurta suruwal',ne:'कुर्ता सुरुवाल',slot:'top',look:2,price:260,note:'Cotton, for pujas, for Saturdays, for hot days.',colours:[['Teal',0x2b7a72],['Maroon',0x8c2338],['Indigo',0x39497f],['Mustard',0xb0772c]]},
  down:{name:'Down jacket',ne:'डाउन ज्याकेट',slot:'top',look:4,price:340,note:'Stitched in Thamel. January will not get in.',colours:[['Navy',0x4a6d8c],['Red',0xc0392f],['Forest',0x4d7a55],['Orange',0xd9772b]]},
  daura:{name:'Daura suruwal',ne:'दौरा सुरुवाल',slot:'top',look:1,price:480,note:'Eight ties, five pleats, one coat. You will be asked to give a speech.'},
  black:{name:'Black leather shoes',ne:'कालो जुत्ता',slot:'shoes',look:1,price:140,note:'Polished by the man at Ratna Park.'},
  brown:{name:'Brown leather shoes',ne:'खैरो जुत्ता',slot:'shoes',look:2,price:140,note:'For the daura suruwal, or to pretend.'}
}
// Rent is for a week, and a week is half an hour of play. Later the home can be bought.
export const WEEK=1800
export const homes={
  room:{name:'Rooftop room',ne:'छतको कोठा',rent:60,price:3600,park:2,note:'One room, one water tank, all of the old town.'},
  flat:{name:'Two-room flat',ne:'फ्ल्याट',rent:120,price:9500,park:3,note:'Kitchen, balcony, and a neighbour who practises the madal.'},
  house:{name:'House at the edge',ne:'घर',rent:210,price:18000,park:4,note:'A garden, a dog that comes with it, and quiet.'}
}
// Income while playing, a minute at a time, until the box is full.
export const trades={
  stall:{name:'Tea stall',ne:'चिया पसल',price:1500,pay:10,most:200,note:'Aama’s cousin runs it. Milk tea, black tea, all the news.'},
  driver:{name:'A driver for your taxi',ne:'चालक',price:150,pay:12,most:240,note:'Raju’s nephew drives while you do something else. Needs a taxi of your own.'}
}
