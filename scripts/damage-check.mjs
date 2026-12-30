// Damage to vehicles: the rules, how a hurt vehicle drives, who carries a wound through
// parking, traffic and a new ride, and what goes to the shader. Node, no page, two seconds.
import assert from 'node:assert/strict'
import * as T from 'three'
import {three} from '../src/three-kit.js'
import {fresh,hit,scrape,thump,soil,wear,damaged,broken,price,mend,side,corner} from '../src/damage/rules.js'
import {wounds,fill,wearShader,SLOTS} from '../src/damage/shader.js'
import {begin,advance} from '../src/vehicles.js'
import {BOUNDS} from '../src/vehicle-bounds.js'
import {CARS} from '../src/car.js'
import {BIKES} from '../src/ride.js'

const car={l:1.95,w:.87,height:1.5,wheel:.3},bus={...car,l:5.2,w:1.25,height:3.2,big:true},bike={l:1,w:.37,height:1.1,wheel:.31,bike:true}
// A touch leaves nothing; the harder the blow, the deeper and dearer.
assert.deepEqual(hit(fresh(),car,{x:0,z:2,speed:2}),[])
let last=0
for(const speed of [4,8,12,18]){
  const w=fresh(3);hit(w,car,{x:.6,z:1.95,speed})
  assert.equal(w.hits.length,1);assert(w.hits[0].depth>last,'deeper at '+speed);last=w.hits[0].depth
  assert(damaged(w))
}
assert(last<=.32)
{
  const a=fresh(),b=fresh();hit(a,car,{x:.4,z:1.9,speed:14});hit(b,bus,{x:.4,z:5.1,speed:14})
  assert(a.hits[0].depth>b.hits[0].depth&&a.engine>b.engine,'a bus shrugs off more')
}
// The same blow twice gives the same wound.
{
  const a=fresh(5),b=fresh(5)
  for(const w of [a,b])hit(w,car,{x:-.7,z:1.8,speed:15})
  assert.deepEqual(a,b)
}
// Where it lands decides what breaks.
{
  const front=fresh();hit(front,car,{x:0,z:1.95,speed:20})
  assert(front.panes[0]===2&&!front.panes[1]&&front.engine>.5&&front.bumper[0]===2&&front.lamps[0]&&front.lamps[1])
  const back=fresh();hit(back,car,{x:.7,z:-1.95,speed:15})
  assert(back.panes[1]&&!back.panes[0]&&back.lamps[2]&&!back.lamps[3]&&back.engine<.3)
  const door=fresh();hit(door,car,{x:.87,z:0,speed:11})
  assert(door.panes[2]===2&&!door.panes[3]&&!door.lamps.some(Boolean)&&!door.bumper.some(Boolean))
  assert(side(car,0,1.9)===0&&side(car,.87,.2)===2&&side(car,-.87,.2)===3&&corner(1,1)===0&&corner(-1,-1)===3)
}
// A motorbike has one headlamp and two wheels.
{
  const w=fresh(4);hit(w,bike,{x:.3,z:1,speed:15})
  assert(w.lamps[0]===w.lamps[1]&&!w.tyres[1]&&!w.tyres[3]&&!w.panes.some(Boolean)&&!w.bumper.some(Boolean))
}
// Four dents at most, at any number of blows, and everything stays in range.
{
  const w=fresh(9)
  for(let i=0;i<400;i++){
    const a=i*2.4;hit(w,car,{x:Math.sin(a)*2,z:Math.cos(a)*3,speed:3+i%17})
    scrape(w,i%4,3);soil(w,20,i%2,0)
  }
  assert(w.hits.length<=4&&w.hits.every(h=>h.depth<=.32&&Math.abs(h.x)<=car.w&&Math.abs(h.z)<=car.l&&Math.abs(Math.hypot(h.nx,h.nz)-1)<1e-6))
  assert(w.engine<=1&&Math.abs(w.track)<=1&&w.scratch.every(s=>s<=1)&&w.mud<=1)
  const f=wear(w)
  assert(f.power>.3&&f.top>=.52&&Math.abs(f.pull)<=.13&&f.grip>=.8,'the worst wreck still drives')
  const all=price(w,car,true),road=price(w,car,false)
  assert(all>road&&all<=1500&&road<=700,'prices a player can earn: '+all+' '+road)
  mend(w,false);assert(!broken(w)&&w.hits.length,'the roadside leaves the dents');assert(damaged(w))
  mend(w,true);assert(!damaged(w)&&w.mud===0&&price(w,car,true)===20)
}
{
  const w=fresh();for(let i=0;i<40;i++)soil(w,30,true,0)
  assert(w.mud>.9);for(let i=0;i<80;i++)soil(w,30,false,1)
  assert(w.mud===0,'rain washes')
  let n=0;while(!thump(w,0,.12,16)&&n<99)n++
  assert(n>2&&n<20&&w.tyres[0]===1,'a tyre takes some kerbs, not all: '+n);assert(!thump(w,1,.12,6))
}
// Driving: slower and to one side, but always in hand.
const clear=(x,z)=>[x,z],dt=1/60
for(const kind of ['taxi','bus','moto','scooter']){
  const go=(w,steer=0,n=600)=>{const r=begin(kind,[0,0],0);if(w)r.wear=wear(w,!!BIKES[kind]);for(let i=0;i<n;i++)advance(r,dt,{throttle:1,steer,ground:'asphalt'},clear);return r}
  const k=CARS[kind]?kind==='bus'?bus:car:bike,w=fresh(2)
  w.tyres[0]=1;w.engine=.8;w.track=.5
  const well=go(),ill=go(w),held=go(w,-.25)
  assert(ill.v<well.v*.9&&ill.v>40/3.6*.8,kind+' '+ill.v)
  assert(Math.abs(well.pos[0])<(BIKES[kind]?2:.01),'a whole one runs straight '+well.pos[0])
  assert(ill.pos[0]<-1,'a flat front left pulls left')
  assert(Math.abs(held.heading)<Math.PI*2&&Number.isFinite(held.pos[0]))
  const counter=begin(kind,[0,0],0);counter.wear=wear(w,!!BIKES[kind]);counter.v=12
  for(let i=0;i<120;i++)advance(counter,dt,{throttle:.6,steer:.3,ground:'asphalt'},clear)
  assert(counter.heading>0,kind+': a third of the wheel beats the pull')
  // Grip: tar, setts, dirt; dry before wet.
  const slide=(ground,wet)=>{const r=begin(kind,[0,0],0);r.v=11;for(let i=0;r.v>0&&i<600;i++)advance(r,dt,{throttle:-1,ground,wet},clear);return -r.pos[1]}
  const order=[slide('asphalt',0),slide('stone',0),slide('asphalt',1),slide('stone',1)]
  for(let i=1;i<4;i++)assert(order[i]>order[i-1],kind+' stops '+order)
  // The gearbox climbs one at a time and comes back down.
  const r=begin(kind,[0,0],0);let g=0,most=0
  for(let i=0;i<900;i++){advance(r,dt,{throttle:1,boost:true},clear);const now=r.gear??0;assert(now-g<=1&&now>=g-1);g=now;most=Math.max(most,g)}
  for(let i=0;i<600;i++)advance(r,dt,{throttle:-.6},clear)
  assert(kind==='scooter'?r.gear===undefined:most>=2&&r.gear===0,kind+' gears '+most)
  // Setts shake the springs a little, never the course.
  const shaken=begin(kind,[0,0],0);let tilt=0
  for(let i=0;i<600;i++){shaken.v=10;advance(shaken,dt,{ground:'stone'},clear);tilt=Math.max(tilt,Math.abs(shaken.lean??0)+Math.abs(shaken.pitch??0))}
  assert(shaken.heading===0&&shaken.rough>.3&&tilt<.03,kind+' '+tilt)
}
// The module itself, with a bare street round it.
globalThis.document={createElement:()=>({lastChild:{},after(){}}),getElementById:()=>null}
const {damage}=await import('../src/damage/index.js')
for(const file of ['index','marks','bits'])for(const [,n] of (await import('node:fs')).readFileSync(new URL('../src/damage/'+file+'.js',import.meta.url),'utf8').matchAll(/\bT\.(\w+)/g))assert(three[n],'three-kit has no '+n)
const cars=[],said=[],heard=[];let puffs=0,purse=5000
const wall=(x,z,r)=>[Math.min(x,3-r),z]
const kit=damage(three,{lit:{time:{value:0},night:{value:0}},receive:m=>m,terrainVertex:'',terrainUniforms:{},index:{push:wall,level:()=>0,tyreLevel:()=>0},
  fx:{puff(b){puffs++;assert(Object.values(b).every(v=>v===true||v===false||Number.isFinite(v)),JSON.stringify(b))},burst(){puffs++}},cars:()=>cars,small:false,people:()=>1,*workshops(rows){rows.push({name:'Ganesh Auto Workshop',x:0,z:-200});yield}})
