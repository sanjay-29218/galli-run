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
  const joints=[pelvis,head,neck,spine,back,...[left,right,...legs].flatMap(l=>[l.upper,l.lower,l.end,...l.fingers])]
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
    const glance=.12*Math.sin(t*.93)+.05*a
    turn(neck,q.setFromAxisAngle(Y,glance))
    const curl=(l,r)=>{for(const j of l.fingers)j.rotateZ(r*(/\d\d$/.test(j.name)?1:.58))}
    switch(task){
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
