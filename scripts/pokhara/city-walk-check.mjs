// Walk the steps of the large places on the real terrain: no step over 38 cm (a 30 cm riser on sloping ground; the legs manage 42),
// no wall across a flight, and every stop and visitor outside the solids.
//   node --import ./scripts/pokhara/register.mjs scripts/pokhara/city-walk-check.mjs
globalThis.POKHARA=true;globalThis.galliHasTerrain=true
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const terrain=await import('../../src/terrain.js');terrain.initTerrain(new Uint8Array(readFileSync('data/pokhara/terrain.bin')))
const places=await import('../../src/pokhara/places/index.js'),{inside}=await import('../../src/pokhara/places/site.js')
let bad=0
const fail=(...a)=>{bad++;console.error(...a)}
function walk(key,points,climb){
  const p=places[key],y=([x,z])=>terrain.rise(x,z)+(p.floor?.(x,z)??0)
  let prev=y(points[0]),low=prev,high=prev
  for(let i=1;i<points.length;i++){
    const [a,b]=[points[i-1],points[i]],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])*20)
    for(let j=1;j<=n;j++){
      const q=a.map((v,k)=>v+(b[k]-v)*j/n),h=y(q)
      if(Math.abs(h-prev)>.38)fail(key,'step',(h-prev).toFixed(2),'at',q.map(v=>+v.toFixed(2)))
      if(p.solids.some(s=>inside(s,...q)))fail(key,'blocked at',q.map(v=>+v.toFixed(2)))
      prev=h;low=Math.min(low,h);high=Math.max(high,h)
    }
  }
  if(high-low<climb)fail(key,'climbs only',high-low)
  console.log(key,'climb',(high-low).toFixed(2),'m')
}
walk('mountain',[[1166,2261.6],[1147.2,2261.6]],1.8)
walk('mountain',[[1270.4,2277.8],[1283.4,2277.8]],5.5)
walk('stadium',[[2204,560],[2182,560]],5)
walk('stadium',[[2252,480],[2252,462.5]],4.5)
walk('bhadrakali',[[3803.1,-310],[3803.1,-321.9],[3800.4,-321.9],[3799.4,-323.9],[3793.4,-323.9]],3)
walk('bhadrakali',[[3772,-322.4],[3781,-322.4]],0)
walk('gumba',[[3811.4,-756],[3811.4,-764.6]],1.2)
walk('fishtail',[[-447.6,896],[-443.6,889],[-441.6,886.6]],.2)
for(const key of ['airport','basundhara','bhadrakali','bus','campus','chowk','fishtail','gumba','hemja','hospital','international','memorial','mountain','stadium','zip']){
  const p=places[key]
  for(const v of p.visitors??[])if(p.solids.some(s=>inside(s,v.x,v.z)))fail(key,'visitor inside a wall',v.x,v.z)
}
assert.equal(bad,0)
