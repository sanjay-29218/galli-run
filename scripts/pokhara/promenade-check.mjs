// sh scripts/pokhara/run scripts/pokhara/promenade-check.mjs
// The ordinary free-lanes check only covers motor streets. Walk this section
// with the real footpath, shoreline, streamed plants and baked collisions.
import assert from 'node:assert/strict'
import {data,index,rise} from './real.mjs'
import {newSession} from '../../src/session.js'
import {footpath,length} from '../../src/navigation.js'
import {greenery} from '../../src/greenery.js'
import {TILE} from '../../src/valley.js'
import {streetObstacles} from '../../src/streets.js'
import {Batch} from '../../src/batch.js'
import {treeModels} from '../../src/trees.js'
import {spots} from '../../data/pokhara/life-spots.js'
import {path,promenade} from '../../src/pokhara/life/places.js'
import {patrol,track,walkSide,share} from '../../src/pokhara/life/rules.js'
import {walkAt,shoreAt,lakesideCafes,lakesideSunset} from '../../src/pokhara/places/lakeside.js'
import {swingFrame,seats,sitDown,stepOff,swing,ROPE,SOLE} from '../../src/pokhara/swings.js'

const line=data.roads.find(([,name,,ids])=>name==='Fewa Lakeside Foot Path'&&ids.length===21)
assert.deepEqual(path.slice(2),line[3].map(i=>data.nodes[i]))
const s=newSession(data,index),green=greenery(data,index)
s.obstacles=(x,z)=>streetObstacles(x,z,green.near(x,z))
const dry=(x,z)=>!index.wet(x,z)&&!index.inside(x,z,.4)&&s.free(x,z)
const reach=([u,v],r=.42)=>{
  const at=[walkAt(v),v],far=p=>Math.hypot(p[0]-u,p[1]-v)
  assert.ok(footpath(at,dry,p=>far(p)<r,far,5000,.25),'no dry approach to '+[u,v])
}
for(let i=0;i<=1000;i++){
  const z=-206+i/5,x=walkAt(z)
  for(const dx of [-.76,0,.76])assert.ok(dry(x+dx,z),'footpath obstructed at '+[x+dx,z])
}
// The grassy bank must end at the playable lake. A raised gangplank can
// deliberately make a piece of the lake walkable.
for(let i=0;i<=2000;i++){
  const z=-206+i/10,x=shoreAt(z)
  if(index.raised(x-.02,z)>.3)continue
  assert(index.wet(x-.02,z)&&!index.wet(x+.02,z),'waterline mismatch at '+[x,z])
}
// Include both short walks. Rebuilding a track changes how the turns are
// sampled, even when its points also appear in the longer route.
const sides=Array.from({length:24},(_,i)=>walkSide(i))
for(const line of [promenade,...[-6,-74].map(end=>promenade.filter(([,z])=>z>=-206&&z<=end))]){
  const walk=track(line)
  for(const side of [Math.min(...sides),Math.max(...sides)])for(let d=0;d<2*walk.length;d+=.2){
    const [x,z]=patrol(walk,d,side)
    if(z< -206||z> -6)continue
    const offset=Math.abs(x-walkAt(z))
    assert(offset>=.65&&offset+.25<1.19&&dry(x,z),'walker clearance at '+[x,z])
  }
}
assert(share('walkers',19,{rain:0})>share('walkers',12,{rain:0}))
assert.equal(share('diners',12,{rain:0}),0)
assert.equal(share('diners',19,{rain:0}),1)
assert.equal(share('diners',23,{rain:0}),0)
assert.equal(lakesideCafes.supper.length,14)
for(const [i,[x,z]] of lakesideCafes.supper.entries()){
  assert(dry(x,z)&&Math.abs(x-walkAt(z))>1.6,'evening guest at '+[x,z])
  for(const {x:u,z:v} of lakesideCafes.visitors)assert(Math.hypot(x-u,z-v)>.65)
  for(const [u,v] of lakesideCafes.supper.slice(0,i))assert(Math.hypot(x-u,z-v)>.65)
}
// The fire near Love Garden used to put three guests against the rail.
for(const [x,z] of spots.fires)if(z>=-206&&z<=-6){
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16,u=x+2.15*Math.sin(a),v=z+2.15*Math.cos(a)
    assert(dry(u,v)&&index.level(u,v)<.1,'campfire circle at '+[u,v])
  }
}
// Check what the planter actually streams, including street trees that
// might otherwise reappear between the willows.
let willows=0
for(let j=Math.floor(-206/TILE);j<=Math.floor(-6/TILE);j++){
  for(let i=Math.floor(shoreAt(-206)/TILE);i<=Math.floor((walkAt(-6)+15)/TILE);i++){
    for(const [x,z,kind] of green.source(i,j)){
      if(z< -206||z> -6||x<shoreAt(z)||x>walkAt(z)+15)continue
      assert.notEqual(kind,'jacaranda','purple tree by the walk at '+[x,z])
      if(kind==='willow')willows++
    }
  }
}
assert.equal(willows,27,'missing willow in the streamed row')
// Bound both crown meshes, allowing the bend, spread and gust in trees.js.
// A passing trunk test alone cannot detect a low curtain in the player's face.
const willow=treeModels().find(t=>t.name==='willow')
for(const [model,limit] of [[willow.full,504],[willow.light,102]]){
  assert(model.faces.length*2<=limit,'willow spills into a larger draw bucket')
  for(const p of [lakesideCafes,lakesideSunset])for(const [x,z,k,s,,a] of p.trees){
    if(k!=='willow')continue
    const C=Math.cos(a),S=Math.sin(a)
    for(const face of model.faces){
      if(face.every(([,h,,w])=>s*(h-.58-.9*w)>2.24))continue
      for(const [u,h,v,w] of face){
        const U=C*u+S*v,V=C*v-S*u
        const dx=s*(U+.06*Math.abs(U)+.019*h+.5*C+.105+4.7*w)
        const dz=s*(V-.35*C),dr=s*(.06*Math.abs(V)+.015*h+.17+2.5*w)
        const clear=Math.min(walkAt(z+dz+dr),walkAt(z+dz-dr))-x-dx
        assert(clear>=1.19,'low willow over paving at '+z)
      }
    }
  }
}
// Cross the join and the bends without moving the player between frames.
for(const direction of [-1,1]){
  const z=direction<0?-6:-206
  s.visit([walkAt(z),z],direction<0?0:Math.PI)
  let done=false
  for(let i=0;i<5400;i++){
    const {pos:[x,z],water}=s.state(),a=walkAt(z+.45*direction)-x,d=Math.hypot(a,.45)
    assert(!water&&Math.abs(x-walkAt(z))<.29,'left walkway at '+[x,z])
    if(direction<0?z<=-205.96:z>=-6.04){done=true;break}
    s.step(1/60,[a/d,.45*direction/d,3])
  }
  assert(done,'failed to walk the whole section')
}
let boats=0
for(const p of [lakesideCafes,lakesideSunset]){
  for(const [x,z,kind] of p.trees){
    assert.notEqual(kind,'jacaranda')
    assert(x>shoreAt(z)&&!index.wet(x,z)&&Math.abs(x-walkAt(z))>1.5,'tree at '+[x,z])
  }
  for(const poly of p.solids)for(const [x,z] of poly)assert(x>shoreAt(z)&&!index.wet(x,z),'solid in water at '+[x,z])
  for(const {x,z} of p.visitors)assert(x>shoreAt(z)&&!index.wet(x,z)&&Math.abs(x-walkAt(z))>1.47,'visitor at '+[x,z])
  // Check the immersed hull vertices and use the dry mooring posts as goals.
  const b=new Batch(),posts=[]
  p.sections[2].draw(b,true)
  const v=b.data.buffer
  for(let i=0;i<b.data.length;i+=10){
    const x=v[i],y=v[i+1],z=v[i+2]
    // A leaning post's foot extends 4 mm into the soil. Hull boards sit 3–10 cm below water.
    if(y<-.01)assert(index.wet(x,z),'grounded hull at '+[x,z])
    if(y<.01&&x>shoreAt(z)+.22&&!posts.some(a=>Math.abs(z-a)<.15))posts.push(z)
  }
  for(const z of posts)reach([shoreAt(z)+.85,z],.6)
  boats+=posts.length
}
assert.equal(boats,30,'missing moorings')
// Also exercise the step up from the dirt onto the ramp or loose planks.
// A dry navigation grid alone doesn't guarantee the character can climb it.
for(const [u,v] of [[-1273.75,-56],[shoreAt(-89.9)-2.55,-89.9]]){
  reach([u,v])
  s.visit([walkAt(v),v],-Math.PI/2)
  for(let i=0;i<600&&s.state().pos[0]>u;i++){
    s.step(1/60,[-1,0,2.6])
    assert(!s.state().water,'swam on the way to '+[u,v])
  }
  assert(length(s.state().pos,[u,v])<.08&&Math.abs(s.state().y-.34)<.01,'no support at '+[u,v])
}
// There is only a coping and a sloping apron between the deck and the lake.
for(let i=0;i<=96;i++){
  const z=-60.8+i*.1,x=shoreAt(z)
  assert.equal(lakesideSunset.floor(x+.36,z),.34,'short lookout at '+z)
  assert.equal(lakesideSunset.floor(x-.02,z),null,'lookout in the water at '+z)
}
reach([-1273.4,-62.09])
for(const [i,x] of [-1273.4,-1271,-1268.7].entries()){
  assert(Math.abs(index.level(x,-62.09)-.34*(i+1)/3)<.005,'landing step at '+x)
}
for(const seat of seats){
  reach(seat.at)
  const r=sitDown(seat)
  let max=0
  for(let i=0;i<1500;i++){
    swing(r,1/60,{pull:1})
    s.step(1/60,null,{excursion:r})
    assert(dry(...r.pos)&&!s.state().water)
    assert(Math.abs(Math.hypot(length(r.pos,seat.at),rise(...swingFrame.at)+seat.high-r.y-SOLE)-ROPE)<1e-6)
    max=Math.max(max,Math.abs(r.a))
  }
  assert(max>.5&&max<.71)
  r.leaving=true
  for(let i=0;i<120;i++)swing(r,1/60,{pull:1})
  assert(Math.abs(r.a)<.055&&Math.abs(r.w)<.23)
  assert(dry(...stepOff(r)))
  s.visit(stepOff(r),r.heading)
  assert(!s.state().excursion&&!s.state().water)
}
console.log('Phewa • route, shoreline, willow clearance, evening groups, lookout steps, '+boats+' mooring samples, both swings')
