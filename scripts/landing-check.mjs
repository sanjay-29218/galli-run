// Repeat the same descents across the valley. At a roof edge, refusing an
// unsafe exit is fine. Putting the pilot down inside the house is not.
import {lake} from './ground.mjs'
import assert from 'node:assert/strict'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {newSession} from '../src/session.js'
import {Batch} from '../src/batch.js'
import {airView,bank,roofStep} from '../src/flight.js'
const data=valley(),index=cityIndex(data,places)
for(const p of places){const b=new Batch();p.draw(b,false);index.shapeOf(b.data,10)}
const s=newSession(data,index)
let seed=Number(process.argv[2]??1203)
const counts={seed,ditched:0,road:0,roof:0,edge:0,blocked:0}
for(let i=0;i<1200;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  let [x,z]=data.nodes[seed%data.nodes.length]
  // Pokhara's one wide water has no streets on it: go out on the lake now and then.
  if(lake&&i%40===0)[x,z]=[-2300+seed%1100,-600+(seed>>>12)%700]
  const at=[x+i%41-20,z+i%29-14]
  s.mount('heli',at,0,80)
  for(let j=0;j<700;j++)s.step(1/60,null,{climb:-1})
  const r=s.state().ride
  if(r.ditched){
    assert(!s.leavable()&&!r.landed&&index.wet(...r.pos))
    const q=bank(index,s,r.pos)
    assert(q&&!index.wet(...q)&&s.free(...q))
    counts.ditched++
  }else if(!r.landed)counts.blocked++
  else if(r.y>index.level(...r.pos)+.4){
    for(let k=0;k<16;k++){
      const [u,h,v]=airView(index,r,r.pos,r.y,Math.cos(k),Math.sin(k),12,3)
      assert(Math.hypot(u-r.pos[0],v-r.pos[1],h-r.y)>=10)
      assert(h>(index.roof(u,v)??0))
    }
    const left=s.dismount()
    if(!left){counts.edge++;assert(s.state().ride)}
    else{
      for(let j=0;j<75;j++)s.step(1/60,[1,0,7])
      const p=s.state()
      assert(p.onRoof&&roofStep(index,...p.pos,left.y)&&Math.abs(p.y-left.y)<.2)
      counts.roof++
    }
  }else{
    if(index.wet(...r.pos)){
      const q=index.nearest(...r.pos)
      assert(r.y>.3||q&&q.d<q.lane.w/2-.1,'resting on water at '+r.pos)
    }
    counts.road++
  }
  s.abandon()
}
console.log(counts)
assert(counts.roof&&counts.road&&counts.ditched)
for(const kind of ['plane','heli']){
  s.mount(kind,lake?[-1800,-100]:[5497.54,-619.48],0,4)
  for(let i=0;i<240;i++)s.step(1/60,null,{climb:-1})
  const r=s.state().ride
  assert(r.ditched&&!r.landed&&!s.dismount(),kind+' resting on water')
  s.abandon()
}