const link={audio:{play:n=>heard.push(n)},notify:t=>said.push(t),pay:c=>purse>=c&&(purse-=c,true)}
const street=(kind,x,z,heading,colour)=>({kind,x,z,heading,fx:Math.sin(heading),fz:-Math.cos(heading),l:CARS[kind].length/2,w:CARS[kind].width/2,hull:BOUNDS[kind],speed:0,y:0,colour})
const state=ride=>({pos:ride?.pos??[0,0],y:0,ride,speed:Math.abs(ride?.v??0),airborne:false})
const lit=n=>n
function run(ride,n,input={}){
  for(let i=0;i<n;i++){
    const before=ride.pos,h=ride.heading,result=advance(ride,dt,input,wall)
    kit.contact(ride,before,h,result);kit.tick(dt,state(ride),link)
  }
}
// Into the wall at fifty: the nose is hurt, not the tail.
const ride=begin('taxi',[-6,0],Math.PI/2);ride.v=14
run(ride,60)
assert(kit.mine&&ride.wound===kit.mine&&kit.mine.w.hits.length===1&&kit.mine.w.hits[0].z>1.2,JSON.stringify(kit.mine?.w))
assert(kit.mine.w.hits[0].nz<-.7&&heard.includes('glass')&&ride.wear.power<1)
JSON.stringify(ride)
const slot=kit.mine.slot-1
assert(wounds.hurtAt.value[16*slot+3]>.05&&wounds.hurtSize.value[4*slot]>1.5)
// Along the wall: paint on that side only, sparks.
{
  ride.pos=[3-.9,0];ride.heading=ride.course=.12;ride.v=13;ride.shock=null
  const was=kit.mine.w.scratch.slice(),p=puffs
  run(ride,90,{throttle:1})
  const now=kit.mine.w.scratch
  assert(now[3]>was[3]+.05&&now[2]===was[2]&&puffs>p,'right flank '+was+' > '+now)
}
// Get off and on again: the wound waits with the car.
{
  const w=kit.mine,parked=street('taxi',ride.pos[0],ride.pos[1],ride.heading,1)
  parked.parked=true;cars.push(parked)
  kit.tick(dt,state(null),link)
  assert(w.car===parked&&parked.wound===w&&!kit.mine)
  cars.length=0
  const again=begin('taxi',[parked.x,parked.z],0)
  kit.tick(dt,state(again),link)
  assert(kit.mine===w&&again.wound===w&&again.wear&&!parked.wound,'taken over with the car')
  // Mending: too poor, then paid.
  let serviced=null
  again.fleet={mine:{id:9}};link.serviced=id=>serviced=id
  purse=0;again.v=0;kit.tick(dt,state(again),link)
  kit.mine.w.tyres[1]=1;kit.mine.w.version++
  kit.tick(dt,state(again),link);assert(kit.mend(),'a mechanic can be called')
  for(let i=0;i<700;i++)kit.tick(dt,state(again),link)
  assert(!broken(kit.mine.w)&&kit.mine.w.hits.length&&said.at(-1).includes('उधारो'))
  assert.equal(serviced,null)
  purse=5000;again.pos=[0,-195]
  for(let i=0;i<60;i++)kit.tick(dt,state(again),link)
  assert(kit.mend());assert(purse<5000&&!damaged(kit.mine.w)&&said.at(-1).startsWith('Ganesh Auto Workshop'),said.at(-1))
  assert.equal(serviced,9)
  const balance=purse
  kit.hurt(0,1,15);kit.serviced(8);assert(damaged(kit.mine.w))
  kit.serviced(9);assert(!damaged(kit.mine.w));assert.equal(purse,balance)
}
// A long slide leaves rubber, a crash scraps, and both rings stay within their size.
{
  const r=begin('sedan',[-200,0],0);r.v=16
  const was=kit.marks.laid
  for(let i=0;i<120;i++){r.v=Math.max(r.v,12);run(r,1,{steer:1,drift:true})}
  assert(kit.marks.laid!==was&&kit.marks.mesh.visible)
  const at=kit.marks.mesh.geometry.attributes.position.array,ink=kit.marks.mesh.geometry.attributes.mark.array
  assert(at.every(Number.isFinite)&&ink.every(Number.isFinite))
  for(let i=0;i<30;i++)kit.bits.scatter(0,1,0,9,0xffffff)
  assert(kit.bits.count<=49);for(let i=0;i<40*31;i++)kit.bits.draw(1/40,[])
  assert(!kit.bits.busy,'swept up after half a minute')
}
// Never more than eight, the player's among them, and no slot twice.
{
  const mine=begin('jeep',[0,0],0);kit.tick(dt,state(mine),link)
  for(let i=0;i<14;i++){
    const o=street('hatch',0,-3.2,Math.PI/2,i);cars.push(o)
    mine.v=-3;mine.shock=null
    for(let j=0;j<30;j++)kit.tick(dt,state(mine),link)
    kit.contact(mine,[0,1],0,{moved:.1,crash:9})
    assert(o.wound,'the other car feels it too');o.z=-400-i*9
  }
  assert(kit.known.length===SLOTS&&kit.known.includes(kit.mine)&&new Set(kit.known.map(e=>e.slot)).size===SLOTS)
  assert.equal(cars.filter(c=>c.wound).length,SLOTS-1)
  cars.length=0;for(let i=0;i<50;i++)kit.tick(dt,state(mine),link)
  assert.equal(kit.known.length,1,'gone with the traffic')
}
// The shader text finds every place it is put in, in both families.
for(const pro of [false,true]){
  const shader={uniforms:{},vertexShader:'a=controls.z;\n#include <defaultnormal_vertex>\nvec4 site=vec4(transformed,1.);',
    fragmentShader:'#include <alphatest_fragment>\n#include <normal_fragment_maps>\noutgoingLight=aerial('}
  wearShader(shader,{pro})
  assert(shader.vertexShader.includes('a=mod(controls.z,32.)')&&shader.vertexShader.includes('hurtMove=vec3(0.)')&&shader.vertexShader.includes('transformed+=hurtMove'))
  assert(['hurtCrack(hurtGlass','fold*hurt.x','hurtLine*(.12'].every(t=>shader.fragmentShader.includes(t))&&Object.keys(shader.uniforms).length===7)
  for(const text of [shader.vertexShader,shader.fragmentShader])for(const [a,b] of ['{}','()','[]'])assert.equal(text.split(a).length-(a==='('&&text===shader.fragmentShader?1:0),text.split(b).length,'brackets '+a)
}
console.log('Damage: rules, driving, owners, mending and shader slots hold. Puffs',puffs)
