import {crossings} from './junctions-map.js'
import {facets} from './terrain.js'
// Each piece owns just the part of its footprint left after clipping out wider
// or higher-priority streets. This also handles crossings without a shared node,
// very short OSM ways, and the two carriageways of a divided road touching.
const side=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])
export function split(poly,a,b,out){
  let p=poly.at(-1),u=side(a,b,p)
  const inside=[],outside=[]
  for(const q of poly){
    const v=side(a,b,q)
    if((u<0)!==(v<0)){
      const k=u/(u-v),r=[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k]
      inside.push(r);outside.push(r)
    }
    ;(v<0?outside:inside).push(q)
    p=q;u=v
  }
  if(outside.length>2)out.push(outside)
  return inside
}
function subtract(poly,clip,out){
  // Test for a separating edge first: avoid fragmenting adjacent streets.
  for(let j=0;j<2;j++){
    const a=j?poly:clip,b=j?clip:poly
    for(let i=0;i<a.length;i++){
      const p=a[i],q=a[(i+1)%a.length]
      if(Math.abs(q[0]-p[0])+Math.abs(q[1]-p[1])<1e-7)continue
      let k=0
      while(k<b.length&&side(p,q,b[k])<1e-7)k++
      if(k===b.length){out.push(poly);return}
    }
  }
  for(let i=0;i<clip.length&&poly.length>2;i++)poly=split(poly,clip[i],clip[(i+1)%clip.length],out)
}
export const hash=i=>((Math.imul(i,1597334677)^(Math.imul(i,3812015801)>>>13))>>>0)/4294967296
export function frame(l){
  const {a,dx,dz,w,d2}=l,d=Math.sqrt(d2),u=dx/d,v=dz/d,r=w/2
  // Positive transverse offsets go to the driver's right when travelling a -> b.
  const at=(s,t=0)=>[a[0]+u*s-v*t,a[1]+v*s+u*t]
  const along=p=>u*(p[0]-a[0])+v*(p[1]-a[1])
  const across=p=>u*(p[1]-a[1])-v*(p[0]-a[0])
  return {l,d,u,v,r,at,along,across,angle:Math.atan2(v,u),h:.035+l.k*.022}
}
const bounds=({a,b,w},pad=w/2)=>[Math.min(a[0],b[0])-pad,Math.min(a[1],b[1])-pad,Math.max(a[0],b[0])+pad,Math.max(a[1],b[1])+pad]
const hits=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]
const before=(a,b)=>a.k>b.k||a.k===b.k&&(a.w>b.w||a.w===b.w&&a.id<b.id)
function endpoint(f,index,end){
  const {l,r,u,v,d}=f,p=end?l.b:l.a,sign=end?1:-1
  let join=0,match=0,width=0
  if(!l.closed)index.nearest(...p,n=>{
    if(n===l||n.a!==p&&n.b!==p)return false
    const k=(n.a===p?1:-1)*sign/Math.sqrt(n.d2)
    const c=(u*n.dx+v*n.dz)*k
    if(n.w===l.w&&n.k===l.k&&c>.80){
      const m=(u*n.dz-v*n.dx)*k/(1+c)
      if(Math.abs(m)*r<.43*Math.min(d,Math.sqrt(n.d2))){join=m;match++}
    }
    if(n.k>=2&&Math.abs(c)<.88)width=Math.max(width,n.w)
    return false
  })
  return {m:match===1?join:null,width}
}
function footprint(f,index){
  const {at,r,d,l}=f,poly=[]
  f.start=endpoint(f,index,false);f.end=endpoint(f,index,true)
  const n=l.k>=2?8:4
  for(const end of [false,true]){
    const sign=end?1:-1,s=end?d:0,m=(end?f.end:f.start).m
    if(m!==null){
      poly.push(at(s+sign*r*m,-sign*r),at(s-sign*r*m,sign*r))
    }else for(let i=0;i<=n;i++){
      const a=i*Math.PI/n
      poly.push(at(s+sign*r*Math.sin(a),-sign*r*Math.cos(a)))
    }
  }
  return poly
}
function makeContext(index,data){
  const cache=new Map(),distances=new Map(),privateWays=new Map()
  let id=index.laneCount
  // Closed drives are absent from nearest(). Bin these few ways separately.
  for(let i=0;i<data.roads.length;i++){
    if(data.roads[i][4])continue
    const [w,name,k,ids]=data.roads[i]
    for(let j=1;j<ids.length;j++){
      const a=data.nodes[ids[j-1]],b=data.nodes[ids[j]],dx=b[0]-a[0],dz=b[1]-a[1],d2=dx*dx+dz*dz
      if(d2<.002)continue
      const l={a,b,w,k,name,dx,dz,d2,id:id++,closed:true}
      const [x0,z0,x1,z1]=bounds(l)
      for(let x=Math.floor(x0/64);x<=Math.floor(x1/64);x++)for(let z=Math.floor(z0/64);z<=Math.floor(z1/64);z++){
        const key=x*8192+z
        if(!privateWays.has(key))privateWays.set(key,[])
        privateWays.get(key).push(l)
      }
    }
  }
  function get(l){
    let f=cache.get(l)
    if(f)return f
    f=frame(l);f.box=bounds(l,l.w*.54)
    f.poly=footprint(f,index)
    f.station=0
    if(l.k>=2&&!l.closed){
      let stations=distances.get(l.road)
      if(!stations){
        stations=new Map();distances.set(l.road,stations)
        let d=0,last
        for(const node of data.roads[l.road][3]){
          const p=data.nodes[node]
          if(last)d+=Math.hypot(p[0]-last[0],p[1]-last[1])
          stations.set(node,d);last=p
        }
      }
      f.station=stations.get(l.from)
    }
    // index.lane retains the lane records themselves. Bound the extra clipped
    // polygons on long cross-valley rides rather than retaining them forever.
    if(cache.size>=12000)cache.clear()
    cache.set(l,f);return f
  }
  function pieces(f){
    const {l,at,d,box}=f
    if(f.parts)return f.parts
    let parts=[f.poly]
    const visited=new Set()
    function cut(other){
      if(other===l||!before(other,l)||visited.has(other)||!parts.length)return false
      visited.add(other)
      if(!hits(box,bounds(other,other.w*.54)))return false
      const clip=get(other).poly,next=[]
      for(const p of parts)subtract(p,clip,next)
      parts=next
      return false
    }
    // nearest visits every nearby segment when the predicate rejects all of
    // them. Its 10 m halo includes the lane radius plus the sample step.
    const steps=Math.ceil(d/12)
    for(let i=0;i<=steps;i++)index.nearest(...at(i*d/steps),cut)
    for(let x=Math.floor(box[0]/64);x<=Math.floor(box[2]/64);x++)for(let z=Math.floor(box[1]/64);z<=Math.floor(box[3]/64);z++)
      for(const s of privateWays.get(x*8192+z)??[])cut(s)
    return f.parts=parts
  }
  function closedIn(i,j){
    return (privateWays.get(i*8192+j)??[]).filter(({a,b})=>Math.floor((a[0]+b[0])/128)===i&&Math.floor((a[1]+b[1])/128)===j)
  }
  return {get,pieces,closedIn}
}
const contexts=new WeakMap()
export function meshContext(index,data){
  if(!contexts.has(index))contexts.set(index,makeContext(index,data))
  return contexts.get(index)
}
// Half extents of the public paving, in metres. Use the same test for
// surfacing, dropped kerbs, paint and repairs. Road priority, footprint,
// stationing and the traffic graph stay untouched.
const courts=[
  [-267,202,84,69,96],[-183,159,50,46,96],[318,-151,24,21,96],
  [1584,3623,36,76,96],[5228,-1715,58,55,96],
  [11744,3753,79,26,36],[11856,3852,43,38,36],[12434,3602,42,22,36]
]
export function courtSurface(l){
  const x=(l.a[0]+l.b[0])*.5,z=(l.a[1]+l.b[1])*.5
  for(const [u,v,w,d,id] of courts)if(Math.abs(x-u)<w&&Math.abs(z-v)<d)return id
  return 0
}
// 90 main road, 91/92 asphalt, 93 and 94 gravel and earth, 95 concrete, 96 and 36 paving.
export function material(l,brick){
  const court=courtSurface(l)
  if(court)return court
  if(l.k>=2)return 90
  const roll=hash((l.road??l.id)+23)
  if(brick)return roll<(l.a[0]>7000?.25:.68)?96:36
  const suburb=Math.hypot(...l.a)>3100
  if(l.k===1&&l.w>=4.45)return roll<(suburb?.23:.09)?92:91
  if(suburb&&roll<.38)return roll<.16?94:93
  if(l.k===0)return roll<.22?94:roll<.45?96:95
  return roll<.28?91:roll<.83?92:95
}
export function pave(b,f,ctx,brick){
  const {l,along,across,h,d,at}=f,id=material(l,brick)
  const n=l.w<5.4?1:l.w>=11?4:l.way&&l.w>=9?3:2
  const paint=(Math.round(l.w*10)<<16)|((n+(l.way?10:0)+(l.k===3?20:0)+(id===96&&courtSurface(l)?40:0))<<8)
  // Bits 1..7 of blue point at the same surveyed junction from every
  // approach. Bit zero remains the lane-paint mask.
  let junction=0
  if(id===90)for(let j=0;j<crossings.length;j++){
    const [x,z,r]=crossings[j]
    if(Math.abs(x-l.a[0])>d+r+f.r+2||Math.abs(z-l.a[1])>d+r+f.r+2)continue
    const p=at(Math.min(d,Math.max(0,along([x,z]))))
    if(Math.hypot(x-p[0],z-p[1])<r+f.r+2){junction=(j+1)*2;break}
  }
  const draw=(poly,mark)=>facets(poly,p=>emit(p,mark))
  function emit(poly,mark){
    const c=id===36?0xf9eada:paint+junction+mark
    for(let i=2;i<poly.length;i++){
      if(Math.abs(side(poly[0],poly[i-1],poly[i]))<1e-7)continue
      for(const p of [poly[0],poly[i-1],poly[i]])id===36?b.vert(p,h,c,id,p[0]/1.75,p[1]/1.75):b.vert(p,h,c,id,across(p),along(p)+f.station)
    }
  }
  for(let poly of ctx.pieces(f)){
    if(id===90){
      // Leave the entire intersection box unpainted.
      for(const [w,s,dir] of [[f.start.width,0,-1],[f.end.width,d,1]])if(w&&poly.length>2){
        const t=s-dir*(w*.5+1),off=[]
        poly=split(poly,at(t),at(t,dir),off)
        for(const p of off)draw(p,0)
      }
    }
    if(poly.length>2)draw(poly,1)
  }
}
