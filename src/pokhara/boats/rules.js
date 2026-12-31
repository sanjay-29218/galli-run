// Small craft at the south jetty. Distances in metres, angles in radians.
// The display boats remain on their racks and lines. A hire returns to the
// boatman at any landing, just like the doonga. No money or saved state.
import {boardBoat} from '../activities.js'

const {sin,cos,abs,PI,min,max}=Math
const cycle=2*PI
const ease=(x,to,rate,dt)=>x+(to-x)*(1-Math.exp(-rate*dt))
const clamp=x=>min(1,max(-1,x))
function stations(length,beam,taper){
  const n=Math.ceil(length/.32)
  const sections=Array.from({length:2*n+1},(_,i)=>{
    const u=(i-n)/n
    return [u*length,beam*taper(abs(u))+.035]
  })
  // A narrow mooring post can fit between a pair of floats, but cannot
  // pass through the front crossbar or the paddlewheel between them.
  for(let b=sections[0][1]-.31;b>0;b-=.31)sections.push([length,b],[-length,b])
  if(sections[0][1]>.16)sections.push([length,0],[-length,0])
  return sections
}

// One full turn of the shaft is a pair of strokes. Positive sine puts the
// left blade down. Its thrust turns the bow right, the right blade left.
// A steering stroke is a stronger pull on one side and a draw on the other.
export function stroke(r){
  const power=max(abs(r.pull),abs(r.helm))
  const side=sin(r.stroke),reach=cos(r.stroke),work=min(1,power*7)
  const yaw=-.63*reach*work*clamp(4*(r.pull*(1-.44*abs(r.helm))+.77*r.helm*side))
  const tilt=-.975*side*work
  const x=.091*side*work,y=.585+.128*work,z=.171+.036*work
  const u=cos(yaw)*cos(tilt),v=sin(tilt),w=-sin(yaw)*cos(tilt)
  // Centre-to-tip distance is also used by the rendered paddle. Roll
  // changes the depth of the working blade, including in a hard turn.
  const tip=1.24*Math.sign(side)
  const depth=-(y+v*tip)*cos(r.roll)-(x+u*tip)*sin(r.roll)
  return {side,yaw,tilt,x,y,z,u,v,w,force:min(1,max(0,depth/.315))}
}
function paddle(r,t,brake){
  const effort=max(abs(r.pull),abs(r.helm))
  r.stroke=(r.stroke+t*min(1,effort*5)*(3.6+1.5*effort))%cycle
  const {side,force}=stroke(r)
  const bias=r.helm*Math.sign(side)
  const thrust=r.pull*(1-.44*abs(r.helm))+.77*bias
  const blade=brake?0:force*thrust
  r.v+=t*(4.9*blade-r.v*(.14+.087*abs(r.v)+(brake?3.4:0)))
  // A short lever on a normal stroke, a wide sweep when turning.
  const torque=force*(.28*side*r.pull+2.8*r.helm)
  r.turn=ease(r.turn,brake?0:torque,3.5,t)
  r.roll=ease(r.roll,.21*clamp((r.turn*.115-.058*side*effort)/.21),7,t)
}

// A rudder needs water flowing past it and steers the other way in reverse.
function rudder(r,t,brake,rate){
  r.turn=ease(r.turn,brake?0:rate*r.helm*clamp(r.v/1.3),3.8,t)
}
function pedal(r,t,brake){
  const effort=brake?0:r.pull
  r.stroke=(r.stroke+t*(3.9*effort+.42*r.v))%cycle
  r.v+=t*(effort*(effort<0?.76:1.1)-r.v*(.4+.12*abs(r.v)+(brake?2.7:0)))
  rudder(r,t,brake,.6)
  r.roll=ease(r.roll,.018*r.turn,4,t)
}

// One breeze across Phewa, measured in the same compass frame as heading.
// Ease the boom downwind and sheet in when pointing upwind. Hold the tack
// through a small dead band so the rig doesn't chatter when running dead aft.
export const breeze=-2.73
function sail(r,t,brake){
  const angle=r.heading-breeze,across=sin(angle),along=cos(angle)
  const forward=brake?0:max(0,r.pull),reach=abs(across)
  if(abs(across)>.07||!r.tack)r.tack=across<0?-1:1
  const trim=r.tack*(.09+(.5+.5*along)*1.19)
  r.boom=ease(r.boom??0,trim,3.65,t)
  const pressure=min(1,max(0,(along+.96)*2.6))
  r.fill=ease(r.fill??0,forward*pressure*min(1,abs(r.boom)*5),5.5,t)
  // Best speed on a reach. A little assisted headway keeps the tiller
  // working in irons. Backing the sail lets beginners reverse off a bank.
  const drive=forward*.48+r.fill*(.91+.56*reach)+min(0,r.pull)*.65
  r.v+=t*((brake?0:drive)-r.v*(.27+.102*abs(r.v)+(brake?2.95:0)))
  rudder(r,t,brake,.74)
  r.roll=ease(r.roll,-.14*r.fill*across+.03*r.turn,3.4,t)
}

const jetty=(x,z,ashore)=>({name:'Barahi Ghat',water:[x,z],ashore})
export const hires=[
  {kind:'kayak',label:'Paddle a kayak',point:[-1294.6,199.6],radius:3.8,
    // Pass between the two sailing boats, south of the waiting pilgrim ferry.
    slip:jetty(-1305.1,205.35,[-1297,201.1]),heading:-2.26,
    hull:stations(1.53,.335,u=>1-u**2.4),drive:paddle,
    help:touch=>touch?'Push to paddle · Steer with stick':'W/S paddle · A/D sweep · Space brake'},
  {kind:'pedalo',label:'Ride a pedal boat',point:[-1310.7,198.6],radius:3.45,
    slip:jetty(-1310.7,206.25,[-1310.7,198.6]),heading:-2.74,camera:[4.23,2.37,.68],
    hull:stations(1.49,.82,u=>1-.31*u**4),drive:pedal,
    help:touch=>touch?'Push to pedal · Steer with stick':'W/S pedal · A/D rudder · Space brake'},
  {kind:'dinghy',label:'Sail a dinghy',point:[-1320.1,198.6],radius:3.18,
    // Beyond the tip, clear of both legs of the ferry's curved approach.
    slip:jetty(-1324.35,197.2,[-1320.1,198.6]),heading:-1.86,camera:[6.87,2.23,1.45],eye:-.143,
    hull:stations(2.25,.79,u=>1-.92*u**2.7),drive:sail,
    help:touch=>touch?'Push to sail · Auto trim':'W sail · S reverse · A/D steer · Space brake · Auto trim'}
]
export const hire=craft=>boardBoat(.03,0,craft)
export function offer([x,z]){
  for(const craft of hires){
    if((x-craft.point[0])**2+(z-craft.point[1])**2<=craft.radius**2)
      return {point:craft.point,label:craft.label,craft,make:()=>hire(craft)}
  }
}
