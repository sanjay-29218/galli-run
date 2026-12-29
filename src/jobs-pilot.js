// Use the same flight controls as a player. Never write position or speed.
const clamp=n=>Math.max(-1,Math.min(1,n))
export function pilot(m,r,input){
  const [x,z,y]=m.target,dx=x-r.pos[0],dz=z-r.pos[1],d=Math.hypot(dx,dz)
  const turn=Math.atan2(dx,-dz)-r.heading
  const angle=Math.atan2(Math.sin(turn),Math.cos(turn))
  input.climb=clamp((y-r.y)/8)
  input.boost=false
  if(r.kind==='plane'){
    // Accelerate down the runway first. Reduce power on final, then brake after touchdown.
    input.steer=clamp(angle*1.4-r.roll*.38)
    input.throttle=m.step<m.total-2?1:r.v>46?-.25:.32
    if(!y){input.climb=-1;input.throttle=d<235?-1:0}
  }else{
    input.steer=clamp(angle*2.5)
    input.throttle=m.gate?1:Math.max(0,clamp((d-2)/85))*Math.max(0,Math.cos(angle))
    if(!m.gate&&d<18)input.throttle=input.steer=0
    if(m.step===1&&r.y<45)input.throttle=0
    if(!y)input.climb=d<40?-1:clamp((110-r.y)/8)
  }
  return input
}
