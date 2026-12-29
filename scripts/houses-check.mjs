// Exercise the same plans across the whole map. No browser
// or unpacked OSM research files needed. Run with node scripts/houses-check.mjs.
import assert from 'node:assert/strict'
import {valley} from './load.mjs'
import {ringPoints} from '../src/batch.js'
import {plan} from '../src/houses-plan.js'
import {faces} from '../src/houses-map.js'
import {setback} from '../src/houses-modern.js'
import {shops} from '../src/shop-data.js'

const data=valley(),grid=new Map(),codes=new Map(),probe={flat(){},wall(){}}
const key=(i,j)=>i*65536+j
let commercial=0,irregular=0,homes=0,pairs=0
for(let n=0;n<data.count;n++){
  const b=data.building(n)
  if(b[3]||b[5]<0)continue
  const pts=ringPoints(b[0]),a=plan(b,pts)
  assert(Number.isFinite(a.h)&&a.h>0)
  if(b[4])assert.equal(a.h,Math.max(2.4,b[2]*.1))
  if(a.family<0)continue
  homes++
  const i=Math.floor(a.x/32),j=Math.floor(a.z/32),k=key(i,j)
  if(!grid.has(k))grid.set(k,[])
  const code=[Math.round(a.h*10),a.family,a.style,a.paint,a.roofColor,Math.round(a.cap*1000)].join(',')
  if(!codes.has(code))codes.set(code,codes.size)
  grid.get(k).push({x:a.x,z:a.z,c:codes.get(code),n,i,j})
  if(a.avenue)commercial++
  if(shops.has(n)||pts.length>12||pts.length<=4||a.family>=6||a.floors<2)continue
  for(let r=0;r<pts.length;r++)if((faces[a.start+1+r]&33)===32){
    const [x,z]=pts[r],[u,v]=pts[(r+1)%pts.length],l=Math.hypot(x-u,z-v)
    if(l<=3.6)continue
    const deck=setback(probe,pts,r,a,l,2,0,0,b[1])
    if(!deck)continue
    irregular++
    assert.equal(deck.roof.length,pts.length)
    assert.deepEqual(pts,ringPoints(b[0]))
    assert(deck.lower.h<a.h)
  }
}
// Compare the five nearest modern neighbours within a short street section.
// Do this across tile boundaries, including the seams between surveys.
for(const cell of grid.values())for(const a of cell){
  const near=[]
  for(let i=a.i-1;i<=a.i+1;i++)for(let j=a.j-1;j<=a.j+1;j++){
    for(const b of grid.get(key(i,j))??[]){
      if(a===b)continue
      const d=(a.x-b.x)**2+(a.z-b.z)**2
      if(d<=1024)near.push({b,d})
    }
  }
  near.sort((u,v)=>u.d-v.d)
  for(const {b} of near.slice(0,5)){
    pairs++
    assert.notEqual(a.c,b.c,'Repeated elevations at '+a.n+' and '+b.n)
  }
}
assert(commercial&&irregular&&pairs)
console.log('Checked',homes,'modern buildings,',commercial,'commercial plans,',irregular,'irregular setbacks and',pairs,'neighbour comparisons')
