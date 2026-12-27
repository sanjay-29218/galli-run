import * as T from 'three'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {receiveCityShadows} from './sunlight.js'

const TAU=Math.PI*2,RAD=Math.PI/180
const PELVIS='Bip01_Pelvis'
const DYES=[0xffd9c9,0xd8a59a,0xbfd0ff,0xffe2ae,0xb9d8bd,0xe3c2e8,0xc9c2b4]
// Metres covered by one full run cycle (two steps).
export const STRIDE=2.75

// Keep the clip's hip bounce and sway but not its forward travel, and fit the
// hip height to this body. The game moves the figure instead.
function inPlace(clip,hip){
  const out=clip.clone()
  for(const track of out.tracks){
    if(track.name!==PELVIS+'.position')continue
    const v=track.values=track.values.slice(),n=v.length/3,drift=v[v.length-1]-v[2],scale=hip/v[1]
    for(let i=0;i<n;i++){v[i*3+1]*=scale;v[i*3+2]-=drift*track.times[i]/track.times[n-1]}
  }
  return out
}
// Periodic interpolation through [phase, value] keys.
function curve(keys){
  const n=keys.length
  const at=i=>[keys[(i+n)%n][0]+Math.floor(i/n),keys[(i+n)%n][1]]
  return t=>{
    t-=Math.floor(t)
    let i=0
    while(i<n&&keys[i][0]<=t)i++
    const [a,b,c,d]=[at(i-2),at(i-1),at(i),at(i+1)]
    const u=(t-b[0])/(c[0]-b[0]),h=c[0]-b[0]
    const m0=(c[1]-a[1])/(c[0]-a[0])*h,m1=(d[1]-b[1])/(d[0]-b[0])*h
    return (2*u**3-3*u*u+1)*b[1]+(u**3-2*u*u+u)*m0+(-2*u**3+3*u*u)*c[1]+(u**3-u*u)*m1
  }
}
// Joint angles in degrees for a relaxed run. Phase 0 is the foot landing.
const hip=curve([[0,31],[.15,14],[.35,-23],[.5,-10],[.68,30],[.85,43]])
const knee=curve([[0,16],[.14,38],[.34,16],[.5,66],[.64,98],[.8,66],[.93,22]])
const ankle=curve([[0,4],[.15,19],[.35,-24],[.52,-18],[.75,2]])

// The library has no running clip, so build one on the skeleton. Rotations are
// about the body's own axes and applied parent first, from the idle pose.
function runClip(root,idle){
  const mixer=new T.AnimationMixer(root)
  mixer.clipAction(idle).play();mixer.setTime(0);root.updateMatrixWorld(true)
  const bone=name=>root.getObjectByName('Bip01_'+name)
  const names=['Pelvis','Spine','Spine1','Spine2','Neck','Head']
  for(const s of ['L','R'])names.push(...['Thigh','Calf','Foot','Clavicle','UpperArm','Forearm'].map(n=>s+'_'+n))
  const bones=names.map(bone),rest=bones.map(b=>b.quaternion.clone())
  const base=bones[0].position.clone(),frames=24,times=[],tracks=bones.map(()=>[]),place=[]
  const pq=new T.Quaternion(),turn=new T.Quaternion(),e=new T.Euler()
  for(let f=0;f<=frames;f++){
    const t=f/frames,sway=Math.sin(TAU*(t+.02))
    times.push(t)
    const angles={
      Pelvis:[7,-7*sway,0],Spine:[4,4*sway,0],Spine1:[2,6*sway,0],Spine2:[1,6*sway,0],Neck:[-5,-5*sway,0],Head:[-6,-4*sway,0]
    }
    for(const [s,shift,side] of [['L',0,1],['R',.5,-1]]){
      const p=t+shift,arm=Math.cos(TAU*(p-.42))
      angles[s+'_Thigh']=[-hip(p)-7,0,0]
      angles[s+'_Calf']=[knee(p),0,0]
      angles[s+'_Foot']=[-ankle(p),0,0]
      angles[s+'_Clavicle']=[0,0,0]
      angles[s+'_UpperArm']=[14-34*arm,0,side*9]
      angles[s+'_Forearm']=[-82-13*arm,side*-16,0]
    }
    bones.forEach((b,i)=>b.quaternion.copy(rest[i]))
    bones.forEach((b,i)=>{
      const [x,y,z]=angles[names[i]]
      b.parent.updateWorldMatrix(true,false);b.parent.getWorldQuaternion(pq)
      turn.setFromEuler(e.set(x*RAD,y*RAD,z*RAD))
      b.quaternion.premultiply(pq.clone().invert().multiply(turn).multiply(pq)).normalize()
      b.updateMatrixWorld(true)
      tracks[i].push(...b.quaternion.toArray())
    })
    place.push(base.x,base.y-.045-.038*Math.cos(2*TAU*(t-.15)),base.z)
  }
  mixer.stopAllAction();mixer.uncacheRoot(root)
  bones.forEach((b,i)=>b.quaternion.copy(rest[i]))
  return new T.AnimationClip('run',1,[
    new T.VectorKeyframeTrack(PELVIS+'.position',times,place),
    ...bones.map((b,i)=>new T.QuaternionKeyframeTrack(b.name+'.quaternion',times,tracks[i]))
  ])
}
function dress(model,uniforms,simple){
  model.traverse(o=>{
    if(!o.isMesh)return
    let m=o.material
    if(simple)m=new T.MeshLambertMaterial({map:m.map,color:m.color,transparent:m.transparent,side:m.side,name:m.name})
    // Hair cards: a hard cut-out sorts correctly in a crowd.
    if(m.transparent){m.transparent=false;m.alphaTest=.42;m.side=T.DoubleSide}
    o.material=receiveCityShadows(m,uniforms)
    o.frustumCulled=!simple?false:o.frustumCulled
  })
  return model
}
const facing=(a)=>Math.PI-a
const angleTo=(to,from)=>Math.atan2(Math.sin(to-from),Math.cos(to-from))

