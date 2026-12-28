import * as T from 'three'
import {decode} from '../../src/valley.js'
import {greenery} from '../../src/greenery.js'
import {cityIndex} from '../../src/spatial.js'
import {network} from '../../src/navigation.js'
import {gunzipSync} from 'fflate'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {unzipSync} from 'fflate'
import {atmosphere,headlights} from '../../src/light.js'
import {sunlight,shadows} from '../../src/sunlight.js'
import {solid} from '../../src/streets-edge.js'
import {hero,heroes,kinds,pedestrian,crowd} from '../../src/people.js'
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const models={}
await Promise.all(Object.entries(unzipSync(Uint8Array.fromBase64(GAME_ART))).map(async([file,bytes])=>{
 models[file.split('.')[0]]=await loader.parseAsync(bytes.slice().buffer,'')
}))
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
document.body.append(renderer.domElement)
const scene=new T.Scene(),people=new T.Scene(),blank=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.04,100)
const shadow=sunlight(renderer,false)
const lit={...shadow.uniforms,sunPower:{value:1},cityFog:{value:new T.Color(.86,.84,.8)},sight:{value:250}}
const hemi=new T.HemisphereLight(0xdfe9f7,0x9a8674,3.1),sun=new T.DirectionalLight(0xfff0d8,3.9)
Object.assign(lit,headlights().uniforms,{fogColor:lit.cityFog,night:{value:0},wet:{value:0},fieldAt:{value:new T.Vector2()},lightField:{value:new T.DataTexture()}})
atmosphere(lit,hemi,sun).tick(0,0)
scene.background=new T.Color(0x919da3)
scene.add(people,hemi,sun)
const ground=new T.Mesh(new T.PlaneGeometry(32,32),new T.ShaderMaterial({uniforms:lit,vertexShader:'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:shadows+'\nvarying vec3 p;void main(){gl_FragColor=vec4(vec3(.52,.55,.57)*(1.-peopleShade(p)*.35),1.);}' }))
ground.rotation.x=-Math.PI/2;scene.add(ground)
const actors=heroes.map(h=>{
 const root=new T.Group();people.add(root)
 const update=hero(root,models,lit,h.animation,h.id)
 update([0,0],0,Math.PI,0,.01)
 return {root,update,z:0}
})
const line=kinds.map((kind,i)=>{
 const w=pedestrian(models,lit,kind)
 const clip=models[kind[0]==='F'?'female':'male'].animations.find(a=>a.name==='idle')
 w.mixer.clipAction(clip).play();w.pose(i*.4,0);people.add(w.root)
 return w
})
let ww,hh
function draw(w,h,eye,at,fov){
 if(w!==ww||h!==hh)renderer.setSize(ww=w,hh=h)
 camera.aspect=w/h;camera.fov=fov;camera.updateProjectionMatrix()
 camera.position.set(...eye);camera.lookAt(...at)
 shadow.refresh(blank,people,[0,0],false,true)
 renderer.render(scene,camera)
 return renderer.domElement.toDataURL('image/png').split(',')[1]
}
const mount={kind:'moto',lean:0,lift:0,steer:0,v:7,roll:1,throttle:.5}
window.shot=(mode,n=0,angle=0,speed=0,dt=0)=>{
 const single=mode==='kit'||mode==='nearby'||mode==='profile',show=mode==='crowd'||single
 actors.forEach(({root},i)=>root.visible=!show&&i===n)
 line.forEach(({root},i)=>{
   root.visible=show&&(single?i===n:Math.floor(i/7)===n)
   root.position.set(single?0:i%7-3,0,0);root.rotation.y=single?0:.12*Math.sin(i)
 })
 if(mode==='portrait'||mode==='nape'){
   const y=n===1?1.598:1.662
   const yaw=mode==='nape'?Math.PI:0
   return draw(576,576,[.7*Math.sin(yaw),y+.03,.7*Math.cos(yaw)],[0,y,0],29)
 }
 if(mode==='follow')return draw(424,900,[0,2.45,-4.7],[0,1.12,5],57)
 if(mode==='crowd')return draw(1680,536,[0,1.26,5.92],[0,.94,0],21)
 if(mode==='nearby')return draw(340,396,[.22,1.65,1.24],[0,1.60,0],24)
 if(mode==='profile')return draw(420,510,[1.86*Math.sin(angle),1.55,1.86*Math.cos(angle)],[0,1.38,0],35)
 if(mode==='kit')return draw(420,700,[2.9*Math.sin(angle),1.38,2.9*Math.cos(angle)],[0,.96,0],39)
 const {root,update}=actors[n]
 if(dt){
   // Simulate actual displacement for toe locks, then recenter for the shot.
   const steps=Math.ceil(dt*60),step=dt/steps
   root.position.z=0
   for(let j=0;j<steps;j++){
     actors[n].z+=speed*step
     update([0,actors[n].z],0,Math.PI,speed,step,mode==='bike'?mount:null)
   }
   root.position.z=-actors[n].z
 }
 const close=mode==='face',bike=mode==='bike',strip=mode==='run'
 const r=close?1.5:bike?3.7:strip?3.53:3.15,y=close?(n===1?1.59:1.66):bike?1.03:.94
 return draw(close?512:bike?860:strip?216:384,close?512:strip?336:600,[Math.sin(angle)*r,close?y+.02:bike?1.19:1.08,Math.cos(angle)*r],[0,y,0],close?17:bike?32:36)
}
window.stats=()=>{
 let sizes=[]
 for(const w of line){
  w.root.visible=true
  sizes.push([0,1,2].map(lod=>{w.pose(.01,lod);let n=0;w.root.traverseVisible(o=>{if(o.isMesh)n+=o.geometry.index.count/3});return n}))
 }
 return {sizes,renderer:renderer.getContext().getParameter(renderer.getContext().getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}
}
const data=CITY?decode(gunzipSync(Uint8Array.fromBase64(CITY))):null
const index=data&&cityIndex(data),graph=data&&network(data.nodes,data.roads),green=data&&greenery(data,index)
window.bench=count=>{
 let seed=489
 const old=Math.random;Math.random=()=>((seed=seed*16807%2147483647)/2147483647)
 const {nodes,edges}=graph
 const [x,z]=nodes[data.stops[0]],level=index.level
 const eye=new T.Vector3()
 const actorsScene=new T.Scene(),walker=crowd(actorsScene,models,lit,index,edges,nodes,count,green.near)
 const move=hero(actorsScene,models,lit,'male')
 let cpu=0,updates=0,all=0
 for(let i=0;i<600;i++){
  const p=[x+13*Math.sin(i*.006),z],t=performance.now()
  move(p,level,Math.PI/2,4.2,1/60,null,1.3)
  walker.update(p,1.3,1/60,i===0,eye.set(p[0]-4,2,z+1),null)
  const u=performance.now()
  actorsScene.updateMatrixWorld()
  actorsScene.traverseVisible(o=>{if(o.isSkinnedMesh)o.skeleton.update()})
  const end=performance.now()
  if(i>=100){updates+=u-t;cpu+=end-t;all++}
 }
 Math.random=old
 return {count,updates:updates/all,withTraversal:cpu/all,visible:actorsScene.children.filter(o=>o.visible).length}
}

window.contacts=()=>{
 const world=new T.Scene()
 const move=hero(world,models,lit,'male')
 const ankle=world.getObjectByName('Bip01_L_Foot'),toe=world.getObjectByName('Bip01_L_Toe0')
 const p=new T.Vector3(),q=new T.Vector3()
 const report=[]
 let z=0
 for(const speed of [1.5,3.1,4.2,7]){
   let prev=0,drift=0,contacts=0,min=Infinity,max=-Infinity
   for(let i=0;i<240;i++){
     z+=speed/60
     move([0,z],()=>0,Math.PI,speed,1/60)
     toe.getWorldPosition(p);ankle.getWorldPosition(q)
     if(!Number.isFinite(p.y))throw Error('Non-finite IK')
     if(i>=60){
       min=Math.min(min,p.y);max=Math.max(max,p.y)
       if(p.y<.018&&prev){drift+=Math.abs(p.z-prev);contacts++}
     }
     prev=p.y<.018?p.z:0
   }
   report.push({speed,contacts,min,max,mmPerFrame:1000*drift/contacts})
 }
 return report
}

// Exercise both directions of a step, a pitched and banked motorcycle,
// a car/aircraft visibility change and a dismount on all three rigs.
window.fitting=()=>heroes.map(h=>{
 const stage=new T.Scene(),move=hero(stage,models,lit,h.animation,h.id)
 const heights=(x,z)=>z*.08+(z>1&&z<2?.16:0)
 for(let i=0;i<180;i++){
   const z=i/60*1.5
   move([0,z],heights,Math.PI,1.5,1/60,null,Math.PI+.29)
   stage.updateMatrixWorld()
   const toe=stage.getObjectByName('Bip01_L_Toe0').matrixWorld.elements
   if(!toe.every(Number.isFinite)||Math.abs(toe[13]-heights(0,z))>.62)throw Error('Step reach')
 }
 move([0,0],0,Math.PI,4,1/60,{...mount,slope:.14,lean:-.17})
 const tilt=stage.children[0].children[0]
 if(Math.abs(tilt.rotation.x+.14)>.0001)throw Error('Bike pitch')
 move.show(false)
 if(stage.children[0].visible)throw Error('Vehicle visibility')
 move.show(true)
 move([0,0],0,Math.PI,0,1/60,null)
 let triangles=0
 stage.traverseVisible(o=>{
   if(!o.isMesh)return
   const {index,attributes:{uv}}=o.geometry
   triangles+=index.count/3
   if(o.material.name==='f012_head'){
     for(const i of index.array){
       if(Math.hypot(uv.getX(i)-.3635,uv.getY(i)-.842)<.043)throw Error('Lip hoop still present')
     }
   }
 })
 if(triangles<9000||triangles>25000)throw Error('Triangle count '+triangles)
 return {id:h.id,triangles}
})

// Straight test roads isolate offsets and crossing angles from map geometry.
// The street pole and synthetic tree occupy opposite pavements.
window.pavements=()=>{
 const results=[],previous=Math.random
 for(const [k,w,main,busy=false] of [[2,9,true],[3,5.2,true],[1,6,true],[1,5.9,false],[0,3,false],[2,9,true,true]]){
   const nodes=[[-95,0],[0,0],[95,0]],{edges}=network(nodes,[[w,'',k,[0,1,2],1]])
   const lanes=[0,1].map(i=>({from:i,to:i+1,a:nodes[i],b:nodes[i+1],dx:95,dz:0,d2:95**2,k,w}))
   const kerb=w*.5
   const tree=[6,kerb+.9,.39],pole=[-9,-kerb-.9,.24]
   const trees=(x,z,hits)=>{hits.push(tree);return hits}
   solid(pole,pole[2])
   const index={
     nearest(x,z,accept){
       const lane=lanes[+(x>=0)]
       return accept&&!accept(lane)?null:{lane,d:Math.abs(z),t:(x-lane.a[0])/95}
     },
     inside(x,z,r){return Math.abs(x-18)<1+r&&z>kerb+.08-r},
     level(x,z){return .32+.02*x}
   }
   const stage=new T.Scene()
   let seed=42;Math.random=()=>((seed=seed*16807%2147483647)/2147483647)
   const traffic=busy?Array.from({length:35},(_,i)=>({x:i*4-68,z:0,fx:1,fz:0,l:2,speed:0})):[]
   const walkers=crowd(stage,models,lit,index,edges,nodes,16,trees,()=>traffic)
   const last=new Map(),counts=[0,0]
   let crossings=0,aligned=0,blocked=0,inLane=0
   for(let frame=0;frame<1050;frame++){
     walkers.update([0,0],0,1/20,frame===0,null,null)
     for(const actor of stage.children){
       if(!actor.visible)continue
       const {x,z}=actor.position
       const old=last.get(actor)
       if(Math.abs(actor.position.y-index.level(x,z))>.001)throw Error('Lost ground')
       if(index.inside(x,z,.24)||[pole,tree].some(([u,v,r])=>Math.hypot(x-u,z-v)<r+.26))blocked++
       if(Math.abs(z)<kerb-.02){
         inLane++
         if(main&&old){
           if(Math.abs(x-old.x)>.001||Math.abs(z-old.z)<.1)throw Error('Walking along traffic '+[k,w,frame,x,z,old.x,old.z])
           if(z*old.z<=0)crossings++
         }
       }else{
         counts[+(z>0)]++
         if(Math.abs(Math.abs(z)-kerb-.9)<.11)aligned++
       }
       last.set(actor,{x,z})
     }
   }
   results.push({k,w,busy,counts,inLane,aligned,blocked,crossings})
   if(blocked||main&&((busy?inLane:!crossings)||!counts[0]||!counts[1]||!aligned)||!main&&!inLane)throw Error(JSON.stringify(results))
 }
 Math.random=previous
 return results
}
