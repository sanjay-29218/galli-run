import assert from 'node:assert/strict'
import {advance,attack,defend,fighter,hitAdult,nearestTarget,react,strikes,vulnerable} from '../src/fight.js'
import {health,fallDamage,recovery} from '../src/health.js'
import {severity,sprung} from '../src/crash.js'
import {streetFights} from '../src/fight-game.js'
import {avoid} from '../src/footwork.js'
import {begin,advance as drive} from '../src/vehicles.js'
import {valley} from './load.mjs'
import {newSession} from '../src/session.js'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {createMissions} from '../src/missions.js'

const hp=health()
assert.equal(hp.hp,100)
hp.hurt(21);hp.tick(7);assert.equal(hp.hp,79)
hp.tick(2);assert.equal(hp.hp,87)
hp.hurt(101);assert.equal(hp.hp,0);assert(!hp.hurt(1))
assert(!hp.tick(3));assert(hp.tick(.7));assert.equal(hp.hp,100)
assert.equal(fallDamage(6),0);assert(fallDamage(13)>10)
assert(recovery([430,90],places).name)
assert(places.some(p=>p.name===recovery([12000,3300],places).name))
const h=fighter(),hits=[]
for(let i=0;i<3;i++)attack(h,'punch')
for(let i=0;i<129;i++)advance(h,1/60,k=>{assert.equal(h.t,strikes[k].contact);assert.equal(h.finisher,hits.length===2);hits.push(k)})
assert.deepEqual(hits,['left','right','kick'])
h.guard=true;assert.equal(defend(h,'left'),'block')
assert.equal(defend(h,'left',false),'hit')
react(h,'dodge',.43);assert.equal(defend(h,'right'),'miss')
const adult={kind:'M02',fight:{...fighter(true),hp:59},live:true,at:[0,-1]}
for(const data of [{elder:true},{role:{who:'guide'}},{child:true},{monk:true},{worshipper:true},{animal:true},{kind:'C01'},{kind:'M14'},{kind:'dog'},{job:{type:'offer'}},{task:'wheel'},{task:'touch'},{task:'pray'}]){
  const w={...adult,...data}
  assert(!vulnerable(w));assert.equal(hitAdult(w,'kick'),'miss');assert.equal(w.fight.hp,59)
}
assert.equal(nearestTarget([adult], [0,0],0,1.5,()=>true),adult)
assert(!nearestTarget([adult],[0,0],Math.PI,1.5,()=>true))
assert(!nearestTarget([adult],[0,0],0,1.5,()=>false))
for(const k of hits)assert.equal(hitAdult(adult,k),'hit')
assert.equal(adult.fight.hp,0);assert.equal(adult.fight.action,'dead')
assert.equal(severity('bike',15.2).thrown,false)
assert.equal(severity('bike',15.3).thrown,true)
assert.equal(severity('car',25).thrown,false)
for(const kind of ['taxi','moto','scooter','cargo','cycle','bus']){
  const r=begin(kind,[0,0],.18);r.v=11
  let peak=0
  for(let i=0;i<40;i++){
    const res=drive(r,1/60,{},(x,z,radius)=>[x,Math.max(z,-6+radius)])
    peak=Math.max(peak,res.crash)
  }
  assert(peak>8.33,kind+' impact '+peak);assert(r.v<0&&r.shock)
  assert.notEqual(sprung(r),r)
}
const data=valley(),index=cityIndex(data,places),session=newSession(data,index)
// Walk off a six-metre ledge, including the last 45 cm where a step used
// to cancel vertical velocity before an impact could be emitted.
let ledge=6
const drop=newSession(data,{...index,raised:()=>ledge},session.graph)
drop.visit([-254,205]);ledge=0
for(let i=0;i<90;i++)drop.step(1/60)
const landings=drop.events.filter(([event])=>event==='land')
assert.equal(landings.length,1)
assert(fallDamage(landings[0][1])>18)
assert.equal(drop.state().y,0)
const saved={money:41},jobs=createMissions({data,index,graph:session.graph,places,save:{get:()=>saved,set:x=>Object.assign(saved,x)}})
assert(jobs.start('thieves'))
assert.equal(jobs.knockout(),25);assert(!jobs.state());assert.equal(saved.money,16)
const ui={style:{},classList:{add(){},remove(){},toggle(){},contains:()=>false},setAttribute(){}}
globalThis.document={getElementById:()=>ui}
let parked
const pool=[],calls=[]
const world={combat:{fx:{burst(){}}},crowd:{all:()=>pool,play(){}},cars:()=>[],park:(...args)=>parked=args}
const fights=streetFights({session,world,index,jobs,audio:{play:name=>calls.push(name)},notify(){},places})
session.mount('moto',[-254,205],0)
// A knock at 45 km/h hurts, but one stays on the bike.
fights.crash(12.5)
assert.equal(session.state().ride?.kind,'moto');assert(fights.inspect().hp<100&&!fights.incapacitated())
fights.reset()
fights.crash(16)
assert.equal(session.state().ride,null);assert.equal(fights.inspect().hero.action,'tumble')
assert.equal(parked[0],'moto');assert(parked[5])
for(let i=0;i<150;i++)fights.tick(1/60,session.state())
assert(!fights.incapacitated());assert(fights.inspect().hp<100)
const [kind,x,z,turn]=parked
assert(Math.hypot(session.state().pos[0]-x,session.state().pos[1]-z)<2)
session.mount(kind,[x,z],Math.PI-turn)
assert.equal(session.state().ride.kind,'moto')
fights.reset()
const car={speed:11,kind:'taxi',heading:Math.PI}
fights.crash(11,car)
assert.equal(car.speed,0);assert(car.stunned>0&&calls.includes('horn'))
for(let i=0;i<100;i++)fights.tick(1/60,session.state())
assert(!car.stunned&&!car.roll)
session.abandon();session.visit([-254,205])
fights.reset()
// A first punch must work before either bystander has dodged traffic.
for(const [kind,side] of [['C01',-1],['M14',1]]){
  const at=[-254+side*.6,204.2]
  pool.push({live:true,kind,child:kind==='C01',monk:kind==='M14',at,pos:at.slice()})
}
calls.length=0
fights.input('punch')
for(let i=0;i<30;i++){
  fights.tick(1/60,session.state())
  for(const w of pool)avoid(w,session.state().pos,1/60,null,null,()=>null,()=>true,false)
}
assert.deepEqual(calls,['whoosh'],'missing a punch plays only the swing')
for(const w of pool){
  assert(!w.fight&&!w.injury&&!w.dead)
  assert((w.at[0]+254)*(w.pos[0]+254)>.36&&w.at[1]<204.1,w.kind+' should step away')
}
pool.length=0
fights.reset()
const protectedAdult={live:true,kind:'M14',at:[-254,204],pos:[-254,204],root:{}}
pool.push(protectedAdult)
calls.length=0
fights.input('kick')
for(let i=0;i<50;i++)fights.tick(1/60,session.state())
assert.deepEqual(calls,['whoosh'],'missing a kick plays only the swing')
assert(protectedAdult.jump&&!protectedAdult.fight)
session.mount('taxi',[-254,205],0)
fights.tick(1/60,{...session.state(),speed:11})
assert(!protectedAdult.fight)
// Killed on the ground beside the airfield: the aircraft stays there and stays on the map.
// Killed in the air: it goes home.
pool.length=0
for(const [kind,y,home] of [['heli',0,0],['heli',60,1]]){
  const marks=[],homes=[]
  const last=streetFights({session,world,index,jobs,audio:{play(){}},notify(){},places,release(){},way:{clear(){}},goHome:a=>homes.push(a.kind),parkAir:(...a)=>marks.push(a)})
  session.abandon();session.visit([4955,505]);session.mount(kind,[4955,505],0,y);parked=null
  session.state().ride.landed=!y
  assert.equal(!session.leavable(),!!home)
  for(let i=0;i<9&&!last.down;i++){last.crash(30);for(let j=0;j<30&&!last.down;j++)last.tick(1/60,session.state())}
  assert(last.down);assert.equal(session.state().ride,null)
  assert.equal(homes.length,home);assert.equal(marks.length,1-home);assert.equal(!!parked,!home)
}
console.log('Health, knockout and fee, combo, defence, protected roles and first dodge, 6 vehicles, ejection and remount passed.')

