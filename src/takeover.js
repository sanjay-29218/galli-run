// Traffic stays in its lane and remains a solid obstacle until the handoff.
// Positions in the choreography are metres right of centre and ahead.
import {bearing,distance,vulnerable} from './fight.js'
import {typeOf,label,boarding,spec as rideSpec} from './vehicles.js'

const mix=(a,b,t)=>a+(b-a)*t
const ease=(t,a,b)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)}
const point=(c,u,v)=>[c.x-c.fz*u+c.fx*v,c.z+c.fx*u+c.fz*v]
const protectedPerson=w=>w&&(w.child||w.monk||w.patient||w.protected||/^(C\d\d|M14|child|monk|patient)$/.test(w.kind??w))
export function refusal(c){
  if(c.schoolBus||c.school||/school/i.test(c.kind))return 'School bus · off limits'
  if(c.patient||c.hasPatient||c.patients?.length)return 'Patient on board'
  if(c.protected||c.child||c.monk||protectedPerson(c.driver)||protectedPerson(c.rider)||protectedPerson(c.passenger)||
    c.passengers?.some?.(protectedPerson)||c.occupants?.some?.(protectedPerson))return 'Protected passenger'
  return ''
}
export const slowEnough=c=>Math.abs(c.speed)<=12/3.6
export function chooseVehicle(cars,x,z,yaw,parked=null,index){
  let best=null,score=Infinity
  const sx=Math.sin(yaw),sz=-Math.cos(yaw)
  function consider(c,dx,dz,d){
    const dot=(dx*sx+dz*sz)/(Math.hypot(dx,dz)||1)
    const rank=d+.78*(1-dot)
    if(rank>=score||index&&d>.65&&index.inside(x+dx*.5,z+dz*.5,.06))return
    score=rank;best=c
  }
  if(parked){
    const dx=parked.x-x,dz=parked.z-z
    consider(parked,dx,dz,Math.max(0,Math.hypot(dx,dz)-(parked.r??.4)))
  }
  for(const c of cars){
    if(!slowEnough(c)||c.taking)continue
    const dx=c.x-x,dz=c.z-z
    if(Math.abs(dx)>c.l+3||Math.abs(dz)>c.l+3||!typeOf(c.kind)&&!refusal(c))continue
    const along=dx*c.fx+dz*c.fz,across=dz*c.fx-dx*c.fz
    const v=Math.sign(along)*Math.max(0,Math.abs(along)-c.l)
    const u=Math.sign(across)*Math.max(0,Math.abs(across)-c.w)
    const d=Math.hypot(u,v)
    if(d<=(c.bike?1.68:2.15))consider(c,v*c.fx-u*c.fz,v*c.fz+u*c.fx,d)
  }
  return best
}
export function takePrompt(c){
  if(c.mine)return 'Your '+c.mine.name
  return refusal(c)||'Take '+(c.kind==='moto'?'motorbike':c.called??label(c.kind))
}

// A right-hand cab must be approached around a bumper from the far side.
function approach(c,u,v,seat,side){
  const to=side*(c.w+(c.bike?.28:.37)),z=seat.seat-(c.bike?.05:.31)
  const path=[[u,v,0]]
  function add(x,y){
    const [a,b,d]=path.at(-1)
    path.push([x,y,d+Math.hypot(x-a,y-b)])
  }
  if(!c.bike&&u<c.w&&Math.abs(v)>=c.l){
    add(to,v)
  }else if(!c.bike&&u<0){
    const end=(v+z>=0?1:-1)*(c.l+.42)
    add(-to,end);add(to,end)
  }
  add(to,z)
  return path
}
function release(w){
  w.entry=null
  if(!w.fight&&!w.dead){w.live=w.root.visible=false;w.shove=w.reaction=null;w.newPose=true}
}
function passenger(c){
  return c.bike?c.load===1||c.load===2:c.passenger||c.passengers?.length||['bus','private','coach','micro','tempo'].includes(c.kind)
}
function borrow(world,c,back){
  const female=c.bike&&(c.kind==='scooter'||c.k?.family==='scooter'?c.id%3!==0:c.id%3===0)
  const kind=back?c.load===1?'M02':'F14':female?'F08':c.bike?'M08':'M02'
  let best=null,score=-Infinity
  for(const w of world.people()){
    if(!vulnerable(w)||w.fight||w.entry||w.reaction||w.social)continue
    const d=w.live&&w.at?distance(w.at,[c.x,c.z]):100
    // Nobody in the street may vanish to appear in the seat.
    if(d<100&&w.root.visible&&(d<8||world.combat.inView?.(w.at,.7)))continue
    const value=(w.kind===kind?200:w.kind[0]===kind[0]?30:0)+d
    if(value>score){best=w;score=value}
  }
  if(!best)return
  Object.assign(best,{entry:{},live:true,newPose:false,stale:false,contact:false,shove:null,injury:null,immune:0,
    cross:null,task:null,hop:0,jump:0,twist:0,skip:0,stained:false,at:[c.x,c.z],yaw:c.heading})
  best.pos=best.at
  world.crowd.play(best,'idle')
  return best
}
function alarm(world,c,p,audio){
  for(const w of world.people()){
    if(!w.live||!w.at||w.fight||w.entry||w.reaction||!vulnerable(w)||w.cross||w.newPose||distance(w.at,p)>8)continue
    w.reaction={watch:true,shock:true,report:w.id%2?'photo':'point',t:0,end:3.6+w.id%3,x:p[0],z:p[1],front:0,left:0,turn:0,look:0}
    w.player.crossFade('idle',.14)
  }
  const other=world.cars().find(o=>o!==c&&!o.parked&&Math.hypot(c.x-o.x,c.z-o.z)<18)
  if(other)audio.play('horn',{kind:other.kind,gain:.55})
}

