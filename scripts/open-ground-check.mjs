// nice node scripts/open-ground-check.mjs [before]   About 30 s of one processor.
// Which open ground of the city can be reached on foot, and which cannot, by size and place.
// `before` leaves out the doorways of src/foot-ways.js. Closed ground of 12 m2 and more,
// 29 December 2026: 1484 pockets and 6.94 ha before, 1074 and
// 2.79 ha with them; of 60 m2 and more 252 (3.84 ha) before, 6 (0.17 ha) with them. What is left:
// walled back gardens and light wells between modern houses, which stay private, the
// restricted court of Pashupatinath and the inner court of the Convention Centre.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {openGround} from './open-ground.mjs'
import {oldTown} from '../src/towns.js'
const data=valley(),before=process.argv.includes('before')
if(before)data.footWays=new Map()
const index=cityIndex(data,places)
const g=openGround(data,index)
const p=g.pockets.sort((a,b)=>b.m2-a.m2),ha=s=>(s.reduce((n,q)=>n+q.m2,0)/1e4).toFixed(2)+' ha'
for(const q of p){
  q.old=oldTown(q.x,q.z)
  q.place=places.find(p=>Math.hypot(p.at[0]-q.x,p.at[1]-q.z)<p.radius&&p.radius<600)?.name
}
console.log('reached',(g.open/1e4|0)+' ha, processor',process.cpuUsage().user/1e6|0,'s')
console.log('size m2 | all | old towns | famous places')
for(const [a,b] of [[0,4],[4,12],[12,25],[25,60],[60,200],[200,1000],[1000,1e9]]){
  const s=p.filter(q=>q.m2>=a&&q.m2<b)
  console.log(a+'+',...[s,s.filter(q=>q.old),s.filter(q=>q.place)].map(l=>'| '+l.length+' '+ha(l)))
}
for(const q of p.slice(0,30))console.log(q.m2|0,'m2 at',q.x.toFixed(0),q.z.toFixed(0),q.place??'',q.old?'old town':'')
const by={};for(const q of p)if(q.place&&q.m2>4)(by[q.place]??=[]).push((q.m2|0)+'@'+(q.x|0)+','+(q.z|0))
for(const k in by)console.log(k,by[k].slice(0,9).join(' '))
if(process.env.JSON_OUT)writeFileSync(process.env.JSON_OUT,JSON.stringify(p))
if(!before){
  assert(p.filter(q=>q.m2>=60).length<=8,'large courts are closed: run foot-ways.mjs --bake')
  assert(p.filter(q=>q.old&&q.m2>=14&&!q.place).length<=8,'courts of the old towns are closed')
}
