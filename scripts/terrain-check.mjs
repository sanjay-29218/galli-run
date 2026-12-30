// Run in Node, including the same gzip/base64 path as the standalone build.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
const file=readFileSync(new URL('../data/terrain.bin',import.meta.url))
assert.equal(file.length,569*384) // 568 samples and a two-byte initial height per row
globalThis.TERRAIN=gzipSync(file).toString('base64')
const {rise,terrainUniforms,facets,STEP}=await import('../src/terrain.js')
const {valley}=await import('./load.mjs')
const {places}=await import('../src/places/index.js')
const {airport}=await import('../src/places/airport.js')
const {width,height,data}=terrainUniforms.terrainMap.value.image
const city=valley()
console.log(file.length,'bytes, embedded',TERRAIN.length,'characters')
function sample(i,j,u,v){
  const k=(j*width+i)*4
  return data[k]+u*data[k+1]+v*data[k+2]+Math.min(u,v)*data[k+3]
}
let error=0,edges=0,maxSlope=0
for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  const x=i*STEP-4352,z=j*STEP-5504
  const k=(j*width+i)*4,a=data[k+1],b=data[k+2],c=data[k+3]
  maxSlope=Math.max(maxSlope,Math.hypot(a,b+c)/STEP,Math.hypot(a+c,b)/STEP)
  for(const [u,v] of [[.32,.71],[.86,.59],[.48,.48],[0,0],[1,1]])
    error=Math.max(error,Math.abs(sample(i,j,u,v)-rise(x+u*STEP,z+v*STEP)))
  // Both triangles, both sides of every tile seam, including negative x/z.
  for(const f of [0,.25,.5,.75,1]){
    if(i&&x%256===0){assert.equal(sample(i-1,j,1,f),sample(i,j,0,f));edges++}
    if(j&&z%256===0){assert.equal(sample(i,j-1,f,1),sample(i,j,f,0));edges++}
  }
}
console.log('texture vs JS max error',error,'m, seam samples',edges)
assert(error<1e-9&&edges>100000)
console.log('steepest triangle',(100*maxSlope).toFixed(2)+'%')
assert(maxSlope<.1)
// Clipping must preserve area and keep each triangle in one affine plane,
// even for a narrow oblique strip spanning several tiles.
let area=0
const strip=[[-417,-730],[-411,-736],[416,91],[410,97]]
facets(strip,ps=>{
  for(let i=2;i<ps.length;i++){
    const a=ps[0],b=ps[i-1],c=ps[i]
    area+=((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))*.5
    const centre=rise((a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3)
    assert(Math.abs(centre-(rise(...a)+rise(...b)+rise(...c))/3)<1e-8)
  }
})
assert(Math.abs(area-12*827)<1e-6)
for(const place of places){
  const {at:[x,z],radius,name}=place,h=rise(x,z)
  if(place===airport)continue
  if(place.draped){
    // The Khula Manch deck has a constant world height across a slope.
    const deck=(x,z)=>rise(x,z)+place.floor(x,z)
    for(let u=-6;u<=6;u++)assert(Math.abs(deck(598+u,155)-deck(598,155))<1e-7,name)
    continue
  }
  for(let i=0;i<72;i++)for(const t of [.25,.5,.75,1]){
    const a=i*Math.PI/36
    assert(Math.abs(rise(x+radius*t*Math.sin(a),z+radius*t*Math.cos(a))-h)<1e-8,name)
  }
}
for(let i=0;i<=3400;i++)for(const side of [-23,0,23]){
  const u=i/3400
  assert(Math.abs(rise(4273.51+1245.8*u+.927*side,2706.85-3073.84*u+.376*side)-rise(...airport.at))<1e-8)
}
console.log(places.length,'places checked and 3.32 km runway level')
const grades=[]
let worst
for(const [,name,,ids] of city.roads)for(let i=1;i<ids.length;i++){
  const [x,z]=city.nodes[ids[i-1]],[u,v]=city.nodes[ids[i]],d=Math.hypot(u-x,v-z)
  const n=Math.ceil(d/4)
  let y=rise(x,z)
  for(let k=1;k<=n;k++){
    const h=rise(x+(u-x)*k/n,z+(v-z)*k/n),g=Math.abs(h-y)*n/d
    if(!worst||g>worst.g)worst={g,name,x,z}
    grades.push(g);y=h
  }
}
grades.sort((a,b)=>a-b)
console.log(grades.length,'road samples, median/p95/p99/max %',...[.5,.95,.99,1].map(t=>(100*grades[Math.floor(t*(grades.length-1))]).toFixed(2)),worst)
assert(worst.g<.10)
for(const [x,z] of [[-3000,3250],[5400,-4000],[1585,3627]])assert(rise(x,z)>rise(850,1650)+10)
assert(rise(-1835,-990)<20,'Swayambhu model supplies the hill')
// Check both banks of every large water polygon within the playable map.
const [x0,z0,x1,z1]=city.bounds
let waterMax=0,gorgeMax=0,banks=0
for(const [kind,r] of city.shapes)if(kind===1&&r.length>=100){
  for(let i=0;i<r.length;i+=2){
    const x=r[i]*.1,z=r[i+1]*.1,u=r[(i+2)%r.length]*.1,v=r[(i+3)%r.length]*.1
    if(x<x0||x>x1||z<z0||z>z1)continue
    const d=Math.hypot(u-x,v-z)
    if(!d)continue
    // The Bagmati runs down fast through the narrow gorge at Chobhar.
    const g=Math.abs(rise(x,z)-rise(u,v))/d,gorge=Math.hypot(x+1513,z-5213)<260
    if(gorge)gorgeMax=Math.max(gorgeMax,g);else waterMax=Math.max(waterMax,g)
    banks++
  }
}
console.log(banks,'bank segments, maximum grade',(100*waterMax).toFixed(2)+'%, Chobhar gorge',(100*gorgeMax).toFixed(2)+'%')
assert(banks>1000&&waterMax<.012&&gorgeMax<.02)
// Sample actual pavement vertices after Float32 storage, including the static
// street attribute used when the fragment material needs all 16 samplers.
const {cityIndex}=await import('../src/spatial.js')
const {Batch}=await import('../src/batch.js')
const {meshContext,pave}=await import('../src/streets-mesh.js')
const index=cityIndex(city,places),ctx=meshContext(index,city)
let triangles=0,drift=0
for(const [x,z] of [[318,-151],[830,1773],[-721,1426],[-1455,-919],[-1380,2313],[-1558,5205],
  [-3000,3250],[5400,-4000],[1006,3161],[4920,1112],[7568,2880],[9803,3804],[11865,3845],[worst.x,worst.z]]){
  const b=new Batch(true)
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)
    for(const lane of index.lanesIn(Math.floor(x/64)+i,Math.floor(z/64)+j))pave(b,ctx.get(lane),ctx,false)
  const mesh=b.finish({defines:{STREET:1}})
  if(!mesh)continue
  const {position:p,siteRise:h}=mesh.geometry.attributes
  const {array:ids}=mesh.geometry.index
  for(let k=0;k<ids.length;k+=3){
    const three=[ids[k],ids[k+1],ids[k+2]],mean=f=>(f(three[0])+f(three[1])+f(three[2]))/3
    const a=mean(i=>p.getX(i)),d=mean(i=>p.getZ(i))
    drift=Math.max(drift,Math.abs(mean(i=>h.getX(i))-rise(a,d)))
    assert(p.getY(ids[k])>.03)
    triangles++
  }
}
console.log(triangles,'pavement triangles checked, max drift',drift,'m')
assert(triangles>1000&&drift<.0001)
