import {animalRenderer} from './animals-render.js'
import {streetObstacles,clear} from './streets-edge.js'
import {CARS} from './car.js'
/*city*/import {egrets,ducks,buffalo} from '../data/pokhara/life.js'
import {herd} from './pokhara/hills/index.js'
/*end*/
const TAU=Math.PI*2
const clamp=x=>Math.max(0,Math.min(1,x))
const hash=n=>{
  n=Math.imul(n^(n>>>16),0x7feb352d)
  n=Math.imul(n^(n>>>15),0x846ca68b)
  return ((n^(n>>>16))>>>0)/4294967296
}
const distance=(x,z,a,b)=>(x-a)**2+(z-b)**2
const byDistance=(a,b)=>a.d2-b.d2
const mainRoad=l=>l.k>=2||l.w>=6
// Keep small livestock beyond the pavement and the outer shoulder,
// including along the return carriageway of a divided road.
const clearance=(kind,r)=>r+(kind==='goat'||kind==='hen'?4.5:.23)
// A footpath or service lane may be closer than the centre of a much
// wider through road. Test every overlapping swept road, including its ends.
function onRoad(index,x,z,margin,except,all=false){
  if(index.onRoad)return index.onRoad(x,z,margin,all,except)
  return !!index.nearest(x,z,l=>{
    if(l===except||!mainRoad(l)&&(!all||!l.k))return false
    const u=x-l.a[0],v=z-l.a[1],t=clamp((u*l.dx+v*l.dz)/l.d2)
    return (u-t*l.dx)**2+(v-t*l.dz)**2<(l.w*.5+margin)**2
  })
}
function ground(index,x,z){
  const y=index.level(x,z)
  if(y>.12)return y
  const hit=index.nearest(x,z,mainRoad)
  if(hit&&hit.lane.k>=2&&hit.d>hit.lane.w*.5&&hit.d<hit.lane.w*.5+2.04){
    const verge=hit.d-hit.lane.w*.5
    return verge<.18||verge>.91&&verge<1.2?.17:.156
  }
  return y
}
function unobstructed(x,z,r){
  for(const [u,v,w] of streetObstacles(x,z))if(distance(x,z,u,v)<(r+w)**2)return false
  return true
}
// Same wall search and middle cable as localWires. Use the central vertex
// of the actual polyline so the bird touches the wire even on odd spans.
function crossWire(index,l){
  if(l.id%3||l.w>=8||l.w<2||l.d2<81||l.k>=3||/\bbridge\b/i.test(l.name))return
  const d=Math.sqrt(l.d2),ux=l.dx/d,uz=l.dz/d
  for(let s=Math.min(2,d/2);s<d;s+=6)if(index.wet(l.a[0]+s*ux,l.a[1]+s*uz))return
  function wall(t,sign){
    for(let r=l.w*.5-.1;r<6;r+=.2){
      const x=l.a[0]+l.dx*t+uz*sign*r,z=l.a[1]+l.dz*t-ux*sign*r
      if(!index.inside(x,z,.05))continue
      const p=[x-.2*uz*sign,z+.2*ux*sign]
      return clear(index,p,.05)?p:null
    }
  }
  const p=wall(.25,1),q=wall(.31,-1)
  if(!p||!q)return
  const n=Math.max(4,Math.min(10,Math.ceil(Math.hypot(p[0]-q[0],p[1]-q[1])/3)))
  const t=Math.floor(n/2)/n
  return [p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,5.8+.25*t-.47*4*t*(1-t)+.021]
}
const radii={cow:1.51,dog:.68,goat:.71,hen:.27,monkey:.32,pigeon:.18,egret:.24}
const pashu=(u,v)=>[3912+.8*u-.6*v,-495+.6*u+.8*v]
const sway=(u,v)=>[-1835.35+u,-989.75+v]
// Feeding grounds, in pockets between the shrines. Each grid is yawed in
// world space, jittered, thinned and checked against the live city index.
const feeding=/*city*/globalThis.POKHARA?[
  // Bindhyabasini’s court, the island temple, the ghat and the pagoda.
  [[1532,-3120],[1549,-3121],[1540,-3142]],[[-1457.5,238.5],[-1461.4,243.6]],[[-1262,184],[-1256,193]],[[-2309,957],[-2310,941]]
]:/*end*/[
  [[-240,190],[-232,195],[-254,203]],
  [[5224,-1671],[5237,-1669],[5269,-1708],[5182,-1729]],
  [[1579,3647],[1577,3659],[1584,3614],[1585,3600]],
  [pashu(-58,1),pashu(-65,4),pashu(59,23),pashu(30,41)],
  // Up on the stupa court; the birds take the height of the raised floor.
  [sway(18,6),sway(-8,-16),sway(21,9)]
]
function individual(kind,x,y,z,yaw,id){
  const seed=hash(id)*30
  return {kind,id,x,y,z,yaw,hx:x,hz:z,hy:y,scale:.84+hash(id+3)*.22,seed,
    d2:Infinity,coat:kind==='pigeon'?hash(id+6):Math.floor(hash(id+6)*(kind==='cow'?3:4)),
    phase:hash(id+7),move:0,lie:0,sit:0,gesture:0,call:0,air:0,fade:1,
    target:yaw,rest:0,homeYaw:yaw,brake:0,chase:0,quiet:0,leap:0,flight:0,perch:0,
    circles:[],radius:radii[kind]??0}
}
function flockSites(index,small){
  const birds=[],limit=small?72:212
  let site=null,next=0,clock=0
  function stream(px,pz){
    let area=null
    for(const group of feeding)if(distance(px,pz,...group[0])<128**2)area=group
    if(site!==area){site=area;next=0;birds.length=0}
    if(!site)return
    for(let i=0;i<16&&next<640&&birds.length<limit;i++){
      const n=next++,id=84073+73*n,[cx,cz]=site[n%site.length],j=Math.floor(n/site.length)
      const r=.46*Math.sqrt(j),t=j*2.39996
      const x=cx+Math.sin(t)*r+(hash(id)-.5)*.25,z=cz+Math.cos(t)*r*.84+(hash(id+1)-.5)*.25
      if(index.inside(x,z,.7)||index.wet(x,z)||!unobstructed(x,z,.42))continue
      const y=index.level(x,z)
      if(Math.abs(y-index.level(x+.22,z-.14))>.1)continue
      const b=individual('pigeon',x,y,z,TAU*hash(id+2),id)
      b.angle=hash(id+5)*TAU;b.span=0;b.turn=hash(id+4)<.5?1:-1
      b.dx=b.dz=0
      b.dry=!index.wet(x+.32,z)&&!index.wet(x-.32,z)&&!index.wet(x,z+.32)&&!index.wet(x,z-.32)
      b.duration=4.3+hash(id+8)*3.1;b.height=3.2+hash(id+9)*5
      birds.push(b)
    }
  }
  // Test the swept circle once. Twelve chord midpoints, each with clearance
  // for its whole arc. Keep small hops in tight alleys rather than crossing walls.
  function path(b){
    for(let r=3.8;r>.29;r*=.52){
      let clear=true
      for(let j=0;j<12;j++){
        const a=b.angle+(j+.5)*TAU/12
        const x=b.hx+r*(Math.sin(a)-Math.sin(b.angle)),z=b.hz+r*(Math.cos(a)-Math.cos(b.angle))
        if(index.inside(x,z,.19+.263*r)||index.raised(x,z)>b.hy+.25){
          clear=false;break
        }
      }
      if(clear){b.span=r;return}
    }
    b.span=.19
  }
  function step(px,pz,dt,time,fast,noise,events,eye){
    clock-=dt
    let plans=0
    for(const b of birds){
      const near=distance(px,pz,b.hx,b.hz)
      b.d2=eye?distance(eye.x,eye.z,b.x,b.z)+(eye.y-b.y)**2:distance(px,pz,b.x,b.z)
      let scare=b.startled||near<(fast?68:11)
      if(!scare&&noise&&near<4000){
        for(let i=0;i<noise.length;i++){
          const car=noise[i]
          if(car.speed>2&&distance(car.x,car.z,b.hx,b.hz)<36){scare=true;break}
        }
      }
      if(!b.flight&&scare&&b.quiet<=0){
        if(!b.span){
          if(plans++>=4)continue
          path(b)
        }
        b.startled=false;b.flight=.0001;b.dx=b.x-b.hx;b.dz=b.z-b.hz
        if(clock<=0&&near<676){events.push(['flutter',b.x,b.z]);clock=.71}
      }
      if(b.flight){
        b.flight+=dt/b.duration
        if(b.flight>=1){b.flight=0;b.quiet=.5+hash(b.id)*1.6}
        const u=b.flight,arc=Math.sin(Math.PI*u),a=b.angle+TAU*u*b.turn
        b.air=clamp(arc*6)
        const takeoff=1-clamp(u*6)
        b.x=b.hx+b.span*(Math.sin(a)-Math.sin(b.angle))+b.dx*takeoff
        b.z=b.hz+b.span*(Math.cos(a)-Math.cos(b.angle))+b.dz*takeoff
        b.y=b.hy+arc*b.height+arc*.12*Math.sin(time*5+b.seed)
        b.yaw=a+b.turn*Math.PI/2
        b.gesture=0
      }else{
        b.quiet-=dt
        const t=time+b.seed
        b.gesture=clamp(Math.sin(t*4.2)*2-.75)*clamp(.67+Math.sin(t*1.4))
        const away=near<28?Math.atan2(b.hx-px,b.hz-pz):b.angle+.34*Math.sin(t*.91)
        const k=Math.min(1,dt*4)
        b.yaw+=k*Math.atan2(Math.sin(away-b.yaw),Math.cos(away-b.yaw))
        const walk=near<28?.28:.063*Math.sin(t*1.3)
        const x=b.hx+Math.sin(b.yaw)*walk,z=b.hz+Math.cos(b.yaw)*walk
        if(b.dry){b.x+=(x-b.x)*k;b.z+=(z-b.z)*k}
      }
    }
  }
  return {birds,stream,step}
}

