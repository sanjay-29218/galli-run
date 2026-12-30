import * as T from 'three'
import {wallAt,brushWheel} from './life-wheels.js'

// All targets are in metres in the actor's skeleton space (+Z forward).
// The crowd's detached skeletons already live in that space.
const vec=()=>new T.Vector3(),quaternion=()=>new T.Quaternion()
const clamp=T.MathUtils.clamp,smooth=T.MathUtils.smoothstep
const pulse=(t,start,end,ramp=.65)=>smooth(t,start,start+ramp)*(1-smooth(t,end-ramp,end))
const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0)
export function limbs(bone,body){
  const a=vec(),b=vec(),c=vec(),pole=vec(),d=vec(),mid=vec(),temp=vec(),parent=quaternion(),q=quaternion(),look=quaternion()
  function turn(joint,rotation,weight=1){
    joint.parent.getWorldQuaternion(parent)
    q.copy(parent).invert().multiply(rotation).multiply(parent).multiply(joint.quaternion)
    joint.quaternion.slerp(q,weight).normalize()
  }
  function limb(side,names,arm){
    const [upper,lower,end]=names.map(n=>bone(side+'_'+n))
    const finger=arm&&bone(side+'_Finger2'),sign=side==='L'?1:-1
    const foot=!arm&&!body&&end.getWorldQuaternion(quaternion())
    const u=lower.position.length(),v=end.position.length()
    const reach=(target,weight,open=.49,forward=-.34,up=arm?-1:.25)=>{
      if(!weight)return
      // The tip refreshes its entire parent chain, including both joints.
      end.getWorldPosition(c)
      a.setFromMatrixPosition(upper.matrixWorld);b.setFromMatrixPosition(lower.matrixWorld)
      d.subVectors(target,a)
      const len=clamp(d.length(),Math.abs(u-v)+.015,u+v-.0008),along=(u*u-v*v+len*len)/(2*len)
      d.normalize()
      pole.set(sign*open,up,arm?forward:1)
      if(body)pole.transformDirection(body.matrixWorld)
      pole.addScaledVector(d,-pole.dot(d)).normalize()
      mid.copy(a).addScaledVector(d,along).addScaledVector(pole,Math.sqrt(Math.max(0,u*u-along*along)))
      turn(upper,look.setFromUnitVectors(b.sub(a).normalize(),temp.subVectors(mid,a).normalize()),weight)
      end.getWorldPosition(c);b.setFromMatrixPosition(lower.matrixWorld)
      turn(lower,look.setFromUnitVectors(c.sub(b).normalize(),temp.copy(a).addScaledVector(d,len).sub(b).normalize()),weight)
      if(foot){
        lower.getWorldQuaternion(parent)
        end.quaternion.slerp(parent.invert().multiply(foot),weight)
      }
    }
    function aim(point,weight){
      finger.getWorldPosition(b);a.setFromMatrixPosition(end.matrixWorld)
      turn(end,look.setFromUnitVectors(b.sub(a).normalize(),temp.subVectors(point,a).normalize()),weight)
    }
    const fingers=[]
    if(arm)end.traverse(j=>{if(/_Finger[1-4]/.test(j.name))fingers.push(j)})
    return {reach,aim,end,upper,lower,sign,fingers}
  }
  const arm=s=>limb(s,['UpperArm','Forearm','Hand'],true)
  const leg=s=>limb(s,['Thigh','Calf','Foot'],false)
  return {left:arm('L'),right:arm('R'),legs:[leg('L'),leg('R')],turn}
}

