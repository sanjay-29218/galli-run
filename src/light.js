/*city*/import {pokhara} from './city.js'
/*end*/import {look} from './look.js'
import {Color,Vector3,Vector4,MathUtils} from 'three'
import {kathmandu,presets} from './weather.js'

const {sin,cos,PI}=Math,rad=PI/180,lat=(/*city*/globalThis.POKHARA?pokhara.origin[1]:/*end*/27.706)*rad
const smooth=MathUtils.smoothstep,wrap=h=>(h%24+24)%24
// Fractional-year solar declination and equation of time. East, up, south.
// The accelerated game uses an early April sky. Live mode follows the seasons.
export function solar(hour,day=96,out=new Vector3()){
  const g=2*PI/365*(day-1+(hour-12)/24)
  const eq=229.18*(.000075+.001868*cos(g)-.032077*sin(g)-.014615*cos(2*g)-.040849*sin(2*g))
  const dec=.006918-.399912*cos(g)+.070257*sin(g)-.006758*cos(2*g)+.000907*sin(2*g)-.002697*cos(3*g)+.00148*sin(3*g)
  const h=rad*((hour-12)*15+(/*city*/globalThis.POKHARA?pokhara.origin[0]:/*end*/85.309)-5.75*15+eq*.25)
  return out.set(-cos(dec)*sin(h),sin(lat)*sin(dec)+cos(lat)*cos(dec)*cos(h),
    sin(lat)*cos(dec)*cos(h)-cos(lat)*sin(dec))
}

