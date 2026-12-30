import {Q,room,share as portion} from './quality.js'
import {terrainVertex,terrainUniforms} from './terrain.js'
import {three} from './three-kit.js'
import {junctions} from './junctions.js'
import {track,rollTo,wheels} from './road-motion.js'
import {trafficPost} from './junctions-post.js'
import {receiveCityShadows} from './sunlight.js'
import {CARS} from './car.js'
import {BOUNDS} from './vehicle-bounds.js'
import {collision} from './crash.js'
import {BIKES} from './ride.js'
import {seatedTrafficAsync} from './runner-seats.js'
import {LENS} from './lens.js'
import {refusal,slowEnough,chooseVehicle} from './takeover.js'
import {marketNear} from './dressing.js'
import {oldTown} from './towns.js'
/*city*/import {fleet as lakeFleet,vehicle,calm,street} from './pokhara/life.js'
import {keep,lakeKerb,own,bow,narrow} from './pokhara/strip.js'
/*end*/
const types={...CARS,moto:{length:2.05,width:.76,wheel:.32},scooter:{length:1.93,width:.76,wheel:.28}}
// Each variant fits the route envelope of the bike it replaces. Keep
// wheel radii, kerb weight, cadence and takeover identity with the model.
const pedal=['roadster','mountain','vendor']
const motors=['sathi','gorkha','baagh','himal','naag','sathi','baagh','danfe','yak','gorkha']
for(const [kind,k] of Object.entries(BIKES))if(k.family)
  types[kind]={...(types[k.family]??{length:1.82,width:.76}),...k}
const fleet=/*city*/globalThis.POKHARA?lakeFleet:/*end*/['taxi','taxi','hatch','sedan','jeep','tempo','moto','scooter','moto','scooter','scooter','moto',
  'micro','micro','bus','private','tipper','pickup','van','police'] // compact SUVs share the jeep's place, see candidate()
// Mostly white, silver and grey, some red and dark blue. All different: no two alike drive together.
const colours=[0xf7f5f1,0xb42820,0xc3c7ca,0xf1f2ee,0x999f9f,0x254062,0xece9e1,0xb7c3c6,0x5f666a,0xe1ddd3,0x343b40,0xd4d7d8]
const bikes=[0x17181e,0xc72e23,0x244681,0xb7bec6,0x3f494e,0x791e29,0x292d34,0x227eaa,0xece7df,0x7d8288,0x152b43,0x13685c]
const paints={
  scooter:bikes,moto:bikes,taxi:[0xffffff,0xfafaf3],hatch:colours,
  sedan:[0xf4f4f0,0xc2c6c8,0x9d1f22,0xecece6,0x747a7e,0xf8f8f5,0x22355c,0xb4b9bc,0x3a3d40],suv:[0xf1f2ef,0xb4b9bc,0x2b2e31,0xf7f7f4,0x8f1d20,0x5c6468,0xe9e9e4,0x1f3a63,0xc9cccd],
  jeep:[0xf2f2ed,0xaeb3b5,0xf7f6f1,0x5b5e60,0x7a2022,0xe8e6de,0x24344e,0x2f4032],pickup:[0xf4f4f0,0xc4c8ca,0xecece7,0x5f666a,0x8c1d1f,0xf8f8f4,0x203555,0x2a2d30],
  micro:[0xf3f3ee,0xc3c7c9,0xf8f7f2,0x266487,0xe0ddd2,0x851f31,0xe9e7df,0x313135],
  bus:[0x1661a8,0x1b467a,0x2783af,0x143784,0x176885],private:[0xe8d5a8,0xc54730,0x207c7b,0x485891,0xad3448],
  tempo:[0x148560,0x1b6040,0x499f57,0x028882,0x195b4e],police:[0x203c67,0x1c2c41,0x345779,0x19244c],
  tipper:[0x197077,0x4f6c37,0xb44528,0x225692,0xd89635,0x78423c],
  van:[0xf6f6f6,0xaeb5b5,0xe0d7c3,0x9eb5c5,0x344558,0xb03a24]
}
const jackets=[0x223550,0x9b3244,0x293136,0x955438,0x397364,0xc17c22,0x717c82,0x5c3562,0x3476a1,0xd8c4ad,0x306058,0xd86446,0x3a4549,0x8db0c7]
const helmets=[0x181b21,0x272e33,0xe4e4da,0xaf2920,0x4c555d,0x213c6c,0xdb781b,0xb9bbc2]
const fabric=[0xb52548,0xeda42f,0x076d69,0x623b81,0xe3c6a1,0x8a302e,0x328697,0xcc5131]
const clip=(n,a,b)=>Math.max(a,Math.min(b,n))
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a))
const usable=l=>l.k>=1&&l.k<=3&&l.w>=4
export function shape(kind,x,z,h,colour){
  const k=types[kind]
  return {kind,name:kind,x,z,heading:h,turn:Math.PI-h,fx:Math.sin(h),fz:-Math.cos(h),colour,
    l:k.length/2,w:k.width/2,hull:BOUNDS[kind],k,bike:!CARS[kind],speed:0,steer:0,spin:0,wait:0}
}
// Keep planning gaps in road coordinates. At contact the projection of
// the measured shell must also clear, including a rearward model centre.
// Don't add a second courtesy gap on top of an overhanging bumper.
function separation(a,b,normal){
  const A=a.hull??a,B=b.hull??b,u=A.offset??0,v=B.offset??0
  const x=b.x-a.x+b.fx*v-a.fx*u,z=b.z-a.z+b.fz*v-a.fz*u
  const c=Math.abs(a.fx*b.fx+a.fz*b.fz),s=Math.abs(a.fx*b.fz-a.fz*b.fx)
  const d=x*a.fx+z*a.fz,e=z*a.fx-x*a.fz,f=x*b.fx+z*b.fz,g=z*b.fx-x*b.fz
  const al=Math.abs(d)-A.l-c*B.l-s*B.w,aw=Math.abs(e)-A.w-s*B.l-c*B.w
  const bl=Math.abs(f)-B.l-c*A.l-s*A.w,bw=Math.abs(g)-B.w-s*A.l-c*A.w
  const gap=Math.max(al,aw,bl,bw)
  if(normal){
    const q=gap===al||gap===aw?a:b,long=gap===al||gap===bl
    const sign=(gap===al?d:gap===aw?e:gap===bl?f:g)>0?-1:1
    normal.x=sign*(long?q.fx:-q.fz);normal.z=sign*(long?q.fz:q.fx)
  }
  return gap
}
export function intersects(a,b,pad=0){
  const x=b.x-a.x,z=b.z-a.z
  if(Math.abs(x)>a.l+b.l+pad+1||Math.abs(z)>a.l+b.l+pad+1)return false
  const c=Math.abs(a.fx*b.fx+a.fz*b.fz),s=Math.abs(a.fx*b.fz-a.fz*b.fx)
  return Math.abs(x*a.fx+z*a.fz)<a.l+c*b.l+s*b.w+pad&&Math.abs(z*a.fx-x*a.fz)<a.w+s*b.l+c*b.w+pad&&
    Math.abs(x*b.fx+z*b.fz)<b.l+c*a.l+s*a.w+pad&&Math.abs(z*b.fx-x*b.fz)<b.w+s*a.l+c*a.w+pad||
    separation(a,b)<0
}
// Use the same four axes to measure separation on contact. A bumper
// nudged into our courtesy gap may move out, including in reverse.
function opening(c,q,o){
  return separation(q,o)>separation(c,o)+1e-7
}
// Signed clearance to a round obstacle. Keep the sign even *inside* the
// rectangle so a vehicle already touching can escape, never push deeper.
function clearance(c,x,z,r){
  const u=x-c.x,v=z-c.z
  const k=c.hull??c,a=Math.abs(u*c.fx+v*c.fz-(k.offset??0))-k.l,b=Math.abs(u*c.fz-v*c.fx)-k.w
  return (a>0&&b>0?Math.sqrt(a*a+b*b):Math.max(a,b))-r
}
function encroaches(q,c,x,z,r){
  const d=clearance(q,x,z,r)
  return d<0&&(!c||d<clearance(c,x,z,r)-1e-7)
}
function blocked(index,q){
  const {x,z,fx,fz}=q,{w,l,offset=0}=q.hull??q,n=Math.ceil(l/w),d=l/n,r=Math.sqrt(d*d+w*w)+.06
  for(let j=0;j<n;j++){
    const t=offset+(2*j+1)*d-l
    if(index.inside(x+fx*t,z+fz*t,r))return true
  }
  return false
}
const left=(lane,bike)=>lane.way&&lane.w>=7
  ?bike?.24:Math.min(lane.w*.28,2.06)
  :Math.min(lane.w/2-(bike?.52:1),lane.w*(bike?.16:.237))
