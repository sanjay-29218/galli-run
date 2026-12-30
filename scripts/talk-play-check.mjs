// Whole talks without a page: the real rules (src/talk/game.js) with people, streets and a pretend screen.
//   node scripts/talk-play-check.mjs
import assert from 'node:assert/strict'
import {valley} from './load.mjs'
import {network,field,length} from '../src/navigation.js'
import {within} from '../src/survey.js'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {pictured} from '../src/atlas-facts.js'
import {areas} from '../src/atlas-places.js'

// The same run every time.
let seed=5;Math.random=()=>{seed=Math.imul(seed^seed>>>15,2246822519)+0x9e3779b9|0;return (seed>>>0)/2**32}
// As much of a page as the talk touches.
const byId=new Map()
function element(tag='div'){
  const el={tag,style:{setProperty(){}},hidden:false,children:[],textContent:'',className:'',offsetWidth:200,offsetHeight:60,
    append(...a){el.children.push(...a)},before(){},setAttribute(k,v){el[k]=v},getAttribute:k=>el[k]??null,
    replaceChildren(...a){el.children=a},querySelectorAll:()=>el.parts??=[element(),element()]}
  return el
}
globalThis.innerWidth=1280;globalThis.innerHeight=720
globalThis.document={head:element(),createElement:element,getElementById:id=>{if(!byId.has(id))byId.set(id,element());return byId.get(id)}}
const store=new Map();globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}
const vital=document.getElementById('vital');vital['aria-valuenow']=100
const {talker}=await import('../src/talk/game.js')

const data=valley(),index=cityIndex(data,places),graph=network(data.nodes,data.roads,within(data)),reach=field(graph,data.stops[0])
const player={pos:[-310,250],y:0,heading:0,speed:0,moving:false,ride:null,airborne:false,auto:false,field:reach}
const session={state:()=>player}
let money=500,job=null,goats=[],notes=[],pin=null
const list=[{id:'momo',title:'Momo run',at:[42,-4],unlocked:true,done:false,kind:'walk'}]
const jobs={get money(){return money},pay(n){if(money+n<0)return false;money+=n;return true},state:()=>job,list:()=>list}
const way={mark(at,name){pin={at,name}},clear(){pin=null},get active(){return !!pin}}
const person=(id,kind,x,z,more={})=>({id,kind,gender:/^F|C0[34]/.test(kind)?'female':'male',child:kind[0]==='C'?{}:null,live:true,still:true,at:[x,z],pos:[x,z],yaw:0,
  root:{visible:true,position:{y:0}},outfit:id*31+5,bumps:0,...more})
const crowd=[person(1,'M08',-309,248.6)],combat={bump(){}}
const world={combat,yaw:0,people:()=>crowd,crowd:{now:()=>0},clock:()=>({hour:9,rain:0,cloud:0,fog:0}),around:()=>({tihar:false}),project:()=>[600,300],
  goat(x,z,yaw,gone){if(gone){goats=goats.filter(g=>g!==gone);return null}if(index.inside(x,z,.7))return null;const g={x,z};goats.push(g);return g}}
const audio={play(){}},healed=[]
const game=talker({world,session,index,graph,places:[...pictured,...areas],jobs,way,audio,notify:t=>notes.push(t),speak(){},fight:{incapacitated:()=>false,heal:n=>healed.push(n)}})
const tick=(seconds,dt=1/30)=>{for(let t=0;t<seconds;t+=dt){if(pin)player.label=pin.name;game.tick(dt,player);game.draw()}}
const now=()=>game.inspect(),press=text=>{const i=now().talk.answers.indexOf(text);assert.ok(i>=0,text+' not in '+now().talk.answers);assert.ok(game.key('Digit'+(i+1)))}

