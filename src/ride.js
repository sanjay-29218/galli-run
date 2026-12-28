import {collision,spring} from './crash.js'
// Arcade handling for two wheels, shared by the game and the tests.
// top/boost: m/s. accel, brake: m/s². radius: tightest turn. grip: cornering m/s².
export const BIKES={
  cycle:{label:'bicycle',top:8.5,boost:12,accel:3.4,brake:7,radius:2.6,grip:7.5,lift:0},
  scooter:{label:'scooter',top:15,boost:18.5,accel:5.6,brake:9,radius:2.9,grip:9,lift:.24},
  cargo:{label:'delivery scooter',top:14,boost:17,accel:5,brake:9,radius:3,grip:8.6,lift:.2},
  moto:{label:'motorcycle',top:22,boost:27,accel:8.6,brake:11,radius:3.2,grip:10.5,lift:.46}
}
const FRONT=.62,REAR=.6,R=.34
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
export const mountUp=(kind,pos,heading)=>({kind,pos:pos.slice(),heading,course:heading,v:0,steer:0,lean:0,lift:0,skid:0,roll:0,slope:0,throttle:0,braking:false})
// `solve(x,z,r)` returns the closest clear point, or null. Returns the speed lost
// in a crash, so the caller can make a noise about it.
export function rideStep(r,dt,{throttle=0,steer=0,drift=false,boost=false},solve){
  const k=BIKES[r.kind],going=Math.abs(r.v)
  // Keys are all or nothing, so the bars swing in gradually, slower at speed, and come
  // straight back when let go or when changing sides.
  const away=steer&&Math.sign(steer)===Math.sign(r.steer||steer)&&Math.abs(steer)>Math.abs(r.steer)
  r.steer+=(steer-r.steer)*(1-Math.exp(-dt*(away?4.6/(1+going*.045):11)))
  const top=boost?k.boost:k.top
  let force=0
  if(throttle>0)force=r.v<0?k.brake:r.v<top?k.accel*Math.min(1,2.4*(1-r.v/top)+.12)*throttle*(boost?1.35:1):-2
  else if(throttle<0)force=r.v>.25?-k.brake*-throttle:r.v>-1.9?-2.4:0
  r.throttle=Math.max(0,throttle);r.braking=drift||throttle<0&&r.v>.25
  r.v+=force*dt
  // Rolling and air drag, and the locked rear wheel.
  const slow=((throttle?.12:.7)+.0018*r.v*r.v+(drift?5.2:0))*dt
  r.v=Math.abs(r.v)<=slow&&!throttle?0:r.v-Math.sign(r.v)*Math.min(slow,Math.abs(r.v))
  const turn=spring(r,dt)+r.steer*Math.min(going/k.radius,k.grip/Math.max(going,.1),1.9)*Math.sign(r.v||1)*(drift?1.6:1)
  r.heading=wrap(r.heading+turn*dt)
  // The bike keeps sliding where it was going until the tyres bite.
  const slip=wrap(r.heading-r.course)
  r.course=going<1?r.heading:wrap(r.course+slip*(1-Math.exp(-dt*(drift?1.9:14))))
  r.skid=going>4?clamp((Math.abs(slip)-.12)*2.4,0,1):0
  if(drift&&going>5)r.skid=Math.max(r.skid,.5)
  r.lean+=(clamp(Math.atan(turn*r.v/9.8),-.78,.78)-r.lean)*(1-Math.exp(-dt*7))
  const lift=boost&&throttle>.4&&going>1.5&&Math.abs(r.steer)<.75?k.lift*Math.min(1,1.35-going/k.boost*.7):0
  r.lift+=(lift-r.lift)*(1-Math.exp(-dt*(lift?3.4:6)))
  // Move in short hops so a fast bike cannot jump through a wall.
  const hops=Math.max(1,Math.ceil(Math.abs(r.v)*dt/.15)),start=r.pos;let crash=0
  for(let i=0;i<hops&&r.v;i++){
    const ds=r.v*dt/hops,cx=Math.sin(r.course),cz=-Math.cos(r.course),fx=Math.sin(r.heading),fz=-Math.cos(r.heading)
    const x=r.pos[0]+cx*ds,z=r.pos[1]+cz*ds
    const a=solve(x+fx*FRONT,z+fz*FRONT,R),b=solve(x-fx*REAR,z-fz*REAR,R)
    let ok=!!a&&!!b,nx=x,nz=z
    if(ok){
      const dx=a[0]-b[0],dz=a[1]-b[1],len=Math.hypot(dx,dz)||1,side=wrap(Math.atan2(dx,-dz)-r.heading)
      const scraped=Math.hypot(a[0]-x-fx*FRONT,a[1]-z-fz*FRONT)+Math.hypot(b[0]-x+fx*REAR,b[1]-z+fz*REAR)
      // The frame is solid too, or the bike could straddle a corner.
      const mid=solve(x,z,.3),cut=mid?Math.hypot(mid[0]-x,mid[1]-z):9
      if(!mid)ok=false
      else if(scraped>1e-6||cut>1e-6){
        // Hitting a wall turns the bike along it.
        r.heading=wrap(r.heading+clamp(side,-.2,.2));r.course=wrap(r.course+clamp(wrap(r.heading-r.course),-.3,.3))
        const t=REAR/(FRONT+REAR)
        nx=b[0]+dx*t;nz=b[1]+dz*t
        const c=solve(nx,nz,.3)
        if(c)[nx,nz]=c
        else{nx=x;nz=z;ok=false}
        const got=((nx-r.pos[0])*cx+(nz-r.pos[1])*cz)/ds
        if(got<.985){
          const loss=Math.abs(r.v)*(1-clamp(got,0,1))
          const hit=collision(r,nx-x,nz-z,loss)
          crash=Math.max(crash,hit)
          if(hit<=3)r.v*=clamp(got,0,1)
          else break
        }
        ok&&=Math.hypot(nx-r.pos[0],nz-r.pos[1])<=Math.abs(ds)*2+.06&&len>.7
      }
    }
    if(!ok){const hit=collision(r,0,0,Math.abs(r.v));crash=Math.max(crash,hit);if(hit<=3)r.v*=-.15;break}
    r.pos=[nx,nz]
  }
  r.roll+=r.v*dt
  return {moved:Math.hypot(r.pos[0]-start[0],r.pos[1]-start[1]),crash}
}