// Each cone has a world-space origin and unit axis. Positions in metres, half
// angle in radians. Submit the whole visible list each update, [] to switch off.
export function headlights(){
  const lamps=Array.from({length:6},()=>new Vector4()),axes=lamps.map(()=>new Vector4()),count={value:0}
  const body=new Float32Array(lamps.length),playerCar={value:false}
  let manual=false
  function cone(i,x,y,z,dx,dy,dz,power,angle,length=0){
    body[i]=length
    lamps[i].set(x,y,z,power)
    axes[i].set(dx,dy,dz,0).normalize().w=cos(MathUtils.clamp(angle,.01,1.55))
  }
  function setHeadlights(list){
    manual=list!=null
    playerCar.value=false
    count.value=Math.min(list?.length??0,6)
    for(let i=0;i<count.value;i++){
      const {position,direction,power=1,angle=.45}=list[i]
      cone(i,...position,...direction,power,angle)
    }
  }
  // Pass null to release manual control back to the player and nearby traffic.
  const closest=[]
  function follow(cars,focus,ride,height,length,night){
    if(manual)return
    count.value=0
    playerCar.value=ride?.type==='car'
    if(night<.01)return
    if(ride&&ride.type!=='air'&&ride.kind!=='cycle'){
      const dx=sin(ride.heading),dz=-cos(ride.heading)
      // A broken headlamp takes its half of the light with it (src/damage).
      const lamps=ride.wound?.w.lamps,out=lamps?lamps[0]+lamps[1]:0,aside=lamps&&out===1?(lamps[0]?.4:-.4):0
      cone(count.value++,ride.pos[0]+dx*length-dz*aside,height+.88,ride.pos[1]+dz*length+dx*aside,dx,-.16,dz,night*1.25*(1-.42*out),out?.38:.48,2*length)
    }
    // The nearest few, put in order as they are found.
    const room=6-count.value
    let n=0
    for(const c of cars){
      if(c.parked||!Number.isFinite(c.y)||(c.x-focus[0])**2+(c.z-focus[1])**2>=48**2)continue
      let i=n
      while(i>0&&closest[i-1].distance>c.distance)i--
      if(i>=room)continue
      if(n<room)n++
      for(let k=n-1;k>i;k--)closest[k]=closest[k-1]
      closest[i]=c
    }
    for(let i=0;i<n;i++){
      const c=closest[i]
      const power=night*(1-smooth(c.distance,24**2,48**2))*(c.bike?.54:1.)
      cone(count.value++,c.x+c.fx*c.l,c.y+.8,c.z+c.fz*c.l,c.fx,-.16,c.fz,power,.42,2*c.l)
    }
  }
  return {uniforms:{playerCar,beamCount:count,beamPos:{value:lamps},beamAxis:{value:axes},bodyLength:{value:body}},setHeadlights,follow}
}
// By the hour: share of lit windows, and of the traffic.
const windows=[[0,.07],[2,.035],[4.4,.04],[5.6,.2],[7,.16],[17.4,.1],[18.4,.4],[19.5,.5],[21,.44],[22,.3],[23,.15],[24,.07]]
const roads=[[0,.12],[2,.06],[4.5,.12],[6,.6],[8,1],[18.5,1],[20,.85],[21,.7],[22.5,.35],[24,.12]]
function curve(list,h){
  let i=1
  while(list[i][0]<h)i++
  const [a,p]=list[i-1],[b,q]=list[i]
  return p+(q-p)*(h-a)/(b-a)
}
export function atmosphere(u,ambient,sun){
  let hour=9.15,goal=hour,mode='cycle',day=96
  const now={...presets.sun},target={...now}
  const scratch=new Color(),mix=(c,r,g,b,t)=>c.lerp(scratch.setRGB(r,g,b),t)
  const solarDir=new Vector3(),skyTop=new Color(),direct=new Color(),bounce=new Color()
  Object.assign(u,{solarDir:{value:solarDir},skyTop:{value:skyTop},direct:{value:direct},bounce:{value:bounce},
    cloud:{value:0},mist:{value:0},airAmount:look.haze,flash:{value:0},dusk:{value:0},damp:{value:0},evening:{value:new Vector4(0,0,1,12)}})
  function setTime(h,play='paused',instant=false){
    if(play==='now'){
      const live=kathmandu()
      h=live.hour;day=live.day
    }else if(play==='cycle')day=96
    else if(play!=='paused')return
    if(!Number.isFinite(h))return
    mode=play;goal=wrap(h)
    if(instant)hour=goal
  }
  function setWeather(values,instant=false){
    for(const key in target)if(Number.isFinite(values[key])){
      target[key]=MathUtils.clamp(values[key],0,1)
      if(instant)now[key]=target[key]
    }
    if(instant&&Number.isFinite(values.rain))u.damp.value=now.rain
  }
  function tick(dt,time){
    if(mode==='now'){
      const live=kathmandu();day=live.day;goal=live.hour
    }else if(mode==='cycle')goal=wrap(goal+dt/60)
    const jump=wrap(goal-hour+12)-12
    hour=Math.abs(jump)<.008?goal:wrap(hour+jump*(1-Math.exp(-dt*4.8)))
    for(const key in target){
      const d=target[key]-now[key]
      now[key]=Math.abs(d)<.001?target[key]:now[key]+d*(1-Math.exp(-dt*3.75))
    }
    const {rain,cloud,fog}=now
    solar(hour,day,solarDir)
    const y=solarDir.y,daylight=smooth(y,-.15,.14),high=smooth(y,.01,.59)
    const night=1-smooth(y,-.17,.04),dusk=(1-smooth(y,.015,.34))*smooth(y,-.16,-.012)
    const twilight=(1-smooth(y,-.15,.005))*smooth(y,-.31,-.12)
    const veil=Math.max(cloud,rain,fog*.86),grey=smooth(veil,.23,1)
    // Distant double flash, with an uneven interval and a short afterglow.
    const t=time%71,bolt=Math.min(Math.abs(t-8),Math.abs(t-39),Math.abs(t-58))
    const flash=smooth(rain,.65,.98)*(.62*Math.exp(-bolt*17)+.27*Math.exp(-Math.abs(bolt-.22)*26))
    u.flash.value=flash;u.cloud.value=cloud;u.mist.value=fog;u.dusk.value=dusk*(1-grey)
    u.wet.value=rain;u.night.value=night
    // Lamps and windows come on from ten to six, while the sky is still bright.
    u.evening.value.set(1-smooth(y,-.04,.112),curve(windows,hour),curve(roads,hour),hour)
    // Precipitation stops before the road dries. A weather preset snapped
    // with instant=true also resets the film, keeping QA views independent.
    u.damp.value=Math.max(rain,u.damp.value-dt*(.025+.035*high))
    const power=(.037+(1.22+.32*high)*smooth(y,-.042,.15))*(1-.96*grey)*(1-.55*fog)
    u.sunPower.value=power
    // The moon takes over below the horizon, while direct light is at its minimum.
    u.sunDir.value.copy(solarDir).multiplyScalar(y<-.04?-1:1)
    direct.setRGB(1,.315,.085)
    mix(direct,1,.834,.604,high)
    mix(direct,.45,.64,1,night)
    direct.multiplyScalar(power)
    bounce.setRGB(.054,.069,.108)
    mix(bounce,.087,.121,.216,twilight)
    mix(bounce,.344,.382,.576,daylight)
    // Sky fill plus sun reflected from ochre brick, pale stone and dust.
    mix(bounce,.476,.56,.724,high)
    mix(bounce,.49,.45,.61,dusk*.94*(1-grey))
    mix(bounce,.58,.635,.70,grey*daylight)
    // The streets lie in shade before the sky above them darkens.
    bounce.multiplyScalar(1-.72*(1-smooth(y,.0,.1))*smooth(y,-.21,-.06))
    bounce.multiplyScalar(1-(.44-.24*night)*rain).addScalar(flash*.54)
    skyTop.setRGB(.002,.005,.019)
    mix(skyTop,.018,.043,.143,twilight)
    mix(skyTop,.025,.096,.32,daylight)
    mix(skyTop,.054,.235,.60,high)
    mix(skyTop,.22,.285,.36,grey*daylight)
    skyTop.multiplyScalar(1-.51*rain).addScalar(flash)
    const haze=u.fogColor.value.setRGB(.042,.046,.072)
    mix(haze,.315,.232,.437,twilight)
    mix(haze,.80,.92,1.08,daylight)
    mix(haze,.66,.745,.81,grey*daylight)
    haze.multiplyScalar(1-.47*rain).addScalar(flash)
    ambient.color.copy(bounce);ambient.groundColor.copy(bounce).multiplyScalar(.61)
    ambient.intensity=PI
    sun.position.copy(u.sunDir.value).multiplyScalar(10);sun.color.copy(direct);sun.intensity=PI
    return 1-.31*rain-.15*night-.16*fog
  }
  return {tick,setTime,setWeather,clock:()=>({hour,mode,day,night:u.night.value,damp:u.damp.value,...now})}
}
