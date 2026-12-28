import * as T from 'three'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {receiveCityShadows} from './sunlight.js'
import {rise} from './terrain.js'
import {elbow,TOUCH} from './elbow.js'
import {impact} from './bump.js'
import {vulnerable} from './fight.js'
import {streetLife} from './life.js'
import {gestures,strapGesture,pilgrim,actions} from './life-pose.js'
import {advanceWheels} from './life-wheels.js'
import {fightingPose} from './fight-pose.js'
import {rider,transfer} from './rider.js'
import {streetObstacles,streetObstacleHit} from './streets-edge.js'
import {dress,wardrobe,school} from './skin.js'

const TAU=Math.PI*2,PELVIS='Bip01_Pelvis'
const clamp=T.MathUtils.clamp,mix=T.MathUtils.lerp
const facing=a=>Math.PI-a
const angleTo=(to,from)=>Math.atan2(Math.sin(to-from),Math.cos(to-from))
const DYES=[0xffd9c9,0xcb8178,0x97b5ff,0xffdf9a,0x8bc3a8,0xdcafe8,0xb5afa0]
export const STRIDE=2.3573
export const heroes=[
  {id:'hero',name:'Crimson track jacket',animation:'male'},
  {id:'heroHood',name:'Black hoodie',animation:'female'},
  {id:'heroDenim',name:'Charcoal jacket',animation:'male'}
]

function inPlace(clip){
  const out=clip.clone()
  for(const track of out.tracks){
    if(track.name!==PELVIS+'.position')continue
    const v=track.values,drift=v[v.length-1]-v[2]
    // Each clip already matches the bind height of its own rig.
    for(let i=0;i<track.times.length;i++)v[i*3+2]-=drift*track.times[i]/clip.duration
  }
  return out
}

const vec=()=>new T.Vector3(),quat=()=>new T.Quaternion()
// Plant the supporting sole in world space. Keep the captured heel roll as
// the toe pushes off. Match the ankle's pitch to short slopes, not risers.
function feet(model,bone){
  model.updateMatrixWorld(true)
  const legs=['L','R'].map(s=>{
    const [upper,lower,foot,toe]=['Thigh','Calf','Foot','Toe0'].map(n=>bone(s+'_'+n))
    const heel=foot.worldToLocal(foot.getWorldPosition(vec()).add(new T.Vector3(0,-.096,-.048)))
    return {upper,lower,foot,toe,heel,anchor:vec(),target:vec(),rot:quat(),locked:false}
  })
  const a=vec(),b=vec(),c=vec(),d=vec(),pole=vec(),mid=vec(),temp=vec(),front=vec(),back=vec()
  const turn=quat(),parent=quat(),inverse=quat(),pitch=quat(),axis=vec()
  function rotate(joint,from,to){
    joint.parent.getWorldQuaternion(parent)
    turn.setFromUnitVectors(from.normalize(),to.normalize())
    joint.quaternion.premultiply(inverse.copy(parent).invert().multiply(turn).multiply(parent)).normalize()
    joint.updateMatrixWorld(true)
  }
  const pelvis=bone('Pelvis')
  let release=0
  return (ground,y,dt,yaw,ride,pivot)=>{
    if(ride){release=0;for(const l of legs)l.locked=false;return}
    axis.set(-Math.cos(yaw),0,-Math.sin(yaw))
    let sink=0,stairs=false
    for(const l of legs){
      // Release one foot at a time during a standing pivot.
      const lift=pivot&&(pivot>0)===(l===legs[0])?Math.abs(pivot):0
      const {foot,toe,heel,target,anchor}=l
      foot.getWorldPosition(target);foot.getWorldQuaternion(l.rot)
      toe.getWorldPosition(front);foot.localToWorld(back.copy(heel))
      const h0=ground?ground(back.x,back.z):y,h1=ground?ground(front.x,front.z):y
      if(Math.max(Math.abs(h0-y),Math.abs(h1-y))>.065)stairs=true
      const bottom=Math.min(front.y,back.y)-y
      const weight=1-T.MathUtils.smoothstep(bottom,.022,.11)
      const slope=h1-h0
      if(Math.abs(slope)<.08){
        pitch.setFromAxisAngle(axis,-Math.atan2(slope,.19)*weight)
        l.rot.premultiply(pitch)
        front.sub(target).applyQuaternion(pitch).add(target)
        back.sub(target).applyQuaternion(pitch).add(target)
      }
      const err=Math.max(h0-back.y,h1-front.y)
      target.y+=clamp(err,-.21,.25)*(err>0?1:weight)
      // Capture heel strike, then transfer the planted point to the toe
      // for push-off. Release stale anchors on pivots and teleports.
      target.y+=lift
      const heelFirst=front.y-y>=.036&&back.y-y<.022
      const contact=heelFirst?back:front,plant=lift<.004&&contact.y-y<.036&&dt<.09
      if(plant&&l.locked&&l.heelFirst===heelFirst&&anchor.distanceToSquared(contact)<.068){
        target.x+=anchor.x-contact.x;target.z+=anchor.z-contact.z
      }else anchor.copy(contact)
      l.locked=plant;l.heelFirst=heelFirst
      const reach=l.lower.position.length()+foot.position.length()
      sink=Math.min(sink,reach-l.upper.getWorldPosition(a).distanceTo(target))
    }
    // A stretched trailing leg lowers the hips on a high step. Let them
    // recover over the next part of the stride when that toe releases.
    sink=Math.max(-.16,sink)
    release=Math.min(stairs?sink:0,release*Math.exp(-dt*8))
    pelvis.position.y+=Math.min(sink,release)
    for(const l of legs){
      const {upper,lower,foot,target}=l
      upper.getWorldPosition(a);lower.getWorldPosition(b);foot.getWorldPosition(c)
      const u=b.distanceTo(a),v=c.distanceTo(b)
      d.subVectors(target,a)
      const len=clamp(d.length(),.08,u+v-.0001)
      d.normalize()
      const x=(u*u-v*v+len*len)/(2*len)
      // Keep the original knee pole even for nearly straight legs.
      temp.subVectors(c,a).normalize()
      pole.subVectors(b,a);pole.addScaledVector(temp,-pole.dot(temp)).normalize()
      mid.copy(a).addScaledVector(d,x).addScaledVector(pole,Math.sqrt(Math.max(0,u*u-x*x)))
      rotate(upper,b.sub(a),temp.subVectors(mid,a))
      lower.getWorldPosition(b);foot.getWorldPosition(c)
      rotate(lower,c.sub(b),temp.copy(a).addScaledVector(d,len).sub(b))
      lower.getWorldQuaternion(parent)
      foot.quaternion.copy(parent.invert().multiply(l.rot))
    }
  }
}

