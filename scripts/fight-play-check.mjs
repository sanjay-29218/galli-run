// Fights the two bag thieves in six ways, 60 times each, without a renderer: mashing one key must
// not be enough, and playing with thought (or with the two touch buttons) must win.
import assert from 'node:assert/strict'
import {streetFights} from '../src/fight-game.js'
import {valley} from './load.mjs'
import {newSession} from '../src/session.js'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
const ui=()=>({style:{setProperty(){}},classList:{add(){},remove(){},toggle(){},contains:()=>false},setAttribute(){},addEventListener(){},appendChild(){},remove(){}})
globalThis.document={getElementById:ui,createElement:ui}
const data=valley(),index=cityIndex(data,places),session=newSession(data,index),at=[224,-953]
// Hands and eyes are never regular: seeded, so a run can be repeated.
let seed=1
const chance=()=>(seed=seed*16807%2147483647)/2147483647
// The nearest first: that is whom one looks at.
const near=(foes,p)=>foes.sort((a,b)=>Math.hypot(a.at[0]-p[0],a.at[1]-p[1])-Math.hypot(b.at[0]-p[0],b.at[1]-p[1]))
const threat=foes=>foes.find(f=>['left','right','kick'].includes(f.action)&&f.t<.6)
// Each: the seconds it takes to react, how often something is missed, and what is pressed or held.
const thinking=foes=>{const f=foes[0];return threat(foes)?[null,true]:[f?.guard?'kick':'punch']}
const ways={
  punches:[.2,0,()=>['punch']],kicks:[.2,0,()=>['kick']],
  thoughtful:[.22,.08,thinking],beginner:[.36,.33,thinking],
  // The two buttons on a phone.
  touch:[.25,.12,foes=>threat(foes)||foes[0]?.guard?[null,true]:['punch']],
  nothing:[.2,0,()=>[]]
}
const seen={}
for(const [name,[slow,miss,way]] of Object.entries(ways)){
  let won=0,time=0,left=0
  for(let n=0;n<60;n++){
    const pool=['M02','M03','M07','M08','M15','M17'].map((kind,id)=>({id,kind,gender:'male',live:false,at:null,pos:[0,0],root:{visible:false},player:{crossFade(){}}}))
    const job={fight:2,target:at,defeated:0},state={job}
    const world={combat:{fx:{burst(){}},inView:()=>false},crowd:{all:()=>pool,play(){}},cars:()=>[],park(){},shoo(){}}
    const jobs={state:()=>state.job,knockout:()=>0}
    session.visit(at,n*.5)
    const f=streetFights({session,world,index,jobs,audio:{play(){}},notify(){},places,release(){},way:{clear(){}}})
    const late=[];let t=0,next=0,look=0,act=[]
    for(;t<60&&job.defeated<2&&!f.incapacitated();t+=1/60){
      late.push(near(f.inspect().foes,session.state().pos));if(late.length>slow*60)late.shift()
      // A new look at things a few times a second; what is missed leaves the hands doing what they did.
      if(t>=look){look=t+.05+.1*chance();if(chance()>=miss)act=way(late[0])}
      if(act[0]&&t>=next){f.input(act[0]);next=t+.13+.14*chance()}
      f.tick(1/60,session.state(),undefined,!!act[1])
    }
    if(job.defeated===2){won++;time+=t;left+=f.inspect().hp}
    state.job=null;f.reset()
  }
  seen[name]=won
  console.log(name.padEnd(11),won+'/60 won',won?'in '+(time/won).toFixed(1)+' s with '+Math.round(left/won)+' health left':'')
}
assert(seen.punches<=12&&seen.kicks<=6&&seen.nothing===0,'one key is enough')
assert(seen.thoughtful>=52&&seen.touch>=54&&seen.beginner>=48,'thinking does not pay')
