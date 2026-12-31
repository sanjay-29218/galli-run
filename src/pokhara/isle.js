// The temple island has no street. A way that begins or ends there goes over the jetties: by the
// streets to Barahi Ghat, by boat, and on the island straight to the mark.
import {docks} from './activities.js'
const [ghat,isle,anadu]=docks,far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export const onIsle=p=>far(p,[-1476,236])<72
// Bindhyabasini stands on a hill that only stairs climb: the long one of the pilgrims, its foot and
// head, and where one stands before it, clear of the walls.
const foot=[1592.5,-3078.4],head=[1579.6,-3113],before=[1594,-3073.5]
const terrace=[[1489.5,-3143],[1523,-3148.4],[1545,-3146.6],[1573,-3135.3],[1586.5,-3122.5],[1587,-3113],[1577,-3109.5],[1567,-3093.5],[1531,-3092.5],[1512,-3099.5],[1489.5,-3125]]
export function onHill([x,z]){
  let inside=false
  for(let i=0,j=terrace.length-1;i<terrace.length;j=i++){
    const [a,b]=terrace[i],[c,d]=terrace[j]
    if(b>z!==d>z&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside
  }
  return inside
}
// Between its parapets, which do not lie even about that line: the upper flight is narrower. Beyond the
// right one a blind alley runs along the house, beyond the left one lies the plaza of the fountain.
function onStair([x,z]){
  const u=head[0]-foot[0],v=head[1]-foot[1],n=Math.hypot(u,v),t=((x-foot[0])*u+(z-foot[1])*v)/(n*n),left=((x-foot[0])*v-(z-foot[1])*u)/n
  return t>-.1&&t<1.03&&left<(t>.36?2.4:2.1)&&left>(t>.36?-1.7:-2.7)
}
// Where a street way towards this place has to end.
export const landing=p=>onIsle(p)?ghat.ashore:onHill(p)?foot:p
// Boats lie moored on both sides of Barahi Ghat: in from the open water, along the jetty.
export function berth(pos,to){
  if(to!==ghat.water)return to
  const off=Math.abs(pos[1]-to[1]),out=to[0]-pos[0]
  return out>7&&off>2+out*.2?[to[0]-34,to[1]+.4]:to
}
// The point to head for in a straight line, or null while the streets lead there.
export function crossing(s,to){
  if(s.excursion?.phase==='rowing')return berth(s.pos,(onIsle(to)?isle:far(to,anadu.ashore)<far(to,ghat.ashore)?anadu:ghat).water)
  if(onIsle(s.pos))return onIsle(to)?to:isle.ashore
  if(!s.ride){
    const up=onHill(to)
    if(onHill(s.pos))return up?to:far(s.pos,head)<3?foot:head
    if(up&&onStair(s.pos)&&s.pos[1]>-3079.2&&s.pos[0]<1592.1)return foot
    if(onStair(s.pos))return up?far(s.pos,head)<2.5?to:head:far(s.pos,foot)<3?null:foot
    if(up&&far(s.pos,foot)<17){
      // On the plaza beside the stair: first back along the parapet to its end.
      const [x,z]=s.pos
      if(z<-3078.5&&x<foot[0]+(z-foot[1])*(head[0]-foot[0])/(head[1]-foot[1]))return [1587,-3077]
      return far(s.pos,before)<1.5?foot:before
    }
  }
  return null
}
