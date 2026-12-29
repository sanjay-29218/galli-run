// Approach each obstruction from a range of bearings with both aircraft.
import assert from 'node:assert/strict'
import {airspace} from '../src/flight-space.js'
import {boardUp,flyStep,CRAFT} from '../src/flight.js'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {greenery} from '../src/greenery.js'
import {localWires} from '../src/streets.js'
import {places} from '../src/places/index.js'
import {Batch} from '../src/batch.js'
const bounds=[-500,-500,500,500],ground=()=>0
let flights=0
for(const kind of Object.keys(CRAFT))for(const target of ['pole','tree','cable','parked','jet']){
  const trees=target==='tree'?[[0,0,'pine',1,0,0]]:[]
  const a=airspace(()=>()=>trees,()=>target==='parked'?[{x:0,z:0,y:3,kind:'heli'}]:[],()=>target==='jet'?[{x:0,z:0,y:3,kind:'jet'}]:[])
  if(target==='pole')a.wire([0,0],[0,0],8,8,0)
  if(target==='cable')a.wire([-20,0],[20,0],7,7,.6)
  const world={bounds,ground,roof:ground,hit:a.hit}
  for(let i=0;i<64;i++){
    const h=(i+.33)*Math.PI*2/64,dx=Math.sin(h),dz=-Math.cos(h)
    const r=boardUp(kind,[-54*dx,-54*dz],4,h)
    Object.assign(r,{landed:false,v:48,vx:48*dx,vz:48*dz,rotor:1})
    let impact=0
    for(let k=0;k<100;k++){
      const s=flyStep(r,1/60,{throttle:1},world)
      impact=Math.max(impact,s.crash)
      assert(Math.hypot(...r.pos)>=CRAFT[kind].clearance,kind+' crossed '+target)
    }
    assert(impact>0,kind+' missed '+target)
    flights++
  }
}
console.log(flights,'approaches stopped')
const data=valley(),index=cityIndex(data,places),green=greenery(data,index)
for(const p of places){const b=new Batch();p.draw(b,false);index.shapeOf(b.data,10)}
const space=index.airspace=airspace(()=>green.source,()=>[],()=>[])
const world={bounds:data.bounds,ground:(x,z)=>index.raised(x,z)??0,roof:index.roof,hit:(...a)=>index.hit(...a)??space.hit(...a)}
for(const [x,z,h] of [[-180,256,.4],[680,650,2.3],[4955,505,4.2],[4935,555,1.956]]){
  const kind=x===4935?'plane':'heli'
  for(let i=Math.floor(x/64)-1;i<=Math.floor(x/64)+3;i++)for(let j=Math.floor(z/64)-1;j<=Math.floor(z/64)+2;j++){
    localWires(new Batch(),index.lanesIn(i,j),index,data,true,false)
  }
  const r=boardUp(kind,[x,z],index.level(x,z),h)
  for(let j=0;j<720;j++)flyStep(r,1/60,{throttle:kind==='plane'?1:0,climb:1},world)
  console.log(kind,[x,z],r.pos,r.y)
  assert(r.y>30,'takeoff failed')
}
// Approach the tops of four authored monuments from every compass point.
// Only start clear of other geometry. No part of the swept footprint may
// enter the solid, even when the plane loses speed and starts to stall.
let runs=0
for(const place of places.filter(p=>/^(Swayambhunath|Boudhanath|Pashupatinath|Dharahara)$/.test(p.name))){
  const [x,z]=place.at,y=index.roof(x,z)-6
  const initial=runs
  for(const kind of Object.keys(CRAFT))for(let i=0;i<48;i++){
    const h=i*Math.PI/24,r=boardUp(kind,[x-Math.sin(h)*68,z+Math.cos(h)*68],y,h)
    const rad=CRAFT[kind].clearance
    if(world.hit(...r.pos,y,rad)!=null)continue
    Object.assign(r,{landed:false,v:50,vx:50*Math.sin(h),vz:-50*Math.cos(h),rotor:1})
    for(let k=0;k<115;k++){
      flyStep(r,1/60,{throttle:1},world)
      assert.equal(index.hit(...r.pos,r.y,rad),null,place.name+' penetration at '+r.pos)
      assert(r.y>=(index.roof(...r.pos)??0)-.05)
    }
    runs++
  }
  console.log(place.name,runs-initial,'flights')
  assert(runs>initial)
}
