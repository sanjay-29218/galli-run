// node scripts/long-play-check.mjs [first seed] [sessions] [--districts] [--minutes m] [--out folder]
// node scripts/long-play-check.mjs --replay trace.json [--shrink] [--rule name]
// --prove seed plants faults in the live game. Nothing here needs a browser.
import {writeFileSync,readFileSync,mkdirSync} from 'node:fs'
import {parseArgs} from 'node:util'
const {positionals,values}=parseArgs({allowPositionals:true,options:{
  districts:{type:'boolean'},shrink:{type:'boolean'},minutes:{type:'string'},out:{type:'string'},
  replay:{type:'string'},prove:{type:'string'},rule:{type:'string'}
}})
const {shrink:shrinking,districts,replay,rule:only,out='checks/long-play'}=values
const first=Number(positionals[0]??1),count=Number(positionals[1]??(districts?56:1))
const minutes=Number(values.minutes??0),prove=Number(values.prove??0)
const valid=n=>Number.isSafeInteger(n)&&n>=0
if(!valid(first)||!valid(count)||!count||!valid(first+count)||positionals.length>2||
   !valid(prove)||values.prove&&!prove||!Number.isFinite(minutes)||minutes<0||
   (replay||prove)&&(positionals.length||districts||minutes)||replay&&prove){
  console.error('Expected a non-negative integer seed and a positive session count, or --replay file or --prove seed.')
  process.exit(2)
}
// Keep a real clock. The game replaces performance with a clock advanced by the player.
const clock=performance,t0=clock.now()
const {plan,districtPlan,play,shrink,totals}=await import('./long-play.mjs')
mkdirSync(out,{recursive:true})
const name=(rule,seed)=>out+'/'+rule.replace(/\W+/g,'-').slice(0,40)+'-'+seed
const write=(file,data)=>writeFileSync(file+'.json',JSON.stringify(data))
async function reduce(P,rule){
  const result=await shrink(P,rule)
  if(!result.fault)throw Error('Could not reproduce '+rule+' for seed '+P.seed)
  const file=name(rule,P.seed)+'-small'
  write(file,{rule,...result})
  console.log(rule,'reduced to',result.plan.steps.length,'habits,',result.fault.frame,'pictures ·',file+'.json')
}
if(replay){
  const saved=JSON.parse(readFileSync(replay)),P=saved.plan??saved
  const faults=(await play(P)).filter(f=>!only||only===f.rule)
  for(const f of faults)console.log(JSON.stringify(f))
  if(shrinking&&faults.length)await reduce(P,only??faults.find(f=>f.rule===saved.rule)?.rule??faults[0].rule)
  console.log(faults.length?'FAIL':'ok')
  process.exit(faults.length?1:0)
}
// Do the rules see anything at all? Each of these breaks the game on purpose, for a moment.
if(prove){
  const walk={seed:prove,where:.31,far:false,fps:30,hour:11,weather:0,money:500,view:0}
  const quiet=t=>({...walk,steps:[{do:'wait',t}]})
  // Prove visibility rules with a walker in the centre of the picture for several
  // samples. A random pedestrian can turn a corner between the two observations.
  function walker(vanish){
    let actor
    return (g,t)=>{
      if(t<4||t>7)return
      const {world}=g
      if(!actor){
        const [x,z]=g.session.state().pos,h=world.yaw
        actor={id:'probe',kind:'walker',live:true,at:[x+2*Math.sin(h),z-2*Math.cos(h)]}
        world.list=[...world.list,actor]
      }
      if(t>6&&!done){
        done=true
        if(vanish)actor.live=false
        else actor.at=[actor.at[0]+2.5*Math.sin(world.yaw),actor.at[1]-2.5*Math.cos(world.yaw)]
      }
    }
  }
  let done
  const once=(g,t,at,fn)=>{if(!done&&t>at&&fn(g)!==false)done=true}
  const plants={
    'person-vanishes':[quiet(30),walker(true)],
    'person-jumps':[quiet(30),walker(false)],
    'vehicle-appears':[quiet(12),(g,t)=>once(g,t,6,()=>{
      const [x,z]=g.session.state().pos,h=g.world.yaw
      g.world.traffic.park('hatch',x+5*Math.sin(h),z-5*Math.cos(h),h)
    })],
    'inside-vehicle':[quiet(12),(g,t)=>once(g,t,5,()=>{g.world.traffic.park('bus',...g.session.state().pos,0)})],
    'stuck':[{...walk,steps:[{do:'walk',t:12,turn:0,pace:'Shift'}]},(g,t)=>once(g,t,4,()=>{const p=g.session.state().pos.slice();g.session.obstacles=()=>[[p[0]+.6,p[1],.4],[p[0]-.6,p[1],.4],[p[0],p[1]+.6,.4],[p[0],p[1]-.6,.4]]})],
    'exception':[quiet(9),(g,t)=>once(g,t,5,()=>{const d=g.world.draw;g.world.draw=(...a)=>{g.world.draw=d;throw Error('planted')}})],
    'not-a-number':[quiet(9),(g,t)=>once(g,t,5,()=>{g.world.cars()[0].x=NaN})],
    'jam':[{...quiet(110),start:[-2707,1423,0]},(g,t)=>once(g,t,5,()=>{const all=g.world.cars().filter(c=>!c.parked).map(c=>({...c}));if(all.length<8)return false;g.world.cars=()=>all})],
    'save':[{...walk,steps:[{do:'garage',item:2},{do:'reload'}]},(g,t)=>once(g,t,0,()=>{const s=localStorage.setItem;localStorage.setItem=(k,v)=>k==='galli-run-1'?0:s(k,v)})],
    'grows-timers':[quiet(9),()=>{for(let i=0;i<9;i++)setTimeout(()=>{},1e6)}]
  }
  let missed=0
  for(const [rule,[P,plant]] of Object.entries(plants)){
    done=false;const f=(await play(P,{trace:plant})).find(f=>f.rule.startsWith(rule));if(!f)missed++
    console.log(f?'seen  ':'MISSED',rule,f?'· '+f.text.slice(0,120):'')
  }
  console.log(missed?'FAIL':'ok');process.exit(missed?1:0)
}
const all=new Map(),make=districts?districtPlan:plan
let seeds=0
const save=()=>write(out+'/'+first,{first,seeds,districts:!!districts,seconds:totals.seconds,
  totals:{...totals,places:[...totals.places]},faults:Object.fromEntries(all)})
