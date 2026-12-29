import assert from 'node:assert/strict'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {greenery} from '../src/greenery.js'
import {Batch} from '../src/batch.js'
import {farmland} from '../src/land.js'

const data=valley(),index=cityIndex(data,places),plants=greenery(data,index)
const tiles=new Set(),spots=[]
function include(x,z,n=1){
  for(let i=Math.floor(x/64)-n;i<=Math.floor(x/64)+n;i++)
    for(let j=Math.floor(z/64)-n;j<=Math.floor(z/64)+n;j++)tiles.add(i+','+j)
}
// Kalanki tactile strip, all Ring Road segments, scattered neighbourhoods,
// and every authored plant site. Include adjacent tiles at junctions.
include(-2712,1423,3)
for(let i=0;i<index.laneCount;i++){
  const l=index.lane(i)
  if(l.name==='Ring Road'||i%293===0)include(...l.a,l.name==='Ring Road'?1:0)
}
const authored=new Set(),retained={}
for(const p of places){
  include(...p.at)
  for(const [x,z,kind,s=1] of p.trees??[]){
    include(x,z,0)
    authored.add([x,z,kind].join())
    assert(plants.source(Math.floor(x/64),Math.floor(z/64)).some(([u,v,k,r])=>u===x&&v===z&&kind===k&&s===r),p.name+' lost '+kind+' at '+x+','+z)
    retained[p.name]=(retained[p.name]??0)+1
  }
  for(const {x,z} of p.visitors??[])spots.push([x,z])
}
// Resting positions on Patan plinths and benches, in their local frames.
for(const [x,z,a,u,v] of [[1596,3560.16,.274,5.59,2.6],[1574.5,3587.9,.261,7.85,-.64],
  [1574.5,3587.9,.261,7.85,.73],[1591.22,3578.08,.268,6.31,.52],[1573.71,3633.66,.273,7.22,-.66],
  [1573.71,3633.66,.273,7.22,.46],[1611.75,3578.61,.262+Math.PI,1.81,.13],[1609.39,3587.35,.262+Math.PI,1.81,.13]])
  spots.push([x+Math.cos(a)*u-Math.sin(a)*v,z+Math.sin(a)*u+Math.cos(a)*v])
for(const p of spots)include(...p)
for(const name of ['Singha Durbar','Tribhuvan International Airport','International Convention Centre','Garden of Dreams','Maitighar Mandala','Nepal Academy']){
  console.log(name,retained[name])
  assert(retained[name]>0,name)
}
let count=0,pavement=0,sitting=0,standing=0,boxes=0
const radii={shrub:1.14,hedge:1.1,rose:.44,marigold:.36}
for(const key of tiles)for(const [x,z,name,s,,y] of plants.source(...key.split(',').map(Number))){
  const r=radii[name]*s
  if(!r)continue
  count++
  // Test the walker's actual exclusion query, including across tile edges.
  for(const d of [-1,1])if(!plants.hit(x+d*(r+.49),z,.27))standing++
  if(authored.has([x,z,name].join()))continue
  if(spots.some(([u,v])=>Math.hypot(u-x,v-z)<r+.5)){
    if(!sitting)console.log('first seat overlap',x,z,name)
    sitting++
  }
  if(name==='marigold'&&y>=.5){boxes++;continue}
  if(index.nearest(x,z,l=>{
    const dx=x-l.a[0],dz=z-l.a[1],a=Math.min(1,Math.max(0,(dx*l.dx+dz*l.dz)/l.d2))
    return Math.hypot(dx-l.dx*a,dz-l.dz*a)<l.w/2+2.04+r
  }))pavement++
}
// Field rows use a different generator. Check their emitted tips as well
// as the roots in both meshes around Kalanki, including the service lanes.
const farm=farmland(data,index,false)
let cropVertices=0
for(let i=-46;i<=-40;i++)for(let j=19;j<=25;j++){
  const b=new Batch()
  b.vert=([x,z],h,c,id)=>{
    if(id>=110&&id<=112){
      cropVertices++
      if(index.onRoad(x,z,2.04,true))pavement++
    }
  }
  farm.ground(b,i,j)
  farm.dress(b,i,j,1)
}
console.log({authored:authored.size,tiles:tiles.size,spots:spots.length,count,boxes,cropVertices,pavement,sitting,standing})
assert(count>100&&spots.length>=8)
assert.equal(pavement+sitting+standing,0)
