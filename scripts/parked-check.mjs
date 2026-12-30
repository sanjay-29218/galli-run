// Real parked GLBs, InstancedMesh matrices, session steering and prop simulation.
// node scripts/parked-check.mjs [seed] [count] [optional picture directory]
import {readFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {props} from '../src/props.js'
import {outline} from '../src/vehicles.js'
import {BIKES} from '../src/ride.js'
import {CARS} from '../src/car.js'
import {newSession} from '../src/session.js'
const seed=+process.argv[2]||732707,count=+process.argv[3]||3024,out=process.argv[4]
let state=seed
const random=()=>(state=Math.imul(state,1664525)+1013904223>>>0)/4294967296
const loose=['pots','sack','fruit','flowers']
const bikes=Object.keys(BIKES).filter(k=>k!=='rickshaw'),loads=bikes.concat(loose)
const vehicles=Object.keys(CARS).concat(Object.keys(BIKES))
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),art={}
for(const name of loads){
  const file=['','bikes-','scooters-'].map(f=>'assets/runtime/'+f+name+'.glb').find(existsSync)
  const raw=readFileSync(file),end=20+raw.readUInt32LE(12),meta=JSON.parse(raw.subarray(20,end))
  if(meta.materials)meta.materials=meta.materials.map(()=>({}))
  raw.fill(32,20,end);raw.write(JSON.stringify(meta),20)
  const {scene}=await loader.parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),'')
  scene.updateMatrixWorld(true)
  const xyz=[],v=new T.Vector3(),hd=/\/(bikes|scooters)-/.test(file)
  scene.traverse(o=>{
    if(!o.isMesh||hd&&!/_0$/.test(o.name))return
    const a=o.geometry.attributes.position
    for(let i=0;i<a.count;i++){
      v.fromBufferAttribute(a,i)
      if(hd){if(!(a.array instanceof Float32Array))v.multiplyScalar(.0001)}
      else v.applyMatrix4(o.matrixWorld)
      xyz.push(v.x,v.y,v.z)
    }
  })
  assert(xyz.length,name)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  // Independent vertex supports include grips, mirrors and wheels. Use all
  // octants for the old arbitrary spin and a dense ring for side falls.
  const support=new Set()
  for(let i=0;i<96;i++){
    const tray=name==='pots'&&i<48
    const x=tray?0:Math.cos(i*Math.PI/24),y=Math.sin(i*Math.PI/24),z=tray?Math.cos(i*Math.PI/24):i<48?0:Math.sin(i*19)
    let max=-Infinity,best
    for(let j=0;j<xyz.length;j+=3){
      const d=x*xyz[j]+y*xyz[j+1]+z*xyz[j+2]
      if(d>max){max=d;best=j}
    }
    support.add(best)
  }
  for(const k of [-1,1]){
    let best=0
    for(let j=3;j<xyz.length;j+=3)if(k*xyz[j+2]>k*xyz[best+2])best=j
    support.add(best)
  }
  art[name]={geometry,xyz,points:[...support].map(i=>xyz.slice(i,i+3))}
}
// A straight street with a garden wall, a pedestrian and a stationary car.
// Only the fixtures are synthetic. Survey rise drapes the road and vertices.
const nodes=Array.from({length:60},(_,i)=>[i*10-300,0]),ids=nodes.map((_,i)=>i)
const data={nodes,stops:[0,2,3],route:ids.filter(n=>n!==27),roads:[[8,'Test',2,ids,true]],lengths:[1,1],bounds:[-500,-500,500,500]}
const lane={from:30,to:31,a:[0,0],b:[10,0],dx:10,dz:0,d2:100,w:8}
let wall,people
const index={places:[],lanesIn:()=>[],raised:()=>null,bankWall:()=>null,column:()=>null,onlyFeet:()=>false,level:()=>.06,wet:()=>false,
  nearest:()=>null,closest:()=>({lane,t:0}),inside:(x,z,r=0)=>x+r>wall,push:(x,z,r)=>[Math.min(x,wall-r),z]}
