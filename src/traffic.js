import {terrainVertex,terrainUniforms} from './terrain.js'
import * as T from 'three'
import {junctions} from './junctions.js'
import {trafficPost} from './junctions-post.js'
import {receiveCityShadows} from './sunlight.js'
import {CARS} from './car.js'
import {seatedTraffic,seatedTrafficAsync} from './runner-seats.js'
import {LENS} from './lens.js'
import {marketNear} from './dressing.js'

const types={...CARS,moto:{length:2.05,width:.76,wheel:.32},scooter:{length:1.93,width:.76,wheel:.28}}
const fleet=['taxi','taxi','hatch','hatch','jeep','tempo','moto','scooter','moto','scooter','scooter','moto',
  'micro','micro','bus','private','tipper','pickup','van','police']
const colours=[0xb42820,0x24658d,0xe1ddd3,0x343b40,0x999f9f,0xc99250,0x254062,0x642331,0xb7c3c6,0xf7f5f1,0x1c252e,0x386957]
const bikes=[0x17181e,0xc72e23,0x244681,0xb7bec6,0x3f494e,0x791e29,0x292d34,0x227eaa,0xece7df,0x7d8288,0x152b43,0x13685c]
const paints={
  scooter:bikes,moto:bikes,taxi:[0xffffff],
  micro:[0x851f31,0x266487,0x15474c,0x343d66,0xe27d21,0x5d416c,0x269f89,0x313135],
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
function shape(kind,x,z,h,colour){
  const k=types[kind]
  return {kind,name:kind,x,z,heading:h,turn:Math.PI-h,fx:Math.sin(h),fz:-Math.cos(h),colour,
    l:k.length/2,w:k.width/2,k,bike:!CARS[kind],speed:0,steer:0,spin:0,wait:0}
}
// Separating axes of both oriented vehicles. Include the full swept corners.
export function intersects(a,b,pad=0){
  const x=b.x-a.x,z=b.z-a.z
  if(Math.abs(x)>a.l+b.l+pad+1||Math.abs(z)>a.l+b.l+pad+1)return false
  const c=Math.abs(a.fx*b.fx+a.fz*b.fz),s=Math.abs(a.fx*b.fz-a.fz*b.fx)
  return Math.abs(x*a.fx+z*a.fz)<a.l+c*b.l+s*b.w+pad&&Math.abs(z*a.fx-x*a.fz)<a.w+s*b.l+c*b.w+pad&&
    Math.abs(x*b.fx+z*b.fz)<b.l+c*a.l+s*a.w+pad&&Math.abs(z*b.fx-x*b.fz)<b.w+s*a.l+c*a.w+pad
}
function blocked(index,q){
  const {x,z,fx,fz,w,l}=q,n=Math.ceil(l/w),d=l/n,r=Math.sqrt(d*d+w*w)+.06
  for(let j=0;j<n;j++){
    const t=(2*j+1)*d-l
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
  function gather(p){
    links.clear();lanes.length=0
    const incoming=new Map()
    for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++)
      for(const lane of index.lanesIn(Math.floor(p[0]/64)+i,Math.floor(p[1]/64)+j)){
        if(!usable(lane))continue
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
  function *plan(start,at,k,p,bike,parked,yaw,was=null){
    let e=start,dist=-at
    const spans=[],phase=was?.phase??random()*6.28,since=was?.since??0,bias=Math.sin(phase)
    for(let i=0;i<90;i++){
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
    const service=k===CARS.bus||k===CARS.micro||k===CARS.private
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
      }else if(service&&v.lane.way&&width>=12){
        off=width*.353
      }else if(!k.big&&!bike&&phase<.63&&(v.lane.way?width>=9:width>=13)){
        off=v.lane.way?.14:1.19
      }
      if(stops.length)for(const b of stops){
        const d=Math.abs(b.d-s),t=clip((18-d)/13,0,1)
        if(t)off+=(width*.5-k.width*.5-.22-off)*t*t*(3-2*t)
      }
      out.x=a[0]+d*v.fx+off*v.fz;out.z=a[1]+d*v.fz-off*v.fx;out.v=v
      return out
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
    return Object.assign(path,{phase,since,k,bike})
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
    const more=yield* plan(e,along,path.k,p,path.bike,parked,0,{phase:path.phase,since:path.since+at*step})
    if(!more||more.length<least)return
    const b=more[0]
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
    return Object.assign(long,{joint:at,phase:path.phase,since:path.since,k:path.k,bike:path.bike})
  }
  return {gather,plan,extend}
}

// The renderer is optional for deterministic map and handling tests.
export async function createTrafficAsync(scene,assets,uniforms,index,graph,nodes,small,pace){
  const models=assets.models??assets,limit=small?42:86
  const riders=scene?await seatedTrafficAsync(scene,models,uniforms,small,assets.camera,limit,pace):null
  await pace()
  return createTraffic(scene,assets,uniforms,index,graph,nodes,small,riders)
}
export function createTraffic(scene,assets,uniforms,index,graph,nodes,small,prebuiltRiders){
  let seed=17297
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const pick=a=>a[Math.floor(random()*a.length)]
  const signals=junctions(index,graph,nodes,assets?.data)
  const cars=[],events=[],routes=[],roads=routing(index,graph,nodes,random,signals)
  const render=scene?drawing(scene,assets,uniforms,small,index,prebuiltRiders):null
  const post=scene?trafficPost(scene,assets.models??assets,uniforms,index,signals):null
  let origin,lanes,local,planner,desired=0,serial=0,clock=0,horn=0,people=null,parking=0,longer=null
  const visible=(x,z,p,yaw)=>{
    const dx=x-p[0],dz=z-p[1]
    return dx*dx+dz*dz<161**2&&dx*Math.sin(yaw)-dz*Math.cos(yaw)>-12
  }
  function refresh(p){
    signals.focus(p)
    origin=p.slice();lanes=roads.gather(p);routes.length=0;planner=longer=null
    local=lanes.filter(({a,d})=>d>8&&Math.hypot(nodes[a][0]-p[0],nodes[a][1]-p[1])<75)
    local.sort((a,b)=>b.lane.k-a.lane.k||b.d-a.d)
    const main=lanes.some(({a,lane})=>lane.k>=2&&lane.w>=6&&Math.hypot(nodes[a][0]-p[0],nodes[a][1]-p[1])<95)
    desired=main?(small?16:45):(small?6:15)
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
    const palette=paints[car.kind]??colours
    car.colour=car.kind==='taxi'?0xffffff:fresh(palette,'colour',same)
    if(car.colour==null&&car.bike)car.colour=fresh(palette,'colour',nearby.filter(o=>o.kind===car.kind))
    if(car.colour==null)return false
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
  function park(kind,x,z,heading,colour){
    const car=shape(kind,x,z,heading,colour??(paints[kind]??colours)[0])
    car.parked=true;car.owned=true
    return add(car)
  }
  function roadside(p,yaw,first,player){
    const e=!parking&&local.length?local[Math.floor(random()*Math.min(6,local.length))]:pick(lanes)
    if(e.d<7||e.lane.w<4.5)return
    const kind=!parking?'taxi':pick(['taxi','taxi','hatch','jeep','van']),k=CARS[kind]
    const at=3+random()*(e.d-6),off=e.lane.way&&e.lane.w>=7?e.lane.w*.5-k.width*.5-.13:Math.max(e.lane.w*.5-.65,left(e.lane,false)+k.width/2+1.45)
    const x=nodes[e.a][0]+at*e.fx+off*e.fz,z=nodes[e.a][1]+at*e.fz-off*e.fx
    if((x-p[0])**2+(z-p[1])**2>130**2||!first&&visible(x,z,p,yaw))return
    const car=shape(kind,x,z,Math.atan2(e.fx,-e.fz))
    if(blocked(index,car)||cars.some(o=>intersects(car,o,1))||player&&intersects(car,player,2))return
    for(const t of [-.7,0,.7])if(marketNear(x+car.fx*car.l*t,z+car.fz*car.l*t,null,car.w+.25))return
    const hit=index.nearest(x,z)
    if(hit&&hit.d<off-.25)return
    car.lane=e.lane.name
    if(routes.some(r=>r.path.some((a,i)=>!(i%3)&&Math.hypot(x-a.x,z-a.z)<5)))return
    if(dress(car)){car.parked=true;add(car);parking++}
  }
  function *candidate(p,yaw){
    const e=pick(local.length&&random()<.24?local:lanes)
    if(!e||e.d<2)return
    const major=e.lane.w>=6&&e.lane.k>=2
    if(!major&&random()<.35)return
    const kind=major?pick(fleet):fleet[Math.floor(random()*12)]
    let at=random()*e.d
    const x=nodes[e.a][0]+e.fx*at,z=nodes[e.a][1]+e.fz*at
    if((x-p[0])**2+(z-p[1])**2>193**2)return
    const path=yield* roads.plan(e,at,CARS[kind]??types.moto,origin,!CARS[kind],cars.filter(c=>c.parked),yaw)
    if(path)routes.push({kind,path})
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
  function spawn(route,p,yaw,first,player){
    const {kind,path}=route
    let n=0
    if(first&&path.length>55)n=Math.floor(random()*(path.length-45))
    // Meter repeated services at their entry link. Otherwise a single
    // valid lane through a crowded quarter can fill the whole fleet.
    if(clock<(route.next??0))return
    if(visible(path.at(-1).x,path.at(-1).z,p,yaw))return
    const a=path[n]
    if((a.x-p[0])**2+(a.z-p[1])**2>198**2||!first&&visible(a.x,a.z,p,yaw))return
    let use=kind
    if(repeats(kind,a)){
      use=kind==='moto'?'scooter':kind==='scooter'?'moto':kind==='hatch'?'taxi':kind==='micro'&&!path.gates.some(g=>!g.h)?'van':
        kind==='pickup'?'police':kind==='police'?'pickup':null
      if(!use||repeats(use,a))return
    }
    const car=shape(use,a.x,a.z,a.heading)
    const gap=2.4+style()*3.4
    if(player&&intersects(car,player,6)||cars.some(o=>intersects(car,o,gap))||!dress(car))return
    a.v.history.kind=use;a.v.history.time=clock
    car.gap=.73+style()*.85
    car.gate=0
    while(path.gates[car.gate]?.i<n+car.l/step)car.gate++
    const boost=car.bike&&a.v.lane.w>=7&&a.v.lane.k>=2?1.11:1
    car.path=path;car.i=n;car.lastMoving=clock;car.mark=n;car.pace=(.78+random()*.29)*boost;car.speed=a.limit*car.pace*.73
    route.next=clock+(a.v.lane.k===1?7:3.8)
    add(car)
  }
  const playerObj=shape('scooter',0,0,0,0)
  function frame(p,yaw,dt,who,friends){
    const first=!origin||Math.hypot(p[0]-origin[0],p[1]-origin[1])>160
    if(!origin||Math.hypot(p[0]-origin[0],p[1]-origin[1])>48)refresh(p)
    let player=null
    if(who){
      const kName=CARS[who.kind]?who.kind:'scooter',k=types[kName],h=who.heading??0
      player=playerObj
      player.kind=player.name=kName;player.x=who.pos[0];player.z=who.pos[1]
      player.heading=h;player.turn=Math.PI-h;player.fx=Math.sin(h);player.fz=-Math.cos(h)
      player.k=k;player.bike=!CARS[kName];player.speed=0;player.steer=0;player.spin=0;player.wait=0
      if(CARS[who.kind]){player.l=k.length/2;player.w=k.width/2}
      else{player.w=who.radius??.4;player.l=who.kind&&who.kind!=='walk'?Math.max(player.w,.95):player.w}
    }
    let active=0
    for(let i=cars.length-1;i>=0;i--){
      const car=cars[i],d=(car.x-p[0])**2+(car.z-p[1])**2
      // Count progress along the route. Repeated short reversals in a
      // congested crossing must not restart the off-camera recycling timer.
      if(!car.parked&&(car.i>=car.mark+1.2||car.behind||car.held)){car.mark=car.i;car.lastMoving=clock}
      // A knot that will not untie loses one vehicle, but never close by.
      if((!car.owned&&d>210**2)||!car.parked&&!car.held&&(car.i>=car.path.length-2||car.wait>13||
        clock-car.lastMoving>29)&&!visible(car.x,car.z,p,yaw)||!car.parked&&!car.held&&!car.behind&&(car.wait>18||clock-car.lastMoving>18)&&d>34**2){
        cars.splice(i,1);continue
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
          if(end&&!o.base&&o.retreat==null&&end.v&&o.path.length-o.i<rest&&!(clock<o.asked)&&(end.x-p[0])**2+(end.z-p[1])**2<215**2){c=o;rest=o.path.length-o.i}
        }
        if(c){
          c.asked=clock+.8;c.asks=(c.asks??-1)+1
          const from=c.i+4+c.speed*.5
          longer={c,path:c.path,work:roads.extend(c.path,p,cars.filter(o=>o.parked),from,c.asks%4)}
        }
      }
      for(let i=Math.ceil(110*dt);longer&&i>0;i--){
        const {done,value}=longer.work.next()
        if(!done)continue
        const {c,path}=longer
        if(value&&c.path===path&&c.i<value.joint-1){c.path=value;c.asks=-1;c.asked=0}
        longer=null
      }
      for(let i=0;i<(warm?12:3)&&parking<(small?4:10);i++)roadside(p,yaw,warm,player)
      if(active<desired){
        // Keep route-building work proportional to elapsed simulation time.
        // At high refresh rates five chunks per frame swamp the main thread.
        const chunks=warm?15:Math.min(5,Math.max(1,Math.ceil(75*dt)))
        for(let i=0;i<chunks&&routes.length<125;i++){
          planner??=candidate(p,yaw)
          if(planner.next().done)planner=null
        }
        for(let i=0;i<8&&routes.length&&active<desired;i++){
          const before=cars.length
          spawn(pick(routes),p,yaw,warm,player)
          active+=cars.length-before
        }
      }
    }
    for(let i=0,n=Math.ceil(dt/.055);i<n;i++){
      clock+=dt/n
      signals.update(clock,who?.kind==='walk'?null:player,events)
      for(const car of cars)if(!car.parked)move(car,dt/n,player,who,p,yaw)
    }
    // Friends' cars are only drawn: traffic neither sees nor steers them.
    render?.update(friends?.length?cars.concat(friends):cars,p)
    post?.(p)
  }
  const probe={},other={},neighbours=[]
  // Shared scratch for hoisted watch() to avoid per-car closure allocations in move().
  let wClear=24,wLeader=0,wStop=null
  function watchCar(c,path,i,last,speed,reach,o){
    const dx=o.x-c.x,dz=o.z-c.z,d2=dx*dx+dz*dz
    const maxR=reach+c.l+o.l+2
    if(d2>maxR*maxR||dx*c.fx+dz*c.fz<-o.l)return
    const same=c.fx*o.fx+c.fz*o.fz>.8
    const ahead=dx*c.fx+dz*c.fz
    if(same&&ahead<0)return
    if(same&&o.path&&ahead<o.l+c.l+5&&Math.abs(dx*c.fz-dz*c.fx)>c.w+o.w-.2){
      const k=Math.min(o.path.length-1,Math.floor(o.i+4/step))
      other.l=o.l;other.w=o.w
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
    other.l=o.l;other.w=o.w
    if(intersects(probe,other,.35)&&us-c.l-o.w<wClear){wClear=us-c.l-o.w;wLeader=0;wStop=o}
  }
  // The entire car must fit on the far side before it enters a green box.
  function exitBlocked(c,g){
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
    const start=Math.floor(from),a=path[start]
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
    for(const side of [-1,1])for(const room of [.42,.95,1.6]){
      const off=middle+side*(wide+c.w+room)
      if(off*side<.3||Math.abs(off)>5.5)continue
      const ramp=Math.max(4.5,Math.abs(off)*2.2,Math.sqrt(Math.abs(off)*(c.k.big?26:c.bike?11:14))),hold=Math.max(ramp,ahead+long+c.l*.6),end=start+Math.ceil((hold+ramp+2)/step)
      if(end>=path.length-2)continue
      const route=path.slice()
      let last=a,clear=true
      for(let j=start+1;j<=end&&clear;j++){
        const v=path[j],s=(j-start)*step,t=clip(s<hold?s/ramp:(hold+ramp-s)/ramp,0,1),u=off*t*t*(3-2*t)
        const x=v.x+u*v.fz,z=v.z-u*v.fx,dx=x-last.x,dz=z-last.z,d=Math.sqrt(dx*dx+dz*dz)
        const q={...v,x,z,fx:dx/d,fz:dz/d,l:c.l,w:c.w,limit:Math.min(v.limit,3.4)}
        q.heading=Math.atan2(q.fx,-q.fz)
        const hit=index.nearest(x,z,usable)
        clear=d>.2&&Math.abs(angle(q.heading-last.heading))<(c.k.big?.24:c.bike?.52:.42)&&!!hit&&hit.d<hit.lane.w/2-.1&&
          !blocked(index,q)&&!intersects(q,ob,.26)
        // Leave the gap to someone who is already coming through it.
        if(clear&&j%2)for(const o of next)for(let m=0;m<=(o.path&&o.speed>.4?18:0)&&clear;m+=3){
          if(m){other.l=o.l;other.w=o.w;sample(o.path,Math.min(o.path.length-1,o.i+m/step),other)}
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
  function stopLine(c){
    const g=c.path.gates[c.gate]
    if(!g)return Infinity
    const d=(g.i-c.i)*step-(g.h?c.l+(c.bike?.05:1.24):0)
    if(d>36)return Infinity
    if(g.h){
      // Space departures around small traffic islands, where the two
      // opposing streams can cross each other's exit on the far side.
      if(d<-.01||g.h.go===g.j&&!(g.h.next>clock)&&!exitBlocked(c,g)){
        if(d<=.06){
          g.h.next=clock+(c.bike?.53:c.k.big?1.68:1.04)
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
  function move(c,dt,player,who,p,yaw){
    if(c.stunned>0){c.stunned-=dt;c.speed=0;c.braking=true;return}
    const {i,path,speed}=c,a=path[Math.floor(i)],last=path.length-1
    let limit=c.pace*a.limit,clear=24,leader=0,stop=null
    const line=stopLine(c)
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
          if(o.committed||o.arrived<c.arrived||o.arrived===c.arrived&&o.id<c.id){
            yieldAt=Math.max(0,dist-c.l-12)
            break
          }
        }
        if(yieldAt===Infinity&&dist<c.l+13)c.committed=true
      }
    }else c.taper=null
    const reach=5+speed*1.28
    probe.l=c.l;probe.w=c.w
    wClear=24;wLeader=0;wStop=null
    const radius=reach+c.l+7.2
    // Reuse this broad phase for the swept box. Its minimum range
    // includes the longest bus, its overhang and a full movement step.
    neighbours.length=0
    for(let idx=0;idx<cars.length;idx++){
      const o=cars[idx]
      if(o!==c&&Math.abs(c.x-o.x)<radius&&Math.abs(c.z-o.z)<radius){
        neighbours.push(o)
        watchCar(c,path,i,last,speed,reach,o)
      }
    }
    // Someone on foot at its side, clear of the bonnet, does not hold it.
    const beside=player&&who.kind==='walk'&&(player.x-c.x)*c.fx+(player.z-c.z)*c.fz<c.l&&
      Math.abs((player.x-c.x)*c.fz-(player.z-c.z)*c.fx)>c.w+player.w-.03
    if(player&&!beside)watchCar(c,path,i,last,speed,reach,player)
    clear=wClear;leader=wLeader;stop=wStop
    if(people&&(c.x-p[0])**2+(c.z-p[1])**2<70**2){
      // Check the bonnet every step. Stagger longer pedestrian scans
      // across the fleet, keeping the last sighting until it is refreshed.
      const tick=Math.floor(clock*9+c.id*.618)
      const scan=c.scan!==tick||c.ped<3
      if(scan){c.scan=tick;c.ped=Infinity}
      else c.ped=Math.max(0,c.ped-speed*dt)
      const shy=c.wait>4?-.06:.12
      const range=Math.min(clear,reach,line,scan?Infinity:1.15)
      search:for(let j=0;j<range;j+=1.3){
        const x=c.x+c.fx*(c.l+j),z=c.z+c.fz*(c.l+j)
        const w=c.w>.66?c.w-.48:0
        for(let u=-w;u<=w+.01;u+=2*w||1){
          for(const [px,pz,r] of people(x-c.fz*u,z+c.fx*u)){
            if(Math.abs((px-c.x)*c.fz-(pz-c.z)*c.fx)<c.w+r+shy){
              c.ped=j;break search
            }
          }
        }
      }
      if(c.ped<clear){clear=c.ped;leader=0;stop='person'}
    }
    // Once a queue has settled, the front vehicle can creep into a
    // marginal gap. The final swept-box test still has absolute priority.
    if(c.wait>1.8&&!stop?.held&&stop&&stop.path&&stop.wait>1.2&&stop.id>c.id){
      limit=Math.min(limit,1.35)
    }else if(stop)limit=Math.min(limit,Math.max(0,(clear-c.gap)*.85+leader*.74),Math.sqrt(Math.max(0,leader**2+8*(clear-1))))
    c.held=line<.16||!!(stop?.held&&clear<4&&stop.speed<.6&&stop.id!==c.id&&stop.holdUntil>clock)
    c.atSignal=c.held&&(line<.16?!!path.gates[c.gate]?.h:stop.atSignal)
    c.holdUntil=line<.16?clock+.2:c.held?stop.holdUntil:0
    const stopAt=Math.min(line,yieldAt)
    if(stopAt<36)limit=Math.min(limit,Math.sqrt(stopAt*8))
    c.speed=clip(limit,Math.max(0,speed-dt*7),speed+dt*(c.bike?3.6:c.k.big?1.8:2.7))
    // Back out slowly when another approach is boxed in across our nose.
    // Two that merge side by side count too: neither is behind the other.
    const rival=c.touch??stop
    if(!c.held&&c.retreat==null&&c.wait>1.25&&rival?.path&&rival.wait>.65&&i>1){
      const x=rival.x-c.x,z=rival.z-c.z,along=x*c.fx+z*c.fz
      const parallel=c.fx*rival.fx+c.fz*rival.fz>.72
      const offset=Math.abs(x*c.fz-z*c.fx)
      // At a bus bay a long rear overhang may need to swing sideways
      // into the follower. Let the rear driver yield regardless of ID.
      const room=parallel&&along>.5&&(rival.touch===c||offset>(c.w+rival.w)*.54)
      if(room||rival.id<c.id&&(!parallel||Math.abs(along)<=.5))
        c.retreat=Math.max(0,i-(c.l+1.6)/step)
    }
    // Give a player who backs up some room.
    if(player&&who.back&&i>1&&c.retreat==null&&c.speed<.5&&(player.x-c.x)*c.fx+(player.z-c.z)*c.fz>0&&
      intersects(c,player,1.1))c.retreat=Math.max(0,i-3/step)
    const reverse=c.retreat!=null&&c.retreat<i
    const next=reverse?Math.max(c.retreat,i-dt*1.3/step):Math.min(last,i+Math.min(c.speed*dt,stopAt)/step)
    sample(path,next,probe)
    // Someone touching from behind must not hold a vehicle that drives away.
    let collision=null
    if(player&&!beside&&intersects(probe,player,.07)){
      const leaving=!reverse&&(player.x-c.x)*c.fx+(player.z-c.z)*c.fz<-c.l*.6&&intersects(c,player,.1)
      if(!(leaving&&(intersects(c,player)||!intersects(probe,player))))collision=player
    }
    if(!collision){
      const pad=reverse?.028:.085
      for(let idx=0;idx<neighbours.length;idx++){
        const o=neighbours[idx]
        if(intersects(probe,o,pad)){
          const leaving=!reverse&&(o.x-c.x)*c.fx+(o.z-c.z)*c.fz<-c.l*.6&&intersects(c,o,.1)
          if(!(leaving&&!intersects(probe,o))){collision=o;break}
        }
      }
    }
    c.touch=collision===player?null:collision
    // The queue behind makes room for the one backing out.
    const queue=reverse&&collision?.path&&(collision.wait>.5||c.behind)&&collision.i>1&&collision.retreat==null&&
      (collision.x-c.x)*c.fx+(collision.z-c.z)*c.fz<0&&c.fx*collision.fx+c.fz*collision.fz>.7
    if(queue)collision.retreat=Math.max(0,collision.i-(c.l+1.6)/step)
    if(!reverse||collision&&!queue&&collision.retreat==null)c.retreat=null
    if(collision||next===i||stop==='person'&&clear<=.3){
      if(collision&&collision===player&&speed>3&&events.length<32)events.push(['crash',speed,c])
      c.speed=0;stop=collision||stop
    }else{
      probe.heading=Math.atan2(probe.fx,-probe.fz)
      c.steer=clip(angle(probe.heading-c.heading)/dt*.74,-1,1)
      c.spin+=(next-i)*step/c.k.wheel
      c.x=probe.x;c.z=probe.z;c.fx=probe.fx;c.fz=probe.fz
      c.heading=probe.heading;c.turn=Math.PI-c.heading;c.i=next
    }
    c.braking=c.speed<speed-.04||c.speed<.4
    const bend=angle(path[Math.min(last,Math.floor(i+8+speed*.9))].heading-c.heading)
    const bay=path.gates[c.gate]
    c.signal=(clock*1.48+c.id*.321)%1<.51?
      bay&&!bay.h&&(bay.i-i)*step<18?-1:Math.abs(bend)>.29?Math.sign(bend):0:0
    c.wait=!c.held&&c.speed<.1&&(collision||next>=i)?c.wait+dt:0
    c.behind=!!stop&&(stop===player||stop.behind)
    // Nobody waits for ever behind one who does not move on. Go round, after
    // backing off when the bumpers are too close to turn out.
    if(c.speed>3){c.tries=0;c.base=null}
    // A queue at a red light is no reason to overtake.
    const gate=path.gates[c.gate],red=gate?.h&&gate.h.go!==gate.j&&(gate.i-i)*step<24
    if(c.dodge&&!reverse||!red&&!c.held&&c.wait>2.4&&clock>(c.tried??0)&&stop&&(stop===player&&!(who.speed>1)||stop.parked)){
      const ob=c.dodge||stop,waited=!!c.dodge,who2=ob===player||ob.parked?ob:player??ob
      c.dodge=null;c.tried=clock+1.5+c.id%4*.4
      // A swerve that did not get through is undone first: back to where it
      // began, and further each time, then plan again on the road's own line.
      const again=c.base&&c.tries>0&&!(waited&&c.i>c.bend+1)
      for(const back of [0,2,4,6,8]){
        if(!waited&&back<2*Math.min(3,c.tries??0))continue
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
      if(events.length<32)events.push(['honk',c.x,c.z,c.kind])
    }
  }
  function board(x,z){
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
    if(i<0||c.bike||c.speed>=2)return null
    cars.splice(i,1)
    return {kind:c.kind,pos:[c.x,c.z],heading:c.heading,colour:c.colour}
  }
  function near(x,z,out=[]){
    signals.near(x,z,out)
    for(const c of cars){
      if(Math.abs(x-c.x)>c.l+2||Math.abs(z-c.z)>c.l+2)continue
      // Bumper corners are outside the central capsule.
      for(const end of [-1,1])for(const side of [-1,1]){
        const t=end*(c.l-c.w*.33),u=side*c.w*.67
        out.push([c.x+c.fx*t-c.fz*u,c.z+c.fz*t+c.fx*u,c.w*.46])
      }
      const n=Math.ceil((c.l-c.w)/(.56*c.w))
      for(let i=0;i<=n;i++){
        const t=(c.l-c.w)*(2*i/n-1),u=c.x+c.fx*t,v=c.z+c.fz*t
        if((u-x)**2+(v-z)**2<(c.w+1.5)**2)out.push([u,v,c.w+.055])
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
      if(c.parked)continue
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
  return {update:frame,board,take,near,park,events:()=>events.splice(0),sounds,player:s=>render?.player(s),
    signals,set people(fn){people=fn},inspect:()=>cars}
}

// One instanced draw per active kind and detail level. The front axle steers
// and both axles spin in the vertex shader, independent of the body pose.
function finishMaterial(lit,signs,sky,small){
  const mat=receiveCityShadows(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,alphaToCoverage:true}),lit)
  const city=mat.onBeforeCompile
  mat.customProgramCacheKey=()=>'vehicle-finish-4-'+small
  mat.onBeforeCompile=shader=>{
    city(shader)
    shader.uniforms.livery={value:signs}
    shader.uniforms.panorama={value:sky??signs}
    const vary='varying vec4 treatment; varying vec3 localSite; varying vec2 lettering;\n'
    shader.vertexShader=vary+`attribute vec4 _rig,controls,outfit;
      vec3 cloth(float rgb){
        vec3 srgb=mod(floor(rgb/vec3(65536.,256.,1.)),256.)/255.;
        return srgb*srgb;
      }
    `+shader.vertexShader.replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      mat3 axle=mat3(1.);
      if(_rig.z>.001){
        float a=controls.x,b=_rig.w>0.?-controls.y*.49:0.;
        axle=mat3(cos(b),0.,-sin(b),0.,1.,0.,sin(b),0.,cos(b))*
             mat3(1.,0.,0.,0.,cos(a),sin(a),0.,-sin(a),cos(a));
        objectNormal=axle*objectNormal;
      }`).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed=axle*(position-_rig.yzw)+_rig.yzw;
      float part=_rig.x;
      if(part>=11.){
        bool show=part<=12.?outfit.w==1.||outfit.w==2.:
          part==13.?outfit.w==1.:part==14.?outfit.w==2.:outfit.w==3.;
        transformed=show?(position-vec3(0.,.62,-.32))*8.:vec3(0.);
      }
      float seated=max(controls.w-1.,0.);
      bool figure=part<0.||(_rig.y==1.&&_rig.z==0.)||(part>=11.&&part<=14.);
      if(figure&&seated>=1.)transformed=vec3(0.);
      float blink=floor(controls.z*.5)-1.;
      // Body local X points to the driver's left.
      bool amber=(part==2.&&color.r>.95&&color.g<.55&&color.g>.32&&color.b<.06)
        ||(part==0.&&distance(color,vec3(.85,.36,.02))<.015);
      if(amber&&position.x*blink<0.)part=10.;
      treatment=vec4(part==9.?2.:part,mod(controls.z,2.),min(1.,controls.w),figure?seated:-seated);
      localSite=position;lettering=uv;`).replace('#include <color_vertex>',`
      vColor=vec4(color,1.);
      if(_rig.x==1.)vColor.xyz*=instanceColor;
      if(_rig.x==8.||_rig.x==-9.)vColor.xyz*=cloth(outfit.x);
      if(_rig.x==9.)vColor.xyz*=cloth(outfit.y);
      if(_rig.x==12.||_rig.x==16.)vColor.xyz*=cloth(outfit.z);
      if(_rig.x==14.&&color.g>.8)vColor.xyz*=cloth(outfit.x);
      if(_rig.x<0.&&controls.w<.5)vColor.xyz=vec3(.01);`)
    shader.fragmentShader=vary+'uniform sampler2D livery,panorama;\n'+shader.fragmentShader.replace('#include <common>','#include <common>\n'+LENS).replace('#include <color_fragment>',`
      float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      if(seed<treatment.w||tooClose(actualWorld,seed))discard;
      #include <color_fragment>
      float tag=floor(treatment.x+.5);
      if(tag<0.){
        if(treatment.z<.5)discard;
        tag=-tag-1.;
      }
      if(tag==5.)diffuseColor.rgb=pow(texture2D(livery,lettering).rgb,vec3(2.2));
      if(tag==6.){
        diffuseColor.a=.71+.36*treatment.w;
        ${small?'if(seed>diffuseColor.a)discard;':''}
      }
      if(tag<3.){
        vec3 grit=floor(localSite*vec3(79.,134.,79.));
        float grain=fract(sin(dot(grit,vec3(7.31,45.9,12.8)))*4375.4);
        float dust=1.-smoothstep(.14,.85,localSite.y+.09*grain);
        float scuff=step(.992,fract(sin(dot(floor(localSite*vec3(7.,320.,7.)),vec3(3.,27.,81.)))*571.4));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.32,.213,.125),dust*(.07+.19*grain)+scuff*.21);
      }`).replace('#include <opaque_fragment>',`
      if(tag==1.||tag==2.||tag==6.){
        vec3 N=normalize(transformNormalByInverseViewMatrix(normal,viewMatrix));
        vec3 I=normalize(actualWorld-cameraPosition);
        vec3 ray=reflect(I,N);
        float fres=pow(1.-abs(dot(N,I)),4.);
        vec2 uvSky=vec2(.5+atan(ray.z,ray.x)/6.283185,.5-asin(clamp(ray.y,-1.,1.))/3.14159);
        vec3 reflected=pow(texture2D(panorama,uvSky).rgb,vec3(2.2))*(1.-.91*night);
        outgoingLight=mix(outgoingLight,reflected,(tag==6.?.19:.07)+.42*fres);
        outgoingLight+=vec3(.62,.56,.46)*pow(max(0.,dot(ray,sunDir)),96.)*sunPower;
      }
      if(tag==3.)outgoingLight+=treatment.z*night*vec3(2.,1.71,1.16);
      if(tag==4.)outgoingLight+=treatment.z*(.54*night+1.3*treatment.y)*vec3(1.,.026,.009);
      if(tag==10.)outgoingLight+=vec3(3.5,1.16,.019);
      if(tag==7.)outgoingLight+=treatment.z*diffuseColor.rgb;
      #include <opaque_fragment>`)
  }
  return mat
}
function drawing(scene,assets,uniforms,small,index,prebuiltRiders){
  const models=assets.models??assets,textures=assets.textures??assets,limit=small?42:86
  const material=finishMaterial(uniforms,textures['car-signs'],textures.sky,small)
  const groups={},batches=[],byKind=new Map()
  const riders=prebuiltRiders!==undefined?prebuiltRiders:seatedTraffic(scene,models,uniforms,small,assets.camera,limit)
  for(const obj of models['car-fleet'].scene.children){
    const mesh=new T.InstancedMesh(obj.geometry,material,limit)
    // The fleet shader needs USE_INSTANCING_COLOR even before the first car spawns.
    mesh.setColorAt(0,new T.Color())
    // vehicles.mjs emits the entire rider between the first shirt and
    // the loadout. Mark the untagged hands, trousers, etc. too. Only
    // wheels use the pivot field and their pivot height is nonzero.
    if(riders&&/^(moto|scooter)_/.test(obj.name)){
      const rig=obj.geometry.attributes._rig
      let rider=false
      for(const i of obj.geometry.index.array){
        const tag=rig.getX(i)
        if(tag>=11)break
        if(tag===8)rider=true
        if(rider)rig.setY(i,1)
      }
      rig.needsUpdate=true
    }
    const controls=new T.InstancedBufferAttribute(new Float32Array(limit*4),4)
    mesh.geometry.setAttribute('controls',controls)
    mesh.geometry.setAttribute('outfit',new T.InstancedBufferAttribute(new Float32Array(limit*4),4))
    mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.visible=false;mesh.name=obj.name;mesh.count=0
    // Only nearby models need the moving shadow pass.
    const layer=obj.name.endsWith('_0')?scene:scene.parent??scene
    layer.add(mesh)
    groups[obj.name]=mesh;batches.push(mesh)
  }
  const shade=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.ShaderMaterial({
    uniforms:terrainUniforms,vertexShader:`${terrainVertex}
    varying vec2 q;void main(){q=uv-.5;
      gl_Position=projectionMatrix*viewMatrix*vec4(drape((modelMatrix*instanceMatrix*vec4(position,1.)).xyz),1.);
    }`,
    fragmentShader:`varying vec2 q;void main(){vec2 d=abs(q);float a=1.-smoothstep(.24,.49,max(d.x,d.y));
    gl_FragColor=vec4(.026,.02,.019,.55*a);}`,transparent:true,depthWrite:false}),limit)
  shade.frustumCulled=false;shade.matrixAutoUpdate=false;shade.count=0;(scene.parent??scene).add(shade)
  const m=new T.Matrix4(),e=new T.Euler(),color=new T.Color(),unit=new T.Vector3(1,1,1)
  let hero=null
  function draw(c,lod){
    const mesh=groups[c.kind+'_'+lod]
    if(!mesh||mesh.count>=limit)return
    // A vehicle that pulls up behind must not wrap itself round the camera.
    const eye=assets.camera?.position
    if(eye&&c!==hero&&eye.y<c.y+3.6){
      const x=eye.x-c.x,z=eye.z-c.z
      if(Math.abs(x*c.fx+z*c.fz)<c.l+.7&&Math.abs(z*c.fx-x*c.fz)<c.w+.5)return
    }
    const n=mesh.count++
    const y=c.y
    let slope=0,lean=0
    if(c.bike&&lod<2){
      const x=c.fx*.64,z=c.fz*.64
      slope=-Math.atan2(index.level(c.x+x,c.z+z)-index.level(c.x-x,c.z-z),1.28)
      lean=clip(c.steer*c.speed*.09,-.3,.3)
    }
    e.set(c.pitch??slope,Math.PI-c.heading,c.roll??lean,'YXZ')
    m.makeRotationFromEuler(e).setPosition(c.x,y,c.z)
    mesh.setMatrixAt(n,m);mesh.setColorAt(n,color.set(c.colour??paints[c.kind]?.[0]??0xc4c8cb))
    mesh.geometry.attributes.controls.setXYZW(n,c.spin??0,c.steer??0,(c.braking?1:0)+2+2*(c.signal??0),c.parked?0:1+(riders?.draw(c,m)??0))
    mesh.geometry.attributes.outfit.setXYZW(n,c.shirt??0x557087,c.helmet??0x222838,c.fabric??0xb4431c,c.load??0)
    if(lod<2&&shade.count<limit){
      m.makeRotationY(Math.PI-c.heading).scale(unit.set(c.w*2.84,1,c.l*2.49)).setPosition(c.x,y+.017,c.z)
      shade.setMatrixAt(shade.count++,m)
    }
  }
  const sorted=[],casters=new Set()
  function update(cars,p){
    for(const mesh of batches)mesh.count=0
    riders?.reset()
    byKind.clear();shade.count=0
    sorted.length=0;casters.clear()
    for(const c of cars){
      const d=(c.x-p[0])**2+(c.z-p[1])**2
      if(d>216**2)continue
      c.distance=d
      if(c.y===undefined||Math.abs(c.sampleI-c.i)*step>(d>65**2?1:.22)){
        c.y=index.level(c.x,c.z);c.sampleI=c.i
      }
      sorted.push(c)
    }
    sorted.sort((a,b)=>a.distance-b.distance)
    if(hero){hero.y=index.level(hero.x,hero.z);hero.distance=0;sorted.unshift(hero)}
    // Reserve one base draw per kind and one contact pass. The other ten
    // are shared between near shadow casters and additional LODs.
    const close=(small?15:25)**2,middle=(small?44:71)**2
    for(const c of sorted){
      if(c.distance>=close||casters.size>=10)break
      casters.add(c.kind)
    }
    let extra=10-casters.size
    for(const c of sorted){
      let lod=c.distance<close&&casters.has(c.kind)?0:c.distance<middle?1:2
      const prev=byKind.get(c.kind)
      if(prev!=null&&prev!==lod){
        if(extra>0)extra--
        else lod=prev
      }
      byKind.set(c.kind,lod)
      draw(c,lod)
    }
    riders?.finish()
    shade.instanceMatrix.needsUpdate=true;shade.visible=shade.count>0
    for(const mesh of batches){
      mesh.visible=mesh.count>0
      if(!mesh.visible)continue
      mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true
      mesh.geometry.attributes.controls.needsUpdate=true
      mesh.geometry.attributes.outfit.needsUpdate=true
    }
  }
  function player(s){
    hero=s&&CARS[s.kind]?{...shape(s.kind,...s.pos,s.heading,s.colour),...s}:null
  }
  return {update,player}
}