export function createHabitat(index,small){
  const detail=!small&&(globalThis.galliLevel??2)===2
  const habitats=(index.places??[]).filter(p=>p.animals)
  const actors=[],cells=new Map(),candidates=[],events=[],flock=flockSites(index,small)
  const max=small?12:28,range=small?57:83
  let refresh=0,time=0,lastX=Infinity,lastZ=Infinity,lastYaw=0,prevX=0,prevZ=0,edge=range
  const valid=(x,z,r)=>!index.inside(x,z,r)&&!index.wet(x,z)&&unobstructed(x,z,r)
  function add(list,kind,x,z,yaw,id,perch=0){
    if(!perch&&!valid(x,z,radii[kind]))return
    const land=kind==='cow'||kind==='dog'||kind==='goat'||kind==='hen'
    if(land&&onRoad(index,x,z,clearance(kind,radii[kind])))return
    if(kind==='duck'&&onRoad(index,x,z,7.8))return // 3 m swimming circle
    const y=perch||(land?ground(index,x,z):index.level(x,z))
    if(!perch&&land&&y>.18)return
    const a=individual(kind,x,y,z,yaw,id)
    a.perch=perch
    if(land){
      a.cross=a.escape=null;a.pressure=0;a.tryAfter=time+24+hash(id+28)*83
      a.quietLane=kind==='cow'&&hash(id+13)<=.09
      if(kind==='cow'&&!a.quietLane&&onRoad(index,x,z,.8,null,true))return
      for(let j=0;j<(kind==='cow'?3:1);j++)a.circles.push([x,z,kind==='cow'?.43:kind==='hen'?.17:.315])
    }
    list.push(a)
    return a
  }
  function block(i,j){
    const key=i*65536+j
    if(cells.has(key))return cells.get(key)
    const list=[],id=Math.imul(key,673),x=(i+.16+.68*hash(id+1))*32,z=(j+.16+.68*hash(id+2))*32
    cells.set(key,list)
    const roof=index.roof(x,z)
    if(roof>3&&hash(id+5)<.57)add(list,'crow',x,z,hash(id+7)*TAU,id+11,roof+.04)
    const hit=index.nearest(x,z)
    if(!hit)return list
    const {lane:l,t}=hit,d=Math.sqrt(l.d2),ux=l.dx/d,uz=l.dz/d
    const turn=Math.atan2(ux,uz)+(hash(id+8)<.5?0:Math.PI)
    const cable=crossWire(index,l)
    if(cable)add(list,'crow',cable[0],cable[1],turn,id+99,cable[2])
    const outer=/*city*/globalThis.POKHARA?distance(x,z,1500,-900)>2300**2:/*end*/distance(x,z,950,700)>3200**2
    const chance=hash(id+9)
    const kind=outer&&chance<.24?(chance<.13?'goat':'hen'):chance>.72&&l.w>=3.6?'cow':'dog'
    const side=hash(id+10)<.5?1:-1
    const verge=mainRoad(l)||kind==='cow'&&hash(id+13)>.09
    const count=kind==='hen'?3:1
    for(let n=0;n<count;n++){
      const u=t*d+n*1.68
      for(let j=0;j<(verge?4:1);j++){
        const v=side*(j%2?-1:1)*(l.w*.5+(verge?radii[kind]+.39+(j>=2?.86:0):-.37-(n%2)*.59))
        const x=l.a[0]+ux*u+uz*v,z=l.a[1]+uz*u-ux*v
        if(!habitats.some(p=>p.bare?.(x,z))&&add(list,kind,x,z,turn,id+n*24))break
      }
    }
    return list
  }
  function cross(a){
    const hit=index.nearest(a.x,a.z,mainRoad)
    // Right on the middle line there is no way across to take.
    if(!hit||!hit.d||hit.d>hit.lane.w*.5+2.35)return
    const {lane:l,t}=hit
    // Never cut through a divider, a trunk road or a junction. Both
    // verges and the whole route must be clear before leaving the kerb.
    if(l.way||l.k===3||l.w>8||t<.12||t>.88)return
    const dx=l.a[0]+l.dx*t-a.x,dz=l.a[1]+l.dz*t-a.z
    const dist=hit.d+l.w*.5+a.radius+.5,ux=dx/hit.d,uz=dz/hit.d
    const x=a.x+ux*dist,z=a.z+uz*dist
    if(onRoad(index,x,z,a.radius+.23))return
    const steps=Math.ceil(dist/.35)
    for(let j=1;j<=steps;j++){
      const u=a.x+ux*dist*j/steps,v=a.z+uz*dist*j/steps
      if(!valid(u,v,a.radius+.06)||index.level(u,v)>.18||onRoad(index,u,v,a.radius,l))return
      for(const b of actors)if(b!==a&&distance(b.x,b.z,u,v)<1)return
    }
    a.cross={x,z,yaw:Math.atan2(ux,uz),left:dist}
  }
  // Seek the nearest open shoulder. If the wall comes right up to the road,
  // try a diagonal exit, then take the best partial step away from the horn.
  function yieldWay(a,px,pz){
    a.alert=time+6
    if(a.cross||a.escape)return
    const hit=index.nearest(a.x,a.z,l=>l.k>0)
    const away=Math.atan2(a.x-px,a.z-pz)
    let yaw=away,offset=0,edge=0
    if(hit&&hit.d<hit.lane.w*.5+2.4){
      const {lane:l}=hit,d=Math.sqrt(l.d2)
      const side=((a.x-l.a[0])*l.dz-(a.z-l.a[1])*l.dx)/d
      const sign=Math.sign(side)||1
      yaw=Math.atan2(sign*l.dz,-sign*l.dx)
      offset=Math.abs(side);edge=l.w*.5+a.radius+.3
    }
    let best=-Infinity
    for(const turn of [0,.56,-.56,1.18,-1.18,Math.PI,Math.PI-.68,Math.PI+.68]){
      const angle=yaw+turn,ux=Math.sin(angle),uz=Math.cos(angle)
      const c=Math.cos(turn),goal=Math.min(4.8,Math.max(1.35,(edge-Math.sign(c)*offset)/Math.abs(c)))
      for(let s=.18;s<=goal+.17;s+=.18){
        const x=a.x+s*ux,z=a.z+s*uz
        if(!valid(x,z,a.radius+.02)||index.level(x,z)>.18||onRoad(index,x,z,clearance(a.kind,a.radius)))break
        if(distance(x,z,px,pz)<Math.min(4,distance(a.x,a.z,px,pz))-.05)break
        let free=true
        for(const b of actors)if(a!==b&&b.circles.length&&distance(x,z,b.escape?.x??b.x,b.escape?.z??b.z)<(.55*(a.radius+b.radius))**2){free=false;break}
        if(!free)break
        const clear=Math.abs(offset+s*c)-edge
        const score=clear+.22*s*Math.cos(angle-away)
        if(score>best){best=score;a.escape={x,z,yaw:angle,left:s}}
        if(s>=goal&&clear>=0)return
      }
    }
  }
  function shoo(x,z,heading){
    const dx=Math.sin(heading),dz=-Math.cos(heading)
    for(const list of [actors,flock.birds])for(const a of list){
      const u=a.x-x,v=a.z-z,d=u*u+v*v
      if(d>36&&(d>324||u*dx+v*dz<0))continue
      if(a.circles.length)yieldWay(a,x,z)
      else if(a.kind==='pigeon'&&!a.flight){a.startled=true;a.quiet=0}
      else if(a.kind==='monkey'){a.leap=.61;a.target=Math.atan2(u,v);a.quiet=5}
    }
  }
  const fixed=[]
/*city*/  if(globalThis.POKHARA){
    for(const [x,z,yaw] of egrets)add(fixed,'egret',x,z,yaw,54000+fixed.length)
    for(const [x,z] of ducks)add(fixed,'duck',x,z,0,55000+fixed.length,.03)
    // Coat 3 is the water buffalo.
    for(const [x,z,yaw] of buffalo){const a=add(fixed,'cow',x,z,yaw,56000+fixed.length);if(a){a.coat=3;a.scale*=1.06}}
    for(const [kind,x,z,yaw] of herd)add(fixed,kind,x,z,yaw,58000+fixed.length) // the hill villages
    // Kali, black with one white sock, looks at the view from the pagoda.
    const kali=add(fixed,'dog',-2303.6,946.8,-1.2,57000,Math.max(.002,index.level(-2303.6,946.8)))
    if(kali)kali.coat=1
  }else{
/*end*/  // The raised stair treads and the ledge at the Swayambhu lookout.
  for(const [u,v] of [[17,3],[18,-2],[-4,16],[4,16],[26,10],[36.3,8.6],[43,9.8],[56,12],[78,15.6],[105,19],[143,44],[204,59]])
    add(fixed,'monkey',...sway(u,v),2.4,50000+fixed.length)
  for(const u of [-2,5,10])add(fixed,'monkey',...sway(u,39),Math.PI,51000+fixed.length,78.27).rail=Math.PI/2
  for(const [u,v] of [[-52,-3],[-48,2],[33,6],[34,11],[58,17],[60,5],[57,-11],[71,27],[83,24],[60,31]])
    add(fixed,'monkey',...pashu(u,v),-1.2,52000+fixed.length)
  for(const v of [14.7,.84,-19.95,-33.81]){
    // South-west lip of each shrine cornice, above the recessed wall.
    add(fixed,'monkey',...pashu(64.35+.199*v-2.08,v+.4),-2,53000+fixed.length,1.76+3.16).rail=.196-Math.atan2(.6,.8)
  }
  if(detail){
    // Bagmati bridge, south parapet. Follow the arch between its piers.
    const a=add(fixed,'monkey',...pashu(45.85,26.72-.046*8.85+1.93),-.6,54000,3.89)
    a.rail=Math.atan2(.8276,.5632)
  }
  for(const [u,v] of [[35,-36],[36,-20],[36,4],[37,15],[55,13],[56,19],[58,43],[41,68],[43,76]])
    add(fixed,'egret',...pashu(u,v),u<50?.98:-2.22,54000+fixed.length)
  for(let i=0;i<8;i++)add(fixed,'duck',585+Math.sin(i*13)*9,-168+Math.cos(i*5)*5,0,55000+i,.099-.107)
/*city*/  }
  for(const place of habitats)for(const [kind,x,z,perch] of place.animals){
    const seed=57000+fixed.length
    add(fixed,kind,x,z,hash(seed)*TAU,seed,perch)
  }
/*end*/  // Drift with the observer's sky instead of snapping the thermal to a tile.
  const kites=Array.from({length:/*city*/globalThis.POKHARA?small?2:5:/*end*/small?1:3},(_,j)=>{
    const a=individual('kite',0,/*city*/globalThis.POKHARA?46+j*19:/*end*/104+j*8,0,0,63001+j)
/*city*/    if(globalThis.POKHARA)a.scale=1.25+.16*j
/*end*/
    a.perch=a.y;return a
  })
  function stream(x,z,occupied){
    if(distance(x,z,lastX,lastZ)<36)return
    const first=distance(x,z,lastX,lastZ)>range**2
    lastX=x;lastZ=z
    candidates.length=0
    if(cells.size>196)for(const key of cells.keys()){
      const i=Math.round(key/65536),j=key-i*65536
      if(distance(x,z,i*32+16,j*32+16)>150**2)cells.delete(key)
    }
    function take(a){
      a.d2=distance(x,z,a.hx,a.hz)
      if(first)a.fade=1
      else if(!actors.includes(a))a.fade=0
      if(a.circles.length&&(first||!a.fade)&&occupied?.(a.x,a.z,a.radius))return
      if(a.d2<range**2)candidates.push(a)
    }
    for(const a of fixed)take(a)
    for(let i=Math.floor(x/32)-3;i<=Math.floor(x/32)+3;i++){
      for(let j=Math.floor(z/32)-3;j<=Math.floor(z/32)+3;j++){
        if(distance(x,z,32*i+16,32*j+16)>(range+38)**2)continue
        for(const a of block(i,j))take(a)
      }
    }
    candidates.sort(byDistance)
    actors.length=0
    for(const a of kites)actors.push(a)
    for(const a of candidates){
      if(actors.length===max)break
      let free=true
      for(const other of actors)if(Math.abs(a.y-other.y)<.75&&distance(a.x,a.z,other.x,other.z)<(.52*(a.radius+other.radius))**2){free=false;break}
      if(free)actors.push(a)
    }
    edge=actors.length===max?Math.sqrt(actors[max-1].d2):range
  }
  const heard={t:-1e9,x:0,z:0},chance=(a,b)=>{const v=Math.sin(a*12.9898+b*78.233)*43758.5453;return v-Math.floor(v)}
  function update(p,camera,dt,{hour=12,rain=0,night=0,ride,speed=0,noise,occupied,panorama=0}={}){
    const x=p[0],z=p[1],dark=night>.45||hour<6||hour>=19,fast=ride&&ride.type!=='air'&&Math.abs(speed)>5
    time+=dt;refresh-=dt
    if(refresh<=0||distance(x,z,lastX,lastZ)>144){stream(x,z,occupied);refresh=.2}
    flock.stream(x,z)
    flock.step(x,z,dt,time,fast,noise,events,camera?.position)
    if(distance(x,z,prevX,prevZ)>.00001)lastYaw=Math.atan2(x-prevX,z-prevZ)
    prevX=x;prevZ=z
    const k=1-Math.exp(-dt*5)
    const driving=ride&&ride.type!=='air',body=driving&&CARS[ride.kind]
    const fx=Math.sin(ride?.heading??0),fz=-Math.cos(ride?.heading??0)
    for(const a of actors){
      const t=time+a.seed,kind=a.kind
      const near=distance(x,z,a.x,a.z)
      a.d2=camera?.position?distance(camera.position.x,camera.position.z,a.x,a.z):near
      if(kind!=='kite')a.fade+=(clamp((edge+3-Math.sqrt(near))/12)-a.fade)*k
      if(kind==='kite'||kind==='duck'){
        if(kind==='kite'){
          const j=a.id-63001,snap=distance(x,z,a.hx,a.hz)>135**2||!a.rest
          if(!j)a.hy+=(a.perch-37*panorama-a.hy)*(snap?1:dt*.62)
          const follow=snap?1:dt*.25
          a.hx+=(x+j*17-a.hx)*follow;a.hz+=(z-j*21-a.hz)*follow;a.rest=1
        }
        const angle=t*(kind==='kite'?.18:.133),r=kind==='kite'?31:3
        a.x=a.hx+r*Math.sin(angle);a.z=a.hz+r*Math.cos(angle);a.yaw=angle+Math.PI/2
        a.y=a.hy+Math.sin(t*.7)*(kind==='kite'?2:.008)
        if(kind==='duck'&&near<2500)globalThis.galliWater?.stir(a.x,a.z,{radius:.24,power:.17,vx:.4*Math.cos(angle),vz:-.4*Math.sin(angle)})
        continue
      }
      if(kind==='crow'||kind==='egret'){
        a.yaw=a.homeYaw+.28*Math.sin(t*.58)
        a.gesture=kind==='crow'?clamp(Math.sin(t*1.86)*6-5)*.46:0
        continue
      }
      const cow=kind==='cow',dog=kind==='dog',monkey=kind==='monkey',hen=kind==='hen'
      a.call=Math.max(0,a.call-dt*3);a.quiet-=dt;a.chase-=dt;a.brake-=dt
      const cycle=t/(cow?27:monkey?8:16),u=cycle-Math.floor(cycle)
      let pace=0,lie=0,sit=0,gesture=0
      if(cow){
        if(u<.177)pace=.62
        else if(u>.52&&a.seed<14)lie=1
        if(near<225&&a.quiet<=0){events.push(['moo',a.x,a.z]);a.quiet=24+a.seed;a.call=1}
      }else if(dog){
        if(a.quiet<=0&&near<60**2&&noise){
          for(let j=0;j<noise.length;j++){
            const c=noise[j]
            if(c.speed>5&&distance(c.x,c.z,a.x,a.z)<49){
              a.quiet=8;a.call=1;events.push(['bark',a.x,a.z]);break
            }
          }
        }
        // Street dogs also bark for no reason one can see, more at night, and one sets off the next.
        const beat=Math.floor(time*2)
        if(beat!==a.beat){
          a.beat=beat
          const answers=time-heard.t<5&&time>heard.t&&distance(a.x,a.z,heard.x,heard.z)<60**2
          if(a.quiet<=0&&near<45**2&&chance(beat,a.x+a.z)<(answers?.045:dark?.022:.009)){
            a.quiet=4+a.seed%5;a.call=1;events.push(['bark',a.x,a.z])
            heard.t=time;heard.x=a.x;heard.z=a.z
          }
        }
        if(fast&&near<81&&a.quiet<=0){
          a.chase=2.7;a.quiet=8;a.call=1
          events.push(['bark',a.x,a.z])
        }
        if(a.chase>0){
          const side=Math.sign((a.x-x)*Math.cos(lastYaw)-(a.z-z)*Math.sin(lastYaw))||1
          a.target=Math.atan2(x+Math.sin(lastYaw)*3+side*1.7*Math.cos(lastYaw)-a.x,
            z+Math.cos(lastYaw)*3-side*1.7*Math.sin(lastYaw)-a.z)
          pace=4.25
        }else if(u<(dark?.65:.245))pace=1.62
        else if(u<(dark?.94:.54)||rain>.5){sit=1;gesture=clamp(Math.sin(t*1.28)*3-1.8)}
        else lie=1
      }else if(monkey){
        if(detail){
          // The lookout has three rails at .52, .84 and 1.27 m. Stay
          // against the inside face as the hands pull the body up.
          const rail=a.rail>0&&a.perch
          const climb=rail&&a.leap<=0?clamp((u-.26)*9)*clamp((.81-u)*8):0
          a.climb=(a.climb||0)+(climb-(a.climb||0))*k
          if(a.climb>.04)a.target=a.rail-Math.PI/2
          if(near<10&&a.quiet<=0)a.snack=3.8
          a.snack=Math.max(0,(a.snack||0)-dt)
          a.food=clamp(a.snack*2)*clamp((3.8-a.snack)*7)
        }
        if(near<10&&a.quiet<=0){
          a.quiet=5;a.leap=.61;a.target=Math.atan2(a.x-x,a.z-z)
          events.push(['screech',a.x,a.z])
        }
        if(a.leap>0||u<.115||a.snack>2.2)pace=a.leap>0?3.58:1.45
        else gesture=clamp(Math.sin(t*.95)*2)
      }else{
        if(u<.36)pace=hen?.37:.84
        else gesture=hen?clamp(Math.sin(t*5.)*3-1):0
      }
      let hurry=false
      if(a.circles.length){
        const dx=a.x-x,dz=a.z-z
        const touching=driving&&Math.abs(dx*fx+dz*fz)<(body?body.length*.5:1)+a.radius+.25
          &&Math.abs(dx*fz-dz*fx)<(body?body.width*.5:.34)+a.radius+.2
        a.pressure=touching?a.pressure+dt:0
        if(a.pressure>1){yieldWay(a,x,z);a.pressure=0}
      }
      if(a.circles.length&&!cow&&!a.escape){
        let gap=driving?near:Infinity,tx=x,tz=z
        if(noise)for(let j=0;j<noise.length;j++){
          const c=noise[j],d=distance(a.x,a.z,c.x,c.z)
          if(d<gap){gap=d;tx=c.x;tz=c.z}
        }
        if(!a.cross&&time>a.tryAfter&&pace>0&&a.lie+a.sit<.01&&a.brake<=0){
          a.tryAfter=time+60+hash(a.id+Math.floor(time))*90
          if(dog&&near<26**2&&gap>50**2)cross(a)
        }
        if(a.cross){
          // Once committed there is no idle, turn, chase or rest transition
          // before reaching the opposite verge, even if the clock changes.
          a.target=a.cross.yaw
          pace=gap<26**2?6.6:hen?3.3:4.25
          a.brake=a.chase=lie=sit=gesture=0
        }else if(gap<4.5**2){
          hurry=true;lie=sit=gesture=0
          const road=index.nearest(a.x,a.z,mainRoad)
          if(road&&road.d<road.lane.w*.5+2.5){
            const {lane:l,t}=road
            a.target=Math.atan2(a.x-l.a[0]-t*l.dx,a.z-l.a[1]-t*l.dz)
          }else a.target=Math.atan2(a.x-tx,a.z-tz)
          pace=hen?2.4:4.3
        }
      }
      if(a.escape){
        hurry=true
        a.target=a.escape.yaw
        pace=cow?1.8:hen?2.7:4.6
        a.brake=a.chase=lie=sit=gesture=0
      }else if(a.alert>time)lie=sit=gesture=0
      if(a.rest===0){a.lie=lie;a.sit=sit;a.rest=1}
      a.lie+=(lie-a.lie)*k;a.sit+=(sit-a.sit)*k;a.gesture+=(gesture-a.gesture)*k
      if(a.brake>0)pace=0
      // Re-align to a curving street every few strides, without forcing
      // the animal back to a centreline through parked street furniture.
      if(!hurry&&!a.cross&&dog&&pace&&a.chase<=0&&a.brake<=0&&Math.floor(t*2)!==Math.floor((t-dt)*2)){
        const hit=index.nearest(a.x,a.z)
        if(hit&&hit.d<hit.lane.w*.5+1){
          const yaw=Math.atan2(hit.lane.dx,hit.lane.dz)
          a.target=yaw+(Math.cos(yaw-a.target)<0?Math.PI:0)
        }
      }
      if(!hurry&&!a.cross&&a.chase<=0&&distance(a.x,a.z,a.hx,a.hz)>(monkey?4:dog?14:7)**2)
        a.target=Math.atan2(a.hx-a.x,a.hz-a.z)
      if(a.perch&&monkey&&pace){
        a.target=a.rail+(Math.cos(a.target-a.rail)>0?0:Math.PI)
      }
      const delta=Math.atan2(Math.sin(a.target-a.yaw),Math.cos(a.target-a.yaw))
      a.yaw+=Math.sign(delta)*Math.min(Math.abs(delta),dt*(cow?(hurry?3.5:1.05):monkey||hurry||a.cross?12:4.2))
      pace*=clamp(1-a.lie-a.sit)*clamp(2-Math.abs(delta))
      if(a.perch&&Math.abs(delta)>12*dt)pace=0
      a.move+=(clamp(pace/(cow?.52:dog?1:.4))-a.move)*k
      const route=a.cross||a.escape
      const step=route?Math.min(route.left,dt*pace):pace*dt
      if(step>0){
        const direction=route?route.yaw:a.yaw
        const nx=a.x+Math.sin(direction)*step,nz=a.z+Math.cos(direction)*step
        const y=a.perch||(monkey?index.level(nx,nz):ground(index,nx,nz))
        let ok=a.perch?distance(nx,nz,a.hx,a.hz)<(a.rail>0?4:2.65):valid(nx,nz,a.radius)&&Math.abs(y-a.hy)<(monkey?.48:.18)
        if(!monkey&&!a.cross&&onRoad(index,nx,nz,clearance(kind,a.radius)))ok=false
        if(cow&&!a.quietLane&&!a.escape&&onRoad(index,nx,nz,.8,null,true))ok=false
        if(ok&&a.circles.length&&occupied?.(nx,nz,a.radius))ok=false
        if(ok&&!route)for(const b of actors){
          if(a!==b&&Math.abs(y-b.y)<.7&&distance(nx,nz,b.x,b.z)<(.51*(a.radius+b.radius))**2){ok=false;break}
        }
        if(ok){
          a.x=nx;a.z=nz;a.hy=y
          if(route&&(route.left-=step)<.0001){
            a.hx=a.x=route.x;a.hz=a.z=route.z
            a.cross=a.escape=null;a.target=a.homeYaw;a.brake=.7
          }
          a.phase=(a.phase+step/(a.scale*(cow?1.38:dog?.89:hen?.24:monkey?.77:.758)))%1
        }else{
          a.escape=null;a.brake=cow?1.9:.44;a.chase=0
          a.target=a.yaw+Math.PI+.26*Math.sin(t)
        }
      }
      a.leap=Math.max(0,a.leap-dt)
      a.y=a.hy+Math.sin(Math.PI*a.leap/.61)*.87
      if(a.climb){
        const s=Math.sin(a.rail),c=Math.cos(a.rail),along=(a.x-a.hx)*s+(a.z-a.hz)*c
        const side=.21*Math.sin(a.climb*Math.PI*.58)
        a.y-=.75*a.climb+(a.perch<4?.0138*along*along:0)
        a.x=a.hx+along*s+side*c
        a.z=a.hz+along*c-side*s
        a.gesture=Math.max(a.gesture,Math.sin(a.climb*Math.PI))
      }
      for(let j=0;j<a.circles.length;j++){
        const c=a.circles[j],offset=cow?(j-1)*.69*a.scale:0
        c[0]=a.x+offset*Math.sin(a.yaw);c[1]=a.z+offset*Math.cos(a.yaw)
      }
    }
    if(events.length>48)events.splice(0,events.length-48)
  }
  function near(x,z,out=[]){
    for(const a of actors)if(a.circles.length&&distance(a.x,a.z,x,z)<12){
      for(const c of a.circles)if(distance(c[0],c[1],x,z)<(c[2]+1.1)**2)out.push(c)
    }
    return out
  }
  // A goat that has run away (src/talk): put where there is room for it, or null; `gone` leaves again.
  let strays=0
  function guest(x,z,yaw,gone){
    if(gone)fixed.splice(fixed.indexOf(gone)>>>0,1)
    const a=gone?null:add(fixed,'goat',x,z,yaw,70000+strays++)??null
    lastX+=40
    return a
  }
  return {actors,birds:flock.birds,update,near,shoo,guest,events:()=>events.splice(0)}
}

export function createAnimals(scene,models,lit,index,small){
  const habitat=createHabitat(index,small),draw=animalRenderer(scene,models,lit,small)
  let time=0
  // Guests belong to someone else, who moves them (the dog pack of src/events); they are only drawn here.
  const guests=[],all=[]
  return {goat:habitat.guest,guest(kind,x,z,id){const a=individual(kind,x,index.level(x,z),z,0,id);guests.push(a);return a},leave(a){const i=guests.indexOf(a);if(i>=0)guests.splice(i,1)},
    actors:habitat.actors,near:habitat.near,shoo:habitat.shoo,events:habitat.events,update(p,camera,dt,conditions){
    habitat.update(p,camera,dt,conditions)
    time+=dt
    if(guests.length){all.length=0;for(const a of habitat.actors)all.push(a);for(const a of guests)all.push(a)}
    draw(guests.length?all:habitat.actors,habitat.birds,time)
  }}
}