// Standing beside someone offers a talk; moving does not.
player.speed=3;tick(.5);assert.equal(now().beside,null)
player.speed=0;tick(.5);assert.equal(now().beside,1)
assert.ok(!game.key('Digit1'),'an answer without a talk')
assert.ok(game.key('Digit4'));assert.equal(now().talk.trade,'traffic')
assert.ok(now().talk.ne&&now().talk.en&&now().talk.answers.length>=2)
// They turn to the player.
tick(1.5);const w=crowd[0],to=Math.atan2(player.pos[0]-w.at[0],w.at[1]-player.pos[1])
assert.ok(Math.cos(w.yaw-to)>.99)
const first=now().talk.ne;tick(2);assert.notEqual(now().talk.ne,first,'goes on by itself')
// Walking on ends it, and nobody is held.
player.pos=[-316,250];tick(.1);assert.equal(now().talk,null)
player.pos=[-310,250];tick(.5)
assert.equal(now().known,1);game.key('Digit4')
// The way: a pin at the place, and words.
press('Which way to …?');assert.ok(now().talk.answers.length>=1)
const name=now().talk.answers[0];press(name);assert.equal(pin.name,name);assert.match(now().talk.en,/metres/)
assert.ok(length(pin.at,[...pictured,...areas].find(p=>p.name===name).at)<200)
tick(3);pin=null;game.key('Digit4');game.key('Digit4');game.end()

