// Four-strokes. Limits in crank rpm, pipe and collector modes in Hz.
// The small taxi has three cylinders. The long stroke singles idle much
// farther apart than a six cylinder bus, even when the wheel speeds agree.
export const engines={
  taxi:   {idle:920,limit:5100,cyl:3,pipe:182,box:338},
  petrol: {idle:820,limit:4800,cyl:4,pipe:163,box:304},
  jeep:   {idle:780,limit:3400,cyl:4,pipe:149,box:255,diesel:true},
  micro:  {idle:740,limit:3100,cyl:4,pipe:153,box:223,diesel:true},
  truck:  {idle:630,limit:2280,cyl:6,pipe:101,box:213,diesel:true},
  scooter:{idle:1680,limit:7540,cyl:1,pipe:122,box:425,belt:true},
  moto:   {idle:1480,limit:8240,cyl:1,pipe:181,box:331},
  classic:{idle:930,limit:4380,cyl:1,pipe:82,box:205}
}
export const bands=6
const clip=x=>Math.min(1,Math.max(0,x))
export const anchor=(m,i)=>m.idle*(m.limit/m.idle)**(i/bands)
export const sample=(key,i,on)=>'pipe'+key+i+on
const gears=[.23,.414,.64,.863,1.24]

// A held key at the speed cap is no longer a wide-open throttle. Track
// wheel acceleration and hill load, with a slower release than attack.
export function gearbox(){
  let last,gear,rpm,speed,torque,shift,steady,t,boost,limiting
  return function step(kind,key,v,top,pedal,hill,dt,chosen){
    const m=engines[key],u=v/top
    if(kind!==last){
      last=kind;gear=shift=torque=steady=t=boost=limiting=0;rpm=m?.idle;speed=v
      while(u>gears[gear])gear++
    }
    const acc=(v-speed)/Math.max(.001,dt)
    speed=v;t+=dt
    steady+=((Math.abs(acc)<.4&&v>1?1:0)-steady)*(1-Math.exp(-dt*2.8))
    const work=pedal*(1-.84*steady*(1-.72*hill))
    torque+=(work-torque)*(1-Math.exp(-dt*(work>torque?12:6)))
    if(!m)return {torque,steady}
    const prev=gear
    // Follow the player’s transmission. Other traffic has a speed estimate.
    if(!m.belt&&chosen!=null)gear=chosen
    else if(!m.belt){
      while(u>gears[gear]&&gear<gears.length-1)gear++
      while(gear&&u<gears[gear-1]-.068)gear--
    }
    const change=prev!==gear
    if(change)shift=gear>prev?1:.53
    const launch=clip(v/2.7)
    // The clutch slips away from rest. A scooter's variator holds the
    // power band while its belt climbs, then settles as the throttle shuts.
    const drive=m.belt?(.52*clip(u*3.8)+.26*clip(u)+.21*torque)*launch:
      Math.max(.28*torque, .985*u/gears[gear]-.047*(1-torque))
    // Brief fuel cut when boosting beyond the highest ratio, followed by
    // a taller effective ratio. Do not chatter against the limiter at speed.
    limiting=drive>.987?limiting+dt:0
    const limit=clip((drive-.987)*32)
    const cut=limit*clip(1-limiting/.34)
    const goal=m.idle+(m.limit-m.idle)*(clip(drive)-limit*.07-.032*cut*Math.sin(t*28))
    rpm+=(goal-rpm)*(1-Math.exp(-dt*(change||shift>0?20:m.belt?6:11)))
    const drift=.52*Math.sin(5.9*t)+.29*Math.sin(t*11.72)+.19*Math.sin(t*2.13)
    const rev=clip((rpm-m.idle)/(m.limit-m.idle))
    const crank=rpm*(1+drift*(.032-.022*launch))
    const overrun=(1-pedal)*launch*rev
    boost+=(rev*torque-boost)*(1-Math.exp(-dt*3))
    const power=(1-.74*shift)*(1-.5*cut)
    shift=Math.max(0,shift-dt*(m.cyl===1?8:5))
    return {m,crank,rev,torque,power,change,steady,overrun,boost}
  }
}

// Only the two neighbouring anchors can contribute. Keep both inside the
// pitch window throughout the overlap. Parity retains the same source as
// its neighbour changes on either side.
export function exhaust({m,crank,torque},key,voice,gain,cut){
  const pos=bands*Math.log(crank/m.idle)/Math.log(m.limit/m.idle)
  const lo=Math.max(0,Math.min(bands-1,Math.floor(pos)))
  const l=anchor(m,lo),h=anchor(m,lo+1)
  const blend=clip((crank-Math.max(l,.8*h))/(Math.min(h,1.2*l)-Math.max(l,.8*h)))
  for(let i=lo;i<=lo+1;i++){
    const speed=i===lo?1-blend:blend
    const pitch=Math.max(.8,Math.min(1.2,crank/(i===lo?l:h)))
    for(let on=0;on<2;on++){
      const level=gain*Math.sqrt(speed*(on?torque:1-torque))
      voice('exhaust'+(i%2)+on,level>.002?sample(key,i,on):null,level,pitch,cut,-.075,.027)
    }
  }
}
