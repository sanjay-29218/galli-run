// Following a job's route by wheel: where to look, how fast to be. Auto drives by it, and
// scripts/jobs-play-check.mjs gives its scripted people the same eyes.
import {footpath} from './navigation.js'
/*city*/import {weave,standing} from './pokhara/weave.js'
/*end*/const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const clamp=n=>Math.max(-1,Math.min(1,n))
// The point `left` metres on along the shown route, and past its end straight to the target.
export function ahead(nodes,s,target,left){
  let at=s.rail??s.pos
  if(s.taskTarget&&s.field)for(let n=s.front,i=0;n>=0&&i<400;n=s.field.next[n],i++){
    const p=nodes[n],d=far(p,at)
    if(d>=left)return [at[0]+(p[0]-at[0])*left/d,at[1]+(p[1]-at[1])*left/d]
    left-=d;at=p
  }
  const d=far(target,at)
  return d>left?[at[0]+(target[0]-at[0])*left/d,at[1]+(target[1]-at[1])*left/d]:[target[0],target[1]]
}
function clear(index,from,to,r/*city*/,stands/*end*/){
/*city*/  if(stands?.hit(from,to,r))return false
/*end*/  const dx=to[0]-from[0],dz=to[1]-from[1],n=Math.ceil(Math.hypot(dx,dz)/.7)
  for(let i=1;i<=n;i++){
    const x=from[0]+dx*i/n,z=from[1]+dz*i/n
    if(index.inside(x,z,r)&&!(index.nearest(x,z)?.d<.3))return false
    // Not across the water beside a bridge.
    if(index.wet(x,z)){const on=index.nearest(x,z);if(!(on?.d<on?.lane.w/2))return false}
  }
  return true
}
// As far along the route as one can see past the corners from here, and clear of what juts
// into the street. The target itself as soon as it is in view.
export function sight(nodes,index,s,target,look,wide/*city*/,stands/*end*/){
  const open=(to,r)=>clear(index,s.pos,to,r/*city*/,stands/*end*/)
  if(far(s.pos,target)<14&&open(target,wide*.8))return target
  for(let u=look;;u*=.72){
    let to=ahead(nodes,s,target,u)
    const free=index.push(to[0],to[1],wide+.25)
    if(free&&far(free,to)<2.4)to=free
    if(u<1.2||open(to,wide))return to
  }
}
/*city*/// The left half of a street with two directions, as everybody drives, once the goal is not at hand.
function keepLeft(nodes,index,s,target,to,width,stands){
  const l=index.nearest(...to)?.lane,side=l&&!l.way&&l.w>=5?Math.min(l.w*.237,l.w/2-width/2-.45):0
  if(side<.5||far(s.pos,target)<22)return to
  const d=far(s.pos,to),on=ahead(nodes,s,target,d+4),n=far(on,to)
  if(n<2)return to
  const p=[to[0]+(on[1]-to[1])/n*side,to[1]-(on[0]-to[0])/n*side]
  return clear(index,s.pos,p,width*.5+.15,stands)?p:to
}
/*end*/// The speed that still makes every bend in the next stretch: `side` is the pull one accepts
// in a bend and `brake` how hard one slows, both in m/s².
export function bendSpeed(nodes,index,s,target,side,brake,width,least=3){
  let want=99,a=ahead(nodes,s,target,0),b=ahead(nodes,s,target,7),way=Math.atan2(b[0]-a[0],a[1]-b[1])
  for(let u=7;u<84;u+=7){
    const c=ahead(nodes,s,target,u+7)
    if(far(b,c)<1)break
    const next=Math.atan2(c[0]-b[0],b[1]-c[1]),bend=Math.abs(wrap(next-way))
    if(bend>.12)want=Math.min(want,Math.max(least,Math.sqrt(side*7/bend+2*brake*Math.max(0,u-4))))
    // A house that stands out into the street.
    if(index.inside(c[0],c[1],width*.5+.45))want=Math.min(want,Math.sqrt(30+2*brake*Math.max(0,u-1)))
    b=c;way=next
  }
  return want
}
// A way round what one is jammed against, by eye: points to steer for one after another, or
// null while the street itself will do.
export function detour(index/*city*/,stands/*end*/){
  let path=null,left=0,room=0
  return {
    reset(){path=null},
    find(nodes,s,target,width){
      const to=ahead(nodes,s,target,16)
      // Out of a gap between two houses it is a tight fit.
      for(const spare of [.3,-.03]){
        const wide=room=width*.5+spare,free=(x,z)=>{
/*city*/          if(stands?.hit([x,z],[x,z],wide-.12))return false
/*end*/          const on=index.nearest(x,z)
          // The whole width of a bridge counts, not only its middle.
          if(on?.d<.3)return true
          if(index.inside(x,z,wide))return false
          if(on?.d<on?.lane.w/2-wide*.6)return true
          const p=index.push(x,z,wide)
          return !!p&&far(p,[x,z])<.02
        }
        path=footpath(s.pos,free,p=>far(p,to)<1.5,p=>far(p,to),9000,spare>0?.6:.3);left=14
        if(path)break
      }
      return !!path
    },
    next(s,dt){
      left-=dt
      while(path?.length&&(far(s.pos,path[0])<.9||path[1]&&clear(index,s.pos,path[1],room/*city*/,stands/*end*/)))path.shift()
      if(!path?.length||left<0)path=null
      return path?.[0]??null
    }
  }
}
// Auto at the wheel. Slow and exact after a jam, further back each time it jams again.
export function autoDrive(session,index/*city*/,near/*end*/){
/*city*/  const stands=globalThis.POKHARA&&near?standing(near):null
/*end*/  const nodes=session.graph.nodes,round=detour(index/*city*/,stands/*end*/)
  let stall=0,back=0,wary=0,jams=0,spin=0,nose=null/*city*/,patience=0/*end*/
  return {
    reset(){stall=back=wary=jams=spin=0;nose=null;round.reset()},
    drive(m,s,bars,dt,{length=1.9,width=.7,top=12}/*city*/,cars/*end*/){
      const r=s.ride,v=Math.abs(r.v),d=far(s.pos,m.target),lane=index.nearest(...s.pos)?.lane,car=r.type==='car'
/*city*/      stands?.look(s.pos)
      let aside
/*end*/      let to=/*city*/(aside=/*end*/round.next(s,dt)/*city*/)/*end*/??sight(nodes,index,s,m.target,wary>0?2.4+length*.4:3+length*.45+v*.5,width*.5+.1/*city*/,stands/*end*/)
/*city*/      if(globalThis.POKHARA&&!aside&&wary<=0)to=keepLeft(nodes,index,s,m.target,to,width,stands)
      const about=globalThis.POKHARA&&cars&&back<=0?weave(cars,s,to,width,length,(a,b,r)=>clear(index,a,b,r,stands)):null
      // Nobody gives way for ever: after a while the usual shuffling has its turn.
      patience=about?.waits?patience+dt:0
      if(about&&patience<7)to=about.to
/*end*/      const off=wrap(Math.atan2(to[0]-s.pos[0],s.pos[1]-to[1])-r.heading)
      const wide=lane&&(lane.k===3||lane.w>=9)
      let want=Math.min(top*.86,wide?19:lane?.w<5?9:12,bendSpeed(nodes,index,s,m.target,3.6,3.4,width,length>4.7?2.6:3.2))
      want=Math.min(want,Math.max(1.8,want*(1-Math.min(.9,Math.abs(off)*.9))))
      if(m.gate){
        // Straight through a gate; only a sharp turn behind it asks for less.
        const next=m.next?.at
        if(next&&Math.abs(wrap(Math.atan2(next[0]-m.target[0],m.target[1]-next[1])-r.heading))>.9)want=Math.min(want,Math.sqrt(30+6*d))
      }else want=Math.min(want,d<m.radius*.62?0:Math.sqrt(.6+5.6*Math.max(0,d-m.radius*.62)))
      if(wary>0){wary-=dt;want=Math.min(want,3)}
/*city*/      if(about&&patience<7)want=Math.min(want,about.want)
      else if(patience>12)patience=0
/*end*/      bars.steer=clamp(off*2.6);bars.throttle=clamp((want-r.v)*.85)
      if(!want&&v<.3){bars.throttle=0;bars.drift=true}
      stall=want&&v<.5?stall+dt:0
      if(stall>1.6&&back<=0){back=Math.min(3.4,1.1+jams*.6);jams++;stall=0;wary=back+6;if(jams>1.5)round.find(nodes,s,m.target,width)}
      // Round and round a point inside its own turning circle: back up and take it again.
      spin=(spin+wrap(r.heading-(nose??r.heading)))*Math.exp(-dt*(Math.abs(bars.steer)<.6?2:.03));nose=r.heading
      if(Math.abs(spin)>4.6&&v<5&&back<=0){back=1.8;wary=5;spin=0}
      if(back>0){
        back-=dt;bars.throttle=-1;bars.drift=false
        // Swing the nose towards the way on. Every third time try the other lock.
        bars.steer=(off>0?-1:1)*(jams%3===2?-1:1)
      }else if(wary<=0)jams=Math.max(0,jams-dt*.2)
    }
  }
}
