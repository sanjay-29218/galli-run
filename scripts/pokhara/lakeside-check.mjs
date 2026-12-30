// Lakeside's street: the houses of Hallan Chowk at both levels (valid corners, reach, triangles, nothing
// covered), and two of the widest coaches meeting beside the parked scooters.
//   sh scripts/pokhara/run scripts/pokhara/lakeside-check.mjs
import assert from 'node:assert/strict'
import {index,rise,data} from './real.mjs'
import {kit} from '../../src/pokhara/hills/load.js'
import {hallan} from '../../src/pokhara/places/hallan.js'
import {places} from '../../src/pokhara/places.js'
import {inside} from '../../src/pokhara/places/site.js'
import {part,keep,parked,ROW,own} from '../../src/pokhara/strip.js'
import {meshContext} from '../../src/streets-mesh.js'
import {BOUNDS} from '../../src/vehicle-bounds.js'
import {CARS} from '../../src/car.js'
const {Batch}=await import('../../src/batch.js'),{default:hills}=await import('../../src/pokhara/hills/draw.js')
kit.open(hills,index)
for(const lv of [2,0]){globalThis.galliLevel=lv;let sum=[0,0]
for(const s of hallan.sections)for(const near of [true,false]){const b=new Batch(),t=performance.now();s.draw(b,near);const ms=performance.now()-t,d=b.data.buffer.subarray(0,b.data.length)
 let r=0,lo=9,hi=0,bad=0;for(let i=0;i<d.length;i+=10){r=Math.max(r,Math.hypot(d[i]-s.at[0],d[i+2]-s.at[1]));lo=Math.min(lo,d[i+1]);hi=Math.max(hi,d[i+1])}
 for(const v of d)if(!Number.isFinite(v))bad++
 assert.ok(!bad&&r<=s.radius&&(near||d.length/30<=5000));sum[near?0:1]+=d.length/30;console.log(lv,near?'near':'far',s.at.join(),'tris',d.length/30,'reach',r.toFixed(1),'of',s.radius,'h',lo.toFixed(1),hi.toFixed(1),bad?'BAD '+bad:'',Math.round(ms)+'ms')}
 console.log('level',lv,'sum',sum.join('/'));assert.ok(sum[0]<=(lv?130000:45000))}
for(const p of places)if(p!==hallan)for(const q of [...p.stops,...(p.visitors??[]).map(v=>[v.x,v.z])])if(hallan.solids.some(s=>inside(s,q[0],q[1])))assert.fail('covers '+p.name+' '+q)
// Two of the widest coaches meet at every metre of the street: gap between them, to the scooters and to the walls.
const ctx=meshContext(index,data),row=parked(index,l=>ctx.get(l)),W=Math.max(CARS.bus.width,CARS.private.width),seen=new Set();let least=[9,9,9],n=0,fail=0
for(let i=-19;i<=-14;i++)for(let j=-11;j<=1;j++)for(const l of index.lanesIn(i,j)){const p=part(l);if(!p||seen.has(l)||p.to<ROW[0]||p.from>ROW[1])continue;seen.add(l)
  const d=Math.sqrt(l.d2),u=l.dx/d,v=l.dz/d,a=keep(index,l,1,Math.min(l.w/2-1,l.w*.237),W),b=keep(index,l,-1,Math.min(l.w/2-1,l.w*.237),W)
  for(let s=0;s<=d;s++){n++
    const at=t=>[l.a[0]+u*s-v*t,l.a[1]+v*s+u*t],A=at(-a),B=at(b),between=a+b-W
    let wall=9,bikes=9;for(const [q,k] of [[-a,-1],[b,1]]){for(let t=0;t<3;t+=.05)if(index.inside(...at(q+k*(W/2+t)),.01)){wall=Math.min(wall,t);break}
      for(const [x,z,turn] of row){const X=x-l.a[0],Z=z-l.a[1],m=X*u+Z*v;if(Math.abs(m-s)<.6)bikes=Math.min(bikes,Math.abs(-X*v+Z*u-q)-W/2-.97)}}
    least=[Math.min(least[0],between),Math.min(least[1],bikes),Math.min(least[2],wall)]
    if(between<.2||bikes<.05||wall<.05){fail++;if(fail<8)console.log('tight',l.id,l.w,at(0).map(v=>v.toFixed(0)).join(),'between',between.toFixed(2),'bikes',bikes.toFixed(2),'wall',wall.toFixed(2))}
  }}
console.log('coach width',W,'metres checked',n,'least gap between coaches',least[0].toFixed(2),'to the scooters',least[1].toFixed(2),'to walls',least[2].toFixed(2),'tight metres',fail)

assert.equal(fail,0)
