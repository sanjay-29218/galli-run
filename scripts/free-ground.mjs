// What of the city's ground is really free, in squares of half a metre. For the offline tools
// that build on it: scripts/fill-houses.mjs and scripts/plots.mjs.
import {readFileSync} from 'node:fs'
import {places} from '../src/places/index.js'
import {sites} from '../src/landmarks/index.js'
import {createMissions} from '../src/missions.js'
import {faces,starts} from '../src/houses-map.js'
import {reserved} from '../src/land-reserve.js'
import {marketNear} from '../src/dressing.js'
export const CELL=.5
// Where things must start, land or arrive: [x, z, radius].
const pads=[...readFileSync(new URL('../src/world.js',import.meta.url),'utf8').match(/HELIPADS=(\[\[.*?\]\])/)[1].matchAll(/\[?\[(-?[\d.]+),(-?[\d.]+)/g)].map(m=>[+m[1],+m[2],17])
if(pads.length<3)throw Error('The landing pads of src/world.js were not found')
export function keepClear(data,index,near=45){
  const list=[...pads]
  for(const p of places)list.push([...p.at,p.radius+4])
  for(const p of places)for(const s of p.stops??[])list.push([s[0],s[1],7])
  for(const [x,z] of sites)list.push([x,z,near])
  for(const n of data.stops)list.push([...data.nodes[n],10])
  for(const job of createMissions({data,index}).list()){
    list.push([...job.at,10])
    for(const s of [...job.steps,...job.tokens??[]])list.push([...s.at,Math.min(s.radius??5,20)+3])
  }
  return list
}
export function within(ring,x,z){
  let odd=false
  for(let a=0,b=ring.length-2;a<ring.length;b=a,a+=2)
    if(ring[a+1]>z!==ring[b+1]>z&&x<ring[a]+(ring[b]-ring[a])*(z-ring[a+1])/(ring[b+1]-ring[a+1]))odd=!odd
  return odd
}
// One sheet of squares over x0..x0+w, z0..z0+h. Values: 0 free, else the reason.
export const HOUSE=1,STREET=2,MAPPED=3,KEPT=4,TAKEN=5
export function sheet(x0,z0,w,h){
  const nx=Math.ceil(w/CELL),nz=Math.ceil(h/CELL),a=new Uint8Array(nx*nz)
  const each=(l,t,r,b,why,test)=>{
    const i0=Math.max(0,Math.floor((l-x0)/CELL)),i1=Math.min(nx-1,Math.floor((r-x0)/CELL)),j0=Math.max(0,Math.floor((t-z0)/CELL)),j1=Math.min(nz-1,Math.floor((b-z0)/CELL))
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=j*nx+i;if(!a[k]&&test(x0+(i+.5)*CELL,z0+(j+.5)*CELL))a[k]=why}
  }
  const disc=(x,z,r,why)=>each(x-r,z-r,x+r,z+r,why,(u,v)=>(u-x)**2+(v-z)**2<r*r)
  const line=(p,q,r,why)=>{
    const dx=q[0]-p[0],dz=q[1]-p[1],d=dx*dx+dz*dz||1
    each(Math.min(p[0],q[0])-r,Math.min(p[1],q[1])-r,Math.max(p[0],q[0])+r,Math.max(p[1],q[1])+r,why,(x,z)=>{
      const t=Math.max(0,Math.min(1,((x-p[0])*dx+(z-p[1])*dz)/d));return (x-p[0]-dx*t)**2+(z-p[1]-dz*t)**2<r*r})
  }
  // `ring` in metres; `room(edge)` is how much each wall needs in front of it.
  const area=(ring,room,why)=>{
    let l=1e9,t=1e9,r=-1e9,b=-1e9
    for(let i=0;i<ring.length;i+=2){l=Math.min(l,ring[i]);r=Math.max(r,ring[i]);t=Math.min(t,ring[i+1]);b=Math.max(b,ring[i+1])}
    each(l,t,r,b,why,(x,z)=>within(ring,x,z))
    for(let i=0;i<ring.length;i+=2){const j=(i+2)%ring.length;line([ring[i],ring[i+1]],[ring[j],ring[j+1]],typeof room==='number'?room:room(i/2),why)}
  }
  const at=(x,z)=>{const i=Math.floor((x-x0)/CELL),j=Math.floor((z-z0)/CELL);return i<0||j<0||i>=nx||j>=nz?KEPT:a[j*nx+i]}
  // Whether a turned rectangle of half width w and half depth d is all free.
  const fits=(x,z,u,v,w,d)=>{
    const m=Math.ceil(w*2/.45),n=Math.ceil(d*2/.45)
    for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){const p=-w+2*w*i/m,q=-d+2*d*j/n;if(at(x+u*p-v*q,z+v*p+u*q))return false}
    return true
  }
  const ring4=(x,z,u,v,w,d)=>[[-w,-d],[w,-d],[w,d],[-w,d]].flatMap(([p,q])=>[x+u*p-v*q,z+v*p+u*q])
  const take=(x,z,u,v,w,d,room,why=TAKEN)=>area(ring4(x,z,u,v,w,d),room,why)
  // Metres to the nearest square that is not free.
  const distance=(blocked=k=>a[k])=>{
    const g=new Float32Array(nx*nz)
    for(let k=0;k<g.length;k++)g[k]=blocked(k)?0:1e6
    for(let j=1;j<nz;j++)for(let i=1;i<nx-1;i++){const k=j*nx+i;if(g[k])g[k]=Math.min(g[k],g[k-1]+1,g[k-nx]+1,g[k-nx-1]+1.4142,g[k-nx+1]+1.4142)}
    for(let j=nz-2;j>=0;j--)for(let i=nx-2;i>0;i--){const k=j*nx+i;if(g[k])g[k]=Math.min(g[k],g[k+1]+1,g[k+nx]+1,g[k+nx+1]+1.4142,g[k+nx-1]+1.4142)}
    for(let k=0;k<g.length;k++)g[k]*=CELL
    return g
  }
  return {a,nx,nz,x0,z0,w,h,each,disc,line,area,at,fits,take,distance,ring4}
}
// A bearing on the map: streets by 64 m tile, closed drives included.
export function streets(data){
  const tiles=new Map()
  for(const [w,,k,ids,open] of data.roads)for(let n=1;n<ids.length;n++){
    const p=data.nodes[ids[n-1]],q=data.nodes[ids[n]],s={p,q,w,k,open}
    for(let i=Math.floor((Math.min(p[0],q[0])-14)/64);i<=Math.floor((Math.max(p[0],q[0])+14)/64);i++)for(let j=Math.floor((Math.min(p[1],q[1])-14)/64);j<=Math.floor((Math.max(p[1],q[1])+14)/64);j++){
      const id=i*8192+j;if(!tiles.has(id))tiles.set(id,[]);tiles.get(id).push(s)
    }
  }
  return (x0,z0,w,h)=>{
    const out=new Set()
    for(let i=Math.floor(x0/64);i<=Math.floor((x0+w)/64);i++)for(let j=Math.floor(z0/64);j<=Math.floor((z0+h)/64);j++)for(const s of tiles.get(i*8192+j)??[])out.add(s)
    return out
  }
}
// Fills a sheet with all that stands on the map. `rooms`: {blank, front, street, main} in metres.
export function lay(s,data,ways,clear,{blank,front,street,main,shapes=true,market=true}){
  const {x0,z0,w,h}=s,list=[]
  for(let i=Math.floor(x0/64)-1;i<=Math.floor((x0+w)/64)+1;i++)for(let j=Math.floor(z0/64)-1;j<=Math.floor((z0+h)/64)+1;j++)
    for(const [a,b] of data.ranges(i,j))for(let n=a;n<b;n++)if(!data.hidden(n))list.push(n)
  for(const n of list){
    const ring=Array.from(data.xy.subarray(data.start[n]*2,data.start[n+1]*2),v=>v*.1),f=starts[n]
    // The map of the fronts knows which walls have doors and shops: 2 close to a street, 32 the main one.
    s.area(ring,e=>f!==undefined&&faces[f+e+1]&34?front:blank,HOUSE)
  }
  for(const r of ways(x0,z0,w,h))s.line(r.p,r.q,r.w/2+(r.k>=2?main:street),STREET)
  if(shapes)for(const [kind,ring] of data.shapes)if(ring.some((v,k)=>k%2===0&&v*.1>x0-50&&v*.1<x0+w+50&&ring[k+1]*.1>z0-50&&ring[k+1]*.1<z0+h+50)||within(ring,(x0+w/2)*10,(z0+h/2)*10))
    s.area(ring.map(v=>v*.1),kind===1?2.5:.5,MAPPED)
  for(const [x,z] of data.trees)if(x>x0-2&&x<x0+w+2&&z>z0-2&&z<z0+h+2)s.disc(x,z,1.2,MAPPED)
  for(let x=Math.floor(x0/8)*8;x<x0+w;x+=8)for(let z=Math.floor(z0/8)*8;z<z0+h;z+=8)if(reserved(x+1,z+1,x+7,z+7))s.each(x,z,x+7.99,z+7.99,MAPPED,()=>true)
  for(const [x,z,r] of clear)if(x+r>x0&&x-r<x0+w&&z+r>z0&&z-r<z0+h)s.disc(x,z,r,KEPT)
  if(market)s.each(x0,z0,x0+w,z0+h,KEPT,(x,z)=>marketNear(x,z,null,1.1))
  return list
}
