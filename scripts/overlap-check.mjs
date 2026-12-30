// node scripts/overlap-check.mjs [seed] [seconds/site] [site count]
// JSON lines on stdout, summary on stderr. No rendering or animation clips.
import {lake} from './ground.mjs'
import {all} from './pokhara/sites.mjs'
import {wheelChecks,streetModels} from './tyre-probes.mjs'
import {scrapes} from './scrape-check.mjs'
import {Group} from 'three'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {network} from '../src/navigation.js'
import {within} from '../src/survey.js'
import {places} from '../src/places/index.js'
import {newSession} from '../src/session.js'
import {CARS} from '../src/car.js'
import {BOUNDS} from '../src/vehicle-bounds.js'
import {crowd,kinds} from '../src/people.js'
import {createHabitat} from '../src/animals.js'
import {createTraffic} from '../src/traffic.js'
import {crossings} from '../src/junctions-map.js'
import {greenery} from '../src/greenery.js'
import {props} from '../src/props.js'
import {localWires,streetObstacles,roadway} from '../src/streets.js'
import {Batch} from '../src/batch.js'
import {oldTown} from '../src/houses.js'

const sites=lake?all:crossings.filter(a=>a[3]).concat([
  [-330,262,0,'Start'],[318,-151,0,'Asan'],[70,-60,0,'Thamel'],[1570,3645,0,'Patan'],
  [11949,3805,0,'Bhaktapur'],[5002,1047,0,'Airport'],[-1835,-989,0,'Swayambhu'],
  [5228,-1715,0,'Boudha'],[9745,3766,0,'Araniko'],[-3271,1703,0,'West'],
  [876,2668,0,'Bagmati'],[3912,-495,0,'Pashupati'],[-1400,4700,0,'Kirtipur']
])
const data=valley(),index=cityIndex(data,places),graph=network(data.nodes,data.roads,within(data))
const game=newSession(data,index,graph),green=greenery(data,index),goods=props(new Group(),await streetModels(),null,data,index,false)
const seconds=+(process.argv[3]||15),summary={},stats={sites:0,frames:0,cars:0,moving:0,parked:0,walkers:0,propProbes:0}
const noop=()=>{}
function walkers(){
  return Array.from({length:32},(_,id)=>{
    const kind=kinds[id%kinds.length],gender=kind[0]==='M'?'male':'female'
    return {id,kind,gender,stride:1,root:new Group(),player:{play:noop,crossFade:noop,stride:noop},pose:noop,natural:gender==='male'?1.012:1.214,
      live:false,hidden:false,off:0,yaw:0,pos:[0,0],beat:id,skip:0,space:.11*Math.sin(4*id+1),beside:0}
  })
}
// Independent of traffic.intersects. Positive minimum translation in metres.
function boxes(a,b){
  const x=b.x-a.x,z=b.z-a.z
  if(Math.abs(x)>a.l+b.l+1||Math.abs(z)>a.l+b.l+1)return -1
  let depth=Infinity
  for(const {fx,fz} of [a,b])for(const [u,v] of [[fx,fz],[-fz,fx]]){
    const span=c=>Math.abs(u*c.fx+v*c.fz)*c.l+Math.abs(v*c.fx-u*c.fz)*c.w
    depth=Math.min(depth,span(a)+span(b)-Math.abs(x*u+z*v))
  }
  return depth
}
function disc(c,x,z,r){
  const u=x-c.x,v=z-c.z
  if(Math.abs(u)>c.l+r+1||Math.abs(v)>c.l+r+1)return -1
  const a=Math.abs(u*c.fx+v*c.fz)-c.l,b=Math.abs(v*c.fx-u*c.fz)-c.w
  return r-(a>0&&b>0?Math.hypot(a,b):Math.max(a,b))
}
// Reconstruct each drawn centre from the model origin. Never use the
// simulation's l/w or intersects() as evidence that it kept bodies apart.
const models=new WeakMap()
function drawn(c){
  let a=models.get(c)
  if(!a){a=Object.create(c);models.set(c,a)}
  const {l,w,offset}=BOUNDS[c.kind]
  a.x=c.x+offset*c.fx;a.z=c.z+offset*c.fz;a.l=l;a.w=w
  return a
}
const tyres=await wheelChecks(index,data)
const round=n=>+n.toFixed(4)
for(const [i,[x,z,,site]] of sites.slice(0,+process.argv[4]||sites.length).entries()){
  const seed=+(process.argv[2]||17297)+i*137,hour=[9.25,17,12,8,23,9][i%6],fps=[15,30,60,120,0][i%5]
  let rng=seed
  Math.random=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296)
  const t=createTraffic(null,{data,trafficSeed:+process.argv[2]||17297},null,index,graph,data.nodes,false),animals=createHabitat(index,false)
  const treeNear=Object.assign((x,z,out)=>t.signals.near(x,z,green.near(x,z,out)),{
    hit:(x,z,r)=>green.hit(x,z,r)||!!t.occupied?.(x,z,r)||t.signals.near(x,z,[]).some(([a,b,s])=>(x-a)**2+(z-b)**2<(r+s)**2)
  })
  const people=crowd(new Group(),{},{},index,graph.edges,data.nodes,32,treeNear,t.inspect,t.signals.walk,goods.near,walkers())
  green.posts=t.signals.all
  const clutter=(x,z,out=[],ambient=false)=>green.near(x,z,streetObstacles(x,z,out)).concat(goods.near(x,z,false,ambient))
  if(!t.contact)t.people=(x,z)=>animals.near(x,z,people.near(x,z))
  t.bodies=out=>{
    for(const w of people.all())if(w.live&&w.at)out.push(w.at)
    for(const a of animals.actors){
      out.push(...a.circles)
      if(a.kind==='cow')out.push([a.x,a.z,.43+.69*a.scale])
    }
  }
  t.clutter=(x,z)=>t.signals.near(x,z,clutter(x,z,[],true))
  game.obstacles=(x,z,ride)=>animals.near(x,z,t.near(x,z,clutter(x,z,ride?[]:people.near(x,z)),ride))
  game.contact=t.contact
  game.reset()
  const {lane:l,t:u}=index.closest(x,z,l=>l.k>=1&&l.w>=4&&l.d2>36)
  const h=Math.atan2(l.dx,-l.dz)+(l.way<0?Math.PI:0)+(i%3===1?Math.PI:0)
  const kind=['taxi','moto','jeep','bus','scooter','micro','hatch','pickup','tempo','rickshaw','danfe','van','gorkha','private','tipper','sedan','cargo','suv','himal'][i%19]
  const start=game.spot(kind,[l.a[0]+l.dx*u,l.a[1]+l.dz*u],h)
  const ground=tyres.surface()
  for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
    const batch=new Batch(true)
    roadway(batch,Math.floor(x/64)+j,Math.floor(z/64)+k,index,data,oldTown,{uniforms:{streetAtlas:true}})
    localWires(batch,index.lanesIn(Math.floor(x/64)+j,Math.floor(z/64)+k),index,data,1,false)
    ground.add(batch)
  }
  goods.update(start.at,0)
  game.mount(kind,start.at,start.heading)
  const prev=new Map(),events=new Map(),live=new Set(),stops=new Map()
  let left,frame=0,time=0,dt,lastSample=-1,sampleTime=0
  stats.sites++
  function hit(type,c,target,d,id=target){
    if(!(d>1e-5))return
    const key=type+'/'+c.id+'/'+id
    let e=events.get(key)
    const sampled=['wall','tree','post','prop','edge','water','wheel','wrongSide'].includes(type)||type.startsWith('parked-')
    if(!e||e.last<(sampled?lastSample:frame-1)){
      e={site,seed,hour,fps,type,kind:c.kind,target,start:round(time),depth:0,duration:0}
      events.set(key,e);live.add(e)
    }
    if(e.last!==frame)e.duration+=sampled?time-sampleTime:dt
    e.last=frame
    if(d>e.depth)Object.assign(e,{depth:d,x:round(c.x),z:round(c.z),parked:!!c.parked,speed:round(c.speed),reverse:!!c.backSpeed})
  }
  while(time<seconds){
    dt=fps?1/fps:[.013,.024,.081,.009,.047][frame%5]
    const input={throttle:time<1?0:time<5?1:time<8?-1:time<10?1:0,steer:time>3&&time<5?(i%2?1:-1):0,boost:true,drift:time>=10}
    if(time>10&&!left&&game.leavable()){
      const a=game.dismount()
      if(a){
        if(a.kind==='rickshaw'||a.kind==='cargo'){goods.park(a.kind,...a.pos,Math.PI-a.heading);left=true}
        else left=t.park(a.kind,...a.pos,a.heading,undefined,a.fleet,game.state().pos)
      }
    }
    game.step(dt,left?[Math.cos(h),Math.sin(h),1]:undefined,input)
    const state=game.state(),{pos:p,ride,heading,speed}=state,k=CARS[ride?.kind],fx=Math.sin(heading),fz=-Math.cos(heading)
    goods.update(p,dt)
    const me={x:p[0],z:p[1],l:k?k.length/2:.95,w:k?k.width/2:.34,fx,fz,kind:ride?.kind??'walk',speed}
    const who={...me,pos:p,heading,back:ride?.v<0}
    t.update(p,heading,dt,who,null,hour)
    people.update(p,heading,dt,!frame,null,ride?{speed,dir:[fx,fz],length:2*me.l,width:2*me.w}:null,hour,[],state)
    animals.update(p,null,dt,{hour,ride,speed,occupied:t.occupied,noise:t.sounds(p),rain:i%2})
    const sample=time>=sampleTime+.15||!frame
    if(sample&&k)tyres.check(ground,{...me,k,heading,pitch:ride.pitch,roll:ride.roll,id:'hero'},'player',frame,hit)
    const cars=t.inspect().map(drawn),walk=people.all().filter(w=>w.live&&w.at)
    stats.frames++;stats.walkers+=walk.length
    const visible=c=>{
      const x=c.x-p[0],z=c.z-p[1],ahead=x*fx+z*fz
      return x*x+z*z<100**2&&ahead>0&&Math.abs(x*fz-z*fx)<ahead
    }
    for(const [c] of prev)if(!cars.includes(c)){
      if(!c.stand&&visible(c))hit('vanish',c,'distance',Math.hypot(c.x-p[0],c.z-p[1]))
      prev.delete(c)
    }
    for(const [j,c] of cars.entries()){
      if(c.parked)stats.parked++
      else{stats.cars++;if(c.speed>.5)stats.moving++}
      const last=prev.get(c)
      if(!last&&frame&&!c.stand&&visible(c)&&(!left||left===true||c!==drawn(left)))hit('appear',c,'distance',Math.hypot(c.x-p[0],c.z-p[1]))
      if(!c.parked){
        const mark=stops.get(c)
        if(!mark||c.atSignal||Math.hypot(c.x-mark.x,c.z-mark.z)>1)stops.set(c,{x:c.x,z:c.z,time})
        else if(time-mark.time>10)hit('knot',c,'seconds',time-mark.time)
      }
      if(last){
        const dx=c.x-last.x,dz=c.z-last.z,dist=Math.hypot(dx,dz)
        hit('jump',c,'metres',dist-(Math.max(c.speed,last.speed,Math.abs(c.kick||0),1.4)*dt+.08))
        hit('slide',c,'metres',Math.abs(dx*(c.fz+last.fz)-dz*(c.fx+last.fx))*.5-.05)
        hit('spin',c,'radians',Math.acos(Math.min(1,c.fx*last.fx+c.fz*last.fz))-2.5*dt)
      }
      prev.set(c,{x:c.x,z:c.z,fx:c.fx,fz:c.fz,speed:c.speed})
      hit(ride?'player':'foot',c,me.kind,ride?boxes(c,drawn(me)):disc(c,...p,.4))
      for(let b=0;b<j;b++){
        const o=cars[b]
        hit(c.parked||o.parked?'parked':'traffic',c,o.kind,boxes(c,o),o.id)
      }
      if((c.x-p[0])**2+(c.z-p[1])**2>65**2)continue
      for(const w of walk)hit(c.parked?'parkedWalker':'walker',c,w.kind,disc(c,...w.at,.2),w.id)
      for(const a of animals.actors)for(const b of a.circles)hit('animal',c,a.kind,disc(c,...b),a.id)
      for(const h of t.signals.all)hit('officer',c,h.name,disc(c,...h.post,.95))
      if(!sample)continue
      if(!c.parked){
        const v=c.path[Math.floor(c.i)].v,l=v.lane
        const offset=(c.x-l.a[0])*v.fz-(c.z-l.a[1])*v.fx
        if(!l.way&&offset<-.35)hit('wrongSide',c,l.name,-offset)
      }
      if(!c.bike)tyres.check(ground,Object.getPrototypeOf(c),c.parked?'parked':'moving',frame+c.id,hit)
      for(let n=-Math.ceil(c.l);n<=Math.ceil(c.l);n++){
        const a=n*c.l/Math.ceil(c.l),x=c.x+a*c.fx,z=c.z+a*c.fz
        for(const [name,items] of [['tree',green.near(x,z)],['post',streetObstacles(x,z)],['prop',goods.near(x,z,false,true)]])
          for(const b of items){
            if(name==='prop')stats.propProbes++
            hit(c.parked?'parked-'+name:name,c,name,disc(c,...b),b.slice(0,2))
          }
        for(const side of [-1,1]){
          const u=x+c.fz*side*c.w,v=z-c.fx*side*c.w
          if(index.inside(u,v)){const q=index.push(u,v,.001);hit('wall',c,'solid',q?Math.hypot(u-q[0],v-q[1]):1)}
          if(!c.parked&&!index.onRoad(u,v,.25,true)){
            const l=index.nearest(u,v,l=>l.k>0)
            if(l&&index.wet(u,v))hit('water',c,l.lane.name,l.d-l.lane.w/2)
            if(l)hit('edge',c,l.lane.name,l.d-l.lane.w/2)
          }
        }
      }
    }
    if(sample){lastSample=frame;sampleTime=time}
    time+=dt;frame++
  }
  for(const e of live){
    delete e.last;e.depth=round(e.depth);e.duration=round(e.duration)
    console.log(JSON.stringify(e))
    summary[e.type]=(summary[e.type]||0)+1
  }
}
console.error(stats,summary,tyres.log)
if(!process.argv[4])tyres.valley()
if(!process.argv[4])scrapes(data,index,graph)
if(Object.keys(summary).length||!stats.walkers||!stats.moving||!process.argv[4]&&!stats.propProbes)process.exitCode=1

