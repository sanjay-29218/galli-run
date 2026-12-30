// Walks through every place one can go inside (src/insides): from the street to everything there
// is to do and out again, on the floor that is drawn, never stuck.   node scripts/insides-check.mjs [name …]
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {Batch} from '../src/batch.js'
import {statue} from '../src/statues.js'
import {building} from '../src/houses.js'
import {newSession} from '../src/session.js'
import {boudhanath} from '../src/places/boudhanath.js'
import {insides} from '../src/insides/pack.js'
const data=valley(),index=cityIndex(data,places)
const list=insides({statue,centre:boudhanath.at})
index.enter(list)
const session=newSession(data,index),only=process.argv.slice(2),STEP=.42,G=.2
let faults=0
const fault=(p,text)=>{faults++;console.log('  FAULT '+p.name+': '+text)}
const ground=(x,z)=>index.raised(x,z)??0
const free=(x,z)=>!index.inside(x,z,.4)&&!index.wet(x,z)
const fmt=p=>p.map(v=>v.toFixed(2)).join(",")
for(const p of list){
  if(only.length&&!only.some(n=>p.name.toLowerCase().includes(n.toLowerCase())))continue
  const began=performance.now(),[cx,cz]=p.at
  // Out to the nearest mapped street, which can lie beyond a palace wing.
  let hill=.2
  const lane=(x,z)=>(index.nearest(x,z)?.d??9)<1.2&&ground(x,z)<hill&&free(x,z)
  // The nearest one can be shut off by a house, so every one in the next 25 m counts.
  const seeds=[]
  let R=p.radius+7,last=p.radius+50
  // On a hilltop the mapped paths run high: the way up is proved by places-walk-check.
  for(const h of [.2,999]){
    if(seeds.length)break
    hill=h
    for(let r=p.radius+1;r<last;r+=1.6)for(let a=0;a<6.28;a+=1.6/r){
      const i=Math.round(r*Math.sin(a)/G),j=Math.round(r*Math.cos(a)/G)
      if(lane(cx+i*G,cz+j*G)){if(!seeds.length)last=Math.min(last,r+25);seeds.push([i,j]);R=Math.max(R,r+4)}
    }
  }
  const n=Math.ceil(R/G)
  const id=(i,j)=>(i+n)*(2*n+1)+j+n,at=(i,j)=>[cx+i*G,cz+j*G]
  // Everything reachable from open street outside, by steps a walker can take, both ways.
  const height=new Map(),from=new Map(),queue=[]
  for(const s of seeds)if(!height.has(id(...s))){height.set(id(...s),ground(...at(...s)));from.set(id(...s),null);queue.push(s)}
  if(!queue.length){fault(p,'no street near it');continue}
  // Edges too high to step come last: a walker keeps a hand's width away while there is room.
  const later=[],edge=(x,z,y)=>[[.13,.13],[.13,-.13],[-.13,.13],[-.13,-.13]].some(([p,q])=>Math.abs(ground(x+p,z+q)-y)>STEP)
  for(let q=0,l=0;q<queue.length||l<later.length;q++){
    if(q===queue.length){
      const [a,b,i,j,y]=later[l++],k=id(a,b)
      if(height.has(k)){q--;continue}
      height.set(k,y);from.set(k,[i,j]);queue.push([a,b])
    }
    const [i,j]=queue[q],h=height.get(id(i,j))
    for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const a=i+u,b=j+v,k=id(a,b),[x,z]=at(a,b)
      if(Math.abs(a)>n||Math.abs(b)>n||height.has(k)||Math.hypot(x-cx,z-cz)>R||!free(x,z))continue
      const y=ground(x,z)
      if(y!==h){const mid=ground(x-u*G/2,z-v*G/2);if(y-h>STEP||mid-h>STEP||y-mid>STEP||h-y>STEP||ground(x+u,z+v)-h>1.5||ground(x-u*1.2,z-v*1.2)-y>1.4)continue}
      if(edge(x,z,y)){later.push([a,b,i,j,y]);continue}
      height.set(k,y);from.set(k,[i,j]);queue.push([a,b])
    }
  }
  const spot=(x,z,y,reach)=>{
    let best=null,score=reach
    for(const [i,j] of queue){const [u,v]=at(i,j),d=Math.hypot(u-x,v-z);if(d<score&&Math.abs(height.get(id(i,j))-y)<.6){score=d;best=[i,j]}}
    return best
  }
  const route=c=>{const out=[];for(;c;c=from.get(id(...c)))out.unshift(at(...c));return out}
  function walk(path,what){
    session.visit(path[0],0)
    let k=0,still=0,s=session.state(),low=0
    for(let t=0;t<path.length*60&&k<path.length;t++){
      s=session.state()
      while(k<path.length&&Math.hypot(path[k][0]-s.pos[0],path[k][1]-s.pos[1])<.12)k++
      if(k>=path.length)break
      const dx=path[k][0]-s.pos[0],dz=path[k][1]-s.pos[1],d=Math.hypot(dx,dz),was=s.pos
      session.step(1/60,[dx/d,dz/d,Math.min(1.8,d*20)])
      s=session.state()
      still=Math.hypot(s.pos[0]-was[0],s.pos[1]-was[1])<.002?still+1:0
      low=Math.max(low,ground(...s.pos)-s.y)
      if(still>60){fault(p,`${what}: stuck at ${fmt(s.pos)} y ${s.y.toFixed(2)} on the way to ${path.slice(Math.max(0,k-2),k+3).map(q=>fmt(q)+"@"+ground(...q).toFixed(2)).join(" ")}`);return}
      if(index.inside(...s.pos,.3)){fault(p,`${what}: in a wall at ${fmt(s.pos)}`);return}
    }
    if(k<path.length)return fault(p,`${what}: never arrived, last ${fmt(s.pos)}`)
    for(let t=0;t<60;t++)session.step(1/60)
    s=session.state()
    if(Math.abs(s.y-ground(...s.pos))>.02)fault(p,`${what}: stands at ${s.y.toFixed(2)}, floor ${ground(...s.pos).toFixed(2)}`)
    if(low>.5)fault(p,`${what}: sank ${low.toFixed(2)} into the floor`)
  }
  let first=null
  for(const a of p.acts){
    const c=spot(...a.at,a.y,a.r)
    if(!c){fault(p,`cannot reach "${a.label}" at ${fmt(a.at)}`);continue}
    const path=route(c);first??=path[0];walk(path,a.label);walk(path.slice().reverse(),a.label+' and back')
  }
  for(const v of p.visitors)if(index.inside(v.x,v.z,.2))fault(p,`${v.type} stands in a wall at ${fmt([v.x,v.z])}`)
  // What is drawn: the pack, the place it stands in, the mapped building round it.
  const b=new Batch(),t0=performance.now();p.draw(b,true)
  const own=b.data.length/30,ms=performance.now()-t0
  for(const q of places.flatMap(q=>q.sections??q))if(q.radius<400&&Math.hypot(q.at[0]-cx,q.at[1]-cz)<q.radius+p.radius&&q.name!==p.name&&!q.decor||q.name===p.name)q.draw(b,true)
  for(const [x,z] of p.opens)for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const [s,e] of data.ranges(Math.floor(x/64)+i,Math.floor(z/64)+j))for(let m=s;m<e;m++){
    if(data.hidden(m))continue
    const h=data.building(m),X=h[0][0]*.1-x,Z=h[0][1]*.1-z
    if(X*X+Z*Z<900&&h[3])building(b,h,true,index)
  }
  const A=b.data.buffer instanceof Float32Array?b.data.buffer:b.data,L=b.data.length,cells=new Map(),key=(x,z)=>Math.floor(x)*65536+Math.floor(z)
  let far=0
  for(let m=0;m<L;m+=30){
    const x0=Math.min(A[m],A[m+10],A[m+20]),x1=Math.max(A[m],A[m+10],A[m+20]),z0=Math.min(A[m+2],A[m+12],A[m+22]),z1=Math.max(A[m+2],A[m+12],A[m+22])
    if(m/30<own)far=Math.max(far,Math.hypot(Math.max(cx-x0,x1-cx),0)-p.radius,Math.max(cz-z0,z1-cz)-p.radius)
    if(Math.abs((A[m+10]-A[m])*(A[m+22]-A[m+2])-(A[m+20]-A[m])*(A[m+12]-A[m+2]))<1e-5||x1<cx-R||x0>cx+R||z1<cz-R||z0>cz+R)continue
    for(let i=Math.floor(Math.max(x0,cx-R));i<=Math.min(x1,cx+R);i++)for(let j=Math.floor(Math.max(z0,cz-R));j<=Math.min(z1,cz+R);j++){const k=key(i,j);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(m)}
  }
  const spots=new Map()
  let off=0,seen=0,worst=0,where,cover=0,covered=0
  for(const [i,j] of queue){
    const [x,z]=at(i,j),y=height.get(id(i,j))
    if(Math.hypot(x-cx,z-cz)>p.radius||(index.room(x,z)===null||y<.02)&&(y<.2||p.floor(x,z)!==y))continue
    let top=-9,roof=99
    for(const m of cells.get(key(x,z))??[]){
      const ax=A[m],az=A[m+2],ux=A[m+10]-ax,uz=A[m+12]-az,vx=A[m+20]-ax,vz=A[m+22]-az,D=ux*vz-vx*uz,s=((x-ax)*vz-vx*(z-az))/D,t=(ux*(z-az)-(x-ax)*uz)/D
      if(s<-1e-6||t<-1e-6||s+t>1+1e-6)continue
      const h=A[m+1]+(A[m+11]-A[m+1])*s+(A[m+21]-A[m+1])*t
      if(h<y+.45&&h>top)top=h
      if(h>y+1.2&&h<roof)roof=h
    }
    seen++
    const e=Math.abs(top-y)
    if(e>.09){off++;if(p.local){const q=p.local(x,z).map(v=>Math.round(v*2)/2).join(',')+' '+(top-y).toFixed(1);spots.set(q,(spots.get(q)??0)+1)}if(e>worst){worst=e;where=[x,z,y,top]}}
    const cap=index.room(x,z)
    if(cap!==null){cover++;if(Math.abs(roof-cap)<1.2)covered++;if(roof<y+1.95&&roof-y>1.2)fault(p,`head in the beam at ${fmt([x,z])}: ${(roof-y).toFixed(2)} m`)}
  }
  if(off>seen*.05)fault(p,`floor and picture differ at ${off} of ${seen} spots, worst ${fmt(where)}; most (local u,v, picture above floor): ${[...spots].sort((a,b)=>b[1]-a[1]).slice(0,6).map(([q,m])=>q+' ×'+m).join(' | ')}`)
  if(cover&&covered<cover*.75)fault(p,`no ceiling over ${cover-covered} of ${cover} roofed spots`)
  if(far>.6)fault(p,`draws ${far.toFixed(1)} m beyond its radius`)
  if(own>45000)fault(p,own+' triangles')
  console.log(`${p.name} (from the street at ${fmt(first??at(...seeds[0]))}): ${p.acts.length} things to do, ${p.visitors.length} people, ${seen} raised spots (${off} off by over 9 cm), ${cover} roofed, ${own} triangles in ${ms.toFixed(0)} ms, checked in ${((performance.now()-began)/1000).toFixed(1)} s`)
}
console.log(faults?faults+' faults':'insides ok')
process.exitCode=faults?1:0
