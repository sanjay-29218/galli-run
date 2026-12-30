import * as T from 'three'
import {limbs} from './life-pose.js'

// What makes two people with the same clip two people: how far the arms swing, how the back is held,
// how the hips go, where the eyes rest, which leg carries the weight and what the hands do meanwhile.
// Works on the pose the clip has just written and takes everything back before the next one.
// Local axes of the Biped joints: trunk and head X up, Y forward, Z to the left; hanging arms X down,
// Y back, Z to the left; thighs X down, Y forward, Z to the right. The shoulders hang on the neck: only the head turns.
const vec=()=>new T.Vector3(),quat=()=>new T.Quaternion()
const clamp=T.MathUtils.clamp,mix=T.MathUtils.lerp
const hash=(n,k)=>{const s=Math.sin(n*12.9898+k*78.233)*43758.5453;return s-Math.floor(s)}
const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1)
const means=new WeakMap()
// Mean arm of the walk (it swings about this) and the moment the left thigh is furthest forward.
function cycle(clips){
  let m=means.get(clips)
  if(m)return m
  const walk=clips.walk,track=n=>walk.dynQuat.find(t=>t.bone==='Bip01_'+n),arms={}
  const mean=tr=>{
    const s=[0,0,0,0],v=tr.vals
    for(let i=0;i<v.length;i+=4){const d=v[i]*v[0]+v[i+1]*v[1]+v[i+2]*v[2]+v[i+3]*v[3]<0?-1:1;for(let k=0;k<4;k++)s[k]+=d*v[i+k]}
    return new T.Quaternion(...s).normalize()
  }
  for(const n of ['L_UpperArm','R_UpperArm','L_Forearm','R_Forearm']){const tr=track(n);if(tr)arms[n]=mean(tr)}
  let a=0,b=0
  const thigh=track('L_Thigh')
  if(thigh){
    const back=mean(thigh).invert(),q=quat()
    for(let i=0;i<thigh.n-1;i++){
      q.fromArray(thigh.vals,i*4).premultiply(back);if(q.w<0)q.set(-q.x,-q.y,-q.z,-q.w)
      const p=2*Math.PI*thigh.times[i]/walk.duration;a+=q.z*Math.cos(p);b+=q.z*Math.sin(p)
    }
  }
  means.set(clips,m={arms,forward:Math.atan2(b,a),length:walk.duration})
  return m
}

