// The old town on the real terrain: budgets, build time, reach, stops, and walks on which
// no step may be higher than 0.3 m and nothing solid may stand in the way.
//   sh scripts/pokhara/run scripts/pokhara/old-check.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
globalThis.galliHasTerrain=true
const {initTerrain,rise}=await import('../../src/terrain.js');initTerrain(new Uint8Array(readFileSync('data/pokhara/terrain.bin')).slice())
const {Batch}=await import('../../src/batch.js'),places=await import('../../src/pokhara/places/index.js'),{inside}=await import('../../src/pokhara/places/site.js')
const all=Object.values(places),floor=(x,z)=>rise(x,z)+Math.max(0,...all.map(p=>p.floor?.(x,z)??0)),solid=(x,z)=>all.find(p=>p.solids.some(s=>inside(s,x,z)))
let bad=0;const check=(ok,...m)=>{if(!ok){bad++;console.error('FAIL',...m)}}
for(const key of ['bind','fountain','bhimsen','bazaar','gurkha'])for(const p of places[key].sections??[places[key]])for(const near of [true,false]){
  const b=new Batch(),t=performance.now();p.draw(b,near);const ms=performance.now()-t,n=b.data.length,a=b.data.buffer;let r=0,low=9
  for(let i=0;i<n;i++)check(Number.isFinite(a[i]),key,'bad number')
  for(let i=0;i<n;i+=10)r=Math.max(r,Math.hypot(a[i]-p.at[0],a[i+2]-p.at[1]))
  check(r<=p.radius+.01,key,p.part,'radius',r);check(n/30<=(near?key==='bind'&&!p.part?45000:20000:5000),key,p.part,'budget',n/30)
  console.log(key,p.part??'',near?'near':'far',n/30,ms.toFixed(0)+' ms')
}
for(const key of ['bind','fountain','bhimsen','bazaar','gurkha']){
  for(const [x,z,name] of places[key].stops)check(!solid(x,z),key,'stop in a solid:',name)
  for(const v of places[key].visitors??[])check(!solid(v.x,v.z),key,'visitor in a solid at',v.x,v.z)
}
function walk(name,...points){
  let prev=floor(...points[0]),most=0
  for(let i=1;i<points.length;i++){const p=points[i-1],q=points[i],n=Math.ceil(Math.hypot(p[0]-q[0],p[1]-q[1])*20)
    for(let j=1;j<=n;j++){const x=p[0]+(q[0]-p[0])*j/n,z=p[1]+(q[1]-p[1])*j/n,y=floor(x,z),s=solid(x,z)
      most=Math.max(most,Math.abs(y-prev));if(Math.abs(y-prev)>.301||s){check(false,name,'at',x.toFixed(2),z.toFixed(2),s?'blocked by '+s.name:'step '+(y-prev).toFixed(2));return}prev=y}}
  console.log('walk',name,'highest step',most.toFixed(2))
}
walk('ring road to temple',[1589.9,-3034],[1590.2,-3041],[1592.4,-3062],[1592.6,-3077],[1588.9,-3088.6],[1587.9,-3091.2],[1584.5,-3099.8],[1583.5,-3102.4],[1580.2,-3111.2],[1570,-3112.6],[1556,-3114.6],[1541.4,-3114.6],[1540.6,-3124.6])
walk('north stair',[1521.5,-3150],[1521.5,-3139],[1521.5,-3127.4],[1533.8,-3130.2])
walk('view terrace',[1560,-3119],[1572,-3121],[1577.6,-3125.7])
walk('fountain',[1592,-3078.5],[1588.2,-3076.8],[1586.4,-3080.4],[1583,-3082])
walk('museum door',[1980.69,-4047.08],[1978.74,-4048.8],[1975.57,-4049.59],[1971.33,-4052.64])
const {street}=await import('../../src/pokhara/oldtown.js')
walk('bazaar, right-hand side',...street.map(([x,z])=>[x+2.4,z]))
assert.equal(bad,0);console.log('ok')
