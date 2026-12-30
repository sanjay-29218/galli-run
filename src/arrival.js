// Fast travel, the start of a job, the hospital, a reload: the player is put down before the
// parked vehicles, stalls and bikes of that street are there. Once they stand, whoever ended
// up inside one is set down on free ground beside it.
import {outline} from './vehicles.js'
const BODY=.4
export function arrivals(session,obstacles){
  const {visit,reset}=session,hook=Object.getOwnPropertyDescriptor(session,'onVisit')
  let ready=()=>false,at=null,sure=0,aside=false
  // Two steps to the side are no new arrival: a fight or a scene that has begun goes on.
  if(hook?.set)Object.defineProperty(session,'onVisit',{...hook,set(fn){hook.set.call(session,(...a)=>{if(!aside)fn?.(...a)})}})
  const put=fn=>(...a)=>{fn(...a);at=session.state().pos.slice();sure=0}
  session.visit=put(visit);session.reset=put(reset)
  function blocked({pos:[x,z],ride,heading}){
    if(!ride)return obstacles(x,z).some(o=>!o.person&&Math.hypot(o[0]-x,o[1]-z)<o[2]+BODY-.02)
    const s=Math.sin(heading),c=Math.cos(heading)
    return outline(ride.kind).some(([u,v,r])=>{
      const a=x+s*v+c*u,b=z-c*v+s*u
      return obstacles(a,b,true).some(o=>!o.strike&&Math.hypot(o[0]-a,o[1]-b)<o[2]+r-.05)
    })
  }
  // Once per picture, after the street has moved.
  function tick(){
    if(!at)return
    const s=session.state(),{pos:p,ride}=s
    // On a roof, in the air, or already on the way.
    if(/*city*/s.excursion||s.water||/*end*/s.onRoof||s.interior||s.airborne||ride?.type==='air'||Math.hypot(p[0]-at[0],p[1]-at[1])>1.2){at=null;return}
    if(blocked(s)){
      aside=true
      if(ride){
        // spot() inside visit() finds the open stretch of road.
        visit(p,s.heading)
      }else{
        const q=session.standingSpot(p,14)
        if(q)visit(q,s.heading)
      }
      aside=false
      at=session.state().pos.slice()
    }
    if(ready(p)&&++sure>1)at=null
  }
  return {tick,get pending(){return !!at},set ready(fn){ready=fn}}
}
