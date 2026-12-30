import {strip as along} from './strip.js'
// What belongs in Pokhara: which vehicles drive where, who carries a rucksack, how the lakeside sounds.
// The positions of animals and people are in data/pokhara/life.js, written by scripts/pokhara/life-bake.mjs.
const near=(x,z,a,b,r)=>(x-a)**2+(z-b)**2<r*r
// Jeeps, scooters and white tourist coaches. One tempo is left for the city buses’ road.
export const fleet=['taxi','taxi','hatch','sedan','jeep','scooter','moto','scooter','moto','scooter','scooter','moto',
  'micro','bus','private','private','tipper','pickup','van','police','tempo']
// The hill road to Sarangkot belongs to jeeps and motorbikes, the bus park to coaches.
export function vehicle(kind,x,z,roll){
  if(z<-3150&&x<900&&(kind==='sedan'||kind==='hatch'||kind==='taxi'||kind==='scooter'))return roll<.62?'jeep':'moto'
  if(near(x,z,394,968,420)&&(kind==='bus'||kind==='tipper'||kind==='micro'))return 'private'
    if((kind==='bus'||kind==='private'||kind==='tipper')&&lakeside(x,z)>.25)
    // On Lakeside's own street north of Barahi a coach or a small truck gets through; nowhere else there.
    return street(x,z)&&roll<.45?kind==='tipper'?'pickup':'private':roll<.62?'taxi':roll<.85?'scooter':'jeep'
  if(kind==='tempo'&&x<900)return 'scooter'
  return kind
}
// The hill roads carry a jeep now and then, not a city's traffic, and before sunrise hardly that.
// Lakeside's street is full before noon and towards evening, and thin at lunch time.
const BUSY=[[0,.8],[7,.8],[9.5,1.5],[10,2.3],[12,2.3],[12.7,1.05],[14.5,1.1],[15.6,2.2],[19,2.4],[20.5,1.6],[22,.9],[24,.8]]
function busy(hour){let i=1;while(BUSY[i][0]<hour)i++;const [a,p]=BUSY[i-1],[b,q]=BUSY[i];return p+(q-p)*(hour-a)/(b-a)}
export function street(x,z){const p=along(x,z);return p.d<14&&p.s>180}
export const calm=(x,z,hour)=>x<-900&&x>-1200&&along(x,z).d<60&&along(x,z).s>180?busy(hour):(z<-3150&&x<900||near(x,z,-2330,900,900)||near(x,z,-3800,1100,900)?.4:1-.35*lakeside(x,z))*(hour>=5&&hour<6.4?.5:1)
// Rucksacks: on travellers, where travellers are.
const packers=new Set(['M03','F08','M07','M15','F06'])
const visited=[[-1000,-150,1250],[-2330,950,500],[-1800,-3900,700],[394,968,450],[-885,2140,350],[1100,2260,350],[4490,2300,420],[-1060,-5380,300],[900,-6700,900]]
export const packed=w=>packers.has(w.kind)&&w.id%5>1&&visited.some(([a,b,r])=>near(...w.pos,a,b,r))
// Lakeside, along the street of cafés from Khahare to the dam.
const strip=[[-1213,-1290],[-965,-764],[-1055,-489],[-1106,62],[-1066,269],[-920,339],[-679,467],[-485,593]]
export function lakeside(x,z){
  let best=1e9
  for(let i=1;i<strip.length;i++){
    const [a,b]=strip[i-1],u=strip[i][0]-a,v=strip[i][1]-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)))
    best=Math.min(best,(x-a-u*t)**2+(z-b-v*t)**2)
  }
  return Math.max(0,1-Math.sqrt(best)/170)
}
// The still water of Phewa laps, the Seti and the falls rush.
export const lapping=(x,z)=>x>-3200&&x<120&&z>-1900&&z<1300
export const airfield=(x,z)=>near(x,z,4475,2355,900)||near(x,z,981,1127,260)
