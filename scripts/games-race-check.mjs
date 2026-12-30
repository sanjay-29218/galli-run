// The races without a page: the ways lie on streets clear of walls, all five rivals reach the
// finish of every route in believable times, harder ones sooner, and nobody rides through anybody.
import assert from 'node:assert/strict'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {BIKES} from '../src/ride.js'
import {routes} from '../src/games/routes.js'
import {lines} from '../src/games/routes-map.js'
import {STEP,track,newRace,step,standing,place,gates,along,rescue,jostle} from '../src/games/race-rules.js'
import {roomAt} from '../src/games/ground.js'
const index=cityIndex(valley(),places),only=process.argv.slice(2)
assert.equal(routes.length,8)
for(const r of routes.filter(r=>!only.length||only.includes(r.id))){
  const spec=BIKES[r.ride];assert(spec,r.ride)
  const times=[];let changes=0
  let t,walls=0
  t=track(lines[r.id]);assert(t.length>1500&&t.length<8000,r.id+' is '+t.length)
  for(let i=0;i<t.n;i+=2)if(index.inside(t.x[i],t.z[i],.3)&&!(index.nearest(t.x[i],t.z[i])?.d<1.2))walls++
  assert(walls<=t.n*.004,r.id+': '+walls+' steps of the way lie in a wall')
  const gs=gates(t);assert(gs.every((g,i)=>!i||g.s>gs[i-1].s+150))
  for(const level of [0,1,2]){
    const race=newRace(t,{level,spec,seed:7+level,room:roomAt(index)})
    // The player waits far off and is not in the way.
    const me={x:1e5,z:1e5,fx:0,fz:-1,speed:0};let overlaps=0,n=0,passes=0,lead=-1
    race.me.finish=0
    // A slow bus on the way: they must get past it.
    const p=place(t,Math.min(400,t.length*.3),-t.w[0]*.2),bus={x:p.x,z:p.z,fx:p.ux,fz:p.uz,speed:0,l:3,w:1}
    while(race.riders.some(q=>q.finish==null)&&n<30*900){
      step(race,1/30,me,r.wide===2?[bus]:[]);n++
      for(let a=0;a<5;a++)for(let b=0;b<a;b++){const u=race.riders[a],v=race.riders[b];if(u.finish==null&&v.finish==null&&Math.hypot(u.x-v.x,u.z-v.z)<.5)overlaps++}
      const first=race.riders.reduce((a,b)=>b.s>a.s+2?b:a).no;if(first!==lead){lead=first;passes++}
      for(const q of race.riders)assert(Number.isFinite(q.x+q.z+q.v+q.heading))
    }
    assert(race.riders.every(q=>q.finish!=null),r.id+': somebody never arrived')
    assert(overlaps/n<.03,r.id+': riders inside each other '+overlaps+' of '+n)
    const f=race.riders.map(q=>q.finish).sort((a,b)=>a-b);times.push(f[0]);assert(f[4]-f[0]>1,r.id+' '+level+': all arrive at once '+f.map(v=>v.toFixed(1)));if(level===1)changes=passes
  }
  assert(times[0]>times[1]&&times[1]>times[2],r.id+' levels '+times)
  console.log(r.id.padEnd(10),Math.round(t.length)+' m',gs.length+' arches','winners',times.map(v=>Math.floor(v/60)+':'+String(Math.round(v%60)).padStart(2,'0')).join(' / '),'mean',(t.length/times[1]*3.6).toFixed(0)+' km/h, lead changed',changes)
}
// Somebody who rides the whole way passes every arch and is counted in place; a short cut is not.
{
  const t=track(lines.kirtipur),race=newRace(t,{level:0,spec:BIKES.gorkha,seed:3});race.count=.01;step(race,.02,{x:0,z:0,fx:0,fz:0,speed:0})
  let s=12;const seen=[]
  while(race.state!=='done'){s+=21/30;const p=place(t,s);step(race,1/30,{x:p.x,z:p.z,fx:p.ux,fz:p.uz,speed:21});for(const e of race.events.splice(0))seen.push(e[0]);assert(s<t.length+50)}
  assert.equal(seen.filter(e=>e==='gate').length,race.gates.length-1);assert.equal(standing(race),1);assert(seen.includes('done'))
  const cut=newRace(t,{level:0,spec:BIKES.gorkha,seed:3});cut.count=.01;step(cut,.02,{x:0,z:0,fx:0,fz:0,speed:0})
  const end=cut.gates.at(-1).at;for(let i=0;i<90;i++)step(cut,1/30,{x:end[0],z:end[1],fx:0,fz:-1,speed:0})
  assert.equal(cut.me.gate,0);assert.equal(cut.state,'go')
  const back=rescue(cut);assert(along(t,...back.at,10).off<2)
}
// No way turns round on the spot in the middle of a street.
for(const r of routes){
  const t=track(lines[r.id])
  for(let i=4;i<t.n-4;i++){
    const ax=t.x[i]-t.x[i-4],az=t.z[i]-t.z[i-4],bx=t.x[i+4]-t.x[i],bz=t.z[i+4]-t.z[i]
    assert((ax*bx+az*bz)/(Math.hypot(ax,az)*Math.hypot(bx,bz)||1)>-.95,r.id+' turns round after '+i*STEP+' m')
  }
}
// Everybody handed back to the road stands in the open, after every arch.
for(const r of routes){
  const race=newRace(track(lines[r.id]),{level:0,spec:BIKES[r.ride],seed:4,room:roomAt(index)})
  for(let k=0;k<race.gates.length;k++){race.me.gate=k;const {at}=rescue(race);assert(!index.inside(at[0],at[1],.45),r.id+': put into a wall after arch '+k)}
}
{ // Bumping into somebody slows to their pace and shoves them on; nobody stops dead.
  const race=newRace(track(lines.ring),{level:0,spec:BIKES.baagh,seed:4}),r=race.riders[0];for(const o of race.riders)o.x=o.z=1e6
  Object.assign(r,{x:0,z:-1.5,v:8,ux:0,uz:-1,slide:0});const v=jostle(race,0,0,0,-1,14);assert(v>8&&v<12&&r.v>8);assert.equal(jostle(race,0,-9,0,-1,14),14)
}
console.log('Races hold.')
