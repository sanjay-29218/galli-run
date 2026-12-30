// The long story and the trekking days without a page: every goal can be stood on and reached from the
// one before it along mapped paths, streets or open water, in this order; times can be kept; answers,
// loads, breath, storm, hunt, light and the saved place do what they say. The two parts can run side by side.
//   sh scripts/pokhara/run scripts/pokhara/saga-check.mjs [ways|rules] [--show]
import assert from 'node:assert/strict'
import {data,index,rise,places} from './real.mjs'
import {network,field,length} from '../../src/navigation.js'
import {openingJobs} from '../../src/missions.js'
import {neighbourhood} from '../../src/jobs-story.js'
import {docks,launch,field as landing,zipTop,zipEnd,boardBoat,row,ashore} from '../../src/pokhara/activities.js'
import {tripWorld} from '../../src/pokhara/trip-world.js'
import {saga,current} from '../../src/pokhara/saga/index.js'
import {cast} from '../../src/pokhara/saga/chapters.js'
const part=process.argv[2]??'all',ways=part!=='rules'
const show=process.argv.includes('--show'),bad=[],fail=(...a)=>bad.push(a.join(' '))
const lake=tripWorld(data,index)
let kept={}
const save={get:()=>structuredClone(kept),set:o=>{kept=structuredClone(o)}}
const open=()=>{const m=openingJobs({data,index,places,save});m.extend(saga(neighbourhood));return m}
let game=open()
const story=()=>game.list().filter(m=>m.saga&&!m.trek),days=()=>game.list().filter(m=>m.trek)
assert.equal(story().length,10);assert.equal(days().length,3)
assert.equal(new Set(game.list().map(m=>m.id)).size,game.list().length,'ids are unique')
assert.deepEqual(story().map(m=>m.unlocked),[true,...Array(9).fill(false)],'one chapter opens the next')

