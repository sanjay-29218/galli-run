import assert from 'node:assert/strict'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {newSession} from '../src/session.js'
import {health} from '../src/health.js'
import {bank} from '../src/flight.js'
import {margin} from '../src/survey.js'
import {swimPace} from '../src/swim.js'
import {depthAt} from '../src/water-depth.js'
const data=valley(),index=cityIndex(data,places),s=newSession(data,index)
const step=(frames,dir,input)=>{while(frames--)s.step(1/60,dir,input);return s.state()}
assert(depthAt('river',1)<.4&&depthAt('river',5)<.95&&depthAt('river',8)>1.5)
assert(depthAt('pond',1)<.6&&depthAt('pond',4)>1.6)
assert.equal(depthAt('lake',80),14)
assert(swimPace(4,{depth:.95})<swimPace(4,{depth:.25}))
for(const [name,x,z,dx,dz] of [['Rani',655,-267,0,1],['Bagmati',3940,-474,.8,.6],['Kamal',1577,-579,0,1]]){
  s.visit([x,z]);s.events.length=0
  assert(!s.state().water)
  let wade=false,w
  for(let j=0;j<420;j++){
    w=step(1,[dx,dz,4.2]).water
    if(w?.action==='wade')wade=true
    if(w?.depth>1.6)break
  }
  assert(wade&&w?.swimming&&w.depth>1.6,name)
  assert(s.events.some(([a])=>a==='splash'))
  assert.equal(step(35).water.action,'tread')
  assert(s.jump());assert(step(60).water.under);assert(!s.ashore())
  assert(s.jump());assert(!step(60).water.under)
  for(let j=0;j<420&&s.state().water;j++)step(1,[-dx,-dz,4.2])
  assert(!s.state().water&&s.state().wet>0,name+' walk out')
  assert.equal(step(1500).wet,0)
}
// Run and jump off the Rani Pokhari bridge and back over the low
// retaining wall at Siddha Pokhari. A soft water landing never emits land.
for(const [x,z,dz] of [[583,-201.26,-1],[11002,3815,-1]]){
  s.visit([x,z]);s.events.length=0
  step(12,[0,dz,7]);assert(s.jump())
  const wet=step(195,[0,dz,7])
  assert(wet.water?.swimming,JSON.stringify([wet.pos,wet.y]))
  assert(s.events.some(([a,n])=>a==='splash'&&n>.5)&&!s.events.some(([a])=>a==='land'))
  if(x===11002){
    let pulled=false
    for(let k=0;k<400;k++)if(step(1,[0,1,7]).pull)pulled=true
    assert(pulled&&s.state().pos[1]>3814,'climb the retaining wall')
  }
}
s.visit([655,-230])
assert.equal(step(50,[0,1,4.2]).water.action,'swim')
assert.equal(step(50,[0,1,7]).water.action,'crawl')
step(30)
assert(s.jump());assert(step(10*60).breath<.5)
assert(s.jump());assert.equal(step(5*60).breath,1)
assert(s.jump());s.events.length=0
const life=health()
for(let j=0;j<26*60&&!life.down;j++){
  const q=step(1)
  for(const [a,n] of s.events.splice(0))if(a==='drown'){
    assert.equal(q.breath,0);life.hurt(n)
  }
  if(j<18*60)assert.equal(life.hp,100)
  life.tick(1/60)
}
assert(life.down&&life.hp===0);assert(life.tick(4))
assert(s.jump());step(140);assert(s.ashore()&&!s.state().water)
s.mount('taxi',[1577,-580],Math.PI)
s.state().ride.v=12
let slowing=false
for(let i=0;i<240&&s.state().ride;i++){
  const {ride}=step(1,null,{throttle:1})
  if(ride?.flooding&&ride.v<12)slowing=true
}
assert(slowing&&!s.state().ride&&s.state().water,'taxi should flood and release driver')
// A slow touch of the bank never costs a vehicle: it stops there like at a kerb.
for(const kind of ['taxi','moto']){
  s.mount(kind,[1577,-580],Math.PI)
  for(let i=0;i<420;i++){const {ride}=s.state();ride.v=Math.min(ride.v,6);step(1,null,{throttle:1})}
  assert(s.state().ride&&!s.state().ride.wading&&!index.wet(...s.state().pos),kind+' lost at the bank')
}
// Thin streams are forded: slower, wet, but still riding and out again on the far side.
{
  let tried=0,over=0
  for(const [kind,r] of data.shapes){
    if(kind!==1||r.length!==8||tried>=40)continue
    const mid=[0,1].map(k=>(r[k]+r[k+2]+r[k+4]+r[k+6])/40),w=index.column(...mid)
    if(!w||w.depth>.36||w.surface-w.depth<-.4||margin(data,...mid)<60)continue
    // Across the stream: along the shorter pair of edges.
    const e=[[r[2]-r[0],r[3]-r[1]],[r[4]-r[2],r[5]-r[3]]].sort((p,q)=>Math.hypot(...p)-Math.hypot(...q))[0]
    const h=Math.atan2(e[0],-e[1]),from=[mid[0]-Math.sin(h)*9,mid[1]+Math.cos(h)*9]
    let clear=true
    for(let d=0;d<=18;d+=.5)if(index.inside(from[0]+Math.sin(h)*d,from[1]-Math.cos(h)*d,.7)||index.raised(from[0]+Math.sin(h)*d,from[1]-Math.cos(h)*d))clear=false
    if(!clear||index.wet(...from))continue
    s.mount('moto',from,h);if(Math.hypot(s.state().pos[0]-from[0],s.state().pos[1]-from[1])>.2)continue
    tried++;s.state().ride.v=11
    let wet=false
    for(let i=0;i<110&&s.state().ride;i++){step(1,null,{throttle:1});wet||=!!s.state().ride?.wading}
    if(wet&&s.state().ride&&!s.state().ride.wading)over++
  }
  console.log('Thin streams forded on a bike:',over,'of',tried)
  assert(tried>=8&&over>=tried*.8)
}
for(const kind of ['heli','plane']){
  s.mount(kind,[655,-230],0,1)
  const {ride}=step(180,null,{climb:-1})
  assert(ride.ditched&&!ride.landed,kind)
  step(60,null,{climb:1,throttle:1});assert(ride.ditched)
  s.flooded();assert(!s.state().ride&&s.state().water)
}
console.log('Wading, strokes, dive and recovery, drowning, three walk-outs and flooded vehicles passed')

