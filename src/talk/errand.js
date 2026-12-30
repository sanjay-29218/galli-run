// A small favour: carry a bag, find a goat, take a photo. One at a time, without a clock.
const far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export const wage=(kind,metres)=>Math.round(((kind==='photo'?30:40)+Math.min(80,metres*.09))/5)*5
// `goal` {name, ne, at, stop, radius}. Returns what happened: 'near', 'done', 'lost' or nothing.
export function errand(kind,goal,pay,by,goat=null){
  let still=0,told=false,seen=false
  const target=goat?[goat.x,goat.z]:goal.stop
  return {kind,goal,pay,by,goat,target,
    step(dt,s,yaw,pin){
      const d=far(s.pos,target)
      // The pin is taken away by reaching it, and by the player, who then means it.
      if(pin===goal.name)seen=true
      else if(pin!=null||seen&&d>70)return 'lost'
      if(s.ride||s.airborne){still=0;return}
      if(kind==='photo'){
        const [x,z]=goal.at,away=far(s.pos,goal.at),aim=Math.atan2(x-s.pos[0],s.pos[1]-z)
        const good=away>4&&away<(goal.radius??20)+42&&Math.cos(aim-yaw)>.9
        if(away<(goal.radius??20)+42&&!told){told=true;return 'near'}
        still=good&&!s.moving?still+dt:0
        return still>.9?'done':undefined
      }
      if(goat&&d<38&&!told){told=true;return 'near'}
      return d<(goat?3.4:6.5)?'done':undefined
    }}
}
