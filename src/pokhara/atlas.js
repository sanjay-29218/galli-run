// What Pokhara's map knows: the built places with their groups, the quarters, and the services one
// looks for on the road. Stands in for atlas-places.js and atlas-facts.js (scripts/pokhara/register.mjs).
import {places} from './places.js'
import {areas} from '../../data/pokhara/areas.js'
import {hospitals} from '../../data/pokhara/health-places.js'
import {services as mapped} from '../../data/pokhara/services.js'
export {areas}
export const junctions=[],historic=[]
// Group and symbol. Whatever is not named here is a sight.
const kinds={
  'Tal Barahi':['temple','temple'],Bindhyabasini:['temple','temple'],'Bhimsen Mandir':['temple','temple'],'Gupteshwor Mahadev':['temple','cave'],
  'World Peace Pagoda':['temple','stupa'],'Pumdikot Shiva':['temple','temple'],'Old Bazaar · Bhimsen Tole':['market','market'],
  'Bindhyabasini Fountain':['sight','park'],'Barahi Ghat':['sight','boat'],'Phewa Landing':['sight','glider'],'Sarangkot Takeoff':['sight','glider'],
  'Sarangkot View Tower':['sight','viewpoint'],'Sarangkot Zipline':['sight','cable'],'Hemja Zipline':['sight','cable'],
  'Bat Cave':['sight','cave'],'Mahendra Cave':['sight','cave'],'Devi’s Falls':['sight','falls'],'Mahendra Pul':['sight','bridge'],'K.I. Singh Pul':['sight','bridge'],
  'International Mountain Museum':['sight','palace'],'Gurkha Memorial Museum':['sight','palace'],'Mountaineers’ Memorial':['sight','tower'],
  'Tourist Bus Park':['sight','bus'],'Pokhara Airport':['sight','airport'],'Pokhara International Airport':['sight','airport']
}
// What visitors call them.
const also={'Devi’s Falls':'Davis Falls Patale Chhango','World Peace Pagoda':'Shanti Stupa','Tal Barahi':'lake temple Phewa','Pokhara Airport':'old airport','Pokhara International Airport':'new airport'}
export const highlights=places
export const pictured=[...places.map(p=>{const [group,symbol]=kinds[p.name]??p.kind??['sight','viewpoint'];return {name:p.name,ne:p.ne,also:also[p.name],at:p.at,radius:p.radius,fact:p.fact,group,symbol,stop:p.stops[0].slice(0,2)}}),
  ...areas.filter(a=>a.name==='Lakeside').map(a=>({...a,group:'market',symbol:'food',radius:40,fact:'Cafés, guest houses and music under the trees, one street back from the water.'}))]
export const byName=new Map(pictured.map(p=>[p.name,p]))
export const famous=['Tal Barahi','World Peace Pagoda','Sarangkot View Tower','Bindhyabasini','Devi’s Falls','International Mountain Museum','Mahendra Pul','Lakeside'].filter(n=>byName.has(n))
export const best=famous.map(n=>byName.get(n)),COLUMNS={small:8,large:4}
export const metres=d=>d>=1000?(d/1000).toFixed(1)+' km':Math.ceil(d)+' m'
const plain={
  hospital:['hospital','अस्पताल','Hospital. This is where one wakes up after a bad fall.'],
  taxi:['taxi','ट्याक्सी','Taxi stand. Sit in a taxi and press F here for a fare.'],
  fuel:['fuel','पेट्रोल','Petrol pump.'],
  helipad:['heli','हेलिप्याड','A place to land a helicopter.'],
  glider:['glider','प्याराग्लाइडिङ','A field the paragliders know.'],
  boat:['boat','डुङ्गा','Boats for rent.'],
  bus:['bus','बस','Bus stop.']
}
export const services=[...hospitals.map(([x,z,name])=>['hospital',x,z,name,'']),...mapped].map(([kind,x,z,name,ne])=>{
  const [symbol,script,fact]=plain[kind]
  return {name,ne:ne||script,at:[x,z],group:'service',symbol,also:kind+' '+(kind==='fuel'?'petrol pump':kind==='helipad'?'landing place heli':kind==='glider'?'landing place paraglider':''),fact}
})
