import {inflateSync} from 'fflate'
import {length} from './navigation.js'
import {spec} from './vehicles.js'
import {straits} from './straits.js'
/*city*/import {landing,crossing,onIsle,onHill} from './pokhara/isle.js'
/*end*/
// Reverse Dijkstra, as in navigation.field. Two seeds let a tap land in
// the middle of a long road. Yield between batches and cancel stale jobs.
// What a stretch costs a car. Footpaths count eight times their length, and a gap that
// it does not fit through, however short, is worth a long way round.
const pair=(a,b)=>a<b?a*1e6+b:b*1e6+a
function squeezes(index){
  const bits=straits?inflateSync(Uint8Array.from(atob(straits),c=>c.charCodeAt(0))):globalThis.galliPack?.straits,tight=new Set()
  for(let i=0;i<bits.length*8;i++)if(bits[i>>3]>>(i&7)&1){const l=index.lane(i);tight.add(pair(l.from,l.to))}
  // A bus keeps to the wide streets where it can.
  const toll=(metres,kind,width,a,b)=>metres*(kind===0||width<2.8?8:width<4?1.4:1)+(tight.has(pair(a,b))?900:0)
  return [null,toll,(metres,kind,width,a,b)=>toll(metres,kind,width,a,b)+(kind===1&&width<6.5?metres*2+25:0)]
}
export function* route(graph,hit,strait){
  const {lane,t}=hit,d=Math.sqrt(lane.d2)
  const cost=new Float64Array(graph.nodes.length).fill(Infinity),next=new Int32Array(cost.length).fill(-1),far=new Float64Array(cost.length)
  const ids=[],dist=[]
  function offer(n,v,to,m){
    if(v>=cost[n])return
    cost[n]=v;next[n]=to;far[n]=m
    let i=ids.length
    while(i){
      const j=(i-1)>>1
      if(dist[j]<=v)break
      ids[i]=ids[j];dist[i]=dist[j];i=j
    }
    ids[i]=n;dist[i]=v
  }
  if(!hit.directed||lane.way>=0)offer(lane.from,t*d,-1,t*d)
  if(!hit.directed||lane.way<=0)offer(lane.to,(1-t)*d,-1,(1-t)*d)
  let count=0
  while(ids.length){
    const n=ids[0],v=dist[0],last=ids.pop(),tail=dist.pop()
    if(ids.length){
      let i=0
      for(;;){
        let j=i*2+1
        if(j>=ids.length)break
        if(j+1<ids.length&&dist[j+1]<dist[j])j++
        if(dist[j]>=tail)break
        ids[i]=ids[j];dist[i]=dist[j];i=j
      }
      ids[i]=last;dist[i]=tail
    }
    if(v>cost[n])continue
    if(graph.incoming)graph.incoming(n,v,offer)
    else for(const [other,e] of graph.edges[n])offer(other,v+(strait?strait(e.metres,e.kind,e.width,n,other):e.metres),n,far[n]+e.metres)
    if(!(++count%256))yield
  }
  // `cost` picks the way, `far` is its real length.
  return {cost,next,far,goal:t<.5?lane.from:lane.to}
}
export function waypoints(index,session,redraw,notify){
  const reachable=session.state().field.cost
  const snap=p=>index.closest(...p,l=>Number.isFinite(reachable[l.from])&&session.graph.edges[l.from].has(l.to))
  const point=({lane:l,t})=>[l.a[0]+t*l.dx,l.a[1]+t*l.dz]
  let target=null,last,road,strait,held
  // 0 for what goes anywhere, 1 for a car, 2 for a bus.
  const drives=s=>/*city*/globalThis.POKHARA&&s.ride?.type==='bike'&&(spec(s.ride.kind).family??s.ride.kind)!=='cycle'?1:/*end*/s.ride?.type!=='car'?0:spec(s.ride.kind).width>2.2?2:1
  function clear(){target=null;redraw()}
  // A `quiet` target belongs to a job, which decides itself when one has arrived.
  function mark(pos,name,quiet,trip){
    const hit=trip?.hit??snap(/*city*/globalThis.POKHARA?landing(pos):/*end*/pos),at=point(hit)
    session.stop()
    held=last=null
    const dest=target={hit,at,name:name||hit.lane.name||'Marked street',quiet/*city*/,to:pos/*end*/}
    if(trip)Object.assign(dest,trip)
    else find(dest,drives(session.state()))
    redraw()
  }
  function find(dest,car){
    const job=route(session.graph,dest.hit,car&&(strait??=squeezes(index))[car])
    dest.car=car
    function pump(){
      if(dest!==target||dest.car!==car)return
      const until=performance.now()+1.6
      do{
        const step=job.next()
        if(step.done){dest.field=step.value;dest.wide=car;redraw();return}
      }while(performance.now()<until)
      setTimeout(pump,0)
    }
    pump()
  }
  // Which street the player is on. At a junction or beside a second carriageway several are
  // within reach: take the one that is on the way, or the arrows turn round with every step.
  function stand(p,field,wide){
    if(target.snap)return target.snap(p)
    const near=snap(p),[u,v]=point(near),close=Math.hypot(u-p[0],v-p[1])
    let best=near,least=Infinity
    const about=[]
    index.nearest(...p,l=>{about.push(l);return false})
    for(const l of about){
      if(!Number.isFinite(reachable[l.from])||!session.graph.edges[l.from].has(l.to))continue
      const t=Math.max(0,Math.min(1,((p[0]-l.a[0])*l.dx+(p[1]-l.a[1])*l.dz)/l.d2))
      const x=l.a[0]+t*l.dx,z=l.a[1]+t*l.dz,off=Math.hypot(x-p[0],z-p[1])
      if(off>(l.id===held?12:Math.min(9,close+l.w*.5+2.5)))continue
      const m=Math.sqrt(l.d2),here=n=>wide?strait[wide](n,l.k,l.w,l.from,l.to):n
      const left=l.id===target.hit.lane.id?Math.abs(t-target.hit.t)*m:Math.min(field.cost[l.from]+here(t*m),field.cost[l.to]+here((1-t)*m))
      // Between two bridges or carriageways: stay with the one shown so far.
      const value=left+off*1.1-(l.id===held?6:0)
      if(value>=least-.01)continue
      // Not through a wall.
      if(l.id!==near.lane.id&&off>1&&[.3,.6,.85].some(k=>index.inside(p[0]+(x-p[0])*k,p[1]+(z-p[1])*k,.02)))continue
      least=value;best={lane:l,t}
    }
    held=best.lane.id
    return best
  }
  // At a corner the way goes on from here, not back over the middle of the crossing.
  function corner(s,field,w){
    const nodes=session.graph.nodes,p=s.pos
    for(let i=0;i<6&&s.front>=0;i++){
      const a=nodes[s.front],n=field.next[s.front]
      if(n<0||length(p,a)>3+w*.4)return
      const b=nodes[n],dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz)||.01
      const u=Math.max(0,Math.min(d,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/d)),e=Math.min(d,u+5)
      const x=a[0]+dx*e/d,z=a[1]+dz*e/d
      for(let k=.2;k<1;k+=.2)if(index.inside(p[0]+(x-p[0])*k,p[1]+(z-p[1])*k,.3))return
      s.rail=[a[0]+dx*u/d,a[1]+dz*u/d];s.front=n;s.lane=field.far[n]+d-u
    }
  }
  function guide(s){
    if(!target)return
    // Getting into or out of a car can change the best way.
    if(target.field&&!target.snap&&target.car!==drives(s))find(target,drives(s))
    const {field,hit,at,name,wide}=target
/*city*/    // Over the water and on the island there are no streets to follow.
    if(globalThis.POKHARA){
      const over=crossing(s,target.to),there=onIsle(target.to)
      // A job's mark up a stair or in a field: the last bit from the street goes straight there.
      const gap=!there&&!onHill(target.to)&&target.quiet&&!s.ride?length(at,target.to):0,rest=length(s.pos,target.to)
      s.beyond=!over&&gap>8&&rest<70&&(length(s.pos,at)<14||rest<gap||!!target.off&&rest<gap+25)
      target.off=s.beyond;target.gap=gap>8?gap:0
      const next=over??(s.beyond?target.to:null)
      if(!target.quiet&&there){
        if(length(s.pos,target.to)<5){clear();notify('Arrived · '+name);return}
        if(!over&&!target.told&&length(s.pos,landing(target.to))<14){target.told=true;notify('Row across from this jetty.',4200)}
      }
      if(next&&!target.quiet&&onHill(target.to)&&rest<5){clear();notify('Arrived · '+name);return}
      if(next){
        s.waypoint=next;s.label=name;s.taskTarget=!!target.quiet;s.routing=false;s.field=field;s.goal=field?.goal
        s.rail=s.pos;s.front=-1;s.lane=0;s.distance=length(s.pos,next);s.progress=0
        return
      }
    }
/*end*/    if(!target.quiet/*city*/&&!(globalThis.POKHARA&&(onIsle(target.to)||!s.ride&&onHill(target.to)))/*end*/&&length(s.pos,at)<(s.ride?9:4)){clear();notify('Arrived · '+name);return}
    s.waypoint=at;s.label=name;s.progress=0;s.taskTarget=!!target.quiet
    if(!field){s.routing=true;return}
    if(!last||last[0]!==s.pos[0]||last[1]!==s.pos[1]){last=s.pos.slice();road=stand(last,field,wide)}
    const {lane:l,t}=road,d=Math.sqrt(l.d2)
    const dir=hit.directed?l.way:0
    const here=m=>wide?strait[wide](m,l.k,l.w,l.from,l.to):m,back=dir<0||!dir&&field.cost[l.from]+here(t*d)<field.cost[l.to]+here((1-t)*d)
    const a=field.far[l.from]+t*d,b=field.far[l.to]+(1-t)*d
    const same=l.id===hit.lane.id&&(!dir||dir*(hit.t-t)>=0)
    s.rail=point({lane:l,t});s.field=field;s.goal=field.goal
    s.front=same?-1:back?l.from:l.to
    s.lane=same?Math.abs(t-hit.t)*d:back?a:b
    corner(s,field,l.w)
    s.distance=s.lane+length(s.pos,s.rail)/*city*/+(target.gap??0)/*end*/
    target.initial??=Math.max(.01,s.distance);s.progress=Math.max(0,1-s.distance/target.initial)
  }
  return {route,mark,clear,guide,stop:p=>point(snap(p)),get goal(){return target?.field?.goal},get active(){return !!target},
    // The player's own pin, not a job's way.
    get pinned(){return !!target&&!target.quiet}}
}