export function hero(scene,models,uniforms,animations='male',choice=animations==='female'?'heroHood':'hero'){
  const model=clone(models[choice].scene)
  const meshes=dress(model,uniforms),eyes=meshes.filter(o=>o.morphTargetInfluences)
  const expressions=eyes.flatMap(o=>Object.entries(o.morphTargetDictionary).map(([name,index])=>({
    values:o.morphTargetInfluences,index,
    mode:/EyeBlink/.test(name)?0:/Squint/.test(name)?1:/Smile/.test(name)?2:/Jaw/.test(name)?3:4
  })))
  wardrobe(model,meshes,choice,uniforms)
  for(const o of meshes)o.frustumCulled=false
  const female=choice==='heroHood'||animations==='female'
  const clips=models[female?'female':animations].animations
  const bone=n=>model.getObjectByName('Bip01_'+n)
  const pelvis=bone('Pelvis'),spine=bone('Spine2'),neck=bone('Neck'),head=bone('Head')
  const solve=feet(model,bone),strap=strapGesture(model,bone),touch=pilgrim(model,bone)
  const pack=models.bag.scene.clone()
  pack.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.material=receiveCityShadows(o.material.clone(),uniforms)}})
  const holder=new T.Group()
  holder.position.set(0,female?.98:1.02,female?-.214:-.183);holder.rotation.y=Math.PI;holder.scale.setScalar(female?.56:.62)
  holder.add(pack);model.add(holder);model.updateMatrixWorld(true);spine.attach(holder)
  const root=new T.Group();scene.add(root)
  const mount=rider(root,model,models,uniforms)
  const boarding=transfer(),body=actions(model,bone)
  const mixer=new T.AnimationMixer(model)
  const play=name=>mixer.clipAction(inPlace(clips.find(c=>c.name===name))).play()
  const still=play('idle'),walk=play('walk'),run=play('run'),sprint=play('sprint')
  for(const a of [walk,run,sprint])a.setEffectiveTimeScale(0)
  const saved=[],hipPos=pelvis.position.clone()
  model.traverse(n=>{if(n.isBone)saved.push([n,n.quaternion.clone()])})
  let blend=0,fast=0,rush=0,phase=0,yaw=null,look=0,prev=0,lean=0,clock=0,blink=2.4
  let idle=0,lastX,lastZ,turnStep=0,pivotTime=1,lead=1,strapWeight=0,stairY
  let combat
  const update=(p,level,heading,speed,dt,ride,cameraYaw=heading,ground,airborne,fight,shoulder)=>{
    if(typeof level==='function'){ground=level;level=ground(...p)}
    if(fight?.dead?.frozen===model)return
    const transferPose=boarding(p,level,heading,ride,dt),move=fight?null:transferPose,taxi=(ride??move?.r)?.kind==='taxi'
    if(taxi&&!move){root.visible=false;lastX=p[0];lastZ=p[1];return}
    if(ride){speed=0;blend=fast=rush=turnStep=strapWeight=0;yaw=heading}
    // Use actual travel at a wall or on stairs. A studio can also play the
    // clip on a treadmill by passing a speed without moving the origin.
    const travel=Math.hypot(p[0]-lastX,p[1]-lastZ)
    lastX=p[0];lastZ=p[1]
    const k=1-Math.exp(-dt*12),turn=yaw===null?0:angleTo(heading,yaw)
    const pivot=!ride&&speed<.12?T.MathUtils.smoothstep(Math.abs(turn),.1,1.1):0
    if(pivot>.17&&pivotTime>=.42){pivotTime=0;lead=turn>0?-1:1}
    pivotTime=speed>.3||ride?1:pivotTime+dt
    const lift=pivotTime<.42?.044*lead*Math.sin(TAU*pivotTime/.42):0
    yaw=yaw===null?heading:yaw+turn*(pivotTime<.42?1-Math.exp(-dt*7):k)
    turnStep+=(pivot-turnStep)*k
    blend+=(Math.max(Math.min(1,speed/.8),turnStep*.49)-blend)*k
    fast+=(T.MathUtils.smoothstep(speed,1.55,2.85)-fast)*k
    rush+=(T.MathUtils.smoothstep(speed,3.1,5.9)-rush)*k
    const distance=mix(female?1.457:1.214,mix(female?2.631:STRIDE,female?3.765:3.504,rush),fast)
    const step=travel>0&&travel<=speed*dt*1.25?travel:speed*dt
    phase=(phase+step/distance+turnStep*dt*1.33)%1
    // Sole crosses 4 cm on descent near .15/.65 walking, .39/.89
    // running (.31/.81 on the female rig), and .34/.84 sprinting.
    update.stepPhase=(phase+1+mix(-.15,mix(female?.19:.11,.16,rush),fast))%1
    still.setEffectiveWeight(1-blend)
    walk.setEffectiveWeight(blend*(1-fast));run.setEffectiveWeight(blend*fast*(1-rush));sprint.setEffectiveWeight(blend*fast*rush)
    // Align the left foot's support phase across all three captures.
    walk.time=phase*walk.getClip().duration
    run.time=((phase+.45)%1)*run.getClip().duration
    sprint.time=((phase+(female?.43:.92))%1)*sprint.getClip().duration
    // A riser reaches the leading foot before it reaches the pelvis.
    // Average the two supports for the body only. Soles still sample the
    // actual tread under the heel and toe, including the trailing edge.
    if(ground&&!ride&&!move&&airborne===false&&speed>.18){
      const dx=.193*Math.sin(yaw),dz=-.193*Math.cos(yaw)
      const front=ground(p[0]+dx,p[1]+dz),back=ground(p[0]-dx,p[1]-dz)
      if(Math.abs(front-back)<.55){
        const centre=.5*level+.25*(front+back)
        level=Math.abs(centre-stairY)<.35?mix(stairY,centre,1-Math.exp(-dt*23)):centre
      }
    }
    stairY=level
    root.position.set(p[0],level,p[1]);root.rotation.y=facing(yaw)
    if(move){
      if(move.out)root.position.fromArray(move.at)
      root.rotation.y=facing(move.r.heading)
      if(taxi){
        const s=T.MathUtils.smoothstep(move.t,0,.86)
        root.translateX(mix(move.x,Math.sign(move.x)*1.225,s))
        root.translateZ(mix(move.z,.11,s))
      }
    }
    // PropertyMixer only rewrites changing keys. Never accumulate yesterday's
    // procedural overlays when the underlying clip has a constant key.
    for(const [n,q] of saved)n.quaternion.copy(q)
    pelvis.position.copy(hipPos)
    mixer.update(dt)
    hipPos.copy(pelvis.position)
    for(const [n,q] of saved)q.copy(n.quaternion)
    clock+=dt;blink-=dt
    if(blink<-.17)blink=2.8+Math.sin(clock*3.7)*1.5
    const mood=[Math.max(.173,1-Math.abs(blink+.065)/.082),
      .123+.12*blend,.115-.08*fast+.045*Math.sin(clock*.83),.065*fast,.06+.04*Math.sin(clock*1.9)]
    for(const e of expressions)e.values[e.index]=mood[e.mode]
    const bearing=angleTo(cameraYaw,yaw)
    const gaze=clamp(bearing,-1.2,1.2)*(1-T.MathUtils.smoothstep(Math.abs(bearing),1.84,Math.PI))
    look+=(gaze-look)*(1-Math.exp(-dt*6))
    neck.rotateX(-look*.23);head.rotateX(-look*.48)
    idle=ride||speed>.18||pivot>.15?0:idle+dt
    const breath=Math.sin(clock*1.65)
    spine.rotateZ(.012*breath*(1-blend))
    lean+=(clamp((speed-prev)/(dt||1)*.006,-.09,.14)-lean)*k;prev=speed
    if(!ride){
      const rest=T.MathUtils.smoothstep(idle,.35,1.35)*(1-blend)
      const shift=Math.sin(clock*1.05)*(.016+.021*rest)*(1-blend)
      const scan=rest*(.21*Math.sin(idle*.97)+.08*Math.sin(idle*2.31))*(1-Math.min(1,Math.abs(look)))
      pelvis.position.x+=shift
      spine.rotateY(-shift*.69)
      neck.rotateX(scan*.35);head.rotateX(scan)
      head.rotateZ(.047*rest*Math.sin(.9*idle))
      const cycle=idle%16
      const adjust=T.MathUtils.smoothstep(cycle,4.2,5.03)*(1-T.MathUtils.smoothstep(cycle,5.72,6.38))
      strapWeight+=(adjust-strapWeight)*k
      if(strapWeight>.001){
        spine.rotateZ(.055*strapWeight);head.rotateZ(.18*strapWeight)
        strap(strapWeight)
      }
      spine.rotateY(clamp(angleTo(heading,yaw),-.6,.6)*blend*.34)
      spine.rotateZ(lean)
      head.rotateZ(-lean*.55)
    }
    const bike=!taxi&&(ride||move?.r)
    mount(bike,dt,move)
    if(fight&&!ride){
      root.rotation.y=facing(yaw=heading)
      combat??=fightingPose(model,female)
      if(fight.dead){
        const d=fight.dead,t=T.MathUtils.smoothstep(d.t,0,d.fall)
        root.rotation.y=facing(d.yaw+d.turn*t);root.position.y=d.y
        if(t===1)d.frozen=model
      }
      combat.apply(fight.dead??fight)
      return
    }
    if(taxi)body.door(move)
    else if(!bike)body.leap(airborne,dt)
    if(shoulder&&!ride&&!move){
      combat??=fightingPose(model,female)
      combat.shoulder(shoulder)
    }
    solve(ground,level,dt,yaw,bike||(airborne??(ground&&level-ground(...p)>.13)),lift)
    if(!bike&&!taxi)touch(p,level,yaw,dt,!airborne&&speed>.12&&speed<4.3&&travel>0)
  }
  update.show=on=>{root.visible=on}
  update.warmBikes=mount.warmBikes
  return update
}

