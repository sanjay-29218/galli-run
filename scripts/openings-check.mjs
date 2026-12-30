// Mapped lanes through the grounds of the hand-built places: no wall of ours stands on one, the
// gate, passage or gap is open in the picture as well as underfoot, and a covered passage has its
// walls where they are drawn.   node scripts/openings-check.mjs
import assert from 'node:assert/strict'
import {valley} from './load.mjs'
import {Batch} from '../src/batch.js'
import {places} from '../src/places/index.js'
import {cityIndex} from '../src/spatial.js'
const data=valley(),index=cityIndex(data,places)
// Singha Durbar's south wings, Rani Pokhari's shrine, then fences, gate piers, rails and steps.
const passages=[46063,46064,46065,46066,46067,46068,46069,46070,46071,46072,46073,46074,46080,46081,46082,46083,46084,46085,46086,46087,46088]
const others=[871,2099,2769,40478,56174,83116,129253,129463,129770,130812,133192,133312,143591,163795,164007]
let bad=0
const fail=(...what)=>{if(++bad<25)console.log(...what)}

// Every lane of the city against the solids of the places alone.
const ours=cityIndex({...data,hidden:()=>true,extras:()=>[],shapes:[]},places)
let metres=0
for(let id=0;id<index.laneCount;id++){
  const {a,dx,dz,d2,name}=index.lane(id),l=Math.sqrt(d2)
  if(!places.some(p=>Math.abs(a[0]-p.at[0])<p.radius+l&&Math.abs(a[1]-p.at[1])<p.radius+l))continue
  metres+=l
  for(let j=0,n=Math.ceil(l*4);j<=n;j++){
    const x=a[0]+dx*j/n,z=a[1]+dz*j/n
    if(!ours.inside(x,z))continue
    const p=ours.push(x,z,.001)
    if(p&&Math.hypot(p[0]-x,p[1]-z)<.02)continue
    fail('buried',id,name||'-',x.toFixed(1),z.toFixed(1));break
  }
}

// What is drawn of a place, as triangles in cells of 4 m.
const drawn=new Map()
async function picture(place){
  if(drawn.has(place))return drawn.get(place)
  const b=new Batch(),cells=new Map(),run=place.draw(b,true)
  if(run?.next)while(!run.next().done);
  const v=b.data.buffer instanceof ArrayBuffer?b.data:b.data.buffer
  for(let i=0;i<b.data.length;i+=30){
    const t=[0,10,20].map(k=>[v[i+k],v[i+k+1],v[i+k+2]]),x=t.map(p=>p[0]),z=t.map(p=>p[2])
    const [l,r]=[Math.min(...x),Math.max(...x)],[f,n]=[Math.min(...z),Math.max(...z)]
    if((r-l)*(n-f)>1e5)continue
    for(let c=Math.floor(l/4);c<=r/4;c++)for(let d=Math.floor(f/4);d<=n/4;d++){
      const k=c+','+d;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(t)
    }
  }
  drawn.set(place,cells)
  return cells
}
// Distance along p + s·d (level, d of any length) to the first triangle, in parts of d.
function ray(cells,p,d){
  let first=Infinity
  const seen=new Set()
  for(let s=0;s<=1;s+=.1){
    for(const t of cells.get(Math.floor((p[0]+d[0]*s)/4)+','+Math.floor((p[2]+d[1]*s)/4))??[]){
      if(seen.has(t))continue
      seen.add(t)
      const [a,b,c]=t,e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[c[0]-a[0],c[1]-a[1],c[2]-a[2]]
      const h=[-d[1]*f[1],d[1]*f[0]-d[0]*f[2],d[0]*f[1]],det=e[0]*h[0]+e[1]*h[1]+e[2]*h[2]
      if(Math.abs(det)<1e-9)continue
      const o=[p[0]-a[0],p[1]-a[1],p[2]-a[2]],u=(o[0]*h[0]+o[1]*h[1]+o[2]*h[2])/det
      if(u<0||u>1)continue
      const q=[o[1]*e[2]-o[2]*e[1],o[2]*e[0]-o[0]*e[2],o[0]*e[1]-o[1]*e[0]],w=(d[0]*q[0]+d[1]*q[2])/det
      if(w<0||u+w>1)continue
      const s=(f[0]*q[0]+f[1]*q[1]+f[2]*q[2])/det
      if(s>=0&&s<first)first=s
    }
  }
  return first
}
let rays=0,walls=0,narrow=Infinity,low=Infinity
for(const id of [...passages,...others]){
  const l=index.lane(id),d=Math.sqrt(l.d2),under=passages.includes(id),near=places.filter(p=>p.solids?.length&&Math.hypot(p.at[0]-l.a[0],p.at[1]-l.a[1])<p.radius+20)
  // The close-up mortar patches at Manga Hiti are a separate mesh.
  if(id===40478)near.push(...near.flatMap(p=>p.sections??[]).filter(p=>p.decor&&Math.hypot(p.at[0]-l.a[0],p.at[1]-l.a[1])<p.radius+d))
  const cells=await Promise.all(near.map(picture)),u=[l.dx/d,l.dz/d]
  const shut=(p,v)=>Math.min(...cells.map(c=>ray(c,p,v)))
  for(let s=0;s<d;s+=.5){
    const x=l.a[0]+u[0]*s,z=l.a[1]+u[1]*s,g=index.level(x,z),step=Math.min(.5,d-s)
    // A scooter fits everywhere, a car nowhere but it need not.
    if(ours.inside(x,z,.38))fail('no room for a rider',id,x.toFixed(1),z.toFixed(1))
    // Nothing drawn across the way from the knee to the head, for the width of a rider.
    for(const h of under?[.5,1,1.7,2.4,2.95]:id===40478?[.2,.5,1,1.7]:[.5,1,1.7])for(const k of under?[-1.25,-.6,0,.6,1.25]:[-.3,0,.3]){
      rays++
      const covered=index.ceiling(x,z)!==null&&index.ceiling(x+u[0]*step,z+u[1]*step)!==null
      if(under&&!covered)continue
      if(shut([x-u[1]*k,g+h,z+u[0]*k],[u[0]*step,u[1]*step])<=1)fail('drawn shut',id,x.toFixed(1),z.toFixed(1),'height',h,'side',k)
    }
    if(!under||index.ceiling(x,z)===null)continue
    // Solid where drawn, and wide enough across the way.
    let width=0
    for(const k of [-1,1]){
      const v=[-u[1]*k,u[0]*k];let r=0
      while(r<6&&!ours.inside(x+v[0]*r,z+v[1]*r))r+=.02
      width+=r
      if(r>=6||index.ceiling(x+v[0]*(r-.1),z+v[1]*(r-.1))===null)continue
      walls++
      const seen=shut([x,g+1.7,z],[v[0]*7,v[1]*7])*7
      if(Math.abs(seen-r)>.08)fail('wall drawn at',seen.toFixed(2),'solid at',r.toFixed(2),id,x.toFixed(1),z.toFixed(1))
    }
    narrow=Math.min(narrow,width);low=Math.min(low,index.ceiling(x,z))
  }
}
console.log({km:+(metres/1000).toFixed(1),rays,walls,narrowest:+narrow.toFixed(2),ceiling:low,bad})
assert.equal(bad,0,'something of ours stands on a mapped lane')
assert(metres>5000&&rays>5000&&walls>60,'too little looked at');assert(narrow>=2.6,'passage too narrow');assert(low>=3,'passage too low')
