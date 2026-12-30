// Approach each obstruction from a range of bearings with both aircraft.
import {lake} from './ground.mjs'
// Aircraft meet every pole, cable, tree and monument that is drawn. The street's own code puts them in
// the way: blocks built on the spot round the airfields, and the ready-made ones of the first picture.
//   node scripts/airspace-check.mjs
import assert from 'node:assert/strict'
import {bakeStart} from './bake-start.mjs'
// First, because it lays the ground (TERRAIN) that the other modules read when they load.
const ready=await bakeStart()
// The first Lakeside view faces open water. Also bake a street inland to
// exercise at least as many live posts and spans as the Kathmandu fixture.
const inland=[1462,-1750],street=lake?await bakeStart(inland):null
const {airspace}=await import('../src/flight-space.js')
const {boardUp,flyStep,CRAFT}=await import('../src/flight.js')
const {valley}=await import('./load.mjs')
const {cityIndex}=await import('../src/spatial.js')
const {greenery}=await import('../src/greenery.js')
const {localWires}=await import('../src/streets.js')
const {note}=await import('../src/streets-edge.js')
const {places}=await import('../src/places/index.js')
const {Batch}=await import('../src/batch.js')
const {createCity}=await import('../src/blocks.js')
const {PerspectiveCamera,Scene,Group}=await import('three')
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
// Every wire and post the city hands over while its blocks appear.
const wires=[],wire=space.wire
space.wire=(p,q,...rest)=>{wires.push([...p,...q,...rest]);wire(p,q,...rest)}
const materials=()=>({defines:{STREET:1},uniforms:{},vertexShader:'',fragmentShader:''})
const camera=new PerspectiveCamera(57,1.6,.15,2600)
function stream([x,z],heading,baked){
  const city=createCity(new Scene(),new Group(),materials(),data,index,false,materials(),baked)
  for(let turn=0;turn<(baked?1:4);turn++){
    const h=heading+turn*Math.PI/2,dx=Math.sin(h),dz=-Math.cos(h)
    camera.position.set(x-4.7*dx,index.level(x,z)+2.45,z-4.7*dz);camera.lookAt(x+5*dx,index.level(x,z)+1.12,z+5*dz)
    city.update(camera,[x,z],true,80,1e9)
  }
}
// 1. The start square comes ready-made. What its blocks draw must be in the way all the same.
const blocks=[],posts=[],drawn=[]
note(posts)
function checkStart(start,pack){
  const head=JSON.parse(Buffer.from(pack.buffer,pack.byteOffset+4,pack.readUInt32LE(0)))
  const detail=head.filter(e=>/^B:.*,1$/.test(e.key))
  assert(detail.length,'no ready-made street at '+start)
  blocks.push(...detail.map(e=>e.key.slice(2).split(',').map(Number)))
  stream(start,-1.07,pack.buffer.slice(pack.byteOffset,pack.byteOffset+pack.length))
}
checkStart(data.nodes[data.stops[0]],ready)
if(lake)checkStart(inland,street)
const given=wires.slice(),near=(a,b)=>a.every((n,i)=>Math.abs(n-b[i])<.03)
let poles=0,spans=0,missing=0
const expected=[]
note(drawn)
index.airspace={wire:(p,q,h,g,sag)=>expected.push([...p,...q,h,g,sag])}
for(const [i,j] of blocks){
  expected.length=0
  localWires(new Batch(),index.lanesIn(i,j),index,data,1,false)
  for(const e of expected){
    const pole=e[0]===e[2]&&e[1]===e[3]
    if(pole)poles++;else spans++
    if(!given.some(g=>near(e,g)))missing++
  }
}
index.airspace=space;note(null)
const through=drawn.filter(p=>!posts.some(q=>near(p,q))).length
console.log('ready-made blocks',blocks.length,'with poles',poles,'cable spans',spans,'not in the way',missing)
console.log('posts, lamps and kiosks a walker meets there',drawn.length,'not in the way',through)
assert(poles>=12&&spans>=8,'the start blocks lost their poles')
assert.equal(missing,0);assert(drawn.length);assert.equal(through,0)
// 2. Take off among blocks that are built on the spot.
const world={bounds:data.bounds,ground:(x,z)=>index.raised(x,z)??0,roof:index.roof,hit:(...a)=>index.hit(...a)??space.hit(...a)}
for(const [x,z,h] of lake?[[202,620,.4],[749,1367,2.3],[2985,-317,4.2],[4520,2520,1.956]]:[[-180,256,.4],[680,650,2.3],[4955,505,4.2],[4935,555,1.956]]){
  const kind=x===(lake?4520:4935)?'plane':'heli',before=wires.length
  if(kind==='heli')stream([x,z],h)
  const r=boardUp(kind,[x,z],index.level(x,z),h)
  for(let j=0;j<720;j++)flyStep(r,1/60,{throttle:kind==='plane'?1:0,climb:1},world)
  console.log(kind,[x,z],r.pos,r.y,'wires',wires.length-before)
  assert(r.y>30,'takeoff failed')
}
assert(wires.length>given.length,'no block built on the spot gave a wire')
// Every pole and cable met so far stops a helicopter that comes at it.
let stopped=0
for(const [x,z,u,v,h,g] of new Map(wires.map(w=>[w.join(),w])).values()){
  const y=Math.min(h,g)-1.2
  if(space.obstructed((x+u)/2,(z+v)/2,y,.45))stopped++
}
console.log('poles and cables that stop a rotor',stopped)
assert.equal(stopped,new Set(wires.map(w=>w.join())).size)
// Approach the tops of four authored monuments from every compass point.
// Only start clear of other geometry. No part of the swept footprint may
// enter the solid, even when the plane loses speed and starts to stall.
let runs=0
for(const place of places.filter(p=>(lake?/^(World Peace Pagoda|Pumdikot Shiva|Sarangkot View Tower|Tal Barahi|Pokhara Airport)$/:/^(Swayambhunath|Boudhanath|Pashupatinath|Dharahara)$/).test(p.name))){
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
