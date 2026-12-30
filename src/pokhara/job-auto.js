// Auto on a job that leaves the road: gets into the boat or under the wing, rows to the mark and
// steps ashore. The strokes go through the same controls a player has (src/pokhara/trips.js).
import {docks,launch,zipTop} from './activities.js'
import {berth} from './isle.js'
const far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),clamp=v=>Math.max(-1,Math.min(1,v))
export function helm(m,trips,bars,session){
  const r=trips.active
  if(!m?.auto)return bars
  if(!r){
    const s=session.state()
    if(m.board&&!s.ride&&(trips.canBoard?.(m.target)||far(s.pos,m.target)<(m.target===launch?31:m.target===zipTop?24:7.5))){session.stop();trips.interact()}
    return bars
  }
  if(bars.steer||bars.throttle||bars.drift||bars.boost){m.auto=false;return bars}
  if(r.kind!=='doonga')return bars
  // A step that ends on land ends at that jetty's water.
  const dock=m.gate?null:docks.find(d=>far(d.ashore,m.target)<16),to=dock?berth(r.pos,dock.water):m.target
  const d=far(r.pos,to),off=Math.atan2(to[0]-r.pos[0],r.pos[1]-to[1])-r.heading,turn=Math.atan2(Math.sin(off),Math.cos(off))
  if(dock&&to===dock.water&&(d<3.6||d<5.4&&Math.abs(r.v)<.45)){
    if(Math.abs(r.v)<.7)trips.interact()
    return {...bars,drift:true}
  }
  const want=dock&&to===dock.water?Math.min(3,.5+d*.22):3
  return {...bars,steer:clamp(turn*1.8),throttle:Math.abs(turn)>.9?0:r.v<want?1:0,drift:Math.abs(turn)>.9&&r.v>.9||r.v>want+.5}
}
