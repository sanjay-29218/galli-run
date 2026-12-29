// Manual controls. Loaded with the vehicle rigs after Play. Distances in m,
// yaw rates in rad/s, grip in m/s². Auto uses its original controller model.
const clip=(x,a,b)=>Math.max(a,Math.min(b,x))
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
const ease=(dt,hz)=>1-Math.exp(-dt*hz)
// Tightest centre radius, lateral acceleration, rack response, suspension
// frequency, roll per g, dive per g. Long overhangs need room at both ends.
const chassis={
  taxi:[4.15,9.2,7.6,13,.072,.053],hatch:[4.35,9.8,8,14,.063,.049],
  sedan:[4.5,9.6,7.5,14,.061,.048],suv:[4.65,9,6.7,12,.083,.061],
  jeep:[4.95,8.3,6,10,.103,.068],micro:[5.4,7.5,5,9,.097,.057],
  bus:[9.7,5.3,3.6,7,.127,.047],private:[8.1,5.9,4,7.8,.122,.05],
  tempo:[3.85,6.8,5.6,10,.105,.062],tipper:[7.7,5.7,3.8,8,.106,.054],
  pickup:[5.25,8.6,6.2,11,.085,.06],van:[5,7.8,5.6,10,.091,.058],
  police:[5.1,9.2,6.7,12,.078,.056]
}
// Keep the street fleet and Auto on their original limits.
const manual={
  sedan:{top:22.8,boost:29.8,accel:5.9,brake:10.8},
  suv:{top:22.5,boost:29,accel:5.6,brake:10.2},
  jeep:{top:22,boost:28,accel:5,brake:9.2},
  tipper:{top:15.5,boost:19,accel:2.65,brake:7.2}
}
function traction(r,{wet=0,ground}){
  r.loose=ground==='dirt'||ground==='grass'
  r.wet=wet
  return (r.loose?.69:1)-wet*(ground==='stone'?.36:.26)
}
// A damped suspension. Integrate velocity as well as displacement so the
// body keeps travelling briefly when the driver lifts off the brake.
function spring(r,key,rate,target,hz,dt){
  const v=((r[rate]||0)+(target-r[key])*hz*hz*dt)/(1+1.32*hz*dt)
  r[rate]=v;r[key]+=v*dt
}
function pull(r,spec,dt,input,mu,lock,bike){
  const k=manual[r.kind]??spec
  const {boost,throttle=0}=input,v=r.v,speed=Math.abs(v),top=boost?k.boost:k.top
  const brake=v*throttle<0,load=brake?0:Math.abs(throttle)
  r.braking=!!lock||brake
  const power=k.accel*(boost?(bike?1.35:1.28):1)*clip((bike?2.4:2.5)*(1-speed/top)+(bike?.12:.42),0,1)
  const drive=throttle<0?(bike?2.4:3.5):power
  const spin=r.loose&&load>.6?clip((drive*load-3)/6,0,1)*clip(1-speed/10,0,1):0
  r.wheelspin=spin
  // Build torque progressively off the line. Keep cruising speeds and
  // initial braking authority independent of this clutch take-up.
  r.throttle=load>r.throttle?r.throttle+(load-r.throttle)*ease(dt,spec.big?7:12):load
  const launch=throttle>0?(.66+.34*Math.min(1,speed/10))*r.throttle/(load||1):1
  const drag=(throttle?.14:bike?.7:1.25)+.0016*v*v+(v>top?2:0)+(r.loose?.38:0)
  const stop=(brake?k.brake*Math.abs(throttle):0)+(lock?(bike?5.2:5.7):0)
  const force=throttle*drive*launch*(1-spin*.38)*(lock?.24:1)
  const next=brake?v:v+force*dt
  r.v=clip(Math.sign(next)*Math.max(0,Math.abs(next)-dt*(drag+Math.min(stop,k.brake)*mu)),bike?-1.9:-5,Math.max(v,top))
}
function car(r,k,dt,input,kick){
  const {steer=0,quick=1,reach=1,handbrake=input.drift}=input,v=r.v,speed=Math.abs(v)
  const [radius,grip,rack,hz,roll,dive]=chassis[r.kind],mu=traction(r,input)
  pull(r,k,dt,input,mu,handbrake,false)
  const returning=steer*r.steer<0||Math.abs(steer)<Math.abs(r.steer)
  r.steer+=(steer-r.steer)*ease(dt,quick*(returning?Math.max(11,rack*1.8):rack/(1+speed*.039)))
  // Steering lock falls with speed. In a slide the rear can break away
  // while the front tyres still point into the turn.
  const lock=handbrake?clip((speed-2)/4,0,1):0
  const curvature=r.steer*Math.min(1/radius,grip*reach/Math.max(1,v*v))
  r.wheelSteer=Math.atan(k.wheelbase*curvature)/.49
  const limit=grip*reach*mu/Math.max(speed,1)
  const yaw=clip(curvature*v,-limit,limit)*(1+lock*(k.big?.35:.83))
  const turn=kick+yaw,h=r.heading+dt*turn
  const bite=(k.big?12:16)*mu*mu*(1-.86*lock)
  const slip=speed<1?0:clip(wrap(h-r.course)*Math.exp(-dt*bite),-.74,.74)
  r.course=wrap(h-slip)
  r.skid=Math.max(r.wheelspin,clip((Math.abs(slip)-.082)*3+lock*.45,0,1))
  r.turn=yaw
  spring(r,'roll','rollRate',-clip(yaw*v/9.81,-1,1)*roll,hz,dt)
  spring(r,'pitch','pitchRate',clip((v-r.v)/(dt*9.81),-1,1)*dive,hz*1.12,dt)
  return turn
}

