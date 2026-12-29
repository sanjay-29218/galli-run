// What the map and the signs need to know about each built place while playing: its group,
// name and spot. The sentence about it is in map-facts.js and only arrives with the big map.
// Groups: temple (with stupas, monasteries and mosques), square, market, sight.
import {places} from './places/index.js'

// Every place not named here is a temple.
const groups={
  sight:['Dharahara','Rani Pokhari','Narayanhiti Palace Museum','Singha Durbar','Tribhuvan International Airport','Dasharath Rangasala',
    'Garden of Dreams','International Convention Centre','Ghantaghar','Balaju Baisdhara','Pujari Math','Siddha Pokhari','Patan Dhoka',
    'Hanuman Dhoka Gate','Basantapur Tower','Pratap Malla Column','Central Zoo','Hotel Annapurna','Chobhar Gorge','Bishnumati Ghat'],
  square:['Patan Durbar Square','Maitighar Mandala','Bhaktapur Durbar Square','Dattatreya Square','Pottery Square','Jawalakhel Chowk'],
  market:['Mandala Street','Labim Mall']
}
const groupOf=name=>Object.keys(groups).find(g=>groups[g].includes(name))??'temple'
// Older landmarks of the centre, and market streets, which are not place modules.
const others=[
  ['Kasthamandap','काष्ठमण्डप',-317.7,229,'sight'],
  ['Taleju','तलेजु',-102.7,121.7,'temple'],
  ['Akash Bhairav','आकाश भैरव',42.1,-0.4,'temple'],
  ['Maju Dega','माजु देग',-278.8,192.4,'temple'],
  ['Annapurna','अन्नपूर्ण',318,-151.4,'temple'],
  ['Gaddi Baithak','गद्दी बैठक',-221.2,216.8,'sight'],
  ['Shiva Parvati','शिव पार्वती',-247.4,175.9,'temple'],
  ['Kal Bhairav','काल भैरव',-188.1,141.3,'temple'],
  ['New Road Gate','नयाँ सडक ढोका',402,308,'sight'],
  ['Asan','असन',318,-151,'market'],
  ['Indra Chowk','इन्द्रचोक',42,4,'market'],
  ['Thamel','ठमेल',365,-1181,'market']
]
const built=places.map(({name,ne,at,stops,radius,group,fact})=>{
  return {name,ne,at,stop:stops[0].slice(0,2),radius,group:group??groupOf(name),fact}
})
const extra=others.filter(([name])=>!built.some(p=>p.name===name)).map(([name,ne,x,z,group])=>(
  {name,ne,at:[x,z],radius:16,group}))

export const pictured=[...built,...extra]
export const byName=new Map(pictured.map(p=>[p.name,p]))
// The twenty that also have a large picture; the street signs favour them too.
export const famous=['Swayambhunath','Boudhanath','Pashupatinath','Patan Durbar Square','Bhaktapur Durbar Square','Dharahara',
  'Nyatapola Temple','Kasthamandap','Taleju','Rani Pokhari','Kumari Ghar','Narayanhiti Palace Museum','Garden of Dreams',
  'Singha Durbar','Ghantaghar','Asan','Golden Temple','Seto Machhindranath','Kopan Monastery','Tribhuvan International Airport']
export const best=famous.map(name=>byName.get(name))
export const SMALL=[150,104],LARGE=[432,288],COLUMNS={small:8,large:4}
export const file=name=>name.replace(/[^A-Za-z0-9]+/g,'-').toLowerCase()