export function gestures(rig,female){
  const bone=k=>rig.getObjectByName('Bip01_'+k)
  const pelvis=bone('Pelvis'),head=bone('Head'),neck=bone('Neck'),spine=bone('Spine2'),back=bone('Spine1')
  const {left,right,legs,turn}=limbs(bone),target=vec(),aim=vec(),q=quaternion()
  const social=expressivePose(null,bone,female,{left,right,legs,turn})
  const joints=[left.thumb,right.thumb,left.collar,right.collar,pelvis,head,neck,spine,back,...[left,right,...legs].flatMap(l=>[l.upper,l.lower,l.end,...l.fingers])]
  const saved=joints.map(quaternion)
  const hip=vec(),h=female?-.062:0
  const knuckle=bone('R_Finger21')
  let active=false
  function restore(){
    if(!active)return
    for(let i=0;i<joints.length;i++)joints[i].quaternion.copy(saved[i])
    pelvis.position.copy(hip);active=false
  }
  // Keep wrists behind the contact so the fingers actually meet the prop.
  function grip(l,x,y,z,dx,dy,dz,w=1,open){
    aim.set(x,y,z)
    l.reach(target.set(x-dx,y-dy,z-dz),w,open)
    l.aim(aim,w)
  }
  function apply(w,task,t,kit){
    if(!task)return
    for(let i=0;i<joints.length;i++)saved[i].copy(joints[i].quaternion)
    hip.copy(pelvis.position);active=true
    const a=Math.sin(2.1*t),b=Math.sin(1.36*t+.52),beat=Math.sin(t*4.3)
    const seat=w.job?.seat?(w.job.stool||w.job.bench?w.job.seat:w.job.seat/w.root.scale.y):0,sit=seat?pelvis.position.y-(seat+.105):0
    const y=1.16+h-sit
    if(seat){
      pelvis.position.set(.009*b,seat+.105,0)
      for(const l of legs)l.reach(target.set(l.sign*.13,.105,.407+l.sign*.038),1,.2)
      turn(back,q.setFromAxisAngle(X,.14+.036*b))
      turn(spine,q.setFromAxisAngle(X,.067+.026*a))
      turn(head,q.setFromAxisAngle(X,-.14))
      if(!['read','sort'].includes(task))grip(left,.147,seat+.192,.344,0,-.027,.078)
      if(task==='listen')grip(right,-.147,seat+.143,.35,0,-.04,.078)
      if(w.job.stool)kit('stool',0,0,0)
      if(w.job.bench)kit('bench',0,0,0)
    }
/*city*/    if(globalThis.POKHARA&&w.job?.vest)kit('vest',0,y+.03,.01)
/*end*/    if(task==='point'||task==='selfie')task={name:task,t,weight:pulse(t%7,.2,5.6)}
    // A specialised action can use the same joint solver and restoration
    // as an ordinary gesture, including on a skipped crowd frame.
    if(typeof task==='function')return task({left,right,legs,turn,back,head,pelvis,grip,target,q,X,Y},t,w)
    if(typeof task==='object'){social(task,sit,kit);return}
    const glance=.12*Math.sin(t*.93)+.05*a
    turn(neck,q.setFromAxisAngle(Y,glance))
    const curl=(l,r)=>{for(const j of l.fingers)j.rotateZ(r*(/\d\d$/.test(j.name)?1:.58))}
    switch(task){
      case 'pass':{
        const k=w.job.kick,backSwing=pulse(k,-.43,.02,.18),swing=pulse(k,-.12,.49,.13)
        legs[1].reach(target.set(-.095,.112+.19*backSwing+.16*swing,.49*swing-.39*backSwing),1,.1)
        turn(spine,q.setFromAxisAngle(X,.16-.12*swing))
        turn(head,q.setFromAxisAngle(X,.28+.1*backSwing))
        turn(left.upper,q.setFromAxisAngle(X,.36*swing-.2*backSwing))
        break
      }
      case 'read':{
        const z=.357+.014*b,p=y+.057+.017*a
        for(const l of [left,right])grip(l,l.sign*.212,p,z,-l.sign*.044,.029,.063)
        turn(head,q.setFromAxisAngle(X,.36+.044*b))
        turn(head,q.setFromAxisAngle(Y,.16*Math.sin(t*2)))
        kit('paper',0,p,z,-.37+.065*b)
        break
      }
      case 'tea':{
        const sip=pulse(t%8,1,5,1.17)
        turn(head,q.setFromAxisAngle(X,.06+.103*sip))
        turn(head,q.setFromAxisAngle(Y,-.12*sip))
        head.getWorldPosition(aim)
        const x=T.MathUtils.lerp(-.197,aim.x-.045,sip)
        const p=T.MathUtils.lerp(y+.004+.012*b,aim.y-.057,sip)
        const z=T.MathUtils.lerp(.32,aim.z+.159,sip)
        // Carry the handle from beneath. Keep the elbow beside the ribs
        // and the forearm aligned with the knuckles through the lift.
        right.reach(target.set(x-.087,p-.083,z-.014),1,.73,.42)
        right.aim(aim.set(x-.05,p,z),1)
        curl(right,.44);kit('tea',x,p,z,-sip*.32,0,-sip*.13);break
      }
      case 'phone':{
        head.getWorldPosition(aim)
        const x=aim.x-.095,p=aim.y+.028,z=aim.z+.063
        grip(right,x-.014,p,z,.04,.094,-.051,1,.48)
        turn(head,q.setFromAxisAngle(X,.09+.084*beat))
        curl(right,.22);kit('phone',x,p,z,.13,-1.57,.08);break
      }
      case 'photo':{
        const up=pulse(t%10,.2,8.9,1.21),p=y+.014+.404*up+.012*a,z=.356+.115*up
        for(const l of [left,right]){
          grip(l,l.sign*.083,p-.015,z,-l.sign*.014,.032,.058)
          curl(l,.41)
        }
        turn(head,q.setFromAxisAngle(X,.43-.48*up))
        kit('phone',0,p,z,-.33*(1-up)+.065*up,0,1.57);break
      }
      case 'rain':{
        const p=y+.127+.023*a
        grip(right,-.178,p,.253,.042,.014,.064)
        curl(right,.58);kit('umbrella',-.178,p,.253,-.19,.1,.206)
        break
      }
      case 'offer':{
        const p=y-.028+.019*b
        for(const l of [left,right])grip(l,l.sign*.113,p,.337,-l.sign*.054,.04,.067,1,.78)
        kit('plate',0,p+.023,.337,.031*a);break
      }
      case 'wheel':{
        const z=.229+.03*a,p=y+.025*beat
        grip(right,-.326,p,z,.026,.031,.067,1,.91)
        curl(right,.6);kit('wheel',-.326,p,z,.084*b,t*5.9,.16+.08*a)
        break
      }
      case 'touch':{
        const pass=pulse(t%4.5,.15,4.2)
        grip(right,-.76,1.13+.041*beat,.12+.14*a,-.076,.01,.021,pass,.47)
        if(pass>.7){
          if(w.root.matrixAutoUpdate)w.root.updateMatrix()
          knuckle.getWorldPosition(aim).applyMatrix4(w.root.matrix)
          brushWheel(aim.x,aim.y,aim.z)
        }
        turn(head,q.setFromAxisAngle(Y,-.47*pass));break
      }
      case 'sort':{
        const busy=w.reaction?1-pulse(w.reaction.t,0,w.reaction.end,.23):1
        const reach=(.5+.5*a)*busy
        turn(back,q.setFromAxisAngle(X,.24*busy+.52*reach))
        turn(head,q.setFromAxisAngle(X,.36*busy-.14*reach))
        grip(right,-.09+.15*b,y-.18-.245*reach,.32+.248*reach,.01,-.078,.035)
        grip(left,.23,y-.22,.43-.087*reach,-.035,-.041,.053)
        break
      }
      case 'call':case 'talk':{
        const call=task==='call',raise=pulse(t%6,.3,4.6,.67)
        const v=call?.27:.028
        grip(right,-.26-.138*b,y+v+.069*beat,.371+.056*a,-.036,.044,.054,raise,.96)
        turn(head,q.setFromAxisAngle(X,.081*a-.074*raise))
        turn(spine,q.setFromAxisAngle(Y,.081*b));break
      }
    }
  }
  return {restore,apply}
}

