// What scripts/whole-game.mjs puts in place of the renderer, the sound and the loading of
// src/main.js. createWorld() keeps the order of src/world.js: props, traffic, aircraft, people,
// animals, each with the same arguments, seen from the same kind of camera.
import * as T from 'three'
import {readFileSync} from 'node:fs'
import {inflateRawSync} from 'node:zlib'
import {prepareMap as prepare,openNetwork as network} from '../src/open-map.js'
import {openValley as valleyOf} from '../src/valley.js'
import {cityIndex as indexOf} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {Batch} from '../src/batch.js'
import {crowd as makeCrowd} from '../src/people.js'
import {createHabitat} from '../src/animals.js'
import {createTraffic} from '../src/traffic.js'
import {greenery} from '../src/greenery.js'
import {props} from '../src/props.js'
import {localWires,streetObstacles} from '../src/streets.js'
import {airspace} from '../src/flight-space.js'
import {craftRoom} from '../src/craft-room.js'
import {atmosphere} from '../src/light.js'
import {typeOf,spec} from '../src/vehicles.js'
import {rise} from '../src/terrain.js'
import {length} from '../src/navigation.js'
import {shapes,walkers} from './street.mjs'
const read=f=>readFileSync(new URL('../'+f,import.meta.url)),noop=()=>{},clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const deltaAngle=(to,from)=>Math.atan2(Math.sin(to-from),Math.cos(to-from))
const inflated=async(file,name)=>inflateRawSync(Buffer.from((await import('../src/'+file))[name],'base64'))
// The map and what is computed from it stay between page loads.
export const stock={pack:{terrain:new Uint8Array(read('data/terrain.bin')),shopMap:new Uint8Array(await inflated('shop-map.js','packed')),relief:null,
  landMap:new Uint8Array(await inflated('land-map.js','compounds')),straits:new Uint8Array(await inflated('straits.js','straits')),landGrounds:new Uint8Array(await inflated('land-grounds.js','grounds'))},
  map:prepare(new Uint8Array(read('data/valley.bin')))}
