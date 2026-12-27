import * as T from 'three'
import {trail} from './trail.js'
import {sunlight} from './sunlight.js'
import {createCity} from './blocks.js'
import {cityIndex} from './spatial.js'
import {occlusion,vertex,fragment} from './surfaces.js'
import {skyline} from './sky.js'
import {hero as makeHero,crowd as makeCrowd} from './people.js'
import {props as makeProps} from './props.js'
import {length,network} from './navigation.js'
import {extras} from './landmarks/index.js'
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
export const deltaAngle=(to,from)=>Math.atan2(Math.sin(to-from),Math.cos(to-from))
const rgb=s=>new T.Color().set(s).convertLinearToSRGB()

function rainSystem(scene){
  const geo=new T.BufferGeometry(),arr=[]
  for(let i=0;i<900;i++){
    const x=(Math.random()-.5)*36,z=(Math.random()-.5)*36,y=Math.random()*24
    arr.push(x,y,z,x+.03,y-.36,z+.04)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(arr,3))
  const rain=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xc5d8e6,transparent:true,opacity:.34,depthWrite:false}))
  rain.visible=false;rain.frustumCulled=false;scene.add(rain)
  return rain
}
// Camera distance, eye height, look-ahead, aim height, vertical field of view.
const VIEWS=[
  {dist:4.7,up:2.45,ahead:5,aim:1.12,fov:57},
  {dist:2.35,up:1.72,ahead:6,aim:1.5,fov:66},
  {dist:15,up:52,ahead:5,aim:0,fov:50}
]
export function createWorld(canvas,map,profiles,{textures,models}){
  const data={...map,buildings:[...map.buildings,...extras]}
  const small=matchMedia('(pointer:coarse)').matches||Math.min(screen.width,screen.height)<560
  const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'high-performance'})
  renderer.info.autoReset=false
  const scene=new T.Scene(),buildings=new T.Scene(),people=new T.Scene()
  const camera=new T.PerspectiveCamera(58,1,.12,710)
  scene.add(buildings,people)
  const index=cityIndex(data),graph=network(data.nodes,data.roads)
  const sky=skyline(scene,profiles,textures.sky)
  const shadow=sunlight(renderer,small)
  const uniforms={...shadow.uniforms,
    living:{value:textures.living},shops:{value:textures.shops},lanes:{value:textures.lanes},
    heritage:{value:textures.heritage},materials:{value:textures.materials},density:{value:occlusion(data)},
    hero:{value:new T.Vector2()},sunPower:{value:1},
    fogColor:{value:new T.Color()},wet:{value:0},night:{value:0},sight:{value:230}}
  // Lit models share the street's shadows and haze.
  const lit={...shadow.uniforms,sunPower:uniforms.sunPower,cityFog:uniforms.fogColor,sight:uniforms.sight}
  const mat=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide})
  const ambient=new T.HemisphereLight(0xdfe9f7,0x9a8674,2.1)
  const sun=new T.DirectionalLight(0xfff0d8,2.6)
  sun.position.copy(shadow.uniforms.sunDir.value).multiplyScalar(10);scene.add(ambient,sun)
  const city=createCity(buildings,mat,data,index,small)
  const hero=makeHero(people,models,lit,'male')
  const crowd=makeCrowd(people,models,lit,index,graph.edges,data.nodes,small?14:34)
  const furnish=makeProps(buildings,models,lit,data,index,small)
  const rain=rainSystem(scene),route=trail(scene,data.nodes)
  let yaw=-1.07,orbit=0,pitch=0,mode=0,zoom=1,width=1,height=1,ratio=1,load=true,base=-1.07,reach=1,slide=0
  let lastP=[Infinity,Infinity],lastYaw=7,lastZoom=-1,first=true,elapsed=0,hold=null
  function light(night,wet,cloud=0){
    const dull=Math.max(wet,cloud*.6)
    uniforms.wet.value=wet;uniforms.night.value=night
    uniforms.sunPower.value=(1-dull*.86)*(1-night*.88)
    uniforms.fogColor.value.copy(rgb('#e2ddd0')).lerp(rgb('#b9c1c5'),dull).lerp(rgb('#1a2233'),night)
    uniforms.sight.value=(small?200:250)-70*wet-30*night
    sky.light(night,dull,uniforms.fogColor.value)
    rain.visible=wet>.48
    ambient.intensity=3.1-night*2.2-wet*.5;sun.intensity=3.9*uniforms.sunPower.value
    sun.color.set(night>.5?0x8fa6ff:0xfff0d8)
  }
  light(0,0)
  function resize(w,h,scale){
    width=w;height=h;ratio=scale
    renderer.setPixelRatio(scale);renderer.setSize(w,h,false)
    camera.aspect=w/h;camera.fov=VIEWS[mode].fov+(w/h<.85?9:0);camera.updateProjectionMatrix()
    load=true
  }
  const proj=new T.Vector3(),ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0)
  function project(p,h=.116){
    proj.set(p[0],h,p[1]).project(camera)
    if(proj.z>1||proj.z< -1)return null
    return [(1+proj.x)*width*.5,(1-proj.y)*height*.5,proj.z]
  }
  function unproject(x,y){
    ray.setFromCamera({x:x/width*2-1,y:1-y/height*2},camera)
    return ray.ray.intersectPlane(plane,proj)?[proj.x,proj.z]:null
  }
  // Share of the wanted distance that is free of walls behind the courier.
  function clearance(p,dx,dz,dist){
    const steps=Math.ceil(dist/.2)
    for(let i=2;i<=steps;i++){
      const d=dist*i/steps
      if(index.inside(p[0]-dx*d,p[1]-dz*d,.24))return Math.max(.2,(d-.25)/dist)
    }
    return 1
  }
  // Step sideways when a wall crowds one side of the lens.
  function ease(x,z,dx,dz){
    const near=s=>{for(let o=.35;o<1.5;o+=.23)if(index.inside(x-dz*s*o,z+dx*s*o,.05))return o;return 1.5}
    return clamp((near(1)-near(-1))*.42,-.5,.5)
  }
  function aim(p,dt){
    const v=VIEWS[mode],dist=v.dist*zoom
    const dx=Math.sin(yaw),dz=-Math.cos(yaw)
    let up=v.up*zoom,back=dist
    if(mode<2){
      const free=clearance(p,dx,dz,dist)
      // Close in at once, ease back out.
      reach=free<reach?free+(reach-free)*Math.exp(-dt*22):reach+(free-reach)*(1-Math.exp(-dt*2.6))
      back=dist*reach
      slide+=(ease(p[0]-dx*back,p[1]-dz*back,dx,dz)-slide)*(1-Math.exp(-dt*4))
      up=clamp(up+pitch*3+(1-reach)*.55,.5,7)
    }
    if(mode===2)slide=0
    camera.position.set(p[0]-dx*back-dz*slide,up,p[1]-dz*back+dx*slide)
    camera.lookAt(p[0]+dx*v.ahead*zoom,v.aim-pitch*2.4,p[1]+dz*v.ahead*zoom)
  }
  function draw(state,dt){
    renderer.info.reset()
    const {pos:p,dir,heading,travel,moving}=state
    elapsed+=dt
    const blend=1-Math.exp(-dt*3.4)
    if(moving&&dir!==null)base+=deltaAngle(dir,base)*blend
    if(moving&&!hold)orbit*=Math.exp(-dt*.55)
    yaw+=deltaAngle(base+orbit,yaw)*(first?1:1-Math.exp(-dt*8))
    if(hold&&hold.eye){
      camera.position.set(...hold.eye);camera.lookAt(...hold.at)
    }else aim(p,first?1:dt)
    const focus=hold?.eye?[hold.eye[0],hold.eye[2]]:p
    sky.group.position.copy(camera.position)
    uniforms.hero.value.set(p[0],p[1])
    camera.updateMatrixWorld()
    const hadLoad=load
    if(load||length(lastP,focus)>2.6||Math.abs(deltaAngle(yaw,lastYaw))>.038||lastZoom!==zoom){
      load=city.update(camera,focus,first)
      lastYaw=yaw;lastP=focus;lastZoom=zoom
    }
    const moved=furnish(focus)
    hero(p,index.level(...p),heading,travel,moving,dt)
    crowd(focus,yaw,dt,first)
    shadow.refresh(buildings,people,focus,moved||hadLoad&&!load,true)
    route(state)
    rain.position.set(focus[0],-((elapsed*13)%12),focus[1])
    renderer.render(scene,camera)
    first=false
  }
  return {
    draw,resize,light,project,unproject,
    orbit(dx,dy=0){orbit+=dx;pitch=clamp(pitch+dy,-.5,1.1);load=true},
    adjustZoom(delta){zoom=clamp(zoom*delta,.6,2.2);load=true},
    view(i){mode=i;orbit=0;pitch=0;zoom=1;reach=1;resize(width,height,ratio)},
    recenter(dir){base=dir;orbit=0},
    // Turn the camera toward a place, for arrivals.
    face(p,[x,z]){base=Math.atan2(x-p[0],p[1]-z);orbit=0;pitch=0},
    reset(){first=true;yaw=base=-1.07;orbit=pitch=0;zoom=1;mode=0;load=true;resize(width,height,ratio)},
    // Free camera for checks: fixed eye and target in metres.
    inspect(eye,at){hold=eye?{eye,at}:null;first=true;load=true},
    get yaw(){return yaw},get mode(){return mode},
    get pending(){return true},
    stats:()=>({...city.stats(),calls:renderer.info.render.calls,tris:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,scale:ratio})
  }
}
