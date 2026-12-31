import {bikeFooting} from './vehicle-bounds.js'
import {three} from './three-kit.js'
import {handling} from './handling.js'
import * as T from 'three'
import {BIKES} from './ride.js'
import {receiveCityShadows} from './sunlight.js'
import {rise,projectTerrain,terrainVertex,terrainUniforms} from './terrain.js'
import {gunzipSync} from 'fflate'
import {Q} from './quality.js'
import {hash} from './streets-mesh.js'
import {spotHash} from './night.js'
import {lampLook} from './streets-furniture.js'

// Aircraft and driver interiors arrive together, after Play. Pass only the
// renderer classes used in this module to keep the opening tree-shakeable.
let lampsFor
export async function loadCabin(small,context){
  async function bytes(id){
    const data=await globalThis.galliBlob(id)
    if(!data&&/^(instruments|cars-cabins)$/.test(id))return null
    if(globalThis.galliInflate)return new Uint8Array(await globalThis.galliInflate(data))
    if(!window.DecompressionStream)return gunzipSync(data)
    return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
  }
  const url=URL.createObjectURL(new Blob([await bytes('cabin')],{type:'text/javascript'}))
  try{
    const {aircraftKit,cockpits,fleetView,bikeLamps,bikeShed,handling:motion,cityLights,damage}=await import(url)
    Object.assign(handling,motion)
    lampsFor=bikeLamps
    const createAircraft=aircraftKit(three,projectTerrain,rise,receiveCityShadows)
    return {damage:hosts=>damage(three,{receive:receiveCityShadows,terrainVertex,terrainUniforms,...hosts}),cityLights:cityLights({...three,Points:T.Points,Vector2:T.Vector2},{Q,rise,hash,spotHash,lampLook}),createAircraft,fleetView,bikes:small?null:bikeShed(three,{receive:receiveCityShadows,lit:context.lit,sky:context.sky}),cockpit:await cockpits(three,receiveCityShadows,rise,projectTerrain,small?null:await bytes('instruments'),{...context,bytes})}
  }finally{URL.revokeObjectURL(url)}
}

// Where the body meets each bike, in metres: hip joint, wrists, ankles (or the
// pedals), and how far the back leans, in radians.
const SEATS={
  rickshaw:{hip:[1.03,-.29],hand:[.29,1.14,.23],lean:.31,steer:'handlebar'},
  cycle:{hip:[1.03,-.29],hand:[.27,1.15,.2],lean:.3,steer:'handlebar'},
  scooter:{hip:[.87,-.27],hand:[.27,1.13,.13],foot:[.13,.4,.13],lean:.1,steer:'fork'},
  cargo:{hip:[.88,-.2],hand:[.27,1.13,.13],foot:[.13,.4,.15],lean:.08,steer:'fork'},
  moto:{hip:[.902,-.302],hand:[.289,.923,.324],foot:[.19,.43,-.3],lean:.8,steer:'fork'}
}
const REARWHEEL={cycle:-.46,scooter:-.64,cargo:-.64,moto:-.7}
for(const [name,bike] of Object.entries(BIKES))if(bike.family){
  SEATS[name]=bike.pose==='upright'?{hip:[.9+bike.saddle,-.31],hand:[.3,1.022+bike.saddle,.17],foot:[.19,.395+bike.saddle*.6,-.06],lean:.24,steer:'fork'}:SEATS[bike.family]
  REARWHEEL[name]=REARWHEEL[bike.family]
}
// The left grip of each kind, inner end then outer end, measured on its model.
const GRIPS={
  cycle:[.21,1.1,.262,.31,1.1,.225],scooter:[.21,1.089,.195,.335,1.081,.155],cargo:[.21,1.089,.197,.34,1.079,.148],moto:[.19,.86,.46,.31,.838,.405],
  electric:[.205,1.13,.163,.34,1.13,.11],chari:[.2383,1.1071,.157,.3487,1.1109,.11],maiti:[.2383,1.1071,.157,.3487,1.1109,.11],
  baagh:[.232,.934,.318,.35,.916,.274],gorkha:[.258,1.0255,.2185,.378,1.0117,.1534],sathi:[.258,1.0265,.2125,.378,1.0117,.1534],
  danfe:[.258,1.1265,.2155,.378,1.1135,.1565],himal:[.258,1.0665,.2155,.378,1.0535,.1565],naag:[.257,1.039,.226,.377,1.023,.168],yak:[.257,1.039,.226,.377,1.023,.168]
}
for(const kind of ['classic','commuter','cruiser','dirt'])GRIPS[kind]=[.205,.923,.357,.34,.923,.31]
for(const kind of ['mountain','roadster','vendor'])GRIPS[kind]=[.205,1.15,.233,.34,1.15,.18]
for(const kind in SEATS)SEATS[kind]={...SEATS[kind],grip:GRIPS[kind]}
// Hand guards leave no room for fingers over the lever.
SEATS.danfe.guard=SEATS.himal.guard=true
// The sport bike's bars lie low and far ahead.
SEATS.moto.hip=[.902,-.262]
// How far each finger joint bends round the rubber: root, middle, tip. The first
// two fingers lie over the lever, the others close.
const CLOSED=[1.02,1.2,.84],LEVER=[.38,.80,.66]
const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1)