function sample(path,i,out){
  const n=Math.floor(i),a=path[n],b=path[n+1]??a,t=i-n
  out.x=a.x+(b.x-a.x)*t;out.z=a.z+(b.z-a.z)*t
  out.fx=a.fx+(b.fx-a.fx)*t;out.fz=a.fz+(b.fz-a.fz)*t
  const norm=1/Math.sqrt(out.fx*out.fx+out.fz*out.fz)
  out.fx*=norm;out.fz*=norm
  return out
}
const step=.85
// Build local directed links from the spatial index. The pedestrian graph
// deliberately retains both directions even on divided carriageways.
function routing(index,graph,nodes,random,signals){
  const links=new Map(),lanes=[]
  // Some OSM pedestrian ways have the same encoded width and kind as
  // through lanes. Their exact geometry remains in the walking graph.
  const walks=(index.places??[]).filter(p=>p.pedestrian)
  function gather(p){
    links.clear();lanes.length=0
    const incoming=new Map()
    for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++)
      for(const lane of index.lanesIn(Math.floor(p[0]/64)+i,Math.floor(p[1]/64)+j)){
        if(!usable(lane)/*city*/||graph.motor&&!graph.motor[lane.from]/*end*/||lane.k===1&&walks.some(p=>p.pedestrian(lane)))continue
        const {from,to,way}=lane
        for(const sign of [1,-1]){
          if(way&&sign!==way)continue
          const a=sign===1?from:to,b=sign===1?to:from
          const edge=graph.edges[a]?.get(b)
          if(!edge||!edge.metres)continue
          const link={lane,a,b,history:{},d:edge.metres,fx:lane.dx*sign/edge.metres,fz:lane.dz*sign/edge.metres}
          if(!links.has(a))links.set(a,[])
          links.get(a).push(link)
          if(way&&lane.k>=2){
            const arm=incoming.get(b)
            if(arm&&arm.a!==a&&arm.fx*link.fx+arm.fz*link.fz>.56)arm.merge=link.merge=true
            else incoming.set(b,link)
          }
          if(Math.hypot(lane.a[0]+lane.dx*.5-p[0],lane.a[1]+lane.dz*.5-p[1])<245)lanes.push(link)
        }
      }
    return lanes
  }
  // Round corners with a moving average of the offset centreline, then
  // resample by arc length. Cache only routes with clear pavement to the exit.
  function *plan(start,at,k,p,bike,parked,yaw,was=null,columns=was?.columns){
    let e=start,dist=-at
    const spans=[],phase=was?.phase??random()*6.28,since=was?.since??0,bias=Math.sin(phase)
    for(let i=0;i<90;i++){
      // Keep through freight off the historic streets and the approaches
      // to central Kathmandu. Apply this to route extensions as well.
      if(k===CARS.tipper&&(e.lane.k<2||oldTown(...nodes[e.a])||
        (nodes[e.a][0]+60)**2+(nodes[e.a][1]+40)**2<1000**2))return
      const drift=e.lane.w>=6?bias*(bike?e.lane.way?.09:.22:k.big?.105:.17):0
      spans.push({...e,dist,off:left(e.lane,bike)+drift})
      dist+=e.d
      if(dist>500||dist>42&&Math.hypot(nodes[e.b][0]-p[0],nodes[e.b][1]-p[1])>224)break
      let best=-Infinity,next=null
      for(const v of links.get(e.b)??[]){
        if(v.b===e.a||k.big&&(v.lane.k<2||v.lane.w<6))continue
        const cos=v.fx*e.fx+v.fz*e.fz
        if(cos<-.42)continue
        const score=cos+random()*1.45+.42*v.lane.k+(e.lane.road===v.lane.road?.46:0)
        if(score>best){best=score;next=v}
      }
      if(!next)break
      e=next
    }
    if(dist<35)return
    const service=k===CARS.bus||k===CARS.micro||k===CARS.private||k===CARS.tempo
    const stops=service?signals.stops(spans):[]
    let side=0
    const center={},offset={}
    function raw(s,out){
      while(side+1<spans.length&&spans[side+1].dist<=s)side++
      while(side>0&&spans[side].dist>s)side--
      const v=spans[side],a=nodes[v.a],d=s-v.dist
      // Filter beside larger vehicles on broad roads. Move back before a bend.
      let off=v.off
      const width=v.lane.w
      // Filter on the median side on divided roads. Keep the same
      // channel as the road widens so that a bike does not cross the
      // entire bus bay just as the bus swings out from the kerb.
      if(bike&&width>=7){
        const channel=v.lane.way?.37:width*.5-.65
        off=channel-.14+.13*Math.sin(phase+(s+since)*.12)
        // Stagger bikes across adjacent channels rather than one long file.
        if(columns&&width>=8)off+=v.lane.way?phase<2?1.32:phase>4?2.94:0:phase<3?-1.22:0
      }else if(service&&v.lane.way&&width>=12){
        off=width*.353
      }else if(!k.big&&!bike&&phase<.63&&(v.lane.way?width>=9:width>=13)){
        off=v.lane.way?.14:1.19
      }
      if(stops.length)for(const b of stops){
        const d=Math.abs(b.d-s),t=clip((18-d)/13,0,1)
        if(t)off+=(width*.5-k.width*.5-.22-off)*t*t*(3-2*t)
      }
/*city*/      // The closed row of scooters at Lakeside's kerb.
      if(globalThis.POKHARA)off=keep(index,v.lane,v.a===v.lane.from?1:-1,off,k.width)
/*end*/      out.x=a[0]+d*v.fx+off*v.fz;out.z=a[1]+d*v.fz-off*v.fx;out.v=v
/*city*/      if(globalThis.POKHARA&&v.lane.way&&own(v.lane)){out.x=a[0]+d*v.fx;out.z=a[1]+d*v.fz;bow(out,v.fx,v.fz,bike,k.width)}
/*end*/      return out
    }
    const radius=k.big?5:bike?2:3.4,path=[],q={w:k.width/2,l:k.length/2}
    let prev,remain=0,work=0
    // A longer route that cannot get past some corner is kept as far as the
    // junction before it, where the next try may turn another way.
    const cut=v=>{
      let n=path.length
      while(n&&path[n-1].v===v)n--
      path.length=Math.max(0,n-9)
      return was&&path.length>20
    }
    drive:for(let s=0;s<=dist-1;s+=step){
      const at=raw(s,center),v=at.v
      let x=0,z=0
      for(let j=-4;j<=4;j++){
        const a=j===0?at:raw(s+j*radius/4,offset),w=5-Math.abs(j)
        x+=a.x*w;z+=a.z*w
      }
      x/=25;z/=25
      if(prev){
        const dx=x-prev.x,dz=z-prev.z,d=Math.sqrt(dx*dx+dz*dz)
        while(remain<d){
          const u=remain/d
          q.x=prev.x+dx*u;q.z=prev.z+dz*u;q.fx=dx/d;q.fz=dz/d
          if(++work>=36){work=0;yield}
          if(blocked(index,q)||parked.some(o=>intersects(q,o,.6))){if(cut(v))break drive;return}
          const lane=v.lane,a=lane.a,t=clip(((q.x-a[0])*lane.dx+(q.z-a[1])*lane.dz)/lane.d2,0,1)
          if((q.x-a[0]-lane.dx*t)**2+(q.z-a[1]-lane.dz*t)**2>(lane.w*.5-.25)**2){
            const hit=index.nearest(q.x,q.z,usable)
            if(!hit||hit.d>hit.lane.w/2){if(cut(v))break drive;return}
          }
          const h=Math.atan2(q.fx,-q.fz),last=path.at(-1)
          if(last&&Math.abs(angle(h-last.heading))>(bike?.58:k.big?.22:.35)){if(cut(v))break drive;return}
          path.push({x:q.x,z:q.z,heading:h,fx:q.fx,fz:q.fz,v,limit:[0,5.3,9.4,13][lane.k]})
          remain+=step
        }
        remain-=d
      }
      prev??={}
      prev.x=x;prev.z=z
      if(path.length>35&&(x-p[0])**2+(z-p[1])**2>202**2)break
    }
    if(path.length<(was?20:34))return
    const end=path.at(-1)
    if(!was&&(end.x-p[0])**2+(end.z-p[1])**2<190**2&&(end.x-p[0])*Math.sin(yaw)-(end.z-p[1])*Math.cos(yaw)>-40)return
    for(let i=path.length-2;i>=0;i--){
      const a=path[i],b=path[i+1]
      // Acute Y junctions share asphalt well before the graph node.
      // Mark both approaches and the first car length after the join.
      if(a.v.merge&&a.v!==b.v&&links.get(a.v.b)?.length===1){
        const merge={id:a.v.b,arm:a.v.a,at:i}
        for(let j=Math.max(0,i-42);j<=Math.min(i+9,path.length-1);j++)path[j].merge=merge
      }
      const bend=Math.abs(angle(path[Math.min(i+4,path.length-1)].heading-a.heading))
      a.limit=Math.min(a.limit,Math.sqrt(11/(bend+.01)),path[i+1].limit+.34)
    }
    signals.gates(path,stops)
    return Object.assign(path,{phase,since,k,bike,columns})
  }
  // A longer copy of a route that ends in the player's sight: planned on from
  // the last link in the same channel, and joined where both run together.
  // Where nothing leads on from there, `back` junctions earlier.
  function *extend(path,p,parked,from,back){
    let at=path.length-3
    const least=back?45:17
    for(;back>0&&at>from;back--){
      const {v}=path[at]
      while(at>from&&path[at].v===v)at--
      at-=8
    }
    const a=path[at],e=at>from&&links.get(a.v.a)?.find(l=>l.b===a.v.b)
    if(!e)return
    const n=nodes[a.v.a],along=(a.x-n[0])*e.fx+(a.z-n[1])*e.fz
    const more=yield* plan(e,along,path.k,p,path.bike,parked,0,{columns:path.columns,phase:path.phase,since:path.since+at*step})
    if(!more||more.length<least)return
/*city*/    // A blocked road can cut a retry back to the same junction.
    // Keep looking for an earlier turn that actually leaves the view.
    if(globalThis.POKHARA&&(more.at(-1).x-p[0])**2+(more.at(-1).z-p[1])**2<161**2)return
/*end*/    const b=more[0]
    if((a.x-b.x)**2+(a.z-b.z)**2>.3**2||a.fx*b.fx+a.fz*b.fz<.99)return
    const long=path.slice(0,at).concat(more),join=more.find(q=>q.merge)?.merge
    for(const m of new Set(more.map(q=>q.merge)))if(m)m.at+=at
    // The joined part slows for what the new part brings.
    for(let j=at-1;j>=0;j--){
      const q=long[j],limit=Math.min(q.limit,long[j+1].limit+.34)
      if(limit===q.limit&&at-j>50)break
      long[j]={...q,limit,merge:q.merge?.at<at?q.merge:join&&join.at-j<=42?join:undefined}
    }
    const gates=path.gates.filter(g=>g.i<=at)
    long.gates=gates.concat(more.gates.map(g=>({...g,i:g.i+at})).filter(g=>!gates.some(o=>o.h===g.h&&Math.abs(o.i-g.i)<8)))
    return Object.assign(long,{joint:at,phase:path.phase,since:path.since,k:path.k,bike:path.bike,columns:path.columns})
  }
  return {gather,plan,extend}
}

