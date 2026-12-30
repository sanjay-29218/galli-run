// Plots in the ground that is left between the houses: walled yards, gardens, builders' heaps,
// sheds, courts and waste ground. They are made up; OpenStreetMap shows only that nothing is
// mapped there. Offline: writes src/plots-map.js. What stands on a plot is decided by its
// size, place and seed in src/plots.js.
//   node scripts/plots.mjs [--check]
import {readFileSync,writeFileSync} from 'node:fs'
import {deflateRawSync,inflateRawSync} from 'node:zlib'
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import assert from 'node:assert/strict'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {oldTown} from '../src/towns.js'
import {compounds} from '../src/land-map.js'
import {sheet,lay,streets,keepClear,TAKEN,CELL} from './free-ground.mjs'
const MOST=30000,BIG=256,EDGE=20,STEP=.25,TURNS=128
const file=new URL('../src/plots-map.js',import.meta.url)

function survey(jobs){
  const data=valley(),index=cityIndex(data,places,false),ways=streets(data),clear=keepClear(data,index,38)
  const raw=Uint8Array.from(inflateRawSync(Buffer.from(compounds,'base64'))),yards=new Int32Array(raw.buffer,raw.byteOffset,raw.byteLength>>2),out=[]
  for(const [ti,tj] of jobs){
    const X=ti*BIG-EDGE,Z=tj*BIG-EDGE,S=BIG+2*EDGE,s=sheet(X,Z,S,S)
    lay(s,data,ways,clear,{blank:1.2,front:2.7,street:1.15,main:2.7})
    // Fields and thin suburbs belong to src/land.js: only tiles where houses stand close.
    const dense=new Map()
    s.each(X,Z,X+S,Z+S,6,(x,z)=>{
      const i=Math.floor(x/64),j=Math.floor(z/64),id=i*8192+j
      if(!dense.has(id)){
        let n=0
        for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const [lo,hi] of data.ranges(i+a,j+b))n+=(hi-lo)*(a||b?1:4)
        dense.set(id,oldTown(i*64+32,j*64+32)?n>30:n>=126)
      }
      return !dense.get(id)
    })
    for(let k=0;k<yards.length;k+=6){
      const [x,z,a,w,d]=[yards[k]/100,yards[k+1]/100,yards[k+2]/1e4,yards[k+3]/100,yards[k+4]/100]
      if(x>X-20&&x<X+S+20&&z>Z-20&&z<Z+S+20)s.take(x,z,Math.cos(a),Math.sin(a),w,d,1.3)
    }
    const room=s.distance(),spots=[]
    for(let j=1;j<s.nz;j+=2)for(let i=1;i<s.nx;i+=2){const k=j*s.nx+i;if(room[k]>=1.1)spots.push(k)}
    spots.sort((a,b)=>room[b]-room[a]||a-b)
    for(const k of spots){
      if(s.a[k])continue
      const x=X+(k%s.nx+.5)*CELL,z=Z+(Math.floor(k/s.nx)+.5)*CELL
      const plot=grow(s,x,z,bearing(x,z),index)
      if(!plot)continue
      const {x:px,z:pz,u,v,w,d}=plot
      // A plot belongs to the tile its middle is in; one that another sheet also sees is
      // laid by that sheet only.
      s.take(px,pz,u,v,w,d,w*d>9?1.25:1.1,TAKEN)
      if(px>=ti*BIG&&px<(ti+1)*BIG&&pz>=tj*BIG&&pz<(tj+1)*BIG){
        const hit=index.closest(px,pz),far=hit?hit.d-hit.lane.w/2-Math.min(w,d):40

        // On the paved front of an old-town street only what belongs there: a flag in the turn's spare bit.
        const front=oldTown(px,pz)&&index.nearest(px,pz,l=>{const t=Math.max(0,Math.min(1,((px-l.a[0])*l.dx+(pz-l.a[1])*l.dz)/l.d2)),X=l.a[0]+t*l.dx-px,Z=l.a[1]+t*l.dz-pz,D=Math.hypot(X,Z)||1;return D-l.w/2-w*Math.abs(X*u+Z*v)/D-d*Math.abs(Z*u-X*v)/D<4.6})?TURNS:0
        out.push([px,pz,plot.turn+front,w,d,Math.min(50,4*w*d)*(far<10?3:far<22?1.5:.6)*(oldTown(px,pz)?5:Math.hypot(px-700,pz-600)<4200?1.35:1)])
      }
    }
  }
  return out
  // Plots lie along the nearest house wall, or the street.
  function bearing(x,z){
    let best=1e9,angle=0
    const test=(u,v,dx,dz,extra)=>{
      const t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1))),q=Math.hypot(x-u-t*dx,z-v-t*dz)+extra
      if(q<best&&dx*dx+dz*dz>4){best=q;angle=Math.atan2(dz,dx)}
    }
    const {xy,start}=data,i=Math.floor(x/64),j=Math.floor(z/64)
    for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)for(const [lo,hi] of data.ranges(a,b))for(let n=lo;n<hi;n++){
      const o=start[n]*2,e=start[n+1]*2
      if(Math.abs(xy[o]*.1-x)>30||Math.abs(xy[o+1]*.1-z)>30)continue
      for(let p=o,q=e-2;p<e;q=p,p+=2)test(xy[p]*.1,xy[p+1]*.1,(xy[q]-xy[p])*.1,(xy[q+1]-xy[p+1])*.1,0)
    }
    const hit=index.closest(x,z)
    if(hit&&hit.d<20)test(...hit.lane.a,hit.lane.dx,hit.lane.dz,1)
    return angle
  }
}
function grow(s,x,z,angle,index){
  // The front, +d, looks at the nearest street.
  const hit=index.closest(x,z)
  if(hit){
    const {lane:l,t}=hit,dx=l.a[0]+l.dx*t-x,dz=l.a[1]+l.dz*t-z
    if(Math.abs(dx*Math.cos(angle)+dz*Math.sin(angle))>Math.hypot(dx,dz)*.7071)angle+=Math.PI/2
    if(dz*Math.cos(angle)-dx*Math.sin(angle)<0)angle+=Math.PI
  }
  const turn=((Math.round(angle/(2*Math.PI)*TURNS)%TURNS)+TURNS)%TURNS,a=turn*2*Math.PI/TURNS,u=Math.cos(a),v=Math.sin(a)
  const free=(p0,q0,p1,q1)=>{
    const m=Math.max(1,Math.ceil((p1-p0)/.45)),n=Math.max(1,Math.ceil((q1-q0)/.45))
    for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){const p=p0+(p1-p0)*i/m,q=q0+(q1-q0)*j/n;if(s.at(x+u*p-v*q,z+v*p+u*q))return false}
    return true
  }
  let l=-.75,r=.75,b=-.75,f=.75
  if(!free(l,b,r,f))return null
  const open=[true,true,true,true],seed=Math.abs(Math.round(x*7)*31+Math.round(z*7)*17),W=11+seed%6,D=9+seed%5
  while(open.some(Boolean)){
    if(open[0]&&!(r-l<W&&r-l<2.6*(f-b)&&free(l-.5,b,l,f)&&(l-=.5,true)))open[0]=r-l>=2.6*(f-b)&&(open[2]||open[3])
    if(open[2]&&!(f-b<D&&f-b<2.2*(r-l)&&free(l,b-.5,r,b)&&(b-=.5,true)))open[2]=f-b>=2.2*(r-l)&&(open[0]||open[1])
    if(open[1]&&!(r-l<W&&r-l<2.6*(f-b)&&free(r,b,r+.5,f)&&(r+=.5,true)))open[1]=r-l>=2.6*(f-b)&&(open[2]||open[3])
    if(open[3]&&!(f-b<D&&f-b<2.2*(r-l)&&free(l,f,r,f+.5)&&(f+=.5,true)))open[3]=f-b>=2.2*(r-l)&&(open[0]||open[1])
    if(r-l>=W)open[0]=open[1]=false
    if(f-b>=D)open[2]=open[3]=false
    if(r-l>=2.6*(f-b)&&!open[2]&&!open[3]||f-b>=2.2*(r-l)&&!open[0]&&!open[1])break
  }
  const w=Math.floor((r-l)/2/STEP)*STEP,d=Math.floor((f-b)/2/STEP)*STEP
  if(Math.min(w,d)<1)return null
  const p=(l+r)/2,q=(b+f)/2
  return {x:Math.round((x+u*p-v*q)/STEP)*STEP,z:Math.round((z+v*p+u*q)/STEP)*STEP,u,v,turn,w,d}
}
// Whether two turned rectangles come closer than `gap`.
function touch(a,b,gap){
  const box=([x,z,t,w,d])=>({x,z,w,d,u:Math.cos(t*2*Math.PI/TURNS),v:Math.sin(t*2*Math.PI/TURNS)}),A=box(a),B=box(b),X=B.x-A.x,Z=B.z-A.z
  const c=Math.abs(A.u*B.u+A.v*B.v),s=Math.abs(A.u*B.v-A.v*B.u)
  return Math.abs(X*A.u+Z*A.v)<A.w+c*B.w+s*B.d+gap&&Math.abs(Z*A.u-X*A.v)<A.d+s*B.w+c*B.d+gap&&
    Math.abs(X*B.u+Z*B.v)<B.w+c*A.w+s*A.d+gap&&Math.abs(Z*B.u-X*B.v)<B.d+s*A.w+c*A.d+gap
}
if(!isMainThread)parentPort.postMessage(survey(workerData))
else{
  const data=valley(),jobs=[]
  for(let i=-14;i<=52;i++)for(let j=-22;j<=26;j++){
    let n=0
    for(let a=0;a<4;a++)for(let b=0;b<4;b++)for(const [lo,hi] of data.ranges(i*4+a,j*4+b))n+=hi-lo
    if(n>20)jobs.push([i,j])
  }
  const lanes=[[],[],[],[]];jobs.forEach((j,i)=>lanes[i%4].push(j))
  const begin=performance.now()
  const parts=await Promise.all(lanes.map(l=>new Promise((ok,no)=>{const w=new Worker(new URL(import.meta.url),{workerData:l});w.on('message',ok);w.on('error',no)})))
  let rows=parts.flat()
  console.log(jobs.length,'sheets',rows.length,'plots',((performance.now()-begin)/1000).toFixed(0)+' s')
  const area=[0,4,8,16,30,60,100,1e9]
  console.log(area.slice(1).map((v,i)=>'<'+v+' m2: '+rows.filter(r=>r[3]*r[4]*4<v&&r[3]*r[4]*4>=area[i]).length).join('  '))
  // The larger ones, those by a street and those in the old towns come first; two sheets may have
  // laid their plots over each other along the seam.
  rows.sort((a,b)=>b[5]-a[5]||a[0]-b[0]||a[1]-b[1])
  const grid=new Map(),kept=[]
  for(const r of rows){
    if(kept.length>=MOST)break
    const [x,z,turn,w,d]=r,i=Math.floor(x/20),j=Math.floor(z/20),near=[]
    for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)near.push(...grid.get(a*8192+b)??[])
    if(near.some(o=>touch(r,o,1)))continue
    const id=i*8192+j;if(!grid.has(id))grid.set(id,[]);grid.get(id).push(r);kept.push(r)
  }
  rows=kept
  // By tile, each a column: a small number of kinds of number packs best together.
  const tile=r=>Math.floor(r[0]/64)*8192+Math.floor(r[1]/64)
  rows.sort((a,b)=>tile(a)-tile(b)||b[3]*b[4]-a[3]*a[4]||a[0]-b[0]||a[1]-b[1])
  const cols=[[],[],[],[],[],[],[]]
  for(let i=0,last=0;i<rows.length;){
    const t=tile(rows[i]);let n=i
    while(n<rows.length&&tile(rows[n])===t)n++
    const gap=t+(1<<20)-last;cols[0].push(gap&255,gap>>8&255,gap>>16&255,n-i);last=t+(1<<20)
    for(;i<n;i++){const [x,z,turn,w,d]=rows[i];cols[1].push((x-Math.floor(x/64)*64)/STEP);cols[2].push((z-Math.floor(z/64)*64)/STEP);cols[3].push(turn);cols[4].push(w/STEP);cols[5].push(d/STEP)}
  }
  const head=new Uint32Array([cols[0].length/4,rows.length]),raw=Buffer.concat([Buffer.from(head.buffer),...cols.map(c=>Buffer.from(c))])
  const packed=deflateRawSync(raw,{level:9}).toString('base64')
  console.log('bytes',raw.length,'packed',packed.length*3/4)
  const out='// Generated by scripts/plots.mjs from data/valley.bin (OpenStreetMap contributors, ODbL). The plots are made up.\nexport const plots=\''+packed+'\'\n'
  if(process.argv.includes('--check'))assert.equal(readFileSync(file,'utf8')===out,true,'Bake the plots again')
  else writeFileSync(file,out)
}