function bike(r,k,dt,input,kick){
  const {steer=0,quick=1,reach=1,drift,boost,throttle=0}=input,v=r.v,speed=Math.abs(v),mu=traction(r,input)
  pull(r,k,dt,input,mu,drift,true)
  const slow=clip(1-speed/3.5,0,1)*Math.min(1,speed*1.8)
  const balance=Math.sin(r.roll*5.2)*slow
  r.steer+=(steer-r.steer)*ease(dt,quick*(steer*r.steer<0||Math.abs(steer)<Math.abs(r.steer)?11:5/(1+speed*.045)))
  const lock=drift?clip((speed-2)/4,0,1):0
  const turn=kick+(r.steer+.072*balance)*Math.min(speed/k.radius,k.grip*reach*mu/Math.max(speed,.1),1.9)*Math.sign(v)*(1+.69*lock)
  r.turn=turn;r.heading=wrap(r.heading+dt*turn)
  const slip=speed<1?0:clip(wrap(r.heading-r.course)*Math.exp(-dt*14*mu*mu*(1-.89*lock)),-1,1)
  r.course=wrap(r.heading-slip)
  r.skid=Math.max(r.wheelspin,clip((Math.abs(slip)-.11)*2.4+lock*.42,0,1))
  const lean=clip(Math.atan(turn*v/9.81),-.78,.78)+balance*.047
  spring(r,'lean','bankRate',lean,13,dt)
  const lift=boost&&throttle>.4&&speed>1.5&&Math.abs(r.steer)<.75?k.lift*Math.min(1,1.35-speed/k.boost*.7):0
  const dive=r.braking?clip((v-r.v)/dt,0,11)*.004:0
  r.lift+=(lift-dive-r.lift)*ease(dt,dive?13:lift?3.4:6)
  r.rearSpin=(r.rearSpin||0)+dt*(r.wheelspin*8-lock*v)
  r.wobble=balance*.06
  // Only a sustained rear lock and a large sideways velocity can throw
  // the rider. Feed the ordinary fall path, including health and recovery.
  if(lock&&speed>9&&Math.abs(slip)>.58&&Math.abs(r.lean)>.54){
    r.v=0
    return speed
  }
  return 0
}

// A crest under the wheelbase leaves the tyres briefly unloaded. Use the
// session's ordinary flight/landing integration, never change the floor.
function crest(r,slope){
  if(r.type!=='bike'||r.kind==='rickshaw'||r.v<6||slope>0||r.slope<.045)return 0
  return Math.min(1.7,r.v*r.slope)
}
// Retain the part of velocity parallel to the wall. Leave the solid body
// at its tested heading. The tyres can pull it back out of the slide.
function graze(r,dx,dz,got){
  if(got<.7)return false
  const n=Math.hypot(dx,dz)
  if(n<1e-6)return false
  const x=dx/n,z=dz/n,s=Math.sin(r.course),c=Math.cos(r.course)
  const normal=x*s-z*c
  if(Math.abs(normal)>.47||Math.abs(normal*r.v)>7)return false
  r.course=Math.atan2(s-x*normal,c+z*normal)
  r.v*=Math.sqrt(1-normal*normal)
  r.skid=Math.max(r.skid,Math.abs(normal))
  return true
}
function trail(r,k,dt,y,fx,quality,night){
  const speed=Math.abs(r.v),spray=r.wet>.22
  if(speed<3||!spray&&!r.loose)return
  r.puffs=(r.puffs||0)+dt*quality*Math.min(25,speed*1.6)
  if(r.puffs<1)return
  r.puffs%=1
  const s=Math.sin(r.heading),c=Math.cos(r.heading),back=(k.wheelbase||1.25)*.5*Math.sign(r.v)
  const w=(k.width||0)*.4,burst=Math.min(1,speed/15)
  for(let i=-1;i<=1;i+=2){
    const v=i*(.25+Math.random())*(spray?1.35:.65),a=Math.random()
    fx.puff({x:r.pos[0]-s*back+c*i*w,y:y+.075,z:r.pos[1]+c*back+s*i*w,
      vx:c*v-s*r.v*.09,vz:s*v+c*r.v*.09,vy:(spray?1.35:.78)*a*burst,
      age:0,end:(spray?.34:.65)*(.75+.5*a),dust:true,size:(spray?.25:.45)*(.5+.5*burst)*(.7+.6*a),
      colour:night>.5?(spray?0x46505c:0x55473e):spray?0x9ca7ad:0xbc986e})
    if(!w)break
  }
}
export const handling={car,bike,crest,graze,trail}