const women=['F02','F03','F05','F08','F14'],men=['M02','M03','M07','M15','M17'],elders=['M02','M03','M14','M05','F03']
// Arm positions of somebody who waits, for a shoulder at 1.41 m: wrist and fingertip of the left hand,
// then of the right hand if it does something else than the left one mirrored.
const REST={
  pockets:{at:[[.166,.915,.045],[.13,.8,.06]],open:.95,forward:-.75},
  back:{at:[[.05,.925,-.165],[-.02,.87,-.2]],open:.95,forward:-.62},
  clasp:{at:[[.062,.945,.185],[-.02,.885,.205]],open:.95,forward:-.35},
  folded:{at:[[-.075,1.125,.2],[-.185,1.165,.135],[.085,1.075,.225],[.2,1.11,.15]],open:.98,forward:-.12},
  hip:{at:[[.212,.985,.03],[.13,.945,.13]],open:1,forward:-.6,only:'L'},
  hipR:{at:[[.212,.985,.03],[.13,.945,.13]],open:1,forward:-.6,only:'R'}
}
export function gait(rig,kind,clips){
  const bone=k=>rig.getObjectByName('Bip01_'+k)
  const hip=bone('Pelvis'),low=bone('Spine1'),chest=bone('Spine2'),head=bone('Head')
  const {left,right,legs}=limbs(bone),arms=[left,right],female=kind[0]==='F'||kind==='C03'||kind==='C04',child=kind[0]==='C'
  const collars=[bone('L_Clavicle'),bone('R_Clavicle')]
  const joints=[hip,low,chest,head,...collars,...[...arms,...legs].flatMap(l=>[l.upper,l.lower,l.end]),...arms.flatMap(l=>l.fingers)]
  const saved=joints.map(quat),origin=vec(),target=vec(),tip=vec(),q=quat(),now=quat()
  const {arms:mean,forward,length}=cycle(clips),height=left.upper.getWorldPosition(vec()).y/1.41
  const hang=arms.map(l=>[mean[(l.sign>0?'L':'R')+'_UpperArm'],mean[(l.sign>0?'L':'R')+'_Forearm']])
  const bulk=kind==='M17'||kind==='M05'?.03:kind==='F05'?.025:0
  const spin=(j,axis,a)=>{if(a)j.quaternion.multiply(q.setFromAxisAngle(axis,a))}
  let active=false,who,h,go=0,wait=0,yaw=0,nod=0,gaze=0,gazeAt=0,aimYaw=0,aimNod=0,clock=0,held
  // Everything about a person follows from their number and what they wear today.
  function character(w){
    const n=w.id*7.31+w.outfit*.137,r=k=>hash(n,k),old=elders.includes(kind)&&r(1)<.75
    const load=r(2),things=child||['M05','M08','M14','F06'].includes(kind)?null:
      women.includes(kind)?load<.3?'tote':load<.48?'bag':null:men.includes(kind)?load<.17?'bag':load<.42&&['M07','M17'].includes(kind)?'pack':null:null
    w.elder=old;w.satchel=things
    const busy=!child&&!things&&!old&&r(3)<.16
    const waiting=old?['back','back','clasp','loose']:female?['clasp','folded','loose','hip','loose']:['pockets','pockets','folded','loose','back']
    return h={
      things,busy,old,lean:(old?.085:-.012)+.06*r(4)+(things==='pack'?.05:0),swing:[mix(.42,1.22,r(5)),mix(.42,1.22,r(5)*.7+r(6)*.3)],
      close:mix(.02,.11,r(7)),bend:-(r(8)<.3?.3*r(9):.06*r(9)),sway:(female?.045:.012)+.03*r(10),twist:mix(-.02,.085,r(11)),
      toe:mix(-.02,.15,r(12)),nod:r(13)<.35?.13*r(14):.02*r(14),roll:(r(15)-.5)*.05,beat:r(16)*40,
      wait:child?r(17)<.4?'clasp':'loose':things==='bag'?r(17)<.5?'loose':'hipR':kind==='F06'||kind==='M14'?'clasp':kind==='M05'?'loose':waiting[Math.floor(r(17)*waiting.length)],
      side:r(18)<.5?-1:1,rest:mix(.13,.3,r(19)),curious:mix(.25,1,r(20))
    }
  }
  function restore(){
    if(!active)return
    for(let i=0;i<joints.length;i++)joints[i].quaternion.copy(saved[i])
    hip.position.copy(origin);active=false
  }
  function hold(rest,weight){
    const mirror=!rest.at[2]
    for(const [i,l] of arms.entries()){
      if(rest.only&&(l.sign>0)!==(rest.only==='L'))continue
      const p=rest.at[mirror?0:i*2],f=rest.at[mirror?1:i*2+1],s=mirror?l.sign:1,push=(p[2]<0?-bulk:bulk)
      l.reach(target.set(s*p[0],p[1]*height,(p[2]+push)*height),weight,rest.open,rest.forward)
      l.aim(tip.set(s*f[0],f[1]*height,(f[2]+push)*height),weight)
      for(const j of l.fingers)j.rotateZ(.34*weight)
    }
  }
  function apply(w,dt,lod,clip,time,task){
    if(!w||w.dead||w.fight||w.entry||w.reaction||w.job?.seat){go=wait=0;held=null;return}
    held=null
    const mark=w.outfit
    if(who!==mark||!h){who=mark;character(w)}
    const walking=clip==='walk',idle=clip==='idle'||clip==='idle_look_around',rate=w.newPose?1:1-Math.exp(-dt*4.5)
    go+=((walking?1:0)-go)*rate;wait+=((idle?1:0)-wait)*rate
    clock+=dt
    for(let i=0;i<joints.length;i++)saved[i].copy(joints[i].quaternion)
    origin.copy(hip.position);active=true
    // The eyes settle on something, the head follows; then something else.
    if(clock>gazeAt){
      const n=++gaze+w.id*3.1,r=hash(n,31)
      gazeAt=clock+mix(1.1,4.6,hash(n,32));aimYaw=r<.35?0:(hash(n,33)-.5)*mix(.7,1.5,wait)*h.curious;aimNod=(hash(n,34)-.38)*.2
    }
    const ease=w.newPose?1:1-Math.exp(-dt*3.6)
    yaw+=((task||w.glance?0:aimYaw)-yaw)*ease;nod+=((task?0:aimNod)-nod)*ease
    spin(low,Z,h.lean*(.55+.45*go)*(task&&!walking?.4:1));spin(head,Z,-h.lean*.55)
    spin(chest,X,yaw*.13);spin(head,X,yaw*.75);spin(head,Z,nod+h.nod*go);spin(head,Y,h.roll)
    for(const [i,l] of arms.entries())if(!task||walking){
      // Loaded, or simply a quieter arm: less swing about the same middle.
      const loaded=h.things==='bag'&&i===0,s=loaded?.22:h.things==='tote'&&i===0?h.swing[i]*.5:h.swing[i]
      if(go>.01&&hang[i][0]){
        if(s<1){l.upper.quaternion.slerp(hang[i][0],(1-s)*go);if(hang[i][1])l.lower.quaternion.slerp(hang[i][1],(1-s)*.8*go)}
        else l.upper.quaternion.copy(now.copy(hang[i][0]).slerp(l.upper.quaternion,1+(s-1)*go))
      }
      const out=h.things==='tote'&&i===0?-.1:loaded?-.02:h.close*(female&&kind!=='F08'?.35:1)
      spin(l.upper,Y,l.sign*out);spin(l.lower,Z,loaded?0:h.bend*go)
    }
    if(go>.01){
      const p=2*Math.PI*time/length-forward,up=Math.sin(p)*h.sway*go,turn=Math.cos(p)*h.twist*go
      // The stance hip rises. The thighs turn back by the same angle, so no foot leaves its place.
      spin(hip,Y,up);spin(low,Y,-up*1.35);spin(chest,X,turn);spin(head,X,-turn*.8)
      for(const l of legs){spin(l.upper,Y,-up);spin(l.upper,X,-l.sign*h.toe*go*.5);spin(l.end,X,-l.sign*h.toe*go*.4)}
    }
    if(lod<2&&wait>.01&&!w.footstep){
      // Weight on one leg, the other knee loose, and now and then the other way round.
      const s=h.side*clamp(3.2*Math.sin(clock*h.rest+h.beat),-1,1)*wait*height
      for(const l of legs){l.end.getWorldPosition(l.spot??=vec());l.spot.x+=l.sign*.012*wait;l.spot.z+=(l.sign*s<0?.075:-.015)*Math.abs(s)}
      hip.position.x+=.034*s;hip.position.y-=.009*Math.abs(s)
      spin(hip,Y,.062*s);spin(low,Y,-.1*s);spin(chest,Y,-.018*s);spin(head,Y,.05*s)
      for(const l of legs)l.reach(l.spot,wait,.24)
      const own=REST[h.wait]
      if(own&&!task)hold(own,wait)
    }
    // Two who walk together: now one explains something with a hand, now the other.
    const friend=w.companion
    if(friend?.live&&friend.companion===w&&walking&&!task&&!h.busy&&lod<2){
      const own=Math.sin(clock*.37+(w.id<friend.id?0:Math.PI)),v=T.MathUtils.smoothstep(own,.35,.7)*go
      if(v>.01){
        const a=Math.sin(clock*5.3),b=Math.sin(clock*3.1+1)
        right.reach(target.set((-.2-.05*b)*height,(1.07+.05*a)*height,(.27+.04*b)*height),v,.75,-.15);right.aim(tip.set((-.13-.09*b)*height,(1.13+.07*a)*height,.42*height),v)
      }
    }
    if(h.busy&&!task&&walking&&lod<2){
      // Reads the phone while walking.
      const beat=.006*Math.sin(4*Math.PI*time/length)
      right.reach(target.set(-.12*height,(1.1+beat)*height,.27*height),go,.7,-.1);right.aim(tip.set(-.075*height,(1.17+beat)*height,.35*height),go)
      for(const j of right.fingers)j.rotateZ(.42*go)
      spin(head,Z,.38*go)
      if(go>.8)held=['phone',-.066*height,(1.185+beat)*height,.345*height,.72,.1,0]
    }
  }
  // After the last joint has found its place.
  function carry(w,kit){
    if(held)kit(...held)
    if(!h?.things||w.dead||w.fight||w.entry||w.job?.seat||w.reaction?.down)return
    if(h.things==='bag'){
      const e=(left.fingers[4]??left.end).matrixWorld.elements,s=.05*Math.sin(clock*5.1)*go
      kit('bag',e[12]+.004,e[13]-.012,e[14],s,.25,.03)
    }else{
      const e=chest.matrixWorld.elements,turn=Math.atan2(e[4],e[6])
      if(h.things==='pack')kit('pack',e[12]-e[4]*.2,e[13]-.03-e[5]*.2,e[14]-e[6]*.2,Math.asin(clamp(-e[5],-1,1)),turn,0)
      else{const c=collars[0].matrixWorld.elements;kit('tote',c[12]+.082,c[13]+.03,c[14]+.012,.03*Math.sin(clock*4.7)*go,turn,0)}
    }
  }
  return {apply,restore,carry}
}
