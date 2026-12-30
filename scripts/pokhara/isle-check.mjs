// The way to the temple island, on it and back: over the jetties, never to a street across the water.
//   sh scripts/pokhara/run scripts/pokhara/isle-check.mjs
import assert from 'node:assert/strict'
import {data,index,places} from './real.mjs'
import {network} from '../../src/navigation.js'
import {within} from '../../src/survey.js'
import {newSession} from '../../src/session.js'
import {waypoints} from '../../src/atlas-route.js'
import {docks} from '../../src/pokhara/activities.js'
import {bind} from '../../src/pokhara/places/bind.js'
import {rise} from '../../src/terrain.js'
import {crossing} from '../../src/pokhara/isle.js'
const [ghat,isle,anadu]=docks,far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),said=[]
const session=newSession(data,index,network(data.nodes,data.roads,within(data))),way=waypoints(index,session,()=>{},t=>said.push(t))
const temple=places.find(p=>p.name==='Tal Barahi').stops[0].slice(0,2),pagoda=places.find(p=>p.name==='World Peace Pagoda').stops[0].slice(0,2)
async function guide(from,to,quiet,excursion){
  said.length=0;session.visit(from,0);way.mark(to,'There',quiet)
  let s
  for(let i=0;i<400;i++){s=session.state();s.excursion=excursion;way.guide(s);if(!s.routing)break;await new Promise(r=>setTimeout(r,5))}
  return s
}
const near=(a,b,r,text)=>assert.ok(far(a,b)<r,text+': '+a.map(Math.round)+' is '+Math.round(far(a,b))+' m from '+b.map(Math.round))
for(const quiet of [true,false]){
  let s=await guide(isle.ashore,temple,quiet)
  near(s.waypoint,temple,1,'on the island the way leads to the temple');assert.equal(s.front,-1);assert.ok(s.distance<90,'and it is short: '+s.distance)
  s=await guide(isle.ashore,pagoda,quiet);near(s.waypoint,isle.ashore,1,'off the island by its jetty')
  s=await guide(isle.water,pagoda,quiet,{kind:'doonga'});near(s.waypoint,anadu.water,1,'the pagoda trail begins at Anadu')
  s=await guide([-1106.9,61.7],temple,quiet);near(s.waypoint,ghat.ashore,30,'to the island by Barahi Ghat')
  s=await guide([-1106.9,61.7],temple,quiet,{kind:'doonga'});near(s.waypoint,isle.water,1,'by boat to its jetty')
}
let s=await guide(ghat.ashore,temple,false)
assert.deepEqual(said,['Row across from this jetty.'],'at the ghat one has not arrived');assert.ok(way.active)
s=await guide(temple,temple,false);assert.match(said[0],/^Arrived/);assert.ok(!way.active)
s=await guide([-1106.9,61.7],[-1053,-489],true);assert.ok(s.front>=0,'elsewhere the streets lead')
// Up to the temple of Bindhyabasini there is only the stair.
const [door,court]=places.find(p=>p.name==='Bindhyabasini').stops.map(p=>p.slice(0,2))
for(const quiet of [true,false]){
  let s=await guide([1561,-3055],court,quiet);near(s.waypoint,door,8,'to the temple by the foot of the stair');assert.ok(s.front>=0||s.distance<60)
  s=await guide([1587,-3074.7],court,quiet);assert.ok(s.waypoint[1]>-3074.5&&s.waypoint[0]>1592,'first round the wall beside the stair: '+s.waypoint)
  s=await guide([1592.5,-3079.5],court,quiet);assert.equal(s.front,-1);assert.ok(s.waypoint[1]<-3100,'then up the stair, not round the hill: '+s.waypoint)
  s=await guide([1575,-3116],court,quiet);near(s.waypoint,court,.1,'and across the court')
  s=await guide(court,[1561,-3055],quiet);near(s.waypoint,[1579.6,-3113],.1,'down by the stair as well')
}
// On foot from all round the foot of the stair, also out of the blind alley between its parapet and
// the house and from the plaza of the fountain on the other side. A step up of more than 0.42 m is a wall, as in src/session.js.
const height=(x,z)=>rise(x,z)+Math.max(0,bind.floor(x,z)??0)
for(const from of [[1591.9,-3089.7],[1594.9,-3082.5],[1597,-3080],[1604,-3078.5],[1586,-3075],[1590.5,-3084],[1587.6,-3083.7],[1586.5,-3088],[1585,-3080],[1588.6,-3080.6]]){
  let p=from,m=0
  for(;m<200&&far(p,court)>1.5;m+=.2){
    const to=crossing({pos:p,excursion:null,ride:null},court);assert.ok(to,'lost at '+p+' from '+from)
    const d=Math.max(far(p,to),.01),u=(to[0]-p[0])/d*.2,v=(to[1]-p[1])/d*.2
    for(const [a,b] of [[u,v],[u,0],[0,v]]){
      const q=index.push(p[0]+a,p[1]+b,.4)
      if(q&&height(...q)<=height(...p)+.42){p=q;break}
    }
  }
  assert.ok(m<140,'up to the temple from '+from+', but ended at '+p.map(Math.round))
}
said.length=0;s=await guide(court,court,false);assert.match(said[0],/^Arrived/)
// A mark below the wall is 27 m from the street: the way does not end on the road.
const stair=[1552,-3089]
s=await guide([1605,-3030],stair,true);assert.ok(s.front>=0&&s.distance>60,'by the street first, with the last bit counted: '+s.distance)
s=await guide([1543,-3065],stair,true);assert.equal(s.waypoint,stair,'then straight to the stair');assert.ok(Math.abs(s.distance-far([1543,-3065],stair))<1&&s.beyond)
console.log('To the island, on it and back: the jetties lead the way')
process.exit(0)