// Simulation hands the vehicle over immediately. Keep the rendered body
// beside it while the rider reaches, steps through and settles on the seat.
export function transfer(){
  let x,z,y,previous,state
  return (p,h,heading,ride,dt)=>{
    const dx=p[0]-x,dz=p[1]-z,d=Math.hypot(dx,dz)
    if(d>2.3)state=null
    if(previous?.kind!==ride?.kind){
      state=null
      if(!ride?.fleet&&(!previous||!ride)&&d>.08&&d<=2.3){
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

// The model under the rider can be a family substitute, and even the two
// tyres on one bike need not have the same radius. Read both axle heights
// once, in the unsteered frame, before placing the bike under the rider.
export function wheelRig(scene,parts){
  for(const wheel of [parts.wheel_F,parts.wheel_R]){
    const axle=wheel.o.position.clone()
    for(let p=wheel.o.parent;p&&p!==scene;p=p.parent)axle.multiply(p.scale).applyQuaternion(p.quaternion).add(p.position)
    wheel.radius=axle.y
    wheel.z=axle.z
  }
}
export function rollWheels(parts,r,swing){
  const {wheel_F:f,wheel_R:b}=parts
  f.o.quaternion.copy(f.rest).multiply(swing.setFromAxisAngle(X,r.roll/f.radius))
  b.o.quaternion.copy(b.rest).multiply(swing.setFromAxisAngle(X,(r.roll+(r.rearSpin||0))/b.radius))
}

// Grip positions are in bike space. The steering joint rotates about its
// own (often raked) Y axis. Traffic stand-ins only steer the wheel.
export function steerGrips(fork,angle,turn){
  if(!fork)return turn.identity()
  turn.setFromAxisAngle(Y,angle)
  fork.o.quaternion.copy(fork.rest).multiply(turn)
  return turn.copy(fork.rest).invert().premultiply(fork.o.quaternion)
}

// The bike being ridden, and the pose of the body on it. `model` is the hero.
export function rider(root,model,models,uniforms,fitting){
  const tilt=new T.Group();root.add(tilt);tilt.add(model)
  const bone=n=>model.getObjectByName('Bip01_'+n)
  const pelvis=bone('Pelvis'),rest=pelvis.position.y
  const spine=['Spine','Spine1','Spine2'].map(bone),neck=bone('Neck'),head=bone('Head')
  const limbs=['L','R'].map((s,i)=>({side:i?-1:1,arm:[bone(s+'_UpperArm'),bone(s+'_Forearm'),bone(s+'_Hand')],leg:[bone(s+'_Thigh'),bone(s+'_Calf'),bone(s+'_Foot')]}))
  const fingers=[]
  model.traverse(o=>{
    const [,n,joint]=o.isBone&&/Finger([1-4])(\d?)$/.exec(o.name)||[]
    if(n)fingers.push({o,held:(n<3?LEVER:CLOSED)[+joint||0],fist:CLOSED[+joint||0],loose:joint?.67:.44})
  })
  for(const l of limbs){
    const [,,hand]=l.arm
    l.thumb=bone((l.side>0?'L':'R')+'_Finger0');l.knuckle=bone((l.side>0?'L':'R')+'_Finger2')
    l.palm=l.knuckle.position.length()
    l.roll=hand.position.clone().normalize();l.bind=hand.quaternion.clone().invert()
  }
  const bikes={}
  let lamps
  function ensureBike(name){
    if(bikes[name]||fitting||!models?.[name])return bikes[name]
    const scene=models[name].scene.clone(true),parts={},finish={value:0},gauge={value:0}
    lamps??=lampsFor?.(uniforms)
    const own=models[name].ridden?.({...lamps?.state,on:{value:1},finish,gauge})
    scene.traverse(o=>{
      if(o.isMesh){
        if(own)o.material=own
        else if(name!=='rickshaw'){o.material=receiveCityShadows(o.material.clone(),uniforms);lamps?.bind(o.material)}
        o.frustumCulled=false
      }
      if(['fork','handlebar','wheel_F','wheel_R','cranks','pedal_L','pedal_R','kickstand'].includes(o.name))parts[o.name]={o,rest:o.quaternion.clone()}
    })
    wheelRig(scene,parts)
    if(parts.kickstand)parts.kickstand.o.visible=false
    scene.visible=false;scene.matrixWorldAutoUpdate=false;tilt.add(scene);return bikes[name]={scene,parts,finish,gauge}
  }
  // Phones carry one light model per family, and a pack can come late or not at
  // all: until a kind has its own model, its family's stands in, saddle included.
  const drawnAs=kind=>!kind||models?.[kind]?kind:BIKES[kind]?.family??kind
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
  const swing=new T.Quaternion(),body=new T.Quaternion(),gripTurn=new T.Quaternion()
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
  const across=new T.Vector3(),along=new T.Vector3(),palm=new T.Vector3(),basis=new T.Matrix4()
  const point=new T.Vector3(),pole=new T.Vector3(),foot=new T.Quaternion(),want=new T.Quaternion()
  let shown=null,crank=0,flat=null,lastSpeed=0,impact=0
  const pose=(r,dt,move)=>{
    const visible=/*city*/r?.seat||/*end*/move?.out||r?.fleet&&!models?.[r.kind]?.ridden?null:drawnAs(r?.kind)
    if(visible){
      ensureBike(visible);lamps?.update(r)
      if(bikes[visible])bikes[visible].gauge.value=Math.abs(r.v)*3.6
      if(bikes[visible]&&r.fleet)bikes[visible].finish.value=(Math.imul(r.fleet.colour|0,-1640531527)>>>13)%6
    }
    if(shown!==visible){
      for(const [k,v] of Object.entries(bikes)){v.scene.visible=v.scene.matrixWorldAutoUpdate=k===visible}
      lastSpeed=impact=0
      shown=visible
    }
    if(!r){tilt.position.set(0,0,0);tilt.rotation.set(0,0,0);model.position.set(0,0,0);return}
    const t=move?.t??1,through=T.MathUtils.smoothstep(t,.1,.9)
    const handle=T.MathUtils.smoothstep(t,.04,.61)
    const seat=/*city*/r.seat??/*end*/fitting??SEATS[drawnAs(r.kind)],parts=bikes[drawnAs(r.kind)]?.parts,zr=parts?.wheel_R.z??REARWHEEL[r.kind]??0
    // Close the four fingers around each grip in local Biped axes.
    for(const {o,held,fist,loose} of fingers)seat.grip?o.quaternion.slerp(swing.setFromAxisAngle(Z,seat.guard?fist:held),handle):o.rotateZ(handle*loose)
    // Lean from the tyres, lift from the back wheel.
    let slope=r.slope??0
    const ground=root.userData.tyreLevel
    if(parts&&ground&&!move&&!fitting){
      const line=bikeFooting(ground,root.position.x,root.position.z,Math.sin(r.heading),-Math.cos(r.heading),parts.wheel_F.z,zr)
      root.position.y=line[0];slope=line[1]
    }
    tilt.rotation.set(-slope-r.lift,0,r.lean,'YXZ')
    tilt.position.set(0,0,zr).applyAxisAngle(X,-slope).sub(point.set(0,0,zr).applyEuler(tilt.rotation))
    if(parts)rollWheels(parts,r,swing)
    const bar=-r.steer*Math.max(.1,.62-Math.abs(r.v)*.045)-(r.wobble||0)
    const fork=visible&&parts?.[seat.steer]
    steerGrips(fork,bar,gripTurn)
    // A taken bicycle uses the traffic mesh. Its crank is driven in the
    // vertex shader even on the first ride, before a parked mesh exists.
    if(r.fleet)crank=r.roll/.95
    if(parts?.cranks){
      if(!r.fleet&&(r.throttle>0||Math.abs(r.v)<.2))crank+=r.v*dt/.95
      parts.cranks.o.quaternion.copy(parts.cranks.rest).multiply(swing.setFromAxisAngle(X,crank))
      for(const n of ['pedal_L','pedal_R'])parts[n].o.quaternion.copy(parts[n].rest).multiply(swing.setFromAxisAngle(X,-crank))
    }
    const bump=Math.min(.012,Math.abs(r.v)*.0009)*Math.sin(r.roll*5.3)
    // At a light, slide off the tall bicycle saddle to put a sole down.
    const stop=/*city*/r.seat||/*end*/fitting?0:1-T.MathUtils.smoothstep(Math.abs(r.v),0,1.35)
    const footDown=(r.family??r.kind)==='cycle'?stop:0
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
    // In his own view he sits up a little, or his shoulders would fill the picture.
    const crouch=handle*((pose.inside?Math.min(.5,seat.lean):seat.lean)+jolt+(fitting?0:((r.family??r.kind)==='moto'?Math.min(.12,Math.abs(r.v)*.005):(r.family??r.kind)==='cycle'?r.throttle*.12:0)))
    lean(pelvis,crouch*.4);for(const s of spine)lean(s,crouch*.2)
    lean(neck,-crouch*.42);lean(head,-crouch*.36+jolt*.82)
/*city*/    if(seat.twist){
      const axis=side.copy(Y).applyQuaternion(body)
      turn(spine[0],swing.setFromAxisAngle(axis,seat.twist))
      turn(neck,swing.setFromAxisAngle(axis,-seat.twist*.82))
    }
/*end*/    limbs.forEach((l,i)=>{
/*city*/      if(seat.feet)point.fromArray(seat.feet[i])
      else /*end*/      if(seat.foot)point.set(seat.foot[0]*l.side,seat.foot[1],seat.foot[2])
      else{
        // Ankle above the ball of the foot, which rests on the turning pedal.
        const p=crank+(i?Math.PI:0)
        point.set(.125*l.side,.28+.17*Math.sin(p)+.14,-.17*Math.cos(p)-.1)
      }
      // At a stop, put a foot down.
      if(i&&r.kind!=='rickshaw')point.lerp(to.set(-.272,.105,model.position.z+.038),stop)
      if(move){
        const swing=l.side*move.x<0
        const leg=T.MathUtils.smoothstep(t,swing?.2:.38,swing?.86:.97)
        point.lerp(to.set(move.x+l.side*.12,.105,move.z),1-leg)
        const lift=Math.sin(leg*Math.PI)
        point.y+=lift*(swing?((r.family??r.kind)==='moto'?.78:.55):.105)
        point.z+=lift*(swing&&(r.family??r.kind)==='moto'?-.59:.074)
      }
      tilt.localToWorld(point)
      reach(l.leg,point,pole.set(l.side*(seat.knee??((r.family??r.kind)==='moto'?.5:.16)),.35,1).applyQuaternion(body))
      l.leg[2].parent.getWorldQuaternion(pq)
      l.leg[2].quaternion.copy(pq.invert().multiply(want.copy(body).multiply(foot.copy(flat[i])))).normalize()
      // Hands follow the bars as they turn about the steering head.
      if(seat.grip){
        // The palm lies on the rubber, knuckles ahead; the wrist follows from that.
        const [x,y,z,u,v,w]=/*city*/seat.hands?.[i]??/*end*/seat.grip
/*city*/        if(seat.hands)across.set(u,v,w)
        else /*end*/        across.set(u-x,(v-y)*l.side,(w-z)*l.side).normalize().applyQuaternion(gripTurn)
        along.set(0,-.17,1).applyQuaternion(gripTurn);along.addScaledVector(across,-along.dot(across)).normalize()
        palm.crossVectors(across,along)
/*city*/        if(seat.hands)point.set(x,y,z)
        else /*end*/        point.set((x+u)/2*l.side,(y+v)/2,(z+w)/2)
      }else point.set(seat.hand[0]*l.side,seat.hand[1],seat.hand[2])
      if(fork){
        const pivot=fork.o.position
        point.sub(pivot).applyQuaternion(gripTurn).add(pivot)
      }
      if(seat.grip)point.addScaledVector(palm,-.035).addScaledVector(along,-.8*l.palm)
      tilt.localToWorld(point)
      if(move)point.lerp(l.arm[2].getWorldPosition(to),1-handle)
      reach(l.arm,point,pole.set(l.side*(seat.elbow??.8),-.7,-.35).applyQuaternion(body))
      if(!seat.grip)return
      const [,forearm,hand]=l.arm
      want.setFromRotationMatrix(basis.makeBasis(along,palm,across)).premultiply(body)
      hand.quaternion.slerp(forearm.getWorldQuaternion(pq).invert().multiply(want),handle)
      // The forearm takes half of the roll, or the cuff would wring.
      q.copy(hand.quaternion).multiply(l.bind)
      const half=Math.atan(l.roll.dot(q)/(Math.abs(q.w)<1e-5?1e-5:q.w))
      forearm.quaternion.multiply(q.setFromAxisAngle(l.roll,half));hand.quaternion.premultiply(q.invert())
      l.thumb.quaternion.slerp(q.setFromAxisAngle(Y,l.side*.98),handle)
      forearm.updateMatrixWorld(true)
    })
  }
  pose.machine=()=>bikes[shown]?.scene
  pose.warmBikes=warmBikes
  // The close-up bikes serve the rider's own view too, without his head.
  pose.inside=false
  pose.close=r=>!!models?.[r?.kind]?.ridden
  pose.eye=(r,v,still)=>{
    const {hip,lean}=SEATS[drawnAs(r.kind)],low=lean>.5
    const seat=still?tilt.parent:tilt
    seat.localToWorld(v.set(0,hip[0]+(low?.57:.68),low?-.05:-.24))
    // The rig stands at height zero; the shaders lift every point by the land below it.
    v.y+=rise(v.x,v.z)
    // How much further down he looks, so that both grips stay in the picture.
    return low?.16:.08
  }
  return pose
}
