import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {loadBodies,coachFleet} from '../../../../src/big-pro.js'
import {fleetView} from '../../../../src/fleet-view.js'
import {CARS} from '../../../../src/car.js'
const vehicle={pipal:'bus',neel:'private',makar:'tipper',sindhu:'tipper',bijuli:'tempo'}
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const art={textures:{},async loadModel(n){
 const b=readFileSync('assets/runtime/'+n+'.glb')
 return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'')
},async loadTexture(n){return this.textures[n]={}}}
const skip=async()=>{}
const pro=await loadBodies(art,n=>n.startsWith('big-'),skip,skip)
assert.equal(pro.length,Object.keys(vehicle).length)
const paints={tipper:[0x197077,0x4f6c37],bus:[1],private:[0xe8d5a8,0xc54730],tempo:[1]}
const root=new T.Group(),scene=new T.Group()
root.add(scene)
const options={receiveCityShadows:m=>m,LENS:'',terrainUniforms:{}}
const time={value:0},coach=coachFleet(T,options,scene,{pro,textures:art.textures},{time},null,paints)
assert.equal(coach.body({kind:'private',colour:paints.private[1]}),null)
for(const model of pro){
 const {name,meshes}=model,kind=vehicle[name],k=CARS[kind]
 const c={kind,colour:paints[kind][+(name==='sindhu')],distance:0,speed:0,steer:0}
 assert.equal(coach.body(c),name)
 const sums=[0,0,0,0]
 for(const m of meshes){
   const lv=+m.name.match(/_(\d)/)[1],g=m.geometry
   sums[lv]+=g.index.count/3
   for(const attr of Object.values(g.attributes))assert(attr.array.every(Number.isFinite))
   g.computeBoundingBox()
   assert(g.boundingBox.min.y>-.005&&g.boundingBox.max.y<k.height+.11)
   assert(g.boundingBox.min.z>=-k.length/2-.055&&g.boundingBox.max.z<=k.length/2+.055)
 }
 console.log(name,sums.join('/'))
 assert(sums.every((n,i)=>n>0&&n<=[45000,12000,2500,300][i]))
 const wheels=new Set()
 for(const m of meshes.filter(m=>m.name.endsWith('_0'))){
   const rig=m.geometry.attributes._rig
   for(let i=0;i<rig.count;i++)if(rig.getX(i)===11)wheels.add(rig.getW(i))
 }
 assert.equal(wheels.size,2)
 assert(Math.abs(Math.max(...wheels)-Math.min(...wheels)-k.wheelbase)<.001)
 for(const distance of [0,23,54,95]){
   coach.reset();coach.put(name,{...c,distance:distance**2},new T.Matrix4(),new T.Color(),1,0,distance===0);coach.finish()
   const active=[];root.traverse(m=>{if(m.isInstancedMesh&&m.visible)active.push(m.name)})
   const level=[0,23,54,95].indexOf(distance)
   assert(active.length>0&&active.every(m=>m.startsWith('pro-'+name+'-mesh_'+level)))
 }
}
// A short stop must not trigger the conductor. After a longer stop the
// two taps share the instance's occupancy slot and settle back to rest.
for(const name of ['pipal','neel']){
 const c={kind:vehicle[name],distance:1,colour:paints[vehicle[name]][0]}
 const frame=(t,v)=>{
   time.value=t;c.speed=v
   const own=name==='neel'
   coach.reset();coach.put(name,own?{...c}:c,new T.Matrix4(),new T.Color(),1,0,own);coach.finish()
   const g=root.getObjectByName('pro-'+name+'-mesh_0').geometry
   return g.getAttribute('controls').getW(0)
 }
 assert.equal(frame(0,0),1)
 assert.equal(frame(.2,.5),1)
 assert.equal(frame(.36,1),1)
 assert.equal(frame(.6,0),1)
 assert.equal(frame(1.3,.4),1)
 assert(frame(1.46,1)>1.08)
 assert(frame(1.62,2)<1.001)
 assert(frame(1.78,3)>1.08)
 assert.equal(frame(1.95,4),1)
 const rig=root.getObjectByName('pro-'+name+'-mesh_0').geometry.attributes._rig
 const tags=new Set(),hand=[]
 for(let i=0;i<rig.count;i++){
   tags.add(rig.getX(i))
   if(rig.getX(i)===16)hand.push(rig.getY(i))
 }
 for(const t of [10,15,16,17,18,79])assert(tags.has(t),'missing surface '+t)
 assert(Math.max(...hand)>.9&&Math.min(...hand)===0)
 const xyz=root.getObjectByName('pro-'+name+'-mesh_0').geometry.attributes.position
 const lower=[]
 for(let i=0;i<rig.count;i++)if(rig.getX(i)===16&&xyz.getY(i)<.64)lower.push(xyz.getX(i))
 console.log(name,'passengers, lamps and departure taps OK, shoes',Math.min(...lower),Math.max(...lower))
 assert(Math.min(...lower)>CARS[c.kind].width*.5-.236)
}
// Remove every dependency in turn. Exercise the shipped fallback meshes,
// also when a phone is handed every optional pack by a local file.
const fleets=[]
for(const names of [['fleet-service','fleet-bus','fleet-truck'],['car-fleet']]){
  const fleet=[]
  for(const name of names)fleet.push(...(await art.loadModel(name)).scene.children)
  fleets.push(fleet)
}
for(const missing of ['big-art.webp',...pro.map(m=>'big-'+m.name+'.glb')]){
 const partial=await loadBodies(art,n=>n.startsWith('big-')&&n!==missing,skip,skip)
 const kinds=Object.values(vehicle),shape=(kind,x,z,heading,colour)=>({kind,x,z,heading,colour,k:CARS[kind],fx:0,fz:-1,l:3,w:1,i:0})

 for(const small of [false,true]){
   const group=new T.Group(),fleet=fleets[Number(small)]
   const draw=fleetView(T,{...options,CARS,paints,shape,step:1})(group,{fleet,pro:partial,textures:art.textures},{time:{value:0}},small,{level:()=>0})
   const cars=kinds.map((kind,i)=>shape(kind,1,i,0,paints[kind][+(kind==='tipper'&&Object.keys(vehicle)[i]==='sindhu')]))
   cars.push({...shape('private',1,6,0,paints.private[1]),schoolBus:true})
   draw.update(cars,[0,0])
   const active=[]
   group.traverse(m=>{if(m.visible&&m.isInstancedMesh&&m.name)active.push(m.name)})
   console.log(small?'small':'desktop',missing,active.length,'active meshes')
   if(!small)assert(active.includes('school_0'))
   for(const [name,kind] of Object.entries(vehicle)){
     const light=small||missing==='big-art.webp'||missing==='big-'+name+'.glb'
     const want=light?(name==='sindhu'&&!small?'tanker':kind)+'_0':'pro-'+name+'-mesh_'
     assert(active.some(n=>n.startsWith(want)),missing+' lost '+kind)
   }
   if(small||!partial.length)assert(active.every(n=>!n.startsWith('pro-')))
 }
}
coach.reset()
for(let i=0;i<25;i++){
 const name=Object.keys(vehicle)[i%5],kind=vehicle[name]
 coach.put(name,{kind,distance:100,colour:paints[kind][0]},new T.Matrix4(),new T.Color(),1,0,false)
}
coach.finish()
let near=0,total=0
root.traverse(m=>{
 if(m.visible&&m.isInstancedMesh&&!m.name.endsWith('g')){
   if(/_[01]$/.test(m.name))near+=m.count
   total+=m.count
 }
})
assert.equal(near,12);assert.equal(total,25)
console.log('25 vehicles, 12 near, all present')
// Quality changes are shared with the late-loaded cabin. One passenger mesh
// contains all seat positions so an entire seated person can be switched off.
const {choose,Q,room}=await import('../../../../src/quality.js')
for(const name of ['pipal','neel','bijuli']){
  const rig=root.getObjectByName('pro-'+name+'-mesh_0').geometry.attributes._rig
  const seats=new Set()
  for(let i=0;i<rig.count;i++)if(rig.getX(i)===15)seats.add(rig.getY(i))
  const counts=[]
  for(const level of ['low','medium','high','ultra']){
    choose(level)
    const kind=vehicle[name],c={kind,colour:paints[kind][0],distance:29**2,speed:1}
    assert.equal(coach.body(c),Q.rich?name:null)
    if(Q.rich){
      counts.push([...seats].filter(t=>t<=Q.people).length)
      coach.reset();coach.put(name,c,new T.Matrix4(),new T.Color(),1,0,false);coach.finish()
      assert(root.getObjectByName('pro-'+name+'-mesh_'+(Q.cars<1?'2':'1')).visible)
    }
  }
  assert(counts[0]<counts[1]&&counts[1]<counts[2])
  console.log(name,'Medium, High, Ultra seated',counts)
}
const parent=new T.Group(),group=new T.Group()
parent.add(group)
const ultra=coachFleet(T,options,group,{pro,textures:art.textures},{time},null,paints)
const cap=room(60,'traffic')
ultra.reset()
for(let i=0;i<cap;i++)ultra.put('pipal',{kind:'bus',distance:140**2,colour:1},new T.Matrix4(),new T.Color(),1,0,false)
ultra.finish()
assert.equal(parent.getObjectByName('pro-pipal-mesh_3').count,cap)
console.log('Ultra far bus instances',cap)
choose('high')