// Record the hero's actual pose from inside each audio callback. The target
// stays in reach throughout the queued combination, including hit stops.
{
  const s={pos:[0,0],heading:0},w={id:2,live:true,kind:'M02',at:[0,-1],injury:150}
  const stage={appendChild(){},classList:{toggle(){}}},sounds=[]
  const saved=globalThis.document
  globalThis.document={getElementById:()=>stage,createElement:()=>({remove(){}})}
  try{
    const game=streetFights({
      session:{state:()=>s,nudge(){}},world:{combat:{fx:{burst(){}}},crowd:{all:()=>[w],play(){}}},
      index:{level:()=>0,inside:()=>false,wet:()=>false},jobs:{state(){}},
      audio:{play(name,{gain}={}){sounds.push({name,gain,...game.inspect().hero})}}
    })
    for(let i=0;i<3;i++)game.input('punch')
    for(let i=0;i<110;i++){
      w.at=[0,-1]
      if(w.fight)w.fight.wait=3
      game.tick(1/60,s)
    }
    const impacts=sounds.filter(e=>e.name==='punch'||e.name==='kickHit')
    assert.deepEqual(impacts.map(e=>[e.name,e.action,e.t]),[['punch','left',.16],['punch','right',.21],['kickHit','kick',.32]])
    assert(impacts[2].gain>impacts[1].gain)
    const swings=sounds.filter(e=>e.name==='whoosh')
    assert.equal(swings.length,3)
    assert(swings.every((e,i)=>e.action===impacts[i].action&&e.t<impacts[i].t))
  }finally{globalThis.document=saved}
}
