// scripts/pokhara/run scripts/pokhara/routes.mjs
import assert from 'node:assert/strict'
import {dirname} from 'node:path'
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {pokhara} from '../../src/city.js'
globalThis.TERRAIN=gzipSync(readFileSync(pokhara.packs+'/terrain.bin')).toString('base64')
const {presets}=await import('../../src/weather.js')
const {solar}=await import('../../src/light.js')
const {valley}=await import('../load.mjs')
const {cityIndex}=await import('../../src/spatial.js')
const {newSession}=await import('../../src/session.js')
const {rise}=await import('../../src/terrain.js')
const {spec}=await import('../../src/vehicles.js')
const {autoDrive}=await import('../../src/jobs-drive.js')
const {waypoints}=await import('../../src/atlas-route.js')
const {length}=await import('../../src/navigation.js')
const {places}=await import('../../src/places/index.js')
const data=valley(),index=cityIndex(data,places),session=newSession(data,index)
const reachable=session.state().field.cost
function snap([x,z]){
  const {lane:l,t}=index.closest(x,z,l=>l.k>=1&&l.w>=4&&Number.isFinite(reachable[l.from])&&session.graph.edges[l.from].has(l.to))
  return [l.a[0]+l.dx*t,l.a[1]+l.dz*t]
}
const spots={Lakeside:data.nodes[data.stops[0]],Prithvi:[1682,12],Mahendra:[2223,-1512],Sarangkot:[-1929,-4003],
  Pagoda:[-2332,950],Bindhyabasini:[1541,-3131],Cave:[1044,-6956],Airport:[5550,2520],Dam:[-100,1500],North:[-1430,-1180],Museum:[1640,2300]}
for(const [name,p] of Object.entries(spots))console.log(name,p,'height',Math.round(rise(...p)),'road',snap(p).map(Math.round))
assert.equal(session.state().street,'Lakeside')
assert(index.wet(-1900,-300))
for(const x of [-1700,-1900,-2100])assert.equal(rise(x,-300),0)
for(let i=0;i<120;i++)session.step(1/60,[-1,0,1])
assert(session.state().travel>1)
const legs=['Lakeside Prithvi','Prithvi Mahendra','Mahendra Bindhyabasini','Bindhyabasini Cave','Cave Prithvi',
  'Prithvi Airport','Airport Museum','Museum Dam','Dam Pagoda','North Sarangkot']
let failed=0,total=0
for(const [i,leg] of [...legs,...legs.slice(0,5)].entries()){
  const night=i>=legs.length,hour=night?22:10,weather=night?presets.rain:presets.sun
  assert.equal(solar(hour).y<0,night)
  const [from,target]=leg.split(' ').map(n=>snap(spots[n])),kind=i%10>=8||i%10%3===1?'dirt':'taxi'
  const way=waypoints(index,session,()=>{},()=>{}),pilot=autoDrive(session,index)
  session.mount(kind,from,0)
  way.mark(target,leg,true)
  while(way.goal==null)await new Promise(r=>setTimeout(r,5))
  const first=session.state();way.guide(first)
  const p=data.nodes[first.front]??target
  session.mount(kind,from,Math.atan2(p[0]-from[0],from[1]-p[1]))
  const climb=[]
  let best=Infinity,stale=0,grade=0
  const dt=1/30
  for(let k=0;k<60000;k++){
    const s=session.state(),bars={auto:!night,wet:weather.rain,ground:'asphalt'}
    if(i===9&&s.travel-first.travel>=climb.length*100)climb.push(s.pos.slice())
    way.guide(s)
    const d=length(s.pos,target)
    if(d<10)break
    if(s.distance<best-2){best=s.distance;stale=0}
    if(++stale>30*45)break
    pilot.drive({target,radius:8},s,bars,dt,spec(kind))
    if(night)bars.auto=false
    const h=rise(...s.pos),old=s.pos.slice()
    session.step(dt,undefined,bars)
    const q=session.state(),ds=length(old,q.pos)
    assert(Number.isFinite(q.heading+q.speed+rise(...q.pos)))
    if(ds>.1)grade=Math.max(grade,Math.abs(rise(...q.pos)-h)/ds)
    session.events.length=0
  }
  const s=session.state(),travel=s.travel-first.travel,d=length(s.pos,target)
  if(climb.length&&process.env.GALLI_OUT)writeFileSync(dirname(process.env.GALLI_OUT)+'/climb.json',JSON.stringify(climb))
  if(d>=10)failed++
  total+=travel
  if(night)assert.equal(s.ride.wet,1)
  console.log(night?'rain 22h':'day',leg,kind,Math.round(travel),'m, max grade',grade.toFixed(2),'left',Math.round(d),'at',s.pos.map(Math.round))
}
console.log('Travel',Math.round(total),'m, incomplete',failed)
process.exitCode=failed?1:0
