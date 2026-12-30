// Saves of older builds, broken ones, and a page reloaded in the middle of a job: the game opens,
// money and medals stay, every job can start, and a chapter goes on from its last stop.
import assert from 'node:assert/strict'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {network} from '../src/navigation.js'
import {within} from '../src/survey.js'
import {places} from '../src/places/index.js'
import {createMissions} from '../src/missions.js'
const data=valley(),index=cityIndex(data,places),graph=network(data.nodes,data.roads,within(data))
let text='{}'
const save={get:()=>JSON.parse(text),set:o=>{text=JSON.stringify(o)}}
const open=value=>{text=JSON.stringify(value);return createMissions({data,index,graph,places,save})}
const player=(at,more={})=>({pos:at.slice(0,2),y:0,speed:0,heading:0,vehicle:null,airborne:false,crash:0,cars:[],...more})
const odd=[null,7,'x',[],{},{money:-4,seed:'a',rides:1.5,rank:1e9},{records:null,flags:null,stamps:null,wardrobe:null,checkpoint:null},
  {records:[],flags:'yes',stamps:{},wardrobe:[],checkpoint:7},{records:{thieves:{best:'fast',medal:'gold'},gone:{best:3,medal:'gold'}}},
  {wardrobe:{owned:'all',wear:7}},{wardrobe:{owned:['scooter','removed'],wear:{head:'removed'}}},
  {checkpoint:{id:'gone',step:2,time:9}},{flags:Array(38).fill(true)},{flags:Array(400).fill(true),stamps:Array(90).fill(true)}]
let starts=0
for(const value of odd){
  const m=open(value)
  assert(Number.isSafeInteger(m.money)&&m.money>=0,JSON.stringify(value))
  assert(m.list().every(j=>!j.done||Number.isFinite(j.best)||['flags','wonders'].includes(j.kind)))
  for(const j of m.list()){
    if(!j.unlocked||!m.start(j.id))continue
    starts++
    assert(m.state().target.every(Number.isFinite),j.id)
    m.update(.1,player(m.state().target,{vehicle:j.vehicle}))
    m.quit()
  }
}
// What was earned survives a save and a load, together with fields this build does not know.
const old={money:1234,seed:5,rides:3,rank:2,future:{a:1},records:{thieves:{best:41.5,medal:'silver'},gone:{best:3,medal:'gold'}}}
let m=open(old)
const thieves=m.list().find(j=>j.id==='thieves')
assert(m.money===1234&&thieves.done&&thieves.medal==='silver')
m.knockout()
const kept=JSON.parse(text)
assert.equal(kept.money,1209);assert.deepEqual(kept.future,{a:1});assert.deepEqual(kept.records.gone,old.records.gone)
// Loading the current journal and using each new system must keep the other entries.
m=open({...old,dharahara:{seen:'bad',climbed:true}})
assert.deepEqual(m.tower(),[]);assert.equal(m.tower('climb'),0)
m.wallet.saveWork({count:4});m.wallet.keep({cars:[{kind:'taxi'}]})
for(const bad of [NaN,Infinity,-1,2000])assert.equal(m.spend(bad),false)
assert(!m.pay(-1300)&&!m.wallet.pay(NaN))
assert(m.pay(10)&&m.spend(45)&&m.pay(-20))
assert.equal(m.tower(0,1),100)
m=open(JSON.parse(text))
assert.equal(m.tower(0,1),0);assert.equal(m.money,1279)
assert.deepEqual(m.wallet.work,{count:4});assert.deepEqual(m.wallet.saved.cars,[{kind:'taxi'}])
assert.deepEqual(JSON.parse(text).future,old.future)
// Every chapter: play to a stop in the middle, close the page there, open it again.
let resumed=0
const chapters=createMissions({data,index,graph,places,save:{get:()=>({}),set(){}}}).list().filter(j=>j.chapter)
for(const [i,chapter] of chapters.entries()){
  const records=Object.fromEntries(chapters.slice(0,i).map(j=>[j.id,{best:10,medal:'gold'}]))
  m=open({money:50,records});m.events.length=0
  const job=m.list().find(j=>j.id===chapter.id)
  assert(job.unlocked,job.id+' locked');assert(m.start(job.id))
  const reach=()=>{
    const before=m.state()?.step
    for(let t=0;t<120&&m.state()?.step===before;t+=.25){
      const s=m.state(),[x,z,y]=s.target,goal=job.steps[s.step-1]
      m.update(.25,player([x,z],{vehicle:job.vehicle,heading:goal.heading??0,y:goal.alt?y:0,airborne:!!goal.alt,speed:goal.gate?6:0}))
    }
    return m.state()?.step!==before
  }
  if(job.steps.length<2)continue
  if(!reach()||!m.state())continue
  const at=m.state().step,money=m.money
  if(!JSON.parse(text).checkpoint)continue
  // The page goes away here, with no goodbye.
  m=createMissions({data,index,graph,places,save})
  const again=m.list().find(j=>j.id===job.id)
  assert.equal(m.state(),null);assert.equal(m.money,money);assert(again.resume,job.id+' forgot its stop')
  assert(m.start(job.id));assert.equal(m.state().step,at,job.id+' starts over')
  if(job.vehicle)assert.equal(m.request.give,job.vehicle)
  // A knockout ends the attempt, not the progress.
  m.knockout();assert.equal(m.state(),null);assert(m.list().find(j=>j.id===job.id).resume)
  resumed++
}
assert(resumed>=chapters.length/2,'only '+resumed+' of '+chapters.length+' chapters could be resumed')
console.log(odd.length+' old or broken saves, '+starts+' job starts, '+resumed+' of '+chapters.length+' chapters continued after a reload')