export function hero(scene,models,uniforms,animations){
  const model=dress(models.hero.scene,uniforms,false)
  const clips=models[animations].animations,find=n=>clips.find(c=>c.name===n)
  const hipHeight=model.getObjectByName(PELVIS).position.y
  const idle=inPlace(find('idle'),hipHeight),run=runClip(model,idle)
  // The courier's pack rides on the upper spine.
  const pack=models.bag.scene
  pack.traverse(o=>{if(o.isMesh)receiveCityShadows(o.material,uniforms)})
  const spine=model.getObjectByName('Bip01_Spine2')
  model.updateMatrixWorld(true)
  const holder=new T.Group()
  holder.position.set(0,1.02,-.215);holder.rotation.y=Math.PI;holder.scale.setScalar(.62)
  holder.add(pack);model.add(holder);model.updateMatrixWorld(true);spine.attach(holder)
  const root=new T.Group();root.add(model);scene.add(root)
  const mixer=new T.AnimationMixer(model)
  const still=mixer.clipAction(idle).play(),stride=mixer.clipAction(run).play()
  let blend=0,yaw=null
  return (p,level,heading,travel,moving,dt)=>{
    yaw=yaw===null?heading:yaw+angleTo(heading,yaw)*(1-Math.exp(-dt*9))
    blend+=((moving?1:0)-blend)*(1-Math.exp(-dt*9))
    still.setEffectiveWeight(1-blend);stride.setEffectiveWeight(blend)
    stride.time=(travel/STRIDE)%1;stride.setEffectiveTimeScale(0)
    root.position.set(p[0],level,p[1]);root.rotation.y=facing(yaw)
    mixer.update(dt)
  }
}

