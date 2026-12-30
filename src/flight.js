import {limitWing} from './survey.js'
// Metres, seconds and radians. y is skid/tyre height. Positive pitch is
// nose up, positive roll is a right bank. Rotor is a fraction of rated RPM.
// Ground traffic uses the cabin radius so the player can approach a door.
// Flight clearance includes the entire rotor, tail and wing envelope.
// `body` are the parts of the helicopter as drawn in aircraft.js, [ahead, radius, height of
// the underside]: rotor, nose, cabin, boom, tailplane, fin. The disc turns 2.94 m above the
// skids, over most stair towers, so a terrace with one is wide enough to land beside it.
export const CRAFT={
  heli:{label:'helicopter',top:54,boost:61,radius:1.43,clearance:7.45,
    body:[[0,5.45,2.93],[1.6,1.2,0],[.1,1.43,0],[-.8,1.3,0],[-2.3,.6,.9],[-3.6,.4,1.1],[-5.05,1.4,1.5],[-6.6,.6,.6]]},
  plane:{label:'light plane',top:68,boost:80,radius:1.33,clearance:6.1}
}
export const boardUp=(kind,pos,height,heading)=>({
  kind,pos:pos.slice(),y:height,heading,vx:0,vz:0,vy:0,pitch:0,roll:0,rotor:0,
  throttle:0,landed:true,agl:0,v:0,stall:0
})
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const relax=(a,b,k,t)=>a+(b-a)*(-Math.expm1(-k*t))
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const surface=(w,x,z)=>Math.max(w.ground(x,z),w.roof(x,z)??-Infinity)
const ceiling=700
const shape=r=>CRAFT[r.kind].body?.map(([ahead,w,low])=>[Math.sin(r.heading)*ahead,-Math.cos(r.heading)*ahead,w,low])

// Intercept an approaching map edge before the turn radius eats up the
// remaining space. Keep the turn going until the nose points back in.
function steering(r,steer,[west,north,east,south],wing){
  const [x,z]=r.pos,d=12+r.v*(r.kind==='heli'?2.8:4.6)
  if(wing){
    const [join,top,bottom]=wing
    if(z<top||z>bottom)east=join
    else if(x>join){north=top;south=bottom}
  }
  const u=Number(x-west<d)-Number(east-x<d),v=Number(z-north<d)-Number(south-z<d)
  if(!u&&!v||r.v<1)return steer
  const error=wrap(Math.atan2(u,-v)-r.heading)
  return Math.abs(error)>1.12?Math.sign(error):clamp(steer+error*.7,-1,1)
}

function controls(r,t,throttle,steer,climb,boost){
  const heli=r.kind==='heli',k=CRAFT[r.kind],top=boost?k.boost:k.top
  const airborne=!r.landed,clear=clamp(r.agl/2,0,1)
  let lift
  if(heli){
    r.rotor=relax(r.rotor,airborne||climb>0?1:.62,2.7,t)
    const turn=steer*(1.65-.93*clamp(r.v/55,0,1))
    r.heading=wrap(r.heading+turn*t)
    r.roll=relax(r.roll,steer*clear*(.09+.42*Math.min(1,r.v/38)),4,t)
    const forward=r.vx*Math.sin(r.heading)-r.vz*Math.cos(r.heading)
    const target=airborne?throttle*(throttle>0?top:19):0
    r.pitch=relax(r.pitch,clear*clamp(-target*.004+(forward-target)*.011,-.34,.19),4.5,t)
    const response=throttle?(throttle>0?.39:.72):1.25
    const dx=target*Math.sin(r.heading)-r.vx,dz=-target*Math.cos(r.heading)-r.vz
    const gain=Math.min(1-Math.exp(-response*t),t*(boost?22:17)/(Math.hypot(dx,dz)||1))
    r.vx+=dx*gain;r.vz+=dz*gain
    lift=climb>0?(r.rotor>.52?climb*(boost?21:15):0):climb*Math.min(12,1.2+1.8*r.agl)
  }else{
    // Rolling tyres steer directly. Aloft, banking trades lift for turn
    // rate. Power off gives a long glide followed by a forgiving stall.
    r.rotor=relax(r.rotor,.26+.74*Math.max(0,throttle),3,t)
    const drag=airborne?.65+r.v*.017:1.65+r.v*.035
    const force=throttle>0?throttle*(boost?8:6.5)*(1-.69*(r.v/top)**2):throttle*(airborne?6:10)
    const v=clamp(r.v+(force-drag)*t,0,Math.max(top,r.v-4*t))
    r.roll=relax(r.roll,steer*.79*clear,3.2,t)
    const turn=airborne?Math.tan(r.roll)*Math.min(.76,27/Math.max(v,1)):steer*Math.min(v*.17,1.1,11/(v||1))
    r.heading=wrap(r.heading+turn*t)
    r.vx=v*Math.sin(r.heading);r.vz=-v*Math.cos(r.heading)
    r.stall=airborne?clamp((27-v)/11,0,1):0
    const rotate=v>=28&&climb>0
    lift=airborne||rotate?(1-r.stall)*climb*Math.min(v*.225,15)-r.stall*7:0
    r.pitch=relax(r.pitch,airborne||rotate?.035+lift*.015:0,3.6,t)
  }
  r.vy=relax(r.vy,Math.min(lift,Math.max(0,ceiling-r.y)),heli?4:2.5,t)
  if(r.vy<0)r.vy=Math.max(r.vy,-1.2-1.7*r.agl)
}

