// Contact rules. The normal points from the courier towards the pedestrian.
// A glancing blow or catching somebody walking the same way closes more slowly.
import {vulnerable} from './fight.js'
import {LINES} from './scold-lines.js'

export const strong=w=>/^M(02|03|07|08|17)$/.test(w.kind)
const monk=w=>w.monk||w.kind==='M14'
const speeds=[
  {pace:'walk',distance:.72,steps:2,duration:.49,keep:.82},
  {pace:'jog',distance:1.24,steps:4,duration:.82,keep:.49},
  {pace:'sprint',distance:1.42,steps:0,duration:.45,keep:.2}
]
export function impact(w,s,nx,nz,now){
  if(!s||s.auto||s.ride||s.airborne||!s.speed||w.dead||w.fight||w.reaction?.down||w.contact)return
  const speed=s.approach||s.speed,fx=Math.sin(s.heading),fz=-Math.cos(s.heading)
  const drive=speed*(fx*nx+fz*nz)
  const front=Math.sin(w.yaw)*nx-Math.cos(w.yaw)*nz,left=-Math.cos(w.yaw)*nx-Math.sin(w.yaw)*nz
  const closing=drive-(w.still||w.waiting||w.reaction?0:(w.speed||0)*front)
  if(drive<.24||closing<.08)return
  const rank=speed>=5.55&&closing>=4.9?2:speed>=2.55&&closing>=2.25?1:0
  const count=now-w.lastBump<30?w.bumps+1:1,safe=!vulnerable(w)
  const down=rank===2&&!safe,angry=count>=3&&!safe
  const side=Math.sign(fz*nx-fx*nz)||((w.id&1)?1:-1)
  const motion=safe?speeds[0]:speeds[rank]
  const anchored=!!w.job?.seat
  // Turn about the vertical axis as the body goes down. A side impact
  // spins the shoulders into the direction of travel, parallel to the lane.
  const angle=w.yaw-s.heading-(front>.35?0:Math.PI)
  return {...motion,rank,count,down,safe,anchored,front,left,side,fx,fz,nx,nz,
    spin:down?Math.atan2(Math.sin(angle),Math.cos(angle)):0,
    distance:anchored?0:motion.distance,steps:anchored?0:motion.steps,
    keep:speeds[rank].keep,damage:rank===2?2:0,
    mood:angry?'angry':count>1||rank?'hard':'bump',
    challenge:angry&&strong(w)&&w.id%3!==1,flee:angry,
    t:0,end:down?2.45:2.25,turn:0,look:0}
}
// Distance travelled by the feet, with the first recovery step the longest.
export function progress(b,t){
  const u=Math.min(1,t/b.duration)
  return u*(1.48-.48*u)
}
export function lineFor(w,mood,last,random=Math.random){
  const who=w.child?'c':monk(w)?'k':w.gender==='female'?'f':'m'
  if(who==='c'||who==='k')mood='bump'
  const lines=LINES.filter(l=>l.who.includes(who)&&l.mood===mood)
  const fresh=lines.filter(l=>l.id!==last&&l.id!==w.lastLine)
  const pool=fresh.length?fresh:lines.filter(l=>l.id!==w.lastLine)
  return (pool.length?pool:lines)[Math.floor(random()*(pool.length||lines.length))]
}
export const pitchFor=w=>w.child?1.35:(w.gender==='female'?1.04:.96)+.059*Math.sin(w.id*4.91)
export const voiceFor=(w,id)=>id+'-'+(w.child||!monk(w)&&w.gender==='female'?'f':'m')
