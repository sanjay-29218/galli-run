// node scripts/work-check.mjs. Optional GALLI_CITY=pokhara WORK_ROOT=... for that map.
import assert from 'node:assert/strict'
import {streets,safe} from './work-map.mjs'
import {route} from '../src/atlas-route.js'
import {openingJobs} from '../src/missions.js'
import {vulnerable} from '../src/fight.js'
import {vehicles} from '../src/economy/catalogue.js'
import {profile,request,settle,surge,meter,trip,HIRE} from '../src/work/fare.js'
import {people,customer} from '../src/work/people.js'
import {dispatch,distance,itinerary,metres,quote} from '../src/work/routes.js'
import {pockets,purse} from '../src/work/cash.js'
const read=it=>{for(;;){const v=it.next();if(v.done)return v.value}}
let seed=53527
const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const {index,data,city,places,tight}=await streets()
const book=(await import('../src/work/'+city+'.js'))[city]
const map=read(dispatch(index,data.nodes,route,book))
const lake=city==='pokhara'
assert(map.stops.length>50&&map.counters.length>10)
assert(map.far.some(p=>/airport/i.test(p.name)))
if(!lake)for(const name of ['Bhaktapur','Kirtipur','Patan'])assert(map.far.some(p=>p.name===name))
for(const p of map.stops){
  assert(safe(index,p.at),p.name)
  assert(map.allowed(p.hit.lane))
  if(p.trade)assert(Number.isInteger(p.building)&&!data.hidden(p.building))
}
const legal=new Set()
for(let i=0;i<index.laneCount;i++){
  const l=index.lane(i)
  if(!map.allowed(l))continue
  assert(l.k&&l.w>=3.5&&!(tight[i>>3]&(1<<(i&7))))
  if(l.way>=0)legal.add(l.from*1e6+l.to)
  if(l.way<=0)legal.add(l.to*1e6+l.from)
}
for(let to=0;to<data.nodes.length;to++)map.graph.incoming(to,0,from=>assert(legal.has(from*1e6+to)))
function middle({lane:l,t}){return [l.a[0]+t*l.dx,l.a[1]+t*l.dz]}
function path(start,way){
  const {lane:l,t}=start,{hit,field}=way
  const points=[middle(start)]
  if(l!==hit.lane||l.way*(hit.t-t)<0){
    const back=l.way<0||!l.way&&field.cost[l.from]+t*Math.sqrt(l.d2)<field.cost[l.to]+(1-t)*Math.sqrt(l.d2)
    let n=back?l.from:l.to
    for(;;){
      points.push(data.nodes[n])
      const next=field.next[n]
      if(next===-1)break
      assert(legal.has(n*1e6+next));assert(field.cost[next]<field.cost[n])
      n=next
    }
    assert(n===hit.lane.from&&hit.lane.way>=0||n===hit.lane.to&&hit.lane.way<=0)
  }
  points.push(middle(hit))
  return points
}
// Group by arrival to share a reverse field across independent random trips.
const groups=new Map(),modes=['bike','delivery','taxi'],centre=lake?[700,-1800]:[300,0]
const towns=[map.stops.filter(p=>metres(p.at,centre)<1700),map.stops.filter(p=>metres(p.at,centre)>4000)]
const choose=a=>a[Math.floor(random()*a.length)]
let count=0,multi=0
for(let i=0;i<6000;i++){
  const mode=modes[i%3],person=customer(mode,i%24,-1,random)
  let start=choose(towns[i%2])
  const stops=itinerary(map,start.at,mode,person,random)
  if(mode==='delivery'){assert(stops[0].trade);if(stops.length>2)multi++}
  for(const end of stops){
    if(!groups.has(end))groups.set(end,[])
    groups.get(end).push(start);start=end
  }
}
for(const [end,starts] of groups){
  const way=read(map.directions(end))
  for(const p of starts){
    const points=path(p.hit,way),n=distance(p.hit,way)
    assert(Number.isFinite(n))
    assert(Math.abs(n-points.slice(1).reduce((v,b,i)=>v+metres(points[i],b),0))<.001)
    count++
  }
}
console.log(city,6000,'requests,',count,'directed legs,',multi,'multi-drop,',map.stops.length,'safe stops,',map.counters.length,'shop counters')
assert(multi>400)
assert(people.length>=25&&people.every(p=>/[\u0900-\u097f]/.test(p.ne)&&p.en))
assert.equal(meter(1000,60),124)
assert.equal(meter(0,900),80)
assert(surge({hour:8})>1&&surge({hour:22})>1&&surge({hour:12,rain:.5})>1)
assert.equal(surge({hour:12}),1)
const person=people[0],driver=profile(),legs=[{distance:0,stop:{name:'A'}},{distance:1000,stop:{name:'B'}}]
const q=request('bike',person,legs,{hour:12},driver,()=>0)
const good={elapsed:100,bumps:0,wrong:0,fright:0,cash:q.fare}
assert.equal(q.express,false)
for(let i=0;i<3;i++){
  const r=settle(driver,q,good);assert.equal(r.stars,5);assert(r.tip>0)
  assert.equal(r.bonus,i===2?145:0)
}
assert(request('bike',person,legs,{hour:12},driver,()=>0).express)
assert.equal(settle(driver,q,{...good,bumps:2,wrong:60,fright:10}).stars,1)
assert.equal(driver.streak,0)
const cold=request('delivery',person,[{stop:{trade:4}},legs[1]],{hour:12},profile())
assert(cold.hot)
assert.equal(settle(profile(),cold,{...good,elapsed:300}).tip,0)
assert.equal(settle(profile(),q,{...good,wrong:40}).stars,3)
assert(settle(profile(),q,{...good,bumps:1}).tip<settle(profile(),q,good).tip)
assert.deepEqual(profile(JSON.parse(JSON.stringify(driver))),driver)
assert.equal(profile(driver,driver.day+1).count,0)
assert.equal(profile(driver,driver.day+1).hire,null)
for(const w of [{animal:true},{task:'pray'},{child:true},{elder:true},{monk:true},{kind:'M05'},{worshipper:true},{job:{}},{kind:'M14'}]){
  const actor={kind:'M07',...w}
  assert(!vulnerable(actor));assert.equal(purse(actor,{}),0)
}
assert(purse({kind:'F03'},{tough:true},random)>purse({kind:'F03'},{},()=>.5))
let loose=0,room=false
const drops=pockets({index,driver,online:()=>room,save(){},collect:n=>loose+=n})
const [x,z]=middle(map.stops[0].hit),y=index.level(x,z),body={x,z,y,dx:1,dz:0},adult={kind:'M07'},f={tough:true}
drops.drop(adult,f,body);drops.drop(adult,{...f},body);assert.equal(drops.piles.length,1)
const pile=drops.piles[0],walker={pos:[pile.x,pile.z],y:pile.y}
drops.update(1,{...walker,ride:{}});assert.equal(loose,0)
drops.update(1,walker);drops.update(1,walker);assert.equal(loose,pile.amount)
drops.drop({...adult},{},body);assert.equal(drops.piles.length,1);drops.update(61,walker);assert.equal(loose,pile.amount)
room=true;drops.drop({...adult},{},body);assert.equal(drops.piles.length,0);room=false
for(let i=0;i<3600;i++){drops.drop({...adult},{},body);drops.update(1,walker)}
assert(loose>700&&loose<=1093)
console.log('Offline street cash capped at Rs 1080 in first hour, Rs 720/h thereafter')
if(lake)process.exit(0)

