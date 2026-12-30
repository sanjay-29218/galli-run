// Rooms, stair towers and lift housings on the terraces are solid where they are drawn.
//   node scripts/roofs-check.mjs [step]
import assert from 'node:assert/strict'
import {valley} from './load.mjs'
import {places} from '../src/places/index.js'
import {cityIndex} from '../src/spatial.js'
import {newSession} from '../src/session.js'
import {building,farHouse} from '../src/houses.js'
import {landmark} from '../src/landmarks/index.js'
import {Batch,ringPoints} from '../src/batch.js'
import {plan} from '../src/houses-plan.js'
import {CRAFT,airView,roofStep} from '../src/flight.js'
const data=valley(),index=cityIndex(data,places),session=newSession(data,index)
const step=+(process.argv[2]??397),height=CRAFT.heli.clearance
let houses=0,rooms=0,faces=0,shared=0,off=0
const terraces=[]
for(let n=0;n<data.count;n+=step){
  if(data.hidden(n))continue
  const b=data.building(n),pts=ringPoints(b[0]),p=plan(b,pts)
  if(b[3]||b[5]<0||p.roof!==48||p.kind===1||p.h<5)continue
  houses++
  // What is drawn: slabs (48) and sheets (57) over two metres above the deck and wider than a
  // pillar, near and far. The awnings on thin posts are at most 2.4 m high and stay open.
  let found=null
  for(const lod of [0,1]){
    const t=new Batch()
    lod?building(t,b,false,index):farHouse(t,b,0,index)
    const a=t.data.buffer instanceof Float32Array?t.data.buffer:t.data,tops=[]
    for(let k=0;k<t.data.length;k+=30){
      const id=a[k+6]%128,low=Math.min(a[k+1],a[k+11],a[k+21])
      const area=Math.abs((a[k+10]-a[k])*(a[k+22]-a[k+2])-(a[k+20]-a[k])*(a[k+12]-a[k+2]))/2
      if(area<1||low<p.h+1.6||id!==48&&!(id===57&&low>p.h+2.45))continue
      tops.push([(a[k]+a[k+10]+a[k+20])/3,(a[k+1]+a[k+11]+a[k+21])/3,(a[k+2]+a[k+12]+a[k+22])/3])
    }
    found??=tops
    // The same rooms at both distances.
    assert.equal(tops.length,found.length,'other rooms from afar on '+n)
  }
  if(!found.length)continue
  rooms++
  for(const [x,y,z] of found){
    const top=index.roof(x,z)
    faces++
    if(Math.abs(top-y)<.03)continue
    // Mapped outlines can overlap: a taller neighbour stands there.
    if(top>y)shared++
    else{off++;if(off<6)console.log('open roof room on',n,[x,y,z],'roof()',top)}
  }
  terraces.push({n,b,h:p.h,arch:!!index.opening(b),found})
}
assert(rooms>houses*.3&&!off,off+' drawn roofs are not solid')
assert(shared<faces*.02,shared+' roofs too high')

// The cabin and the rotor are pushed out; a walker is stopped, slides along and gets away.
// How far somebody gets from where they stand, walking half a second each way.
function roams(){
  const a=session.state().pos.slice()
  let far=0
  for(let q=0;q<8;q++){
    for(let i=0;i<30;i++)session.step(1/60,[Math.sin(q*.785),Math.cos(q*.785),4.2])
    far=Math.max(far,Math.hypot(...session.state().pos.map((e,i)=>e-a[i])))
  }
  return far
}
// Feet on the terrace, and no wall within the shoulders.
const clear=({pos:[x,z],y})=>Math.abs((index.roof(x,z,y)??0)-y)<.21&&Array.from({length:16},(_,k)=>k*Math.PI/8).every(a=>
  (index.roof(x+Math.sin(a)*.3,z+Math.cos(a)*.3,y)??0)<y+.3)
let turn=0,pushed=0,walks=0,landed=0,out=0,refused=0,blocked=0,cameras=0
for(const {n,b,h,arch,found} of terraces){
  const [x,,z]=found[0]
  if(arch||index.deck(x,z)>h+.1)continue
  for(const r of [CRAFT.heli.radius,height]){
    const q=index.hit(x,z,h+.02,r)
    assert(q!==null,'flies through the room on '+n)
    if(q){assert.equal(index.hit(...q,h+.02,r-.02),null);pushed++}
  }
  // The slow part on every fourth roof.
  if(turn++%4)continue
  // Eight people round the room walk straight at its middle.
  for(let k=0;k<8;k++){
    const u=Math.sin(k*Math.PI/4),v=Math.cos(k*Math.PI/4)
    let d=1
    while(d<9&&!roofStep(index,x+u*d,z+v*d,h))d+=.2
    if(d>=9||d<1.4)continue
    const at=[x+u*d,z+v*d]
    session.abandon();session.visit(at,0,h)
    // Not from a ledge between the room and the parapet.
    if(!session.state().onRoof||roams()<.8)continue
    session.visit(at,0,h);walks++
    for(let i=0;i<100;i++){
      session.step(1/60,[-u,-v,4.2])
      if(i%5===4)assert(clear(session.state()),'walked into the room on '+n)
    }
    // Wherever that ended, somebody can walk away again.
    assert(roams()>.4,'locked in on '+n)
  }
  // Come down over the terrace a few metres beside the room, at four headings.
  for(let k=0;k<4;k++){
    const a=n+k*1.6,at=[x+Math.sin(a)*4.4,z+Math.cos(a)*4.4]
    if(!roofStep(index,...at,h))continue
    session.abandon();session.mount('heli',at,a*2.3,h+14)
    for(let i=0;i<420;i++)session.step(1/60,null,{climb:-1,steer:i<200?Math.sin(i/30):0})
    const r=session.state().ride
    if(!r.landed){blocked++;continue}
    if(Math.abs(r.y-h)>.1)continue
    landed++
    assert.equal(index.hit(...r.pos,r.y,CRAFT.heli.radius-.15),null,'parked in the room on '+n)
    for(let j=0;j<8;j++){
      const [u,y,v]=airView(index,r,r.pos,r.y,Math.cos(j*.8),Math.sin(j*.8),12,3)
      assert(y>(index.roof(u,v)??0));cameras++
    }
    const left=session.dismount()
    if(!left){refused++;continue}
    out++
    const s=session.state()
    assert(s.onRoof&&roofStep(index,...s.pos,h)&&index.roof(...s.pos,h)<h+.2,'put down in the wall on '+n)
    assert(roams()>.4,'put down on a ledge on '+n)
  }
}
console.log({houses,rooms,faces,shared,pushed,walks,landed,out,refused,blocked,cameras})
assert(pushed>150&&walks>250&&landed>40&&out>landed*.9)