// ---- places and ways
const walk=ways&&network(data.nodes,data.roads),drive=ways&&network(data.nodes,data.roads.map(r=>r[2]>=1?r:[...r.slice(0,4),false]))
const cells=new Map(),cell=(x,z)=>Math.floor(x/64)+','+Math.floor(z/64)
if(ways)data.nodes.forEach((p,i)=>{if(!walk.edges[i].size)return;const k=cell(...p);cells.has(k)?cells.get(k).push(i):cells.set(k,[i])})
function node(g,p){
  let best=-1,d=1e9
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)for(const n of cells.get(cell(p[0]+i*64,p[1]+j*64))??[])
    if(g.edges[n].size){const m=length(p,data.nodes[n]);if(m<d){d=m;best=n}}
  return [best,d]
}
const fields=new Map()
function way(g,a,b){
  const [t,dt]=node(g,b),[s,ds]=node(g,a),key=(g===walk?'w':'d')+t
  if(s<0||t<0)return {metres:Infinity,off:999,path:[]}
  if(!fields.has(key))fields.set(key,field(g,t))
  const f=fields.get(key),path=[]
  if(Number.isFinite(f.cost[s]))for(let n=s;n>=0;n=f.next[n])path.push(data.nodes[n])
  return {metres:f.cost[s]+ds+dt,off:Math.max(ds,dt),path}
}
const under=(x,z)=>index.deep.some(d=>d.under?.(x,z,-3))
function stand(name,t){
  const [x,z]=t.at,q=index.push(x,z,.4)
  if(t.deep){if(!index.deep.length)fail(name,'no cave here');return}
  if(!q||length(q,t.at)>t.radius*.6)fail(name,'nobody can stand at',x,z)
  // A stop of a place is proved by its own check.
  if(index.places.some(p=>p.stops.some(q=>length(q,t.at)<.1)))return
  if(index.wet(x,z)&&!docks.some(d=>length(d.ashore,t.at)<1))fail(name,'is in the water')
}
function hull(name,[x,z]){
  for(let a=0;a<6.28;a+=.35)for(const r of [1.5,3.2])if(!lake.water(x+r*Math.sin(a),z+r*Math.cos(a)))return fail(name,'no room for a boat at',x.toFixed(),z.toFixed())
}
function across(name,a,b){
  const n=Math.ceil(length(a,b)/4)
  for(let i=0;i<=n;i++){const u=i/n;hull(name+' on the way',[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]);if(bad.length>12)return}
}
const nearest=p=>docks.reduce((a,b)=>length(a.ashore,p)<length(b.ashore,p)?a:b)
function journey(m,steps,label){
  // Against the Captain one has to sprint part of the way.
  const foot=m.rival?5.8:4.2
  let at=m.at,water=null,time=0,total=0,out=[]
  stand(label+' start',{at,radius:5})
  for(const [i,t] of steps.entries()){
    const name=label+' '+(i+1)
    if(!t.at.every(Number.isFinite)||!(t.radius>0)||!t.instruction)fail(name,'is not a step')
    if(t.wet||t.trip==='doonga'){
      const from=water??nearest(at).water
      if(!water&&length(nearest(at).ashore,at)>260)fail(name,'the boat is far away:',length(nearest(at).ashore,at).toFixed())
      const to=t.wet?t.at:nearest(t.at).water
      if(t.trip&&length(nearest(t.at).ashore,t.at)>t.radius)fail(name,'does not end at a jetty')
      across(name,from,to);hull(name,to)
      time+=length(from,to)/2.1;total+=length(from,to);water=t.wet?t.at:null
      out.push(Math.round(length(from,to))+' m by boat')
    }else if(t.trip==='zip'){
      const w=way(walk,at,zipTop);if(!(w.metres<1500))fail(name,'no path to the cable',w.metres)
      if(length(t.at,zipEnd)>t.radius)fail(name,'does not end where the cable does')
      time+=w.metres/foot+75;out.push(Math.round(w.metres)+' m to the cable')
    }else if(t.by==='tandem'||t.trip==='tandem'){
      if(at!==null&&steps[i-1]?.by!=='tandem'&&length(at,launch)>420)fail(name,'the launch is far away')
      if(t.trip&&length(t.at,landing)>t.radius)fail(name,'does not end on the field')
      time+=110;out.push('in the air')
    }else{
      stand(name,t)
      if(t.deep){const w=length(at,t.at);if(w>190)fail(name,'far into the cave');time+=w/2;out.push(Math.round(w)+' m under ground')}
      else{
        // By road where one rides: everything in a chapter with a vehicle and more than 300 m.
        const ride=m.vehicle&&length(at,t.at)>300,w=way(ride?drive:walk,at,t.at)
        if(!Number.isFinite(w.metres))fail(name,'cannot be reached from the step before')
        // The island has no mapped path: from the jetty to the temple one crosses its paving.
        const isle=length(docks[1].ashore,at)<70&&length(docks[1].ashore,t.at)<70
        if(w.off>(ride&&t.by!=='any'?120:75)&&!isle)fail(name,'lies',w.off.toFixed(),'m from any',ride?'street':'path')
        if(t.by==='any'&&!(index.closest(...t.at,l=>l.k>=1)?.d<4))fail(name,'is not on a street')
        // Whoever follows the arrows must not run through the goal after next first.
        const later=steps[i+1]
        if(m.trek&&later&&w.path.some(p=>length(p,later.at)<later.radius))fail(name,'passes the goal after it')
        time+=w.metres/(ride?10.4:foot);total+=w.metres;out.push(Math.round(w.metres)+(ride?' m by road':' m on foot'))
      }
    }
    time+=(t.hold??0)
    if(t.photo&&!Number.isFinite(t.heading))fail(name,'has no direction to look')
    if(t.up!=null&&Math.abs(rise(...t.at)-t.up)>14)fail(name,'is',rise(...t.at).toFixed(),'m up, not',t.up)
    at=t.at
  }
  if(m.deadline&&time>m.deadline*1.02)fail(label,'needs',Math.round(time),'s, has',m.deadline)
  if(show)console.log(label.padEnd(24),(time/60).toFixed(1)+' min',m.deadline?'of '+(m.deadline/60).toFixed(1):'','·',out.join(', '))
  return {time,total}
}
const sets=[{},{name:'machhi',story:'quiet',first:'goat',last:'stay'},{name:'hawa',story:'radio',first:'guests',last:'fly'}]
if(ways)for(const m of [...story(),...days()]){
  if(m.build)sets.forEach((c,i)=>journey(m,m.build(c),m.id+' '+'abc'[i]))
  else{
    const {total}=journey(m,m.steps,m.id),km=parseFloat(m.blurb)
    if(m.trek&&Math.abs(total/1000-km)>.45)fail(m.id,'says',km,'km and is',(total/1000).toFixed(2))
  }
}
const finish=text=>{if(bad.length){console.error(bad.join('\n'));process.exit(1)}console.log(text)}
if(part==='ways'){finish('Long story: every goal can be reached from the one before it');process.exit(0)}

