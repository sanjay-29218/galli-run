import {handling} from './handling.js'
import {collision,spring} from './crash.js'
// x east, z south. Speeds in m/s, dimensions in metres, mass in kg.
const spec=(label,top,boost,accel,brake,wheelbase,width,length,mass,wheel,height)=>({
  label,top,boost,accel,brake,wheelbase,width,length,mass,wheel,height,big:length>4.7
})
export const CARS={
  taxi:spec('taxi',21,27,5.4,10,2.32,1.51,3.53,780,.273,1.48),
  hatch:spec('hatchback',23,30,6,11,2.48,1.68,3.86,1030,.305,1.53),
  // `twin` is the older body that stands in where the close-up pack is absent.
  sedan:{...spec('sedan',23,30,6,11,2.45,1.735,3.995,1010,.302,1.505),twin:'hatch'},
  suv:{...spec('compact SUV',23,30,5.6,11,2.61,1.79,4.25,1350,.338,1.64),twin:'hatch'},
  jeep:spec('jeep',22,28,5,10,2.73,1.87,4.49,1850,.378,1.84),
  micro:spec('microbus',19,23,4,9,3.12,1.87,5.27,2420,.347,2.27),
  bus:spec('city bus',16,20,3,8,5.65,2.43,10.3,8600,.493,3.21),
  private:spec('local bus',17,21,3.2,8,4.7,2.35,8.64,6430,.466,3.03),
  tempo:spec('electric tempo',12,16,3.8,8,2.21,1.44,3.31,875,.255,1.94),
  tipper:spec('tipper truck',16,20,3,8,3.96,2.42,6.86,9400,.528,3.02),
  pickup:spec('pickup',21,27,5,10,3.03,1.83,5.04,1720,.363,1.8),
  van:spec('delivery van',19,25,4.6,9,2.78,1.76,4.59,1690,.33,2.08),
  police:spec('police pickup',25,32,6.2,11,3.03,1.83,5.04,1850,.363,1.8)
}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const clip=(x,a,b)=>Math.max(a,Math.min(b,x))
export const driveUp=(kind,pos,heading)=>({kind,pos:pos.slice(),heading,course:heading,v:0,steer:0,
  roll:0,pitch:0,spin:0,skid:0,slope:0,throttle:0,braking:false})

