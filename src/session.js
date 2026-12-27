import {network,field,walker,nearest,length,pathTo} from './navigation.js'
// Running pace in metres per second. An easy run leaves time to see the street.
export const PACE=4.2
export function newSession(data) {
  const graph=network(data.nodes,data.roads)
  const [start,shop,end]=data.stops
  const pickup=field(graph,shop), delivery=field(graph,end)
  const bonus=[...graph.edges[data.route[26]].keys()].find(n=>!data.route.includes(n))
  const stamps=[data.route[9],bonus,data.route[50]]
  let walkerState=walker(graph,start),goal=pickup,auto=false,phase=0,loose=new Set(stamps),time=0,moving=false
  const events=[]
  const normal=()=>phase===0?pickup:delivery
  function stop(){auto=false;moving=false}
  function arrived(id){
    if(loose.delete(id))events.push(['stamp',3-loose.size])
    if(phase===0&&id===shop){
      phase=1;goal=delivery;stop();events.push(['pickup']);return true
    }
    if(phase===1&&id===end){
      phase=2;stop();events.push(['done',time,3-loose.size]);return true
    }
    if(id===goal.goal&&goal!==normal()){
      goal=normal();stop();events.push(['detour']);return true
    }
    return false
  }
  function reset(){
    phase=0;time=0;walkerState=walker(graph,start);goal=pickup;loose=new Set(stamps);events.length=0;stop()
  }
  function run(){
    if(phase===2){reset();return}
    if(auto){stop();return}
    goal=normal();auto=true
  }
  function go(id){
    if(!Number.isInteger(id)||!Number.isFinite(pickup.cost[id])||phase===2)return false
    if (id===walkerState.a&&walkerState.a===walkerState.b)return false
    goal=id===normal().goal?normal():field(graph,id)
    auto=true;return true
  }
  function step(dt,direction){
    if(direction){auto=false;goal=normal()}
    if(!(auto||direction)||phase===2){moving=false;return}
    moving=walkerState.advance(dt*PACE,goal,direction,arrived)>0
    if(moving)time+=dt
    if(!moving&&!direction)auto=false
    // Arriving stops the run partway through this step.
    if(!auto&&!direction)moving=false
  }
  function state(){
    const w=walkerState, pos=w.point(), front=w.front(goal)
    let street=graph.edges[w.a].get(w.b)?.name
    const nearestStop=data.stops.findIndex(n=>length(pos,data.nodes[n])<26)
    if(nearestStop!==-1)street=['Kasthamandap','Indra Chowk','Asan'][nearestStop]
    const detour=goal!==normal()
    const label=detour?(loose.has(goal.goal)?'Gold stamp':'Explore'):phase===0?'Indra Chowk':phase===1?'Asan':'Delivered!'
    const distance=w.distance(goal),total=data.lengths[Math.min(phase,1)]
    const progress=phase===2?1:Math.max(0,1-w.distance(normal())/total)
    let dir=null
    if(moving){
      let point=pos, left=9
      let next=auto?front:w.b
      for(let i=0;i<10&&next!==-1;i++){
        const p=data.nodes[next],d=length(point,p)
        if(d>=left&&d>0){point=[point[0]+(p[0]-point[0])*left/d,point[1]+(p[1]-point[1])*left/d];break}
        point=p;left-=d;next=auto?goal.next[next]:-1
      }
      dir=length(pos,point)>.2?Math.atan2(point[0]-pos[0],pos[1]-point[1]):w.heading
    }
    return {pos,front,field:goal,goal:goal.goal,heading:w.travel?w.heading:-.592,dir,moving,auto,phase,
      stamps:loose,progress,detour,label,street:street||'Old Kathmandu',travel:w.travel,time,distance}
  }
  return {step,state,go,stop,run,reset,events,stamps,graph,nearest:(p,r)=>nearest(graph,p,pickup,r),
    route:()=>pathTo(goal,walkerState.front(goal))}
}