let data,index,graph
export const openValley=v=>{
  if(data)return data
  data=valleyOf(v);const add=data.add.bind(data);let added=false
  data.add=x=>{if(!added){added=true;add(x)}}
  return data
}
export const cityIndex=(...a)=>{
  if(index)return index
  index=indexOf(...a)
  // The famous places tell the city how tall they are, as they do once they have been drawn.
  for(const p of places.flatMap(p=>p.sections??p)){if(p.decor)continue;const b=new Batch();p.draw(b,false);index.shapeOf(b.data,10)}
  // Drawing them also put their posts and plinths in the way. Those stay from one page load to
  // the next; what the blocks round the last player added goes.
  const solids=globalThis.galliSolids,kept=[...solids].map(([k,l])=>[k,l.slice()])
  stock.fresh=()=>{solids.clear();for(const [k,l] of kept)solids.set(k,l.slice())}
  return index
}
export const openNetwork=(...a)=>graph??=network(...a)
export const prepareMap=prepare
export const breathe=()=>Promise.resolve(),bench=()=>0,startTextureUploads=noop,NET_SERVER='',FEEDBACK='',lobby=()=>null
export const loadAssets=async()=>({textures:{},models:{}})
export class WebGLRenderer{constructor(){throw Error('no graphics')}}
export const sound=()=>{
  const heard=new Map(),a={muted:false,ready:heard,heard,message:noop,prepare:noop,start:noop,open:noop,play:n=>{heard.set(n,(heard.get(n)??0)+1)},volume:noop,update:noop,pause:noop,silence:noop,speak:noop,mute(v){a.muted=v},nextStation:()=>'Off'}
  return a
}
// Pictures of the map that nobody sees.
export {night,day} from '../src/map-print.js'
const mute=own=>new Proxy(own,{get:(t,k)=>k in t?t[k]:k==='then'?undefined:noop,set:(t,k,v)=>(t[k]=v,true)})
export const minimap=()=>mute({turn:true}),placeSigns=()=>mute({}),prints=()=>mute({ink:{}})
let flat=null
export let world=null
const HELIPADS=[[-180,256,0],[680,650,0],[4955,505,.115]],HANGAR=[4935,555,.115,1.956],SPARE=[4928.6,570.8,.115,1.956]
const VIEWS=[{dist:4.7,up:2.45,ahead:5,aim:1.12,fov:57},{dist:2.35,up:1.72,ahead:6,aim:1.5,fov:66},{dist:15,up:52,ahead:5,aim:0,fov:50},{fov:76}]
const CHASE={car:l=>({dist:l*.72+3.5,up:l*.17+1.75+(l>6?1.6:0),ahead:7,aim:l>6?2:1.05}),air:l=>({dist:l+5,up:4.1,ahead:12,aim:1.7})}
export let people=48
export async function createWorld(canvas,data,index,graph,profiles,art,initial){
  flat??=await shapes()
  const seed=Math.floor(Math.random()*1e9)
  const camera=new T.PerspectiveCamera(57,16/9,.15,2600),simCamera={position:new T.Vector3()}
  const uniforms=Object.fromEntries(['night','wet','sunPower','eyeRise'].map(k=>[k,{value:0}]))
  uniforms.fogColor={value:new T.Color()};uniforms.sunDir={value:new T.Vector3()}
  const lighting=atmosphere(uniforms,new T.HemisphereLight(),new T.DirectionalLight())
  const green=greenery(data,index),furnish=props(new T.Group(),flat,null,data,index,false,flat),list=walkers(people),built=new Set()
  const traffic=createTraffic(null,{data,trafficSeed:seed},null,index,graph,data.nodes,false),animals=createHabitat(index,false)
  let planes=[],jobs=null
  const air=aircraft()
  let flown=null
  const craft=craftRoom(()=>air.parked,()=>flown,index.level)
  index.airspace=airspace(()=>green.source,()=>air.parked,()=>planes,(x,z,y,r)=>y-index.level(x,z)<1.7&&traffic.occupied(x,z,r))
  const trees=Object.assign((x,z,out)=>traffic.signals.near(x,z,green.near(x,z,out)),{
    hit:(x,z,r)=>green.hit(x,z,r)||traffic.occupied(x,z,r)||craft.hit(x,z,r)||traffic.signals.near(x,z,[]).some(([a,b,s])=>(x-a)**2+(z-b)**2<(r+s)**2)})
  const crowd=makeCrowd(new T.Group(),{},{},index,graph.edges,data.nodes,people,trees,traffic.inspect,traffic.signals.walk,Object.assign((x,z)=>furnish.near(x,z),{hit:furnish.clutterHit}),list)
  green.posts=traffic.signals.all
  traffic.bodies=out=>{
    for(const w of list)if(w.live&&!w.dead&&w.at)out.push(w.at)
    for(const a of animals.actors){out.push(...a.circles);if(a.kind==='cow')out.push([a.x,a.z,.43+.69*a.scale])}
  }
  const trikes=rickshaws(index)
  traffic.clutter=(x,z)=>{const hits=furnish.near(x,z,false,true);green.near(x,z,hits);trikes.near(x,z,hits);traffic.signals.near(x,z,hits);craft.near(x,z,hits);return streetObstacles(x,z,hits)}
  furnish.contacts=(x,z)=>{
    const out=streetObstacles(x,z,[]),player=initial.walkingPosition?.()
    if(player)out.push([...player,.4])
    crowd.near(x,z,out);traffic.near(x,z,out);green.near(x,z,out);air.near(x,z,out)
    return out
  }
  // Poles, lamps and kiosks belong to the blocks: build those round the player.
  function blocks([x,z]){
    const i0=Math.floor(x/64),j0=Math.floor(z/64)
    for(let i=i0-1;i<=i0+1;i++)for(let j=j0-1;j<=j0+1;j++){
      if(built.has(i+','+j))continue
      built.add(i+','+j);localWires(new Batch(),index.lanesIn(i,j),index,data,1,false)
    }
  }
  const viewBox=new T.Frustum(),projection=new T.Matrix4(),body=new T.Sphere(new T.Vector3(),1.5),proj=new T.Vector3()
  const inView=(p,h,r=1.5)=>{
    body.radius=r;body.center.set(p[0],h+.22+rise(p[0],p[1]),p[1])
    return viewBox.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)).intersectsSphere(body)
  }
  const combat={hero:null,lock:null,fx:{burst:noop,draw:noop},inView}
  let yaw=-1.07,base=-1.07,orbit=0,pitch=0,zoom=1,mode=0,calm=false,steady=false,looked=-9,elapsed=0,first=true,foot=0,width=1280,height=720,smashed=0,hurry=0,turns=0,lastP=[Infinity,Infinity],furnishedAt=[1e9,1e9],reach=1
  try{mode=clamp(Number(localStorage.getItem('galli-view'))|0,0,3);calm=localStorage.getItem('galli-calm')==='1'}catch{}
  const clearance=(p,dx,dz,dist,wide=.24)=>{
    const steps=Math.ceil(dist/.2)
    for(let i=2;i<=steps;i++){const d=dist*i/steps;if(index.inside(p[0]-dx*d,p[1]-dz*d,wide))return Math.max(0,(d-.25)/dist)}
    return 1
  }
  function aim(p,ride,dt){
    const own=ride&&ride.type!=='bike'&&mode<2?CHASE[ride.type](ride.type==='air'?7:spec(ride.kind).length):null,v=own??VIEWS[mode]
    if(mode===3){camera.position.set(p[0],rise(...p)+foot+1.66,p[1]);camera.rotation.set(clamp(-pitch,-1.45,1.45),-yaw,0,'YXZ');return}
    const dx=Math.sin(yaw),dz=-Math.cos(yaw),dist=v.dist*zoom,free=mode<2&&ride?.type!=='air'?clearance(p,dx,dz,dist):1
    reach=Math.min(free,reach+(free-reach)*(1-Math.exp(-dt*2.6)))
    const back=dist*reach,x=p[0]-dx*back,z=p[1]-dz*back
    camera.position.set(x,Math.max(foot+v.up*zoom+(1-reach)*.55+pitch*3,(index.raised(x,z)??0)+.3)+rise(x,z),z)
    camera.lookAt(p[0]+dx*v.ahead*reach,foot+v.aim-pitch*2.4+rise(...p),p[1]+dz*v.ahead*reach)
  }
  const w={camera,combat,traffic,furnish,animals,air,trikes,green,list,crowdDriver:crowd,uniforms,inView,places,
    crowd:{all:()=>list,near:(x,z,out=[])=>crowd.near(x,z,out),busy:(x,z)=>crowd.busy(x,z),play:(...a)=>crowd.play(...a),rejoin:x=>crowd.rejoin(x)},
    draw(state,dt,photo){
      dt=Math.max(0,dt)
      const {pos:p,dir,heading,speed,moving,auto,ride}=state
      foot+=(state.y-foot)*(first||Math.abs(state.y-foot)>2?1:1-Math.exp(-dt*(ride?6:12)));elapsed+=dt
      if(ride&&mode===3){base=heading;if(elapsed-looked>1.3&&!steady){orbit=deltaAngle(orbit,0)*Math.exp(-dt*3);pitch*=Math.exp(-dt*2)}}
      else if(ride){
        base+=orbit;orbit=0
        if(elapsed-looked>1.3){const k=1-Math.exp(-dt*(2.8+Math.min(speed,12)*.22));base+=deltaAngle(heading+(calm?0:clamp((ride.turn||0)*.22,-.26,.26)),base)*k;pitch*=Math.exp(-dt*2.3)}
      }else if(auto){
        if(dir!==null)base+=deltaAngle(dir,base)*(1-Math.exp(-dt*3.4))
        if(moving)orbit*=Math.exp(-dt*.55)
      }else{
        base+=orbit;orbit=0
        const turn=deltaAngle(dir,base)
        if(combat.lock!=null&&!steady&&elapsed-looked>1.1)base+=deltaAngle(combat.lock,base)*(1-Math.exp(-dt*2.2))
        else if(moving&&!steady&&elapsed-looked>1.1&&Math.abs(turn)<2.2)base+=Math.sin(turn)*Math.min(.85,speed*.2)*dt
      }
      if(!photo)yaw+=deltaAngle(base+orbit,yaw)*(first||mode===3?1:1-Math.exp(-dt*8))
      if(photo){camera.position.set(photo.eye[0],photo.eye[1]+rise(photo.eye[0],photo.eye[2]),photo.eye[2]);camera.lookAt(photo.at[0],photo.at[1]+rise(photo.at[0],photo.at[2]),photo.at[2])}
      else aim(combat.entry?.focus??p,ride,first?1:dt)
      camera.updateMatrixWorld();camera.matrixWorldInverse.copy(camera.matrixWorld).invert()
      const focus=[p[0],p[1],state.y]
      simCamera.position.copy(camera.position).y-=rise(camera.position.x,camera.position.z)
      lighting.tick(dt,elapsed)
      const jumped=length(lastP,focus)>60
      w.jumped=jumped
      if(jumped&&!first){hurry=elapsed+2.5;turns=0}
      const soon=!photo&&elapsed<hurry,mine=k=>!soon||elapsed>hurry-1.3||turns%4===(k+2)%4
      turns++
      if(length(lastP,focus)>2.6){blocks(p);lastP=[p[0],p[1]]}
      if(!photo&&ride&&ride.type!=='air')smashed+=furnish.shove(ride,ride.type==='car'?spec(ride.kind):null)
      if(!photo&&ride&&ride.type!=='air'&&speed>2.6)smashed+=furnish.smash(p[0]+Math.sin(heading)*.6,p[1]-Math.cos(heading)*.6,Math.sin(ride.course)*ride.v,-Math.cos(ride.course)*ride.v)
      if(mine(0)&&furnish.update(focus,first?0:dt))furnishedAt=[focus[0],focus[1]]
      const {hour}=lighting.clock()
      flown=ride?.type==='air'?ride:null
      const who=flown?null:{kind:ride?ride.kind:'walk',pos:p,heading,speed,radius:.4,back:!!ride&&ride.v<-.02}
      traffic.update(focus,yaw,dt,who,undefined,hour,jumped,jobs?.state()?.id,camera)
      let cr=null
      if(ride){const k=spec(ride.kind),sign=ride.v<0?-1:1,way=flown?ride.heading:ride.course,ground=!flown||ride.y-index.level(...ride.pos)<1.6;cr={speed:ground?speed:0,ground,dir:[sign*Math.sin(way),-sign*Math.cos(way)],length:flown?5:k.length??2,width:flown?1.9:k.width??.78}}
      crowd.update(focus,yaw,dt,first,mode===2?null:camera.position,cr,hour,furnish.vendors,state,photo?null:combat)
      animals.update(focus,simCamera,dt,{hour,rain:uniforms.wet.value,night:uniforms.night.value,occupied:traffic.occupied,ride,speed,noise:traffic.sounds(p)})
      if(first)furnishedAt=[focus[0],focus[1]]
      first=false
    },
    resize(a,b){width=a;height=b;camera.aspect=a/b;camera.updateProjectionMatrix()},
    project(p,h=.116+foot,walls=false){
      if(walls){const dx=p[0]-camera.position.x,dz=p[1]-camera.position.z,d=Math.hypot(dx,dz);if(d>32||d>.2&&clearance(p,dx/d,dz/d,d,.045)<1)return null}
      proj.set(p[0],h+rise(...p),p[1]).project(camera)
      return proj.z>1||proj.z< -1?null:[(1+proj.x)*width*.5,(1-proj.y)*height*.5,proj.z]
    },
    unproject(x,y){
      const ray=new T.Raycaster();ray.setFromCamera({x:x/width*2-1,y:1-y/height*2},camera)
      const over=t=>{ray.ray.at(t,proj);return proj.y-rise(proj.x,proj.z)-(index.raised(proj.x,proj.z)??0)}
      for(let a=0;a<640;){let b=a+Math.min(8,.35+a*.035);if(over(b)<=0){for(let j=0;j<14;j++){const m=(a+b)/2;over(m)>0?a=m:b=m}ray.ray.at(b,proj);return [proj.x,proj.z]}a=b}
      return null
    },
    cars:()=>traffic.inspect(),people:()=>list,hydrate:()=>Promise.resolve(),settled:Promise.resolve(),hasHero:()=>true,ensureHero:async()=>{},setHero:noop,portrait:noop,character:'hero',
    gear:{Mesh:T.Mesh,Sphere:T.SphereGeometry,Plane:T.PlaneGeometry,material:o=>new T.MeshStandardMaterial(o),Texture:T.CanvasTexture,Vector:T.Vector3},
    setLevel:async()=>{},inner:()=>1,setFestival(id){w.feast=id},setTihar(on){w.tihar=on},stepPhase:0,setTime:lighting.setTime,setWeather:lighting.setWeather,clock:lighting.clock,
    restoreSky(s,preset){lighting.setTime(s.hour,s.mode,true);lighting.setWeather(s,true);lighting.setWeather(preset);uniforms.damp.value=s.damp},
    setHeadlights:noop,inspectLight:noop,water:{},scene:null,panel:null,stats:()=>({calls:0,tris:0,visible:0,active:0}),
    orbit(dx,dy=0,direct=false){orbit+=dx;if(direct)yaw+=dx;looked=elapsed;pitch=clamp(pitch+dy,-2,1.1)},
    set steady(on){steady=on},adjustZoom(d){zoom=clamp(zoom*d,.6,2.2)},get wet(){return uniforms.wet.value},get calm(){return calm},
    toggleCalm(){calm=!calm;localStorage.setItem('galli-calm',calm?'1':'0');return calm},
    view(i){mode=i;orbit=pitch=0;zoom=reach=1;localStorage.setItem('galli-view',i)},
    arrived:p=>Math.hypot(p[0]-furnishedAt[0],p[1]-furnishedAt[1])<8,contact:(...a)=>traffic.contact(...a),
    obstacles(x,z,riding){
      const hits=furnish.near(x,z,riding)
      if(!riding)crowd.near(x,z,hits)
      green.near(x,z,hits);traffic.near(x,z,hits,riding);trikes.near(x,z,hits);air.near(x,z,hits);streetObstacles(x,z,hits)
      return animals.near(x,z,hits)
    },
    set jobs(q){jobs=q},busy:(x,z)=>crowd.busy(x,z),clutter:(x,z)=>furnish.near(x,z).some(o=>Math.hypot(o[0]-x,o[1]-z)<o[2]),shoo:(...a)=>animals.shoo?.(...a),honk:()=>crowd.honk(),
    bike(x,z,roofY){
      const a=air.near(x,z,null,roofY??index.raised(x,z)??0)
      if(a)return {name:a.kind,x:a.x,z:a.z,y:a.y,turn:Math.PI-a.turn,item:a}
      if(roofY!=null)return null
      const b=trikes.ride(x,z)??furnish.ride(x,z)
      return traffic.board(x,z,yaw,b)??b??null
    },
    take(b){if(b.k)return traffic.take(b);if(b.name==='rickshaw')return trikes.take(b);if(typeOf(b.name)==='bike')furnish.take(b);else air.take(b.item)},
    park(kind,x,z,turn,y=0,fallen=0,body,exit){
      if(body||typeOf(kind)==='car')return traffic.park(kind,x,z,Math.PI-turn,body?.colour,body,exit)
      if(kind==='rickshaw')return trikes.park(x,z,turn)
      if(typeOf(kind)==='bike')furnish.park(kind,x,z,turn,fallen);else air.park(kind,x,z,y,Math.PI-turn)
    },
    home(kind,[x,z]){
      const pads=kind==='plane'?[HANGAR,SPARE]:HELIPADS.map(([u,v,y])=>[u,v,Math.max(y,index.level(u,v)),.4])
      const far=([u,v])=>Math.hypot(u-x,v-z)+(v===SPARE[1]?1e5:0)
      return pads.filter(([u,v])=>!air.near(u,v)).sort((a,b)=>far(a)-far(b))[0]??null
    },
    around:p=>({traffic:traffic.sounds(p),aircraft:planes,signals:traffic.signals.all,tihar:!!w.tihar,flash:0,rain:uniforms.wet.value}),happened:()=>(traffic.events()??[]).concat(animals.events()??[]),
    smashes(){const n=smashed;smashed=0;return n},recenter(dir){base=dir;orbit=0},face(p,[x,z]){base=Math.atan2(x-p[0],p[1]-z);orbit=pitch=0},
    reset(){first=true;yaw=base=-1.07;orbit=pitch=0;zoom=1},inspect:noop,fly:noop,get yaw(){return yaw},get mode(){return mode},pending:true}
  for(const [i,[x,z,y]] of HELIPADS.entries())air.park('heli',x,z,Math.max(y,index.level(x,z)),i*1.9+.4)
  air.park('plane',...[HANGAR[0],HANGAR[1],HANGAR[2],HANGAR[3]])
  return world=w
}
// The bookkeeping of src/aircraft.js without the models.
function aircraft(){
  const parked=[]
  return {parked,
    park(kind,x,z,y,turn){const item={kind,x,z,y,turn};parked.push(item);return item},
    take(item){const i=parked.indexOf(item);if(i>=0)parked.splice(i,1);return item},
    near(x,z,hits,y){
      let closest=null,range=4
      for(const item of parked){
        if(Math.abs(x-item.x)>7||Math.abs(z-item.z)>7)continue
        if(hits){
          const heli=item.kind==='heli',u=Math.sin(item.turn),v=-Math.cos(item.turn),t=Math.max(heli?-1.33:-2.2,Math.min(1.96,(x-item.x)*u+(z-item.z)*v))
          hits.push([item.x+t*u,item.z+t*v,heli?.92:.59])
        }
        const d=Math.hypot(x-item.x,z-item.z)
        if(d<=range&&(y==null||Math.abs(item.y-y)<.65)){closest=item;range=d}
      }
      return closest
    }}
}
// The cycle rickshaws of src/cockpit.js.
function rickshaws(index){
  const parked=[]
  const park=(x,z,turn)=>{parked.push({name:'rickshaw',x,z,y:index.level(x,z),turn})}
  park(-332,264,2.86);park(321,-156,1.46);park(364,-1184,2.88)
  return {parked,park,take(b){parked.splice(parked.indexOf(b),1)},ride:(x,z)=>parked.find(p=>Math.hypot(p.x-x,p.z-z)<1.94),
    near(x,z,hits){for(const p of parked)if(Math.abs(x-p.x)<3&&Math.abs(z-p.z)<3)hits.push([p.x,p.z,.35],[p.x-Math.sin(p.turn),p.z-Math.cos(p.turn),.56],[p.x+.61*Math.sin(p.turn),p.z+.61*Math.cos(p.turn),.31]);return hits}}
}
