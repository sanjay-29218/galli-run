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
import {overlap} from '../../src/houses-passages.js'
import {treeModels} from '../../src/trees.js'
import {spots} from '../../data/pokhara/life-spots.js'
import {path,promenade,passengers,watchers,pilgrims} from '../../src/pokhara/life/places.js'
import {patrol,track,walkSide,share,lane} from '../../src/pokhara/life/rules.js'
import {walkAt,shoreAt,lakesideCafes,lakesideSunset,lakesidePasture,lakesideFishers} from '../../src/pokhara/places/lakeside.js'
import {dock,berths} from '../../src/pokhara/places/dock.js'
import {docks,boardBoat,row,ashore} from '../../src/pokhara/activities.js'
import {tripWorld} from '../../src/pokhara/trip-world.js'
import {bankLevel} from '../../src/pokhara/places/walk.js'
import {swingFrame,seats,sitDown,stepOff,swing,ROPE,SOLE} from '../../src/pokhara/swings.js'

const line=data.roads.find(([,name,,ids])=>name==='Fewa Lakeside Foot Path'&&ids.length===21)
assert.deepEqual(path.slice(2),line[3].map(i=>data.nodes[i]))
const last=path.at(-1),end=last[1],sections=[lakesideCafes,lakesideSunset,lakesidePasture,lakesideFishers]
const landing=data.roads.find(([,,,ids])=>ids.length===2&&ids[0]===line[3].at(-1)&&data.nodes[ids[1]][0]<last[0])
const pier=data.nodes[landing[3][1]]
assert.deepEqual(pier,[-1302.34,183.83],'end of mapped walk to ferry')
const s=newSession(data,index),green=greenery(data,index)
s.obstacles=(x,z)=>streetObstacles(x,z,green.near(x,z))
const dry=(x,z)=>!index.wet(x,z)&&!index.inside(x,z,.4)&&s.free(x,z)
const reach=([u,v],r=.42,at=[walkAt(v),v])=>{
  const far=p=>Math.hypot(p[0]-u,p[1]-v)
  assert.ok(footpath(at,dry,p=>far(p)<r,far,5000,.25),'no dry approach to '+[u,v])
}
for(let i=0;i<=Math.ceil((end+206)*10);i++){
  const z=Math.min(end,-206+i/10),x=walkAt(z)
  for(const dx of [-.76,0,.76])assert.ok(dry(x+dx,z),'footpath obstructed at '+[x+dx,z])
}
// The grassy bank must end at the playable lake. A raised gangplank can
// deliberately make a piece of the lake walkable.
for(let i=0;i<3650;i++){
  const z=-206+i/10,x=shoreAt(z)
  if(index.raised(x-.02,z)>.3)continue
  assert(index.wet(x-.02,z)&&!index.wet(x+.02,z),'waterline mismatch at '+[x,z])
}
// Feet and bank must use the same low crest and mild slope, including
// the turn by the football field. Bypass the flat deck and gangplank.
for(const z of [-187,-124,-104,-71,-27,17,47,85,141]){
  const x=shoreAt(z),h=d=>index.level(x+d,z)
  assert(h(1.3)>.21&&h(1.3)<.43&&h(.05)<.1&&h(3.58)<.08,'bank shape at '+z)
  for(let i=0;i<36;i++){
    const d=.05+i*.1
    assert(Math.abs(h(d)-bankLevel(d,z))<.001&&Math.abs(h(d)-h(d+.04))<.018,'bank surface at '+[x+d,z])
  }
}
// Include the three short walks. Rebuilding a track changes how the turns are
// sampled, even when its points also appear in the longer route.
const sides=Array.from({length:24},(_,i)=>walkSide(i))
for(const line of [promenade,promenade.filter(([,z])=>z>=-6),...[-6,-74].map(end=>promenade.filter(([,z])=>z>=-206&&z<=end))]){
  const walk=track(line)
  for(const side of [Math.min(...sides),Math.max(...sides)])for(let d=0;d<2*walk.length;d+=.2){
    const [x,z]=patrol(walk,d,side)
    if(z< -206||z>end)continue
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
for(const [x,z] of spots.fires)if(z>=-206&&z<159){
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16,u=x+2.15*Math.sin(a),v=z+2.15*Math.cos(a)
    assert(dry(u,v)&&index.level(u,v)<.1,'campfire circle at '+[u,v])
  }
}
// Check what the planter actually streams, including street trees that
// might otherwise reappear between the willows.
let willows=0
for(let j=Math.floor(-206/TILE);j<=Math.floor(159/TILE);j++){
  for(let i=Math.floor(shoreAt(-206)/TILE);i<=Math.floor((walkAt(-6)+15)/TILE);i++){
    for(const [x,z,kind] of green.source(i,j)){
      if(z< -206||z>=159||x<shoreAt(z)||x>walkAt(z)+15)continue
      assert.notEqual(kind,'jacaranda','purple tree by the walk at '+[x,z])
      if(kind==='willow')willows++
    }
  }
}
assert.equal(willows,45,'missing willow in the streamed row')
// Bound both crown meshes, allowing the bend, spread and gust in trees.js.
// A passing trunk test alone cannot detect a low curtain in the player's face.
const willow=treeModels().find(t=>t.name==='willow')
for(const [model,limit] of [[willow.full,504],[willow.light,102]]){
  assert(model.faces.length*2<=limit,'willow spills into a larger draw bucket')
  for(const p of sections)for(const [x,z,k,s,,a] of p.trees){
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
  const z=direction<0?end:-206
  s.visit([walkAt(z),z],direction<0?0:Math.PI)
  let done=false
  for(let i=0;i<9700;i++){
    const {pos:[x,z],water}=s.state(),a=walkAt(z+.45*direction)-x,d=Math.hypot(a,.45)
    assert(!water&&Math.abs(x-walkAt(z))<.29,'left walkway at '+[x,z])
    if(direction<0?z<=-205.96:z>=end-.04){done=true;break}
    s.step(1/60,[a/d,.45*direction/d,3])
  }
  assert(done,'failed to walk the whole section')
}
let boats=0
for(const p of sections){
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
assert.equal(boats,71,'missing moorings')
// At the end of the mapped lane, walk down the two treads to the boat.
const route=track([last,pier])
for(const side of [-.76,0,.76])for(let d=0;d<route.length;d+=.08){
  const [x,z]=route.at(d,side)
  assert(dry(x,z),'blocked ferry approach at '+[x,z])
}
for(const [a,b] of [[last,pier],[pier,last]]){
  const d=length(a,b),u=(b[0]-a[0])/d,v=(b[1]-a[1])/d
  s.visit(a,Math.atan2(u,-v))
  for(let i=0;i<825&&length(s.state().pos,b)>.05;i++){
    assert(!s.state().water,'wet on the crossing to '+b)
    s.step(1/60,[u,v,3])
  }
  assert(length(s.state().pos,b)<.06,'cannot walk to '+b+' from '+a)
}
const back=track(pilgrims)
for(const side of [-.35,0,.35]){
  let h=index.level(...back.at(0,side))
  for(let d=0;d<back.length;d+=.05){
    const [x,z]=back.at(d,side),y=index.level(x,z)
    assert(dry(x,z)&&Math.abs(y-h)<=.25,'pilgrim at '+[x,z])
    h=y
  }
}
for(const [x,z] of [...dock.trees,...dock.visitors.map(a=>[a.x,a.z]),...passengers,...watchers]){
  assert(!index.wet(x,z),'person or tree in the water at '+[x,z])
}
// Seats deliberately share the bench's footprint. Other visitors need
// standing room, including beside the rack and the boat under repair.
const guests=[...sections,dock].flatMap(p=>p.visitors)
for(const [i,{x,z,seat,level}] of guests.entries()){
  if(!seat)assert(s.free(x,z)&&!index.inside(x,z,.16),'guest on an obstacle at '+[x,z])
  if(level!=null)assert(Math.abs(index.level(x,z)-level)<.08,'guest above or below ground at '+[x,z])
  for(const {x:u,z:v} of guests.slice(0,i))assert(Math.hypot(x-u,z-v)>.51,'guests too close at '+[x,z])
}
const crowd=[...passengers,...watchers]
for(const [i,[x,z]] of crowd.entries()){
  assert(dry(x,z),'waiting on an obstacle at '+[x,z])
  for(const {x:u,z:v} of dock.visitors)assert(Math.hypot(x-u,z-v)>.65,'overlapping guest at '+[x,z])
  for(const [u,v] of crowd.slice(0,i))assert(Math.hypot(x-u,z-v)>.65,'overlapping group at '+[x,z])
}
for(const [x,z] of [docks[0].ashore,[-1290,162],[-1290,205],[-1290.5,185.4],[-1278,183.2],[-1294,188.57]]){
  assert(dry(x,z),'blocked trip or job at '+[x,z])
}
assert(index.wet(...docks[0].water)&&!index.inside(...docks[0].water,.8),'rowing start')
const water=tripWorld(data,index)
assert.equal(berths.length,47,'missing craft at the ghat')
for(const [i,poly] of berths.entries()){
  for(const p of poly)assert(water.water(...p),'stranded bow at '+p)
  for(let j=0;j<i;j++)assert(!overlap(poly,berths[j]),'boats touching in berths '+[i,j])
}
// Check the drawn boats as well as their colliders. The first four groups
// are the moorings, from the fan to the pedal boats and sailing dinghies.
for(const group of dock.sections.slice(1,5))for(const near of [true,false]){
  const b=new Batch(),v=b.data
  group.draw(b,near)
  let immersed=0
  for(let j=0;j<v.length;j+=10){
    const x=v.buffer[j],y=v.buffer[j+1],z=v.buffer[j+2]
    if(y>.03)continue
    assert(water.water(x,z),'grounded boat at the ghat '+[x,z])
    immersed++
  }
  assert(immersed>0,'missing hulls at '+group.at)
}
// Sweep the scheduled ferry past its berth and through the static fleet.
const ferry=track(lane,{closed:true,soft:true})
for(let d=0;d<ferry.length;d+=.12){
  const [x,z,h]=ferry.at(d),s=Math.sin(h),c=Math.cos(h)
  for(const u of [-.66,.66])for(const v of [-3,0,3]){
    const p=x+u*c+v*s,q=z+u*s-v*c
    assert(water.water(p,q)&&!water.blocked(p,q),'ferry fouls a mooring at '+[p,q])
  }
}
// Turn in place at the launch. Then row both directions without steering
// and make sure a player who holds the paddle can still step off.
const turn=boardBoat(),heading=turn.heading
for(let j=0;j<200;j++)row(turn,.05,{steer:1},water)
assert(turn.heading-heading>2*Math.PI,'cannot turn at launch')
for(const i of [0,1]){
  const r=boardBoat(.09,i),to=docks[1-i]
  for(let j=0;j<1300&&length(r.pos,to.water)>3;j++)row(r,.05,{pull:1},water)
  row(r,2,{brake:true},water)
  assert.deepEqual(ashore(r,water),to.ashore,'cannot disembark at '+to.name)
}
for(const [p,q] of [[[-1302,168],[-1327.6,168]],[[-1302.42,198.6],[-1321.2,198.6]]]){
  for(let i=0;i<=100;i++)assert(dry(p[0]+(q[0]-p[0])*i/100,p[1]),'blocked jetty '+q)
}
for(const [u,v] of [[-1301,168],[-1302.42,196],[-1294,188.57],[-1290,162],[-1290,205]])reach([u,v],.45,docks[0].ashore)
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
console.log('Phewa • walk to Barahi Ghat and back, bank, willow clearance, ferry, pilgrims, evening groups, lookout, '+boats+' mooring samples, both swings')
