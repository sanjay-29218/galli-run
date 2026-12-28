import * as T from 'three'
import {receiveCityShadows} from './sunlight.js'

// Where the body meets each bike, in metres: hip joint, wrists, ankles (or the
// pedals), and how far the back leans, in radians.
const SEATS={
  cycle:{hip:[1.03,-.29],hand:[.27,1.15,.2],lean:.3,steer:'handlebar'},
  scooter:{hip:[.87,-.27],hand:[.27,1.13,.13],foot:[.13,.4,.13],lean:.1,steer:'fork'},
  cargo:{hip:[.88,-.2],hand:[.27,1.13,.13],foot:[.13,.4,.15],lean:.08,steer:'fork'},
  moto:{hip:[.902,-.302],hand:[.289,.923,.324],foot:[.19,.43,-.3],lean:.8,steer:'fork'}
}
const REARWHEEL={cycle:-.46,scooter:-.64,cargo:-.64,moto:-.7}
const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0)

// Simulation hands the vehicle over immediately. Keep the rendered body
// beside it while the rider reaches, steps through and settles on the seat.
export function transfer(){
  let x,z,y,previous,state
  return (p,h,heading,ride,dt)=>{
    const dx=p[0]-x,dz=p[1]-z,d=Math.hypot(dx,dz)
    if(d>2.3)state=null
    if(previous?.kind!==ride?.kind){
      state=null
      if((!previous||!ride)&&d>.08&&d<=2.3){
        const r=ride||previous,a=r.heading,k=ride?1:-1
        if((SEATS[r.kind]||r.kind==='taxi')&&Math.abs(r.v)<1.8)
          state={r,out:!ride,t:ride?0:1,at:[x,y,z],x:k*(dx*Math.cos(a)+dz*Math.sin(a)),z:k*(dz*Math.cos(a)-dx*Math.sin(a))}
      }
    }
    previous=ride;x=p[0];z=p[1];y=h
    if(state){
      state.t+=dt*(state.out?-1:1)*(state.r.kind==='taxi'?2.18:1.52)
      if(state.t<=0||state.t>=1||Math.abs(state.r.v)>2.5)state=null
    }
    return state
  }
}

