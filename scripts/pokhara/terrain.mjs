// Bake the same two terrain triangles per 32 m square as terrain.py.
// Preserve 1/32 m vertical resolution on the ridges with signed 16-bit steps.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {pokhara as city} from '../../src/city.js'
import {valley} from '../load.mjs'
import {gradeRoads} from './grades.mjs'
import {sample} from './heights.mjs'
const [W,D,X,Z]=city.terrain,step=32,data=valley()
const cells=W*D,h=new Float64Array(cells),road=new Float32Array(cells),water=new Float32Array(cells),cut=new Float32Array(cells)
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x))
function stroke([x,z],[u,v],radius,fn){
  const dx=u-x,dz=v-z,d2=dx*dx+dz*dz||1
  for(let j=Math.max(0,Math.ceil((Math.min(z,v)-Z-radius)/step));j<D&&Z+j*step<=Math.max(z,v)+radius;j++)
    for(let i=Math.max(0,Math.ceil((Math.min(x,u)-X-radius)/step));i<W&&X+i*step<=Math.max(x,u)+radius;i++){
      const a=X+i*step-x,b=Z+j*step-z,t=clamp((a*dx+b*dz)/d2),d=Math.hypot(a-t*dx,b-t*dz)
      if(d<radius)fn(j*W+i,d)
    }
}
for(let j=0;j<D;j++)for(let i=0;i<W;i++){
  const x=X+i*step,z=Z+j*step
  // Low percentile of local samples suppresses roof and canopy spikes.
  const q=[]
  for(const a of [-24,0,24])for(const b of [-24,0,24])q.push(sample(x+a,z+b))
  q.sort((a,b)=>a-b)
  h[j*W+i]=(q[2]+q[3]+q[4])/3
}
for(const [,,k,ids] of data.roads)if(k)for(let i=1;i<ids.length;i++)
  stroke(data.nodes[ids[i-1]],data.nodes[ids[i]],80,(n,d)=>road[n]=Math.max(road[n],smooth((80-d)/56)))
const ground=JSON.parse(gunzipSync(readFileSync(city.osm+'/ground.json.gz'))).elements
const project=p=>[(p.lon-city.origin[0])*city.scale[0],(city.origin[1]-p.lat)*city.scale[1]]
for(const e of ground)if(e.tags?.waterway==='river'&&/Seti/.test(e.tags.name)){
  const line=e.geometry.map(project)
  for(let i=1;i<line.length;i++)stroke(line[i-1],line[i],64,(n,d)=>{
    const z=Z+Math.floor(n/W)*step
    if(z>=-4000&&z<=1750)return
    cut[n]=Math.max(cut[n],smooth(1-d/64)*(12+36*smooth((z+5200)/1800)*smooth((2200-z)/1900)))
  })
}
// Fill the lake interior by parity, including the island. Level every grid
// triangle touching the shore, then blend back into the measured ridge.
const lake=ground.find(e=>e.type==='relation'&&e.id===city.lake)
const rows=Array.from({length:D},()=>[])
for(const m of lake.members)if(m.geometry){
  const line=m.geometry.map(project)
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i]
    stroke(a,b,135,(n,d)=>water[n]=Math.max(water[n],smooth((135-d)/89)))
    for(let j=0;j<D;j++){
      const z=Z+j*step
      if(a[1]>z!==b[1]>z)rows[j].push(a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1]))
    }
  }
}
for(const [j,row] of rows.entries()){
  row.sort((a,b)=>a-b)
  for(let a=0;a<row.length;a+=2)for(let i=0;i<W;i++)if(X+i*step>=row[a]&&X+i*step<=row[a+1])water[j*W+i]=1
}
// Vary smoothing gradually across the road margin. An abrupt cutoff
// pushes steep grades onto adjoining bends and narrow connecting paths.
for(let pass=0;pass<12;pass++){
  const prev=h.slice()
  for(let n=W;n<cells-W;n++)if(n%W&&n%W<W-1){
    const avg=(prev[n-1]+prev[n+1]+prev[n-W]+prev[n+W])/4
    h[n]+=(avg-prev[n])*(pass<3?.68:.25+.24*road[n])
  }
}
for(let n=0;n<cells;n++)h[n]=(h[n]-cut[n]*(1-road[n]))*(1-water[n])
gradeRoads(data,city,h,water)
const raw=Buffer.alloc(cells*2)
let lo=Infinity,hi=-Infinity
for(let j=0;j<D;j++){
  let last=0
  for(let i=0;i<W;i++){
    const n=j*W+i,v=Math.round(h[n]*32)
    raw.writeInt16LE(v-last,2*(i?D+j*(W-1)+i-1:j));last=v
    lo=Math.min(lo,v/32);hi=Math.max(hi,v/32)
  }
}
console.log('Relief above lake',lo,hi,'raw lake',sample(-1900,-300)+city.datum)
writeFileSync(city.packs+'/terrain.bin',raw)