// The player has a parent transform, unlike the detached street skeletons.
export function strapGesture(model,bone){
  const {left}=limbs(bone,model),point=vec(),aim=vec(),palm=vec(),wrist=vec()
  return weight=>{
    if(weight<.001)return
    const h=bone('Spine2').getWorldPosition(point)
    model.worldToLocal(h)
    aim.copy(h).add(palm.set(.133,.102,.15))
    h.add(wrist.set(.155,.037,.216))
    left.reach(model.localToWorld(h),weight)
    left.aim(model.localToWorld(aim),weight)
    for(const j of left.fingers)j.rotateZ(.39*weight)
  }
}

export function pilgrim(model,bone){
  const {right}=limbs(bone,model),finger=bone('R_Finger21'),hand=vec(),tip=vec()
  let weight=0,extent=.72,height=1.14
  return (p,y,yaw,dt,walking)=>{
    const hit=walking&&wallAt(p[0],p[1],y,yaw)
    const k=1-Math.exp(-dt*12)
    weight+=((hit?1:0)-weight)*k
    if(weight<.01)return
    if(hit){
      extent+=((hit[0]-p[0])*Math.cos(yaw)+(hit[2]-p[1])*Math.sin(yaw)-extent)*k
      height+=(hit[1]-y-height)*k
    }
    right.reach(model.localToWorld(hand.set(-extent+.105,height-.015,.11)),weight,.52)
    right.aim(model.localToWorld(tip.set(-extent,height,.15)),weight)
    if(hit&&weight>.72){
      finger.getWorldPosition(tip)
      brushWheel(tip.x,tip.y,tip.z)
    }
  }
}

