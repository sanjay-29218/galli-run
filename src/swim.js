// Heights relative to the local terrain, like the session's y. The swimmer's
// virtual soles stay a fixed distance below the waterline, even when prone.
export const FLOAT=1.46
const clamp=x=>Math.min(1,Math.max(0,x))
export function swimPace(wanted,water){
  if(!wanted||!water)return wanted
  if(water.swimming)return (wanted>5?2.55:1.48)*(water.under?.84:1)*Math.min(1,wanted/3)
  return wanted/(1+water.depth*(wanted>5?1.95:1.34))
}

export function swimmer(events){
  let water=null,breath=1,dive=false,down=0,damage=0,wet=0,splash=0,pull=0
  function reset(){
    water=null;breath=1;dive=false;down=damage=wet=splash=pull=0
  }
  function tick(dt,column,speed,impact=0){
    if(!column&&!water&&!wet&&!pull&&!splash&&breath===1)return null
    if(column){
      const {depth,surface}=column
      const swimming=depth>=(water?.swimming?1.36:FLOAT)
      if(!swimming)dive=false
      const goal=dive?Math.min(depth-.61,3.7):0
      down=Math.min(Math.max(0,depth-.5),down+Math.max(-dt*2.35,Math.min(dt*1.7,goal-down)))
      const under=down>.32
      const action=under?'dive':!swimming?'wade':speed<.12?'tread':speed>1.94?'crawl':'swim'
      if(!water||!water.swimming&&swimming&&speed>2||under!==water.under){
        splash=Math.min(1,.16+Math.max(impact,speed)*.093)
        events.push(['splash',splash])
      }
      const y=surface-(swimming?FLOAT+down:depth)
      water={...column,swimming,under,dive,down,action,y}
      wet=Math.max(wet,clamp(depth+.1))
    }else{
      water=null;dive=false;down=0
      wet=Math.max(0,wet-dt/24)
    }
    splash=Math.max(0,splash-dt*1.62)
    pull=Math.max(0,pull-dt)
    breath=clamp(breath+(water?.under?-dt/18:dt/4))
    if(breath)damage=0
    else if((damage-=dt)<=0){damage+=.75;events.push(['drown',12])}
    return water
  }
  return {tick,reset,get water(){return water},get pull(){return pull},get wet(){return wet},
    climb(){pull=.46},
    dive(){
      if(!water?.swimming)return false
      dive=!dive
      return true
    },
    state(){return {water,breath,wet,splash,pull}}
  }
}
