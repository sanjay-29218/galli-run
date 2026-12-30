// Shortcuts of src/spatial.js give the same answers as the long way round.
//   node scripts/speed-check.mjs      (about 5 s)
import {strict as assert} from 'node:assert'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
const data=valley(),index=cityIndex(data,places)
let seed=11
const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
// Water by the whole outline, as it was worked out before the rows.
const rings=data.shapes.filter(s=>s[0]===1).map(([,r])=>{
  const p=Array.from({length:r.length/2},(_,i)=>[r[i*2]*.1,r[i*2+1]*.1]),x=p.map(q=>q[0]),z=p.map(q=>q[1])
  return {p,l:Math.min(...x),r:Math.max(...x),t:Math.min(...z),u:Math.max(...z)}
})
const water=(x,z)=>rings.some(({p,l,r,t,u})=>{
  if(x<l||x>r||z<t||z>u)return false
  let odd=false
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const a=p[i],b=p[j]
    if(a[1]>z!==b[1]>z&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])odd=!odd
  }
  return odd
})
const big=rings.filter(r=>r.p.length>48)
assert.ok(big.length>5)
let wet=0,moved=0
for(let i=0;i<30000;i++){
  const ring=big[Math.floor(rnd()*big.length)],[a,b]=ring.p[Math.floor(rnd()*ring.p.length)]
  const x=a+(rnd()-.5)*30,z=b+(rnd()-.5)*30,is=water(x,z)
  if(index.wet(x,z)===is)wet+=is
  else assert.ok(index.places.some(p=>Math.hypot(p.at[0]-x,p.at[1]-z)<p.radius+40),'water at '+x+', '+z)
  // Whoever was pushed stands clear: a second push finds nothing left to do.
  if(i%5===0){
    const q=index.push(x,z,.4)
    if(q&&(q[0]!==x||q[1]!==z)){moved++;const s=index.push(...q,.399);assert.ok(s&&Math.hypot(s[0]-q[0],s[1]-q[1])<.01,'pushed twice at '+x+', '+z)}
  }
}
assert.ok(wet>5000&&moved>200)
// The closest lane in the open, against every lane of the city.
const all=Array.from({length:index.laneCount},(_,i)=>index.lane(i))
for(const [x,z] of [[5519,1200],[5002,1047],[5300,300],[-2000,3000],[900,900],[318,-151]]){
  let best=Infinity
  for(const {a,dx,dz,d2} of all){
    const t=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[1])*dz)/d2))
    best=Math.min(best,Math.hypot(a[0]+dx*t-x,a[1]+dz*t-z))
  }
  assert.ok(Math.abs(index.closest(x,z).d-best)<1e-6,'closest lane at '+x+', '+z)
}
// Far more cells than are kept: the answers stay the same after the store has turned over.
const spot=[[-330,262],[318,-151],[1570,3645]],before=spot.map(([x,z])=>[index.inside(x,z,3),index.nearest(x,z)?.lane.id,index.push(x,z,.4)])
for(let i=0;i<110;i++)for(let j=0;j<110;j++)index.nearest(-2500+i*16,-2500+j*16)
assert.deepEqual(spot.map(([x,z])=>[index.inside(x,z,3),index.nearest(x,z)?.lane.id,index.push(x,z,.4)]),before)
console.log('water: '+wet+' wet points and '+moved+' pushes agree; closest lanes and the cell store too')
// The lamps of the nearest cars, against sorting them all.
const {headlights}=await import('../src/light.js')
for(let round=0;round<400;round++){
  const beams=headlights(),ride=round%3?{type:'car',kind:'taxi',heading:.4,pos:[0,0]}:null,cars=[]
  for(let i=0;i<round%40;i++){
    const x=(rnd()-.5)*130,z=(rnd()-.5)*130
    cars.push({x,z,y:rnd()<.1?NaN:1,fx:0,fz:1,l:2,parked:rnd()<.2,bike:rnd()<.5,distance:Math.round((x*x+z*z)/40)*40})
  }
  beams.follow(cars,[0,0],ride,0,1.7,1)
  const {beamCount,beamPos}=beams.uniforms,first=ride?1:0
  const want=cars.filter(c=>!c.parked&&Number.isFinite(c.y)&&c.x**2+c.z**2<48**2).sort((a,b)=>a.distance-b.distance).slice(0,6-first)
  assert.equal(beamCount.value,first+want.length)
  want.forEach((c,i)=>{const p=beamPos.value[first+i];assert.ok(p.x===c.x&&p.z===c.z+c.l,'lamp '+i+' of round '+round)})
}
// How often traffic tries to place a car: the same in a second at every rate, never more in one picture than at 60.
const {readFileSync}=await import('node:fs')
const line=readFileSync(new URL('../src/traffic.js',import.meta.url),'utf8').match(/const tries=n=>(.+)/)[1]
const tries=new Function('n','dt','return '+line)
for(const n of [180,480]){
  assert.equal(tries(n,1/60),n/60);assert.equal(tries(n,1/30),n/60);assert.ok(tries(n,0)>=1)
  for(const hz of [90,120,144,240])assert.ok(tries(n,1/hz)*hz>=n*.99&&tries(n,1/hz)<=n/60,n+' at '+hz)
}
console.log('lamps and traffic tries agree')
