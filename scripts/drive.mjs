// Gets into every vehicle in many real streets, drives at random and gets out again.
import assert from 'node:assert/strict'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {network} from '../src/navigation.js'
import {within} from '../src/survey.js'
import {places} from '../src/places/index.js'
import {extras} from '../src/landmarks/index.js'
import {newSession} from '../src/session.js'
import {BIKES} from '../src/ride.js'
import {CARS} from '../src/car.js'
const data=valley();data.add(extras)
const index=cityIndex(data,places),s=newSession(data,index,network(data.nodes,data.roads,within(data)))
let seed=4;const rnd=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
// `node scripts/drive.mjs bus tempo` drives only those; `extra` runs only the checks at the end.
const only=process.argv.slice(2)
for(const kind of [...Object.keys(BIKES),...Object.keys(CARS)].filter(k=>!only.length||only.includes(k))){
  let far=0,bumps=0,steps=0,ms=0,worst=0,boxed=0;const runs=14
  for(let n=0;n<runs;n++){
    let r;do r=data.roads[Math.floor(rnd()*data.roads.length)];while(!r[4]||r[2]<(CARS[kind]?.big?2:1))
    const a=data.nodes[r[3][0]],b=data.nodes[r[3][1]]
    if(CARS[kind]&&s.state().ride)s.dismount()
    s.mount(kind,[(a[0]+b[0])/2,(a[1]+b[1])/2],Math.atan2(b[0]-a[0],a[1]-b[1]))
    let input={},travel=s.state().travel
    for(let i=0;i<60*20;i++){
      if(i%45===0){const u=rnd();input={throttle:s.state().speed<1&&i>200?-1:1,steer:u<.55?0:rnd()*2-1,drift:rnd()<.05,boost:rnd()<.2}}
      const t=performance.now();s.step(1/60,undefined,input);const d=performance.now()-t;ms+=d;worst=Math.max(worst,d);steps++
      const q=s.state();assert(Number.isFinite(q.pos[0]+q.pos[1]+q.heading))
      for(const e of s.events.splice(0))if(e[0]==='bump')bumps++
    }
    far+=s.state().travel-travel
    if(s.state().travel-travel<5)boxed++
    while(s.state().ride&&!s.dismount())s.step(1/60,undefined,{throttle:0,drift:true})
    assert(!index.inside(...s.state().pos,.1)||index.nearest(...s.state().pos)?.d<1,kind+' got out inside a wall')
  }
  console.log(kind.padEnd(8),(far/runs/20).toFixed(1).padStart(5),'m/s mean',String(bumps).padStart(3),'bumps',boxed,'boxed in',(ms/steps*1000).toFixed(0),'µs, worst',worst.toFixed(1),'ms')
}
// A job may hand over a bus right where the old one was just parked, and a car may stand
// touching its neighbours. Neither may hold the player.
const last=!only.length||only.includes('extra')
if(last){
  const drove=(kind,input={throttle:1,steer:0})=>{const from=s.state().pos.slice();for(let i=0;i<60*6;i++)s.step(1/60,undefined,input);return Math.hypot(s.state().pos[0]-from[0],s.state().pos[1]-from[1])}
  let held=0,moved=0,tries=0
  for(let n=0;n<40;n++){
    let r;do r=data.roads[Math.floor(rnd()*data.roads.length)];while(!r[4]||r[2]<2)
    const a=data.nodes[r[3][0]],b=data.nodes[r[3][1]],way=Math.atan2(b[0]-a[0],a[1]-b[1]),at=[(a[0]+b[0])/2,(a[1]+b[1])/2]
    const parked=[-4,-2,0,2,4].map(d=>[at[0]+Math.sin(way)*d,at[1]-Math.cos(way)*d,1.25])
    s.obstacles=()=>parked
    const p=s.spot('bus',at,way);s.mount('bus',p.at,p.heading)
    if(Math.max(drove('bus'),drove('bus',{throttle:-1,steer:0}))<2)held++
    s.abandon()
    // Boarding a taxi whose wing touches a parked one.
    s.obstacles=()=>[[at[0]+Math.cos(way)*1.7,at[1]+Math.sin(way)*1.7,1.05]]
    s.mount('taxi',at,way);tries++
    if(Math.max(drove('taxi'),drove('taxi',{throttle:-1,steer:0}))>2)moved++
    s.abandon()
  }
  s.obstacles=()=>[]
  console.log('bus next to a bus: held',held,'of 40 · tight taxi: free',moved,'of',tries)
  assert(held<=2&&moved>=tries-2,'a vehicle is held where it was handed over')
}
// Getting out beside water ends on dry ground, and on ground one can leave.
if(last){
  let ponds=0
  for(const [kind,ring] of data.shapes){
    if(kind!==1||ponds>=60)continue
    const at=[ring[0]*.1,ring[1]*.1]
    s.visit(at);s.mount('cycle',s.state().pos,0);if(!s.dismount())continue
    ponds++
    const p=s.state().pos
    assert(!index.wet(...p)||index.nearest(...p)?.d<index.nearest(...p)?.lane.w/2||index.raised(...p)>.3,'got out into the water at '+p)
  }
  console.log(ponds,'banks dry')
}
// Set down anywhere in the old town, even inside a block of houses, one can walk off.
if(last){
  let stuck=0
  for(let n=0;n<600;n++){
    const a=n*2.39996,r=24*Math.sqrt(n);s.visit([-250+Math.sin(a)*r,-100+Math.cos(a)*r])
    const f=s.state().pos;let best=0
    for(const k of [[0,1],[1,0],[0,-1],[-1,0]]){s.visit(f);for(let j=0;j<40;j++)s.step(1/60,[...k,4]);const q=s.state().pos;best=Math.max(best,Math.hypot(q[0]-f[0],q[1]-f[1]))}
    if(best<.3)stuck++
  }
  assert.equal(stuck,0,'walled in after being set down')
  console.log('600 places to be set down, none walled in')
}
