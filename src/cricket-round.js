import {centre} from './places/tu-cricket.js'

export const atCrease=s=>!s.ride&&!s.airborne&&!s.auto&&s.speed<.3&&
  Math.hypot(s.pos[0]-centre[0],s.pos[1]-centre[1]-9)<18

// One delivery clock shared by the bowler, ball, shot, score and crowd.
// A short two-over chase can take over from the exhibition game at any time.
export const release=2.55
const clamp=x=>Math.max(0,Math.min(1,x))
// The infielder or sweeper who cuts off the stroke, and the pickup point.
const singles=[[3,14,4],[5,-21,-2],[7,21,-10]],doubles=[[4,31,22],[6,-43,-24],[8,-8,-32]]
export const pickup=g=>g.result===1?singles[g.balls%3]:g.result===2?doubles[g.balls%3]:null
export const recovery=result=>result===2?6.4:3.7
export function round(){
  let t=0,balls=0,runs=0,shot=null,result=null,playing=false,done=false,cheer=false
  const contact=()=>release+[.78,.68,.86,.74,.8,.65][balls%6]
  const hit=()=>{
    if(!playing){
      t=balls=runs=0;playing=true;done=cheer=false;shot=result=null
    }else if(shot===null&&result===null&&t>release-.5)shot=t
  }
  function step(dt){
    if(done){cheer=false;return}
    const end=contact()
    t+=dt
    if(result===null&&t>=end&&(!playing||shot!==null||t>=end+.18)){
      const error=Math.abs((shot??-5)-end)
      result=playing?error<.071?6:error<.17?4:error<.275?2:error<.42?1:0:[4,0,1,6,2,0,4,1,2,6,0,1][balls%12]
      runs+=result
    }
    if(!cheer&&result>=4&&t-end>2.06)cheer=true
    const next=end+recovery(result)
    if(t>next){
      balls++
      if(balls===12&&playing){done=true;playing=false;return}
      if(balls===120)runs=balls=0
      t-=next;shot=result=null;cheer=false
    }
  }
  return {step,hit,get t(){return t},get balls(){return balls},get runs(){return runs},get playing(){return playing},
    get done(){return done},get result(){return result},get cheer(){return cheer},
    get swing(){return playing?shot:contact()},get contact(){return contact()}}
}
export function trajectory(game){
  const {t,contact,result,balls}=game,u=(t-release)/(contact-release)
  if(t<release)return null
  if(u<=1){
    const b=.69,v=u<b?1-u/b:(u-b)/(1-b)
    return [0,.16+(u<b?1.94*v+.16*v*(1-v):.57*v+.21*v*(1-v)),-9.45+17.9*u]
  }
  const s=t-contact
  if(result===null)return [0,.73,8.45]
  if(!result)return s<.19?[0,.73+.6*s,8.45+s*23]:null
  if(result<4){
    const [,x,z]=pickup(game),cut=result===1?1.52:2.46
    if(s<cut){
      const v=s/cut,f=v*(1.3-.3*v)
      return [x*f,.16+.57*(1-clamp(s*6))+.34*Math.abs(Math.sin(9*s))*(1-v),8.45+(z-8.45)*f]
    }
    const v=(s-cut-.42)/(result===1?1:1.84)
    if(v<0||v>1)return null
    return [x*(1-v),1.68-.85*v+7*v*(1-v),z+(12.5-z)*v]
  }
  const a=[1.18,-1.38,.57,-.92,1.93,-2.13][balls%6]
  const d=s*(result===6?32:35-1.9*s)
  const h=result===6?15.5*s-4.905*s*s:Math.abs(Math.sin(8*s))*.55*Math.exp(-s*1.6)
  if(d>73||s>2.6)return null
  return [d*Math.sin(a),.16+Math.max(0,h+.57*clamp(1-s*5)),8.45-d*Math.cos(a)]
}