// Isolate contacts that depend on sub-frame timing. A real route can take
// hours to put a reversing bumper precisely against a stationary dog.
for(const fps of [15,30,60,120])for(const mode of ['reverse','push','parked bike','rickshaw']){
  const t=createTraffic(null,{data},null,{...index,lanesIn:()=>[],inside:()=>false},graph,data.nodes,false)
  const path=Array.from({length:60},(_,i)=>({x:0,z:(25-i)*.85,fx:0,fz:-1,heading:0,limit:5}))
  path.gates=[]
  const c=t.park('taxi',0,0,0)
  const reverse=mode==='reverse',push=mode==='push',bike=mode==='parked bike'
  if(push)c.kick=3.2
  else Object.assign(c,{parked:false,path,i:25,gate:0,gap:1,pace:1,mark:25,speed:mode==='rickshaw'?10:0,retreat:reverse?15:null})
  const target=[0,(reverse?1:-1)*(c.l+(push?.44:2)),.315]
  const near=(x,z,out=[])=>Math.hypot(x-target[0],z-target[1])<1.31?out.concat([target]):out
  if(bike)t.clutter=near
  else if(reverse||push){t.people=near;t.bodies=out=>out.push(target)}
  const who=mode==='rickshaw'?{kind:'rickshaw',pos:[0,-6],heading:0,speed:0}:null
  let depth=0,duration=0
  for(let j=0;j<fps*2;j++){
    t.update([0,0],0,1/fps,who)
    const d=who?disc(drawn(c),0,-5,.73):disc(drawn(c),...target)
    if(d>0){depth=Math.max(depth,d);duration+=1/fps}
  }
  if(depth){
    console.log(JSON.stringify({site:'controlled',mode,fps,kind:c.kind,target:who?.kind??(bike?'bike':'dog'),depth:round(depth),duration:round(duration)}))
    process.exitCode=1
  }
}
