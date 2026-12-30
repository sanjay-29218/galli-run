// Which open ground can be reached on foot? A flood over the whole city on a half metre
// grid with the walker's rules: walls and water as in `index.push`, the mapped lane centres
// that are always free, steps of the hand-built places. Tiles of 64 m are filled one by one
// and joined along their edges, so the valley takes seconds. (`open-check.mjs` was taken:
// it times how the page opens.) Used by open-ground-check.mjs and by the baker of the gates.
import {ringPoints} from '../src/batch.js'
import {compoundSolids} from '../src/compounds.js'
import {places} from '../src/places/index.js'
import {network,field} from '../src/navigation.js'
import {margin,within} from '../src/survey.js'
export const TILE=64,CELL=.5,N=TILE/CELL
export const BODY=.38,LANE=.42,STEP=.42,JUMP=1.05
const key=(i,j)=>(i+4096)*8192+j+4096
export function openGround(data,index,{jump=true,only,tick}={}){
  const tiles=new Map(),bin=(x,z,u,v,what)=>{
    for(let i=Math.floor((x-1)/TILE);i<=Math.floor((u+1)/TILE);i++)for(let j=Math.floor((z-1)/TILE);j<=Math.floor((v+1)/TILE);j++){
      const k=key(i,j);let t=tiles.get(k)
      if(!t)tiles.set(k,t={i,j,walls:[],lanes:[]})
      t[what.lane?'lanes':'walls'].push(what)
    }
  }
  const add=(poly,more)=>{
    let x=1e9,z=1e9,u=-1e9,v=-1e9
    for(const [a,b] of poly){if(a<x)x=a;if(a>u)u=a;if(b<z)z=b;if(b>v)v=b}
    bin(x,z,u,v,{poly,x,z,u,v,...more})
  }
  for(let n=0;n<data.count;n++){
    if(data.hidden(n))continue
    const pts=[]
    for(let k=data.start[n]*2;k<data.start[n+1]*2;k+=2)pts.push([data.xy[k]*.1,data.xy[k+1]*.1])
    if(only&&!only(...pts[0]))continue
    const arch=index.nearOpening(...pts[0])?index.opening(data.building(n)):null
    add(pts,{n,edges:arch?.edges})
  }
  for(const p of places)for(const poly of p.solids??[])add(poly,{place:p})
  for(const b of data.extras())add(ringPoints(b[0]),{extra:b})
  compoundSolids((poly,o)=>add(poly,{yard:true,low:o.b?.[2]}))
  for(const [k,ring] of data.shapes)if(k===1)add(ringPoints(ring),{water:true})
  const graph=network(data.nodes,data.roads,within(data)),from=field(graph,data.stops[1])
  for(let id=0;id<index.laneCount;id++){
    const l=index.lane(id)
    if(!Number.isFinite(from.cost[l.from])||!graph.edges[l.from].has(l.to))continue
    bin(Math.min(l.a[0],l.b[0])-l.w/2,Math.min(l.a[1],l.b[1])-l.w/2,Math.max(l.a[0],l.b[0])+l.w/2,Math.max(l.a[1],l.b[1])+l.w/2,{lane:l})
  }
  // Open country without a wall or a lane is ground too.
  const [w0,n0,e0,s0]=data.bounds
  for(let i=Math.floor(w0/TILE);i<=Math.floor(e0/TILE);i++)for(let j=Math.floor(n0/TILE);j<=Math.floor(s0/TILE);j++)
    if(!tiles.has(key(i,j))&&margin(data,(i+.5)*TILE,(j+.5)*TILE)>0)tiles.set(key(i,j),{i,j,walls:[],lanes:[]})
  // Components of all tiles in one list with a union-find.
  const up=[],size=[],sx=[],sz=[],seed=[],find=a=>{while(up[a]!==a)a=up[a]=up[up[a]];return a}
  const join=(a,b)=>{a=find(a);b=find(b);if(a!==b){if(a>b)[a,b]=[b,a];up[b]=a;size[a]+=size[b];sx[a]+=sx[b];sz[a]+=sz[b];seed[a]||=seed[b]}}
  const block=new Uint8Array(N*N),stack=new Int32Array(N*N*4)
  const floors=places.filter(p=>p.floor)
  // Heights of the hand-built places, sampled every 2 m and in full only where they change.
  function heights(t,block){
    const ox=t.i*TILE,oz=t.j*TILE
    const near=floors.filter(p=>Math.abs(ox+32-p.at[0])<p.radius+32&&Math.abs(oz+32-p.at[1])<p.radius+32)
    if(!near.length)return null
    const up=(x,z)=>{let top=0;for(const p of near)if(Math.abs(x-p.at[0])<=p.radius&&Math.abs(z-p.at[1])<=p.radius){const h=p.floor(x,z);if(h>top)top=h}return top}
    const M=N/4,rough=new Float32Array((M+1)*(M+1))
    let any=false
    for(let j=0;j<=M;j++)for(let i=0;i<=M;i++)if(rough[j*(M+1)+i]=up(ox+i*2+.01,oz+j*2+.01))any=true
    if(!any)return null
    const H=new Float32Array(N*N)
    for(let j=0;j<M;j++)for(let i=0;i<M;i++){
      const k=j*(M+1)+i,a=rough[k],flat=a===rough[k+1]&&a===rough[k+M+1]&&a===rough[k+M+2]
      for(let v=0;v<4;v++)for(let u=0;u<4;u++){
        const c=(j*4+v)*N+i*4+u
        H[c]=flat?a:up(ox+i*2+(u+.5)*CELL,oz+j*2+(v+.5)*CELL)
        if(H[c]>.3&&block[c]===2)block[c]=0
      }
    }
    return H
  }
  // Flat ground: whole runs of a row at a time, joined with those of the row before.
  const from0=new Int32Array(N*N),to0=new Int32Array(N*N),up0=new Int32Array(N*N),real=new Int32Array(N*N)
  const top0=a=>{while(up0[a]!==a)a=up0[a]=up0[up0[a]];return a}
  function runs(id,record,ox,oz){
    let count=0,before=0
    for(let j=0;j<N;j++){
      const row=count,base=j*N
      for(let i=0;i<N;){
        while(i<N&&block[base+i]&3)i++
        if(i>=N)break
        const a=i;while(i<N&&!(block[base+i]&3))i++
        from0[count]=base+a;to0[count]=base+i;up0[count]=count;count++
      }
      for(let q=row,p=before;q<count&&p<row;){
        if(from0[p]+N<to0[q]&&from0[q]<to0[p]+N){const a=top0(p),b=top0(q);if(a<b)up0[b]=a;else up0[a]=b}
        if(to0[p]+N<to0[q])p++;else q++
      }
      before=row
    }
    for(let r=0;r<count;r++)if(top0(r)===r){real[r]=id++;if(record){up.push(id-1);size.push(0);sx.push(0);sz.push(0);seed.push(false)}}
    for(let r=0;r<count;r++){
      const a=from0[r],b=to0[r],m=real[up0[r]=top0(r)],n=b-a
      lab.fill(m,a,b)
      if(!record)continue
      size[m]+=n;sx[m]+=n*(ox+((a%N)+n/2)*CELL);sz[m]+=n*(oz+((a/N|0)+.5)*CELL)
      if(!seed[m])for(let c=a;c<b;c++)if(block[c]&4){seed[m]=true;break}
    }
    return id
  }
  function scan(t,record){
    const ox=t.i*TILE,oz=t.j*TILE
    block.fill(0)
    for(const w of t.walls)raster(block,w,ox,oz)
    // Water is no obstacle on a bridge.
    for(const {lane:l} of t.lanes)capsule(block,l.a,l.b,ox,oz,Math.min(LANE,l.w/2),0,4)
    if(t.walls.some(w=>w.water))for(const {lane:l} of t.lanes)capsule(block,l.a,l.b,ox,oz,l.w/2-.1,0,2,2)
    const H=heights(t,block),drops=[]
    lab.fill(-1)
    let id=record?up.length:t.base
    if(record)t.base=id
    if(!H)id=runs(id,record,ox,oz)
    else for(let c=0;c<N*N;c++){
      if(block[c]&3||lab[c]>=0)continue
      let n=0,ax=0,az=0,s=false
      stack[0]=c;lab[c]=id
      for(let top=1;top;){
        const q=stack[--top],x=q%N,z=q/N|0,h=H?H[q]:0
        n++;ax+=x;az+=z
        if(block[q]&4)s=true
        for(let e=0;e<4;e++){
          const X=x+(e===0)-(e===1),Z=z+(e===2)-(e===3)
          if(X<0||Z<0||X>=N||Z>=N)continue
          const p=Z*N+X
          if(block[p]&3)continue
          if(H&&Math.abs(H[p]-h)>STEP){if(h>H[p]||jump&&H[p]-h<JUMP)drops.push(q,p);continue}
          if(lab[p]<0){lab[p]=id;stack[top++]=p}
        }
      }
      if(record){up.push(id);size.push(n);sx.push(ox*n+(ax+n*.5)*CELL);sz.push(oz*n+(az+n*.5)*CELL);seed.push(s)}
      id++
    }
    if(!record)return
    t.ids=Array.from({length:id-t.base},(_,k)=>t.base+k)
    for(let k=0;k<drops.length;k+=2)if(lab[drops[k]]!==lab[drops[k+1]])links.add(lab[drops[k]]*2**26+lab[drops[k+1]])
    // Only the four borders are kept: north, south, west, east.
    t.rim=[0,1,2,3].map(s=>Int32Array.from({length:N},(_,k)=>lab[rim(s,k)]))
    if(H)t.high=[0,1,2,3].map(s=>Float32Array.from({length:N},(_,k)=>H[rim(s,k)]))
    return true
  }
  const rim=(s,k)=>s<2?s*(N-1)*N+k:k*N+(s-2)*(N-1)
  const lab=new Int32Array(N*N),links=new Set()
  for(const t of tiles.values())if(!only||only(t.i*TILE+32,t.j*TILE+32)){const t0=performance.now();scan(t,true);tick?.(t,performance.now()-t0)}
  for(const t of tiles.values())if(t.rim)for(const [di,dj,s] of [[1,0,3],[0,1,1]]){
    const o=tiles.get(key(t.i+di,t.j+dj))
    if(!o?.rim)continue
    for(let k=0;k<N;k++){
      const p=t.rim[s][k],q=o.rim[s-1][k]
      if(p<0||q<0)continue
      const a=t.high?.[s][k]??0,b=o.high?.[s-1][k]??0
      if(Math.abs(a-b)<=STEP)join(p,q)
      else{if(a>b||jump&&b-a<JUMP)links.add(p*2**26+q);if(b>a||jump&&a-b<JUMP)links.add(q*2**26+p)}
    }
  }
  const reached=new Uint8Array(up.length),next=new Map(),todo=[]
  for(const l of links){const p=find(Math.floor(l/2**26)),q=find(l%2**26);if(p!==q){if(!next.has(p))next.set(p,new Set());next.get(p).add(q)}}
  for(let a=0;a<up.length;a++)if(up[a]===a&&seed[a]){reached[a]=1;todo.push(a)}
  while(todo.length)for(const q of next.get(todo.pop())??[])if(!reached[q]){reached[q]=1;todo.push(q)}
  // Component under a point: -1 in a wall, null off the map.
  const shown=new Map()
  function labels(t){
    let l=shown.get(t)
    if(!l){scan(t);if(shown.size>120)shown.clear();shown.set(t,l=lab.slice())}
    return l
  }
  const at=(x,z)=>{
    const t=tiles.get(key(Math.floor(x/TILE),Math.floor(z/TILE)))
    if(!t?.rim)return null
    const c=labels(t)[Math.floor((z-t.j*TILE)/CELL)*N+Math.floor((x-t.i*TILE)/CELL)]
    return c<0?-1:find(c)
  }
  const pockets=[]
  let open=0
  for(let a=0;a<up.length;a++)if(up[a]===a){
    const m2=size[a]*CELL*CELL
    if(reached[a])open+=m2
    else if(margin(data,sx[a]/size[a],sz[a]/size[a])>31)pockets.push({id:a,m2,x:sx[a]/size[a],z:sz[a]/size[a]})
  }
  return {tiles,at,labels,find,reached,pockets,open,key}
}
function capsule(block,a,b,ox,oz,r,off,or,only){
  const x0=Math.max(0,Math.ceil((Math.min(a[0],b[0])-r-ox)/CELL-.5)),x1=Math.min(N-1,Math.floor((Math.max(a[0],b[0])+r-ox)/CELL-.5))
  const z0=Math.max(0,Math.ceil((Math.min(a[1],b[1])-r-oz)/CELL-.5)),z1=Math.min(N-1,Math.floor((Math.max(a[1],b[1])+r-oz)/CELL-.5))
  const dx=b[0]-a[0],dz=b[1]-a[1],d2=dx*dx+dz*dz||1
  for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
    const x=ox+(i+.5)*CELL-a[0],z=oz+(j+.5)*CELL-a[1],t=Math.min(1,Math.max(0,(x*dx+z*dz)/d2))
    if((x-t*dx)**2+(z-t*dz)**2<r*r){
      const c=j*N+i
      if(or<4&&!only)block[c]|=or
      else if(or===4)block[c]=4
      else if(block[c]===only)block[c]=0
    }
  }
}
// Even-odd fill: every edge flips the first cell right of it in each row it crosses, one
// sweep over the bounding box adds them up. Then a strip of the body's radius per edge.
const flip=new Uint8Array(N*N+N)
function raster(block,w,ox,oz){
  const {poly,edges}=w,v=w.water?2:1,segs=edges??poly,step=edges?2:1
  const x0=Math.max(0,Math.ceil((w.x-ox)/CELL-.5)),x1=Math.min(N-1,Math.floor((w.u-ox)/CELL-.5))
  const z0=Math.max(0,Math.ceil((w.z-oz)/CELL-.5)),z1=Math.min(N-1,Math.floor((w.v-oz)/CELL-.5))
  for(let i=0,n=segs.length;i<n;i+=step){
    const a=segs[i],b=segs[edges?i+1:i+1===n?0:i+1],ax=(a[0]-ox)/CELL-.5,az=(a[1]-oz)/CELL-.5,bx=(b[0]-ox)/CELL-.5,bz=(b[1]-oz)/CELL-.5
    capsule(block,a,b,ox,oz,BODY,0,v)
    if(az===bz)continue
    const k=(bx-ax)/(bz-az)
    for(let j=Math.max(z0,Math.ceil(Math.min(az,bz))),e=Math.max(az,bz);j<=z1&&j<e;j++){
      const c=Math.max(x0,Math.ceil(ax+(j-az)*k))
      if(c<=x1)flip[j*N+c]^=1
    }
  }
  for(let j=z0;j<=z1;j++){
    let odd=0
    for(let c=j*N+x0,e=j*N+x1;c<=e;c++){odd^=flip[c];flip[c]=0;if(odd)block[c]|=v}
  }
}
