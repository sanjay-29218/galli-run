import assert from 'node:assert/strict'
import {Object3D} from 'three'
import {Batch} from '../../src/batch.js'
import {boardBoat,row,ashore,docks,dockAt,afloat} from '../../src/pokhara/activities.js'
import {hires,hire,offer,stroke,breeze} from '../../src/pokhara/boats/rules.js'
import {jacket,models} from '../../src/pokhara/boats/models.js'
for(const from of [0,1]){
  const w={water:(x,z)=>x> -1430&&x< -1302}
  const r=boardBoat(0,from)
  const dest=docks[1-from]
  for(let i=0;i<2000&&Math.hypot(r.pos[0]-dest.water[0],r.pos[1]-dest.water[1])>3;i++)row(r,.05,{pull:1},w)
  assert.equal(ashore({...r,v:1},w),null,'cannot step ashore at speed')
  assert.ok(Math.abs(r.v)<=.8,'held stroke slows for the opposite pier')
  row(r,2,{brake:true},w)
  assert.deepEqual(ashore(r,w),dest.ashore)
  const p=r.pos.slice()
  row(r,2,{pull:1},w)
  assert.deepEqual(r.pos,p)
}
const r=boardBoat(),w={water:()=>true,current:()=>[.3,0]}
row(r,2,{},w)
assert.ok(r.pos[0]>docks[0].water[0]+.59)
row(r,2,{pull:1,steer:1},w)
assert.ok(r.turn>.5&&r.v>1)
row(r,20,{pull:1},{water:(x,z)=>z<200&&x< -1295})
assert.ok(r.pos[0]< -1295&&r.pos[1]<200)
console.log('Bidirectional crossings, mooring, drift, steering and shore stop passed')

