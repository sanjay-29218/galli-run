// The rules of life in Pokhara against the real map, in one go of a few seconds:
//   sh scripts/pokhara/run scripts/pokhara/life/check.mjs
// Boats stay on the water, off the island and off the player's rowing line, and apart from each other;
// walkers stay dry and out of walls; paragliders clear the hill, keep apart and land in the meadow;
// every kind has its hours and its weather.
import assert from 'node:assert/strict'
import {index,rise,water} from './world.mjs'
import * as R from '../../../src/pokhara/life/rules.js'
import {ways} from '../../../data/pokhara/life-ways.js'
import {spots} from '../../../data/pokhara/life-spots.js'
import {promenade} from '../../../src/pokhara/life/places.js'
import {docks} from '../../../src/pokhara/activities.js'
const began=performance.now(),fair={rain:0,cloud:.13,fog:0},wet={rain:1,cloud:1,fog:.25},tau=Math.PI*2
const said=[],ok=(name,note='')=>said.push(name+(note?' ('+note+')':''))
const {far}=R
// ---- Boats: the whole hull, bow to stern, on open water at every metre of its way.
const afloat=(p,h,spare=.6)=>{
  for(let l=-1;l<=1;l+=.25)for(const s of [-1,0,1]){
    const a=l*(R.BOAT[0]+spare),b=s*(R.BOAT[1]*(1-Math.abs(l)**3)+spare)
    if(!water(p[0]+a*Math.sin(h)+b*Math.cos(h),p[1]-a*Math.cos(h)+b*Math.sin(h)))return false
  }
  return true
}
const lane=R.track(R.lane,{closed:true,soft:true}),rounds=R.rounds.map(r=>R.track(r,{closed:true,soft:true}))
const between=(p,[a,b])=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz)));return far(p,[a[0]+dx*t,a[1]+dz*t])}
const rowing=docks.map(d=>d.water)
for(const [name,line] of [['ferry lane',lane],...rounds.map((r,i)=>['round '+(i+1),r])])for(let s=0;s<line.length;s++){
  const p=line.at(s)
  assert.ok(afloat(p,p[2]),name+' runs aground at '+p.slice(0,2).map(Math.round)+' after '+Math.round(s)+' m')
  assert.ok(!index.inside(p[0],p[1],1.2),name+' hits something at '+p.slice(0,2).map(Math.round))
  assert.ok(between(p,rowing)>7,name+' crosses the line the player rows at '+p.slice(0,2).map(Math.round))
}
for(const [x,z,h] of R.nets)assert.ok(afloat([x,z],h,2),'fisherman aground at '+[x,z])
ok('boats on open water',Math.round(lane.length)+' m of ferry lane, '+rounds.map(r=>Math.round(r.length)).join('/')+' m of rounds')
// Ferries apart from each other, and rounds from the lane and the nets.
const round=R.ferryRound(lane),ferries=4
let least=1e9
for(let t=0;t<round;t++){
  const at=Array.from({length:ferries},(_,i)=>lane.at(R.ferry(lane,t+round*i/ferries).s))
  for(let i=0;i<ferries;i++)for(let j=0;j<i;j++)least=Math.min(least,far(at[i],at[j]))
}
assert.ok(least>7,'ferries touch: '+least.toFixed(1)+' m')
for(const r of rounds)for(let s=0;s<r.length;s+=4)for(let q=0;q<lane.length;q+=4)assert.ok(far(r.at(s),lane.at(q))>9)
const near8=new Set();
for(const n of R.nets)for(const r of [lane,...rounds])for(let s=0;s<r.length;s+=3)if(far(r.at(s),n)<=8)near8.add(n.join())
assert.equal(near8.size,0,'a boat runs over the nets at '+[...near8].join(' and '))
const [a,b]=[R.ferry(lane,1),R.ferry(lane,R.DWELL+R.ferry(lane,R.DWELL+1e5).s*0+lane.stop/R.PACE.ferry+1)]
assert.equal(a.berth,0);assert.equal(b.berth,1)
assert.ok(far(lane.at(a.s),docks[0].ashore)<34&&far(lane.at(b.s),docks[1].ashore)<24,'berths near the ghats')
ok('ferries keep apart',least.toFixed(1)+' m at least')
// ---- On foot: never in the water, a wall or a stall.
const steps=(name,line,side,r=.22)=>{
  let bad=0,worst=''
  for(let s=0;s<2*line.length;s+=2){
    const p=R.patrol(line,s,side)
    // A path over a brook runs on its bridge: the player walks there too.
    const h=index.nearest(p[0],p[1]),path=h&&h.d<h.lane.w/2+.4
    if(water(p[0],p[1])&&!path||index.inside(p[0],p[1],r)){bad++;worst=p.slice(0,2).map(Math.round).join()}
  }
  assert.equal(bad,0,name+': '+bad+' places in water or walls, one at '+worst)
}
steps('promenade',R.track(promenade),.55)
for(const [name,w] of Object.entries(ways))steps(name,R.track(w),.3,.05)
ok('walkers dry and out of walls',Object.keys(ways).length+' hill paths')
for(const [kind,list] of Object.entries(spots))for(const [x,z] of list)
  assert.ok(!water(x,z)&&!index.inside(x,z,.8),kind+' in water or a wall at '+[x,z])
