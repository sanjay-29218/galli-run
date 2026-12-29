import assert from 'node:assert/strict'
import {hitAdult,fighter,nearestTarget,vulnerable} from '../src/fight.js'
import {impact} from '../src/bump.js'
import {streetFights} from '../src/fight-game.js'
import {landing,settle,vehicleDamage} from '../src/death.js'
import {elbow} from '../src/elbow.js'

const index={inside:()=>false,wet:()=>false,level:()=>0}
const actor=(id=2)=>({id,live:true,at:[0,-1],pos:[0,-1],kind:'M02',yaw:Math.PI,root:{},player:{crossFade(){}}})
const safe=[{child:true},{kind:'C04'},{kind:'M14'},{monk:true},{animal:true},{kind:'M05'},
  {job:{seat:.4}},{job:{type:'sort'}},{worshipper:true},{task:'pray'},{task:'wheel'},{task:'worship'},{task:'offer'},{task:'touch'}]
const target=actor()
target.fight={...fighter(true),hp:16,flee:true}
assert.equal(nearestTarget([target],[0,0],0,1.2,()=>true),target)
assert.equal(hitAdult(target,'left'),'hit')
assert.equal(target.fight.hp,0)
assert.equal(hitAdult(target,'left'),'miss')
for(const data of safe){
  const w={...actor(),...data,fight:{...fighter(true),hp:1}}
  assert(!vulnerable(w));assert.equal(hitAdult(w,'kick'),'miss');assert.equal(w.fight.hp,1)
}
for(const car of [true,false]){
  const kind=car?'taxi':'moto',max=car?40:48
  assert.equal(vehicleDamage(kind,car,5,45),0)
  assert(vehicleDamage(kind,car,8,45)>0)
  assert(vehicleDamage(kind,car,(max-.1)/3.6,45)<45)
  assert.equal(vehicleDamage(kind,car,max/3.6,65),65)
}
for(const hp of [1,4,45])assert(vehicleDamage('cycle',false,12,hp)<hp)
const wall={...index,inside:(x,z,r)=>z-r<-.62}
for(const yaw of [0,Math.PI,1.57]){
  const d=landing(wall,[0,0],yaw,0,1.2),w={...actor(),dead:d}
  for(let n=0;n<90;n++)settle(w,1/60)
  assert(d.rest)
  for(const k of [-.84,0,.84])assert(!wall.inside(d.x+d.dx*k,d.z+d.dz*k,.2))
  const at=w.at.slice();settle(w,10);assert.deepEqual(w.at,at)
}
const ui={style:{},classList:{add(){},remove(){},toggle(){}},setAttribute(){},appendChild(){},remove(){}}
globalThis.document={getElementById:()=>ui,createElement:()=>({...ui})}
let seen=true
const state={pos:[0,0],heading:0,speed:0,y:0},session={state:()=>state,nudge(){},slow(){},free:()=>true}
const pool=[],world={combat:{fx:{burst(){}},inView:()=>seen},crowd:{all:()=>pool,play(){}}}
const fights=streetFights({session,world,index,jobs:{state:()=>null},audio:{play(){}}})
const tick=n=>{while(n--)fights.tick(1/60,state)}
const taxi=speed=>{state.ride={kind:'taxi',type:'car',course:0,v:speed};state.speed=speed;tick(6);state.ride=null;state.speed=0}
pool.push(...safe.map((data,id)=>({...actor(id),...data})))
taxi(19)
for(const w of pool)assert(!w.dead&&!w.injury&&!w.fight)
pool.length=0
const a=actor()
pool.push(a)
taxi(8);assert(a.injury<61&&a.reaction.down&&!a.dead)
tick(180);taxi(15);assert(a.dead&&!a.fight&&!vulnerable(a))
assert(!impact(a,{speed:7,heading:0},0,-1,0))
assert(!fights.spawn(state.pos,0))
tick(90)
const walker={...actor(5),newPose:true},list=[walker,a]
let gap=Infinity
for(let i=-110;i<=110;i++){
  walker.at=[a.at[0]+i*.02,a.at[1]]
  elbow(walker,list,[50,50],null,1/60,()=>true)
  walker.newPose=false
  gap=Math.min(gap,Math.hypot(walker.at[0]-a.at[0],walker.at[1]-a.at[1]))
}
assert(gap>.42&&walker.at[0]>a.at[0]+1.5,'pass around a body '+gap)
tick(3600);assert(a.dead)
state.pos=[30,0];tick(40);assert(a.dead)
seen=false;tick(40);assert(!a.dead&&!a.live&&!a.reaction&&!a.stained&&!a.injury)
assert(fights.spawn(state.pos,0));assert.equal(a.fight.hp,61)
fights.reset();state.pos=[0,0];seen=true
pool.length=0
for(let i=0;i<7;i++)pool.push(actor(i))
taxi(16);tick(70)
assert.equal(fights.inspect().bodies.length,7)
seen=false;tick(31)
assert.equal(fights.inspect().bodies.length,6);assert(!pool[0].dead)
session.onVisit();assert(!pool.some(w=>w.dead))
// A crowded fight cannot shield a bystander or consume the next vacancy.
fights.reset();pool.length=0
for(let i=0;i<5;i++)pool.push(actor(i))
for(const h of [-1,0,1])assert(fights.spawn(state.pos,h,4))
assert(!fights.spawn(state.pos,2,4))
taxi(15)
assert.equal(fights.inspect().foes.length,3)
assert.equal(fights.inspect().bodies.length,2)
const fleeing=pool.find(w=>w.fight)
fleeing.pos=fleeing.at=[0,-.53]
Object.assign(fleeing.fight,{flee:true,hp:10,escape:4})
fights.input('punch');tick(12)
assert(fleeing.dead&&!fleeing.fight)
pool.push(actor(9))
assert(fights.spawn(state.pos,2,4))
fights.reset()
for(let n=0;n<55;n++)world.combat.bump(pool[0],{rank:2,damage:2,down:true},state.pos)
assert.equal(fights.inspect().hp,1)
assert(!fights.down)
const faults=[]
// A corner close to one fighter, or a parked two-wheeler between the two.
// The old test at the exact midpoint missed both.
for(const barrier of ['none','wall','bike']){
  fights.reset()
  const w=actor()
  pool.splice(0,pool.length,w)
  index.inside=(x,z,r)=>barrier==='wall'&&Math.abs(z+.28)<r+.03
  world.cars=()=>barrier==='bike'?[{fx:1,fz:0,x:0,z:-.5,w:.23,l:.86,parked:true}]:[]
  fights.input('punch');tick(14)
  if(!!w.fight!==(barrier==='none'))faults.push(barrier+' between fighters')
}
for(const kind of ['cycle','mountain','roadster','vendor','rickshaw']){
  for(const hp of [1,4,45])if(vehicleDamage(kind,false,12,hp)>=hp)faults.push(kind+' at '+hp+' hp')
}
assert.deepEqual(faults,[])
console.log('Lethal strikes, fleeing, protected roles, speed thresholds, wall fit, passing, persistence, cap and slot reuse passed.')
