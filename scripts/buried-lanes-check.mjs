// Some mapped lanes run with their very centre through a wall. A two-wheeler may squeeze past a
// corner there, but never ride into the wall or stay in it.   node scripts/buried-lanes-check.mjs [--all]
import './ground.mjs'
import assert from 'node:assert/strict'
import {valley} from './load.mjs'
import {places} from '../src/places/index.js'
import {cityIndex} from '../src/spatial.js'
import {newSession} from '../src/session.js'

// The valley can have no buried lanes. Ride a straight test street into two
// walls: the first clips the centre by 10 cm, the second blocks it completely.
{
  const route=Array.from({length:51},(_,i)=>i)
  // The delivery route has a side street for its bonus stamp at node 26.
  const nodes=route.map(i=>[0,25-i])
  nodes.push([10,-1])
  const street={nodes,roads:[[2,'',1,route,true],[2,'',1,[26,51],true]],route,stops:[0,25,50],lengths:[25,25],
    bounds:[-64,-64,64,64],count:0,shapes:[],extras:()=>[]}
  const walls=[[[-.1,2],[2,2],[2,0],[-.1,0]],[[-2,-5],[2,-5],[2,-7],[-2,-7]]]
  const index=cityIndex(street,[{solids:walls}],false),rider=newSession(street,index)
  rider.mount('scooter',[0,8],0)
  let passed=false
  for(let i=0;i<360;i++){
    rider.step(1/60,null,{throttle:rider.state().speed<4?1:0})
    const [x,z]=rider.state().pos
    if(z< -1)passed=true
    assert(z>=-5,'rode through the blocking wall')
    assert(Math.abs(x)<.2,'left the lane instead of squeezing past the corner')
  }
  assert(passed,'could not squeeze past a shallow wall')
  assert(!index.inside(...rider.state().pos),'stuck inside the blocking wall')
}

const data=valley(),index=cityIndex(data,places),session=newSession(data,index),cost=session.state().field.cost
const deep=(x,z)=>{
  if(!index.inside(x,z))return 0
  const p=index.push(x,z,.001)
  return p?Math.hypot(p[0]-x,p[1]-z):9
}
const all=process.argv.includes('--all'),lanes=[]
for(let id=0;id<index.laneCount;id++){
  const {a,dx,dz,d2,from}=index.lane(id)
  if(!d2||!Number.isFinite(cost[from]))continue
  let worst=0
  for(let j=0,n=Math.ceil(Math.sqrt(d2)*4);j<=n;j++)worst=Math.max(worst,deep(a[0]+dx*j/n,a[1]+dz*j/n))
  if(worst>.02)lanes.push([id,worst])
}
let bad=0,stuck=0,through=0,far=0,rides=0
for(const [id,depth] of lanes)for(const back of [false,true]){
  const l=index.lane(id),d=Math.sqrt(l.d2),a=back?l.b:l.a,u=(back?-1:1)*l.dx/d,v=(back?-1:1)*l.dz/d,h=Math.atan2(u,-v)
  const start=[a[0]-1.2*u,a[1]-1.2*v]
  session.abandon();session.visit(start,h);session.mount('scooter',start,h)
  // Only from outside: nobody rides up to these walls from within them.
  const [x0,z0]=session.state().pos
  if(index.inside(...start,.38)||Math.hypot(x0-start[0],z0-start[1])>.3)continue
  rides++
  let worst=0,passed=false,s
  for(let i=0;i<60*8;i++){
    s=session.state()
    const x=s.pos[0]-a[0],z=s.pos[1]-a[1],turn=h-Math.atan2(z*u-x*v,2.7)
    if(x*u+z*v>=d-.08)passed=true
    worst=Math.max(worst,deep(...s.pos))
    session.step(1/60,null,{throttle:s.speed<4?1:0,steer:Math.max(-1,Math.min(1,3*Math.sin(turn-s.heading)))})
  }
  session.events.length=0
  const end=deep(...session.state().pos)
  far=Math.max(far,worst)
  if(passed)through++
  if(worst>.2)bad++
  if(end>.2)stuck++
  if(all||worst>.2)console.log(id,l.name||'-',l.a.map(n=>+n.toFixed(1)).join(),'centre',depth.toFixed(2),'rider',worst.toFixed(2),passed?'passed':'stopped')
}
console.log({lanes:lanes.length,over20cm:lanes.filter(l=>l[1]>.2).length,rides,through,bad,stuck,deepest:+far.toFixed(3)})
assert(lanes.length<8||rides>8);assert.equal(bad,0,'rode into a wall');assert.equal(stuck,0,'left inside a wall')