// ---- words
for(const m of [...story(),...days()]){
  const said=[...m.scene.map(l=>[l[0],l[1]]),...[...(m.build?sets.flatMap(c=>m.build(c)):m.steps)].filter(t=>t.line).map(t=>{const [a,...b]=t.line.split(' · ');return [a,b.join(' · ')]}),...Object.values(m.asks??{}).flatMap(q=>[[q.who,q.text],...q.options.map(o=>o[3].split(' · '))])]
  for(const [who,line] of said){
    if(!cast[who])fail(m.id,'nobody is called',who)
    if(!line||line.length>175)fail(m.id,'line too long or empty:',line)
  }
  if(!m.ending||!m.trek&&!m.gift)fail(m.id,'has no ending')
  for(const t of m.steps)if(t.ask&&!m.asks?.[t.ask])fail(m.id,'asks nothing')
  if((m.steps.some(t=>t.photo))&&m.steps.filter(t=>t.photo).some(t=>t.by))fail(m.id,'picture from a vehicle')
}

// ---- rules, played through by a player who is simply put on every goal
function through(m,{answer={},cut=null}={}){
  const player={pos:m.at.slice(),y:0,speed:0,heading:0,vehicle:null,airborne:false,crash:0}
  const live=current();live.ask=(q,then)=>{const key=Object.keys(m.asks).find(k=>m.asks[k]===q);then(answer[key]??q.options[0][0])}
  assert.ok(game.start(m.id),'starts '+m.id);game.request=null
  const seen=[]
  for(let i=0;i<6000&&game.state();i++){
    const s=game.state(),t=m.steps[s.step-1]
    if(seen.at(-1)!==s.step)seen.push(s.step)
    // What the game aims at is the step of the list, also after an answer changed the list.
    if(s.entry===s.step&&!s.board&&!s.waiting&&s.target)assert.deepEqual(s.target.slice(0,2),t.at.slice(0,2),m.id+' '+s.step+' aims at its step')
    if(cut===s.entry){game.quit();return seen}
    // Into the boat or under the wing first, out of it afterwards.
    const needs=t.trip??(['doonga','tandem'].includes(t.by)?t.by:null)
    player.vehicle=t.trip?(s.rode===t.trip?null:t.trip):needs
    player.pos=t.at.slice();player.y=t.deep?-4:0;player.heading=t.heading??0
    game.update(.25,player)
  }
  assert.equal(game.state(),null,m.id+' ends')
  return seen
}
const purse=[]
for(let n=0;n<10;n++){
  const m=story()[n];assert.ok(m.unlocked,m.id+' is open')
  const before=game.money,seen=through(m,{answer:sets[1]})
  assert.deepEqual(seen,seen.map((_,i)=>i+1),m.id+' goes in order');assert.ok(m.done);purse.push(game.money-before)
}
assert.deepEqual(current().story.answers,{name:'machhi',story:'quiet',first:'goat',last:'stay'})
for(const m of days())through(m)
// A new visit knows everything, and a chapter that was left goes on where it stopped.
game=open()
assert.ok(story().every(m=>m.done)&&days().every(m=>m.done),'kept for the next visit')
assert.equal(current().story.answers.first,'goat')
through(story()[1],{cut:4})
game=open();assert.equal(story()[1].resume?.step,3,'goes on where one stopped')
assert.equal(through(story()[1])[0],4);assert.equal(story()[1].resume,null)
// Saves from before the story, and broken ones.
for(const old of [{},{money:300,records:{},stamps:[]},{saga:7},{saga:{answers:3,at:{id:'saga-eggs',step:99,time:1}}}]){kept=old;game=open();assert.ok(story()[0].unlocked&&!story()[1].resume)}
// Nobody gets off the cave's mountain by standing on top of it.
kept={records:Object.fromEntries(game.list().filter(m=>m.saga).map(m=>[m.id,{best:9,medal:'gold'}]))};game=open()
{
  const m=story()[4],live=current();game.start(m.id);const p={pos:m.at.slice(),y:0,speed:0,heading:0,vehicle:null,airborne:false,crash:0}
  for(let i=0;i<400;i++){const s=game.state(),t=m.steps[s.step-1];p.pos=t.at.slice();if(t.deep)break;game.update(.25,p)}
  const step=game.state().step;for(let i=0;i<80;i++)game.update(.25,p)
  assert.equal(game.state().step,step,'not from the roof of the cave');assert.match(game.state().instruction,/under your feet/)
  p.y=-4;for(let i=0;i<8;i++)game.update(.25,p);assert.ok(game.state().step>step);assert.ok(live.state.dog);game.quit();live.lose()
}
// Eggs, breath: running costs, resting brings it back, nobody is ever stopped.
kept={};game=open()
{
  through(story()[0]);const m=story()[1],live=current();game.start(m.id)
  const p={pos:m.at.slice(),y:0,speed:7,heading:0,vehicle:null,airborne:false,crash:0}
  for(let i=0;i<40;i++)game.update(.25,p)
  assert.ok(live.state.eggs<12&&live.state.eggs>4,'running breaks eggs: '+live.state.eggs)
  let slow=0;for(let i=0;i<3000;i++){const d=live.pace(.05,[1,0,7],5.8);assert.ok(d[2]>=2,'never stopped');if(d[2]<3)slow++}
  assert.ok(slow>50,'a winded runner walks');for(let i=0;i<200;i++)live.pace(.05,null,0);assert.equal(live.state.breath,1)
  let walked=0;for(;walked<9000&&!live.state.winded;walked++)live.pace(.05,[1,0,4.2],4.2)
  assert.ok(walked*.05>95,'a steady pace lasts: '+(walked*.05).toFixed()+' s');game.quit();live.lose()
  assert.deepEqual(live.pace(.05,[1,0,7],7),[1,0,7],'free outside the story')
}
// The storm pushes, but a player who keeps rowing gets across; the oar helps.
function cross(storm,done){
  kept={records:done?{'saga-boat':{best:9,medal:'gold'}}:{}};game=open();const live=current()
  if(storm){for(const m of story())m.unlocked=true;const m=story()[5];live.ask=(q,then)=>then('goat');game.start(m.id);game.update(.05,{pos:m.at,y:0,speed:0,heading:0,vehicle:null,airborne:false,crash:0});live.state.gale=1}
  const r=boardBoat(.09,0),to=docks[2].water;let t=0
  for(;t<900&&length(r.pos,to)>4;t+=.05){
    const off=Math.atan2(to[0]-r.pos[0],r.pos[1]-to[1])-r.heading,turn=Math.atan2(Math.sin(off),Math.cos(off))
    const by=Math.max(-1,Math.min(1,turn*1.8));row(r,.05,{pull:Math.abs(turn)>.9?0:1,steer:by},lake);live.boat(.05,r)
  }
  for(let i=0;i<60;i++)row(r,.05,{brake:true},lake)
  assert.deepEqual(ashore(r,lake),docks[2].ashore,'lands at Anadu');return t
}
const calm=cross(false,false),oar=cross(false,true),gale=cross(true,false)
assert.ok(oar<calm*.93,'the oar is felt');assert.ok(gale>calm*1.03&&gale<calm*2,'the storm is felt and can be rowed')
// Light only goes forward and the last morning opens.
kept={};game=open()
for(const m of [...story(),...days()])if(m.light){
  assert.equal(m.hour,m.light[0])
  let last=-1
  for(let k=1;k<=m.steps.length;k++)for(const u of [0,.5,1]){const h=current().hour({step:k,stepCount:m.steps.length,gone:u,open:m.steps[k-1].dawn?u:0},m);assert.ok(h>=last-1e-9&&h<=m.light[1]+1e-9,m.id+' light at step '+k);last=h}
}
{const m=story()[9],at=(step,open)=>current().sky({step,open,stepCount:m.steps.length},m).cloud;assert.ok(at(3,0)>.9&&at(4,0)>.9&&at(4,1)<.1&&at(5,0)<.1)}
finish(['Long story: 10 chapters and 3 trekking days reachable in order · pay',purse.join(' '),'· Phewa',Math.round(calm),'s calm,',Math.round(oar),'with the oar,',Math.round(gale),'in the storm'].join(' '))