const flat=Object.values(spots).flat()
for(const [i,p] of flat.entries())for(const q of flat.slice(0,i))assert.ok(far(p,q)>2.5,'two spots on one place at '+p)
ok('stalls, fires and yoga on free ground',flat.length+' spots')
// ---- Paragliders.
const ground=(x,z)=>rise(x,z)+index.level(x,z),flights=[0,1].map(i=>R.flight(ground,i)),{count,round:cycle}=R.circuit(...flights)
for(const [i,f] of flights.entries()){
  let turn=0,sink=0,low=1e9
  for(let k=1;k<f.pts.length;k++){
    const [x,z,h,roll,t]=f.pts[k],y=f.y[k],over=y-rise(x,z)
    if(t>8&&f.end-t>14){low=Math.min(low,over);if(over<(t<25?5:9))assert.fail('wing '+i+' hits the hill at '+[x,z].map(Math.round)+', '+over.toFixed(1)+' m up after '+t+' s')}
    turn=Math.max(turn,Math.abs(roll));if(f.end-t>6)sink=Math.max(sink,(f.y[k-1]-y)/(t-f.pts[k-1][4]))
    assert.ok(far([x,z],f.pts[k-1])<6.5,'jump in the air')
  }
  assert.ok(far(f.touch,R.meadow)<5,'lands '+far(f.touch,R.meadow).toFixed()+' m off')
  assert.ok(turn<.45&&sink<2.6,'bank '+turn.toFixed(2)+', sink '+sink.toFixed(2))
  ok('flight '+(i+1),Math.round(f.end)+' s, lowest '+Math.round(low)+' m over the hill, sinks at most '+sink.toFixed(2)+' m/s')
}
let near=1e9,when=0,flying=0
for(let t=0;t<cycle;t+=.5){
  const up=[];let n=0
  for(let i=0;i<count;i++){
    const g=R.glider(flights[i%2],(t+i*R.GAP)%cycle,{});if(g.phase!=='air')continue
    n++;for(const o of up){const d=Math.hypot(o.x-g.x,o.y-g.y,o.z-g.z);if(d<near){near=d;when=t}}
    up.push(g)
  }
  flying=Math.max(flying,n)
}
assert.ok(near>32,'two wings '+near.toFixed(1)+' m apart after '+when+' s')
ok('paragliders keep apart',near.toFixed()+' m at least, up to '+flying+' of '+count+' in the air')
// Vultures share the thermal: a wing of a glider reaches six metres.
let bird=1e9,hill=1e9
const base=rise(...R.core)
for(let t=0;t<900;t+=3)for(let k=0;k<9;k++){const v=R.soaring(k,t,{});hill=Math.min(hill,base+v.above-rise(v.x,v.z))}
assert.ok(hill>14,'a vulture brushes the hill: '+hill.toFixed(1)+' m')
for(let t=0;t<cycle;t+=.5)for(let i=0;i<count;i++){
  const g=R.glider(flights[i%2],(t+i*R.GAP)%cycle,{});if(g.phase!=='air')continue
  for(let k=0;k<9;k++){const v=R.soaring(k,t,{});bird=Math.min(bird,Math.hypot(v.x-g.x,base+v.above-g.y,v.z-g.z))}
}
assert.ok(bird>7.5,'a vulture flies through a wing: '+bird.toFixed(1)+' m')
ok('vultures clear of the wings',bird.toFixed()+' m at least')
// ---- Hours and weather.
const out=(k,h,s=fair)=>R.share(k,h,s)
for(const k in R.hours){
  let most=0;for(let h=0;h<24;h+=.1){const v=out(k,h);assert.ok(v>=0&&v<=1);most=Math.max(most,v)}
  assert.ok(most>.9,k+' never comes out');assert.ok(out(k,2)<.01,k+' at two at night')
}
for(const [k,h] of [['yoga',6.5],['joggers',6.5],['walkers',6.5],['fishers',6],['pilgrims',7],['tours',12],['gliders',12],['vultures',12],['wading',13],['mules',10],['corn',17],['fires',20],['guitars',20],['egrets',18],['beads',10],['trekkers',9]])assert.ok(out(k,h)>.8,k+' missing at '+h)
for(const [k,h] of [['gliders',12],['yoga',6.5],['tours',12],['fires',20],['vultures',12],['fishers',6]])assert.ok(out(k,h,wet)<.05,k+' out in the pouring rain')
assert.ok(out('mules',10,wet)>.9&&out('porters',10,wet)>.9,'porters walk in the rain too')
assert.ok(out('gliders',18)<.01&&out('gliders',7)<.01&&out('yoga',12)<.01&&out('fires',12)<.01)
const m=h=>R.morning(h,fair)
assert.ok(m(6).lie>.9&&m(12).lie<.01&&m(8).lie<m(6.5).lie&&m(8.5).lift>m(6.8).lift+3,'mist lifts with the sun')
assert.ok(R.fireflies(21,140,fair)>.9&&R.fireflies(21,20,fair)===0&&R.fireflies(12,140,fair)===0&&R.fireflies(21,140,wet)<.05)
const days=Array.from({length:200},(_,i)=>R.stormy(96,i)).filter(Boolean).length
assert.ok(days>50&&days<110,'storms on '+days+' of 200 days')
assert.ok(R.storm(15.8,true).rain>.9&&R.storm(15.25,true).gust>.9&&R.storm(15.25,true).rain<.01&&R.storm(12,true).cloud===0&&R.storm(15.8,false).rain===0,'wind comes before the rain')
ok('hours, weather, mist, fireflies and thunder')
console.log(said.map(s=>'  '+s).join('\n')+'\nLife of Pokhara: all passed in '+((performance.now()-began)/1000).toFixed(1)+' s after the map')