// Local rig matrices let us skip traversal of 80 bones between distant poses.
// All skinned parts still follow the root continuously as it moves.
export const kinds=['M07','F03','M02','F05','M17','F08','M08','M03','M14','M05','M15','F06','F14','F02']
// Rocketbox children fit neither adult skeleton: boys borrow the male clips
// and girls the female clips, with pelvis travel rescaled to their leg height
// (and ground speed to their shorter stride so the feet stay planted).
const CHILDREN=[
  {kind:'C01',gender:'male',ratio:0.707/0.895,stride:0.628/0.796},
  {kind:'C02',gender:'male',ratio:0.707/0.895,stride:0.628/0.796},
  {kind:'C03',gender:'female',ratio:0.757/0.919,stride:0.694/0.826},
  {kind:'C04',gender:'female',ratio:0.757/0.919,stride:0.694/0.826}
]
const childOf=Object.fromEntries(CHILDREN.map(c=>[c.kind,c]))
// Share of the child slots out on the street at a given hour: school hours
// peak around 9-10 and 15-16, a quiet midday, nobody before dawn or after 19.
function childActivity(h){
  if(h<6.3||h>=19)return 0
  const peak=Math.max(Math.exp(-(((h-9.4)/1.35)**2)),Math.exp(-(((h-15.5)/1.15)**2)))
  const day=Math.sin(clamp((h-6.3)/12.4,0,1)*Math.PI)
  const edge=clamp((19-h)/.9,0,1)*clamp((h-6.3)/.6,0,1)
  return clamp((.18+.82*peak+.3*day)*edge,0,1)
}
function compileClip(clip){
  const constPos=[],constQuat=[],dynPos=[],dynQuat=[]
  for(const tr of clip.tracks){
    const dot=tr.name.lastIndexOf('.')
    const bone=tr.name.slice(0,dot),prop=tr.name.slice(dot+1)
    const times=tr.times,vals=tr.values,size=tr.getValueSize()
    let same=true
    for(let i=size;i<vals.length;i++)if(Math.abs(vals[i]-vals[i%size])>1e-5){same=false;break}
    if(same){
      if(prop==='position')constPos.push(bone,vals[0],vals[1],vals[2])
      else if(prop==='quaternion')constQuat.push(bone,vals[0],vals[1],vals[2],vals[3])
      continue
    }
    const n=times.length
    let fps=0
    if(n>=2){
      const span=times[n-1]-times[0]
      if(span>0&&times[0]===0){
        const step=span/(n-1)
        let ok=true
        for(let i=1;i<n;i++)if(Math.abs(times[i]-i*step)>1e-3){ok=false;break}
        if(ok)fps=(n-1)/span
      }
    }
    const entry={bone,times,vals,n,fps}
    if(prop==='position')dynPos.push(entry)
    else if(prop==='quaternion')dynQuat.push(entry)
  }
  return {duration:clip.duration,constPos,constQuat,dynPos,dynQuat}
}
function sampleIndex(tr,t){
  const n=tr.n
  if(tr.fps){
    const f=t*tr.fps
    const k=f|0
    return k>=n-1?n-2:k
  }
  let lo=0,hi=n-1
  while(lo+1<hi){const m=(lo+hi)>>1;if(tr.times[m]<=t)lo=m;else hi=m}
  return lo
}
function evalClip(c,t,alpha){
  if(alpha===1){
    const dp=c.dynPos
    for(let i=0;i<dp.length;i++){
      const tr=dp[i],k=sampleIndex(tr,t),t0=tr.times[k],t1=tr.times[k+1]
      const f=t1>t0?(t-t0)/(t1-t0):0,v=tr.vals,o=k*3,p=tr.target.position
      p.x=v[o]+(v[o+3]-v[o])*f;p.y=v[o+1]+(v[o+4]-v[o+1])*f;p.z=v[o+2]+(v[o+5]-v[o+2])*f
    }
    const dq=c.dynQuat
    for(let i=0;i<dq.length;i++){
      const tr=dq[i],k=sampleIndex(tr,t),t0=tr.times[k],t1=tr.times[k+1]
      const f=t1>t0?(t-t0)/(t1-t0):0,v=tr.vals,o=k*4,q=tr.target.quaternion
      const x0=v[o],y0=v[o+1],z0=v[o+2],w0=v[o+3]
      let x1=v[o+4],y1=v[o+5],z1=v[o+6],w1=v[o+7]
      let dot=x0*x1+y0*y1+z0*z1+w0*w1
      if(dot<0){x1=-x1;y1=-y1;z1=-z1;w1=-w1;dot=-dot}
      let rx=x0+(x1-x0)*f,ry=y0+(y1-y0)*f,rz=z0+(z1-z0)*f,rw=w0+(w1-w0)*f
      if(dot<.985){
        const theta=Math.acos(dot<1?dot:1),sinT=Math.sin(theta)
        if(sinT>1e-5){
          const a=Math.sin((1-f)*theta)/sinT,b=Math.sin(f*theta)/sinT
          rx=x0*a+x1*b;ry=y0*a+y1*b;rz=z0*a+z1*b;rw=w0*a+w1*b
        }
      }
      const inv=1/(Math.sqrt(rx*rx+ry*ry+rz*rz+rw*rw)||1)
      q._x=rx*inv;q._y=ry*inv;q._z=rz*inv;q._w=rw*inv
    }
    return
  }
  const cp=c.constPos
  for(let i=0;i<cp.length;i++){
    const e=cp[i],p=e.target.position
    p.x+=(e.x-p.x)*alpha;p.y+=(e.y-p.y)*alpha;p.z+=(e.z-p.z)*alpha
  }
  const dp=c.dynPos
  for(let i=0;i<dp.length;i++){
    const tr=dp[i],k=sampleIndex(tr,t),t0=tr.times[k],t1=tr.times[k+1]
    const f=t1>t0?(t-t0)/(t1-t0):0,v=tr.vals,o=k*3,p=tr.target.position
    p.x+=(v[o]+(v[o+3]-v[o])*f-p.x)*alpha
    p.y+=(v[o+1]+(v[o+4]-v[o+1])*f-p.y)*alpha
    p.z+=(v[o+2]+(v[o+5]-v[o+2])*f-p.z)*alpha
  }
  const cq=c.constQuat
  for(let i=0;i<cq.length;i++){
    const e=cq[i],q=e.target.quaternion
    let x1=e.x,y1=e.y,z1=e.z,w1=e.w
    if(q._x*x1+q._y*y1+q._z*z1+q._w*w1<0){x1=-x1;y1=-y1;z1=-z1;w1=-w1}
    const rx=q._x+(x1-q._x)*alpha,ry=q._y+(y1-q._y)*alpha,rz=q._z+(z1-q._z)*alpha,rw=q._w+(w1-q._w)*alpha
    const inv=1/(Math.sqrt(rx*rx+ry*ry+rz*rz+rw*rw)||1)
    q._x=rx*inv;q._y=ry*inv;q._z=rz*inv;q._w=rw*inv
  }
  const dq=c.dynQuat
  for(let i=0;i<dq.length;i++){
    const tr=dq[i],k=sampleIndex(tr,t),t0=tr.times[k],t1=tr.times[k+1]
    const f=t1>t0?(t-t0)/(t1-t0):0,v=tr.vals,o=k*4,q=tr.target.quaternion
    const x0=v[o],y0=v[o+1],z0=v[o+2],w0=v[o+3]
    let x1=v[o+4],y1=v[o+5],z1=v[o+6],w1=v[o+7]
    if(x0*x1+y0*y1+z0*z1+w0*w1<0){x1=-x1;y1=-y1;z1=-z1;w1=-w1}
    let tx=x0+(x1-x0)*f,ty=y0+(y1-y0)*f,tz=z0+(z1-z0)*f,tw=w0+(w1-w0)*f
    const ti=1/(Math.sqrt(tx*tx+ty*ty+tz*tz+tw*tw)||1)
    tx*=ti;ty*=ti;tz*=ti;tw*=ti
    if(q._x*tx+q._y*ty+q._z*tz+q._w*tw<0){tx=-tx;ty=-ty;tz=-tz;tw=-tw}
    const rx=q._x+(tx-q._x)*alpha,ry=q._y+(ty-q._y)*alpha,rz=q._z+(tz-q._z)*alpha,rw=q._w+(tw-q._w)*alpha
    const inv=1/(Math.sqrt(rx*rx+ry*ry+rz*rz+rw*rw)||1)
    q._x=rx*inv;q._y=ry*inv;q._z=rz*inv;q._w=rw*inv
  }
}
function applyConst(c){
  const cp=c.constPos
  for(let i=0;i<cp.length;i++){const e=cp[i],p=e.target.position;p.x=e.x;p.y=e.y;p.z=e.z}
  const cq=c.constQuat
  for(let i=0;i<cq.length;i++){const e=cq[i],q=e.target.quaternion;q._x=e.x;q._y=e.y;q._z=e.z;q._w=e.w}
}
function createClipPlayer(rig,compiledClips){
  const byName=new Map()
  rig.traverse(o=>{if(o.isBone)byName.set(o.name,o)})
  const bound={}
  for(const [name,c] of Object.entries(compiledClips)){
    const constPos=[],constQuat=[],dynPos=[],dynQuat=[]
    for(let i=0;i<c.constPos.length;i+=4){const target=byName.get(c.constPos[i]);if(target)constPos.push({target,x:c.constPos[i+1],y:c.constPos[i+2],z:c.constPos[i+3]})}
    for(let i=0;i<c.constQuat.length;i+=5){const target=byName.get(c.constQuat[i]);if(target)constQuat.push({target,x:c.constQuat[i+1],y:c.constQuat[i+2],z:c.constQuat[i+3],w:c.constQuat[i+4]})}
    for(const tr of c.dynPos){const target=byName.get(tr.bone);if(target)dynPos.push({...tr,target})}
    for(const tr of c.dynQuat){const target=byName.get(tr.bone);if(target)dynQuat.push({...tr,target})}
    bound[name]={duration:c.duration,constPos,constQuat,dynPos,dynQuat}
  }
  let curr=null,currT=0,currScale=1,prev=null,prevT=0,prevScale=1,fadeT=0,fadeDur=0,switched=false
  return {
    get time(){return currT},
    set time(v){if(curr)currT=((v%curr.duration)+curr.duration)%curr.duration},
    play(name,scale=1,randomTime=true){
      curr=bound[name];currScale=scale;prev=null;fadeDur=0;switched=true
      currT=randomTime?Math.random()*curr.duration:0
    },
    crossFade(name,duration,scale=1){
      prev=curr;prevT=currT;prevScale=currScale
      curr=bound[name];currT=0;currScale=scale
      fadeT=0;fadeDur=duration;switched=true
    },
    update(dt){
      if(!curr)return
      currT=(currT+dt*currScale)%curr.duration
      if(currT<0)currT+=curr.duration
      if(prev){
        prevT=(prevT+dt*prevScale)%prev.duration
        if(prevT<0)prevT+=prev.duration
        fadeT+=dt
        if(fadeT>=fadeDur){prev=null;switched=true}
      }
      if(!prev){
        if(switched){applyConst(curr);switched=false}
        evalClip(curr,currT,1)
      }else{
        applyConst(prev)
        evalClip(prev,prevT,1)
        evalClip(curr,currT,fadeT/fadeDur)
      }
    }
  }
}
function placeRoot(root,x,y,z,rotY){
  const p=root.position
  if(p.x===x&&p.y===y&&p.z===z&&root._rotY===rotY)return
  p.x=x;p.y=y;p.z=z;root._rotY=rotY
  const c=Math.cos(rotY),s=Math.sin(rotY),sc=root.scale,e=root.matrix.elements
  e[0]=c*sc.x;e[1]=0;e[2]=-s*sc.x;e[3]=0
  e[4]=0;e[5]=sc.y;e[6]=0;e[7]=0
  e[8]=s*sc.z;e[9]=0;e[10]=c*sc.z;e[11]=0
  e[12]=x;e[13]=y;e[14]=z;e[15]=1
  root.userData.wRev=(root.userData.wRev|0)+1
}
export function pedestrian(models,uniforms,kind,variant=0,compiledClips=null){
  const child=childOf[kind]
  const body=clone(models[kind].scene),root=new T.Group()
  const dye=new T.Color(!child&&variant?DYES[(variant*3+kinds.indexOf(kind))%DYES.length]:0xffffff)
  const meshes=dress(body,uniforms,false,dye,true)
  if(child)school(body,meshes,kind,uniforms,variant)
  else wardrobe(body,meshes,kind,uniforms,variant)
  const rig=body.getObjectByName('Bip01')
  rig.removeFromParent()
  root.matrixAutoUpdate=root.matrixWorldAutoUpdate=false
  root.matrixWorld=root.matrix
  root.userData.wRev=0
  body.matrixAutoUpdate=body.matrixWorldAutoUpdate=false
  body.matrixWorld=root.matrix
  for(const o of meshes){
    body.add(o);o.bindMode=T.DetachedBindMode
    o.frustumCulled=true
    o.matrixAutoUpdate=o.matrixWorldAutoUpdate=false
    o.matrixWorld=root.matrix
    o.boundingSphere??=new T.Sphere(new T.Vector3(0,.93,0),1.15)
  }
  root.add(body)
  const player=compiledClips?createClipPlayer(rig,compiledClips):null
  const mixer=player?null:new T.AnimationMixer(rig)
  const porter=kind==='M05'?rig.getObjectByName('Bip01_Spine1'):null
  const shoulder=porter?.quaternion.clone()
  // Let the arms clear the folded cloth. Apply the small abduction in rig
  // space because the left and right clavicles use different local axes.
  const gap={F05:.108,F14:.172,F03:.163,F02:.085,M14:.052}[kind]
  const axis=new T.Vector3(0,0,1),parent=quat(),turn=quat()
  const sleeves=gap?['L','R'].map((side,i)=>{
    const arm=rig.getObjectByName('Bip01_'+side+'_UpperArm')
    return {arm,rest:arm.quaternion.clone(),tilt:quat().setFromAxisAngle(axis,i?-gap:gap)}
  }):[]
  if(variant&&!child)root.scale.set(1+.017*variant,1-.018*variant,1+.015*variant)
  const fringe=meshes.find(o=>o.userData.fringe)
  let last=-1,actor,combat
  function pose(dt,lod,distance=0,w,task,time){
    combat?.restore()
    actor?.restore()
    // The shader drapes all vertices onto the terrain. Three still tests
    // the unprojected local sphere before it submits a skinned draw.
    const y=.93+rise(root.position.x,root.position.z)/root.scale.y
    for(const o of meshes)o.boundingSphere.center.y=y
    if(fringe){
      const showFringe=!lod&&distance<4.5
      fringe.visible=showFringe
      fringe.skeleton.needTex=showFringe
    }
    if(lod!==last){
      for(const o of meshes){
        if(o.userData.levels)o.geometry=o.userData.levels[lod]
        o.castShadow=lod===0
      }
      last=lod
    }
    if(porter)porter.quaternion.copy(shoulder)
    for(const {arm,rest} of sleeves)arm.quaternion.copy(rest)
    if(player)player.update(dt)
    else mixer.update(dt)
    if(porter){shoulder.copy(porter.quaternion);porter.rotateZ(.20)}
    for(const {arm,rest,tilt} of sleeves){
      rest.copy(arm.quaternion)
      arm.parent.getWorldQuaternion(parent)
      arm.quaternion.premultiply(turn.copy(parent).invert().multiply(tilt).multiply(parent))
    }
    if(w){
      if(w.items)w.items.length=0
      if(w.dead||w.fight&&!w.fight.flee){
        combat??=fightingPose(rig,kind[0]==='F')
        combat.apply(w.dead??w.fight)
      }else if(task){
        actor??=gestures(rig,kind[0]==='F')
        actor.apply(w,task,time,(...item)=>(w.items??=[]).push(item))
      }
      if(w.reaction&&!w.fight){
        combat??=fightingPose(rig,kind[0]==='F')
        combat.bump(w.reaction)
      }
    }
    rig.updateMatrixWorld(true)
  }
  return {root,mixer,player,pose}
}

