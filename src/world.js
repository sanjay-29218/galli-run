import * as T from 'three'
import {trail} from './trail.js'
import {sunlight} from './sunlight.js'
import { createCity } from './blocks.js'
import { surfaces,vertex,fragment } from './surfaces.js'
import {length} from './navigation.js'
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
export const deltaAngle=(to,from)=>Math.atan2(Math.sin(to-from),Math.cos(to-from))
const rgb=s=>new T.Color().set(s).convertLinearToSRGB()

// A sampled 360 degree horizon at three distance bands. The vertical scale is
// slightly exaggerated for the small screen. Screen fog hides the crop boundary.
function skyline(scene,profiles){
  const group=new T.Group()
  const skyMat=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{high:{value:rgb('#65b9eb')},low:{value:rgb('#ffe6b3')},dark:{value:0}},
    vertexShader:`varying vec3 vDir; void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 vDir;uniform vec3 high;uniform vec3 low;uniform float dark;
     void main(){vec3 d=normalize(vDir);float t=smoothstep(-.06,.48,d.y);
     float sun=length(d-vec3(-.85,.29,-.45));
     vec3 c=mix(low,high,t);
     c+=vec3(1.,.72,.35)*(.55*exp(-6.*sun)+.48*(1.-smoothstep(.051,.054,sun)))*(1.-dark);
     gl_FragColor=vec4(c,1.);}`
  })
  const sky=new T.Mesh(new T.SphereGeometry(600,48,24),skyMat)
  sky.renderOrder=-5;sky.frustumCulled=false;group.add(sky)
  const mats=[]
  for(let j=2;j>=0;j--){
    const profile=profiles[j],positions=[],r=305+j*72
    const p=i=>{
      const a=i/profile.length*2*Math.PI
      const elevation=profile[i%profile.length]*.0001
      return [r*Math.sin(a),r*(elevation*1.34-.013),-r*Math.cos(a)]
    }
    for(let i=0;i<profile.length;i++){
      const a=p(i),b=p(i+1),ab=[a[0],-76,a[2]],bb=[b[0],-76,b[2]]
      positions.push(...a,...b,...bb,...bb,...ab,...a)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    const mat=new T.MeshBasicMaterial({side:T.DoubleSide,depthWrite:false,fog:false})
    const mesh=new T.Mesh(g,mat);mesh.renderOrder=-4+(2-j)
    mats[j]=mat;group.add(mesh)
  }
  scene.add(group)
  return {group,light(night,wet,fog){
    skyMat.uniforms.high.value.copy(rgb('#489dd5')).lerp(rgb('#8e9eaa'),wet).lerp(rgb('#0c1738'),night)
    skyMat.uniforms.low.value.copy(fog);skyMat.uniforms.dark.value=Math.max(night,wet)
    for(let i=0;i<3;i++){
      mats[i].color.copy(rgb(['#708f82','#7a99a0','#98abb0'][i])).lerp(fog,.1+i*.12+wet*.24).lerp(rgb('#1c2b48'),night).convertSRGBToLinear()
    }
  }}
}
function courier(scene){
  // All rigid parts share two draw calls. Limb pivots are animated in local space.
  const group=new T.Group(), matrix=new T.Matrix4(), color=new T.Color()
  const mat=new T.MeshLambertMaterial()
  const boxes=new T.InstancedMesh(new T.BoxGeometry(1,1,1),mat,48)
  const balls=new T.InstancedMesh(new T.SphereGeometry(.5,12,8),mat,16)
  boxes.frustumCulled=balls.frustumCulled=false
  boxes.instanceMatrix.setUsage(T.DynamicDrawUsage)
  group.add(boxes,balls);scene.add(group)
  const shadow=new T.Mesh(new T.CircleGeometry(.51,24),new T.MeshBasicMaterial({color:0x392623,transparent:true,opacity:.36,depthWrite:false}))
  shadow.rotation.x=-Math.PI*.5;scene.add(shadow)
  const parts=[], scaling=new T.Vector3()
  function part(x,y,z,w,h,d,c,ball=false,pivot=0){
    const mesh=ball?balls:boxes
    const index=parts.filter(p=>p.mesh===mesh).length
    mesh.setColorAt(index,color.set(c))
    parts.push({mesh,index,x,y,z,w,h,d,pivot})
  }
  const orange=0xed4920,dark=0x192936,skin=0xa15730,yellow=0xffb524
  part(0,.985,0,.54,.69,.37,orange)
  part(0,.72,0,.51,.17,.35,dark)
  part(0,1.27,0,.61,.28,.48,0xb92916,true)
  part(0,1.495,-.04,.524,.55,.533,skin,true)
  part(0,1.54,.046,.56,.48,.5,0x2e2021,true)
  part(0,1.73,.0,.6,.33,.61,yellow,true)
  part(0,1.684,-.175,.58,.07,.54,0xf29715)
  part(0,1.88,.02,.10,.08,.1,orange,true)
  part(0,1.023,.254,.50,.63,.225,0x422924)
  part(0,1.039,.277,.457,.562,.25,yellow)
  part(0,1.12,.411,.43,.083,.015,0xffdc86)
  part(0,.933,.417,.235,.17,.025,0xf6e2ba)
  part(0,.93,.432,.136,.043,.01,0xde3c20)
  for(const s of [-1,1]){
    part(s*.122,1.547,-.283,.047,.069,.047,dark,true)
    part(s*.2,1.29,.13,.063,.11,.24,0x422924)
    part(s*.14,.44,0,.207,.59,.222,dark,false,s)
    part(s*.14,.15,-.05,.225,.2,.35,0x203946,false,s)
    part(s*.14,.064,-.06,.244,.069,.375,0xf8dfad,false,s)
    part(s*.336,1.055,0,.17,.41,.23,orange,false,-2*s)
    part(s*.34,.83,0,.16,.193,.179,skin,true,-2*s)
  }
  boxes.count=parts.filter(p=>p.mesh===boxes).length;balls.count=parts.length-boxes.count
  group.scale.setScalar(1.28)
  let yaw=-.58
  return (p,heading,phase,moving,dt)=>{
    yaw+=deltaAngle(heading,yaw)*(1-Math.exp(-dt*12))
    group.position.set(p[0],.08+(moving?.055*Math.abs(Math.sin(phase)):0),p[1])
    shadow.position.set(p[0]+.11,.089,p[1]+.05)
    group.rotation.y=-yaw
    for(const v of parts){
      const ry=Math.abs(v.pivot)===2?1.22:.71
      const angle=v.pivot&&moving?Math.sign(v.pivot)*Math.sin(phase)*.68:0
      matrix.makeRotationX(angle)
      matrix.scale(scaling.set(v.w,v.h,v.d))
      matrix.setPosition(v.x,ry+(v.y-ry)*Math.cos(angle),v.z+(v.y-ry)*Math.sin(angle))
      v.mesh.setMatrixAt(v.index,matrix)
    }
    boxes.instanceMatrix.needsUpdate=balls.instanceMatrix.needsUpdate=true
  }
}
function rainSystem(scene){
  const geo=new T.BufferGeometry(),arr=[]
  for(let i=0;i<600;i++){
    const x=(Math.random()-.5)*48,z=(Math.random()-.5)*48,y=Math.random()*24
    arr.push(x,y,z,x+.043,y-.41,z+.06)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(arr,3))
  const rain=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xc5e8ff,transparent:true,opacity:.51,depthWrite:false}))
  rain.visible=false;scene.add(rain)
  return rain
}
export function createWorld(canvas,data,profiles){
  const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'default'})
  renderer.info.autoReset=false
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.18,710)
  const sky=skyline(scene,profiles)
  const shadow=sunlight(renderer),buildings=new T.Scene()
  scene.add(buildings)
  const uniforms={...shadow.uniforms,atlas:{value:surfaces()},hero:{value:new T.Vector2()},fogColor:{value:rgb('#ffe8bf')},wet:{value:0},night:{value:0},sight:{value:180}}
  const mat=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide})
  const ambient=new T.HemisphereLight(0xffefd0,0xbca294,2.2)
  const sun=new T.DirectionalLight(0xffeed1,2.1)
  sun.position.set(-7,9,-4);scene.add(ambient,sun)
  const city=createCity(buildings,mat,data), hero=courier(scene),rain=rainSystem(scene),route=trail(scene,data.nodes)
  let yaw=-1.07,orbit=0,mode=0,zoom=1,width=0,height=0,ratio=1,load=true,base=-1.07
  let lastP=[Infinity,Infinity],lastYaw=7,lastZoom=-1,first=true,elapsed=0
  function light(night,wet,cloud=0){
    uniforms.wet.value=wet;uniforms.night.value=night
    uniforms.fogColor.value.copy(rgb('#ffe7bd')).lerp(rgb('#c8d0cc'),Math.max(wet,cloud*.63)).lerp(rgb('#223653'),night)
    uniforms.sight.value=183-52*wet-19*night
    sky.light(night,wet,uniforms.fogColor.value)
    rain.visible=wet>.48
    ambient.intensity=2.15-night*.89;sun.intensity=1.85-wet*.92-night*1.35
    sun.color.set(night>.5?0x8fabff:0xffefdc)
  }
  light(0,0)
  function resize(w,h,scale){
    width=w;height=h;ratio=scale
    renderer.setPixelRatio(scale);renderer.setSize(w,h,false)
    camera.aspect=w/h;camera.fov=mode===1?65:(w/h<.85?64:56);camera.updateProjectionMatrix()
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
  function draw(state,dt){
    renderer.info.reset()
    const {pos:p,dir,heading,travel,moving}=state
    elapsed+=dt
    const blend=1-Math.exp(-dt*4.8)
    if(moving&&dir!==null)base+=deltaAngle(dir,base)*blend
    yaw+=deltaAngle(base+orbit,yaw)*(first?1:blend)
    const mobile=width/height<.88
    const [dist,up,ahead,aim]=mode===0?[mobile?10:9,mobile?6.4:5.55,8,1.25]:mode===1?[5,3.05,6.9,.4]:[18,52,5,0]
    const dx=Math.sin(yaw),dz=-Math.cos(yaw)
    camera.position.set(p[0]-dx*dist*zoom,up*zoom,p[1]-dz*dist*zoom)
    camera.lookAt(p[0]+dx*ahead*zoom,aim,p[1]+dz*ahead*zoom)
    sky.group.position.copy(camera.position)
    uniforms.hero.value.set(p[0],p[1])
    camera.updateMatrixWorld()
    const hadLoad=load
    if(load||length(lastP,p)>2.6||Math.abs(deltaAngle(yaw,lastYaw))>.038||lastZoom!==zoom){
      load=city.update(camera,p,first)
      lastYaw=yaw;lastP=p;lastZoom=zoom
    }
    shadow.refresh(buildings,p,hadLoad&&!load)
    hero(p,heading,travel*2.77,moving,dt)
    route(state)
    rain.position.set(p[0],-((elapsed*11)%12),p[1])
    renderer.render(scene,camera)
    first=false
  }
  return {
    draw,resize,light,project,unproject,
    orbit(dx){orbit+=dx;load=true},
    adjustZoom(delta){zoom=clamp(zoom*delta,.66,1.9);load=true},
    view(i){mode=i;orbit=0;zoom=1;resize(width,height,ratio)},
    recenter(dir){base=dir;orbit=0},
    reset(){first=true;yaw=base=-1.07;orbit=0;zoom=1;mode=0;load=true;resize(width,height,ratio)},
    get yaw(){return yaw},get mode(){return mode},
    get pending(){return load||Math.abs(deltaAngle(base+orbit,yaw))>.003},
    stats:()=>({...city.stats(),calls:renderer.info.render.calls,tris:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,scale:ratio})
  }
}