// Cover an oriented rectangle by circumscribed discs. Unlike a single capsule,
// this includes the corners even on a long overhang swinging into a wall.
export function footprint(k){
  const across=3,along=Math.ceil(k.length/(k.width/across)),w=k.width/across,l=k.length/along
  const probes=[],r=Math.hypot(w,l)/2
  for(let i=0;i<along;i++)for(let j=0;j<across;j++)
    probes.push([(j-1)*w,((along-1)*.5-i)*l,r])
  return probes
}
const probes=new Map()
function constrain(k,solve,x,z,h,travel){
  if(!probes.has(k))probes.set(k,footprint(k))
  const fx=Math.sin(h),fz=-Math.cos(h),sx=x,sz=z
  for(let pass=0;pass<4;pass++){
    let worst=1e-10,dx=0,dz=0
    for(const [u,v,r] of probes.get(k)){
      const a=x+fx*v-fz*u,b=z+fz*v+fx*u,q=solve(a,b,r)
      if(!q)return null
      const d=(q[0]-a)**2+(q[1]-b)**2
      if(d>worst){worst=d;dx=q[0]-a;dz=q[1]-b}
    }
    if(!dx&&!dz)return [x,z]
    x+=dx;z+=dz
    if((x-sx)**2+(z-sz)**2>(travel*1.55+.015)**2)return null
  }
  return null
}
// How far the body stands inside walls. A corner can slip into one on a lane that brushes
// a house; whatever brings it out again is allowed.
function wedged(k,solve,x,z,h){
  const fx=Math.sin(h),fz=-Math.cos(h)
  let deep=0
  for(const [u,v,r] of probes.get(k)){
    const a=x+fx*v-fz*u,b=z+fz*v+fx*u,q=solve(a,b,r)
    deep=Math.max(deep,q?Math.hypot(q[0]-a,q[1]-b):1)
  }
  return deep
}
// Pressed against a wall or a corner, the car swings its nose along it rather than
// sticking there: the way one steers, or else the way that opens up.
function scrape(k,s,solve,t,throttle,steer){
  const way=Math.sign(throttle),ahead=(p,h)=>{
    const u=Math.sin(h)*way,v=-Math.cos(h)*way,q=constrain(k,solve,p[0]+u*.12,p[1]+v*.12,h,.12)
    return q?(q[0]-p[0])*u+(q[1]-p[1])*v:0
  }
  let best=null,room=Math.abs(steer)>.15?-1:ahead(s.pos,s.heading)+.004
  for(const side of Math.abs(steer)>.15?[Math.sign(steer)*way]:[1,-1]){
    const h=wrap(s.heading+side*1.2*t),q=constrain(k,solve,...s.pos,h,.03)
    if(!q)continue
    const r=ahead(q,h)
    if(r>room){room=r;best=[q,h]}
  }
  if(best){s.pos=best[0];s.heading=s.course=best[1]}
}
// Keep Auto and the opening seconds independent of the cabin download.
function plain(s,k,t,throttle,steer,handbrake,boost){
  s.wheelSteer=null;s.turn=0
  const prev=s.v,speed=Math.abs(prev),top=boost?k.boost:k.top
  const ease=steer*s.steer>0&&Math.abs(steer)>Math.abs(s.steer)||steer&&!s.steer?6/(1+speed*.038):13
  s.steer+=(clip(steer,-1,1)-s.steer)*(1-Math.exp(-t*ease))
  s.braking=handbrake||throttle*prev<0
  const force=s.braking&&throttle*prev<0?throttle*k.brake:throttle<0?throttle*3.5:
    throttle*k.accel*(boost?1.28:1)*clip(2.5*(1-prev/top)+.42,0,1)
  s.v=clip(prev+t*force,-5,Math.max(top,prev))
  const drag=(handbrake?5.7:throttle?.14:1.25)+.0016*prev*prev+(prev>top?2:0)
  s.v-=Math.sign(s.v)*Math.min(Math.abs(s.v),t*drag)
  const turn=spring(s,t)+s.steer*Math.sign(s.v)*Math.min(speed*.67/k.wheelbase,1.42,12/(speed||1))*(handbrake?1.48:1)
  const h=wrap(s.heading+t*turn)
  s.course=speed<1?h:wrap(h-clip(wrap(h-s.course)*Math.exp(-t*(handbrake?2.45:15)),-.54,.54))
  s.skid=speed<4?0:clip((Math.abs(wrap(h-s.course))-.08)*2.5+(handbrake?.4:0),0,1)
  s.roll+=(-turn*s.v*.006-s.roll)*(1-Math.exp(-t*7))
  s.pitch+=(clip((prev-s.v)/t,-12,12)*.004-s.pitch)*(1-Math.exp(-t*8))
  return turn
}
export function driveStep(s,dt,input,solve){
  const {throttle=0,steer=0,drift=false,handbrake=drift,boost=false}=input
  const k=CARS[s.kind],start=s.pos,steps=Math.max(1,Math.ceil(dt*60)),t=dt/steps
  let crash=0
  if(input.auto||!handling.car)s.throttle=Math.max(0,throttle)
  for(let i=0;i<steps;i++){
    const turn=handling.car&&!input.auto?handling.car(s,k,t,input,spring(s,t)):plain(s,k,t,throttle,steer,handbrake,boost)
    // Bound both translation and rotation of the outermost corner.
    const count=Math.max(1,Math.ceil(t*(Math.abs(s.v)+Math.abs(turn)*k.length*.6)/.18))
    if(!s.v)continue
    for(let j=0;j<count;j++){
      const ds=s.v*t/count,u=Math.sin(s.course),v=-Math.cos(s.course)
      const [a,b]=s.pos,x=a+ds*u,z=b+ds*v,heading=wrap(s.heading+t*turn/count)
      let q=constrain(k,solve,x,z,heading,Math.abs(ds))
      // If steering would sweep the rear into a wall, still allow straight escape.
      if(turn&&(!q||((q[0]-a)*u+(q[1]-b)*v)/ds<.65)){
        const straight=constrain(k,solve,a+Math.sin(s.heading)*ds,b-Math.cos(s.heading)*ds,s.heading,Math.abs(ds))
        if(straight){q=straight;s.course=s.heading}
        else if(q)s.heading=heading
      }else if(q)s.heading=heading
      let got=q?clip(((q[0]-a)*u+(q[1]-b)*v)/ds,0,1):0
      if(got<.98&&Math.abs(s.v)<4){
        const deep=wedged(k,solve,a,b,s.heading)
        if(deep>.02&&wedged(k,solve,x,z,heading)<deep-1e-4){q=[x,z];s.heading=heading;got=1}
      }
      if(q)s.pos=q
      if(got<.98){
        if(q&&!input.auto&&handling.graze?.(s,q[0]-x,q[1]-z,got)){s.spin+=ds*got/k.wheel;continue}
        const loss=Math.abs(s.v)*(1-got)
        const hit=collision(s,q?q[0]-x:0,q?q[1]-z:0,loss)
        crash=Math.max(crash,hit)
        if(hit<=3)s.v*=got
        s.course=s.heading
        if(throttle&&got<.7&&hit<3)scrape(k,s,solve,t,throttle,steer)
        break
      }
      s.spin+=ds/k.wheel
    }
  }
  return {moved:Math.hypot(s.pos[0]-start[0],s.pos[1]-start[1]),crash}
}
