import {plan,oldTown} from './houses-plan.js'
import {gatePassage} from './landmarks/new-road-gate.js'

const len=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
function contains(poly,[x,z]){
  let odd=false
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[j],b=poly[i]
    if(a[1]>z!==b[1]>z&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])odd=!odd
  }
  return odd
}

// Divide an edge at every crossing. Classify open intervals, not the
// endpoints (the same OSM node can belong to several streets and walls).
function split(a,b,rings,visit){
  const dx=b[0]-a[0],dz=b[1]-a[1],ts=[0,1]
  for(const ring of rings)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const p=ring[j],q=ring[i],u=q[0]-p[0],v=q[1]-p[1],det=dx*v-dz*u
    if(Math.abs(det)<1e-10)continue
    const x=p[0]-a[0],z=p[1]-a[1],r=(x*dz-z*dx)/det
    if(r< -1e-8||r>1.00000001)continue
    const t=(x*v-z*u)/det
    if(t>0&&t<1)ts.push(t)
  }
  ts.sort((x,y)=>x-y)
  for(let i=1;i<ts.length;i++){
    const s=ts[i-1],t=ts[i]
    if(t-s>1e-8)visit(s,t,mix(a,b,(s+t)*.5))
  }
}
export function crossings(poly,l){
  const spans=[]
  split(l.a,l.b,[poly],(s,t,p)=>{if(contains(poly,p))spans.push([s,t])})
  return spans
}

// Overlap the ends at bends so the swept carriageway remains unobstructed.
// A terminating lane gets a turning pocket behind its last mapped node.
export function corridor(l,s=0,t=1){
  const d=Math.sqrt(l.d2),x=l.dx/d,z=l.dz/d
  const r=l.r??Math.max(1.16,l.w*.5+(l.k?.32:.14)),e=Math.max(r,l.k?3.18:l.approach??0)
  const at=(s,t)=>[l.a[0]+x*s-z*t,l.a[1]+z*s+x*t]
  return [at(d*s-e,-r),at(d*t+e,-r),at(d*t+e,r),at(d*s-e,r)]
}
export function overlap(poly,cut){
  if(contains(poly,cut[0]))return true
  for(const [a,b] of edgesOf(poly)){
    let hit=false
    split(a,b,[cut],(s,t,p)=>{if(contains(cut,p))hit=true})
    if(hit)return true
  }
  return false
}
const edgesOf=poly=>poly.map((p,i)=>[p,poly[(i+1)%poly.length]])
function hall(poly,cuts,angle){
  const walls=[],posts=[]
  const place=(x,z)=>{
    const c=Math.cos(angle)*.18,s=Math.sin(angle)*.18
    const corners=[[x-c+s,z-s-c],[x+c+s,z+s-c],[x+c-s,z+s+c],[x-c-s,z-s+c]]
    if(!corners.every(p=>contains(poly,p)&&!cuts.some(q=>contains(q,p))))return
    if(posts.some(p=>Math.hypot(p[0]-x,p[1]-z)<2.4))return
    posts.push([x,z]);walls.push(...edgesOf(corners))
  }
  const sign=Math.sign(poly.reduce((a,p,i)=>{const q=poly[(i+1)%poly.length];return a+p[0]*q[1]-p[1]*q[0]},0))
  for(const [a,b] of edgesOf(poly)){
    const d=len(a,b),n=Math.ceil(d/6)
    if(d<.65)continue
    for(let i=0;i<=n;i++){
      const [x,z]=mix(a,b,(.36+i*(d-.72)/n)/d)
      place(x-sign*(b[1]-a[1])*.36/d,z+sign*(b[0]-a[0])*.36/d)
    }
  }
  const xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1])
  const x1=Math.max(...xs),z1=Math.max(...zs)
  for(let x=Math.min(...xs)+5;x<x1-3;x+=8)for(let z=Math.min(...zs)+5;z<z1-3;z+=8)place(x,z)
  return {walls,posts,mouths:[]}
}

// Boundary of the footprint minus the union of road strips. Retained
// outside edges and newly exposed inside edges serve drawing and physics.
function carve(poly,cuts){
  const walls=[],mouths=[]
  for(const [a,b] of edgesOf(poly)){
    let start=null
    split(a,b,cuts,(s,t,p)=>{
      if(cuts.some(q=>contains(q,p))){
        start??=mix(a,b,s)
        if(t===1)mouths.push([start,b])
      }else{
        if(start)mouths.push([start,mix(a,b,s)])
        start=null
        walls.push([mix(a,b,s),mix(a,b,t),true])
      }
    })
  }
  const rings=[poly,...cuts]
  for(const cut of cuts)for(const [a,b] of edgesOf(cut)){
    split(a,b,rings,(s,t,p)=>{
      if(contains(poly,p)&&!cuts.some(q=>q!==cut&&contains(q,p)))walls.push([mix(a,b,s),mix(a,b,t)])
    })
  }
  return {walls,mouths}
}

