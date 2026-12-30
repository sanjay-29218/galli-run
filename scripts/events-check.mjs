// The rules of src/events, without a picture: the calendar, months of small events all over the
// valley, and whether every place and way of a festival is free. About ten seconds.
import {readFileSync} from 'node:fs'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {extras} from '../src/landmarks/index.js'
import {network} from '../src/navigation.js'
import {festivals,festivalOn,nepalDay} from '../src/events/calendar.js'
import {planner,mapGround,KINDS,NAMES,reach,inHours,WIND} from '../src/events/planner.js'
import {PATHS,FIRES,SWINGS,RINGS,way} from '../src/events/festivals.js'
import {roles} from '../src/events/roles.js'
let bad=0;const wrong=(...a)=>{bad++;if(bad<40)console.log('WRONG',...a)}
// 1. Calendar.
const known={20260926:'indra',20260425:'rato',20260501:'buddha',20270414:'bisket',20260302:'holi',20261020:'dashain',20260218:'losar',20260215:'shivaratri',20261229:undefined}
for(const [d,id] of Object.entries(known))if(festivalOn(+d)?.id!==id)wrong('day',d,festivalOn(+d)?.id,'not',id)
if(nepalDay(Date.UTC(2026,2,1,18,20))!==20260302)wrong('Kathmandu is 5:45 ahead')
for(const f of festivals)for(const [a,b] of f.days??[])if(a>b||String(a).length!==8)wrong(f.id,a,b)
// 2. The people: every role has poses and costumes that exist.
const costume=readFileSync('src/events/costumes.js','utf8'),poses=readFileSync('src/events/people.js','utf8'),scenes=readFileSync('src/events/festivals.js','utf8')+readFileSync('src/events/street.js','utf8')
for(const [name,r] of Object.entries(roles))for(const w of r.with??[])if(!new RegExp('\\b'+w+'\\b').test(costume))wrong('role',name,'wears unknown',w)
for(const [,name] of scenes.matchAll(/person\('(\w+)'/g))if(!roles[name])wrong('unknown role',name)
for(const [,name] of scenes.matchAll(/\['(\w+)','(?:walk|horn|drum|cymbal|tuba|lift|carry|dance|clap)',[-\d]/g))if(!roles[name])wrong('unknown role',name)
// The pack gets only these parts of three.js (src/events/load.js).
const kit=readFileSync('src/events/load.js','utf8')+readFileSync('src/three-kit.js','utf8')
for(const file of ['index','people','costumes','things'])for(const [,name] of readFileSync('src/events/'+file+'.js','utf8').matchAll(/\bT\.(\w+)/g))if(!new RegExp('[{, ]'+name+'[,:}]').test(kit.replace(/\n/g,' ')))wrong(file+'.js needs T.'+name)
// 3. The map.
const data=valley();data.add(extras)
const index=cityIndex(data,places),graph=network(data.nodes,data.roads,null,true),ground=mapGround({index,nodes:data.nodes,edges:graph.edges})
const wide=(x,z)=>{let r=0;while(r<9&&!index.inside(x,z,r+.15))r+=.15;return r}
const need={indra:1.5,rato:1.9,bisket:2.1,queue:1.1,buddha:1.6}
for(const [id,p] of Object.entries(PATHS)){
  const w=way(p);let least=99,at,rise=0,last=index.level(...w.at(0))
  for(let s=0;s<=w.length;s+=.5){const q=w.at(s),r=wide(q[0],q[1]),y=index.level(q[0],q[1]);if(r<least){least=r;at=[...q]}if(index.wet(q[0],q[1]))wrong(id,'in water',q);rise=Math.max(rise,Math.abs(y-last));last=y}
  console.log('Way',id,w.length.toFixed(0)+' m, narrowest',least.toFixed(2),'m from the middle at',at.slice(0,2).map(v=>v.toFixed(0)).join(','),'step',rise.toFixed(2))
  if(least<need[id])wrong(id,'too narrow')
  if(rise>.45)wrong(id,'a step of',rise)
}
const clear=(name,[x,z],r)=>{const n=wide(x,z);if(n<r||index.wet(x,z))wrong(name,[x,z],'has only',n.toFixed(2),'of',r);const hit=index.nearest(x,z);if(hit&&hit.d<hit.lane.w/2&&hit.lane.k>=2)wrong(name,'stands on',hit.lane.name)}
FIRES.forEach((q,i)=>clear('fire '+i,q,2.2));for(const [n,l] of Object.entries(SWINGS))l.forEach(q=>clear('swing '+n,q,4.5))
for(const [n,r] of Object.entries({holi:6,losar:4.2,lakhe:3.2,pole:.8}))clear('ring '+n,RINGS[n],r)
// 4. Two months of play in ten places: never two on one spot, none in a wall or in water, none
// near a job, each in its hours, and everything clears up.
let seed=7;const random=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
const count=Object.fromEntries(NAMES.map(n=>[n,0]));let begun=0,longest=0
const part=process.argv[2]?+process.argv[2]:null
const homes=[[-330,262],[318,-151],[5188,-1672],[1573,3634],[11852,3850],[3860,-430],[211,400],[1250,3543],[-734,-3144],[2300,900]].filter((_,i)=>part==null||i%2===part)
for(const home of homes){
  const plan=planner({ground,random}),pos=[...home],zone=[{x:home[0]+30,z:home[1],r:25}];let hour=5+6*random(),live=new Map(),job=null
  for(let t=0;t<7000;t+=.5){
    hour=(hour+.5/60)%24;if(t%600===0)job=random()<.4?{at:[pos[0]+40,pos[1]+20]}:null
    pos[0]=home[0]+60*Math.sin(t/170);pos[1]=home[1]+60*Math.cos(t/210)
    const c={pos,hour,rain:t%2400<300?.6:0,month:7,job,zones:t%3000<1000?zone:[],seen:()=>false}
    const {begun:b,ended}=plan.step(.5,c)
    for(const e of b){
      begun++;count[e.kind]++;live.set(e.id,t);const k=KINDS[e.kind]
      if(!inHours(e.kind,hour))wrong(e.kind,'at',hour)
      if(job&&(k.block||k.walks||k.area))wrong(e.kind,'during a job')
      if(job&&Math.hypot(e.x-job.at[0],e.z-job.at[1])<30)wrong(e.kind,'on the job')
      for(const z of c.zones)if(Math.hypot(e.x-z.x,e.z-z.z)<z.r)wrong(e.kind,'in a festival')
      for(const o of plan.active)if(o!==e&&Math.hypot(o.x-e.x,o.z-e.z)<reach(o)+reach(e))wrong(e.kind,'on',o.kind)
      for(let u=-k.half[0];u<=k.half[0];u+=.5)for(const v of [-k.half[1],0,k.half[1]]){const x=e.x+e.dx*u-e.dz*v,z=e.z+e.dz*u+e.dx*v;if(index.inside(x,z,.05)||index.wet(x,z)){wrong(e.kind,'in a wall or water at',[x,z]);u=99;break}}
      if(k.block&&e.pass<2.5)wrong(e.kind,'blocks the street')
      for(const [x,z] of e.path??[])if(index.inside(x,z,.6)||index.wet(x,z)){wrong(e.kind,'walks into',[x,z]);break}
    }
    for(const e of ended){longest=Math.max(longest,t-live.get(e.id));live.delete(e.id)}
  }
  const old=[...plan.active];plan.clear();plan.step(.5,{pos,hour:3,rain:0,month:1,job:null,zones:[],seen:()=>false});if(old.some(e=>plan.active.includes(e)))wrong('left behind')
}
if(longest>330+WIND)wrong('one stood for',longest,'s')
console.log(begun,'events, longest',longest,'s',JSON.stringify(count))
for(const n of NAMES)if(!count[n]&&part==null)wrong(n,'never happened')
console.log(bad?bad+' WRONG':'Events check passed.');process.exitCode=bad?1:0