// Follow actual directed polylines, with the mission loop handling every pickup,
// stop and payout. A driver averages 9 m/s moving and waits 15 s between fares.
for(const mode of modes){
  let saved={},pos=choose(towns[0]),elapsed=0,total=0,stops=0,km=0,cancels=0
  const make=()=>openingJobs({data,index,places,save:{get:()=>structuredClone(saved),set:s=>saved=structuredClone(s)}})
  const jobs=make(),account=profile(),vehicle=mode==='taxi'?'taxi':'chari'
  if(mode==='taxi')account.hire=account.day
  jobs.wallet.saveWork(account)
  let n=0
  while(elapsed<3600){
    const sky={hour:17+5*elapsed/3600,rain:elapsed>1000&&elapsed<1700?.55:0}
    const person=customer(mode,sky.hour,-1,random),list=itinerary(map,pos.at,mode,person,random)
    const legs=read(quote(map,middle(pos.hit),list)),q=request(mode,person,legs,sky,account,random)
    function start(){
      const m=trip(q,vehicle,account,{index,say(){},done(r){total+=r.total},cancel(){cancels++}})
      assert(jobs.start(m.id,true,m));assert(!jobs.request)
    }
    if(!n){
      start();jobs.quit();start();assert.equal(jobs.knockout(),0);assert.equal(cancels,2)
      assert.equal(jobs.money,0)
    }
    start()
    elapsed+=15
    const p={vehicle,pos:middle(pos.hit),speed:9,heading:0,airborne:false,crash:0}
    for(const leg of legs){
      const points=path(pos.hit,leg.way)
      for(const [i,b] of points.slice(1).entries()){
        const a=points[i],d=metres(a,b),steps=Math.max(1,Math.ceil(d/6))
        p.speed=9;p.heading=Math.atan2(b[0]-a[0],a[1]-b[1])
        for(let j=1;j<=steps;j++){
          p.pos=a.map((v,k)=>v+(b[k]-v)*j/steps)
          jobs.update(d/steps/9,p)
        }
        elapsed+=d/9;km+=d/1000
      }
      p.speed=0;jobs.update(4,p);elapsed+=4;stops++;pos=leg.stop
    }
    assert.equal(jobs.state(),null)
    assert.equal(cancels,2);assert.equal(jobs.money,total)
    assert.equal(make().money,total);assert.equal(profile(make().wallet.work).count,++n)
  }
  const fuel=Math.round(km*vehicles[vehicle].fill/vehicles[vehicle].tank*3600/elapsed)
  console.log(mode,n,'trips',stops,'stops · Rs/h',Math.round(total*3600/elapsed),'gross, fuel',fuel,'net',Math.round(total*3600/elapsed)-fuel,'hire',mode==='taxi'?HIRE:0)
  assert(total*3600/elapsed-fuel>1500)
}
