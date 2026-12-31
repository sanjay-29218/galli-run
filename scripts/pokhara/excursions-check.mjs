import assert from 'node:assert/strict'
import {index,rise,data,places} from './real.mjs'
import {tripWorld} from '../../src/pokhara/trip-world.js'
import {field,glide,tandem,zipline,cable,slide,docks,boardBoat,row,ashore,landings,boardRaft,haul,afloat,dockAt} from '../../src/pokhara/activities.js'
import {hires,hire} from '../../src/pokhara/boats/rules.js'
import {track,lane} from '../../src/pokhara/life/rules.js'
const w=tripWorld(data,index),failures=[]
for(const p of places)for(const [x,z] of p.stops){
  const q=index.push(x,z,.4)
  if(!q||Math.hypot(x-q[0],z-q[1])>1.5)failures.push(p.name)
}
for(let i=0;i<2;i++){
  const r=boardBoat(.09,i),d=docks[1-i]
  for(let j=0;j<1300&&Math.hypot(r.pos[0]-d.water[0],r.pos[1]-d.water[1])>3;j++)row(r,.05,{pull:1},w)
  row(r,2,{brake:true},w)
  const landing=ashore(r,w)
  console.log('Doonga',i,r.pos,landing)
  if(!landing||Math.hypot(landing[0]-d.ashore[0],landing[1]-d.ashore[1])>.1)failures.push('No access to '+d.name)
}
// The pilgrim ferry can be waiting as we push off. Even a straight
// departure has to pass the hanging bows, the piles and this hull.
const path=track(lane,{closed:true,soft:true})
const traffic=([fx,fz,fh])=>({...w,blocked(x,z){
  const p=x-fx,q=z-fz
  return w.blocked(x,z)||Math.abs(p*Math.sin(fh)-q*Math.cos(fh))<3.2&&Math.abs(p*Math.cos(fh)+q*Math.sin(fh))<.84
}})
const waiting=traffic(path.at(0))
for(const craft of hires){
  const {kind,slip}=craft,boat=hire(craft)
  const dry=p=>!index.inside(...p,.31)&&!index.wet(...p)
  assert.ok(afloat(boat,waiting)&&dry(slip.ashore),kind+' can board and leave immediately')
  assert.deepEqual(ashore({...boat},waiting),slip.ashore)
  // Check the returning ferry too. Its approach bends toward the end of
  // the jetty a few metres before it comes to a stop.
  for(let s=0;s<path.length;s+=.25){
    const ferry=path.at(s)
    if(Math.hypot(ferry[0]-boat.pos[0],ferry[1]-boat.pos[1])>10)continue
    for(const d of [0,1,2,3])assert.ok(afloat(boat,traffic(ferry),
      boat.pos[0]+d*Math.sin(boat.heading),boat.pos[1]-d*Math.cos(boat.heading)),kind+' in path of ferry at '+s)
  }
  // Also make one unbroken crossing with just throttle and steering.
  const [gx,gz]=docks[1].water
  for(let n=0;n<1650;n++){
    const [x,z]=boat.pos,delta=Math.atan2(gx-x,z-gz)-boat.heading
    const metres=Math.hypot(x-slip.water[0],z-slip.water[1])
    const steer=metres<16?0:1.36*Math.atan2(Math.sin(delta),Math.cos(delta))-.35*boat.turn
    row(boat,.1,{pull:1,steer},waiting)
    assert.ok(afloat(boat,waiting),kind+' crossing')
    if(dockAt(boat)===docks[1]&&Math.abs(boat.v)<.75)break
  }
  assert.deepEqual(ashore(boat,w),docks[1].ashore,kind+' from the south jetty to Tal Barahi')
  for(const [i,d] of docks.entries()){
    const r=hire(craft),[x,z]=d.water
    r.pos=[x+(i?20:-39),z];r.heading=i?-Math.PI/2:Math.PI/2
    assert.ok(dry(d.ashore)&&afloat(r,w),kind+' approach to '+d.name)
    // Hold forward all the way. Assistance must slow the boat in reach
    // of the right dock, with the whole hull still on water.
    for(let n=0;n<900&&(!dockAt(r)||Math.abs(r.v)>.8);n++)row(r,.05,{pull:1},w)
    assert.ok(afloat(r,w),kind+' grounded at '+d.name)
    assert.deepEqual(ashore(r,w),d.ashore,kind+' disembark at '+d.name)
  }
  // Deliberately ram a moored boat, the south jetty, Tal Barahi's bank
  // and the far shore, away from the automatic check at each landing.
  for(const [x,z,h,limit] of [[-1313,184.9,0,12.4],[-1327,198.6,Math.PI/2,5.5],
    [-1417,244,-Math.PI/2,35],[-1996,186,-Math.PI/2,16]]){
    const r=Object.assign(hire(craft),{pos:[x,z],heading:h})
    assert.ok(afloat(r,w),kind+' bad collision setup at '+[x,z])
    // Measure first contact. Pushing against a corner for long enough
    // can pivot the bow around the end of an obstruction.
    let moving=false
    for(let n=0;n<600;n++){
      row(r,.05,{pull:1},w)
      assert.ok(afloat(r,w),kind+' hull overlap near '+[x,z])
      if(moving&&r.v<.2)break
      if(r.v>.7)moving=true
    }
    const d=Math.hypot(r.pos[0]-x,r.pos[1]-z)
    assert.ok(moving&&d>1&&d<limit&&Math.abs(r.v)<.2,kind+' collision at '+[x,z]+' ended at '+r.pos)
  }
  console.log(kind,'launch, three approaches, moorings, jetty, island and shore')
}
// The rope ferry: both ways, by the ferryman alone and with help, and it stops when asked.
for(const i of [0,1])for(const pull of [0,1]){
  const r=boardRaft(i);let t=0
  for(;t<200&&r.phase!=='arrived';t+=.05)haul(r,.05,{pull})
  console.log('Rope ferry',i,pull,t.toFixed(0)+' s')
  if(r.phase!=='arrived'||t>60||Math.hypot(r.pos[0]-landings[1-i].ashore[0],r.pos[1]-landings[1-i].ashore[1])>8)failures.push('Rope ferry from '+landings[i].name)
  const b=boardRaft(i);haul(b,4,{});haul(b,4,{brake:true});const u=b.u;haul(b,1,{brake:true});if(Math.abs(b.u-u)>.02)failures.push('Rope ferry does not stop')
  if(index.inside(...landings[i].ashore,.4))failures.push('No room at '+landings[i].name)
}
const zip=zipline(w)
let min=Infinity,spot
for(let i=0;i<=4000;i++){
  const [x,y,z]=cable(zip,i/4000),clear=y-3.4-(w.roof(x,z)??rise(x,z))
  if(clear<min){min=clear;spot=[x,y,z,i/4000]}
}
console.log('Lowest zip clearance',min,spot)
if(min<.35)failures.push('cable intersects terrain')
slide(zip,95,{go:true})
assert.equal(zip.phase,'arrived')
let seed=1749
function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
const count=+(process.argv[2]??200)
const stats={success:0,soft:0,wet:0,soaring:0,overLake:0,maxLift:0,maxError:0}
for(let i=0;i<count;i++){
  const r=tandem(w)
  let lift=0,over=false,climbing=false
  const clumsy=i>=count/2
  const pilot={...w,wind:()=>wind},wind=i?[random()-.5,random()-.5]:[0,0]
  for(let j=0;j<1200&&r.phase!=='landed';j++){
    const input={run:true}
    if(i&&j>24&&r.agl>24&&j<660&&random()<(clumsy?.25:.08)){
      input.weight=(random()*2-1)*(clumsy?1:.35)
      if(clumsy&&random()<.15)input.spiral=true
      if(random()<.3)input.brake=random()
    }
    glide(r,.5,input,pilot)
    if(j>24&&r.vy>0)climbing=true
    if(w.water(...r.pos))over=true
    lift=Math.max(lift,r.lift)
    if(!i&&j%80===0)console.log('flight',j/2,r.pos.map(Math.round),Math.round(r.y),Math.round(r.agl),r.leg)
  }
  const error=Math.hypot(field[0]-r.pos[0],field[1]-r.pos[1])
  stats.maxError=Math.max(stats.maxError,error)
  if(r.result?.field&&!r.result.water)stats.success++
  else if(i<5||i%20===0)console.log('off field',i,r.pos,r.result)
  stats.soft+=Number(!!r.result?.soft)
  stats.wet+=Number(!!r.result?.water)
  stats.overLake+=Number(over)
  stats.soaring+=Number(climbing)
  stats.maxLift=Math.max(stats.maxLift,lift)
}
console.log(count,stats,failures)
assert.ok(stats.success>=count*.95&&stats.soft>=count*.95&&stats.overLake>=count*.95&&stats.soaring>=count*.9)
assert.deepEqual(failures,[])
