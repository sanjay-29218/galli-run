// nice node scripts/foot-ways-check.mjs   Walks through every doorway into a court, both
// ways, with the player's own step, and proves that a scooter does not follow.
import assert from 'node:assert/strict'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {newSession} from '../src/session.js'
import {footWays,unpackWays,packWays} from '../src/foot-ways.js'
import {table} from '../src/foot-ways-map.js'
import {shops} from '../src/shop-data.js'
import {arcade} from '../src/houses-passages.js'
import {building,farHouse} from '../src/houses.js'
import {Batch} from '../src/batch.js'
const data=valley(),index=cityIndex(data,places),s=newSession(data,index),rows=unpackWays()
assert.equal(packWays(rows),table)
const ways=new Map()
for(const [n,list] of footWays(data)){
  assert(!data.hidden(n)&&!shops.has(n)&&!(data.kind[n]&3),'a doorway through a shop or shrine '+n)
  for(const w of list)ways.has(w)||ways.set(w,n)
}
assert.equal(ways.size,rows.length)
const bad=[],through=[]
let metres=0,meshes=0
for(const [w,n] of ways){
  const d=Math.sqrt(w.d2),turn=Math.atan2(w.dx,-w.dz);metres+=d
  for(const [a,b] of [[w.a,w.b],[w.b,w.a]]){
    s.visit(a,0)
    const from=s.state().pos
    if(Math.hypot(from[0]-a[0],from[1]-a[1])>.3){bad.push([n,a.map(Math.round),'start moved']);continue}
    let ok=false
    for(let f=0;f<(d/4+2)*60&&!ok;f++){
      const p=s.state().pos;ok=Math.hypot(b[0]-p[0],b[1]-p[1])<.45
      s.step(1/60,[b[0]-p[0],b[1]-p[1],4.2])
    }
    if(!ok)bad.push([n,a.map(Math.round),b.map(Math.round),'stuck at',s.state().pos.map(v=>v.toFixed(1))])
  }
  // Where a roof is over it (three only cut a corner) one can stand under it, and is closed to wheels.
  const m=[w.a[0]+w.dx/2,w.a[1]+w.dz/2],cap=Array.from({length:60},(_,i)=>i/60).map(t=>index.ceiling(w.a[0]+w.dx*t,w.a[1]+w.dz*t)).filter(v=>v!==null)
  if(cap.length&&Math.min(...cap)<2.2)bad.push([n,m.map(Math.round),'ceiling',cap])
  s.mount('scooter',w.b,turn+Math.PI)
  for(let f=0;f<300;f++)s.step(1/60,null,{throttle:1})
  const p=s.state().pos;if(Math.hypot(p[0]-w.a[0],p[1]-w.a[1])<1.2)through.push([n,...w.a.map(Math.round)])
  s.abandon()
  if(meshes++%7===0)for(const lod of [0,1,2]){
    const batch=new Batch(),b=data.building(n)
    lod?building(batch,b,lod===2,index):farHouse(batch,b,3,index)
    batch.finish()
    assert(batch.data.length&&batch.data.every(Number.isFinite),'mesh '+n)
  }
}
console.log(ways.size,'doorways,',(metres/ways.size).toFixed(1),'m on average,',bad.length,'faults,',through.length,'let a scooter through,',process.cpuUsage().user/1e6|0,'s')
for(const b of bad.slice(0,20))console.log(...b)
if(through.length)console.log(through.slice(0,10).join(' | '))
assert(!bad.length&&!through.length)
