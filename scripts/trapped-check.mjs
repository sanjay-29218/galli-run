// A walker who ends up inside a solid thing (thrown onto the parked bike, stepping out of
// a cart) can walk out in every direction, and cannot walk into it from outside.
import {lake} from './ground.mjs'
import assert from 'node:assert/strict'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {network} from '../src/navigation.js'
import {within} from '../src/survey.js'
import {newSession} from '../src/session.js'
const data=valley(),index=cityIndex(data),s=newSession(data,index,network(data.nodes,data.roads,within(data)))
// The closest point of a box of 2.2 by .8 m, the way traffic.js and props.js report it.
const box=(cx,cz,l,w)=>{
  const at=(x,z)=>[Math.max(cx-w,Math.min(cx+w,x)),Math.max(cz-l,Math.min(cz+l,z)),.01]
  s.obstacles=(x,z)=>{const p=at(x,z);return Math.hypot(x-p[0],z-p[1])<1?[p]:[]}
  return (x,z)=>{const p=at(x,z);return Math.hypot(x-p[0],z-p[1])}
}
let out=0,into=0
for(let i=0;i<16;i++){
  const a=i/16*Math.PI*2,go=[Math.sin(a),-Math.cos(a)]
  s.reset();const p=s.state().pos
  const gap=box(p[0],p[1],1.1,.4)
  for(let t=0;t<2;t+=1/60)s.step(1/60,go)
  if(gap(...s.state().pos)>.2)out++
  // Turn round and walk back at it.
  for(let t=0;t<2;t+=1/60){s.step(1/60,[-go[0],-go[1]]);if(gap(...s.state().pos)<.05){into++;break}}
}
console.log('walked out',out,'of 16, walked in again',into)
assert.equal(out,16);assert.equal(into,0)

// A cart that streams in over a wheel reports different closest points
// on each query. Grace applies to that cart alone, until the last wheel
// clears it. Turn back afterwards and verify that the cart stops the ride.
for(const kind of ['scooter','taxi']){
  s.abandon();s.reset()
  const [x,z]=lake?[749,1367]:[4910,790],cart={}
  s.obstacles=(u,v)=>{
    const a=Math.max(x-.6,Math.min(x+.6,u)),b=Math.max(z-1.2,Math.min(z+1.2,v))
    return Math.hypot(a-u,b-v)<1?[Object.assign([a,b,.08],{prop:cart})]:[]
  }
  assert.equal(s.standingSpot([x,z],.5),null)
  const spot=s.standingSpot([x,z])
  assert(spot&&s.free(...spot)&&Math.hypot(spot[0]-x,spot[1]-z)<=1.25+1e-6,JSON.stringify(spot))
  s.mount(kind,[x,z],0)
  assert.deepEqual(s.state().pos,[x,z])
  for(let i=0;i<120;i++)s.step(1/60,null,{throttle:1})
  assert(s.state().pos[1]<z-3,kind+' stuck in cart')
  for(let i=0;i<600;i++){
    s.step(1/60,null,{throttle:-1})
    assert(s.state().pos[1]<z-1.2,kind+' reversed through cart')
  }
}
