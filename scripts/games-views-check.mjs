// The games on the real map with the real player, without a page: stand-ins for the document and
// the picture. Every game opens, starts, plays, restarts, ends and leaves the street as it was.
//   node scripts/games-views-check.mjs [football kite carrom badminton thamel ride]
// ROUTE=swayambhu rides another of the races to its end.
import assert from 'node:assert/strict'
import {three as T} from '../src/three-kit.js'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {newSession} from '../src/session.js'
import {network} from '../src/navigation.js'
import {within} from '../src/survey.js'
import {spec} from '../src/vehicles.js'
import {limbs} from '../src/life-pose.js'
import {spots} from '../src/games/spots.js'
import {roomAt} from '../src/games/ground.js'
import {track,place,along} from '../src/games/race-rules.js'
import {lines} from '../src/games/routes-map.js'

// The same rivals every time; SEED=2 brings others.
let dice=+(process.env.SEED??1);Math.random=()=>{dice=(dice*16807+11)%2147483647;return dice/2147483647}
// A document that takes everything and does nothing.
const listeners=[]
class Node_{
  constructor(tag){this.tag=tag;this.children=[];this.style={setProperty(){}};this.dataset={};this.hidden=false;this.classList={s:new Set(),add(...a){a.forEach(x=>this.s.add(x))},remove(...a){a.forEach(x=>this.s.delete(x))},toggle(x,on){on??=!this.s.has(x);on?this.s.add(x):this.s.delete(x)},contains(x){return this.s.has(x)}};this.kids={};this.offsetWidth=1}
  append(...n){for(const c of n)if(c&&typeof c==='object')c.up=this;this.children.push(...n)}replaceChildren(...n){this.children=n}remove(){const l=this.up?.children,i=l?.indexOf(this);if(i>=0)l.splice(i,1)}setAttribute(){}addEventListener(t,f){(this.on??={})[t]=f}focus(){}blur(){}setPointerCapture(){}
  get lastChild(){return this.children.at(-1)??new Node_('i')}get firstChild(){return this.children[0]??(this.children[0]=new Node_('i'))}get isConnected(){return true}
  querySelector(q){return this.kids[q]??=new Node_(q)}getBoundingClientRect(){return {left:0,top:0,width:960,height:540}}
  getContext(){return new Proxy({},{get:(o,k)=>k in o?o[k]:k==='createLinearGradient'?()=>({addColorStop(){}}):()=>{},set:(o,k,v)=>(o[k]=v,true)})}
}
globalThis.document={createElement:t=>new Node_(t),head:new Node_('head'),getElementById:()=>new Node_('x'),activeElement:null,querySelector:()=>null}
globalThis.addEventListener=(t,f)=>listeners.push([t,f]);globalThis.innerWidth=960;globalThis.innerHeight=540
const store={};globalThis.localStorage={getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=v}
globalThis.HTMLButtonElement=class{}
const {cityGames}=await import('../src/games/index.js')

const data=valley(),index=cityIndex(data,places),graph=network(data.nodes,data.roads,within(data)),session=newSession(data,index,graph)
const people=new T.Group(),bones=['Pelvis','Spine1','Spine2','Head','Neck']
function skeleton(){
  const root=new T.Group(),rig=new T.Group();rig.name='Bip01'
  const bone=(name,parent,x,y,z)=>{const b=new T.Group();b.name='Bip01_'+name;b.position.set(x,y,z);parent.add(b);return b}
  const pelvis=bone('Pelvis',rig,0,.95,0),spine=bone('Spine1',pelvis,0,.2,0);bone('Spine2',spine,0,.2,0)
  for(const [s,k] of [['L',1],['R',-1]]){
    const u=bone(s+'_UpperArm',spine,k*.18,.25,0),f=bone(s+'_Forearm',u,k*.01,-.28,0),h=bone(s+'_Hand',f,0,-.26,.01);bone(s+'_Finger2',h,0,-.09,0)
    const t=bone(s+'_Thigh',pelvis,k*.1,0,0),c=bone(s+'_Calf',t,0,-.45,.01);bone(s+'_Foot',c,0,-.44,-.01)
  }
  return {root,rig,body:new T.Group()}
}
const heroRoot=new T.Group(),heroBody=skeleton();heroRoot.add(heroBody.body);heroBody.body.add(heroBody.rig)
let view=null,eye=null,time={hour:12,night:0,mode:'live'},parked=0
const camera={position:new T.Vector3(),projectionMatrixInverse:new T.Matrix4(),matrixWorld:new T.Matrix4()}
const world={cars:()=>[{x:0,z:0,fx:0,fz:1,l:2,w:.9,speed:0}],setTime(hour,mode){time={hour,mode,night:0}},clock:()=>time,recenter(){},fly(e,a){if(e)for(const v of [...e,...a])assert(Number.isFinite(v),'the camera is lost');eye=e},park(){parked++}}
const city=v=>{view=v;return {people,scene:people,models:{M02:1,M07:1,F02:1,F05:1,M08:1,M17:1},camera,project:()=>[100,100],level:index.level,light:m=>m,ready:()=>true,
  figure(kind){const s=skeleton();s.root.matrixAutoUpdate=false;return {...s,player:{play(){},stride(){}},pose(dt){assert(dt>=0);s.rig.updateMatrixWorld(true)},put(x,y,z,h){assert(Number.isFinite(x+y+z+h));s.root.position.set(x,y,z);s.root.rotation.y=Math.PI-h;s.root.updateMatrix();s.root.matrixWorld.copy(s.root.matrix)}}}}}
