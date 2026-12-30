// Feet and wheels stand on what is drawn: every drain slab and speed hump of the lanes near
// ten places is drawn into a mesh, and level() must give the height of each of its faces.
//   node scripts/underfoot-check.mjs
import assert from 'node:assert/strict'
import {valley} from './load.mjs'
import {places} from '../src/places/index.js'
import {cityIndex} from '../src/spatial.js'
import {wear} from '../src/streets-furniture.js'
import {bridge} from '../src/streets-edge.js'
import {meshContext} from '../src/streets-mesh.js'
import {Batch} from '../src/batch.js'
const data=valley(),index=cityIndex(data,places),ctx=meshContext(index,data)
const seen={slab:0,hump:0},off={slab:0,hump:0},worst={slab:0,hump:0}
const spots=[[-330,262],[318,-151],[900,900],[-2707,1423],[3995,2296],[3684,-1540],[-1215,-2037],[5228,-1715],[1570,3645],[11700,3700]]
for(const [x,z] of spots)for(let i=Math.floor(x/64)-7;i<=x/64+7;i++)for(let j=Math.floor(z/64)-7;j<=z/64+7;j++)for(const l of index.lanesIn(i,j)){
  const f=ctx.get(l)
  if(bridge(f,index))continue
  const b=new Batch()
  wear(b,f,index)
  const a=b.data.buffer instanceof Float32Array?b.data.buffer:b.data
  for(let n=0;n<b.data.length;n+=30){
    const at=k=>(a[n+k]+a[n+k+10]+a[n+k+20])/3,X=at(0),Y=at(1),Z=at(2),id=a[n+6]
    // Not the upright faces, nor the manhole covers in the middle of the road.
    const flat=Math.abs((a[n+10]-a[n])*(a[n+22]-a[n+2])-(a[n+20]-a[n])*(a[n+12]-a[n+2]))>.005
    const what=!flat?null:id===48?'slab':id===116?'hump':null
    if(!what||index.raised(X,Z)!==null)continue
    const d=Math.abs(index.level(X,Z)-Y)
    seen[what]++
    if(d>.02)off[what]++
    else worst[what]=Math.max(worst[what],d)
  }
}
console.log({seen,off,worst})
assert(seen.slab>4000&&seen.hump>300)
// A slab closer to the centre of another narrow way counts as that way's verge.
assert(off.slab<seen.slab*.01,'feet sink into '+off.slab+' slab faces')
assert(off.hump<seen.hump*.01,'no bump on '+off.hump+' hump faces')
