// Fast travel, jobs, hospital and reload put the player down before the parked vehicles and
// stalls of that street are there. Nobody may stand, or sit on a vehicle, inside one of them.
//   node scripts/arrival-check.mjs [--without]     --without: as it was before src/arrival.js
import {street,noop} from './street.mjs'
import {arrivals} from '../src/arrival.js'
import {waypoints} from '../src/atlas-route.js'
import {highlights,areas,junctions,historic} from '../src/atlas-places.js'
import {hospitals} from '../src/health-places.js'
import {outline} from '../src/vehicles.js'
const s=await street({people:0,wild:false}),{session,index}=s
s.populate(5)
const near=(...a)=>s.near(...a)
const way=waypoints(index,session,noop,noop)
let stands=false
const arrival=process.argv.includes('--without')?{tick:noop}:arrivals(session,near)
arrival.ready=()=>stands
const sites=[]
for(const p of [...highlights,...areas,...junctions,...historic])sites.push(['map',p.name,p.stop??way.stop(p.at)])
for(const [x,z,name] of hospitals)sites.push(['hospital',name,[x,z]])
// The spots of the parked vehicles themselves, and streets from one end of the map to the other.
for(const q of s.places)for(const [kind,x,z] of q.parked??[])sites.push(['stand',kind+' at '+q.name,[x,z]])
for(let i=0,n=0;n<260;i++){
  const node=s.data.nodes[(i*7919)%s.data.nodes.length]
  if(!node)continue
  n++;sites.push(['street','node '+(i*7919)%s.data.nodes.length,node])
}
// How deep a body is inside something that stands there.
function deep(){
  const {pos:[x,z],ride,heading}=session.state(),h=Math.sin(heading),c=Math.cos(heading)
  const body=ride?outline(ride.kind).map(([u,v,r])=>[x+h*v+c*u,z-c*v+h*u,r]):[[x,z,.4]]
  let most=0
  for(const [a,b,r] of body)for(const o of near(a,b,!!ride))if(!o.person&&!o.strike)most=Math.max(most,o[2]+r-Math.hypot(o[0]-a,o[1]-b))
  return most
}
const bad=[],far=[],totals={}
let wall=0
for(const kind of [null,'moto','taxi'])for(const [group,name,at] of sites){
  if(kind&&group==='street'&&name.length%2)continue
  session.abandon();session.visit(at,0)
  if(kind)session.mount(kind,session.state().pos,0)
  if(kind)session.visit(at,0)
  const from=session.state().pos.slice();stands=false
  for(let i=0;i<4;i++){s.tick(1/30,{jumped:!i});arrival.tick();stands=true}
  const d=deep(),key=(kind??'on foot')+', '+group,t=totals[key]??={sites:0,inside:0}
  t.sites++
  if(d>.06){t.inside++;bad.push([key,name,+d.toFixed(2)])}
  const p=session.state().pos,moved=Math.hypot(p[0]-from[0],p[1]-from[1])
  if(!kind&&index.inside(...p,.3)&&!(index.nearest(...p)?.d<.45))wall++
  if(moved>(kind?62:14.5))far.push([key,name,Math.round(moved),from,p])
  if(arrival.pending)bad.push([key,name,'never settled'])
}
if(far.length)console.log(JSON.stringify(far))
console.table(totals);console.log({inside:bad.length,wall,far:far.length,first:bad.slice(0,8)})
if(bad.length||wall||far.length||sites.length<300)process.exitCode=1