// A wall-clock budget on its own runs as many complete seeds as fit. With a count, stop at either limit.
for(let seed=first;(!minutes||!seeds||clock.now()-t0<minutes*6e4)&&
    (minutes&&positionals.length<2||seed<first+count);seed++){
  const P=make(seed),seen=new Set()
  let faults
  try{faults=await play(P)}catch(error){
    write(name('harness',seed),{plan:P,error:error.stack})
    throw error
  }
  seeds++
  for(const f of faults){
    if(only&&f.rule!==only)continue
    if(!all.has(f.rule))all.set(f.rule,[])
    all.get(f.rule).push({seed,...f})
    if(seen.has(f.rule))continue
    seen.add(f.rule)
    const file=name(f.rule,seed)
    write(file,{rule:f.rule,fault:f,plan:{...P,steps:P.steps.slice(0,f.step+1),frames:f.frame}})
    console.log('seed',seed,f.rule,'·',f.text,'·',f.habit,'step',f.step,'at',f.at,'s',JSON.stringify(f.pos),f.ride??'on foot',f.fps+' fps ·',file+'.json')
  }
  save()
}
if(!totals.sessions||!totals.pictures)throw Error('No play was observed')
console.log(`${seeds} sessions, ${(totals.seconds/60).toFixed(1)} minutes of play, ${totals.pictures} pictures, ${totals.places.size} half-kilometre squares, ${((clock.now()-t0)/1000).toFixed(0)} s`)
console.log(Object.entries(totals.events).map(([k,v])=>k+' '+Math.round(v)).join(' · '))
console.log('most:',Object.entries(totals.max).map(([k,v])=>k+' '+v).join(' · '))
for(const [rule,list] of all)console.log(rule,list.length,'times, first seeds',[...new Set(list.map(f=>f.seed))].slice(0,12).join(' '))
if(shrinking)for(const [rule,list] of all)await reduce(make(list[0].seed),rule)
if(all.size){console.log('FAIL');process.exit(1)}
console.log('ok')