const sim=newSession(data,index),material=new T.MeshBasicMaterial(),matrix=new T.Matrix4()
const box=(x,z,w,l,angle)=>({x,z,w,l,u:Math.sin(angle),v:Math.cos(angle)})
function depth(a,b){
  const x=b.x-a.x,z=b.z-a.z,c=Math.abs(a.u*b.u+a.v*b.v),s=Math.abs(a.u*b.v-a.v*b.u)
  return Math.min(a.l+b.l*c+b.w*s-Math.abs(x*a.u+z*a.v),a.w+b.w*c+b.l*s-Math.abs(x*a.v-z*a.u),
    b.l+a.l*c+a.w*s-Math.abs(x*b.u+z*b.v),b.w+a.w*c+a.l*s-Math.abs(x*b.v-z*b.u))
}
function measured(name,m,angle,slope){
  const b=box(0,0,0,0,angle),{u,v}=b
  let left=Infinity,right=-Infinity,back=Infinity,front=-Infinity,ground=Infinity,maxX=-Infinity
  for(const [x,y,z] of art[name].points){
    const X=m[0]*x+m[4]*y+m[8]*z+m[12],Z=m[2]*x+m[6]*y+m[10]*z+m[14]
    const Y=m[1]*x+m[5]*y+m[9]*z+m[13]+slope*X
    ground=Math.min(ground,Y-(.06+slope*X))
    maxX=Math.max(maxX,X)
    const i=X*v-Z*u,j=X*u+Z*v
    left=Math.min(left,i);right=Math.max(right,i);back=Math.min(back,j);front=Math.max(front,j)
  }
  b.w=(right-left)/2;b.l=(front-back)/2
  b.x=(left+right)*v/2+(front+back)*u/2;b.z=(front+back)*v/2-(left+right)*u/2
  return {...b,ground,maxX}
}
// Pass the previous run's frames.json after the output directory to
// compare those same cases, even if they no longer have a penetration.
const reference=process.argv[5]?JSON.parse(readFileSync(process.argv[5])):[]
const totals={},worst=[],peak={},paired=[]
// Replay the old random spin identically without affecting test parameters.
let spin=seed
Math.random=()=>(spin=Math.imul(1664525,spin)+1013904223>>>0)/4294967296
let frames=0,fallen=0,hits=0
function clearance(b,x,z){
  const dx=x-b.x,dz=z-b.z
  return Math.hypot(Math.max(0,Math.abs(dx*b.u+dz*b.v)-b.l),Math.max(0,Math.abs(dx*b.v-dz*b.u)-b.w))
}
for(let i=0;i<count;i++){
  const kind=vehicles[i%vehicles.length],spec=CARS[kind],name=loads[(i+Math.floor(i/vehicles.length))%loads.length]
  const fps=[15,24,30,60,90,120][Math.floor(random()*6)],reverse=random()<.45
  const speed=[.05,.18,1.6,4.5,9,15,25][Math.floor(random()*7)],steer=random()*2-1
  const angle=(i%4===0?Math.PI/2:0)+(random()-.5)*.32,slope=(random()-.5)*.32
  const scene=new T.Group(),order=[],flat={[name]:[{geometry:art[name].geometry,material,finish(n,s){order[n]=s}}]}
  const api=props(scene,{[name]:true},null,data,index,false,flat)
  const mesh=scene.children[0],drop=i%9===0,rows=i%3===0&&!loose.includes(name)
  assert(mesh,name)
  const a=measured(name,new T.Matrix4().makeRotationY(angle).elements,angle,0)
  const ext=Math.abs(a.v)*a.w+Math.abs(a.u)*a.l
  wall=ext+a.x+(i%2?.27:4)
  people=[[1.2,2.55,.34],[2.6,-2.15,.88]]
  api.contacts=()=>people
  const gap=Math.abs(a.v)*a.l+Math.abs(a.u)*a.w
  if(rows)for(const k of [-1,1])api.park(name,0,k*(2*gap+.12),angle)
  if(drop)people.push([0,0,.4]) // A thrown rider remains at the old saddle.
  api.park(name,0,0,angle,drop?1:0)
  api.update([0,0],0)
  // Start just short of first contact even at walking / reversing speed.
  const probes=outline(kind),sign=reverse?-1:1,h=sign*Math.PI/2
  let lo=-10,hi=-(spec?spec.length/2:.9)
  for(let j=0;j<18;j++){
    const x=(lo+hi)/2
    if(probes.some(([u,v,r])=>clearance(a,x+sign*v,sign*u)<r))hi=x
    else lo=x
  }
  const at=[lo-(spec?0:.07)-Math.min(speed*.08,.14)-(drop?3:0),0]
  let hit=false
  sim.abandon();sim.obstacles=api.near;sim.mount(kind,at,h)
  const ride=sim.state().ride
  const errors={}
  let record=null,max=0
  const rank=reference.findIndex(r=>r.i===i)
  let n=Math.ceil(fps*1.2)
  for(let j=0;j<n;j++){
    if(j<fps*.35){
      ride.v=(reverse?-1:1)*speed
      sim.step(1/fps,null,{throttle:reverse?-1:1,steer,boost:true})
    }else ride.v=0
    if(Object.hasOwn(index,"parkedProps")||spec&&Math.abs(ride.v)>.2)api.shove(ride,spec)
    if(speed>2.6&&j<fps*.35)api.smash(ride.pos[0]+.6*Math.sin(ride.heading),ride.pos[1]-.6*Math.cos(ride.heading),Math.sin(ride.course)*ride.v,-Math.cos(ride.course)*ride.v)
    api.update(ride.pos,1/fps);frames++
    if(j===n-1&&n<fps*5&&order.some(s=>s.fly))n++
    assert.equal(mesh.count,rows?3:1,name)
    const car=box(...ride.pos,spec?spec.width/2:.26,spec?spec.length/2:.92,Math.PI-ride.heading)
    const current=[]
    for(let k=0;k<mesh.count;k++){
      mesh.getMatrixAt(k,matrix)
      const b=measured(name,matrix.elements,angle,slope)
      current.push(b)
      if(rank>=0&&j===Math.min(n-1,reference[rank].j)&&(!paired[rank]||depth(b,car)>paired[rank].d))
        paired[rank]={i,kind,name,key:'vehicle',d:depth(b,car),car,wall,m:matrix.elements.slice(),j}
      if(!hit){
        const u=Math.sin(ride.heading),v=-Math.cos(ride.heading)
        hit=probes.some(([p,q,r])=>clearance(b,ride.pos[0]+q*u-p*v,ride.pos[1]+q*v+p*u)<r+.02+(spec?0:.065))
          ||!drop&&Math.abs(matrix.elements[5]-1)>.01
      }
      const note=(key,d)=>{
        if(!(d>.03))return
        key=(j===n-1?'rest.':'contact.')+key
        errors[key]=Math.max(errors[key]||0,d)
        if(d>max){
          max=d
          record={i,kind,name,key,d,speed,fps,reverse,steer,angle,wall,car,people,m:matrix.elements.slice(),j}
        }
      }
      note('ground',-b.ground);note('wall',b.maxX-wall)
      if(j===n-1){note('float',b.ground);if(matrix.elements[5]<.25)fallen++}
      note('vehicle',depth(b,car))
      for(const o of current)if(o!==b)note('row',depth(b,o))
      for(const [x,z,r] of people){
        const dx=x-b.x,dz=z-b.z
        note(r<.5?'person':'parked',r-Math.hypot(Math.max(0,Math.abs(dx*b.u+dz*b.v)-b.l),Math.max(0,Math.abs(dx*b.v-dz*b.u)-b.w)))
      }
    }
  }
  if(hit)hits++
  if(record){worst.push(record);worst.sort((a,b)=>b.d-a.d);worst.length=Math.min(10,worst.length)}
  for(const [k,d] of Object.entries(errors)){totals[k]=(totals[k]||0)+1;peak[k]=Math.max(peak[k]||0,+d.toFixed(3))}
  sim.events.length=0
}
console.log({seed,count,hits,frames,fallen,totals,peak})
for(const {m,car,people,...r} of worst)console.log(JSON.stringify(r))
if(out){
  mkdirSync(out,{recursive:true})
  writeFileSync(out+'/frames.json',JSON.stringify(worst.map(({i,j})=>({i,j}))))
  const sharp=(await import('sharp')).default
  for(const [rank,{kind,name,d,key,i,m,car,wall,people}] of (reference.length?paired:worst).entries()){
    let svg='<svg width="600" height="320" xmlns="http://www.w3.org/2000/svg"><rect width="600" height="320" fill="#f6f3e9"/>'
    const X=x=>300+x*63
    svg+='<rect x="'+X(wall)+'" width="600" height="320" fill="#d5be9c"/><rect y="204" width="600" height="116" fill="#afa79b"/>'
    const l=car.l*Math.abs(car.u)+car.w*Math.abs(car.v)
    svg+='<rect x="'+X(car.x-l)+'" y="118" width="'+126*l+'" height="86" fill="#2b7794" opacity=".6"/>'
    const xyz=art[name].xyz
    for(let k=0;k<xyz.length;k+=3*Math.max(1,Math.floor(xyz.length/21000))){
      const x=xyz[k],y=xyz[k+1],z=xyz[k+2]
      const u=X(m[0]*x+m[4]*y+m[8]*z+m[12]),v=204-63*(m[1]*x+m[5]*y+m[9]*z+m[13]-.06)
      svg+='<circle cx="'+u.toFixed(1)+'" cy="'+v.toFixed(1)+'" r="1.3" fill="#46272a"/>'
    }
    svg+='<text x="12" y="23" font-family="sans-serif" font-size="15">#'+i+' '+kind+' / '+name+' · '+key+(d<0?' gap ':' ')+Math.abs(d).toFixed(2)+' m · side projection</text></svg>'
    await sharp(Buffer.from(svg)).jpeg().toFile(out+'/'+rank+'.jpg')
  }
}
if(count>=3024)assert(hits>=2000,'too few contacts')
assert(!Object.keys(totals).length,'penetration or floating over 3 cm')
