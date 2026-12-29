// Fixed 60 Hz, level ground. Add "render" with GALLI_OUT set for chase
// distance and toe travel (consecutive frames below 18 mm, both feet).
import assert from 'node:assert/strict'
import {handling} from '../src/handling.js'
import {begin,advance} from '../src/vehicles.js'
import {footing} from '../src/cars-pro.js'
import {steeringFeel} from '../src/steering.js'
const dt=1/60,kinds=['cycle','scooter','moto','taxi','hatch','jeep','bus','tipper']
const round=n=>+n.toFixed(2)
const render=process.argv.includes('render')
let cam={}
function contacts(kinds){
  const q=window.__probe,scene=q.scene()
  q.manualFrames(true)
  let camera
  const original=scene.onBeforeRender
  scene.onBeforeRender=function(...args){original.apply(this,args);if(args[2].isPerspectiveCamera)camera=args[2]}
  q.goto([112,304],-2.822)
  q.bench(1)
  const toes=['L','R'].map(side=>scene.getObjectByName('Bip01_'+side+'_Toe0'))
  const last=[],at=toes[0].position.clone()
  let slip=0,n=0
  for(let i=0;i<240;i++){
    const h=-2.822+(i>120&&i<156?.9:0)
    q.step(1,i>=198?undefined:[Math.sin(h),-Math.cos(h),i<82?1.5:4.2])
    q.bench(1)
    toes.forEach((toe,j)=>{
      toe.getWorldPosition(at)
      if(at.y<.018&&last[j]){slip+=Math.hypot(at.x-last[j].x,at.z-last[j].z);n++}
      last[j]=at.y<.018?at.clone():null
    })
  }
  const result={toeMmPerFrame:1000*slip/n,contacts:n}
  // Same flat open runway, at 40 km/h. Keep the vehicle fixed so traffic cannot change speed.
  for(const k of kinds){
    q.mount(k,[5002,1047],0);q.velocity(40/3.6)
    q.sample(0);q.sample(0);q.sample(0)
    const [x,z]=q.pose().pos
    result[k]=Math.hypot(camera.position.x-x,camera.position.z-z)
  }
  return result
}

if(render){
  const {openBrowser,capturePage}=await import('./headless.mjs')
  const b=await openBrowser()
  try{
    const page=await capturePage(b,640,400)
    cam=await page.evaluate(contacts,kinds)
    assert(cam.contacts>50&&Number.isFinite(cam.toeMmPerFrame))
    console.log('low toe drift mm/frame',round(cam.toeMmPerFrame),'samples',cam.contacts)
  }finally{await b.close()}
}

const clear=(x,z)=>[x,z]
// A parked airport taxi's stand marker belongs to traffic.
const taxi={x:0,z:0,fx:0,fz:-1,l:1.8,w:.75,heading:0,stand:true}
assert(footing({level:()=>0},taxi).every(Number.isFinite))
assert.equal(taxi.stand,true)
console.log('kind  boosted 0-40 s  stop from 40 m  diameter at 4 m/s  bank at 40 deg  chase at 40 m')
for(const k of kinds){
  const spawn=()=>begin(k,[0,0],0)
  let r=spawn(),ticks=0
  while(r.v<40/3.6&&ticks<1200){advance(r,dt,{throttle:1,boost:true},clear);ticks++}
  const time=round(ticks*dt)
  r=spawn();r.v=40/3.6
  for(let i=0;r.v>0&&i<300;i++)advance(r,dt,{throttle:-1},clear)
  const brake=round(-r.pos[1])
  assert(r.v===0&&brake>0&&ticks<1200,k)
  r=spawn();r.v=40/3.6
  for(let i=0;r.v>0&&i<300;i++)advance(r,dt,{throttle:-1,wet:1},clear)
  assert(-r.pos[1]>brake,k+' wet stop')
  // Hold 4 m/s against drag until the rack settles, then measure one chord.
  r=spawn()
  for(let i=0;i<240;i++){r.v=4;advance(r,dt,{steer:1},clear)}
  const prev=r.heading
  r.v=4;const {moved}=advance(r,dt,{steer:1},clear)
  const diameter=round(moved/Math.abs(Math.sin((r.heading-prev)/2)))
  assert(Number.isFinite(diameter)&&diameter>0,k)
  r=spawn()
  for(let i=0;i<180;i++){r.v=40/3.6;advance(r,dt,{steer:1},clear)}
  console.log(k,time,brake,diameter,round(Math.abs(r.lean??r.roll)*180/Math.PI),render?round(cam[k]):'')
}
// Repeat a side swipe and a frontal impact against the same straight wall.
for(const k of ['taxi','moto']){
  for(const head of [false,true]){
    const r=begin(k,[-2,0],head?Math.PI/2:.26)
    r.v=16
    let hit=0
    for(let i=0;i<36;i++)hit=Math.max(hit,advance(r,dt,{},(x,z,radius)=>[Math.min(x,-radius),z]).crash)
    console.log(k,head?'hit':'graze','impact m/s',round(hit),'exit m/s',round(r.v))
    assert(head?hit>10&&r.v<=0:hit<3&&r.v>11)
  }
  const turn=input=>{
    const r=begin(k,[0,0],0)
    r.v=16
    for(let i=0;i<25;i++)advance(r,dt,{steer:1,...input},clear)
    return r
  }
  assert.deepEqual(turn({auto:true}),turn({auto:true,wet:1,ground:'dirt'}))
  const dry=turn({}),locked=turn({drift:true})
  assert(locked.skid>dry.skid&&locked.heading>dry.heading)
  const gravel=begin(k,[0,0],0)
  advance(gravel,dt,{throttle:1,ground:'dirt'},clear)
  assert(gravel.wheelspin>0)
}
// The sensitivity setting: each step turns further within a second at 40 km/h, without a slide,
// and the player's normal is clearly sharper than the bare model.
for(const k of ['moto','scooter','taxi','bus']){
  const turned=feel=>{
    const r=begin(k,[0,0],0)
    let skid=0
    for(let i=0;i<60;i++){r.v=40/3.6;advance(r,dt,{steer:1,...feel},clear);skid=Math.max(skid,r.skid)}
    assert(skid<.1,k+' slides')
    return Math.abs(r.heading)*180/Math.PI
  }
  const [bare,...set]=[{},steeringFeel(.4),steeringFeel(1),steeringFeel(1.75),steeringFeel(2.5)].map(turned)
  console.log(k,'degrees in the first second at 40 km/h:',round(bare),'· at 40, 100, 175, 250%',set.map(round).join(' '))
  assert(set[1]>bare*1.2&&set[0]<set[1]*.7&&set[2]>set[1]*1.1&&set[3]>set[2])
}
const bike=begin('moto',[0,0],0)
bike.v=17;bike.slope=.1
assert(handling.crest(bike,0)>0)
let fall=0
for(let i=0;i<120&&!fall;i++)fall=advance(bike,dt,{steer:1,drift:true,wet:1},clear).crash
console.log('rear lock fall m/s',round(fall))
assert(fall>9)
