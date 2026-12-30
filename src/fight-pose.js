import * as T from 'three'
import {limbs} from './life-pose.js'
import {strikes} from './fight.js'
import {progress} from './bump.js'

const smooth=T.MathUtils.smoothstep,mix=T.MathUtils.lerp
const vector=()=>new T.Vector3(),quat=()=>new T.Quaternion()
// In Biped space the left hand is +X, forward is +Z. Orient the trunk
// first, then solve both chains to independent wrist and ankle targets.
export function fightingPose(rig,female,sculpted=false){
  // Her own hands, unlike the street's, bend further at the knuckles.
  const tight=female&&sculpted
  const bone=k=>rig.getObjectByName('Bip01_'+k)
  const hip=bone('Pelvis'),back=bone('Spine1'),chest=bone('Spine2'),head=bone('Head'),neck=bone('Neck')
  const {left,right,legs,turn}=limbs(bone,rig),arms=[left,right]
  // Biped fingers flex around local Z. Aim for absolute joint angles,
  // independent of how much the current walking clip has already curled.
  const Zaxis=vector().set(0,0,1)
  const fists=arms.map(arm=>{
    const joints=[]
    arm.end.traverse(n=>{
      const m=/_Finger([0-4])([12]?)$/.exec(n.name)
      if(!m)return
      const finger=+m[1],joint=+m[2]
      const closed=finger?new T.Quaternion().setFromAxisAngle(Zaxis,[1.51+.039*finger+(finger===4?.19:0)+(tight?finger===4?.35:.5:0),tight?1.68:1.72,1.26+(finger===4?.23:0)-(tight?.3:0)][joint]):
        quat().setFromEuler(new T.Euler(joint===0?arm.sign*(female?1.29:1.48):0,arm.sign*[.12,0,0][joint],[female?.75:.66,.55,.76][joint],'ZYX'))
      joints.push([n,closed])
    })
    return joints
  })
  const saved=[hip,back,chest,neck,head,...[...legs,...arms].flatMap(l=>[l.upper,l.lower,l.end,...l.fingers]),...fists.flat().map(([n])=>n).filter(n=>n.name.includes("Finger0"))].map(n=>[n,quat()])
  const original=vector(),point=vector(),aim=vector(),centre=vector(),root=quat(),q=quat(),body=quat(),e=new T.Euler()
  const X=vector().set(1,0,0),Y=vector().set(0,1,0),Z=vector().set(0,0,1)
  const feet=legs.map(l=>l.end.getWorldQuaternion(quat()).premultiply(rig.getWorldQuaternion(quat()).invert()))
  const at=(x,y,z)=>point.set(x,y,z).applyQuaternion(body).add(centre).applyMatrix4(rig.matrixWorld)
  const rotate=(n,axis,amount)=>turn(n,q.setFromAxisAngle(aim.copy(axis).applyQuaternion(root),amount),weight)
  let active=false,weight
  function restore(){
    if(!active)return
    for(const [n,r] of saved)n.quaternion.copy(r)
    hip.position.copy(original);active=false
  }
  function save(){
    active=true
    for(const [n,r] of saved)r.copy(n.quaternion)
    original.copy(hip.position)
    rig.getWorldQuaternion(root)
  }
  function shoulder(b){
    rig.getWorldQuaternion(root)
    weight=smooth(b.t,0,.075)*(1-smooth(b.t,.105,b.end))
    const force=[.17,.31,.49][b.rank]
    rotate(back,Y,b.side*force*.63)
    rotate(chest,Y,b.side*force)
    rotate(chest,Z,b.side*force*.46)
    rotate(back,X,force*.88)
    rotate(head,X,-force*.66)
    if(b.rank===2){
      for(const arm of arms)arm.reach(point.set(arm.sign*.49,1.08,.44).applyMatrix4(rig.matrixWorld),weight)
    }
  }
  function bump(b){
    const t=b.t,out=1-smooth(t,b.end-.28,b.end)
    if(b.down){
      b.action='down';b.weight=smooth(t,0,.09)*out;b.phase=b.step=0;b.clock=t
      apply(b);return
    }
    save()
    weight=1
    const see=smooth(t,.06,.32)*out
    const hit=b.watch||b.anchored?0:smooth(t,0,.086)*(1-smooth(t,.12,b.duration+.14))*(b.safe?.54:b.rank?1:.68)
    const turn=b.watch?0:b.left*.72+b.side*.29
    const nod=b.watch?0:Math.sin(14*t)*.084
    rotate(back,X,hit*b.front*.4)
    rotate(back,Z,-hit*b.left*.36)
    rotate(chest,X,hit*b.front*.24)
    rotate(chest,Y,hit*turn-.25*b.look*see)
    rotate(neck,Y,-.31*b.look*see)
    rotate(head,Y,(-.42*b.look+nod)*see)
    rotate(head,X,-.23*hit*b.front+(b.anchored?-.29:.02)*see)
    rotate(head,Z,hit*turn*.31+nod*see)
    if(b.shock){
      const alarm=smooth(t,0,.18)*(1-smooth(t,.5,1.65))
      rotate(back,X,-.19*alarm)
      for(const arm of arms)arm.reach(point.set(arm.sign*.24,1.32,.36).applyMatrix4(rig.matrixWorld),alarm)
    }
    if(b.report==='point'){
      const pointAt=smooth(t,.45,.83)*out
      right.reach(point.set(-.21,1.39,.71).applyMatrix4(rig.matrixWorld),pointAt)
      right.aim(aim.set(-.21,1.42,.93).applyMatrix4(rig.matrixWorld),pointAt)
      for(const n of right.fingers)if(!n.name.includes('Finger1'))n.rotateZ(.6*pointAt)
    }
    if(b.watch||b.anchored)return
    // Transfer the planted ankle on alternate beats. Shorten each stride
    // as balance returns. The underlying idle clip keeps the feet still.
    const phase=progress(b,t)*b.steps,step=Math.sin(phase*Math.PI)
    const gesture=b.safe||b.retreat?0:smooth(t,.24,.57)*(1-smooth(t,1.35,1.86))
    hip.position.y-=hit*.071+.025*Math.abs(step)
    for(let i=0;i<2;i++){
      const arm=arms[i],leg=legs[i],s=arm.sign
      const pivot=Math.min(1,(b.pivot||0)*.24)*Math.sin(t*16)
      const up=Math.max(0,step*s,pivot*s*.44),reach=Math.sin(phase*Math.PI-.77)*s*hit*.17
      if(hit||up>.001){
        leg.reach(point.set(s*.145+reach*b.left,.102+.124*up,reach*b.front).applyMatrix4(rig.matrixWorld),Math.min(1,hit*2+up),.19,1)
        leg.lower.getWorldQuaternion(q).invert().multiply(root).multiply(feet[i])
        leg.end.quaternion.slerp(q,hit)
      }
      if(hit)arm.reach(point.set(s*.55,1.06+.14*s*b.left,.23).applyMatrix4(rig.matrixWorld),hit)
      if(gesture&&s===-b.side){
        const y=1.41+.062*Math.sin(t*12),z=.49+.073*Math.cos(t*12)
        arm.reach(point.set(s*.31,y,z).applyMatrix4(rig.matrixWorld),gesture,.44,-.39)
        arm.aim(aim.set(s*.3,y+.21,z+.035).applyMatrix4(rig.matrixWorld),gesture)
        for(const joint of arm.fingers)joint.rotateZ(-.22*gesture)
      }
    }
  }
  function collapse(f){
    const t=Math.min(1,f.t/f.fall),lie=t*t*(3-2*t),swing=Math.sin(t*Math.PI)
    const sign=f.front?1:-1,side=f.side,roll=f.roll-.5,bend=f.bend
    const pitch=sign*(1.56*lie+.095*swing)
    weight=1
    centre.set(0,mix(female?.81:.85,f.front?.15:.13,lie)+f.lift*swing,0)
    hip.position.copy(centre)
    body.setFromEuler(e.set(pitch,.12*side*swing,side*(.31*swing+.085*lie),'YXZ'))
    hip.quaternion.copy(body).multiply(rootHip)
    rotate(back,X,.17*swing)
    rotate(chest,Y,side*(.24*swing+.13*lie))
    rotate(neck,Z,side*lie*(f.front?.54:.33))
    rotate(head,Z,side*lie*(f.front?.76:.36)+roll*.32)
    rotate(head,X,-sign*.025*lie)
    for(let i=0;i<2;i++){
      const arm=arms[i],leg=legs[i],s=arm.sign,loose=s===side
      const support=s>0?f.left:f.right,high=support>.1
      const x=s*(high?.38:.39+(loose?.12:.04)+roll*.16),y=high?.18:loose?.35+.39*bend:.02+.17*bend
      const z=sign*(.071-.075*swing-(support+(high?.035:0))*lie)
      arm.reach(at(x+s*.18*swing,mix(.38,y,lie),mix(.31,z,lie)),1,.82,-.45,mix(-1,high?.93:-.17,lie))
      arm.aim(aim.copy(at(x+s*.08,y+(loose?.16:-.16),z)),lie)
      for(const finger of arm.fingers)finger.rotateZ(.19*lie)
      const spread=s*(.17+lie*(high?-.066:loose?.08+.14*bend:.025))
      const ankle=loose?-.77:-.72+.075*bend
      leg.reach(at(spread,mix(-.72,ankle,lie),mix(s*.16,sign*((f.front?.04:.059)-support*.84*lie),lie)),1,.25+.53*lie,1,.25+(high?.94:.14)*lie)
      leg.lower.getWorldQuaternion(q).invert().multiply(root).multiply(body)
      q.multiply(tip.setFromAxisAngle(Y,s*lie*(f.front?1.46:.66+.31*bend)))
      q.multiply(tip.setFromAxisAngle(X,-lie*.46)).multiply(feet[i])
      leg.end.quaternion.slerp(q,1)
    }
  }
  function apply(f){
    save()
    if(f.transfer||f.grab){
      weight=1
      const {sit=0,step=0,lean=.29,reach=1,grip=1.28,side=1,bike,tall,owner}=f
      hip.position.set(0,(f.hip??.83)-(female?.04:0),0)
      hip.quaternion.copy(rootHip)
      rotate(hip,X,lean*.44);rotate(back,X,lean*.31);rotate(chest,X,lean*.25);rotate(neck,X,-lean*.6)
      for(let i=0;i<2;i++){
        const arm=arms[i],leg=legs[i],s=arm.sign,swing=side===s
        const stride=s*(f.stride||0)
        const y=mix(.105,bike?.41:tall?.79:.15,sit)+step*(swing?(bike?.64:.24):.09)+Math.max(0,stride)*.18
        const z=mix(.12*s,bike?-.03:.44,sit)-(swing&&bike?.5*step:0)+stride*.31
        leg.reach(point.set(s*(.17+.13*step),y,z).applyMatrix4(rig.matrixWorld),1,.28,1)
        leg.lower.getWorldQuaternion(q).invert().multiply(root).multiply(feet[i])
        leg.end.quaternion.copy(q)
        const dy=mix(grip,bike?1.04:hip.position.y+.48,sit)
        const dz=mix(owner?.27:.58,bike?.52:.37,sit)
        arm.reach(point.set(s*(.17+.12*sit),dy,dz).applyMatrix4(rig.matrixWorld),reach,.4,-.25)
        arm.aim(aim.set(s*.16,dy+.04,dz+.14).applyMatrix4(rig.matrixWorld),reach)
        for(const n of arm.fingers)n.rotateZ(.44*reach)
      }
      return
    }
    if(f.action==='dead'){collapse(f);return}
    const {action:a,t,contact:c,side,phase,step}=f
    weight=f.weight
    const attacking=!!strikes[a],guard=f.guard&&!a?1:0
    const coil=attacking?smooth(t,0,c*.52)*(1-smooth(t,c*.52,c)):0
    const snap=attacking?smooth(t,c*.53,c)*(1-smooth(t,c+.034,f.end-.035)):0
    const punch=a==='left'?1:a==='right'?-1:0,kick=a==='kick'?snap:0
    const chamber=a==='kick'?smooth(t,0,c*.69)*(1-smooth(t,c+.06,f.end)):0
    const recoil=a==='hit'||a==='stagger'?smooth(t,0,.085)*(1-smooth(t,.09,f.end)):0
    const dodge=a==='dodge'?Math.sin(Math.PI*t/f.end):0
    const fallen=a==='tumble'||a==='down',thrown=a==='tumble'
    const getUp=fallen?smooth(t,f.end-.78,f.end-.04):0
    const lie=fallen?smooth(t,0,thrown?.66:.48)*(1-getUp):0
    const flip=thrown?smooth(t,.01,.69):0
    const tuck=thrown?Math.sin(Math.PI*flip):0
    const seat=thrown?1-smooth(t,0,.21):0
    const lift=thrown?Math.sin(Math.PI*Math.min(1,t/.73)):0
    const sit=Math.sin(Math.PI*getUp)
    const twist=punch*(.46*coil-.8*snap)+.62*kick+side*recoil*.43
    const shift=.16*punch*punch*snap-.08*coil
    const lean=.12+.52*seat+.16*Math.abs(punch)*snap-.43*kick-.36*recoil+.33*dodge+.5*sit
    const bob=.012*Math.sin(phase*2)+.012*Math.sin(f.clock*4)
    const height=(female?.791:.818)+bob-.085*guard-.17*dodge-.106*recoil-.28*sit
    centre.set(.085*chamber+.047*snap+.13*side*dodge,mix(height,.215,lie)+1.03*lift+.09*seat,shift+.045*chamber-.27*seat)
    hip.position.lerp(centre,weight)
    const pitch=f.down&&f.front>.35?1.43:-1.52
    body.setFromEuler(e.set(pitch*lie+2*Math.PI*flip,f.down?f.spin*smooth(lie,0,.83):0,side*(.19*lie+.69*tuck),f.down?'YXZ':'ZXY'))
    const turnHip=(-.21+twist*.56)*(1-lie)
    q.setFromEuler(e.set(lean*.4,turnHip,-.19*side*dodge,'YXZ')).premultiply(body)
    hip.quaternion.slerp(q.multiply(rootHip),weight)
    rotate(back,Y,twist*.25)
    rotate(chest,Y,twist*.19)
    rotate(back,X,lean*.38+.56*tuck)
    rotate(chest,X,lean*.27+.36*tuck)
    rotate(neck,Y,-twist*.42)
    rotate(head,Y,.18-twist*.42)
    rotate(head,Z,-side*recoil*.35)
    rotate(head,X,.11-lean*.6-.29*recoil+.29*tuck+.23*sit)
    for(let i=0;i<2;i++){
      const arm=arms[i],leg=legs[i],s=arm.sign
      const extend=punch===s?snap:0,draw=punch===s?coil:0
      const wide=.19-.075*guard+.12*draw+.18*recoil+.11*kick
      const x=s*mix(wide,.018,extend)
      const y=.49-.39*seat+.203*guard+.035*s+.157*extend-.125*draw-.155*kick
      const z=.335+.046*s-.056*guard-.36*draw+.28*seat+.62*extend-.16*recoil
      arm.reach(at(mix(x,s*.43,lie),mix(y,.18+.12*s,lie),mix(z,.11+.11*s,lie)),weight,.38+draw,-.2+.25*lie)
      arm.aim(aim.copy(at(x*.89,y+.11*(1-extend),z+.113)),weight)
      for(const [joint,closed] of fists[i])joint.quaternion.slerp(closed,weight*(1-.73*lie))
      const stride=step*Math.sin(phase)*s,up=step*Math.max(0,s*Math.cos(phase))
      const drive=i?chamber:0,straight=i?kick:0
      const ankle=.105-centre.y+1.03*lift+.36*seat+.091*up+.395*drive+.51*straight
      const reach=.215*s-centre.z+.14*stride+.5*drive+.61*straight
      const legY=mix(ankle,-.68+.09*s+.47*tuck,lie)
      leg.reach(at(.173*s,legY,mix(reach*(1-seat),-.044+.055*s+.39*tuck,lie)),weight,.14,1)
      leg.lower.getWorldQuaternion(q).invert().multiply(root).multiply(body)
      q.multiply(tip.setFromAxisAngle(X,-straight*1.05-.5*lie)).multiply(feet[i])
      leg.end.quaternion.slerp(q,weight)
    }
  }
  return {apply,restore,bump,shoulder}
}
const rootHip=new T.Quaternion(.5,.5,.5,.5),tip=new T.Quaternion()
