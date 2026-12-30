import {lake} from './ground.mjs'
import {busy,views} from './pokhara/sites.mjs'
import assert from 'node:assert/strict'
import {valley} from './load.mjs'
import {network} from '../src/navigation.js'
import {within} from '../src/survey.js'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {CARS,driveUp,driveStep,footprint} from '../src/car.js'
import {createTraffic,intersects} from '../src/traffic.js'

function handling(){
  for(const [kind,k] of Object.entries(CARS))for(const fps of [15,24,30,60,120]){
    const flat=(x,z)=>[x,z],dt=1/fps
    const s=driveUp(kind,[0,0],0)
    for(let i=0;i<15*fps;i++)driveStep(s,dt,{throttle:1,boost:true},flat)
    assert(s.v>k.top*.98&&s.v<=k.boost)
    for(let i=0;i<fps*.4;i++)driveStep(s,dt,{throttle:1,steer:1},flat)
    assert(s.heading>0&&s.heading<.4)
    for(let i=0;i<fps*.7;i++)driveStep(s,dt,{throttle:1},flat)
    assert(s.steer<.001)
    for(let i=0;i<fps*.4;i++)driveStep(s,dt,{steer:-1,handbrake:true},flat)
    assert(s.skid>0&&Math.abs(s.heading-s.course)<.6)
    for(const theta of [0,.25,-.83]){
      const car=driveUp(kind,[0,12],theta)
      car.v=k.boost
      const wall=(x,z,r)=>Math.abs(z)<r?[x,Math.sign(z)*r]:[x,z]
      let hit=0
      for(let j=0;j<fps*2;j++){
        hit=Math.max(hit,driveStep(car,dt,{throttle:1,boost:true},wall).crash)
        assert(car.pos[1]>=Math.abs(Math.cos(car.heading))*k.length/2+Math.abs(Math.sin(car.heading))*k.width/2-1e-4)
      }
      assert(hit>2)
      const before=car.pos[1]
      // The rebound can leave it sliding forward: reverse brakes before it backs away.
      for(let i=0;i<fps*2;i++)driveStep(car,dt,{throttle:-1},wall)
      assert(car.pos[1]>before+.6)
    }
  }
  console.log('Handling passed',Object.keys(CARS).length,'kinds × 5 frame rates')
}
handling()
const data=valley(),index=cityIndex(data,places),graph=network(data.nodes,data.roads,within(data))
const sites=lake?busy:{Kalanki:[-2707,1423],Koteshwor:[3999,3024],Tinkune:[3995,2296],NewRoad:[312,604],Patan:[1570,3645],Start:[-330,262],Araniko:[9745,3766],Sallaghari:[9855,3692],Bhaktapur:[11949,3805]}
function controls(){
  const t=createTraffic(null,{data},null,index,graph,data.nodes,true)
  const {all,focus,update,walk}=t.signals
  // Pokhara has two crossings with a policeman or lights, Kathmandu twenty.
  assert(lake?all.length>=2:all.length>=15&&all.length<=25)
  for(const {name,post} of all)assert(!index.inside(...post,.95),name)
  const h=all.find(v=>v.name===(lake?'Prithvi Chowk':'Kalanki')),events=[],p=lake?h.post:sites.Kalanki
  focus(p)
  assert(t.near(...h.post).some(([x,z,r])=>x===h.post[0]&&z===h.post[1]&&r>=.95))
  const at=d=>({x:h.x-d*h.dx,z:h.z-d*h.dz,fx:h.dx,fz:h.dz,l:2})
  const held=35-h.offset
  update(held,at(h.r+5),events)
  assert.equal(h.go,1)
  const zebra=at(h.r)
  assert.equal(walk(zebra.x,zebra.z,h.dz,-h.dx,4),true)
  update(held+.1,at(h.r+4),events)
  assert.equal(events[0][0],'honk')
  update(held+10,null,events)
  assert.equal(walk(zebra.x,zebra.z,h.dz,-h.dx,4),false)
  const parked=t.park('taxi',...p,0,0xffffff)
  assert.equal(t.board(p[0]+3.8,p[1]),null)
  assert.equal(t.board(p[0]+1,p[1]),parked)
  assert(t.near(...p).length)
  assert.deepEqual(t.take(parked),{kind:'taxi',pos:p,heading:0,colour:0xffffff})
  assert.equal(t.take(parked),null)
  for(let i=0;i<420;i++)t.update(p,0,1/60,null)
  const cars=t.inspect().filter(c=>!c.parked)
  assert(cars.length>=12&&cars.length<=16)
  const car=cars.find(c=>!c.bike)
  assert(car)
  car.speed=2.01
  assert.notEqual(t.board(car.x,car.z),car)
  car.speed=1.98
  assert.equal(t.board(car.x,car.z),car)
  const sounds=t.sounds([car.x,car.z])
  assert(sounds.length&&sounds.length<=6)
  assert(Math.abs(Math.hypot(sounds[0].dx,sounds[0].dz)-1)<1e-6)
  assert.equal(t.take(car).kind,car.kind)
  console.log('Board, take, park, sound direction and phone cap passed')
}
controls()
// node scripts/traffic-check.mjs [seconds] [site,site…]; OldTown is a site too.
const seconds=+(process.argv[2]||600),fps=15,only=process.argv[3]?.split(',')
for(const s of only??[])assert(sites[s]||s==='OldTown','no such site: '+s)
for(const [site,p] of Object.entries(sites)){
  if(only&&!only.includes(site))continue
  const traffic=createTraffic(null,{data},null,index,graph,data.nodes,false)
  const seen=new Set(),times=[],kinds=new Set()
  const progress=new Map(),arrivals=new Set(),recent=new Map()
  const paint=new Set(),helmets=new Set(),shirts=new Set(),loads=[0,0,0,0]
  let calls=0,held=0,blinks=0,slowest=0,n=0,left=0,walls=0,out=0,wait=0,close=0,active=0,count=0,bad,overlap=0
  for(let i=0;i<seconds*fps;i++){
    const t=performance.now()
    traffic.update(p,0,1/fps,null)
    times.push(performance.now()-t)
    for(const [event] of traffic.events())if(event==='conductor')calls++
    const cars=traffic.inspect()
    for(let j=0;j<cars.length;j++){
      const c=cars[j]
      for(let l=0;l<j;l++){
        const o=cars[l]
        if(intersects(c,o))overlap++
        if(!c.bike&&c.kind!=='taxi'&&c.kind===o.kind&&Math.abs(c.x-o.x)<12&&Math.abs(c.z-o.z)<12)
          assert.notEqual(c.colour,o.colour,site+' identical adjacent '+c.kind)
      }
      if(!arrivals.has(c.id)){
        arrivals.add(c.id)
        // This is the first completed step after spawn. An approaching pair
        // can already have closed the two metres of margin in the sampler.
        if(c.kind!=='taxi')for(let l=0;l<j;l++){
          const o=cars[l]
          if(c.kind===o.kind&&Math.hypot(c.x-o.x,c.z-o.z)<40)
            assert.notEqual(c.colour,o.colour,site+' repeated '+c.kind+' paint')
        }
        if(c.bike){
          if(c.k.family==='cycle')assert.equal(c.load,0,'no pillion on pedal bicycles')
          assert(c.shirt&&c.helmet&&c.fabric&&c.load>=0&&c.load<=3)
          paint.add(c.colour);helmets.add(c.helmet);shirts.add(c.shirt);loads[c.load]++
        }
        if(!c.parked){
          // Warm starts may insert partway down a route.
          const v=c.path[c.mark].v,link=v.lane.id*2+(v.a===v.lane.to),prior=recent.get(link)
          if(prior&&i-prior.i<fps*6)assert.notEqual(prior.kind,c.kind,site+' repeated dispatch')
          recent.set(link,{i,kind:c.kind})
        }
      }
      if(c.parked)continue
      seen.add(c.id);kinds.add(c.kind)
      if(c.held)held++
      if(c.signal)blinks++
      const last=progress.get(c.id)
      if(!last||c.i-last.i>=1.2||c.behind)progress.set(c.id,{i:c.i,t:i})
      else slowest=Math.max(slowest,(i-last.t)/fps)
      if(!c.behind&&c.wait>wait){
        wait=c.wait
        bad=[c.id,c.kind,c.x.toFixed(1),c.z.toFixed(1),c.i.toFixed(1),c.path.length,cars.filter(o=>o!==c&&Math.hypot(c.x-o.x,c.z-o.z)<10).map(o=>[o.id,o.kind,o.parked?'parked':o.wait.toFixed(1),o.x.toFixed(1),o.z.toFixed(1)])]
      }
      if(i%4)continue
      const {x,z,fx,fz}=c,v=c.path[Math.floor(c.i)].v,lane=v.lane
      assert(lane.w>=4&&lane.k>=1&&(!c.k.big||lane.k>=2&&lane.w>=6))
      assert(!lane.way||(lane.from===v.a?1:-1)===lane.way)
      const hit=index.nearest(x,z,l=>l.k>=1&&l.w>=4)
      if(!hit||hit.d>hit.lane.w/2+.05){
        const t=Math.max(0,Math.min(1,((x-lane.a[0])*lane.dx+(z-lane.a[1])*lane.dz)/lane.d2))
        if(Math.hypot(x-lane.a[0]-lane.dx*t,z-lane.a[1]-lane.dz*t)>lane.w/2+.05)out++
      }
      if(Math.hypot(x-p[0],z-p[1])<65)close++
      if((x-lane.a[0])*v.fz-(z-lane.a[1])*v.fx>0)left++
      n++
      if(c.speed>.1)active++
      count++
      for(const [u,v,r] of footprint({width:c.w*2,length:c.l*2}))
        if(index.inside(x+v*fx-u*fz,z+v*fz+u*fx,r)){walls++;break}
    }
  }
  const avg=a=>a.reduce((x,y)=>x+y,0)/a.length
  if(loads.reduce((a,b)=>a+b)>150){
    assert(paint.size>=8&&helmets.size>=6&&shirts.size>=9)
    assert(loads.every(n=>n>0))
  }
  console.log(site,'bike paints / helmets / shirts / solo, topi, shawl, box',paint.size,helmets.size,shirts.size,loads)
  times.sort((a,b)=>a-b)
  console.log(site,{calls,held,blinks,seen:seen.size,kinds:kinds.size,avgCars:+(count*4/times.length).toFixed(1),close:+(close*4/times.length).toFixed(2),moving:+(active*4/times.length).toFixed(1),
    left:+(100*left/n).toFixed(2),out,walls,overlap,under1m:slowest.toFixed(2),wait:wait.toFixed(2),ms:+avg(times).toFixed(3),p95:+times[Math.floor(times.length*.95)].toFixed(3)},wait>10?JSON.stringify(bad):'')
  if(site===(lake?'Prithvi':'Kalanki')&&seconds>=300){
    for(const kind of ['roadster','vendor','mountain','sathi','gorkha','baagh','himal','danfe','naag','yak','chari','maiti'])
      assert(kinds.has(kind),kind+' never joined moving traffic')
    assert(calls>0,'no buses served a shelter')
    assert(held>0&&blinks>0,'missing queues or indicators')
  }
  if(!n||left/n<.95||out||walls||overlap||wait>40||slowest>40)process.exitCode=1
}

