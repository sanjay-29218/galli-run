// Exercise the same route planner, swept boxes, crowd and clip commands as
// the game. No renderer required. Pass a trace prefix for per-frame CSVs.
import assert from 'node:assert/strict'
import {Group} from 'three'
import {writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {network} from '../src/navigation.js'
import {within} from '../src/survey.js'
import {createTraffic} from '../src/traffic.js'
import {crowd} from '../src/people.js'
import {CARS} from '../src/car.js'
import {elbow} from '../src/elbow.js'
import {avoid} from '../src/footwork.js'
const data=valley(),ix=cityIndex(data,places),graph=network(data.nodes,data.roads,within(data))
const dt=1/30,prefix=process.argv[2],counts={},worst={},examples={},bins={}
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a))
const round=x=>+x.toFixed(4)
let seed=189
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function record(name,v,context,limit){
  assert(Number.isFinite(v),context+' '+name)
  if(!(v<=worst[name])){worst[name]=v;examples[name]=context}
  if(v>limit)counts[name]=(counts[name]??0)+1
}
// Headless clip player records stride velocity, including backwards steps.
function walker(id){
  return {id,kind:'M02',gender:'male',stride:1,natural:1.012,live:false,pos:[0,0],root:new Group(),
    yaw:0,off:0,beat:id,skip:0,space:0,beside:0,pose(){if(this.newPose)this.generation=(this.generation??0)+1},player:{
      stride(name,scale){this.play(name,scale)},
      play(name,scale=1){this.name=name;this.scale=scale},
      crossFade(name,fade,scale){this.play(name,scale)},
      get speed(){return this.scale*(this.name==='walk'?1.012:this.name==='run'?3.06:0)}
    }}
}
for(const [site,X,Z] of [['lane',312,604],['main',9745,3766],['junction',-2707,1423]]){
  let road,best=Infinity
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)for(const l of ix.lanesIn(Math.floor(X/64)+i,Math.floor(Z/64)+j)){
    const d=Math.hypot((l.a[0]+l.b[0])/2-X,(l.a[1]+l.b[1])/2-Z)
    if(d<best&&l.d2>12**2&&(site==='lane'?l.w>=4&&l.w<6&&l.k===1:l.k>=2&&l.w>=6)){best=d;road=l}
  }
  assert(road,site)
  const sign=road.way||1,fx=road.dx*sign/Math.sqrt(road.d2),fz=road.dz*sign/Math.sqrt(road.d2)
  const heading=Math.atan2(fx,-fz),mid=[road.a[0]+road.dx/2,road.a[1]+road.dz/2]
  for(const kind of ['taxi','moto','bus'])for(const kph of [10,30,50]){
    const t=createTraffic(null,{data},null,ix,graph,data.nodes,false),list=Array.from({length:16},(_,i)=>walker(i))
    const people=crowd(new Group(),{},{},ix,graph.edges,data.nodes,16,null,()=>t.inspect(),null,null,list)
    const log=['frame,mode,id,kind,x,z,mps,lateral,radPerSec,accel,laneMetres,rollOrStrideError,steerOrClip,reason']
    const previous=new Map(),key=[site,kind,kph].join('-')
    let frame=0
    function sample(o,x,z,h,reason,p){
      const old=previous.get(o),ped=!!o.player
      const now={frame,x,z,h,generation:o.generation,spin:o.spin,i:o.i,path:o.path,job:o.job,cross:o.cross}
      previous.set(o,now)
      if(old?.frame!==frame-1||old.generation!==o.generation||Math.hypot(x-p[0],z-p[1])>27)return
      const dx=(x-old.x)/dt,dz=(z-old.z)/dt,yaw=angle(h-old.h)/dt
      const v=now.v=Math.hypot(dx,dz),acc=(v-(old.v??v))/dt
      const u=ped?h:old.h+yaw*dt/2,side=Math.abs(dx*Math.cos(u)+dz*Math.sin(u))
      const error=ped?Math.hypot(dx-o.player.speed*Math.sin(h),dz+o.player.speed*Math.cos(h)):Math.abs(v-Math.abs(o.spin-old.spin)*o.k.wheel/dt)
      const q=ped?o: o.path[Math.floor(o.i)].v
      const base=data.nodes[q.a]
      const lane=base?Math.abs((ped?q.dx:q.fx)*(z-base[1])-(ped?q.dz:q.fz)*(x-base[0])):ix.nearest(x,z)?.d??0
      const why=ped?o.cross?'cross':o.jump>0?'dodge':o.off2&&Math.hypot(...o.off2)>.01?'return':o.shove?.some(n=>Math.abs(n)>.001)?'elbow':o.kerb?'kerb':'walk':
        o.i<old.i?'reverse':o.base?'swerve':o.path!==old.path?'extend':o.path[Math.floor(o.i)].merge?'merge':'route'
      const tag=key+' '+frame+' '+o.id+' '+why
      bins[why]=(bins[why]??0)+1
      if(prefix)log.push([frame,reason,o.id,o.kind,...[x,z,v,side,yaw,acc,lane,error].map(round),ped?o.player.name:round(o.steer),why].join(','))
      if(!ped){
        record('slip',side,tag,.12);record('rim',error,tag,.035)
        record('turn',Math.abs(yaw),tag,2.4)
      }else if(!o.job&&!old.job&&!o.reaction&&!o.fight){
        record('foot',error,tag,.25)
        record('idle',o.player.speed===0?v:0,tag,.1)
        record('pace',v,tag,5.4)
      }
    }
    for(const mode of ['behind','head-on','pass','standing']){
      const v=mode==='standing'?0:kph/3.6,dir=mode==='head-on'?-1:1
      const off=(road.way?0:road.w*.22)*(mode==='pass'?-1:1)
      const n=v?Math.ceil(26/(v*dt)):420
      for(let i=0;i<n;i++,frame++){
        const d=v?dir*(i*dt*v-13):0,p=[mid[0]+fx*d+fz*off,mid[1]+fz*d-fx*off]
        const h=dir<0?heading+Math.PI:heading
        t.update(p,h,dt,{kind,pos:p,heading:h,speed:v});t.events()
        people.update(p,h,dt,true,null,{speed:v,dir:[dir*fx,dir*fz],kind,...CARS[kind]??{length:2,width:.78}})
        for(const c of t.inspect())if(!c.parked)sample(c,c.x,c.z,c.heading,mode,p)
        for(const w of list)if(w.live&&w.at)sample(w,...w.at,Math.PI-w.root._rotY,mode,p)
        if(i===n-1)previous.clear()
      }
    }
    if(prefix)writeFileSync(prefix+'-'+key+'.csv.gz',gzipSync(log.join('\n')))
  }
}
// Force both arms of a bus taper to arrive together. A random trip
// through Kalanki need not encounter a pair of merging long vehicles.
{
  const t=createTraffic(null,{data},null,{...ix,lanesIn:()=>[]},graph,data.nodes,false)
  const buses=[-1,1].map(arm=>{
    const merge={id:1,at:46,arm}
    const path=Array.from({length:120},(_,i)=>{
      const k=Math.max(0,Math.min(1,(i-20)/26)),x=arm*3*(1-k*k*(3-2*k))
      const heading=Math.atan(-arm*18*k*(1-k)/(26*.85))
      return {x,z:(46-i)*.85,heading,fx:Math.sin(heading),fz:-Math.cos(heading),limit:6,merge:i<=55?merge:null}
    })
    path.gates=[]
    return Object.assign(t.park('bus',path[6].x,path[6].z,0),{path,parked:false,pace:1,gap:1,gate:0,i:6,speed:5,mark:6})
  })
  for(let i=0;i<540;i++){
    const prev=buses.map(c=>({...c}))
    t.update([0,0],0,dt)
    for(const [n,c] of buses.entries()){
      const old=prev[n],yaw=old.heading+angle(c.heading-old.heading)/2
      const dx=c.x-old.x,dz=c.z-old.z
      record('slip',Math.abs(dx*Math.cos(yaw)+dz*Math.sin(yaw))/dt,'merge '+i,.12)
      record('rim',Math.abs(Math.hypot(dx,dz)-Math.abs(c.spin-old.spin)*c.k.wheel)/dt,'merge '+i,.035)
      if(c.taper)bins.merge=(bins.merge||0)+1
    }
  }
  assert(buses.every(c=>c.i>55),'both buses must clear the taper')
}
// Narrow pavements. Apply separation after dodge as in the game, then
// feed the final step back as the starting position of the next frame.
for(const side of [-1,1])for(const width of [2,2.4,2.8,3.6])for(const wall of [.25,.42,.54,.62]){
  for(const fps of [30,60,120])for(const yaw of [-.35,0,.35]){
    const clear=x=>x*side<=wall&&x*side>=wall-width
    const w=walker(bins.pavement??0),ux=Math.sin(yaw),uz=-Math.cos(yaw)
    const rider={dir:[ux,uz],speed:4.2},label=[side,width,wall,fps,yaw].join('/')
    Object.assign(w,{kerb:3.2,at:[0,0],live:true})
    w.root._rotY=Math.PI
    for(let k=0;k<2.25*fps;k++){
      const d=6-4.2*k/fps,p=[-d*ux,-d*uz]
      avoid(w,p,1/fps,rider,null,()=>null,clear,false)
      elbow(w,[w],p,null,1/fps,clear)
      const [x,z]=w.at,{position}=w.root
      const dx=(x-position.x)*fps,dz=(z-position.z)*fps
      const speed=w.player.speed
      record('foot',Math.hypot(dx-speed*Math.sin(w.twist),dz+speed*Math.cos(w.twist)),label,.25)
      assert(clear(x),'walked through wall '+label)
      assert(Math.abs(d+x*ux+z*uz)>=2.3||Math.abs(z*ux-x*uz)>=1.05,'taxi contact '+label)
      position.set(x,0,z);w.root._rotY=Math.PI-w.twist
    }
    bins.pavement=(bins.pavement??0)+1
  }
}
// A walker yielding to a car has not finished turning when the player
// jogs into the gap. The shortened step must retain elbow's separation.
for(const side of [-1,1]){
  const w=walker(1),p=[0,0],clear=(x,z)=>side*x>=0&&z<=.03
  Object.assign(w,{kind:'F08',live:true,rest:.5,at:[side*.36,0]})
  w.root.position.set(side*.36,0,0);w.root._rotY=Math.PI
  elbow(w,[w],p,[4.2*side,0],1/60,clear,true)
  assert(Math.hypot(...w.at)>=.619&&clear(...w.at),'footfall reversed shoulder separation')
}
console.log(bins,counts,worst,examples)
for(const name of ['swerve','reverse','dodge','kerb','elbow','merge'])assert(bins[name],name)
assert.deepEqual(counts,{})
