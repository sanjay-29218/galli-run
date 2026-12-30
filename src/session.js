import {network,field,walker,nearest,length,pathTo,footpath} from './navigation.js'
import {cityIndex} from './spatial.js'
import {begin,advance,outline,doors,typeOf} from './vehicles.js'
import {CARS} from './car.js'
import {handling} from './handling.js'
import {limitWing,margin,within} from './survey.js'
import {swimmer,swimPace} from './swim.js'
import {bank,CRAFT,roofExit,roofStep} from './flight.js'
import {rise} from './terrain.js'
// Metres per second. An easy run leaves time to see the street.
export const PACE=4.2,WALK=1.5,SPRINT=7
// STEP is the highest edge one can step onto; anything taller is a wall.
/*city*/const deep=globalThis.POKHARA // ground below the street: gorge and caves
/*end*/// In a jump the hands help: with it one gets over walls of up to 1.1 m.
const BODY=.4,EDGE=30,STEP=.42,HANDS=.12,JUMP=4.3,GRAVITY=13.5
// Deepest bed a vehicle can ford, in metres, and the speed at which it runs off a bank.
const FORD=.48,PLUNGE=8
const PLACES=/*city*/globalThis.POKHARA?['Lakeside','Prithvi Chowk','Mahendra Pul']:/*end*/['Kasthamandap','Indra Chowk','Asan']
// The player walks freely; walls and street furniture are solid. The lane
// network guides: it gives the distance, the arrows and the optional auto-run.
export function newSession(data,index=cityIndex(data),graph=network(data.nodes,data.roads,within(data)),fields) {
  const [start,shop,end]=data.stops
  const [pickup,delivery]=fields??[field(graph,shop),field(graph,end)]
  const bonus=[...graph.edges[data.route[26]].keys()].find(n=>!data.route.includes(n))
  const stamps=[data.route[9],/*city*/globalThis.POKHARA?data.route[26]:/*end*/bonus,data.route[50]]
  const [bx,bz,cx,cz]=data.bounds,bounds=[bx+EDGE,cx-EDGE,bz+EDGE,cz-EDGE]
  const wing=data.wing&&[data.wing[0]-EDGE,data.wing[1]+EDGE,data.wing[2]-EDGE]
  const clamp=(x,z)=>limitWing(Math.min(bounds[1],Math.max(bounds[0],x)),Math.min(bounds[3],Math.max(bounds[2],z)),wing)
  let guide=walker(graph,start),goal=pickup,auto=false,phase=0,loose=new Set(stamps),time=0
  // `lead` is the stretch of open ground to cover before joining a lane.
  let pos=data.nodes[start].slice(),heading=-.592,speed=0,travel=0,lead=[],errand=false,ride=null
  // Height above the street, for stairs, terraces and hills.
  let y=0,vy=0,onRoof=false,lift=null
  const interior=()=>!ride&&!onRoof&&index.interior?.(...pos)
  function takeLift(a){
    if(lift||vy||auto||!a.trip||!interior()?.acts.includes(a)||Math.abs(y-a.y)>.45||length(pos,a.at)>a.r)return false
    stop()
    lift={...a.trip,t:0}
    pos=lift.cab.slice();heading=lift.heading
    follow()
    return true
  }
  function ascend(dt){
    lift.t=Math.min(10,lift.t+dt)
    const t=lift.t/10
    y=lift.from+(lift.to-lift.from)*t*t*(3-2*t)
    if(t===1){pos=lift.door.slice();lift=null;follow()}
  }
  const events=[],swim=swimmer(events)
  let flood=0
  // Obstacles near a point, as [x, z, radius]. The scene fills this in; a rider
  // knocks over the light ones, so it is told who is asking.
  let contact,obstacles=(x,z,riding)=>[]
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
/*city*/  let excursion=null
/*end*/  function reset(){
/*city*/    excursion=null
/*end*/    swim.reset();flood=0
    lift=null;onRoof=false;phase=0;time=0;travel=0;ride=null;y=vy=0;guide=walker(graph,start);pos=data.nodes[start].slice();heading=-.592
    goal=pickup;loose=new Set(stamps);events.length=0;stop()
  }
  // Some mapped lanes squeeze past or under a building. Their centre line stays open.
  const onLane=(x,z,room=.45)=>{const hit=index.nearest(x,z,linked);return hit&&hit.d<room?hit:null}
  // Water has an edge too: a point that has to move to get dry is not open ground.
  const dry=(x,z)=>{const p=index.push(x,z,.02);return !!p&&length(p,[x,z])<.05}
  const free=(x,z,r=BODY)=>margin(data,x,z)>EDGE&&
    ((!!onLane(x,z)||!index.inside(x,z,r)&&dry(x,z))&&!obstacles(x,z).some(o=>Math.hypot(x-o[0],z-o[1])<o[2]+BODY))
  // Closest standing position on a 25 cm radial grid. A mapped
  // squeeze can admit a moving walker, but is not a safe spawn.
  function standingSpot([x,z],reach=12){
    for(let d=0;d<=reach;d+=.25){
      const n=Math.max(1,Math.ceil(2*Math.PI*d/.25))
      for(let i=0;i<n;i++){
        const a=i*2*Math.PI/n,u=x+d*Math.sin(a),v=z+d*Math.cos(a)
        if(margin(data,u,v)<=EDGE||index.inside(u,v,BODY))continue
        const q=index.push(u,v,BODY)
        if(q&&Math.hypot(q[0]-u,q[1]-v)<.001&&!obstacles(u,v).some(([a,b,r])=>Math.hypot(a-u,b-v)<r+BODY))return [u,v]
      }
    }
    return null
  }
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
    const path=footpath(pos,free,done,near,40000)??footpath(pos,(x,z)=>free(x,z,BODY-.08),done,near,90000,.13)
    if(!path)return false
    const last=path.at(-1),hit=onLane(last[0],last[1],.4)
    guide.place(hit.lane.from,hit.lane.to,hit.t)
    lead=[...path,guide.point()]
    return true
  }
  function run(){
    if(ride||swim.water||onRoof||interior())return false
    if(phase===2){reset();return true}
    if(auto){stop();follow();return true}
    if(!join())return false
    goal=normal();auto=true;return true
  }
  function go(id){
    if(ride||swim.water||onRoof||interior()||!Number.isInteger(id)||!Number.isFinite(pickup.cost[id]))return false
    if (id===guide.a&&length(pos,data.nodes[id])<.02)return false
    if(!join())return false
    goal=id===normal().goal?normal():field(graph,id)
    errand=false;auto=true;return true
  }
  // Walk straight to an open spot nearby, off the lanes if need be.
  function walkTo(target){
    if(ride||swim.water||onRoof||interior()||length(pos,target)>60)return false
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
  function ground(x,z,support=false){
    if(onRoof)return index.roof(x,z,y)??0
    if(ride)return index.raised(x,z,0)??0
    return index.bankWall(x,z)??index.raised(x,z,y,support?BODY-.001:0,vy?STEP+HANDS:0)??0
  }
  // Too tall to step onto, or a slope steeper than one can walk up.
  function steep(x,z,dx,dz){
    const h=ground(x,z)
    if(swim.wet&&h>STEP&&index.bankWall(x,z))return false
    if(swim.water||swim.pull)return h>Math.max(1.15,y+STEP)&&!index.column(x,z)
    if(h-y>(vy?STEP+HANDS:STEP))return true
/*city*/    if(deep&&!vy&&index.deep.some(d=>d.barred?.(x,z,y)))return true // railings and shrines below ground
/*end*/    const d=Math.hypot(dx,dz)
    return h>y+.02&&d>0&&ground(x+dx/d*1.2,z+dz/d*1.2)-y>1.5
  }
  // Settle onto the ground: up steps smoothly, off edges with gravity.
  function settle(dt){
    const col=onRoof||auto?null:index.column(...pos)
    if(ride){
      if(col){
        // Losing a vehicle to a puddle is no fun: over a shallow bed it ploughs on, slower.
        const bed=col.surface-col.depth
        if(ride.type!=='air'&&!flood&&bed>-FORD){
          if(!ride.wading)events.push(['splash',.5])
          ride.wading=true
          ride.v*=Math.exp(-dt*col.depth*2.4);speed=Math.abs(ride.v)
          vy=0;y+=(bed-y)*(1-Math.exp(-dt*16))
          return
        }
        if(!flood)events.push(['splash',.9])
        flood+=dt;ride.flooding=true
        ride.v*=Math.exp(-dt*(1.6+col.depth*3));speed=Math.abs(ride.v)
        // From a ford it follows the bed down; off a bank it sinks from the surface.
        if(ride.wading)y+=(bed-y)*(1-Math.exp(-dt*16))
        else y=col.surface-Math.min(col.depth,flood*1.6)
        if(flood>.65||col.depth>1.25)flooded()
        return
      }
      if(flood)ride.flooding=false
      ride.wading=false
      flood=0
    }
    // Land on a sill as soon as the leading foot reaches it. Keep its
    // support until the trailing foot is clear of the far edge.
    const h=ground(...pos,true)
    if(col&&!ride){
      if(vy||!swim.water&&y>col.surface+.45){
        vy-=GRAVITY*dt;y+=vy*dt
        if(y>col.surface){swim.tick(dt,null,0);return}
        if(vy<-7&&col.depth<1.15)events.push(['land',-vy*(1-col.depth/1.15)])
      }
      const w=swim.tick(dt,col,speed,-vy)
      vy=0;y+=(w.y-y)*(1-Math.exp(-dt*24))
      if(Math.abs(y-w.y)<.003)y=w.y
      return
    }
    if(!vy&&!swim.pull&&swim.wet&&h>y+STEP)swim.climb()
    swim.tick(dt,null,0)
    if(vy||y>h+.45){
      if(vy&&!ride&&h-y>STEP&&h-y<=STEP+HANDS){y+=STEP;return}
      vy-=GRAVITY*dt;y+=vy*dt
      if(y<=h){if(vy<-7)events.push(['land',-vy]);y=h;vy=0/*city*/
        // Whoever falls into the Seti or the sinkhole is carried off.
        if(deep&&y<-3&&index.deep.some(d=>d.torrent?.(...pos)))events.push(['swept'])
      /*end*/}
    }
    else{vy=0;y+=(h-y)*(1-Math.exp(-dt*16));if(Math.abs(h-y)<.002)y=h}
  }
  function jump(){if(swim.water?.swimming)return swim.dive();if(swim.water&&swim.water.depth>.45)return false;if(ride||lift||vy||swim.pull||y>ground(...pos,true)+.1)return false;if(auto){stop();follow()}vy=JUMP;y+=.01;return true}
  // Keep full clearance unless the mapped centre itself lacks room.
  // Derive the available radius from the wall at the projected centre.
  // At a pinched corner slide back towards the centre, never through
  // the rest of the wall. Props, cars and open water get no allowance.
  // Some mapped centres run through a wall that OpenStreetMap or a place puts there.
  // A handle may scrape past the plaster; no wheel goes deeper than this.
  const SCRAPE=.18
  function buried(x,z){
    if(!index.inside(x,z))return false
    const p=index.push(x,z,.001)
    return !p||Math.hypot(p[0]-x,p[1]-z)>SCRAPE
  }
  function squeeze(x,z,r,hit){
    if(!hit)return null
    const {a,dx,dz}=hit.lane,u=a[0]+dx*hit.t,v=a[1]+dz*hit.t
    if(!index.inside(u,v,r)||index.wet(x,z)&&!dry(x,z))return null
    const p=index.push(u,v,r),room=p?r-Math.hypot(p[0]-u,p[1]-v):0
    // At a bend the wheels can straddle the centre line. The wall
    // clearance at the centre is still the minimum for either wheel.
    if(ride?.type==='bike'){
      const across=Math.sin(ride.course)*dz+Math.cos(ride.course)*dx
      if(across*across>hit.lane.d2*.05)return null
      if(room>0)return index.push(x,z,room)
      if(buried(u,v))return null
      // Off centre at a corner: only as far back towards the centre as the corner asks.
      for(const k of [0,.25,.5,.75]){
        const p=[x+(u-x)*k,z+(v-z)*k]
        if(!buried(...p))return p
      }
      return [u,v]
    }
    const q=room>0?index.push(x,z,room):null
    if(q&&Math.hypot(q[0]-x,q[1]-z)<=hit.d+.001)return q
    return [u,v]
  }
  // One step of free movement: slide along whatever is in the way.
  // A shove can be much longer than a stride. Keep each contact on
  // the approach side of a thin wall, even at a low frame rate.
  function stride(dx,dz){
    const n=Math.ceil(Math.hypot(dx,dz)/.2)
    if(n<=1)return push(dx,dz)
    let moved=0
    for(let i=0;i<n;i++)moved+=push(dx/n,dz/n)
    return moved
  }
  function push(dx,dz,again=true){
    const ds=Math.hypot(dx,dz),from=pos
    let [x,z]=clamp(from[0]+dx,from[1]+dz)
    if(onRoof){
      // At a parapet or the wall of a roof room, slide along it.
      const h=ground(...pos)
      for(const a of [0,.7,-.7,1.35,-1.35]){
        const k=Math.cos(a),[u,v]=clamp(from[0]+(dx*k-dz*Math.sin(a))*k,from[1]+(dx*Math.sin(a)+dz*k)*k)
        if(!roofStep(index,u,v,h))continue
        pos=[u,v];return length(from,pos)
      }
      if(!vy||!index.column(x,z)||index.inside(x,z,BODY))return 0
      onRoof=false
    }
    // A wall, a stair rail and the street below can share the same x,z.
    // Keep each substep in its own storey even where a mapped lane is near.
    if(interior()){
      const q=index.push(x,z,BODY,y)
      if(!q||length(q,from)>ds*1.6+.02||Math.abs(ground(...q)-y)>(vy?1.15:.65))return 0
      pos=q
      return length(q,from)
    }
    let met=/*city*/deep&&!swim.water&&y<-2.2?[]:/*end*/obstacles(x,z)
    // Over a railing at the kerb.
    if(vy)met=met.filter(o=>!(o.low<=y+STEP+HANDS))
    // A solid reports the point of itself closest to the walker, so from inside it that is
    // the walker's own place and gives no way out. Thrown onto the fallen bike, or stepping
    // out of a cart: walk free of it first, it is solid again from outside.
    const within=(o,[a,b])=>!o.person&&(a-o[0])**2+(b-o[1])**2<.0025
    if(met.some(o=>within(o,[x,z]))&&obstacles(...from).some(o=>within(o,from)))met=met.filter(o=>o.person)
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
    const lane=onLane(x,z)
    // Squeeze only where the actual centre line needs it. A walker
    // crossing the lane cannot use its entire width to bypass a fence.
    if(/*city*/!(deep&&!swim.water&&y<-2.2)&&/*end*/(!lane||index.inside(x,z,BODY))){
      const mode=vy&&y>STEP||swim.water||swim.pull?'vault':swim.wet||y>STEP?'climb':'walk'
      // At a corner a shove can move the nearest point along the lane to
      // somewhere wider. Prefer full clearance when the wall only grazes us.
/*city*/      const clearStep=deep&&lane&&index.push(x,z,BODY,y,mode)
/*end*/      const out=/*city*/clearStep&&Math.hypot(clearStep[0]-x,clearStep[1]-z)<.12?clearStep:/*end*/squeeze(x,z,BODY,lane)??index.push(x,z,BODY,y,mode,y+(vy?STEP+HANDS:STEP),...from)
      if(out&&Math.hypot(out[0]-from[0],out[1]-from[1])<=ds*1.6+.02)[x,z]=out
      else{
        // Off the end of a bridge the bank asks for more than one stride sideways. Take it
        // in strides; only water gives way like this, never a wall.
        if(out&&ds>0&&(out[0]-from[0])*dx+(out[1]-from[1])*dz>0){
          const k=ds/length(from,out),q=[from[0]+(out[0]-from[0])*k,from[1]+(out[1]-from[1])*k]
          if(length(from,out)<.6&&!index.inside(...q,BODY)&&!index.wet(...q)&&!steep(...q,q[0]-from[0],q[1]-from[1])){pos=q;return ds}
        }
        const hit=onLane(...from)
        if(!hit)return 0
        const {dx:u,dz:v,d2}=hit.lane,k=(dx*u+dz*v)/d2
        x=from[0]+u*k;z=from[1]+v*k
        const along=onLane(x,z)
        if(!along)return 0
        if(index.inside(x,z,BODY-.001)){
          const q=squeeze(x,z,BODY,along)
          if(!q)return 0
          const d=length(from,q),t=Math.min(1,ds/(d||1))
          x=from[0]+(q[0]-from[0])*t;z=from[1]+(q[1]-from[1])*t
        }
      }
    }
    // A wall correction must not press us back into a post or car.
    for(const obstacle of met){
      if(obstacle.person)continue
      const [a,b,r]=obstacle
      const d=(x-a)**2+(z-b)**2
      if(d<(BODY+r-.01)**2&&d<(from[0]-a)**2+(from[1]-b)**2-1e-5)return 0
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
    wanted=swim.pull?Math.min(1.3,wanted):swimPace(wanted,swim.water)
    if(recover>0){
      recover=Math.max(0,recover-dt/(.13+.61*(1-retained)))
      wanted*=1-(1-retained)*recover
    }
    // Brake into a sharp change of direction instead of skating sideways
    // at full sprint while the torso catches up.
    const facing=Math.atan2(dx,-dz),turn=facing-heading
    if(speed>.2&&wanted&&Math.cos(turn)<.8)speed*=.6+.4*Math.cos(turn)
    speed=wanted?speed+Math.min(21*dt,(wanted-speed)*(1-Math.exp(-dt*10))):Math.max(0,speed-42*dt)
    // Keep the incoming speed across the substeps that resolve body overlap.
    approach=Math.max(speed,approach*Math.exp(-dt*4))
    const norm=Math.hypot(dx,dz)||1,ds=speed*dt,moved=stride(dx/norm*ds,dz/norm*ds)
    heading=facing;travel+=moved
    if(moved<ds*.6)speed=moved/dt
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
      for(const o of obstacles(x,z,ride.type==='car'?'car':true)){
        const [a,b,w]=o,d=Math.hypot(x-a,z-b)
        // An interior point follows the probe. Remember just that prop
        // until the whole vehicle is clear, even as the closest point moves.
        if(o.prop){
          if(d<.001||grace.has(o.prop)&&d<r+w)found.add(o.prop)
        }else if(d<r+w-.02)found.add(mark(a,b))
      }
    }
    return found
  }
  function clear(x,z,r){
    ;[x,z]=clamp(x,z)
    for(const o of obstacles(x,z,ride?.type==='car'?'car':true)){
      const [u,v,s]=o,d=Math.hypot(x-u,z-v),need=s+r-d
      if(need<=0||grace.size&&grace.has(o.prop??mark(u,v)))continue
      if(ride&&Math.abs(ride.v)>=4)o.strike?.(ride,CARS[ride.kind])
      // A newly streamed box may already contain a wheel. Movement
      // substeps are shorter than its radius, so a normal approach will
      // have met the outer face before the closest point becomes itself.
      if(d<.001){
        if(!o.prop)return null
        grace.add(o.prop)
        continue
      }
      x+=(x-u)*need/d;z+=(z-v)*need/d
    }
    // Mapped archways are already cut out of the wall polygons.
    // A lane centre can pass close enough to a wall to hide a bumper.
    // The water's edge stops a slow vehicle like a kerb. Only one at speed, or already in, goes on.
    let out=index.push(x,z,r,0,ride&&(Math.abs(ride.v)>PLUNGE||ride.wading||ride.flooding)?'drive':null)
    // Doorways into courtyards are for people.
    if(ride&&out&&index.onlyFeet(...out))return null
    if(ride?.type==='bike'&&r<=.38&&(!out||out[0]!==x||out[1]!==z))
      out=squeeze(x,z,r,onLane(x,z,.3))??out
    return out&&!ride?.flooding&&/*city*/(/*end*/ground(...out)-y>STEP+.1/*city*/||deep&&ground(...out)<y-1.2)/*end*/?null:out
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
  const sky={bounds,wing,ground:(x,z)=>ground(x,z),roof:index.roof,hit:(...args)=>index.hit(...args)??index.airspace?.hit(...args)??null,water:(x,z)=>index.wet(x,z)&&!dry(x,z)}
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
    input=ride.flooding?{throttle:0}:assist(dt,input)??input
    if((grace.size||Math.abs(ride.v)<.3)&&++trips%10===0){
      const now=overlaps()
      grace=Math.abs(ride.v)<.3?now:new Set([...grace].filter(k=>now.has(k)))
    }
    const result=advance(ride,dt,input,clear,sky)
    contact?.(ride,pos,heading,result)
    const {moved,crash}=result
    pos=ride.pos;heading=ride.heading;speed=Math.abs(ride.v);travel+=moved
    const s=Math.sin(heading)*.6,c=-Math.cos(heading)*.6
    const slope=Math.max(-.7,Math.min(.7,Math.atan((ground(pos[0]+s,pos[1]+c)-ground(pos[0]-s,pos[1]-c))/1.2)))
    if(!vy&&!input.auto)vy=handling.crest?.(ride,slope)||0
    ride.slope+=(slope-ride.slope)*(1-Math.exp(-dt*12))
    // The street's own climb: hardest on a pedal bike, then on buses and trucks.
    // Standing still, the brakes hold.
    if(input.throttle||Math.abs(ride.v)>.3){
      const grade=(rise(pos[0]+s*2.5,pos[1]+c*2.5)-rise(pos[0]-s*2.5,pos[1]-c*2.5))/3
      const slopeForce=grade*((ride.family??ride.kind)==='cycle'?19:CARS[ride.kind]?.big?11:7)+Math.sin(ride.slope)*4.5
      const next=ride.v-slopeForce*dt
      ride.v=ride.v*next<0||!ride.v?0:next
    }
    speed=Math.abs(ride.v)
    if(crash>2)events.push(['bump',crash])
    if(moved<1e-6)return
    time+=dt;follow();call(4,8)
  }
  // An open stretch of street for a whole vehicle, at or near a point.
  function spot(kind,at,facing){
    if(typeOf(kind)==='air')return {at:at.slice(),heading:facing}
    const probes=outline(kind),open=(x,z,h)=>{
      const s=Math.sin(h),c=Math.cos(h),base=ground(x,z)
/*city*/      if(deep&&base< -1.2)return false // a cave entrance is no place to park
/*end*/      return probes.every(([u,v,r])=>{
        const a=x+s*v+c*u,b=z-c*v+s*u,q=index.push(a,b,r)
        return q&&!index.onlyFeet(a,b)&&length(q,[a,b])<.005&&ground(a,b)<=base+STEP+.1&&!obstacles(a,b,true).some(([m,n,w])=>Math.hypot(a-m,b-n)<r+w)
      })
    }
    if(open(...at,facing))return {at:at.slice(),heading:facing}
    // In a car park away from the lane network the next bay is often free.
    // Search it before sending the rider all the way out to a mapped street.
    if(index.closest(...at,linked)?.d>12){
      for(let d=1;d<=10;d++)for(let i=0;i<16;i++){
        const a=facing+i*Math.PI/8,x=at[0]+d*Math.sin(a),z=at[1]-d*Math.cos(a)
        if(open(x,z,facing))return {at:[x,z],heading:facing}
      }
    }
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
  function mount(kind,at,facing,height,body){
    // Some road endpoints lie outside the playable survey. Resolve a
    // handover there before testing the doors or constraining the wheels.
    if((margin(data,...at)<EDGE/*city*/||deep&&index.raised(...at,0)<-1.2/*end*/)&&typeOf(kind)!=='air'){
      const q=spot(kind,clamp(...at),facing)
      at=q.at;facing=q.heading
    }
    swim.reset();flood=0
    lift=null;onRoof=false;stop();goal=normal();ride=begin(kind,at,facing,height??ground(...at))
    y=ground(...at)
    if(body)ride.fleet=body
    // Pull a tightly parked bike or car out toward the lane.
    const s=Math.sin(facing),c=Math.cos(facing),tight=([u,v,r])=>{const x=at[0]+s*v+c*u,z=at[1]-c*v+s*u,q=clear(x,z,r);return !q||ride.type==='car'&&length(q,[x,z])>.25}
    grace=ride.type==='air'?new Set():overlaps()
    if(!body&&ride.type!=='air'&&outline(kind).some(tight)){
      const {lane,t}=index.closest(at[0],at[1],linked)
      let way=Math.atan2(lane.dx,-lane.dz)
      if(Math.cos(way-facing)<0)way+=Math.PI
      // A lane can be narrower than a bus, or cross a terrace.
      // Test the entire replacement pose before accepting it.
      const q=spot(kind,[lane.a[0]+lane.dx*t,lane.a[1]+lane.dz*t],way)
      ride.pos=q.at;ride.heading=ride.course=q.heading
      grace=overlaps()
    }
    pos=ride.pos;heading=ride.heading;y=ride.type==='air'?ride.y:ground(...pos);vy=0;follow()
  }
  // Appear somewhere else, for the map and for missions.
  let onVisit
  function visit(at,facing=heading,roofY,foot=0){
/*city*/    excursion=null
/*end*/    onVisit?.()
    swim.reset();flood=0
    lift=null;y=0
    const site=!ride&&index.interior?.(...at)
    if(site&&foot>0){
      const rest=site.restore(...at,foot)
      at=rest.at;y=rest.y
    }
    onRoof=!ride&&roofY!=null&&roofStep(index,...at,roofY)
    stop();goal=normal();vy=0
    pos=onRoof?at.slice():index.push(at[0],at[1],BODY,y,ride?null:"walk")
    // No room there at all, deep inside a block of houses: the closest street.
    if(!pos){const {lane,t}=index.closest(at[0],at[1],linked);pos=[lane.a[0]+lane.dx*t,lane.a[1]+lane.dz*t]}
    heading=facing;y=ground(...pos)
    if(!ride&&!onRoof)y=swim.tick(0,index.column(...pos),0)?.y??y
    if(ride){
      const q=spot(ride.kind,pos,facing)
      pos=q.at;heading=q.heading;y=ground(...pos)
      ride={...begin(ride.kind,pos,heading,y),fleet:ride.fleet}
      grace=ride.type==='air'?new Set():overlaps()
    }
    follow()
  }
  // Step off beside the vehicle and hand it back so it can be parked. Null in the air,
  // with no safe footing at a roof edge, or at speed.
  const leavable=()=>!ride||(ride.type==='air'?ride.landed&&ride.v<=6:ride.type!=='car'||Math.abs(ride.v)<=6)
  function dismount(){
    if(!leavable())return null
    const {kind,type,heading:h,fleet}=ride,at=pos.slice(),height=y
    const body=outline(kind),c=Math.cos(h),s=Math.sin(h)
    function exit(x,z){
      if(!free(x,z)||index.inside(x,z,BODY)||!dry(x,z)||ground(x,z)>height+STEP)return false
      const u=(x-at[0])*c+(z-at[1])*s,v=(x-at[0])*s-(z-at[1])*c
      return body.every(([a,b,r])=>(u-a)**2+(v-b)**2>=(r+BODY)**2)
    }
    const roof=type==='air'&&height>ground(...pos)+.4
    const beside=doors(kind).map(([u,v])=>[at[0]+c*u+s*v,at[1]+s*u-c*v])
    // Beside a stair tower the doors may open onto its wall: any clear spot round the hull.
    let out=roof?roofExit(index,at,height,beside,(x,z)=>
      CRAFT[kind].body?.some(([ahead,w,low])=>low<1.9&&Math.hypot(x-at[0]-s*ahead,z-at[1]+c*ahead)<w+BODY)):
      beside.find(p=>exit(...p))??null
    if(roof&&!out)return null
    onRoof=roof
    // No door is clear, or it opens over water: the closest dry ground.
    for(let r=1;r<45&&!out;r+=1.5)for(let a=0;a<6.28;a+=1.5/r){
      const x=at[0]+Math.sin(a)*r,z=at[1]+Math.cos(a)*r
      if(exit(x,z)){out=[x,z];break}
    }
    if(!out)return null
    ride=null;speed=0;grace.clear()
    pos=out;y=ground(...pos);vy=0;follow()
    return {kind,type,pos:at,heading:h,y:height,fleet}
  }
  // Leave whatever it is, wherever it is. Says whether it was still flying.
  function abandon(){
    if(!ride)return null
    const {kind,type,heading}=ride,left={kind,type,fleet:ride.fleet,pos:pos.slice(),heading,y,aloft:!leavable()&&type==='air'}
    ride=null;speed=0;grace.clear()
    return left
  }
  // A flooded vehicle cannot be boarded again. Aircraft go home through
  // the existing pad logic. The driver stays where the vehicle sank.
  function flooded(){
    if(!ride||!(ride.ditched||flood))return
    const left=abandon()
    flood=vy=0;stop()
    y=swim.tick(0,index.column(...pos),0,9)?.y??ground(...pos)
    events.push(['flooded',left])
    follow()
  }
  // Last resort for a blocked bank, e.g. a vehicle or a crowd fills a gate.
  function ashore(){
    if(!swim.water||swim.water.under)return false
    const q=bank(index,{free},pos)
    if(!q)return false
    pos=q;y=ground(...pos);vy=0;swim.tick(0,null,0);stop();follow()
    return true
  }
  // A plane that has come to rest against the roofs has no runway left to use.
  let hung=0
  function strand(dt){
    hung=ride.kind==='plane'&&ride.v<3&&y>ground(...pos)+.4?hung+dt:0
    if(hung>4){hung=0;events.push(['stranded'])}
  }
  // `direction` steers a walker: [x, z, pace]. `input` drives a bike.
  function step(dt,direction,input={}){
    if(lift)return ascend(dt)
/*city*/    if(input.excursion){
      if(!excursion)swim.reset()
      excursion=input.excursion
      travel+=length(pos,excursion.pos)
      pos=excursion.pos;heading=excursion.heading;speed=Math.abs(excursion.v)
      y=excursion.y-rise(...pos);vy=0;time+=dt
      return
    }
/*end*/    move(dt,direction,input)
    if(auto&&margin(data,...pos)<EDGE){pos=clamp(...pos);stop();follow()}
    if(ride?.type!=='air')settle(dt)
  }
  function move(dt,direction,input){
    if(ride){drive(dt,input);return}
    if(direction){manual(dt,direction);return}
    if(!auto){
      if(speed>.24&&!recover)return manual(dt,[Math.sin(heading),-Math.cos(heading),0])
      speed=approach=0;recover=Math.max(0,recover-dt*2);return
    }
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
    const label=detour?(loose.has(goal.goal)?'Gold stamp':'Explore'):phase===0?(/*city*/globalThis.POKHARA?'Prithvi Chowk':/*end*/'Indra Chowk'):phase===1?(/*city*/globalThis.POKHARA?'Mahendra Pul':/*end*/'Asan'):'Delivered!'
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
    return {...swim.state(),pos,y,onRoof,lift,interior:interior()?.name,airborne:vy!==0,ride,/*city*/excursion,/*end*/rail:w.point(),front,field:goal,goal:goal.goal,heading,dir,speed,approach,moving,auto,phase,lane,
      stamps:loose,progress,detour,label,street:street||(/*city*/globalThis.POKHARA?'Pokhara':/*end*/'Old Kathmandu'),travel,time,distance:lane+length(pos,w.point())}
  }
  function nudge(dx,dz,h=heading){
    if(ride||lift)return
    if(auto)stop()
    heading=h
    if((dx||dz)&&stride(dx,dz))follow()
  }
  return {set onVisit(fn){onVisit=fn},takeLift,step,state,nudge,slow,go,walkTo,visit,jump,ashore,flooded,mount,dismount,leavable,abandon,spot,stop(){stop();goal=normal();follow()},run,reset,events,stamps,graph,free,standingSpot,
    get walkingPosition(){return ride?null:pos},
    set obstacles(fn){obstacles=fn},set contact(fn){contact=fn},
    nearest:(p,r)=>nearest(graph,p,pickup,r),
    route:()=>pathTo(goal,guide.front(goal))}
}
