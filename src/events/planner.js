// Which small event happens where and when. No drawing and no game objects: `ground` answers
// questions about the map, so Node can run years of it (scripts/events-check.mjs).
//   ground.free(x,z,r)   no wall, water or fixed thing within r
//   ground.lanes(x,z,R,bare)  [{x,z,dx,dz,w,k,name,left,right}] street spots within R: direction, width,
//                        kind and free metres to either side of the middle;
//                        bare ones are measured later, by ground.wide(spot)
//   ground.path(spot,L)  points one metre apart along the streets from there, or null
export const KINDS={
  // hours: when it can happen. room: free metres it needs beside the middle of the street.
  // half: half length and half width of what is solid or crowded, tail: metres more behind it. block: it narrows the street.
  wedding:{hours:[[10,17]],k:[1,2],room:2.2,half:[9,1.3],walks:150,life:260,once:900},
  band:{hours:[[8,11],[14,18]],k:[1,2],room:2.2,half:[9,1.3],walks:150,life:260,once:900},
  cricket:{hours:[[7,9.5],[15,18.2]],k:[0,1],room:2.3,half:[11,1.6],life:300,once:420,dry:true},
  powercut:{hours:[[18.2,23]],k:[0,1,2],room:1,half:[2,1],life:240,once:1300,area:210},
  tanker:{hours:[[6,11],[14,18]],k:[1,2],room:3.1,half:[4.6,1.5],tail:6,side:true,block:true,life:300,once:700},
  pushbus:{hours:[[7,20]],k:[2,3],room:3.6,half:[4.4,1.3],side:true,walks:45,block:true,life:150,once:800},
  dogs:{hours:[[21,24],[0,4.5]],k:[0,1],room:1.6,half:[3,1.2],walks:110,life:200,once:500},
  puja:{hours:[[5,8.5]],k:[0,1],room:1.7,half:[1.6,.8],side:true,life:300,once:400},
  school:{hours:[[15.5,16.6]],k:[1,2],room:2.2,half:[7,1.4],walks:110,life:200,once:1200},
  shower:{hours:[[11,19]],k:[0,1,2],room:1.2,half:[3,1.1],life:170,once:2600,area:150,dry:true,season:true},
  bricks:{hours:[[6.5,17]],k:[1,2],room:3.1,half:[4.8,1.6],tail:4,side:true,block:true,life:300,once:800}
}
export const NAMES=Object.keys(KINDS)
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const reach=e=>{const k=KINDS[e.kind];return Math.hypot(k.half[0]+(k.tail??0),k.half[1])}
export const inHours=(kind,hour)=>KINDS[kind].hours.some(([a,b])=>hour>=a&&hour<b)
// Every place of the footprint must be free, and beside it enough street for a car (blocking
// kinds) or for people (the rest).
export function fits(kind,s,ground){
  const {half:[l,w],tail=0,room,side,block}=KINDS[kind],long=2*l+tail
  if(!KINDS[kind].k.includes(s.k))return null
  if(s.left==null)ground.wide(s)
  if(Math.min(s.left,s.right)<(side?1.2:room*.6)||s.left+s.right<room*2)return null
  // What stands at the side keeps close to the left kerb, where one stops in Nepal.
  const off=side?-(s.left-w-.35):0
  const x=s.x-s.dz*off,z=s.z+s.dx*off
  // offset points: +v is to the right of the direction (dx,dz)
  for(let u=-l-tail;u<=l+.01;u+=long/Math.ceil(long/.8))for(let v=-w;v<=w+.01;v+=2*w/Math.ceil(2*w/.8))
    if(!ground.free(x+s.dx*u-s.dz*v,z+s.dz*u+s.dx*v,.42))return null
  const pass=s.right-(off+w)
  if(block&&pass<2.5||!block&&side&&pass<1.1)return null
  return {x,z,pass}
}
export function planner({ground,random=Math.random,most=2,quiet=false}){
  const active=[],last={},out={begun:[],ended:[]};let clock=0,next=quiet?1e9:14,serial=1
  // Where a festival, a job or the player is, nothing else begins.
  const taken=(e,zones)=>active.some(o=>gap(o,e)<reach(o)+reach(e)+(KINDS[e.kind].walks||KINDS[o.kind].walks?34:14))||
    zones.some(q=>gap(q,e)<q.r+reach(e)+6)
  function wanted(c){
    return NAMES.filter(kind=>{
      const k=KINDS[kind]
      if(!inHours(kind,c.hour)||clock-(last[kind]??-1e9)<k.once||active.some(e=>e.kind===kind))return false
      if(k.dry&&c.rain>.12||k.season&&!(c.month>=4&&c.month<=9))return false
      // During a job nothing that narrows the street or changes the weather.
      if(c.job&&(k.block||k.walks||k.area))return false
      return !(k.area&&active.some(e=>KINDS[e.kind].area))
    })
  }
  function begin(kind,s,c){
    const at=fits(kind,s,ground);if(!at)return null
    const k=KINDS[kind],e={id:serial,kind,x:at.x,z:at.z,dx:s.dx,dz:s.dz,w:s.w,k:s.k,left:s.left,right:s.right,name:s.name,pass:at.pass,seed:Math.floor(random()*1e6),t:0,life:k.life,path:null,over:false}
    if(k.walks){
      e.path=ground.path({...s,x:at.x,z:at.z},k.walks)
      if(!e.path||e.path.length<k.walks*.5)return null
    }
    if(taken(e,c.zones))return null
    serial++;last[kind]=clock;active.push(e)
    return e
  }
  return {
    active,
    get clock(){return clock},
    // c: {pos, hour, rain, month, job:null|{at:[x,z]|null}, zones:[{x,z,r}], seen(x,z)}
    step(dt,c){
      clock+=dt
      out.begun.length=out.ended.length=0
      for(let i=active.length-1;i>=0;i--){
        const e=active[i],d=Math.hypot(e.x-c.pos[0],e.z-c.pos[1]);e.t+=dt
        const far=d>(KINDS[e.kind].area?420:190)
        // Nothing stands in the way of a job that has just begun.
        const inWay=c.job?.at&&KINDS[e.kind].block&&Math.hypot(e.x-c.job.at[0],e.z-c.job.at[1])<34
        if(e.t>=e.life||inWay||c.zones.some(q=>gap(q,e)<q.r))e.over=true
        // It winds down for some seconds first, or goes at once when nobody is near.
        if(e.over)e.gone=(e.gone??0)+dt
        if(far||e.gone>WIND){active.splice(i,1);out.ended.push(e)}
      }
      if(clock<next||active.length>=most||c.busy)return out
      next=clock+2
      const kinds=wanted(c);if(!kinds.length)return out
      const kind=kinds[Math.floor(random()*kinds.length)],spots=ground.lanes(c.pos[0],c.pos[1],KINDS[kind].area?40:92,true)
      for(let n=0;n<3&&spots.length;n++){
        const s=spots.splice(Math.floor(random()*spots.length),1)[0],d=Math.hypot(s.x-c.pos[0],s.z-c.pos[1])
        if(!KINDS[kind].area&&(d<34||d<70&&c.seen(s.x,s.z))||c.job?.at&&Math.hypot(s.x-c.job.at[0],s.z-c.job.at[1])<46)continue
        const e=begin(kind,s,c)
        if(e){out.begun.push(e);next=clock+45+random()*70;break}
      }
      return out
    },
    // For the owner and for checks: this one now, at the best spot near the player.
    force(kind,c){
      if(!KINDS[kind])return null
      const old=active.filter(e=>e.kind===kind||KINDS[kind].area&&KINDS[e.kind].area)
      for(const e of old)e.over=true,e.gone=WIND
      const spots=ground.lanes(c.pos[0],c.pos[1],95,true).sort((a,b)=>Math.abs(Math.hypot(a.x-c.pos[0],a.z-c.pos[1])-20)-Math.abs(Math.hypot(b.x-c.pos[0],b.z-c.pos[1])-20))
      for(const s of spots){if(Math.hypot(s.x-c.pos[0],s.z-c.pos[1])<(KINDS[kind].area?0:9))continue;const e=begin(kind,s,c);if(e)return e}
      return null
    },
    clear(){for(const e of active){e.over=true;e.gone=WIND}}
  }
}
export const WIND=16
// The map as the planner sees it.
export function mapGround({index,nodes,edges,blocked=()=>false}){
  const free=(x,z,r)=>!index.inside(x,z,r)&&!index.wet(x,z)&&!blocked(x,z,r)
  const wall=(x,z,nx,nz,most=6)=>{let r=.3;while(r<most&&!index.inside(x+nx*r,z+nz*r,.12)&&!index.wet(x+nx*r,z+nz*r))r+=.3;return r-.3}
  function spotAt(l,t){
    const len=Math.sqrt(l.d2);let dx=l.dx/len,dz=l.dz/len
    // Along a one-way street things face the way the traffic goes.
    if(l.way<0){dx=-dx;dz=-dz}
    const x=l.a[0]+l.dx*t,z=l.a[1]+l.dz*t
    return {x,z,dx,dz,w:l.w,k:l.k,name:l.name,left:null,right:null,from:l.way<0?l.to:l.from,to:l.way<0?l.from:l.to}
  }
  function measure(s){
    const {x,z,dx,dz}=s
    // Beyond the kerb of a real road the pavement counts for people, not for a tanker.
    const edge=Math.max(s.w*.5,1.2)+(s.k>=2?.2:1.4)
    s.left=Math.min(edge,wall(x,z,dz,-dx));s.right=Math.min(edge,wall(x,z,-dz,dx));return s
  }
  return {
    free,wide:measure,
    lanes(x,z,R,bare=false){
      const out=[]
      for(let i=Math.floor((x-R)/64);i<=Math.floor((x+R)/64);i++)for(let j=Math.floor((z-R)/64);j<=Math.floor((z+R)/64);j++)
        for(const l of index.lanesIn(i,j)){
          const n=Math.max(1,Math.round(Math.sqrt(l.d2)/14))
          for(let k=0;k<n;k++){
            const t=(k+.5)/n,u=l.a[0]+l.dx*t,v=l.a[1]+l.dz*t
            if(Math.hypot(u-x,v-z)<R&&!index.raised(u,v))out.push(bare?spotAt(l,t):measure(spotAt(l,t)))
          }
        }
      return out
    },
    path(s,length){
      const out=[[s.x,s.z]];let a=s.from,b=s.to,px=s.x,pz=s.z
      if(b==null||!nodes[b])return null
      const seen=new Set([a])
      while(out.length<length){
        const [qx,qz]=nodes[b],d=Math.hypot(qx-px,qz-pz),n=Math.floor(d)
        for(let i=1;i<=n;i++){
          const x=px+(qx-px)*i/d,z=pz+(qz-pz)*i/d
          if(index.inside(x,z,.95)||index.wet(x,z)||index.raised(x,z))return out
          out.push([x,z])
        }
        seen.add(b)
        const ux=(qx-px)/(d||1),uz=(qz-pz)/(d||1);let best=-.25,to=null
        for(const [m,e] of edges[b]){
          if(seen.has(m)||(e.kind??1)>2)continue
          const [mx,mz]=nodes[m],l=Math.hypot(mx-qx,mz-qz)||1,c=((mx-qx)*ux+(mz-qz)*uz)/l
          if(c>best){best=c;to=m}
        }
        if(to==null)return out
        px=out.at(-1)[0];pz=out.at(-1)[1];a=b;b=to
      }
      return out
    }
  }
}