// A small population that follows the mapped lanes around the player. People who
// fall behind reappear on another lane outside the camera's view.
export function crowd(scene,models,uniforms,index,edges,nodes,count){
  const kinds=['M07','F03','M02','F05','M17','F08','M08']
  for(const k of kinds)dress(models[k].scene,uniforms,true)
  const list=[]
  const clipsFor=k=>{
    const source=models[k[0]==='F'?'female':'male'].animations
    const height=models[k].scene.getObjectByName(PELVIS).position.y
    return Object.fromEntries(source.map(c=>[c.name,inPlace(c,height)]))
  }
  const cached={}
  for(let i=0;i<count;i++){
    const kind=kinds[i%kinds.length],body=clone(models[kind].scene),clips=cached[kind]??=clipsFor(kind)
    // Repeat visitors wear differently coloured clothes.
    if(i>=kinds.length)body.traverse(o=>{
      if(!o.isMesh||!/body/.test(o.material.name))return
      const color=o.material.color,name=o.material.name
      o.material=receiveCityShadows(new T.MeshLambertMaterial({map:o.material.map}),uniforms)
      o.material.name=name;o.material.color.copy(color).multiply(new T.Color(DYES[(i*5+(i/7|0))%DYES.length]))
    })
    const root=new T.Group();root.add(body);root.visible=false;scene.add(root)
    const mixer=new T.AnimationMixer(body),actions={}
    for(const name of ['idle','walk','talk','idle_look_around'])actions[name]=mixer.clipAction(clips[name])
    const natural=(kind[0]==='F'?1.214:1.012)
    list.push({kind,root,mixer,actions,natural,live:false,side:0,off:0,yaw:0,pos:[0,0],partner:null,far:false,skip:0})
  }
  const pick=a=>a[Math.floor(Math.random()*a.length)]
  function play(w,name,scale=1){
    for(const [k,a] of Object.entries(w.actions)){
      if(k===name){a.reset().setEffectiveTimeScale(scale).play();a.time=Math.random()*a.getClip().duration}else a.stop()
    }
  }
  const spot=(w,off)=>{
    const {a,b}=w,p=nodes[a],q=nodes[b],dx=(q[0]-p[0])/w.d,dz=(q[1]-p[1])/w.d
    return [p[0]+dx*w.t-dz*off,p[1]+dz*w.t+dx*off,Math.atan2(dx,-dz)]
  }
  function edge(w,a,b){
    const e=edges[a].get(b)
    w.a=a;w.b=b;w.d=e.metres;w.width=e.width
    w.lane=Math.max(.25,Math.min(1.9,e.width*.5-.42))*w.bias
  }
  function open(x,z){return !index.inside(x,z,.24)}
  function spawn(w,p,yaw,near){
    for(let tries=0;tries<14;tries++){
      const r=near?5+Math.random()*30:24+Math.random()*22,a=Math.random()*TAU
      const x=p[0]+Math.sin(a)*r,z=p[1]-Math.cos(a)*r
      if(!near&&Math.cos(a-yaw)>.35&&r<38)continue
      const hit=index.nearest(x,z)
      if(!hit||hit.d>8||hit.lane.w<1.6)continue
      w.bias=Math.random()<.5?-1:1
      const flip=Math.random()<.5
      edge(w,flip?hit.lane.to:hit.lane.from,flip?hit.lane.from:hit.lane.to)
      w.t=(flip?1-hit.t:hit.t)*w.d
      w.still=Math.random()<.38
      w.off=w.lane
      if(w.still){
        // Stand by a wall, out of the walking line.
        for(let o=Math.abs(w.lane);o<4.2;o+=.3){const s=spot(w,o*w.bias);if(!open(s[0],s[1]))break;w.off=o*w.bias}
        if(Math.abs(w.off)<.95)continue
      }
      const s=spot(w,w.off)
      if(!open(s[0],s[1])||list.some(o=>o!==w&&o.live&&Math.hypot(o.pos[0]-s[0],o.pos[1]-s[1])<(o.kind===w.kind&&tries<10?13:1.3)))continue
      if(Math.hypot(s[0]-p[0],s[1]-p[1])<3)continue
      w.pos=[s[0],s[1]];w.live=true
      if(w.still){w.yaw=s[2]-w.bias*Math.PI/2+(Math.random()-.5);play(w,pick(['idle','talk','idle_look_around']))}
      else{w.yaw=s[2];w.speed=w.natural*(.9+Math.random()*.3);play(w,'walk',w.speed/w.natural)}
      return
    }
  }
  let first=true
  const last=[0,0]
  return (p,yaw,dt,dynamic)=>{
    // After a jump, fill the street at once instead of letting people trickle in.
    if(Math.hypot(p[0]-last[0],p[1]-last[1])>15){first=true;for(const w of list)w.live=false}
    last[0]=p[0];last[1]=p[1]
    for(const w of list){
      const away=Math.hypot(w.pos[0]-p[0],w.pos[1]-p[1])
      if(!w.live||away>54){w.live=false;w.root.visible=false;spawn(w,p,yaw,first);if(!w.live)continue}
      if(!w.still){
        w.t+=w.speed*dt
        while(w.t>=w.d){
          w.t-=w.d
          const next=[...edges[w.b].keys()].filter(n=>n!==w.a&&edges[w.b].get(n).width>=1.5)
          edge(w,w.b,next.length?pick(next):w.a)
        }
        let target=w.lane
        // Step aside for the courier.
        const ahead=spot(w,w.off)
        if(Math.hypot(ahead[0]-p[0],ahead[1]-p[1])<2.6)target=Math.sign(w.lane)*Math.max(Math.abs(w.lane),.95)
        while(Math.abs(target)>.2){const s=spot(w,target);if(open(s[0],s[1]))break;target*=.72}
        w.off+=(target-w.off)*(1-Math.exp(-dt*2.5))
        const s=spot(w,w.off)
        const k=1-Math.exp(-dt*7)
        w.pos[0]+=(s[0]-w.pos[0])*k;w.pos[1]+=(s[1]-w.pos[1])*k
        w.yaw+=angleTo(s[2],w.yaw)*(1-Math.exp(-dt*5))
      }
      w.root.position.set(w.pos[0],index.level(...w.pos),w.pos[1]);w.root.rotation.y=facing(w.yaw)
      w.root.visible=true
      // Distant figures are posed every third frame.
      w.skip+=dt
      if(away<18||dynamic||(w.beat=((w.beat??0)+1)%3)===0){w.mixer.update(w.skip);w.skip=0}
    }
    first=false
  }
}