// Default walking camera and the specified westward view on Durbar Marg.
// Include a 55 degree half angle (wider than the 16:9 walking camera)
// plus the chase distance and vehicle extent. Count backing and creeping
// until the car actually clears a metre, independently of the AI timer.
// Also look along the side road where the north view faces an alley.
const oldTown=lake?views:[[70,-60],[70,-60,4.71],[830,-560,4.71],[437,660],[-430,143],[560,60]]
if(!only||only.includes('OldTown'))for(const [x,z,yaw=0] of oldTown){
  const t=createTraffic(null,{data},null,index,graph,data.nodes,false),p=[x,z]
  const dx=Math.sin(yaw),dz=-Math.cos(yaw),watched=new Map()
  let worst=0,stuck,samples=0
  for(let i=0;i<seconds*fps;i++){
    t.update(p,yaw,1/fps,null)
    for(const c of t.inspect()){
      if(c.parked)continue
      const u=c.x-x,v=c.z-z,ahead=dx*u+dz*v+5,side=Math.abs(dx*v-dz*u)
      // Count delays from a bus pulling in as ordinary traffic. Only
      // controlled junctions and the player's own queue are exempt.
      if(c.atSignal||c.behind||u*u+v*v>160**2||side>ahead*1.43+c.l){watched.delete(c.id);continue}
      samples++
      const last=watched.get(c.id)
      if(!last||c.i-last.at>=1/.85){watched.set(c.id,{at:c.i,t:i});continue}
      const wait=(i-last.t)/fps
      if(wait>worst){worst=wait;stuck=[c.kind,c.id,Math.round(c.x),Math.round(c.z),Math.round(i/fps)]}
    }
  }
  console.log('Old town',p,yaw,'samples',samples,'longest wait',worst.toFixed(2),stuck)
  if(worst>10)process.exitCode=1
}
