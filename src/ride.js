import {handling} from './handling.js'
import {collision,spring} from './crash.js'
// Arcade handling for two wheels, shared by the game and the tests.
// top/boost: m/s. accel, brake: m/s². radius: tightest turn. grip: cornering m/s².
// Kerb mass (kg), metre wheel radius and tuning for the corresponding rider rig.
const bike=(family,label,mass,wheel,top,boost,accel,brake,radius,grip,lift)=>({family,label,mass,wheel,top,boost,accel,brake,radius,grip,lift})
export const BIKES={
  commuter:bike('moto','125 commuter',119,.312,18,22,6.2,10,2.94,9,.27),
  classic:bike('moto','classic 350',192,.331,21,25,6.9,10,3.6,9.4,.24),
  dirt:bike('moto','trail bike',127,.35,20,24,7.6,10.5,3,10,.49),
  cruiser:bike('moto','cruiser',228,.312,22,26,6.7,10.3,4,9,.19),
  // Close-up machines (src/bikes-pro.js). `saddle` lifts the rider, `tune` is the beat and pitch of the engine.
  gorkha:{...bike('moto','Gorkha 350',187,.325,21,25,6.9,10,3.6,9.4,.24),pose:'upright',saddle:0,tune:[.62,.80]},
  baagh:{...bike('moto','Baagh 220',160,.31,23,28,8.3,11,3.2,10.4,.40),tune:[1.05,1.02]},
  sathi:{...bike('moto','Sathi 100',112,.303,17,20.5,5.8,9.6,2.85,8.9,.20),pose:'upright',saddle:0,tune:[1.12,1.14]},
  danfe:{...bike('moto','Danfe 250',128,.343,22,26,8.6,10.6,3,10,.55),pose:'upright',saddle:.1,tune:[.86,.96]},
  himal:{...bike('moto','Himal 200',157,.333,21,25,7.6,10.4,3.1,9.8,.40),pose:'upright',saddle:.04,tune:[.94,.94]},
  // Left grip centre and outward axis in the unsteered bike frame. Mirror x for the right grip.
  // Chari and Maiti [.2935,1.109,.1335] [.919500,.031983,-.391787]
  chari:{...bike('scooter','Chari 110',103,.226,16,19,5.8,9.4,2.8,9,.17),tune:[1,1.07]},
  maiti:{...bike('scooter','Maiti 125',106,.226,16,19.5,5.9,9.6,2.85,9,.18),tune:[1,.95]},
  // Naag and Yak [.317,1.031,.197] [.893931,-.119191,-.432067] (independent of saddle height)
  naag:{...bike('moto','Naag 200',159,.305,23,28,8.2,11,3.2,10.4,.42),pose:'upright',saddle:.03,tune:[1.15,1.14]},
  yak:{...bike('moto','Yak 150',135,.3,20,24,7.1,10.3,3,9.9,.33),pose:'upright',saddle:0,tune:[1.07,.98]},
  electric:bike('scooter','electric scooter',97,.245,14,17,6,9.4,2.65,9,.14),
  mountain:bike('cycle','mountain bike',14,.35,9,12.6,3.6,7.6,2.5,7.9,0),
  roadster:bike('cycle','roadster',18,.35,7.3,10,2.85,6.8,2.7,7,0),
  vendor:bike('cycle','market bicycle',44,.35,6.2,8.5,2.3,6.4,2.9,6.6,0),
  cycle:{label:'bicycle',top:8.5,boost:12,accel:3.4,brake:7,radius:2.6,grip:7.5,lift:0},
  scooter:{label:'scooter',top:15,boost:18.5,accel:5.6,brake:9,radius:2.9,grip:9,lift:.24},
  cargo:{label:'delivery scooter',top:14,boost:17,accel:5,brake:9,radius:3,grip:8.6,lift:.2},
  moto:{label:'sport 200',mass:151,top:22,boost:27,accel:8.6,brake:11,radius:3.2,grip:10.5,lift:.46},
  rickshaw:{label:'cycle rickshaw',wheel:.353,top:4.1,boost:5.4,accel:1.7,brake:5,radius:3.35,grip:4,lift:0}
}
const FRONT=.62,R=.38
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
export const mountUp=(kind,pos,heading)=>({kind,family:BIKES[kind].family,wheel:BIKES[kind].wheel,pos:pos.slice(),heading,course:heading,v:0,steer:0,lean:0,lift:0,skid:0,roll:0,slope:0,throttle:0,braking:false})
function plain(r,k,dt,{throttle=0,steer=0,drift=false,boost=false},going,trike){
  r.turn=r.wobble=0
  if(trike)drift=false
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
  if(!trike)r.lean+=(clamp(Math.atan(turn*r.v/9.8),-.78,.78)-r.lean)*(1-Math.exp(-dt*7))
  const lift=boost&&throttle>.4&&going>1.5&&Math.abs(r.steer)<.75?k.lift*Math.min(1,1.35-going/k.boost*.7):0
  r.lift+=(lift-r.lift)*(1-Math.exp(-dt*(lift?3.4:6)))
}
function swing(r,dt,steer,solve,rear,trike){
  // How far the frame is from standing free one step on, in this direction.
  const blocked=h=>{
    const u=Math.sin(h),v=-Math.cos(h),x=r.pos[0]+u*.12,z=r.pos[1]+v*.12
    let sum=0
    for(const [d,w] of [[FRONT,R],[-rear,trike?.73:R],[0,.36]]){
      const a=x+u*d,b=z+v*d,q=solve(a,b,w)
      sum+=q?Math.hypot(q[0]-a,q[1]-b):1
    }
    return sum
  }
  const now=blocked(r.heading)
  if(now<1e-4)return
  let side=Math.abs(steer)>.15?Math.sign(steer):0
  if(!side){
    const left=blocked(r.heading-.5),right=blocked(r.heading+.5)
    if(Math.min(left,right)>now-.02||Math.abs(left-right)<.01)return
    side=left<right?-1:1
  }
  const h=wrap(r.heading+side*1.5*dt),fx=Math.sin(h),fz=-Math.cos(h)
  // The nose gives way by as much as the wall asks.
  const a=r.pos[0]+fx*FRONT,b=r.pos[1]+fz*FRONT,q=solve(a,b,R)
  if(!q)return
  const du=q[0]-a,dv=q[1]-b,give=Math.hypot(du,dv)<.08
  const x=r.pos[0]+(give?du:0),z=r.pos[1]+(give?dv:0)
  // Never at the price of putting the middle or the back wheel into a wall.
  const free=(d,w)=>{const p=solve(x+fx*d,z+fz*d,w);return p&&Math.hypot(p[0]-x-fx*d,p[1]-z-fz*d)<.01}
  if(!free(FRONT,R)||!free(0,.36)||!free(-rear,trike?.73:R))return
  r.pos=[x,z];r.heading=r.course=h
}
// `solve(x,z,r)` returns the closest clear point, or null. Returns the speed lost
// in a crash, so the caller can make a noise about it.
export function rideStep(r,dt,input,solve){
  const k=BIKES[r.kind],going=Math.abs(r.v),trike=r.kind==='rickshaw',rear=trike?1:.6
  let crash=0,safe=r.heading
  if(!trike&&!input.auto&&handling.bike)crash=handling.bike(r,k,dt,input,spring(r,dt))
  else plain(r,k,dt,input,going,trike)
  // Move in short hops so a fast bike cannot jump through a wall.
  const hops=Math.max(1,Math.ceil(Math.abs(r.v)*dt/.15)),start=r.pos
  for(let i=0;i<hops&&r.v;i++){
    const ds=r.v*dt/hops,cx=Math.sin(r.course),cz=-Math.cos(r.course),fx=Math.sin(r.heading),fz=-Math.cos(r.heading)
    const x=r.pos[0]+cx*ds,z=r.pos[1]+cz*ds
    const a=solve(x+fx*FRONT,z+fz*FRONT,R),b=solve(x-fx*rear,z-fz*rear,trike?.73:R)
    let ok=!!a&&!!b,nx=x,nz=z
    if(ok){
      const dx=a[0]-b[0],dz=a[1]-b[1],len=Math.hypot(dx,dz)||1,side=wrap(Math.atan2(dx,-dz)-r.heading)
      const scraped=Math.hypot(a[0]-x-fx*FRONT,a[1]-z-fz*FRONT)+Math.hypot(b[0]-x+fx*rear,b[1]-z+fz*rear)
      // The frame is solid too, or the bike could straddle a corner.
      const mid=solve(x,z,.36),cut=mid?Math.hypot(mid[0]-x,mid[1]-z):9
      if(!mid)ok=false
      else if(scraped>1e-6||cut>1e-6){
        // Hitting a wall turns the bike along it.
        r.heading=wrap(r.heading+clamp(side,-.2,.2));r.course=wrap(r.course+clamp(wrap(r.heading-r.course),-.3,.3))
        const t=rear/(FRONT+rear)
        nx=b[0]+dx*t;nz=b[1]+dz*t
        // Interpolating two corrected wheels changes the wheelbase.
        // Recheck the rigid frame after turning, including the handlebars.
        ok=false
        for(let pass=0;pass<4;pass++){
          const u=Math.sin(r.heading),v=-Math.cos(r.heading)
          let worst=0,ox=0,oz=0
          for(const [d,w] of [[FRONT,R],[0,.36],[-rear,trike?.73:R]]){
            const a=nx+u*d,b=nz+v*d,q=solve(a,b,w)
            if(!q){worst=Infinity;break}
            const depth=(q[0]-a)**2+(q[1]-b)**2
            if(depth>worst){worst=depth;ox=q[0]-a;oz=q[1]-b}
          }
          if(worst<1e-8){ok=true;break}
          if(!Number.isFinite(worst))break
          nx+=ox;nz+=oz
        }
        const got=((nx-r.pos[0])*cx+(nz-r.pos[1])*cz)/ds
        if(got<.985&&(input.auto||!handling.graze?.(r,nx-x,nz-z,got))){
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
    r.pos=[nx,nz];safe=r.heading
  }
  r.heading=safe
  // Held fast with the nose against a corner or a parked bike: walk it round, the way one
  // steers, or else the way that opens up. A plain wall head-on stays a wall.
  if(input.throttle>0&&crash<1&&Math.abs(r.v)<.9&&Math.hypot(r.pos[0]-start[0],r.pos[1]-start[1])<.25*dt)swing(r,dt,input.steer??0,solve,rear,trike)
  r.roll+=r.v*dt
  return {moved:Math.hypot(r.pos[0]-start[0],r.pos[1]-start[1]),crash}
}