// The active cast uses existing crowd slots. A slot is released to ordinary
// street life or handed to the regular combat controller, never both.
export function takeovers({world,session,index,audio,notify,getOff,board,jobs}){
  let active=null
  const actors=new Set(),scene=world.combat
  // Broken off halfway: whoever is on the way out climbs back in, and the vehicle waits for them.
  let closing=[]
  function cancel(){
    if(!active)return
    scene.entry=null
    closing.push(active);active=null
    if(!settle(closing.at(-1),0))closing.pop()
  }
  function settle(a,dt){
    const {c,owner,back}=a
    a.t-=dt*1.4
    if(a.t>a.end*.2&&(owner||back)&&world.cars().includes(c)){cast(a,late(a,Math.min(1,a.t/a.end)));return true}
    for(const w of [owner,back])if(w)release(w)
    c.taking=c.door=null
  }
  function reset(){
    cancel()
    for(const a of closing){a.t=0;settle(a,0)}
    closing=[]
    for(const w of actors)release(w)
    actors.clear()
  }
  // Choose the landing once so the pull stays smooth even on a narrow kerb.
  function exit(c,side,v,reach){
    for(const along of [0,-.65,.65,-1.3,1.3,-2,2])for(const out of [reach,.66,.38]){
      const u=side*(c.w+out),q=point(c,u,v+along)
      if(index.inside(...q,.26)||index.wet(...q)||Math.abs(index.level(...q)-index.level(c.x,c.z))>.34)continue
      if(world.cars().some(o=>o!==c&&Math.abs((q[0]-o.x)*o.fx+(q[1]-o.z)*o.fz)<o.l+.25&&
        Math.abs((q[1]-o.z)*o.fx-(q[0]-o.x)*o.fz)<o.w+.25))continue
      return [u,v+along]
    }
  }
  function take(c,duty=false){
    if(active||c.taking||!world.cars().includes(c)||!slowEnough(c))return
    const why=refusal(c)
    if(why){notify(why,1700);return}
    if(c.parked){if(board(c)&&duty)jobs.begin('taxi');return}
    const s=session.state(),p=s.pos.slice(),bike=c.bike
    const u=(p[1]-c.z)*c.fx-(p[0]-c.x)*c.fz,v=(p[0]-c.x)*c.fx+(p[1]-c.z)*c.fz
    const seat=boarding[c.kind],side=seat.side||(u<0?-1:1)
    const frontExit=exit(c,side,seat.seat+(bike?.32:.04),1.16)
    const rear=passenger(c),backExit=rear&&exit(c,-side,bike?-1.06:seat.seat-1.2,1.04)
    if(!frontExit||rear&&!backExit){notify('No room to get out here.',1700);return}
    const owner=borrow(world,c,false),back=rear&&borrow(world,c,true)
    const end=bike?1.55:seat.tall?2.43:2.06
    const path=approach(c,u,v,seat,side)
    const extra=Math.min(.26,Math.max(0,path.at(-1)[2]-1)*.06)
    active={c,p,owner,back,frontExit,backExit,seat,side,u,v,path,extra,t:0,end:Math.min(2.48,end+extra*1.8),duty,job:jobs.state(),start:s.heading}
    c.taking=true;c.speed=0;c.braking=true;session.stop()
    pose(active,0)
  }
  // A longer walk to the door stretches the first part only.
  function late(a,t){
    const approachEnd=a.c.bike?.17:.2
    return t<approachEnd+a.extra?t*approachEnd/(approachEnd+a.extra):1-(1-t)*(1-approachEnd)/(1-approachEnd-a.extra)
  }
  function pose(a,t){
    const {c,seat:k,owner,back,side}=a,b=c.bike,h=c.heading
    const approachEnd=b?.17:.2
    t=late(a,t)
    const pull=ease(t,b?.18:.29,.61),sit=ease(t,.61,.94),reach=ease(t,0,approachEnd)
    const step=Math.sin(sit*Math.PI),out=c.w+(b?.28:.37)
    const drag=Math.sin(pull*Math.PI)
    const path=a.path,walk=path.at(-1)[2]*reach
    let j=1
    while(j<path.length-1&&path[j][2]<walk)j++
    const [u0,v0,d0]=path[j-1],[u1,v1,d1]=path[j],progress=(walk-d0)/(d1-d0||1)
    const u=mix(u0,u1,progress)+side*.41*drag,v=mix(v0,v1,progress)-.29*drag
    const x=mix(u,b?0:c.w*.48,sit),z=mix(v,k.seat,sit)
    const turn=-side*((b?1.32:1.08)-drag*(b?.86:.64))*(1-sit)
    const run=path.at(-1)[2]>1&&reach<.95
    const face=run?h+Math.atan2(u1-u0,v1-v0):h+turn
    const yaw=a.start+Math.atan2(Math.sin(face-a.start),Math.cos(face-a.start))*(run?Math.min(1,reach*4):reach)
    const target=point(c,x,z)
    // Keep the lens at the shoulder during the pull. Ease out to the
    // full chase distance while climbing in, especially on a long bus.
    const frame=ease(t,.55,1),focus=point(c,mix(a.u,side*out,reach*.4)*(1-frame),mix(a.v,k.seat,reach*.4)*(1-frame))
    scene.entry={pos:target,focus,frame,length:b?0:c.l*2,yaw,transfer:true,bike:b,tall:k.tall,side,sit,reach,step,
      stride:run?Math.sin(walk*4.3):0,
      hip:mix(.87-.1*drag,k.hip,sit)+step*(k.tall?.32:.07),lean:.32*reach+.23*drag,
      grip:mix(b?1.29:k.belt-.06,b?1.21:Math.min(1.48,k.hip+.58),ease(t,.21,.34)),pull}
    cast(a,t)
    if(t>.19&&!a.alarm){
      a.alarm=true
      audio.play(b?'dismount':'doorOpen')
      if(owner)scene.say?.(owner,'angry',a.p)
      alarm(world,c,a.p,audio)
    }
  }
  // The door, the driver and the passenger at one moment of the scene.
  function cast(a,t){
    const {c,seat:k,owner,back,side}=a,b=c.bike,h=c.heading
    const pull=ease(t,b?.18:.29,.61),drag=Math.sin(pull*Math.PI)
    if(!b)c.door={...k,angle:ease(t,.13,.31)*(1-ease(t,.82,.99))*1.14}
    if(owner){
      owner.at=owner.pos=point(c,mix(b?0:side*c.w*.48,a.frontExit[0],pull),mix(k.seat,a.frontExit[1],pull))
      owner.yaw=h-side*pull*1.34
      owner.entry={transfer:true,bike:b,tall:k.tall,owner:true,side,reach:1,sit:1-pull,step:drag,
        hip:mix(k.hip,.86,pull)-.24*Math.sin(Math.PI*ease(t,.46,.8)),lean:mix(b?.56:.12,-.39,drag),grip:1.16,pull}
      if(t>.56)owner.entry.lean=.48*(1-ease(t,.61,.95))
    }
    if(back){
      const hop=ease(t,.19,.64)
      back.at=back.pos=point(c,mix(b?0:-side*c.w*.48,a.backExit[0],hop),mix(b?-.65:k.seat-1.2,a.backExit[1],hop))
      back.yaw=h-side*hop*1.98
      back.entry={transfer:true,bike:b,owner:true,side:-side,reach:1,sit:1-hop,step:Math.sin(hop*Math.PI),
        hip:mix(b?.93:k.hip,.84,hop)+.16*Math.sin(hop*Math.PI),lean:.23,grip:1.09,pull:hop}
    }
  }
  function react(w,c,back){
    if(!w)return
    const temper=back?0:c.id%4
    w.entry={age:0,temper,kind:c.kind,away:w.yaw+(back?0:Math.PI),delay:back?0:.36}
    actors.add(w)
    stride(w,back?'run':'idle')
  }
  const stride=(w,clip)=>{if(w.entry.clip!==clip){w.entry.clip=clip;world.crowd.play(w,clip)}}
  // The scene is over for them: back to walking the streets from right here.
  function rejoin(w){
    actors.delete(w)
    if(world.crowd.rejoin&&scene.inView?.(w.at,index.level(...w.at)+.7))world.crowd.rejoin(w)
    else release(w)
  }
  function follow(w,s,dt){
    const e=w.entry
    if(w.fight||w.dead||!e){actors.delete(w);w.entry=null;return}
    e.age+=dt
    if(e.age>7||distance(w.at,s.pos)>24){rejoin(w);return}
    if(e.age<e.delay){stride(w,'idle');return}
    const ride=s.ride,angry=e.temper&&e.age<5
    let target=s.pos
    if(ride?.type==='car'){
      const sn=Math.sin(s.heading),cs=Math.cos(s.heading)
      const f=boarding[ride.kind]
      const right=rideSpec(ride.kind).width/2+.42
      target=[s.pos[0]+sn*f.seat+cs*right,s.pos[1]-cs*f.seat+sn*right]
    }
    const d=distance(w.at,target),reach=ride?.type==='bike'?.94:.62
    if(angry&&!ride&&d<2.4&&e.temper>=2&&scene.provoke?.(w,s)){
      actors.delete(w);w.entry=null;return
    }
    if(angry&&ride?.kind===e.kind&&d<reach+.35&&s.speed<1.45&&e.temper===3&&!jobs.state()){
      e.grab=(e.grab||0)+dt;stride(w,'idle')
      w.yaw=bearing(w.at,s.pos)
      if(e.grab>.68){getOff();e.temper=2}
      return
    }
    e.grab=0
    if(angry&&d<reach){stride(w,'idle');return}
    const h=angry?bearing(w.at,target):e.away
    for(const turn of [0,.85,-.85,1.55,-1.55]){
      const yaw=h+turn,step=dt*(angry?3.74:3.18)
      const q=[w.at[0]+Math.sin(yaw)*step,w.at[1]-Math.cos(yaw)*step]
      if(index.inside(...q,.26)||index.wet(...q)||Math.abs(index.level(...q)-index.level(...w.at))>.34)continue
      if(world.cars().some(o=>Math.abs((q[0]-o.x)*o.fx+(q[1]-o.z)*o.fz)<o.l+.18&&Math.abs((q[1]-o.z)*o.fx-(q[0]-o.x)*o.fz)<o.w+.18))continue
      w.at=w.pos=q;w.yaw=yaw;e.blocked=0;stride(w,'run');return
    }
    // Hemmed in: stand instead of running on the spot, then look for a way round on foot.
    stride(w,'idle')
    if((e.blocked=(e.blocked??0)+dt)>.5)rejoin(w)
  }
  function tick(dt,s,dir){
    for(const w of actors)follow(w,s,dt)
    if(closing.length)closing=closing.filter(a=>settle(a,dt))
    if(!active)return dir
    const a=active,{c,p,u,v}=a
    const across=Math.sign(u)*Math.max(0,Math.abs(u)-c.w),along=Math.sign(v)*Math.max(0,Math.abs(v)-c.l)
    if(s.ride||s.auto||s.airborne||scene.hero?.action||jobs.state()&&jobs.state()!==a.job||distance(p,s.pos)>.42||
      !world.cars().includes(c)||refusal(c)||dir&&((dir[1]*c.fx-dir[0]*c.fz)*across+(dir[0]*c.fx+dir[1]*c.fz)*along>.08)){
      cancel();return dir
    }
    a.t+=dt
    pose(a,Math.min(1,a.t/a.end))
    if(a.t>=a.end){
      c.taking=c.door=scene.entry=null
      active=null
      if(!board(c)){for(const w of [a.owner,a.back])if(w)release(w);return}
      react(a.owner,c,false);react(a.back,c,true)
      if(a.duty)jobs.begin('taxi')
    }
  }
  return {take,tick,cancel,reset,get active(){return !!active},get vehicle(){return active?.c}}
}