// Every kind of person: all answers can be given to the end, with any seed, and children stay friendly.
let talks=0,jobsPinned=0,ate=0,done={bag:0,goat:0,photo:0},spoken=new Set()
const kinds=['M02','M03','M05','M07','M14','M15','M17','F02','F03','F05','F06','F08','F14','C01','C03']
const home=[[-310,250],[318,-135],[5228,-1650],[1585,3600],[-1835,-900],[365,-1181]]
for(let n=0;n<260;n++){
  const at=home[n%home.length],kind=kinds[n%kinds.length],seller=n%4===0&&!/C|M05|M14|M15|F02|F06/.test(kind)
  player.pos=[...at];crowd[0]=person(n+10,kind,at[0]+1,at[1]-1,seller?{job:{type:n%8?'call':'tea',x:at[0]+1,z:at[1]-1,seat:0}}:{still:n%2===0})
  if(index.inside(at[0]+.5,at[1]-.5,.03))continue
  tick(.4);if(!game.key('Digit4'))continue
  talks++
  for(let k=0;k<7&&now().talk;k++){
    const a=now().talk.answers;spoken.add(now().talk.en)
    assert.ok(now().talk.ne&&!/undefined|\{|NaN/.test(now().talk.ne+now().talk.en),now().talk.en)
    if(!a?.length)break
    const before=money,i=(n+k*5)%a.length
    const special=a.findIndex(t=>/hand|eat|work|please|I’ll do it|on my map/.test(t)),choice=special>=0&&((n>>2)%2||k>3)?special:i
    assert.ok(game.key('Digit'+(choice+1)))
    if(a[choice]==='Yes, please'){assert.ok(money<before);ate++}
    if(a[choice]==='Put it on my map'){assert.equal(pin.name,'Momo run');jobsPinned++}
    tick(.4)
    const task=now().task
    if(task&&a[choice]==='All right, I’ll do it'){
      game.end();tick(.2);assert.ok(length(task.at,player.pos)<1200)
      // Go there in strides short enough not to be taken for a journey by map.
      const goal=[...pictured,...areas].find(p=>p.name===task.to),end=task.kind==='photo'?goal.at:task.at,from=player.pos.slice(),far=length(from,end)
      const stop=far-(task.kind==='photo'?Math.min(far-1,(goal.radius??20)+20):1.2)
      player.moving=true
      for(let m=0;;m=Math.min(stop,m+5)){
        player.pos=[from[0]+(end[0]-from[0])*m/far,from[1]+(end[1]-from[1])*m/far]
        if(now().task)tick(.04)
        if(m>=stop)break
      }
      player.moving=false;world.yaw=Math.atan2(end[0]-player.pos[0],player.pos[1]-end[1])
      tick(2);assert.equal(now().task,null,task.kind+' to '+task.to+' never ends');done[task.kind]++
      if(kind[0]!=='C')assert.equal(money,before+task.pay)
      pin=null;break
    }
  }
  game.end();pin=null
}
assert.ok(talks>150&&ate>5&&jobsPinned>3&&done.bag>3&&done.photo>3&&done.goat>0,JSON.stringify({talks,ate,jobsPinned,done}))
assert.ok(spoken.size>150,spoken.size+' different lines')
// Every goat leaves again, also when several are about.
player.pos=[9e4,9e4];for(let i=0;i<30;i++)tick(1);assert.equal(goats.length,0,goats.length+' goats left behind')
// What just happened comes up.
player.pos=[-310,250];crowd[0]=person(900,'M07',-309,248.6);tick(1)
combat.bump(crowd[0],{},player.pos);game.key('Digit4');assert.deepEqual(now().talk.seen,['bumped']);game.end()
vital['aria-valuenow']=30;tick(30);game.key('Digit4');assert.ok(now().talk.seen.includes('hurt'))
// Known people are known after a new start.
assert.ok(JSON.parse(store.get('galli-talk')).length<=60)
// Seeds that meet again: somebody at a stall is the same person every time.
const stall={job:{type:'call',x:-309,z:248.6,seat:0}};game.end();vital['aria-valuenow']=100
crowd[0]=person(901,'F03',-309,248.6,stall);tick(.5);game.key('Digit4');const once=now().talk.name;game.end()
crowd[0]=person(77,'F03',-309,248.6,stall);tick(.5);game.key('Digit4');assert.equal(now().talk.name,once)
press('What’s new?');const plan=now().talk.en;game.end()
tick(.5);game.key('Digit4');press('What’s new?');assert.equal(now().talk.en,plan)
// A job or a ride ends it at once.
player.ride={type:'bike',kind:'cycle'};tick(.1);assert.equal(now().talk,null);player.ride=null
// A pilgrim pauses for the greeting and resumes the circuit afterwards.
const clips=[],monk=crowd[0]=person(902,'M14',-309,248.6,{still:false,job:{route:{}},natural:1,player:{crossFade:n=>clips.push(n)}})
tick(.5);assert.ok(game.key('Digit4'));tick(1)
assert.ok(monk.inTalk);assert.equal(monk.social.name,'namaste');assert.ok(Math.cos(monk.yaw-to)>.99)
game.end();assert.ok(!monk.inTalk);assert.deepEqual(clips,['idle','walk'])
// The hooks in the game's own rules: money is kept with the saved game and never goes below nothing; food heals the living only.
const {openingJobs}=await import('../src/missions.js'),{health}=await import('../src/health.js')
let saved={money:30,custom:1};const real=openingJobs({data,index,graph,places,save:{get:()=>saved,set:o=>saved=o}})
assert.ok(!real.pay(-40));assert.equal(real.money,30);assert.ok(real.pay(-25)&&real.pay(60));assert.equal(saved.money,65);assert.equal(saved.custom,1)
const life=health();life.hurt(20);life.heal(12);assert.equal(life.hp,92);life.heal(50);assert.equal(life.hp,100);life.hurt(200);life.heal(50);assert.equal(life.hp,0)
// A goat stands where there is room and leaves again.
const {createHabitat}=await import('../src/animals.js'),habitat=createHabitat(index,false)
let goat=null;for(let k=0;k<60&&!goat;k++)goat=habitat.guest(-310+Math.sin(k*2.4)*(4+k*.5),250+Math.cos(k*2.4)*(4+k*.5),0)
assert.ok(goat,'no room for a goat');habitat.update([-310,250],null,.3,{});assert.ok(habitat.actors.includes(goat));assert.ok(!index.inside(goat.x,goat.z,.5))
habitat.guest(0,0,0,goat);habitat.update([-310,250],null,.3,{});assert.ok(!habitat.actors.includes(goat))
console.log(talks,'talks ·',spoken.size,'lines heard ·',ate,'snacks ·',jobsPinned,'tips ·',JSON.stringify(done))
process.exit(0)
