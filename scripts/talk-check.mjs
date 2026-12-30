// People who talk (src/talk): both languages, no doubled lines, everybody has something to say, the
// same seed is the same person, and directions that lead there when followed to the letter.
//   node scripts/talk-check.mjs [lines|ways]   the two parts stand alone and can run side by side
import assert from 'node:assert/strict'
import {LINES,pick,fill,holds} from '../src/talk/lines.js'
import {identity,trades} from '../src/talk/who.js'
import {path,steps,choices,same,tell,round,digits} from '../src/talk/ways.js'

const part=process.argv[2]
if(part!=='ways')lines()
if(part!=='lines')await directions()

function lines(){
assert.ok(LINES.length>=700,LINES.length+' lines')
const seen=new Map(),known=new Set(['place','pay','price','m'])
for(const l of LINES){
  assert.match(l.ne??'',/[\u0900-\u097f]/,'no Nepali: '+l.en)
  assert.match(l.en??'',/[a-z]/i,'no English: '+l.ne)
  assert.ok(!/[\u0900-\u097f]/.test(l.en),'mixed: '+l.en)
  for(const text of [l.ne,l.en]){assert.ok(!seen.has(text),'twice: '+text);seen.set(text,l);assert.ok(text.length<=92,'long: '+text)}
  const slots=t=>[...t.matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort().join()
  assert.equal(slots(l.ne),slots(l.en),l.en)
  for(const [,k] of l.ne.matchAll(/\{(\w+)\}/g))assert.ok(known.has(k),k)
}
// Children never hear or say anything of blood and fights, and have every act they need.
const acts=['hello','chat','plan','bye','no','where','rumour','joke']
const child=new Set(['photo','child','again','wronged'])
for(const act of ['ask','reach']){
  const replies=LINES.filter(l=>l.act===act&&holds(l,child))
  assert.ok(replies.length&&replies.every(l=>!l.en.match(/\{pay\}|money|Rs /)),act+' must be unpaid for a child')
}
assert.ok(!LINES.some(l=>l.act==='hello'&&l.tags.some(g=>g.includes('wronged'))&&holds(l,child)))
for(const trade of Object.keys(trades)){
  const tags=new Set([trade,trade==='child'?'child':'adult',...(/child|tourist|monk/.test(trade)?[]:['local'])])
  for(const act of acts)assert.ok(pick(act,tags),trade+' has no '+act)
  assert.ok(LINES.filter(l=>l.tags.some(t=>t.includes(trade))).length>=5,trade)
}
assert.deepEqual(fill({id:1,ne:'क {place}',en:'a {place}'},{place:['असन','Asan']}),{id:1,ne:'क असन',en:'a Asan'})

// People.
const kinds=['M02','M03','M05','M07','M08','M14','M15','M17','F02','F03','F05','F06','F08','F14','C01','C02','C03','C04']
const names=new Set()
for(const kind of kinds)for(let seed=1;seed<400;seed++){
  const gender=kind[0]==='F'||kind==='C03'||kind==='C04'?'female':'male',a=identity(kind,gender,seed)
  assert.deepEqual(a,identity(kind,gender,seed))
  assert.ok(a.name.every(Boolean)&&a.work.length===2&&a.age>5&&a.age<90)
  if(kind[0]==='C')assert.ok(a.trade==='child'&&a.age<15)
  else assert.ok(a.age>=18)
  names.add(a.name[1])
}
assert.ok(names.size>300,names.size+' names')
assert.equal(digits(120),'१२०');assert.equal(round(118),100)
console.log(LINES.length,'lines ·',names.size,'names')
}

// Directions on 500 random pairs. A walker who knows nothing but the words follows them.
async function directions(){
const [{valley},{network,field,length},{within},{cityIndex},{places}]=await Promise.all([import('./load.mjs'),import('../src/navigation.js'),
  import('../src/survey.js'),import('../src/spatial.js'),import('../src/places/index.js')])
const data=valley(),index=cityIndex(data,places),graph=network(data.nodes,data.roads,within(data))
const home=field(graph,data.stops[0]).cost,open=l=>Number.isFinite(home[l.from])&&graph.edges[l.from].has(l.to)
let seed=7;const random=()=>(seed=Math.imul(seed^seed>>>15,2246822519)+0x9e3779b9|0,(seed>>>0)/2**32)
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),aim=(a,b)=>Math.atan2(b[0]-a[0],a[1]-b[1])
function walk(way,list,log){
  let at=way.points[0],came=way.came,n=way.nodes[0]??null,course=aim(at,way.points[1]),k=0,left=list[0].metres
  for(let hop=0;hop<3000;hop++){
    if(n===null)return at
    const p=graph.nodes[n],d=length(at,p)
    if(left<d-.05){const f=left/d;return [at[0]+(p[0]-at[0])*f,at[1]+(p[1]-at[1])*f]}
    left-=d
    if(d>.05)course=aim(at,p)
    at=p
    const ways=choices(graph,n,course,came)
    let next
    if(list[k].turn&&left<.05){
      const s=list[k],sign=s.turn==='right'?1:-1,like=same(ways,sign*({bear:.3,turn:1.5,sharp:2.8})[s.size])
      next=like[s.nth];left=list[++k].metres
    }else{
      if(left<.05)return at
      next=ways.reduce((a,b)=>!a||Math.abs(b.angle)<Math.abs(a.angle)?b:a,null)
    }
    if(!next)return at
    log?.push([n,next.to,+next.angle.toFixed(2),ways.map(c=>c.to+':'+c.angle.toFixed(2)).join(' '),+left.toFixed(1)]);came=n;n=next.to
  }
}
let pairs=0,turns=0,wrong=0
const took=[]
while(pairs<500){
  const a=[random()*12000-4000,random()*9000-4000],r=150+random()*1000,h=random()*6.283,b=[a[0]+Math.sin(h)*r,a[1]+Math.cos(h)*r]
  const from=index.closest(...a,open),to=index.closest(...b,open)
  if(!from||!to||from.d>60||to.d>60)continue
  const t=performance.now(),way=path(graph,from,to),list=way&&steps(graph,way);took.push(performance.now()-t)
  if(!way)continue
  pairs++;turns+=list.length-1
  // The same length as the game's own way finding.
  if(pairs%50===0){
    const {lane:l,t:u}=to,goal=field(graph,l.from).cost,other=field(graph,l.to).cost,d=Math.sqrt(l.d2),e=Math.sqrt(from.lane.d2)
    const best=Math.min(...[[from.lane.from,from.t*e],[from.lane.to,(1-from.t)*e]].flatMap(([n,c])=>[goal[n]+c+u*d,other[n]+c+(1-u)*d]))
    if(from.lane.id!==to.lane.id)assert.ok(Math.abs(best-way.metres)<.5,best+' '+way.metres)
  }
  assert.ok(Math.abs(list.reduce((n,s)=>n+s.metres,0)-way.metres)<.5)
  const end=walk(way,list),goal=way.points.at(-1)
  if(length(end,goal)>2){wrong++;if(wrong<6){const log=[];walk(way,list,log);const i=log.findIndex(([,to],k)=>to!==way.nodes[k+1]);console.log('off the way at',i,'of',way.nodes.length,JSON.stringify(log[i]),'wanted',way.nodes[i+1],list.map(s=>s.metres.toFixed(1)+(s.turn??'')+(s.size??'')).join(' '))}if(wrong<6)console.log('lost',from.lane.id,'to',to.lane.id,length(end,goal).toFixed(1),'m off,',list.length,'steps')}
  // The words say what the steps say.
  const said=tell(list,way.points,{facing:aim(way.points[0],way.points[1]),most:99})
  const words=said.en.replace(/^To your \w+/,'').replace(/it is on your \w+/i,'').match(/\b(left|right)\b/g)??[]
  assert.deepEqual(words,list.filter(s=>s.turn).map(s=>s.turn),said.en)
  assert.deepEqual(said.ne.replace(/^(देब्रे|दायाँ)तिर/,'').replace(/(देब्रे|दायाँ)पट्टि/,'').match(/देब्रे|दायाँ/g)??[],words.map(w=>w==='left'?'देब्रे':'दायाँ'))
  assert.ok(said.ne.length&&!/undefined|NaN/.test(said.ne+said.en))
}
assert.equal(wrong,0,wrong+' of 500 ways lead elsewhere')
console.log(pairs,'ways,',(turns/pairs).toFixed(1),'turns each,',took.sort((a,b)=>a-b)[took.length>>1].toFixed(1),'ms, 19 of 20 under',took[took.length*.95|0].toFixed(1),'ms')
}