// Sweep a conservative rotor/wing footprint. A roof is a floor only when
// approached from above. Never accept an unchecked push across a thin wall.
function move(r,t,w,bounds){
  const [x,z]=r.pos,[a,b,c,d]=bounds,rad=CRAFT[r.kind].clearance,body=shape(r)
  const dx=r.vx*t,dz=r.vz*t
  let u=clamp(x+dx,a,c),v=clamp(z+dz,b,d),crash=0
  if(w.wing)[u,v]=limitWing(u,v,w.wing)
  if(u!==x+dx)r.vx*=-.12
  if(v!==z+dz)r.vz*=-.12
  const free=(p,q)=>w.hit(p,q,Math.max(r.y,w.ground(p,q)),rad,body)
  const hit=free(u,v)
  if(hit!=null){
    let nx=hit?hit[0]-u:-dx,nz=hit?hit[1]-v:-dz
    const n=Math.hypot(nx,nz)||1
    nx/=n;nz/=n
    const impact=Math.max(0,-nx*r.vx-nz*r.vz)
    crash=impact
    r.vx+=nx*impact*1.13;r.vz+=nz*impact*1.13
    if(hit&&n<=Math.hypot(dx,dz)+.001){
      u=clamp(hit[0]+nx*.0001,a,c);v=clamp(hit[1]+nz*.0001,b,d)
      if(w.wing)[u,v]=limitWing(u,v,w.wing)
      if(free(u,v)!=null){u=x;v=z}
    }else{u=x;v=z}
  }
  const floor=surface(w,u,v)
  let y=Math.max(floor,Math.min(ceiling,r.y+r.vy*t))
  // When a wing overhangs a roof, keep it clear while the centre passes
  // the edge. Landing on open ground remains possible after clearing it.
  if(y<r.y&&w.hit(u,v,y,rad,body)!=null)y=r.y
  if(r.landed&&r.vy<=0&&y-floor<.35&&w.hit(u,v,floor,rad,body)==null)y=floor
  if(y===floor&&y<.3&&w.water?.(u,v)){
    r.ditched=.001;r.vx=r.vz=r.vy=0
  }
  r.landed=y===floor&&!r.ditched
  if(r.landed||y>=ceiling||y===r.y&&r.vy<0)r.vy=0
  r.pos[0]=u;r.pos[1]=v;r.y=y;r.agl=y-floor
  r.v=Math.hypot(r.vx,r.vz)
  return crash
}

export function flyStep(r,dt,{throttle=0,steer=0,climb=0,boost=false},world){
  if(r.ditched){
    r.ditched+=dt;r.rotor=Math.max(0,r.rotor-dt);r.y=Math.max(-2.8,r.y-dt*1.75)
    return {moved:0,crash:0}
  }
  const [x,z]=r.pos
  // Flight worlds use [west,north,east,south]. The walking session
  // also passes its pair of min/max intervals, [west,east,north,south].
  const [a,b,c,d]=world.bounds
  const bounds=a<c&&b<d?world.bounds:[a,c,b,d]
  r.throttle=throttle
  r.v=Math.hypot(r.vx,r.vz)
  r.agl=Math.max(0,r.y-surface(world,x,z))
  if(r.agl>.35)r.landed=false
  let crash=0
  const {body}=CRAFT[r.kind]
  while(dt>1e-9&&!r.ditched){
    const t=Math.min(dt,1/60,.5/(r.v+1))
    const from=r.heading,before=body&&shape(r)
    controls(r,t,throttle,steering(r,steer,bounds,world.wing),climb,boost)
    // The tail does not swing through a stair tower either.
    if(body&&r.heading!==from){
      const at=Math.max(r.y,world.ground(...r.pos)),rad=CRAFT[r.kind].clearance
      if(world.hit(...r.pos,at,rad,shape(r))!=null&&world.hit(...r.pos,at,rad,before)==null)r.heading=from
    }
    crash=Math.max(crash,move(r,t,world,bounds))
    dt-=t
  }
  return {moved:Math.hypot(r.pos[0]-x,r.pos[1]-z),crash}
}