// The renderer is optional for deterministic map and handling tests.
export async function createTrafficAsync(scene,assets,uniforms,index,graph,nodes,small,pace){
  const models=assets.models??assets,limit=room(small?42:86,'traffic')
  const riders=scene?await seatedTrafficAsync(scene,models,uniforms,small,assets.camera,limit,pace):null
  await pace()
  return createTraffic(scene,assets,uniforms,index,graph,nodes,small,riders)
}
export function createTraffic(scene,assets,uniforms,index,graph,nodes,small,prebuiltRiders){
  let seed=assets?.trafficSeed??17297
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const pick=a=>a[Math.floor(random()*a.length)]
  const signals=junctions(index,graph,nodes,assets?.data)
  const cars=[],events=[],routes=[],roads=routing(index,graph,nodes,random,signals)
  const render=scene?assets.fleetView(three,{terrainUniforms,terrainVertex,receiveCityShadows,LENS,clip,step,shape,CARS,paints})(scene,assets,uniforms,small,index,prebuiltRiders):null
  const post=scene?trafficPost(scene,assets.models??assets,uniforms,index,signals):null
  let origin,lanes,local,planner,main,serial=0,clock=0,horn=0,bodies=null,clutter=null,parking=0,longer=null
  let arrivingUntil=0,lastJob,hub,entries,through=[]
/*city*/  let shore=[]
/*end*/  const visible=(x,z,p,yaw)=>{
    const dx=x-p[0],dz=z-p[1]
    return dx*dx+dz*dz<161**2&&dx*Math.sin(yaw)-dz*Math.cos(yaw)>-12
  }
  // Use the real camera for orbit, inspection and reverse views. Preserve
  // the chase-camera margin while the camera is still catching the rider.
  let cameraView
  function inShot(x,z,p,yaw,car){
    const m=cameraView?.matrixWorld.elements
    const u=x-p[0],v=z-p[1]
    if(u*u+v*v>161**2)return false
    if(m){
      const dx=x-m[12],dz=z-m[14]
      return Math.abs(m[9])>.5||Math.abs(dx*m[0]+dz*m[2])*cameraView.projectionMatrix.elements[0]+dx*m[8]+dz*m[10]<20
    }
    // 57 degree vertical chase lens at 16:9. Include the whole vehicle
    // at the screen edge, including a bus broadside to the viewer.
    const radius=car?Math.hypot(car.hull.l,car.hull.w)+Math.abs(car.hull.offset):6
    return Math.abs(u*Math.cos(yaw)+v*Math.sin(yaw))<u*Math.sin(yaw)-v*Math.cos(yaw)+5+1.42*radius
  }
  function refresh(p){
    signals.focus(p)
    origin=p.slice();lanes=roads.gather(p);routes.length=0;planner=longer=null
    local=lanes.filter(({a,d})=>d>8&&Math.hypot(nodes[a][0]-p[0],nodes[a][1]-p[1])<75)
    local.sort((a,b)=>b.lane.k-a.lane.k||b.d-a.d)
/*city*/    // On Lakeside's street most of the traffic is on that street.
    if(globalThis.POKHARA)shore=street(...p)?lanes.filter(({a,b})=>street(...nodes[a])&&street(...nodes[b])):[]
/*end*/    main=lanes.some(({a,lane})=>lane.k>=2&&lane.w>=6&&Math.hypot(nodes[a][0]-p[0],nodes[a][1]-p[1])<95)
    // Start on inbound main roads outside the no-pop radius. Intersect
    // each directed link with the 168 m circle, even on very long links.
    through.length=0
    hub=signals.all.find(h=>Math.hypot(h.x-p[0],h.z-p[1])<55)
    entries=[]
    if(hub)for(const e of lanes){
      if(e.lane.k<2||e.d<2)continue
      const x=nodes[e.a][0]-p[0],z=nodes[e.a][1]-p[1]
      const along=-x*e.fx-z*e.fz,side=x*e.fz-z*e.fx
      if(along<=0||Math.abs(side)>130)continue
      const at=along-Math.sqrt(168**2-side**2)
      if(at>=0&&at<=e.d)entries.push({e,at})
    }
    parking=cars.filter(c=>c.parked&&!c.owned&&(c.x-p[0])**2+(c.z-p[1])**2<140**2).length
  }
  function add(car){car.id=++serial;cars.push(car);return car}
  // Distinct paint on cars even when they meet farther down the road.
  // Larger bike fleets can reuse paint outside the local group.
  let styleSeed=19079
  const style=()=>((styleSeed=Math.imul(styleSeed,1664525)+1013904223>>>0)/4294967296)
  function dress(car){
    const nearby=[],same=[]
    for(const o of cars){
      const close=(o.x-car.x)**2+(o.z-car.z)**2<42**2
      if(o.kind===car.kind)same.push(o)
      if(close)nearby.push(o)
    }
    function fresh(options,key,group){
      const start=Math.floor(style()*options.length)
      for(let i=0;i<options.length;i++){
        const value=options[(i+start)%options.length]
        if(!group.some(o=>o[key]===value))return value
      }
    }
    const palette=car.bike?bikes:paints[car.kind]??colours
    car.colour=car.kind==='taxi'?/*city*/globalThis.POKHARA&&serial%4===2?0xc62a1d:/*end*/palette[!small&&serial%3===1?1:0]:fresh(palette,'colour',same)
    if(car.colour==null&&car.bike)car.colour=fresh(palette,'colour',nearby.filter(o=>o.kind===car.kind))
    if(car.colour==null)return false
    if(!small&&car.kind==='private'&&car.colour===paints.private[1])car.schoolBus=true
    const group=nearby.filter(o=>o.bike===car.bike)
    car.shirt=fresh(jackets,'shirt',group)??jackets[Math.floor(style()*jackets.length)]
    if(car.bike){
      car.helmet=fresh(helmets,'helmet',group)??helmets[Math.floor(style()*helmets.length)]
      car.fabric=fabric[Math.floor(style()*fabric.length)]
      const roll=style()
      car.load=roll<.12?1:roll<.27?2:roll<.39?3:0
    }
    return true
  }
  function park(kind,x,z,heading,colour,body,exit){
    // Keep the latest player vehicles without retaining every abandoned route.
    const owned=cars.filter(o=>o.owned&&!o.stand)
    if(owned.length>=24)cars.splice(cars.indexOf(owned[0]),1)
    const car=shape(kind,x,z,heading,colour??(paints[kind]??colours)[0])
    if(body)Object.assign(car,body)
    car.parked=true;car.owned=true
    // A ridden bike rests on three round tyre/frame probes. On its stand
    // the full rectangular envelope (including bars and luggage) takes
    // over. Set the stand on the nearest clear side of a tight gap.
    if(car.bike||exit){
      // The enclosing circles used for route planning are too wide for
      // a parked vehicle in a lane. Sample the shell along both flanks.
      const tight=()=>{
        if(exit&&clearance(car,exit[0],exit[1],.4)<0||cars.some(o=>separation(car,o)<0)||streetHit(car)||walkingHit(car))return true
        const {l,w,offset}=car.hull,n=Math.ceil(l/.2)
        for(let i=0;i<=n;i++)for(const side of [-w,w]){
          const t=offset+l*(2*i/n-1)
          if(index.inside(car.x+car.fx*t-car.fz*side,car.z+car.fz*t+car.fx*side,.015))return true
        }
        return false
      }
      if(tight()){
        // Pivot the bars away from a post when a straight set-down
        // would put the other side of the bike on the rider's foot.
        for(const delta of car.bike?[0,.16,-.16,.3,-.3]:[0,.025,-.025]){
          const h=heading+delta
          car.heading=h;car.turn=Math.PI-h;car.fx=Math.sin(h);car.fz=-Math.cos(h)
          for(let j=1;j<=8;j++)for(let i=0;i<12;i++){
            const a=heading+i*Math.PI/6
            car.x=x+j*.05*Math.sin(a);car.z=z-j*.05*Math.cos(a)
            if(!tight())return add(car)
          }
        }
        car.x=x;car.z=z;car.heading=heading;car.turn=Math.PI-heading
        car.fx=Math.sin(heading);car.fz=-Math.cos(heading)
      }
    }
    return add(car)
  }
  // Cars standing in the car park of a place. The near ones join the street and can be taken.
  const stands=(index.places??[]).flatMap(q=>q.parked??[]).map(([kind,x,z,heading,i])=>
    ({...shape(kind,x,z,heading,paints[kind][i%paints[kind].length]),i:0,parked:true,owned:true,id:i}))
  for(const c of stands)c.stand=true
  let still=stands
  function visit(p){
    let changed=false
    for(let i=stands.length-1;i>=0;i--){
      const c=stands[i],d=(c.x-p[0])**2+(c.z-p[1])**2,at=c.live?cars.indexOf(c):-1
      if(c.live&&at<0){stands.splice(i,1);changed=true}
      else if(!c.live&&d<40**2){add(c);c.live=changed=true}
      else if(c.live&&d>60**2&&!c.taking){cars.splice(at,1);c.live=false;changed=true}
    }
    if(changed)still=stands.filter(c=>!c.live)
  }
  // Check the actual bumper and flanks against the same streamed solids as
  // the player. Props queries reach one metre beyond each obstacle.
  function streetHit(q,c){
    if(!clutter)return null
    // Queries cover each point to 70 cm. Reuse a clear result until
    // the outermost corner could have used up the remaining margin.
    if(c&&clock<c.checkedUntil&&Math.abs(q.x-c.checkX)+Math.abs(q.z-c.checkZ)+
      (q.l+q.w)*(Math.abs(q.fx-c.checkFx)+Math.abs(q.fz-c.checkFz))<c.room)return
    let room=.25
    const k=q.hull??q,n=Math.ceil(k.l/.55),w=Math.max(0,k.w-.42)
    for(let j=0;j<=n;j++){
      const a=k.l*(2*j/n-1)+(k.offset??0)
      for(let u=-w;u<=w;u+=(w>.42?w:2*w)||1){
        const hits=clutter(q.x+q.fx*a-q.fz*u,q.z+q.fz*a+q.fx*u)
        for(let k=0;k<hits.length;k++){
          const [x,z,r]=hits[k]
          const d=clearance(q,x,z,r+.035)
          if(d<0&&(!c||d<clearance(c,x,z,r+.035)-1e-7))return hits[k]
          room=Math.min(room,d)
        }
      }
    }
    if(c){
      c.checkX=q.x;c.checkZ=q.z;c.checkFx=q.fx;c.checkFz=q.fz
      c.room=room;c.checkedUntil=clock+.18
    }
  }
  const bodiesHere=[]
  function walkingHit(q,c){
    const range=q.l+1.5
    for(let j=0;j<bodiesHere.length;j++){
      const b=bodiesHere[j],x=b[0],z=b[1]
      if(Math.abs(x-q.x)<range&&Math.abs(z-q.z)<range&&encroaches(q,c,x,z,(b[2]??.2)+.04))return true
    }
    return false
  }
  function roadside(p,yaw,first,player){
    const e=!parking&&local.length?local[Math.floor(random()*Math.min(6,local.length))]:pick(lanes)
    if(e.d<7||e.lane.w<4.5/*city*/||globalThis.POKHARA&&(narrow(...nodes[e.a])||narrow(...nodes[e.b]))/*end*/)return
    const kind=!parking?'taxi':pick(['taxi','taxi','hatch','sedan','suv','jeep','van']),k=CARS[kind]
    const at=3+random()*(e.d-6),off=e.lane.way&&e.lane.w>=7?e.lane.w*.5-k.width*.5-.13:Math.max(e.lane.w*.5-.65,left(e.lane,false)+k.width/2+1.45)
    const x=nodes[e.a][0]+at*e.fx+off*e.fz,z=nodes[e.a][1]+at*e.fz-off*e.fx
    if((x-p[0])**2+(z-p[1])**2>130**2||!first&&(visible(x,z,p,yaw)||inShot(x,z,p,yaw)))return
/*city*/    if(globalThis.POKHARA&&lakeKerb(e.lane,e.a===e.lane.from?1:-1))return // the scooters stand there
/*end*/    const car=shape(kind,x,z,Math.atan2(e.fx,-e.fz))
    if(blocked(index,car)||streetHit(car)||walkingHit(car)||index.parkedProps?.some(o=>intersects(car,o,.2))||cars.some(o=>intersects(car,o,1))||player&&intersects(car,player,2))return
    for(const t of [-.7,0,.7])if(marketNear(x+car.fx*car.l*t,z+car.fz*car.l*t,null,car.w+.25))return
    const hit=index.nearest(x,z)
    if(hit&&hit.d<off-.25)return
    car.lane=e.lane.name
    if(routes.some(r=>r.path.some((a,i)=>!(i%3)&&Math.hypot(x-a.x,z-a.z)<5)))return
    if(dress(car)){car.parked=true;add(car);parking++}
  }
  function *candidate(p,yaw,share){
    const entry=entries.length&&random()<share?pick(entries):null
    const e=entry?.e??/*city*/(globalThis.POKHARA&&shore.length&&random()<.8?pick(shore):null)??/*end*/pick(local.length&&random()<.24?local:lanes)
    if(!e||e.d<2)return
    const major=e.lane.w>=6&&e.lane.k>=2
    if(!major&&random()<.35)return
    // The public stages and squares are taxi stands. Keep the main-road
    // service fleet and lane two-wheelers on the same tested path sampler.
    let kind=major?pick(fleet):fleet[Math.floor(random()*12)]
    if(!small&&kind==='jeep'&&(/चोक|chowk|square/i.test(e.lane.name)||marketNear(...nodes[e.a],null,4)))kind='taxi'
    if(kind==='jeep'&&routes.length%2)kind='suv'
    const at=entry?.at??random()*e.d
    const x=nodes[e.a][0]+e.fx*at,z=nodes[e.a][1]+e.fz*at
    if((x-p[0])**2+(z-p[1])**2>193**2)return
/*city*/    if(globalThis.POKHARA)kind=vehicle(kind,x,z,random())
/*end*/    const path=yield* roads.plan(e,at,CARS[kind]??types.moto,origin,!CARS[kind],cars.filter(c=>c.parked).concat(still),yaw,null,hub&&(hub.rush||share>.5))
    if(path){
      const route={kind,path}
      routes.push(route)
      if(hub&&path.some((v,i)=>i%8===0&&(v.x-hub.x)**2+(v.z-hub.z)**2<(hub.r+10)**2))through.push(route)
    }
  }
  // A cached route may be reused for a smaller body, never a larger one.
  // Look through short graph segments to the closest leader on this approach.
  function repeats(kind,a){
    const last=a.v.history
    if(last.kind===kind&&clock-last.time<6)return true
    let front=43,leader
    for(const o of cars){
      if(o.parked||a.fx*o.fx+a.fz*o.fz<.81)continue
      const x=o.x-a.x,z=o.z-a.z,d=x*a.fx+z*a.fz
      if(Math.abs(x*a.fz-z*a.fx)>2.3)continue
      if(o.kind===kind&&Math.abs(d)<21)return true
      if(d>0&&d<front){front=d;leader=o.kind}
    }
    return leader===kind
  }
  function spawn(route,p,yaw,first,player,arriving,range,busy,queue=false){
    const {kind,path}=route
    let n=0,seeded=false
    if(first&&!arriving&&path.length>55)n=Math.floor(random()*(path.length-45))
    // Meter repeated services at their entry link. Otherwise a single
    // valid lane through a crowded quarter can fill the whole fleet.
    if(!(first&&busy)&&clock<(route.next??0))return
    if(visible(path.at(-1).x,path.at(-1).z,p,yaw))return
/*city*/    // A short route behind the camera can strand a bus in the road
    // as soon as the player turns. Keep exits outside the full viewing circle.
    if(globalThis.POKHARA&&(path.at(-1).x-p[0])**2+(path.at(-1).z-p[1])**2<161**2)return
/*end*/    // On arrival, spread the first wave along the inbound and outbound
    // arms. After that, all additions use the ordinary visibility test.
    if(queue){
      const g=path.gates.find(g=>g.h===hub&&g.j!==hub.go)
      if(!g)return
      // Stand behind the stop bar in the vehicle’s own channel. Bikes
      // get the first two rows. Longer bodies then fill in from the rear.
      n=g.i-(path.k.length*.5+(path.bike?.1:1.3))/step
      for(;n>0&&g.i-n<44/step;n-=.5){
        const v=path[Math.floor(n)]
        const body={x:v.x,z:v.z,fx:v.fx,fz:v.fz,l:path.k.length*.5,w:path.k.width*.5}
        if(cars.every(c=>!intersects(body,c,.25) &&
          (Math.abs((c.x-v.x)*v.fz-(c.z-v.z)*v.fx)>c.w+path.k.width*.5+.25||
          Math.abs((c.x-v.x)*v.fx+(c.z-v.z)*v.fz)>c.l+path.k.length*.5+1.45)))break
      }
      if(n<=0||g.i-n>=44/step)return
      n=Math.floor(n);seeded=true
    }else if(busy){
      // Fill from the stop bar back on entry. Once the view is live,
      // feed the same lanes from behind the camera, or from far away.
      const gate=path.gates.find(g=>g.h===hub)
      let end=gate?Math.floor(gate.i-(path.k.length*.5+1.3)/step):path.length-35
      const stride=path.bike?4:7
      end-=Math.floor(random()*stride)
      // On the initial cut include traffic already clearing the intersection.
      const departing=first&&random()<.4
      for(let i=departing?path.length-35:end;i>=0;i-=stride){
        const v=path[i],dx=v.x-p[0],dz=v.z-p[1],d=dx*dx+dz*dz
        if(d<(hub.rush?3:11)**2||d>75**2)continue
        if(departing?dx*Math.sin(yaw)-dz*Math.cos(yaw)<Math.sqrt(d)*.72||d>45**2:dx*v.fx+dz*v.fz>15)continue
        if(!first&&visible(v.x,v.z,p,yaw))continue
        if(cars.some(c=>(c.x-v.x)**2+(c.z-v.z)**2<(c.l+path.k.length*.5+.8)**2&&
          Math.abs((c.x-v.x)*v.fz-(c.z-v.z)*v.fx)<c.w+path.k.width*.5+.2))continue
        n=i;seeded=true;break
      }
      if(!seeded&&random()<.68)return
    }else if(arriving&&(!hub||first)){
      const fx=Math.sin(yaw),fz=-Math.cos(yaw)
      for(let i=0;i<path.length-34;i+=8){
        const dx=path[i].x-p[0],dz=path[i].z-p[1],d=dx*dx+dz*dz
        if(d>=45**2&&d<=100**2&&dx*fx+dz*fz>Math.sqrt(d)*.74){n=i;seeded=true;break}
      }
    }
    const a=path[n]
    if((a.x-p[0])**2+(a.z-p[1])**2>Math.min(198,range-2)**2||!seeded&&(!first||arriving)&&visible(a.x,a.z,p,yaw))return
/*city*/    // Services on an unsignalled road share a single
    // entry gap. Leave room for a long coach to get up to speed.
    if(globalThis.POKHARA&&!first&&!hub&&clock-a.v.history.time<(path.k.big?4:2))return
/*end*/    let use=kind
    if(!queue&&repeats(kind,a)){
      use=kind==='moto'?'scooter':kind==='scooter'?'moto':kind==='hatch'?'taxi':kind==='sedan'?'hatch':kind==='suv'?'sedan':kind==='micro'&&!path.gates.some(g=>!g.h)?'van':
        kind==='pickup'?'police':kind==='police'?'pickup':null
      if(!use||repeats(use,a))return
    }
    if(!small&&(use==='moto'||use==='scooter')){
      // Prefer bicycles on local links. Do not widen the swept box.
      const variant=(serial*37+a.v.a)%100
      if(use==='moto'&&variant<(a.v.lane.w<7?38:15))use=pedal[variant%3]
      else if(use==='moto')use=motors[variant%motors.length]
      else if(use==='scooter')use=variant<54?'chari':'maiti'
      if(!queue&&use!==kind&&repeats(use,a))return
    }
    if(queue){
      // Compare the final model, including bike variants. Yield this slot
      // to the next route if it would duplicate a neighbour or the leader.
      let leader,front=44
      const neighbours=new Set()
      for(const c of cars){
        if(!c.queue||a.fx*c.fx+a.fz*c.fz<.81)continue
        const dx=c.x-a.x,dz=c.z-a.z,d=dx*a.fx+dz*a.fz,side=Math.abs(dx*a.fz-dz*a.fx)
        if(side<5.5&&Math.abs(d)<c.l+path.k.length*.5+3)neighbours.add(c.kind)
        if(side<c.w+path.k.width*.5&&d>0&&d<front){leader=c;front=d}
      }
      if(leader)neighbours.add(leader.kind)
      if(neighbours.has(use)){
        // On short approaches there is little room to seed a replacement route.
        if(hub.r>=20||!path.bike||small)return
        const choices=kind==='moto'?motors:['chari','maiti','scooter']
        const delta=k=>Math.abs((types[k].top??BIKES[k].top)-(types[use].top??BIKES[use].top))
        use=choices.filter(k=>!neighbours.has(k)).sort((a,b)=>delta(a)-delta(b))[0]
        if(!use)return
      }
    }
    const car=shape(use,a.x,a.z,a.heading)
    track(path,n,car)
    car.heading=Math.atan2(car.fx,-car.fz);car.turn=Math.PI-car.heading
    const gap=busy&&seeded?.3+style()*.4:hub?1.5+style()*1.8:2.4+style()*3.4
    if(!first&&inShot(car.x,car.z,p,yaw))return
    if(index.parkedProps?.some(o=>intersects(car,o,.2)))return
    if(player&&intersects(car,player,hub?.rush&&first?.65:6)||cars.some(o=>intersects(car,o,gap))||walkingHit(car)||streetHit(car)||!dress(car))return
    // In-service ambulances carry patients. A parked, empty van is free.
    if(!small&&car.kind==='van'&&car.colour===paints.van[1])car.hasPatient=true
    if(car.k.family==='cycle')car.load=0
    a.v.history.kind=use;a.v.history.time=clock
    car.gap=.73+style()*.85
    car.gate=0
    while(path.gates[car.gate]?.i<n+car.l/step)car.gate++
    const boost=car.bike&&a.v.lane.w>=7&&a.v.lane.k>=2?1.11:1
    car.path=path;car.i=n;car.lastMoving=clock;car.mark=n;car.pace=(.78+random()*.29)*boost;car.speed=Math.min(car.k.top??Infinity,a.limit*car.pace*.73)
    route.next=clock+(a.v.lane.k===1?7:hub?1.3:3.8)
    if(queue){
      car.held=car.atSignal=car.braking=true
      car.speed=0
      car.queue=path.gates[car.gate]
    }else if(busy&&seeded)car.speed=Math.min(car.speed,2.5)
    add(car)
  }
  const drawn=[]
  const playerObj=shape('scooter',0,0,0,0)
  function frame(p,yaw,dt,who,friends,hour=12,jumped=false,job,camera){
    cameraView=camera
    const first=!origin||Math.hypot(p[0]-origin[0],p[1]-origin[1])>160
    if(!origin||Math.hypot(p[0]-origin[0],p[1]-origin[1])>48)refresh(p)
    if(first||jumped||job&&job!==lastJob)arrivingUntil=clock+2.8
    lastJob=job
    const level=globalThis.galliLevel??2
    const peak=hour>=8.5&&hour<10.5||hour>=16.5&&hour<18.5
    // Streets around the historic core feed into single-file alleys.
    // They cannot absorb the same queues as the outer arterials.
    const arterial=hub&&(hub.x+60)**2+(hub.z+40)**2>=1000**2
    // Spend the small-screen allowance on approaches that pass the
    // observer, instead of filling it with vehicles two streets away.
    const share=small&&hub?.85:arterial&&level>=2?(peak?(hub.r<20?.55:.82):.62):.2
    const base=small?(main?16:13):main?45:15
    let factor=!small&&hub&&level===2?arterial?1.16:.8:1
    if(hour>=22||hour<5)factor=hub&&!small?.22:.3
    else if(peak&&!small&&level>=2)factor=hub&&!arterial?1:hub&&level===2?1.67:main?1.35:1
    const rush=arterial&&peak&&level>=1
    const dark=hour>=22||hour<5
    const desired=small?Math.round(base*factor/*city*/*(globalThis.POKHARA?calm(...p,hour):1)/*end*/*portion('traffic',true)):rush?(level===1?48:Q.traffic>1?140:110):
      arterial&&dark&&level>=2?25:Math.round(base*factor/*city*/*(globalThis.POKHARA?calm(...p,hour):1)/*end*/*portion('traffic',small))
    if(hub)hub.rush=rush
    if(first&&rush)signals.update(clock,null,events)
    // Spend the extra rush-hour capacity on traffic that passes the player.
    // The outer boundary stays beyond the 161 m no-pop zone.
    const range=main&&factor>1?176:210
    let player=null
    if(who){
      const kName=CARS[who.kind]?who.kind:'scooter',k=types[kName],h=who.heading??0
      player=playerObj
      player.kind=player.name=kName;player.x=who.pos[0];player.z=who.pos[1]
      player.heading=h;player.turn=Math.PI-h;player.fx=Math.sin(h);player.fz=-Math.cos(h)
      player.hull=BOUNDS[who.kind];player.k=k;player.bike=!CARS[kName];player.speed=0;player.steer=0;player.spin=0;player.wait=0
      if(CARS[who.kind]){player.l=k.length/2;player.w=k.width/2}
      else if(who.kind==='rickshaw'){
        // Rear axle is a metre behind the rider, with a 73 cm radius.
        player.hull=null;player.w=.73;player.l=1.345
        player.x-=player.fx*.385;player.z-=player.fz*.385
      }else{player.w=who.radius??.4;player.l=who.kind&&who.kind!=='walk'?Math.max(player.w,player.hull?.l??.95):player.w}
    }
    bodiesHere.length=0
    bodies?.(bodiesHere)
    if(stands.length)visit(p)
    let active=0
    for(let i=cars.length-1;i>=0;i--){
      const car=cars[i],d=(car.x-p[0])**2+(car.z-p[1])**2
      if(car.taking){active++;continue}
      // Count progress along the route. Repeated short reversals in a
      // congested crossing must not restart the off-camera recycling timer.
      if(!car.parked&&(car.i>=car.mark+1.2||car.behind||car.held)){car.mark=car.i;car.lastMoving=clock}
      // Recycle only outside the view, including a long stationary queue.
      if((!car.owned&&(d>range**2||rush&&d>130**2&&!visible(car.x,car.z,p,yaw)&&!car.held&&
          (car.x-p[0])*car.fx+(car.z-p[1])*car.fz>0))||!car.parked&&!car.held&&(car.i>=car.path.length-2||car.wait>13||
        clock-car.lastMoving>29)&&!visible(car.x,car.z,p,yaw)||!car.parked&&!car.held&&!car.behind&&(car.wait>18||clock-car.lastMoving>18)&&d>34**2){
        if(!inShot(car.x,car.z,p,yaw,car)){cars.splice(i,1);continue}
      }
      if(!car.parked)active++
    }
    if(lanes.length){
      const warm=first
      // Someone who drives along with the traffic must not see it stop where
      // its route happened to end.
      if(!longer){
        let c=null,rest=130/step
        for(const o of cars){
          const end=o.path?.at(-1)
          if(end&&!o.parked&&!o.berth&&!o.base&&o.retreat==null&&end.v&&o.path.length-o.i<rest&&!(clock<o.asked)&&(end.x-p[0])**2+(end.z-p[1])**2<215**2){c=o;rest=o.path.length-o.i}
        }
        if(c){
          c.asked=clock+.8;c.asks=(c.asks??-1)+1
          const from=c.i+4+c.speed*.5
          longer={c,path:c.path,work:roads.extend(c.path,p,cars.filter(o=>o.parked).concat(still),from,c.asks%4)}
        }
      }
      for(let i=Math.ceil(110*dt);longer&&i>0;i--){
        const {done,value}=longer.work.next()
        if(!done)continue
        const {c,path}=longer
        if(c.path===path&&!c.parked){
          if(value&&c.i<value.joint-1.5){c.path=value;c.asks=-1;c.asked=0}
          else if(c.asks>=3&&(path.length-c.i)*step<42&&!c.retreat)pullIn(c)
        }
        longer=null
      }
      // As many tries in a second at 144 pictures as at 60; never more in one than at 60.
      const tries=n=>Math.min(n/60,Math.max(1,Math.ceil(n*dt-.01)))
      for(let i=0;i<(warm?12:tries(180))&&parking<(small?4:10);i++)roadside(p,yaw,warm,player)
      if(active<desired){
        // Keep route-building work proportional to elapsed simulation time.
        // At high refresh rates five chunks per frame swamp the main thread.
        const busy=rush||hub&&share>.5,arrive=busy&&clock<arrivingUntil
        const chunks=busy&&warm?(small?110:hub.r<20?450:285):arrive?14:warm?(main&&!hub&&who?90:15):Math.min(5,Math.max(1,Math.ceil(75*dt)))
        for(let i=0;i<chunks&&routes.length<125;i++){
          planner??=candidate(p,yaw,share)
          if(planner.next().done)planner=null
        }
        // Short bike routes succeed more often. Reserve half the fleet
        // for cars, public transport and freight even when routes are scarce.
        if(warm&&rush)for(const bike of [true,false]){
          for(let row=0;row<(bike?3:hub.r<20?2:5);row++)for(const route of through){
            if(route.path.bike!==bike||active>=desired*.55)continue
            const before=cars.length
            spawn(route,p,yaw,true,player,true,range,true,true)
            active+=cars.length-before
          }
        }
        let bikes=0
        if(busy)for(const c of cars)if(!c.parked&&c.bike)bikes++
        for(let i=0;i<(warm&&busy?160:warm&&main&&!hub&&who?64:tries(480))&&routes.length&&active<desired;i++){
          const before=cars.length
          const route=pick(through.length&&random()<share?through:routes)
          if(busy&&route.path.bike&&bikes>=desired*(rush?.45:.5))continue
          if(busy&&!route.path.bike&&active-bikes>=desired*.57)continue
          spawn(route,p,yaw,warm,player,main&&clock<arrivingUntil,range,busy)
          if(busy&&cars.length>before&&route.path.bike)bikes++
          active+=cars.length-before
        }
      }
    }
    for(let i=0,n=Math.ceil(dt/.055);i<n;i++){
      clock+=dt/n
      signals.update(clock,who?.kind==='walk'?null:player,events)
      if(cars.length>atX.length){atX=new Float64Array(cars.length*2);atZ=new Float64Array(cars.length*2)}
      for(let k=0;k<cars.length;k++){atX[k]=cars[k].x;atZ[k]=cars[k].z}
      for(let k=0;k<cars.length;k++){
        const car=cars[k]
        if(car.kick&&!car.taking)scrub(car,dt/n,player)
        if(!car.parked)move(car,dt/n,player,who,p,yaw)
        atX[k]=car.x;atZ[k]=car.z
      }
    }
    // Keep simulating the full fleet. Only send distant bodies to the
    // instance batches if they can enter the view. Leave shadow casters,
    // nearby riders and steep aerial cameras alone.
    if(render){
      const m=camera?.matrixWorld.elements
      let list=cars
      if(m&&Math.abs(m[9])<.5){
        const scale=camera.projectionMatrix.elements[0]
        drawn.length=0
        for(const c of cars){
          const x=c.x-m[12],z=c.z-m[14]
          if(x*x+z*z<40**2||Math.abs(x*m[0]+z*m[2])*scale+x*m[8]+z*m[10]<24)drawn.push(c)
        }
        list=drawn
      }
      // Friends are only drawn, never added to the driving simulation.
      render.update(friends?.length?list.concat(friends):list,p,still)
    }
    post?.(p)
  }
  const probe={},other={},neighbours=[]
  // Where every car of `cars` stands, in step with it: each asks for its neighbours among all
  // the others, and two flat lists answer that far sooner than 140 large objects.
  let atX=new Float64Array(256),atZ=new Float64Array(256)
  // Shared scratch for hoisted watch() to avoid per-car closure allocations in move().
  let wClear=24,wLeader=0,wStop=null
  function watchCar(c,path,i,last,speed,reach,o){
    const dx=o.x-c.x,dz=o.z-c.z,d2=dx*dx+dz*dz
    const maxR=reach+c.l+o.l+2
    if(d2>maxR*maxR||dx*c.fx+dz*c.fz<-o.l)return
    const same=c.fx*o.fx+c.fz*o.fz>.8
    const ahead=dx*c.fx+dz*c.fz
    if(same&&ahead<0)return
    // At a blocked crossing, let the older queue take the next gap
    // ahead of a newly arriving, nearly stationary stream. The final
    // swept test still protects both vehicles at every step.
    if(!same&&o.path&&clock-c.lastMoving>8&&clock-o.lastMoving<5&&o.speed<1)return
    if(same&&o.path&&ahead<o.l+c.l+5&&Math.abs(dx*c.fz-dz*c.fx)>c.w+o.w-.2){
      const k=Math.min(o.path.length-1,Math.floor(o.i+4/step))
      other.hull=o.hull;other.l=o.l;other.w=o.w
      sample(o.path,k,other)
      sample(path,Math.min(last,i+(k-o.i)),probe)
      if(intersects(probe,other,.35)&&!intersects(c,other,.18)){
        wClear=Math.min(wClear,Math.max(.2,ahead-c.l-o.l));wLeader=0;wStop=o
        return
      }
    }
    const stride=c.bike?.72:1.15
    for(let j=Math.max(.2,Math.sqrt(d2)-c.l-o.l-1.5);j<Math.min(wClear,reach);j+=stride){
      sample(path,Math.min(last,i+j/step),probe)
      if(intersects(probe,o,.22)){
        wClear=j;wLeader=same?o.speed??0:0;wStop=o;return
      }
    }
    if(same||!o.path||d2>441)return
    const cross=c.fx*o.fz-c.fz*o.fx
    if(Math.abs(cross)<.24)return
    const us=(dx*o.fz-dz*o.fx)/cross,them=(dx*c.fz-dz*c.fx)/cross
    if(us<c.l||them<o.l||us>reach+2||them>13)return
    const ours=(us-c.l)/Math.max(3,speed),theirs=(them-o.l)/Math.max(3,o.speed)
    if(ours<theirs-.15||Math.abs(ours-theirs)<=.15&&c.id<o.id)return
    sample(path,Math.min(last,i+us/step),probe)
    sample(o.path,Math.min(o.path.length-1,o.i+them/step),other)
    other.hull=o.hull;other.l=o.l;other.w=o.w
    if(intersects(probe,other,.35)&&us-c.l-o.w<wClear){wClear=us-c.l-o.w;wLeader=0;wStop=o}
  }
  // Find the nearest point behind us where the oncoming vehicle's
  // swept path clears both bumpers. Only needed for a stopped pair.
  function passingDistance(c,o){
    const bay={l:c.l,w:c.w,hull:c.hull},pass={l:o.l,w:o.w,hull:o.hull}
    outer:for(let back=1;back<=10&&back<=c.i;back++){
      track(c.path,c.i-back,bay)
      for(let j=o.i;j<=Math.min(o.path.length-1,o.i+32);j++){
        track(o.path,j,pass)
        if(intersects(bay,pass,.62))continue outer
      }
      return back
    }
    return Infinity
  }
  // The entire car must fit on the far side before it enters a green box.
  function exitBlocked(c,g){
    // A stop bar can precede several short turns on a divided crossing.
    // Keep the central box clear even if the far exit itself is open.
    if(g.h.rush){
      let load=0
      for(const o of cars)if(o!==c&&!o.parked&&(o.x-g.h.x)**2+(o.z-g.h.z)**2<(g.h.r-2)**2){
        load+=o.bike?1:2
        if(load>=(g.h.r>=20?18:8))return true
      }
    }
    const end=Math.round(g.i+(2*g.h.r+c.l+4)/step)
    if(end>=c.path.length)return false
    const a=c.path[end]
    for(const o of cars){
      if(o===c||o.speed>1||o.parked)continue
      if(Math.abs(a.x-o.x)>14||Math.abs(a.z-o.z)>14)continue
      if(Math.abs((o.x-a.x)*a.fz-(o.z-a.z)*a.fx)>o.w+c.w)continue
      if(Math.abs((o.x-a.x)*a.fx+(o.z-a.z)*a.fz)<c.l+o.l+1)return true
    }
    return false
  }
  // A way round someone who stands in the road: the same route, pushed aside
  // while it passes. The first try is on the right, as when overtaking.
  function around(c,ob,from,path){
    const start=Math.round(from)+1,a=path[start]
    if(!a)return null
    const ahead=(ob.x-a.x)*a.fx+(ob.z-a.z)*a.fz
    const middle=(ob.x-a.x)*a.fz-(ob.z-a.z)*a.fx
    const cos=Math.abs(a.fx*ob.fx+a.fz*ob.fz),sin=Math.abs(a.fx*ob.fz-a.fz*ob.fx)
    const long=ob.l*cos+ob.w*sin,wide=ob.w*cos+ob.l*sin
    if(ahead<0||ahead>c.l+long+11)return null
    // Its own queue makes room when it backs off.
    const next=cars.filter(o=>{
      const x=o.x-c.x,z=o.z-c.z,same=c.fx*o.fx+c.fz*o.fz>.7
      return o!==c&&o!==ob&&x*x+z*z<45**2&&!(same&&x*c.fx+z*c.fz<0&&(o.path||x*c.fx+z*c.fz<-c.l-o.l-9))
    })
    for(const side of [-1,1])for(const room of c.wait>4?[.42,.95,1.6,.27,2.2]:[.42,.95,1.6]){
      const off=middle+side*(wide+c.w+room)
      if(off*side<.3||Math.abs(off)>5.5)continue
      const ramp=Math.max(4.5,Math.abs(off)*2.2,Math.sqrt(Math.abs(off)*(c.k.big?26:c.bike?11:14))),hold=Math.max(ramp,ahead+long+c.l*.6),end=start+Math.ceil((hold+ramp+2)/step)
      if(end>=path.length-2)continue
      const route=path.slice()
      let last=a,clear=true
      for(let j=start+1;j<=end&&clear;j++){
        const v=path[j],s=(j-start)*step,t=clip(s<hold?s/ramp:(hold+ramp-s)/ramp,0,1),u=off*t*t*(3-2*t)
        const x=v.x+u*v.fz,z=v.z-u*v.fx,dx=x-last.x,dz=z-last.z,d=Math.sqrt(dx*dx+dz*dz)
        const q={...v,x,z,fx:dx/d,fz:dz/d,l:c.l,w:c.w,hull:c.hull,limit:Math.min(v.limit,3.4)}
        q.heading=Math.atan2(q.fx,-q.fz)
        const hit=index.nearest(x,z,usable)
        clear=d>.2&&Math.abs(angle(q.heading-last.heading))<(c.k.big?.24:c.bike?.52:.42)&&!!hit&&hit.d<hit.lane.w/2-.1&&
          !blocked(index,q)&&!intersects(q,ob,.26)&&!streetHit(q)
        // Leave the gap to someone who is already coming through it.
        if(clear&&j%2)for(const o of next)for(let m=0;m<=(o.path&&o.speed>.4?18:0)&&clear;m+=3){
          if(m){other.hull=o.hull;other.l=o.l;other.w=o.w;sample(o.path,Math.min(o.path.length-1,o.i+m/step),other)}
          clear=!intersects(q,m?other:o,.2)
        }
        route[j]=last=q
      }
      if(!clear)continue
      const {gates,phase,since,k,bike}=path
      return Object.assign(route,{gates,phase,since,k,bike})
    }
    return null
  }
  // At a genuine dead end, look for a straight stretch on the left
  // shoulder. Keep the current tangent, check the entire curve and
  // brake onto the stand. Never turn a stopped queue into parked cars.
  function pullIn(c){
    const path=c.path,start=Math.ceil(c.i)+1
    for(let end=path.length-2;end>start+8;end-=3){
      const a=path[end],lane=a.v.lane
      if(!lane||path.gates.some(g=>Math.abs(g.i-end)*step<c.l+8))continue
/*city*/      // Where scooters take the lake-side kerb, whoever stops closes a lane.
      if(globalThis.POKHARA&&own(lane)&&(lane.w<12||lakeKerb(lane,a.v.a===lane.from?1:-1)))continue
/*end*/      const d=(a.x-lane.a[0])*a.fz-(a.z-lane.a[1])*a.fx
      const offset=lane.w/2-c.w-.12-d
      if(offset<-.2||offset>4.5||lane.w<2*c.w+2.3)continue
      const n=Math.max(8,Math.ceil(Math.max(c.l*2.6,offset*4)/step)),begin=end-n
      if(begin<start||path[begin].fx*a.fx+path[begin].fz*a.fz<.985)continue
      let prev=path[begin]
      const arc=[]
      for(let j=1;j<=n;j++){
        const v=path[begin+j],t=j/n,r=offset*t*t*(3-2*t)
        const x=v.x+r*v.fz,z=v.z-r*v.fx,h=Math.atan2(x-prev.x,prev.z-z)
        const q={...v,x,z,heading:h,fx:Math.sin(h),fz:-Math.cos(h),l:c.l,w:c.w,hull:c.hull}
        if(Math.abs(angle(h-prev.heading))>.16||blocked(index,q)||streetHit(q)||walkingHit(q)||
          cars.some(o=>o!==c&&intersects(o,q,.4))||!index.onRoad(x,z,0,true))break
        arc.push(q);prev=q
      }
      if(arc.length!==n)continue
/*city*/      // Keep the approach to a reserved bay open. A bike follows
      // the kerb for some distance before it starts its parking turn.
      if(globalThis.POKHARA&&cars.some(o=>{
        if(o===c||!o.berth||o.parked)return false
        const bay=arc.at(-1)
        for(let j=Math.floor(o.i);j<=o.berth;j++){
          const q=o.path[j]
          if(Math.abs(bay.x-q.x)+Math.abs(bay.z-q.z)>18)continue
          if(intersects(bay,{...q,l:o.l,w:o.w,hull:o.hull},.45))return true
        }
        return false
      }))continue
/*end*/      const route=path.slice(0,begin+1).concat(arc)
      c.path=Object.assign(route,{gates:path.gates.filter(g=>g.i<begin),k:path.k,bike:path.bike})
      c.berth=end
      return
    }
  }
  function stopLine(c){
    const g=c.path.gates[c.gate]
    if(!g)return Infinity
    const d=(g.i-c.i)*step-(g.h?c.l+(c.bike?.05:1.24):0)
    if(d>36)return Infinity
    if(g.h){
      // Space departures around small traffic islands, where the two
      // opposing streams can cross each other's exit on the far side.
      // On a busy approach the opposite direction has its own departure
      // spacing. Crossing traffic still has to wait for a green light.
      const arm=c.path.columns?((g.j?c.fx*g.h.dz-c.fz*g.h.dx:c.fx*g.h.dx+c.fz*g.h.dz)>=0?'forward':'backward'):'next'
      if(d<-.01||g.h.go===g.j&&!(g.h[arm]>clock)&&!exitBlocked(c,g)){
        if(d<=.06){
          g.h[arm]=clock+(c.path.columns?(c.bike?.23:c.k.big?.9:.48):(c.bike?.53:c.k.big?1.68:1.04))
          c.gate++
        }
        return Infinity
      }
    }else{
      if(c.kind==='van'||d<-.1){c.gate++;return Infinity}
      if(d<.04){
        if(!c.dwell){
          c.dwell=clock+3.2+c.id%3*.5
          if(events.length<32)events.push(['conductor',c.x,c.z,c.kind])
        }
        if(clock>=c.dwell){c.gate++;c.dwell=0;return Infinity}
      }
    }
    return Math.max(0,d)
  }
  function scrub(c,dt,player){
    const v=c.kick,loss=Math.min(Math.abs(v),dt*8)*Math.sign(v)
    c.kick-=loss
    const ds=(v-loss*.5)*dt
    probe.hull=c.hull;probe.l=c.l;probe.w=c.w
    let i
    if(c.parked){
      probe.x=c.x+c.fx*ds;probe.z=c.z+c.fz*ds
      probe.fx=c.fx;probe.fz=c.fz
    }else i=rollTo(c,ds,ds<0?0:c.path.length-1,probe)
    if(blocked(index,probe)||streetHit(probe,c)||walkingHit(probe,c)||player&&intersects(probe,player)&&!opening(c,probe,player)||
      cars.some(o=>o!==c&&intersects(o,probe,.04))){c.kick=0;return}
    wheels(c,probe,dt,ds<0)
    if(!c.parked)c.i=i
    else c.y=index.level(c.x,c.z)
  }
  function move(c,dt,player,who,p,yaw){
    if(c.taking)return
    if(c.queue){
      if(!c.kick&&c.queue.h&&c.queue.j!==c.queue.h.go){c.holdUntil=clock+.2;return}
      c.queue=null
    }
    if(c.stunned>0){c.stunned-=dt;c.speed=0;c.braking=true;return}
    const {i,path,speed}=c,a=path[Math.floor(i)],last=path.length-1
    let limit=c.k.family==='cycle'?Math.min(c.k.top*.8,c.pace*a.limit):c.pace*a.limit,clear=24,leader=0,stop=null
    if(c.berth&&c.i>=c.berth-.05&&speed<.5){
      c.parked=true;c.path=null;c.held=false;c.speed=0;c.braking=false;c.signal=0;c.dip=0;c.bank=0
      return
    }
    const line=Math.min(stopLine(c),c.berth?Math.max(0,(c.berth-i)*step):Infinity)
    let yieldAt=Infinity
    // Long wheelbases need exclusive room for the rear swing. Shorter
    // vehicles and bikes can zipper in under the normal box checks.
    if(a.merge&&c.k.big){
      const m=a.merge,dist=(m.at-i)*step
      // Take turns by arrival at the taper. Comparing centre distance
      // alone lets a stream of shorter vehicles starve a waiting bus.
      if(c.taper!==m){
        c.taper=m;c.arrived=clock;c.committed=dist<c.l+11
      }
      if(!c.committed){
        for(const o of cars){
          if(o.parked||o===c||o.taper?.id!==m.id||m.arm===o.taper.arm)continue
          const d=(o.taper.at-o.i)*step
          if(d<Math.min(4,o.speed*.65)-o.l||d>30)continue
          // A queue on the other arm may itself be waiting for us.
          // Once it has stopped short of the merge, reclaim the turn.
          // The ordinary leader and swept-body tests still guard entry.
          if(c.wait>5&&o.speed<.3&&d>o.l)continue
          if(o.committed||o.arrived<c.arrived||o.arrived===c.arrived&&o.id<c.id){
            yieldAt=Math.max(0,dist-c.l-12)
            break
          }
        }
        if(yieldAt===Infinity&&dist<c.l+13)c.committed=true
      }
    }else c.taper=null
    const reach=5+speed*1.28
    probe.hull=c.hull;probe.l=c.l;probe.w=c.w
    wClear=24;wLeader=0;wStop=null
    const radius=reach+c.l+7.2
    // Reuse this broad phase for the swept box. Its minimum range
    // includes the longest bus, its overhang and a full movement step.
    neighbours.length=0
    const cx=c.x,cz=c.z,total=cars.length
    for(let idx=0;idx<total;idx++){
      if(!(Math.abs(cx-atX[idx])<radius&&Math.abs(cz-atZ[idx])<radius))continue
      const o=cars[idx]
      if(o===c)continue
      neighbours.push(o)
      watchCar(c,path,i,last,speed,reach,o)
    }
    // Dropped loads use the same swept stop and detour as parked cars.
    if(index.parkedProps)for(const o of index.parkedProps)if(Math.abs(c.x-o.x)<radius&&Math.abs(c.z-o.z)<radius){
      neighbours.push(o);watchCar(c,path,i,last,speed,reach,o)
    }
    // Someone on foot at its side, clear of the bonnet, does not hold it.
    const beside=player&&who.kind==='walk'&&(player.x-c.x)*c.fx+(player.z-c.z)*c.fz<c.l&&
      Math.abs((player.x-c.x)*c.fz-(player.z-c.z)*c.fx)>c.w+player.w-.03
    if(player&&!beside)watchCar(c,path,i,last,speed,reach,player)
    clear=wClear;leader=wLeader;stop=wStop
    // Look ahead once per person, including all three circles of a cow.
    // A separate check of the final pose below catches rear and side swing.
    if(bodiesHere.length&&(c.x-p[0])**2+(c.z-p[1])**2<70**2){
      for(let j=0;j<bodiesHere.length;j++){
        const b=bodiesHere[j],x=b[0]-c.x,z=b[1]-c.z,r=b[2]??.2
        if(Math.abs(x)>radius||Math.abs(z)>radius)continue
        const ahead=x*c.fx+z*c.fz-c.l
        if(ahead<-.15||ahead>reach||ahead>clear+r||Math.abs(x*c.fz-z*c.fx)>c.w+r+.12)continue
        clear=Math.max(0,ahead-r);leader=0;stop='person'
      }
    }
    // Once a queue has settled, the front vehicle can creep into a
    // marginal gap. The final swept-box test still has absolute priority.
    if(c.wait>1.8&&!stop?.held&&stop&&stop.path&&stop.wait>1.2&&stop.id>c.id){
      limit=Math.min(limit,1.35)
    }else if(stop){
      // In a compressed queue the stopping-distance estimate rounds a
      // small gap down to zero. Start with the leader at walking pace
      // instead of waiting for it to open a second full stopping gap.
      const queued=stop.path&&!stop.held&&clock-c.lastMoving>10
      const follow=queued?Math.min(1.2,Math.max(0,clear-.45)+leader*.8):0
      const cruise=Math.max(0,(clear-c.gap)*.85+leader*.74)
      const brake=Math.sqrt(Math.max(0,leader**2+8*(clear-1)))
      limit=Math.min(limit,Math.max(follow,Math.min(cruise,brake)))
    }
    c.held=line<.16||!!(stop?.held&&clear<4&&stop.speed<.6&&stop.id!==c.id&&stop.holdUntil>clock)
    c.atSignal=c.held&&(line<.16?!!path.gates[c.gate]?.h:stop.atSignal)
    c.holdUntil=line<.16?clock+.2:c.held?stop.holdUntil:0
    const stopAt=Math.min(line,yieldAt)
    if(stopAt<36)limit=Math.min(limit,Math.sqrt(stopAt*8))
    c.speed=clip(limit,Math.max(0,speed-dt*7),speed+dt*(c.bike?3.6:c.k.big?1.8:2.7))
    // Back out slowly when another approach is boxed in across our nose.
    // Two that merge side by side count too: neither is behind the other.
    const rival=c.touch??stop
    const opposing=rival?.path&&c.fx*rival.fx+c.fz*rival.fz<-.5
    if(!c.held&&c.retreat==null&&rival?.path&&i>1&&
      (opposing?speed<.5&&rival.speed<.5&&(rival.wait>.6||c.wait>.6):c.wait>1.25&&rival.wait>.65)){
      const x=rival.x-c.x,z=rival.z-c.z
      // During a pass the two bonnets point in different directions.
      // Use the same axis so both drivers agree who is further ahead.
      const along=(x*(c.fx+rival.fx)+z*(c.fz+rival.fz))*.5
      const dot=c.fx*rival.fx+c.fz*rival.fz,parallel=dot>.72
      const offset=Math.abs(x*c.fz-z*c.fx)
      // At a bus bay a long rear overhang may need to swing sideways
      // into the follower. Let the rear driver yield regardless of ID.
      const room=parallel&&along>.5&&(rival.touch===c||offset>(c.w+rival.w)*.54)
      if(opposing&&rival.retreat==null&&!rival.held){
        const mine=passingDistance(c,rival),theirs=passingDistance(rival,c)
        if(mine<theirs||mine===theirs&&c.id>rival.id)
          c.retreat=Math.max(0,i-(Number.isFinite(mine)?mine:(c.l+1.6)/step))
      }else if(rival.retreat==null&&(room||rival.id<c.id&&(!parallel||Math.abs(along)<=.5)))
        c.retreat=Math.max(0,i-(c.l+1.6)/step)
    }
    // Give a player who backs up some room.
    if(player&&who.back&&i>1&&c.retreat==null&&c.speed<.5&&(player.x-c.x)*c.fx+(player.z-c.z)*c.fz>0&&
      intersects(c,player,1.1))c.retreat=Math.max(0,i-3/step)
    const reverse=c.retreat!=null&&c.retreat<i
    // A crossing vehicle can clear our nose halfway through backing
    // out. Brake to a stop there instead of reversing the full car
    // length into the queue, unless setting up a pass or following
    // the player back.
    if(reverse&&c.backSpeed&&!c.dodge&&!who?.back&&!c.touch&&!stop&&clock-c.lastMoving>4)
      c.retreat=Math.max(c.retreat,i-c.backSpeed**2/(6*step))
    c.backSpeed=reverse?Math.min(1.3,(c.backSpeed||0)+dt*2.8,Math.sqrt((i-c.retreat)*step*6)):0
    if(reverse)c.speed=0
    let next=rollTo(c,reverse?-dt*c.backSpeed:Math.min(c.speed*dt,stopAt),reverse?c.retreat:last,probe)
    // Slow down on tight bends without decoupling the wheels from the route.
    const turn=Math.abs(c.fx*probe.fz-c.fz*probe.fx)
    if(turn>2.35*dt){
      next=i+(next-i)*(2.25*dt/turn)
      track(path,next,probe)
      const pace=Math.hypot(probe.x-c.x,probe.z-c.z)/dt
      if(reverse)c.backSpeed=pace;else c.speed=pace
    }
    // A rider wedged against a coach's swinging tail cannot always
    // retrace the curve. Walk the bars clear while backing up, then
    // blend back into the original track over the next few metres.
    let tuck=c.tuck||0
    const pinned=reverse&&c.bike&&rival?.touch===c&&rival.path&&
      c.fx*rival.fx+c.fz*rival.fz>.7&&intersects(probe,rival,.07)
    if(pinned){
      const dx=rival.x-c.x,dz=rival.z-c.z,side=dx*c.fz-dz*c.fx
      if(dx*c.fx+dz*c.fz>0&&Math.abs(side)>.45)tuck=clip(tuck-Math.sign(side)*dt*.36,-.4,.4)
    }else if(tuck&&!reverse)tuck-=Math.sign(tuck)*Math.min(Math.abs(tuck),Math.abs(next-i)*.09)
    if(tuck){
      probe.x+=probe.fz*tuck;probe.z-=probe.fx*tuck
    }
    // Someone touching from behind must not hold a vehicle that drives away.
    let collision=tuck&&blocked(index,probe)?'wall':null
    if(player&&who.kind==='walk'){
      if(encroaches(probe,c,player.x,player.z,player.w))collision=player
    }else if(player&&intersects(probe,player,.07)){
      if(!opening(c,probe,player))collision=player
    }
    if(!collision){
      const pad=reverse?.028:.085
      for(let idx=0;idx<neighbours.length;idx++){
        const o=neighbours[idx]
        if(intersects(probe,o,pad)){
          // After a tight pass a follower can already be inside the
          // courtesy gap. Let it back out without crossing either box.
          const along=(o.x-c.x)*c.fx+(o.z-c.z)*c.fz
          const leaving=reverse?along>0&&intersects(c,o,pad):along<-c.l*.6&&intersects(c,o,.1)
          if(!(leaving&&!intersects(probe,o))){collision=o;break}
        }
      }
    }
    if(!collision&&next!==i){
      if(walkingHit(probe,c))collision='person'
      else if(clutter&&(c.x-p[0])**2+(c.z-p[1])**2<75**2){
        const b=streetHit(probe,c)
        if(b)collision={parked:true,x:b[0],z:b[1],fx:c.fx,fz:c.fz,w:b[2],l:b[2]}
      }
    }
    c.touch=collision===player?null:collision
    // The queue behind makes room for the one backing out.
    const queue=reverse&&collision?.path&&(collision.wait>.5||c.behind||opposing)&&collision.i>1&&collision.retreat==null&&
      (collision.x-c.x)*c.fx+(collision.z-c.z)*c.fz<0&&c.fx*collision.fx+c.fz*collision.fz>.7
    if(queue)collision.retreat=Math.max(0,collision.i-(c.l+1.6)/step)
    if(!reverse||collision&&!queue&&collision.retreat==null)c.retreat=null
    if(collision||next===i||stop==='person'&&clear<=.3){
      if(collision&&collision===player&&speed>3&&events.length<32)events.push(['crash',speed,c])
      c.speed=c.backSpeed=0;stop=collision||stop
      if(c.bank)c.bank*=Math.exp(-dt*10)
    }else{
      if(tuck||c.tuck)c.tuck=tuck
      wheels(c,probe,dt,reverse);c.i=next
    }
    const decel=(speed-c.speed)/dt
    c.dip=(c.dip||0)+(clip(decel,-4,9)*(c.k.big?.0017:.004)-(c.dip||0))*(1-Math.exp(-dt*9))
    c.braking=decel>.85||c.speed<.4
    const bend=angle(path[Math.min(last,Math.floor(i+8+speed*.9))].heading-c.heading)
    const bay=path.gates[c.gate]
    c.signal=(clock*1.48+c.id*.321)%1<.51?
      bay&&!bay.h&&(bay.i-i)*step<18?-1:Math.abs(bend)>.29?Math.sign(bend):0:0
    // Stop pushing into the next lane while waiting for the officer.
    // Riders may still filter up to the front if their channel is free.
    if(bay?.h?.rush&&bay.j!==bay.h.go&&line<32&&stop?.path&&c.speed<.15&&!reverse){
      c.queue=bay
      c.held=c.atSignal=c.braking=true
      c.speed=0
    }
    c.wait=!c.held&&c.speed<.1&&(collision||next>=i)?c.wait+dt:0
    c.behind=!!stop&&(stop===player||stop.behind)
    // Nobody waits for ever behind one who does not move on. Go round, after
    // backing off when the bumpers are too close to turn out.
    if(c.speed>3){c.tries=0;c.base=null}
    // A queue at a red light is no reason to overtake.
    const gate=path.gates[c.gate],red=gate?.h&&gate.h.go!==gate.j&&(gate.i-i)*step<24
    // Look for a clear arc while a stationary vehicle is still several
    // metres away. A failed early attempt must never trigger a reversal.
    const approach=!reverse&&c.speed>1&&c.speed<6&&clear>3&&stop&&
      (stop.parked||stop===player&&who.kind!=='walk'&&Math.abs(who.speed)<.35)
    if(c.dodge&&!reverse||!c.berth&&!red&&!c.held&&(approach||c.wait>2.4)&&clock>(c.tried??0)&&stop&&(stop===player&&!(who.speed>1)||stop.parked)){
      const ob=c.dodge||stop,waited=!!c.dodge,who2=ob===player||ob.parked?ob:player??ob
      c.dodge=null;c.tried=clock+1.5+c.id%4*.4
      // A swerve that did not get through is undone first: back to where it
      // began, and further each time, then plan again on the road's own line.
      const again=c.base&&c.tries>0&&!(waited&&c.i>c.bend+1)
      for(const back of [0,2,4,6,8]){
        if(approach&&back)break
        if(!waited&&c.wait<4&&back<2*Math.min(3,c.tries??0))continue
        const from=(again&&!waited?Math.min(c.i,c.bend):c.i)-back/step
        if(from<1)break
        const route=around(c,who2,from,again?c.base:path)
        if(!route)continue
        if(from<c.i){if(c.retreat==null){c.retreat=from;c.dodge=ob}}
        else{if(!again)c.base=path;c.bend=c.i;c.path=route;c.wait=0;c.tries=(c.tries??0)+1}
        break
      }
    }
    if(!c.held&&c.wait>.8&&clock>horn&&Math.hypot(c.x-p[0],c.z-p[1])<50&&random()<dt*.19){
      horn=clock+2+random()*3
      if(events.length<32&&c.k.family!=='cycle')events.push(['honk',c.x,c.z,c.kind])
    }
  }
  function board(x,z,yaw,parked){
    if(yaw!=null)return chooseVehicle(cars,x,z,yaw,parked,index)
    let best=null,d=3
    for(const c of cars){
      if(c.speed>=2||c.bike)continue
      const dx=x-c.x,dz=z-c.z,dist=Math.hypot(Math.max(0,Math.abs(dx*c.fx+dz*c.fz)-c.l),Math.max(0,Math.abs(dx*c.fz-dz*c.fx)-c.w))
      if(dist<=d){best=c;d=dist}
    }
    return best
  }
  function take(c){
    const i=cars.indexOf(c)
    if(i<0||!slowEnough(c)||refusal(c))return null
    if(c.parked&&!c.owned)parking=Math.max(0,parking-1)
    if(longer?.c===c)longer=null
    for(const other of cars){
      if(other.touch===c)other.touch=null
      if(other.dodge===c)other.dodge=null
    }
    cars.splice(i,1)
    return {kind:c.kind,pos:[c.x,c.z],heading:c.heading,colour:c.colour}
  }
  // The player's tyre probes slide around corners. Check the shell too
  // before accepting the step, even while the mount grace list is active.
  const before={},after={},normal={}
  function contact(ride,pos,h,result){
    const k=BOUNDS[ride.kind]
    if(!k)return
    const x=ride.pos[0],z=ride.pos[1]
    before.x=pos[0];before.z=pos[1];before.fx=Math.sin(h);before.fz=-Math.cos(h);before.hull=k
    after.x=x;after.z=z;after.fx=Math.sin(ride.heading);after.fz=-Math.cos(ride.heading);after.hull=k
    // Project only the inward movement away from the supporting face.
    // A turning rear corner can touch even while the wheels steer away.
    // Recheck neighbours after each pass in case we are between two cars.
    const sliding=ride.slideSpeed??0
    ride.slideSpeed=0
    let loss=0,nx=0,nz=0
    for(let pass=0;pass<5;pass++){
      let pushed=false
      for(let j=0;j<cars.length;j++){
        const c=cars[j],r=k.l+c.l+1.5
        if(Math.abs(after.x-c.x)>r||Math.abs(after.z-c.z)>r)continue
        const gap=separation(after,c,normal)
        if(gap>=0||separation(before,c)-gap<=1e-6)continue
        const {x:u,z:v}=normal,shift=Math.min(-gap+.00001,result.moved+.03)
        after.x+=u*shift;after.z+=v*shift;pushed=true
        const into=-ride.v*(u*Math.sin(ride.course)-v*Math.cos(ride.course))
        if(into>loss){loss=into;nx=u;nz=v}
      }
      if(!pushed){
        if(!pass)return
        if(!blocked(index,after)||blocked(index,before)){
          ride.pos=[after.x,after.z]
          result.moved=Math.hypot(after.x-pos[0],after.z-pos[1])
          if(!result.crash&&loss>0){
            result.crash=collision(ride,0,0,loss)
            if(loss<=3){
              const scale=loss/ride.v
              // Below walking speed the steering model realigns course
              // to heading every frame. Do not project the same sliding
              // momentum again, only the new drive from the wheels.
              const along=Math.sqrt(Math.max(0,1-scale*scale)),glance=Math.abs(scale)<.8
              const kept=glance&&sliding*ride.v>0?Math.min(Math.abs(sliding),Math.abs(ride.v)):0
              if(glance)ride.course=Math.atan2(Math.sin(ride.course)+nx*scale,Math.cos(ride.course)-nz*scale)
              ride.v=Math.sign(ride.v)*(kept+(Math.abs(ride.v)-kept)*along)
              if(glance&&Math.abs(ride.v)<1)ride.slideSpeed=ride.v
            }
          }
          return
        }
        break
      }
    }
    // No simultaneous translation fits in this gap.
    ride.pos=pos;ride.heading=ride.course=h;result.moved=0
    if(!result.crash)result.crash=collision(ride,0,0,loss)
    if(result.crash<=3)ride.v=0
  }
  function occupied(x,z,r){
    for(let i=0;i<cars.length;i++){
      const c=cars[i],range=c.l+r+1
      if(Math.abs(x-c.x)<range&&Math.abs(z-c.z)<range&&clearance(c,x,z,r)<0)return true
    }
    return false
  }
  function near(x,z,out=[],riding){
    signals.near(x,z,out)
    for(const c of cars){
      if(Math.abs(x-c.x)>c.l+2||Math.abs(z-c.z)>c.l+2)continue
      const {l,w,offset}=c.hull
      // The tyre probes circumscribe the car and extend past its sides.
      // Give them a flat, inset face for substeps, never a row of round
      // bumps that kick the driver backwards during a shallow scrape.
      // contact() handles the remaining distance to the measured shell.
      if(riding){
        const dx=x-c.x,dz=z-c.z
        const t=clip(dx*c.fx+dz*c.fz,offset-l+.2,offset+l-.2),u=clip(dz*c.fx-dx*c.fz,.2-w,w-.2)
        out.push([c.x+c.fx*t-c.fz*u,c.z+c.fz*t+c.fx*u,.01])
        continue
      }
      // The walker pushes off circles. Supply the closest point on
      // the body so there are no scalloped gaps between those circles.
      if(!riding){
        const dx=x-c.x,dz=z-c.z
        const t=clip(dx*c.fx+dz*c.fz,offset-l,offset+l),u=clip(dz*c.fx-dx*c.fz,-w,w)
        out.push([c.x+c.fx*t-c.fz*u,c.z+c.fz*t+c.fx*u,.01])
      }
      // Bumper corners are outside the central capsule.
      for(const end of [-1,1])for(const side of [-1,1]){
        const t=offset+end*(l-w*.33),u=side*w*.67
        out.push([c.x+c.fx*t-c.fz*u,c.z+c.fz*t+c.fx*u,w*.47])
      }
      const n=Math.ceil((l-w)/(.56*w))
      for(let i=0;i<=n;i++){
        const t=offset+(l-w)*(2*i/n-1),u=c.x+c.fx*t,v=c.z+c.fz*t
        if((u-x)**2+(v-z)**2<(w+1.5)**2)out.push([u,v,w+.055])
      }
    }
    return out
  }
  // Both the mixer and the animals consume this immediately. Stable
  // insertion keeps ties in fleet order without sorting the whole street.
  const audible=[],distance2=new Float64Array(6),voices=Array.from({length:6},()=>({}))
  function sounds([x,z]){
    let n=0
    for(const c of cars){
      if(c.parked||c.k.family==='cycle')continue
      const d=(x-c.x)**2+(z-c.z)**2
      if(d>=90**2)continue
      let i=n
      while(i&&distance2[i-1]>d)i--
      if(i===6)continue
      for(let j=Math.min(5,n);j>i;j--){distance2[j]=distance2[j-1];audible[j]=audible[j-1]}
      distance2[i]=d;audible[i]=c
      if(n<6)n++
    }
    audible.length=n
    for(let i=0;i<n;i++){
      const c=audible[i],v=voices[i]
      v.x=c.x;v.z=c.z;v.kind=c.kind;v.speed=c.speed;v.dx=c.fx;v.dz=c.fz
      audible[i]=v
    }
    return audible
  }
  return {update:frame,board,take,near,occupied,contact,park,events:()=>events.splice(0),sounds,player:s=>render?.player(s),
    signals,set bodies(fn){bodies=fn},set clutter(fn){clutter=fn},inspect:()=>cars}
}