const open={water:()=>true}
function part(draw){
  const b=new Batch()
  draw(b)
  const {buffer,length}=b.data
  assert.ok(length>0&&length%30===0&&buffer.subarray(0,length).every(Number.isFinite),'valid boat geometry')
  return new Object3D()
}
part(jacket)
for(const craft of hires){
  const {kind,slip}=craft
  const offered=offer(craft.point)
  assert.equal(offered.make().kind,kind)
  assert.equal(offer(docks[0].ashore),undefined,'doonga retains the boat ramp')
  const boat=()=>Object.assign(hire(craft),{heading:0,pos:[0,0]})
  const rig=models[kind](part)
  const t=boat(),dips=new Set()
  let lowest=Infinity,highest=-Infinity
  for(let i=0;i<240;i++){
    row(t,1/60,{pull:i<120?1:-1,steer:Math.sin(i/26)},open)
    const wet=[]
    rig.pose(t,(id,u,h)=>{
      if(h*Math.cos(t.roll)+u*Math.sin(t.roll)<0){dips.add(id);wet.push(id)}
    },1/60)
    if(kind==='kayak'){
      const {side,force}=stroke(t)
      assert.deepEqual(wet,force?[Math.sign(side)]:[],'only the immersed blade can drive')
      const [a,b]=rig.seat.hands
      assert.ok(Math.abs(Math.hypot(...a.slice(0,3).map((x,i)=>x-b[i]))-.674)<1e-6,'fixed grip spacing')
    }else if(kind==='pedalo'){
      const [[,y,z],[,h,u]]=rig.seat.feet
      lowest=Math.min(lowest,y);highest=Math.max(highest,y)
      assert.ok(Math.abs(Math.hypot(y-h,z-u)-.266)<1e-6,'both feet follow opposite ends of one crank')
      const [a,b]=rig.seat.hands
      assert.ok(Math.abs(Math.hypot(...a.slice(0,3).map((x,i)=>x-b[i]))-.3)<1e-6,'hands on opposite sides of the wheel')
    }
    for(const pair of [rig.seat.feet,rig.seat.hands]){
      assert.equal(pair.length,2)
      assert.ok(pair.flat().every(Number.isFinite),kind+' invalid limb target')
    }
  }
  if(kind==='kayak')assert.equal(dips.size,2)
  const a=boat(),b=boat()
  row(a,8,{pull:1},open)
  for(let i=0;i<480;i++)row(b,1/60,{pull:1},open)
  assert.deepEqual(a,b,kind+' frame-rate independent')
  assert.ok(a.v>.8&&a.pos[1]<-6&&Math.abs(a.pos[0])<1,kind+' straight')
  const z=a.pos[1],v=a.v
  row(a,1,{},open)
  assert.ok(a.pos[1]<z-.4&&a.v>0&&a.v<v,kind+' coasts')
  row(a,2,{pull:1,brake:true},open)
  assert.ok(Math.abs(a.v)<.08,kind+' brake overrides forward')
  row(a,3,{pull:-1},open)
  assert.ok(a.v<-.3,kind+' can back out')
  for(const side of [-1,1]){
    const t=boat()
    row(t,2,{pull:1},open);row(t,2,{pull:1,steer:side},open)
    assert.ok(t.heading*side>.3,kind+' turns '+side)
  }
  for(const obstacle of [{water:(x,z)=>z>-8},{...open,blocked:(x,z)=>z<=-8&&z>-8.16}]){
    const t=boat()
    row(t,12,{pull:1},obstacle)
    assert.ok(t.pos[1]>-8&&t.pos[1]<-4&&afloat(t,obstacle),kind+' stops before bank and thin pier')
    const hit=t.pos[1]
    row(t,3,{pull:-1},obstacle)
    assert.ok(t.pos[1]>hit+.45,kind+' clears obstacle in reverse')
  }
  for(const d of [...docks,slip]){
    const t=hire(craft);t.pos=d.water.slice()
    assert.equal(dockAt(t).name,d.name)
    assert.equal(ashore({...t,v:-.81},open),null)
    assert.equal(ashore(t,{...open,blocked:()=>true}),null)
    assert.deepEqual(ashore(t,open),d.ashore)
    assert.equal(ashore(t,open),null)
    row(t,1,{pull:1},open)
    assert.deepEqual(t.pos,d.water)
  }
  if(kind==='kayak'){
    const t=boat(),pulses=[]
    for(let i=0;i<150;i++){
      row(t,1/60,{pull:1},open)
      if(Math.abs(t.turn)>.065&&Math.abs(Math.sin(t.stroke))>.9)pulses.push(Math.sign(t.turn))
    }
    assert.ok(pulses.includes(-1)&&pulses.includes(1),'the two blades yaw in opposite directions')
    assert.ok(v>3.5,'a quick kayak')
    row(t,1,{pull:1,steer:1},open)
    assert.ok(t.roll>.05,'kayak heels into a turn')
  }else if(kind==='pedalo'){
    assert.ok(v>1.5&&v<2&&highest-lowest>.26&&dips.has(0),'pedals turn the paddlewheel at a walking pace')
    const t=boat()
    row(t,2,{steer:1},open)
    assert.equal(t.heading,0,'rudder cannot turn a standing boat')
    row(t,3,{pull:-1,steer:1},open)
    assert.ok(t.turn<-.3&&Math.abs(t.roll)<.02,'stable, reversed rudder when backing')
    const post=boat()
    row(post,8,{pull:1},{...open,blocked:(x,z)=>Math.abs(x)<.2&&Math.abs(z+5)<.2})
    assert.ok(post.pos[1]>-4&&post.pos[1]<-3&&post.v<.2,'crossbar stops at a post between the floats')
  }else if(kind==='dinghy'){
    const t=boat(),head=boat()
    t.heading=breeze+Math.PI/2;head.heading=breeze+Math.PI
    row(t,6,{pull:1},open);row(head,6,{pull:1},open)
    assert.ok(head.v>.85&&head.fill<.01,'assisted headway directly into the wind')
    assert.ok(t.v>head.v*2&&t.boom>.54&&t.fill>.9&&t.roll<-.1,'filled sail on a reach')
    // Sail across the wind, with no manual sheet control.
    let swung=false
    for(let i=0;i<300;i++){
      const prev=t.boom
      row(t,1/60,{pull:1,steer:-1},open)
      if(prev>0&&t.boom<=0)swung=true
      assert.ok(Math.abs(prev-t.boom)<.16,'boom swings through, never snaps')
    }
    assert.ok(swung&&t.boom<-.25&&t.fill>.9&&t.roll>.08,'other tack')
    row(t,1,{brake:true},open)
    assert.ok(t.fill<.01,'sheet eased when stopping')
  }
  console.log(kind,'straight, glide, steer, brake, collision, reverse and every dock passed')
}
