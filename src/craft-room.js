// The room an aircraft takes on the ground, for those who come along there: traffic, walkers and
// whoever wants to stand there. Parked ones, and the one the player sits in while it is down.
// One on a roof is in nobody's way.
const shape={heli:[-1.33,1.96,.92],plane:[-2.2,1.96,.59]}
export function craftRoom(parked,flown,level){
  const own={kind:'heli',x:0,z:0,turn:0,low:true}
  function each(x,z,reach,fn){
    for(const a of parked()){
      if(Math.abs(x-a.x)>reach||Math.abs(z-a.z)>reach)continue
      a.low??=a.y-level(a.x,a.z)<1.5
      if(a.low&&fn(a))return true
    }
    const r=flown()
    if(!r||r.type!=='air'||r.ditched||Math.abs(x-r.pos[0])>reach||Math.abs(z-r.pos[1])>reach||r.y-level(...r.pos)>1.6)return false
    own.kind=r.kind;own.x=r.pos[0];own.z=r.pos[1];own.turn=r.heading
    return fn(own)
  }
  // The point of the fuselage closest to this place, and its half width.
  function closest(a,x,z){
    const [back,front,w]=shape[a.kind]??shape.heli,u=Math.sin(a.turn),v=-Math.cos(a.turn)
    const t=Math.max(back,Math.min(front,(x-a.x)*u+(z-a.z)*v))
    return [a.x+t*u,a.z+t*v,w]
  }
  return {
    near(x,z,out){each(x,z,7,a=>{out.push(closest(a,x,z))});return out},
    hit:(x,z,r)=>each(x,z,5,a=>{const [u,v,w]=closest(a,x,z);return (x-u)**2+(z-v)**2<(w+r)**2})
  }
}
