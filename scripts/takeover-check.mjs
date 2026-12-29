import assert from 'node:assert/strict'
import {valley} from './load.mjs'
import {newSession} from '../src/session.js'
import {places} from '../src/places/index.js'
import {createMissions} from '../src/missions.js'
import {cityIndex} from '../src/spatial.js'
import {CARS} from '../src/car.js'
import {BIKES} from '../src/ride.js'
import {createTraffic} from '../src/traffic.js'
import {chooseVehicle,refusal,takeovers,takePrompt} from '../src/takeover.js'
import {decode,encode,RIDES} from '../src/net/wire.js'

const data=valley(),index=cityIndex(data),session=newSession(data,index)
const traffic=createTraffic(null,null,null,index,session.graph,data.nodes,true)
const cars=traffic.inspect(),people=['M08','F08','M02','F14','C01','M14'].map((kind,id)=>({
  id,kind,root:{visible:false},player:{crossFade(){}},live:false
}))
let shouts=0,pulls=0,jobsStarted=0,rejected=0
const world={cars:()=>cars,people:()=>people,combat:{say(){shouts++}},crowd:{play(w,clip){w.clip=clip},rejoin(w){w.entry=null;w.walks=true}}}
const jobs={state:()=>null,begin(id){assert.equal(id,'taxi');assert.equal(session.state().ride.kind,'taxi');jobsStarted++}}
const take=takeovers({world,index,session,jobs,audio:{play(){}},notify(){rejected++},getOff(){session.dismount();pulls++},board(c){
  const taken=traffic.take(c)
  assert(taken)
  assert.equal(traffic.take(c),null)
  session.mount(taken.kind,taken.pos,taken.heading,0,{colour:taken.colour,plate:c.plate})
  return true
}})
function add(kind,extra={}){
  const c=traffic.park(kind,-254,205,0,0x335577)
  Object.assign(c,{speed:12/3.6,plate:'BA-'+c.id,load:c.bike?2:0,parked:false},extra)
  session.visit([c.x+c.w+.57,c.z],-Math.PI/2)
  return c
}
function step(n){
  for(let i=0;i<n;i++)take.tick(1/60,session.state())
}
// Broken off: whoever was on the way out climbs back in. Nobody disappears beside the vehicle.
function back(c){
  for(let i=0;i<180&&c.taking;i++){
    const was=people.filter(w=>w.live).map(w=>[w,w.at.slice()])
    step(1)
    for(const [w,at] of was)if(!w.live)assert(Math.abs(at[0]-c.x)<c.w+.05,'vanished beside the '+c.kind)
  }
  assert(!c.taking&&!c.door)
}
function clean(){
  assert(!take.active&&!world.combat.entry)
  assert(people.every(w=>!w.entry&&!w.live&&!w.root.visible))
}
for(const extra of [{child:true},{driver:{kind:'C03'}},{passenger:{monk:true}},{rider:{kind:'M14'}},
  {passengers:[{child:true}]},{occupants:['monk']},{schoolBus:true},{kind:'schoolBus'},{kind:'ambulance',patient:true}]){
  const c=add('bus',extra)
  assert(refusal(c));assert(!takePrompt(c).startsWith('Take'))
  take.take(c);assert.equal(traffic.take(c),null);assert.equal(cars.pop(),c);clean()
}
assert.equal(rejected,9)
const fast=add('moto',{speed:3.35})
take.take(fast);assert.equal(traffic.board(...session.state().pos,0),null)
assert.equal(traffic.take(fast),null);cars.pop();clean()
const a=add('taxi'),b=add('scooter',{x:-251.5})
assert.equal(chooseVehicle(cars,-252.6,205,Math.PI/2),b)
assert.equal(chooseVehicle(cars,-252.6,205,-Math.PI/2),a)
cars.pop()
for(const hit of [true,false]){
  take.take(a);step(30);assert(a.taking&&a.door.angle>0)
  world.combat.hero=hit?{action:'hit'}:null
  take.tick(.05,session.state(),hit?null:[1,0,4]);world.combat.hero=null
  assert(!take.active&&!world.combat.entry);back(a);assert.equal(cars[0],a);clean()
  // The same with the driver already on the ground.
  take.take(a);step(85);assert(people.some(w=>w.live&&Math.abs(w.at[0]-a.x)>a.w+.3))
  take.cancel();assert(people.some(w=>w.live));back(a);clean()
}
cars.pop()
// Walking round to the driver's side should not cut across the cabin.
const far=add('taxi')
session.visit([far.x-far.w-.56,far.z],Math.PI/2)
take.take(far)
for(let n=0;n<65;n++){
  step(1)
  const [x,z]=world.combat.entry.pos
  assert(Math.abs(x-far.x)>=far.w||Math.abs(z-far.z)>=far.l)
}
take.cancel();back(far);cars.pop();clean()
const kinds=['moto','scooter',...Object.keys(BIKES).filter(k=>BIKES[k].family),...Object.keys(CARS).filter(kind=>!refusal({kind}))]
for(let i=0;i<200;i++){
  const kind=kinds[i%kinds.length],c=add(kind)
  assert.equal(traffic.board(...session.state().pos,-Math.PI/2),c)
  take.take(c,kind==='taxi');take.take(c)
  step(45);assert(take.active&&c.taking);assert.equal(cars.length,1)
  assert(!people.slice(-2).some(w=>w.entry))
  step(106)
  const s=session.state()
  assert.equal(s.ride.kind,kind);assert.equal(s.ride.fleet.colour,c.colour)
  assert.equal(s.ride.fleet.plate,c.plate);assert.equal(cars.length,0)
  if(RIDES.includes(kind)){
    const buf=encode({ride:kind,x:s.pos[0],z:s.pos[1],heading:s.heading,y:s.y})
    assert.equal(buf.byteLength,22);assert.equal(decode(buf).ride,kind)
  }
  const left=session.dismount()
  const parked=traffic.park(kind,...left.pos,left.heading,left.fleet.colour,left.fleet)
  assert.equal(parked.plate,c.plate);assert.equal(parked.colour,c.colour)
  take.take(parked);assert(!take.active);assert.equal(cars.length,0)
  assert.equal(session.dismount().kind,kind)
  step(440);clean()
}
assert(shouts>=200&&jobsStarted>0)
const thief=add('moto',{id:3})
take.take(thief);step(275)
assert.equal(pulls,1);assert.equal(session.state().ride,null)
take.reset();clean()
// A passenger door beside a wall. Neither occupant may be placed in the
// wall or recycled in sight of the player who stays to watch.
const bus=add('bus',{id:4})
const inside=index.inside
index.inside=(x,z,r)=>x-r<bus.x-bus.w-.98||inside(x,z,r)
world.combat.inView=()=>true
take.take(bus);step(149)
const cast=people.filter(w=>w.entry)
assert.equal(cast.length,2)
for(const w of cast)assert(!index.inside(...w.at,.25),'occupant in wall')
const stand=new Map()
for(let i=0;i<450;i++){
  const was=cast.map(w=>w.at.slice());step(1)
  for(const [j,w] of cast.entries()){
    const still=w.entry&&w.clip==='run'&&Math.hypot(w.at[0]-was[j][0],w.at[1]-was[j][1])<.01
    stand.set(w,still?(stand.get(w)??0)+1:0);assert(stand.get(w)<30,'runs on the spot')
  }
}
// Seen to the end, they go back to walking the streets. Unseen, their places are given away.
assert(cast.every(w=>w.live&&!w.entry&&w.walks),'vanished on screen or never let go')
for(const w of cast)w.live=w.walks=false
clean()
index.inside=inside;session.dismount()
for(let i=0;i<200;i++)traffic.park('taxi',i*8,0,0,0xababab)
assert(cars.length<=24&&cars.at(-1).x===199*8)
const missions=createMissions({data,index,places,graph:session.graph,save:{get:()=>({}),set(){}}})
const driver={pos:[-254,205],speed:0,vehicle:'taxi'}
missions.update(.1,driver)
assert(missions.start('taxi'));assert(!missions.request)
driver.vehicle=null;driver.boarding='taxi'
missions.update(2.2,driver);assert.equal(missions.state().id,'taxi')
driver.vehicle='taxi';driver.boarding=null
missions.update(.1,driver);assert.equal(missions.state().id,'taxi')
driver.vehicle='bus'
// Fifteen seconds to come back to the taxi before the fare is lost.
missions.update(1.6,driver);assert.equal(missions.state().id,'taxi')
driver.vehicle='taxi';missions.update(.1,driver)
driver.vehicle='bus'
missions.update(14.8,driver);assert.equal(missions.state().id,'taxi')
missions.update(.3,driver);assert.equal(missions.state(),null)
console.log('Passed',kinds.join(', '),'· 200 transfers, interruptions, taxi duty, protected people, reclamation and bounded parking')
