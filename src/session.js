import {network,field,walker,nearest,length,pathTo,footpath} from './navigation.js'
import {cityIndex} from './spatial.js'
import {begin,advance,outline,doors,typeOf} from './vehicles.js'
import {CARS} from './car.js'
import {limitWing,margin,within} from './survey.js'
import {rise} from './terrain.js'
// Metres per second. An easy run leaves time to see the street.
export const PACE=4.2,WALK=1.5,SPRINT=7
// STEP is the highest edge one can step onto; anything taller is a wall.
const BODY=.4,EDGE=30,STEP=.42,JUMP=4.3,GRAVITY=13.5
const PLACES=['Kasthamandap','Indra Chowk','Asan']
// The player walks freely; walls, ponds and street furniture are solid. The lane
// network guides: it gives the distance, the arrows and the optional auto-run.
export function newSession(data,index=cityIndex(data),graph=network(data.nodes,data.roads,within(data)),fields) {
  const [start,shop,end]=data.stops
  const [pickup,delivery]=fields??[field(graph,shop),field(graph,end)]
  const bonus=[...graph.edges[data.route[26]].keys()].find(n=>!data.route.includes(n))
  const stamps=[data.route[9],bonus,data.route[50]]
  const [bx,bz,cx,cz]=data.bounds,bounds=[bx+EDGE,cx-EDGE,bz+EDGE,cz-EDGE]
  const wing=data.wing&&[data.wing[0]-EDGE,data.wing[1]+EDGE,data.wing[2]-EDGE]
  const clamp=(x,z)=>limitWing(Math.min(bounds[1],Math.max(bounds[0],x)),Math.min(bounds[3],Math.max(bounds[2],z)),wing)
  let guide=walker(graph,start),goal=pickup,auto=false,phase=0,loose=new Set(stamps),time=0
  // `lead` is the stretch of open ground to cover before joining a lane.
  let pos=data.nodes[start].slice(),heading=-.592,speed=0,travel=0,lead=[],errand=false,ride=null
  // Height above the street, for stairs, terraces and hills.
  let y=0,vy=0
  const events=[]
  // Obstacles near a point, as [x, z, radius]. The scene fills this in; a rider
  // knocks over the light ones, so it is told who is asking.
  let obstacles=(x,z,riding)=>[]
  const normal=()=>phase===0?pickup:delivery
  const linked=lane=>Number.isFinite(pickup.cost[lane.from])&&graph.edges[lane.from].has(lane.to)
  let approach=0,recover=0,retained=1
  function stop(){auto=false;lead=[];errand=false;speed=approach=recover=0}
  function slow(keep){
    if(auto||ride)return
    speed=approach*keep;approach=speed
    recover=1;retained=keep
  }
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
    phase=0;time=0;travel=0;ride=null;y=vy=0;guide=walker(graph,start);pos=data.nodes[start].slice();heading=-.592
    goal=pickup;loose=new Set(stamps);events.length=0;stop()
  }
  // Some mapped lanes squeeze past or under a building. Their centre line stays open.
  const onLane=(x,z,room=.45)=>{const hit=index.nearest(x,z,linked);return hit&&hit.d<room?hit:null}
  // Water has an edge too: a point that has to move to get dry is not open ground.
  const dry=(x,z)=>{const p=index.push(x,z,.02);return !!p&&length(p,[x,z])<.05}
  const free=(x,z,r=BODY)=>margin(data,x,z)>EDGE&&
    (!!onLane(x,z)||!index.inside(x,z,r)&&dry(x,z)&&!obstacles(x,z).some(o=>Math.hypot(x-o[0],z-o[1])<o[2]+BODY))
  // Keep the guide on the lane beside the player.
  function follow(){
    const {lane,t}=index.closest(pos[0],pos[1],linked)
    guide.place(lane.from,lane.to,t)
  }
  // Walk to the closest point of the lane network. False when boxed in.
  function join(){
    lead=[]
    if(length(pos,guide.point())<.02)return true
    const done=p=>onLane(p[0],p[1],.4)
    if(done(pos)){follow();lead=[guide.point()];return true}
    const {lane,t}=index.closest(pos[0],pos[1],linked),aim=[lane.a[0]+lane.dx*t,lane.a[1]+lane.dz*t]
    // Squeezed into a narrow gap, look again on a finer grid.
    const near=p=>length(p,aim)
    const path=footpath(pos,free,done,near,40000)??footpath(pos,(x,z)=>free(x,z,BODY-.08),done,near,90000,.15)
    if(!path)return false
    const last=path.at(-1),hit=onLane(last[0],last[1],.4)
    guide.place(hit.lane.from,hit.lane.to,hit.t)
    lead=[...path,guide.point()]
    return true
  }
  function run(){
    if(ride)return false
    if(phase===2){reset();return true}
    if(auto){stop();follow();return true}
    if(!join())return false
    goal=normal();auto=true;return true
  }
  function go(id){
    if(ride||!Number.isInteger(id)||!Number.isFinite(pickup.cost[id]))return false
    if (id===guide.a&&length(pos,data.nodes[id])<.02)return false
    if(!join())return false
    goal=id===normal().goal?normal():field(graph,id)
    errand=false;auto=true;return true
  }
  // Walk straight to an open spot nearby, off the lanes if need be.
  function walkTo(target){
    if(ride||length(pos,target)>60)return false
    let spot=null
    for(let r=0;r<4&&!spot;r+=.5)for(let a=0;a<6.28;a+=r?.8:7){
      const x=target[0]+Math.sin(a)*r,z=target[1]+Math.cos(a)*r
      if(free(x,z)){spot=[x,z];break}
    }
    if(!spot)return false
    const path=footpath(pos,free,p=>length(p,spot)<.3,p=>length(p,spot))
    if(!path)return false
    goal=normal();lead=[...path,spot];errand=true;auto=true
    return true
  }
  const ground=(x,z)=>index.raised(x,z)??0
  // Too tall to step onto, or a slope steeper than one can walk up.
  function steep(x,z,dx,dz){
    const h=ground(x,z)
    if(h-y>STEP)return true
    const d=Math.hypot(dx,dz)
    return h>y+.02&&d>0&&ground(x+dx/d*1.2,z+dz/d*1.2)-y>1.5
  }
  // Settle onto the ground: up steps smoothly, off edges with gravity.
  function settle(dt){
    const h=ground(...pos)
    if(vy||y>h+.45){
      vy-=GRAVITY*dt;y+=vy*dt
      if(y<=h){if(vy<-7)events.push(['land',-vy]);y=h;vy=0}
    }
    else{vy=0;y+=(h-y)*(1-Math.exp(-dt*16));if(Math.abs(h-y)<.002)y=h}
  }
  function jump(){if(ride||vy||y>ground(...pos)+.1)return false;if(auto){stop();follow()}vy=JUMP;y+=.01;return true}
  // One step of free movement: slide along whatever is in the way.
  function push(dx,dz,again=true){
    const ds=Math.hypot(dx,dz),from=pos
    let [x,z]=clamp(from[0]+dx,from[1]+dz)
    const met=obstacles(x,z)
    for(const obstacle of met){
      const [u,v,r]=obstacle
      const d=Math.hypot(x-u,z-v),need=r+BODY-d
      if(need>0&&d>.001){
        const k=Math.min(need,ds*1.3)/d;x+=(x-u)*k;z+=(z-v)*k
        // A seated seller or a walker backed against a wall cannot yield.
        // Turn a blocked stride into a short tangent step round the shoulder.
        if(obstacle.person&&need>ds*.72&&ds>0){
          const side=dx*(z-v)-dz*(x-u)<0?-1:1
          for(let i=0;i<2;i++){
            const a=(i?-side:side)*ds*.52/(r+BODY)
            const tx=x+(z-v)*a,tz=z-(x-u)*a
            if(!index.inside(tx,tz,BODY)&&!index.wet(tx,tz)){x=tx;z=tz;break}
          }
        }
      }
    }
    // Between two people, giving way to one must not press into the other.
    for(const o of met)if(o.person){
      const d=Math.hypot(x-o[0],z-o[1])
      if(d<o[2]+BODY-.05&&d<Math.hypot(from[0]-o[0],from[1]-o[1])-1e-4)return 0
    }
    if(!onLane(x,z)){
      const out=index.push(x,z,BODY)
      if(out&&Math.hypot(out[0]-from[0],out[1]-from[1])<=ds*1.6+.02)[x,z]=out
      else{
        const hit=onLane(...from)
        if(!hit)return 0
        const {dx:u,dz:v,d2}=hit.lane,k=(dx*u+dz*v)/d2
        x=from[0]+u*k;z=from[1]+v*k
        if(!onLane(x,z))return 0
      }
    }
    if(steep(x,z,x-from[0],z-from[1])){
      if(again)for(const a of [.7,-.7,1.35,-1.35]){
        const k=Math.cos(a),u=(dx*Math.cos(a)-dz*Math.sin(a))*k,v=(dx*Math.sin(a)+dz*Math.cos(a))*k
        if(steep(from[0]+u,from[1]+v,u,v))continue
        const moved=push(u,v,false)
        if(moved)return moved
      }
      return 0
    }
    pos=clamp(x,z)
    return length(from,pos)
  }
  function manual(dt,[dx,dz,wanted=PACE]){
    if(auto){stop();speed=PACE}
    goal=normal()
    if(recover>0){
      recover=Math.max(0,recover-dt/(.13+.61*(1-retained)))
      wanted*=1-(1-retained)*recover
    }
    speed+=(wanted-speed)*(1-Math.exp(-dt*9))
    // Keep the incoming speed across the substeps that resolve body overlap.
    approach=Math.max(speed,approach*Math.exp(-dt*4))
    const norm=Math.hypot(dx,dz)||1,ds=speed*dt,moved=push(dx/norm*ds,dz/norm*ds)
    heading=Math.atan2(dx,-dz);travel+=moved
    if(moved<ds*.6)speed=Math.min(speed,Math.max(.4,moved/dt))
    time+=dt
    follow();call(2.6,5)
  }
  // Collect stamps and finish stops just by being there.
  function call(near,close){
    for(const id of loose)if(length(pos,data.nodes[id])<near)arrived(id)
    if(phase<2){const next=normal().goal;if(length(pos,data.nodes[next])<close)arrived(next)}
  }
  // Things the vehicle already overlaps, because it was parked tight against them. They
  // do not hold it until it has come free of them.
  let grace=new Set()
  const mark=(u,v)=>Math.round(u*4)*65536+Math.round(v*4)
  function overlaps(){
    const s=Math.sin(ride.heading),c=Math.cos(ride.heading),found=new Set()
    for(const [u,v,r] of outline(ride.kind)){
      const x=ride.pos[0]+s*v+c*u,z=ride.pos[1]-c*v+s*u
      for(const [a,b,w] of obstacles(x,z,ride.type==='car'?'car':true))if(Math.hypot(x-a,z-b)<r+w-.02)found.add(mark(a,b))
    }
    return found
  }
  function clear(x,z,r){
    ;[x,z]=clamp(x,z)
    // A car shoves parked bikes out of its way (`shove` in props.js).
    for(const [u,v,s] of obstacles(x,z,ride?.type==='car'?'car':true)){
      const d=Math.hypot(x-u,z-v),need=s+r-d
      if(need>0&&d>.001&&!(grace.size&&grace.has(mark(u,v)))){x+=(x-u)*need/d;z+=(z-v)*need/d}
    }
    const out=onLane(x,z,.3)?[x,z]:index.push(x,z,r)
    return out&&ground(...out)-y>STEP+.1?null:out
  }
  // Hands off the bars, the bike settles along the street and round its bends.
  function assist(dt,input){
    const car=ride.type==='car'
    if(Math.abs(input.steer??0)>.08||input.drift||ride.v<3.5)return
    const s=Math.sin(ride.heading),c=Math.cos(ride.heading),far=Math.min(9,ride.v*.45)
    const hit=index.nearest(pos[0]+s*far,pos[1]-c*far,linked)
    if(!hit||hit.d>hit.lane.w*.5+1||hit.lane.w<2)return
    const {dx,dz}=hit.lane,way=Math.atan2(dx,-dz)
    let turn=Math.atan2(Math.sin(way-ride.heading),Math.cos(way-ride.heading))
    if(Math.abs(turn)>Math.PI/2)turn-=Math.sign(turn)*Math.PI
    if(car)return Math.abs(turn)<.5?{...input,steer:Math.max(-.4,Math.min(.4,turn*1.5))}:input
    if(Math.abs(turn)<.5)ride.heading+=turn*(1-Math.exp(-dt*1.9))
  }
  const sky={bounds,wing,ground:(x,z)=>ground(x,z),roof:index.roof,hit:index.hit}
  let trips=0
  function drive(dt,input){
    if(ride.type==='air'){
      const {moved,crash}=advance(ride,dt,input,clear,sky)
      pos=ride.pos;y=ride.y;vy=0;heading=ride.heading;speed=ride.v;travel+=moved;time+=dt
      if(crash>4)events.push(['bump',crash])
      strand(dt)
      if(++trips%12===0)follow()
      return
    }
    input=assist(dt,input)??input
    if((grace.size||Math.abs(ride.v)<.3)&&++trips%10===0){
      const now=overlaps()
      grace=Math.abs(ride.v)<.3?now:new Set([...grace].filter(k=>now.has(k)))
    }
    const {moved,crash}=advance(ride,dt,input,clear,sky)
    pos=ride.pos;heading=ride.heading;speed=Math.abs(ride.v);travel+=moved
    const s=Math.sin(heading)*.6,c=-Math.cos(heading)*.6
    const slope=Math.max(-.7,Math.min(.7,Math.atan((ground(pos[0]+s,pos[1]+c)-ground(pos[0]-s,pos[1]-c))/1.2)))
    ride.slope+=(slope-ride.slope)*(1-Math.exp(-dt*12));ride.v-=Math.sin(ride.slope)*4.5*dt
    // The street's own climb: hardest on a pedal bike, then on buses and trucks.
    // Standing still, the brakes hold.
    if(input.throttle||Math.abs(ride.v)>.3){
      const grade=(rise(pos[0]+s*2.5,pos[1]+c*2.5)-rise(pos[0]-s*2.5,pos[1]-c*2.5))/3
      ride.v-=grade*(ride.kind==='cycle'?19:CARS[ride.kind]?.big?11:7)*dt
    }
    if(crash>2)events.push(['bump',crash])
    if(moved<1e-6)return
    time+=dt;follow();call(4,8)
  }
  // An open stretch of street for a whole vehicle, at or near a point.
  function spot(kind,at,facing){
    if(typeOf(kind)==='air')return {at:at.slice(),heading:facing}
    const probes=outline(kind),open=(x,z,h)=>{
      const s=Math.sin(h),c=Math.cos(h)
      return probes.every(([u,v,r])=>{
        const a=x+s*v+c*u,b=z-c*v+s*u,q=index.push(a,b,r)
        return q&&length(q,[a,b])<.05&&!obstacles(a,b,true).some(([m,n,w])=>Math.hypot(a-m,b-n)<r+w)
      })
    }
    if(open(...at,facing))return {at:at.slice(),heading:facing}
    for(let d=2;d<=60;d+=2)for(const side of [1,-1]){
      const hit=index.closest(at[0]+Math.sin(facing)*d*side,at[1]-Math.cos(facing)*d*side,linked)
      if(!hit)continue
      const {lane,t}=hit,l=Math.sqrt(lane.d2)
      let way=Math.atan2(lane.dx,-lane.dz)
      if(Math.cos(way-facing)<0)way+=Math.PI
      // Keep left where there is room, else the middle.
      for(const u of [-Math.max(0,lane.w*.25),0,Math.max(0,lane.w*.25)]){
        const x=lane.a[0]+lane.dx*t+Math.cos(way)*u,z=lane.a[1]+lane.dz*t+Math.sin(way)*u
        if(l>1&&open(x,z,way))return {at:[x,z],heading:way}
      }
    }
    return {at:at.slice(),heading:facing}
  }
  // `height` is the roof or ground an aircraft stands on.
  function mount(kind,at,facing,height){
    stop();goal=normal();ride=begin(kind,at,facing,height??ground(...at))
    // Pull a tightly parked bike or car out toward the lane.
    const s=Math.sin(facing),c=Math.cos(facing),tight=([u,v,r])=>{const x=at[0]+s*v+c*u,z=at[1]-c*v+s*u,q=clear(x,z,r);return !q||ride.type==='car'&&length(q,[x,z])>.25}
    grace=ride.type==='air'?new Set():overlaps()
    if(ride.type!=='air'&&outline(kind).some(tight)){
      const {lane,t}=index.closest(at[0],at[1],linked)
      let way=Math.atan2(lane.dx,-lane.dz)
      if(Math.cos(way-facing)<0)way+=Math.PI
      ride.pos=[lane.a[0]+lane.dx*t,lane.a[1]+lane.dz*t];ride.heading=ride.course=way
      grace=overlaps()
    }
    pos=ride.pos;heading=ride.heading;y=ride.type==='air'?ride.y:ground(...pos);vy=0;follow()
  }
  // Appear somewhere else, for the map and for missions.
  let onVisit
  function visit(at,facing=heading){
    onVisit?.()
    stop();goal=normal();vy=0
    pos=index.push(at[0],at[1],BODY)
    // No room there at all, deep inside a block of houses: the closest street.
    if(!pos){const {lane,t}=index.closest(at[0],at[1],linked);pos=[lane.a[0]+lane.dx*t,lane.a[1]+lane.dz*t]}
    heading=facing;y=ground(...pos)
    if(ride)ride=begin(ride.kind,pos,facing,y)
    follow()
  }
  // Step off beside the vehicle and hand it back so it can be parked. Null in the air,
  // on a roof, or at speed.
  const leavable=()=>!ride||(ride.type==='air'?ride.landed&&y<=ground(...pos)+.4:ride.type!=='car'||Math.abs(ride.v)<=6)
  function dismount(){
    if(!leavable())return null
    const {kind,type,heading:h}=ride,at=pos.slice(),height=y
    let out=null
    for(const [u,v] of doors(kind)){
      const x=at[0]+Math.cos(h)*u+Math.sin(h)*v,z=at[1]+Math.sin(h)*u-Math.cos(h)*v
      if(free(x,z)){out=[x,z];break}
    }
    // No door is clear, or it opens over water: the closest dry ground.
    for(let r=1;r<45&&!out;r+=1.5)for(let a=0;a<6.28;a+=1.5/r){
      const x=at[0]+Math.sin(a)*r,z=at[1]+Math.cos(a)*r
      if(free(x,z)){out=[x,z];break}
    }
    if(!out&&type==='air'&&!free(...at))return null
    ride=null;speed=0;grace.clear()
    pos=out??at;y=ground(...pos);follow()
    return {kind,type,pos:at,heading:h,y:height}
  }
  // Leave whatever it is, wherever it is. Says whether it was still flying.
  function abandon(){
    if(!ride)return null
    const {kind,type,heading}=ride,left={kind,type,pos:pos.slice(),heading,y,aloft:!leavable()&&type==='air'}
    ride=null;speed=0;grace.clear()
    return left
  }
  // A plane that has come to rest against the roofs has no runway left to use.
  let hung=0
  function strand(dt){
    hung=ride.kind==='plane'&&ride.v<3&&y>ground(...pos)+.4?hung+dt:0
    if(hung>4){hung=0;events.push(['stranded'])}
  }
  // `direction` steers a walker: [x, z, pace]. `input` drives a bike.
  function step(dt,direction,input={}){
    move(dt,direction,input)
    if(auto&&margin(data,...pos)<EDGE){pos=clamp(...pos);stop();follow()}
    if(ride?.type!=='air')settle(dt)
  }
  function move(dt,direction,input){
    if(ride){drive(dt,input);return}
    if(direction){manual(dt,direction);return}
    if(!auto){speed=approach=0;recover=Math.max(0,recover-dt*2);return}
    let ds=dt*PACE
    speed=PACE;time+=dt
    while(lead.length&&ds>1e-9){
      const [q]=lead,d=length(pos,q)
      if(d>1e-9)heading=Math.atan2(q[0]-pos[0],pos[1]-q[1])
      if(d<=ds){pos=q.slice();lead.shift();ds-=d;travel+=d}
      else{pos=[pos[0]+(q[0]-pos[0])*ds/d,pos[1]+(q[1]-pos[1])*ds/d];travel+=ds;ds=0}
    }
    if(lead.length){if(errand)follow();return}
    if(errand){stop();follow();return}
    const moved=guide.advance(ds,goal,arrived)
    if(moved>0){travel+=moved;heading=guide.heading;pos=guide.point()}
    // Arriving, or having nowhere to go, ends the run partway through this step.
    else if(ds>1e-9)stop()
    if(!auto)speed=0
  }
  function state(){
    const w=guide,front=w.front(goal),moving=speed>0
    let street=graph.edges[w.a].get(w.b)?.name
    const nearestStop=data.stops.findIndex(n=>length(pos,data.nodes[n])<26)
    if(nearestStop!==-1)street=PLACES[nearestStop]
    const detour=goal!==normal()
    const label=detour?(loose.has(goal.goal)?'Gold stamp':'Explore'):phase===0?'Indra Chowk':phase===1?'Asan':'Delivered!'
    const lane=w.distance(goal),total=data.lengths[Math.min(phase,1)]
    const progress=phase===2?1:Math.max(0,1-w.distance(normal())/total)
    let dir=null
    if(moving){
      dir=heading
      // On auto-run the camera looks a little way round the coming bend.
      if(auto&&!lead.length){
        let point=pos,left=9
        for(let i=0,next=front;i<10&&next!==-1;i++){
          const p=data.nodes[next],d=length(point,p)
          if(d>=left&&d>0){point=[point[0]+(p[0]-point[0])*left/d,point[1]+(p[1]-point[1])*left/d];break}
          point=p;left-=d;next=goal.next[next]
        }
        if(length(pos,point)>.2)dir=Math.atan2(point[0]-pos[0],pos[1]-point[1])
      }
    }
    // `rail` is where the arrows start; `lane` is the distance left from there.
    return {pos,y,airborne:vy!==0,ride,rail:w.point(),front,field:goal,goal:goal.goal,heading,dir,speed,approach,moving,auto,phase,lane,
      stamps:loose,progress,detour,label,street:street||'Old Kathmandu',travel,time,distance:lane+length(pos,w.point())}
  }
  function nudge(dx,dz,h=heading){
    if(ride)return
    if(auto)stop()
    heading=h
    if((dx||dz)&&push(dx,dz))follow()
  }
  return {set onVisit(fn){onVisit=fn},step,state,nudge,slow,go,walkTo,visit,jump,mount,dismount,leavable,abandon,spot,stop(){stop();follow()},run,reset,events,stamps,graph,free,
    set obstacles(fn){obstacles=fn},
    nearest:(p,r)=>nearest(graph,p,pickup,r),
    route:()=>pathTo(goal,guide.front(goal))}
}