// Clear the ground with one knee leading and the trailing ankle tucked.
// The normal planted-foot solver takes the landing compression.
export function actions(model,bone){
  const {left,right,legs}=limbs(bone,model),point=vec(),handle=vec()
  let air=0,impact=0
  const body=bone('Spine2'),hip=bone('Pelvis'),neck=bone('Neck')
  const at=(x,y,z)=>model.localToWorld(point.set(x,y,z))
  function leap(airborne,dt){
    if(airborne)air+=dt
    else if(air>0){impact=air>.2?.25:0;air=0}
    if(!air&&!impact)return
    if(impact>0){
      impact=Math.max(0,impact-dt)
      const compression=Math.sin(Math.PI*impact/.25)
      hip.position.y-=.105*compression
      body.rotateZ(.15*compression)
      return
    }
    const rise=smooth(air,0,.22),weight=rise*(1-.73*smooth(air,.4,.63))
    body.rotateZ(.16*weight);neck.rotateZ(-.1*weight)
    legs[0].reach(at(.105,.415,.22),weight,.13)
    legs[1].reach(at(-.12,.275,-.32),weight,.11)
    right.reach(at(-.31,1.28,.435),weight,.81)
    left.reach(at(.51,1.09,-.23),weight,.92)
  }
  function door(move){
    const sign=Math.sign(move.x)||-1
    const d=smooth(move.t,.02,.65),duck=smooth(move.t,.47,.99)
    hip.position.y-=.175*duck
    body.rotateZ(.21*d);neck.rotateX(sign*.48*d)
    const arm=sign<0?left:right
    arm.reach(at(-sign*.455,.948,.07),d,.61)
    arm.aim(model.localToWorld(handle.set(-sign*.518,.945,.04)),d)
  }
  return {leap,door}
}

