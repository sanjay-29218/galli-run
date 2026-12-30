// sh scripts/pokhara/run scripts/pokhara/paths-check.mjs [part/of | lane number]
// A walker takes every mapped lane, footpath and stair that touches a hand-built place, both
// ways, and must get as far as with the mapped houses alone. Then a scooter takes the roads.
import '../ground.mjs'
import {valley} from '../load.mjs'
import {places} from '../../src/places/index.js'
import {cityIndex} from '../../src/spatial.js'
import {newSession} from '../../src/session.js'
import {margin} from '../../src/survey.js'
const [part,of]=(process.argv[2]?.match(/^\d+\/\d+$/)?process.argv[2]:'1/1').split('/').map(Number)
const mine=valley(),bare=valley(),city=cityIndex(mine,places),plain=cityIndex(bare,[],true)
const full=newSession(mine,city),empty=newSession(bare,plain),fmt=p=>p.map(v=>v.toFixed(1)).join(',')
const boxes=places.flatMap(p=>(p.solids??[]).map(poly=>{const x=poly.map(q=>q[0]),z=poly.map(q=>q[1]);return [Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z),p.name]}))
const grid=new Map(),key=(i,j)=>i*8192+j
for(const b of boxes)for(let i=Math.floor((b[0]-2)/16);i<=Math.floor((b[2]+2)/16);i++)for(let j=Math.floor((b[1]-2)/16);j<=Math.floor((b[3]+2)/16);j++){const k=key(i,j);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(b)}
function touched({a,dx,dz,d2}){
  const n=Math.ceil(Math.sqrt(d2)*2)
  for(let i=0;i<=n;i++){
    const x=a[0]+dx*i/n,z=a[1]+dz*i/n
    if(city.raised(x,z)!==null)return places.find(p=>p.floor?.(x,z)!=null)?.name??'raised'
    for(const b of grid.get(key(Math.floor(x/16),Math.floor(z/16)))??[])if(x>b[0]-1&&x<b[2]+1&&z>b[1]-1&&z<b[3]+1)return b[4]
  }
}
// How far a walker or rider gets towards the other end, in metres along the lane.
function reach(s,index,l,back,kind){
  const d=Math.sqrt(l.d2),a=back?l.b:l.a,u=(back?-1:1)*l.dx/d,v=(back?-1:1)*l.dz/d,h=Math.atan2(u,-v)
  s.abandon();s.visit(a,h);if(kind)s.mount(kind,a,h)
  if(Math.hypot(s.state().pos[0]-a[0],s.state().pos[1]-a[1])>1.6)return -1
  let far=0,still=0,at=a
  for(let i=0;i<40*(5+d);i++){
    const q=s.state(),x=q.pos[0]-a[0],z=q.pos[1]-a[1],along=x*u+z*v,side=z*u-x*v
    if(along>=d-.15)return d
    if(along>far+.03){far=along;still=0;at=q.pos}
    else if(++still>70)break
    const turn=h-Math.atan2(side,kind?2.4:1.2)
    if(kind)s.step(1/40,null,{throttle:q.speed<3.5?1:0,steer:Math.max(-1,Math.min(1,3*Math.sin(turn-q.heading)))})
    else s.step(1/40,[Math.sin(turn),-Math.cos(turn),3.2])
  }
  reach.at=at
  return far
}
const one=/^\d+$/.test(process.argv[2]??'')?+process.argv[2]:null
let tried=0,bad=0
for(let id=one??part-1;id<(one===null?city.laneCount:one+1);id+=of){
  const l=city.lane(id)
  if(l.d2<.04||margin(mine,...l.a)<40||margin(mine,...l.b)<40)continue
  const own=touched(l)
  if(!own)continue
  for(const kind of l.k?[null,'scooter']:[null]){
    tried++
    // One way through is enough for a wheel that cannot turn on the spot; feet go both ways.
    for(const back of [false,true]){
      const far=reach(full,city,l,back,kind),d=Math.sqrt(l.d2)
      if(far>=d-.5)continue
      const at=reach.at??l.a,free=reach(empty,plain,l,back,kind)
      if(free<=far+.5)continue
      bad++
      console.log(own,'|',kind??'walker','lane',id,'k'+l.k,l.name||'-',back?'back':'on',far<0?'cannot start':'stops after '+far.toFixed(1),'of',d.toFixed(1),'bare',free.toFixed(1),'at',fmt(far<0?(back?l.b:l.a):at??l.a),'inside',city.inside(...at,.3),'raised',city.raised(...at)?.toFixed(2)??'-')
    }
    full.events.length=empty.events.length=0
  }
}
console.log({tried,bad})
if(bad)process.exitCode=1
