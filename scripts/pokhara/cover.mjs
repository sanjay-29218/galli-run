import {gzipSync} from 'node:zlib'
// A single 8 m land-cover texel for distant views. Keep road width, roofs,
// Phewa and mapped woods in separate mipmapped channels so distant features
// fade to their area average. No procedural grid of streets.
import {writeFileSync} from 'node:fs'
import {valley} from '../load.mjs'
import {pokhara} from '../../src/city.js'
const {nodes,roads,shapes,xy,start}=valley()
const w=1792,h=2176,map=Buffer.alloc(w*h*4)
const X=x=>(x+6016)/8,Z=z=>(z+8192)/8
function paint(i,j,channel,value){
  if(i<0||j<0||i>=w||j>=h)return
  const k=4*(i+j*w)+channel
  map[k]=Math.max(map[k],value)
}
function fill(r,channel,value){
  const points=[]
  let low=h,high=0
  for(let k=0;k<r.length;k+=2){
    const x=X(r[k]*.1),z=Z(r[k+1]*.1)
    low=Math.min(low,z);high=Math.max(high,z);points.push([x,z])
  }
  for(let j=Math.max(0,Math.ceil(low-.5));j<Math.min(h,high-.5);j++){
    const row=[],z=j+.5
    for(let n=0,b=points.at(-1);n<points.length;n++){
      const a=points[n]
      if(a[1]>z!==b[1]>z)row.push(a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]))
      b=a
    }
    row.sort((a,b)=>a-b)
    for(let n=0;n<row.length;n+=2)for(let i=Math.ceil(row[n]-.5);i<row[n+1]-.5;i++)paint(i,j,channel,value)
  }
}
for(let n=0;n<start.length-1;n++)fill(xy.subarray(start[n]*2,start[n+1]*2),0,175+((n*31)%81))
for(const [width,,kind,ids] of roads)if(kind)for(let k=1;k<ids.length;k++){
  const [x,z]=nodes[ids[k-1]],[u,v]=nodes[ids[k]],m=Math.ceil(Math.hypot(u-x,v-z)/4)||1
  for(let i=0;i<=m;i++){
    const a=X(x+(u-x)*i/m),b=Z(z+(v-z)*i/m)
    for(let j=Math.floor(b)-1;j<=Math.floor(b)+1;j++)for(let l=Math.floor(a)-1;l<=Math.floor(a)+1;l++)
      paint(l,j,1,255*Math.min(1,Math.max(0,.48+width/16-Math.hypot(l+.5-a,j+.5-b))))
  }
}
for(const [i,[kind,ring]] of shapes.entries()){
  if(i===pokhara.lakeShape)fill(ring,2,255)
  if(kind===2||kind===3)fill(ring,3,kind===2?255:96)
}
writeFileSync(pokhara.packs+'/cover.bin.gz',gzipSync(map,{level:9}))
