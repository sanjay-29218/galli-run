import {city as region,lake} from '../scripts/city.mjs'
// Offline placement pass. Run node src/dressing-layout.js after a map change.
// Keep ray intersections and collision checks out of the frame that streams a block.
import {writeFileSync} from 'node:fs'
import {deflateRawSync} from 'node:zlib'
import {valley} from '../scripts/load.mjs'
import {cityIndex} from './spatial.js'
import {places} from './places/index.js'
import {sites} from './landmarks/index.js'
import {faces,starts} from './houses-map.js'
import {ringPoints,center} from './batch.js'
import {plan,mix} from './houses-plan.js'
import {hash} from './streets-mesh.js'

const data=valley(),index=cityIndex(data,places),rows=[],walls=new Map(),solids=[],fronts=[],spans=[]
const key=(x,z)=>Math.floor(x/64)*8192+Math.floor(z/64)
function quarter(x,z){
  if(lake)return Math.abs(x+910)<300&&Math.abs(z)<900?1:region.towns.some(([a,b,r])=>Math.hypot(a-x,b-z)<r)?2:0
  if(((x-244)/315)**2+((z+1060)/430)**2<1)return 1
  if(((x-182)/350)**2+((z+41)/310)**2<1||Math.abs(x-211)<299&&Math.abs(z-305)<96)return 2
  if((x-5223)**2+(z+1774)**2<155**2||(x-1570)**2+(z-3645)**2<335**2)return 3
  if((x+60)**2+(z+40)**2<620**2)return 4
}
function add(type,p,q,y,s){
  rows.push([type,...p.map(v=>Math.round(v*100)),...q.map(v=>Math.round(v*100)),Math.round(y*100),type?s%256:s])
}
function height(b,poly){
  if(b[3]||b[6]<0||index.opening(b))return 0
  const {kind,h}=plan(b,poly)
  return kind===1||kind>=6?0:h
}
for(let i=lake?-22:-12;i<86;i++)for(let j=lake?-56:-32;j<64;j++){
  if(!quarter(i*64+32,j*64+32)&&![-32,96].some(u=>[-32,96].some(v=>quarter(i*64+u,j*64+v))))continue
  for(const b of data.tile(i,j)){
    const poly=ringPoints(b[0]),[x,z]=center(poly),area=quarter(x,z)
    const h=sites.some(([a,c])=>Math.hypot(a-x,c-z)<8)?0:height(b,poly)
    let longest=0,roof
    for(const [k,p] of poly.entries()){
      const q=poly[(k+1)%poly.length],dx=q[0]-p[0],dz=q[1]-p[1],L=Math.hypot(dx,dz)
      const edge={p,q,dx,dz,L,h,flags:faces[starts[b[6]]+k+1]}
      if(L>longest){roof=edge;longest=L}
      for(let a=Math.floor((Math.min(p[0],q[0])-17)/64);a<=Math.floor((Math.max(p[0],q[0])+17)/64);a++)
        for(let c=Math.floor((Math.min(p[1],q[1])-17)/64);c<=Math.floor((Math.max(p[1],q[1])+17)/64);c++){
          const id=a*8192+c
          if(!walls.has(id))walls.set(id,[])
          walls.get(id).push(edge)
        }
    }
    if(area&&h>6&&longest>5&&longest<19&&b[5]%21===0)add(5,roof.p,roof.q,h,b[5])
  }
}
function cast(x,z,u,v){
  let best=16,hit
  for(const e of walls.get(key(x,z))??[]){
    const a=e.p[0]-x,b=e.p[1]-z,d=u*e.dz-v*e.dx
    if(Math.abs(d)<.001)continue
    const t=(a*e.dz-b*e.dx)/d,k=(a*v-b*u)/d
    if(t>0&&t<best&&k>=0&&k<=1){best=t;hit={e,t,k,p:[x+t*u,z+t*v]}}
  }
  return hit
}
const close=(list,x,z,r)=>list.some(([a,b])=>(a-x)**2+(b-z)**2<r*r)
const reserved=index.places.filter(p=>p.noStreetProps)
function onWay(x,z,r){
  return index.nearest(x,z,l=>{
    const X=x-l.a[0],Z=z-l.a[1],t=Math.max(0,Math.min(1,(X*l.dx+Z*l.dz)/l.d2))
    return (X-t*l.dx)**2+(Z-t*l.dz)**2<(Math.max(1.2,l.w/2)+r+.06)**2
  })
}
function clear(x,z,r){
  return !index.inside(x,z,r)&&!index.wet(x,z)&&index.raised(x,z)===null&&
    !reserved.some(p=>p.noStreetProps(x,z,r))&&!onWay(x,z,r)
}
const corners=[[222,-937],[179,-1012],[268,-1185],[365,-1181]]
const goods=[],boards=Array.from({length:12},()=>[])
for(let n=0;n<index.laneCount;n++){
  const l=index.lane(n),d=Math.sqrt(l.d2),u=l.dx/d,v=l.dz/d
  if(l.k>2||l.w>12||!quarter(...l.a)&&!quarter(...l.b))continue
  const count=Math.ceil(d/2.8),step=d/count
  for(let k=0;k<count;k++){
    const m=(k+.5)*step,x=l.a[0]+m*u,z=l.a[1]+m*v,area=quarter(x,z),s=Math.floor(hash(n*73+k)*65536)
    if(!area||area===4||index.inside(x,z)||index.raised(x,z)!==null)continue
    const a=cast(x,z,v,-u),b=cast(x,z,-v,u)
    if(a&&b&&a.t+b.t>3.4&&a.t+b.t<25&&Math.min(a.e.h,b.e.h)>5.85&&
      !close(spans,x,z,area===1?12:area===2?19:29)){
      spans.push([x,z])
      add(area,a.p,b.p,Math.min(6.1+(s%10)*.095,a.e.h-.17,b.e.h-.17),s)
    }
    for(const sign of [1,-1]){
      const hit=sign===1?a:b
      if(area===1&&(!hit||hit.t>l.w*.5)){
        const w=step*.5+.12,A=[x-u*w,z-v*w],B=[x+u*w,z+v*w]
        const end=P=>Math.min(l.w*.5+8.2,(cast(...P,v*sign,-u*sign)?.t??8)+.3)
        add(0,A,B,end(A),Math.round(end(B)*10)*sign)
      }
      if(!hit||hit.t>l.w*.5+8)continue
      const {p,e}=hit
      if(e.L<2.6||e.h<3||e.flags&1||Math.abs(e.dx*u+e.dz*v)<.55*e.L)continue
      const f=(e.dz*v+e.dx*u)*sign>0?1:-1,tx=e.dx*f/e.L,tz=e.dz*f/e.L
      // Local +Z points out of the shop.
      const point=(a,b)=>[p[0]+a*tx-b*tz,p[1]+a*tz+b*tx]
      if(area===1&&e.h>5.85&&!close(fronts,...p,5.1)&&!index.inside(...point(0,1.59),.54)&&!index.inside(...point(0,.65),.5)){
        const y=clear(...point(0,1.59),.53)&&clear(...point(0,.66),.57)&&!onWay(...p,.16)?3.23+s%5*.12:4.31
        if(y+1.64<e.h){
          let slot=s%256
          for(let i=0;i<11&&close(boards[slot%12],...p,17);i++)slot=(slot+5)%256
          boards[slot%12].push(p)
          add(4,p,point(0,2),y,slot);fronts.push(p)
        }
      }
      if(Math.min(hit.k,1-hit.k)*e.L<.82||l.k>=2||area===3&&s%3)continue
      if(area===1&&corners.some(c=>close([c],x,z,26))){
        const c=corners.findIndex(c=>close([c],x,z,26))
        if([-.78,0,.78].every(t=>clear(...point(t,1.16),.82))){
          add(9,point(0,1.16),point(0,3.16),0,s);solids.push(point(0,1.16));corners.splice(c,1)
        }
      }
      if([-.46,0,.46].every(t=>clear(...point(t,.68),.44)))goods.push([area,point(0,.68),point(0,2.68),s])
    }
  }
}
for(const [a,p,q,s] of goods)if(!close(solids,...p,2.55)){
  solids.push(p);add(5+a,p,q,0,mix(s+solids.length))
}
for(const [x,z] of [[190,-998],[380,-1170],[120,93],[309,-212],[-210,260],[1590,3580],[1440,3745],[5223,-1830]])add(10,[x,z],[x+1,z+.3],42+(x%9),Math.abs(x))
const packed=deflateRawSync(Buffer.from(new Int32Array(rows.flat()).buffer),{level:9}).toString('base64')
console.log(packed.length,Array.from({length:11},(_,k)=>rows.filter(r=>r[0]===k).length),rows.filter(r=>r[0]===9))
writeFileSync(region.tables+'/dressing-map.js',"// Generated by src/dressing-layout.js from OpenStreetMap contributors, ODbL.\nexport const map='"+packed+"'\n")