// The bike being ridden, and the pose of the body on it. `model` is the hero.
export function rider(root,model,models,uniforms,fitting){
  const tilt=new T.Group();root.add(tilt);tilt.add(model)
  const bone=n=>model.getObjectByName('Bip01_'+n)
  const pelvis=bone('Pelvis'),rest=pelvis.position.y
  const spine=['Spine','Spine1','Spine2'].map(bone),neck=bone('Neck'),head=bone('Head')
  const limbs=['L','R'].map((s,i)=>({side:i?-1:1,arm:[bone(s+'_UpperArm'),bone(s+'_Forearm'),bone(s+'_Hand')],leg:[bone(s+'_Thigh'),bone(s+'_Calf'),bone(s+'_Foot')]}))
  const grip=[]
  model.traverse(o=>{
    if(o.isBone&&/Finger[1-4]/.test(o.name))grip.push(o)
  })
  const bikes={}
  function ensureBike(name){
    if(bikes[name]||fitting||!models?.[name])return bikes[name]
    const scene=models[name].scene.clone(true),parts={}
    scene.traverse(o=>{
      if(o.isMesh){o.material=receiveCityShadows(o.material.clone(),uniforms);o.frustumCulled=false}
      if(['fork','handlebar','wheel_F','wheel_R','cranks','pedal_L','pedal_R','kickstand'].includes(o.name))parts[o.name]={o,rest:o.quaternion.clone()}
    })
    if(parts.kickstand)parts.kickstand.o.visible=false
    scene.visible=false;scene.matrixWorldAutoUpdate=false;tilt.add(scene);return bikes[name]={scene,parts}
  }
  function warmBikes(){for(const name of Object.keys(SEATS))ensureBike(name)}
  warmBikes()
  const q=new T.Quaternion(),pq=new T.Quaternion(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  const to=new T.Vector3(),d=new T.Vector3(),side=new T.Vector3(),mid=new T.Vector3()
  // Turn a bone by a world-space rotation.
  function turn(bone,world){
    bone.parent.getWorldQuaternion(pq)
    bone.quaternion.premultiply(q.copy(pq).invert().multiply(world).multiply(pq)).normalize()
    bone.updateMatrixWorld(true)
  }
  const swing=new T.Quaternion(),body=new T.Quaternion()
  // Two-bone reach: bend toward `pole` so the end lands on `target` (world space).
  function reach([upper,lower,end],target,pole){
    upper.getWorldPosition(a);lower.getWorldPosition(b);end.getWorldPosition(c)
    const l1=a.distanceTo(b),l2=b.distanceTo(c)
    d.subVectors(target,a);const len=Math.min(d.length(),(l1+l2)*.995);d.normalize()
    const x=(l1*l1-l2*l2+len*len)/(2*len),h=Math.sqrt(Math.max(0,l1*l1-x*x))
    side.copy(pole).addScaledVector(d,-pole.dot(d)).normalize()
    mid.copy(a).addScaledVector(d,x).addScaledVector(side,h)
    turn(upper,swing.setFromUnitVectors(b.sub(a).normalize(),side.subVectors(mid,a).normalize()))
    lower.getWorldPosition(b);end.getWorldPosition(c)
    to.copy(a).addScaledVector(d,len)
    turn(lower,swing.setFromUnitVectors(c.sub(b).normalize(),to.sub(b).normalize()))
  }
  const lean=(bone,angle)=>turn(bone,swing.setFromAxisAngle(side.copy(X).applyQuaternion(body),angle))
  const point=new T.Vector3(),pole=new T.Vector3(),foot=new T.Quaternion(),want=new T.Quaternion()
  let shown=null,crank=0,flat=null,lastSpeed=0,impact=0
  const pose=(r,dt,move)=>{
    const visible=move?.out?null:r?.kind
    if(visible)ensureBike(visible)
    if(shown!==visible){
      for(const [k,v] of Object.entries(bikes)){v.scene.visible=v.scene.matrixWorldAutoUpdate=k===visible}
      lastSpeed=impact=0
      shown=visible
    }
    if(!r){tilt.position.set(0,0,0);tilt.rotation.set(0,0,0);model.position.set(0,0,0);return}
    const t=move?.t??1,through=T.MathUtils.smoothstep(t,.1,.9)
    const handle=T.MathUtils.smoothstep(t,.04,.61)
    // Close the four fingers around each grip in local Biped axes.
    for(const joint of grip)joint.rotateZ(handle*(/Finger[1-4]$/.test(joint.name)?.44:.67))
    const seat=fitting??SEATS[r.kind],parts=bikes[r.kind]?.parts,zr=REARWHEEL[r.kind]??0
    // Lean from the tyres, lift from the back wheel.
    const slope=r.slope??0
    tilt.rotation.set(-slope-r.lift,0,r.lean,'YXZ')
    tilt.position.set(0,0,zr).applyAxisAngle(X,-slope).sub(point.set(0,0,zr).applyEuler(tilt.rotation))
    const spin=r.roll/.32
    if(parts)for(const n of ['wheel_F','wheel_R'])parts[n].o.quaternion.copy(parts[n].rest).multiply(swing.setFromAxisAngle(X,n==='wheel_F'&&r.lift>.12?spin*.6:spin))
    const bar=-r.steer*Math.max(.1,.62-Math.abs(r.v)*.045)
    if(parts)parts[seat.steer].o.quaternion.copy(parts[seat.steer].rest).multiply(swing.setFromAxisAngle(Y,bar))
    if(parts?.cranks){
      if(r.throttle>0||Math.abs(r.v)<.2)crank+=r.v*dt/.95
      parts.cranks.o.quaternion.copy(parts.cranks.rest).multiply(swing.setFromAxisAngle(X,crank))
      for(const n of ['pedal_L','pedal_R'])parts[n].o.quaternion.copy(parts[n].rest).multiply(swing.setFromAxisAngle(X,-crank))
    }
    const bump=Math.min(.012,Math.abs(r.v)*.0009)*Math.sin(r.roll*5.3)
    // At a light, slide off the tall bicycle saddle to put a sole down.
    const stop=fitting?0:1-T.MathUtils.smoothstep(Math.abs(r.v),0,1.35)
    const footDown=r.kind==='cycle'?stop:0
    model.position.set(0,seat.hip[0]-rest+bump-.137*footDown,seat.hip[1]+.182*footDown)
    if(move){
      model.position.lerp(to.set(move.x,0,move.z),1-through)
      model.position.y+=.045*Math.sin(through*Math.PI)
    }
    root.updateMatrixWorld(true);tilt.getWorldQuaternion(body)
    // Remember how the feet lie flat on the ground, relative to the body.
    flat??=limbs.map(l=>l.leg[2].getWorldQuaternion(new T.Quaternion()).premultiply(body.clone().invert()))
    // A sudden collision loads the bars, then the shoulders rebound.
    const loss=lastSpeed-Math.abs(r.v)
    if(!fitting&&loss>Math.max(2.6,dt*19))impact=Math.min(1,loss/7)
    lastSpeed=Math.abs(r.v)
    impact*=Math.exp(-dt*5)
    const jolt=.32*impact
    const crouch=handle*(seat.lean+jolt+(fitting?0:(r.kind==='moto'?Math.min(.12,Math.abs(r.v)*.005):r.kind==='cycle'?r.throttle*.12:0)))
    lean(pelvis,crouch*.4);for(const s of spine)lean(s,crouch*.2)
    lean(neck,-crouch*.42);lean(head,-crouch*.36+jolt*.82)
    limbs.forEach((l,i)=>{
      if(seat.foot)point.set(seat.foot[0]*l.side,seat.foot[1],seat.foot[2])
      else{
        // Ankle above the ball of the foot, which rests on the turning pedal.
        const p=crank+(i?Math.PI:0)
        point.set(.125*l.side,.28+.17*Math.sin(p)+.14,-.17*Math.cos(p)-.1)
      }
      // At a stop, put a foot down.
      if(i&&r.kind!=='scooter'&&r.kind!=='cargo')point.lerp(to.set(-.272,.105,model.position.z+.038),stop)
      if(move){
        const swing=l.side*move.x<0
        const leg=T.MathUtils.smoothstep(t,swing?.2:.38,swing?.86:.97)
        point.lerp(to.set(move.x+l.side*.12,.105,move.z),1-leg)
        const lift=Math.sin(leg*Math.PI)
        point.y+=lift*(swing?(r.kind==='moto'?.78:.55):.105)
        point.z+=lift*(swing&&r.kind==='moto'?-.59:.074)
      }
      tilt.localToWorld(point)
      reach(l.leg,point,pole.set(l.side*(seat.knee??(r.kind==='moto'?.5:.16)),.35,1).applyQuaternion(body))
      l.leg[2].parent.getWorldQuaternion(pq)
      l.leg[2].quaternion.copy(pq.invert().multiply(want.copy(body).multiply(foot.copy(flat[i])))).normalize()
      // Hands follow the bars as they turn about the steering head.
      point.set(seat.hand[0]*l.side,seat.hand[1],seat.hand[2])
      if(parts){
        const o=parts[seat.steer].o.position
        point.x-=o.x;point.z-=o.z;point.applyAxisAngle(Y,bar);point.x+=o.x;point.z+=o.z
      }
      tilt.localToWorld(point)
      if(move)point.lerp(l.arm[2].getWorldPosition(to),1-handle)
      reach(l.arm,point,pole.set(l.side*(seat.elbow??.8),-.7,-.35).applyQuaternion(body))
    })
  }
  pose.warmBikes=warmBikes
  return pose
}
