import {inflateSync} from 'fflate'
import {length} from './navigation.js'
import {straits} from './straits.js'

// Reverse Dijkstra, as in navigation.field. Two seeds let a tap land in
// the middle of a long road. Yield between batches and cancel stale jobs.
// What a stretch costs a car. Footpaths count eight times their length, and a gap that
// it does not fit through, however short, is worth a long way round.
const pair=(a,b)=>a<b?a*1e6+b:b*1e6+a
function squeezes(index){
  const bits=straits?inflateSync(Uint8Array.from(atob(straits),c=>c.charCodeAt(0))):globalThis.galliPack?.straits,tight=new Set()
  for(let i=0;i<bits.length*8;i++)if(bits[i>>3]>>(i&7)&1){const l=index.lane(i);tight.add(pair(l.from,l.to))}
  return (metres,kind,width,a,b)=>metres*(kind===0||width<2.8?8:1)+(tight.has(pair(a,b))?900:0)
}
function* route(graph,hit,strait){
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
  offer(lane.from,t*d,-1,t*d);offer(lane.to,(1-t)*d,-1,(1-t)*d)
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
    for(const [other,e] of graph.edges[n])offer(other,v+(strait?strait(e.metres,e.kind,e.width,n,other):e.metres),n,far[n]+e.metres)
    if(!(++count%256))yield
  }
  // `cost` picks the way, `far` is its real length.
  return {cost,next,far,goal:t<.5?lane.from:lane.to}
}
export function waypoints(index,session,redraw,notify){
  const reachable=session.state().field.cost
  const snap=p=>index.closest(...p,l=>Number.isFinite(reachable[l.from])&&session.graph.edges[l.from].has(l.to))
  const point=({lane:l,t})=>[l.a[0]+t*l.dx,l.a[1]+t*l.dz]
  let target=null,last,road,strait
  const drives=s=>s.ride?.type==='car'
  function clear(){target=null;redraw()}
  // A `quiet` target belongs to a job, which decides itself when one has arrived.
  function mark(pos,name,quiet){
    const hit=snap(pos),at=point(hit)
    session.stop()
    const dest=target={hit,at,name:name||hit.lane.name||'Marked street',quiet}
    find(dest,drives(session.state()))
    redraw()
  }
  function find(dest,car){
    const job=route(session.graph,dest.hit,car&&(strait??=squeezes(index)))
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
  function guide(s){
    if(!target)return
    // Getting into or out of a car can change the best way.
    if(target.field&&target.car!==drives(s))find(target,drives(s))
    const {field,hit,at,name,wide}=target
    if(!target.quiet&&length(s.pos,at)<(s.ride?9:4)){clear();notify('Arrived · '+name);return}
    s.waypoint=at;s.label=name;s.progress=0;s.taskTarget=!!target.quiet
    if(!field){s.routing=true;return}
    if(!last||last[0]!==s.pos[0]||last[1]!==s.pos[1]){last=s.pos.slice();road=snap(last)}
    const {lane:l,t}=road,d=Math.sqrt(l.d2)
    const here=m=>wide?strait(m,l.k,l.w,l.from,l.to):m,back=field.cost[l.from]+here(t*d)<field.cost[l.to]+here((1-t)*d)
    const a=field.far[l.from]+t*d,b=field.far[l.to]+(1-t)*d
    const same=l.id===hit.lane.id
    s.rail=point({lane:l,t});s.field=field;s.goal=field.goal
    s.front=same?-1:back?l.from:l.to
    s.lane=same?Math.abs(t-hit.t)*d:back?a:b
    s.distance=s.lane+length(s.pos,s.rail)
    target.initial??=Math.max(.01,s.distance);s.progress=Math.max(0,1-s.distance/target.initial)
  }
  return {mark,clear,guide,stop:p=>point(snap(p)),get goal(){return target?.field?.goal},get active(){return !!target}}
}
