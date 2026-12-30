// nice node scripts/places-walk-check.mjs [part 1|2]   Walks with the player's real step from
// the nearest street to the arrival spots of every famous place, and to its middle as far
// as solid ground lets one: over steps by foot, over ledges of up to 1.1 m with a jump.
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {newSession} from '../src/session.js'
import {footpath} from '../src/navigation.js'
const data=valley(),index=cityIndex(data,places),s=newSession(data,index)
const far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
let spots=0,stood=0,jumps=0
const faults=[]
// Not across an edge that is higher than a jump: the way over the steps is elsewhere.
const sheer=(x,z)=>{const h=[[0,0],[.4,0],[-.4,0],[0,.4],[0,-.4]].map(([u,v])=>index.raised(x+u,z+v)??0);return Math.max(...h)-Math.min(...h)>1.05}
// The body keeps clear of the water's edge too.
const dry=(x,z)=>{const q=index.push(x,z,.4);return !index.wet(x+.4,z)&&!index.wet(x-.4,z)&&!index.wet(x,z+.4)&&!index.wet(x,z-.4)||!!q&&far(q,[x,z])<.05}
function walk(place,from,to,near=.5,tries=4){
  if(from)s.visit(from,0)
  const path=footpath(s.state().pos,(x,z)=>s.free(x,z)&&!sheer(x,z)&&dry(x,z),a=>far(a,to)<near,a=>far(a,to),place.name==='Tribhuvan International Airport'?400000:120000)
  if(!path)return 'no way on the map'
  let hops=0
  for(const q of [...path,to]){
    let still=0
    for(let f=0;f<400;f++){
      const p=s.state().pos
      if(far(p,q)<.12)break
      s.step(1/30,[q[0]-p[0],q[1]-p[1],Math.min(4.2,Math.max(1,far(p,q)*8))])
      still=far(p,s.state().pos)<.01?still+1:0
      if(still>4){if(hops++>2){
        // Snagged at a corner the grid cut: look for the way again from here.
        if(tries){jumps+=hops;return walk(place,null,to,near,tries-1)}
        return 'stopped at '+p.map(v=>v.toFixed(1))+' height '+s.state().y.toFixed(2)+' ground ahead '+(index.raised(...q)??0).toFixed(2)
      }s.jump();still=-6}
    }
  }
  jumps+=hops
  return far(s.state().pos,to)<near+.6?null:'ends '+far(s.state().pos,to).toFixed(1)+' m away'
}
const part=+process.argv[2]||0
for(const [i,p] of places.entries()){
  if(part&&i%2!==part-1)continue
  if(process.env.ONLY&&!p.name.includes(process.env.ONLY))continue
  for(const [x,z,name] of p.stops??[]){
    spots++
    // The street itself: a point on the middle of the closest lane.
    const {lane:l,t}=index.closest(x,z),from=[l.a[0]+l.dx*t,l.a[1]+l.dz*t]
    if(!s.free(x,z)){faults.push([p.name,name,'one stands in something']);continue}
    const why=walk(p,from,[x,z])
    if(why)faults.push([p.name,name,x.toFixed(0)+','+z.toFixed(0),why]);else stood++
  }
}
console.log(places.length,'places,',spots,'arrival spots,',stood,'reached on foot from the street with',jumps,'jumps,',process.cpuUsage().user/1e6|0,'s')
for(const f of faults)console.log(...f)
if(faults.length)process.exitCode=1