const mainRoad=(k,w)=>k>=2||k===1&&w>=6
const offsets=[.9,.6,1.2,.36,1.53,1.78]
function crowdClips(models,kind){
  const child=childOf[kind]
  const source=models[child?child.gender:kind[0]==='F'?'female':'male'].animations
  return Object.fromEntries(source.filter(c=>c.name!=='sprint').map(c=>{
    const clip=inPlace(c)
    if(child)for(const tr of clip.tracks)if(tr.name===PELVIS+'.position'){
      const v=tr.values
      for(let i=0;i<v.length;i++)v[i]*=child.ratio
    }
    return [c.name,compileClip(clip)]
  }))
}
function addWalker(list,i,scene,models,uniforms,cached){
  const child=i%5===0?CHILDREN[(i/5)%CHILDREN.length]:null
  const kind=child?child.kind:kinds[i%kinds.length]
  const clips=cached[child?kind:kind[0]]??=crowdClips(models,kind)
  const {root,player,pose}=pedestrian(models,uniforms,kind,Math.floor(i/kinds.length),clips)
  root.visible=false;scene.add(root)
  const gender=child?child.gender:kind[0]==='F'?'female':'male'
  const natural=(gender==='female'?1.214:1.012)*(child?child.stride:1)
  list.push({id:i,kind,gender,child,stride:child?child.stride:1,root,player,pose,natural,live:false,hidden:false,off:0,yaw:0,pos:[0,0],beat:i,skip:0,space:child?(i%2?1:-1)*.18:.11*Math.sin(4*i+1),beside:0})
}
export async function buildCrowdList(scene,models,uniforms,count,list,breathe){
  const cached={}
  let slice=performance.now()
  for(let i=0;i<count;i++){
    if(performance.now()-slice>2.5){await breathe();slice=performance.now()}
    addWalker(list,i,scene,models,uniforms,cached)
    if(performance.now()-slice>2.5){await breathe();slice=performance.now()}
  }
  return list
}
export function crowd(scene,models,uniforms,index,edges,nodes,count,trees,traffic,crossingSignal,clutter,prebuilt){
  const list=prebuilt??[]
  if(!prebuilt){
    const cached={}
    for(let i=0;i<count;i++)addWalker(list,i,scene,models,uniforms,cached)
  }
  const childSlots=list.filter(w=>w.child),childCount=childSlots.length
  for(const [j,w] of childSlots.entries())w.childRank=(j+.5+.22*Math.sin(j*2.3+1.1))/childCount
  const adults=list.filter(w=>!w.child)
  for(const [i,w] of adults.entries())w.rank=i
  const pick=a=>a[Math.floor(Math.random()*a.length)]
  function play(w,name,scale=1){
    w.player.play(name,scale,true)
  }
  const spotBuf=[0,0,0]
  const spot=(w,off,t=w.t)=>{
    const p=nodes[w.a]
    spotBuf[0]=p[0]+w.dx*t-w.dz*off;spotBuf[1]=p[1]+w.dz*t+w.dx*off;spotBuf[2]=w.bearing
    return spotBuf
  }
  function edge(w,a,b){
    const e=edges[a].get(b)
    w.a=a;w.b=b;w.d=e.metres
    w.dx=(nodes[b][0]-nodes[a][0])/w.d;w.dz=(nodes[b][1]-nodes[a][1])/w.d
    w.bearing=Math.atan2(w.dx,-w.dz);w.plan=0
    w.paved=e.kind>=2
    w.kerb=mainRoad(e.kind,e.width)?e.width*.5:0
    w.lane=(w.kerb?w.kerb+.9:clamp(e.width*.5-.42,.25,1.9))*w.bias
  }
  // Check the actual carriageway footprint, including when a footpath
  // centreline happens to be closer than the centre of a wide road.
  function road(x,z){
    if(index.onRoad)return index.onRoad(x,z,.24)
    return index.nearest(x,z,l=>{
      if(!mainRoad(l.k,l.w))return false
      const u=x-l.a[0],v=z-l.a[1],t=clamp((u*l.dx+v*l.dz)/l.d2,0,1)
      return (u-t*l.dx)**2+(v-t*l.dz)**2<(l.w*.5+.24)**2
    })
  }
  const openHits=[]
  function open(x,z,cross=false){
    if(index.inside(x,z,.24)||!cross&&road(x,z))return false
    if(streetObstacleHit(x,z,.27))return false
    if(trees){
      if(trees.hit){if(trees.hit(x,z,.27))return false}
      else{
        openHits.length=0;trees(x,z,openHits)
        for(let i=0;i<openHits.length;i++){const h=openHits[i];if((h[0]-x)**2+(h[1]-z)**2<(h[2]+.27)**2)return false}
      }
    }
    return true
  }
  // Walkers also go round parked bikes, stalls and sacks.
  function free(x,z){
    if(!open(x,z))return false
    if(!clutter)return true
    if(clutter.hit)return !clutter.hit(x,z,.17)
    const c=clutter(x,z)
    for(let i=0;i<c.length;i++){const h=c[i];if((h[0]-x)**2+(h[1]-z)**2<(h[2]+.17)**2)return false}
    return true
  }
  const openRoad=(x,z)=>open(x,z,true)
  function reverse(w){
    w.t=w.d-w.t;w.bias=-w.bias;w.off=-w.off
    edge(w,w.b,w.a)
  }
  // Plan a short section of pavement ahead, stepping around trunks on
  // either side. Never solve an obstruction by drifting into the traffic.
  const stillOffsets=[1.55,1.25,...offsets]
  function pavement(w,t,still=false){
    const gaps=still?stillOffsets:offsets
    for(let i=0;i<gaps.length;i++){
      const gap=gaps[i]
      // Opposing walkers take slightly different lines around the 90 cm
      // centre of the pavement, with room for a shoulder on either side.
      const line=gap===.9&&!still?gap+.185*w.bias+w.space:gap
      const off=(w.kerb+line)*w.bias,s=spot(w,off,t)
      if((still?open:free)(s[0],s[1]))return off
    }
    return null
  }
  // Sweep across the road at a fixed station. Predict the closest approach
  // of each car for the whole crossing, including parked vehicles.
  function crossing(w,p,rider){
    if(w.t<2||w.d-w.t<2||Math.hypot(w.pos[0]-p[0],w.pos[1]-p[1])<3)return
    const end=pavement({...w,bias:-w.bias},w.t)
    if(end===null)return
    const distance=Math.abs(end-w.off),steps=Math.ceil(distance/.27)
    for(let i=1;i<steps;i++){
      const s=spot(w,mix(w.off,end,i/steps))
      if(!open(s[0],s[1],true))return
    }
    const speed=(w.gender==='female'?3.29:3.06)*w.stride,seconds=distance/speed
    const vx=w.dz*w.bias*speed,vz=-w.dx*w.bias*speed
    if(crossingSignal?.(w.pos[0],w.pos[1],vx/speed,vz/speed,seconds)===false)return
    function conflict(x,z,dx,dz,r){
      const u=x-w.pos[0],v=z-w.pos[1],a=dx-vx,b=dz-vz
      const t=clamp(-(u*a+v*b)/(a*a+b*b||1),0,seconds)
      return (u+a*t)**2+(v+b*t)**2<r*r
    }
    if(rider&&conflict(p[0],p[1],rider.dir[0]*rider.speed,rider.dir[1]*rider.speed,2.7))return
    for(const c of traffic?.()??[]){
      if(conflict(c.x,c.z,c.fx*c.speed,c.fz*c.speed,c.l+1.3))return
    }
    w.cross={end,speed}
    w.player.crossFade('run',.14,1)
  }
  // Blocked both ways: after a few turns on one spot they stop and stand.
  function turnBack(w){
    reverse(w)
    if((w.turns=(w.turns??0)+1)>4){w.turns=0;w.still=w.stuck=true;play(w,'idle')}
  }
  function walk(w,p,rider,dt,manual){
    w.turns=Math.max(0,(w.turns??0)-dt)
    if(w.kerb&&!w.cross&&(w.until-=dt)<=0){
      crossing(w,p,rider)
      w.until=w.cross?28+Math.random()*42:4+Math.random()*6
    }
    if(w.cross){
      const {end,speed}=w.cross
      w.off-=w.bias*Math.min(speed*dt,Math.abs(end-w.off))
      const s=spot(w,w.off)
      w.pos[0]=s[0];w.pos[1]=s[1]
      w.yaw+=angleTo(w.bearing-w.bias*Math.PI/2,w.yaw)*(1-Math.exp(-dt*17))
      if(Math.abs(end-w.off)<.001){
        w.cross=null;w.bias*=-1;w.lane*=-1;w.plan=0
        w.player.crossFade('walk',.18,w.speed/w.natural)
      }
      return
    }
    const step=w.speed*dt
    if(w.t+step>=w.d){
      const choices=[]
      for(const [n,e] of edges[w.b]){
        if(n===w.a||e.width<1.5||mainRoad(e.kind,e.width)!==!!w.kerb)continue
        const next={bias:w.bias}
        edge(next,w.b,n)
        // Join only pavements that actually meet at a bend.
        const q=spot(next,next.lane,0)
        if(w.kerb&&Math.hypot(q[0]-w.pos[0],q[1]-w.pos[1])>.85)continue
        if(open(q[0],q[1]))choices.push(next)
      }
      if(!choices.length){turnBack(w);return}
      Object.assign(w,pick(choices));w.t=0
    }
    let target=w.lane+w.beside
    if(w.kerb){
      if(w.plan<=w.t){
        w.plan=Math.min(w.t+.94,w.d)
        w.goal=pavement(w,w.plan)
      }
      target=w.goal??w.off
    }else{
      if(!manual&&Math.hypot(w.pos[0]-p[0],w.pos[1]-p[1])<2.6)target=w.bias*Math.max(Math.abs(w.lane),.95)+w.beside
      while(Math.abs(target)>.2){
        const q=spot(w,target,w.t+step+.5)
        if(free(q[0],q[1]))break
        target*=.72
      }
    }
    const offset=w.off+clamp(target-w.off,-step,step),s=spot(w,offset,w.t+step)
    const dx=s[0]-w.pos[0],dz=s[1]-w.pos[1],length=Math.hypot(dx,dz)
    const frac=Math.min(1,step/(length||1)),x=w.pos[0]+dx*frac,z=w.pos[1]+dz*frac
    // Sidestep around a seated seller or pilgrim without changing the
    // underlying lane, kerb or crossing direction.
    if(life.occupied(x,z)){
      const sign=w.off>w.lane?1:-1
      for(let k=0;k<2;k++){
        const dir=k?-sign:sign
        const next=spot(w,w.off+dir*.7,w.t)
        if(life.occupied(next[0],next[1])||!open(next[0],next[1]))continue
        const side=spot(w,w.off+dir*step,w.t)
        if(!open(side[0],side[1]))continue
        w.off+=dir*step;w.pos[0]=side[0];w.pos[1]=side[1]
        return
      }
      turnBack(w);return
    }
    if(!open(x,z)){turnBack(w);return}
    w.off+=frac*(offset-w.off);w.t+=step*frac
    w.pos[0]=x;w.pos[1]=z
    w.yaw+=angleTo(Math.atan2(dx,-dz),w.yaw)*(1-Math.exp(-dt*7))
  }
  function trySpawn(w,p,yaw,near){
    for(let tries=0;tries<14;tries++){
      const r=near?5+Math.random()*30:24+Math.random()*22,a=Math.random()*TAU
      const x=p[0]+Math.sin(a)*r,z=p[1]-Math.cos(a)*r
      if(!near&&Math.cos(a-yaw)>.35&&r<38)continue
      // The game is already on screen: nobody appears out of thin air close in front.
      if(near==='late'&&Math.cos(a-yaw)>.2&&r<22)continue
      const hit=index.nearest(x,z)
      if(!hit||hit.d>8||hit.lane.w<1.6||!edges[hit.lane.from].has(hit.lane.to))continue
      w.bias=Math.random()<.5?-1:1;w.beside=0
      const flip=Math.random()<.5
      edge(w,flip?hit.lane.to:hit.lane.from,flip?hit.lane.from:hit.lane.to)
      w.t=(flip?1-hit.t:hit.t)*w.d
      w.still=Math.random()<(w.child?.12:.38)
      w.off=w.lane
      if(w.kerb){
        w.off=pavement(w,w.t,w.still)
        if(w.off===null)continue
      }else if(w.still){
        // Stand by a wall, out of the walking line.
        for(let o=Math.abs(w.lane);o<4.2;o+=.3){const s=spot(w,o*w.bias);if(!open(s[0],s[1]))break;w.off=o*w.bias}
        if(Math.abs(w.off)<.95)continue
      }
      const s=spot(w,w.off)
      if(!open(s[0],s[1])||list.some(o=>o!==w&&o.live&&Math.hypot(o.pos[0]-s[0],o.pos[1]-s[1])<(o.kind===w.kind&&tries<10?13:1.3)))continue
      if(Math.hypot(s[0]-p[0],s[1]-p[1])<3)continue
      w.pos=[s[0],s[1]];w.off2=[0,0];w.jump=0;w.live=true;w.newPose=true;w.held=-1;w.waiting=w.stuck=false;w.turns=0
      w.cross=null;w.until=4+Math.random()*40;w.twist=0
      if(w.still){w.yaw=s[2]-w.bias*Math.PI/2+(Math.random()-.5);play(w,pick(['idle','talk','idle_look_around']))}
      else{w.yaw=s[2];w.speed=w.natural*(w.child?1+Math.random()*.22:.9+Math.random()*.3);play(w,'walk',w.speed/w.natural)}
      return true
    }
    return false
  }
  // Give a walking child company: another schoolchild, or an adult on the
  // same line. Both share the pavement lane so they keep walking together.
  function placeCompanion(w,partner){
    function place(doff,dt,s){
      Object.assign(partner,{a:w.a,b:w.b,d:w.d,dx:w.dx,dz:w.dz,bearing:w.bearing,plan:0,
        paved:w.paved,kerb:w.kerb,bias:w.bias,lane:w.lane,off:w.off+doff,t:w.t+dt,
        pos:[s[0],s[1]],off2:[0,0],jump:0,live:true,newPose:true,cross:null,
        until:4+Math.random()*40,twist:0,still:false,yaw:s[2],hidden:false})
      // Side by side, each keeps to a line of their own, in a lane or on a kerb.
      partner.speed=w.speed;partner.beside=0
      if(doff){
        const side=Math.sign(doff)
        partner.beside=side*.24;w.beside=-side*.24
        partner.space=side*w.bias*.23;w.space=-partner.space
      }
      play(partner,'walk',partner.speed/partner.natural)
      if(partner.child)partner.player.time=w.player.time
      return true
    }
    function free(s){
      if(!open(s[0],s[1])||Math.hypot(s[0]-last[0],s[1]-last[1])<3)return false
      return !list.some(o=>o!==w&&o!==partner&&o.live&&Math.hypot(o.pos[0]-s[0],o.pos[1]-s[1])<1.05)
    }
    for(const side of [1,-1]){
      const doff=side*.44,s=spot(w,w.off+doff,w.t)
      if(w.t>=.3&&w.t<=w.d-.3&&free(s))return place(doff,0,s)
    }
    for(const dt of [.62,-.62]){
      const t=w.t+dt,s=spot(w,w.off,t)
      if(t>=.3&&t<=w.d-.3&&free(s))return place(0,dt,s)
    }
    return false
  }
  function spawn(w,p,yaw,near){
    if(!trySpawn(w,p,yaw,near))return
    if(!w.child||w.still)return
    const r=Math.random()
    if(r<.36){
      const mate=list.find(o=>o.child&&o!==w&&!o.hidden&&!o.live)
      if(mate)placeCompanion(w,mate)
    }else if(r<.62){
      const mate=list.find(o=>!o.child&&!o.live&&!o.sleep&&!o.job&&!o.hidden&&o.kind!=='M05'&&o.kind!=='M14')
      if(mate)placeCompanion(w,mate)
    }
  }
  // Someone standing between the camera and the player would fill the screen.
  function blocks([x,z],eye,p){
    const dx=p[0]-eye.x,dz=p[1]-eye.z,d2=dx*dx+dz*dz||1
    const t=Math.min(.86,Math.max(0,((x-eye.x)*dx+(z-eye.z)*dz)/d2))
    return Math.hypot(eye.x+dx*t-x,eye.z+dz*t-z)<.62
  }
  // Seconds until someone gets moving. There is time for a slow vehicle; a fast one
  // leaves the time people really need, and some just freeze.
  function reflex(w,speed){
    const k=clamp((speed-5)/5,0,1)
    if(!k||!vulnerable(w))return 0
    return Math.random()<.42*k?9:k*(.36+.42*Math.random())
  }
  let honked=-9
  // People leap out of the way of a bike, then drift back to their own line.
  function dodge(w,p,dt,rider,combat){
    w.off2??=[0,0];w.jump??=0
    const x=w.pos[0]+w.off2[0],z=w.pos[1]+w.off2[1]
    if(rider&&rider.speed>2.5&&!w.reaction?.vehicle){
      const dx=x-p[0],dz=z-p[1],ux=rider.dir[0],uz=rider.dir[1]
      const along=dx*ux+dz*uz,lat=-dx*uz+dz*ux
      const warned=clock-honked<1.5
      if(along>-.8&&along<1.6+rider.speed*(warned?1.05:.62)&&Math.abs(lat)<1.35){
        if(w.sees==null){combat?.vehicle?.(w,p);w.sees=reflex(w,rider.speed);w.late=w.sees>0}
        else w.sees-=dt
        if(warned){w.sees=0;w.late=false}
        if(w.sees<=0){
          w.side2=w.jump>0?w.side2:lat<0?-1:1
          // Leap the other way when a wall is close on this side.
          if(w.jump<=0&&!open(x-uz*w.side2*.9,z+ux*w.side2*.9))w.side2*=-1
          w.jump=.45;w.away=[-uz*w.side2,ux*w.side2]
        }
      }else if(w.jump<=0)w.sees=null
    }else w.sees=null
    const car=w.jump<=0&&passing(x,z)
    if(car){
      // Let a car through: sidle to the wall and wait there for it.
      const lat=-(x-car.x)*car.fz+(z-car.z)*car.fx,side=lat<0?-1:1
      for(const s of [side,-side]){
        const u=-car.fz*s*dt*1.5,v=car.fx*s*dt*1.5
        if(!open(x+u*4,z+v*4))continue
        w.off2[0]+=u;w.off2[1]+=v
        break
      }
    }else if(w.jump>0){
      w.jump-=dt
      const step=(3.4+(w.late?0:rider?.speed??0)*.16)*dt,nx=x+w.away[0]*step,nz=z+w.away[1]*step
      if(open(nx,nz)){w.off2[0]+=w.away[0]*step;w.off2[1]+=w.away[1]*step}
    }else{const k=Math.exp(-dt*.5);w.off2[0]*=k;w.off2[1]*=k}
    w.hop=w.jump>0?Math.sin(Math.min(1,w.jump/.45)*Math.PI)*.22:0
    w.twist=(w.twist??0)+((w.jump>0?w.side2*.9:0)-(w.twist??0))*(1-Math.exp(-dt*10))
    // Their line may have led along a wall since they stepped aside.
    if(w.jump<=0&&Math.abs(w.off2[0])+Math.abs(w.off2[1])>.02&&!open(w.pos[0]+w.off2[0],w.pos[1]+w.off2[1])){const k=Math.exp(-dt*8);w.off2[0]*=k;w.off2[1]*=k}
    if(!w.at||w.at===w.pos)w.at=[0,0];w.at[0]=w.pos[0]+w.off2[0];w.at[1]=w.pos[1]+w.off2[1]
  }
  let cars=[]
  // The moving vehicle that needs this spot, a little ahead of its bonnet.
  function passing(x,z){
    for(const c of cars){
      const dx=x-c.x,dz=z-c.z,ahead=dx*c.fx+dz*c.fz
      if(ahead>-c.l&&ahead<c.l+6.5&&Math.abs(dz*c.fx-dx*c.fz)<c.w+.5)return c
    }
    return null
  }
  const life=streetLife(scene,uniforms,index,adults,open,play)
  const safeStep=(x,z)=>free(x,z)&&!index.wet(x,z)&&!passing(x,z)
  const safeCross=(x,z)=>openRoad(x,z)&&!index.wet(x,z)&&!passing(x,z)
  let clock=0
  function witnesses(w,p,combat){
    let count=0,voice
    for(const o of near)if(o.reaction?.watch)count++
    for(const o of near){
      if(count>=3)break
      if(o===w||o.dead||o.reaction||o.fight||o.sleep||o.cross||o.job?.route||o.newPose||!o.live)continue
      const x=o.at[0]-w.at[0],z=o.at[1]-w.at[1]
      if(x*x+z*z>36||index.inside(w.at[0]+x*.5,w.at[1]+z*.5))continue
      o.reaction={watch:true,t:0,end:2,x:w.at[0],z:w.at[1],front:0,left:0,turn:0,look:0}
      if(!o.job)o.player.crossFade('idle',.19)
      if(!o.child&&o.kind!=='M14')voice=o
      count++
    }
    if(voice&&Math.random()<.32)combat.say?.(voice,'crowd',p)
  }
  function respond(w,s,combat,dt,manual){
    const p=s.pos,x=w.at[0]+(w.shove?.[0]||0)-p[0],z=w.at[1]+(w.shove?.[1]||0)-p[1],d2=x*x+z*z
    if(w.contact&&d2>.8**2&&(!manual||x*Math.sin(s.heading)-z*Math.cos(s.heading)<0))w.contact=false
    if(manual&&!w.contact&&d2<=TOUCH**2&&d2>0&&Math.abs(s.y-index.level(...w.at))<.58){
      const d=Math.sqrt(d2),b=impact(w,s,x/d,z/d,clock)
      if(b){
        w.reaction=b;w.contact=true;w.lastBump=clock;w.bumps=b.count;w.side=-b.side
        if(!w.job||w.job.route)w.player.crossFade('idle',.16)
        combat.bump(w,b,p);witnesses(w,p,combat)
      }
    }
    const b=w.reaction
    if(!b)return
    b.t+=dt
    const t=b.t,fade=b.end-t
    if(b.flee&&(b.down?t>=b.end:t>b.duration+.23)){
      b.flee=b.down=false
      if(b.challenge){
        // dodge() has just restored the lane centre. Enrol at the actual feet.
        const x=w.at[0],z=w.at[1]
        w.at[0]+=w.shove[0];w.at[1]+=w.shove[1]
        if(combat?.provoke(w,s))return
        w.at[0]=x;w.at[1]=z
      }
      b.retreat=t;b.end=t+1.02
      if(w.id%2)combat?.say?.(w,'scared',p)
      w.player.crossFade('walk',.16,-1.95/w.natural)
    }
    if(t>=b.end){
      if(w.still&&!w.job&&!b.watch){
        w.pos[0]+=w.shove[0];w.pos[1]+=w.shove[1]
        w.shove[0]=w.shove[1]=0
        w.base[0]=w.at[0]=w.pos[0]+w.off2[0]
        w.base[1]=w.at[1]=w.pos[1]+w.off2[1]
        w.yaw+=b.turn
      }
      w.reaction=null
      if(!w.job||w.job.route){
        const idle=w.still||w.waiting
        const speed=w.job?.route ? .89 : w.speed
        w.player.crossFade(idle?'idle':w.cross?'run':'walk',.2,idle||w.cross?1:speed/w.natural)
      }
      return
    }
    const look=Math.atan2((b.watch?b.x:p[0])-w.at[0],w.at[1]-(b.watch?b.z:p[1]))
    const target=angleTo(look,w.yaw)
    if(b.shock){
      const retreat=t>.35&&Math.hypot(w.at[0]+(w.shove?.[0]||0)-b.x,w.at[1]+(w.shove?.[1]||0)-b.z)<2.83
      if(retreat!==!!b.back){
        b.back=retreat
        w.player.crossFade(retreat?'walk':'idle',.14,retreat?-1.65/w.natural:1)
      }
      b.turn+=clamp(angleTo(target,b.turn),-dt*4,dt*4)*Math.min(1,fade*2)
      if(fade<.6)b.turn*=Math.max(0,1-dt*8)
    }
    const plant=b.watch||w.job||b.down||b.retreat
    if(!plant){
      // Pivot over the recovery steps, then let the head track the courier.
      const turn=t<.16||!w.still&&fade<.63?0:target
      const delta=clamp(angleTo(turn,b.turn),-dt*5.6,dt*5.6)
      b.turn+=delta;b.pivot=Math.abs(delta)/(dt||1)
    }
    b.look+=(clamp(angleTo(target,b.turn),-1.36,1.36)-b.look)*(1-Math.exp(-dt*9))
  }
  let first=true
  const last=[0,0],was=[0,0],stride=[0,0],ahead=[0,0],near=[]
  const update=(p,yaw,dt,dynamic,eye,rider,hour=12,goods=[],state,combat)=>{
    clock+=dt
    const manual=!!(state?.moving&&!state.auto&&!rider&&combat?.bump)
    const courier=state?.pos??p
    if(dynamic==='late')first='late'
    // After a jump, fill the street at once instead of letting people trickle in.
    if(Math.hypot(p[0]-last[0],p[1]-last[1])>15){first=true;for(const w of list)if(!w.fight&&!w.dead)w.live=false}
    last[0]=p[0];last[1]=p[1]
    const allCars=traffic?.()??[]
    cars.length=0
    for(let i=0;i<allCars.length;i++){const c=allCars[i];if(!c.parked&&Math.abs(c.x-p[0])<60&&Math.abs(c.z-p[1])<60)cars.push(c)}
    life.prepare(p,dt,first,hour,goods)
    // The player's own velocity decides which way people step aside.
    if(dt>0){stride[0]=first?0:(courier[0]-was[0])/dt;stride[1]=first?0:(courier[1]-was[1])/dt}
    was[0]=courier[0];was[1]=courier[1]
    near.length=0;ahead[0]=Math.sin(yaw);ahead[1]=-Math.cos(yaw)
    for(const w of list)if(w.live&&w.at&&Math.abs(w.at[0]-p[0])<56&&Math.abs(w.at[1]-p[1])<56)near.push(w)
    const schoolRun=childActivity(hour)
    let lateBudget=first==='late'?5:Infinity
    let remainingLate=false
    for(const w of list){
      if(w.child){
        const active=schoolRun>w.childRank
        if(!active&&!w.hidden){
          // Going home: walk on, and be gone once out of sight.
          const x=w.pos[0]-p[0],z=w.pos[1]-p[1],far=Math.hypot(x,z)
          if(w.live&&!first&&far<50&&(far<5||x*Math.sin(yaw)-z*Math.cos(yaw)>-3)){
            if(w.still){w.still=false;w.speed=w.natural;play(w,'walk')}
          }else{w.live=w.root.visible=false;w.hidden=true}
        }
        if(!active&&w.hidden)continue
        if(active&&w.hidden){w.hidden=false;w.live=false;w.newPose=true}
      }
      if(w.dead){
        const d=w.dead
        if(!d.frozen){
          placeRoot(w.root,w.at[0],d.level??d.start,w.at[1],facing(w.yaw))
          w.root.visible=true;w.pose(0,0,0,w,null)
          d.frozen=d.rest
        }
        continue
      }
      // Fight participants temporarily leave the walking simulation.
      if(w.fight){
        placeRoot(w.root,w.at[0],index.level(...w.at),w.at[1],facing(w.yaw))
        w.root.visible=true
        w.pose(dt,0,0,w,null);continue
      }
      if(w.sleep)continue
      let away=Math.hypot(w.pos[0]-p[0],w.pos[1]-p[1])
      if(!w.job&&(!w.live||away>54)){
        w.live=false;w.root.visible=false
        if(lateBudget<=0){remainingLate=true;continue}
        lateBudget--
        spawn(w,p,yaw,first)
        if(!w.live)continue
        away=Math.hypot(w.pos[0]-p[0],w.pos[1]-p[1])
      }
      if(w.newPose){
        w.stained=false;w.immune=0;w.injury=null;w.reaction=w.lastLine=null;w.contact=false;w.bumps=0;w.lastBump=-Infinity
      }
      if(!w.reaction&&!w.job&&!w.still&&dt>0){
        // Hemmed in between walls and someone else: stand until there is room.
        // One step is tried now and then; the walk starts again once it works.
        const held=w.held>0&&!w.cross,waiting=held||w.waiting&&w.held>-.2&&!w.cross
        if(waiting!==!!w.waiting){w.waiting=waiting;play(w,waiting?'idle':'walk',waiting?1:w.speed/w.natural)}
        if(!held)walk(w,courier,rider,dt,manual)
      }
      // A newly streamed lamp or tree can invalidate an idle spot.
      if(!w.job&&w.still&&!(w.stuck&&away<20)&&w.beat%30===0&&!open(...w.pos)){w.live=w.root.visible=false;continue}
      if(w.cross||w.kerb||w.job?.seat){
        if(!w.at||w.at===w.pos)w.at=[0,0];w.at[0]=w.pos[0];w.at[1]=w.pos[1];w.hop=w.twist=0
      }else dodge(w,courier,dt,rider,combat)
      const at=w.at
      if(state&&(w.reaction||w.contact||manual&&away<5))respond(w,state,combat,dt,manual)
      if(w.fight)continue
      const canStep=w.reaction||w.contact?w.cross?safeCross:safeStep:w.cross?openRoad:open
      if(away<55)elbow(w,near,courier,rider?null:stride,dt,canStep,manual);else w.shove=null
      // Drawn sidewalk slabs have a 156 mm top. Raised sites take priority.
      let level=w.job?.level??index.level(...at)
      if(w.paved&&Math.abs(w.off)>w.kerb+.18&&level<.156&&index.raised?.(...at)===null)level=.156
      placeRoot(w.root,at[0],level+w.hop,at[1],facing(w.yaw+w.twist+(w.reaction?.turn||0)))
      if(life.distant(w,away)){
        w.root.visible=false;w.newPose=true
        continue
      }
      w.skip+=dt;w.beat++
      // Behind the camera and too far to throw a shadow into the picture:
      // neither posed nor drawn. The clip catches up on the way back.
      if(eye&&away>14){
        const u=at[0]-eye.x,v=at[1]-eye.z,along=u*ahead[0]+v*ahead[1]
        if(Math.abs(v*ahead[0]-u*ahead[1])>along*2+5){w.root.visible=false;w.stale=true;continue}
      }
      w.root.visible=!eye||!blocks(at,eye,p)
      const lod=away<10?0:away<23?1:2
      const task=w.child||w.reaction&&!w.job?null:life.role(w)
      if(task!==w.task||!lod||w.newPose||w.stale||dynamic||w.beat%(lod===1?3:6)===0){
        const eyeDist=!lod&&eye?Math.hypot(eye.x-at[0],eye.z-at[1]):away
        w.task=task;w.pose(w.skip,lod,eyeDist,w,task,life.time(w));w.skip=0;w.newPose=w.stale=false
      }
    }
    life.draw(adults)
    advanceWheels(dt)
    first=remainingLate?'late':false
  }
  // Appends [x,z,radius] of everyone within a metre. The entries are reused.
  function around(x,z,out=[]){
    for(const w of list)if(w.live&&!w.dead&&w.at&&Math.abs(w.at[0]-x)<1&&Math.abs(w.at[1]-z)<1){
      const b=w.body??=Object.assign([0,0,.2],{person:true})
      b[0]=w.at[0];b[1]=w.at[1];out.push(b)
    }
    return out
  }
  return {update,near:around,honk(){honked=clock},
    all:()=>list,play,
    // How busy it is here, 0 to 1.
    busy:(x,z)=>Math.min(1,list.reduce((n,w)=>n+(w.live?Math.max(0,1-Math.hypot(w.pos[0]-x,w.pos[1]-z)/26):0),0)/7)}
}
