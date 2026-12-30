// Finds where the animals and people of the lake stand: egrets and buffalo on the shore, ducks on the
// water, boatmen at the ghats, travellers at the viewpoints.
//   sh scripts/pokhara/run scripts/pokhara/life-bake.mjs
// Run again after a new valley.bin or when a site moves. Used by src/pokhara/life.js.
import {writeFileSync} from 'node:fs'
import {valley} from '../load.mjs'
import {cityIndex} from '../../src/spatial.js'
import {within} from '../../src/survey.js'
import {places} from '../../src/places/index.js'
import {pokhara} from '../../src/city.js'
const data=valley(),index=cityIndex(data,places),round=v=>Math.round(v*10)/10,tau=2*Math.PI
let seed=1
const roll=()=>{seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/2**32}
const far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const dry=(x,z,r=.5)=>!index.wet(x,z)&&!index.inside(x,z,r)
const lane=(x,z)=>{const h=index.nearest(x,z);return h?h.d-h.lane.w/2:99}
// Water that is wet all round is the lake and not a stream.
const ring=(x,z,r,f)=>{for(let i=0;i<12;i++)if(!f(x+r*Math.sin(i*tau/12),z+r*Math.cos(i*tau/12)))return false;return true}
const share=(x,z,r)=>{let n=0;for(let i=0;i<16;i++)if(index.wet(x+r*Math.sin(i*tau/16),z+r*Math.cos(i*tau/16)))n++;return n/16}
const toWater=(x,z,r=6)=>{let u=0,v=0;for(let i=0;i<24;i++){const a=i*tau/24;if(index.wet(x+r*Math.sin(a),z+r*Math.cos(a))){u+=Math.sin(a);v+=Math.cos(a)}}return Math.atan2(u,v)}
// The part of the lake people get to: Lakeside, the dam, the pagoda shore and the landing meadow.
const box=[-2250,-1700,-250,1750]
const egrets=[],ducks=[],buffalo=[]
for(let n=0;n<60000&&(egrets.length<64||buffalo.length<16||ducks.length<44);n++){
  const x=box[0]+roll()*(box[2]-box[0]),z=box[1]+roll()*(box[3]-box[1])
  if(index.wet(x,z)){
    if(ducks.length<44&&share(x,z,9)===1&&share(x,z,22)<1&&share(x,z,60)>.4){
      const flock=ducks.filter(d=>far(d,[x,z])<14)
      if(!ducks.some(d=>far(d,[x,z])<130)||flock.length&&flock.length<4&&!ducks.some(d=>far(d,[x,z])<6.6))ducks.push([round(x),round(z)])
    }
    continue
  }
  const wide=share(x,z,40)
  if(wide<.2||index.raised(x,z)>.1)continue
  if(egrets.length<64&&dry(x,z,.6)&&share(x,z,1.7)>.1&&lane(x,z)>1&&!egrets.some(e=>far(e,[x,z])<(e[3]===egrets.length%3?4:34)))
    egrets.push([round(x),round(z),round(toWater(x,z)+(roll()-.5)*1.4)])
  if(buffalo.length<16&&dry(x,z,2.4)&&share(x,z,14)>.1&&lane(x,z)>2.6&&!buffalo.some(e=>far(e,[x,z])<9)&&(x<-1450||z<-900||z>900))
    buffalo.push([round(x),round(z),round(roll()*tau)])
}
// People: [x,z,yaw,what,kind,from hour,to hour]. `yaw` is a compass bearing in radians.
const people=[]
function stand(at,near,away,looking,list){
  for(const [what,kind,from,to,look] of list)for(let k=0;k<900;k++){
    const a=roll()*tau,r=near+(away-near)*Math.sqrt(roll()),x=at[0]+r*Math.sin(a),z=at[1]+r*Math.cos(a)
    if(!dry(x,z,.45)||lane(x,z)<.35&&!(index.raised(x,z)>0)||people.some(p=>far(p,[x,z])<1.35&&!(p[6]<=from||p[5]>=to)))continue
    if(Math.abs(index.level(x,z)-index.level(x+.5,z))>.12||Math.abs(index.level(x,z)-index.level(x,z+.5))>.12)continue
    const [u,v]=look??looking
    people.push([round(x),round(z),round(Math.atan2(u-x,-(v-z))),what,kind??'',from,to]);break
  }
}
const ghat=[-1273.5,182],island=[-1469,239],peak=[-2600,-30000]
stand(ghat,3,13,island,[['call','M02',6,18.5,[-1230,170]],['talk','M17',6,18.5,[-1262,190]],['tea','M08',6,18.5],['photo','F08',8,18.5],['photo','M03',8,18.5],['talk','F06',8,19]])
for(const s of [[-1213,-1290],[-1000,640]])stand(s,2,30,island,[['call','M02',7,18],['tea','M17',7,18]])
stand([-1478,232],2,22,peak,[['offer','F05',5.5,18],['photo','F08',8,18],['talk','F14',8,18,[-1469,239]],['photo','M07',8,18]])
stand([-1954,-4033],2,16,peak,[['photo','F08',5,10],['photo','M03',5,10],['tea','M07',5,10],['photo','M15',5,18],['talk','F06',5,18],['tea','M08',5,18]])
stand([-1668,-3776],4,28,[-1700,-1200],[['listen','M07',8.5,17],['photo','F08',8.5,17],['talk','M08',8.5,17],['phone','M03',8.5,17]])
stand([-1740,-1294],4,26,[-1668,-3764],[['photo','F06',9,17.5],['phone','M08',9,17.5],['tea','M02',9,17.5]])
stand([-2306.5,949.6],2,16,peak,[['photo','F08',7,18.5],['photo','M15',7,18.5],['listen','F06',7,18.5],['read','M03',9,17]])
stand([376,1009],3,30,[393,968],[['read','M03',5.5,9.5],['phone','F08',5.5,9.5],['tea','M07',5.5,9.5],['call','M02',5.5,18],['talk','M15',5.5,9.5]])
stand([1540.5,-3117],2,18,[1540.5,-3130.5],[['offer','F05',5,11],['offer','F14',5,11],['photo','M03',9,18],['talk','M17',7,18.5]])
stand([-882,2137],2,12,[-889.6,2132.4],[['photo','F06',8,18],['photo','M08',8,18],['listen','F02',8,18]])
stand([4506,2307],3,20,[4475,2355],[['phone','M03',6,20],['talk','F08',6,20],['call','M02',6,20]])
stand([-1147,147],2,26,island,[['photo','F08',16,19.5],['tea','M03',16,22],['listen','F06',18,22.5],['talk','M15',18,22.5],['phone','M08',16,22.5]])
const o={egrets,ducks,buffalo,people}
writeFileSync('data/pokhara/life.js','// Written by scripts/pokhara/life-bake.mjs\nexport const '+Object.entries(o).map(([k,v])=>k+'='+JSON.stringify(v)).join(',\n')+'\n')
for(const k in o)console.log(k,o[k].length)
