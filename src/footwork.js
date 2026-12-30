import {vulnerable} from './fight.js'
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const turn=a=>Math.atan2(Math.sin(a),Math.cos(a))

// Every timed step starts with a direction, including a bystander's
// first reaction to a fight before they have ever seen a vehicle.
export function startDodge(w,dx,dz,seconds){
  w.escape=[dx,dz]
  w.jump=seconds
}

// Keep the chance of missing a fast approach. The horn buys time to turn.
function reflex(w,v){
  const k=clamp((v-5)/5,0,1)
  if(!k||!vulnerable(w))return .09+.02*(w.id%4)
  return Math.random()<.42*k?9:k*(.36+.42*Math.random())
}

// The shortest way out from the front or the flank of a slow vehicle that needs this spot.
const push=[0,0]
function nudged(x,z,p,rider,clear,out){
  const [u,v]=rider.dir,dx=x-p[0],dz=z-p[1],along=dx*u+dz*v,lat=dz*u-dx*v
  const l=rider.length*.5+.15,w=rider.width*.5+.15
  if(along<-l||along>l+rider.speed*.7||Math.abs(lat)>w)return false
  const side=lat<0?-1:1
  const ways=[[w-side*lat,-v*side,u*side],[w+side*lat,v*side,-u*side],[l-along,u,v],[l+along,-u,-v]]
  if(rider.speed<.3)ways.sort((a,b)=>a[0]-b[0])
  for(const [,a,b] of ways)if(clear(x+a*.25,z+b*.25)){out[0]=a;out[1]=b;return true}
  return false
}

// Pick a shoulder once, using the real position after crowd separation.
// Don't choose a path across a vendor, the kerb, or the other escapee.
export function avoid(w,p,dt,rider,combat,passing,clear,warned,beyond){
  const off=w.off2??=[0,0]
  if(w.newPose){w.sees=null;w.jump=w.yieldSpeed=w.rest=0;w.escape=null;off[0]=off[1]=0}
  const x=w.pos[0]+off[0]+(w.shove?.[0]||0),z=w.pos[1]+off[1]+(w.shove?.[1]||0)
  let threat=false
  if(rider&&rider.speed>2.5&&!w.reaction){
    const dx=x-p[0],dz=z-p[1],v=rider.speed,[ux,uz]=rider.dir
    const along=dx*ux+dz*uz,lat=-dx*uz+dz*ux
    const nose=(rider.length??3.53)*.5,edge=(rider.width??1.51)*.5+.62
    const notice=nose+v*(warned?1.12:.61)+clamp((7-v)/2,0,1)*1.2
    if(w.rest>0&&along>-nose-.7&&along<notice&&Math.abs(lat)<edge+1)w.rest=.55
    if(along>-nose-.5&&along<notice&&Math.abs(lat)<edge){
      threat=true
      if(w.sees==null){combat?.vehicle?.(w,p);w.sees=reflex(w,v)}
      if(warned)w.sees=0
      w.sees-=dt
      if(w.sees<=0&&!(w.jump>0)){
        const side=lat<0?-1:1
        const space=s=>{
          let d=0
          while(d<edge+.5&&clear(x-uz*s*(d+.18),z+ux*s*(d+.18)))d+=.18
          return d+s*lat
        }
        const room=space(side),sign=room<edge&&space(-side)>room?-side:side
        startDodge(w,-uz*sign,ux*sign,clamp((edge-sign*lat)/3.6+.1,.19,.65))
      }
    }
  }
  if(!threat)w.sees=null
  const car=!w.kerb&&!w.reaction&&!(w.jump>0)&&passing(x,z)
  let dx=0,dz=0,speed=0
  if(w.jump>0&&!w.reaction){
    w.jump=Math.max(0,w.jump-dt)
    const dir=w.escape
    dx=dir[0];dz=dir[1];speed=Math.min(4.55,2.5+(rider?.speed??0)*.32)
    w.rest=.65
  }else if(beyond&&!w.reaction&&nudged(x,z,p,rider,beyond,push)){
    // The player's own vehicle creeps up or stops on someone: they make room at once.
    dx=push[0];dz=push[1];speed=1.7+rider.speed;w.rest=.45;w.yieldSpeed=Math.max(1.2,w.yieldSpeed||0);clear=beyond
  }else if(car){
    const side=(z-car.z)*car.fx-(x-car.x)*car.fz<0?-1:1
    for(const s of [side,-side]){
      if(!clear(x-car.fz*s*.23,z+car.fx*s*.23))continue
      dx=-car.fz*s;dz=car.fx*s;speed=1.55;w.rest=.45;break
    }
  }else if(w.rest>0)w.rest-=dt
  else if(!w.reaction){
    const d=Math.hypot(...off)
    if(d>.001){dx=-off[0]/d;dz=-off[1]/d;speed=Math.min(1.14,Math.sqrt(5*d),d/(dt||1))}
  }
  const ramp=(w.jump>0?17:5)*dt
  w.yieldSpeed=Math.min(speed,(w.yieldSpeed||0)+ramp)
  const step=w.yieldSpeed*dt
  if(step&&clear(x+dx*step,z+dz*step)){off[0]+=dx*step;off[1]+=dz*step}
  if(!w.at||w.at===w.pos)w.at=[0,0]
  w.at[0]=w.pos[0]+off[0];w.at[1]=w.pos[1]+off[1]
  w.hop=w.twist=0
}