const free=roomAt(index),said=[],overlay=new Node_('overlay');let down=false
const env={three:T,spec,limbs,spots,city,session,world,index,audio:{play(){}},notify:t=>said.push(t),stage:new Node_('stage'),overlay,release(){},rise:()=>0,leaveBehind(){session.abandon();parked++},
  way:{mark(at){assert(at.every(Number.isFinite))},clear(){}},mouse:()=>null,touch:()=>false,online:()=>false,focus(){},redraw(){},down:()=>down,covered:()=>false}
const games=cityGames(env),press=(type,code)=>{for(const [t,f] of listeners)if(t===type)f({code,key:code,preventDefault(){},stopImmediatePropagation(){},target:null})}
session.obstacles=(x,z)=>{const hits=[];view.near?.(x,z,hits);return hits}
const only=process.argv.slice(2),began=performance.now();console.log('map ready after',(performance.now()/1000).toFixed(1),'s')
for(const id of ['football','badminton','carrom','kite','thamel']){
  if(only.length&&!only.includes(id))continue
  const spot=spots.find(p=>p.id===id||p.race===id);session.visit(spot.stop??spot.at,0);games.idle(session.state(),spot)
  const before=people.children.length;let ends=0
  games.open(spot);assert.equal(games.on,'card');games.level=0;press('keydown','KeyF');assert.equal(games.on,'play',id+' does not start')
  const at0=session.state().pos.slice()
  for(let i=0;i<60*(id==='thamel'?25:20);i++){
    const s=session.state(),dt=1/60,bars=s.ride?{throttle:1,steer:0,boost:false,drift:false}:undefined
    if(i%50===20)press('keydown','KeyJ');if(i%50===25)press('keyup','KeyJ');if(i%170===60)press('keydown','KeyK');if(i%170===110)press('keyup','KeyK')
    if(i%200===100)press('keydown','Space');if(i%200===150)press('keyup','Space')
    const dir=games.tick(dt,s,[Math.sin(i/90),Math.cos(i/90),4.2],bars)
    session.step(dt,dir,bars)
    if(!s.ride){heroRoot.position.set(s.pos[0],s.y,s.pos[1]);heroRoot.rotation.y=Math.PI-s.heading;heroRoot.updateMatrixWorld(true);view.hero?.(heroRoot)}
    for(const o of people.children){const m=o.matrixWorld.elements;assert(Number.isFinite(m[0]+m[5]+m[12]+m[13]+m[14]),id+': something is nowhere')}
    if(i===700){press('keydown','KeyR');assert.equal(games.on,'play','no quick restart')}
    if(games.on==='end'){ends++;press('keydown','KeyF')}
  }
  const s=session.state();assert(Math.hypot(s.pos[0]-at0[0],s.pos[1]-at0[1])<(id==='thamel'?900:60),id+': the player ran off')
  if(id==='kite')assert(s.onRoof,'not on the roof')
  if(id==='thamel')assert(s.ride&&view.cars.length===5)
  // Whoever runs one way for good is stopped at the edge of the place.
  if(id==='football'||id==='badminton'){
    const [far,x,z]=id==='football'?[33,1,0]:[11,-.2,1]
    for(let i=0;i<60*14&&games.on==='play';i++){const s=session.state(),dir=games.tick(1/60,s,[x,z,4.2]);session.step(1/60,dir)}
    const p=session.state().pos,d=Math.hypot(p[0]-spot.at[0],p[1]-spot.at[1]);assert(d<far,id+': ran out of the place, '+d.toFixed(1)+' m')
  }
  // To the end, with the result and one more go.
  if(id!=='thamel'){
    let n=0
    for(;n<30*420&&games.on==='play';n++){
      const s=session.state();if(n%30===0)press('keydown','Space');if(n%30===22)press('keyup','Space')
      session.step(1/30,games.tick(1/30,s,n%90<45?[.3,1,4.2]:[-.3,-1,4.2]))
    }
    assert.equal(games.on,'end',id+' never ends');for(let i=0;i<60;i++)games.tick(1/30,session.state())
    console.log('  ended after',Math.round(n/30),'s, best',JSON.stringify(games.saved()))
    press('keydown','KeyF');assert.equal(games.on,'play','no second go')
  }
  press('keydown','Escape');assert.equal(games.on,null);assert.equal(eye,null,id+' keeps the camera')
  assert(!view.cars&&!view.hero,id+' leaves something behind')
  assert(people.children.filter(o=>o.visible).length<=before+14,id+' leaves its things in the street')
  console.log(id,'plays; people scene',before,'to',people.children.length,'ends',ends,'at',s.pos.map(v=>v.toFixed(0)).join(' '),'time',time.mode,((performance.now()-began)/1000).toFixed(1)+' s')
  if(id==='thamel')session.abandon()
}
// A careful rider on the player's own bike reaches every arch of the shortest race.
if(!only.length||only.includes('ride')){
  const id=process.env.ROUTE??'durbar',spot=spots.find(p=>p.race===id),t=track(lines[id]),q={};let far=0,n=0,backs=0,back=0
  session.visit(spot.at,0);games.level=0;games.open(spot);press('keydown','KeyF');assert.equal(games.on,'play')
  for(;n<60*900&&games.on==='play';n++){
    const s=session.state(),r=s.ride,bars={throttle:0,steer:0,boost:false,drift:false}
    if(r){
      far=along(t,s.pos[0],s.pos[1],far,60,90).s;// Keeps left as one does, in the room there is between the walls, and backs off from a corner.
      // Looks as far ahead as no wall is in between.
      for(let ahead=4+r.v*.7;;ahead*=.7){
        let a=9,b=9;for(let d=0;d<=ahead;d+=1.5){place(t,far+d,0,q);const [l,o]=free(q.x,q.z,q.ux,q.uz,Math.max(1.6,t.w[q.i]/2));a=Math.min(a,l);b=Math.min(b,o)}
        place(t,far+ahead,a+b<1.4?(b-a)/2:Math.max(-a+.7,Math.min(b-.7,-Math.min(1.1,t.w[q.i]*.12))),q)
        if(ahead<2.2||[.25,.5,.75].every(k=>!index.inside(s.pos[0]+(q.x-s.pos[0])*k,s.pos[1]+(q.z-s.pos[1])*k,.5)))break
      }
      const want=Math.atan2(q.x-s.pos[0],s.pos[1]-q.z),turn=Math.atan2(Math.sin(want-s.heading),Math.cos(want-s.heading))
      bars.steer=Math.max(-1,Math.min(1,turn*2.4))
      const most=Math.min(spec(r.kind).top,Math.sqrt(t.pace[Math.min(t.n-1,Math.floor((far+r.v*.35)/3))]*spec(r.kind).grip*.42))
      bars.throttle=r.v<most?1:r.v>most+1?-1:0
      if(back>0){back--;bars.throttle=-1;bars.steer*=-1}
      if(r.v<.4&&r.v>-.4&&n>400&&!back){if(backs%60===59)back=70;if(++backs%180===0)press('keydown','KeyE'),press('keyup','KeyE'),far=games.views.race.at}
    }
    const dir=games.tick(1/60,s,undefined,bars);session.step(1/60,dir,session.state().ride?bars:undefined)
  }
  assert.equal(games.on,'end','the race cannot be finished: '+Math.round(far)+' of '+Math.round(t.length)+' m')
  console.log(id,'ridden to the end:',JSON.stringify(games.saved()['race-'+id]),'rescues',Math.floor(backs/180));press('keydown','Escape');assert.equal(view.cars,null)
}
console.log('The games play.')