export function passage(b,poly,lanes){
  const spans=[]
  let length=0
  for(const l of lanes)for(const [s,t] of crossings(poly,l)){
    spans.push({l,s,t})
    length+=Math.sqrt(l.d2)*(t-s)
  }
  if(!lanes.length)return null
  const gate=gatePassage(b)
  if(gate)return {...gate,spans,ways:[]}
  const info=plan(b,poly),{h,kind,angle}=info
  const cuts=lanes.map(l=>corridor(l))
  const open=length>31||kind===1||kind===7||kind===6&&h<5
  const shape=open?hall(poly,cuts,angle):carve(poly,cuts)
  // A tiny roadside canopy may fit *entirely* in the swept road (Apsara
  // Marg). Cantilever it from the near verge instead of leaving it floating.
  if(!shape.walls.length){
    const {x,z}=info,{dx,dz,d2,a,w}=lanes[0],d=Math.sqrt(d2)
    const u=dx/d,v=dz/d,side=(x-a[0])*(-v)+(z-a[1])*u
    const extent=Math.sign(side||1)*(w*.5+.7)-side
    shape.posts=[]
    shape.arms=[]
    for(const t of [.65,1.56]){
      const p=[x+u*t-v*extent,z+v*t+u*extent]
      shape.posts.push(p)
      shape.arms.push([p,[x+u*t,z+v*t]])
      const c=Math.cos(angle)*.18,s=Math.sin(angle)*.18
      shape.walls.push(...edgesOf([[p[0]-c+s,p[1]-s-c],[p[0]+c+s,p[1]+s-c],
        [p[0]+c-s,p[1]+s+c],[p[0]-c-s,p[1]-s+c]]))
    }
  }
  const ways=lanes.filter(l=>l.r),foot=ways.length===lanes.length
  const low=Math.min(h-.4,(foot?2.5:3.28)+(info.seed%4)*.09)
  return {...shape,ways,spans,info,low,top:h+info.cap}
}

// No ground-storey furniture from the ordinary shop generator inside a
// portal. The wall returns, sill courses and carved jambs sit on solid land.
export function arcade(batch,b,pts,arch,lod,mask){
  const {info,low,walls,mouths,posts,spans}=arch
  const {paint,trim,seed,angle}=info
  const old=oldTown(info.x,info.z)
  const detail=lod===2
  const brick=old||seed%4===1
  const frame=old?0xb29582:0xd9d1c4
  if(lod)batch.flat(pts,low,old?0x937568:0xb9b6ae,old?30:49,b[1],old?1.7:3.8)
  if(posts){
    if(arch.arms)for(const [p,q] of arch.arms)batch.beam(p,q,low+.18,low+.18,.2,frame,49+mask)
    for(const p of posts){
      if(lod)batch.box(...p,.36,.36,0,low,0xd6d0c5,angle,49)
      else batch.wall([p[0]-.18,p[1]-.18],[p[0]+.18,p[1]+.18],0,low,0xb6b0a6,40+mask)
      if(detail){
        batch.box(...p,.38,.38,0,.68,0x615c56,angle,49)
        batch.box(...p,.57,.57,low-.24,.24,0xbbb8b5,angle,49)
      }
    }
  }else for(const [a,z,outer] of walls){
    const w=len(a,z)
    if(w<.001||!lod&&!outer)continue
    const color=brick?outer?0xffeae0:0xc9aea2:outer?paint:0xb8afa4
    const id=brick?37:outer?50:49
    const base=detail?.37:0
    if(detail)batch.wall(a,z,0,base,outer?0xc3b2a5:0x87766b,33,w/2,.21)
    batch.wall(a,z,base,low,color,id+mask,w/2.8,(low-base)/2.8)
    if(!detail||!outer||w<.28)continue
    const turn=Math.atan2(z[1]-a[1],z[0]-a[0])
    for(const [p,q] of [[a,z],[z,a]]){
      if(!mouths.some(([u,v])=>len(p,u)<.001||len(p,v)<.001))continue
      const c=mix(p,q,.13/w)
      batch.box(...c,.22,.16,0,low,frame,turn,old?27:49)
      batch.box(...c,.25,.19,0,.42,0xc9b9ac,turn,33)
      batch.box(...c,.25,.21,low-.23,.23,frame,turn,old?28:49)
    }
  }
  if(!lod)return
  for(const [a,z] of mouths){
    const w=len(a,z)
    if(w<.32)continue
    const p=mix(a,z,.5),turn=Math.atan2(z[1]-a[1],z[0]-a[0])
    batch.box(...p,w+.14,.24,low,.26,frame,turn,old?28:49)
    if(detail){
      batch.box(...p,w+.36,.34,low+.25,.085,old?0x98644b:trim,turn,old?30:50)
      if(old)for(const t of [.1,.9]){
        const c=mix(a,z,t)
        batch.box(...c,.18,.28,low+.03,.22,0xe9c282,turn,32)
      }
    }
  }
  if(detail)for(const {l,s,t} of spans){
    const d=(t-s)*Math.sqrt(l.d2)
    if(d<1.25)continue
    for(let i=0,n=Math.ceil(d/10);i<n;i++){
      const p=mix(l.a,l.b,s+(i+.5)*(t-s)/n)
      batch.drum(...p,low-.07,.19,.07,0x473f37,40,.19,8)
      batch.drum(...p,low-.102,.11,.04,0xfff0c8,89,.14,8)
      batch.flat([[p[0]-.096,p[1]-.096],[p[0]+.096,p[1]-.096],[p[0]+.096,p[1]+.096],[p[0]-.096,p[1]+.096]],low-.103,0xfff4d8,89)
    }
  }
}
