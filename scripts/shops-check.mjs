// Test the shipped table without a network connection or the raw Overpass cache.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {decode} from '../src/valley.js'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {houses} from '../src/places/boudhanath.js'
import {extras} from '../src/landmarks/index.js'
import {ringPoints} from '../src/batch.js'
import {plan} from '../src/houses-plan.js'
import {frontage,overPassage,stupaInfo} from '../src/shop-bays.js'
import {packed} from '../src/shop-map.js'
import {base,shops,title} from '../src/shop-data.js'

const data=decode(readFileSync('data/valley.bin'))
data.add(extras)
const index=cityIndex(data,places)
assert.equal(base,data.count)
const bytes=Buffer.from(packed,'base64').length
assert(bytes<400000)
let count=0,kept=0
const gone=[]
const seen=new Map()
for(const [n,tenants] of shops){
  const h=houses[n-base],b=!h&&data.building(n),poly=h?h.ground:ringPoints(b[0])
  const info=h?stupaInfo(h):plan(b,poly)
  if(!h)assert(!data.hidden(n)&&!b[3])
  // A lane may cut a passage through a house with shops; its boards stay where the wall is still there.
  const arch=!h&&index.opening(b)
  for(const r of tenants){
    assert(title(r).trim()&&r.k<=12&&r.i<poly.length)
    if(r.high)assert(info.floors>0&&tenants.some(t=>t.i===r.i&&t.j===r.j&&!t.high))
    const face=frontage(poly,r.i,info,!!h)
    assert(r.j<face.count)
    const p=face.bay(r.j,r.high),{x,z,nx,nz,width,y,height}=p
    if(overPassage(p,arch)){gone.push(n);continue}
    if(arch)kept++
    assert(width>1.5&&y-height/2>1.3&&y+height/2<=info.h+.001)
    const [ax,az]=poly[r.i]
    assert(Math.abs((x-ax)*nx+(z-az)*nz-(h?.105:.265))<1e-5)
    const {lane:a,d,t}=index.nearest(x,z)
    assert((a.a[0]+a.dx*t-x)*nx+(a.a[1]+a.dz*t-z)*nz>=.46*d&&d<=18)
    const steps=Math.ceil(width/.18)
    for(let j=0;j<=steps;j++){
      const u=(j/steps-.5)*width
      assert(!index.inside(x+nz*u,z-nx*u,.09))
    }
    // Separating axes of two thin rectangles in plan, including corners.
    const i=Math.floor(x/8),j=Math.floor(z/8)
    for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++)
      for(const q of seen.get(u*8192+v)??[]){
        if(Math.abs(y-q.y)>=(height+q.height)/2)continue
        const apart=(a,b)=>Math.abs((a.x-b.x)*a.nx+(a.z-b.z)*a.nz)>.035+Math.abs(a.nx*b.nz-a.nz*b.nx)*b.width*.5||
          Math.abs((a.x-b.x)*a.nz-(a.z-b.z)*a.nx)>(a.width+Math.abs(a.nx*b.nx+a.nz*b.nz)*b.width)*.5
        assert(apart(p,q)||apart(q,p),'Overlapping signs at '+x+','+z)
      }
    const key=i*8192+j
    if(!seen.has(key))seen.set(key,[])
    seen.get(key).push(p)
    count++
  }
}
assert(count>10000&&kept>0&&gone.length>0&&gone.length<=5)
console.log(kept,'boards beside a passage; not hung, for their wall is open:',gone.join(', '))
console.log(count,'boards on',shops.size,'buildings,',bytes,'compressed bytes')