// Visit every polygon, including the ribbon quads. Clip horizontal slices to
// the actual boundary so even a sub-grid drain gets an interior probe. Check
// the same dry exit as T from each sample independently of its neighbours.
let rings=0,open=0,points=0,blocked=0,clipped=0,deck=0
for(const [kind,r] of data.shapes){
  if(kind!==1)continue
  rings++
  let lo=Infinity,hi=-Infinity,count=0,inside=false,wet=false
  for(let j=1;j<r.length;j+=2){lo=Math.min(lo,r[j]);hi=Math.max(hi,r[j])}
  // Repeat at 25 cm if the first pass hit only a bridge, walls or the
  // boundary. Most ribbon quads are only a few metres across.
  function sample(spacing){
    const rows=Math.max(1,Math.ceil((hi-lo)/spacing))
    for(let row=0;row<rows;row++){
      const z=lo+(hi-lo)*(row+.5)/rows,cuts=[]
      for(let a=0,b=r.length-2;a<r.length;b=a,a+=2){
        if((r[a+1]>z)===(r[b+1]>z))continue
        cuts.push(r[a]+(r[b]-r[a])*(z-r[a+1])/(r[b+1]-r[a+1]))
      }
      cuts.sort((a,b)=>a-b)
      for(let k=1;k<cuts.length;k+=2){
        const width=cuts[k]-cuts[k-1],cols=Math.max(1,Math.ceil(width/spacing))
        for(let j=0;j<cols;j++){
          const p=[(cuts[k-1]+width*(j+.5)/cols)*.1,z*.1]
          if(margin(data,...p)<=30)continue
          inside=true
          const w=index.column(...p)
          if(!w){
            const road=index.nearest(...p)
            assert(!index.wet(...p)||index.bankWall(...p)||index.raised(...p)>.1||
              road&&road.d<road.lane.w/2-.1,'missing water at '+p)
            continue
          }
          wet=true
          const q=index.push(...p,.4,0,'walk')
          if(!q||Math.hypot(q[0]-p[0],q[1]-p[1])>.001)continue
          assert(w.depth>0&&Number.isFinite(w.surface))
          if(!count){
            s.visit(p)
            assert(s.state().water&&s.ashore()&&!s.state().water,'bank action from '+p)
            assert(!index.wet(...s.state().pos))
          }
          const land=bank(index,s,p)
          assert(land&&s.free(...land)&&!index.wet(...land),'no bank from '+p)
          count++;points++
        }
      }
    }
  }
  sample(50)
  if(!count)sample(2.5)
  if(count)open++
  else if(!inside)clipped++
  else if(!wet)deck++
  else blocked++
}
console.log({rings,open,points,clipped,deck,blocked})
assert.equal(rings,open+clipped+deck+blocked)
assert(open>=3304&&points>=88043)
const remove=index.addSurface([20000,0,20100,0,20100,100,20000,100],{kind:'lake',level:6,depth:14})
assert.equal(index.column(20050,50).depth,14)
remove();assert(!index.column(20050,50))