// A skid may touch a roof whose edge runs under the cabin door. Leave room
// for both feet, keeping a walking pilot on this roof until they board again. The walls of
// a room or a stair tower up here are roof too, only higher: they stop the feet as an edge does.
const round=Array.from({length:16},(_,k)=>[.42*Math.sin(k*Math.PI/8),.42*Math.cos(k*Math.PI/8)])
export function roofStep(index,x,z,y){
  const flat=(u,v)=>Math.abs((index.roof(u,v,y)??-Infinity)-y)<.2
  return flat(x,z)&&round.every(([u,v])=>flat(x+u,z+v))
}
// Where to stand beside an aircraft on a roof: by one of its `doors`, or else the closest
// spot round it that is clear of its hull (`blocked`). Never on the far side of a wall.
export function roofExit(index,[x,z],y,doors,blocked){
  const reach=(u,v)=>{
    const n=Math.ceil(Math.hypot(u-x,v-z)/.3)
    if(!roofStep(index,u,v,y))return false
    // Not on a ledge between a wall and the parapet either: there must be a step to take.
    if(![0,1,2,3,4,5,6,7].some(k=>roofStep(index,u+.5*Math.sin(k*Math.PI/4),v+.5*Math.cos(k*Math.PI/4),y)))return false
    for(let i=1;i<n;i++)if((index.roof(x+(u-x)*i/n,z+(v-z)*i/n,y)??0)>y+.2)return false
    return true
  }
  for(const [u,v] of doors)if(reach(u,v))return [u,v]
  for(let r=1.9;r<3.2;r+=.3)for(let k=0;k<24;k++){
    const u=x+Math.sin(k*Math.PI/12)*r,v=z+Math.cos(k*Math.PI/12)*r
    if(!blocked(u,v)&&reach(u,v))return [u,v]
  }
  return null
}

// Pull the boom up, never into the rotor. The street camera's wall probe
// operates at pavement level and would see the supporting roof as a wall.
export function airView(index,ride,at,y,dx,dz,dist,up){
  const span=Math.max(ride?10:3.6,dist),aim=ride?1.45:1.25
  let back=span,lift=Math.max(ride?2.6:1.3,up)
  const [x,z]=at,n=Math.ceil(span/.65)
  for(let i=1;i<=n;i++){
    const d=span*i/n,u=x-dx*d,v=z-dz*d
    const height=y+aim+(lift-aim)*i/n,over=(index.roof(u,v)??0)+.65
    // Look over a low roof or a stair tower, and start again: the wires hang higher.
    const need=aim+(over-y-aim)*n/i
    if(over>height&&need<span*.7){lift=need+.01;i=0;continue}
    if(over>height||index.airspace?.obstructed(u,v,height,.45)){
      back=span*(i-1)/n
      lift=Math.hypot(lift,Math.sqrt(span*span-back*back))
      break
    }
  }
  return [x-dx*back,y+lift,z-dz*back,aim]
}

// Prefer the nearby bank, then a mapped road outside the water.
export function bank(index,session,[x,z]){
  for(let r=2;r<120/*city*/*(globalThis.POKHARA?4:1)/*end*/;r*=1.32)for(let j=0;j<24;j++){
    const u=x+Math.cos(j*Math.PI/12)*r,v=z+Math.sin(j*Math.PI/12)*r
    if(!index.wet(u,v)&&session.free(u,v))return [u,v]
  }
  // The end of a lane may lie beyond the map or under a roof: only one with room to stand will do.
  const good=p=>!index.wet(...p)&&session.free(...p)
  const q=index.closest(x,z,l=>good(l.a)||good(l.b))
  if(!q)return q
  const {a,b}=q.lane,[near,far]=q.t<.5?[a,b]:[b,a]
  return good(near)?near:far
}