// Project the last crowd correction onto a step, including the return
// journey to the pavement. Pivot first, or back-pedal for a short retreat.
export function footfall(w,x,z,dt,open,player,reach){
  const p=w.root.position,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
  const yaw=Math.PI-w.root._rotY
  let speed=0,face=yaw
  if(w.cross){
    face=d>dt*.045?Math.atan2(dx,-dz):w.yaw
    speed=d>dt*.045?d/dt:0
  }else if(d>dt*.045){
    let delta=turn(Math.atan2(dx,-dz)-yaw)
    const reverse=Math.abs(delta)>1.78&&(!(w.jump>0)||Math.abs(delta)>2.22)
    if(reverse)delta=turn(delta+Math.PI)
    const turnRate=w.jump>0?14:8
    face+=clamp(delta,-dt*turnRate,dt*turnRate)
    const pace=(w.pace||0)+(w.jump>0?19:7.8)*dt
    if(Math.abs(delta)<dt*turnRate+.015){
      speed=Math.min(d/dt,pace,w.jump>0?4.65:2.1)
      if(reverse)speed*=-1
    }
  }else face+=clamp(turn(w.yaw-yaw),-dt*3,dt*3)
  // Turning or shortening a step can undo the separation just computed
  // by elbow. Keep the clear shoulder when the player has closed the gap.
  let u=p.x+Math.sin(face)*speed*dt,v=p.z-Math.cos(face)*speed*dt
  const blocked=(speed||player)&&!open(u,v)
  if(blocked){u=p.x;v=p.z;speed=0}
  if(player){
    const gap=(u-player[0])**2+(v-player[1])**2
    const closer=gap<reach*reach&&(x-player[0])**2+(z-player[1])**2>gap
    if((closer||blocked&&!open(u,v))&&open(x,z)){
      u=x;v=z
      speed=d/dt
      face=d?Math.atan2(dx,-dz):yaw
      if(Math.abs(turn(face-yaw))>Math.PI/2){speed=-speed;face+=Math.PI}
    }
  }
  const pivot=Math.abs(turn(face-yaw))
  w.pivotPhase=speed||pivot<.001?0:(w.pivotPhase||0)+pivot*3.5
  w.pivot=.057*Math.sin(w.pivotPhase)
  w.twist=turn(face-w.yaw)
  w.pace=Math.abs(speed)
  w.at[0]=u;w.at[1]=v
  const run=w.pace>(w.running?1.77:2.07)
  w.running=run
  const clip=run?'run':speed?'walk':'idle'
  const natural=run?(w.gender==='female'?3.29:3.06)*w.stride:w.natural
  w.player.stride(clip,speed?speed/(natural*w.root.scale.z):1)
}
