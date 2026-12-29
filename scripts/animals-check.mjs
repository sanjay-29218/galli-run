import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import * as T from 'three'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {valley} from './load.mjs'
import {createHabitat} from '../src/animals.js'
import {animalRenderer} from '../src/animals-render.js'

// Exercise the actual GLTFLoader interleaved buffers without a browser image
// decoder. Remove only the texture index in a private copy of the JSON chunk.
const file='assets/runtime/animal-valley.glb',glb=readFileSync(file),size=glb.length
assert(size<3e6)
const end=20+glb.readUInt32LE(12),json=JSON.parse(glb.subarray(20,end))
for(const m of json.materials)delete m.pbrMetallicRoughness.baseColorTexture
glb.fill(32,20,end)
const data=JSON.stringify(json)
assert(Buffer.byteLength(data)<=end-20)
glb.write(data,20)
const art=(await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+size),'')).scene
art.traverse(o=>{if(o.isMesh)o.material.map=new T.Texture()})
const index=cityIndex(valley(),places)
const points=[[-240,190],[5224,-1671],[1579,3647],[3865,-529],[-1818,-987],[3955,-451],
  [-330,262],[318,-151],[-2707,1423],[3995,2296],[585,-168],[-3271,1703]]
// Catch accidental nondeterminism, check a continuous 60 Hz approach and
// compare livestock motion to an undisturbed control at the same world time.
const start=performance.now()
{
  // Independent full-width sweep. Check adjacent lanes as well as the road
  // each camera sits on, even if a narrower service lane is nearer.
  const sites=[[-1900,1200],[-1600,-1200],[4000,-1000],[3980,2390],[0,3200],
    [50,0],[900,1350],[1200,-700],[-3380,1600],[4950,-2010],[-2707,1423]]
  const seen=new Set(),kinds=new Set()
  let samples=0,crossings=0,rests=0
  for(const [i,[px,pz]] of sites.entries()){
    const {lane:l}=index.closest(px,pz,s=>s.k===(i<5?3:2)&&s.d2>16**2)
    assert(!seen.has(l.id));seen.add(l.id)
    const x=i===3?px:l.a[0]+l.dx*.5,z=i===3?pz:l.a[1]+l.dz*.5,d=Math.sqrt(l.d2)
    const h=createHabitat(index,false),p=[x,z],car={x,z,speed:11}
    const env={noise:[car],hour:12}
    let local=0
    for(let j=0;j<1200;j++){
      const t=j*.1,travel=(11*t+30)%60-30
      car.x=x+l.dx*travel/d;car.z=z+l.dz*travel/d
      env.noise.length=t<59?1:0
      env.hour=t<60?12:22
      h.update(p,null,.1,env)
      for(const a of h.actors){
        if(!a.circles.length)continue
        kinds.add(a.kind)
        if(a.kind==='goat'||a.kind==='hen')
          assert(!index.onRoad(a.x,a.z,4.5+a.radius),a.kind+' near a carriageway at '+[a.x,a.z])
        const hit=index.nearest(a.x,a.z,b=>{
          if(b.k<2&&b.w<6)return false
          const u=a.x-b.a[0],v=a.z-b.a[1],f=Math.min(1,Math.max(0,(u*b.dx+v*b.dz)/b.d2))
          return Math.hypot(u-f*b.dx,v-f*b.dz)<b.w*.5+a.radius
        })
        if(hit){
          assert(a.cross&&a.kind!=='cow'&&a.lie+a.sit<.01&&t>=59,'resting on '+hit.lane.name)
          if(a.previousLeft!==undefined)assert(a.cross.left<a.previousLeft,'did not clear road')
          else crossings++
          a.previousLeft=a.cross.left
        }else{
          a.previousLeft=undefined
          if(a.lie+a.sit>.9)rests++
        }
        local++;samples++
      }
    }
    assert(local>0)
  }
  assert(rests>0&&kinds.size===4)
  console.log({mainRoadSites:seen.size,samples,rests,crossings})
}
{
  // Pressing a resting cow with a taxi and sounding the horn from farther
  // away should both leave a clear lane. Isolate on a 4 m quiet street.
  const lane={a:[-80,0],dx:160,dz:0,d2:160**2,w:4,k:1,id:5}
  const street={nearest:(x,z,allow)=>allow&&!allow(lane)?null:{lane,t:.5+x/160,d:Math.abs(z)},
    inside:()=>false,wet:()=>false,level:()=>0,roof:()=>0}
  for(const push of [false,true]){
    const h=createHabitat(street,false),p=[push?-2.5:-13,0]
    const env={ride:{type:'car',kind:'taxi',heading:Math.PI/2}}
    h.update(p,null,1/60,env)
    const cow=h.actors.find(a=>a.kind==='cow')
    assert(cow)
    h.actors.splice(0,h.actors.length,cow)
    Object.assign(cow,{x:0,z:.05,hx:0,hz:.05,lie:1,seed:18,yaw:Math.PI/2,quietLane:true})
    if(!push)h.shoo(...p,Math.PI/2)
    for(let i=0;i<(push?240:180);i++)h.update(p,null,1/60,env)
    assert(cow.z>3.5&&cow.lie<.01,'failed to make room for taxi')
  }
  const h=createHabitat(index,false),p=[-240,201]
  for(let i=0;i<40;i++)h.update(p,null,1/60)
  const near=h.birds.filter(b=>Math.hypot(b.x-p[0],b.z-p[1])<15&&b.z<p[1]&&!b.flight)
  assert(near.length>50)
  h.shoo(...p,0)
  for(let i=0;i<60;i++)h.update(p,null,1/60)
  assert(near.every(b=>b.flight))
  console.log('taxi horn, sustained contact and flock takeoff passed')
}
{
  const left=createHabitat(index,false),right=createHabitat(index,false)
  const p=[-240,190]
  for(const h of [left,right])h.update(p,null,1/60)
  const homes=h=>h.actors.map(a=>[a.id,a.kind,a.hx,a.hz,a.coat])
  assert.deepEqual(homes(left),homes(right))
  const dog=left.actors.find(a=>a.kind==='dog'),cow=left.actors.find(a=>a.kind==='cow')
  assert(dog&&cow)
  const control=right.actors.find(a=>a.id===cow.id)
  let chased=false
  for(let j=0;j<120;j++){
    const pos=[dog.hx-5+j*.13,dog.hz+1]
    left.update(pos,null,1/60,{ride:true,speed:7.8})
    right.update(pos,null,1/60,{})
    if(dog.chase>0&&dog.move>.6)chased=true
    assert.equal(cow.x,control.x);assert.equal(cow.z,control.z)
  }
  assert(chased&&left.events().some(e=>e[0]==='bark'))
}
// The time this thread really worked, where Node can say it: waiting for a busy processor is not slowness.
const worked=process.threadCpuUsage?()=>{const {user,system}=process.threadCpuUsage();return (user+system)/1000}:()=>performance.now()
const counts={},sounds={}
for(const small of [false,true]){
  const scene=new T.Scene(),draw=animalRenderer(scene,{'animal-valley':{scene:art}},{},small)
  let calls=0,tris=0,frames=0,elapsed=0
  for(const [x,z] of points){
    const h=createHabitat(index,small),p=[x,z],camera={position:{x,y:1.6,z}}
    const car={x,z,speed:7},env={hour:11,speed:9,noise:[car]}
    const dt=small?.25:.2
    let peak=0,maxBirds=0
    for(let j=0;j<Math.round(600/dt);j++){
      const t=j*dt
      p[0]=x+Math.sin(t*.32)*13;p[1]=z+Math.sin(t*.31)*10
      camera.position.x=p[0];camera.position.z=p[1]
      car.x=x+Math.sin(t*.71)*12;car.z=z+Math.cos(t*.37)*6
      env.ride=t%37<13;env.hour=(12+t/25)%24;env.rain=+(t%30<6)
      const before=worked()
      h.update(p,camera,dt,env);draw(h.actors,h.birds,t)
      elapsed+=worked()-before;frames++
      let n=0,d=0
      for(const m of scene.children)if(m.visible){
        d+=2;n+=(m.isInstancedMesh?m.count*m.geometry.index.count:m.geometry.drawRange.count)*2/3
        if(m.isInstancedMesh)assert(m.count<=m.instanceMatrix.count)
      }
      if(n>(small?40000:120000)||d>(small?4:12))assert.fail('render budget '+n+' / '+d)
      peak=Math.max(peak,n);calls=Math.max(calls,d);tris=Math.max(tris,n)
      maxBirds=Math.max(maxBirds,h.birds.length)
      for(const list of [h.actors,h.birds])for(const a of list){
        if(a.kind==='duck')assert(!index.onRoad(a.x,a.z,4.5))
        if(!Number.isFinite(a.x+a.y+a.z+a.yaw+a.phase+a.gesture+a.lie+a.move+a.air+a.scale))assert.fail('invalid pose '+JSON.stringify(a))
        if(a.perch)continue
        if(a.checkedX===a.x&&a.checkedZ===a.z)continue
        a.checkedX=a.x;a.checkedZ=a.z
        if(index.inside(a.x,a.z,a.radius)||(!a.air&&index.wet(a.x,a.z)))assert.fail('obstruction '+JSON.stringify(a))
      }
      if(j===80){
        for(const a of h.actors){
          counts[a.kind]=(counts[a.kind]??0)+1
          if(a.circles.length)assert(h.near(a.x,a.z).length)
        }
      }
      for(const [event,u,v] of h.events()){
        assert(Number.isFinite(u+v));sounds[event]=(sounds[event]??0)+1
      }
      assert.equal(h.events().length,0)
    }
    if(!small)console.log(x,z,h.actors.map(a=>a.kind).join(' '),maxBirds,peak)
    if(points.slice(0,4).some(([a,b])=>x===a&&z===b))assert(maxBirds>=(small?65:200))
  }
  console.log({small,calls,tris,frames,averageMs:elapsed/frames})
  assert(elapsed/frames<.5)
}
console.log({size,counts,sounds,seconds:(performance.now()-start)/1000})
for(const k of ['dog','cow','monkey','egret','goat','hen','crow','kite','duck'])assert(counts[k],k)
for(const k of ['flutter','screech','moo','bark'])assert(sounds[k],k)
// Dogs are heard: in the old town every little while, more at night, and never without a pause.
{
  const heard=hour=>points.map(p=>{
    const h=createHabitat(index,false);let n=0,near=0
    for(let j=0;j<2400;j++){
      h.update(p,null,.1,{hour,night:hour>19?1:0});n+=h.events().filter(e=>e[0]==='bark').length
      near=Math.max(near,h.actors.filter(a=>a.kind==='dog'&&Math.hypot(a.x-p[0],a.z-p[1])<45).length)
    }
    return {n,near}
  }).filter(v=>v.near)
  const rate=list=>list.reduce((s,v)=>s+v.n,0)/list.length/4,day=rate(heard(12)),dark=rate(heard(22))
  console.log('Barks a minute where there are dogs: day',day.toFixed(1)+', night',dark.toFixed(1))
  assert(day>1&&day<14&&dark>day&&dark<25)
}
