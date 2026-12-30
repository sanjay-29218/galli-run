// Ordinary houses where OpenStreetMap clearly lacks them: holes along a mapped street inside a
// dense block of an old town, with houses on all sides. They are made up. In the map they
// carry bit 32 of `info` and the header says how many there are (`invented`); they stand behind
// all real ones, so no number of a mapped building changes.
//   node scripts/fill-houses.mjs [--list]     afterwards bake as HANDOFF.md says
import {readFileSync,writeFileSync} from 'node:fs'
import {encode,TILE} from '../src/valley.js'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {oldTown} from '../src/towns.js'
import {mix} from '../src/houses-plan.js'
import {sheet,lay,streets,keepClear,HOUSE,STREET,TAKEN,CELL} from './free-ground.mjs'
const file='data/valley.bin',INVENTED=32
// The columns as they stand in the file, without what an earlier run added.
function raw(bytes){
  const size=bytes.readUInt32LE(0),{columns,...head}=JSON.parse(bytes.toString('utf8',4,4+size)),c={}
  let at=4+size
  for(const [name,n,len] of columns){
    const out=c[name]=new Array(n)
    for(let i=0,p=at;i<n;i++){let v=0,k=1,b;do{b=bytes[p++];v+=(b&127)*k;k*=128}while(b>127);out[i]=v&1?-(v+1)/2:v/2}
    at+=len
  }
  if(head.invented){
    const [houses,tiles]=head.invented,from=c.corners.length-houses
    c.ring.length-=2*c.corners.slice(from).reduce((n,v)=>n+v,0);c.tiles.length-=2*tiles
    for(const k of ['corners','height','info','seed'])c[k].length=from
    delete head.invented
  }
  return {head,c}
}
const {head,c}=raw(readFileSync(file))
writeFileSync(file,encode(head,c))
const data=valley(),index=cityIndex(data,places),ways=streets(data),clear=keepClear(data,index)
const towns=[[-60,-40,620],[1560,3640,560],[-3240,2990,330],[7600,3040,380],[11990,3710,595]]
const made=[]
for(const [X,Z,R] of towns){
  const s=sheet(X-R,Z-R,2*R,2*R)
  // Bare walls may be built against, as everywhere in these towns; doors, shops and windows on a street may not.
  const near=lay(s,data,ways,clear,{blank:.2,front:2.7,street:.55,main:2.5})
  const built=sheet(X-R,Z-R,2*R,2*R)
  for(const n of near)built.area(Array.from(data.xy.subarray(data.start[n]*2,data.start[n+1]*2),v=>v*.1),0,HOUSE)
  // How much of the ground within 26 m is built on, by quarter of the horizon.
  const dense=(x,z)=>{
    const hit=[0,0,0,0];let all=0,on=0
    for(let r=6;r<=26;r+=2.5)for(let a=0;a<24;a++){
      const t=(a+.5)*Math.PI/12;all++
      if(built.at(x+Math.cos(t)*r,z+Math.sin(t)*r)===HOUSE){on++;hit[a/6|0]++}
    }
    return on/all>.33&&hit.every(n=>n>7)
  }
  const mine=new Set()
  for(const r of ways(X-R,Z-R,2*R,2*R)){
    const dx=r.q[0]-r.p[0],dz=r.q[1]-r.p[1],L=Math.hypot(dx,dz)
    if(!r.open||r.k===3||L<4)continue
    const u=dx/L,v=dz/L
    for(const side of [-1,1]){
      let row=0
      for(let t=.4;t<L-3;){
        const seed=mix(Math.round((r.p[0]+u*t)*10)*7919+Math.round((r.p[1]+v*t)*10)*31+side),w=2.1+(seed&15)*.11,d=3.2+(seed>>4&15)*.085
        const from=r.w/2+(r.k>=2?2.55:.75)
        // Stand in line with the neighbours: the setback most of them keep, never in front of it.
        const back=line(r,t+w,side,from),m=back+d,o=t+w
        const x=r.p[0]+u*o-v*side*m,z=r.p[1]+v*o+u*side*m
        if(o+w<=L&&oldTown(x,z)&&index.raised(x,z)===null&&s.fits(x,z,u,v,w,d)&&dense(x,z)){
          const ring=s.ring4(x,z,u,v,w,d)
          made.push({x,z,ring,seed,top:height(x,z)});row++
          s.take(x,z,u,v,w,d,.12)
          // Room to pass between the houses into the block.
          t+=2*w+.25+(row%2?0:1.9)
        }else t+=.5
      }
    }
  }
  function line(r,o,side,least){
    const dx=r.q[0]-r.p[0],dz=r.q[1]-r.p[1],L=Math.hypot(dx,dz),u=dx/L,v=dz/L,seen=[]
    for(let k=-16;k<=16;k+=2)for(let m=least;m<least+7;m+=.5)
      if(built.at(r.p[0]+u*(o+k)-v*side*m,r.p[1]+v*(o+k)+u*side*m)===HOUSE){seen.push(m);break}
    seen.sort((a,b)=>a-b)
    return seen.length>3?Math.max(least,seen[seen.length>>1]):least+.3
  }
  function height(x,z){
    const list=[]
    for(let i=Math.floor((x-40)/TILE);i<=Math.floor((x+40)/TILE);i++)for(let j=Math.floor((z-40)/TILE);j<=Math.floor((z+40)/TILE);j++)
      for(const [a,b] of data.ranges(i,j))for(let n=a;n<b;n++)if(!(data.kind[n]&3)&&Math.hypot(data.xy[data.start[n]*2]*.1-x,data.xy[data.start[n]*2+1]*.1-z)<40)list.push(data.tops[n])
    list.sort((a,b)=>a-b)
    const h=list[list.length>>1]??100
    return Math.max(56,Math.min(158,h))
  }
  // Nothing that could be walked to may be cut off: any made-up house beside a place that has
  // become closed goes again.
  const step=(g,why)=>{
    const open=s.distance(k=>built.a[k]||why&&s.a[k]===TAKEN),seen=new Uint8Array(s.a.length),q=[]
    for(const r of ways(X-R,Z-R,2*R,2*R)){
      const i=Math.floor((r.p[0]-s.x0)/CELL),j=Math.floor((r.p[1]-s.z0)/CELL),k=j*s.nx+i
      if(i>0&&j>0&&i<s.nx-1&&j<s.nz-1&&!seen[k]&&open[k]>.6){seen[k]=1;q.push(k)}
    }
    while(q.length){const k=q.pop();for(const n of [k-1,k+1,k-s.nx,k+s.nx])if(n>=0&&n<seen.length&&!seen[n]&&open[n]>.6){seen[n]=1;q.push(n)}}
    return {seen,open}
  }
  const {seen:before}=step(s,false),{seen:after,open:room}=step(s,true)
  let shut=0
  for(let k=0;k<before.length;k++)if(before[k]&&!after[k]&&room[k]>.6){
    shut++
    const x=s.x0+(k%s.nx+.5)*CELL,z=s.z0+(Math.floor(k/s.nx)+.5)*CELL
    for(const h of made)if(!h.gone&&Math.hypot(h.x-x,h.z-z)<7.5)h.gone=true
  }
  console.log('town',X,Z,'houses so far',made.filter(h=>!h.gone).length,'closed squares',shut)
}
const houses=made.filter(h=>!h.gone)
if(process.argv.includes('--list'))for(const h of houses)console.log(h.x.toFixed(1),h.z.toFixed(1),h.top/10)
const [ti0,tj0,across]=head.grid,tileOf=h=>(Math.floor(h.cz/TILE)-tj0)*across+Math.floor(h.cx/TILE)-ti0
for(const h of houses){
  h.dm=h.ring.map(v=>Math.round(v*10))
  h.cx=(h.dm[0]+h.dm[2]+h.dm[4]+h.dm[6])/40;h.cz=(h.dm[1]+h.dm[3]+h.dm[5]+h.dm[7])/40;h.t=tileOf(h)
}
houses.sort((a,b)=>a.t-b.t)
let last=0,runs=0
for(let i=0;i<c.tiles.length;i+=2)last+=c.tiles[i]
for(let i=0;i<houses.length;runs++){
  const t=houses[i].t;let j=i
  while(j<houses.length&&houses[j].t===t)j++
  c.tiles.push(t-last,j-i);last=t
  for(;i<j;i++){
    const h=houses[i];let x=(t%across+ti0)*TILE*10,z=(Math.floor(t/across)+tj0)*TILE*10
    // Kirtipur's estimated heights are lowered as the map opens (src/towns.js).
    const top=(h.x+3240)**2+(h.z-2990)**2<330**2?Math.round(h.top/.68):h.top
    c.corners.push(4);c.height.push(top);c.info.push(INVENTED);c.seed.push(h.seed%65521)
    for(let k=0;k<8;k+=2){c.ring.push(h.dm[k]-x,h.dm[k+1]-z);x=h.dm[k];z=h.dm[k+1]}
  }
}
if(houses.length)head.invented=[houses.length,runs]
writeFileSync(file,encode(head,c))
// The shop map only says how many buildings there are.
const shops=readFileSync('src/shop-map.js','utf8')
writeFileSync('src/shop-map.js',shops.replace(/base=\d+/,'base='+c.corners.length))
console.log(houses.length,'invented houses in',runs,'runs,',c.corners.length,'buildings')