// Hand-local +X runs along the fingers, +Y points out of the palm.
// Set both axes explicitly so elbow swivel can't roll a greeting apart.
const SHOULDER=1.43
export function expressivePose(model,bone,female,rig=limbs(bone,model),choice){
  // The three wrist meshes have different pads and cuff thicknesses.
  const pad=choice==='heroDenim'?.056:female?.041:.043
  const inward=choice==='heroDenim'?.288:female?.221:.218
  const {left,right,legs,turn}=rig,arms=[left,right]
  const hip=bone('Pelvis'),back=bone('Spine1'),head=bone('Head'),neck=bone('Neck')
  const target=vec(),axis=vec(),along=vec(),normal=vec(),across=vec(),basis=new T.Matrix4()
  const root=quaternion(),q=quaternion(),inverse=quaternion(),flat=quaternion()
  // Every target is written for a shoulder at 1.43 m and scaled to this body,
  // so short adults and children do not reach over their own heads.
  const rest=left.upper.getWorldPosition(vec())
  if(model)model.worldToLocal(rest)
  const size=rest.y/SHOULDER,near=.4+.6*size
  let phone,weight,height,open=.85,forward=.16
  if(model){
    phone=new T.Mesh(new T.BoxGeometry(.076,.153,.012),new T.MeshStandardMaterial({color:0x243343}))
    const lens=new T.Mesh(new T.CylinderGeometry(.01,.01,.004,12),new T.MeshStandardMaterial({color:0x080912}))
    lens.rotation.x=Math.PI/2;lens.position.set(.021,.056,.007)
    // Its back lies on the palm, so it can never leave the hand.
    phone.position.set(.082,.031,.012);phone.rotation.x=Math.PI/2
    phone.userData.personal=lens.userData.personal=true
    phone.add(lens);phone.visible=false;right.end.add(phone)
  }
  const at=(x,y,z)=>{
    target.set(x,y,z)
    return model?target.applyMatrix4(model.matrixWorld):target
  }
  function tilt(j,x,y=0,z=0){
    axis.set(x,y,z)
    const angle=axis.length()
    if(angle)turn(j,q.setFromAxisAngle(axis.normalize().applyQuaternion(root),angle),weight)
  }
  function hand(l,x,y,z,dx,dy,dz,nx,ny,nz,curl=0,point=false){
    l.reach(at(x*near,y*size-height,z*near),weight,open,forward)
    along.set(dx,dy,dz).normalize()
    across.crossVectors(along,normal.set(nx,ny,nz)).normalize()
    normal.crossVectors(across,along)
    l.lower.getWorldQuaternion(inverse)
    q.setFromRotationMatrix(basis.makeBasis(along,normal,across))
    l.end.quaternion.slerp(inverse.invert().multiply(root).multiply(q),weight)
    // A real forearm rolls with the palm. Give it half of the twist, or the
    // whole turn lands on the cuff and the wrist comes through the sleeve.
    q.copy(l.end.quaternion).multiply(l.bind)
    const half=Math.atan(l.axis.dot(q)/(Math.abs(q.w)<1e-5?1e-5:q.w))
    l.lower.quaternion.multiply(q.setFromAxisAngle(l.axis,half))
    l.end.quaternion.premultiply(q.invert())
    for(const j of l.fingers){
      const bend=point&&j.name.includes('Finger1')?0:curl
      j.quaternion.slerp(flat.setFromAxisAngle(Z,!bend&&j.name.endsWith('Finger4')?-.115:bend*(/\d\d$/.test(j.name)?1:bend>1?.9:.77)),weight)
    }
    flat.setFromAxisAngle(Y,l.sign*(curl&&!point?.98:.58))
    if(!curl)flat.premultiply(q.setFromAxisAngle(Z,-.51))
    l.thumb.quaternion.slerp(flat,weight)
  }
  const Z=new T.Vector3(0,0,1)
  left.thumb=bone('L_Finger0');right.thumb=bone('R_Finger0')
  left.collar=bone('L_Clavicle');right.collar=bone('R_Clavicle')
  for(const l of arms){
    l.axis=l.end.position.clone().normalize();l.bind=l.end.quaternion.clone().invert()
  }
  const lift=(l,angle)=>tilt(l.collar,0,0,l.sign*angle)
  return (move,sit=0,kit)=>{
    if(phone)phone.visible=false
    if(!move||!move.weight)return
    const {name,t}=move
    weight=move.weight;height=sit;open=.85;forward=.16
    if(model)model.getWorldQuaternion(root)
    const a=Math.sin(7*t),b=Math.sin(14*t)
    if(move.turn)tilt(head,0,move.turn)
    switch(name){
      case 'namaste':case 'pray':case 'clap':{
        const prayer=name==='pray',clap=name==='clap'
        const bow=clap?0:prayer?1:pulse(t,.22,1.62,.56)
        tilt(back,(prayer?.24:.15)*bow+(clap?.03*b:0));tilt(head,.29*bow+(clap?.05*a:0))
        // Quick closing, a hard stop at the palms, about 2.6 claps a second.
        const gap=pad+(clap?.12*Math.abs(Math.sin(8.2*t))**.8:0)
        for(const l of arms)hand(l,l.sign*gap/near,1.225+.035*bow,.245+.06*bow,-l.sign*inward,1,clap?.42:.2,-l.sign,0,0)
        break
      }
      case 'wave':
        open=.42;forward=-.05;lift(right,-.1);tilt(head,0,-.06,-.07)
        hand(right,-.4+.055*b,1.53,.2,.44*b,1,.1,0,0,1);break
      case 'thumb':
        open=.4;tilt(head,.07*pulse(t,.35,1.1,.3))
        hand(right,-.23,1.27+.022*a,.35,.1,.08,1,1,0,0,1.7);break
      case 'laugh':
        for(const l of arms)lift(l,.07+.045*b)
        tilt(back,.1+.055*b);tilt(head,-.24+.07*b)
        hand(right,-.13,1.06+.012*b,.2,1,.14,.05,0,0,-1,.16)
        hand(left,.14,1.17+.012*b,.205,-1,.02,.05,0,0,-1,.16);break
      case 'shrug':{
        const up=pulse(t,.1,1.55,.4)
        open=.34;forward=-.25
        tilt(head,.03,.12,.17)
        for(const l of arms){
          lift(l,.27*up)
          hand(l,l.sign*.39,1.17+.05*up,.25,l.sign*.8,.12,.62,l.sign*.12,1,-.1,.2)
        }
        break
      }
      case 'point':case 'angry':
        tilt(back,name==='angry'?.17:.04);tilt(head,-.05,-.28)
        hand(right,-.296,1.46+(name==='angry'?.09*a:0),.5,-.25,.17,1,0,-1,0,1.6,true)
        if(name==='angry')hand(left,.34,1.3+.08*b,.28,.3,1,.25,-1,0,.1,1.7)
        break
      case 'facepalm':
        open=.6
        tilt(back,.07);tilt(head,.26,.09*Math.sin(4.4*t)*pulse(t,.6,2,.4))
        hand(right,-.09,female?1.52:1.55,female?.198:.238,.42,1,-.1,0,0,-1,.12);break
      case 'dance':{
        // Weight goes from foot to foot, the arms draw circles and the
        // wrists roll with them, as in a village line dance.
        const p=5.2*t,step=Math.sin(p),dip=Math.abs(step)
        hip.position.x+=.075*step*weight;hip.position.y-=(.03+.035*dip)*weight
        for(const l of legs){
          const up=Math.max(0,-l.sign*step)
          l.reach(at(l.sign*(.13+.09*up),.103+.13*up,.17*up),weight,.3)
        }
        tilt(back,.03,.2*step,.11*step);tilt(head,0,-.26*step,-.1*step)
        for(const l of arms){
          const v=l.sign*step,u=Math.cos(p)*l.sign
          open=.7;forward=0;lift(l,-.06-.12*v)
          hand(l,l.sign*(.41+.07*u),1.47-.2*v,.25+.06*u,l.sign*(.25+.55*u),1,.25,l.sign*.45*u,.2,1,.12)
        }
        break
      }
      case 'stretch':
        tilt(back,-.13,0,.07*Math.sin(1.7*t));tilt(head,-.16)
        for(const l of arms){
          open=1;forward=-.1;lift(l,.3)
          hand(l,l.sign*.13,1.83,.04,-l.sign*.35,1,-.1,0,.2,1,.25)
        }
        break
/*city*/      case 'swing':{
        // Plank at .39 m. Hands follow the sloping suspension ropes.
        const a=move.angle,y=.94,z=-(y-.39)*Math.tan(a)
        hip.position.set(0,.493,0)
        tilt(back,-a*.55);tilt(head,a*.31)
        for(const l of legs)l.reach(at(l.sign*.142,.1+.18*Math.max(0,a),.42+.25*Math.sin(a)),weight,.24)
        for(const l of arms)hand(l,l.sign*.307/near,y/size,z/near,0,0,1,l.sign,0,0,.83)
        break
      }
/*end*/      case 'chair':
        hip.position.y+=(.512-hip.position.y)*weight
        tilt(back,.12);tilt(head,-.09)
        for(const l of legs)l.reach(at(l.sign*.14,.11,.39),weight,.24)
        for(const l of arms)hand(l,l.sign*.15,.59/size,.32,0,-.15,1,0,1,0)
        break
      case 'sit':
{
        // Down through a squat with both soles on the ground. The feet slide
        // out and the hands take the weight only once the body is low.
        const w=weight,low=smooth(w,.42,1),fold=Math.sin(Math.PI*w)
        for(const l of legs){
          l.end.getWorldPosition(l.from??=vec());l.end.getWorldQuaternion(l.sole??=quaternion())
          if(model)model.worldToLocal(l.from)
        }
        hip.position.y+=(.143-hip.position.y)*w;hip.position.z-=.17*fold
        weight=1
        tilt(back,.13*w+.5*fold);tilt(head,-.3*fold)
        for(const l of legs){
          const {x,y,z}=l.from
          l.reach(at(x+(l.sign*.159-x)*low,y+(.108-y)*low+.05*Math.sin(Math.PI*low),z+(.56+l.sign*.11-z)*low),1,.3+.32*low)
          l.lower.getWorldQuaternion(inverse)
          l.end.quaternion.slerp(inverse.invert().multiply(l.sole),1-low)
        }
        weight=smooth(w,.35,.95)
        for(const l of arms)hand(l,l.sign*.34,.095/size,-.11,l.sign*.2,-.32,.95,0,-1,-.32)
        }
        break
      case 'selfie':case 'checkPhone':{
        const high=name==='selfie'
        if(high){
          open=.55;tilt(head,-.05,-.3,.09);tilt(back,0,-.08)
          hand(right,-.33,1.5,.43,.9,.32,.25,.42,.05,-1,.5)
        }else{
          open=.45;tilt(head,.36,-.1);tilt(neck,.1)
          hand(right,-.17,1.15,.3,1,.1,.05,0,.7,-.7,.5)
        }
        if(kit){
          // life-props draws the crowd's phones: same grip, by numbers.
          right.end.getWorldPosition(along)
          normal.set(.082,.031,.012).applyQuaternion(right.end.getWorldQuaternion(q))
          if(weight>.6)kit('phone',along.x+normal.x,along.y+normal.y,along.z+normal.z,.785)
        }else phone.visible=weight>.6
        break
      }
    }
  }
}
